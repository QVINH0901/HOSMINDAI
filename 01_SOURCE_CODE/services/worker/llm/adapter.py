"""Bounded text classifier. The remote service can return labels only."""

import os
import re
import unicodedata
from urllib.parse import urlparse

import httpx
from pydantic import BaseModel, ConfigDict, Field

# Positive vocabulary filter also removes unmarked personal names and identifiers.
VOCAB = set(
    """i my the an a please bring give need can have some want would like me to is no not and
more extra another towels towel bathroom clean cleaning dirty bedsheet sheets pillow blanket
water drinking bottle bottles wifi wi fi internet password connection breakfast food time
broken noisy loud leaking air conditioning conditioner aircon ac shower light toilet hot cold
switch change new room rooms upgrade late early check in out checkout checkin help send
refund money back price lower discount compensation payment pay charge hotel return service
toi muon xin cho them vai can nho giup o va voi phong co khong bi cac khach lam on
khan tam mat nuoc uong chai binh don dep ve sinh giuong goi men nong lanh
may dieu hoa keu to hong hu chay roi den vo mat ket noi mang mat khau an sang gio
thay doi khac chuyen nang hang nhan tra som muon tre hoan tien giam gia boi thuong den bu thanh toan
mang len hai mot ba bon nam gap sua chua gap goi le tan quat bi do het them sua ngay loi thieu""".split()
)


def fold(text):
    text = unicodedata.normalize("NFD", text.casefold().replace("đ", "d"))
    return " ".join(
        re.findall("[a-z0-9]+", "".join(c for c in text if not unicodedata.combining(c)))
    )


def mask_pii(text):
    text = re.sub(r"(?i)\S+@\S+|https?://\S+|\b\w*\d\w*\b", " ", text)
    text = re.sub(
        r"(?i)\b(?:tên tôi là|tôi là|họ tên|my name is|i am|ms\.|mr\.)\s+[^,.;\n]+", " ", text
    )
    return " ".join(w if w in VOCAB else "[MASK]" for w in fold(text).split())


class Prediction(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    categories: list[str] = Field(min_length=1, max_length=15)
    confidence: float = Field(ge=0, le=1)


def classify(text, allowed):
    url, key, model = (os.getenv(k, "").strip() for k in ("LLM_URL", "LLM_API_KEY", "LLM_MODEL"))
    gemini = not any((url, key, model)) and bool(os.getenv("GEMINI_API_KEY", "").strip())
    if gemini:
        url = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
        key = os.environ["GEMINI_API_KEY"].strip()
        model = os.getenv("GEMINI_MODEL", "").strip() or "gemini-2.5-flash-lite"
    if not all((url, key, model)):
        return None, "no_key"
    try:
        address = urlparse(url)
        if address.scheme != "https" and not (
            address.scheme == "http" and address.hostname in ("localhost", "127.0.0.1", "::1")
        ):
            return None, "invalid_endpoint"
        payload = {
            "model": model,
            "messages": [
                {
                    "role": "system",
                    "content": "Hotel request classification. Identify every separate service. Return only JSON with categories (array of labels) and confidence (number 0 to 1). Allowed labels: "
                    + ", ".join(sorted(allowed)),
                },
                {"role": "user", "content": mask_pii(text)},
            ],
            "max_tokens": 160,
            "temperature": 0,
        }
        if gemini:
            payload["response_format"] = {"type": "json_object"}
        timeout = min(10, max(0.2, float(os.getenv("LLM_TIMEOUT_SECONDS", "3"))))
        with httpx.Client(timeout=timeout, trust_env=False, follow_redirects=False) as client:
            response = client.post(url, headers={"Authorization": f"Bearer {key}"}, json=payload)
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        result = Prediction.model_validate_json(content)
        if not set(result.categories) <= allowed:
            return None, "invalid_label"
        if result.confidence < float(os.getenv("LLM_MIN_CONFIDENCE", "0.80")):
            return None, "low_confidence"
        return result, "llm"
    except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError, UnicodeError):
        return None, "unavailable_or_invalid"
