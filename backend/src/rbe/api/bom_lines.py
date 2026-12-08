"""Mengde per på en BOM-linje, med varedataene for barnet i samme kall (FR-18, FR-8, AD-7).

``PATCH /api/bom-lines/{parent}/{child}`` er det redigeringspanelet lagrer med (story 4.5, vedtak
1): ``qty_per`` og ledetid, partiregel og kvantum for barnet valideres samlet og lagres i én
transaksjon, eller avvises uten at noe lagres. Lagringen øker revisjonstelleren én gang (AD-6). Alle
felt er valgfrie, men minst ett må være med (vedtak 4). Linjen finnes fra før: ingen rute lager
eller sletter BOM-linjer i v1, så BOM-en kan ikke få sykler. Svaret er linjen og barnet i formen fra
``GET /api/bom``. Ruteren tas med med ``require_user`` i ``create_app()`` (AD-8).
"""

import logging

from fastapi import APIRouter
from pydantic import BaseModel

from rbe.api.bom import BomItemOut, BomLineOut, bom_items
from rbe.api.deps import CurrentUser, DbSession
from rbe.api.items import (
    ITEM_DATA_FIELDS,
    ItemDataBody,
    apply_item_data,
    check_item_data,
    item_data_text,
)
from rbe.api.validation import FieldErrors, check_not_empty, check_qty_per, not_found, omitted
from rbe.db.models import BomLineRow, ItemRow
from rbe.db.repository import bump_input_revision, read_input

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/bom-lines", tags=["bom-lines"])


class BomLinePatch(ItemDataBody):
    qty_per: int = omitted()


class BomLineEditOut(BaseModel):
    line: BomLineOut
    item: BomItemOut


@router.patch("/{parent}/{child}")
def patch_bom_line(
    parent: str, child: str, body: BomLinePatch, session: DbSession, user: CurrentUser
) -> BomLineEditOut:
    line = session.get(BomLineRow, (parent, child))
    if line is None:
        raise not_found(f"Fant ikke BOM-linjen {parent} → {child}.")
    check_not_empty(body.model_fields_set)
    errors = FieldErrors(("qty_per", *ITEM_DATA_FIELDS))
    if "qty_per" in body.model_fields_set:
        check_qty_per(errors, body.qty_per)
    check_item_data(errors, body)
    errors.raise_if_any()
    if "qty_per" in body.model_fields_set:
        line.qty_per = body.qty_per
    item = session.get_one(ItemRow, child)
    apply_item_data(item, body)
    session.flush()
    bump_input_revision(session)
    logger.info(
        "«%s» endret %s → %s: mengde per %d, %s.",
        user.username,
        parent,
        child,
        line.qty_per,
        item_data_text(item),
    )
    return BomLineEditOut(
        line=BomLineOut(parent=line.parent, child=line.child, qty_per=line.qty_per),
        item=bom_items(read_input(session))[child],
    )
