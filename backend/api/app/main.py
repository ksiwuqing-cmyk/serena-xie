"""FastAPI application entrypoint.

Serves the REST API under /api/* and the premium dashboard (static/) at /.
On startup it creates tables and seeds the example portfolio.
"""
from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.db import init_db
from app.routers import bills, ingest, properties


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables + seed the example portfolio (seed lives in app.db).
    init_db()
    # One-shot auto-seed of demo bills when explicitly enabled and DB is empty.
    if settings.SEED_FIXTURES_DIR:
        from app.db import count_bills

        if count_bills() == 0:
            from app.services import processor

            n = processor.seed_fixtures(settings.SEED_FIXTURES_DIR)
            print(f"[seed] auto-seeded {n} demo bills from {settings.SEED_FIXTURES_DIR}")
    yield


app = FastAPI(title="PropFin OS — MVP", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.CORS_ORIGINS.split(",")],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ingest.router)
app.include_router(bills.router)
app.include_router(properties.router)


@app.get("/health", tags=["meta"])
def health() -> dict:
    """Liveness probe for Docker / K8s healthchecks."""
    return {"status": "ok"}


STATIC_DIR = Path(__file__).resolve().parent.parent.parent / "static"
app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")
