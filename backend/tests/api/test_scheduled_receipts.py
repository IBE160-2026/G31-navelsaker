"""FR-7: liste, legge til, endre og slette åpne ordre gjennom API-et (AD-7).

Radene i matrisen uten 422. Valideringen står i ``test_validation.py``.
"""

import json
from pathlib import Path

from fastapi.testclient import TestClient

RECEIPTS = "/api/scheduled-receipts"


def test_fr7_keys_match_contract(logged_in_client: TestClient, fixture_dir: Path) -> None:
    """Tiltak 20 (R9): nøklene per åpen ordre i ``GET``, ``POST`` og ``PUT`` er de samme som i
    ``testdata/scheduled-receipts-keys.json``, som frontendtesten også sjekker mot."""
    path = fixture_dir.parent / "scheduled-receipts-keys.json"
    keys = json.loads(path.read_text(encoding="utf-8"))["scheduled_receipt"]
    receipts = logged_in_client.get(RECEIPTS).json()
    assert receipts and all(sorted(receipt) == keys for receipt in receipts)
    body = {"item": "VIN-920", "week": 9, "quantity": 2, "note": ""}
    created = logged_in_client.post(RECEIPTS, json=body)
    assert created.status_code == 201, created.text
    assert sorted(created.json()) == keys
    replaced = logged_in_client.put(
        f"{RECEIPTS}/{created.json()['id']}", json=body | {"quantity": 3}
    )
    assert replaced.status_code == 200, replaced.text
    assert sorted(replaced.json()) == keys


def test_fr7_list_is_sorted_by_week_item_and_id(logged_in_client: TestClient) -> None:
    logged_in_client.post(RECEIPTS, json={"item": "MOT-210", "week": 4, "quantity": 1})
    logged_in_client.post(RECEIPTS, json={"item": "GIR-220", "week": 4, "quantity": 1})
    response = logged_in_client.get(RECEIPTS)
    assert response.status_code == 200
    receipts = response.json()
    assert [(r["week"], r["item"]) for r in receipts] == [
        (4, "GIR-220"),
        (4, "MOT-210"),
        (4, "PRF-910"),
        (7, "MOT-210"),
    ]
    assert set(receipts[0]) == {"id", "item", "week", "quantity", "note"}


def test_fr7_create_gives_201_with_default_note(logged_in_client: TestClient) -> None:
    body = {"item": "VIN-920", "week": 9, "quantity": 2}
    response = logged_in_client.post(RECEIPTS, json=body)
    assert response.status_code == 201, response.text
    created = response.json()
    assert created == {"id": created["id"], **body, "note": ""}
    assert created in logged_in_client.get(RECEIPTS).json()


def test_fr7_create_keeps_note(logged_in_client: TestClient) -> None:
    body = {"item": "VIN-920", "week": 9, "quantity": 2, "note": "Ny"}
    response = logged_in_client.post(RECEIPTS, json=body)
    assert response.status_code == 201, response.text
    created = response.json()
    assert created["note"] == "Ny"
    assert created in logged_in_client.get(RECEIPTS).json()


def test_fr7_put_replaces_row_including_note(logged_in_client: TestClient) -> None:
    (receipt,) = [r for r in logged_in_client.get(RECEIPTS).json() if r["item"] == "MOT-210"]
    body = {"item": "MOT-210", "week": 9, "quantity": 2}
    response = logged_in_client.put(f"{RECEIPTS}/{receipt['id']}", json=body)
    assert response.status_code == 200, response.text
    assert response.json() == {"id": receipt["id"], **body, "note": ""}
    assert response.json() in logged_in_client.get(RECEIPTS).json()


def test_fr7_delete_gives_204_and_removes_row(logged_in_client: TestClient) -> None:
    (receipt,) = [r for r in logged_in_client.get(RECEIPTS).json() if r["item"] == "PRF-910"]
    response = logged_in_client.delete(f"{RECEIPTS}/{receipt['id']}")
    assert response.status_code == 204
    assert [r["item"] for r in logged_in_client.get(RECEIPTS).json()] == ["MOT-210"]


def test_fr7_unknown_id_gives_404(logged_in_client: TestClient) -> None:
    """404 kommer før lag 2, så uke 0 gir ikke 422 for en ordre som ikke finnes."""
    put = logged_in_client.put(
        f"{RECEIPTS}/999", json={"item": "MOT-210", "week": 0, "quantity": 1}
    )
    assert put.status_code == 404
    assert put.json() == {"detail": "Fant ikke den åpne ordren 999."}
    delete = logged_in_client.delete(f"{RECEIPTS}/999")
    assert delete.status_code == 404
    assert delete.json() == {"detail": "Fant ikke den åpne ordren 999."}


def test_fr7_id_over_64_bit_gives_404(logged_in_client: TestClient) -> None:
    """En id utenfor 1..2 147 483 647 gir 404, ikke ``OverflowError`` (500)."""
    big = 10**30
    body = {"item": "MOT-210", "week": 3, "quantity": 1}
    for response in (
        logged_in_client.put(f"{RECEIPTS}/{big}", json=body),
        logged_in_client.delete(f"{RECEIPTS}/{big}"),
    ):
        assert response.status_code == 404
        assert response.json() == {"detail": f"Fant ikke den åpne ordren {big}."}
