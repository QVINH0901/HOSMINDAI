from datetime import date, datetime
from html import escape
from typing import Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import Field, model_validator
from sqlalchemy import select

from app.auth_tenant.access import Desk, Manager
from app.config import VN, iso, now
from app.db import DB, lock_hotel, scoped, seal, unseal

from .common import Input, Key, period, record, viewed
from .models import Invoice, Voucher

router = APIRouter(tags=["Hóa đơn, công nợ và thu chi"])
Method = Literal["cash", "transfer"]
Debtor = Literal["guest", "ota"]


class Payment(Input):
    request_id: Key
    method: Method
    amount_vnd: int = Field(gt=0, le=1_000_000_000_000, strict=True)
    account: str | None = Field(default=None, min_length=1, max_length=50)
    bank_ref: str | None = Field(default=None, min_length=1, max_length=80)
    note: str = Field(default="", max_length=300)

    @model_validator(mode="after")
    def check_method(self):
        if self.method == "transfer":
            if not self.account or not self.bank_ref:
                raise ValueError("Chuyển khoản cần mã tài khoản và mã giao dịch")
            self.account, self.bank_ref = self.account.upper(), self.bank_ref.upper()
        elif self.account or self.bank_ref:
            raise ValueError("Tiền mặt không dùng mã chuyển khoản")
        return self


class Expense(Payment):
    note: str = Field(min_length=1, max_length=300)


def post_voucher(db, user, body, ts, invoice=None):
    if invoice:
        if body.amount_vnd > invoice.balance:
            raise HTTPException(409, "Số thu lớn hơn số còn phải trả")
        invoice.paid_vnd += body.amount_vnd
    kind = "income" if invoice else "expense"
    voucher = Voucher(
        hotel_id=user.hotel_id,
        invoice_id=invoice.id if invoice else None,
        actor=user.id,
        created=ts,
        kind=kind,
        note_enc=seal(body.note),
        **body.model_dump(exclude={"note"}),
    )
    db.add(voucher)
    record(
        db,
        user,
        kind + "_posted",
        voucher,
        invoice_id=voucher.invoice_id,
        amount_vnd=body.amount_vnd,
        method=body.method,
    )
    return voucher


def voucher_view(row):
    return dict(
        id=row.id,
        request_id=row.request_id,
        created=iso(row.created),
        actor=row.actor,
        kind=row.kind,
        method=row.method,
        invoice_id=row.invoice_id,
        amount_vnd=row.amount_vnd,
        note=unseal(row.note_enc),
        account=row.account,
        bank_ref=row.bank_ref,
    )


def summary(row):
    return dict(
        id=row.id,
        stay_id=row.stay_id,
        issued=iso(row.issued),
        issuer=row.issuer,
        room_vnd=row.room_vnd,
        service_vnd=row.service_vnd,
        total_vnd=row.room_vnd + row.service_vnd,
        paid_vnd=row.paid_vnd,
        balance_vnd=row.balance,
        debtor_kind=row.debtor_kind,
        debtor_name=unseal(row.debtor_enc),
        due_date=row.due_date,
        overdue=row.balance > 0 and row.due_date < datetime.now(VN).date(),
        status="paid" if not row.balance else "partial" if row.paid_vnd else "unpaid",
    )


def details(db, row):
    payments = db.scalars(
        select(Voucher)
        .filter_by(hotel_id=row.hotel_id, invoice_id=row.id)
        .order_by(Voucher.created, Voucher.id)
    )
    return summary(row) | dict(
        header=unseal(row.header_enc), lines=row.lines, payments=[voucher_view(p) for p in payments]
    )


@router.get("/invoices")
def invoices(db: DB, user: Desk, unpaid: bool = False, stay_id: str | None = None, offset: int = 0):
    q = select(Invoice).filter_by(hotel_id=user.hotel_id)
    if stay_id:
        q = q.filter_by(stay_id=stay_id)
    if unpaid:
        q = q.where(Invoice.paid_vnd < Invoice.room_vnd + Invoice.service_vnd)
    result = [
        summary(r)
        for r in db.scalars(
            q.order_by(Invoice.issued.desc(), Invoice.id).offset(max(0, offset)).limit(200)
        )
    ]
    return viewed(db, user, "invoices_viewed", result)


@router.get("/receivables")
def receivables(
    db: DB, user: Desk, debtor_kind: Debtor | None = None, overdue: bool = False, offset: int = 0
):
    q = (
        select(Invoice)
        .filter_by(hotel_id=user.hotel_id)
        .where(Invoice.paid_vnd < Invoice.room_vnd + Invoice.service_vnd)
    )
    if debtor_kind:
        q = q.filter_by(debtor_kind=debtor_kind)
    if overdue:
        q = q.where(Invoice.due_date < datetime.now(VN).date())
    result = [
        summary(r)
        for r in db.scalars(
            q.order_by(Invoice.due_date, Invoice.id).offset(max(0, offset)).limit(200)
        )
    ]
    return viewed(db, user, "receivables_viewed", result)


@router.get("/invoices/{invoice_id}")
def invoice_detail(invoice_id: str, db: DB, user: Desk):
    return viewed(
        db,
        user,
        "invoice_viewed",
        details(db, scoped(db, Invoice, user.hotel_id, invoice_id)),
        invoice_id,
    )


@router.post("/invoices/{invoice_id}/payments", status_code=201)
def collect(invoice_id: str, body: Payment, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    row = scoped(db, Invoice, user.hotel_id, invoice_id, True)
    post_voucher(db, user, body, now(), row)
    result = details(db, row)
    db.commit()
    return result


@router.post("/expenses", status_code=201)
def expense(body: Expense, db: DB, user: Manager):
    lock_hotel(db, user.hotel_id)
    row = post_voucher(db, user, body, now())
    db.commit()
    return voucher_view(row)


@router.get("/vouchers")
def vouchers(
    db: DB,
    user: Manager,
    kind: Literal["income", "expense"] | None = None,
    method: Method | None = None,
    account: str | None = None,
    day: date | None = None,
    offset: int = 0,
):
    q = select(Voucher).filter_by(hotel_id=user.hotel_id)
    if kind:
        q = q.filter_by(kind=kind)
    if method:
        q = q.filter_by(method=method)
    if account:
        q = q.filter_by(account=account.strip().upper())
    if day:
        a, b = period(day, day)
        q = q.where(Voucher.created >= a, Voucher.created < b)
    result = [
        voucher_view(r)
        for r in db.scalars(
            q.order_by(Voucher.created.desc(), Voucher.id).offset(max(0, offset)).limit(200)
        )
    ]
    return viewed(db, user, "vouchers_viewed", result)


def vnd(amount):
    return format(amount, ",").replace(",", ".")


@router.get("/invoices/{invoice_id}/print", response_class=HTMLResponse)
def print_invoice(invoice_id: str, db: DB, user: Desk):
    row = scoped(db, Invoice, user.hotel_id, invoice_id)
    h = unseal(row.header_enc)
    lines = "".join(
        f"<tr><td>{escape(x['name'])} {escape(x.get('date', ''))}"
        f"{' (giữ giá kỳ trước)' if x.get('rate_carried_forward') else ''}</td><td>{x['quantity']}</td>"
        f"<td>{vnd(x['price_vnd'])}</td><td>{vnd(x.get('weekend_vnd', 0))}</td><td>{vnd(x['total_vnd'])}</td></tr>"
        for x in row.lines
    )
    receipts = "".join(
        f"<li>{p['created']} · {'Tiền mặt' if p['method'] == 'cash' else 'Chuyển khoản'} · {vnd(p['amount_vnd'])}</li>"
        for p in details(db, row)["payments"]
    )
    record(db, user, "invoice_printed", row)
    db.commit()
    return f"""<!doctype html><html lang="vi"><meta charset="utf-8"><title>Hóa đơn {row.id}</title>
    <style>body{{font:14px sans-serif;margin:24px auto;max-width:760px;padding:12px}}table{{width:100%;border-collapse:collapse}}
    th,td{{text-align:right;padding:6px;border-bottom:1px solid #aaa}}td:first-child,th:first-child{{text-align:left}}
    @media print{{button{{display:none}}tr{{break-inside:avoid}}}}</style><body>
    <h2>{escape(h["hotel"])}</h2><p>{escape(h["address"])} · {escape(h["phone"])}</p>
    <h1>Phiếu thanh toán nội bộ</h1><p>Số {row.id} · {iso(row.issued)}</p>
    <p>{escape(h["guest"])} · Phòng {escape(h["room"])} · Đơn {escape(h["reference"])}</p>
    <p>Nhận {escape(h["arrival"])} · Trả {escape(h["departure"])}</p>
    <table><thead><tr><th>Khoản mục</th><th>SL</th><th>Đơn giá</th><th>Cuối tuần</th><th>Thành tiền</th></tr></thead>
    <tbody>{lines}</tbody></table><p>Tổng cộng {vnd(row.room_vnd + row.service_vnd)} VND</p>
    <ul>{receipts}</ul><p>Đã thu {vnd(row.paid_vnd)} VND</p><strong>Còn lại {vnd(row.balance)} VND</strong>
    <p>Khách hàng _______________________ &nbsp; Thu ngân _______________________</p>
    <button onclick="window.print()">In phiếu</button></body></html>"""
