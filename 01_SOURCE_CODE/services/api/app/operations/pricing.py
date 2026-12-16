from datetime import datetime, time, timedelta
from typing import Literal

from fastapi import HTTPException
from sqlalchemy import select

from app.config import DEMO, VN, iso

from .models import Rate, Room, StayRate

Mode = Literal["hourly", "overnight", "daily"]


def tariff(db, hotel, code, mode, arrival, agreed=None):
    room = db.scalar(select(Room).filter_by(hotel_id=hotel, code=code))
    rows = []
    if room:
        rows = db.scalars(
            select(Rate)
            .filter_by(hotel_id=hotel, room_type_id=room.room_type_id, mode=mode, active=True)
            .order_by(Rate.valid_from.desc())
        ).all()
    rules = [
        dict(
            rate_id=r.id,
            start=r.valid_from.isoformat(),
            end=r.valid_until.isoformat() if r.valid_until else None,
            price_vnd=r.price_vnd,
            included_hours=r.included_hours,
            checkout_hour=r.checkout_hour,
            overtime_vnd=r.overtime_vnd,
            weekend_percent=r.weekend_percent,
            grace_minutes=r.grace_minutes,
        )
        for r in rows
    ]
    if (
        not rules
        and mode == "daily"
        and (agreed is not None or (DEMO and hotel == "demo" and not room))
    ):
        rules.append(
            dict(
                rate_id=None,
                start="1970-01-01",
                end=None,
                price_vnd=0,
                included_hours=24,
                checkout_hour=12,
                overtime_vnd=0,
                weekend_percent=0,
                grace_minutes=0,
            )
        )
    snapshot = dict(mode=mode, agreed_vnd=agreed if mode == "daily" else None, rules=rules)
    resolve(snapshot, datetime.fromtimestamp(arrival, VN).date())
    return snapshot


def resolve(snapshot, day, previous=None):
    key = day.isoformat()
    for rule in snapshot["rules"]:
        if rule["start"] <= key and (rule["end"] is None or key <= rule["end"]):
            return rule
    if previous is not None:
        return previous
    raise HTTPException(409, f"Thiếu giá {snapshot['mode']} cho ngày {key}")


def start_rate(db, stay, booking, mode):
    plan = StayRate(
        hotel_id=stay.hotel_id,
        stay_id=stay.id,
        original_room=booking.room,
        tariff=tariff(db, stay.hotel_id, booking.room, mode, stay.arrival_at, booking.price_vnd),
    )
    db.add(plan)
    return plan


def charges(snapshot, arrival, departure, *, in_house=False):
    if departure < arrival or departure - arrival > 3660 * 86400:
        raise HTTPException(422, "Thời gian tính tiền không hợp lệ")
    start, end = (datetime.fromtimestamp(t, VN) for t in (arrival, departure))
    first, mode = start.date(), snapshot["mode"]
    rule = resolve(snapshot, first)
    hourly = mode == "hourly"
    # An overnight arrival before the morning cutoff ends that same morning.
    same_morning = mode == "overnight" and start.hour < rule["checkout_hour"]
    nights = 1 if hourly else max(1, (end.date() - first).days + int(same_morning))
    lines = []
    for index in range(nights):
        day = first + timedelta(days=index)
        rule = resolve(snapshot, day, rule if in_house else None)
        carried = bool(rule["end"] and day.isoformat() > rule["end"])
        agreed = snapshot["agreed_vnd"]
        price = agreed if agreed is not None else rule["price_vnd"]
        weekend = (
            (price * rule["weekend_percent"] + 50) // 100
            if day.weekday() >= 5 and agreed is None
            else 0
        )
        lines.append(
            dict(
                kind="room",
                name={"daily": "Theo ngày", "overnight": "Qua đêm", "hourly": "Gói giờ"}[mode],
                date=day.isoformat(),
                rate_id=rule["rate_id"],
                quantity=1,
                price_vnd=price,
                weekend_vnd=weekend,
                total_vnd=price + weekend,
                rate_carried_forward=carried,
            )
        )
    if hourly:
        cutoff = start + timedelta(hours=rule["included_hours"])
    else:
        cutoff = datetime.combine(
            first + timedelta(days=nights - int(same_morning)), time(rule["checkout_hour"]), VN
        )
    excess = departure - int(cutoff.timestamp()) - rule["grace_minutes"] * 60
    if excess > 0:
        hours = (excess + 3599) // 3600
        lines.append(
            dict(
                kind="overtime",
                name="Quá giờ",
                quantity=hours,
                price_vnd=rule["overtime_vnd"],
                total_vnd=hours * rule["overtime_vnd"],
            )
        )
    return dict(
        mode=mode,
        arrival=iso(arrival),
        departure=iso(departure),
        cutoff=cutoff.isoformat(),
        lines=lines,
        room_vnd=sum(line["total_vnd"] for line in lines),
    )
