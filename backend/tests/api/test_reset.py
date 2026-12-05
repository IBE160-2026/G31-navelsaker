"""FR-3 og NFR-5: ``POST /api/reset`` setter inndataene tilbake til scenario A (AD-5).

Endringene i MPS, åpne ordre og lager går gjennom API-et. Mengde per, ledetid, partiregel og
horisont kan ikke endres gjennom API-et før story 4.5, så de skrives rett i databasen.
Kjøringen etter tilbakestillingen sammenlignes med ``expected.json`` direkte (scenario A).
"""

from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pwdlib import PasswordHash
from sqlalchemy import func, select, text

import rbe.api.reset
from rbe.api.cross_site import FROM_OTHER_SITE
from rbe.config import get_settings
from rbe.db.models import MrpRunRow, UserRow
from rbe.mrp import MrpInput
from tests.api.support import fasit_deviations, input_snapshot
from tests.mrp.support import exception_counter

RESET = "/api/reset"
RUNS = "/api/mrp-runs"
MPS = "/api/mps-lines"
RECEIPTS = "/api/scheduled-receipts"


def _run_count(client: TestClient) -> int:
    with client.app.state.sessionmaker() as session:
        return session.scalar(select(func.count()).select_from(MrpRunRow)) or 0


def _runs(client: TestClient) -> list[tuple[object, ...]]:
    """Alle lagrede kjøringer, så to øyeblikksbilder kan sammenlignes rad for rad."""
    with client.app.state.engine.connect() as connection:
        return [tuple(row) for row in connection.execute(text("SELECT * FROM mrp_run ORDER BY id"))]


def _usernames(client: TestClient) -> list[str]:
    with client.app.state.sessionmaker() as session:
        return sorted(session.scalars(select(UserRow.username)))


def _change_everything(client: TestClient) -> None:
    """Endre alle typer inndata og lagre to kjøringer."""
    (hull_2,) = [line for line in client.get(MPS).json() if line["hull_no"] == 2]
    body = {"item": "RBE-000", "week": 14, "quantity": 1, "hull_no": 2}
    assert client.put(f"{MPS}/{hull_2['id']}", json=body).status_code == 200
    body = {"item": "RBE-000", "week": 8, "quantity": 2, "hull_no": 3}
    assert client.post(MPS, json=body).status_code == 201
    receipt = client.get(RECEIPTS).json()[0]
    assert client.delete(f"{RECEIPTS}/{receipt['id']}").status_code == 204
    assert client.patch("/api/items/GIR-220", json={"on_hand": 0}).status_code == 200
    with client.app.state.engine.begin() as connection:
        connection.execute(text("UPDATE bom_lines SET qty_per = 5 WHERE child = 'SEK-110'"))
        connection.execute(text("UPDATE items SET lead_time_weeks = 9 WHERE id = 'MOT-210'"))
        connection.execute(
            text("UPDATE items SET lot_rule = 'FOQ', lot_quantity = 7 WHERE lot_rule = 'L4L'")
        )
    assert client.post(RUNS).status_code == 201
    assert client.post(RUNS).status_code == 201
    # Etter kjøringene, fordi byggenumrene i uke 14 og 16 ligger utenfor en horisont på 12.
    with client.app.state.engine.begin() as connection:
        connection.execute(text("UPDATE planning_settings SET horizon_weeks = 12"))


def test_fr3_reset_restores_seeded_input_and_deletes_runs(logged_in_client: TestClient) -> None:
    seeded = input_snapshot(logged_in_client)
    _change_everything(logged_in_client)
    assert input_snapshot(logged_in_client) != seeded
    assert _run_count(logged_in_client) == 2

    response = logged_in_client.post(RESET)

    assert response.status_code == 204
    assert response.content == b""
    assert input_snapshot(logged_in_client) == seeded
    assert _run_count(logged_in_client) == 0
    assert logged_in_client.get(f"{RUNS}/latest").json() is None


def test_fr3_scenario_a_run_after_reset(
    logged_in_client: TestClient, expected: dict[str, Any]
) -> None:
    """Scenario A: en kjøring rett etter tilbakestillingen gir A i ``expected.json``."""
    _change_everything(logged_in_client)
    assert logged_in_client.post(RESET).status_code == 204
    response = logged_in_client.post(RUNS)
    assert response.status_code == 201, response.text
    result = response.json()["result"]
    assert set(result["items"]) == set(expected["A"]["items"])
    assert fasit_deviations(result, expected["A"]) == []
    assert exception_counter(result["exceptions"]) == exception_counter(expected["A"]["exceptions"])


def test_fr3_reset_of_unchanged_a_changes_nothing(logged_in_client: TestClient) -> None:
    seeded = input_snapshot(logged_in_client)
    assert logged_in_client.post(RESET).status_code == 204
    assert input_snapshot(logged_in_client) == seeded


def test_fr3_users_and_session_are_kept(logged_in_client: TestClient) -> None:
    with logged_in_client.app.state.sessionmaker.begin() as session:
        session.add(UserRow(username="annen", password_hash=PasswordHash.recommended().hash("x")))
    before = _usernames(logged_in_client)
    assert logged_in_client.post(RESET).status_code == 204
    assert _usernames(logged_in_client) == before == ["annen", "demo"]
    # Samme cookie gjelder fortsatt.
    assert logged_in_client.get("/api/auth/me").status_code == 200


def test_nfr5_failure_after_delete_rolls_back_everything(
    logged_in_client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Innleggingen feiler etter at tabellene er tømt og varene lagt inn: ingenting er endret."""
    _change_everything(logged_in_client)
    before = input_snapshot(logged_in_client)
    runs_before = _runs(logged_in_client)
    real_insert = rbe.api.reset.insert_input

    def insert_then_fail(session: Any, data: MrpInput) -> None:
        real_insert(session, data)
        session.flush()
        raise RuntimeError("simulert feil midt i tilbakestillingen")

    monkeypatch.setattr(rbe.api.reset, "insert_input", insert_then_fail)
    with pytest.raises(RuntimeError, match="simulert feil"):
        logged_in_client.post(RESET)

    assert input_snapshot(logged_in_client) == before
    assert _runs(logged_in_client) == runs_before
    assert len(runs_before) == 2


@pytest.mark.parametrize(
    ("content", "message"),
    [(None, "Sjekk RBE_FIXTURE_PATH."), ("{", "ugyldig JSON")],
    ids=["fila-mangler", "ugyldig-json"],
)
def test_fr3_unreadable_fixture_gives_500_and_deletes_nothing(
    logged_in_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    content: str | None,
    message: str,
) -> None:
    """Vedtak 5: meldingen fra ``FixtureError`` står i ``detail``, og ingenting er slettet."""
    _change_everything(logged_in_client)
    before = input_snapshot(logged_in_client)
    path = tmp_path / "borte" / "input.json"
    if content is not None:
        path.parent.mkdir()
        path.write_text(content, encoding="utf-8")
    monkeypatch.setenv("RBE_FIXTURE_PATH", str(path))
    get_settings.cache_clear()

    response = logged_in_client.post(RESET)

    assert response.status_code == 500
    assert message in response.json()["detail"]
    assert str(path) in response.json()["detail"]
    assert input_snapshot(logged_in_client) == before
    assert _run_count(logged_in_client) == 2


def test_fr3_reset_requires_login(client: TestClient) -> None:
    before = input_snapshot(client)
    response = client.post(RESET)
    assert response.status_code == 401
    assert input_snapshot(client) == before


def test_tiltak6_fr3_reset_from_other_site_is_rejected(logged_in_client: TestClient) -> None:
    _change_everything(logged_in_client)
    before = input_snapshot(logged_in_client)
    response = logged_in_client.post(RESET, headers={"Sec-Fetch-Site": "cross-site"})
    assert response.status_code == 403
    assert response.json() == {"detail": FROM_OTHER_SITE}
    assert input_snapshot(logged_in_client) == before
    assert _run_count(logged_in_client) == 2
