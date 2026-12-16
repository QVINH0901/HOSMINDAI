from datetime import date, datetime, timedelta

from fastapi import APIRouter, HTTPException
from pydantic import Field, model_validator
from sqlalchemy import select

from app.auth_tenant.access import Desk, Manager
from app.config import VN, iso, now
from app.db import DB, lock_hotel, scoped, seal, unseal

from .common import Input, Money, ensure_vacant, open_stay, record
from .finance import Debtor, Payment, details, post_voucher
from .inventory import sale_line
from .models import Hotel, Invoice, Room, RoomMove, Sale, StayRate
from .pricing import charges, start_rate

router = APIRouter(tags=["Lưu trú và thanh toán"])


class Transfer(Input):
    room_id: str


class Extend(Input):
    departure: date


class Checkout(Input):
    payments: list[Payment] = Field(default_factory=list, max_length=10)
    expected_total_vnd: Money | None = None
    debtor_kind: Debtor = "guest"
    debtor_name: str | None = Field(default=None, min_length=1, max_length=140)
    due_date: date | None = None

    @model_validator(mode="after")
    def debtor(self):
        if self.debtor_kind == "ota" and not self.debtor_name:
            raise ValueError("Cần tên đại lý")
        return self


def plan_for(db, stay, booking):
    plan = db.scalar(select(StayRate).filter_by(hotel_id=stay.hotel_id, stay_id=stay.id))
    # Pre-5A stays have no frozen rate. Capture it before the first operation.
    return plan or start_rate(db, stay, booking, "daily")


@router.post("/stays/{stay_id}/transfer")
def transfer(stay_id: str, body: Transfer, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    stay, booking = open_stay(db, user, stay_id)
    destination = scoped(db, Room, user.hotel_id, body.room_id)
    if booking.room == destination.code:
        raise HTTPException(409, "Khách đang ở phòng này")
    today = datetime.now(VN).date()
    ensure_vacant(
        db, booking, destination.code, today, max(today + timedelta(days=1), booking.departure)
    )
    plan_for(db, stay, booking)
    move = RoomMove(
        hotel_id=user.hotel_id,
        stay_id=stay.id,
        previous=booking.room,
        destination=destination.id,
        actor=user.id,
    )
    db.add(move)
    booking.room = destination.code
    record(db, user, "room_transferred", stay, previous=move.previous, destination=destination.code)
    db.commit()
    return dict(stay_id=stay.id, room=booking.room, previous=move.previous, at=iso(move.created))


@router.post("/stays/{stay_id}/extend")
def extend(stay_id: str, body: Extend, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    stay, booking = open_stay(db, user, stay_id)
    if body.departure <= booking.departure or body.departure.year > 2100:
        raise HTTPException(422, "Ngày gia hạn phải sau ngày trả phòng hiện tại")
    ensure_vacant(db, booking, booking.room, booking.arrival, body.departure)
    previous = booking.departure
    booking.departure = body.departure
    record(
        db,
        user,
        "stay_extended",
        stay,
        previous=previous.isoformat(),
        departure=body.departure.isoformat(),
    )
    db.commit()
    return dict(stay_id=stay.id, departure=booking.departure)


def bill(db, stay, booking, ts):
    plan = plan_for(db, stay, booking)
    result = charges(plan.tariff, stay.arrival_at, ts, in_house=True)
    sales = [
        sale_line(s)
        for s in db.scalars(
            select(Sale)
            .filter_by(hotel_id=stay.hotel_id, stay_id=stay.id)
            .order_by(Sale.created, Sale.id)
        )
    ]
    result["lines"].extend(sales)
    service_vnd = sum(s["total_vnd"] for s in sales)
    moves = db.execute(
        select(RoomMove, Room.code)
        .join(Room, Room.id == RoomMove.destination)
        .where(
            RoomMove.hotel_id == stay.hotel_id,
            Room.hotel_id == stay.hotel_id,
            RoomMove.stay_id == stay.id,
        )
        .order_by(RoomMove.created, RoomMove.id)
    )
    return result | dict(
        stay_id=stay.id,
        original_room=plan.original_room,
        room=booking.room,
        transfers=[dict(previous=m.previous, room=code, at=iso(m.created)) for m, code in moves],
        service_vnd=service_vnd,
        total_vnd=result["room_vnd"] + service_vnd,
    )


@router.get("/stays/{stay_id}/bill")
def preview(stay_id: str, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    stay, booking = open_stay(db, user, stay_id)
    result = bill(db, stay, booking, now())
    record(db, user, "bill_previewed", stay)
    db.commit()
    return result


def close_stay(db, user, stay, booking, body, ts):
    data = bill(db, stay, booking, ts)
    if body.expected_total_vnd is not None and data["total_vnd"] != body.expected_total_vnd:
        raise HTTPException(409, "Tổng tiền đã thay đổi. Kiểm tra lại tạm tính.")
    hotel = db.scalar(select(Hotel).filter_by(hotel_id=user.hotel_id))
    guest = unseal(booking.name_enc)
    header = dict(
        hotel=hotel.name if hotel else user.hotel_id,
        address=hotel.address if hotel else "",
        phone=hotel.phone if hotel else "",
        guest=guest,
        reference=booking.reference,
        **{
            k: data[k]
            for k in ("arrival", "departure", "room", "original_room", "mode", "transfers")
        },
    )
    invoice = Invoice(
        hotel_id=user.hotel_id,
        stay_id=stay.id,
        issuer=user.id,
        issued=ts,
        header_enc=seal(header),
        lines=data["lines"],
        room_vnd=data["room_vnd"],
        service_vnd=data["service_vnd"],
        debtor_kind=body.debtor_kind,
        debtor_enc=seal(body.debtor_name or guest),
        due_date=body.due_date or datetime.fromtimestamp(ts, VN).date(),
    )
    db.add(invoice)
    record(db, user, "invoice_issued", invoice, stay_id=stay.id, total_vnd=data["total_vnd"])
    for payment in body.payments:
        post_voucher(db, user, payment, ts, invoice)
    booking.status = "checked_out"
    stay.closed_at, stay.token_hash = ts, None
    record(db, user, "checked_out", stay, invoice_id=invoice.id, balance_vnd=invoice.balance)
    return details(db, invoice)
