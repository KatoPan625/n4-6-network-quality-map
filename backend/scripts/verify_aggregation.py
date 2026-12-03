"""Doi chieu so lieu API voi phep tinh doc lap tu bang cell_kpi_values (khong qua view/MV).

Tinh lai bang Python theo cong thuc mentor: KPI chat luong = sum(KPI_cell * traffic_cell) / sum(traffic_cell)
(chi cell co traffic > 0), traffic = cong tong; trang thai ok/partial/missing, reason no_positive_traffic,
muc chat luong theo kpi_thresholds. So voi /api/v1/kpi-values cho MOI vung cua cap da chon.

Khong can server: goi API qua TestClient. Can CSDL da nap du lieu (load_sample.py, generate_simulation.py).
Chay: uv run python scripts/verify_aggregation.py   (thoat ma 1 neu co sai lech)
"""

import sys
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import psycopg

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app

VN = ZoneInfo("Asia/Ho_Chi_Minh")
TOL = 1e-6  # sai so cho phep (do API tra float8 tu NUMERIC)

# (nguon, cap, at, period_type): ca co dinh cua BE-SAMPLE va ngay su co 15/10 cua SIM-4G
CASES = [
    ("BE-SAMPLE", "ward", "2026-10-02T20:00", "hour"),
    ("BE-SAMPLE", "province", "2026-10-02T20:00", "hour"),
    ("BE-SAMPLE", "ward", "2026-10-02", "day"),
    ("SIM-4G-2026-10", "ward", "2026-10-15T20:00", "hour"),
    ("SIM-4G-2026-10", "province", "2026-10-15T20:00", "hour"),
    ("SIM-4G-2026-10", "ward", "2026-10-15", "day"),
]


def window(at: str, period_type: str) -> tuple[datetime, datetime, int]:
    """Khoang [tu, den) theo gio VN va so gio mong doi."""
    if period_type == "hour":
        start = datetime.fromisoformat(at).replace(tzinfo=VN)
        return start, start + timedelta(hours=1), 1
    d = date.fromisoformat(at)
    start = datetime(d.year, d.month, d.day, tzinfo=VN)
    return start, start + timedelta(days=1), 24


def expected(conn, source: str, level: str, at: str, period_type: str) -> dict:
    """{(region_code, kpi_code): dict ket qua mong doi} tinh tu du lieu cell tho."""
    start, end, hours = window(at, period_type)
    link = "c.province_id" if level == "province" else "c.ward_id"
    cur = conn.cursor()
    cur.execute(
        f"SELECT r.region_code, c.cell_id FROM n46.regions r "
        f"JOIN n46.cells c ON {link} = r.region_id AND c.is_active WHERE r.region_level = %s",
        (level,),
    )
    cells_of = defaultdict(set)
    region_of = {}
    for code, cell in cur.fetchall():
        cells_of[code].add(cell)
        region_of[cell] = code
    cur.execute("SELECT region_code FROM n46.regions WHERE region_level = %s", (level,))
    regions = [r[0] for r in cur.fetchall()]
    cur.execute(
        "SELECT kpi_code, aggregation_rule, higher_is_better, is_quality_kpi FROM n46.kpis "
        "WHERE is_active"
    )
    kpis = {k: (rule, hib, q) for k, rule, hib, q in cur.fetchall()}
    cur.execute(
        "SELECT k.kpi_code, t.quality_level, t.min_value, t.max_value FROM n46.kpi_thresholds t "
        "JOIN n46.kpis k USING (kpi_id)"
    )
    thresholds = defaultdict(list)
    for k, lvl, lo, hi in cur.fetchall():
        thresholds[k].append((lvl, lo, hi))
    cur.execute(
        "SELECT v.cell_id, k.kpi_code, v.period_start, v.value, v.status "
        "FROM n46.cell_kpi_values v JOIN n46.kpis k USING (kpi_id) "
        "JOIN n46.data_sources s USING (source_id) "
        "WHERE s.source_code = %s AND v.period_start >= %s AND v.period_start < %s",
        (source, start, end),
    )
    raw = {}  # (cell, kpi, gio) -> (value, status)
    for cell, kpi, ts, value, status in cur.fetchall():
        if cell in region_of:
            raw[(cell, kpi, ts)] = (value, status)

    out = {}
    for code in regions:
        cells = cells_of.get(code, set())
        for kpi, (rule, hib, is_quality) in kpis.items():
            reported_cells, cell_hours, total, num, den = set(), 0, None, 0, 0
            for (cell, k, ts), (v, st) in raw.items():
                if k != kpi or cell not in cells:
                    continue
                tv, tst = raw.get((cell, "traffic", ts), (None, None))
                ok_v = st == "ok" and v is not None
                if ok_v and (rule == "sum" or (tst == "ok" and tv is not None)):
                    reported_cells.add(cell)
                    cell_hours += 1
                if rule == "sum" and st == "ok":
                    total = (total or 0) + v
                if (
                    rule == "traffic_weighted"
                    and ok_v
                    and tst == "ok"
                    and tv is not None
                    and tv > 0
                ):
                    num += v * tv
                    den += tv
            value = total if rule == "sum" else (num / den if den > 0 else None)
            n = cell_hours if period_type == "day" else len(reported_cells)
            need = len(cells) * hours if period_type == "day" else len(cells)
            status = "missing" if n == 0 else ("partial" if n < need else "ok")
            reason = (
                "no_positive_traffic" if n > 0 and rule == "traffic_weighted" and den == 0 else None
            )
            quality = None
            if is_quality and value is not None:
                for lvl, lo, hi in thresholds[kpi]:
                    above = lo is None or (value >= lo if hib else value > lo)
                    below = hi is None or (value < hi if hib else value <= hi)
                    if above and below:
                        quality = lvl
            row = {
                "value": value,
                "status": status,
                "reason": reason,
                "cells_reported": len(reported_cells),
                "cells_total": len(cells),
                "quality_level": quality,
            }
            if period_type == "day":
                row["cell_hours_reported"] = cell_hours
                row["cell_hours_expected"] = need
            out[(code, kpi)] = row
    return out


def compare(client, conn, source, level, at, period_type) -> list[str]:
    exp = expected(conn, source, level, at, period_type)
    errors = []
    for kpi in sorted({k for _, k in exp}):
        res = client.get(
            "/api/v1/kpi-values",
            params={
                "kpi": kpi,
                "level": level,
                "at": at,
                "period_type": period_type,
                "source": source,
            },
        )
        if res.status_code != 200:
            errors.append(f"{kpi}: HTTP {res.status_code} {res.text[:200]}")
            continue
        items = {i["region_code"]: i for i in res.json()["items"]}
        for (code, k), want in exp.items():
            if k != kpi:
                continue
            got = items.get(code)
            if got is None:
                errors.append(f"{kpi} {code}: API khong tra vung nay")
                continue
            for field, w in want.items():
                g = got.get(field)
                same = (
                    (w is None and g is None)
                    or (w is not None and g is not None and abs(float(w) - float(g)) <= TOL)
                    if field == "value"
                    else g == w
                )
                if not same:
                    errors.append(f"{kpi} {code} {field}: API={g!r}, tinh tay={w!r}")
    return errors


def main() -> int:
    dsn = settings.database_url.replace("postgresql+psycopg", "postgresql")
    client = TestClient(app)
    failed = 0
    with psycopg.connect(dsn) as conn:
        for case in CASES:
            errs = compare(client, conn, *case)
            print(f"{'DAT ' if not errs else 'SAI '} {' | '.join(case)}: {len(errs)} sai lech")
            for e in errs[:10]:
                print("   ", e)
            failed += bool(errs)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
