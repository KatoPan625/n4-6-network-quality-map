"""Independent cell-level reconciliation for GitHub Issue #40.

Read-only:
- Reads raw cell KPI values from PostgreSQL.
- Calls GET /api/v1/kpi-values through FastAPI TestClient.
- Independently calculates SUM and traffic-weighted KPI values.
"""

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.stdout.reconfigure(errors="backslashreplace")

from datetime import datetime, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo

import psycopg
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app

TOLERANCE = Decimal("0.000001")
VN = ZoneInfo("Asia/Ho_Chi_Minh")
KPI_CODES = ("cssr", "service_drop_all", "user_throughput", "traffic")

CASES = [
    {
        "name": "SIM incident ward 25750 - 20h",
        "source": "SIM-4G-2026-10",
        "level": "ward",
        "region": "25750",
        "at": "2026-10-15T20:00",
    },
    {
        "name": "SIM incident ward 25750 - 23h",
        "source": "SIM-4G-2026-10",
        "level": "ward",
        "region": "25750",
        "at": "2026-10-15T23:00",
    },
    {
        "name": "SIM HCMC province 79 - 20h",
        "source": "SIM-4G-2026-10",
        "level": "province",
        "region": "79",
        "at": "2026-10-15T20:00",
    },
    {
        "name": "BE-SAMPLE partial ward 25747 - 20h",
        "source": "BE-SAMPLE",
        "level": "ward",
        "region": "25747",
        "at": "2026-10-02T20:00",
    },
]


def db_dsn():
    return settings.database_url.replace(
        "postgresql+psycopg", "postgresql"
    )


def as_decimal(value):
    if value is None:
        return None
    return Decimal(str(value))


def get_raw_inputs(conn, case):
    local_at = datetime.fromisoformat(case["at"]).replace(tzinfo=VN)
    utc_at = local_at.astimezone(timezone.utc)

    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT source_id
            FROM n46.data_sources
            WHERE source_code = %s AND is_active
            """,
            (case["source"],),
        )
        source_row = cur.fetchone()
        if not source_row:
            raise RuntimeError(f"Source not found: {case['source']}")
        source_id = source_row[0]

        cur.execute(
            """
            SELECT r.region_name, c.cell_id, c.cell_code
            FROM n46.regions r
            JOIN n46.cells c
              ON (
                  (r.region_level = 'province' AND c.province_id = r.region_id)
                  OR
                  (r.region_level = 'ward' AND c.ward_id = r.region_id)
              )
            WHERE r.region_level = %s
              AND r.region_code = %s
              AND c.is_active
            ORDER BY c.cell_code
            """,
            (case["level"], case["region"]),
        )
        cell_rows = cur.fetchall()

        if not cell_rows:
            raise RuntimeError(
                f"No active cells: {case['level']} {case['region']}"
            )

        cell_ids = [row[1] for row in cell_rows]

        cur.execute(
            """
            SELECT c.cell_id, c.cell_code, k.kpi_code, v.value, v.status
            FROM n46.cell_kpi_values v
            JOIN n46.cells c ON c.cell_id = v.cell_id
            JOIN n46.kpis k ON k.kpi_id = v.kpi_id
            WHERE v.source_id = %s
              AND v.period_start = %s
              AND v.cell_id = ANY(%s)
              AND k.kpi_code = ANY(%s)
            """,
            (source_id, utc_at, cell_ids, list(KPI_CODES)),
        )

        raw = {}
        for cell_id, cell_code, kpi_code, value, status in cur.fetchall():
            raw.setdefault(cell_id, {"cell_code": cell_code})[kpi_code] = {
                "value": as_decimal(value),
                "status": status,
            }

    return cell_rows, raw


def calculate(kpi_code, cell_rows, raw):
    cells_total = len(cell_rows)
    reported = 0
    weighted_cells = 0
    numerator = Decimal("0")
    denominator = Decimal("0")
    sum_value = Decimal("0")
    input_details = []

    for _, cell_id, cell_code in cell_rows:
        cell = raw.get(cell_id, {})
        kpi = cell.get(kpi_code, {})
        traffic = cell.get("traffic", {})

        value = kpi.get("value")
        kpi_status = kpi.get("status")
        traffic_value = traffic.get("value")
        traffic_status = traffic.get("status")

        if kpi_code == "traffic":
            valid = kpi_status == "ok" and value is not None
            if valid:
                reported += 1
                sum_value += value
        else:
            valid = (
                kpi_status == "ok"
                and value is not None
                and traffic_status == "ok"
                and traffic_value is not None
            )
            if valid:
                reported += 1

            weighted = (
                valid
                and traffic_value > 0
            )
            if weighted:
                weighted_cells += 1
                numerator += value * traffic_value
                denominator += traffic_value

        input_details.append(
            {
                "cell": cell_code,
                "kpi_value": value,
                "kpi_status": kpi_status,
                "traffic_value": traffic_value,
                "traffic_status": traffic_status,
            }
        )

    if kpi_code == "traffic":
        expected_value = sum_value if reported else None
        aggregation_status = "ok" if expected_value is not None else "no_input"
    else:
        expected_value = (
            numerator / denominator if denominator > 0 else None
        )
        aggregation_status = (
            "ok" if denominator > 0
            else "no_input" if reported == 0
            else "no_positive_traffic"
        )

    status = (
        "missing" if reported == 0
        else "partial" if reported < cells_total
        else "ok"
    )

    return {
        "value": expected_value,
        "status": status,
        "aggregation_status": aggregation_status,
        "cells_reported": reported,
        "cells_total": cells_total,
        "cells_weighted": weighted_cells,
        "numerator": numerator if kpi_code != "traffic" else None,
        "denominator": denominator if kpi_code != "traffic" else None,
        "sum_value": sum_value if kpi_code == "traffic" else None,
        "inputs": input_details,
    }


def compare_value(expected, actual):
    if expected is None or actual is None:
        return expected is None and actual is None
    return abs(expected - Decimal(str(actual))) <= TOLERANCE


def main():
    total = 0
    passed = 0
    failed = 0

    print("ISSUE #40 - INDEPENDENT CELL-LEVEL RECONCILIATION")
    print(f"Tolerance: {TOLERANCE}")
    print(f"KPIs: {', '.join(KPI_CODES)}")

    with psycopg.connect(db_dsn()) as conn, TestClient(app) as client:
        for case in CASES:
            print("\n" + "=" * 88)
            print(
                f"{case['name']} | source={case['source']} | "
                f"{case['level']}={case['region']} | {case['at']} VN"
            )

            cell_rows, raw = get_raw_inputs(conn, case)
            region_name = cell_rows[0][0]
            print(f"Region: {region_name} | Active cells: {len(cell_rows)}")

            for kpi_code in KPI_CODES:
                total += 1
                expected = calculate(kpi_code, cell_rows, raw)

                response = client.get(
                    "/api/v1/kpi-values",
                    params={
                        "kpi": kpi_code,
                        "level": case["level"],
                        "region": case["region"],
                        "at": case["at"],
                        "period_type": "hour",
                        "source": case["source"],
                    },
                )

                if response.status_code != 200:
                    failed += 1
                    print(
                        f"FAIL {kpi_code}: API HTTP {response.status_code} "
                        f"{response.text[:300]}"
                    )
                    continue

                items = response.json().get("items", [])
                matches = [
                    item for item in items
                    if str(item["region_code"]) == case["region"]
                ]

                if len(matches) != 1:
                    failed += 1
                    print(
                        f"FAIL {kpi_code}: expected one API item, "
                        f"received {len(matches)}"
                    )
                    continue

                actual = matches[0]
                value_ok = compare_value(
                    expected["value"], actual.get("value")
                )
                status_ok = expected["status"] == actual.get("status")
                reason_expected = (
                    "no_positive_traffic"
                    if expected["aggregation_status"] == "no_positive_traffic"
                    else None
                )
                reason_ok = reason_expected == actual.get("reason")
                reported_ok = (
                    expected["cells_reported"] == actual.get("cells_reported")
                )
                total_ok = expected["cells_total"] == actual.get("cells_total")

                ok = all(
                    (value_ok, status_ok, reason_ok, reported_ok, total_ok)
                )

                if ok:
                    passed += 1
                else:
                    failed += 1

                print(f"\n  KPI: {kpi_code} | {'PASS' if ok else 'FAIL'}")
                for item in expected["inputs"]:
                    print(
                        f"    {item['cell']}: "
                        f"kpi={item['kpi_value']} ({item['kpi_status']}), "
                        f"traffic={item['traffic_value']} "
                        f"({item['traffic_status']})"
                    )

                print(
                    f"    Independent value : {expected['value']}"
                )
                print(
                    f"    API value          : {actual.get('value')}"
                )
                print(
                    f"    Weighted numerator : {expected['numerator']}"
                )
                print(
                    f"    Weighted denominator: {expected['denominator']}"
                )
                print(
                    f"    SUM value          : {expected['sum_value']}"
                )
                print(
                    f"    Cells reported     : {expected['cells_reported']} "
                    f"/ {expected['cells_total']}"
                )
                print(
                    f"    Cells weighted     : {expected['cells_weighted']}"
                )
                print(
                    f"    Status independent/API: "
                    f"{expected['status']} / {actual.get('status')}"
                )
                print(
                    f"    Aggregation status : {expected['aggregation_status']}"
                )
                print(
                    f"    API reason         : {actual.get('reason')}"
                )
                if expected["value"] is not None and actual.get("value") is not None:
                    delta = abs(
                        expected["value"] - Decimal(str(actual["value"]))
                    )
                    print(f"    Absolute difference: {delta}")
                else:
                    print("    Absolute difference: N/A (NULL comparison)")

    print("\n" + "=" * 88)
    print(f"TOTAL: {total} | PASS: {passed} | FAIL: {failed}")
    print("RESULT: " + ("PASS" if failed == 0 and total > 0 else "FAIL"))

    if failed or total == 0:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
