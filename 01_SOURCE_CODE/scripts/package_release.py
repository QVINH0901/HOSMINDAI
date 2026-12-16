"""Package source and submission documents without installed or private runtime data."""

import argparse
from os import walk
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[2]
OMIT_DIRS = {
    ".git",
    ".venv",
    "venv",
    ".runtime",
    ".runtime-webdemo",
    "node_modules",
    "dist",
    "__pycache__",
    ".pytest_cache",
    ".ruff_cache",
    ".cache",
    "test-results",
    "playwright-report",
}
OMIT_SUFFIXES = {
    ".key",
    ".pem",
    ".p12",
    ".pfx",
    ".pyc",
    ".pyo",
    ".db",
    ".sqlite",
    ".sqlite3",
    ".tsbuildinfo",
    ".zip",
}


def include(path: Path) -> bool:
    relative = path.relative_to(ROOT)
    return (
        not path.is_symlink()
        and not any(part in OMIT_DIRS for part in relative.parts)
        and not (path.name.startswith(".env") and path.name != ".env.example")
        and path.name != ".DS_Store"
        and path.suffix.lower() not in OMIT_SUFFIXES
        and ".sqlite" not in path.name
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT.parent / f"{ROOT.name}_Buoc-5B.zip")
    output = parser.parse_args().output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    files = []
    for directory_name, names, filenames in walk(ROOT):
        directory = Path(directory_name)
        names[:] = sorted(
            name for name in names if name not in OMIT_DIRS and not (directory / name).is_symlink()
        )
        files.extend(
            p
            for name in sorted(filenames)
            if include(p := directory / name) and p.resolve() != output
        )
    with NamedTemporaryFile(dir=output.parent, suffix=".zip", delete=False) as temporary:
        staging = Path(temporary.name)
    try:
        with ZipFile(staging, "w", ZIP_DEFLATED, compresslevel=9) as archive:
            for path in sorted(files):
                archive.write(path, Path(ROOT.name) / path.relative_to(ROOT))
        with ZipFile(staging) as archive:
            if bad := archive.testzip():
                raise RuntimeError(f"Archive integrity check failed: {bad}")
        staging.replace(output)
    finally:
        staging.unlink(missing_ok=True)
    print(f"Created {output.name}: {len(files)} files, {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
