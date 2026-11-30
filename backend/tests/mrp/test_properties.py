"""Egenskapstester for kjernen (FR-9, FR-11, FR-12, FR-14, SM-C2): massebalanse, dekning og
inndata, ingen tapte behov, tidsforskyvning, feltene i forfalte meldinger, determinisme og
horisont. Sjekkene ligger i ``checks.py`` og kjøres også i skalatesten.

Massebalansen går nesten opp per definisjon når BL regnes med R7, men den fanger tapte eller
doble mengder mellom arrayene. «Ingen behov går tapt» (FR-12) fanger behov som forsvinner mellom
forelder og barn, f.eks. fra forfalte forslag uten R11. SM-C2 bæres ellers av enhetstestene i
``test_plan.py``.
"""

import copy
from collections.abc import Callable
from dataclasses import replace
from pathlib import Path
from typing import Any

import pytest

from rbe.fixture import load_input
from rbe.mrp import Horizon, MrpInput, result_to_dict, run_mrp
from rbe.mrp.run import WEEK_FIELDS
from tests.mrp.checks import (
    input_echo_deviations,
    lost_requirement_deviations,
    mass_balance_deviations,
    shortfall_deviations,
    timing_deviations,
)
from tests.mrp.support import SCENARIOS, ResultFor, reversed_input


@pytest.mark.parametrize("scenario", SCENARIOS, ids=[f"{s}-FR-11-massebalanse" for s in SCENARIOS])
def test_fr11_mass_balance_per_item(scenario: str, result_for: ResultFor) -> None:
    """Gjelder hver vare for seg og er uavhengig av R11.

    Tapte behov mellom forelder og barn fanges ikke her, men av
    ``test_fr12_no_requirements_are_lost`` (FR-12).
    """
    avvik = mass_balance_deviations(result_for(scenario))
    assert avvik == {}, "vare: (faktisk, forventet)"


@pytest.mark.parametrize(
    "scenario", SCENARIOS, ids=[f"{s}-FR-12-ingen-tapte-behov" for s in SCENARIOS]
)
def test_fr12_no_requirements_are_lost(
    scenario: str, input_path: Path, result_for: ResultFor
) -> None:
    """For hver vare: sum BB = sum MPS + Σ forelderens forslag × mengde per (R3, R11).

    Sjekkes per vare, ikke per BOM-linje, fordi en vare med flere foreldre har ett samlet
    bruttobehov. MPS og BOM leses fra inndataene, forslagene fra resultatet, så testen er
    uavhengig av ``planned_order_releases`` (R9).
    """
    data = load_input(input_path, scenario)
    avvik = lost_requirement_deviations(data, result_for(scenario))
    assert avvik == {}, "vare: (faktisk, forventet)"


@pytest.mark.parametrize(
    "scenario", SCENARIOS, ids=[f"{s}-FR-11-dekning-og-inndata" for s in SCENARIOS]
)
def test_fr11_coverage_and_input_echo(
    scenario: str, input_path: Path, result_for: ResultFor
) -> None:
    """Planen dekker behovet med riktig partiregel (R5–R7), og startlager og åpne ordre i
    resultatet er de samme som i inndataene (R2)."""
    data = load_input(input_path, scenario)
    result = result_for(scenario)
    avvik = {
        "dekning og partiregel": shortfall_deviations(data, result),
        "startlager og åpne ordre": input_echo_deviations(data, result),
    }
    assert avvik == {"dekning og partiregel": {}, "startlager og åpne ordre": {}}, "vare: [avvik]"


@pytest.mark.parametrize(
    "scenario", SCENARIOS, ids=[f"{s}-FR-10-FR-11-FR-12-tidsforskyvning" for s in SCENARIOS]
)
def test_fr10_fr11_fr12_timing_matches_input(
    scenario: str, input_path: Path, result_for: ResultFor
) -> None:
    """Frigivelse = mottak − ledetid, arrayene stemmer med ``planned_orders``, og barnets
    bruttobehov ligger i forelderens frigivelsesuke (FR-10), med ledetidsoffset og arrays fra
    FR-11, eller i uke 1 ved R11 (FR-12). Konvensjonene R3, R8, R9 og R11."""
    data = load_input(input_path, scenario)
    avvik = timing_deviations(data, result_for(scenario))
    assert avvik == {}, "vare: [avvik]"


def _shift_one_week(values: list[int], week: int) -> None:
    """Flytt mengden i indeks ``week`` til uka etter, eller uka før i siste uke (summen bevart)."""
    target = week + 1 if week + 1 < len(values) else week - 1
    values[target] += values[week]
    values[week] = 0


def _damage(kind: str, data: MrpInput, result: dict[str, Any]) -> str:
    """Skad en dyp kopi av resultatet for A og gi varen som er skadet."""
    items = result["items"]
    if kind == "startlager":
        item_id = data.items[0].id
        items[item_id]["on_hand"] += 1
    elif kind == "aapen-ordre":
        receipt = data.scheduled_receipts[0]
        item_id = receipt.item
        items[item_id]["scheduled_receipts"][receipt.week - 1] -= receipt.quantity
    elif kind == "frigivelse":
        item_id = next(i for i, v in items.items() if v["planned_orders"])
        items[item_id]["planned_orders"][0]["release_week"] += 1
    elif kind == "bruttobehov-barn":
        children = {line.child for line in data.bom}
        item_id = next(i for i in sorted(children) if any(items[i]["gross_requirements"]))
        gross = items[item_id]["gross_requirements"]
        _shift_one_week(gross, next(w for w, q in enumerate(gross) if q))
    else:
        item_id = next(i for i, v in items.items() if v["planned_orders"])
        order = items[item_id]["planned_orders"][0]
        _shift_one_week(items[item_id]["planned_order_receipts"], order["receipt_week"] - 1)
    return item_id


GUARDS = [
    ("startlager", input_echo_deviations, "A-FR-11-inndata-vakt-startlager"),
    ("aapen-ordre", input_echo_deviations, "A-FR-11-inndata-vakt-aapen-ordre"),
    ("frigivelse", timing_deviations, "A-FR-10-FR-11-FR-12-tidsforskyvning-vakt-frigivelse"),
    (
        "bruttobehov-barn",
        timing_deviations,
        "A-FR-10-FR-11-FR-12-tidsforskyvning-vakt-bruttobehov-barn",
    ),
    (
        "planlagt-mottak",
        timing_deviations,
        "A-FR-10-FR-11-FR-12-tidsforskyvning-vakt-planlagt-mottak",
    ),
]


@pytest.mark.parametrize(
    ("kind", "check"), [(k, c) for k, c, _ in GUARDS], ids=[i for _, _, i in GUARDS]
)
def test_checks_report_damaged_result(
    kind: str,
    check: Callable[[MrpInput, dict[str, Any]], dict[str, list[str]]],
    input_path: Path,
    result_for: ResultFor,
) -> None:
    """Sjekkene melder avvik når resultatet for A er skadet, så de ikke alltid gir ``{}``."""
    data = load_input(input_path, "A")
    result = copy.deepcopy(result_for("A"))
    item_id = _damage(kind, data, result)
    assert check(data, result).get(item_id), (kind, item_id)
    assert check(data, result_for("A")) == {}, "det cachede resultatet er endret"


@pytest.mark.parametrize(
    "scenario", SCENARIOS, ids=[f"{s}-FR-14-forfalt-forsinkelse" for s in SCENARIOS]
)
def test_fr14_past_due_fields_agree(scenario: str, result_for: ResultFor) -> None:
    """For hver E2: tidligste mottak − mottaksuke = uker forfalt, og frigivelse = 1 − uker
    forfalt."""
    e2 = [e for e in result_for(scenario)["exceptions"] if e["type"] == "PAST_DUE_RELEASE"]
    assert e2, scenario
    for e in e2:
        assert e["earliest_receipt_week"] - e["receipt_week"] == e["weeks_past_due"], e
        assert e["release_week"] == 1 - e["weeks_past_due"], e


@pytest.mark.parametrize("scenario", SCENARIOS, ids=[f"{s}-FR-9-determinisme" for s in SCENARIOS])
def test_ad3_deterministic_and_independent_of_input_order(scenario: str, input_path: Path) -> None:
    data = load_input(input_path, scenario)
    first = run_mrp(data)
    assert run_mrp(data) == first
    assert run_mrp(reversed_input(data)) == first
    assert result_to_dict(run_mrp(reversed_input(data))) == result_to_dict(first)


def test_fr9_horizon_comes_from_input(input_path: Path, expected: dict[str, Any]) -> None:
    """A med 20 uker: uke 1–16 som fasiten, uke 17–20 er 0, og BL holder siste verdi."""
    data = load_input(input_path, "A")
    result = result_to_dict(run_mrp(replace(data, horizon=Horizon(1, 20))))
    for item_id, fasit in expected["A"]["items"].items():
        values = result["items"][item_id]
        for name in WEEK_FIELDS:
            assert len(values[name]) == 20, (item_id, name)
            assert values[name][:16] == fasit[name], (item_id, name)
            tail = [fasit[name][-1]] * 4 if name == "projected_on_hand" else [0] * 4
            assert values[name][16:] == tail, (item_id, name)
        assert values["planned_orders"] == fasit["planned_orders"], item_id
