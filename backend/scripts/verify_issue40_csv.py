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
    "region_code", "region_name", "kpi_code", "unit",
    "period_type", "period", "value", "status", "reason",
    "quality_level", "threshold_type", "cells_reported",
    "cells_total", "updated_at", "source_code",
    "data_nature", "exported_at",
]

COMPARE_COLUMNS = (
    "region_name", "value", "status", "reason",
    "quality_level", "threshold_type",
    "cells_reported", "cells_total",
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
    total_rows = 0
    passed_rows = 0
    failed_rows = 0
    total_api_calls = 0
    total_exports = 0
    failures = []

    print("ISSUE #40 - CSV EXPORT VS KPI API")
    print(f"Tolerance: {TOLERANCE}")
    print(f"KPIs: {', '.join(KPIS)}")
    print(f"Export scopes: {len(EXPORT_CASES)}")

    with TestClient(app) as client:
        for scope in EXPORT_CASES:
            print("\n" + "=" * 88)
            print(scope["name"])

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
                    failed_rows += 1
                    failures.append(
                        f"EXPORT HTTP {response.status_code}: "
                        f"{scope['name']} / {kpi}: {response.text[:200]}"
                    )
                    print(f"  FAIL export {kpi}: HTTP {response.status_code}")
                    continue

                content = response.content
                has_bom = content.startswith(b"\xef\xbb\xbf")
                text = content.decode("utf-8-sig")
                reader = csv.DictReader(io.StringIO(text))
                headers = reader.fieldnames or []

                if headers != CSV_COLUMNS:
                    failed_rows += 1
                    failures.append(
                        f"CSV headers mismatch: {scope['name']} / {kpi}: {headers}"
                    )
                    print(f"  FAIL headers {kpi}: {headers}")
                    continue

                csv_rows = list(reader)
                if not has_bom:
                    failed_rows += 1
                    failures.append(
                        f"Missing UTF-8 BOM: {scope['name']} / {kpi}"
                    )
                    print(f"  FAIL BOM {kpi}")
                    continue

                expected_source = scope["source"]
                bad_source = [
                    row for row in csv_rows
                    if row["source_code"] != expected_source
                    or row["kpi_code"] != kpi
                    or row["period_type"] != scope["period_type"]
                ]
                if bad_source:
                    failed_rows += len(bad_source)
                    failures.append(
                        f"CSV metadata mismatch: {scope['name']} / {kpi}"
                    )
                    print(f"  FAIL metadata {kpi}: {len(bad_source)} rows")
                    continue

                api_cache = {}
                for row in csv_rows:
                    period_key = normalize_period(
                        row["period"], scope["period_type"]
                    )
                    if period_key not in api_cache:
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
                            "/api/v1/kpi-values", params=api_params
                        )
                        total_api_calls += 1

                        if api_response.status_code != 200:
                            api_cache[period_key] = {
                                "error": (
                                    f"HTTP {api_response.status_code}: "
                                    f"{api_response.text[:200]}"
                                )
                            }
                        else:
                            api_cache[period_key] = {
                                str(item["region_code"]): item
                                for item in api_response.json().get("items", [])
                            }

                    api_period = api_cache[period_key]
                    total_rows += 1

                    if "error" in api_period:
                        failed_rows += 1
                        failures.append(
                            f"API error {scope['name']} {kpi} "
                            f"{period_key}: {api_period['error']}"
                        )
                        continue

                    region_code = str(row["region_code"])
                    api_item = api_period.get(region_code)

                    if api_item is None:
                        failed_rows += 1
                        failures.append(
                            f"Missing API row: {scope['name']} {kpi} "
                            f"{period_key} region={region_code}"
                        )
                        continue

                    mismatches = [
                        column for column in COMPARE_COLUMNS
                        if not compare_field(
                            column, row[column], api_item.get(column)
                        )
                    ]

                    if mismatches:
                        failed_rows += 1
                        failures.append(
                            f"Mismatch {scope['name']} {kpi} "
                            f"{period_key} region={region_code}: "
                            f"{','.join(mismatches)}"
                        )
                    else:
                        passed_rows += 1

                print(
                    f"  {kpi}: CSV rows={len(csv_rows)} | "
                    f"API periods={len(api_cache)} | BOM={'YES' if has_bom else 'NO'}"
                )

    print("\n" + "=" * 88)
    print(f"EXPORT REQUESTS: {total_exports}")
    print(f"API REQUESTS: {total_api_calls}")
    print(f"DATA ROWS: {total_rows}")
    print(f"PASS ROWS: {passed_rows}")
    print(f"FAIL ROWS: {failed_rows}")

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
