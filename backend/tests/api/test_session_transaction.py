"""Tiltak 3 fra retrospektiven av epic 1 (R1): ``get_session`` eier transaksjonen (AD-5, AD-6).

Testene legger egne ruter på en app fra ``create_app()``, så de ikke avhenger av rutene i
storyene. Rutene bruker ``DbSession`` som de virkelige rutene. Ingen innlogging trengs, fordi
rutene tas med uten ``require_user`` på denne ene appen.
"""

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi import APIRouter, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.exc import OperationalError

from rbe.api.deps import DbSession
from rbe.config import Settings, get_settings
from rbe.db.models import MpsLineRow, UserRow
from rbe.db.session import make_engine, make_sessionmaker
from rbe.main import create_app

router = APIRouter(prefix="/api/test")


@router.post("/write")
def write(session: DbSession) -> dict[str, bool]:
    session.add(UserRow(username="skrevet", password_hash="x"))
    return {"ok": True}


@router.post("/write-then-fail")
def write_then_fail(session: DbSession) -> None:
    session.add(UserRow(username="rullet-tilbake", password_hash="x"))
    session.flush()  # Raden er sendt til databasen før feilen.
    raise HTTPException(status_code=409, detail="Feil med vilje.")


@router.post("/fail-on-commit")
def fail_on_commit(session: DbSession) -> dict[str, bool]:
    # Ingen flush: fremmednøkkelen brytes først når transaksjonen committes.
    session.add(MpsLineRow(item="FINNES-IKKE", week=1, quantity=1, hull_no=99))
    return {"ok": True}


@router.get("/in-transaction")
def in_transaction(session: DbSession) -> dict[str, bool]:
    session.execute(text("SELECT 1"))
    dbapi = session.connection().connection.dbapi_connection
    return {"in_transaction": bool(dbapi.in_transaction)}


@pytest.fixture
def app_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """En app med testrutene mot en midlertidig SQLite-fil. Serverfeil gir 500, ikke unntak."""
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("RBE_DATABASE_URL", f"sqlite:///{(tmp_path / 'rbe.db').as_posix()}")
    get_settings.cache_clear()
    app = create_app()
    app.include_router(router)
    with TestClient(app, raise_server_exceptions=False) as client:
        yield client


def _usernames(client: TestClient) -> set[str]:
    with client.app.state.sessionmaker() as session:
        return set(session.scalars(select(UserRow.username)))


def test_tiltak3_write_is_committed(app_client: TestClient) -> None:
    """En rute som skriver gjennom ``DbSession``, får endringen lagret (R1)."""
    response = app_client.post("/api/test/write")
    assert response.status_code == 200, response.text
    assert "skrevet" in _usernames(app_client)


def test_tiltak3_exception_rolls_back(app_client: TestClient) -> None:
    """En rute som skriver og så feiler, etterlater ingenting."""
    response = app_client.post("/api/test/write-then-fail")
    assert response.status_code == 409
    assert "rullet-tilbake" not in _usernames(app_client)


def test_tiltak3_commit_error_gives_500(app_client: TestClient) -> None:
    """Commit skjer før svaret (``scope="function"``), så en feil ved commit gir 500.

    Med ``scope="request"`` er svaret 200 sendt før commit, og testen feiler.
    """
    response = app_client.post("/api/test/fail-on-commit")
    assert response.status_code == 500
    with app_client.app.state.sessionmaker() as session:
        assert session.scalars(select(MpsLineRow).where(MpsLineRow.hull_no == 99)).first() is None


def test_tiltak3_reads_are_in_one_transaction(app_client: TestClient) -> None:
    """Forbindelsen er i en transaksjon allerede etter første SELECT (AD-6)."""
    response = app_client.get("/api/test/in-transaction")
    assert response.status_code == 200, response.text
    assert response.json() == {"in_transaction": True}


def test_tiltak3_concurrent_writers_wait_instead_of_failing(app_client: TestClient) -> None:
    """To transaksjoner som begge leser og så skriver, gir ikke «database is locked» (AD-6).

    Med ``BEGIN IMMEDIATE`` tar hver transaksjon skrivelåsen ved start, og app-engine-en har en
    ventetid (``busy_timeout``), så den andre venter til den første er committet, i stedet for
    å feile når den skal skrive. Testen bruker ingen tråder eller tidsbruk (tiltak 15 fra
    retrospektiven av epic 3, R4):

    - app-engine-en venter: ``PRAGMA busy_timeout`` er større enn 0;
    - låsen tas ved start: mens den første har lest, men ennå ikke skrevet, får en ekstra engine
      mot samme fil med ``timeout=0`` «database is locked» ved første lesing. Med vanlig
      ``BEGIN`` ville den lesingen gått gjennom;
    - etter commit kan den andre lese det den første skrev, og skrive selv.
    """
    engine = app_client.app.state.engine
    with engine.connect() as connection:
        assert connection.exec_driver_sql("PRAGMA busy_timeout").scalar() > 0
    url = engine.url.update_query_dict({"timeout": "0"})
    other = make_engine(url.render_as_string(hide_password=False))
    try:
        other_sessions = make_sessionmaker(other)
        with app_client.app.state.sessionmaker.begin() as session:
            session.scalars(select(UserRow)).all()
            with pytest.raises(OperationalError, match="database is locked"):
                with other_sessions.begin() as waiting:
                    waiting.scalars(select(UserRow)).all()
            session.add(UserRow(username="første", password_hash="x"))
        with other_sessions.begin() as session:
            assert "første" in set(session.scalars(select(UserRow.username)))
            session.add(UserRow(username="andre", password_hash="x"))
    finally:
        other.dispose()
    assert {"første", "andre"} <= _usernames(app_client)
