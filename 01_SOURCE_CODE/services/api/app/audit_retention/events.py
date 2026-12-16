from fastapi import APIRouter
from sqlalchemy import select

from app.auth_tenant.access import Manager
from app.config import iso
from app.db import DB
from app.models import Audit

router = APIRouter(tags=["Nhật ký"])


def log(db, hotel, actor, action, subject, **info):
    db.add(Audit(hotel_id=hotel, actor=actor, action=action, subject=subject, info=info))


@router.get("/events")
def events(
    db: DB,
    user: Manager,
    subject: str | None = None,
    offset: int = 0,
    actor: str | None = None,
    action: str | None = None,
):
    query = select(Audit).filter_by(hotel_id=user.hotel_id)
    if subject:
        query = query.filter_by(subject=subject)
    if actor:
        query = query.filter_by(actor=actor)
    if action:
        query = query.filter_by(action=action)
    return [
        dict(action=e.action, subject=e.subject, actor=e.actor, at=iso(e.created), info=e.info)
        for e in db.scalars(
            query.order_by(Audit.created.desc(), Audit.id).offset(max(0, offset)).limit(200)
        )
    ]
