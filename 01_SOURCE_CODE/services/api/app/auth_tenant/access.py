import secrets
from hashlib import scrypt, sha256
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy import delete, select

from app.config import DEMO, iso, now
from app.db import DB
from app.models import Login, User

router = APIRouter(prefix="/auth", tags=["Tài khoản"])
bearer = HTTPBearer()
Credential = Annotated[HTTPAuthorizationCredentials, Depends(bearer)]


def digest(value):
    return sha256(value.encode()).hexdigest()


def hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    key = scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**15, r=8, p=1, maxmem=67108864)
    return salt + "$" + key.hex()


def current(db: DB, token: Credential):
    staff = db.scalar(
        select(User)
        .join(Login, Login.user_id == User.id)
        .where(
            Login.hotel_id == User.hotel_id,
            Login.token_hash == digest(token.credentials),
            Login.expires > now(),
            User.active.is_(True),
        )
    )
    if not staff or (not DEMO and staff.hotel_id == "demo"):
        raise HTTPException(401, "Phiên hết hạn hoặc không hợp lệ")
    return staff


Staff = Annotated[User, Depends(current)]


def require(*roles):
    def check(user: Staff):
        if user.role not in roles:
            raise HTTPException(403, "Không đủ quyền")
        return user

    return Depends(check)


Desk = Annotated[User, require("reception", "manager")]
Manager = Annotated[User, require("manager")]


class Credentials(BaseModel):
    if DEMO:
        model_config = ConfigDict(
            json_schema_extra={
                "examples": [
                    {"hotel_id": "demo", "username": "manager", "password": "Demo-manager-27"}
                ]
            }
        )
    hotel_id: str = Field(default="demo", max_length=64)
    username: str = Field(max_length=80, examples=["manager"])
    password: SecretStr = Field(max_length=256)


@router.post("/login")
def login(body: Credentials, db: DB):
    from app.audit_retention.events import log

    user = db.scalar(
        select(User).filter_by(hotel_id=body.hotel_id, username=body.username, active=True)
    )
    stored = user.password_hash if user else "00" * 16 + "$"
    if (
        not secrets.compare_digest(
            hash_password(body.password.get_secret_value(), stored.split("$")[0]), stored
        )
        or not user
        or (not DEMO and body.hotel_id == "demo")
    ):
        if user:
            log(db, user.hotel_id, "anonymous", "login_failed", user.id)
            db.commit()
        raise HTTPException(401, "Sai thông tin đăng nhập")
    token = secrets.token_urlsafe(32)
    expires = now() + 8 * 3600
    db.add(
        Login(hotel_id=user.hotel_id, user_id=user.id, token_hash=digest(token), expires=expires)
    )
    log(db, user.hotel_id, user.id, "login", user.id)
    db.commit()
    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "id": user.id,
        "expires": iso(expires),
    }


@router.post("/logout")
def logout(token: Credential, user: Staff, db: DB):
    from app.audit_retention.events import log

    db.execute(
        delete(Login).where(
            Login.hotel_id == user.hotel_id, Login.token_hash == digest(token.credentials)
        )
    )
    log(db, user.hotel_id, user.id, "logout", user.id)
    db.commit()
    return {"logged_out": True}
