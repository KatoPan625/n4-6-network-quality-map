"""Test cau hinh URL CSDL, khong can ket noi CSDL."""

from sqlalchemy import make_url

from app.config import Settings


def test_database_url_encodes_special_password_chars():
    cfg = Settings(
        _env_file=None,
        db_user="n46",
        db_password="p@ss:/#%w",
        db_host="127.0.0.1",
        db_port=5432,
        db_name="n46",
    )
    url = make_url(cfg.database_url)
    assert isinstance(cfg.database_url, str)
    assert url.username == "n46"
    assert url.password == "p@ss:/#%w"
    assert url.host == "127.0.0.1"
    assert url.port == 5432
    assert url.database == "n46"
