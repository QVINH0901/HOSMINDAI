from datetime import date
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import Field
from sqlalchemy import select

from app.audit_retention.events import log
from app.auth_tenant.access import Desk, Staff
from app.config import iso, now
from app.db import DB, lock_hotel, scoped, seal, unseal
from app.models import Booking, Stay

from .common import Input, period, record, viewed
from .models import Customer, LostItem, ReservationGuest, Room

router = APIRouter(tags=["Khách hàng và đồ để quên"])


class Contact(Input):
    name: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=160)


class CustomerLink(Input):
    customer_id: str


def contact(row):
    return dict(id=row.id, created=iso(row.created), **unseal(row.details_enc))


@router.get("/customers")
def directory(db: DB, user: Desk, offset: int = 0):
    rows = db.scalars(
        select(Customer)
        .filter_by(hotel_id=user.hotel_id)
        .order_by(Customer.created.desc(), Customer.id)
        .offset(max(offset, 0))
        .limit(200)
    )
    result = [contact(r) for r in rows]
    log(db, user.hotel_id, user.id, "directory_viewed", user.hotel_id, count=len(result))
    db.commit()
    return result


@router.post("/customers", status_code=201)
def create_customer(body: Contact, db: DB, user: Desk):
    row = Customer(hotel_id=user.hotel_id, details_enc=seal(body.model_dump()))
    db.add(row)
    record(db, user, "customer_created", row)
    db.commit()
    return contact(row)


@router.put("/customers/{customer_id}")
def edit_customer(customer_id: str, body: Contact, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    row = scoped(db, Customer, user.hotel_id, customer_id, True)
    row.details_enc = seal(body.model_dump())
    record(db, user, "customer_updated", row)
    db.commit()
    return contact(row)


@router.put("/bookings/{booking_id}/customer")
def link_customer(booking_id: str, body: CustomerLink, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    booking = scoped(db, Booking, user.hotel_id, booking_id)
    customer = scoped(db, Customer, user.hotel_id, body.customer_id)
    link = db.scalar(
        select(ReservationGuest).filter_by(hotel_id=user.hotel_id, booking_id=booking.id)
    )
    if link is None:
        raise HTTPException(409, "Chưa đồng bộ danh bạ cho đơn này")
    old = link.customer_id
    link.customer_id = customer.id
    record(db, user, "customer_linked", booking, previous=old, customer_id=customer.id)
    db.commit()
    return contact(customer)


@router.get("/guests")
def guests(
    db: DB,
    user: Desk,
    status: Literal["reserved", "checked_in", "checked_out"] | None = None,
    day: date | None = None,
    customer_id: str | None = None,
    offset: int = 0,
):
    hotel = user.hotel_id
    q = (
        select(Booking, Customer.id, Stay)
        .join(ReservationGuest, ReservationGuest.booking_id == Booking.id)
        .join(Customer, Customer.id == ReservationGuest.customer_id)
        .outerjoin(Stay, (Stay.booking_id == Booking.id) & (Stay.hotel_id == hotel))
        .where(
            Booking.hotel_id == hotel,
            Customer.hotel_id == hotel,
            ReservationGuest.hotel_id == hotel,
        )
    )
    if status:
        q = q.where(Booking.status == status)
    if customer_id:
        q = q.where(Customer.id == customer_id)
    if day:
        a, b = period(day, day)
        q = q.where(
            ((Stay.id.is_(None)) & (Booking.arrival <= day) & (Booking.departure > day))
            | ((Stay.arrival_at < b) & ((Stay.closed_at.is_(None)) | (Stay.closed_at >= a)))
        )
    result = [
        dict(
            booking_id=r.id,
            customer_id=cid,
            room=r.room,
            guest_name=unseal(r.name_enc),
            guests=r.guests,
            status=r.status,
            arrival=r.arrival,
            departure=r.departure,
            stay_id=s.id if s else None,
            arrived_at=iso(s.arrival_at) if s else None,
            closed_at=iso(s.closed_at) if s else None,
        )
        for r, cid, s in db.execute(
            q.order_by(Booking.arrival.desc(), Booking.id).offset(max(offset, 0)).limit(200)
        )
    ]
    log(db, hotel, user.id, "guests_viewed", hotel, count=len(result))
    db.commit()
    return result


class Found(Input):
    room_id: str
    description: str = Field(min_length=1, max_length=300)
    storage: str = Field(min_length=1, max_length=150)
    stay_id: str | None = None


class Return(Input):
    recipient: str = Field(min_length=1, max_length=150)
    note: str = Field(min_length=1, max_length=300)


def lost_view(row, user):
    result = dict(
        id=row.id,
        room_id=row.room_id,
        finder=row.finder,
        found=iso(row.found),
        returned=iso(row.returned),
        returned_by=row.returned_by,
        **unseal(row.details_enc),
    )
    if row.recipient_enc and user.role != "staff":
        result.update(unseal(row.recipient_enc))
    return result


@router.post("/lost-found", status_code=201)
def found(body: Found, db: DB, user: Staff):
    scoped(db, Room, user.hotel_id, body.room_id)
    if body.stay_id:
        scoped(db, Stay, user.hotel_id, body.stay_id)
    row = LostItem(
        hotel_id=user.hotel_id,
        finder=user.id,
        room_id=body.room_id,
        details_enc=seal(body.model_dump(exclude={"room_id"})),
    )
    db.add(row)
    record(db, user, "lost_item_found", row)
    db.commit()
    return lost_view(row, user)


@router.get("/lost-found")
def lost(db: DB, user: Staff, returned: bool | None = None, offset: int = 0):
    q = select(LostItem).filter_by(hotel_id=user.hotel_id)
    if user.role == "staff":
        q = q.filter_by(finder=user.id)
    if returned is not None:
        q = q.where(LostItem.returned.is_not(None) if returned else LostItem.returned.is_(None))
    result = [
        lost_view(row, user)
        for row in db.scalars(
            q.order_by(LostItem.found.desc(), LostItem.id).offset(max(0, offset)).limit(200)
        )
    ]
    return viewed(db, user, "lost_items_viewed", result)


@router.post("/lost-found/{item_id}/return")
def give_back(item_id: str, body: Return, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    row = scoped(db, LostItem, user.hotel_id, item_id, True)
    if row.returned:
        raise HTTPException(409, "Đã trả đồ")
    row.returned, row.returned_by, row.recipient_enc = now(), user.id, seal(body.model_dump())
    record(db, user, "lost_item_returned", row)
    db.commit()
    return lost_view(row, user)
