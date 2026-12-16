import secrets
from datetime import date, datetime, timedelta
from time import time_ns
from typing import Literal

from fastapi import APIRouter, HTTPException, UploadFile
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, ValidationError, model_validator
from sqlalchemy import select, update

from app.audit_retention.events import log
from app.auth_tenant.access import Desk, digest
from app.checkin.mrz_check import parse_td3
from app.config import DEMO, TTL, VN, cipher, iso, now
from app.db import DB, lock_hotel, scoped, seal, uid, unseal
from app.models import Booking, ExperimentMetric, Scan, Stay
from app.operations.common import ensure_vacant
from app.operations.pricing import Mode, start_rate
from worker.ocr.reader import read_image
from worker.retention.cleanup import discard, path_for

router = APIRouter(prefix="/checkin", tags=["Hộ chiếu TD3"])


class MRZ(BaseModel):
    line1: str = Field(max_length=44)
    line2: str = Field(max_length=44)


@router.post("/{booking_id}/start")
def start_measurement(booking_id: str, user: Desk, db: DB):
    booking = scoped(db, Booking, user.hotel_id, booking_id)
    if booking.status != "reserved":
        raise HTTPException(409, "Đơn không còn chờ nhận phòng")
    ts = now()
    recent = db.scalar(
        select(ExperimentMetric)
        .where(
            ExperimentMetric.hotel_id == user.hotel_id,
            ExperimentMetric.booking_id == booking_id,
            ExperimentMetric.kind == "checkin",
            ExperimentMetric.completed_at.is_(None),
            ExperimentMetric.expires_at > ts,
            ExperimentMetric.started_at >= ts - 30,
        )
        .order_by(ExperimentMetric.started_at.desc())
        .limit(1)
    )
    if recent:
        return {
            "measurement_id": recent.measurement_id,
            "started_at": iso(recent.started_at),
            "expires_at": iso(recent.expires_at),
        }
    started_ms = time_ns() // 1_000_000
    row = ExperimentMetric(
        hotel_id=user.hotel_id,
        kind="checkin",
        occurred_at=ts,
        measurement_id=secrets.token_hex(16),
        booking_id=booking_id,
        started_at=ts,
        started_at_ms=started_ms,
        expires_at=ts + 21600,
    )
    db.add(row)
    db.commit()
    return {
        "measurement_id": row.measurement_id,
        "started_at": iso(ts),
        "expires_at": iso(row.expires_at),
    }


@router.post("/check")
def validate_mrz(body: MRZ, user: Desk):
    try:
        return parse_td3(body.line1, body.line2)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post("/{booking_id}/scan")
def scan(booking_id: str, file: UploadFile, user: Desk, db: DB):
    booking = scoped(db, Booking, user.hotel_id, booking_id)
    if booking.status != "reserved":
        raise HTTPException(409, "Đơn không còn ở trạng thái chờ nhận phòng")
    raw = file.file.read(8_000_001)
    file.file.close()
    if len(raw) > 8_000_000:
        raise HTTPException(413, "Ảnh tối đa 8 MB")
    try:
        result = read_image(raw)
    except ValueError as exc:
        raise HTTPException(422, {"reason": str(exc), "action": "retake_or_manual"}) from exc
    active = db.scalar(
        update(Booking)
        .where(
            Booking.id == booking_id,
            Booking.hotel_id == user.hotel_id,
            Booking.status == "reserved",
        )
        .values(status="reserved")
        .returning(Booking.id)
    )
    if not active:
        raise HTTPException(409, "Đơn đã nhận phòng")
    row = Scan(
        id=uid(),
        hotel_id=user.hotel_id,
        booking_id=booking_id,
        result_enc=seal(result["fields"]),
        expires=now() + TTL,
    )
    db.add(row)
    log(
        db,
        user.hotel_id,
        user.id,
        "scan_review",
        row.id,
        booking_id=booking_id,
        checks=result["all_checks_pass"],
    )
    try:
        path_for(row).write_bytes(cipher.encrypt(raw))
        db.commit()
    except Exception:
        path_for(row).unlink(missing_ok=True)
        raise
    return dict(scan_id=row.id, expires=iso(row.expires), **result)


class Identity(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    full_name: str = Field(min_length=1, max_length=150, pattern=r"^[\p{L}][\p{L}\p{M} .'-]*$")
    birth_date: date
    sex: Literal["M", "F", "X"]
    nationality: str = Field(pattern="^[A-Z]{3}$")
    passport_number: str = Field(pattern="^[A-Z0-9]{1,20}$")
    expiry_date: date

    @model_validator(mode="after")
    def valid(self):
        if self.birth_date > datetime.now(VN).date() or self.expiry_date <= self.birth_date:
            raise ValueError("Kiểm tra ngày sinh và ngày hết hạn")
        return self


class Review(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "examples": [
                {
                    "scan_id": "MA_QUET_TRA_VE",
                    "reviewed": True,
                    "permit_until": "2027-01-31",
                    "corrections": {},
                },
                {
                    "reviewed": True,
                    "permit_until": "2027-01-31",
                    "corrections": {
                        "full_name": "SAMPLE BLUE",
                        "passport_number": "G12345678",
                        "nationality": "UTO",
                        "birth_date": "1999-03-07",
                        "expiry_date": "2031-02-02",
                        "sex": "M",
                    },
                },
            ]
        },
    )
    scan_id: str | None = Field(
        default=None, description="Mã từ /scan. Bỏ qua khi nhập tay cả sáu trường."
    )
    reviewed: Literal[True] = Field(description="Nhân viên đã đối chiếu giấy tờ gốc.")
    corrections: dict[str, str] = Field(default_factory=dict, examples=[{}])
    permit_until: date | None = Field(
        default=None,
        description="Hạn tạm trú do nhân viên đối chiếu riêng. Không lấy từ hạn hộ chiếu.",
    )
    arrived_at: AwareDatetime | None = None
    rate_mode: Mode = "daily"
    measurement_id: str | None = Field(default=None, pattern=r"^[a-f0-9]{32}$")


@router.post("/{booking_id}/confirm", status_code=201)
def confirm(booking_id: str, body: Review, user: Desk, db: DB):
    lock_hotel(db, user.hotel_id)
    booking = db.scalar(
        update(Booking)
        .where(
            Booking.id == booking_id,
            Booking.hotel_id == user.hotel_id,
            Booking.status == "reserved",
        )
        .values(status="checked_in")
        .returning(Booking)
    )
    if not booking:
        raise HTTPException(409, "Không tìm thấy đơn đang chờ nhận phòng")
    ts = now()
    arrival = int(body.arrived_at.timestamp()) if body.arrived_at else ts
    if arrival > ts or arrival <= 0:
        raise HTTPException(422, "Thời điểm đến không hợp lệ")
    day = datetime.fromtimestamp(arrival, VN).date()
    ensure_vacant(
        db,
        booking,
        booking.room,
        min(day, booking.arrival),
        max(day + timedelta(days=1), booking.departure),
    )
    original = {}
    if body.scan_id:
        scan = scoped(db, Scan, user.hotel_id, body.scan_id, True)
        if scan.booking_id != booking_id or scan.expires <= ts or not path_for(scan).exists():
            raise HTTPException(409, "Ảnh hết hạn hoặc không thuộc đơn")
        original = unseal(scan.result_enc)
    try:
        identity = Identity.model_validate(original | body.corrections).model_dump(mode="json")
    except ValidationError as exc:
        raise HTTPException(422, {"review_fields": [e["loc"] for e in exc.errors()]}) from exc
    identity["permit_until"] = body.permit_until.isoformat() if body.permit_until else None
    measurement = None
    if body.measurement_id:
        measurement = db.scalar(
            select(ExperimentMetric)
            .where(
                ExperimentMetric.hotel_id == user.hotel_id,
                ExperimentMetric.measurement_id == body.measurement_id,
                ExperimentMetric.booking_id == booking_id,
                ExperimentMetric.kind == "checkin",
                ExperimentMetric.completed_at.is_(None),
                ExperimentMetric.expires_at > ts,
            )
            .with_for_update()
        )
        if not measurement:
            raise HTTPException(409, "Mốc bắt đầu đo đã hết hạn hoặc không khớp lượt nhận phòng")
    token = secrets.token_urlsafe(32)
    stay = Stay(
        id=uid(),
        hotel_id=user.hotel_id,
        booking_id=booking_id,
        identity_enc=seal(identity),
        confirmed_by=user.id,
        confirmed_at=ts,
        arrival_at=arrival,
        due=arrival + 43200,
        token_hash=digest(token),
    )
    db.add(stay)
    log(
        db,
        user.hotel_id,
        user.id,
        "checkin_confirmed",
        stay.id,
        source="ocr" if original else "manual",
        booking_id=booking.id,
        changed_fields=sorted(k for k in body.corrections if original.get(k) != identity[k]),
    )
    db.flush()
    start_rate(db, stay, booking, body.rate_mode)
    db.flush()
    if measurement is None:
        measurement = ExperimentMetric(
            hotel_id=user.hotel_id,
            kind="checkin",
            occurred_at=ts,
            booking_id=booking_id,
            details={"timing": "start_event_unavailable"},
        )
        db.add(measurement)
    completed_ms = time_ns() // 1_000_000
    recognized = list(Identity.model_fields) if body.scan_id else []
    measurement.completed_at = ts
    measurement.completed_at_ms = completed_ms
    measurement.duration_ms = (
        max(0, completed_ms - measurement.started_at_ms)
        if measurement.started_at_ms is not None
        else None
    )
    measurement.field_total = len(recognized)
    measurement.field_correct = sum(original.get(key) == identity[key] for key in recognized)
    measurement.source = "ocr" if body.scan_id else "manual"
    measurement.data_origin = "synthetic_demo" if DEMO else "hotel_observation"
    for pending in db.scalars(
        select(Scan).filter_by(booking_id=booking_id, hotel_id=user.hotel_id).with_for_update()
    ):
        discard(db, pending, user.id, "confirmed")
    db.commit()
    return dict(
        stay_id=stay.id,
        guest_token=token,
        arrival=iso(arrival),
        declared=False,
        declare_online_now=True,
        paper_reminder_at=iso(stay.due),
        seconds_remaining=max(0, stay.due - ts),
    )
