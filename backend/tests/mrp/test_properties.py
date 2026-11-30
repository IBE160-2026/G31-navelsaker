"""Egenskapstester for kjernen (FR-9, FR-11, FR-12, FR-14, SM-C2): massebalanse, dekning og
inndata, ingen tapte behov, tidsforskyvning, feltene i forfalte meldinger, determinisme og
horisont. Sjekkene ligger i ``checks.py`` og kjøres også i skalatesten.

Massebalansen går nesten opp per definisjon når BL regnes med R7, men den fanger tapte eller
doble mengder mellom arrayene. «Ingen behov går tapt» (FR-12) fanger behov som forsvinner mellom
forelder og barn, f.eks. fra forfalte forslag uten R11. SM-C2 bæres ellers av enhetstestene i
``test_plan.py``.
"""

from dataclasses import replace
from pathlib import Path
from typing import Any

import pytest

from rbe.fixture import load_input
from rbe.mrp import Horizon, result_to_dict, run_mrp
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
    assert avvik == {"dekning og partiregel": {}, "startlager og åpne ordre": {}}


@pytest.mark.parametrize(
    "scenario", SCENARIOS, ids=[f"{s}-FR-12-tidsforskyvning" for s in SCENARIOS]
)
def test_fr12_timing_matches_input(scenario: str, input_path: Path, result_for: ResultFor) -> None:
    """Frigivelse = mottak − ledetid, arrayene stemmer med ``planned_orders``, og barnets
    bruttobehov ligger i forelderens frigivelsesuke, eller uke 1 ved R11 (R3, R8, R9, R11)."""
    data = load_input(input_path, scenario)
    avvik = timing_deviations(data, result_for(scenario))
    assert avvik == {}, "vare: [avvik]"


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
