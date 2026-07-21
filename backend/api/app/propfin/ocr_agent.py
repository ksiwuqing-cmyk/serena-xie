"""OCR Agent — turns a document into raw text.

Two providers:
  * local  : pdfplumber text-layer extraction (born-digital PDFs). Runs with no keys.
  * azure  : Azure Document Intelligence (scans / photos). Wired in providers/azure_di.py.
"""
from __future__ import annotations

from pathlib import Path

import pdfplumber


class OCRAgent:
    def __init__(self, provider: str = "local"):
        self.provider = provider

    def extract(self, path: str) -> str:
        if self.provider == "azure":
            from .providers.azure_di import extract_text
            return extract_text(path)
        return self._local_extract(path)

    def _local_extract(self, path: str) -> str:
        parts: list[str] = []
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                parts.append(page.extract_text() or "")
        return "\n".join(parts).strip()
