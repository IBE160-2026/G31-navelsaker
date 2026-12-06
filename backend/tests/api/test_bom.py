"""FR-4 og AD-7: ``GET /api/bom`` gir BOM-linjene og varene med LLC fra ``rbe.mrp``.

LLC sammenlignes med ``low_level_code`` i ``expected.json`` direkte (scenario A). Horisonten kan
ikke endres gjennom API-et, så den skrives rett i databasen for å gjøre planleggingen ugyldig.
"""

import json
from pathlib import Path
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import text

BOM = "/api/bom"


def _bom(client: TestClient) -> dict[str, Any]:
    response = client.get(BOM)
    assert response.status_code == 200, response.text
    return response.json()


def test_fr4_scenario_a_gives_all_lines_and_llc_from_fasit(
    logged_in_client: TestClient, input_path: Path, expected: dict[str, Any]
) -> None:
    """Alle 12 BOM-linjene fra ``input.json``, og LLC per vare lik fasiten for scenario A."""
    bom = _bom(logged_in_client)
    fixture = json.loads(input_path.read_text(encoding="utf-8"))
    assert sorted((line["parent"], line["child"], line["qty_per"]) for line in bom["lines"]) == (
        sorted((line["parent"], line["child"], line["qty_per"]) for line in fixture["bom"])
    )
    assert len(bom["lines"]) == 12
    fasit = expected["A"]["items"]
    assert {item["id"]: item["low_level_code"] for item in bom["items"]} == {
        item_id: values["low_level_code"] for item_id, values in fasit.items()
    }
    by_id = {item["id"]: item for item in bom["items"]}
    for item in fixture["items"]:
        shown = by_id[item["id"]]
        assert (shown["name"], shown["source"], shown["lead_time_weeks"]) == (
            item["name"],
            item["source"],
            item["lead_time_weeks"],
        )


def test_fr4_items_and_lines_are_sorted_by_item_id(logged_in_client: TestClient) -> None:
    """Vedtak 3: varene på varenummer og linjene på forelder og barn, så frontend kan beholde
    rekkefølgen (DEK-300, MAS-200, SKR-100 under RBE-000, og PLT-900 før STY-310)."""
    bom = _bom(logged_in_client)
    ids = [item["id"] for item in bom["items"]]
    assert ids == sorted(ids)
    pairs = [(line["parent"], line["child"]) for line in bom["lines"]]
    assert pairs == sorted(pairs)
    assert [child for parent, child in pairs if parent == "RBE-000"] == [
        "DEK-300",
        "MAS-200",
        "SKR-100",
    ]
    assert [child for parent, child in pairs if parent == "DEK-300"] == ["PLT-900", "STY-310"]


def test_fr4_keys_match_contract(logged_in_client: TestClient, fixture_dir: Path) -> None:
    """Vedtak 5: nøklene i svaret er de samme som i ``testdata/bom-keys.json``, som
    frontendtesten også sjekker mot."""
    contract = json.loads((fixture_dir.parent / "bom-keys.json").read_text(encoding="utf-8"))
    bom = _bom(logged_in_client)
    assert sorted(bom) == contract["bom"]
    assert bom["items"] and bom["lines"]
    assert all(sorted(item) == contract["item"] for item in bom["items"])
    assert all(sorted(line) == contract["line"] for line in bom["lines"])


def test_fr4_llc_is_shown_when_planning_is_invalid(logged_in_client: TestClient) -> None:
    """Tiltak 12 fra epic 2 (R6): med horisont 4 er MPS-linjene utenfor horisonten, så en
    kjøring avvises, men BOM-treet får de samme lavnivåkodene."""
    before = _bom(logged_in_client)
    with logged_in_client.app.state.engine.begin() as connection:
        connection.execute(text("UPDATE planning_settings SET horizon_weeks = 4"))
    run = logged_in_client.post("/api/mrp-runs")
    assert run.status_code == 422, run.text
    assert "utenfor horisonten" in run.json()["detail"]
    assert _bom(logged_in_client) == before


def test_fr4_requires_login(client: TestClient) -> None:
    assert client.get(BOM).status_code == 401
