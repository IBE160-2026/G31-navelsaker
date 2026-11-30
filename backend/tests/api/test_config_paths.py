"""Tiltak 4 fra retrospektiven av epic 1 (R2, R3): egen ``RBE_DEMO_USERNAME`` og egen
``RBE_FIXTURE_PATH`` virker gjennom oppstart, seed og innlogging (FR-1, FR-2, AD-9).

README og ``.env.example`` lover at variablene virker. Testene starter appen med egne verdier
mot en midlertidig database, uten lokal ``backend/.env``. At en fasitfil som mangler stopper
oppstarten, testes i ``test_seed.py``.
"""

import json
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from rbe.config import Settings, get_settings
from rbe.db.models import UserRow
from rbe.db.repository import read_input
from rbe.main import create_app

CHANGED_ON_HAND = 4242
"""Startlager for PLT-900 i kopien av fasitfila. Finnes ikke i ``input.json`` (der er det 20)."""


@pytest.fixture(autouse=True)
def isolated_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("RBE_DATABASE_URL", f"sqlite:///{(tmp_path / 'rbe.db').as_posix()}")


@contextmanager
def _app() -> Iterator[TestClient]:
    get_settings.cache_clear()
    with TestClient(create_app()) as client:
        yield client


def _login(client: TestClient, username: str):
    return client.post("/api/auth/login", json={"username": username, "password": "demo"})


def test_tiltak4_fr1_own_demo_username(monkeypatch: pytest.MonkeyPatch) -> None:
    """R2: demobrukeren får navnet fra ``RBE_DEMO_USERNAME``, og bare det navnet virker."""
    monkeypatch.setenv("RBE_DEMO_USERNAME", "planlegger")
    with _app() as client:
        with client.app.state.sessionmaker() as session:
            assert list(session.scalars(select(UserRow.username))) == ["planlegger"]
        assert _login(client, "demo").status_code == 401
        response = _login(client, "planlegger")
        assert response.status_code == 200, response.text
        assert response.json() == {"username": "planlegger"}
        assert client.get("/api/auth/me").json() == {"username": "planlegger"}


def test_tiltak4_fr2_own_fixture_path(
    tmp_path: Path, input_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """R3: seed leser fasitfila fra ``RBE_FIXTURE_PATH``, ikke standardfila.

    Kopien har et startlager som ikke finnes i ``input.json``, så testen kan ikke bestå hvis
    seed bruker standardstien.
    """
    data = json.loads(input_path.read_text(encoding="utf-8"))
    (plate,) = (item for item in data["items"] if item["id"] == "PLT-900")
    assert plate["on_hand"] != CHANGED_ON_HAND
    plate["on_hand"] = CHANGED_ON_HAND
    own = tmp_path / "egen mappe" / "input.json"
    own.parent.mkdir()
    own.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    monkeypatch.setenv("RBE_FIXTURE_PATH", str(own))
    with _app() as client:
        with client.app.state.sessionmaker() as session:
            on_hand = {item.id: item.on_hand for item in read_input(session).items}
    assert on_hand["PLT-900"] == CHANGED_ON_HAND
