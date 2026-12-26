"""/data-gaps tren BE-SAMPLE: tinh lai cac dot tu CSV /exports theo gio roi so voi API."""

import csv
import io
from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from app import routes_kpi
from app.main import app

client = TestClient(app)
URL = "/api/v1/data-gaps"
HOUR = timedelta(hours=1)


def get(**params):
    return client.get(URL, params={"source": "BE-SAMPLE", **params})


def expected_gaps(level: str) -> list[dict]:
    res = client.get(
        "/api/v1/exports",
        params={"kpi": "traffic", "level": level, "period_type": "hour", "source": "BE-SAMPLE"},
    )
    gaps: list[dict] = []
    # /exports xep theo region_code roi period, nen gio lien tiep nam canh nhau
    for r in csv.DictReader(io.StringIO(res.content.decode("utf-8-sig"))):
        got, total = int(r["cells_reported"]), int(r["cells_total"])
        if got >= total:
            continue
        at = datetime.fromisoformat(r["period"])
        last = gaps[-1] if gaps else None
        if last and last["region_code"] == r["region_code"] and last["end"] == at:
            last["end"] = at + HOUR
            last["hours"] += 1
            last["cell_hours_missing"] += total - got
            last["min_cells_reported"] = min(last["min_cells_reported"], got)
        else:
            gaps.append(
                {
                    "region_code": r["region_code"],
                    "start": at,
                    "end": at + HOUR,
                    "hours": 1,
                    "cell_hours_missing": total - got,
                    "min_cells_reported": got,
                    "cells_total": total,
                }
            )
    return sorted(gaps, key=lambda g: (-g["cell_hours_missing"], g["start"], g["region_code"]))


@pytest.mark.parametrize("level", ["province", "ward"])
def test_gaps_match_hourly_export(level):
    want = expected_gaps(level)
    assert want
    items = get(level=level, limit=50).json()["items"]
    got = [{k: i[k] for k in want[0]} for i in items]
    for g in got:
        g["start"], g["end"] = (datetime.fromisoformat(g[k]) for k in ("start", "end"))
    assert got == want[:50]


def test_province_01_lost_all_cells():
    body = get(level="province", region="01").json()
    assert body["source"]["data_nature"] == "simulated"
    assert body["period"] == {"from": "2026-10-01", "to": "2026-10-03"}
    first = body["items"][0]
    assert first["start"] <= "2026-10-02T20:00:00+07:00" < first["end"]
    assert (first["min_cells_reported"], first["cells_total"]) == (0, 20)


def test_gap_cut_by_range_keeps_full_length(monkeypatch):
    # BE-SAMPLE khong co dot vat qua nua dem: dich moc dau ngay vao giua mot dot dai 2 gio
    params = {"level": "province", "region": "79", "limit": 50}
    gap = next(i for i in get(**params).json()["items"] if i["hours"] == 2)
    assert gap["ongoing"] is False
    middle = datetime.fromisoformat(gap["start"]) + HOUR
    day = {"from": "2026-10-02", "to": "2026-10-02"}

    monkeypatch.setattr(routes_kpi, "day_start", lambda d: middle)  # khoang bat dau giua dot
    assert gap in get(**params, **day).json()["items"]

    # khoang ket thuc giua dot
    monkeypatch.setattr(routes_kpi, "day_start", lambda d: middle - timedelta(days=1))
    assert {**gap, "ongoing": True} in get(**params, **day).json()["items"]

    # khoang bat dau dung luc dot het: khong con giao nhau
    monkeypatch.setattr(routes_kpi, "day_start", lambda d: middle + HOUR)
    assert gap["start"] not in [i["start"] for i in get(**params, **day).json()["items"]]


def test_region_filter_and_no_cell_identity():
    res = get(region=["26809", "27190"], limit=50)
    assert {i["region_code"] for i in res.json()["items"]} == {"26809", "27190"}
    assert set(res.json()["items"][0]) == {
        "region_code", "region_name", "start", "end", "hours", "cell_hours_missing",
        "min_cells_reported", "cells_total", "ongoing", "updated_at",
    }  # fmt: skip


def test_bad_params():
    assert get(limit=51).status_code == 422
    assert get(**{"from": "2026-10-03", "to": "2026-10-01"}).status_code == 422
    assert get(**{"from": "2026-10-01"}).status_code == 422
    assert get(level="province", region="25747").status_code == 404
    assert get(source="KHONG_CO").status_code == 404


def test_range_longer_than_limit_is_422(monkeypatch):
    monkeypatch.setattr(routes_kpi, "MAX_RANGE_DAYS", 2)
    assert get().status_code == 422
