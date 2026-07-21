"""Property Matching Agent — links a parsed bill to one of the user's properties.

Strategy (deterministic, runnable without keys):
  1. Exact substring match of the property address in the bill text (gold signal).
  2. Fallback: fuzzy token ratio between address and the bill's address-like lines.
Confidence = best match score. Below `review_threshold` the record is flagged
for human review (the production system would escalate to the LLM matcher).
"""
from __future__ import annotations

import re
from difflib import SequenceMatcher

from .models import ExtractionResult, Property

_ADDRESS_LINE_RE = re.compile(r"\d+\s+[A-Za-z].*(?:St|Street|Rd|Road|Ave|Avenue|Dr|Drive|Ln|Lane|Ct|Court|Pl|Place|Way|Close|Cres|Crescent)\b", re.I)


def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", s.strip().lower())


class PropertyMatchingAgent:
    def __init__(self, properties: list[Property], review_threshold: float = 0.80):
        self.properties = properties
        self.review_threshold = review_threshold

    def match(self, text: str, res: ExtractionResult) -> ExtractionResult:
        norm_text = _norm(text)
        address_lines = [ln for ln in text.splitlines() if _ADDRESS_LINE_RE.search(ln)]
        candidates = address_lines if address_lines else text.splitlines()

        best_pid, best_score = None, 0.0
        for p in self.properties:
            np_addr = _norm(p.address)
            score = 0.0
            if np_addr in norm_text:
                score = 1.0
            else:
                for ln in candidates:
                    r = SequenceMatcher(None, np_addr, _norm(ln)).ratio()
                    score = max(score, r)
            if score > best_score:
                best_score, best_pid = score, p.id

        res.property_id = best_pid
        res.confidence = round(best_score, 3)
        if best_score < self.review_threshold:
            res.needs_review = True
            res.notes.append(f"property match score {best_score:.2f} < {self.review_threshold}")
        else:
            res.needs_review = False
        return res
