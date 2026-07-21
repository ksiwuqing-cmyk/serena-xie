# PropFin OS — Next.js Premium Prototype

High-fidelity, premium UI prototype for the **AI Property Finance Operating System** (方案 C).
Built with Next.js 14 (App Router) + TypeScript + Tailwind CSS. Reuses the domain model and
AI-extraction design from the MVP backend (`spikes/mvp-scaffold`).

## Why two front-ends?
- `preview.html` — **zero-dependency, single file**. Open it directly in any browser to see the
  premium dashboard immediately (investor demo / quick look). No build step.
- `app/` (Next.js) — the **runnable production-shape** front-end: 5 routes, theme system,
  shared components, mock data layer ready to swap for the real API.

## Quick start (Next.js)
```bash
npm install
npm run dev        # http://localhost:3000
# or production build:
npm run build && npm run start
```

## Routes
| Route | Module | What it shows |
|-------|--------|---------------|
| `/` | Dashboard (Module 6) | Portfolio value, rent, pending/overdue, cashflow sparkline, reminders, AI insights, AI chat |
| `/properties` | Property Management (Module 1) | Per-asset value / equity / rent / LVR / cap growth |
| `/bills` | Bill Management (Module 2) | AI-extracted bills with status (accepted / review / duplicate / anomaly) |
| `/documents` | Document Center (Module 4) | AI-classified docs + full-text search box |
| `/assistant` | AI Assistant (Module 7) | Natural-language Q&A (canned answers from mock) |

## Theme system
Light / Dark / System, persisted to `localStorage` (`propfin-theme`), applied pre-paint via an
inline script in `app/layout.tsx` (no flash). All colors are CSS variables in `app/globals.css`;
components use semantic helpers (`.glass`, `.txt`, `.txt-soft`, `.hairline`, `.magnetic`).

## Frontend ↔ Backend integration (DONE ✅)
The prototype is **already wired** to the live MVP FastAPI. No manual swap needed — the pages
fetch real data at runtime and gracefully fall back to mock data only if the API is unreachable
(so the demo never looks broken).

**What's connected**
- `lib/api.ts` — typed client (`getProperties`, `getBills`, `getStats`, `uploadBill`, `reviewBill`),
  reads `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`), 8s timeout.
- `app/page.tsx` (Dashboard) — live portfolio value / rent / pending / overdue + reminders & insights
  **derived from real bills & stats**.
- `app/properties/page.tsx` — live properties merged with UI-only enrichment (value, loan, cap growth…)
  via `enrichProperties()` (real `id/name/address/owner` + mock enrichment, matched by `id`).
- `app/bills/page.tsx` — live bills; **PDF upload** → `POST /api/ingest`; **Accept/Reject** buttons →
  `POST /api/bills/{id}/review` (confidence-gated HITL: ≥0.95 auto-accepted, else `review`).

**Run the full stack (local, no Docker)**
```bash
# 1) Backend (MVP FastAPI + SQLite) — from spikes/mvp-scaffold/api
cd ../mvp-scaffold/api
export DATABASE_URL="sqlite:////tmp/propfin.db"      # any path; auto-seeds 5 properties
"$VENV/Scripts/python.exe" -m uvicorn app.main:app --host 0.0.0.0 --port 8000

# 2) Frontend (Next.js) — from spikes/nextjs-prototype
cd ../nextjs-prototype
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run build && NEXT_PUBLIC_API_URL=http://localhost:8000 npm run start -p 3100
# open http://localhost:3100
```
> **Note:** `NEXT_PUBLIC_API_URL` is baked at **build time**. If you change the backend URL,
> re-run `npm run build` (or use `npm run dev`, which reads env at runtime per request).

**Seed demo bills** (30 Australian fixtures → 8 review / 22 accepted / 3 dup / 1 anomaly):
```bash
for f in ../../core-ai-chain/fixtures/bills/*.pdf; do
  curl -s -F "file=@$f" http://localhost:8000/api/ingest >/dev/null
done
curl http://localhost:8000/api/stats     # {total_bills:30, pending_review:8, ...}
```
CORS is open (`CORS_ORIGINS="*"`) so the browser on :3100 can call :8000 directly.

**Still mock-only (by design, not yet wired)**
- `/documents` and `/assistant` use canned data; swap `aiAnswer()` / doc list for `/api/assistant`
  (LangGraph) and a document endpoint when the backend adds them.

## Premium details
- Glass morphism (`backdrop-filter` blur + saturate), gradient accents (emerald = growth, gold = premium).
- Magnetic hover on cards, inline SVG sparkline (no chart lib), smooth fade-up view transitions.
- Fully responsive (sidebar collapses < 820px; stat grid adapts).

## Dependencies
Next 14 · React 18 · TypeScript · Tailwind CSS 3. No UI kit, no chart lib — handcrafted for a lean,
premium feel and fast load (<1.5s target).
