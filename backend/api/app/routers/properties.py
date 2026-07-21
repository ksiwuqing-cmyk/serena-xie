"""Property + dashboard stats endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Bill, Property
from app.schemas import StatsResponse

router = APIRouter(prefix="/api", tags=["properties"])


@router.get("/properties")
def list_properties(db: Session = Depends(get_db)) -> list[dict]:
    return [p.to_dict() for p in db.query(Property).order_by(Property.id).all()]


@router.get("/stats")
def stats(db: Session = Depends(get_db)) -> dict:
    total_properties = db.query(Property).count()
    total_bills = db.query(Bill).count()
    pending_review = db.query(Bill).filter(Bill.status == "review").count()
    accepted = db.query(Bill).filter(Bill.status == "accepted").count()
    rejected = db.query(Bill).filter(Bill.status == "rejected").count()
    duplicates = db.query(Bill).filter(Bill.is_duplicate.is_(True)).count()
    anomalies = db.query(Bill).filter(Bill.is_anomaly.is_(True)).count()
    total_amount = db.query(func.coalesce(func.sum(Bill.amount), 0.0)).scalar() or 0.0
    return StatsResponse(
        total_properties=total_properties,
        total_bills=total_bills,
        pending_review=pending_review,
        accepted=accepted,
        rejected=rejected,
        duplicates=duplicates,
        anomalies=anomalies,
        total_amount=float(total_amount),
    ).model_dump()
