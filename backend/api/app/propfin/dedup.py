"""Dedup + Anomaly Agent.

Dedup:    two bills with identical (reference, amount, due_date, category) are
          treated as duplicates — the second is flagged, not stored.
Anomaly:  a bill whose amount exceeds 3x the running median for its category is
          flagged for review (catches mis-scans, double-charges, wrong currency).
"""
from __future__ import annotations

import statistics

from .models import ExtractionResult

# fields that uniquely identify a bill instance
KEY_FIELDS = ("reference", "amount", "due_date", "category")


def _dedup_key(res: ExtractionResult):
    return tuple(getattr(res, f) for f in KEY_FIELDS)


class DedupAgent:
    def __init__(self):
        self._seen: dict = {}

    def check(self, res: ExtractionResult) -> tuple[bool, str | None]:
        key = _dedup_key(res)
        if any(v is None for v in key):
            return False, None  # cannot dedupe without a full key
        if key in self._seen:
            return True, self._seen[key]
        self._seen[key] = res.bill_id
        return False, None


def detect_anomaly(res: ExtractionResult, history: list[float], multiplier: float = 3.0) -> tuple[bool, str | None]:
    if res.amount is None or not history:
        return False, None
    median = statistics.median(history)
    if res.amount > median * multiplier:
        return True, f"amount ${res.amount:.2f} > {multiplier}x category median ${median:.2f}"
    return False, None
