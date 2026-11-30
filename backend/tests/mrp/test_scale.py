"""Skalatest med generert BOM (NFR-3, SM-C2, FR-9–FR-14): 500 varer på 10 nivåer.

Generatoren i ``scale_generator.py`` lager en struktur som ikke er laget for hånd. Testene
sjekker strukturen, LLC mot en uavhengig beregning og mot nivået generatoren bygde, massebalansen
og dekningen, startlager og åpne ordre mot inndataene (også flere åpne ordre i samme uke), at
ingen behov går tapt (R11 i flere ledd), tidsforskyvningen mot inndataene, meldingene E1 og E2 og
determinismen. Sjekkene i ``checks.py`` regner det forventede ut fra inndataene der det går, så en
kjerne som er konsekvent feil, ikke består. Resultatet beregnes én gang per seed. Test-id-en
oppgir kravet, og ``seed`` er parameteren.
"""

import random
from collections import Counter
from collections.abc import Callable
from functools import cache
from typing import Any, NamedTuple

import pytest

from rbe.mrp import MrpInput, low_level_codes, result_to_dict, run_mrp
from tests.mrp.checks import (
    input_echo_deviations,
    lost_requirement_deviations,
    mass_balance_deviations,
    shortfall_deviations,
    timing_deviations,
)
from tests.mrp.scale_generator import (
    ITEM_COUNT,
    LEVELS,
    SEED,
    ScaleInput,
    generate_scale_input,
)
from tests.mrp.support import reversed_input, shuffled_input


class Scale(NamedTuple):
    """Inndataene, nivåene fra generatoren og kjernens resultat som dict."""

    data: MrpInput
    levels: dict[str, int]
    result: dict[str, Any]


ScaleFor = Callable[[int], Scale]


@pytest.fixture(scope="module")
def scale_for() -> ScaleFor:
    """Generert inndata og resultat per seed, beregnet én gang per modul."""

    @cache
    def compute(seed: int) -> Scale:
        generated = generate_scale_input(seed)
        result = result_to_dict(run_mrp(generated.data))
        return Scale(generated.data, generated.levels, result)

    return compute


def _seed(krav: str) -> pytest.MarkDecorator:
    """Parametriser ``seed`` med ``SEED`` og kravet som test-id."""
    return pytest.mark.parametrize("seed", [SEED], ids=[krav])


def _parents(data: MrpInput) -> dict[str, set[str]]:
    parents: dict[str, set[str]] = {item.id: set() for item in data.items}
    for line in data.bom:
        parents[line.child].add(line.parent)
    return parents


def _children(data: MrpInput) -> dict[str, set[str]]:
    children: dict[str, set[str]] = {item.id: set() for item in data.items}
    for line in data.bom:
        children[line.parent].add(line.child)
    return children


def _path_lengths(data: MrpInput) -> tuple[dict[str, int], dict[str, int]]:
    """Lengste og korteste vei fra en vare uten forelder, rekursivt over foreldrene.

    Samme definisjon som kjernens LLC (FR-10), men en annen beregning enn Kahn i ``llc.py``.
    Dybden er høyst 10, så rekursjonsgrensen nås ikke.
    """
    parents = _parents(data)

    @cache
    def longest(item_id: str) -> int:
        return max((longest(p) + 1 for p in parents[item_id]), default=0)

    @cache
    def shortest(item_id: str) -> int:
        return min((shortest(p) + 1 for p in parents[item_id]), default=0)

    return (
        {item_id: longest(item_id) for item_id in parents},
        {item_id: shortest(item_id) for item_id in parents},
    )


def _height(data: MrpInput) -> dict[str, int]:
    """Antall nivåer med BOM-linjer under hver vare (0 for en vare uten barn)."""
    children = _children(data)

    @cache
    def height(item_id: str) -> int:
        return max((height(c) + 1 for c in children[item_id]), default=0)

    return {item_id: height(item_id) for item_id in children}


def _e1_items(scale: Scale) -> set[str]:
    """Varer som skal ha E1: ledetid > horisont og bruttobehov > 0 (FR-13)."""
    weeks = scale.data.horizon.weeks
    items = scale.result["items"]
    return {
        item.id
        for item in scale.data.items
        if item.lead_time_weeks > weeks and sum(items[item.id]["gross_requirements"]) > 0
    }


@_seed("NFR-3-struktur")
def test_nfr3_generated_structure(seed: int, scale_for: ScaleFor) -> None:
    """Strukturen har det testene trenger, så vaktene ikke forsvinner stille med generatoren."""
    scale = scale_for(seed)
    data = scale.data
    items = scale.result["items"]
    assert len(data.items) == ITEM_COUNT
    assert len(items) == ITEM_COUNT
    assert set(scale.levels.values()) == set(range(LEVELS))

    parents = _parents(data)
    parent_levels = {
        item_id: {scale.levels[p] for p in found} for item_id, found in parents.items()
    }
    assert max(len(found) for found in parent_levels.values()) == LEVELS - 1, "felles komponent"

    longest, shortest = _path_lengths(data)
    different = [item_id for item_id in longest if longest[item_id] != shortest[item_id]]
    assert len(different) >= 100, len(different)

    rules = {item.lot_sizing.rule for item in data.items}
    assert rules == {"L4L", "FOQ"}
    assert data.scheduled_receipts
    receipts_per_week = Counter((r.item, r.week) for r in data.scheduled_receipts)
    assert max(receipts_per_week.values()) > 1, "ingen vare med flere åpne ordre i samme uke"
    assert any(item.on_hand > 0 for item in data.items)
    assert any(item.lead_time_weeks > data.horizon.weeks for item in data.items)

    with_demand = [item_id for item_id, v in items.items() if sum(v["gross_requirements"]) > 0]
    assert len(with_demand) >= 0.95 * len(items), len(with_demand)


@_seed("FR-10-llc-lengste-vei")
def test_fr10_llc_matches_independent_calculation(seed: int) -> None:
    """LLC fra kjernen = lengste vei (rekursivt) = nivået generatoren bygde, for alle varer.

    ``low_level_codes`` kalles direkte og uten ``scale_for``, så en feil i LLC gir en
    avviksliste og ikke et krasj i planleggingen. Rekursjonen fanger feil i Kahn-gjennomgangen,
    og ``levels`` fanger at begge beregningene tar feil på samme måte.
    """
    generated = generate_scale_input(seed)
    codes = low_level_codes(generated.data)
    longest, _ = _path_lengths(generated.data)
    avvik = {
        item_id: (codes.get(item_id), longest[item_id], level)
        for item_id, level in generated.levels.items()
        if not codes.get(item_id) == longest[item_id] == level
    }
    assert avvik == {}, "vare: (kjernen, rekursivt, generatoren)"


@_seed("FR-11-massebalanse")
def test_fr11_mass_balance(seed: int, scale_for: ScaleFor) -> None:
    """Massebalansen går opp, planen dekker behovet med riktig partiregel (R5–R7), og
    startlager og åpne ordre i resultatet er de samme som i inndataene (R2)."""
    scale = scale_for(seed)
    avvik = {
        "massebalanse (faktisk, forventet)": mass_balance_deviations(scale.result),
        "dekning og partiregel": shortfall_deviations(scale.data, scale.result),
        "startlager og åpne ordre": input_echo_deviations(scale.data, scale.result),
    }
    assert avvik == {
        "massebalanse (faktisk, forventet)": {},
        "dekning og partiregel": {},
        "startlager og åpne ordre": {},
    }


@_seed("FR-12-ingen-tapte-behov")
def test_fr12_no_requirements_are_lost(seed: int, scale_for: ScaleFor) -> None:
    """Ingen behov går tapt, tidsforskyvningen stemmer med inndataene, og R11 er brukt i flere
    ledd.

    Frigivelse = mottak − ledetid, arrayene stemmer med ``planned_orders``, og barnets
    bruttobehov ligger i forelderens frigivelsesuke, eller uke 1 ved R11 (R3, R8, R9, R11).
    Testen sjekker også FR-10 og FR-11, men id-en er uendret, fordi FR-12 er hovedsaken her. Det
    finnes E2 på varer med BOM-linjer under seg på minst to nivåer, og varene med E2 og barn står
    på minst to ulike nivåer, så forfalte forslag gir behov nedover i flere ledd.
    """
    scale = scale_for(seed)
    avvik = {
        "tapte behov (faktisk, forventet)": lost_requirement_deviations(scale.data, scale.result),
        "tidsforskyvning": timing_deviations(scale.data, scale.result),
    }
    assert avvik == {"tapte behov (faktisk, forventet)": {}, "tidsforskyvning": {}}

    height = _height(scale.data)
    e2_items = {e["item"] for e in scale.result["exceptions"] if e["type"] == "PAST_DUE_RELEASE"}
    deep = sorted(item_id for item_id in e2_items if height[item_id] >= 2)
    assert deep, "ingen E2 på varer med barn på minst to nivåer"
    e2_parent_levels = {scale.levels[item_id] for item_id in e2_items if height[item_id] >= 1}
    assert len(e2_parent_levels) >= 2, e2_parent_levels


@_seed("FR-13-FR-14-meldinger")
def test_fr13_fr14_exceptions(seed: int, scale_for: ScaleFor) -> None:
    """Én E1 per vare med ledetid > horisont og behov, og feltene i hver E2 stemmer."""
    scale = scale_for(seed)
    exceptions = scale.result["exceptions"]
    e1 = [e["item"] for e in exceptions if e["type"] == "LEAD_TIME_EXCEEDS_HORIZON"]
    expected_e1 = _e1_items(scale)
    assert expected_e1, "ingen varer med ledetid > horisont og behov"
    assert len(e1) == len(expected_e1)
    assert set(e1) == expected_e1

    e2 = [e for e in exceptions if e["type"] == "PAST_DUE_RELEASE"]
    assert e2
    avvik = [
        e
        for e in e2
        if e["earliest_receipt_week"] - e["receipt_week"] != e["weeks_past_due"]
        or e["release_week"] != 1 - e["weeks_past_due"]
    ]
    assert avvik == []

    # Fullstendighet: én E2 per forfalt forslag, og tidligste mottak fra inndataene.
    first_week = scale.data.horizon.first_week
    actual_e2 = Counter(
        (e["item"], e["receipt_week"], e["release_week"], e["quantity"]) for e in e2
    )
    expected_e2 = Counter(
        (item_id, order["receipt_week"], order["release_week"], order["quantity"])
        for item_id, values in scale.result["items"].items()
        for order in values["planned_orders"]
        if order["release_week"] < first_week
    )
    assert actual_e2 == expected_e2
    lead_times = {item.id: item.lead_time_weeks for item in scale.data.items}
    wrong_earliest = [
        e for e in e2 if e["earliest_receipt_week"] != first_week + lead_times[e["item"]]
    ]
    assert wrong_earliest == []


@_seed("FR-9-determinisme")
def test_fr9_deterministic(seed: int, scale_for: ScaleFor) -> None:
    """Generatoren gir like inndata uansett global ``random``, og kjernen gir likt resultat to
    ganger, med inndataene i omvendt rekkefølge og stokket med ``random.Random(seed)``."""
    state = random.getstate()
    try:
        random.seed(1)
        first: ScaleInput = generate_scale_input(seed)
        random.seed(2)
        second = generate_scale_input(seed)
    finally:
        random.setstate(state)
    assert first == second

    result = run_mrp(first.data)
    assert run_mrp(first.data) == result
    assert run_mrp(reversed_input(first.data)) == result
    assert run_mrp(shuffled_input(first.data, random.Random(seed))) == result
    assert result_to_dict(result) == scale_for(seed).result
