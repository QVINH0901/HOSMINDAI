from datetime import datetime

from fastapi import APIRouter
from sqlalchemy import inspect, select, text

from app.auth_tenant.access import Desk, hash_password
from app.config import AUTO_SEED_DEMO, DEMO, VN
from app.db import DB, Base, SessionLocal, engine
from app.models import SOP, User
from app.operations.seed import backfill_customers, seed_demo

router = APIRouter(tags=["Cấu hình"])
# Illustrative hotel policies, editable by hotel in the database.
POLICIES = {
    "towels": ("housekeeping", 15, 1, "Xác nhận số lượng và giao khăn sạch."),
    "water": ("housekeeping", 10, 1, "Xác nhận số chai và giao nước."),
    "cleaning": ("housekeeping", 30, 1, "Hẹn giờ vào phòng với khách."),
    "maintenance": ("engineering", 20, 1, "Kiểm tra thiết bị và báo kết quả."),
    "wifi": ("reception", 10, 1, "Hỗ trợ kết nối Wi-Fi."),
    "breakfast": ("reception", 10, 1, "Đối chiếu lịch phục vụ bữa sáng."),
    "late_checkout": ("reception", 15, 2, "Kiểm tra chính sách trả phòng muộn."),
    "early_checkin": ("reception", 15, 2, "Kiểm tra khả năng nhận phòng sớm."),
    "other": ("reception", 10, 2, "Hỏi lại khách và xác minh nội dung."),
    "refund": ("management", 10, 3, "Quản lý xem xét yêu cầu hoàn tiền."),
    "discount": ("management", 10, 3, "Quản lý xem xét đề nghị giảm hoặc đổi giá."),
    "room_change": ("management", 10, 3, "Quản lý xem xét đổi hoặc nâng hạng phòng."),
    "compensation": ("management", 10, 3, "Quản lý xem xét yêu cầu bồi thường."),
    "payment": ("management", 10, 3, "Chuyển quản lý xử lý ngoài hệ thống."),
    "emergency": (
        "reception",
        1,
        3,
        "Báo ngay người trực và thực hiện quy trình khẩn cấp tại cơ sở.",
    ),
}
STAFF = [
    ("manager", "manager", "management", 0, 24),
    ("desk", "reception", "reception", 0, 24),
    ("linen", "staff", "housekeeping", 0, 24),
    ("tech", "staff", "engineering", 0, 24),
    ("night", "staff", "housekeeping", 22, 6),
]


def on_shift(user):
    h = datetime.now(VN).hour
    start, end = user.shift_start, user.shift_end
    return user.active and (start <= h < end if start < end else h >= start or h < end)


def seed_policies(db, hotel):
    for key, (dept, minutes, risk, instructions) in POLICIES.items():
        if not db.scalar(select(SOP).filter_by(hotel_id=hotel, category=key)):
            db.add(
                SOP(
                    hotel_id=hotel,
                    category=key,
                    department=dept,
                    minutes=minutes,
                    risk=risk,
                    instructions=instructions,
                )
            )


def upgrade_experiment_metrics():
    """Additive migration for pilot measurements stored by an earlier build."""
    if "experiment_metrics" not in inspect(engine).get_table_names():
        return
    existing = {column["name"] for column in inspect(engine).get_columns("experiment_metrics")}
    additions = {
        "data_origin": "VARCHAR(24)",
        "agent3_at": "INTEGER",
        "agent3_ms": "INTEGER",
        "agent3_result": "VARCHAR(24)",
    }
    with engine.begin() as connection:
        for name, sql_type in additions.items():
            if name not in existing:
                connection.execute(
                    text(f"ALTER TABLE experiment_metrics ADD COLUMN {name} {sql_type}")
                )


def initialize():
    Base.metadata.create_all(engine)
    upgrade_experiment_metrics()
    with SessionLocal.begin() as db:
        if DEMO and AUTO_SEED_DEMO:
            seed_policies(db, "demo")
            for name, role, dept, start, end in STAFF:
                if not db.scalar(select(User).filter_by(hotel_id="demo", username=name)):
                    db.add(
                        User(
                            hotel_id="demo",
                            username=name,
                            role=role,
                            department=dept,
                            shift_start=start,
                            shift_end=end,
                            password_hash=hash_password("Demo-" + name + "-27"),
                        )
                    )
            db.flush()
            seed_demo(db)
        backfill_customers(db)


@router.get("/setup")
def setup(db: DB, user: Desk):
    return {
        "staff": [
            dict(
                id=u.id, name=u.username, role=u.role, department=u.department, on_shift=on_shift(u)
            )
            for u in db.scalars(select(User).filter_by(hotel_id=user.hotel_id, active=True))
        ],
        "sop": [
            dict(
                category=p.category,
                minutes=p.minutes,
                risk=p.risk,
                department=p.department,
                instructions=p.instructions,
            )
            for p in db.scalars(select(SOP).filter_by(hotel_id=user.hotel_id))
        ],
    }
