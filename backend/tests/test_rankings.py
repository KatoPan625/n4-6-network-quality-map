"""/rankings tren BE-SAMPLE (01-03/10/2026). So lieu da doi chieu o test_aggregation.py."""

from fastapi.testclient import TestClient

from app import routes_kpi
from app.main import app

client = TestClient(app)
URL = "/api/v1/rankings"


def get(**params):
    return client.get(URL, params={"source": "BE-SAMPLE", **params})


def test_poor_ward_25760_ranks_first_for_cssr():
    body = get(kpi="cssr").json()
    assert body["level"] == "ward"
    assert body["period"] == {"from": "2026-10-01", "to": "2026-10-03"}
    assert body["source"]["data_nature"] == "simulated"
    first = body["items"][0]
    assert (first["rank"], first["region_code"], first["quality_level"]) == (1, "25760", "poor")
    assert first["poor_hours"] == 72
    assert len(body["items"]) == 10


def test_order_follows_kpi_direction():
    cssr = [i["value"] for i in get(kpi="cssr", limit=50).json()["items"]]
    assert cssr == sorted(cssr)  # cang cao cang tot -> thap nhat dung dau
    drop = [i["value"] for i in get(kpi="service_drop_all", limit=50).json()["items"]]
    assert drop == sorted(drop, reverse=True)


def test_partial_regions_are_ranked_and_flagged():
    items = get(kpi="cssr", limit=50).json()["items"]
    partial = [i for i in items if i["status"] == "partial"]
    assert partial
    assert all(i["cell_hours_reported"] < i["cell_hours_expected"] for i in partial)


def test_region_filter_and_limit():
    wards = ["25760", "25747"]
    items = get(kpi="cssr", region=wards, limit=50).json()["items"]
    assert {i["region_code"] for i in items} == set(wards)
    items = get(kpi="cssr", region=wards, limit=1).json()["items"]
    assert [i["region_code"] for i in items] == ["25760"]


def test_bad_params():
    assert get(kpi="traffic").status_code == 422
    assert get(kpi="cssr", **{"from": "2026-10-03", "to": "2026-10-01"}).status_code == 422
    assert get(kpi="cssr", limit=51).status_code == 422
    assert get(kpi="cssr", **{"from": "2026-11-01", "to": "2026-11-02"}).status_code == 422
    # chi truyen 1 trong 2 dau khoang
    assert get(kpi="cssr", **{"from": "2026-10-01"}).status_code == 422
    assert get(kpi="cssr", to="2026-10-02").status_code == 422
    assert get(kpi="cssr", level="province", region="25760").status_code == 404
    assert get(kpi="khong_co").status_code == 404


def test_range_longer_than_limit_is_422(monkeypatch):
    # chua co nguon nao dai hon 31 ngay: ha gioi han xuong 2 de thu khoang 3 ngay cua BE-SAMPLE
    monkeypatch.setattr(routes_kpi, "MAX_RANGE_DAYS", 2)
    res = get(kpi="cssr")
    assert res.status_code == 422
    assert "toi da 2 ngay" in res.json()["detail"]
