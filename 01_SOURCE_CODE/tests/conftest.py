import os
import sys
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

services = Path(__file__).resolve().parents[1] / "services"
sys.path[:0] = [str(services / "api"), str(services)]
temp = tempfile.TemporaryDirectory(prefix="hosmind_test_")
os.environ.update(
    HOSMIND_DATA=temp.name,
    HOSMIND_TEST="1",
    DEMO_MODE="1",
    AUTO_SEED_DEMO="true",
    EPHEMERAL_DEMO="0",
    DEMO_ROOM_COUNT="15",
    ALLOW_PUBLIC_DEMO="0",
    PROJECT_NAME="HOSMIND AI",
    CORS_ORIGINS="https://example.test,https://second.example.test/",
    DATABASE_URL="",
    REDIS_URL="",
    DATA_KEY="",
    LLM_URL="",
    LLM_API_KEY="",
    LLM_MODEL="",
    GEMINI_API_KEY="",
    TICK_SECONDS="3600",
    SCAN_TTL_SECONDS="900",
)


@pytest.fixture(scope="session")
def client():
    from app.db import engine
    from app.main import app

    with TestClient(app) as c:
        yield c
    engine.dispose()
    temp.cleanup()


@pytest.fixture(scope="session")
def auth(client):
    tokens = {}
    for name in ("manager", "desk", "linen", "tech", "night"):
        r = client.post("/auth/login", json={"username": name, "password": f"Demo-{name}-27"})
        assert r.status_code == 200, r.text
        tokens[name] = {"Authorization": "Bearer " + r.json()["access_token"]}
    return tokens


@pytest.fixture
def booking(client, auth):
    import secrets

    key = secrets.token_hex(6)
    r = client.post(
        "/bookings",
        headers=auth["desk"],
        json={
            "reference": key,
            "guest_name": "TEST GUEST",
            "room": key,
            "arrival": "2027-01-04",
            "departure": "2027-01-06",
            "guests": 1,
        },
    )
    assert r.status_code == 201, r.text
    return r.json()["id"]


@pytest.fixture
def stay(client, auth, booking):
    fields = {
        "full_name": "SAMPLE GREEN",
        "birth_date": "1995-08-20",
        "expiry_date": "2030-06-10",
        "sex": "M",
        "passport_number": "G11223344",
        "nationality": "UTO",
    }
    r = client.post(
        f"/checkin/{booking}/confirm",
        headers=auth["desk"],
        json={"reviewed": True, "permit_until": "2027-01-10", "corrections": fields},
    )
    assert r.status_code == 201, r.text
    return r.json()
