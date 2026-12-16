from datetime import datetime, time, timedelta
from typing import Annotated

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from app.audit_retention.events import log
from app.config import DEMO, VN
from app.db import scoped, seal, unseal
from app.models import Booking, Stay

from .models import Customer, ReservationGuest, Room, RoomType

Key = Annotated[str, Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_.-]+$")]
Money = Annotated[int, Field(strict=True, ge=0, le=1_000_000_000_000)]
Label = Annotated[str, Field(min_length=1, max_length=80)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


def record(db, user, action, row, **details):
    db.flush()
    log(db, user.hotel_id, user.id, action, row.id, **details)


def viewed(db, user, action, result, subject=None):
    # Store a trace of sensitive reads without copying names, financial references or notes.
    log(db, user.hotel_id, user.id, action, subject or user.hotel_id)
    db.commit()
    return result


def period(start, end):
    if not 2000 <= start.year <= end.year <= 2100 or not 0 <= (end - start).days <= 365:
        raise HTTPException(422, "Chọn từ 1 đến 366 ngày trong giai đoạn 2000–2100")
    return (
        int(datetime.combine(start, time.min, VN).timestamp()),
        int(datetime.combine(end + timedelta(days=1), time.min, VN).timestamp()),
    )


def link_guest(db, booking):
    customer = Customer(
        hotel_id=booking.hotel_id,
        details_enc=seal(
            {
                "name": unseal(booking.name_enc),
                "phone": None,
                "email": None,
            }
        ),
    )
    db.add(customer)
    db.flush()
    db.add(
        ReservationGuest(hotel_id=booking.hotel_id, booking_id=booking.id, customer_id=customer.id)
    )


def room_error(db, hotel, code, guests):
    room = db.scalar(select(Room).filter_by(hotel_id=hotel, code=code))
    if room is None:
        # The original web demo and import fixtures use free-form PMS room codes.
        if DEMO and hotel == "demo":
            return None
        return "unknown_room"
    if not room.active:
        return "room_disabled"
    if guests > scoped(db, RoomType, hotel, room.room_type_id).capacity:
        return "room_capacity"
    return None


def ensure_vacant(db, booking, code, start, end):
    if reason := room_error(db, booking.hotel_id, code, booking.guests):
        raise HTTPException(409, reason)
    busy = (
        select(Booking.id)
        .filter_by(hotel_id=booking.hotel_id, room=code)
        .where(
            Booking.id != booking.id,
            (Booking.status == "checked_in")
            | (
                (Booking.status == "reserved")
                & (Booking.arrival < end)
                & (Booking.departure > start)
            ),
        )
    )
    if db.scalar(busy.limit(1)):
        raise HTTPException(409, "room_overlap")


def open_stay(db, user, stay_id):
    stay = scoped(db, Stay, user.hotel_id, stay_id, True)
    booking = scoped(db, Booking, user.hotel_id, stay.booking_id, True)
    if stay.closed_at or booking.status != "checked_in":
        raise HTTPException(409, "Lượt lưu trú đã đóng")
    return stay, booking
