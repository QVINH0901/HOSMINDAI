import httpx
import pytest

from app.request_orchestration.agents import IntakeAgent
from worker.llm import adapter


@pytest.mark.parametrize(
    "text",
    [
        "cháy ở hành lang",
        "khói",
        "cấp cứu",
        "ngộ độc",
        "té ngã",
        "smoke",
        "I fell",
        "FIRE",
        "cap cuu",
    ],
)
def test_emergency_short_circuit(text, monkeypatch):
    def forbidden(*args):
        pytest.fail("LLM phải được bỏ qua")

    monkeypatch.setattr(adapter, "classify", forbidden)
    assert IntakeAgent().run(text, "towels").labels == ["emergency"]
    assert IntakeAgent().run("", "wifi").labels == ["wifi"]


def test_diacritics():
    assert IntakeAgent().run("Máy lạnh không chạy").labels == ["maintenance"]


def setup_llm(monkeypatch):
    monkeypatch.setenv("LLM_URL", "https://example.invalid/v1/chat/completions")
    monkeypatch.setenv("LLM_API_KEY", "fake-local")
    monkeypatch.setenv("LLM_MODEL", "simulated")


def test_pii_and_risk_floor(monkeypatch):
    setup_llm(monkeypatch)

    def reply(self, url, **kwargs):
        sent = kwargs["json"]["messages"][1]["content"]
        for value in ["@", "090", "G123", "123", "nguyen", "van", "example", "302"]:
            assert value not in sent
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={
                "choices": [
                    {"message": {"content": '{"categories":["towels","water"],"confidence":0.95}'}}
                ]
            },
        )

    monkeypatch.setattr(httpx.Client, "post", reply)
    r = IntakeAgent().run("Nguyễn Văn A 090.123.4567, G12345678 a@example.com phòng 302, hoàn tiền")
    assert r.mode == "llm" and set(r.labels) == {"refund", "water", "towels"}


@pytest.mark.parametrize(
    "response",
    [
        "failure",
        "bad json",
        '{"categories":["payment_tool"],"confidence":1}',
        '{"categories":["towels"],"confidence":0.01}',
    ],
)
def test_llm_fallback(monkeypatch, response):
    setup_llm(monkeypatch)

    def reply(self, url, **kwargs):
        if response == "failure":
            raise httpx.ConnectTimeout("offline")
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": {"content": response}}]},
        )

    monkeypatch.setattr(httpx.Client, "post", reply)
    result = IntakeAgent().run("Thêm khăn, máy lạnh kêu to")
    assert result.mode != "llm" and set(result.labels) == {"towels", "maintenance"}
