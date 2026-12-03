"""FR-9: kjør MRP og lagre kjøringen (AD-2, AD-6, NFR-5).

Testene bruker ``logged_in_client`` fra ``conftest.py``: appen med ``lifespan`` mot en
midlertidig SQLite-fil, seedet med scenario A. For scenario B–E legges scenarioets inndata i
databasen før kjøringen, så testen viser at lagrede endringer er med. Fasiten leses direkte
fra ``testdata/testfartoy-v1/expected.json``.
"""

import json
import re
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from rbe.db.models import BomLineRow, ItemRow, MpsLineRow, MrpRunRow, ScheduledReceiptRow
from rbe.db.seed import seed_if_empty
from rbe.fixture import load_input
from tests.mrp.support import SCENARIOS, exception_counter

RUNS = "/api/mrp-runs"
LATEST = "/api/mrp-runs/latest"
UTC_ISO = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+00:00$")


def _runs(client: TestClient) -> list[MrpRunRow]:
    with client.app.state.sessionmaker() as session:
        return list(session.scalars(select(MrpRunRow).order_by(MrpRunRow.id)))


def _load_scenario(client: TestClient, input_path: Path, scenario: str) -> None:
    """Bytt inndataene i databasen med scenarioets. Barna slettes før varene (fremmednøkler)."""
    with client.app.state.sessionmaker.begin() as session:
        for table in (BomLineRow, MpsLineRow, ScheduledReceiptRow, ItemRow):
            session.execute(delete(table))
        assert seed_if_empty(session, load_input(input_path, scenario))


def _fasit_deviations(result: dict[str, Any], fasit: dict[str, Any]) -> list[str]:
    """Avvik i fasitens felt per vare (tilleggsfeltene fra AD-2 er bare i resultatet)."""
    return [
        f"{item}.{field}: {result['items'][item][field]} != {expected}"
        for item, values in fasit["items"].items()
        for field, expected in values.items()
        if result["items"][item][field] != expected
    ]


@pytest.mark.parametrize(
    "scenario", SCENARIOS, ids=[f"{s}-FR-9-fasit-gjennom-api" for s in SCENARIOS]
)
def test_fr9_run_matches_fasit(
    scenario: str,
    logged_in_client: TestClient,
    input_path: Path,
    expected: dict[str, Any],
) -> None:
    """Scenario A–E: kjøringen lagres som én rad og stemmer med fasiten.

    A er seedet ved oppstart. B–E legges i databasen før kjøringen, så en lagret endring er med.
    """
    if scenario != "A":
        _load_scenario(logged_in_client, input_path, scenario)
    response = logged_in_client.post(RUNS)
    assert response.status_code == 201, response.text
    result = response.json()["result"]
    fasit = expected[scenario]
    assert set(result["items"]) == set(fasit["items"])
    assert _fasit_deviations(result, fasit) == []
    assert exception_counter(result["exceptions"]) == exception_counter(fasit["exceptions"])
    (run,) = _runs(logged_in_client)
    assert json.loads(run.result_json) == result


def test_fr16_stored_result_has_item_fields_from_input(logged_in_client: TestClient) -> None:
    """Vedtak 1 i story 3.2: lagret ``result_json`` har type, ledetid og partiregel per vare."""
    logged_in_client.post(RUNS)
    (run,) = _runs(logged_in_client)
    items = json.loads(run.result_json)["items"]
    assert {key: items["PLT-900"][key] for key in ("source", "lead_time_weeks", "lot_sizing")} == {
        "source": "purchase",
        "lead_time_weeks": 3,
        "lot_sizing": {"rule": "FOQ", "quantity": 25},
    }
    assert {key: items["RBE-000"][key] for key in ("source", "lead_time_weeks", "lot_sizing")} == {
        "source": "make",
        "lead_time_weeks": 2,
        "lot_sizing": {"rule": "L4L"},
    }


def test_fr15_api_result_has_past_due_requirements(
    logged_in_client: TestClient, input_path: Path
) -> None:
    """Vedtak 1 i story 3.4: API-svaret og lagret kjøring har ``past_due_requirements`` per vare,
    tom i A og fylt for PLT-900 i D."""
    first = logged_in_client.post(RUNS).json()["result"]
    assert first["items"]["PLT-900"]["past_due_requirements"] == []
    _load_scenario(logged_in_client, input_path, "D")
    result = logged_in_client.post(RUNS).json()["result"]
    assert result["items"]["PLT-900"]["past_due_requirements"] == [
        {"parent": "DEK-300", "quantity": 8},
        {"parent": "SEK-110", "quantity": 18},
        {"parent": "STY-310", "quantity": 4},
    ]
    assert json.loads(_runs(logged_in_client)[-1].result_json) == result


def _contract_deviations(run: dict[str, Any], run_keys: dict[str, set[str]]) -> list[str]:
    """Nøkler i kjøringen som avviker fra kontraktsfila, som tekst per sted."""
    found: list[tuple[str, set[str], set[str]]] = [
        ("kjøring", set(run), run_keys["run"]),
        ("resultat", set(run["result"]), run_keys["result"]),
    ]
    for item_id, item in run["result"]["items"].items():
        found.append((item_id, set(item), run_keys["item"]))
        where = f"{item_id}.past_due_requirements"
        for requirement in item.get("past_due_requirements", []):
            found.append((where, set(requirement), run_keys["past_due_requirement"]))
    return [
        f"{where}: mangler {sorted(expected - actual)}, ekstra {sorted(actual - expected)}"
        for where, actual, expected in found
        if actual != expected
    ]


@pytest.mark.parametrize("scenario", SCENARIOS, ids=[f"{s}-FR-9-kontrakt" for s in SCENARIOS])
def test_fr9_api_keys_match_contract(
    scenario: str,
    logged_in_client: TestClient,
    input_path: Path,
    run_keys: dict[str, set[str]],
) -> None:
    """Tiltak 14 fra retrospektiven av epic 3 (R1): nøklene i svaret fra ``POST`` og ``latest``
    er de samme som i ``testdata/mrp-run-keys.json``, som frontendtestene også sjekker mot.

    I D kreves minst én oppføring i ``past_due_requirements``, så den delen ikke er tom.
    """
    _load_scenario(logged_in_client, input_path, scenario)
    created = logged_in_client.post(RUNS)
    assert created.status_code == 201, created.text
    latest = logged_in_client.get(LATEST)
    assert latest.status_code == 200, latest.text
    for run in (created.json(), latest.json()):
        assert _contract_deviations(run, run_keys) == []
        if scenario == "D":
            items = run["result"]["items"].values()
            assert any(item["past_due_requirements"] for item in items)


def test_fr9_same_input_gives_identical_result_json(logged_in_client: TestClient) -> None:
    """To kjøringer på samme inndata gir to rader med tegn for tegn lik ``result_json``."""
    first = logged_in_client.post(RUNS)
    second = logged_in_client.post(RUNS)
    assert first.status_code == second.status_code == 201
    runs = _runs(logged_in_client)
    assert [run.id for run in runs] == [first.json()["id"], second.json()["id"]]
    assert runs[0].id != runs[1].id
    assert runs[0].result_json == runs[1].result_json


def test_fr9_latest_gives_newest_run(logged_in_client: TestClient) -> None:
    logged_in_client.post(RUNS)
    second = logged_in_client.post(RUNS).json()
    response = logged_in_client.get(LATEST)
    assert response.status_code == 200
    assert response.json() == second


def test_fr9_latest_without_runs_gives_null(logged_in_client: TestClient) -> None:
    """Uten kjøringer gir ``latest`` 200 og ``null``, som frontend viser som «Ingen MRP-kjøring
    ennå»."""
    response = logged_in_client.get(LATEST)
    assert response.status_code == 200
    assert response.text == "null"
    assert response.json() is None


def test_fr9_created_at_is_utc_iso_8601(logged_in_client: TestClient) -> None:
    before = datetime.now(UTC).replace(microsecond=0)
    created_at = logged_in_client.post(RUNS).json()["created_at"]
    after = datetime.now(UTC)
    assert UTC_ISO.match(created_at), created_at
    assert before <= datetime.fromisoformat(created_at) <= after
    assert _runs(logged_in_client)[0].created_at == created_at


def test_fr9_invalid_input_gives_422_and_no_run(logged_in_client: TestClient) -> None:
    """NFR-5: en MPS-linje utenfor horisonten gir 422 med norsk tekst, og ingen rad lagres."""
    with logged_in_client.app.state.sessionmaker.begin() as session:
        assert session.get(ItemRow, "RBE-000") is not None  # Feilen skal komme fra uka.
        session.add(MpsLineRow(item="RBE-000", week=99, quantity=1, hull_no=99))
    response = logged_in_client.post(RUNS)
    assert response.status_code == 422, response.text
    detail = response.json()["detail"]
    assert detail.startswith("Inndataene kan ikke kjøres: ")
    assert "uke 99" in detail, detail
    assert not detail.endswith(".."), detail
    assert _runs(logged_in_client) == []


@pytest.mark.parametrize("method", ["PUT", "PATCH", "DELETE"])
@pytest.mark.parametrize("path", [RUNS, f"{RUNS}/1", LATEST])
def test_fr9_runs_cannot_be_changed_or_deleted(
    logged_in_client: TestClient, method: str, path: str
) -> None:
    """Kjøringer er uforanderlige (AD-6): ingen rute endrer eller sletter en kjøring."""
    logged_in_client.post(RUNS)
    response = logged_in_client.request(method, path)
    assert response.status_code in (404, 405), (method, path, response.status_code)
    (run,) = _runs(logged_in_client)
    assert run.id == 1
