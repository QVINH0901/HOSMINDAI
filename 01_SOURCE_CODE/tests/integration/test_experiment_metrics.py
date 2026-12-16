import csv
import io

from sqlalchemy import select

from app.config import DATA
from app.db import SessionLocal
from app.models import ExperimentMetric
from app.operations.reports import EXPERIMENT_HEADERS


def test_checkin_measurement_and_manager_csv_export(client, auth, booking):
    path = f"/checkin/{booking}"
    started = client.post(path + "/start", headers=auth["desk"])
    assert started.status_code == 200, started.text
    measurement_id = started.json()["measurement_id"]

    image = (DATA / "sample-mrz-consented-or-synthetic" / "synthetic-1.png").read_bytes()
    scan = client.post(
        path + "/scan",
        headers=auth["desk"],
        files={"file": ("sample.png", image, "image/png")},
    )
    assert scan.status_code == 200, scan.text
    fields = scan.json()["fields"]
    corrected = fields | {"passport_number": "G12345678"}
    confirmed = client.post(
        path + "/confirm",
        headers=auth["desk"],
        json={
            "scan_id": scan.json()["scan_id"],
            "reviewed": True,
            "measurement_id": measurement_id,
            "corrections": corrected,
        },
    )
    assert confirmed.status_code == 201, confirmed.text

    with SessionLocal() as db:
        metric = db.scalar(
            select(ExperimentMetric).where(
                ExperimentMetric.measurement_id == measurement_id,
                ExperimentMetric.hotel_id == "demo",
            )
        )
        assert metric is not None
        assert metric.source == "ocr"
        assert metric.duration_ms is not None and metric.duration_ms >= 0
        assert metric.field_total == 6 and metric.field_correct == 5

    assert client.get("/reports/experiments.csv", headers=auth["desk"]).status_code == 403
    exported = client.get("/reports/experiments.csv", headers=auth["manager"])
    assert exported.status_code == 200, exported.text
    assert "attachment" in exported.headers["content-disposition"]
    rows = list(csv.DictReader(io.StringIO(exported.content.decode("utf-8-sig"))))
    assert len(rows[0]) == len(EXPERIMENT_HEADERS)
    row = next(
        row for row in rows
        if row["Loại sự kiện"] == "checkin" and row["Trường OCR cần sửa"] == "1"
    )
    assert row["Nguồn dữ liệu"] == "synthetic_demo"
    assert row["Phương thức nhận phòng"] == "ocr"
    assert row["Trường OCR đã đối chiếu"] == "6"
    assert row["Trường OCR cần sửa"] == "1"
    assert row["Thời gian xử lý (ms)"].isdigit()
    assert "G12345678" not in exported.text
    assert "ERIKSSON" not in exported.text
