from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import Field, SecretStr, model_validator
from sqlalchemy import delete, select

from app.auth_tenant.access import Manager, Staff, hash_password
from app.config import iso, now
from app.db import DB, lock_hotel, scoped, seal, unseal
from app.models import Login, User

from .common import Input, Key, Money, record, viewed
from .models import Handover

router = APIRouter(tags=["Nhân sự và bàn giao"])
Kind = Literal["cash", "shift"]
DEPARTMENTS = {
    "manager": {"management"},
    "reception": {"reception"},
    "staff": {"housekeeping", "engineering"},
}


class StaffData(Input):
    role: Literal["manager", "reception", "staff"]
    department: Literal["management", "reception", "housekeeping", "engineering"]
    shift_start: int = Field(default=0, ge=0, le=23)
    shift_end: int = Field(default=24, ge=0, le=24)
    active: bool = True
    password: SecretStr | None = Field(default=None, min_length=12, max_length=256)

    @model_validator(mode="after")
    def check(self):
        if self.department not in DEPARTMENTS[self.role] or self.shift_start == self.shift_end:
            raise ValueError("Bộ phận hoặc ca trực không phù hợp")
        return self


class NewStaff(StaffData):
    username: Key
    password: SecretStr = Field(min_length=12, max_length=256)


def public(user):
    return dict(
        id=user.id,
        username=user.username,
        role=user.role,
        active=user.active,
        department=user.department,
        shift_start=user.shift_start,
        shift_end=user.shift_end,
    )


@router.get("/staff")
def staff(db: DB, user: Manager):
    return [
        public(p)
        for p in db.scalars(select(User).filter_by(hotel_id=user.hotel_id).order_by(User.username))
    ]


@router.post("/staff", status_code=201)
def create(body: NewStaff, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    person = User(
        hotel_id=user.hotel_id,
        password_hash=hash_password(body.password.get_secret_value()),
        **body.model_dump(exclude={"password"}),
    )
    db.add(person)
    record(db, user, "staff_created", person, role=person.role, department=person.department)
    db.commit()
    return public(person)


@router.put("/staff/{staff_id}")
def edit(staff_id: str, body: StaffData, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    person = scoped(db, User, user.hotel_id, staff_id, True)
    if person.id == user.id and (not body.active or body.role != "manager"):
        raise HTTPException(409, "Không thể tự khóa hoặc hạ quyền quản lý")
    revoke = (
        body.password is not None
        or not body.active
        or (person.role, person.department) != (body.role, body.department)
    )
    if not body.active or body.role == "staff":
        pending = select(Handover.id).filter_by(
            hotel_id=user.hotel_id, receiver=person.id, accepted=None
        )
        if body.active:
            pending = pending.filter_by(kind="cash")
        if db.scalar(pending.limit(1)):
            raise HTTPException(409, "Còn biên bản chờ người này nhận")
    for name, value in body.model_dump(exclude={"password"}).items():
        setattr(person, name, value)
    if body.password:
        person.password_hash = hash_password(body.password.get_secret_value())
    if revoke:
        db.execute(delete(Login).filter_by(hotel_id=user.hotel_id, user_id=person.id))
    record(
        db,
        user,
        "staff_updated",
        person,
        role=person.role,
        active=person.active,
        department=person.department,
        sessions_revoked=revoke,
    )
    db.commit()
    return public(person)


class HandOff(Input):
    request_id: Key
    kind: Kind
    receiver_id: str
    note: str = Field(min_length=1, max_length=1000)
    amount_vnd: Money | None = None


class Acceptance(Input):
    received_vnd: Money | None = None


def handover_view(row):
    return dict(
        id=row.id,
        request_id=row.request_id,
        kind=row.kind,
        sender_id=row.sender,
        receiver_id=row.receiver,
        note=unseal(row.note_enc),
        created=iso(row.created),
        accepted=iso(row.accepted),
        amount_vnd=row.amount_vnd,
        received_vnd=row.received_vnd,
        difference_vnd=None if row.received_vnd is None else row.received_vnd - row.amount_vnd,
    )


@router.get("/handovers/recipients")
def recipients(db: DB, user: Staff):
    q = select(User).filter_by(hotel_id=user.hotel_id, active=True).where(User.id != user.id)
    return [
        dict(id=p.id, username=p.username, department=p.department)
        for p in db.scalars(q.order_by(User.username))
    ]


@router.get("/handovers")
def history(db: DB, user: Staff, kind: Kind | None = None, pending: bool = False, offset: int = 0):
    q = select(Handover).filter_by(hotel_id=user.hotel_id)
    if user.role != "manager":
        q = q.where((Handover.sender == user.id) | (Handover.receiver == user.id))
    if user.role == "staff":
        q = q.filter_by(kind="shift")
    if kind:
        q = q.filter_by(kind=kind)
    if pending:
        q = q.filter_by(accepted=None)
    result = [
        handover_view(h)
        for h in db.scalars(
            q.order_by(Handover.created.desc(), Handover.id).offset(max(0, offset)).limit(200)
        )
    ]
    return viewed(db, user, "handovers_viewed", result)


@router.post("/handovers", status_code=201)
def handover(body: HandOff, db: DB, user: Staff):
    lock_hotel(db, user.hotel_id)
    other = scoped(db, User, user.hotel_id, body.receiver_id)
    if other.id == user.id or not other.active:
        raise HTTPException(409, "Cần người nhận khác đang hoạt động")
    if body.kind == "cash" and "staff" in {user.role, other.role}:
        raise HTTPException(403, "Chỉ quản lý hoặc lễ tân được giao nhận tiền")
    if (body.amount_vnd is not None) != (body.kind == "cash"):
        raise HTTPException(422, "Chỉ biên bản giao tiền cần số tiền")
    row = Handover(
        hotel_id=user.hotel_id,
        request_id=body.request_id,
        sender=user.id,
        receiver=other.id,
        kind=body.kind,
        note_enc=seal(body.note),
        amount_vnd=body.amount_vnd,
    )
    db.add(row)
    record(db, user, body.kind + "_handover_opened", row, receiver=other.id)
    db.commit()
    return handover_view(row)


@router.post("/handovers/{handover_id}/accept")
def accept(handover_id: str, body: Acceptance, db: DB, user: Staff):
    lock_hotel(db, user.hotel_id)
    row = scoped(db, Handover, user.hotel_id, handover_id, True)
    if row.receiver != user.id or (row.kind == "cash" and user.role == "staff"):
        raise HTTPException(403, "Cần đúng người nhận")
    if row.accepted:
        raise HTTPException(409, "Biên bản đã xác nhận")
    if (body.received_vnd is not None) != (row.kind == "cash"):
        raise HTTPException(422, "Kiểm tra số tiền thực nhận")
    row.received_vnd, row.accepted = body.received_vnd, now()
    record(
        db,
        user,
        row.kind + "_handover_accepted",
        row,
        difference_vnd=handover_view(row)["difference_vnd"],
    )
    db.commit()
    return handover_view(row)
