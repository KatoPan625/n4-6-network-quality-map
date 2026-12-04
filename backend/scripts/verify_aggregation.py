"""Doi chieu so lieu API voi phep tinh doc lap tu bang cell_kpi_values (khong qua view/MV).

Tinh lai bang Python theo cong thuc mentor: KPI chat luong = sum(KPI_cell * traffic_cell) / sum(traffic_cell)
(chi cell co traffic > 0), traffic = cong tong; trang thai ok/partial/missing, reason no_positive_traffic,
muc chat luong theo kpi_thresholds. So voi /api/v1/kpi-values cho MOI vung cua cap da chon,
/api/v1/compare (2 moc, delta = B - A), /api/v1/regions/{code}/kpis (chuoi thoi gian cua 1 vung)
va /api/v1/rankings (gia tri ca khoang ngay, so gio muc Kem, thu tu xep hang).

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

# /compare: (nguon, cap, moc A, moc B, period_type)
COMPARE_CASES = [
    ("BE-SAMPLE", "ward", "2026-10-01", "2026-10-02", "day"),
    ("BE-SAMPLE", "province", "2026-10-02T10:00", "2026-10-02T20:00", "hour"),
    ("SIM-4G-2026-10", "ward", "2026-10-14T20:00", "2026-10-15T20:00", "hour"),
]
# /regions/{code}/kpis: (nguon, ma vung, from, to, period_type)
SERIES_CASES = [
    ("BE-SAMPLE", "25760", "2026-10-02T18:00", "2026-10-02T22:00", "hour"),
    ("BE-SAMPLE", "79", "2026-10-01", "2026-10-03", "day"),
    ("SIM-4G-2026-10", "25750", "2026-10-15T19:00", "2026-10-15T23:00", "hour"),
]

# /rankings: (nguon, cap, kpi, from, to) - lay het vung (limit 50 la toi da, so toan bo neu it hon)
RANKING_CASES = [
    ("BE-SAMPLE", "ward", "cssr", "2026-10-01", "2026-10-03"),
    ("BE-SAMPLE", "province", "service_drop_all", "2026-10-02", "2026-10-02"),
    ("SIM-4G-2026-10", "ward", "user_throughput", "2026-10-14", "2026-10-16"),
]


def classify(value, levels, higher_is_better):
    """Muc chat luong theo nguong: bien [) neu cang cao cang tot, (] neu cang thap cang tot."""
    for lvl, lo, hi in levels:
        above = lo is None or (value >= lo if higher_is_better else value > lo)
        below = hi is None or (value < hi if higher_is_better else value <= hi)
        if above and below:
            return lvl
    return None


def same(field: str, got, want) -> bool:
    """value/delta so voi sai so TOL; truong khac so bang."""
    if field.startswith(("value", "delta")):
        if got is None or want is None:
            return got is None and want is None
        return abs(float(got) - float(want)) <= TOL
    return got == want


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
            quality = (
                classify(value, thresholds[kpi], hib) if is_quality and value is not None else None
            )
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
                if not same(field, g, w):
                    errors.append(f"{kpi} {code} {field}: API={g!r}, tinh tay={w!r}")
    return errors


def compare_two(client, conn, source, level, a, b, period_type) -> list[str]:
    """Doi chieu /compare: value/status/quality_level cua tung moc va delta = B - A."""
    exp_a = expected(conn, source, level, a, period_type)
    exp_b = expected(conn, source, level, b, period_type)
    errors = []
    for kpi in sorted({k for _, k in exp_a}):
        res = client.get(
            "/api/v1/compare",
            params={
                "kpi": kpi,
                "a": a,
                "b": b,
                "level": level,
                "period_type": period_type,
                "source": source,
            },
        )
        if res.status_code != 200:
            errors.append(f"{kpi}: HTTP {res.status_code} {res.text[:200]}")
            continue
        items = {i["region_code"]: i for i in res.json()["items"]}
        for (code, k), wa in exp_a.items():
            if k != kpi:
                continue
            got = items.get(code)
            if got is None:
                errors.append(f"{kpi} {code}: API khong tra vung nay")
                continue
            wb = exp_b[(code, k)]
            both = wa["value"] is not None and wb["value"] is not None
            want = {"delta": round(wb["value"] - wa["value"], 4) if both else None}
            for side, w in (("a", wa), ("b", wb)):
                for field in ("value", "status", "quality_level"):
                    want[f"{field}_{side}"] = w[field]
            for field, w in want.items():
                if not same(field, got.get(field), w):
                    errors.append(f"{kpi} {code} {field}: API={got.get(field)!r}, tinh tay={w!r}")
    return errors


def steps(lo: str, hi: str, period_type: str) -> list[str]:
    """Cac moc tu lo den hi (ke ca hi), cung dinh dang tham so 'at'."""
    if period_type == "day":
        d, last = date.fromisoformat(lo), date.fromisoformat(hi)
        return [(d + timedelta(days=i)).isoformat() for i in range((last - d).days + 1)]
    t, last = datetime.fromisoformat(lo), datetime.fromisoformat(hi)
    n = int((last - t) / timedelta(hours=1)) + 1
    return [(t + timedelta(hours=i)).strftime("%Y-%m-%dT%H:%M") for i in range(n)]


def compare_series(client, conn, source, region_code, lo, hi, period_type) -> list[str]:
    """Doi chieu /regions/{code}/kpis: moi KPI phai co du moc va moi diem khop phep tinh tay."""
    res = client.get(
        f"/api/v1/regions/{region_code}/kpis",
        params={"from": lo, "to": hi, "period_type": period_type, "source": source},
    )
    if res.status_code != 200:
        return [f"HTTP {res.status_code} {res.text[:200]}"]
    body = res.json()
    errors = []
    got = {}  # (kpi, moc) -> diem
    for k in body["kpis"]:
        for point in k["series"]:
            at = point["at"]
            if period_type == "hour":
                at = datetime.fromisoformat(at).astimezone(VN).strftime("%Y-%m-%dT%H:%M")
            got[(k["kpi_code"], at)] = point
    for at in steps(lo, hi, period_type):
        exp = expected(conn, source, body["region_level"], at, period_type)
        for (code, kpi), want in exp.items():
            if code != region_code:
                continue
            point = got.pop((kpi, at), None)
            if point is None:
                errors.append(f"{kpi} {at}: API thieu diem nay")
                continue
            for field, w in want.items():
                if not same(field, point.get(field), w):
                    errors.append(f"{kpi} {at} {field}: API={point.get(field)!r}, tinh tay={w!r}")
    errors += [f"{kpi} {at}: API tra diem ngoai khoang" for kpi, at in got]
    return errors


def expected_ranking(conn, source, level, kpi, lo, hi) -> list[dict]:
    """Xep hang tinh tay tu cell_kpi_values: gia tri ca khoang, so gio muc Kem, trang thai."""
    start = datetime.fromisoformat(lo).replace(tzinfo=VN)
    end = datetime.fromisoformat(hi).replace(tzinfo=VN) + timedelta(days=1)
    link = "c.province_id" if level == "province" else "c.ward_id"
    cur = conn.cursor()
    cur.execute(
        "SELECT GREATEST(period_from, %s), LEAST(period_to, %s) FROM n46.data_sources "
        "WHERE source_code = %s",
        (start, end, source),
    )
    t0, t1 = cur.fetchone()
    hours = int((t1 - t0) / timedelta(hours=1))
    cur.execute(
        f"SELECT r.region_code, r.region_name, COUNT(c.cell_id) FROM n46.regions r "
        f"LEFT JOIN n46.cells c ON {link} = r.region_id AND c.is_active "
        "WHERE r.region_level = %s GROUP BY 1, 2",
        (level,),
    )
    regions = {code: (name, n) for code, name, n in cur.fetchall()}
    cur.execute("SELECT higher_is_better FROM n46.kpis WHERE kpi_code = %s", (kpi,))
    hib = cur.fetchone()[0]
    cur.execute(
        "SELECT t.quality_level, t.min_value, t.max_value FROM n46.kpi_thresholds t "
        "JOIN n46.kpis k USING (kpi_id) WHERE k.kpi_code = %s",
        (kpi,),
    )
    levels = cur.fetchall()
    # gia tri KPI ghep voi traffic cung cell, cung gio (khong qua view/MV)
    cur.execute(
        f"SELECT r.region_code, v.period_start, v.value, v.status, t.value, t.status "
        "FROM n46.cell_kpi_values v "
        "JOIN n46.kpis k ON k.kpi_id = v.kpi_id AND k.kpi_code = %s "
        "JOIN n46.data_sources s ON s.source_id = v.source_id AND s.source_code = %s "
        f"JOIN n46.cells c ON c.cell_id = v.cell_id AND c.is_active "
        f"JOIN n46.regions r ON r.region_id = {link} "
        "LEFT JOIN n46.cell_kpi_values t ON t.cell_id = v.cell_id "
        "AND t.source_id = v.source_id AND t.period_start = v.period_start "
        "AND t.kpi_id = (SELECT kpi_id FROM n46.kpis WHERE kpi_code = 'traffic') "
        "WHERE v.period_start >= %s AND v.period_start < %s",
        (kpi, source, start, end),
    )
    total = defaultdict(lambda: [0, 0, 0])  # vung -> [tu so, mau so, so cell-gio co so lieu]
    hourly = defaultdict(lambda: [0, 0])  # (vung, gio) -> [tu so, mau so]
    for code, ts, v, st, tv, tst in cur.fetchall():
        if st != "ok" or v is None or tst != "ok" or tv is None:
            continue
        total[code][2] += 1
        if tv > 0:
            total[code][0] += v * tv
            total[code][1] += tv
            hourly[(code, ts)][0] += v * tv
            hourly[(code, ts)][1] += tv
    poor = defaultdict(int)
    for (code, _), (num, den) in hourly.items():
        if den > 0 and classify(num / den, levels, hib) == "poor":
            poor[code] += 1
    items = []
    for code, (num, den, reported) in total.items():
        if den == 0:
            continue
        name, cells = regions[code]
        value = num / den
        items.append(
            {
                "region_code": code,
                "region_name": name,
                "value": value,
                "quality_level": classify(value, levels, hib),
                "poor_hours": poor[code],
                "status": "partial" if reported < cells * hours else "ok",
                "cell_hours_reported": reported,
                "cell_hours_expected": cells * hours,
            }
        )
    items.sort(key=lambda i: (i["value"] if hib else -i["value"], i["region_code"]))
    for rank, item in enumerate(items, 1):
        item["rank"] = rank
    return items


def compare_ranking(client, conn, source, level, kpi, lo, hi) -> list[str]:
    """Doi chieu /rankings voi xep hang tinh tay (50 vung dau, limit toi da)."""
    want = expected_ranking(conn, source, level, kpi, lo, hi)[:50]
    res = client.get(
        "/api/v1/rankings",
        params={"kpi": kpi, "level": level, "from": lo, "to": hi, "limit": 50, "source": source},
    )
    if res.status_code != 200:
        return [f"HTTP {res.status_code} {res.text[:200]}"]
    got = res.json()["items"]
    errors = []
    if len(got) != len(want):
        errors.append(f"so vung: API={len(got)}, tinh tay={len(want)}")
    for g, w in zip(got, want, strict=False):
        for field, wv in w.items():
            if not same(field, g.get(field), wv):
                errors.append(f"hang {w['rank']} {field}: API={g.get(field)!r}, tinh tay={wv!r}")
    return errors


def main() -> int:
    dsn = settings.database_url.replace("postgresql+psycopg", "postgresql")
    client = TestClient(app)
    failed = 0
    with psycopg.connect(dsn) as conn:
        checks = (
            [("/kpi-values", compare, c) for c in CASES]
            + [("/compare", compare_two, c) for c in COMPARE_CASES]
            + [("/regions/{code}/kpis", compare_series, c) for c in SERIES_CASES]
            + [("/rankings", compare_ranking, c) for c in RANKING_CASES]
        )
        for path, check, case in checks:
            errs = check(client, conn, *case)
            label = f"{path} {' | '.join(case)}"
            print(f"{'DAT ' if not errs else 'SAI '} {label}: {len(errs)} sai lech")
            for e in errs[:10]:
                print("   ", e)
            failed += bool(errs)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
