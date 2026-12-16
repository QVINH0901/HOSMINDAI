from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    Column,
    Date,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)

from .config import now
from .db import Scoped


class User(Scoped):
    __tablename__ = "staff"
    __table_args__ = (UniqueConstraint("hotel_id", "username"),)
    username = Column(String(80), nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False)
    department = Column(String, nullable=False)
    shift_start = Column(Integer, default=0)
    shift_end = Column(Integer, default=24)
    active = Column(Boolean, default=True)


class Login(Scoped):
    __tablename__ = "logins"
    token_hash = Column(String, nullable=False, unique=True)
    user_id = Column(ForeignKey("staff.id"), nullable=False)
    expires = Column(Integer, nullable=False)


class Booking(Scoped):
    __tablename__ = "bookings"
    __table_args__ = (UniqueConstraint("hotel_id", "source", "reference"),)
    source = Column(String, nullable=False)
    reference = Column(String, nullable=False)
    name_enc = Column(Text, nullable=False)
    room = Column(String, nullable=False)
    arrival = Column(Date, nullable=False)
    departure = Column(Date, nullable=False)
    guests = Column(Integer, nullable=False)
    price_vnd = Column(Integer)
    status = Column(String, default="reserved")
    batch_id = Column(ForeignKey("imports.id"))


class ImportBatch(Scoped):
    __tablename__ = "imports"
    actor_id = Column(ForeignKey("staff.id"), nullable=False)
    digest = Column(String, nullable=False)
    rows_enc = Column(Text)
    expires = Column(Integer, nullable=False)
    confirmed_at = Column(Integer)
    summary = Column(JSON)


class Scan(Scoped):
    __tablename__ = "scans"
    booking_id = Column(ForeignKey("bookings.id"), nullable=False, index=True)
    result_enc = Column(Text, nullable=False)
    expires = Column(Integer, nullable=False)


class Stay(Scoped):
    __tablename__ = "stays"
    booking_id = Column(ForeignKey("bookings.id"), nullable=False, unique=True)
    identity_enc = Column(Text, nullable=False)
    confirmed_by = Column(ForeignKey("staff.id"), nullable=False)
    arrival_at = Column(Integer, nullable=False)
    confirmed_at = Column(Integer, default=now)
    due = Column(Integer, nullable=False, index=True)
    exported_at = Column(Integer)
    declared_at = Column(Integer)
    declared_by = Column(ForeignKey("staff.id"))
    token_hash = Column(String, unique=True)
    closed_at = Column(Integer)


class SOP(Scoped):
    __tablename__ = "sop"
    __table_args__ = (UniqueConstraint("hotel_id", "category"),)
    category = Column(String, nullable=False)
    department = Column(String, nullable=False)
    minutes = Column(Integer, nullable=False)
    risk = Column(Integer, nullable=False)
    instructions = Column(String, nullable=False)


class Request(Scoped):
    __tablename__ = "requests"
    stay_id = Column(ForeignKey("stays.id"), nullable=False)
    text_enc = Column(Text, nullable=False)
    mode = Column(String, nullable=False)
    risk = Column(Integer, nullable=False)
    trace = Column(JSON, nullable=False)
    created = Column(Integer, default=now)


class Task(Scoped):
    __tablename__ = "tasks"
    request_id = Column(ForeignKey("requests.id"), nullable=False, index=True)
    category = Column(String, nullable=False)
    risk = Column(Integer, nullable=False)
    status = Column(String, nullable=False)
    instructions = Column(String, nullable=False)
    department = Column(String, nullable=False)
    assignee = Column(ForeignKey("staff.id"))
    approved_by = Column(ForeignKey("staff.id"))
    approved_at = Column(Integer)
    due = Column(Integer, nullable=False, index=True)
    finished_at = Column(Integer)
    verified_at = Column(Integer)
    revision = Column(Integer, default=1, nullable=False)
    __mapper_args__ = {"version_id_col": revision}


class Alert(Scoped):
    __tablename__ = "alerts"
    __table_args__ = (UniqueConstraint("hotel_id", "subject", "kind"),)
    subject = Column(String, nullable=False)
    kind = Column(String, nullable=False)
    audience = Column(String, nullable=False)
    created = Column(Integer, default=now)
    acknowledged = Column(Integer)


class Audit(Scoped):
    __tablename__ = "events"
    actor = Column(String, nullable=False)
    action = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    created = Column(Integer, default=now)
    info = Column(JSON, default=dict)


class Benchmark(Scoped):
    __tablename__ = "benchmarks"
    kind = Column(String, nullable=False)
    created = Column(Integer, default=now)
    report = Column(JSON, nullable=False)


class ExperimentMetric(Scoped):
    """PII-free pilot measurements; operational IDs only link internal task workflows."""

    __tablename__ = "experiment_metrics"
    __table_args__ = (Index("ix_experiment_metrics_tenant_time", "hotel_id", "occurred_at"),)
    kind = Column(String(24), nullable=False)
    occurred_at = Column(Integer, nullable=False, index=True)
    measurement_id = Column(String(32), unique=True)
    booking_id = Column(ForeignKey("bookings.id"), nullable=True)
    request_id = Column(ForeignKey("requests.id"), nullable=True)
    task_id = Column(ForeignKey("tasks.id"), nullable=True, index=True)
    started_at = Column(Integer)
    started_at_ms = Column(BigInteger)
    expires_at = Column(Integer)
    completed_at = Column(Integer)
    completed_at_ms = Column(BigInteger)
    agent3_at = Column(Integer)
    duration_ms = Column(Integer)
    field_total = Column(Integer)
    field_correct = Column(Integer)
    source = Column(String(16))
    data_origin = Column(String(24))
    agent_mode = Column(String(48))
    agent1_ms = Column(Integer)
    agent2_ms = Column(Integer)
    agent3_ms = Column(Integer)
    agent3_result = Column(String(24))
    labels = Column(JSON)
    confidence = Column(Float)
    category = Column(String(48))
    risk = Column(Integer)
    task_total = Column(Integer)
    sla_ms = Column(Integer)
    outcome = Column(String(24))
    details = Column(JSON)
