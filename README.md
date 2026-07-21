# PropFin OS — download & run package

**AI Property Finance Operating System** — a full-stack demo: a FastAPI backend that
ingests Australian property bills (OCR → parse → property-match → dedup/anomaly → confidence
gate), and a premium Next.js dashboard to browse properties, review bills, and upload PDFs.

This package is **self-contained and cross-platform**. Unzip it on another machine and run it
either with Docker (one command) or with the included no-Docker scripts. The demo ships with
5 seeded properties and 30 sample bills, so the dashboard is populated the moment it starts.

---

## What's inside

```
propfin-os/
├── docker-compose.yml     # full stack: db + api + frontend (Docker path)
├── backend/               # = FastAPI service (self-contained, pipeline embedded in app/propfin/)
│   ├── api/
│   │   ├── app/           # config / db / main / models / routers / services / propfin (AI pipeline)
│   │   ├── fixtures/      # 30 sample Australian bill PDFs (used to auto-seed the demo)
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   ├── static/            # optional offline dashboard (SPA build)
│   ├── tests/  scripts/   # tests + smoke test
│   └── docker-compose.yml # backend-only compose (postgres + api)
├── frontend/              # = Next.js 14 dashboard (TypeScript + Tailwind)
│   ├── app/  components/  lib/
│   ├── Dockerfile  .env.example  package.json
└── scripts/               # cross-platform launchers (no-Docker path)
    ├── start.sh  start.ps1        # one-command local launch
    └── seed.sh  seed.ps1          # re-seed demo bills into a running backend
```

> The AI extraction pipeline is **embedded** in `backend/api/app/propfin/` — the backend runs
> standalone, no external package needed.

---

## Option A — Docker (recommended, one command)

Prerequisite: Docker Desktop installed.

```bash
cd propfin-os
docker compose up --build
```

Then open **http://localhost:3100**. The backend auto-seeds the 30 demo bills on first start.

- Backend API:  http://localhost:8000  (docs at `/docs`)
- Frontend:     http://localhost:3100
- Reset demo data: `docker compose down -v` (wipes the Postgres volume), then `docker compose up`.

---

## Option B — No Docker (local Python + Node)

Prerequisites: **Python 3.10+** and **Node 18+ / npm**.

**macOS / Linux / Git Bash on Windows:**
```bash
cd propfin-os
bash scripts/start.sh
```

**Windows (native PowerShell):**
```powershell
cd propfin-os
powershell -ExecutionPolicy Bypass -File scripts/start.ps1
```

The script creates a Python venv, installs backend deps, `npm install`s + builds the frontend,
and starts both. Open **http://localhost:3100**.

- Demo data is stored in `backend/api/propfin.db` (SQLite) and auto-seeded on first run.
- To wipe and re-seed: stop, delete `backend/api/propfin.db`, run the start script again.
- To re-seed without wiping: `bash scripts/seed.sh` (or `scripts/seed.ps1`).

---

## How the demo data is wired

- 5 properties are seeded from `backend/api/app/db.py` (`SEED_PROPERTIES`) — addresses mirror the
  sample PDFs so they match correctly.
- 30 sample bills live in `backend/api/fixtures/`. On first start (when the bills table is empty
  and `SEED_FIXTURES_DIR` is set), the API ingests them → **8 review / 22 accepted / 3 duplicates /
  1 anomaly**, total **A$18,829.45**.
- The dashboard/bills pages fetch live data from the API and fall back to built-in mock data only
  if the API is unreachable (so the UI never looks broken).

Expected `GET /api/stats` after first start:
```json
{"total_properties":5,"total_bills":30,"pending_review":8,"accepted":22,
 "rejected":0,"duplicates":3,"anomalies":1,"total_amount":18829.45}
```

---

## Continue building the product

- **Backend**: edit under `backend/api/app/`. Restart the api (Docker) or the venv uvicorn
  (no-Docker). API contract: `POST /api/ingest` (PDF upload), `GET /api/bills`,
  `GET /api/properties`, `GET /api/stats`, `POST /api/bills/{id}/review`.
- **Frontend**: edit under `frontend/`. `npm run dev` for hot reload. `NEXT_PUBLIC_API_URL`
  selects the backend (default `http://localhost:8000`).
- **Swap in real OCR**: set `OCR_PROVIDER=azure` and provide Azure DI credentials in
  `backend/api/app/propfin/providers/azure_di.py` — the local provider needs no external service.
- **Real bills**: upload your own PDFs via the Bills page (or `curl -F file=@x.pdf localhost:8000/api/ingest`).
- **Not yet wired** (mock-only by design): `/documents` and `/assistant`. Add backend endpoints
  and call them from `frontend/lib/api.ts` to connect.

---

## Notes

- CORS is open (`CORS_ORIGINS="*"`) so the browser can call the backend directly.
- `node_modules/` and Python venv are **not** in this package — they are installed on first run.
- This is a demo/MVP build: SQLite (no-Docker) or Postgres (Docker), local OCR, no auth.
