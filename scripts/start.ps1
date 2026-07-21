# PropFin OS — one-command local launcher (NO Docker required) for Windows (PowerShell).
#
# Run from the package root, e.g.:
#   cd propfin-os
#   powershell -ExecutionPolicy Bypass -File scripts/start.ps1
#
# What it does:
#   1. creates a Python venv and installs backend deps
#   2. starts the FastAPI backend on :8000 (auto-seeds demo bills on first run)
#   3. npm-installs + builds + starts the Next.js frontend on :3100
#
# Prerequisites: Python 3.10+, Node 18+, npm.
$ErrorActionPreference = "Stop"

$ROOT = Split-Path $MyInvocation.MyCommand.Path | Split-Path
$BACKEND = Join-Path $ROOT "backend"
$FRONTEND = Join-Path $ROOT "frontend"
$API_URL = "http://localhost:8000"
$FRONTEND_PORT = 3100

Write-Host "== PropFin OS launcher =="

# --- 1) venv + deps ---
$PY = (Get-Command python).Source
$VENV = Join-Path $BACKEND ".venv"
if (-not (Test-Path $VENV)) {
    Write-Host "[1/4] creating venv at $VENV"
    & $PY -m venv $VENV
}
$ACTIVATE = Join-Path $VENV "Scripts/Activate.ps1"
. $ACTIVATE

Write-Host "[2/4] installing python deps"
pip install -q -r (Join-Path $BACKEND "api/requirements.txt")

# --- 2) backend ---
$env:DATABASE_URL = "sqlite:///$(Join-Path $BACKEND 'api/propfin.db')"
$env:SEED_FIXTURES_DIR = Join-Path $BACKEND "api/fixtures"
$env:OCR_PROVIDER = "local"
$env:CORS_ORIGINS = "*"
$UVICORN = Join-Path $VENV "Scripts/uvicorn.exe"
Write-Host "[3/4] starting backend on :8000 (auto-seeds demo bills if DB empty)"
$backendJob = Start-Process -FilePath $UVICORN -ArgumentList "app.main:app","--host","0.0.0.0","--port","8000" `
    -WorkingDirectory (Join-Path $BACKEND "api") `
    -RedirectStandardOutput "$ROOT\backend.log" -RedirectStandardError "$ROOT\backend.err" -PassThru

# --- 3) frontend ---
Write-Host "[4/4] installing frontend deps + building (first run can take a few min)"
Set-Location $FRONTEND
if (-not (Test-Path (Join-Path $FRONTEND "node_modules"))) { npm install }
$env:NEXT_PUBLIC_API_URL = $API_URL
npm run build
$frontendJob = Start-Process -FilePath "npm" -ArgumentList "run","start","-p",$FRONTEND_PORT `
    -WorkingDirectory $FRONTEND `
    -RedirectStandardOutput "$ROOT\frontend.log" -RedirectStandardError "$ROOT\frontend.err" -PassThru

Write-Host ""
Write-Host "Backend:  $API_URL"
Write-Host "Frontend: http://localhost:$FRONTEND_PORT"
Write-Host "Open the Frontend URL in your browser. Close this window or Ctrl+C to stop."

try {
    while ($true) { Start-Sleep -Seconds 1 }
} finally {
    Stop-Process -Id $backendJob.Id -Force -ErrorAction SilentlyContinue
    Stop-Process -Id $frontendJob.Id -Force -ErrorAction SilentlyContinue
}
