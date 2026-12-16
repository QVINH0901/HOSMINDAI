import csv
import hashlib
import io
import json
import unicodedata
from datetime import date, datetime
from zipfile import ZipFile

from fastapi import APIRouter, Form, HTTPException, UploadFile
from openpyxl import load_workbook
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator
from sqlalchemy import select

from app.audit_retention.events import log
from app.auth_tenant.access import Desk
from app.config import iso, now
from app.db import DB, lock_hotel, scoped, seal, unseal
from app.models import Booking, ImportBatch
from app.operations.common import link_guest, room_error

router = APIRouter(prefix="/bookings", tags=["Đặt phòng"])


class BookingInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    source: str = Field(min_length=1, max_length=48, default="DIRECT")
    reference: str = Field(min_length=1, max_length=96)
    guest_name: str = Field(min_length=1, max_length=140)
    room: str = Field(min_length=1, max_length=24)
    arrival: date
    departure: date
    guests: int = Field(ge=1, le=50)
    price_vnd: int | None = Field(default=None, ge=0, le=2_000_000_000)

    @model_validator(mode="after")
    def check(self):
        if self.arrival >= self.departure:
            raise ValueError("Ngày đi phải sau ngày đến")
        for key in ["source", "reference", "room"]:
            setattr(self, key, getattr(self, key).upper())
        return self


def public(row):
    return dict(
        id=row.id,
        source=row.source,
        reference=row.reference,
        guest_name=unseal(row.name_enc),
        room=row.room,
        arrival=row.arrival,
        departure=row.departure,
        guests=row.guests,
        price_vnd=row.price_vnd,
        status=row.status,
        batch_id=row.batch_id,
    )


def conflict(db, hotel, x, others):
    if reason := room_error(db, hotel, x.room, x.guests):
        return reason
    same = select(Booking.id).filter_by(hotel_id=hotel, source=x.source, reference=x.reference)
    busy = (
        select(Booking.id)
        .filter_by(hotel_id=hotel, room=x.room)
        .where(
            Booking.status != "checked_out",
            Booking.arrival < x.departure,
            Booking.departure > x.arrival,
        )
    )
    if db.scalar(same) or any((i.source, i.reference) == (x.source, x.reference) for i in others):
        return "duplicate_reference"
    if db.scalar(busy) or any(
        i.room == x.room and i.arrival < x.departure and x.arrival < i.departure for i in others
    ):
        return "room_overlap"
    return None


def save(db, user, x, batch=None):
    b = Booking(
        hotel_id=user.hotel_id,
        batch_id=batch,
        name_enc=seal(x.guest_name),
        **x.model_dump(exclude={"guest_name"}),
    )
    db.add(b)
    db.flush()
    link_guest(db, b)
    log(db, b.hotel_id, user.id, "booking_created", b.id, batch=batch)
    return b


@router.post("", status_code=201)
def create(x: BookingInput, user: Desk, db: DB):
    lock_hotel(db, user.hotel_id)
    if reason := conflict(db, user.hotel_id, x, []):
        raise HTTPException(409, reason)
    row = save(db, user, x)
    db.commit()
    return public(row)


@router.get("")
def listing(user: Desk, db: DB, offset: int = 0):
    rows = db.scalars(
        select(Booking)
        .filter_by(hotel_id=user.hotel_id)
        .order_by(Booking.arrival, Booking.room)
        .offset(max(offset, 0))
        .limit(500)
    )
    return [public(row) for row in rows]


ALIASES = {
    "ma dat phong": "reference",
    "booking id": "reference",
    "reservation id": "reference",
    "nguon": "source",
    "ten khach": "guest_name",
    "guest name": "guest_name",
    "phong": "room",
    "so phong": "room",
    "room number": "room",
    "ngay den": "arrival",
    "check in": "arrival",
    "ngay di": "departure",
    "check out": "departure",
    "so khach": "guests",
    "gia": "price_vnd",
}


def normalized(label):
    text = unicodedata.normalize("NFD", label.lower().replace("đ", "d").replace("-", " "))
    text = "".join(c for c in text if not unicodedata.combining(c))
    return ALIASES.get(text, text.replace(" ", "_"))


def cell(value):
    if isinstance(value, datetime):
        return value.date().isoformat()
    return "" if value is None else str(value).strip()


def read_table(filename, raw):
    if filename.lower().endswith(".csv"):
        text = raw.decode("utf-8-sig")
        sep = ";" if text.splitlines()[0].count(";") > text.splitlines()[0].count(",") else ","
        yield from csv.reader(io.StringIO(text), delimiter=sep, strict=True)
    elif filename.lower().endswith(".xlsx"):
        buf = io.BytesIO(raw)
        with ZipFile(buf) as z:
            if len(z.infolist()) > 200 or sum(i.file_size for i in z.infolist()) > 20_000_000:
                raise ValueError("XLSX quá lớn")
        book = load_workbook(buf, read_only=True, data_only=True, keep_links=False)
        try:
            sheet = book.worksheets[0]
            if (sheet.max_column or 0) > 100 or (sheet.max_row or 0) > 1001:
                raise ValueError("Giới hạn 1.000 dòng, 100 cột")
            yield from sheet.iter_rows(values_only=True)
        finally:
            book.close()
    else:
        raise ValueError("Chỉ hỗ trợ CSV hoặc XLSX")


def parse_table(file, mapping):
    raw = file.file.read(4_000_001)
    if len(raw) > 4_000_000:
        raise HTTPException(413, "Tệp tối đa 4 MB")
    try:
        columns = json.loads(mapping)
        table = read_table(file.filename or "", raw)
        keys = [cell(k) for k in next(table)]
        fields = [columns.get(k, normalized(k)) for k in keys]
        known = [k for k in fields if k in BookingInput.model_fields]
        required = {"source", "reference", "guest_name", "room", "guests", "arrival", "departure"}
        if len(known) != len(set(known)) or not required.issubset(known):
            raise HTTPException(422, {"check_mapping": sorted(required), "headers": keys[:100]})
        records = []
        for line, row in enumerate(table, 2):
            if line > 1001 or len(row) > 100:
                raise HTTPException(413, "Tối đa 1.000 dòng và 100 cột")
            if not any(cell(c) for c in row):
                continue
            record = {k: cell(v) for k, v in zip(fields, row) if k in known and cell(v)}
            records.append((line, record))
        if not records:
            raise ValueError("Tệp trống")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(422, "Kiểm tra CSV UTF-8, XLSX và mapping JSON") from exc
    return records, hashlib.sha256(raw).hexdigest()


@router.post("/import")
def preview(file: UploadFile, db: DB, user: Desk, mapping: str = Form("{}")):
    records, digest = parse_table(file, mapping)
    accepted = []
    results = []
    for line, row in records:
        try:
            for k in ["arrival", "departure"]:
                if "/" in row.get(k, ""):
                    row[k] = datetime.strptime(row[k], "%d/%m/%Y").date()
            if "source" not in row:
                raise ValueError("source")
            x = BookingInput.model_validate(row)
            reason = conflict(db, user.hotel_id, x, accepted)
            results.append(dict(line=line, error=reason, data=x.model_dump(mode="json")))
            if not reason:
                accepted.append(x)
        except ValidationError as exc:
            results.append(
                dict(
                    line=line, error=[{"field": e["loc"], "reason": e["msg"]} for e in exc.errors()]
                )
            )
        except ValueError:
            results.append(dict(line=line, error="invalid_date_or_source"))
    batch = ImportBatch(
        hotel_id=user.hotel_id,
        actor_id=user.id,
        digest=digest,
        expires=now() + 1800,
        rows_enc=seal([x.model_dump(mode="json") for x in accepted]),
        summary=[{"line": r["line"], "error": r["error"]} for r in results],
    )
    db.add(batch)
    db.flush()
    log(db, user.hotel_id, user.id, "import_preview", batch.id, accepted=len(accepted))
    db.commit()
    return dict(batch_id=batch.id, valid=len(accepted), rows=results, expires=iso(batch.expires))


@router.post("/import/{batch_id}/confirm")
def confirm(batch_id: str, user: Desk, db: DB):
    lock_hotel(db, user.hotel_id)
    batch = scoped(db, ImportBatch, user.hotel_id, batch_id, True)
    if batch.actor_id != user.id:
        raise HTTPException(403, "Cần người đã xem trước")
    if batch.confirmed_at or batch.expires <= now():
        raise HTTPException(409, "Lô đã nhập hoặc hết hạn")
    rows = unseal(batch.rows_enc)
    if not rows:
        raise HTTPException(422, "Không có dòng hợp lệ")
    ids = []
    for row in rows:
        x = BookingInput.model_validate(row)
        if reason := conflict(db, user.hotel_id, x, []):
            raise HTTPException(409, reason)
        ids.append(save(db, user, x, batch.id).id)
    batch.confirmed_at = now()
    batch.rows_enc = None
    log(db, user.hotel_id, user.id, "import_confirmed", batch.id, count=len(ids))
    db.commit()
    return dict(created=len(ids), booking_ids=ids)
