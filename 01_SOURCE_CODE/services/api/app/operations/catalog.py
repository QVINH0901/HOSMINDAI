from datetime import date, datetime

from fastapi import APIRouter, HTTPException
from pydantic import AwareDatetime, Field, model_validator
from sqlalchemy import select

from app.auth_tenant.access import Desk, Manager, Staff
from app.config import VN
from app.db import DB, lock_hotel, scoped
from app.models import Booking

from .common import Input, Label, Money, record
from .models import Floor, Hotel, Rate, Room, RoomType
from .pricing import Mode, charges, tariff

router = APIRouter(tags=["Cơ sở, phòng và giá"])


class Profile(Input):
    name: str = Field(min_length=1, max_length=140)
    address: str = Field(min_length=1, max_length=300)
    phone: str = Field(min_length=1, max_length=32)


class FloorData(Input):
    number: int = Field(ge=-10, le=200)
    name: Label


class TypeData(Input):
    name: Label
    capacity: int = Field(ge=1, le=50)


class RoomData(Input):
    code: str = Field(min_length=1, max_length=24)
    floor_id: str
    room_type_id: str
    active: bool = True


class RateData(Input):
    room_type_id: str
    mode: Mode
    price_vnd: Money
    valid_from: date = date(2000, 1, 1)
    valid_until: date | None = None
    included_hours: int = Field(default=1, ge=1, le=24)
    checkout_hour: int = Field(default=12, ge=0, le=23)
    overtime_vnd: Money
    weekend_percent: int = Field(default=0, ge=0, le=300)
    grace_minutes: int = Field(default=0, ge=0, le=120)
    active: bool = True

    @model_validator(mode="after")
    def interval(self):
        if self.valid_until and self.valid_until < self.valid_from:
            raise ValueError("Ngày kết thúc trước ngày hiệu lực")
        return self


class Quote(Input):
    room_id: str
    mode: Mode
    arrival: AwareDatetime
    departure: AwareDatetime


def view(row, schema):
    return {"id": row.id, **schema.model_validate(row, from_attributes=True).model_dump()}


def save(db, user, model, body, key):
    hotel = user.hotel_id
    lock_hotel(db, hotel)
    row = scoped(db, model, hotel, key, True) if key else model(hotel_id=hotel)
    if model in (Room, Rate):
        scoped(db, RoomType, hotel, body.room_type_id)
    if model is Room:
        scoped(db, Floor, hotel, body.floor_id)
        body.code = body.code.upper()
        if key and body.code != row.code:
            raise HTTPException(409, "Mã phòng được giữ cố định để tra cứu lịch sử")
        if key and (not body.active or row.room_type_id != body.room_type_id):
            if db.scalar(
                select(Booking.id)
                .filter_by(hotel_id=hotel, room=row.code)
                .where(Booking.status != "checked_out")
                .limit(1)
            ):
                raise HTTPException(409, "Phòng còn đơn hoặc khách đang ở")
    if model is RoomType and key and body.capacity < row.capacity:
        codes = select(Room.code).filter_by(hotel_id=hotel, room_type_id=key)
        if db.scalar(
            select(Booking.id)
            .filter_by(hotel_id=hotel)
            .where(
                Booking.room.in_(codes),
                Booking.guests > body.capacity,
                Booking.status != "checked_out",
            )
            .limit(1)
        ):
            raise HTTPException(409, "Sức chứa mới thấp hơn số khách đã đặt")
    for field, value in body.model_dump().items():
        setattr(row, field, value)
    db.add(row)
    record(db, user, model.__tablename__ + ("_updated" if key else "_created"), row)
    db.commit()
    return view(row, type(body))


@router.get("/hotel")
def profile(db: DB, user: Staff):
    row = db.scalar(select(Hotel).filter_by(hotel_id=user.hotel_id))
    return view(row, Profile) if row else None


@router.put("/hotel")
def update_profile(body: Profile, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    return save(
        db, user, Hotel, body, db.scalar(select(Hotel.id).filter_by(hotel_id=user.hotel_id))
    )


@router.get("/floors")
def floors(db: DB, user: Staff):
    return [
        view(r, FloorData)
        for r in db.scalars(select(Floor).filter_by(hotel_id=user.hotel_id).order_by(Floor.number))
    ]


@router.post("/floors", status_code=201)
def create_floor(body: FloorData, db: DB, user: Manager):
    return save(db, user, Floor, body, None)


@router.put("/floors/{floor_id}")
def edit_floor(floor_id: str, body: FloorData, db: DB, user: Manager):
    return save(db, user, Floor, body, floor_id)


@router.get("/room-types")
def types(db: DB, user: Staff):
    return [
        view(r, TypeData)
        for r in db.scalars(
            select(RoomType).filter_by(hotel_id=user.hotel_id).order_by(RoomType.name)
        )
    ]


@router.post("/room-types", status_code=201)
def create_type(body: TypeData, db: DB, user: Manager):
    return save(db, user, RoomType, body, None)


@router.put("/room-types/{type_id}")
def edit_type(type_id: str, body: TypeData, db: DB, user: Manager):
    return save(db, user, RoomType, body, type_id)


@router.get("/rooms")
def rooms(db: DB, user: Staff, day: date | None = None, floor_id: str | None = None):
    today = datetime.now(VN).date()
    day = day or today
    q = select(Room).filter_by(hotel_id=user.hotel_id)
    if floor_id:
        q = q.filter_by(floor_id=floor_id)
    bookings = (
        select(Booking.room, Booking.status)
        .filter_by(hotel_id=user.hotel_id)
        .where(
            Booking.status != "checked_out",
            ((Booking.arrival <= day) & (Booking.departure > day))
            | ((Booking.status == "checked_in") & (day == today)),
        )
    )
    states = {}
    for code, state in db.execute(bookings):
        if states.get(code) != "checked_in":
            states[code] = state
    return [
        view(r, RoomData) | {"status": states.get(r.code, "available") if r.active else "disabled"}
        for r in db.scalars(q.order_by(Room.code))
    ]


@router.post("/rooms", status_code=201)
def create_room(body: RoomData, db: DB, user: Manager):
    return save(db, user, Room, body, None)


@router.put("/rooms/{room_id}")
def edit_room(room_id: str, body: RoomData, db: DB, user: Manager):
    return save(db, user, Room, body, room_id)


@router.get("/rates")
def rates(db: DB, user: Desk, room_type_id: str | None = None):
    q = select(Rate).filter_by(hotel_id=user.hotel_id)
    if room_type_id:
        q = q.filter_by(room_type_id=room_type_id)
    return [view(r, RateData) for r in db.scalars(q.order_by(Rate.valid_from.desc(), Rate.mode))]


@router.post("/rates", status_code=201)
def create_rate(body: RateData, db: DB, user: Manager):
    return save(db, user, Rate, body, None)


@router.put("/rates/{rate_id}")
def edit_rate(rate_id: str, body: RateData, db: DB, user: Manager):
    return save(db, user, Rate, body, rate_id)


@router.post("/rates/quote")
def quote(body: Quote, db: DB, user: Desk):
    room = scoped(db, Room, user.hotel_id, body.room_id)
    start, end = int(body.arrival.timestamp()), int(body.departure.timestamp())
    if (
        not (2000 <= body.arrival.year <= 2100 and 2000 <= body.departure.year <= 2100)
        or start >= end
    ):
        raise HTTPException(422, "Khoảng thời gian không hợp lệ")
    return charges(tariff(db, user.hotel_id, room.code, body.mode, start), start, end)
