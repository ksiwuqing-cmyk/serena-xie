"""SQLAlchemy ORM models for the MVP.

Bill.status state machine:
  pending -> review  (needs human confirmation)
  pending -> accepted (auto-accepted, confidence >= AUTO_ACCEPT_THRESHOLD)
  review  -> accepted | rejected  (HITL decision)
"""
from __future__ import annotations

import json
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Enum as SAEnum, Float, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base
from app.propfin.models import BillCategory


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Property(Base):
    __tablename__ = "properties"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    address: Mapped[str] = mapped_column(String, nullable=False)
    owner: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=_utcnow)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "address": self.address,
            "owner": self.owner,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Bill(Base):
    __tablename__ = "bills"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    source_file: Mapped[str] = mapped_column(String, nullable=False)
    issuer: Mapped[str | None] = mapped_column(String, nullable=True)
    category: Mapped[BillCategory] = mapped_column(SAEnum(BillCategory), default=BillCategory.OTHER)
    amount: Mapped[float | None] = mapped_column(Float, nullable=True)
    currency: Mapped[str] = mapped_column(String, default="AUD")
    due_date: Mapped[str | None] = mapped_column(String, nullable=True)  # ISO YYYY-MM-DD
    gst: Mapped[float | None] = mapped_column(Float, nullable=True)
    reference: Mapped[str | None] = mapped_column(String, nullable=True)
    period: Mapped[str | None] = mapped_column(String, nullable=True)
    property_id: Mapped[str | None] = mapped_column(ForeignKey("properties.id"), nullable=True)

    confidence: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String, default="pending")  # pending|review|accepted|rejected
    needs_review: Mapped[bool] = mapped_column(Boolean, default=True)
    is_duplicate: Mapped[bool] = mapped_column(Boolean, default=False)
    duplicate_of: Mapped[str | None] = mapped_column(String, nullable=True)
    is_anomaly: Mapped[bool] = mapped_column(Boolean, default=False)
    anomaly_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes_json: Mapped[str] = mapped_column(Text, default="[]")  # JSON-encoded list

    created_at: Mapped[datetime] = mapped_column(DateTime, default=_utcnow)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "source_file": self.source_file,
            "issuer": self.issuer,
            "category": self.category.value,
            "amount": self.amount,
            "currency": self.currency,
            "due_date": self.due_date,
            "gst": self.gst,
            "reference": self.reference,
            "period": self.period,
            "property_id": self.property_id,
            "confidence": self.confidence,
            "status": self.status,
            "needs_review": self.needs_review,
            "is_duplicate": self.is_duplicate,
            "duplicate_of": self.duplicate_of,
            "is_anomaly": self.is_anomaly,
            "anomaly_reason": self.anomaly_reason,
            "notes": json.loads(self.notes_json) if self.notes_json else [],
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
