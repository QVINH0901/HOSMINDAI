import csv
import datetime
import io

from openpyxl import Workbook

from app.config import DATA


def test_preview_commit_reimport(client, auth):
    raw = (DATA / "synthetic-bookings" / "bookings-10.csv").read_bytes()
    rows = list(csv.reader(io.StringIO(raw.decode())))
    assert len({r[3] for r in rows[1:]}) == 10
    files = {"file": ("test.csv", raw)}
    before = client.get("/bookings", headers=auth["desk"]).json()
    r = client.post("/bookings/import", files=files, headers=auth["desk"])
    assert r.status_code == 200 and r.json()["valid"] == 10, r.text
    assert client.get("/bookings", headers=auth["desk"]).json() == before
    url = f"/bookings/import/{r.json()['batch_id']}/confirm"
    assert client.post(url, headers=auth["manager"]).status_code == 403
    assert client.post(url, headers=auth["desk"]).json()["created"] == 10
    assert client.post(url, headers=auth["desk"]).status_code == 409
    again = client.post("/bookings/import", files=files, headers=auth["desk"]).json()
    assert again["valid"] == 0 and again["rows"][0]["error"] == "duplicate_reference"


def test_xlsx_mapping_and_errors(client, auth):
    w = Workbook()
    w.active.append(
        ["Nguồn", "Mã đặt phòng", "Họ tên khách", "Phòng", "Ngày đến", "Ngày đi", "Số khách"]
    )
    for key, depart in [("A", "04/01/2027"), ("B", "03/01/2027"), ("C", "01/01/2027")]:
        w.active.append(["PMS", key, "GUEST", "999", datetime.date(2027, 1, 2), depart, 1])
    buf = io.BytesIO()
    w.save(buf)
    r = client.post(
        "/bookings/import",
        files={"file": ("sample.xlsx", buf.getvalue())},
        data={"mapping": '{"Họ tên khách":"guest_name"}'},
        headers=auth["manager"],
    )
    assert r.status_code == 200, r.text
    assert r.json()["valid"] == 1 and r.json()["rows"][1]["error"] == "room_overlap"
    assert (
        client.post(
            f"/bookings/import/{r.json()['batch_id']}/confirm", headers=auth["manager"]
        ).json()["created"]
        == 1
    )


def test_bad_upload(client, auth):
    assert (
        client.post(
            "/bookings/import", files={"file": ("sample.xlsx", b"bad")}, headers=auth["desk"]
        ).status_code
        == 422
    )
    assert client.get("/bookings", headers=auth["tech"]).status_code == 403
    assert client.get("/bookings").status_code in (401, 403)
