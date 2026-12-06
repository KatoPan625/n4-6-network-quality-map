import json
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.db import get_session
from app.routes_kpi import router as kpi_router

app = FastAPI(
    title="N4.6 - Network Quality Map API",
    description="Backend ban do chat luong mang. Hop dong API: docs/api-contract.md",
)

# Cho phep frontend chay local goi API (Vite: 5173). Se siet lai khi trien khai.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)
# Nen phan hoi lon (ranh gioi GeoJSON ~425 KB); muc 5 nhanh hon 9 ma kich thuoc gan nhu nhau
app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=5)

app.include_router(kpi_router)


@app.exception_handler(OperationalError)
def db_unavailable(request: Request, exc: OperationalError) -> JSONResponse:
    """Mat ket noi CSDL o bat ky endpoint nao: 503 theo dang loi chung {"detail": ...}."""
    return JSONResponse(status_code=503, content={"detail": "Khong ket noi duoc CSDL"})


SessionDep = Annotated[Session, Depends(get_session)]


@app.get("/health", tags=["health"])
def health() -> dict:
    return {"status": "ok"}


@app.get("/health/db", tags=["health"])
def health_db(session: SessionDep) -> dict:
    try:
        version = session.execute(text("SELECT postgis_lib_version()")).scalar_one()
    except SQLAlchemyError as exc:
        raise HTTPException(status_code=503, detail="Khong ket noi duoc CSDL") from exc
    return {"status": "ok", "postgis": version}


@app.get("/api/v1/kpis", tags=["kpi"])
def list_kpis(session: SessionDep) -> list[dict]:
    rows = session.execute(
        text(
            "SELECT kpi_code, kpi_name, kpi_group, unit, higher_is_better, is_quality_kpi, "
            "is_ratio, aggregation_rule, valid_min::float8 AS valid_min, "
            "valid_max::float8 AS valid_max, description, calculation_method, reference_name, "
            "display_order FROM kpis WHERE is_active ORDER BY display_order"
        )
    ).mappings()
    return [dict(r) for r in rows]


@app.get("/api/v1/sources", tags=["source"])
def list_sources(session: SessionDep) -> list[dict]:
    """Nguon du lieu dang dung; Frontend lay period_from/period_to de gioi han bo chon thoi gian."""
    rows = session.execute(
        text(
            "SELECT source_code, source_name, data_nature, period_from, period_to, is_default "
            "FROM data_sources WHERE is_active ORDER BY is_default DESC, source_code"
        )
    ).mappings()
    return [dict(r) for r in rows]


# shortcut: ranh gioi chi doi khi chay lai scripts/load_regions.py; sau do phai khoi dong lai API.
_regions_cache: dict[tuple[str, float], bytes] = {}


@app.get("/api/v1/regions", tags=["region"])
def list_regions(
    session: SessionDep,
    level: Literal["province", "ward"] = "province",
    simplify: Annotated[float, Query(ge=0, le=0.01, description="Do don gian hoa (do)")] = 0.001,
) -> Response:
    """GeoJSON ranh gioi tinh (34) hoac phuong/xa TP.HCM (168). Khong chua toa do tram/cell."""
    key = (level, simplify)
    if key not in _regions_cache:
        body = json.dumps(load_regions(session, level, simplify), ensure_ascii=False)
        if len(_regions_cache) < 16:  # gioi han so gia tri simplify khac nhau duoc giu
            _regions_cache[key] = body.encode()
        else:
            return Response(body, media_type="application/json")
    return Response(_regions_cache[key], media_type="application/json")


def load_regions(session: Session, level: str, simplify: float) -> dict:
    rows = session.execute(
        text(
            "SELECT r.region_code, r.region_name, r.region_level, p.region_code AS parent_code, "
            "ST_AsGeoJSON(ST_Multi(ST_SimplifyPreserveTopology(r.geom, :tol)), 5) AS geometry "
            "FROM regions r LEFT JOIN regions p ON p.region_id = r.parent_region_id "
            "WHERE r.region_level = :lvl ORDER BY r.region_code"
        ),
        {"tol": simplify, "lvl": level},
    ).mappings()
    props = ("region_code", "region_name", "region_level", "parent_code")
    features = [
        {
            "type": "Feature",
            "id": r["region_code"],
            "properties": {k: r[k] for k in props},
            "geometry": json.loads(r["geometry"]),
        }
        for r in rows
    ]
    return {"type": "FeatureCollection", "features": features}
