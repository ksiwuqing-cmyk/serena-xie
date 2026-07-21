"""Bill endpoints — list, fetch, and the human-in-the-loop review decision."""
from __future__ import annotations

import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Bill
from app.schemas import ReviewDecision

router = APIRouter(prefix="/api", tags=["bills"])


@router.get("/bills")
def list_bills(
    status: str | None = None,
    property_id: str | None = None,
    db: Session = Depends(get_db),
) -> list[dict]:
    q = db.query(Bill)
    if status:
        q = q.filter(Bill.status == status)
    if property_id:
        q = q.filter(Bill.property_id == property_id)
    return [b.to_dict() for b in q.order_by(Bill.created_at.desc()).all()]


@router.get("/bills/{bill_id}")
def get_bill(bill_id: str, db: Session = Depends(get_db)) -> dict:
    bill = db.get(Bill, bill_id)
    if not bill:
        raise HTTPException(status_code=404, detail="bill not found")
    return bill.to_dict()


@router.post("/bills/{bill_id}/review")
def review(bill_id: str, payload: ReviewDecision, db: Session = Depends(get_db)) -> dict:
    bill = db.get(Bill, bill_id)
    if not bill:
        raise HTTPException(status_code=404, detail="bill not found")
    if payload.decision not in ("accept", "reject"):
        raise HTTPException(status_code=400, detail="decision must be 'accept' or 'reject'")

    bill.status = "accepted" if payload.decision == "accept" else "rejected"
    bill.needs_review = False
    if payload.note:
        notes = json.loads(bill.notes_json) if bill.notes_json else []
        notes.append(f"review[{payload.decision}]: {payload.note}")
        bill.notes_json = json.dumps(notes, ensure_ascii=False)

    db.commit()
    db.refresh(bill)
    return bill.to_dict()
