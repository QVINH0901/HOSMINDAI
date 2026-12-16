import json
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from secrets import token_hex

import pytest
from sqlalchemy import func, select

from app.auth_tenant.access import hash_password
from app.config import DATA, VN
from app.db import SessionLocal, seal
from app.hotel_setup.seed import initialize
from app.models import Booking, User
from app.operations.models import (
    Customer,
    Floor,
    Handover,
    Hotel,
    Invoice,
    LostItem,
    Rate,
    ReservationGuest,
    Room,
    RoomMove,
    RoomType,
    Sale,
    Service,
    StayRate,
    StockEntry,
    Voucher,
    WorkOrder,
)
from app.request_orchestration.agents import IntakeAgent, MonitorAgent, PlannerAgent


def call(client, token, method, path, code=200, **kwargs):
    response = client.request(method, path, headers=token, **kwargs)
    assert response.status_code == code, (method, path, response.text)
    if code < 300:
        return response.json()


def inventory(client, token, sku):
    return next(item for item in call(client, token, "GET", "/services") if item["sku"] == sku)


def room(client, token, code):
    return next(row for row in call(client, token, "GET", "/rooms") if row["code"] == code)


def book(client, token, code, arrival="2029-01-03", departure="2029-01-05", status=201, **kwargs):
    return call(
        client,
        token,
        "POST",
        "/bookings",
        status,
        json={
            "room": code,
            "reference": token_hex(6),
            "guest_name": "SAMPLE <THREE>",
            "guests": 1,
            "arrival": arrival,
            "departure": departure,
            **kwargs,
        },
    )


def checkin(client, token, booking, mode="daily", status=201):
    return call(
        client,
        token,
        "POST",
        f"/checkin/{booking['id']}/confirm",
        status,
        json={
            "reviewed": True,
            "rate_mode": mode,
            "corrections": {
                "full_name": "SAMPLE THREE",
                "birth_date": "1995-03-08",
                "expiry_date": "2035-12-31",
                "nationality": "UTO",
                "sex": "X",
                "passport_number": "X00000001",
            },
        },
    )


def test_seed_and_legacy_upgrade(client, auth):
    models = [
        Hotel,
        Floor,
        Room,
        RoomType,
        Rate,
        Service,
        StockEntry,
        Sale,
        Invoice,
        Voucher,
        WorkOrder,
        Handover,
        LostItem,
        RoomMove,
        StayRate,
        Customer,
        ReservationGuest,
    ]

    def counts():
        with SessionLocal() as db:
            return {
                model: db.scalar(
                    select(func.count()).select_from(model).where(model.hotel_id == "demo")
                )
                for model in models
            }

    before = counts()
    assert all(before.values())
    assert (before[Floor], before[Room], before[Service]) == (3, 15, 10)
    initialize()
    assert counts() == before
    with SessionLocal.begin() as db:
        legacy = Booking(
            hotel_id="demo",
            room="legacy",
            source="OLD",
            reference="backfill",
            name_enc=seal("Historic"),
            arrival=date(2024, 1, 1),
            departure=date(2024, 1, 2),
            guests=1,
            status="checked_out",
        )
        db.add(legacy)
    initialize()
    with SessionLocal() as db:
        assert db.scalar(select(ReservationGuest).filter_by(booking_id=legacy.id))
        assert counts()[Invoice] == before[Invoice]
    desk = auth["desk"]
    assert {r["debtor_kind"] for r in call(client, desk, "GET", "/receivables")} == {"guest", "ota"}
    assert all(r["balance_vnd"] for r in call(client, desk, "GET", "/invoices?unpaid=true"))
    assert {r["kind"] for r in call(client, auth["manager"], "GET", "/handovers")} == {
        "cash",
        "shift",
    }


@pytest.mark.parametrize(
    "mode,start,end,amount",
    [
        ("hourly", "2027-01-04T10:00", "2027-01-04T12:15", 100000),
        ("hourly", "2027-01-04T10:00", "2027-01-04T12:15:01", 150000),
        ("overnight", "2027-01-04T21:00", "2027-01-05T10:16", 350000),
        ("overnight", "2027-01-05T01:00", "2027-01-05T10:00", 300000),
        ("daily", "2027-01-01T14:00", "2027-01-04T12:00", 1600000),
        ("daily", "2027-01-02T14:00", "2027-01-03T13:20", 650000),
    ],
)
def test_prices(client, auth, mode, start, end, amount):
    desk = auth["desk"]
    value = call(
        client,
        desk,
        "POST",
        "/rates/quote",
        json={
            "room_id": room(client, desk, "201")["id"],
            "mode": mode,
            "arrival": start + "+07:00",
            "departure": end + "+07:00",
        },
    )
    assert value["room_vnd"] == amount
    assert sum(x["total_vnd"] for x in value["lines"]) == amount


def test_property_and_frozen_rates(client, auth):
    m, d = auth["manager"], auth["desk"]
    floor = call(client, m, "GET", "/floors")[0]
    typ = call(client, m, "POST", "/room-types", 201, json={"name": "Business", "capacity": 1})
    payload = {"floor_id": floor["id"], "room_type_id": typ["id"], "code": "206"}
    call(client, d, "POST", "/rooms", 403, json=payload)
    r = call(client, m, "POST", "/rooms", 201, json=payload)
    rate = {"room_type_id": typ["id"], "mode": "daily", "price_vnd": 350000, "overtime_vnd": 60000}
    base = call(client, m, "POST", "/rates", 201, json=rate)
    call(
        client,
        m,
        "POST",
        "/rates",
        201,
        json=rate | {"valid_from": "2030-01-02", "valid_until": "2030-01-02", "price_vnd": 400000},
    )
    quote = call(
        client,
        d,
        "POST",
        "/rates/quote",
        json={
            "room_id": r["id"],
            "mode": "daily",
            "arrival": "2030-01-01T14:00:00+07:00",
            "departure": "2030-01-04T12:00:00+07:00",
        },
    )
    assert [line["price_vnd"] for line in quote["lines"]] == [350000, 400000, 350000]
    book(client, d, "206", guests=2, status=409)
    b = book(client, d, "206")
    call(client, m, "PUT", "/rooms/" + r["id"], 409, json=payload | {"active": False})
    stay = checkin(client, d, b)
    call(client, m, "PUT", "/rates/" + base["id"], json=rate | {"price_vnd": 700000})
    invoice = call(client, d, "POST", f"/stays/{stay['stay_id']}/checkout")["invoice"]
    assert invoice["balance_vnd"] == 350000 and invoice["debtor_kind"] == "guest"
    call(client, m, "PUT", "/rooms/" + r["id"], json=payload | {"active": False})
    book(client, d, "206", status=409)


def test_full_stay_atomic_ledger_and_print(client, auth):
    d, m = auth["desk"], auth["manager"]
    b = book(client, d, "203", price_vnd=500000)
    path = f"/checkin/{b['id']}"
    image = (DATA / "sample-mrz-consented-or-synthetic" / "synthetic-1.png").read_bytes()
    scan = call(client, d, "POST", path + "/scan", files={"file": ("sample.png", image)})
    assert scan["letter_positions"] == [0, 7]
    stay = call(
        client,
        d,
        "POST",
        path + "/confirm",
        201,
        json={"reviewed": True, "scan_id": scan["scan_id"]},
    )
    assert stay["seconds_remaining"] == 43200
    url = "/stays/" + stay["stay_id"]
    guest = {"X-Guest-Token": stay["guest_token"]}
    book(client, d, "204", "2029-01-06", "2029-01-07")
    destination = {"room_id": room(client, d, "204")["id"]}
    call(client, d, "POST", url + "/transfer", 403, json=destination)
    call(client, m, "POST", url + "/transfer", json=destination)
    call(client, d, "POST", url + "/extend", 409, json={"departure": "2029-01-07"})
    call(client, d, "POST", url + "/extend", json={"departure": "2029-01-06"})
    assert room(client, d, "204")["status"] == "checked_in"
    assert room(client, d, "203")["status"] == "available"
    water = inventory(client, d, "WATER")
    sale = {"service_id": water["id"], "quantity": 2, "request_id": "water-full"}
    call(client, d, "POST", url + "/services", 201, json=sale)
    call(client, d, "POST", url + "/services", 409, json=sale)
    assert inventory(client, d, "WATER")["stock"] == water["stock"] - 2
    preview = call(client, d, "GET", url + "/bill")
    assert preview["total_vnd"] == 520000 and preview["transfers"][0]["previous"] == "203"
    cash = {"method": "cash", "request_id": "full-cash", "amount_vnd": 100000}
    transfer = {
        "method": "transfer",
        "request_id": "full-bank",
        "amount_vnd": 320000,
        "account": "VND01",
        "bank_ref": "XYZ",
    }
    payload = {
        "payments": [cash, transfer],
        "debtor_kind": "ota",
        "debtor_name": "Test OTA",
        "expected_total_vnd": 520000,
    }
    call(client, d, "POST", url + "/checkout", 409, json=payload | {"expected_total_vnd": 1000})
    call(
        client,
        d,
        "POST",
        url + "/checkout",
        409,
        json=payload | {"payments": [cash, transfer | {"amount_vnd": 420001}]},
    )
    assert call(client, d, "GET", "/invoices?stay_id=" + stay["stay_id"]) == []
    assert all(v["request_id"] != "full-cash" for v in call(client, m, "GET", "/vouchers"))
    call(client, guest, "GET", "/guest/tasks")
    invoice = call(client, d, "POST", url + "/checkout", json=payload)["invoice"]
    assert invoice["balance_vnd"] == 100000 and invoice["status"] == "partial"
    assert invoice["id"] in [
        v["id"] for v in call(client, d, "GET", "/receivables?debtor_kind=ota")
    ]
    call(client, guest, "GET", "/guest/tasks", 401)
    call(client, d, "POST", url + "/checkout", 409)
    call(client, d, "POST", url + "/services", 409, json=sale | {"request_id": "closed"})
    doc = "/invoices/" + invoice["id"]
    call(client, d, "POST", doc + "/payments", 409, json=cash)
    call(
        client,
        d,
        "POST",
        doc + "/payments",
        409,
        json=transfer | {"request_id": "other-bank", "amount_vnd": 100000},
    )
    paid = call(client, d, "POST", doc + "/payments", 201, json=cash | {"request_id": "full-final"})
    assert paid["balance_vnd"] == 0 and len(paid["payments"]) == 3
    call(client, d, "POST", doc + "/payments", 409, json=cash | {"request_id": "overpay"})
    assert invoice["id"] not in [v["id"] for v in call(client, d, "GET", "/invoices?unpaid=true")]
    html = client.get(doc + "/print", headers=d).text
    assert "SAMPLE &lt;THREE&gt;" in html and "520.000" in html and "Nước suối" in html
    assert "L898902C3" not in html
    day = invoice["issued"][:10]
    dto = {
        "start": day,
        "end": day,
        "method": "transfer",
        "account": "vnd01",
        "opening_vnd": 5000,
        "closing_vnd": 325000,
    }
    assert call(client, m, "POST", "/reports/reconcile", json=dto)["matched"]
    assert (
        call(client, m, "POST", "/reports/reconcile", json=dto | {"closing_vnd": 0})[
            "difference_vnd"
        ]
        == -325000
    )
    s = call(client, m, "GET", f"/reports/summary?start={day}&end={day}")
    assert (
        s["transfer"]["income_vnd"] >= 320000
        and s["service_vnd"] >= 20000
        and s["room_vnd"] >= 500000
    )
    assert s["revenue_vnd"] == s["room_vnd"] + s["service_vnd"]
    assert any(
        x["service_id"] == water["id"] and x["quantity"] >= 2
        for x in call(client, m, "GET", f"/reports/services?start={day}&end={day}")
    )


def test_service_concurrency_and_history(client, auth, stay):
    m, d = auth["manager"], auth["desk"]
    item = {"name": "Limited", "sku": "LTD", "unit": "gói", "price_vnd": 15000}
    svc = call(client, m, "POST", "/services", 201, json=item | {"opening_stock": 1})
    url = f"/stays/{stay['stay_id']}"

    def sell(index):
        return client.post(
            url + "/services",
            headers=d,
            json={"service_id": svc["id"], "request_id": f"last-{index}", "quantity": 1},
        ).status_code

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(sell, [1, 2])) == [201, 409]
    assert inventory(client, d, "LTD")["stock"] == 0
    call(client, m, "PUT", "/services/" + svc["id"], json=item | {"price_vnd": 30000})
    assert call(client, d, "GET", url + "/bill")["service_vnd"] == 15000
    path = f"/services/{svc['id']}/stock"
    payload = {"request_id": "stock-1", "delta": 10, "reason": "Nhập mới"}
    call(client, d, "POST", path, 403, json=payload)
    call(client, m, "POST", path, json=payload)
    call(client, m, "POST", path, 409, json=payload)
    assert inventory(client, d, "LTD")["stock"] == 10
    assert (
        sum(x["delta"] for x in call(client, m, "GET", "/stock-entries?service_id=" + svc["id"]))
        == 10
    )


def test_agent_firewall(client, auth, stay):
    assert IntakeAgent.tools == {"screen_emergency", "catalog", "classify_masked"}
    assert PlannerAgent.tools == {"lookup_sop", "lookup_shift", "propose_task"}
    assert MonitorAgent.tools == {"watch_sla", "notify", "escalate", "verify", "reopen"}

    def ledger():
        with SessionLocal() as db:
            return [
                db.execute(select(t.__table__).order_by(t.id)).all()
                for t in (Invoice, Voucher, Rate, Sale, StockEntry, RoomMove)
            ]

    before = ledger()
    guest = {"X-Guest-Token": stay["guest_token"]}
    r = call(
        client,
        guest,
        "POST",
        "/guest/requests",
        201,
        json={"text": "Hoàn tiền, giảm giá, đổi phòng và thanh toán"},
    )
    assert {t["category"] for t in r["tasks"]} >= {"refund", "discount", "room_change", "payment"}
    for t in r["tasks"]:
        call(
            client,
            auth["manager"],
            "POST",
            f"/tasks/{t['id']}/decision",
            json={"decision": "approve"},
        )
    assert ledger() == before
    call(client, guest, "GET", "/invoices", 401)


def test_staff_and_tenant(client, auth):
    m, d = auth["manager"], auth["desk"]
    with SessionLocal.begin() as db:
        db.add(
            User(
                hotel_id="other-5a",
                username="other",
                role="manager",
                department="management",
                password_hash=hash_password("other-test"),
            )
        )
    login = call(
        client,
        {},
        "POST",
        "/auth/login",
        json={"hotel_id": "other-5a", "username": "other", "password": "other-test"},
    )
    other = {"Authorization": "Bearer " + login["access_token"]}
    call(client, other, "PUT", "/hotel", json={"name": "Demo B", "address": "B", "phone": "000"})
    assert call(client, other, "GET", "/hotel")["name"] == "Demo B"
    assert call(client, other, "GET", "/rooms") == []
    assert call(client, other, "GET", "/guests") == []
    assert call(client, other, "GET", "/invoices") == []
    invoice = call(client, d, "GET", "/invoices")[0]
    call(client, other, "GET", "/invoices/" + invoice["id"], 404)
    call(
        client,
        other,
        "POST",
        "/services/" + inventory(client, m, "WATER")["id"] + "/stock",
        404,
        json={"request_id": "other", "delta": 2, "reason": "test"},
    )
    payload = {"role": "staff", "department": "engineering", "shift_start": 22, "shift_end": 6}
    data = payload | {"username": "temp-tech", "password": "SAMPLE-HOSMIND-5A"}
    call(client, d, "POST", "/staff", 403, json=data)
    call(client, m, "POST", "/staff", 422, json=data | {"role": "manager"})
    person = call(client, m, "POST", "/staff", 201, json=data)
    assert "password" not in str(person)
    token = call(
        client,
        {},
        "POST",
        "/auth/login",
        json={"username": data["username"], "password": data["password"]},
    )
    tech = {"Authorization": "Bearer " + token["access_token"]}
    call(client, tech, "GET", "/rooms")
    for path in [
        "/invoices",
        "/events",
        "/vouchers",
        "/customers",
        "/guests",
        "/rates",
        "/receivables",
        "/staff",
        "/services",
    ]:
        call(client, tech, "GET", path, 403)
    call(client, m, "PUT", "/staff/" + person["id"], json=payload | {"active": False})
    call(client, tech, "GET", "/rooms", 401)
    events = call(client, m, "GET", "/events?subject=" + person["id"])
    assert {e["action"] for e in events} >= {"staff_created", "login", "staff_updated"}
    assert data["password"] not in str(events)


def test_customers_and_lost_property(client, auth):
    m, d, linen = auth["manager"], auth["desk"], auth["linen"]
    b = book(client, d, "205", arrival="2030-02-01", departure="2030-02-02")
    data = {"name": "SAMPLE THREE", "phone": "0100000000"}
    customer = call(client, d, "POST", "/customers", 201, json=data)
    call(
        client,
        d,
        "PUT",
        "/customers/" + customer["id"],
        json=data | {"email": "sample@example.invalid"},
    )
    call(client, d, "PUT", f"/bookings/{b['id']}/customer", json={"customer_id": customer["id"]})
    filters = "?customer_id=" + customer["id"]
    assert (
        call(client, d, "GET", "/guests" + filters + "&day=2030-02-01&status=reserved")[0][
            "booking_id"
        ]
        == b["id"]
    )
    assert not call(client, d, "GET", "/guests" + filters + "&day=2030-02-02")
    stay = checkin(client, d, b, "hourly")
    today = datetime.now(VN).date()
    assert (
        call(client, d, "GET", "/guests" + filters + f"&day={today}&status=checked_in")[0][
            "stay_id"
        ]
        == stay["stay_id"]
    )
    call(client, d, "POST", f"/stays/{stay['stay_id']}/checkout")
    assert call(client, d, "GET", "/guests" + filters + "&status=checked_out")[0]["closed_at"]
    item = call(
        client,
        linen,
        "POST",
        "/lost-found",
        201,
        json={
            "room_id": room(client, d, "205")["id"],
            "stay_id": stay["stay_id"],
            "description": "SAMPLE GLASSES",
            "storage": "A2",
        },
    )
    path = "/lost-found/" + item["id"] + "/return"
    info = {"recipient": "SAMPLE THREE", "note": "Đã đối chiếu"}
    call(client, linen, "POST", path, 403, json=info)
    assert call(client, d, "POST", path, json=info)["returned"]
    call(client, m, "POST", path, 409, json=info)
    assert "recipient" not in call(client, linen, "GET", "/lost-found?returned=true")[0]
    with SessionLocal() as db:
        assert "0100000000" not in db.get(Customer, customer["id"]).details_enc
        assert "SAMPLE THREE" not in db.get(LostItem, item["id"]).recipient_enc
    assert "SAMPLE THREE" not in str(call(client, m, "GET", "/events?subject=" + item["id"]))


def test_work_orders(client, auth):
    m, d, tech, linen = (auth[k] for k in ("manager", "desk", "tech", "linen"))
    people = {p["username"]: p["id"] for p in call(client, m, "GET", "/staff")}
    now = datetime.now(VN)
    day = now.date()
    body = {
        "room_id": room(client, d, "201")["id"],
        "kind": "cleaning",
        "assignee_id": people["linen"],
        "instructions": "SAMPLE",
        "scheduled": now.isoformat(),
    }
    call(client, d, "POST", "/work-orders", 409, json=body | {"assignee_id": people["tech"]})
    cleaning = call(client, d, "POST", "/work-orders", 201, json=body)
    path = "/work-orders/" + cleaning["id"] + "/complete"
    call(client, tech, "POST", path, 403)
    call(client, linen, "POST", path)
    call(client, linen, "POST", path, 409)
    repair = body | {"assignee_id": people["tech"], "kind": "maintenance"}
    call(client, d, "POST", "/work-orders", 422, json=repair)
    equipment = call(client, d, "POST", "/work-orders", 201, json=repair | {"equipment": "AC01"})
    query = f"/work-orders?day={day}&kind=maintenance&pending=true"
    assert any(w["id"] == equipment["id"] for w in call(client, tech, "GET", query))
    assert not call(client, linen, "GET", query)
    summary = call(client, m, "GET", f"/reports/summary?start={day}&end={day}")
    assert summary["cleaning_completed"] >= 1 and summary["maintenance_scheduled"] >= 1


def test_handover_and_expense(client, auth):
    m, d, linen = auth["manager"], auth["desk"], auth["linen"]
    people = {p["username"]: p["id"] for p in call(client, m, "GET", "/staff")}
    today = datetime.now(VN).date()
    url = f"/reports/summary?start={today}&end={today}"
    before = call(client, m, "GET", url)["cash"]
    cash = {"amount_vnd": 55000, "request_id": "expense-test", "method": "cash", "note": "SAMPLE"}
    call(client, d, "POST", "/expenses", 403, json=cash)
    call(client, m, "POST", "/expenses", 422, json=cash | {"method": "transfer"})
    call(client, m, "POST", "/expenses", 201, json=cash)
    call(client, m, "POST", "/expenses", 409, json=cash)
    hand = {
        "request_id": "cash-test",
        "kind": "cash",
        "receiver_id": people["manager"],
        "note": "SAMPLE",
        "amount_vnd": 300000,
    }
    call(client, linen, "POST", "/handovers", 403, json=hand)
    call(client, m, "POST", "/handovers", 409, json=hand)
    row = call(client, d, "POST", "/handovers", 201, json=hand)
    accept = f"/handovers/{row['id']}/accept"
    count = {"received_vnd": 295000}
    call(client, d, "POST", accept, 403, json=count)
    assert call(client, m, "POST", accept, json=count)["difference_vnd"] == -5000
    call(client, m, "POST", accept, 409, json=count)
    assert not call(client, linen, "GET", "/handovers?kind=cash")
    shift = call(
        client,
        linen,
        "POST",
        "/handovers",
        201,
        json={
            "request_id": "shift-test",
            "kind": "shift",
            "receiver_id": people["desk"],
            "note": "Ca 2",
        },
    )
    assert call(client, d, "POST", f"/handovers/{shift['id']}/accept", json={})["accepted"]
    after = call(client, m, "GET", url)["cash"]
    assert after["net_vnd"] == before["net_vnd"] - 55000
    assert after["expense_vnd"] == before["expense_vnd"] + 55000
    call(client, m, "GET", f"/reports/summary?start={today}&end={today - timedelta(days=1)}", 422)


def test_concurrent_settlement(client, auth):
    desk = auth["desk"]
    b = book(client, desk, "202", price_vnd=82000)
    stay = checkin(client, desk, b)
    checkout = f"/stays/{stay['stay_id']}/checkout"

    def close(_):
        return client.post(checkout, headers=desk).status_code

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(close, [0, 1])) == [200, 409]
    rows = call(client, desk, "GET", "/invoices?stay_id=" + stay["stay_id"])
    assert len(rows) == 1 and rows[0]["balance_vnd"] == 82000
    path = "/invoices/" + rows[0]["id"]

    def take_payment(i):
        return client.post(
            path + "/payments",
            headers=desk,
            json={"method": "cash", "amount_vnd": 82000, "request_id": f"concurrent-{i}"},
        ).status_code

    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(take_payment, [0, 1])) == [201, 409]
    result = call(client, desk, "GET", path)
    assert len(result["payments"]) == 1 and result["balance_vnd"] == 0


def test_import_to_invoice_and_overlap(client, auth):
    d, m = auth["desk"], auth["manager"]
    csv = (
        "source,reference,guest_name,room,arrival,departure,guests,price_vnd\n"
        "PMS,PMS-5A,TEST BLUE,201,2031-04-01,2031-04-03,2,610000\n"
        "PMS,PMS-5B,TEST GREEN,201,2031-04-03,2031-04-05,2,700000\n"
        "PMS,PMS-5C,TEST MANY,202,2031-04-01,2031-04-03,8,700000\n"
    )
    preview = call(
        client, d, "POST", "/bookings/import", files={"file": ("batch.csv", csv.encode())}
    )
    assert preview["valid"] == 2 and preview["rows"][2]["error"] == "room_capacity"
    batch = call(client, d, "POST", f"/bookings/import/{preview['batch_id']}/confirm")
    first, second = batch["booking_ids"]
    guest = checkin(client, d, {"id": first})
    checkin(client, d, {"id": second}, status=409)
    url = "/stays/" + guest["stay_id"]
    call(client, d, "POST", url + "/extend", 409, json={"departure": "2031-04-04"})
    book(client, d, "202", arrival="2031-04-01", departure="2031-04-02")
    call(client, m, "POST", url + "/transfer", 409, json={"room_id": room(client, d, "202")["id"]})
    result = call(
        client,
        d,
        "POST",
        url + "/checkout",
        json={
            "expected_total_vnd": 610000,
            "payments": [{"request_id": "pms-test-1", "amount_vnd": 610000, "method": "cash"}],
        },
    )
    assert result["invoice"]["status"] == "paid" and result["invoice"]["header"]["room"] == "201"


def test_expired_rate_only_carries_for_in_house(client, auth):
    from fastapi import HTTPException

    from app.operations.pricing import charges, tariff

    m = auth["manager"]
    typ = call(client, m, "POST", "/room-types", 201, json={"name": "Seasonal", "capacity": 2})
    floor = call(client, m, "GET", "/floors")[1]
    r = call(
        client,
        m,
        "POST",
        "/rooms",
        201,
        json={"code": "3XS", "floor_id": floor["id"], "room_type_id": typ["id"]},
    )
    call(
        client,
        m,
        "POST",
        "/rates",
        201,
        json={
            "room_type_id": typ["id"],
            "mode": "daily",
            "price_vnd": 300000,
            "overtime_vnd": 50000,
            "valid_from": "2027-03-01",
            "valid_until": "2027-03-01",
        },
    )
    a = int(datetime(2027, 3, 1, 14, tzinfo=VN).timestamp())
    b = int(datetime(2027, 3, 3, 11, tzinfo=VN).timestamp())
    with SessionLocal() as db:
        plan = tariff(db, "demo", r["code"], "daily", a)
    with pytest.raises(HTTPException) as exc:
        charges(plan, a, b)
    assert exc.value.status_code == 409
    result = charges(plan, a, b, in_house=True)
    assert result["room_vnd"] == 600000
    assert [line["rate_carried_forward"] for line in result["lines"]] == [False, True]


def test_api_contract(client):
    path = DATA.parent / "01_SOURCE_CODE" / "packages" / "contracts" / "openapi.json"
    assert client.get("/openapi.json").json() == json.loads(path.read_text(encoding="utf-8"))
