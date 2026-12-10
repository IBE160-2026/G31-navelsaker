"""Felles hjelpere for kjernetestene: scenarioene, typen til ``result_for``, inndata i ny
rekkefølge, meldinger som multimengde, kjøringer bygget fra fasiten og eksempelfila for FR-17.

Importeres som ``tests.mrp.support`` fra testmodulene, også fra ``tests/api``. Fixturer ligger
i ``conftest.py``.
"""

import copy
import random
from collections import Counter
from collections.abc import Callable
from dataclasses import replace
from pathlib import Path
from typing import Any

from rbe.fixture import load_input
from rbe.mrp import MrpInput, compare_runs

SCENARIOS = ("A", "B", "C", "D", "E")
"""Scenarioene i fasiten for testfartøyet."""

ResultFor = Callable[[str], dict[str, Any]]
"""Typen til fixturen ``result_for``: scenario → kjernens resultat som dict."""


def reversed_input(data: MrpInput) -> MrpInput:
    """Kopi med varer, BOM, MPS og åpne ordre i omvendt rekkefølge."""
    return replace(
        data,
        items=data.items[::-1],
        bom=data.bom[::-1],
        mps=data.mps[::-1],
        scheduled_receipts=data.scheduled_receipts[::-1],
    )


def shuffled_input(data: MrpInput, rng: random.Random) -> MrpInput:
    """Kopi med varer, BOM, MPS og åpne ordre i stokket rekkefølge fra ``rng``."""

    def shuffle[T](values: tuple[T, ...]) -> tuple[T, ...]:
        copy = list(values)
        rng.shuffle(copy)
        return tuple(copy)

    return replace(
        data,
        items=shuffle(data.items),
        bom=shuffle(data.bom),
        mps=shuffle(data.mps),
        scheduled_receipts=shuffle(data.scheduled_receipts),
    )


def exception_counter(
    exceptions: list[dict[str, Any]], kind: str | None = None
) -> Counter[tuple[Any, ...]]:
    """Meldingene (av typen ``kind``, eller alle) som multimengde av sorterte nøkkel/verdi-par."""
    return Counter(
        tuple(sorted(e.items())) for e in exceptions if kind is None or e["type"] == kind
    )


def fasit_run(expected: dict[str, Any], input_path: Path, scenario: str) -> dict[str, Any]:
    """En kjøring i formen fra ``result_to_dict`` (AD-2), bygget fra fasiten uten ``run_mrp``.

    Fasitfeltene kommer fra ``expected.json`` og varefeltene fra ``input.json``, med
    ``on_hand`` etter overstyringen for ``scenario``. ``past_due_requirements`` er ikke med,
    fordi fasiten ikke har feltet og sammenligningen ikke bruker det.
    """
    result = expected[scenario]
    items = {item.id: item for item in load_input(input_path, scenario).items}
    out: dict[str, dict[str, Any]] = {}
    for item_id, fasit in result["items"].items():
        item = items[item_id]
        lot_sizing: dict[str, Any] = {"rule": item.lot_sizing.rule}
        if item.lot_sizing.rule == "FOQ":
            lot_sizing["quantity"] = item.lot_sizing.quantity
        out[item_id] = {
            "name": item.name,
            "source": item.source,
            "unit": item.unit,
            "lead_time_weeks": item.lead_time_weeks,
            "on_hand": item.on_hand,
            "lot_sizing": lot_sizing,
        } | copy.deepcopy(fasit)
    ordered = sorted(out.items(), key=lambda pair: (pair[1]["low_level_code"], pair[0]))
    return {"items": dict(ordered), "exceptions": copy.deepcopy(result["exceptions"])}


EXAMPLE_PAIRS = ("A-B", "A-C", "A-E", "B-A", "C-A", "C-B")
"""Overgangene i ``testdata/mrp-run-changes-examples.json``, som «forrige-siste»."""

EXAMPLES_DESCRIPTION = (
    "Ekte svar fra compare_runs (FR-17, AD-6) for overgangene frontendtestene bruker. "
    "Nøkkelen er «forrige-siste», for eksempel A-B for B etter A. Kjøringene er bygget fra "
    "fasiten med fasit_run i backend/tests/mrp/support.py, som scenarioResult i "
    "frontend/src/mrp/scenarios.testdata.ts. Backendtesten FR-17-eksempler i test_compare.py "
    "feiler hvis fila ikke er lik compare_runs på kjøringene, og frontend leser changes herfra "
    "i stedet for å regne dem selv. Lages på nytt med "
    "«cd backend && uv run python -m tests.mrp.write_change_examples» når compare_runs eller "
    "fasiten endres."
)


def change_examples(expected: dict[str, Any], input_path: Path) -> dict[str, Any]:
    """Innholdet i ``testdata/mrp-run-changes-examples.json``: ``compare_runs`` for hver
    overgang i ``EXAMPLE_PAIRS``, med kjøringene fra ``fasit_run`` (story 5.2)."""
    examples: dict[str, Any] = {}
    for pair in EXAMPLE_PAIRS:
        previous, latest = (fasit_run(expected, input_path, s) for s in pair.split("-"))
        examples[pair] = compare_runs(previous, latest)
    return {"description": EXAMPLES_DESCRIPTION, "examples": examples}
