"""AD-5, story 4.6 (vedtak 4): en databasefil med eldre skjema stopper oppstarten.

Testene lager først en fil med dagens skjema ved å starte appen, og bygger så om tabeller med
``sqlite3`` slik de så ut før 4.6 (uten ``input_revision``) og før 4.1 (uten CHECK). Da kjøres
``lifespan`` på nytt, og oppstarten skal stoppe med en melding som nevner fila og det som mangler.
"""

import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from rbe.config import Settings, get_settings
from rbe.db.schema_check import OutdatedSchemaError
from rbe.main import create_app


@pytest.fixture
def db_file(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    path = tmp_path / "rbe.db"
    monkeypatch.setenv("RBE_DATABASE_URL", f"sqlite:///{path.as_posix()}")
    get_settings.cache_clear()
    return path


def _start() -> None:
    get_settings.cache_clear()
    with TestClient(create_app()):
        pass


def _rebuild(db_file: Path, table: str, create_sql: str) -> None:
    """Bygg ``table`` om med ``create_sql`` og behold radene i de kolonnene som er med."""
    connection = sqlite3.connect(db_file)
    try:
        # Ellers skriver SQLite om fremmednøklene i andre tabeller til ``{table}_ny``.
        connection.execute("PRAGMA legacy_alter_table=ON")
        connection.execute(f"ALTER TABLE {table} RENAME TO {table}_ny")
        connection.execute(create_sql)
        columns = [row[1] for row in connection.execute(f"PRAGMA table_info({table})")]
        names = ", ".join(columns)
        connection.execute(f"INSERT INTO {table} ({names}) SELECT {names} FROM {table}_ny")
        connection.execute(f"DROP TABLE {table}_ny")
        connection.commit()
    finally:
        connection.close()


def _make_pre_4_6(db_file: Path) -> None:
    _rebuild(
        db_file,
        "mrp_run",
        "CREATE TABLE mrp_run (id INTEGER PRIMARY KEY AUTOINCREMENT, "
        "created_at VARCHAR NOT NULL, result_json TEXT NOT NULL)",
    )
    _rebuild(
        db_file,
        "planning_settings",
        "CREATE TABLE planning_settings (id INTEGER PRIMARY KEY, first_week INTEGER NOT NULL, "
        "horizon_weeks INTEGER NOT NULL)",
    )


def test_ad5_fresh_file_starts(db_file: Path) -> None:
    _start()
    _start()  # Andre oppstart mot samme fil går også.
    assert db_file.is_file()


def test_ad5_file_without_input_revision_stops_startup(db_file: Path) -> None:
    _start()
    _make_pre_4_6(db_file)

    with pytest.raises(OutdatedSchemaError) as raised:
        _start()

    message = str(raised.value)
    assert str(db_file.as_posix()) in message
    assert "kolonnen mrp_run.input_revision" in message
    assert "kolonnen planning_settings.input_revision" in message
    assert "CHECK-begrensningen ck_mrp_run_input_revision" in message
    assert "Slett fila og start backend på nytt." in message


def test_ad5_file_without_checks_from_4_1_stops_startup(db_file: Path) -> None:
    """En fil fra før 4.1: varetabellen har ingen CHECK-begrensninger."""
    _start()
    _rebuild(
        db_file,
        "items",
        "CREATE TABLE items (id VARCHAR PRIMARY KEY, name VARCHAR NOT NULL, "
        "source VARCHAR NOT NULL, unit VARCHAR NOT NULL, lead_time_weeks INTEGER NOT NULL, "
        "on_hand INTEGER NOT NULL, safety_stock INTEGER NOT NULL, lot_rule VARCHAR NOT NULL, "
        "lot_quantity INTEGER)",
    )

    with pytest.raises(OutdatedSchemaError) as raised:
        _start()

    message = str(raised.value)
    for name in ("source", "lot_sizing", "lead_time_weeks", "on_hand", "safety_stock"):
        assert f"CHECK-begrensningen ck_items_{name}" in message
    assert "kolonnen" not in message


def test_ad5_outdated_file_is_left_untouched(db_file: Path) -> None:
    """Vedtak 4: oppstarten sletter eller endrer ikke fila."""
    _start()
    _make_pre_4_6(db_file)
    before = db_file.read_bytes()

    with pytest.raises(OutdatedSchemaError):
        _start()

    assert db_file.read_bytes() == before


def test_ad5_rebuilt_file_keeps_foreign_keys_to_items(db_file: Path) -> None:
    """Testfila ligner en ekte fil fra før 4.1: de andre tabellene peker fortsatt på ``items``."""
    _start()
    _rebuild(
        db_file,
        "items",
        "CREATE TABLE items (id VARCHAR PRIMARY KEY, name VARCHAR NOT NULL, "
        "source VARCHAR NOT NULL, unit VARCHAR NOT NULL, lead_time_weeks INTEGER NOT NULL, "
        "on_hand INTEGER NOT NULL, safety_stock INTEGER NOT NULL, lot_rule VARCHAR NOT NULL, "
        "lot_quantity INTEGER)",
    )
    connection = sqlite3.connect(db_file)
    try:
        tables = {row[2] for row in connection.execute("PRAGMA foreign_key_list(bom_lines)")}
    finally:
        connection.close()
    assert tables == {"items"}


def test_ad5_missing_table_is_not_created_before_the_check(db_file: Path) -> None:
    """Sjekken kjører før ``create_all``: en gammel fil får ikke nye tabeller før den stopper."""
    _start()
    _make_pre_4_6(db_file)
    connection = sqlite3.connect(db_file)
    try:
        connection.execute("DROP TABLE users")
        connection.commit()
    finally:
        connection.close()

    with pytest.raises(OutdatedSchemaError):
        _start()

    connection = sqlite3.connect(db_file)
    try:
        names = {row[0] for row in connection.execute("SELECT name FROM sqlite_master")}
    finally:
        connection.close()
    assert "users" not in names
