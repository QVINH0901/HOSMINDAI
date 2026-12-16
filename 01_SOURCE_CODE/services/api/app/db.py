import json
import secrets
from typing import Annotated

from fastapi import Depends, HTTPException
from sqlalchemy import Column, String, create_engine, event, select, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import URL, cipher

engine = create_engine(
    URL,
    pool_pre_ping=True,
    pool_recycle=300,
    pool_timeout=30,
    hide_parameters=True,
)
if engine.dialect.name == "sqlite":

    @event.listens_for(engine, "connect")
    def sqlite_options(conn, _):
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("PRAGMA busy_timeout=15000")
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA secure_delete=ON")


SessionLocal = sessionmaker(engine, expire_on_commit=False)


def get_db():
    with SessionLocal() as db:
        yield db


DB = Annotated[Session, Depends(get_db)]


class Base(DeclarativeBase):
    pass


def uid():
    return secrets.token_hex(16)


class Scoped(Base):
    __abstract__ = True
    id = Column(String(32), primary_key=True, default=uid)
    hotel_id = Column(String(64), nullable=False, index=True)


def scoped(db, model, hotel, key, lock=False):
    q = select(model).where(model.id == key, model.hotel_id == hotel)
    row = db.scalar(q.with_for_update() if lock else q)
    if row is None:
        raise HTTPException(404, "Không tìm thấy bản ghi")
    return row


def lock_hotel(db, hotel):
    # Serialize availability, stock and ledger changes across workers before reading balances.
    if db.bind.dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:hotel))"), {"hotel": hotel})
    elif not db.connection().connection.driver_connection.in_transaction:
        db.execute(text("BEGIN IMMEDIATE"))


def seal(obj):
    return cipher.encrypt(json.dumps(obj, ensure_ascii=False).encode()).decode()


def unseal(value):
    return json.loads(cipher.decrypt(value.encode()))
