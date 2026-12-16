from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import Field
from sqlalchemy import func, select

from app.auth_tenant.access import Desk, Manager
from app.config import iso, now
from app.db import DB, lock_hotel, scoped

from .catalog import view
from .common import Input, Key, Money, open_stay, period, record
from .models import Sale, Service, StockEntry

router = APIRouter(tags=["Dịch vụ và kho"])


class ServiceData(Input):
    sku: str = Field(min_length=1, max_length=40)
    name: str = Field(min_length=1, max_length=120)
    unit: str = Field(min_length=1, max_length=24)
    price_vnd: Money
    tracked: bool = True
    active: bool = True


class NewService(ServiceData):
    opening_stock: int = Field(default=0, ge=0, le=1_000_000, strict=True)


class Adjustment(Input):
    request_id: Key
    delta: int = Field(ge=-1_000_000, le=1_000_000, strict=True)
    reason: str = Field(min_length=1, max_length=200)


class AddService(Input):
    request_id: Key
    service_id: str
    quantity: int = Field(ge=1, le=1000, strict=True)


def item(row):
    return view(row, ServiceData) | {"stock": row.stock}


def change_stock(db, user, service, delta, reason, key, ts, sale_id=None):
    if not service.tracked or not delta:
        raise HTTPException(422, "Kiểm tra mặt hàng và số lượng điều chỉnh")
    if not 0 <= service.stock + delta <= 1_000_000_000:
        raise HTTPException(409, "Không đủ tồn kho hoặc vượt giới hạn kho")
    service.stock += delta
    movement = StockEntry(
        hotel_id=user.hotel_id,
        request_id=key,
        service_id=service.id,
        sale_id=sale_id,
        delta=delta,
        balance=service.stock,
        reason=reason,
        created=ts,
        actor=user.id,
    )
    db.add(movement)
    record(
        db,
        user,
        "stock_changed",
        movement,
        service_id=service.id,
        delta=delta,
        balance=service.stock,
    )


@router.get("/services")
def services(db: DB, user: Desk):
    return [
        item(r)
        for r in db.scalars(select(Service).filter_by(hotel_id=user.hotel_id).order_by(Service.sku))
    ]


@router.post("/services", status_code=201)
def create_service(body: NewService, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    row = Service(hotel_id=user.hotel_id, **body.model_dump(exclude={"opening_stock"}))
    db.add(row)
    record(db, user, "service_created", row)
    if body.opening_stock:
        change_stock(db, user, row, body.opening_stock, "Tồn đầu kỳ", "opening:" + row.id, now())
    db.commit()
    return item(row)


@router.put("/services/{service_id}")
def edit_service(service_id: str, body: ServiceData, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    row = scoped(db, Service, user.hotel_id, service_id, True)
    if (row.sku, row.tracked, row.unit) != (body.sku, body.tracked, body.unit):
        raise HTTPException(409, "Cần giữ mã hàng, đơn vị và cách theo dõi tồn kho")
    row.name, row.price_vnd, row.active = body.name, body.price_vnd, body.active
    record(db, user, "service_updated", row, price_vnd=row.price_vnd, active=row.active)
    db.commit()
    return item(row)


@router.post("/services/{service_id}/stock")
def adjust(service_id: str, body: Adjustment, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    row = scoped(db, Service, user.hotel_id, service_id, True)
    change_stock(db, user, row, body.delta, body.reason, body.request_id, now())
    db.commit()
    return item(row)


@router.get("/stock-entries")
def movements(db: DB, user: Manager, service_id: str | None = None, offset: int = 0):
    q = select(StockEntry).filter_by(hotel_id=user.hotel_id)
    if service_id:
        q = q.filter_by(service_id=service_id)
    return [
        dict(
            id=r.id,
            service_id=r.service_id,
            sale_id=r.sale_id,
            reason=r.reason,
            actor=r.actor,
            delta=r.delta,
            balance=r.balance,
            created=iso(r.created),
            request_id=r.request_id,
        )
        for r in db.scalars(
            q.order_by(StockEntry.created.desc(), StockEntry.id).offset(max(offset, 0)).limit(200)
        )
    ]


def post_sale(db, user, stay, body, ts):
    service = scoped(db, Service, user.hotel_id, body.service_id, True)
    if not service.active:
        raise HTTPException(409, "Mặt hàng đã ngừng bán")
    sale = Sale(
        hotel_id=user.hotel_id,
        request_id=body.request_id,
        actor=user.id,
        stay_id=stay.id,
        service_id=service.id,
        quantity=body.quantity,
        price_vnd=service.price_vnd,
        name=service.name,
        unit=service.unit,
        created=ts,
    )
    db.add(sale)
    record(
        db,
        user,
        "service_sold",
        sale,
        stay_id=stay.id,
        service_id=service.id,
        quantity=body.quantity,
    )
    if service.tracked:
        change_stock(
            db, user, service, -body.quantity, "Xuất cho phòng", "sale:" + sale.id, ts, sale.id
        )
    return sale


def sale_line(row):
    return dict(
        kind="service",
        id=row.id,
        service_id=row.service_id,
        name=row.name,
        unit=row.unit,
        quantity=row.quantity,
        price_vnd=row.price_vnd,
        total_vnd=row.quantity * row.price_vnd,
        created=iso(row.created),
    )


@router.post("/stays/{stay_id}/services", status_code=201)
def sell(stay_id: str, body: AddService, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    stay, _ = open_stay(db, user, stay_id)
    row = post_sale(db, user, stay, body, now())
    db.commit()
    return sale_line(row)


@router.get("/reports/services")
def service_sales(start: date, end: date, db: DB, user: Manager):
    a, b = period(start, end)
    rows = db.execute(
        select(
            Sale.service_id,
            Sale.name,
            func.sum(Sale.quantity),
            func.sum(Sale.quantity * Sale.price_vnd),
        )
        .filter_by(hotel_id=user.hotel_id)
        .where(Sale.created >= a, Sale.created < b)
        .group_by(Sale.service_id, Sale.name)
        .order_by(Sale.name)
    )
    return [
        dict(service_id=sid, name=name, quantity=qty, total_vnd=total)
        for sid, name, qty, total in rows
    ]
