"""Pipeline — orchestrates the core AI chain.

OCR -> Parse -> Property Match -> Dedup -> Anomaly -> Confidence gate

The confidence gate decides whether a record can be auto-accepted into the
database or must be escalated for human review (HITL), exactly as specified in
the PropFin OS design doc (Module 7 / Agent design).
"""
from __future__ import annotations

import uuid
from pathlib import Path

from .bill_parser import BillParserAgent
from .dedup import DedupAgent, detect_anomaly
from .models import Bill, ExtractionResult, Property
from .ocr_agent import OCRAgent
from .property_matching import PropertyMatchingAgent


class Pipeline:
    def __init__(
        self,
        properties: list[Property],
        ocr_provider: str = "local",
        review_threshold: float = 0.80,
        auto_accept_threshold: float = 0.95,
    ):
        self.ocr = OCRAgent(provider=ocr_provider)
        self.parser = BillParserAgent()
        self.matcher = PropertyMatchingAgent(properties, review_threshold=review_threshold)
        self.dedup = DedupAgent()
        self.auto_accept_threshold = auto_accept_threshold
        self._history: dict[str, list[float]] = {}

    def run(self, path: str) -> ExtractionResult:
        path = str(path)
        bill = Bill(id=Path(path).stem, source_file=Path(path).name)
        bill.raw_text = self.ocr.extract(path)

        res = self.parser.parse(bill)
        res = self.matcher.match(bill.raw_text, res)

        # dedup
        is_dup, dup_of = self.dedup.check(res)
        if is_dup:
            res.is_duplicate = True
            res.duplicate_of = dup_of
            res.notes.append(f"duplicate of {dup_of}")

        # anomaly (only against non-duplicate history)
        if not res.is_duplicate:
            hist = self._history.setdefault(res.category.value, [])
            is_anom, reason = detect_anomaly(res, hist)
            if is_anom:
                res.is_anomaly = True
                res.anomaly_reason = reason
                res.notes.append(reason)
            if res.amount is not None:
                hist.append(res.amount)

        # confidence gate -> HITL decision
        if res.confidence < self.auto_accept_threshold:
            res.needs_review = True
        if res.is_duplicate or res.is_anomaly:
            res.needs_review = True

        return res

    def run_batch(self, paths) -> list[ExtractionResult]:
        return [self.run(p) for p in paths]
