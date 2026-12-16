import os
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path
from time import time

from cryptography.fernet import Fernet
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[4]
if not os.getenv("HOSMIND_TEST"):
    load_dotenv(ROOT / ".env")
DEMO = os.getenv("DEMO_MODE", "1") == "1"
AUTO_SEED_DEMO = os.getenv(
    "AUTO_SEED_DEMO", "true" if DEMO else "false"
).strip().lower() in {"1", "true", "yes", "on"}
PUBLIC_DEMO = DEMO and os.getenv("ALLOW_PUBLIC_DEMO") == "1"
if PUBLIC_DEMO:
    # Public demos never use paid AI services or send real emergency contacts.
    for key in ("LLM_URL", "LLM_MODEL", "LLM_API_KEY", "GEMINI_API_KEY"):
        os.environ[key] = ""
    os.environ["FRONT_DESK_PHONE"] = "0"
EPHEMERAL_DEMO = os.getenv(
    "EPHEMERAL_DEMO", "1" if PUBLIC_DEMO and not os.getenv("DATABASE_URL") else "0"
).strip().lower() in {
    "1",
    "true",
    "yes",
    "on",
}
if EPHEMERAL_DEMO:
    if not DEMO:
        raise RuntimeError("EPHEMERAL_DEMO chỉ dùng với DEMO_MODE=1")
    _sandbox = tempfile.TemporaryDirectory(prefix="hosmind-demo-")
    os.environ["HOSMIND_DATA"] = _sandbox.name
    for key in ("DATABASE_URL", "REDIS_URL", "DATA_KEY"):
        os.environ[key] = ""
PROJECT_NAME = os.getenv("PROJECT_NAME", "HOSMIND AI").strip() or "HOSMIND AI"
CORS_ORIGINS = tuple(
    item.strip().rstrip("/") for item in os.getenv("CORS_ORIGINS", "").split(",") if item.strip()
) or ("*",)
DEMO_ROOM_COUNT = int(os.getenv("DEMO_ROOM_COUNT", "15"))
if DEMO_ROOM_COUNT not in (10, 15):
    raise RuntimeError("DEMO_ROOM_COUNT phải là 10 hoặc 15")
WEB_DIST = ROOT / "01_SOURCE_CODE" / "apps" / "web" / "dist"
if not PUBLIC_DEMO and os.getenv("WEB_DIST"):
    WEB_DIST = (ROOT / os.environ["WEB_DIST"]).resolve()
DATA = ROOT / "03_DEMO_DATA"
RUNTIME = Path(os.getenv("HOSMIND_DATA") or ROOT / ".runtime").resolve()
IMAGES = RUNTIME / "scans"
for folder in (RUNTIME, IMAGES):
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
URL = os.getenv("DATABASE_URL") or f"sqlite:///{RUNTIME / 'hosmind.sqlite3'}"
if URL.startswith("postgres://"):
    URL = URL.replace("postgres://", "postgresql://", 1)
if URL.startswith("postgresql+psycopg://"):
    URL = URL.replace("postgresql+psycopg://", "postgresql+psycopg2://", 1)
if URL.startswith("postgresql://"):
    URL = URL.replace("postgresql://", "postgresql+psycopg2://", 1)
REDIS = os.getenv("REDIS_URL", "")
TTL = max(1, int(os.getenv("SCAN_TTL_SECONDS", "900")))
TICK = max(1, int(os.getenv("TICK_SECONDS", "15")))
VN = timezone(timedelta(hours=7))


def now():
    return int(time())


def iso(seconds):
    return datetime.fromtimestamp(seconds, VN).isoformat() if seconds is not None else None


def load_key():
    if value := os.getenv("DATA_KEY"):
        return value.encode()
    if not DEMO or URL.startswith("postgresql"):
        raise RuntimeError("Cần DATA_KEY cố định khi DEMO_MODE=0 hoặc khi dùng PostgreSQL")
    key = RUNTIME / "local.key"
    if not key.exists():
        with os.fdopen(os.open(key, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "wb") as out:
            out.write(Fernet.generate_key())
    return key.read_bytes()


cipher = Fernet(load_key())
