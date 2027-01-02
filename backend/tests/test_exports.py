"""/exports tra CSV cung so lieu voi /kpi-values tren BE-SAMPLE (01-03/10/2026)."""

import csv
import io

from fastapi.testclient import TestClient

from app import routes_kpi
from app.main import app

client = TestClient(app)


def export(**params):
    return client.get("/api/v1/exports", params={"source": "BE-SAMPLE", "kpi": "cssr", **params})


def rows_of(res) -> list[dict]:
    assert res.content.startswith(b"\xef\xbb\xbf")  # BOM cho Excel
    return list(csv.DictReader(io.StringIO(res.content.decode("utf-8-sig"))))


def test_csv_header_and_file_name():
    res = export(level="ward")
    assert res.status_code == 200
    assert res.headers["content-type"].startswith("text/csv")
    assert (
        'filename="n46_cssr_ward_day_2026-10-01_2026-10-03.csv"'
        in res.headers["content-disposition"]
    )
    first_line = res.content.decode("utf-8-sig").split("\r\n", 1)[0]
    assert first_line.split(",") == routes_kpi.EXPORT_COLUMNS
    rows = rows_of(res)
    assert len(rows) == 168 * 3  # moi phuong x 3 ngay
    assert {r["data_nature"] for r in rows} == {"simulated"}
    assert {r["source_code"] for r in rows} == {"BE-SAMPLE"}
    assert all(r["exported_at"].endswith("+07:00") for r in rows)


def test_hour_rows_match_kpi_values():
    params = {"level": "ward", "period_type": "hour", "from": "2026-10-02", "to": "2026-10-02"}
    rows = rows_of(export(region=["25747", "25750"], **params))
    assert len(rows) == 2 * 24
    at20 = {r["region_code"]: r for r in rows if r["period"] == "2026-10-02T20:00:00+07:00"}
    api = client.get(
        "/api/v1/kpi-values",
        params={"kpi": "cssr", "level": "ward", "at": "2026-10-02T20:00", "source": "BE-SAMPLE",
                "region": ["25747", "25750"]},
    ).json()["items"]  # fmt: skip
    for item in api:
        row = at20[item["region_code"]]
        assert row["status"] == item["status"]
        assert row["quality_level"] == (item["quality_level"] or "")
        assert row["value"] == ("" if item["value"] is None else str(item["value"]))
    # thieu du lieu de trong, khong ghi 0
    assert at20["25750"]["value"] == "" and at20["25750"]["reason"] == "no_positive_traffic"
    assert at20["25747"]["status"] == "partial"


def test_csv_distinguishes_zero_traffic_from_missing():
    params = {
        "level": "ward",
        "period_type": "hour",
        "from": "2026-10-02",
        "to": "2026-10-02",
        "region": "25750",
    }
    traffic_rows = rows_of(export(kpi="traffic", **params))
    traffic_at20 = next(r for r in traffic_rows if r["period"] == "2026-10-02T20:00:00+07:00")
    assert float(traffic_at20["value"]) == 0.0
    assert traffic_at20["status"] == "ok"
    assert traffic_at20["reason"] == ""

    cssr_rows = rows_of(export(kpi="cssr", **params))
    cssr_at20 = next(r for r in cssr_rows if r["period"] == "2026-10-02T20:00:00+07:00")
    assert cssr_at20["value"] == ""
    assert cssr_at20["status"] == "ok"
    assert cssr_at20["reason"] == "no_positive_traffic"

    missing_rows = rows_of(
        export(
            kpi="traffic",
            level="province",
            period_type="hour",
            **{"from": "2026-10-02", "to": "2026-10-02"},
            region="01",
        )
    )
    missing_at20 = next(r for r in missing_rows if r["period"] == "2026-10-02T20:00:00+07:00")
    assert missing_at20["value"] == ""
    assert missing_at20["status"] == "missing"
    assert missing_at20["reason"] == ""


def test_bad_params():
    assert export(**{"from": "2026-10-01"}).status_code == 422
    assert export(**{"from": "2026-10-03", "to": "2026-10-01"}).status_code == 422
    assert export(level="province", region="25760").status_code == 404
    assert export(kpi="khong_co").status_code == 404


def test_range_longer_than_limit_is_422(monkeypatch):
    monkeypatch.setattr(routes_kpi, "MAX_RANGE_DAYS", 2)
    assert export().status_code == 422


def test_stream_chunks_same_as_one_chunk(monkeypatch):
    params = {"level": "ward", "period_type": "hour", "from": "2026-10-02", "to": "2026-10-02"}
    one = rows_of(export(region=["25747", "25750"], **params))
    monkeypatch.setattr(routes_kpi, "EXPORT_CHUNK", 7)  # 48 dong -> 7 lo, lo cuoi le
    many = rows_of(export(region=["25747", "25750"], **params))
    drop = lambda rows: [{k: v for k, v in r.items() if k != "exported_at"} for r in rows]
    assert drop(many) == drop(one)
