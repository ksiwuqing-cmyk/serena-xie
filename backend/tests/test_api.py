"""Integration tests for the MVP API.

Runs against SQLite (no Docker/Postgres needed) via FastAPI TestClient.
ReportLab generates real PDFs on the fly so the OCR->Parse->Match chain
is exercised end-to-end, exactly like production.
"""
from __future__ import annotations

import io

import pytest
from reportlab.pdfgen import canvas


@pytest.fixture
def client(monkeypatch, tmp_path):
    db_file = tmp_path / "test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")
    monkeypatch.setenv("UPLOAD_DIR", str(tmp_path / "uploads"))
    from fastapi.testclient import TestClient

    from app.db import init_db
    from app.main import app

    init_db()
    with TestClient(app) as c:
        yield c


def _pdf(lines: list[str]) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    y = 780
    for ln in lines:
        c.drawString(80, y, ln)
        y -= 22
    c.save()
    return buf.getvalue()


def test_properties_seeded(client):
    r = client.get("/api/properties")
    assert r.status_code == 200
    assert len(r.json()) == 4


def test_stats_start_empty(client):
    s = client.get("/api/stats").json()
    assert s["total_properties"] == 4
    assert s["total_bills"] == 0
    assert s["pending_review"] == 0


def test_ingest_council_and_review(client):
    pdf = _pdf([
        "City of Sydney Council",
        "12 Smith St, Surry Hills NSW 2010",
        "Total Amount Due: $1,250.00",
        "Due Date: 15/08/2025",
        "GST: $113.64",
        "Reference: SYD-12345",
    ])
    r = client.post("/api/ingest", files={"file": ("council.pdf", pdf, "application/pdf")})
    assert r.status_code == 200
    d = r.json()
    assert d["category"] == "council"
    assert d["amount"] == 1250.0
    assert d["property_id"] == "P1"
    assert d["reference"] == "SYD-12345"

    if d["needs_review"]:
        rr = client.post(f"/api/bills/{d['id']}/review", json={"decision": "accept"})
        assert rr.status_code == 200
        assert rr.json()["status"] == "accepted"

    assert client.get("/api/stats").json()["total_bills"] == 1


def test_ingest_duplicate_detection(client):
    base = [
        "Origin Energy",
        "88 Beach Rd, Bondi NSW 2026",
        "Total Amount Due: $152.30",
        "Due Date: 20/07/2025",
        "Reference: ORG-77777",
    ]
    d1 = client.post("/api/ingest", files={"file": ("e1.pdf", _pdf(base), "application/pdf")}).json()
    d2 = client.post("/api/ingest", files={"file": ("e2.pdf", _pdf(base), "application/pdf")}).json()
    assert d1["is_duplicate"] is False
    assert d2["is_duplicate"] is True


def test_reject_endpoint(client):
    pdf = _pdf([
        "AusGrid Electricity",
        "12 Smith St, Surry Hills NSW 2010",
        "Total Amount Due: $98.40",
        "Due Date: 01/09/2025",
        "Reference: AG-555",
    ])
    d = client.post("/api/ingest", files={"file": ("e.pdf", pdf, "application/pdf")}).json()
    rr = client.post(f"/api/bills/{d['id']}/review", json={"decision": "reject", "note": "not mine"})
    assert rr.status_code == 200
    assert rr.json()["status"] == "rejected"


def test_list_filter_by_status(client):
    pdf = _pdf([
        "City of Sydney Council",
        "12 Smith St, Surry Hills NSW 2010",
        "Total Amount Due: $500.00",
        "Due Date: 10/08/2025",
        "Reference: SYD-999",
    ])
    client.post("/api/ingest", files={"file": ("c.pdf", pdf, "application/pdf")})
    r = client.get("/api/bills", params={"status": "review"})
    assert r.status_code == 200
    assert isinstance(r.json(), list)
