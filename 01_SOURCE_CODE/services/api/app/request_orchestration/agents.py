import re
from dataclasses import dataclass, field
from time import time_ns

from fastapi import HTTPException
from sqlalchemy import func, select

from app.config import DEMO, now
from app.db import uid
from app.hotel_setup.seed import POLICIES, on_shift
from app.models import SOP, Alert, ExperimentMetric, Request, Stay, Task, User
from worker.llm import adapter

RULES = {
    "refund": r"hoan (lai )?(tien|phi)|tra lai tien|refund|money back|reimburse",
    "discount": r"giam (gia|tien|phi)|bot (tien|gia)|doi gia|chiet khau|discount|lower (the )?price|cheaper|price reduction",
    "room_change": r"(doi|chuyen|thay) (?:\w+ ){0,4}phong|phong khac|nang (hang|cap)|upgrade|(?:switch|change|move|another|different|new)(?: \w+){0,4} rooms?|room (?:change|switch)",
    "compensation": r"boi thuong|den bu|boi hoan|den tien|compensation|compensate",
    "payment": r"thanh toan|tinh tien|tra tien|payment|pay|charge|credit card",
    "towels": r"khan(?: tam| mat)?|towels?",
    "water": r"nuoc (?:uong|suoi|dong chai)|(?:them|xin|chai|binh|mang|can|cho) (?:\w+ ){0,2}nuoc(?! nong| lanh)|(?<!hot )(?:drinking |bottled )?water(?! leak| heater)",
    "cleaning": r"don (?:dep )?phong|ve sinh phong|thay (?:ga|drap)|housekeeping|clean(?:ing)?|dirty room|make up (?:my |the )?room",
    "maintenance": r"may lanh|dieu hoa|dieu hoa nhiet do|keu to|bi hong|bi hu|vo(?:i)? nuoc|ro ri|mat dien|nuoc nong|air ?con(?:dition(?:er|ing))?|ac|broken|leak(?:ing)?|shower|hot water|toilet|repair",
    "wifi": r"wi ?fi|internet|mat khau mang|mat mang",
    "breakfast": r"an sang|breakfast",
    "late_checkout": r"tra phong (?:muon|tre)|late check ?out|check ?out late",
    "early_checkin": r"nhan phong som|early check ?in|check ?in early",
}
EMERGENCY = r"chay|khoi|cap cuu|ngo doc|te nga|bi nga|bat tinh|kho tho|hoa hoan|ro ri gas|fire|smoke|ambulance|emergency|poison(?:ing|ed)?|fell|fallen|fall|unconscious|cannot breathe|can t breathe"


def matches(pattern, text):
    return bool(re.search(r"\b(?:" + pattern + r")\b", text))


@dataclass
class IntakeResult:
    labels: list[str]
    mode: str
    confidence: float | None = None
    trace: list[dict] = field(default_factory=list)


class IntakeAgent:
    tools = frozenset({"screen_emergency", "catalog", "classify_masked"})

    def run(self, text, button=None):
        normalized = adapter.fold(text)
        trace = [{"tool": "screen_emergency"}]
        # Preserve the distinction between Vietnamese chạy (running) and cháy (fire).
        safety_text = adapter.fold(re.sub(r"\b(chạy|chảy|khỏi|khơi)\b", " ", text.casefold()))
        if button == "emergency" or matches(EMERGENCY, safety_text):
            return IntakeResult(["emergency"], "emergency", trace=trace)
        labels = [k for k, p in RULES.items() if matches(p, normalized)]
        if button and button not in labels:
            labels.insert(0, button)
        trace.append({"tool": "catalog", "observed": labels.copy()})
        mode = "button"
        confidence = None
        if text.strip():
            prediction, mode = adapter.classify(text, set(POLICIES))
            trace.append({"tool": "classify_masked", "outcome": mode})
            if prediction:
                confidence = prediction.confidence
                # A model observation can add work, never discard a locally identified risk.
                labels = list(dict.fromkeys(labels + prediction.categories))
        if "emergency" in labels:
            return IntakeResult(["emergency"], "emergency", confidence, trace)
        return IntakeResult(labels or ["other"], mode, confidence, trace)


def candidate(db, hotel, department):
    people = db.scalars(
        select(User)
        .filter_by(hotel_id=hotel, department=department, active=True)
        .order_by(User.username)
    )
    active = [u for u in people if on_shift(u)]
    if not active:
        return None
    counts = dict(
        db.execute(
            select(Task.assignee, func.count())
            .filter_by(hotel_id=hotel)
            .where(Task.status.notin_(["closed", "rejected"]))
            .group_by(Task.assignee)
        ).all()
    )
    return min(active, key=lambda u: counts.get(u.id, 0)).id


class PlannerAgent:
    tools = frozenset({"lookup_sop", "lookup_shift", "propose_task"})

    def run(self, db, request, result):
        hotel = request.hotel_id
        policies = {p.category: p for p in db.scalars(select(SOP).filter_by(hotel_id=hotel))}
        if result.mode == "emergency" and "emergency" not in policies:
            # A missing local SOP must not roll back the red alert.
            department, minutes, risk, instructions = POLICIES["emergency"]
            policies["emergency"] = SOP(
                hotel_id=hotel,
                category="emergency",
                department=department,
                minutes=minutes,
                risk=risk,
                instructions=instructions,
            )
            result.trace.append({"gate": "emergency_default_sop"})
        if not set(result.labels) <= policies.keys():
            raise HTTPException(409, "Thiếu SOP. Kiểm tra cấu hình cơ sở.")
        # A mixed request stays locked as a whole until manager review.
        request.risk = max(max(policies[k].risk, POLICIES[k][2]) for k in result.labels)
        trace = result.trace.copy()
        tasks = []
        for label in result.labels:
            p = policies[label]
            trace.append({"tool": "lookup_sop", "category": label, "minutes": p.minutes})
            assignee = None
            if request.risk < 3:
                assignee = candidate(db, hotel, p.department)
                trace.append({"tool": "lookup_shift", "found": bool(assignee)})
            else:
                trace.append({"gate": "manager_only"})
            task = Task(
                id=uid(),
                hotel_id=hotel,
                request_id=request.id,
                category=label,
                risk=request.risk,
                status="manager_review" if request.risk == 3 else "pending_review",
                instructions=p.instructions,
                department=p.department,
                assignee=assignee,
                due=request.created + p.minutes * 60,
            )
            trace.append({"tool": "propose_task", "category": label, "status": task.status})
            tasks.append(task)
        request.trace = trace
        db.add(request)
        db.flush()
        db.add_all(tasks)
        return tasks


def notify(db, hotel, subject, kind, audience):
    if not db.scalar(select(Alert.id).filter_by(hotel_id=hotel, subject=subject, kind=kind)):
        db.add(Alert(hotel_id=hotel, subject=subject, kind=kind, audience=audience))
        return True
    return False


def record_agent3_result(db, task, result, duration_ms):
    metric = db.scalar(
        select(ExperimentMetric)
        .where(
            ExperimentMetric.hotel_id == task.hotel_id,
            ExperimentMetric.task_id == task.id,
            ExperimentMetric.kind == "sla_complete",
            ExperimentMetric.agent3_result == "awaiting_verification",
        )
        .order_by(ExperimentMetric.completed_at_ms.desc(), ExperimentMetric.id.desc())
        .limit(1)
    )
    if metric:
        metric.agent3_ms = duration_ms
        metric.agent3_result = result
        metric.agent3_at = now()
        metric.details = (metric.details or {}) | {"agent3_result": result}


class MonitorAgent:
    tools = frozenset({"watch_sla", "notify", "escalate", "verify", "reopen"})

    def run(self, db, ts):
        for t in db.scalars(
            select(Task).where(
                Task.status.notin_(["closed", "rejected", "reported_done"]), Task.due <= ts + 300
            )
        ):
            if ts >= t.due:
                if notify(db, t.hotel_id, t.id, "sla_overdue", "manager"):
                    request = db.get(Request, t.request_id)
                    flow = db.scalar(
                        select(ExperimentMetric)
                        .where(
                            ExperimentMetric.hotel_id == t.hotel_id,
                            ExperimentMetric.request_id == t.request_id,
                            ExperimentMetric.kind == "agent_flow",
                        )
                        .limit(1)
                    )
                    detected_ms = time_ns() // 1_000_000
                    request_started_ms = flow.started_at_ms if flow else None
                    db.add(
                        ExperimentMetric(
                            hotel_id=t.hotel_id,
                            kind="sla_overdue",
                            data_origin="synthetic_demo" if DEMO else "hotel_observation",
                            occurred_at=ts,
                            request_id=t.request_id,
                            task_id=t.id,
                            category=t.category,
                            risk=t.risk,
                            sla_ms=max(0, (t.due - request.created) * 1000) if request else None,
                            duration_ms=(
                                max(0, detected_ms - request_started_ms)
                                if request_started_ms is not None
                                else max(0, (ts - request.created) * 1000) if request else None
                            ),
                            completed_at=ts,
                            completed_at_ms=detected_ms,
                            agent3_result="escalated_manager",
                            outcome="overdue",
                            details={"agent3_result": "escalated_manager"},
                        )
                    )
            else:
                notify(db, t.hotel_id, t.id, "sla_warning", "reception")
        for s in db.scalars(select(Stay).where(Stay.declared_at.is_(None), Stay.due <= ts + 3600)):
            if ts >= s.due:
                notify(db, s.hotel_id, s.id, "declaration_overdue", "manager")
            else:
                notify(db, s.hotel_id, s.id, "declaration_warning", "reception")

    def verify(self, t, accepted):
        if t.status != "reported_done":
            raise HTTPException(409, "Cần nhân viên báo xong trước")
        if accepted:
            t.status = "closed"
            t.verified_at = now()
        else:
            t.status = "in_progress"
            t.finished_at = None
