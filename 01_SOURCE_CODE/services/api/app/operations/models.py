from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)

from app.config import now
from app.db import Scoped


class Hotel(Scoped):
    __tablename__ = "hotel_profiles"
    __table_args__ = (UniqueConstraint("hotel_id"),)
    name = Column(String(140), nullable=False)
    address = Column(String(300), nullable=False)
    phone = Column(String(32), nullable=False)


class Floor(Scoped):
    __tablename__ = "floors"
    __table_args__ = (UniqueConstraint("hotel_id", "number"),)
    number = Column(Integer, nullable=False)
    name = Column(String(80), nullable=False)


class RoomType(Scoped):
    __tablename__ = "room_types"
    __table_args__ = (UniqueConstraint("hotel_id", "name"),)
    name = Column(String(80), nullable=False)
    capacity = Column(Integer, nullable=False)


class Room(Scoped):
    __tablename__ = "rooms"
    __table_args__ = (UniqueConstraint("hotel_id", "code"),)
    code = Column(String(24), nullable=False)
    floor_id = Column(ForeignKey("floors.id"), nullable=False)
    room_type_id = Column(ForeignKey("room_types.id"), nullable=False)
    active = Column(Boolean, nullable=False, default=True)


class Rate(Scoped):
    __tablename__ = "rates"
    __table_args__ = (UniqueConstraint("hotel_id", "room_type_id", "mode", "valid_from"),)
    room_type_id = Column(ForeignKey("room_types.id"), nullable=False)
    mode = Column(String(16), nullable=False)
    valid_from = Column(Date, nullable=False)
    valid_until = Column(Date)
    price_vnd = Column(BigInteger, nullable=False)
    included_hours = Column(Integer, nullable=False)
    checkout_hour = Column(Integer, nullable=False)
    overtime_vnd = Column(BigInteger, nullable=False)
    weekend_percent = Column(Integer, nullable=False)
    grace_minutes = Column(Integer, nullable=False)
    active = Column(Boolean, nullable=False, default=True)


class Customer(Scoped):
    __tablename__ = "customers"
    details_enc = Column(Text, nullable=False)
    created = Column(BigInteger, default=now, nullable=False)


class ReservationGuest(Scoped):
    __tablename__ = "reservation_guests"
    booking_id = Column(ForeignKey("bookings.id"), nullable=False, unique=True)
    customer_id = Column(ForeignKey("customers.id"), nullable=False, index=True)


class StayRate(Scoped):
    __tablename__ = "stay_rates"
    stay_id = Column(ForeignKey("stays.id"), nullable=False, unique=True)
    original_room = Column(String, nullable=False)
    tariff = Column(JSON, nullable=False)


class RoomMove(Scoped):
    __tablename__ = "room_moves"
    stay_id = Column(ForeignKey("stays.id"), nullable=False, index=True)
    previous = Column(String, nullable=False)
    destination = Column(ForeignKey("rooms.id"), nullable=False)
    actor = Column(ForeignKey("staff.id"), nullable=False)
    created = Column(BigInteger, default=now, nullable=False)


class Service(Scoped):
    __tablename__ = "services"
    __table_args__ = (
        UniqueConstraint("hotel_id", "sku"),
        CheckConstraint("stock >= 0"),
        CheckConstraint("price_vnd >= 0"),
    )
    sku = Column(String(40), nullable=False)
    name = Column(String(120), nullable=False)
    unit = Column(String(24), nullable=False)
    price_vnd = Column(BigInteger, nullable=False)
    tracked = Column(Boolean, nullable=False)
    stock = Column(Integer, nullable=False, default=0)
    active = Column(Boolean, nullable=False, default=True)


class Sale(Scoped):
    __tablename__ = "service_sales"
    __table_args__ = (UniqueConstraint("hotel_id", "request_id"), CheckConstraint("quantity > 0"))
    request_id = Column(String(80), nullable=False)
    stay_id = Column(ForeignKey("stays.id"), nullable=False, index=True)
    service_id = Column(ForeignKey("services.id"), nullable=False)
    name = Column(String, nullable=False)
    unit = Column(String, nullable=False)
    price_vnd = Column(BigInteger, nullable=False)
    quantity = Column(Integer, nullable=False)
    actor = Column(ForeignKey("staff.id"), nullable=False)
    created = Column(BigInteger, nullable=False, default=now, index=True)


class StockEntry(Scoped):
    __tablename__ = "stock_entries"
    __table_args__ = (UniqueConstraint("hotel_id", "request_id"), CheckConstraint("balance >= 0"))
    request_id = Column(String(100), nullable=False)
    service_id = Column(ForeignKey("services.id"), nullable=False, index=True)
    sale_id = Column(ForeignKey("service_sales.id"), unique=True)
    delta = Column(Integer, nullable=False)
    balance = Column(Integer, nullable=False)
    reason = Column(String(200), nullable=False)
    actor = Column(ForeignKey("staff.id"), nullable=False)
    created = Column(BigInteger, default=now, nullable=False)


class Invoice(Scoped):
    __tablename__ = "invoices"
    __table_args__ = (
        CheckConstraint("room_vnd >= 0 AND service_vnd >= 0"),
        CheckConstraint("paid_vnd >= 0 AND paid_vnd <= room_vnd + service_vnd"),
    )
    stay_id = Column(ForeignKey("stays.id"), nullable=False, unique=True)
    issued = Column(BigInteger, nullable=False, index=True)
    issuer = Column(ForeignKey("staff.id"), nullable=False)
    header_enc = Column(Text, nullable=False)
    lines = Column(JSON, nullable=False)
    room_vnd = Column(BigInteger, nullable=False)
    service_vnd = Column(BigInteger, nullable=False)
    paid_vnd = Column(BigInteger, nullable=False, default=0)
    debtor_kind = Column(String(8), nullable=False)
    debtor_enc = Column(Text, nullable=False)
    due_date = Column(Date, nullable=False)

    @property
    def balance(self):
        return self.room_vnd + self.service_vnd - self.paid_vnd


class Voucher(Scoped):
    __tablename__ = "vouchers"
    __table_args__ = (
        UniqueConstraint("hotel_id", "request_id"),
        UniqueConstraint("hotel_id", "account", "bank_ref"),
        CheckConstraint("amount_vnd > 0"),
        CheckConstraint(
            "(kind = 'income' AND invoice_id IS NOT NULL) OR "
            "(kind = 'expense' AND invoice_id IS NULL)"
        ),
    )
    request_id = Column(String(80), nullable=False)
    invoice_id = Column(ForeignKey("invoices.id"), index=True)
    kind = Column(String(12), nullable=False)
    method = Column(String(16), nullable=False)
    amount_vnd = Column(BigInteger, nullable=False)
    account = Column(String(50))
    bank_ref = Column(String(80))
    note_enc = Column(Text, nullable=False)
    actor = Column(ForeignKey("staff.id"), nullable=False)
    created = Column(BigInteger, default=now, nullable=False, index=True)


class WorkOrder(Scoped):
    __tablename__ = "room_work"
    room_id = Column(ForeignKey("rooms.id"), nullable=False)
    kind = Column(String(16), nullable=False)
    equipment = Column(String(120))
    instructions = Column(String(300), nullable=False)
    assignee = Column(ForeignKey("staff.id"), nullable=False)
    scheduled = Column(BigInteger, nullable=False, index=True)
    completed = Column(BigInteger)
    completed_by = Column(ForeignKey("staff.id"))


class LostItem(Scoped):
    __tablename__ = "lost_items"
    room_id = Column(ForeignKey("rooms.id"), nullable=False)
    details_enc = Column(Text, nullable=False)
    finder = Column(ForeignKey("staff.id"), nullable=False)
    found = Column(BigInteger, default=now, nullable=False)
    recipient_enc = Column(Text)
    returned = Column(BigInteger)
    returned_by = Column(ForeignKey("staff.id"))


class Handover(Scoped):
    __tablename__ = "handovers"
    __table_args__ = (UniqueConstraint("hotel_id", "request_id"),)
    request_id = Column(String(80), nullable=False)
    kind = Column(String(8), nullable=False)
    sender = Column(ForeignKey("staff.id"), nullable=False)
    receiver = Column(ForeignKey("staff.id"), nullable=False)
    note_enc = Column(Text, nullable=False)
    amount_vnd = Column(BigInteger)
    received_vnd = Column(BigInteger)
    created = Column(BigInteger, default=now, nullable=False)
    accepted = Column(BigInteger)
