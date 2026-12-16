"""Cloud defaults and seed are checked in separate processes with isolated data."""

import os
import subprocess
import sys
from datetime import datetime

import httpx
import pytest

from worker.llm import adapter


@pytest.mark.parametrize("origin", [None, "", "  "])
def test_default_cors(tmp_path, origin):
    env = os.environ | {"HOSMIND_DATA": str(tmp_path), "CORS_ORIGINS": origin or ""}
    if origin is None:
        env.pop("CORS_ORIGINS", None)
    subprocess.run(
        [
            sys.executable,
            "-B",
            "-c",
            """
from fastapi.testclient import TestClient
from app.main import app
with TestClient(app) as c:
    r = c.options('/auth/login', headers={
        'Origin': 'https://hotel.example.vercel.app',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization,content-type,x-guest-token',
    })
    assert r.status_code == 200, r.text
    assert r.headers['access-control-allow-origin'] == '*'
    assert 'access-control-allow-credentials' not in r.headers
""",
        ],
        env=env,
        check=True,
    )


def test_cloud_seed_ten_rooms_and_restart(tmp_path):
    env = os.environ | {
        "HOSMIND_DATA": str(tmp_path),
        "DEMO_ROOM_COUNT": "10",
        "AUTO_SEED_DEMO": "true",
    }
    subprocess.run(
        [
            sys.executable,
            "-B",
            "-c",
            """
from fastapi.testclient import TestClient
from sqlalchemy import select, func
from app.main import app
from app.db import SessionLocal
from app.models import User, SOP
from app.operations.models import Room, Invoice

with TestClient(app) as c:
    login = c.post('/auth/login', json={'username':'manager','password':'Demo-manager-27'})
    assert login.status_code == 200
    auth = {'Authorization': 'Bearer '+login.json()['access_token']}
    rooms = c.get('/rooms', headers=auth).json()
    assert len(rooms) == 10
    assert {r['code'] for r in rooms} == {str(n)+f'0{i}' for n in (3,4) for i in range(1,6)}
    assert len(c.get('/setup', headers=auth).json()['sop']) > 0
    room = rooms[0]
    body = {key:room[key] for key in ('code','floor_id','room_type_id','active')}
    body['active'] = False
    assert c.put('/rooms/'+room['id'], headers=auth, json=body).status_code == 200
    ids = {r['id'] for r in rooms}

with TestClient(app) as c:
    rows = c.get('/rooms', headers=auth).json()
    assert len(rows) == 10 and {r['id'] for r in rows} == ids
    assert not next(r for r in rows if r['id']==room['id'])['active']
    with SessionLocal() as db:
        assert db.scalar(select(func.count()).select_from(User)) == 5
        assert db.scalar(select(func.count()).select_from(SOP)) == 15
        assert db.scalar(select(func.count()).select_from(Invoice)) == 4
""",
        ],
        env=env,
        check=True,
    )


def test_auto_seed_can_be_disabled_for_clean_pilot_database(tmp_path):
    env = os.environ | {
        "HOSMIND_DATA": str(tmp_path),
        "DEMO_MODE": "1",
        "AUTO_SEED_DEMO": "false",
        "DATABASE_URL": "",
    }
    subprocess.run(
        [
            sys.executable,
            "-B",
            "-c",
            """
from app.main import app
from app.hotel_setup.seed import initialize
from app.db import SessionLocal
from app.models import User, SOP
from app.operations.models import Room
from sqlalchemy import func, select
initialize()
with SessionLocal() as db:
    assert db.scalar(select(func.count()).select_from(User)) == 0
    assert db.scalar(select(func.count()).select_from(SOP)) == 0
    assert db.scalar(select(func.count()).select_from(Room)) == 0
""",
        ],
        env=env,
        check=True,
    )


def test_postgres_url_normalizes_to_psycopg2_dialect(tmp_path):
    from cryptography.fernet import Fernet

    env = os.environ | {
        "HOSMIND_DATA": str(tmp_path),
        "DEMO_MODE": "1",
        "DATABASE_URL": "postgres://pilot:sample@db.example.test:5432/hosmind?sslmode=require",
        "DATA_KEY": Fernet.generate_key().decode(),
    }
    subprocess.run(
        [
            sys.executable,
            "-B",
            "-c",
            """
from app.config import URL
from app.db import engine
assert URL == 'postgresql+psycopg2://pilot:sample@db.example.test:5432/hosmind?sslmode=require'
assert engine.dialect.name == 'postgresql'
""",
        ],
        env=env,
        check=True,
    )


def test_health_get_and_head_do_not_require_auth(client):
    get = client.get("/health")
    assert get.status_code == 200
    payload = get.json()
    assert payload["status"] == "ok"
    datetime.fromisoformat(payload["timestamp"])
    head = client.head("/health")
    assert head.status_code == 200 and head.content == b""


def test_gemini_uses_masked_classification_only(monkeypatch):
    for key in ("LLM_URL", "LLM_API_KEY", "LLM_MODEL"):
        monkeypatch.setenv(key, "")
    monkeypatch.setenv("GEMINI_API_KEY", "synthetic-key")
    monkeypatch.setenv("GEMINI_MODEL", "model-from-env")

    def reply(self, url, **kwargs):
        assert url == "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
        assert kwargs["headers"]["Authorization"] == "Bearer synthetic-key"
        payload = kwargs["json"]
        assert payload["model"] == "model-from-env"
        assert payload["response_format"] == {"type": "json_object"}
        assert "0901234567" not in payload["messages"][1]["content"]
        assert "tools" not in payload
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={
                "choices": [{"message": {"content": '{"categories":["towels"],"confidence":0.95}'}}]
            },
        )

    monkeypatch.setattr(httpx.Client, "post", reply)
    result, mode = adapter.classify("Cho thêm khăn, 0901234567", {"towels"})
    assert mode == "llm" and result.categories == ["towels"]
