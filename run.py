"""Portable bootstrap for the demo. Run from any working directory."""

import hashlib
import os
import subprocess
import sys
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "01_SOURCE_CODE"


def main():
    if sys.version_info < (3, 11):
        raise SystemExit("Cần Python 3.11 trở lên.")
    os.chdir(ROOT)
    directory = Path(os.environ.get("HOSMIND_VENV", ROOT / ".venv")).resolve()
    python = directory / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if not python.exists():
        venv.create(directory, with_pip=True)
    arguments = sys.argv[1:]
    mode = arguments.pop(0) if arguments and not arguments[0].startswith("-") else "serve"
    if mode not in {"serve", "test", "seed", "worker", "admin", "migrate"}:
        raise SystemExit("python3 run.py [serve|seed|test|worker|admin|migrate]")
    req = Path("requirements.txt")
    marker = directory / ".hosmind-requirements"
    digest = hashlib.sha256(req.read_bytes()).hexdigest()
    if not marker.exists() or marker.read_text() != digest:
        subprocess.check_call(
            [str(python), "-m", "pip", "--disable-pip-version-check", "install", "-r", str(req)]
        )
        marker.write_text(digest)
    os.environ["PYTHONPATH"] = os.pathsep.join(
        map(str, [SOURCE / "services" / "api", SOURCE / "services"])
    )
    os.environ["PYTHONDONTWRITEBYTECODE"] = "1"
    if mode == "test":
        args = [
            "-m",
            "pytest",
            "-q",
            "-p",
            "no:cacheprovider",
            "01_SOURCE_CODE/tests",
            *arguments,
        ]
    elif mode == "seed":
        args = ["03_DEMO_DATA/seed-demo-hotel/seed.py"]
    else:
        if mode == "serve" and (
            "--host=0.0.0.0" in arguments
            or any(
                name == "--host" and value == "0.0.0.0"
                for name, value in zip(arguments, arguments[1:])
            )
        ):
            # An explicit wildcard bind opts into the public synthetic demo banner.
            os.environ.setdefault("ALLOW_PUBLIC_DEMO", "1")
        args = ["-m", "app.cli", mode, *arguments]
    os.execv(str(python), [str(python), *args])


if __name__ == "__main__":
    main()
