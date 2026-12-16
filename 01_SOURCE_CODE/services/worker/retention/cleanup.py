from sqlalchemy import delete, select

from app.audit_retention.events import log
from app.config import IMAGES, TTL
from app.models import ExperimentMetric, ImportBatch, Login, Scan


def path_for(scan):
    return IMAGES / (scan.id + ".enc")


def discard(db, scan, actor, reason):
    path_for(scan).unlink(missing_ok=True)
    log(db, scan.hotel_id, actor, "scan_deleted", scan.id, reason=reason)
    db.delete(scan)


def cleanup(db, ts):
    for scan in db.scalars(select(Scan).where(Scan.expires <= ts).with_for_update()):
        discard(db, scan, "scheduler", "expired")
    db.execute(delete(Login).where(Login.expires <= ts))
    db.execute(
        delete(ImportBatch).where(ImportBatch.expires <= ts, ImportBatch.confirmed_at.is_(None))
    )
    db.execute(
        delete(ExperimentMetric).where(
            ExperimentMetric.kind == "checkin",
            ExperimentMetric.completed_at.is_(None),
            ExperimentMetric.expires_at <= ts,
        )
    )
    # Clean orphaned ciphertext after a crash between file creation and commit.
    for path in IMAGES.glob("*.enc"):
        try:
            if path.stat().st_mtime + TTL < ts and not db.get(Scan, path.stem):
                path.unlink(missing_ok=True)
        except FileNotFoundError:
            continue
