#!/usr/bin/env bash
# PropFin OS — one-command local launcher (NO Docker required).
# Works on macOS, Linux, and Windows (Git Bash).
#
# What it does:
#   1. creates a Python venv and installs backend deps
#   2. starts the FastAPI backend on :8000 (auto-seeds demo bills on first run)
#   3. npm-installs + builds + starts the Next.js frontend on :3100
#
# Prerequisites: Python 3.10+, Node 18+, npm.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
API_URL="http://localhost:8000"
FRONTEND_PORT=3100

echo "== PropFin OS launcher =="

# --- 1) Python venv + deps ---
PYTHON="${PYTHON:-python3}"
if ! command -v "$PYTHON" >/dev/null 2>&1; then PYTHON=python; fi
VENV="$BACKEND/.venv"
if [ ! -d "$VENV" ]; then
  echo "[1/4] creating venv at $VENV"
  "$PYTHON" -m venv "$VENV"
fi
if [ -f "$VENV/bin/activate" ]; then
  # shellcheck disable=SC1091
  source "$VENV/bin/activate"
else
  # shellcheck disable=SC1091
  source "$VENV/Scripts/activate"
fi

echo "[2/4] installing python deps"
pip install --quiet -r "$BACKEND/api/requirements.txt"

# --- 2) start backend (auto-seeds demo bills on first run) ---
echo "[3/4] starting backend on :8000 (auto-seeds demo bills if DB empty)"
export DATABASE_URL="sqlite:///$BACKEND/api/propfin.db"
export SEED_FIXTURES_DIR="$BACKEND/api/fixtures"
export OCR_PROVIDER="local"
export CORS_ORIGINS="*"
cd "$BACKEND/api"
uvicorn app.main:app --host 0.0.0.0 --port 8000 > "$ROOT/backend.log" 2>&1 &
BACKEND_PID=$!

# --- 3) frontend install + build + start ---
echo "[4/4] installing frontend deps + building (first run can take a few min)"
cd "$FRONTEND"
if [ ! -d node_modules ]; then npm install; fi
export NEXT_PUBLIC_API_URL="$API_URL"
npm run build
NEXT_PUBLIC_API_URL="$API_URL" npm run start -p "$FRONTEND_PORT" > "$ROOT/frontend.log" 2>&1 &
FRONTEND_PID=$!

echo ""
echo "Backend:  $API_URL   (logs: $ROOT/backend.log)"
echo "Frontend: http://localhost:$FRONTEND_PORT   (logs: $ROOT/frontend.log)"
echo "Open the Frontend URL in your browser. Press Ctrl+C to stop."

cleanup() {
  kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM
wait
