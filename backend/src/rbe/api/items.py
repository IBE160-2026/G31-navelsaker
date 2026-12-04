"""Varene og lagerbeholdningen (FR-6, FR-8, AD-7).

``PATCH /api/items/{id}`` tar i 4.1 bare ``on_hand``, som er påkrevd. Story 4.5 utvider kroppen
med ledetid og partiregel. Ruteren tas med med ``require_user`` i ``create_app()`` (AD-8).
"""

import logging

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from rbe.api.deps import CurrentUser, DbSession
from rbe.api.validation import FieldErrors, StrictBody, check_on_hand, not_found
from rbe.db.models import ItemRow

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/items", tags=["items"])


class ItemPatch(StrictBody):
    on_hand: int


class ItemOut(BaseModel):
    id: str
    name: str
    source: str
    unit: str
    on_hand: int


def _out(row: ItemRow) -> ItemOut:
    return ItemOut(id=row.id, name=row.name, source=row.source, unit=row.unit, on_hand=row.on_hand)


@router.get("")
def list_items(session: DbSession) -> list[ItemOut]:
    return [_out(row) for row in session.scalars(select(ItemRow).order_by(ItemRow.id))]


@router.patch("/{item_id}")
def patch_item(item_id: str, body: ItemPatch, session: DbSession, user: CurrentUser) -> ItemOut:
    row = session.get(ItemRow, item_id)
    if row is None:
        raise not_found(f"Fant ikke varen {item_id}.")
    errors = FieldErrors(("on_hand",))
    check_on_hand(errors, body.on_hand)
    errors.raise_if_any()
    row.on_hand = body.on_hand
    session.flush()
    logger.info("«%s» satte lagerbeholdningen for %s til %d.", user.username, item_id, row.on_hand)
    return _out(row)
