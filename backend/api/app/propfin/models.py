"""Core data models for the PropFin Spike."""
from __future__ import annotations

from dataclasses import dataclass, field, asdict
from enum import Enum
from typing import Optional


class BillCategory(str, Enum):
    COUNCIL = "council"
    WATER = "water"
    ELECTRICITY = "electricity"
    GAS = "gas"
    INSURANCE = "insurance"
    MORTGAGE = "mortgage"
    LAND_TAX = "land_tax"
    BODY_CORP = "body_corp"
    INTERNET = "internet"
    OTHER = "other"


@dataclass
class Property:
    id: str
    name: str
    address: str
    owner: str


@dataclass
class Bill:
    id: str
    source_file: str
    raw_text: str = ""


@dataclass
class ExtractionResult:
    bill_id: str
    source_file: str
    issuer: Optional[str] = None
    category: BillCategory = BillCategory.OTHER
    amount: Optional[float] = None
    currency: str = "AUD"
    due_date: Optional[str] = None  # ISO YYYY-MM-DD
    gst: Optional[float] = None
    reference: Optional[str] = None
    period: Optional[str] = None
    property_id: Optional[str] = None
    confidence: float = 0.0
    needs_review: bool = True
    is_duplicate: bool = False
    duplicate_of: Optional[str] = None
    is_anomaly: bool = False
    anomaly_reason: Optional[str] = None
    notes: list = field(default_factory=list)

    def to_dict(self) -> dict:
        d = asdict(self)
        d["category"] = self.category.value
        return d
