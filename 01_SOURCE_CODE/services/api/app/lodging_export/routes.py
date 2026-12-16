import csv
from datetime import date
from io import StringIO

from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select

from app.audit_retention.events import log
from app.auth_tenant.access import Desk
from app.config import iso, now
from app.db import DB, lock_hotel, scoped, unseal
from app.models import Booking, Stay
from app.operations.common import open_stay
from app.operations.stays import Checkout, close_stay

router = APIRouter(prefix="/stays", tags=["Tạm trú"])
HEADERS = [
    "Họ tên",
    "Giới tính",
    "Ngày sinh",
    "Quốc tịch",
    "Số hộ chiếu",
    "Thời gian dự kiến tạm trú tại cơ sở",
]


def status(s):
    return dict(
        id=s.id,
        booking_id=s.booking_id,
        arrived_at=iso(s.arrival_at),
        closed_at=iso(s.closed_at),
        paper_reminder_at=iso(s.due),
        seconds_remaining=None if s.declared_at else max(s.due - now(), 0),
        declare_online_now=not bool(s.declared_at),
        exported_at=iso(s.exported_at),
        declared_at=iso(s.declared_at),
        declared_by=s.declared_by,
    )


@router.get("")
def list_stays(user: Desk, db: DB):
    return [
        status(s)
        for s in db.scalars(
            select(Stay).filter_by(hotel_id=user.hotel_id).order_by(Stay.due.desc())
        )
    ]


@router.get("/{stay_id}/declaration.csv")
def export(stay_id: str, user: Desk, db: DB, include_permit: bool = False):
    stay = scoped(db, Stay, user.hotel_id, stay_id)
    booking = scoped(db, Booking, user.hotel_id, stay.booking_id)
    fields = unseal(stay.identity_enc)
    output = StringIO(newline="")
    writer = csv.writer(output)
    headers = HEADERS.copy()
    values = [
        fields["full_name"],
        {"M": "Nam", "F": "Nữ", "X": "Khác"}[fields["sex"]],
        date.fromisoformat(fields["birth_date"]).strftime("%d/%m/%Y"),
        fields["nationality"],
        fields["passport_number"],
        f"{booking.arrival:%d/%m/%Y} - {booking.departure:%d/%m/%Y}",
    ]
    if include_permit:
        if not fields.get("permit_until"):
            raise HTTPException(409, "Chưa có hạn tạm trú đã đối chiếu. Chọn bản sáu cột.")
        headers.insert(5, "Thời hạn chứng nhận, gia hạn hoặc thẻ tạm trú")
        values.insert(5, date.fromisoformat(fields["permit_until"]).strftime("%d/%m/%Y"))
    writer.writerows([headers, values])
    stay.exported_at = now()
    log(db, user.hotel_id, user.id, "declaration_exported", stay.id, include_permit=include_permit)
    db.commit()
    return Response(
        output.getvalue().encode("utf-8-sig"),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="declaration.csv"'},
    )


@router.post("/{stay_id}/declared")
def declared(stay_id: str, user: Desk, db: DB):
    stay = scoped(db, Stay, user.hotel_id, stay_id, True)
    if stay.declared_at:
        raise HTTPException(409, "Đã ghi nhận khai báo")
    stay.declared_at = now()
    stay.declared_by = user.id
    log(db, user.hotel_id, user.id, "declared_by_staff", stay.id)
    db.commit()
    return status(stay)


@router.post("/{stay_id}/checkout")
def checkout(stay_id: str, user: Desk, db: DB, body: Checkout | None = None):
    lock_hotel(db, user.hotel_id)
    stay, booking = open_stay(db, user, stay_id)
    invoice = close_stay(db, user, stay, booking, body or Checkout(), now())
    db.commit()
    return status(stay) | {"invoice": invoice}
