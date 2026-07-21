"""Service layer that wraps the validated PropFin core-AI Pipeline.

Reuses the exact OCR -> Parse -> Match -> Dedup -> Anomaly -> Confidence-gate
chain proven in the Spike, persisting the result as a Bill row.
"""
from __future__ import annotations

import json
import uuid
from pathlib import Path

from app.config import settings
from app.db import SessionLocal
from app.models import Bill, Property
from app.propfin.models import Property as PropModel
from app.propfin.pipeline import Pipeline

_pipeline: Pipeline | None = None


def get_pipeline() -> Pipeline:
    """Lazily build a singleton pipeline seeded from current properties."""
    global _pipeline
    if _pipeline is None:
        db = SessionLocal()
        try:
            props = [
                PropModel(id=p.id, name=p.name, address=p.address, owner=p.owner)
                for p in db.query(Property).all()
            ]
        finally:
            db.close()
        _pipeline = Pipeline(
            props,
            ocr_provider=settings.OCR_PROVIDER,
            review_threshold=settings.REVIEW_THRESHOLD,
            auto_accept_threshold=settings.AUTO_ACCEPT_THRESHOLD,
        )
    return _pipeline


def process_file(path: Path) -> Bill:
    res = get_pipeline().run(str(path))
    bill = Bill(
        id=uuid.uuid4().hex,
        source_file=res.source_file,
        issuer=res.issuer,
        category=res.category,
        amount=res.amount,
        currency=res.currency,
        due_date=res.due_date,
        gst=res.gst,
        reference=res.reference,
        period=res.period,
        property_id=res.property_id,
        confidence=res.confidence,
        needs_review=res.needs_review,
        is_duplicate=res.is_duplicate,
        duplicate_of=res.duplicate_of,
        is_anomaly=res.is_anomaly,
        anomaly_reason=res.anomaly_reason,
        notes_json=json.dumps(res.notes, ensure_ascii=False),
        status="review" if res.needs_review else "accepted",
    )
    db = SessionLocal()
    try:
        db.add(bill)
        db.commit()
        db.refresh(bill)
    finally:
        db.close()
    return bill


def seed_fixtures(fixtures_dir: str | Path) -> int:
    """Ingest every *.pdf in ``fixtures_dir`` as a demo bill.

    Idempotency is enforced by the caller (it only calls this when the bills
    table is empty), so re-running startup never duplicates data.
    """
    d = Path(fixtures_dir)
    if not d.is_dir():
        print(f"[seed] fixtures dir not found: {fixtures_dir}")
        return 0
    ingested = 0
    for pdf in sorted(d.glob("*.pdf")):
        try:
            process_file(pdf)
            ingested += 1
            print(f"[seed] ingested {pdf.name}")
        except Exception as e:  # noqa: BLE001  keep seeding the rest on a bad file
            print(f"[seed] failed {pdf.name}: {e}")
    return ingested
