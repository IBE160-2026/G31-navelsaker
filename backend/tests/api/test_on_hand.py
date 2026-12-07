"""FR-6: varene og lagerbeholdningen gjennom API-et (AD-7).

Radene i matrisen uten 422. Valideringen står i ``test_validation.py``. Scenario C går
gjennom ``PATCH`` og sammenlignes med ``expected.json`` direkte.
"""

import json
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient

from tests.api.support import fasit_deviations
from tests.mrp.support import exception_counter

ITEMS = "/api/items"
RUNS = "/api/mrp-runs"


def _on_hand(client: TestClient, item_id: str) -> int:
    (item,) = [item for item in client.get(ITEMS).json() if item["id"] == item_id]
    return item["on_hand"]


def test_fr6_list_is_sorted_by_id(logged_in_client: TestClient) -> None:
    response = logged_in_client.get(ITEMS)
    assert response.status_code == 200
    items = response.json()
    assert [item["id"] for item in items] == sorted(item["id"] for item in items)
    assert len(items) == 11
    assert next(item for item in items if item["id"] == "PLT-900") == {
        "id": "PLT-900",
        "name": "Stålplate 8 mm, 2000x6000",
        "source": "purchase",
        "unit": "stk",
        "on_hand": 20,
        "lead_time_weeks": 3,
        "lot_rule": "FOQ",
        "lot_quantity": 25,
        "level_zero": False,
    }


def test_fr5_level_zero_marks_only_the_vessel(logged_in_client: TestClient) -> None:
    """Story 4.2, vedtak 1: ``level_zero`` er sann bare for varen hovedplanen kan gjelde."""
    items = logged_in_client.get(ITEMS).json()
    assert [item["id"] for item in items if item["level_zero"]] == ["RBE-000"]
    vessel = logged_in_client.patch(f"{ITEMS}/RBE-000", json={"on_hand": 0}).json()
    assert vessel["level_zero"] is True


def test_fr6_keys_match_contract(logged_in_client: TestClient, fixture_dir: Path) -> None:
    """Story 4.5, vedtak 5: nøklene per vare i ``GET`` og ``PATCH`` er de samme som i
    ``testdata/items-keys.json``, som frontendtesten også sjekker mot."""
    contract = json.loads((fixture_dir.parent / "items-keys.json").read_text(encoding="utf-8"))
    items = logged_in_client.get(ITEMS).json()
    assert items and all(sorted(item) == contract["item"] for item in items)
    patched = logged_in_client.patch(f"{ITEMS}/GIR-220", json={"on_hand": 2}).json()
    assert sorted(patched) == contract["item"]


def test_fr6_patch_on_hand_to_zero(logged_in_client: TestClient) -> None:
    response = logged_in_client.patch(f"{ITEMS}/PLT-900", json={"on_hand": 0})
    assert response.status_code == 200, response.text
    assert response.json() == {
        "id": "PLT-900",
        "name": "Stålplate 8 mm, 2000x6000",
        "source": "purchase",
        "unit": "stk",
        "on_hand": 0,
        "lead_time_weeks": 3,
        "lot_rule": "FOQ",
        "lot_quantity": 25,
        "level_zero": False,
    }
    assert _on_hand(logged_in_client, "PLT-900") == 0


def test_fr6_unknown_item_gives_404(logged_in_client: TestClient) -> None:
    response = logged_in_client.patch(f"{ITEMS}/XYZ", json={"on_hand": 1})
    assert response.status_code == 404
    assert response.json() == {"detail": "Fant ikke varen XYZ."}


def test_fr6_unknown_item_gives_404_before_bounds(logged_in_client: TestClient) -> None:
    """404 kommer før lag 2, så negativt lager gir ikke 422 for en vare som ikke finnes."""
    response = logged_in_client.patch(f"{ITEMS}/XYZ", json={"on_hand": -1})
    assert response.status_code == 404
    assert response.json() == {"detail": "Fant ikke varen XYZ."}


def test_fr6_scenario_c_through_api(logged_in_client: TestClient, expected: dict[str, Any]) -> None:
    """Scenario C: fra seedet A settes lageret for GIR-220 til 0 med ``PATCH``, og kjøringen
    er C."""
    assert logged_in_client.patch(f"{ITEMS}/GIR-220", json={"on_hand": 0}).status_code == 200
    response = logged_in_client.post(RUNS)
    assert response.status_code == 201, response.text
    result = response.json()["result"]
    assert set(result["items"]) == set(expected["C"]["items"])
    assert fasit_deviations(result, expected["C"]) == []
    assert exception_counter(result["exceptions"]) == exception_counter(expected["C"]["exceptions"])
