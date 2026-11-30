"""Felles sjekker for egenskapstestene for A–E og skalatesten (FR-11, FR-12).

Alle funksjonene tar ``result`` i formen fra ``result_to_dict`` og gir avvikene som en dict, så
en test kan melde alle avvik i én assert. To returformer:

- ``{vare: (faktisk, forventet)}`` (``Deviations``): ``mass_balance_deviations`` (massebalansen
  per vare) og ``lost_requirement_deviations`` (sum bruttobehov mot MPS og foreldrenes forslag).
- ``{vare: [avvik]}`` (``Findings``): ``shortfall_deviations`` (dekning, nettobehov og
  partiregel), ``input_echo_deviations`` (startlager og åpne ordre mot inndataene) og
  ``timing_deviations`` (frigivelse = mottak − ledetid, arrayene mot ``planned_orders`` og
  bruttobehovet i rett uke).

``input_echo_deviations`` og ``timing_deviations`` regner det forventede ut fra inndataene, så en
kjerne som mister en åpen ordre eller forskyver en uke, men er konsekvent ellers, gir avvik. En
vare som mangler i resultatet, gir ``KeyError``.
"""

from typing import Any

from rbe.mrp import MrpInput

Deviations = dict[str, tuple[int, int]]
"""``{vare: (faktisk, forventet)}``."""

Findings = dict[str, list[str]]
"""``{vare: [avvik]}``."""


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


def shortfall_deviations(data: MrpInput, result: dict[str, Any]) -> Findings:
    """Planen dekker behovet og følger partiregelen (FR-11, R5–R7).

    For hver vare: BL ≥ sikkerhetslager i alle uker, nettobehovet er NB = max(0, BB + SS −
    (BL forrige + ÅO)) regnet fra arrayene (R7), FOQ gir det minste multiplum av kvantumet som
    er ≥ NB, og L4L gir mottak = NB (R6). Da fanges både for lite og for mye bestilt.
    Gir ``{vare: [avvik]}``.
    """
    deviations: Findings = {}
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
        net = values["net_requirements"]
        previous = values["on_hand"]
        expected_net = []
        for week, gross in enumerate(values["gross_requirements"]):
            available = previous + values["scheduled_receipts"][week]
            expected_net.append(max(0, gross + item.safety_stock - available))
            previous = values["projected_on_hand"][week]
        if net != expected_net:
            found.append("nettobehov ≠ max(0, BB + SS − (BL forrige + ÅO))")
        receipts = values["planned_order_receipts"]
        if item.lot_sizing.rule == "FOQ":
            quantity = item.lot_sizing.quantity
            assert quantity is not None
            wrong = [
                week + 1
                for week, (r, need) in enumerate(zip(receipts, net, strict=True))
                if r != -(-need // quantity) * quantity
            ]
            if wrong:
                found.append(f"FOQ-mottak ≠ minste multiplum av {quantity} ≥ NB i uke {wrong}")
        elif receipts != net:
            found.append("L4L-mottak ≠ nettobehov")
        if found:
            deviations[item.id] = found
    return deviations


def input_echo_deviations(data: MrpInput, result: dict[str, Any]) -> Findings:
    """Startlager og åpne ordre i resultatet er de samme som i inndataene (FR-11, R2).

    For hver vare: ``on_hand`` = varens startlager, og ``scheduled_receipts`` har lengde H med
    summen av varens åpne ordre i hver uke (flere i samme uke summeres, 0 uten åpne ordre).
    Kjernen avviser åpne ordre utenfor horisonten, så de er utenfor sjekken.
    """
    weeks = data.horizon.weeks
    expected_receipts = {item.id: [0] * weeks for item in data.items}
    for receipt in data.scheduled_receipts:
        if 1 <= receipt.week <= weeks:
            expected_receipts[receipt.item][receipt.week - 1] += receipt.quantity
    deviations: Findings = {}
    for item in data.items:
        values = result["items"][item.id]
        found: list[str] = []
        if values["on_hand"] != item.on_hand:
            found.append(f"startlager {values['on_hand']} ≠ {item.on_hand} i inndataene")
        if list(values["scheduled_receipts"]) != expected_receipts[item.id]:
            found.append(
                f"åpne ordre {values['scheduled_receipts']} ≠ {expected_receipts[item.id]}"
                " fra inndataene"
            )
        if found:
            deviations[item.id] = found
    return deviations


def _sums_by_week(weeks: int, pairs: list[tuple[int, int]]) -> list[int]:
    """Summen av mengdene per uke for (uke, mengde), uker utenfor 1..H er ikke med."""
    sums = [0] * weeks
    for week, quantity in pairs:
        if 1 <= week <= weeks:
            sums[week - 1] += quantity
    return sums


def timing_deviations(data: MrpInput, result: dict[str, Any]) -> Findings:
    """Tidsforskyvningen stemmer med inndataene (FR-10, FR-11, FR-12, R3, R8, R9, R11).

    For hver vare:

    - hvert forslag har frigivelse = mottak − ledetid fra inndataene (R8), mottak i 1..H og
      mengde > 0. Et forslag med feil frigivelse er et avvik, men tas med i de forventede
      listene. Bare forslag med mottak utenfor 1..H eller mengde ≤ 0 utelates fra dem;
    - ``planned_order_receipts`` er summen av forslagene per mottaksuke, og
      ``planned_order_releases`` summen per frigivelsesuke, uten frigivelse < 1 (R9);
    - ``gross_requirements`` er MPS per uke + Σ over BOM-linjene (forelder → vare) av
      forelderens forslag × mengde per i uka ``max(frigivelse, 1)`` (R3, R11).
    """
    weeks = data.horizon.weeks
    items = result["items"]
    lead_times = {item.id: item.lead_time_weeks for item in data.items}
    deviations: Findings = {}
    valid_orders: dict[str, list[dict[str, int]]] = {}
    for item in data.items:
        found = deviations.setdefault(item.id, [])
        valid_orders[item.id] = []
        for order in items[item.id]["planned_orders"]:
            receipt, release = order["receipt_week"], order["release_week"]
            if release != receipt - lead_times[item.id]:
                found.append(
                    f"forslag {order}: frigivelse ≠ mottak − ledetid {lead_times[item.id]}"
                )
            if not 1 <= receipt <= weeks or order["quantity"] <= 0:
                found.append(f"forslag {order}: mottak utenfor 1..{weeks} eller mengde ≤ 0")
            else:
                valid_orders[item.id].append(order)

    gross = {item.id: [0] * weeks for item in data.items}
    for mps in data.mps:
        if 1 <= mps.week <= weeks:
            gross[mps.item][mps.week - 1] += mps.quantity
    for line in data.bom:
        for order in valid_orders[line.parent]:
            week = max(order["release_week"], 1)
            if week <= weeks:
                gross[line.child][week - 1] += order["quantity"] * line.qty_per

    for item in data.items:
        values = items[item.id]
        found = deviations[item.id]
        orders = valid_orders[item.id]
        expected = {
            "planned_order_receipts": _sums_by_week(
                weeks, [(o["receipt_week"], o["quantity"]) for o in orders]
            ),
            "planned_order_releases": _sums_by_week(
                weeks, [(o["release_week"], o["quantity"]) for o in orders]
            ),
            "gross_requirements": gross[item.id],
        }
        for name, wanted in expected.items():
            if list(values[name]) != wanted:
                found.append(f"{name} {values[name]} ≠ {wanted}")
        if not found:
            del deviations[item.id]
    return deviations
