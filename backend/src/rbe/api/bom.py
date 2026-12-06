"""BOM-treet (FR-4, AD-7): BOM-linjene og varene med lavnivåkoden fra ``rbe.mrp``.

Svaret er flatt (story 4.4, vedtak 1): varene og linjene sortert på varenummer (vedtak 3), og
frontend bygger treet av linjene uten å regne LLC selv. ``low_level_codes`` sjekker bare BOM-en,
så treet vises også når MPS, åpne ordre eller vareparametre er ugyldige (tiltak 12 fra epic 2).
Nøklene er låst i ``testdata/bom-keys.json`` (vedtak 5). Ruteren tas med med ``require_user``
i ``create_app()`` (AD-8).
"""

from fastapi import APIRouter
from pydantic import BaseModel

from rbe.api.deps import DbSession
from rbe.db.repository import read_input
from rbe.mrp import low_level_codes

router = APIRouter(prefix="/api/bom", tags=["bom"])


class BomItemOut(BaseModel):
    id: str
    name: str
    source: str
    lead_time_weeks: int
    low_level_code: int


class BomLineOut(BaseModel):
    parent: str
    child: str
    qty_per: int


class BomOut(BaseModel):
    items: list[BomItemOut]
    lines: list[BomLineOut]


@router.get("")
def get_bom(session: DbSession) -> BomOut:
    data = read_input(session)
    codes = low_level_codes(data)
    return BomOut(
        items=[
            BomItemOut(
                id=item.id,
                name=item.name,
                source=item.source,
                lead_time_weeks=item.lead_time_weeks,
                low_level_code=codes[item.id],
            )
            for item in data.items
        ],
        lines=[
            BomLineOut(parent=line.parent, child=line.child, qty_per=line.qty_per)
            for line in data.bom
        ],
    )
