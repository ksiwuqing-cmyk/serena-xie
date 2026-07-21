"""Azure Document Intelligence OCR provider (production path).

This module is the real integration point for scans/photos. It is NOT exercised
by the local Spike (which uses pdfplumber on born-digital PDFs) but is wired so
that flipping `OCRAgent(provider="azure")` + setting the env var is all that's
needed once a key exists.

Env:  AZURE_DI_ENDPOINT, AZURE_DI_KEY
"""
from __future__ import annotations

import os
from pathlib import Path


def extract_text(path: str) -> str:
    endpoint = os.getenv("AZURE_DI_ENDPOINT")
    key = os.getenv("AZURE_DI_KEY")
    if not endpoint or not key:
        raise RuntimeError(
            "Azure Document Intelligence not configured. Set AZURE_DI_ENDPOINT and "
            "AZURE_DI_KEY, or use provider='local' for born-digital PDFs."
        )
    # Lazy import so the Spike has no hard Azure dependency.
    from azure.ai.formrecognizer import DocumentAnalysisClient
    from azure.core.credentials import AzureKeyCredential

    client = DocumentAnalysisClient(endpoint, AzureKeyCredential(key))
    with Path(path).open("rb") as f:
        poller = client.begin_analyze_document("prebuilt-invoice", f)
    result = poller.result()

    chunks: list[str] = []
    for page in result.pages:
        for line in page.lines or []:
            chunks.append(line.content)
    return "\n".join(chunks)
