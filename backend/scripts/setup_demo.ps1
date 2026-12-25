# Dung CSDL + nap du lieu demo + chay API va ban do trong Docker bang mot lenh (chay lai nhieu lan duoc).
# Can: Docker Desktop dang chay, uv, file .env (copy .env.example roi doi DB_PASSWORD).
# Chay trong backend/:  powershell -ExecutionPolicy RemoteSigned -File scripts\setup_demo.ps1 [-WithSample]
#   -WithSample: nap them BE-SAMPLE (can cho pytest), khong can cho demo.
param([switch]$WithSample)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

function Step($name, [scriptblock]$cmd) {
  Write-Output "== $name"
  & $cmd
  if ($LASTEXITCODE -ne 0) { throw "Loi o buoc: $name (ma $LASTEXITCODE)" }
}

if (-not (Test-Path ".env")) { throw "Chua co .env: copy .env.example .env roi doi DB_PASSWORD" }

Step "CSDL (n46-postgis)" { docker compose up -d --wait db }
Step "Nguong team_proposed" {
  docker cp ..\db n46-postgis:/tmp/
  if ($LASTEXITCODE -eq 0) {
    docker exec n46-postgis psql -q -U n46 -d n46 -v ON_ERROR_STOP=1 -1 -f /tmp/db/N4.6_KPI_Thresholds.sql
  }
}
Step "Thu vien Python" { uv sync }
Step "Ranh gioi 34 tinh + 168 phuong" { uv run python scripts/load_regions.py }
if ($WithSample) { Step "BE-SAMPLE" { uv run python scripts/load_sample.py } }
Step "SIM-4G-2026-10 (khoang 1-2 phut, tu refresh MV)" { uv run python scripts/generate_simulation.py }
# --force-recreate: API giu ranh gioi trong bo nho, nap lai thi phai khoi dong lai
Step "API trong Docker (n46-api)" { docker compose --profile demo up -d --build --force-recreate --no-deps --wait api }
Step "Ban do trong Docker (n46-frontend)" { docker compose --profile demo up -d --build --no-deps --wait frontend }

Write-Output "Xong. Ban do: http://127.0.0.1:8080 ; API: http://127.0.0.1:8000/docs"
