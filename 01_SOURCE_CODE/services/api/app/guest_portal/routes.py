import os
from time import perf_counter_ns, time_ns
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import select

from app.audit_retention.events import log
from app.auth_tenant.access import Desk, digest
from app.config import DEMO, now
from app.db import DB, scoped, seal, uid
from app.hotel_setup.seed import POLICIES
from app.models import ExperimentMetric, Request, Stay, Task
from app.request_orchestration.agents import (
    IntakeAgent,
    MonitorAgent,
    PlannerAgent,
    notify,
    record_agent3_result,
)
from app.task_ops.routes import brief, details

router = APIRouter(tags=["Yêu cầu tại phòng"])


def active_stay(db: DB, x_guest_token: Annotated[str, Header(max_length=100)]):
    stay = db.scalar(select(Stay).filter_by(token_hash=digest(x_guest_token), closed_at=None))
    if not stay:
        raise HTTPException(401, "QR không hợp lệ hoặc đã trả phòng")
    return stay


Guest = Annotated[Stay, Depends(active_stay)]


class ServiceInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    text: str = Field(
        default="",
        max_length=1000,
        examples=["Phòng 302 máy lạnh kêu to, cho mình thêm 2 khăn tắm"],
    )
    button: str | None = Field(
        default=None,
        description="Nhãn trong /setup hoặc bỏ qua khi nhập mô tả.",
        examples=["towels"],
    )

    @model_validator(mode="after")
    def valid(self):
        if self.button is not None and self.button not in POLICIES:
            raise ValueError("Chọn loại yêu cầu trong danh mục")
        if not self.button and not self.text:
            raise ValueError("Cần mô tả hoặc chọn nút")
        return self


def create_request(db, s, body, actor):
    if s.closed_at:
        raise HTTPException(409, "Đã trả phòng")
    created = now()
    started_ms = time_ns() // 1_000_000
    agent1_start = perf_counter_ns()
    result = IntakeAgent().run(body.text, body.button)
    agent1_ms = max(0, (perf_counter_ns() - agent1_start) // 1_000_000)
    # Check again after any external call, before persisting work for a guest.
    db.refresh(s, with_for_update=True)
    if s.closed_at:
        raise HTTPException(409, "Đã trả phòng")
    request = Request(
        id=uid(),
        hotel_id=s.hotel_id,
        stay_id=s.id,
        text_enc=seal(body.text),
        created=created,
        mode=result.mode,
    )
    urgent = result.mode == "emergency"
    if urgent:
        notify(db, s.hotel_id, request.id, "emergency", "reception")
    agent2_start = perf_counter_ns()
    tasks = PlannerAgent().run(db, request, result)
    agent2_ms = max(0, (perf_counter_ns() - agent2_start) // 1_000_000)
    db.add(
        ExperimentMetric(
            hotel_id=s.hotel_id,
            kind="agent_flow",
            occurred_at=created,
            data_origin="synthetic_demo" if DEMO else "hotel_observation",
            request_id=request.id,
            started_at=created,
            started_at_ms=started_ms,
            duration_ms=agent1_ms + agent2_ms,
            agent_mode=result.mode,
            agent1_ms=agent1_ms,
            agent2_ms=agent2_ms,
            labels=result.labels,
            confidence=result.confidence,
            risk=request.risk,
            task_total=len(tasks),
            details={
                "agent2_plan": [
                    {
                        "category": task.category,
                        "department": task.department,
                        "risk": task.risk,
                        "sla_seconds": max(0, task.due - created),
                        "proposed_staff": bool(task.assignee),
                        "status": task.status,
                    }
                    for task in tasks
                ],
                "agent3_initial_state": "manager_review" if request.risk == 3 else "pending_review",
                "agent3_result": "awaiting_approval" if request.risk == 3 else "monitoring_sla",
            },
        )
    )
    if request.risk == 3:
        notify(db, s.hotel_id, request.id, "manager_review", "manager")
    log(
        db,
        s.hotel_id,
        actor,
        "request_received",
        request.id,
        mode=result.mode,
        confidence=result.confidence,
        risk=request.risk,
        labels=result.labels,
    )
    db.commit()
    out = dict(
        request_id=request.id,
        alert="red" if urgent else None,
        contact_reception=os.getenv("FRONT_DESK_PHONE", "0") if urgent else None,
        tasks=[brief(t) if actor == "guest" else details(t) for t in tasks],
    )
    if actor != "guest":
        out.update(
            mode=result.mode, risk=request.risk, confidence=result.confidence, trace=request.trace
        )
    return out


@router.post("/stays/{stay_id}/requests", status_code=201)
def reception_request(stay_id: str, body: ServiceInput, user: Desk, db: DB):
    return create_request(db, scoped(db, Stay, user.hotel_id, stay_id), body, user.id)


@router.post("/guest/requests", status_code=201)
def guest_request(body: ServiceInput, s: Guest, db: DB):
    return create_request(db, s, body, "guest")


@router.get("/guest/tasks")
def guest_tasks(s: Guest, db: DB):
    q = (
        select(Task)
        .join(Request)
        .where(Request.stay_id == s.id, Request.hotel_id == s.hotel_id, Task.hotel_id == s.hotel_id)
    )
    return [brief(t) for t in db.scalars(q)]


@router.post("/guest/tasks/{task_id}/verify")
def verify(task_id: str, decision: Literal["verify", "reopen"], s: Guest, db: DB):
    t = scoped(db, Task, s.hotel_id, task_id, True)
    if scoped(db, Request, s.hotel_id, t.request_id).stay_id != s.id:
        raise HTTPException(404, "Không tìm thấy")
    agent3_started = perf_counter_ns()
    MonitorAgent().verify(t, decision == "verify")
    agent3_ms = max(0, (perf_counter_ns() - agent3_started) // 1_000_000)
    record_agent3_result(db, t, "verified" if decision == "verify" else "reopened", agent3_ms)
    log(db, s.hotel_id, "guest", "task_" + decision, t.id)
    db.commit()
    return brief(t)
