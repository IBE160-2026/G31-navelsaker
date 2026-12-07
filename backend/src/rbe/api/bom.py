"""BOM-treet (FR-4, AD-7): BOM-linjene og varene med lavnivåkoden fra ``rbe.mrp``.

Svaret er flatt (story 4.4, vedtak 1): varene og linjene sortert på varenummer (vedtak 3), og
frontend bygger treet av linjene uten å regne LLC selv. ``low_level_codes`` sjekker bare BOM-en,
så treet vises også når MPS, åpne ordre eller vareparametre er ugyldige (tiltak 12 fra epic 2).
Hver vare har også partiregel og kvantum, som redigeringspanelet viser (story 4.5). Nøklene er
låst i ``testdata/bom-keys.json`` (vedtak 5). Ruteren tas med med ``require_user``
i ``create_app()`` (AD-8).
"""

from fastapi import APIRouter
from pydantic import BaseModel

from rbe.api.deps import DbSession
from rbe.db.repository import read_input
from rbe.mrp import MrpInput, low_level_codes

router = APIRouter(prefix="/api/bom", tags=["bom"])


class BomItemOut(BaseModel):
    id: str
    name: str
    source: str
    lead_time_weeks: int
    lot_rule: str
    lot_quantity: int | None
    low_level_code: int


class BomLineOut(BaseModel):
    parent: str
    child: str
    qty_per: int


class BomOut(BaseModel):
    items: list[BomItemOut]
    lines: list[BomLineOut]


def bom_items(data: MrpInput) -> dict[str, BomItemOut]:
    """Varene i BOM-formen med lavnivåkoden fra ``rbe.mrp``, i rekkefølgen fra ``read_input``."""
    codes = low_level_codes(data)
    return {
        item.id: BomItemOut(
            id=item.id,
            name=item.name,
            source=item.source,
            lead_time_weeks=item.lead_time_weeks,
            lot_rule=item.lot_sizing.rule,
            lot_quantity=item.lot_sizing.quantity,
            low_level_code=codes[item.id],
        )
        for item in data.items
    }


@router.get("")
def get_bom(session: DbSession) -> BomOut:
    data = read_input(session)
    return BomOut(
        items=list(bom_items(data).values()),
        lines=[
            BomLineOut(parent=line.parent, child=line.child, qty_per=line.qty_per)
            for line in data.bom
        ],
    )
