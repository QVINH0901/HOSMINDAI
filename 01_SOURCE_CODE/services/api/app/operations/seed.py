"""Synthetic, closed stays only. Keep the original CSV and web demo rooms available."""

from datetime import date, datetime, time, timedelta

from sqlalchemy import select

from app.audit_retention.events import log
from app.config import DEMO_ROOM_COUNT, VN, now
from app.db import lock_hotel, seal
from app.models import Booking, Stay, User

from .common import link_guest
from .finance import Expense, Payment, post_voucher
from .inventory import AddService, change_stock, post_sale
from .models import (
    Floor,
    Handover,
    Hotel,
    LostItem,
    Rate,
    ReservationGuest,
    Room,
    RoomMove,
    RoomType,
    Service,
    WorkOrder,
)
from .pricing import start_rate
from .reports import totals
from .stays import Checkout, bill, close_stay

ITEMS = [
    ("WATER", "Nước suối", "chai", 10000, 100),
    ("SODA", "Nước ngọt", "lon", 25000, 50),
    ("TEA", "Trà đóng chai", "chai", 20000, 36),
    ("COFFEE", "Cà phê", "gói", 15000, 50),
    ("NOODLES", "Mì ly", "ly", 25000, 30),
    ("CHIPS", "Khoai tây lát", "gói", 35000, 20),
    ("NUTS", "Hạt điều", "hộp", 45000, 20),
    ("MILK", "Sữa tươi", "hộp", 20000, 15),
    ("LAUNDRY", "Giặt ủi", "kg", 40000, 0),
    ("BREAKFAST", "Ăn sáng", "suất", 75000, 0),
]


def backfill_customers(db):
    # No historical invoices are inferred from pre-upgrade bookings.
    missing = select(Booking).where(
        ~select(ReservationGuest.id)
        .where(
            ReservationGuest.booking_id == Booking.id, ReservationGuest.hotel_id == Booking.hotel_id
        )
        .exists()
    )
    for booking in db.scalars(missing).all():
        link_guest(db, booking)
        log(db, booking.hotel_id, "migration", "customer_backfilled", booking.id)


def seed_demo(db):
    hotel = "demo"
    lock_hotel(db, hotel)
    if db.scalar(select(Hotel.id).filter_by(hotel_id=hotel)):
        return
    people = {u.username: u for u in db.scalars(select(User).filter_by(hotel_id=hotel))}
    desk, manager = people["desk"], people["manager"]
    ts = now()
    today = datetime.fromtimestamp(ts, VN).date()
    yesterday = int(datetime.combine(today - timedelta(days=1), time(10), VN).timestamp())
    db.add(
        Hotel(
            hotel_id=hotel, name="HOSMIND Demo Hotel", address="Cơ sở giả lập", phone="0000000000"
        )
    )
    types = []
    for name, capacity, price in [("Tiêu chuẩn", 2, 500000), ("Gia đình", 4, 800000)]:
        typ = RoomType(hotel_id=hotel, name=name, capacity=capacity)
        db.add(typ)
        db.flush()
        types.append(typ)
        for mode, amount, cutoff in [
            ("daily", price, 12),
            ("hourly", price // 5, 12),
            ("overnight", price * 3 // 5, 10),
        ]:
            db.add(
                Rate(
                    hotel_id=hotel,
                    room_type_id=typ.id,
                    mode=mode,
                    price_vnd=amount,
                    valid_from=date(1970, 1, 1),
                    included_hours=2,
                    checkout_hour=cutoff,
                    overtime_vnd=50000,
                    weekend_percent=10,
                    grace_minutes=15,
                )
            )
    rooms = {}
    for n in (3, 4) if DEMO_ROOM_COUNT == 10 else (2, 3, 4):
        floor = Floor(hotel_id=hotel, name=f"Tầng {n}", number=n)
        db.add(floor)
        db.flush()
        for index in range(1, 6):
            code = f"{n}0{index}"
            rooms[code] = Room(
                hotel_id=hotel, code=code, floor_id=floor.id, room_type_id=types[int(index >= 4)].id
            )
            db.add(rooms[code])
    services = {}
    for sku, name, unit, price, stock in ITEMS:
        service = Service(
            hotel_id=hotel, sku=sku, name=name, unit=unit, price_vnd=price, tracked=stock > 0
        )
        db.add(service)
        db.flush()
        services[sku] = service
        if stock:
            change_stock(
                db,
                manager,
                service,
                stock,
                "Tồn đầu kỳ mẫu",
                "opening:" + service.id,
                yesterday - 172800,
            )

    first_room = "301" if DEMO_ROOM_COUNT == 10 else "201"
    moved_room = "302" if DEMO_ROOM_COUNT == 10 else "202"
    examples = [
        (first_room, "daily", 20, "WATER"),
        ("304", "overnight", 12, "SODA"),
        ("402", "hourly", 3, "LAUNDRY"),
        ("404", "daily", 18, "TEA"),
    ]
    for index, (code, mode, hours, sku) in enumerate(examples):
        end = yesterday + index * 600
        arrival = end - hours * 3600
        name = f"SAMPLE HOTEL {chr(65 + index)}"
        day = datetime.fromtimestamp(arrival, VN).date()
        booking = Booking(
            hotel_id=hotel,
            source="SAMPLE5A",
            reference=f"H5A-{index + 1}",
            name_enc=seal(name),
            room=code,
            arrival=day,
            departure=day + timedelta(days=1),
            guests=1,
            status="checked_in",
        )
        db.add(booking)
        db.flush()
        link_guest(db, booking)
        identity = dict(
            full_name=name,
            birth_date="1995-03-08",
            nationality="UTO",
            sex="X",
            passport_number=f"X0000000{index}",
            expiry_date="2035-12-31",
            permit_until=None,
        )
        stay = Stay(
            hotel_id=hotel,
            booking_id=booking.id,
            identity_enc=seal(identity),
            confirmed_by=desk.id,
            arrival_at=arrival,
            confirmed_at=arrival,
            due=arrival + 43200,
            declared_at=arrival + 1800,
            declared_by=desk.id,
        )
        db.add(stay)
        db.flush()
        start_rate(db, stay, booking, mode)
        if index == 0:
            db.add(
                RoomMove(
                    hotel_id=hotel,
                    stay_id=stay.id,
                    previous=code,
                    destination=rooms[moved_room].id,
                    actor=manager.id,
                    created=arrival + 1200,
                )
            )
            booking.room = moved_room
        post_sale(
            db,
            desk,
            stay,
            AddService(request_id=f"demo-sale-{index}", service_id=services[sku].id, quantity=2),
            end - 600,
        )
        total = bill(db, stay, booking, end)["total_vnd"]
        checkout = Checkout(due_date=today + timedelta(days=7))
        if index == 3:
            checkout = Checkout(
                debtor_kind="ota", debtor_name="Đại lý mẫu", due_date=today + timedelta(days=7)
            )
        elif index == 1:
            checkout.payments.append(
                Payment(
                    request_id="demo-transfer",
                    amount_vnd=total,
                    method="transfer",
                    account="DEMO",
                    bank_ref="DEMO-01",
                )
            )
        else:
            checkout.payments.append(
                Payment(
                    request_id=f"demo-cash-{index}",
                    amount_vnd=total if index == 0 else 50000,
                    method="cash",
                )
            )
        close_stay(db, desk, stay, booking, checkout, end)
    post_voucher(
        db,
        manager,
        Expense(
            request_id="demo-expense",
            amount_vnd=50000,
            method="cash",
            note="Vật tư buồng phòng mẫu",
        ),
        yesterday + 3000,
    )
    cash = totals(db, hotel, yesterday, yesterday + 9000, "cash")["net_vnd"]
    for kind, amount in [("cash", cash), ("shift", None)]:
        db.add(
            Handover(
                hotel_id=hotel,
                kind=kind,
                sender=desk.id,
                receiver=manager.id,
                request_id="demo-" + kind,
                note_enc=seal("Bàn giao cuối ca mẫu"),
                amount_vnd=amount,
                received_vnd=amount,
                created=yesterday + 9000,
                accepted=yesterday + 9300,
            )
        )
    db.add(
        WorkOrder(
            hotel_id=hotel,
            room_id=rooms[moved_room].id,
            kind="cleaning",
            instructions="Dọn sau trả phòng",
            assignee=people["linen"].id,
            scheduled=yesterday + 600,
            completed=yesterday + 2400,
            completed_by=people["linen"].id,
        )
    )
    db.add(
        WorkOrder(
            hotel_id=hotel,
            room_id=rooms["305"].id,
            kind="maintenance",
            equipment="Máy lạnh",
            instructions="Vệ sinh lưới lọc",
            assignee=people["tech"].id,
            scheduled=ts + 86400,
        )
    )
    db.add(
        LostItem(
            hotel_id=hotel,
            room_id=rooms[moved_room].id,
            finder=people["linen"].id,
            details_enc=seal(dict(description="Ô màu xanh (mẫu)", storage="Tủ A", stay_id=None)),
            found=yesterday + 1200,
        )
    )
    log(db, hotel, "seed", "demo_operations_created", hotel, synthetic=True)
