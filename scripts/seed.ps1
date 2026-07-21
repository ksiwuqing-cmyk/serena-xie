# Re-seed the 30 demo bills into a RUNNING backend (idempotent).
# Skips if bills are already present; delete backend/api/propfin.db and
# restart to force a full re-seed. Uses curl.exe (bundled with Windows 10+).
$ErrorActionPreference = "Stop"

$ROOT = Split-Path $MyInvocation.MyCommand.Path | Split-Path
$FIXTURES = Join-Path $ROOT "backend/api/fixtures"
$API = if ($env:PROPFIN_API) { $env:PROPFIN_API } else { "http://localhost:8000" }

try {
    $stats = Invoke-RestMethod -Uri "$API/api/stats" -TimeoutSec 5
} catch {
    Write-Host "Cannot reach backend at $API. Is it running? (see scripts/start.ps1)"
    exit 1
}
if ($stats.total_bills -gt 0) {
    Write-Host "Bills already present ($($stats.total_bills)). Skipping seed."
    Write-Host "To force a re-seed: stop the backend, delete backend/api/propfin.db, then start again."
    exit 0
}

Write-Host "Seeding demo bills from $FIXTURES ..."
$ok = 0; $fail = 0
foreach ($f in (Get-ChildItem -Path $FIXTURES -Filter *.pdf)) {
    $rc = (curl.exe -s -o $null -w "%{http_code}" -F "file=@$($f.FullName)" "$API/api/ingest")
    if ($rc -eq "200") { $ok++ } else { $fail++; Write-Host "FAIL $($f.Name) rc=$rc" }
}
Write-Host "Seeded $ok bills (fail=$fail)."
