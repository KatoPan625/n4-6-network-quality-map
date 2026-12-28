"""API doc gia tri KPI theo vung. Doc tu 2 materialized view mv_region_kpi (gio)
va mv_region_kpi_daily (ngay); danh sach KPI lay tu bang kpis, khong viet cung.
"""

import csv
import io
from collections.abc import Iterator
from datetime import date, datetime, timedelta
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db import get_session

router = APIRouter(prefix="/api/v1", tags=["kpi"])
SessionDep = Annotated[Session, Depends(get_session)]
VN = ZoneInfo("Asia/Ho_Chi_Minh")

PeriodType = Literal["hour", "day"]
Level = Literal["province", "ward"]
RegionFilter = Annotated[list[str] | None, Query(description="Loc theo ma vung, lap duoc")]
SourceParam = Annotated[
    str | None, Query(description="Ma nguon du lieu; bo trong = nguon mac dinh (is_default)")
]
AtDesc = "hour: 'YYYY-MM-DDTHH:00' (gio VN, co the kem +07:00); day: 'YYYY-MM-DD'"

# period_type -> (materialized view, cot thoi gian, cot rieng cua ban ngay)
MV = {
    "hour": ("mv_region_kpi", "period_start", ""),
    "day": ("mv_region_kpi_daily", "local_date", ", cell_hours_reported, cell_hours_expected"),
}
POINT_COLS = (
    "value::float8 AS value, status, aggregation_status, "
    "quality_level, threshold_type, cells_reported, cells_total, updated_at"
)
MAX_REGIONS = 200  # nhieu nhat 168 phuong/xa


def region_filter(col: str = "region_code") -> str:
    return f"(CAST(:regions AS text[]) IS NULL OR {col} = ANY(:regions))"


def check_regions(session: Session, codes: list[str] | None, level: Level) -> None:
    """Bao 422 neu qua MAX_REGIONS ma; bao 404 neu co ma khong ton tai o cap level dang chon."""
    if not codes:
        return
    if len(codes) > MAX_REGIONS:
        raise HTTPException(status_code=422, detail=f"Toi da {MAX_REGIONS} ma vung moi request")
    found = set(
        session.execute(
            text(
                "SELECT region_code FROM regions "
                "WHERE region_level = :lvl AND region_code = ANY(:codes)"
            ),
            {"lvl": level, "codes": codes},
        ).scalars()
    )
    missing = [c for c in dict.fromkeys(codes) if c not in found]
    if missing:
        raise HTTPException(
            status_code=404,
            detail=f"Vung khong ton tai o cap {level}: {', '.join(missing)}",
        )


def get_kpi(session: Session, code: str) -> dict:
    row = (
        session.execute(
            text(
                "SELECT kpi_code, kpi_name, unit, higher_is_better, aggregation_rule FROM kpis "
                "WHERE kpi_code = :c AND is_active"
            ),
            {"c": code},
        )
        .mappings()
        .first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail=f"KPI '{code}' khong ton tai")
    return dict(row)


def get_source(session: Session, code: str | None) -> dict:
    row = (
        session.execute(
            text(
                "SELECT source_code, source_name, data_nature, period_from, period_to "
                "FROM data_sources WHERE is_active "
                "AND ((CAST(:c AS text) IS NULL AND is_default) OR source_code = :c)"
            ),
            {"c": code},
        )
        .mappings()
        .first()
    )
    if row is None:
        detail = f"Nguon '{code}' khong ton tai" if code else "Chua co nguon mac dinh"
        raise HTTPException(status_code=404, detail=detail)
    return dict(row)


def parse_at(period_type: PeriodType, raw: str, source: dict) -> datetime | date:
    """Doc moc thoi gian va kiem tra nam trong khoang du lieu cua nguon."""
    raw = raw.strip().replace(" ", "+")  # '+' trong query string bi doi thanh dau cach
    try:
        at = date.fromisoformat(raw) if period_type == "day" else datetime.fromisoformat(raw)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=f"'{raw}' sai dinh dang. {AtDesc}") from exc
    start, end = source["period_from"], source["period_to"]
    if period_type == "day":
        first = start.astimezone(VN).date()
        last = (end - timedelta(microseconds=1)).astimezone(VN).date()
        inside = first <= at <= last
    else:
        at = at if at.tzinfo else at.replace(tzinfo=VN)
        inside = start <= at < end
        if inside:  # moc sat nam 1 hoac 9999 doi mui gio se bi OverflowError
            at = at.astimezone(VN)
            if at.minute or at.second or at.microsecond:
                raise HTTPException(status_code=422, detail=f"'{raw}' phai dung dau gio (gio VN)")
    if not inside:
        raise HTTPException(
            status_code=422,
            detail=f"'{raw}' nam ngoai khoang du lieu cua nguon {source['source_code']}",
        )
    return at


def to_reason(aggregation_status: str | None) -> str | None:
    return aggregation_status if aggregation_status == "no_positive_traffic" else None


def to_item(row) -> dict:
    """status giu ok/partial/missing; aggregation_status chi lo ra qua 'reason'."""
    item = dict(row)
    item["reason"] = to_reason(item.pop("aggregation_status"))
    return item


@router.get("/kpi-values")
def kpi_values(
    session: SessionDep,
    kpi: str,
    at: Annotated[str, Query(description=AtDesc)],
    level: Level = "province",
    period_type: PeriodType = "hour",
    region: RegionFilter = None,
    source: SourceParam = None,
) -> dict:
    """Gia tri 1 KPI cua moi vung o 1 gio hoac 1 ngay - dung de to mau ban do."""
    k = get_kpi(session, kpi)
    s = get_source(session, source)
    moment = parse_at(period_type, at, s)
    check_regions(session, region, level)
    view, tcol, extra = MV[period_type]
    rows = session.execute(
        text(
            f"SELECT region_code, region_name, {POINT_COLS}{extra} FROM {view} "
            "WHERE source_code = :src AND kpi_code = :kpi AND region_level = :lvl "
            f"AND {tcol} = :at AND {region_filter()} ORDER BY region_code"
        ),
        {"src": s["source_code"], "kpi": kpi, "lvl": level, "at": moment, "regions": region},
    ).mappings()
    return {
        "kpi": k,
        "source": s,
        "level": level,
        "period": {"type": period_type, "at": moment},
        "items": [to_item(r) for r in rows],
    }


@router.get("/regions/{region_code}/kpis")
def region_kpis(
    session: SessionDep,
    region_code: str,
    kpi: str | None = None,
    period_type: PeriodType = "day",
    from_: Annotated[str | None, Query(alias="from", description=AtDesc)] = None,
    to: Annotated[str | None, Query(description=AtDesc)] = None,
    source: SourceParam = None,
) -> dict:
    """Chuoi thoi gian KPI cua 1 vung - dung cho man hinh chi tiet. Mac dinh ca khoang cua nguon."""
    region = (
        session.execute(
            text(
                "SELECT r.region_code, r.region_name, r.region_level, p.region_code AS parent_code "
                "FROM regions r LEFT JOIN regions p ON p.region_id = r.parent_region_id "
                "WHERE r.region_code = :rc"
            ),
            {"rc": region_code},
        )
        .mappings()
        .first()
    )
    if region is None:
        raise HTTPException(status_code=404, detail=f"Vung '{region_code}' khong ton tai")
    if kpi:
        get_kpi(session, kpi)
    s = get_source(session, source)
    lo = parse_at(period_type, from_, s) if from_ else None
    hi = parse_at(period_type, to, s) if to else None
    if lo and hi and lo > hi:
        raise HTTPException(status_code=422, detail="'from' phai nho hon hoac bang 'to'")
    view, tcol, extra = MV[period_type]
    ttype = "date" if period_type == "day" else "timestamptz"
    rows = session.execute(
        text(
            f"SELECT m.kpi_code, m.kpi_name, m.unit, m.{tcol} AS at, {POINT_COLS}{extra} "
            f"FROM {view} m "
            "WHERE m.region_code = :rc AND m.source_code = :src "
            "AND (CAST(:kpi AS text) IS NULL OR m.kpi_code = :kpi) "
            f"AND (CAST(:lo AS {ttype}) IS NULL OR m.{tcol} >= :lo) "
            f"AND (CAST(:hi AS {ttype}) IS NULL OR m.{tcol} <= :hi) "
            f"ORDER BY (SELECT display_order FROM kpis WHERE kpi_id = m.kpi_id), m.{tcol}"
        ),
        {"rc": region_code, "src": s["source_code"], "kpi": kpi, "lo": lo, "hi": hi},
    ).mappings()
    kpis: dict[str, dict] = {}
    for r in rows:
        point = to_item(r)
        meta = {key: point.pop(key) for key in ("kpi_code", "kpi_name", "unit")}
        kpis.setdefault(meta["kpi_code"], {**meta, "series": []})["series"].append(point)
    return {**region, "source": s, "period_type": period_type, "kpis": list(kpis.values())}


@router.get("/compare")
def compare(
    session: SessionDep,
    kpi: str,
    a: Annotated[str, Query(description=AtDesc)],
    b: Annotated[str, Query(description=AtDesc)],
    level: Level = "province",
    period_type: PeriodType = "day",
    region: RegionFilter = None,
    source: SourceParam = None,
) -> dict:
    """So sanh 1 KPI giua 2 moc. delta = B - A; null neu 1 trong 2 moc khong co gia tri."""
    k = get_kpi(session, kpi)
    s = get_source(session, source)
    at_a, at_b = parse_at(period_type, a, s), parse_at(period_type, b, s)
    check_regions(session, region, level)
    view, tcol, _ = MV[period_type]
    rows = session.execute(
        text(
            "SELECT x.region_code, x.region_name, "
            "x.value::float8 AS value_a, x.status AS status_a, "
            "x.aggregation_status AS aggregation_status_a, "
            "x.quality_level AS quality_level_a, "
            "y.value::float8 AS value_b, y.status AS status_b, "
            "y.aggregation_status AS aggregation_status_b, "
            "y.quality_level AS quality_level_b "
            f"FROM {view} x JOIN {view} y ON y.region_code = x.region_code "
            "AND y.kpi_code = x.kpi_code AND y.source_code = x.source_code "
            f"AND y.{tcol} = :b WHERE x.source_code = :src AND x.kpi_code = :kpi "
            f"AND x.region_level = :lvl AND x.{tcol} = :a "
            f"AND {region_filter('x.region_code')} "
            "ORDER BY x.region_code"
        ),
        {
            "src": s["source_code"],
            "kpi": kpi,
            "lvl": level,
            "a": at_a,
            "b": at_b,
            "regions": region,
        },
    ).mappings()
    items = []
    for r in rows:
        item = dict(r)
        item["reason_a"] = to_reason(item.pop("aggregation_status_a"))
        item["reason_b"] = to_reason(item.pop("aggregation_status_b"))
        both = r["value_a"] is not None and r["value_b"] is not None
        item["delta"] = round(r["value_b"] - r["value_a"], 4) if both else None
        items.append(item)
    return {
        "kpi": k,
        "source": s,
        "level": level,
        "period_type": period_type,
        "a": at_a,
        "b": at_b,
        "items": items,
    }


MAX_RANGE_DAYS = 31  # /rankings, /exports: toi da 31 ngay moi lan (#19)
FromDay = Annotated[str | None, Query(alias="from", description="'YYYY-MM-DD' (gio VN)")]
ToDay = Annotated[str | None, Query(description="'YYYY-MM-DD' (gio VN), gom ca ngay nay")]


def day_range(from_: str | None, to: str | None, source: dict) -> tuple[date, date]:
    """Khoang ngay [lo, hi] (gom 2 dau): truyen ca hai hoac bo trong ca hai (= ca khoang nguon)."""
    if bool(from_) != bool(to):
        raise HTTPException(
            status_code=422, detail="Truyen ca 'from' va 'to', hoac bo trong ca hai"
        )
    if from_:
        lo, hi = parse_at("day", from_, source), parse_at("day", to, source)
    else:
        lo = source["period_from"].astimezone(VN).date()
        hi = (source["period_to"] - timedelta(microseconds=1)).astimezone(VN).date()
    if lo > hi:
        raise HTTPException(status_code=422, detail="'from' phai nho hon hoac bang 'to'")
    if (hi - lo).days + 1 > MAX_RANGE_DAYS:
        raise HTTPException(
            status_code=422,
            detail=f"Khoang thoi gian toi da {MAX_RANGE_DAYS} ngay; chon 'from' va 'to'",
        )
    return lo, hi


def day_start(d: date) -> datetime:
    return datetime(d.year, d.month, d.day, tzinfo=VN)


@router.get("/rankings")
def rankings(
    session: SessionDep,
    kpi: str,
    level: Level = "ward",
    from_: FromDay = None,
    to: ToDay = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
    region: RegionFilter = None,
    source: SourceParam = None,
) -> dict:
    """Xep hang vung kem nhat theo 1 KPI chat luong trong khoang ngay.

    Gia tri ca khoang = sum(KPI x traffic) / sum(traffic) tren moi gio, ghep tu bang ngay:
    sum(value_ngay x traffic_weight_gb) / sum(traffic_weight_gb). Vung khong co gia tri thi bo qua.
    """
    k = get_kpi(session, kpi)
    if k["higher_is_better"] is None:
        raise HTTPException(
            status_code=422, detail=f"KPI '{kpi}' khong co muc tot/kem nen khong xep hang"
        )
    s = get_source(session, source)
    lo, hi = day_range(from_, to, s)
    check_regions(session, region, level)
    order = "ASC" if k["higher_is_better"] else "DESC"
    rows = session.execute(
        text(
            "WITH d AS ("
            " SELECT region_code, region_name, MIN(kpi_id) AS kpi_id,"
            " SUM(value * traffic_weight_gb) FILTER (WHERE traffic_weight_gb > 0)"
            "  / NULLIF(SUM(traffic_weight_gb) FILTER (WHERE traffic_weight_gb > 0), 0) AS value,"
            " SUM(cell_hours_reported) AS reported, SUM(cell_hours_expected) AS expected,"
            " MAX(updated_at) AS updated_at"
            " FROM mv_region_kpi_daily"
            " WHERE source_code = :src AND kpi_code = :kpi AND region_level = :lvl"
            f" AND local_date BETWEEN :lo AND :hi AND {region_filter()}"
            " GROUP BY region_code, region_name),"
            " p AS ("
            " SELECT region_code, COUNT(*) AS poor_hours FROM mv_region_kpi"
            " WHERE source_code = :src AND kpi_code = :kpi AND region_level = :lvl"
            " AND period_start >= :t0 AND period_start < :t1 AND quality_level = 'poor'"
            " GROUP BY region_code)"
            f" SELECT row_number() OVER (ORDER BY d.value {order}, d.region_code)::int AS rank,"
            " d.region_code, d.region_name, d.value::float8 AS value,"
            " t.quality_level, t.threshold_type, COALESCE(p.poor_hours, 0)::int AS poor_hours,"
            " CASE WHEN d.reported < d.expected THEN 'partial' ELSE 'ok' END AS status,"
            " d.reported::int AS cell_hours_reported, d.expected::int AS cell_hours_expected,"
            " d.updated_at"
            " FROM d LEFT JOIN p USING (region_code)"
            " LEFT JOIN kpi_thresholds t ON t.kpi_id = d.kpi_id"
            " AND d.value <@ numrange(t.min_value, t.max_value, :bounds)"
            f" WHERE d.value IS NOT NULL ORDER BY rank LIMIT :limit"
        ),
        {
            "src": s["source_code"],
            "kpi": kpi,
            "lvl": level,
            "lo": lo,
            "hi": hi,
            "t0": day_start(lo),
            "t1": day_start(hi) + timedelta(days=1),
            "regions": region,
            "bounds": "[)" if k["higher_is_better"] else "(]",
            "limit": limit,
        },
    ).mappings()
    return {
        "kpi": k,
        "source": s,
        "level": level,
        "period": {"from": lo, "to": hi},
        "items": [dict(r) for r in rows],
    }


@router.get("/data-gaps")
def data_gaps(
    session: SessionDep,
    level: Level = "ward",
    from_: FromDay = None,
    to: ToDay = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
    region: RegionFilter = None,
    source: SourceParam = None,
) -> dict:
    """Cac dot mat so lieu: chuoi gio lien tiep vung co cell khong gui traffic.

    Mat so lieu chua chac la mat song. Dot giao voi khoang chon van tra du gio bat dau/ket thuc
    va so lieu cua ca dot; `ongoing` = dot keo toi hoac qua cuoi khoang chon.
    """
    s = get_source(session, source)
    lo, hi = day_range(from_, to, s)
    check_regions(session, region, level)
    # Gop dot tren ca nguon truoc, loc khoang sau: loc truoc se cat sai gio bat dau cua dot
    rows = session.execute(
        text(
            "WITH h AS ("
            " SELECT region_code, region_name, period_start, cells_reported, cells_total,"
            " updated_at, period_start - INTERVAL '1 hour' * row_number() OVER"
            "  (PARTITION BY region_code ORDER BY period_start) AS run"
            " FROM mv_region_kpi"
            " WHERE source_code = :src AND kpi_code = 'traffic' AND region_level = :lvl"
            f" AND cells_reported < cells_total AND {region_filter()}),"
            " g AS ("
            ' SELECT region_code, region_name, MIN(period_start) AS "start",'
            " MAX(period_start) + INTERVAL '1 hour' AS \"end\", COUNT(*)::int AS hours,"
            " SUM(cells_total - cells_reported)::int AS cell_hours_missing,"
            " MIN(cells_reported) AS min_cells_reported, MAX(cells_total) AS cells_total,"
            " MAX(updated_at) AS updated_at"
            " FROM h GROUP BY region_code, region_name, run)"
            ' SELECT region_code, region_name, "start", "end", hours, cell_hours_missing,'
            ' min_cells_reported, cells_total, "end" >= :t1 AS ongoing, updated_at'
            ' FROM g WHERE "start" < :t1 AND "end" > :t0'
            ' ORDER BY cell_hours_missing DESC, "start", region_code LIMIT :limit'
        ),
        {
            "src": s["source_code"],
            "lvl": level,
            "t0": day_start(lo),
            "t1": day_start(hi) + timedelta(days=1),
            "regions": region,
            "limit": limit,
        },
    ).mappings()
    return {
        "source": s,
        "level": level,
        "period": {"from": lo, "to": hi},
        "items": [dict(r) for r in rows],
    }


EXPORT_COLUMNS = [
    "region_code", "region_name", "kpi_code", "unit", "period_type", "period", "value",
    "status", "reason", "quality_level", "threshold_type", "cells_reported", "cells_total",
    "updated_at", "source_code", "data_nature", "exported_at",
]  # fmt: skip
EXPORT_CHUNK = 5000  # so dong moi lan doc CSDL va moi lan gui


def csv_cell(v) -> str:
    """Thieu du lieu (None) de trong, khong ghi 0; thoi gian dang ISO."""
    if v is None:
        return ""
    return v.isoformat() if isinstance(v, date | datetime) else str(v)


@router.get(
    "/exports",
    response_class=Response,
    responses={200: {"content": {"text/csv": {}}, "description": "File CSV UTF-8 co BOM"}},
)
def exports(
    session: SessionDep,
    kpi: str,
    level: Level = "province",
    period_type: PeriodType = "day",
    from_: FromDay = None,
    to: ToDay = None,
    region: RegionFilter = None,
    source: SourceParam = None,
) -> Response:
    """Xuat CSV gia tri 1 KPI cua cac vung theo gio hoac ngay trong khoang ngay (toi da 31 ngay).

    Cung so lieu voi /kpi-values. Dong dau la ten cot; UTF-8 co BOM de Excel doc dung tieng Viet.
    """
    k = get_kpi(session, kpi)
    s = get_source(session, source)
    lo, hi = day_range(from_, to, s)
    check_regions(session, region, level)
    view, tcol, _ = MV[period_type]
    if period_type == "day":
        lo_b, hi_b, cond = lo, hi, f"{tcol} BETWEEN :lo AND :hi"
    else:
        lo_b, hi_b = day_start(lo), day_start(hi) + timedelta(days=1)
        cond = f"{tcol} >= :lo AND {tcol} < :hi"
    rows = session.execute(
        text(
            f"SELECT region_code, region_name, {tcol} AS period, value::float8 AS value, status, "
            "aggregation_status, quality_level, threshold_type, cells_reported, cells_total, "
            f"updated_at FROM {view} WHERE source_code = :src AND kpi_code = :kpi "
            f"AND region_level = :lvl AND {cond} AND {region_filter()} "
            "ORDER BY region_code, period"
        ),
        {"src": s["source_code"], "kpi": kpi, "lvl": level, "lo": lo_b, "hi": hi_b,
         "regions": region},
        # Con tro phia server: doc tung lo, khong nap ca ket qua vao bo nho
        execution_options={"yield_per": EXPORT_CHUNK},
    ).mappings()  # fmt: skip
    fixed = {
        "kpi_code": k["kpi_code"],
        "unit": k["unit"],
        "period_type": period_type,
        "source_code": s["source_code"],
        "data_nature": s["data_nature"],
        "exported_at": datetime.now(VN).replace(microsecond=0),
    }
    name = f"n46_{k['kpi_code']}_{level}_{period_type}_{lo}_{hi}.csv"
    # Session (Depends mac dinh scope="request") con mo den khi gui xong phan hoi
    return StreamingResponse(
        csv_chunks(rows, fixed),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


def csv_chunks(rows, fixed: dict) -> Iterator[str]:
    """Sinh CSV tung lo EXPORT_CHUNK dong: BOM + dong ten cot, roi cac dong du lieu."""
    buf = io.StringIO()
    out = csv.writer(buf, lineterminator="\r\n")
    buf.write("\ufeff")
    out.writerow(EXPORT_COLUMNS)
    for n, r in enumerate(rows, 1):
        row = {**fixed, **to_item(r)}
        out.writerow([csv_cell(row[c]) for c in EXPORT_COLUMNS])
        if n % EXPORT_CHUNK == 0:
            yield buf.getvalue()
            buf.seek(0)
            buf.truncate()
    yield buf.getvalue()
