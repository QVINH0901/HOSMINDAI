import json

import pytest

from app.config import DATA


@pytest.mark.parametrize("kind", ["requests", "mrz"])
def test_demo_exports(kind, client, auth):
    path = "/benchmarks/demo/" + kind
    assert client.post(path, headers=auth["desk"]).status_code == 403
    r = client.post(path, headers=auth["manager"])
    assert r.status_code == 200, r.text
    report = r.json()
    assert report["source"] == "synthetic_demo"
    assert report["summary"]["total"] == len(report["rows"]) > 0
    assert report["summary"]["mean_ms"] > 0
    for fmt in ("json", "csv"):
        data = client.get(
            "/benchmarks/" + report["id"] + "/export?format=" + fmt, headers=auth["manager"]
        )
        assert data.status_code == 200 and "attachment" in data.headers["content-disposition"]
        assert (
            "synthetic_demo" in data.text
            and "L898902C3" not in data.text
            and "ERIKSSON" not in data.text
        )
        if fmt == "json":
            assert data.json() == report


def test_unreadable_counts_as_miss(client, auth):
    path = DATA / "sample-mrz-consented-or-synthetic"
    manifest = json.loads((path / "manifest.json").read_bytes())[:2]
    files = [
        ("manifest", ("truth.json", json.dumps(manifest))),
        ("images", ("synthetic-1.png", (path / "synthetic-1.png").read_bytes())),
        ("images", ("synthetic-2.png", b"bad image")),
    ]
    r = client.post(
        "/benchmarks/mrz", headers=auth["manager"], files=files, data={"authorized": "true"}
    )
    assert r.status_code == 200, r.text
    assert r.json()["summary"]["unreadable"] == 1 and r.json()["summary"]["total"] == 2
    assert not r.json()["rows"][1]["correct"]


def test_custom_labels(client, auth):
    r = client.post(
        "/benchmarks/requests",
        headers=auth["manager"],
        json={
            "samples": [
                {"text": "need towels", "expected": ["wifi"]},
                {"button": "wifi", "expected": ["wifi"]},
            ]
        },
    )
    assert r.json()["summary"]["accuracy"] == 0.5
