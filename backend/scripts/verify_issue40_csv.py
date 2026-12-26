"""CSV Export vs KPI API reconciliation for GitHub Issue #40.

Read-only. Compares every exported data row against GET /api/v1/kpi-values.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.stdout.reconfigure(errors="backslashreplace")

import csv
import io
from datetime import date, datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient

from app.main import app

VN = ZoneInfo("Asia/Ho_Chi_Minh")
TOLERANCE = Decimal("0.000001")
KPIS = ("cssr", "service_drop_all", "user_throughput", "traffic")

CSV_COLUMNS = [
    "region_code",
    "region_name",
    "kpi_code",
    "unit",
    "period_type",
    "period",
    "value",
    "status",
    "reason",
    "quality_level",
    "threshold_type",
    "cells_reported",
    "cells_total",
    "updated_at",
    "source_code",
    "data_nature",
    "exported_at",
]

COMPARE_COLUMNS = (
    "region_name",
    "value",
    "status",
    "reason",
    "quality_level",
    "threshold_type",
    "cells_reported",
    "cells_total",
)

EXPORT_CASES = [
    {
        "name": "SIM daily full provinces",
        "source": "SIM-4G-2026-10",
        "level": "province",
        "period_type": "day",
        "from": "2026-10-01",
        "to": "2026-10-30",
        "region": None,
    },
    {
        "name": "SIM daily full wards",
        "source": "SIM-4G-2026-10",
        "level": "ward",
        "period_type": "day",
        "from": "2026-10-01",
        "to": "2026-10-30",
        "region": None,
    },
    {
        "name": "SIM hourly provinces",
        "source": "SIM-4G-2026-10",
        "level": "province",
        "period_type": "hour",
        "from": "2026-10-15",
        "to": "2026-10-15",
        "region": None,
    },
    {
        "name": "SIM hourly wards",
        "source": "SIM-4G-2026-10",
        "level": "ward",
        "period_type": "hour",
        "from": "2026-10-15",
        "to": "2026-10-15",
        "region": None,
    },
    {
        "name": "BE-SAMPLE daily partial ward 25747",
        "source": "BE-SAMPLE",
        "level": "ward",
        "period_type": "day",
        "from": "2026-10-01",
        "to": "2026-10-03",
        "region": "25747",
    },
    {
        "name": "BE-SAMPLE hourly partial ward 25747",
        "source": "BE-SAMPLE",
        "level": "ward",
        "period_type": "hour",
        "from": "2026-10-02",
        "to": "2026-10-02",
        "region": "25747",
    },
]


def normalize_period(raw, period_type):
    if period_type == "day":
        return date.fromisoformat(raw).isoformat()

    value = datetime.fromisoformat(raw)
    if value.tzinfo is None:
        value = value.replace(tzinfo=VN)
    else:
        value = value.astimezone(VN)
    return value.strftime("%Y-%m-%dT%H:%M")


def decimal_value(value):
    if value is None or value == "":
        return None
    return Decimal(str(value))


def compare_field(column, csv_value, api_value):
    if column == "value":
        left = decimal_value(csv_value)
        right = decimal_value(api_value)
        if left is None or right is None:
            return left is None and right is None
        return abs(left - right) <= TOLERANCE

    if column in ("cells_reported", "cells_total"):
        left = None if csv_value == "" else int(csv_value)
        right = api_value
        return left == right

    left = None if csv_value == "" else csv_value
    return left == api_value


def main():
    from datetime import timedelta

    total_rows = 0
    passed_rows = 0
    failed_rows = 0
    total_api_calls = 0
    total_exports = 0
    total_expected_periods = 0
    total_expected_keys = 0
    total_duplicate_csv = 0
    failures = []
    region_cache = {}

    def fail(message):
        nonlocal failed_rows
        failed_rows += 1
        failures.append(message)

    def expected_periods(scope):
        first = date.fromisoformat(scope["from"])
        last = date.fromisoformat(scope["to"])
        result = []
        current = first

        while current <= last:
            if scope["period_type"] == "day":
                result.append(current.isoformat())
            else:
                result.extend(f"{current.isoformat()}T{hour:02d}:00" for hour in range(24))
            current += timedelta(days=1)

        return result

    def get_expected_regions(client, level):
        if level not in region_cache:
            response = client.get(
                "/api/v1/regions",
                params={"level": level},
            )
            if response.status_code != 200:
                raise RuntimeError(
                    f"GeoJSON {level}: HTTP {response.status_code}: {response.text[:200]}"
                )

            features = response.json().get("features", [])
            codes = {str(feature["properties"]["region_code"]) for feature in features}

            if not codes:
                raise RuntimeError(f"GeoJSON {level}: danh sach ma vung rong")

            region_cache[level] = codes

        return region_cache[level]

    print("ISSUE #40 - CSV EXPORT VS KPI API")
    print(f"Tolerance: {TOLERANCE}")
    print(f"KPIs: {', '.join(KPIS)}")
    print(f"Export scopes: {len(EXPORT_CASES)}")

    with TestClient(app) as client:
        for scope in EXPORT_CASES:
            print("\n" + "=" * 88)
            print(scope["name"])

            geographic_regions = get_expected_regions(client, scope["level"])

            if scope["region"]:
                expected_regions = {str(scope["region"])}
                if not expected_regions.issubset(geographic_regions):
                    fail(f"Unknown expected region {scope['name']}: {scope['region']}")
                    continue
            else:
                expected_regions = geographic_regions

            periods = expected_periods(scope)
            total_expected_periods += len(periods)
            total_expected_keys += len(periods) * len(expected_regions)

            print(
                f"  Expected periods={len(periods)} | "
                f"Expected regions={len(expected_regions)} | "
                f"Expected keys={len(periods) * len(expected_regions)}"
            )

            for kpi in KPIS:
                total_exports += 1
                params = {
                    "kpi": kpi,
                    "level": scope["level"],
                    "period_type": scope["period_type"],
                    "from": scope["from"],
                    "to": scope["to"],
                    "source": scope["source"],
                }
                if scope["region"]:
                    params["region"] = scope["region"]

                response = client.get("/api/v1/exports", params=params)

                if response.status_code != 200:
                    fail(
                        f"EXPORT HTTP {response.status_code}: "
                        f"{scope['name']} / {kpi}: {response.text[:200]}"
                    )
                    print(f"  FAIL export {kpi}: HTTP {response.status_code}")
                    continue

                raw_content = response.content
                has_bom = raw_content.startswith(b"\xef\xbb\xbf")
                csv_text = raw_content.decode("utf-8-sig")
                reader = csv.DictReader(io.StringIO(csv_text))
                headers = reader.fieldnames or []

                if headers != CSV_COLUMNS:
                    fail(f"CSV headers mismatch: {scope['name']} / {kpi}: {headers}")
                    print(f"  FAIL headers {kpi}")
                    continue

                if not has_bom:
                    fail(f"Missing UTF-8 BOM: {scope['name']} / {kpi}")

                csv_rows = list(reader)
                total_rows += len(csv_rows)

                bad_metadata = [
                    row
                    for row in csv_rows
                    if row["source_code"] != scope["source"]
                    or row["kpi_code"] != kpi
                    or row["period_type"] != scope["period_type"]
                ]
                if bad_metadata:
                    fail(
                        f"CSV metadata mismatch: {scope['name']} / {kpi}: {len(bad_metadata)} rows"
                    )

                csv_by_key = {}
                invalid_period_rows = 0

                for row in csv_rows:
                    try:
                        period_key = normalize_period(row["period"], scope["period_type"])
                    except (TypeError, ValueError) as exc:
                        invalid_period_rows += 1
                        fail(
                            f"Invalid CSV period {scope['name']} / {kpi}: {row['period']!r}: {exc}"
                        )
                        continue

                    key = (period_key, str(row["region_code"]))
                    csv_by_key.setdefault(key, []).append(row)

                    if period_key not in periods:
                        fail(f"Unexpected CSV period: {scope['name']} {kpi} {period_key}")

                duplicate_keys = [key for key, rows in csv_by_key.items() if len(rows) > 1]
                total_duplicate_csv += sum(len(csv_by_key[key]) - 1 for key in duplicate_keys)

                for key in duplicate_keys:
                    fail(
                        f"Duplicate CSV key: {scope['name']} {kpi} "
                        f"period={key[0]} region={key[1]} "
                        f"count={len(csv_by_key[key])}"
                    )

                api_by_key = {}
                api_period_count = 0

                # Query every expected period, not only periods present in CSV.
                for period_key in periods:
                    api_params = {
                        "kpi": kpi,
                        "level": scope["level"],
                        "period_type": scope["period_type"],
                        "at": period_key,
                        "source": scope["source"],
                    }
                    if scope["region"]:
                        api_params["region"] = scope["region"]

                    api_response = client.get(
                        "/api/v1/kpi-values",
                        params=api_params,
                    )
                    total_api_calls += 1
                    api_period_count += 1

                    if api_response.status_code != 200:
                        fail(
                            f"API HTTP {api_response.status_code}: "
                            f"{scope['name']} {kpi} {period_key}: "
                            f"{api_response.text[:200]}"
                        )
                        continue

                    items = api_response.json().get("items", [])
                    period_api = {}

                    for item in items:
                        code = str(item["region_code"])
                        if code in period_api:
                            fail(
                                f"Duplicate API region: {scope['name']} "
                                f"{kpi} {period_key} region={code}"
                            )
                        period_api[code] = item
                        api_by_key[(period_key, code)] = item

                    api_regions = set(period_api)
                    missing_api_regions = expected_regions - api_regions
                    extra_api_regions = api_regions - expected_regions

                    for code in sorted(missing_api_regions):
                        fail(
                            f"Missing API region: {scope['name']} {kpi} {period_key} region={code}"
                        )

                    for code in sorted(extra_api_regions):
                        fail(
                            f"Unexpected API region: {scope['name']} "
                            f"{kpi} {period_key} region={code}"
                        )

                csv_keys = set(csv_by_key)
                api_keys = set(api_by_key)

                missing_csv_keys = api_keys - csv_keys
                extra_csv_keys = csv_keys - api_keys

                for period_key, code in sorted(missing_csv_keys):
                    fail(f"Missing CSV row: {scope['name']} {kpi} {period_key} region={code}")

                for period_key, code in sorted(extra_csv_keys):
                    fail(
                        f"CSV row without API counterpart: {scope['name']} "
                        f"{kpi} {period_key} region={code}"
                    )

                # Compare every CSV row that has a corresponding API item.
                matched = 0
                for key, rows in csv_by_key.items():
                    api_item = api_by_key.get(key)
                    if api_item is None:
                        continue

                    for row in rows:
                        mismatches = [
                            column
                            for column in COMPARE_COLUMNS
                            if not compare_field(column, row[column], api_item.get(column))
                        ]

                        if mismatches:
                            fail(
                                f"Mismatch {scope['name']} {kpi} "
                                f"{key[0]} region={key[1]}: "
                                f"{','.join(mismatches)}"
                            )
                        else:
                            passed_rows += 1
                            matched += 1

                print(
                    f"  {kpi}: CSV rows={len(csv_rows)} | "
                    f"API periods={api_period_count} | "
                    f"API keys={len(api_keys)} | "
                    f"matched={matched} | "
                    f"BOM={'YES' if has_bom else 'NO'}"
                )

    print("\n" + "=" * 88)
    print(f"EXPORT REQUESTS: {total_exports}")
    print(f"API REQUESTS: {total_api_calls}")
    print(f"EXPECTED PERIODS (per scope): {total_expected_periods}")
    print(f"EXPECTED KEYS (per scope/KPI): {total_expected_keys}")
    print(f"DATA ROWS: {total_rows}")
    print(f"PASS ROWS: {passed_rows}")
    print(f"DUPLICATE CSV ROWS: {total_duplicate_csv}")
    print(f"FAILURES: {failed_rows}")

    if failures:
        print("\nFAILURE DETAILS (first 50):")
        for failure in failures[:50]:
            print("  - " + failure)
        if len(failures) > 50:
            print(f"  ... and {len(failures) - 50} more")

    result = failed_rows == 0 and total_rows > 0
    print("\nRESULT: " + ("PASS" if result else "FAIL"))

    if not result:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
