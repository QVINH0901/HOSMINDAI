import csv
import json
from io import StringIO
from math import ceil
from statistics import mean
from time import perf_counter
from typing import Literal

from fastapi import APIRouter, Form, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field, TypeAdapter, ValidationError, model_validator

from app.audit_retention.events import log
from app.auth_tenant.access import Manager
from app.checkin.mrz_check import parse_td3
from app.config import DATA, iso
from app.db import DB, scoped
from app.guest_portal.routes import ServiceInput
from app.hotel_setup.seed import POLICIES
from app.models import Benchmark
from app.request_orchestration.agents import IntakeAgent
from worker.ocr.reader import read_image

router = APIRouter(prefix="/benchmarks", tags=["Benchmark nội bộ"])
SAMPLES = DATA / "sample-mrz-consented-or-synthetic"


class RequestSample(ServiceInput):
    expected: list[str] = Field(min_length=1, max_length=15)

    @model_validator(mode="after")
    def labels(self):
        if not set(self.expected) <= POLICIES.keys():
            raise ValueError("Nhãn không thuộc danh mục")
        return self


class Suite(BaseModel):
    samples: list[RequestSample] = Field(min_length=1, max_length=500)


class Truth(BaseModel):
    image: str = Field(min_length=1, max_length=200)
    line1: str
    line2: str


def elapsed(start):
    return round(1000 * (perf_counter() - start), 3)


def measure_requests(suite):
    agent = IntakeAgent()
    rows = []
    for i, case in enumerate(suite.samples, 1):
        start = perf_counter()
        outcome = agent.run(case.text, case.button)
        rows.append(
            {
                "sample": i,
                "latency_ms": elapsed(start),
                "correct": set(outcome.labels) == set(case.expected),
                "expected": sorted(case.expected),
                "predicted": sorted(outcome.labels),
                "mode": outcome.mode,
            }
        )
    return rows


def measure_images(truths, load):
    rows = []
    for i, reference in enumerate(truths, 1):
        try:
            truth = parse_td3(reference.line1, reference.line2)
            if truth["review_fields"]:
                raise ValueError()
        except ValueError as exc:
            raise HTTPException(422, f"Nhãn MRZ không hợp lệ ở dòng {i}") from exc
        raw = load(reference.image)
        if len(raw) > 8_000_000:
            raise HTTPException(413, "Ảnh tối đa 8 MB")
        start = perf_counter()
        try:
            observed = read_image(raw)
        except ValueError:
            observed = {}
        ms = elapsed(start)
        fields = {
            field: observed.get("fields", {}).get(field) == value
            for field, value in truth["fields"].items()
        }
        rows.append(
            {
                "sample": i,
                "latency_ms": ms,
                "correct": all(fields.values()),
                "fields": fields,
                "readable": bool(observed),
                "checks_pass": observed.get("all_checks_pass", False),
                "attempts": observed.get("attempts"),
                "exact_raw": observed.get("first_raw_lines", observed.get("raw_lines"))
                == [reference.line1, reference.line2],
            }
        )
    return rows


def summarize(kind, source, rows):
    times = sorted(r["latency_ms"] for r in rows)
    n = len(rows)
    hits = sum(r["correct"] for r in rows)
    summary = {
        "total": n,
        "correct": hits,
        "accuracy": round(hits / n, 6),
        "mean_ms": round(mean(times), 3),
        "p95_ms": times[ceil(0.95 * n) - 1],
    }
    if kind == "mrz":
        summary.update(
            field_accuracy={
                f: round(sum(r["fields"][f] for r in rows) / n, 6) for f in rows[0]["fields"]
            },
            raw_accuracy=round(sum(r["exact_raw"] for r in rows) / n, 6),
            unreadable=sum(not r["readable"] for r in rows),
        )
    else:
        urgent = [r for r in rows if "emergency" in r["expected"]]
        summary["emergency_recall"] = (
            round(mean("emergency" in r["predicted"] for r in urgent), 6) if urgent else None
        )
    return dict(kind=kind, source=source, summary=summary, rows=rows)


def save(db, user, kind, source, rows):
    run = Benchmark(hotel_id=user.hotel_id, kind=kind, report=summarize(kind, source, rows))
    db.add(run)
    db.flush()
    log(db, user.hotel_id, user.id, "benchmark", run.id, source=source, kind=kind, count=len(rows))
    db.commit()
    return {"id": run.id, "at": iso(run.created), **run.report}


@router.post("/demo/{kind}")
def demo(kind: Literal["requests", "mrz"], user: Manager, db: DB):
    if kind == "requests":
        records = json.loads(
            (DATA / "synthetic-request-cases" / "requests.json").read_text(encoding="utf-8")
        )
        rows = measure_requests(Suite(samples=records))
    else:
        truth = TypeAdapter(list[Truth]).validate_json((SAMPLES / "manifest.json").read_bytes())
        rows = measure_images(truth, lambda filename: (SAMPLES / filename).read_bytes())
    return save(db, user, kind, "synthetic_demo", rows)


@router.post("/requests")
def requests(suite: Suite, user: Manager, db: DB):
    return save(db, user, "requests", "uploaded_unverified", measure_requests(suite))


@router.post("/mrz", max_body_size=128_000_000)
def mrz(
    manifest: UploadFile,
    images: list[UploadFile],
    user: Manager,
    db: DB,
    authorized: bool = Form(False),
):
    if not authorized or not 1 <= len(images) <= 100:
        raise HTTPException(422, "Xác nhận quyền xử lý và gửi từ 1 đến 100 ảnh")
    files = {file.filename: file for file in images}
    try:
        refs = TypeAdapter(list[Truth]).validate_json(manifest.file.read(128_000))
    except ValidationError as exc:
        raise HTTPException(422, "Sai định dạng manifest") from exc
    if (
        len(refs) != len(images)
        or len(files) != len(images)
        or set(files) != {r.image for r in refs}
    ):
        raise HTTPException(422, "Cần đúng một ảnh cho mỗi tên trong manifest")
    rows = measure_images(refs, lambda key: files[key].file.read(8_000_001))
    return save(db, user, "mrz", "uploaded_unverified", rows)


@router.get("/{run_id}/export")
def export(run_id: str, user: Manager, db: DB, format: Literal["json", "csv"] = "json"):
    run = scoped(db, Benchmark, user.hotel_id, run_id)
    payload = {"id": run_id, "at": iso(run.created), **run.report}
    log(db, user.hotel_id, user.id, "benchmark_exported", run.id, format=format)
    db.commit()
    if format == "csv":
        output = StringIO(newline="")
        common = {k: payload[k] for k in ["id", "at", "source", "kind"]} | {
            "summary_" + k: v for k, v in payload["summary"].items()
        }
        rows = [common | r for r in payload["rows"]]
        writer = csv.DictWriter(output, fieldnames=list(rows[0]))
        writer.writeheader()
        for row in rows:
            writer.writerow(
                {k: json.dumps(v) if isinstance(v, (list, dict)) else v for k, v in row.items()}
            )
        raw = output.getvalue().encode("utf-8-sig")
        mime = "text/csv"
    else:
        raw = json.dumps(payload, ensure_ascii=False, indent=2).encode()
        mime = "application/json"
    return Response(
        raw,
        media_type=mime,
        headers={"Content-Disposition": f'attachment; filename="{run.id}.{format}"'},
    )
