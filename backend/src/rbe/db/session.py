"""Engine og sessionmaker fra ``database_url`` (AD-5)."""

from pathlib import Path
from typing import Any

from sqlalchemy import Connection, Engine, create_engine, event, make_url
from sqlalchemy.orm import Session, sessionmaker


def make_engine(url: str) -> Engine:
    """Lag en engine. For en SQLite-fil opprettes mappa først, siden den kan mangle på en ren
    klone (``backend/data/`` er gitignorert)."""
    parsed = make_url(url)
    is_sqlite = parsed.get_backend_name() == "sqlite"
    if is_sqlite and parsed.database and parsed.database != ":memory:":
        Path(parsed.database).parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(url)
    if is_sqlite:
        event.listen(engine, "connect", _configure_sqlite_connection)
        event.listen(engine, "begin", _begin_immediate)
    return engine


def _configure_sqlite_connection(dbapi_connection: Any, _record: Any) -> None:
    """Slå på fremmednøkler, og la SQLAlchemy styre transaksjonene selv.

    ``sqlite3`` sender ellers ikke ``BEGIN`` før den første skrivingen, så lesingene i en
    forespørsel ville gått utenfor transaksjonen. Med ``isolation_level = None`` sender
    ``sqlite3`` ingen ``BEGIN`` selv, og ``_begin_immediate`` gjør det i stedet (AD-6).
    """
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()
    dbapi_connection.isolation_level = None


def _begin_immediate(connection: Connection) -> None:
    """Start hver transaksjon med ``BEGIN IMMEDIATE`` (SQLAlchemys oppskrift for pysqlite).

    Da er også den første SELECT i transaksjonen, og skrivelåsen tas med en gang. To
    forespørsler som begge leser og så skriver, kan ikke låse hverandre: den andre venter til
    den første er committet, i stedet for å få «database is locked» (500). Det gjør alle
    forespørsler sekvensielle, som er greit for en lokal app med én bruker.
    """
    connection.exec_driver_sql("BEGIN IMMEDIATE")


def make_sessionmaker(engine: Engine) -> sessionmaker[Session]:
    """Lag en sessionmaker med ``expire_on_commit=False``, så radene kan leses etter at
    transaksjonen er lukket."""
    return sessionmaker(bind=engine, expire_on_commit=False)
