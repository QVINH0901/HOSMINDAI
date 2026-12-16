import csv
import io
from datetime import datetime

from sqlalchemy import select

from app.config import DATA, IMAGES, now
from app.db import SessionLocal
from app.models import Audit, Scan, Stay
from worker.retention.cleanup import cleanup

sample = DATA / "sample-mrz-consented-or-synthetic" / "synthetic-1.png"


def test_review_and_delete(client, auth, booking):
    url = "/checkin/" + booking
    image = sample.read_bytes()
    assert (
        client.post(
            url + "/scan", files={"file": ("bad.jpg", b"bad")}, headers=auth["desk"]
        ).status_code
        == 422
    )
    for _ in range(2):
        r = client.post(url + "/scan", files={"file": ("test.png", image)}, headers=auth["desk"])
        assert r.status_code == 200, r.text
        scan = r.json()
        assert scan["letter_positions"] == [0, 7] and len(scan["checks"]) == 4
        assert (IMAGES / (scan["scan_id"] + ".enc")).read_bytes() != image
    body = {
        "scan_id": scan["scan_id"],
        "reviewed": False,
        "permit_until": "2027-01-31",
        "corrections": {"full_name": "ERIKSSON ANNA MARIA", "nationality": "UTO"},
    }
    assert client.post(url + "/confirm", json=body, headers=auth["desk"]).status_code == 422
    body["reviewed"] = True
    assert client.post(url + "/confirm", json=body, headers=auth["tech"]).status_code == 403
    r = client.post(url + "/confirm", json=body, headers=auth["desk"])
    assert r.status_code == 201, r.text
    result = r.json()
    assert (
        datetime.fromisoformat(result["paper_reminder_at"])
        - datetime.fromisoformat(result["arrival"])
    ).total_seconds() == 43200
    assert result["declare_online_now"]
    with SessionLocal() as db:
        assert db.scalar(select(Scan).filter_by(booking_id=booking)) is None
        assert "L898902C3" not in db.get(Stay, result["stay_id"]).identity_enc
        assert (
            len(
                db.scalars(
                    select(Audit).filter_by(action="scan_deleted", subject=scan["scan_id"])
                ).all()
            )
            == 1
        )
    assert not list(IMAGES.glob("*.enc"))
    assert client.post(url + "/confirm", json=body, headers=auth["desk"]).status_code == 409
    stay_url = "/stays/" + result["stay_id"]
    assert client.get(stay_url + "/declaration.csv", headers=auth["linen"]).status_code == 403
    data = client.get(stay_url + "/declaration.csv?include_permit=true", headers=auth["desk"])
    lines = list(csv.reader(io.StringIO(data.content.decode("utf-8-sig"))))
    assert lines[1] == [
        "ERIKSSON ANNA MARIA",
        "Nữ",
        "12/08/1974",
        "UTO",
        "L898902C3",
        "31/01/2027",
        "04/01/2027 - 06/01/2027",
    ]
    state = next(
        s for s in client.get("/stays", headers=auth["desk"]).json() if s["id"] == result["stay_id"]
    )
    assert state["exported_at"] and not state["declared_at"]
    assert client.post(stay_url + "/declared", headers=auth["desk"]).json()["declared_at"]
    assert "L898902C3" not in client.get("/events", headers=auth["manager"]).text


def test_lodging_order_without_permit(client, auth, booking):
    fields = {
        "full_name": "DEMO GREEN",
        "passport_number": "A11223344",
        "nationality": "UTO",
        "birth_date": "1995-07-10",
        "sex": "M",
        "expiry_date": "2032-12-20",
    }
    response = client.post(
        f"/checkin/{booking}/confirm",
        headers=auth["desk"],
        json={"reviewed": True, "corrections": fields},
    )
    assert response.status_code == 201, response.text
    url = f"/stays/{response.json()['stay_id']}/declaration.csv"
    assert client.get(url + "?include_permit=true", headers=auth["desk"]).status_code == 409
    data = client.get(url, headers=auth["desk"])
    headers, row = csv.reader(io.StringIO(data.content.decode("utf-8-sig")))
    assert headers == [
        "Họ tên",
        "Giới tính",
        "Ngày sinh",
        "Quốc tịch",
        "Số hộ chiếu",
        "Thời gian dự kiến tạm trú tại cơ sở",
    ]
    assert row == ["DEMO GREEN", "Nam", "10/07/1995", "UTO", "A11223344", "04/01/2027 - 06/01/2027"]


def test_retention(client, booking, auth):
    scan = client.post(
        f"/checkin/{booking}/scan",
        headers=auth["desk"],
        files={"file": ("sample.png", sample.read_bytes())},
    ).json()
    path = IMAGES / (scan["scan_id"] + ".enc")
    assert path.exists()
    with SessionLocal.begin() as db:
        db.get(Scan, scan["scan_id"]).expires = now() - 1
        cleanup(db, now())
    assert not path.exists()


def test_qr_close(client, auth, stay):
    guest = {"X-Guest-Token": stay["guest_token"]}
    assert client.get("/guest/tasks", headers=guest).status_code == 200
    assert (
        client.post("/stays/" + stay["stay_id"] + "/checkout", headers=auth["desk"]).status_code
        == 200
    )
    assert (
        client.post("/guest/requests", headers=guest, json={"button": "towels"}).status_code == 401
    )
