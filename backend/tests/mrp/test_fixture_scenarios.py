"""Fasittestene (NFR-3, SM-1): kjernen mot ``testdata/testfartoy-v1/expected.json``.

``conftest.py`` lager ett tilfelle per scenario (A–E) × vare × felt i ``FIELD_FR``, med id-er
som ``A-FR-10-PLT-900-low_level_code``. I scenario D får feltene fra 2.2 FR-12 (R11) i stedet,
se ``fasit_fr``. Meldingene (E1 og E2, FR-13 og FR-14) sammenlignes for seg per scenario og
type som usortert multimengde, se ``test_fasit_exceptions``.
Fixturen ``result_for`` ligger i ``tests/mrp/conftest.py``.
"""

from typing import Any

import pytest

from tests.mrp.support import SCENARIOS, ResultFor, exception_counter

FIELD_FR = {
    "low_level_code": "FR-10",
    "gross_requirements": "FR-10",
    "scheduled_receipts": "FR-11",
    "projected_on_hand": "FR-11",
    "net_requirements": "FR-11",
    "planned_order_receipts": "FR-11",
    "planned_order_releases": "FR-11",
    "planned_orders": "FR-11",
}
EXCEPTION_FR = {"LEAD_TIME_EXCEEDS_HORIZON": "FR-13", "PAST_DUE_RELEASE": "FR-14"}


def fasit_fr(scenario: str, field: str, fr: str) -> str:
    """FR-nummeret i id-en: i D viser feltene fra 2.2 R11 (FR-12). LLC beholder FR-10."""
    if scenario == "D" and field != "low_level_code":
        return "FR-12"
    return fr


def test_fasit_field(fasit_case: Any, result_for: ResultFor) -> None:
    result = result_for(fasit_case.scenario)
    assert fasit_case.item in result["items"], f"varen {fasit_case.item} mangler i resultatet"
    assert result["items"][fasit_case.item][fasit_case.field] == fasit_case.expected


@pytest.mark.parametrize("scenario", SCENARIOS, ids=[f"{s}-FR-10-varesett" for s in SCENARIOS])
def test_fr10_item_set_matches_fasit(
    scenario: str, result_for: ResultFor, expected: dict[str, Any]
) -> None:
    assert set(result_for(scenario)["items"]) == set(expected[scenario]["items"])


def test_fasit_covers_all_scenarios(expected: dict[str, Any]) -> None:
    assert tuple(sorted(expected)) == SCENARIOS


@pytest.mark.parametrize(
    ("scenario", "kind"),
    [(s, kind) for s in SCENARIOS for kind in EXCEPTION_FR],
    ids=[f"{s}-{fr}-meldinger" for s in SCENARIOS for fr in EXCEPTION_FR.values()],
)
def test_fasit_exceptions(
    scenario: str, kind: str, result_for: ResultFor, expected: dict[str, Any]
) -> None:
    """E1 (FR-13) og E2 (FR-14) som usortert multimengde, så rekkefølgen ikke teller."""
    result = result_for(scenario)["exceptions"]
    known = set(EXCEPTION_FR)
    assert {e["type"] for e in result} <= known, "ukjent meldingstype i resultatet"
    assert {e["type"] for e in expected[scenario]["exceptions"]} <= known, "ukjent type i fasiten"
    actual = exception_counter(result, kind)
    fasit = exception_counter(expected[scenario]["exceptions"], kind)
    missing = fasit - actual
    extra = actual - fasit
    assert not missing and not extra, f"mangler: {dict(missing)}, for mye: {dict(extra)}"


D_PAST_DUE = {
    "GIR-220": [{"parent": "MAS-200", "quantity": 1}],
    "MOT-210": [{"parent": "MAS-200", "quantity": 1}],
    "SEK-110": [{"parent": "SKR-100", "quantity": 4}],
    "STY-310": [{"parent": "DEK-300", "quantity": 1}],
    "PLT-900": [
        {"parent": "DEK-300", "quantity": 8},
        {"parent": "SEK-110", "quantity": 18},
        {"parent": "STY-310", "quantity": 4},
    ],
    "PRF-910": [{"parent": "SEK-110", "quantity": 30}],
    "VIN-920": [{"parent": "STY-310", "quantity": 1}],
}
"""Forfalte bidrag i uke 1 per vare i scenario D. Samme tall som ``D_PAST_DUE`` i
``frontend/src/mrp/scenarios.testdata.ts``. Varene som ikke står her, har tom liste."""


def test_fr15_d_past_due_requirements(result_for: ResultFor) -> None:
    """Vedtak 1 i story 3.4: hele lista over forfalte bidrag i uke 1 for alle varer i D.

    MOT-210 får bidraget fra MAS-200 sitt forslag med frigivelsesuke 0."""
    items = result_for("D")["items"]
    assert {item: values["past_due_requirements"] for item, values in items.items()} == {
        item: D_PAST_DUE.get(item, []) for item in items
    }
    for item, requirements in D_PAST_DUE.items():
        total = sum(r["quantity"] for r in requirements)
        assert total <= items[item]["gross_requirements"][0], item


def test_fr15_a_no_past_due_requirements(result_for: ResultFor) -> None:
    """Scenario A har ingen forfalte forslag hos noen forelder, så lista er tom for alle varer."""
    items = result_for("A")["items"]
    assert {item: values["past_due_requirements"] for item, values in items.items()} == {
        item: [] for item in items
    }
