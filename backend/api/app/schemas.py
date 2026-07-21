"""Pydantic request schemas for the MVP API."""
from __future__ import annotations

from pydantic import BaseModel


class ReviewDecision(BaseModel):
    decision: str  # accept | reject
    note: str | None = None


class StatsResponse(BaseModel):
    total_properties: int
    total_bills: int
    pending_review: int
    accepted: int
    rejected: int
    duplicates: int
    anomalies: int
    total_amount: float
