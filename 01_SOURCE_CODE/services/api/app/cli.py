import getpass
import os
import sys
from argparse import ArgumentParser

import uvicorn

from app.audit_retention.events import log
from app.auth_tenant.access import hash_password
from app.config import DEMO, PUBLIC_DEMO
from app.db import SessionLocal
from app.hotel_setup.seed import initialize, seed_policies
from app.models import User
from app.operations.staff import DEPARTMENTS


def admin():
    initialize()
    hotel = input("Mã khách sạn: ").strip()
    name = input("Tên tài khoản: ").strip()
    role = input("Vai trò manager/reception/staff: ").strip()
    department = input("Bộ phận management/reception/engineering/housekeeping: ").strip()
    password = getpass.getpass("Mật khẩu (ít nhất 12 ký tự): ")
    if (
        not hotel
        or not name
        or (not DEMO and hotel == "demo")
        or len(hotel) > 64
        or len(name) > 80
        or department not in DEPARTMENTS.get(role, set())
        or not 12 <= len(password) <= 256
    ):
        raise SystemExit("Thông tin không hợp lệ")
    with SessionLocal.begin() as db:
        seed_policies(db, hotel)
        person = User(
            hotel_id=hotel,
            username=name,
            role=role,
            department=department,
            password_hash=hash_password(password),
        )
        db.add(person)
        db.flush()
        log(db, hotel, "cli", "staff_created", person.id, role=role, department=department)


def serve():
    parser = ArgumentParser(description="Khởi chạy HOSMIND AI API")
    parser.add_argument("--host", default=os.getenv("HOST"))
    parser.add_argument("--port", type=int, default=os.getenv("PORT", "8000"))
    options = parser.parse_args(sys.argv[2:])
    if not 1 <= options.port <= 65535:
        parser.error("Cổng phải nằm trong khoảng 1 đến 65535")
    host = options.host or ("127.0.0.1" if DEMO else "0.0.0.0")
    if DEMO and host not in {"localhost", "127.0.0.1", "::1"} and not PUBLIC_DEMO:
        raise SystemExit("Demo công khai cần ALLOW_PUBLIC_DEMO=1 và chỉ dùng dữ liệu giả lập.")
    if PUBLIC_DEMO:
        print("Bản demo dùng chung. Chỉ dùng dữ liệu giả lập.", flush=True)
    uvicorn.run("app.main:app", host=host, port=options.port, access_log=False)


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "admin":
        admin()
    elif mode == "migrate":
        initialize()
    elif mode == "worker":
        from worker.scheduler.jobs import worker

        worker()
    elif mode == "serve":
        serve()
