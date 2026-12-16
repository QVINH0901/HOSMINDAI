import pytest
from sqlalchemy import select

from app.auth_tenant.access import hash_password
from app.config import now
from app.db import SessionLocal
from app.hotel_setup.seed import seed_policies
from app.models import SOP, Alert, ExperimentMetric, Task, User
from app.request_orchestration.agents import MonitorAgent


def test_emergency_alert(client, auth, stay):
    r = client.post(
        "/guest/requests",
        headers={"X-Guest-Token": stay["guest_token"]},
        json={"text": "Có khói!", "button": "cleaning"},
    )
    assert r.status_code == 201, r.text
    assert r.json()["alert"] == "red" and r.json()["contact_reception"]
    alerts = client.get("/alerts", headers=auth["desk"]).json()
    assert any(a["subject"] == r.json()["request_id"] and a["severity"] == "red" for a in alerts)


def test_emergency_with_missing_sop(client, auth, stay):
    with SessionLocal.begin() as db:
        db.delete(db.scalar(select(SOP).filter_by(hotel_id="demo", category="emergency")))
    try:
        r = client.post(
            f"/stays/{stay['stay_id']}/requests", headers=auth["desk"], json={"text": "Cấp cứu"}
        )
        assert r.status_code == 201, r.text
        body = r.json()
        assert body["alert"] == "red" and body["risk"] == 3
        assert {"gate": "emergency_default_sop"} in body["trace"]
        alerts = client.get("/alerts", headers=auth["desk"]).json()
        assert any(a["subject"] == body["request_id"] and a["severity"] == "red" for a in alerts)
    finally:
        with SessionLocal.begin() as db:
            seed_policies(db, "demo")


@pytest.mark.parametrize(
    "text",
    ["Hoàn tiền", "Giảm giá", "Tôi cần đổi phòng", "Bồi thường và thêm khăn", "Nâng hạng phòng"],
)
def test_manager_only(client, auth, stay, text):
    r = client.post(f"/stays/{stay['stay_id']}/requests", headers=auth["desk"], json={"text": text})
    assert r.status_code == 201, r.text
    assert r.json()["risk"] == 3
    for t in r.json()["tasks"]:
        assert t["status"] == "manager_review" and t["proposed_staff_id"] is None
        path = "/tasks/" + t["id"]
        assert client.post(path + "/progress?action=start", headers=auth["desk"]).status_code == 409
        for name in ["desk", "tech"]:
            assert (
                client.post(
                    path + "/decision", headers=auth[name], json={"decision": "approve"}
                ).status_code
                == 403
            )
        r = client.post(path + "/decision", headers=auth["manager"], json={"decision": "approve"})
        assert r.status_code == 200 and r.json()["approved_by"], r.text


def test_split_sla_complete_reopen(client, auth, stay):
    guest = {"X-Guest-Token": stay["guest_token"]}
    r = client.post(
        "/guest/requests",
        headers=guest,
        json={"text": "Phòng 302 máy lạnh kêu to, cho mình thêm 2 khăn tắm"},
    )
    req = client.get("/requests/" + r.json()["request_id"], headers=auth["desk"]).json()
    tasks = {t["category"]: t for t in req["tasks"]}
    assert tasks.keys() == {"maintenance", "towels"}
    t = tasks["maintenance"]
    assert t["proposed_staff_id"] and not t["assignee_id"]
    path = "/tasks/" + t["id"]
    assert (
        client.post(path + "/decision", headers=auth["desk"], json={"decision": "approve"}).json()[
            "status"
        ]
        == "assigned"
    )
    assert any(row["id"] == t["id"] for row in client.get("/tasks", headers=auth["tech"]).json())
    assert client.post(path + "/progress?action=start", headers=auth["linen"]).status_code == 403
    with SessionLocal.begin() as db:
        task = db.get(Task, t["id"])
        task.due = now() + 120
        for ts in (now(), now(), now() + 130, now() + 130):
            MonitorAgent().run(db, ts)
        kinds = db.scalars(select(Alert.kind).filter_by(subject=t["id"])).all()
        assert sorted(kinds) == ["sla_overdue", "sla_warning"]
    for name, kind in [("desk", "sla_warning"), ("manager", "sla_overdue")]:
        assert any(
            a["subject"] == t["id"] and a["kind"] == kind
            for a in client.get("/alerts", headers=auth[name]).json()
        )
    assert client.post(path + "/progress?action=start", headers=auth["tech"]).status_code == 200
    for action, expected in [("reopen", "in_progress"), ("verify", "closed")]:
        assert client.post(path + "/progress?action=done", headers=auth["tech"]).status_code == 200
        assert (
            client.post("/guest" + path + "/verify?decision=" + action, headers=guest).json()[
                "status"
            ]
            == expected
        )
    with SessionLocal() as db:
        flow = db.scalar(
            select(ExperimentMetric).where(
                ExperimentMetric.request_id == r.json()["request_id"],
                ExperimentMetric.kind == "agent_flow",
            )
        )
        assert flow and flow.agent1_ms is not None and flow.agent2_ms is not None
        assert flow.labels and flow.details["agent2_plan"]
        complete = db.scalar(
            select(ExperimentMetric)
            .where(
                ExperimentMetric.task_id == t["id"],
                ExperimentMetric.kind == "sla_complete",
                ExperimentMetric.agent3_result == "verified",
            )
            .order_by(ExperimentMetric.completed_at_ms.desc())
            .limit(1)
        )
        overdue = db.scalar(
            select(ExperimentMetric).where(
                ExperimentMetric.task_id == t["id"],
                ExperimentMetric.kind == "sla_overdue",
            )
        )
        assert complete and complete.outcome in {"on_time", "overdue"}
        assert complete.agent3_result == "verified" and complete.agent3_ms is not None
        assert overdue and overdue.agent3_result == "escalated_manager"
    exported = client.get("/reports/experiments.csv", headers=auth["manager"])
    assert exported.status_code == 200
    assert "sla_complete" in exported.text and "sla_overdue" in exported.text


def test_hotel_boundary(client, auth, stay):
    with SessionLocal.begin() as db:
        db.add(
            User(
                hotel_id="B",
                username="other",
                role="manager",
                department="management",
                password_hash=hash_password("demo-only"),
            )
        )
    token = client.post(
        "/auth/login", json={"hotel_id": "B", "username": "other", "password": "demo-only"}
    ).json()["access_token"]
    other = {"Authorization": "Bearer " + token}
    assert client.get("/stays", headers=other).json() == []
    assert (
        client.get("/stays/" + stay["stay_id"] + "/declaration.csv", headers=other).status_code
        == 404
    )
    assert client.post("/auth/logout", headers=other).status_code == 200
    assert client.get("/stays", headers=other).status_code == 401
