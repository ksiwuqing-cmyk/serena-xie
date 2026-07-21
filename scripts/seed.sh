#!/usr/bin/env bash
# Re-seed the 30 demo bills into a RUNNING backend (idempotent).
# Skips if bills are already present; delete the DB (backend/api/propfin.db)
# and restart to force a full re-seed.
# Works on macOS, Linux, Windows (Git Bash).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FIXTURES="$ROOT/backend/api/fixtures"
API="${PROPFIN_API:-http://localhost:8000}"

TOTAL=$(curl -s --max-time 5 "$API/api/stats" | grep -o '"total_bills":[0-9]*' | grep -o '[0-9]*' || true)
if [ "${TOTAL:-0}" -gt 0 ]; then
  echo "Bills already present ($TOTAL). Skipping seed."
  echo "To force a re-seed: stop the backend, delete backend/api/propfin.db, then start again."
  exit 0
fi

echo "Seeding demo bills from $FIXTURES ..."
ok=0; fail=0
for f in "$FIXTURES"/*.pdf; do
  rc=$(curl -s -o /dev/null -w "%{http_code}" --max-time 15 -F "file=@$f" "$API/api/ingest")
  if [ "$rc" = "200" ]; then ok=$((ok+1)); else fail=$((fail+1)); echo "FAIL $(basename "$f") rc=$rc"; fi
done
echo "Seeded $ok bills (fail=$fail)."
