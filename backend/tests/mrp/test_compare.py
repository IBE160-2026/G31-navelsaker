"""FR-17: endringene mellom to kjøringer (AD-6), med ``compare_runs``.

Kjøringene bygges fra fasiten med ``fasit_run`` (fasitfeltene fra ``expected.json``,
varefeltene fra ``input.json``), uten ``run_mrp``. De forventede forslagene og
meldingene leses fra ``expected.json``, ikke fra en kopi (SM-C2).
"""

import json
from collections import Counter
from pathlib import Path
from typing import Any

import pytest

from rbe.fixture import load_input
from rbe.mrp import (
    LeadTimeExceedsHorizon,
    PastDueRelease,
    compare_runs,
    result_to_dict,
    run_mrp,
)
from rbe.mrp.run import WEEK_FIELDS
from tests.mrp.support import EXAMPLE_PAIRS, change_examples, fasit_run

E1 = LeadTimeExceedsHorizon.type
E2 = PastDueRelease.type


def _order_keys(orders: list[dict[str, Any]]) -> Counter[tuple[str, int, int, int]]:
    return Counter((o["item"], o["quantity"], o["receipt_week"], o["release_week"]) for o in orders)


def _fasit_orders(expected: dict[str, Any], scenario: str) -> Counter[tuple[str, int, int, int]]:
    return Counter(
        (item_id, o["quantity"], o["receipt_week"], o["release_week"])
        for item_id, item in expected[scenario]["items"].items()
        for o in item["planned_orders"]
    )


def _fasit_exception(expected: dict[str, Any], scenario: str, kind: str, item: str) -> dict:
    (match,) = [
        e for e in expected[scenario]["exceptions"] if e["type"] == kind and e["item"] == item
    ]
    return match


def _cell(cells: list[dict[str, Any]], item: str, field: str, week: int) -> dict[str, Any]:
    (match,) = [c for c in cells if (c["item"], c["field"], c["week"]) == (item, field, week)]
    return match


@pytest.mark.parametrize(
    ("previous", "latest", "added", "removed"),
    [
        pytest.param("A", "B", 11, 11, id="A-B-FR-17-forslag"),
        pytest.param("A", "C", 1, 0, id="A-C-FR-17-forslag"),
        pytest.param("A", "E", 6, 4, id="A-E-FR-17-forslag"),
    ],
)
def test_orders_match_fasit_difference(
    expected: dict[str, Any],
    input_path: Path,
    previous: str,
    latest: str,
    added: int,
    removed: int,
) -> None:
    changes = compare_runs(
        fasit_run(expected, input_path, previous), fasit_run(expected, input_path, latest)
    )["planned_orders"]
    before = _fasit_orders(expected, previous)
    after = _fasit_orders(expected, latest)
    assert _order_keys(changes["added"]) == after - before
    assert _order_keys(changes["removed"]) == before - after
    assert (len(changes["added"]), len(changes["removed"])) == (added, removed)
    for orders in changes.values():
        assert orders == sorted(orders, key=lambda o: (o["item"], o["receipt_week"]))
        assert all(set(o) == {"item", "quantity", "receipt_week", "release_week"} for o in orders)


@pytest.mark.parametrize("pair", [pytest.param(("A", "B"), id="A-B-FR-17")])
def test_a_to_b(expected: dict[str, Any], input_path: Path, pair: tuple[str, str]) -> None:
    changes = compare_runs(*(fasit_run(expected, input_path, s) for s in pair))
    exceptions = changes["exceptions"]
    assert exceptions["added"] == []
    assert exceptions["resolved"] == []
    assert exceptions["paired"] == [
        {
            "before": _fasit_exception(expected, "A", E2, "MOT-210"),
            "after": _fasit_exception(expected, "B", E2, "MOT-210"),
            "direction": "worsened",
        }
    ]
    assert exceptions["paired"][0]["before"]["weeks_past_due"] == 9
    assert exceptions["paired"][0]["after"]["weeks_past_due"] == 11
    cells = changes["cells"]
    assert len(cells) == 96
    assert all(c["week"] >= 1 for c in cells)  # vedtak 3: MOT-210 u−8 → u−10, samme sum
    assert cells == sorted(
        cells, key=lambda c: (c["item"], WEEK_FIELDS.index(c["field"]), c["week"])
    )


@pytest.mark.parametrize("pair", [pytest.param(("A", "C"), id="A-C-FR-17")])
def test_a_to_c(expected: dict[str, Any], input_path: Path, pair: tuple[str, str]) -> None:
    changes = compare_runs(*(fasit_run(expected, input_path, s) for s in pair))
    assert changes["planned_orders"]["added"] == [
        {"item": "GIR-220", "quantity": 1, "receipt_week": 8, "release_week": 0}
    ]
    assert changes["exceptions"] == {
        "added": [_fasit_exception(expected, "C", E2, "GIR-220")],
        "resolved": [],
        "paired": [],
    }
    cells = changes["cells"]
    assert len(cells) == 11
    assert {c["item"] for c in cells} == {"GIR-220"}
    assert _cell(cells, "GIR-220", "projected_on_hand", 0) == {
        "item": "GIR-220",
        "field": "projected_on_hand",
        "week": 0,
        "before": 1,
        "after": 0,
    }
    assert _cell(cells, "GIR-220", "planned_order_releases", 0)["before"] == 0
    assert _cell(cells, "GIR-220", "planned_order_releases", 0)["after"] == 1
    before = expected["A"]["items"]["GIR-220"]["projected_on_hand"]
    after = expected["C"]["items"]["GIR-220"]["projected_on_hand"]
    week = next(i for i, (b, a) in enumerate(zip(before, after, strict=True)) if b != a) + 1
    cell = _cell(cells, "GIR-220", "projected_on_hand", week)
    assert (cell["before"], cell["after"]) == (before[week - 1], after[week - 1])


@pytest.mark.parametrize("pair", [pytest.param(("A", "E"), id="A-E-FR-17")])
def test_a_to_e(expected: dict[str, Any], input_path: Path, pair: tuple[str, str]) -> None:
    changes = compare_runs(*(fasit_run(expected, input_path, s) for s in pair))
    orders = changes["planned_orders"]["added"] + changes["planned_orders"]["removed"]
    items = {"SEK-110", "PLT-900", "PRF-910"}
    assert {o["item"] for o in orders} == items
    assert not [o for o in orders if o["item"] == "PLT-900" and o["receipt_week"] == 9]
    assert changes["exceptions"] == {"added": [], "resolved": [], "paired": []}
    cells = changes["cells"]
    assert len(cells) == 44
    assert {c["item"] for c in cells} == items
    checked = [c for c in cells if c["week"] >= 1][:3]
    assert len(checked) == 3
    for cell in checked:
        index = cell["week"] - 1
        field = cell["field"]
        assert cell["before"] == expected["A"]["items"][cell["item"]][field][index]
        assert cell["after"] == expected["E"]["items"][cell["item"]][field][index]


@pytest.mark.parametrize("pair", [pytest.param(("B", "A"), id="B-A-bygget-FR-17")])
def test_built_pairing(expected: dict[str, Any], input_path: Path, pair: tuple[str, str]) -> None:
    previous, latest = (fasit_run(expected, input_path, s) for s in pair)
    vin_before = _fasit_exception(expected, "B", E2, "VIN-920")
    assert (vin_before["receipt_week"], vin_before["quantity"]) == (6, 1)
    vin_later = vin_before | {"receipt_week": 10}
    previous["exceptions"].append(vin_later)
    vin_after = vin_before | {"quantity": 2}
    e1_after = _fasit_exception(expected, "A", E1, "MOT-210") | {"lead_time_weeks": 22}
    latest["exceptions"] = [
        e1_after if e["type"] == E1 else vin_after if e["item"] == "VIN-920" else e
        for e in latest["exceptions"]
    ]

    exceptions = compare_runs(previous, latest)["exceptions"]

    assert exceptions["added"] == []
    assert exceptions["resolved"] == [vin_later]
    assert exceptions["paired"] == [
        {
            "before": _fasit_exception(expected, "B", E1, "MOT-210"),
            "after": e1_after,
            "direction": "changed",
        },
        {
            "before": _fasit_exception(expected, "B", E2, "MOT-210"),
            "after": _fasit_exception(expected, "A", E2, "MOT-210"),
            "direction": "improved",
        },
        {"before": vin_before, "after": vin_after, "direction": "changed"},
    ]
    assert exceptions["paired"][0]["before"]["lead_time_weeks"] == 20


EMPTY = {
    "planned_orders": {"added": [], "removed": []},
    "exceptions": {"added": [], "resolved": [], "paired": []},
    "cells": [],
}


@pytest.mark.parametrize("scenario", [pytest.param("A", id="A-A-FR-17-like")])
def test_identical_runs(expected: dict[str, Any], input_path: Path, scenario: str) -> None:
    run = fasit_run(expected, input_path, scenario)
    assert compare_runs(run, fasit_run(expected, input_path, scenario)) == EMPTY


@pytest.mark.parametrize("scenario", [pytest.param("A", id="A-FR-17-forste-kjoring")])
def test_first_run(expected: dict[str, Any], input_path: Path, scenario: str) -> None:
    assert compare_runs(None, fasit_run(expected, input_path, scenario)) == EMPTY


@pytest.mark.parametrize("scenario", [pytest.param("A", id="A-FR-17-ulik-horisont")])
def test_different_horizon(expected: dict[str, Any], input_path: Path, scenario: str) -> None:
    previous = fasit_run(expected, input_path, scenario)
    latest = fasit_run(expected, input_path, scenario)
    item = latest["items"]["GIR-220"]
    assert len(item["gross_requirements"]) == 16
    item["gross_requirements"].append(0)
    with pytest.raises(ValueError, match="GIR-220"):
        compare_runs(previous, latest)


def _exception_order(exception: dict[str, Any]) -> tuple[str, str, int]:
    return (exception["type"], exception["item"], exception.get("receipt_week", 0))


@pytest.mark.parametrize(
    "pair",
    [
        pytest.param(("A", "D"), id="A-D-FR-17-rekkefolge"),
        pytest.param(("D", "A"), id="D-A-FR-17-rekkefolge"),
    ],
)
def test_exception_order(expected: dict[str, Any], input_path: Path, pair: tuple[str, str]) -> None:
    exceptions = compare_runs(*(fasit_run(expected, input_path, s) for s in pair))["exceptions"]
    listed = exceptions["added"] if pair == ("A", "D") else exceptions["resolved"]
    assert len(listed) > 1
    for kind in ("added", "resolved"):
        assert exceptions[kind] == sorted(exceptions[kind], key=_exception_order)


@pytest.mark.parametrize("scenario", [pytest.param("A", id="A-FR-17-vedtak-9-like-tas-ut")])
def test_equal_exceptions_removed_before_pairing(
    expected: dict[str, Any], input_path: Path, scenario: str
) -> None:
    previous = fasit_run(expected, input_path, scenario)
    latest = fasit_run(expected, input_path, scenario)
    u6 = _fasit_exception(expected, scenario, E2, "VIN-920")
    assert u6["receipt_week"] == 6
    u10 = u6 | {"receipt_week": 10}
    previous["exceptions"].append(u10)
    latest["exceptions"] = [u10 if e == u6 else e for e in latest["exceptions"]]

    exceptions = compare_runs(previous, latest)["exceptions"]

    assert exceptions == {"added": [], "resolved": [u6], "paired": []}


@pytest.mark.parametrize("scenario", [pytest.param("A", id="A-FR-17-vare-i-en-kjoring")])
def test_item_in_one_run(expected: dict[str, Any], input_path: Path, scenario: str) -> None:
    previous = fasit_run(expected, input_path, scenario)
    latest = fasit_run(expected, input_path, scenario)
    removed_item = latest["items"].pop("VIN-920")
    latest["exceptions"] = [e for e in latest["exceptions"] if e["item"] != "VIN-920"]
    assert removed_item["planned_orders"]

    changes = compare_runs(previous, latest)

    assert changes["cells"] == []
    assert changes["planned_orders"]["added"] == []
    assert changes["planned_orders"]["removed"] == [
        {"item": "VIN-920"} | order for order in removed_item["planned_orders"]
    ]
    assert changes["exceptions"] == {
        "added": [],
        "resolved": [e for e in previous["exceptions"] if e["item"] == "VIN-920"],
        "paired": [],
    }


@pytest.mark.parametrize("scenario", [pytest.param("A", id="A-FR-17-fasit-run-form")])
def test_fasit_run_matches_core_result(
    expected: dict[str, Any], input_path: Path, scenario: str
) -> None:
    core = result_to_dict(run_mrp(load_input(input_path, scenario)))
    for item in core["items"].values():
        del item["past_due_requirements"]
    assert fasit_run(expected, input_path, scenario) == core


@pytest.fixture(scope="module")
def change_examples_file(input_path: Path) -> dict[str, Any]:
    """``testdata/mrp-run-changes-examples.json``, som frontendtestene leser."""
    path = input_path.parent.parent / "mrp-run-changes-examples.json"
    return json.loads(path.read_text(encoding="utf-8"))


def test_change_examples_file_matches_generator(
    change_examples_file: dict[str, Any], expected: dict[str, Any], input_path: Path
) -> None:
    """Hele fila, også beskrivelsen og overgangene, er det ``write_change_examples`` skriver.
    Feiler testen, kjøres ``uv run python -m tests.mrp.write_change_examples`` (story 5.2)."""
    assert change_examples_file == change_examples(expected, input_path)


@pytest.mark.parametrize("pair", EXAMPLE_PAIRS, ids=[f"{p}-FR-17-eksempler" for p in EXAMPLE_PAIRS])
def test_change_examples_match_compare_runs(
    pair: str, change_examples_file: dict[str, Any], expected: dict[str, Any], input_path: Path
) -> None:
    """Eksemplene som frontend leser, er ``compare_runs`` på kjøringene bygget fra fasiten, så
    frontendtestene bruker ekte svar og ikke en kopi av regelen (story 5.2)."""
    previous, latest = (fasit_run(expected, input_path, scenario) for scenario in pair.split("-"))
    assert change_examples_file["examples"][pair] == compare_runs(previous, latest)
