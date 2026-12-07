"""Varene: lagerbeholdning og varedata (FR-6, FR-18, FR-8, AD-7).

``PATCH /api/items/{id}`` tar ``on_hand`` (4.1) og varedataene ledetid, partiregel og kvantum
(4.5). Alle felt er valgfrie, men minst ett må være med (story 4.5, vedtak 4), så ``/plan``
sender bare ``on_hand`` som før. Varedataene valideres og lagres med ``ItemDataBody``,
``check_item_data`` og ``apply_item_data``, som ``PATCH /api/bom-lines`` også bruker (vedtak 1).
``level_zero`` sier hvilke varer hovedplanen kan gjelde (story 4.2, vedtak 1), så frontend ikke
regner nivåer selv (AD-7). Nøklene i ``ItemOut`` er låst i ``testdata/items-keys.json``
(story 4.5, vedtak 5). Ruteren tas med med ``require_user`` i ``create_app()`` (AD-8).
"""

import logging
from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, Field
from sqlalchemy import select

from rbe.api.deps import CurrentUser, DbSession
from rbe.api.validation import (
    FieldErrors,
    StrictBody,
    check_lead_time,
    check_lot_sizing,
    check_not_empty,
    check_on_hand,
    level_zero_items,
    not_found,
)
from rbe.db.models import ItemRow

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/items", tags=["items"])

ITEM_DATA_FIELDS = ("lead_time_weeks", "lot_rule", "lot_quantity")


def omitted() -> Any:
    """Et valgfritt felt. Standardverdien valideres ikke, så et utelatt felt blir ``None``,
    mens ``null`` sendt i kroppen fortsatt avvises der typen er ``int``. Hvilke felt som ble
    sendt, står i ``model_fields_set``."""
    return Field(default=None)


class ItemDataBody(StrictBody):
    """Varedataene som kan endres (FR-18). ``lot_quantity`` kan være ``null``."""

    lead_time_weeks: int = omitted()
    lot_rule: str = omitted()
    lot_quantity: int | None = omitted()


def check_item_data(errors: FieldErrors, body: ItemDataBody) -> None:
    fields_set = body.model_fields_set
    if "lead_time_weeks" in fields_set:
        check_lead_time(errors, body.lead_time_weeks)
    check_lot_sizing(errors, fields_set, body.lot_rule, body.lot_quantity)


def apply_item_data(row: ItemRow, body: ItemDataBody) -> None:
    """Skriv de sendte varedataene. Ved ny regel settes kvantumet alltid, så L4L fjerner det."""
    fields_set = body.model_fields_set
    if "lead_time_weeks" in fields_set:
        row.lead_time_weeks = body.lead_time_weeks
    if "lot_rule" in fields_set:
        row.lot_rule = body.lot_rule
        row.lot_quantity = body.lot_quantity


def item_data_text(row: ItemRow) -> str:
    """Varedataene til loggen, for eksempel «LT 3, FOQ 25»."""
    lot = row.lot_rule if row.lot_quantity is None else f"{row.lot_rule} {row.lot_quantity}"
    return f"LT {row.lead_time_weeks}, {lot}"


class ItemPatch(ItemDataBody):
    on_hand: int = omitted()


class ItemOut(BaseModel):
    id: str
    name: str
    source: str
    unit: str
    on_hand: int
    lead_time_weeks: int
    lot_rule: str
    lot_quantity: int | None
    level_zero: bool


def _out(row: ItemRow, level_zero: list[str]) -> ItemOut:
    return ItemOut(
        id=row.id,
        name=row.name,
        source=row.source,
        unit=row.unit,
        on_hand=row.on_hand,
        lead_time_weeks=row.lead_time_weeks,
        lot_rule=row.lot_rule,
        lot_quantity=row.lot_quantity,
        level_zero=row.id in level_zero,
    )


@router.get("")
def list_items(session: DbSession) -> list[ItemOut]:
    level_zero = level_zero_items(session)
    return [_out(row, level_zero) for row in session.scalars(select(ItemRow).order_by(ItemRow.id))]


@router.patch("/{item_id}")
def patch_item(item_id: str, body: ItemPatch, session: DbSession, user: CurrentUser) -> ItemOut:
    row = session.get(ItemRow, item_id)
    if row is None:
        raise not_found(f"Fant ikke varen {item_id}.")
    check_not_empty(body.model_fields_set)
    errors = FieldErrors(("on_hand", *ITEM_DATA_FIELDS))
    if "on_hand" in body.model_fields_set:
        check_on_hand(errors, body.on_hand)
    check_item_data(errors, body)
    errors.raise_if_any()
    if "on_hand" in body.model_fields_set:
        row.on_hand = body.on_hand
    apply_item_data(row, body)
    session.flush()
    logger.info(
        "«%s» endret %s: lager %d, %s.", user.username, item_id, row.on_hand, item_data_text(row)
    )
    return _out(row, level_zero_items(session))
