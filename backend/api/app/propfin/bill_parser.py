"""Bill Parser Agent — extracts structured fields from raw bill text.

Hybrid approach (mirrors the production design):
  * deterministic regex/rule extraction for the Spike (runnable, no LLM key)
  * an optional LLM enrichment hook (`enrich_with_llm`) for messy scans later

Extracted fields: issuer, category, amount, due_date, GST, reference, period.
"""
from __future__ import annotations

import re
from datetime import datetime

from .models import Bill, BillCategory, ExtractionResult

# issuer keyword -> category. Order matters (most specific first).
ISSUER_KEYWORDS: dict[str, BillCategory] = {
    "council": BillCategory.COUNCIL,
    "water": BillCategory.WATER,
    "sydney water": BillCategory.WATER,
    "urban utilities": BillCategory.WATER,
    "south east water": BillCategory.WATER,
    "electricity": BillCategory.ELECTRICITY,
    "energy australia": BillCategory.ELECTRICITY,
    "agl": BillCategory.ELECTRICITY,
    "origin energy": BillCategory.ELECTRICITY,
    "gas": BillCategory.GAS,
    "insurance": BillCategory.INSURANCE,
    "allianz": BillCategory.INSURANCE,
    "aami": BillCategory.INSURANCE,
    "mortgage": BillCategory.MORTGAGE,
    "loan": BillCategory.MORTGAGE,
    "land tax": BillCategory.LAND_TAX,
    "state revenue office": BillCategory.LAND_TAX,
    "body corporate": BillCategory.BODY_CORP,
    "owners corporation": BillCategory.BODY_CORP,
    "strata": BillCategory.BODY_CORP,
    "telstra": BillCategory.INTERNET,
    "internet": BillCategory.INTERNET,
    "optus": BillCategory.INTERNET,
}

AMOUNT_RE = re.compile(r"\$\s?([\d,]+\.\d{2})")
DATE_RE = re.compile(r"(\d{1,2}[/\-]\d{1,2}[/\-]\d{2,4})")
GST_RE = re.compile(r"GST\s*:?\s*\$?\s*([\d,]+\.\d{2})", re.I)
REF_RE = re.compile(r"(?:reference|ref|customer\s*no|account\s*no|bill\s*no)[\s:#]*([A-Za-z0-9\-/]{4,})", re.I)

# relative words that often precede the *total amount due*
DUE_AMOUNT_HINTS = ("total amount due", "amount due", "total due", "please pay", "payment due")


class BillParserAgent:
    def parse(self, bill: Bill) -> ExtractionResult:
        text = bill.raw_text or ""
        res = ExtractionResult(bill_id=bill.id, source_file=bill.source_file)

        lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
        head = "\n".join(lines[:8]).lower()

        res.issuer = lines[0] if lines else None

        for kw, cat in ISSUER_KEYWORDS.items():
            if kw in head:
                res.category = cat
                break

        res.amount = self._extract_amount(text)
        res.due_date = self._extract_due_date(text)
        res.gst = self._extract_gst(text)
        res.reference = self._extract_reference(text)
        res.period = self._extract_period(text)
        return res

    # ---- field extractors -------------------------------------------------

    def _extract_amount(self, text: str) -> float | None:
        # Prefer the amount that sits next to a "due" hint; else last $ figure.
        best = None
        for hint in DUE_AMOUNT_HINTS:
            idx = text.lower().find(hint)
            if idx != -1:
                chunk = text[idx: idx + 120]
                m = AMOUNT_RE.search(chunk)
                if m:
                    best = float(m.group(1).replace(",", ""))
                    break
        if best is None:
            amounts = AMOUNT_RE.findall(text)
            if amounts:
                best = float(amounts[-1].replace(",", ""))
        return best

    def _extract_due_date(self, text: str) -> str | None:
        for ln in text.splitlines():
            if "due" in ln.lower():
                m = DATE_RE.search(ln)
                if m:
                    return self._norm_date(m.group(1))
        # fallback: any date on a line mentioning "pay"
        for ln in text.splitlines():
            if "pay" in ln.lower():
                m = DATE_RE.search(ln)
                if m:
                    return self._norm_date(m.group(1))
        return None

    def _extract_gst(self, text: str) -> float | None:
        m = GST_RE.search(text)
        return float(m.group(1).replace(",", "")) if m else None

    def _extract_reference(self, text: str) -> str | None:
        m = REF_RE.search(text)
        return m.group(1) if m else None

    def _extract_period(self, text: str) -> str | None:
        m = re.search(r"(?:period|for the period|statement period)[\s:]*([A-Za-z0-9 \-/]{4,30})", text, re.I)
        return m.group(1).strip() if m else None

    @staticmethod
    def _norm_date(s: str) -> str | None:
        for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%d/%m/%y", "%d-%m-%y"):
            try:
                return datetime.strptime(s, fmt).date().isoformat()
            except ValueError:
                continue
        return None

    # ---- optional LLM enrichment (production path) ------------------------

    def enrich_with_llm(self, res: ExtractionResult, llm_client) -> ExtractionResult:  # pragma: no cover
        """Hook for GPT-4V / Claude extraction on messy scans. No-op in Spike."""
        raise NotImplementedError("Wire an LLM client to enable enrichment.")
