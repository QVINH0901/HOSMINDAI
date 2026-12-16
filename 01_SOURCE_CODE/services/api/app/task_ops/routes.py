from time import perf_counter_ns, time_ns
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select

from app.audit_retention.events import log
from app.auth_tenant.access import Desk, Staff
from app.config import DEMO, iso, now
from app.db import DB, scoped, unseal
from app.hotel_setup.seed import on_shift
from app.models import Alert, Booking, ExperimentMetric, Request, Stay, Task, User
from app.request_orchestration.agents import MonitorAgent, record_agent3_result

router = APIRouter(tags=["Công việc và cảnh báo"])


def brief(t):
    return dict(id=t.id, category=t.category, status=t.status, due_at=iso(t.due))


def details(t):
    return brief(t) | dict(
        request_id=t.request_id,
        risk=t.risk,
        department=t.department,
        instructions=t.instructions,
        proposed_staff_id=t.assignee if not t.approved_by else None,
        assignee_id=t.assignee if t.approved_by else None,
        approved_by=t.approved_by,
        approved_at=iso(t.approved_at),
        finished_at=iso(t.finished_at),
        verified_at=iso(t.verified_at),
    )


@router.get("/requests/{request_id}")
def show_request(request_id: str, user: Desk, db: DB):
    req = scoped(db, Request, user.hotel_id, request_id)
    log(db, user.hotel_id, user.id, "request_viewed", req.id)
    tasks = db.scalars(select(Task).filter_by(hotel_id=user.hotel_id, request_id=req.id)).all()
    db.commit()
    return dict(
        id=req.id,
        stay_id=req.stay_id,
        text=unseal(req.text_enc),
        mode=req.mode,
        risk=req.risk,
        trace=req.trace,
        tasks=[details(t) for t in tasks],
    )


@router.get("/tasks")
def tasks(user: Staff, db: DB):
    query = (
        select(Task, Booking.room)
        .join(Request, Task.request_id == Request.id)
        .join(Stay, Request.stay_id == Stay.id)
        .join(Booking, Stay.booking_id == Booking.id)
        .where(
            Task.hotel_id == user.hotel_id,
            Request.hotel_id == user.hotel_id,
            Stay.hotel_id == user.hotel_id,
            Booking.hotel_id == user.hotel_id,
        )
    )
    if user.role == "staff":
        query = query.where(Task.assignee == user.id, Task.approved_at.is_not(None))
    return [details(t) | {"room": room} for t, room in db.execute(query.order_by(Task.due))]


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: Literal["approve", "reject"]
    assignee_id: str | None = None


@router.post("/tasks/{task_id}/decision")
def decide(task_id: str, body: Decision, user: Desk, db: DB):
    t = scoped(db, Task, user.hotel_id, task_id, True)
    if t.risk == 3 and user.role != "manager":
        raise HTTPException(403, "Cấp 3 cần quản lý phê duyệt")
    if t.status not in ("pending_review", "manager_review"):
        raise HTTPException(409, "Việc đã được duyệt hoặc từ chối")
    if body.decision == "approve":
        who = body.assignee_id or t.assignee or user.id
        person = scoped(db, User, user.hotel_id, who)
        if not on_shift(person) or (person.department != t.department and person.role != "manager"):
            raise HTTPException(409, "Cần đúng bộ phận và đang trong ca")
        t.assignee = person.id
        t.approved_by = user.id
        t.approved_at = now()
        t.status = "assigned"
    else:
        t.status = "rejected"
        t.assignee = None
    log(db, user.hotel_id, user.id, "task_" + body.decision, t.id, risk=t.risk)
    db.commit()
    return details(t)


@router.post("/tasks/{task_id}/progress")
def progress(
    task_id: str, action: Literal["start", "done", "verify", "reopen"], user: Staff, db: DB
):
    t = scoped(db, Task, user.hotel_id, task_id, True)
    if not t.approved_by:
        raise HTTPException(409, "Chưa được giao")
    if action in ("verify", "reopen"):
        if user.role not in ("manager", "reception"):
            raise HTTPException(403, "Cần lễ tân hoặc quản lý xác nhận")
        agent3_started = perf_counter_ns()
        MonitorAgent().verify(t, action == "verify")
        agent3_ms = max(0, (perf_counter_ns() - agent3_started) // 1_000_000)
        record_agent3_result(
            db, t, "verified" if action == "verify" else "reopened", agent3_ms
        )
    else:
        if t.assignee != user.id:
            raise HTTPException(403, "Cần tài khoản được giao việc")
        if action == "start" and t.status == "assigned":
            t.status = "in_progress"
        elif action == "done" and t.status == "in_progress":
            t.status = "reported_done"
            t.finished_at = now()
            request = scoped(db, Request, user.hotel_id, t.request_id)
            flow = db.scalar(
                select(ExperimentMetric)
                .where(
                    ExperimentMetric.hotel_id == user.hotel_id,
                    ExperimentMetric.request_id == request.id,
                    ExperimentMetric.kind == "agent_flow",
                )
                .limit(1)
            )
            completed_ms = time_ns() // 1_000_000
            request_started_ms = flow.started_at_ms if flow else None
            due_ms = t.due * 1000
            db.add(
                ExperimentMetric(
                    hotel_id=user.hotel_id,
                    kind="sla_complete",
                    data_origin="synthetic_demo" if DEMO else "hotel_observation",
                    occurred_at=t.finished_at,
                    request_id=request.id,
                    task_id=t.id,
                    category=t.category,
                    risk=t.risk,
                    started_at=request.created,
                    started_at_ms=request_started_ms,
                    completed_at=t.finished_at,
                    completed_at_ms=completed_ms,
                    duration_ms=(
                        max(0, completed_ms - request_started_ms)
                        if request_started_ms is not None
                        else max(0, (t.finished_at - request.created) * 1000)
                    ),
                    sla_ms=(
                        max(0, due_ms - request_started_ms)
                        if request_started_ms is not None
                        else max(0, (t.due - request.created) * 1000)
                    ),
                    agent3_result="awaiting_verification",
                    outcome="on_time" if completed_ms <= due_ms else "overdue",
                    details={"agent3_result": "awaiting_verification"},
                )
            )
        else:
            raise HTTPException(409, "Trạng thái không phù hợp")
    log(db, user.hotel_id, user.id, "task_" + action, t.id)
    db.commit()
    return details(t)


@router.get("/alerts")
def alerts(user: Desk, db: DB):
    q = select(Alert).filter_by(hotel_id=user.hotel_id).order_by(Alert.created.desc())
    if user.role != "manager":
        q = q.filter_by(audience="reception")
    return [
        dict(
            id=a.id,
            kind=a.kind,
            subject=a.subject,
            at=iso(a.created),
            audience=a.audience,
            acknowledged_at=iso(a.acknowledged),
            severity="red" if a.kind == "emergency" else "warning",
        )
        for a in db.scalars(q)
    ]


@router.post("/alerts/{alert_id}/ack")
def acknowledge(alert_id: str, user: Desk, db: DB):
    a = scoped(db, Alert, user.hotel_id, alert_id)
    if a.audience == "manager" and user.role != "manager":
        raise HTTPException(403, "Cần quản lý")
    a.acknowledged = now()
    log(db, user.hotel_id, user.id, "alert_acknowledged", a.id)
    db.commit()
    return {"acknowledged_at": iso(a.acknowledged)}
