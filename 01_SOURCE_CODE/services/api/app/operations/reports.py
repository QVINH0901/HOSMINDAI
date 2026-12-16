import csv
import json
from datetime import date
from io import StringIO
from typing import Literal

from fastapi import APIRouter, HTTPException, Response
from pydantic import AwareDatetime, Field
from sqlalchemy import func, select

from app.audit_retention.events import log
from app.auth_tenant.access import Desk, Manager, Staff
from app.config import iso, now
from app.db import DB, lock_hotel, scoped
from app.models import Benchmark, ExperimentMetric, Task, User

from .common import Input, period, record, viewed
from .finance import Method
from .models import Invoice, Room, Voucher, WorkOrder

router = APIRouter(tags=["Vận hành, báo cáo và đối soát"])
Kind = Literal["cleaning", "maintenance"]

EXPERIMENT_HEADERS = [
    "Thời điểm",
    "Loại sự kiện",
    "Nguồn dữ liệu",
    "Phương thức nhận phòng",
    "Thời gian xử lý (ms)",
    "Thời gian Agent 1 (ms)",
    "Thời gian Agent 2 (ms)",
    "Trường OCR đã đối chiếu",
    "Trường OCR cần sửa",
    "Tỷ lệ trường OCR cần sửa",
    "Chế độ Agent 1",
    "Độ tin cậy Agent 1",
    "Nhãn Agent 1",
    "Kế hoạch SOP Agent 2",
    "Cấp rủi ro",
    "Số công việc",
    "Danh mục SLA",
    "Hạn SLA (ms)",
    "Thời gian đến khi báo hoàn tất / phát hiện quá hạn (ms)",
    "Kết quả SLA",
    "Thời điểm Agent 3 đánh giá",
    "Thời gian Agent 3 (ms)",
    "Kết quả Agent 3",
    "Số mẫu benchmark",
    "Số mẫu đúng",
    "Độ chính xác",
    "Độ trễ trung bình (ms)",
    "P95 (ms)",
]


class Work(Input):
    room_id: str
    kind: Kind
    equipment: str | None = Field(default=None, min_length=1, max_length=120)
    instructions: str = Field(min_length=1, max_length=300)
    assignee_id: str
    scheduled: AwareDatetime


def work_view(row):
    return dict(
        id=row.id,
        room_id=row.room_id,
        kind=row.kind,
        equipment=row.equipment,
        instructions=row.instructions,
        assignee_id=row.assignee,
        scheduled=iso(row.scheduled),
        completed=iso(row.completed),
        completed_by=row.completed_by,
        overdue=row.completed is None and row.scheduled < now(),
    )


@router.post("/work-orders", status_code=201)
def new_order(body: Work, db: DB, user: Desk):
    lock_hotel(db, user.hotel_id)
    scoped(db, Room, user.hotel_id, body.room_id)
    person = scoped(db, User, user.hotel_id, body.assignee_id)
    dept = "engineering" if body.kind == "maintenance" else "housekeeping"
    if not person.active or person.department != dept:
        raise HTTPException(409, "Chọn nhân viên đúng bộ phận")
    if body.kind == "maintenance" and not body.equipment:
        raise HTTPException(422, "Cần tên thiết bị bảo trì")
    row = WorkOrder(
        hotel_id=user.hotel_id,
        room_id=body.room_id,
        kind=body.kind,
        equipment=body.equipment,
        instructions=body.instructions,
        assignee=person.id,
        scheduled=int(body.scheduled.timestamp()),
    )
    db.add(row)
    record(db, user, "work_scheduled", row, kind=row.kind, assignee=person.id)
    db.commit()
    return work_view(row)


@router.get("/work-orders")
def calendar(
    db: DB,
    user: Staff,
    kind: Kind | None = None,
    day: date | None = None,
    pending: bool = False,
    room_id: str | None = None,
    offset: int = 0,
):
    q = select(WorkOrder).filter_by(hotel_id=user.hotel_id)
    if user.role == "staff":
        q = q.filter_by(assignee=user.id)
    if kind:
        q = q.filter_by(kind=kind)
    if room_id:
        q = q.filter_by(room_id=room_id)
    if pending:
        q = q.filter_by(completed=None)
    if day:
        a, b = period(day, day)
        q = q.where(WorkOrder.scheduled >= a, WorkOrder.scheduled < b)
    return [
        work_view(r)
        for r in db.scalars(
            q.order_by(WorkOrder.scheduled, WorkOrder.id).offset(max(0, offset)).limit(200)
        )
    ]


@router.post("/work-orders/{order_id}/complete")
def complete(order_id: str, db: DB, user: Staff):
    lock_hotel(db, user.hotel_id)
    row = scoped(db, WorkOrder, user.hotel_id, order_id, True)
    if user.role != "manager" and user.id != row.assignee:
        raise HTTPException(403, "Cần người được giao việc hoặc quản lý")
    if row.completed:
        raise HTTPException(409, "Đã hoàn thành")
    row.completed, row.completed_by = now(), user.id
    record(db, user, "work_completed", row, kind=row.kind)
    db.commit()
    return work_view(row)


def totals(db, hotel, a, b, method, account=None):
    q = select(Voucher.kind, func.sum(Voucher.amount_vnd)).where(
        Voucher.hotel_id == hotel,
        Voucher.method == method,
        Voucher.created >= a,
        Voucher.created < b,
    )
    if account:
        q = q.where(Voucher.account == account)
    values = dict(db.execute(q.group_by(Voucher.kind)).all())
    income, expense = values.get("income", 0), values.get("expense", 0)
    return dict(income_vnd=income, expense_vnd=expense, net_vnd=income - expense)


@router.get("/reports/summary")
def report(start: date, end: date, db: DB, user: Manager):
    a, b = period(start, end)
    hotel = user.hotel_id
    room, service, balance, count = db.execute(
        select(
            func.sum(Invoice.room_vnd),
            func.sum(Invoice.service_vnd),
            func.sum(Invoice.room_vnd + Invoice.service_vnd - Invoice.paid_vnd),
            func.count(Invoice.id),
        ).where(Invoice.hotel_id == hotel, Invoice.issued >= a, Invoice.issued < b)
    ).one()
    work = dict(
        db.execute(
            select(WorkOrder.kind, func.count())
            .where(WorkOrder.hotel_id == hotel, WorkOrder.completed >= a, WorkOrder.completed < b)
            .group_by(WorkOrder.kind)
        ).all()
    )
    verified = db.scalar(
        select(func.count(Task.id)).where(
            Task.hotel_id == hotel,
            Task.category == "cleaning",
            Task.status == "closed",
            Task.verified_at >= a,
            Task.verified_at < b,
        )
    )
    scheduled = db.scalar(
        select(func.count(WorkOrder.id)).where(
            WorkOrder.hotel_id == hotel,
            WorkOrder.kind == "maintenance",
            WorkOrder.scheduled >= a,
            WorkOrder.scheduled < b,
        )
    )
    result = dict(
        start=start,
        end=end,
        invoices=count,
        room_vnd=room or 0,
        service_vnd=service or 0,
        revenue_vnd=(room or 0) + (service or 0),
        remaining_on_period_invoices_vnd=balance or 0,
        cash=totals(db, hotel, a, b, "cash"),
        transfer=totals(db, hotel, a, b, "transfer"),
        cleaning_completed=work.get("cleaning", 0),
        guest_cleaning_verified=verified,
        maintenance_scheduled=scheduled,
        maintenance_completed=work.get("maintenance", 0),
    )
    return viewed(db, user, "report_viewed", result)


@router.get("/reports/experiments.csv")
def experiment_report(
    db: DB, user: Manager, start: date | None = None, end: date | None = None
):
    if (start is None) != (end is None):
        raise HTTPException(422, "Chọn cả ngày bắt đầu và ngày kết thúc")
    bounds = period(start, end) if start is not None and end is not None else None
    output = StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=EXPERIMENT_HEADERS, extrasaction="ignore")
    writer.writeheader()
    measurements = select(ExperimentMetric).filter_by(hotel_id=user.hotel_id)
    benchmarks = select(Benchmark).filter_by(hotel_id=user.hotel_id)
    if bounds:
        measurements = measurements.where(
            ExperimentMetric.occurred_at >= bounds[0], ExperimentMetric.occurred_at < bounds[1]
        )
        benchmarks = benchmarks.where(Benchmark.created >= bounds[0], Benchmark.created < bounds[1])
    for row in db.scalars(measurements.order_by(ExperimentMetric.occurred_at, ExperimentMetric.id)):
        if row.kind == "checkin" and row.completed_at is None:
            continue
        ratio = (
            (row.field_total - row.field_correct) / row.field_total
            if row.field_total
            else None
        )
        detail = row.details or {}
        writer.writerow(
            {
                "Thời điểm": iso(row.occurred_at),
                "Loại sự kiện": row.kind,
                "Nguồn dữ liệu": row.data_origin or "unverified_legacy",
                "Phương thức nhận phòng": row.source or "",
                "Thời gian xử lý (ms)": row.duration_ms,
                "Thời gian Agent 1 (ms)": row.agent1_ms,
                "Thời gian Agent 2 (ms)": row.agent2_ms,
                "Trường OCR đã đối chiếu": row.field_total,
                "Trường OCR cần sửa": (
                    row.field_total - row.field_correct
                    if row.field_total is not None and row.field_correct is not None
                    else ""
                ),
                "Tỷ lệ trường OCR cần sửa": f"{ratio:.4f}" if ratio is not None else "",
                "Chế độ Agent 1": row.agent_mode or "",
                "Độ tin cậy Agent 1": row.confidence,
                "Nhãn Agent 1": "|".join(row.labels or []),
                "Kế hoạch SOP Agent 2": json.dumps(
                    detail.get("agent2_plan", []), ensure_ascii=False, separators=(",", ":")
                ),
                "Cấp rủi ro": row.risk,
                "Số công việc": row.task_total,
                "Danh mục SLA": row.category or "",
                "Hạn SLA (ms)": row.sla_ms,
                "Thời gian đến khi báo hoàn tất / phát hiện quá hạn (ms)": (
                    row.duration_ms if row.kind.startswith("sla_") else ""
                ),
                "Kết quả SLA": row.outcome or "",
                "Thời điểm Agent 3 đánh giá": iso(row.agent3_at) if row.agent3_at else "",
                "Thời gian Agent 3 (ms)": row.agent3_ms,
                "Kết quả Agent 3": row.agent3_result or detail.get("agent3_result", ""),
            }
        )
    for benchmark in db.scalars(benchmarks.order_by(Benchmark.created, Benchmark.id)):
        run = benchmark.report
        summary = run.get("summary", {})
        writer.writerow(
            {
                "Thời điểm": iso(benchmark.created),
                "Loại sự kiện": "benchmark_" + benchmark.kind,
                "Nguồn dữ liệu": run.get("source", ""),
                "Số mẫu benchmark": summary.get("total", ""),
                "Số mẫu đúng": summary.get("correct", ""),
                "Độ chính xác": summary.get("accuracy", ""),
                "Độ trễ trung bình (ms)": summary.get("mean_ms", ""),
                "P95 (ms)": summary.get("p95_ms", ""),
            }
        )
    log(
        db, user.hotel_id, user.id, "experiment_report_exported", user.hotel_id,
        date_range=str(start) if start else "all",
    )
    db.commit()
    return Response(
        output.getvalue().encode("utf-8-sig"),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="hosmind-experiment-data.csv"'},
    )


class Statement(Input):
    start: date
    end: date
    method: Method
    account: str | None = Field(default=None, min_length=1, max_length=50)
    opening_vnd: int = Field(strict=True, ge=-(10**15), le=10**15)
    closing_vnd: int = Field(strict=True, ge=-(10**15), le=10**15)


@router.post("/reports/reconcile")
def reconcile(body: Statement, db: DB, user: Manager):
    if (body.method == "transfer") != bool(body.account):
        raise HTTPException(422, "Cần mã tài khoản khi đối soát chuyển khoản")
    a, b = period(body.start, body.end)
    account = body.account.upper() if body.account else None
    lock_hotel(db, user.hotel_id)
    flow = totals(db, user.hotel_id, a, b, body.method, account)
    expected = body.opening_vnd + flow["net_vnd"]
    result = dict(
        **body.model_dump(mode="json"),
        **flow,
        expected_closing_vnd=expected,
        difference_vnd=body.closing_vnd - expected,
        matched=body.closing_vnd == expected,
    )
    log(db, user.hotel_id, user.id, "reconciled", user.hotel_id, **result)
    db.commit()
    return result
