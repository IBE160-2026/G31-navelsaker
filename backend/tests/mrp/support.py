"""Felles hjelpere for kjernetestene: scenarioene, typen til ``result_for``, inndata i ny
rekkefølge og meldinger som multimengde.

Importeres som ``tests.mrp.support`` fra testmodulene, også fra ``tests/api``. Fixturer ligger
i ``conftest.py``.
"""

import random
from collections import Counter
from collections.abc import Callable
from dataclasses import replace
from typing import Any

from rbe.mrp import MrpInput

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
