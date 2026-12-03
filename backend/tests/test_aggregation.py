"""API khop phep tinh doc lap tu cell_kpi_values (scripts/verify_aggregation.py) tren BE-SAMPLE."""

import psycopg
import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from scripts.verify_aggregation import CASES, compare


@pytest.mark.parametrize("case", [c for c in CASES if c[0] == "BE-SAMPLE"])
def test_api_matches_independent_calculation(case):
    dsn = settings.database_url.replace("postgresql+psycopg", "postgresql")
    with psycopg.connect(dsn) as conn:
        assert compare(TestClient(app), conn, *case) == []
