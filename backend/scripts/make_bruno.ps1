# Sinh Bruno collection trong thu muc bruno/ (chay lai de cap nhat)
# Ghi UTF-8 KHONG BOM vi Bruno khong doc duoc BOM
# Request chay tren nguon mac dinh SIM-4G-2026-10 (khong truyen source)
function Save($path, $text) { [IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false)) }

$root = Join-Path $PSScriptRoot "..\bruno"
New-Item -ItemType Directory -Force "$root\environments" | Out-Null
Save "$root\bruno.json" '{ "version": "1", "name": "N4.6 Backend API", "type": "collection" }'
Save "$root\environments\local.bru" "vars {`n  baseUrl: http://localhost:8000`n}`n"

$src = 'expect(res.getBody().source.source_code).to.equal("SIM-4G-2026-10");'
$noSens = 'expect(JSON.stringify(res.getBody())).to.not.match(/"(cell_code|cell_id|latitude|longitude|lat|lon|imsi|msisdn)"\s*:/);'
$hasUpdated = 'expect(res.getBody().items.every((i) => typeof i.updated_at === "string" && i.updated_at.length > 0)).to.equal(true);'
$missNull = 'expect(res.getBody().items.every((i) => i.status !== "missing" || i.value === null)).to.equal(true);'
$srcAsserts = @('res.body.source.source_code: eq SIM-4G-2026-10', 'res.body.source.data_nature: eq simulated')
$csvHeader = 'region_code,region_name,kpi_code,unit,period_type,period,value,status,reason,quality_level,threshold_type,cells_reported,cells_total,updated_at,source_code,data_nature,exported_at'

# Moi request: ten, duong dan, ma HTTP, cac dong assert {}, cac dong tests {}
$reqs = @(
  @("01 Health DB", "/health/db", 200,
    @('res.body.status: eq ok', 'res.body.postgis: isString'),
    @('expect(res.getBody().status).to.equal("ok");')),
  @("02 KPI list", "/api/v1/kpis", 200,
    @('res.body.length: eq 4', 'res.body[0].kpi_code: isString', 'res.body[0].unit: isString'),
    @('expect(res.getBody().length).to.equal(4);',
      'expect(res.getBody().every((k) => k.unit && k.calculation_method && k.aggregation_rule)).to.equal(true);')),
  @("03 Sources", "/api/v1/sources", 200,
    @('res.body[0].source_code: eq SIM-4G-2026-10', 'res.body[0].data_nature: eq simulated', 'res.body[0].is_default: eq true'),
    @('expect(res.getBody()[0].is_default).to.equal(true);')),
  @("04 Regions tinh", "/api/v1/regions", 200,
    @('res.body.type: eq FeatureCollection', 'res.body.features.length: eq 34'),
    @('expect(res.getBody().features.length).to.equal(34);',
      'expect(res.getBody().features.every((f) => f.geometry && f.geometry.type === "MultiPolygon")).to.equal(true);',
      $noSens)),
  @("05 Regions phuong", "/api/v1/regions?level=ward", 200,
    @('res.body.type: eq FeatureCollection', 'res.body.features.length: eq 168'),
    @('expect(res.getBody().features.length).to.equal(168);',
      'expect(res.getBody().features.every((f) => f.geometry && f.geometry.type === "MultiPolygon")).to.equal(true);',
      $noSens)),
  @("06 KPI values gio", "/api/v1/kpi-values?kpi=cssr&level=ward&at=2026-10-15T20:00", 200,
    ($srcAsserts + @('res.body.items.length: eq 168')),
    @('expect(res.getBody().items.length).to.equal(168); expect(res.getBody().source.data_nature).to.equal("simulated");',
      $src,
      'expect(res.getBody().items.some((i) => i.status === "ok")).to.equal(true);',
      $hasUpdated, $missNull, $noSens)),
  @("07 KPI values ngay", "/api/v1/kpi-values?kpi=traffic&period_type=day&at=2026-10-15", 200,
    ($srcAsserts + @('res.body.items.length: eq 34')),
    @('expect(res.getBody().items.length).to.equal(34);',
      $src,
      'expect(res.getBody().items.some((i) => i.status === "ok")).to.equal(true);',
      $hasUpdated, $missNull, $noSens)),
  @("08 Region detail", "/api/v1/regions/25760/kpis", 200,
    ($srcAsserts + @('res.body.kpis.length: eq 4')),
    @('expect(res.getBody().kpis.length).to.equal(4);',
      $src,
      'expect(res.getBody().kpis.some((k) => k.series.some((p) => p.status === "ok"))).to.equal(true);',
      'expect(res.getBody().kpis.every((k) => k.series.every((p) => typeof p.updated_at === "string" && (p.status !== "missing" || p.value === null)))).to.equal(true);',
      $noSens)),
  @("09 Compare", "/api/v1/compare?kpi=cssr&a=2026-10-01&b=2026-10-30", 200,
    ($srcAsserts + @('res.body.items.length: eq 34')),
    @('expect(res.getBody().items.length).to.equal(34);',
      $src,
      'expect(res.getBody().items.some((i) => i.status_a === "ok" && i.status_b === "ok")).to.equal(true);',
      'expect(res.getBody().items.every((i) => "reason_a" in i && "reason_b" in i)).to.equal(true);',
      $noSens)),
  @("10 Unknown KPI 404", "/api/v1/kpi-values?kpi=khong_co&at=2026-10-02T20:00", 404,
    @('res.body.detail: isDefined'),
    @('expect(res.getBody().detail).to.be.a("string").and.not.empty;')),
  @("11 Gio le 422", "/api/v1/kpi-values?kpi=cssr&at=2026-10-02T20:30", 422,
    @('res.body.detail: isDefined'),
    @('expect(res.getBody().detail).to.be.a("string").and.not.empty;')),
  @("12 Rankings", "/api/v1/rankings?kpi=cssr&level=ward&from=2026-10-15&to=2026-10-15&limit=5", 200,
    ($srcAsserts + @('res.body.period.from: eq 2026-10-15', 'res.body.items.length: eq 5')),
    @('const body = res.getBody();',
      'expect(body.source.source_code).to.equal("SIM-4G-2026-10");',
      'expect(body.source.data_nature).to.equal("simulated");',
      'expect(body.period.from).to.equal("2026-10-15");',
      'expect(body.items.length).to.equal(5);',
      'expect(body.items.map((i) => i.rank)).to.eql([1, 2, 3, 4, 5]);',
      'expect(body.items.every((i, k) => k === 0 || body.items[k - 1].value <= i.value)).to.equal(true);',
      $noSens)),
  @("13 Rankings traffic 422", "/api/v1/rankings?kpi=traffic&from=2026-10-01&to=2026-10-03", 422,
    @('res.body.detail: isDefined'),
    @('expect(res.getBody().detail).to.be.a("string").and.not.empty;')),
  @("14 Exports CSV", "/api/v1/exports?kpi=cssr&from=2026-10-15&to=2026-10-15", 200,
    @("res.headers['content-type']: contains text/csv"),
    @('expect(res.getHeader("content-type")).to.contain("text/csv");',
      'const lines = String(res.getBody()).trim().split(/\r?\n/);',
      "expect(lines[0]).to.equal(`"$csvHeader`");",
      'expect(lines[0].split(",").length).to.equal(17);',
      'expect(lines.length).to.equal(35);',
      'expect(lines[1]).to.contain(",SIM-4G-2026-10,simulated,");',
      'expect(lines[0]).to.not.match(/\b(cell_code|cell_id|latitude|longitude|lat|lon|imsi|msisdn)\b/);')),
  
  @("15 Exports thieu to 422", "/api/v1/exports?kpi=cssr&from=2026-10-01", 422,
    @('res.body.detail: isDefined'),
    @('expect(res.getBody().detail).to.be.a("string").and.not.empty;')),

  @("16 KPI values gio partial", "/api/v1/kpi-values?kpi=cssr&at=2026-10-02T20:00:00&level=ward&period_type=hour&region=25747&source=SIM-4G-2026-10", 200,
    ($srcAsserts + @('res.body.items.length: eq 1')),
    @('const body = res.getBody();',
      'expect(body.level).to.equal("ward");',
      'expect(body.items[0].region_code).to.equal("25747");',
      'expect(body.items[0].status).to.equal("partial");',
      'expect(body.items[0].value).to.be.a("number");',
      'expect(body.items[0].cells_reported).to.equal(1);',
      'expect(body.items[0].cells_total).to.equal(2);',
      'expect(body.items.every((i) => typeof i.updated_at === "string" && i.updated_at.length > 0)).to.equal(true);',
      $noSens)),

  @("17 KPI values ngay partial", "/api/v1/kpi-values?kpi=cssr&at=2026-10-02&level=ward&period_type=day&region=25747&source=SIM-4G-2026-10", 200,
    ($srcAsserts + @('res.body.items.length: eq 1')),
    @('const body = res.getBody();',
      'expect(body.level).to.equal("ward");',
      'expect(body.items[0].region_code).to.equal("25747");',
      'expect(body.items[0].status).to.equal("partial");',
      'expect(body.items[0].value).to.be.a("number");',
      'expect(body.items[0].cells_reported).to.equal(2);',
      'expect(body.items[0].cells_total).to.equal(2);',
      'expect(body.items.every((i) => typeof i.updated_at === "string" && i.updated_at.length > 0)).to.equal(true);',
      $noSens)),

  @("18 Data gaps", "/api/v1/data-gaps?level=province&from=2026-10-02&to=2026-10-02&limit=5", 200,
    ($srcAsserts + @('res.body.items[0].min_cells_reported: eq 0')),
    @('const items = res.getBody().items;',
      'expect(items[0].region_code).to.equal("01");',
      $src,
      'expect(items.every((i) => i.hours >= 1 && i.start < i.end && i.min_cells_reported < i.cells_total)).to.equal(true);',
      'expect(items.every((i, k) => k === 0 || items[k - 1].cell_hours_missing >= i.cell_hours_missing)).to.equal(true);',
      $hasUpdated, $noSens))
)

$i = 0
foreach ($r in $reqs) {
  $i++
  $asserts = ((@("res.status: eq $($r[2])") + $r[3]) | ForEach-Object { "  $_" }) -join "`n"
  $extra = ($r[4] | ForEach-Object { "`n    $_" }) -join ""
  $body = "meta {`n  name: $($r[0])`n  type: http`n  seq: $i`n}`n`n" +
          "get {`n  url: {{baseUrl}}$($r[1])`n  body: none`n  auth: none`n}`n`n" +
          "assert {`n$asserts`n}`n`n" +
          "tests {`n  test(""status $($r[2])"", function() {`n    expect(res.getStatus()).to.equal($($r[2]));$extra`n  });`n}`n"
  Save (Join-Path $root "$($r[0]).bru") $body
}
Write-Output "Da tao $i request trong $root"
