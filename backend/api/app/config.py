"""Runtime configuration — reads from environment, falls back to local-dev defaults.

The same code runs in Docker (PostgreSQL) and locally (SQLite) by switching
DATABASE_URL. No pydantic-settings dependency so the image stays tiny.
"""
from __future__ import annotations

import os
from pathlib import Path

# api/app/config.py -> api/app -> api -> mvp-scaffold
BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings:
    # PostgreSQL in Docker, SQLite locally for zero-dependency verification.
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'propfin.db'}")
    UPLOAD_DIR: Path = Path(os.getenv("UPLOAD_DIR", str(BASE_DIR / "uploads")))
    OCR_PROVIDER: str = os.getenv("OCR_PROVIDER", "local")  # local | azure
    REVIEW_THRESHOLD: float = float(os.getenv("REVIEW_THRESHOLD", "0.80"))
    AUTO_ACCEPT_THRESHOLD: float = float(os.getenv("AUTO_ACCEPT_THRESHOLD", "0.95"))
    CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "*")
    # Optional. If set AND the bills table is empty on startup, the API
    # auto-ingests every *.pdf in this directory as demo bills (one-shot).
    # Leave unset to keep your own data untouched. Used by the packaged
    # "download & run" build so the demo is pre-populated.
    SEED_FIXTURES_DIR: str | None = os.getenv("SEED_FIXTURES_DIR")

    def __init__(self) -> None:
        self.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


settings = Settings()
