"""Regenerate the checked-in FastAPI contract for the typed web client."""

import json
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
API = ROOT / "01_SOURCE_CODE" / "services" / "api"
SERVICES = ROOT / "01_SOURCE_CODE" / "services"
sys.path[:0] = [str(API), str(SERVICES)]
runtime = tempfile.TemporaryDirectory(prefix="hosmind-openapi-")
os.environ.update(
    HOSMIND_TEST="1",
    HOSMIND_DATA=runtime.name,
    DATABASE_URL="",
    REDIS_URL="",
    DEMO_MODE="1",
    AUTO_SEED_DEMO="false",
    ALLOW_PUBLIC_DEMO="0",
)

from app.main import app  # noqa: E402

output = ROOT / "01_SOURCE_CODE" / "packages" / "contracts" / "openapi.json"
output.write_text(
    json.dumps(app.openapi(), ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8",
)
print(f"Updated {output.relative_to(ROOT)}")
