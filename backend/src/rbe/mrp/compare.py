"""Endringene mellom to kjøringer (FR-17, AD-6).

``compare_runs`` tar to kjøringer i formen fra ``result_to_dict`` (AD-2) og gir nye og fjernede
bestillingsforslag, nye, løste og parede meldinger og endrede celler. Identitetsnøklene er de
fra PRD-en, og svaret er klart for JSON. API og visning bruker svaret uendret (story 5.2, 5.3).
"""

from collections import Counter
from itertools import zip_longest
from typing import Any

from .run import WEEK_FIELDS
from .types import PastDueRelease


def compare_runs(previous: dict[str, Any] | None, latest: dict[str, Any]) -> dict[str, Any]:
    """Endringene fra ``previous`` til ``latest``. Uten forrige kjøring er alle listene tomme.

    En vare med ukesarrayer av ulik lengde i de to kjøringene gir ``ValueError``.
    """
    if previous is None:
        return _empty()
    added, removed = _compare_orders(previous["items"], latest["items"])
    exceptions = _compare_exceptions(previous["exceptions"], latest["exceptions"])
    return {
        "planned_orders": {"added": added, "removed": removed},
        "exceptions": exceptions,
        "cells": _compare_cells(previous["items"], latest["items"]),
    }


def _empty() -> dict[str, Any]:
    return {
        "planned_orders": {"added": [], "removed": []},
        "exceptions": {"added": [], "resolved": [], "paired": []},
        "cells": [],
    }


# Bestillingsforslag: identitet (item, quantity, receipt_week, release_week).

OrderKey = tuple[str, int, int, int]


def _orders(items: dict[str, Any]) -> Counter[OrderKey]:
    return Counter(
        (item_id, order["quantity"], order["receipt_week"], order["release_week"])
        for item_id, item in items.items()
        for order in item["planned_orders"]
    )


def _compare_orders(
    previous: dict[str, Any], latest: dict[str, Any]
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    before = _orders(previous)
    after = _orders(latest)
    return _order_list(after - before), _order_list(before - after)


def _order_list(orders: Counter[OrderKey]) -> list[dict[str, Any]]:
    keys = sorted(orders.elements(), key=lambda key: (key[0], key[2], key[3], key[1]))
    return [
        {"item": item, "quantity": quantity, "receipt_week": receipt, "release_week": release}
        for item, quantity, receipt, release in keys
    ]


# Meldinger: like meldinger tas ut (vedtak 9), resten pares på (type, item) etter receipt_week.


def _exception_key(exception: dict[str, Any]) -> tuple[str, str, int]:
    """(``type``, ``item``, ``receipt_week`` eller 0). E1 har ingen ``receipt_week``."""
    return (exception["type"], exception["item"], exception.get("receipt_week", 0))


def _grouped(exceptions: list[dict[str, Any]]) -> dict[tuple[str, str], list[dict[str, Any]]]:
    groups: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for exception in sorted(exceptions, key=_exception_key):
        groups.setdefault((exception["type"], exception["item"]), []).append(exception)
    return groups


def _direction(before: dict[str, Any], after: dict[str, Any]) -> str:
    if before["type"] == PastDueRelease.type:
        if after["weeks_past_due"] > before["weeks_past_due"]:
            return "worsened"
        if after["weeks_past_due"] < before["weeks_past_due"]:
            return "improved"
    return "changed"


Frozen = tuple[tuple[str, Any], ...]


def _frozen(exception: dict[str, Any]) -> Frozen:
    return tuple(sorted(exception.items()))


def _without(exceptions: list[dict[str, Any]], common: Counter[Frozen]) -> list[dict[str, Any]]:
    """``exceptions`` uten meldingene i ``common`` (multimengde)."""
    left = Counter(common)
    out: list[dict[str, Any]] = []
    for exception in exceptions:
        key = _frozen(exception)
        if left[key] > 0:
            left[key] -= 1
        else:
            out.append(exception)
    return out


def _compare_exceptions(
    previous: list[dict[str, Any]], latest: list[dict[str, Any]]
) -> dict[str, list[dict[str, Any]]]:
    common = Counter(map(_frozen, previous)) & Counter(map(_frozen, latest))
    before_groups = _grouped(_without(previous, common))
    after_groups = _grouped(_without(latest, common))
    added: list[dict[str, Any]] = []
    resolved: list[dict[str, Any]] = []
    paired: list[dict[str, Any]] = []
    for key in before_groups.keys() | after_groups.keys():
        pairs = zip_longest(before_groups.get(key, []), after_groups.get(key, []))
        for before, after in pairs:
            if before is None:
                added.append(after)
            elif after is None:
                resolved.append(before)
            elif before != after:
                paired.append(
                    {"before": before, "after": after, "direction": _direction(before, after)}
                )
    added.sort(key=_exception_key)
    resolved.sort(key=_exception_key)
    paired.sort(key=lambda pair: _exception_key(pair["after"]))
    return {"added": added, "resolved": resolved, "paired": paired}


# Celler: (item, field, week), med uke 0 («Før u1») for lager og frigivelser.


def _week_values(item: dict[str, Any], field: str) -> list[int | None]:
    """Verdiene for uke 0 til horisonten. Uke 0 er ``None`` for felt uten «Før u1»."""
    if field == "projected_on_hand":
        first = item["on_hand"]
    elif field == "planned_order_releases":
        first = sum(o["quantity"] for o in item["planned_orders"] if o["release_week"] < 1)
    else:
        first = None
    return [first, *item[field]]


def _compare_cells(previous: dict[str, Any], latest: dict[str, Any]) -> list[dict[str, Any]]:
    cells: list[dict[str, Any]] = []
    for item_id in sorted(previous.keys() & latest.keys()):
        for field in WEEK_FIELDS:
            before = _week_values(previous[item_id], field)
            after = _week_values(latest[item_id], field)
            if len(before) != len(after):
                raise ValueError(
                    f"{item_id} har {len(before) - 1} uker i {field} i forrige kjøring "
                    f"og {len(after) - 1} i siste"
                )
            for week, (old, new) in enumerate(zip(before, after, strict=True)):
                if old != new:
                    cells.append(
                        {"item": item_id, "field": field, "week": week, "before": old, "after": new}
                    )
    return cells
