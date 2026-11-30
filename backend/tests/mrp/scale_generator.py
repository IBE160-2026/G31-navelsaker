"""Generator for skalatesten (NFR-3, SM-C2): en BOM på 500 varer og 10 nivåer med fast seed.

Generatoren planlegger nivået til hver vare først og lager kantene etterpå, så nivået er kjent
uavhengig av kjernen (``ScaleInput.levels``). En vare på nivå L ≥ 1 har minst én forelder på
nivå L − 1, og ingen forelder dypere enn det, så lengste vei fra en vare uten forelder er L.
Om lag halvparten av varene på nivå 2–9 har i tillegg en forelder på nivå ≤ L − 2, så korteste
og lengste vei er ulike. Én felles komponent på nivå 9 har én forelder på hvert av nivåene 0–8.

Om lag 10 % av varene har 1–3 åpne ordre i tilfeldige uker, og én vare får alltid to åpne ordre
i samme uke, så summeringen av åpne ordre (R2) prøves uansett seed.

Id-ene stokkes, så rekkefølgen på id-ene ikke sier noe om nivået. Generatoren bruker bare
``random.Random(seed)``, aldri den globale ``random``.
"""

import random
from typing import NamedTuple

from rbe.mrp import BomLine, Horizon, Item, LotSizing, MpsLine, MrpInput, ScheduledReceipt

SEED = 20261128
"""Fast seed for skalatesten."""

ITEM_COUNT = 500
LEVELS = 10
END_ITEMS = 5
HORIZON_WEEKS = 16


class ScaleInput(NamedTuple):
    """Inndataene og nivået generatoren har planlagt for hver vare."""

    data: MrpInput
    levels: dict[str, int]


def generate_scale_input(seed: int) -> ScaleInput:
    """Lag en BOM på 500 varer og 10 nivåer med 16 ukers horisont fra ``seed``."""
    rng = random.Random(seed)
    ids = [f"G-{n:04d}" for n in range(ITEM_COUNT)]
    rng.shuffle(ids)

    by_level = _split_levels(ids)
    levels = {item_id: level for level, members in enumerate(by_level) for item_id in members}
    common = by_level[LEVELS - 1][0]

    edges: set[tuple[str, str]] = set()
    for level in range(1, LEVELS):
        for child in by_level[level]:
            edges.add((rng.choice(by_level[level - 1]), child))
            if level >= 2 and rng.random() < 0.5:
                shallow = rng.randint(0, level - 2)
                edges.add((rng.choice(by_level[shallow]), child))
    for level in range(LEVELS - 1):
        edges.add((rng.choice(by_level[level]), common))

    bom = tuple(
        BomLine(parent=parent, child=child, qty_per=rng.randint(1, 3))
        for parent, child in sorted(edges)
    )
    parents = {parent for parent, _ in edges}
    items = tuple(_item(rng, item_id, item_id in parents) for item_id in ids)

    weeks = HORIZON_WEEKS
    receipts = [
        ScheduledReceipt(item=item_id, week=rng.randint(1, weeks), quantity=rng.randint(1, 30))
        for item_id in ids
        if rng.random() < 0.10
        for _ in range(rng.randint(1, 3))
    ]
    # To åpne ordre i samme uke på én vare, så R2 ikke avhenger av seeden.
    double_week = rng.randint(1, weeks)
    receipts += [
        ScheduledReceipt(item=ids[0], week=double_week, quantity=rng.randint(1, 30))
        for _ in range(2)
    ]
    mps: list[MpsLine] = []
    for item_id in by_level[0]:
        for line in range(rng.randint(2, 4)):
            # Første linje tidlig i horisonten, så det oppstår forfalte forslag (R9, R11).
            week = rng.randint(1, 4) if line == 0 else rng.randint(1, weeks)
            mps.append(
                MpsLine(
                    item=item_id,
                    week=week,
                    quantity=rng.randint(10, 50),
                    hull_no=rng.randint(1, 3),
                )
            )

    data = MrpInput(
        horizon=Horizon(first_week=1, weeks=weeks),
        items=items,
        bom=bom,
        mps=tuple(mps),
        scheduled_receipts=tuple(receipts),
    )
    return ScaleInput(data=data, levels=levels)


def _split_levels(ids: list[str]) -> list[list[str]]:
    """5 sluttprodukter på nivå 0 og resten jevnt fordelt på nivå 1–9."""
    rest = ids[END_ITEMS:]
    per_level, extra = divmod(len(rest), LEVELS - 1)
    by_level = [ids[:END_ITEMS]]
    start = 0
    for level in range(1, LEVELS):
        size = per_level + (1 if level <= extra else 0)
        by_level.append(rest[start : start + size])
        start += size
    return by_level


def _item(rng: random.Random, item_id: str, has_children: bool) -> Item:
    long_lead = rng.random() < 0.02
    lead_time = rng.randint(17, 20) if long_lead else rng.randint(0, 3)
    if rng.random() < 0.30:
        lot_sizing = LotSizing(rule="FOQ", quantity=rng.randint(5, 50))
    else:
        lot_sizing = LotSizing(rule="L4L")
    return Item(
        id=item_id,
        name=f"Generert vare {item_id}",
        source="make" if has_children else "purchase",
        unit="stk",
        lead_time_weeks=lead_time,
        on_hand=rng.randint(0, 20),
        safety_stock=0,
        lot_sizing=lot_sizing,
    )
