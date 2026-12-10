# Sinh Bruno collection trong thu muc bruno/ (chay lai de cap nhat)
# Ghi UTF-8 KHONG BOM vi Bruno khong doc duoc BOM
# Request chay tren nguon mac dinh SIM-4G-2026-10 (khong truyen source)
function Save($path, $text) { [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false)) }

$root = Join-Path $PSScriptRoot "..\bruno"
New-Item -ItemType Directory -Force "$root\environments" | Out-Null
Save "$root\bruno.json" '{ "version": "1", "name": "N4.6 Backend API", "type": "collection" }'
Save "$root\environments\local.bru" "vars {`n  baseUrl: http://localhost:8000`n}`n"

$src = 'expect(res.getBody().source.source_code).to.equal("SIM-4G-2026-10");'
# Moi request: ten, duong dan, ma HTTP mong doi, cac dong kiem tra them
$reqs = @(
  @("01 Health DB",       "/health/db",   200, @('expect(res.getBody().status).to.equal("ok");')),
  @("02 KPI list",        "/api/v1/kpis", 200, @('expect(res.getBody().length).to.equal(4);')),
  @("03 Sources",         "/api/v1/sources", 200, @('expect(res.getBody()[0].is_default).to.equal(true);')),
  @("04 Regions tinh",    "/api/v1/regions", 200, @('expect(res.getBody().features.length).to.equal(34);')),
  @("05 Regions phuong",  "/api/v1/regions?level=ward", 200, @('expect(res.getBody().features.length).to.equal(168);')),
  @("06 KPI values gio",  "/api/v1/kpi-values?kpi=cssr&level=ward&at=2026-10-15T20:00", 200, @(
    'expect(res.getBody().items.length).to.equal(168); expect(res.getBody().source.data_nature).to.equal("simulated");',
    $src,
    'expect(res.getBody().items.some((i) => i.status === "ok")).to.equal(true);')),
  @("07 KPI values ngay", "/api/v1/kpi-values?kpi=traffic&period_type=day&at=2026-10-15", 200, @(
    'expect(res.getBody().items.length).to.equal(34);',
    $src,
    'expect(res.getBody().items.some((i) => i.status === "ok")).to.equal(true);')),
  @("08 Region detail",   "/api/v1/regions/25760/kpis", 200, @(
    'expect(res.getBody().kpis.length).to.equal(4);',
    $src,
    'expect(res.getBody().kpis.some((k) => k.series.some((p) => p.status === "ok"))).to.equal(true);')),
  @("09 Compare",         "/api/v1/compare?kpi=cssr&a=2026-10-01&b=2026-10-30", 200, @(
    'expect(res.getBody().items.length).to.equal(34);',
    $src,
    'expect(res.getBody().items.some((i) => i.status_a === "ok" && i.status_b === "ok")).to.equal(true);')),
  @("10 Unknown KPI 404", "/api/v1/kpi-values?kpi=khong_co&at=2026-10-02T20:00", 404, @()),
  @("11 Gio le 422",      "/api/v1/kpi-values?kpi=cssr&at=2026-10-02T20:30", 422, @()),
  @("12 Rankings",        "/api/v1/rankings?kpi=cssr&level=ward&from=2026-10-15&to=2026-10-15&limit=5", 200, @(
    'const body = res.getBody();',
    'expect(body.source.source_code).to.equal("SIM-4G-2026-10");',
    'expect(body.source.data_nature).to.equal("simulated");',
    'expect(body.period.from).to.equal("2026-10-15");',
    'expect(body.items.length).to.equal(5);',
    'expect(body.items.map((i) => i.rank)).to.eql([1, 2, 3, 4, 5]);',
    'expect(body.items.every((i, k) => k === 0 || body.items[k - 1].value <= i.value)).to.equal(true);')),
  @("13 Rankings traffic 422", "/api/v1/rankings?kpi=traffic&from=2026-10-01&to=2026-10-03", 422, @()),
  @("14 Exports CSV",     "/api/v1/exports?kpi=cssr&from=2026-10-15&to=2026-10-15", 200, @(
    'expect(res.getHeader("content-type")).to.contain("text/csv");',
    'const lines = String(res.getBody()).trim().split(/\r?\n/);',
    'expect(lines[0]).to.match(/^region_code,.*,source_code,data_nature,exported_at$/);',
    'expect(lines.length).to.equal(35);',
    'expect(lines[1]).to.contain(",SIM-4G-2026-10,simulated,");')),
  @("15 Exports thieu to 422", "/api/v1/exports?kpi=cssr&from=2026-10-01", 422, @())
)
$i = 0
foreach ($r in $reqs) {
  $i++
  $extra = ($r[3] | ForEach-Object { "`n    $_" }) -join ""
  $body = "meta {`n  name: $($r[0])`n  type: http`n  seq: $i`n}`n`n" +
          "get {`n  url: {{baseUrl}}$($r[1])`n  body: none`n  auth: none`n}`n`n" +
          "tests {`n  test(""status $($r[2])"", function() {`n    expect(res.getStatus()).to.equal($($r[2]));$extra`n  });`n}`n"
  Save (Join-Path $root "$($r[0]).bru") $body
}
Write-Output "Da tao $i request trong $root"
