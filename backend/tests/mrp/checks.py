"""Felles sjekker for fasittestene og skalatesten (FR-11, FR-12).

Begge funksjonene tar ``result`` i formen fra ``result_to_dict`` og gir avvikene som
``{vare: (faktisk, forventet)}``, så en test kan melde alle avvik i én assert.
"""

from typing import Any

from rbe.mrp import MrpInput

Deviations = dict[str, tuple[int, int]]


def mass_balance_deviations(result: dict[str, Any]) -> Deviations:
    """Massebalansen per vare (FR-11): siste BL = startlager + ÅO + PM − BB.

    Gjelder hver vare for seg og fanger tapte eller doble mengder mellom arrayene, men ikke
    behov som forsvinner mellom forelder og barn (se ``lost_requirement_deviations``).
    """
    deviations: Deviations = {}
    for item_id, values in result["items"].items():
        expected = (
            values["on_hand"]
            + sum(values["scheduled_receipts"])
            + sum(values["planned_order_receipts"])
            - sum(values["gross_requirements"])
        )
        actual = values["projected_on_hand"][-1]
        if actual != expected:
            deviations[item_id] = (actual, expected)
    return deviations


def lost_requirement_deviations(data: MrpInput, result: dict[str, Any]) -> Deviations:
    """Ingen behov går tapt (FR-12): sum BB = sum MPS + Σ forelderens forslag × mengde per.

    Sjekkes per vare, ikke per BOM-linje, fordi en vare med flere foreldre har ett samlet
    bruttobehov. MPS og BOM leses fra inndataene, forslagene fra resultatet, så sjekken er
    uavhengig av ``planned_order_releases`` (R9) og av uka behovet havner i (R11).
    """
    items = result["items"]
    expected_gross = dict.fromkeys(items, 0)
    for mps in data.mps:
        expected_gross[mps.item] += mps.quantity
    for line in data.bom:
        ordered = sum(order["quantity"] for order in items[line.parent]["planned_orders"])
        expected_gross[line.child] += ordered * line.qty_per
    deviations: Deviations = {}
    for item_id, values in items.items():
        actual = sum(values["gross_requirements"])
        if actual != expected_gross[item_id]:
            deviations[item_id] = (actual, expected_gross[item_id])
    return deviations


def shortfall_deviations(data: MrpInput, result: dict[str, Any]) -> dict[str, list[str]]:
    """Planen dekker behovet og følger partiregelen (FR-11, R5–R7).

    For hver vare: BL ≥ sikkerhetslager i alle uker, FOQ gir mottak som er multiplum av
    kvantumet, og L4L gir mottak = nettobehov. Gir ``{vare: [avvik]}``.
    """
    deviations: dict[str, list[str]] = {}
    for item in data.items:
        values = result["items"][item.id]
        found: list[str] = []
        short = [
            week + 1
            for week, on_hand in enumerate(values["projected_on_hand"])
            if on_hand < item.safety_stock
        ]
        if short:
            found.append(f"BL < sikkerhetslager i uke {short}")
        receipts = values["planned_order_receipts"]
        if item.lot_sizing.rule == "FOQ":
            quantity = item.lot_sizing.quantity
            assert quantity is not None
            wrong = [week + 1 for week, r in enumerate(receipts) if r % quantity != 0]
            if wrong:
                found.append(f"FOQ-mottak ikke multiplum av {quantity} i uke {wrong}")
        elif receipts != values["net_requirements"]:
            found.append("L4L-mottak ≠ nettobehov")
        if found:
            deviations[item.id] = found
    return deviations
