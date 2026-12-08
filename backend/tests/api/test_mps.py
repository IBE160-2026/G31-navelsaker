"""FR-5: liste, legge til, endre og slette MPS-linjer gjennom API-et (AD-7).

Radene i matrisen uten 422. Valideringen står i ``test_validation.py``. Scenario B og D går
gjennom ``PUT`` og sammenlignes med ``expected.json`` direkte.
"""

import json
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient

from tests.api.support import fasit_deviations
from tests.mrp.support import exception_counter

MPS = "/api/mps-lines"
RUNS = "/api/mrp-runs"


def _line_for_hull(client: TestClient, hull_no: int) -> dict[str, Any]:
    (line,) = [line for line in client.get(MPS).json() if line["hull_no"] == hull_no]
    return line


def test_fr5_keys_match_contract(logged_in_client: TestClient, fixture_dir: Path) -> None:
    """Tiltak 20 (R9): nøklene per linje i ``GET``, ``POST`` og ``PUT`` er de samme som i
    ``testdata/mps-lines-keys.json``, som frontendtesten også sjekker mot."""
    path = fixture_dir.parent / "mps-lines-keys.json"
    keys = json.loads(path.read_text(encoding="utf-8"))["mps_line"]
    lines = logged_in_client.get(MPS).json()
    assert lines and all(sorted(line) == keys for line in lines)
    body = {"item": "RBE-000", "week": 9, "quantity": 1, "hull_no": 3}
    created = logged_in_client.post(MPS, json=body)
    assert created.status_code == 201, created.text
    assert sorted(created.json()) == keys
    replaced = logged_in_client.put(f"{MPS}/{created.json()['id']}", json=body | {"week": 10})
    assert replaced.status_code == 200, replaced.text
    assert sorted(replaced.json()) == keys


def test_fr5_list_is_sorted_by_week_and_hull(logged_in_client: TestClient) -> None:
    logged_in_client.post(MPS, json={"item": "RBE-000", "week": 12, "quantity": 1, "hull_no": 3})
    response = logged_in_client.get(MPS)
    assert response.status_code == 200
    lines = response.json()
    assert [(line["week"], line["hull_no"]) for line in lines] == [(12, 1), (12, 3), (16, 2)]
    assert set(lines[0]) == {"id", "item", "week", "quantity", "hull_no"}


def test_fr5_create_gives_201_with_row_and_shows_in_list(logged_in_client: TestClient) -> None:
    body = {"item": "RBE-000", "week": 8, "quantity": 2, "hull_no": 3}
    response = logged_in_client.post(MPS, json=body)
    assert response.status_code == 201, response.text
    created = response.json()
    assert created == {"id": created["id"], **body}
    assert created in logged_in_client.get(MPS).json()


def test_fr5_put_replaces_row(logged_in_client: TestClient) -> None:
    line = _line_for_hull(logged_in_client, 1)
    body = {"item": "RBE-000", "week": 10, "quantity": 2, "hull_no": 5}
    response = logged_in_client.put(f"{MPS}/{line['id']}", json=body)
    assert response.status_code == 200, response.text
    assert response.json() == {"id": line["id"], **body}
    assert {"id": line["id"], **body} in logged_in_client.get(MPS).json()


def test_fr5_put_with_own_hull_no_is_allowed(logged_in_client: TestClient) -> None:
    """Eget byggenummer: ``PUT`` på byggenr. 2 med samme ``hull_no`` og ny uke gir 200."""
    line = _line_for_hull(logged_in_client, 2)
    body = {key: value for key, value in line.items() if key != "id"} | {"week": 15}
    response = logged_in_client.put(f"{MPS}/{line['id']}", json=body)
    assert response.status_code == 200, response.text
    assert response.json()["week"] == 15


def test_fr5_delete_gives_204_and_removes_row(logged_in_client: TestClient) -> None:
    line = _line_for_hull(logged_in_client, 1)
    response = logged_in_client.delete(f"{MPS}/{line['id']}")
    assert response.status_code == 204
    assert response.content == b""
    assert [other["hull_no"] for other in logged_in_client.get(MPS).json()] == [2]


def test_fr5_unknown_id_gives_404(logged_in_client: TestClient) -> None:
    """404 kommer før lag 2, så uke 0 gir ikke 422 for en linje som ikke finnes."""
    body = {"item": "RBE-000", "week": 0, "quantity": 1, "hull_no": 9}
    put = logged_in_client.put(f"{MPS}/999", json=body)
    assert put.status_code == 404
    assert put.json() == {"detail": "Fant ikke MPS-linjen 999."}
    delete = logged_in_client.delete(f"{MPS}/999")
    assert delete.status_code == 404
    assert delete.json() == {"detail": "Fant ikke MPS-linjen 999."}


def test_fr5_id_over_64_bit_gives_404(logged_in_client: TestClient) -> None:
    """En id utenfor 1..2 147 483 647 gir 404, ikke ``OverflowError`` (500)."""
    big = 10**30
    body = {"item": "RBE-000", "week": 3, "quantity": 1, "hull_no": 9}
    for response in (
        logged_in_client.put(f"{MPS}/{big}", json=body),
        logged_in_client.delete(f"{MPS}/{big}"),
    ):
        assert response.status_code == 404
        assert response.json() == {"detail": f"Fant ikke MPS-linjen {big}."}


def test_fr5_body_is_validated_before_404(logged_in_client: TestClient) -> None:
    """Lag 1 kommer før 404: uke som tekst gir 422 også for en linje som ikke finnes."""
    body = {"item": "RBE-000", "week": "1", "quantity": 1, "hull_no": 9}
    response = logged_in_client.put(f"{MPS}/999", json=body)
    assert response.status_code == 422, response.text
    assert [e["type"] for e in response.json()["detail"]] == ["int_type"]


def test_fr5_empty_plan_runs_without_proposals_or_messages(logged_in_client: TestClient) -> None:
    for line in logged_in_client.get(MPS).json():
        assert logged_in_client.delete(f"{MPS}/{line['id']}").status_code == 204
    response = logged_in_client.post(RUNS)
    assert response.status_code == 201, response.text
    result = response.json()["result"]
    assert result["exceptions"] == []
    assert all(item["planned_orders"] == [] for item in result["items"].values())


def test_fr5_scenario_b_through_api(logged_in_client: TestClient, expected: dict[str, Any]) -> None:
    """Scenario B: fra seedet A flyttes byggenr. 2 til uke 14 med ``PUT``, og kjøringen er B."""
    line = _line_for_hull(logged_in_client, 2)
    body = {"item": "RBE-000", "week": 14, "quantity": 1, "hull_no": 2}
    assert logged_in_client.put(f"{MPS}/{line['id']}", json=body).status_code == 200
    response = logged_in_client.post(RUNS)
    assert response.status_code == 201, response.text
    result = response.json()["result"]
    assert set(result["items"]) == set(expected["B"]["items"])
    assert fasit_deviations(result, expected["B"]) == []
    assert exception_counter(result["exceptions"]) == exception_counter(expected["B"]["exceptions"])


def test_fr5_scenario_d_through_api(logged_in_client: TestClient, expected: dict[str, Any]) -> None:
    """Scenario D (tiltak 20, R11): fra seedet A flyttes byggenr. 1 til uke 4 med ``PUT``, og
    kjøringen er D, med forfalte produksjonsordrer (FR-12). Før ble D bare lagt rett i
    databasen, utenom valideringen i API-et."""
    line = _line_for_hull(logged_in_client, 1)
    body = {"item": "RBE-000", "week": 4, "quantity": 1, "hull_no": 1}
    assert logged_in_client.put(f"{MPS}/{line['id']}", json=body).status_code == 200
    response = logged_in_client.post(RUNS)
    assert response.status_code == 201, response.text
    result = response.json()["result"]
    assert set(result["items"]) == set(expected["D"]["items"])
    assert fasit_deviations(result, expected["D"]) == []
    assert exception_counter(result["exceptions"]) == exception_counter(expected["D"]["exceptions"])
