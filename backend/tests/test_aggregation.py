"""API khop phep tinh doc lap tu cell_kpi_values (scripts/verify_aggregation.py) tren BE-SAMPLE."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from scripts.verify_aggregation import (
    CASES,
    COMPARE_CASES,
    RANKING_CASES,
    SERIES_CASES,
    compare,
    compare_ranking,
    compare_series,
    compare_two,
)

CHECKS = (
    [(compare, c) for c in CASES]
    + [(compare_two, c) for c in COMPARE_CASES]
    + [(compare_series, c) for c in SERIES_CASES]
    + [(compare_ranking, c) for c in RANKING_CASES]
)


@pytest.mark.parametrize(
    ("check", "case"),
    [c for c in CHECKS if c[1][0] == "BE-SAMPLE"],
    ids=lambda x: x.__name__ if callable(x) else "|".join(x[1:]),
)
def test_api_matches_independent_calculation(check, case):
    dsn = settings.database_url.replace("postgresql+psycopg", "postgresql")
    with psycopg.connect(dsn) as conn:
        assert check(TestClient(app), conn, *case) == []
