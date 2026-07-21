"""Database engine, session factory and bootstrap (create tables + seed)."""
from __future__ import annotations

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from .config import settings

connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(settings.DATABASE_URL, connect_args=connect_args, future=True, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Example portfolio — addresses mirror the Spike fixtures so ingested sample
# PDFs match correctly. Single source of seed truth (called by init_db).
SEED_PROPERTIES = [
    {"id": "P1", "name": "Parramatta Unit", "address": "12 Smith Street, Parramatta NSW 2150", "owner": "Sean Wu"},
    {"id": "P2", "name": "Bondi Beach House", "address": "88 Beach Road, Bondi NSW 2026", "owner": "Sean Wu"},
    {"id": "P3", "name": "Sunnybank Townhouse", "address": "5 Kangaroo Crescent, Sunnybank QLD 4109", "owner": "Sean Wu"},
    {"id": "P4", "name": "Melbourne Apartment", "address": "240 Collins Street, Melbourne VIC 3000", "owner": "Sean Wu"},
    {"id": "P5", "name": "Cronulla Villa", "address": "17 Harbour View Drive, Cronulla NSW 2230", "owner": "Sean Wu"},
]


def init_db() -> None:
    import app.models  # noqa: F401  ensure models are registered on Base
    Base.metadata.create_all(bind=engine)
    seed_properties()


def seed_properties() -> None:
    from .models import Property

    db = SessionLocal()
    try:
        if db.query(Property).count() == 0:
            for p in SEED_PROPERTIES:
                db.add(Property(**p))
            db.commit()
    finally:
        db.close()


def count_bills() -> int:
    """Return the number of stored bills (used to guard one-shot auto-seed)."""
    from .models import Bill

    db = SessionLocal()
    try:
        return db.query(Bill).count()
    finally:
        db.close()
