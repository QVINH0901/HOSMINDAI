import os
import subprocess
import sys

from app.config import PROJECT_NAME, WEB_DIST


def test_swagger_and_web_files(client):
    docs = client.get("/docs")
    assert docs.status_code == 200
    assert f"<title>{PROJECT_NAME}</title>" in docs.text
    assert client.get("/swagger-assets/swagger-ui-bundle.js").status_code == 200
    assert client.get("/swagger-assets/swagger-ui.css").status_code == 200
    assert client.get("/openapi.json").json()["info"]["title"] == PROJECT_NAME
    home = client.get("/", follow_redirects=False)
    if (WEB_DIST / "index.html").is_file() and (WEB_DIST / "assets").is_dir():
        assert home.status_code == 200 and 'id="root"' in home.text
        assert client.get("/app/").text == home.text
        assert client.get("/synthetic-1.png").headers["content-type"] == "image/png"
        assert client.get("/bookings-10.csv").status_code == 200
    else:
        assert home.headers["location"] == "/docs"


def test_relative_paths_and_auth(client, auth):
    assert client.get("/api/health").json()["status"] == client.get("/health").json()["status"] == "ok"
    assert client.get("/api/bookings").status_code == 401
    path = "/rooms?floor_id=missing"
    direct = client.get(path, headers=auth["desk"])
    proxied = client.get("/api" + path, headers=auth["desk"])
    assert direct.json() == proxied.json() == []
    assert client.get("/api/rooms", headers=auth["desk"]).json()
    assert client.get("/api/openapi.json").json() == client.get("/openapi.json").json()


def test_cors_with_allowlist(client):
    headers = {
        "Origin": "https://second.example.test",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,content-type,x-guest-token",
    }
    ok = client.options("/api/auth/login", headers=headers)
    assert ok.status_code == 200
    assert ok.headers["access-control-allow-origin"] == headers["Origin"]
    assert "access-control-allow-credentials" not in ok.headers
    denied = client.options(
        "/auth/login", headers=headers | {"Origin": "https://different.example"}
    )
    assert denied.status_code == 400 and "access-control-allow-origin" not in denied.headers
    response = client.get("/api/bookings", headers={"Origin": headers["Origin"]})
    assert response.status_code == 401
    assert response.headers["access-control-allow-origin"] == headers["Origin"]


def test_disposable_demo_is_separate(tmp_path):
    env = os.environ | {
        "ALLOW_PUBLIC_DEMO": "1",
        "EPHEMERAL_DEMO": "1",
        "HOSMIND_DATA": str(tmp_path),
        "DATABASE_URL": "sqlite:///unwanted.db",
        "LLM_URL": "https://example.invalid",
        "LLM_API_KEY": "synthetic",
        "GEMINI_API_KEY": "synthetic-gemini",
        "REDIS_URL": "redis://example.invalid",
        "DATA_KEY": "synthetic",
    }
    subprocess.run(
        [
            sys.executable,
            "-B",
            "-c",
            """
import os
from app.config import PUBLIC_DEMO, RUNTIME, URL, REDIS
assert PUBLIC_DEMO and RUNTIME.name.startswith('hosmind-demo-')
assert URL == f"sqlite:///{RUNTIME / 'hosmind.sqlite3'}"
assert not REDIS and not os.environ['LLM_URL'] and not os.environ['LLM_API_KEY']
assert not os.environ['GEMINI_API_KEY']
""",
        ],
        env=env,
        check=True,
    )
    assert not list(tmp_path.iterdir())
