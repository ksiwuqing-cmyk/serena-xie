"""Ingest endpoint — upload a PDF bill, run it through the AI chain, persist it."""
from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import Bill
from app.services.processor import process_file

router = APIRouter(prefix="/api", tags=["ingest"])


@router.post("/ingest")
async def ingest(file: UploadFile = File(...), db: Session = Depends(get_db)) -> dict:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="MVP accepts PDF files only")
    bid = uuid.uuid4().hex
    dest = settings.UPLOAD_DIR / f"{bid}_{file.filename}"
    dest.write_bytes(await file.read())
    bill = process_file(dest)
    return bill.to_dict()
