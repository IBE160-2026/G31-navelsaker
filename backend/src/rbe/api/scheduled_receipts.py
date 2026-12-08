"""Åpne ordre: liste, legge til, endre og slette (FR-7, FR-8, AD-7).

Kroppen valideres i rekkefølgen lag 1 (Pydantic), 404 og lag 2 (``rbe.api.validation``), og
ingenting skrives før lag 2 er godkjent. Hver lagring øker revisjonstelleren (AD-6). Ruteren tas med
med ``require_user`` i ``create_app()`` (AD-8).
"""

import logging

from fastapi import APIRouter, Response, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from rbe.api.deps import CurrentUser, DbSession
from rbe.api.validation import (
    MAX_INTEGER,
    FieldErrors,
    StrictBody,
    check_item_exists,
    check_quantity,
    check_week,
    not_found,
)
from rbe.db.models import ScheduledReceiptRow
from rbe.db.repository import bump_input_revision

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/scheduled-receipts", tags=["scheduled-receipts"])


class ScheduledReceiptIn(StrictBody):
    item: str
    week: int
    quantity: int
    note: str = ""


class ScheduledReceiptOut(BaseModel):
    id: int
    item: str
    week: int
    quantity: int
    note: str


def _out(row: ScheduledReceiptRow) -> ScheduledReceiptOut:
    return ScheduledReceiptOut(
        id=row.id, item=row.item, week=row.week, quantity=row.quantity, note=row.note
    )


def _get(session: Session, receipt_id: int) -> ScheduledReceiptRow:
    if not 1 <= receipt_id <= MAX_INTEGER:  # Større id-er gir OverflowError i SQLite.
        raise not_found(f"Fant ikke den åpne ordren {receipt_id}.")
    row = session.get(ScheduledReceiptRow, receipt_id)
    if row is None:
        raise not_found(f"Fant ikke den åpne ordren {receipt_id}.")
    return row


def _validate(session: Session, body: ScheduledReceiptIn) -> None:
    errors = FieldErrors(("item", "week", "quantity"))
    check_item_exists(session, errors, body.item)
    check_week(session, errors, body.week)
    check_quantity(errors, body.quantity)
    errors.raise_if_any()


@router.get("")
def list_scheduled_receipts(session: DbSession) -> list[ScheduledReceiptOut]:
    order = (ScheduledReceiptRow.week, ScheduledReceiptRow.item, ScheduledReceiptRow.id)
    return [_out(row) for row in session.scalars(select(ScheduledReceiptRow).order_by(*order))]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_scheduled_receipt(
    body: ScheduledReceiptIn, session: DbSession, user: CurrentUser
) -> ScheduledReceiptOut:
    _validate(session, body)
    row = ScheduledReceiptRow(**body.model_dump())
    session.add(row)
    session.flush()
    bump_input_revision(session)
    logger.info("«%s» la til åpen ordre %d.", user.username, row.id)
    return _out(row)


@router.put("/{receipt_id}")
def replace_scheduled_receipt(
    receipt_id: int, body: ScheduledReceiptIn, session: DbSession, user: CurrentUser
) -> ScheduledReceiptOut:
    row = _get(session, receipt_id)
    _validate(session, body)
    for field, value in body.model_dump().items():
        setattr(row, field, value)
    session.flush()
    bump_input_revision(session)
    logger.info("«%s» endret åpen ordre %d.", user.username, row.id)
    return _out(row)


@router.delete("/{receipt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scheduled_receipt(receipt_id: int, session: DbSession, user: CurrentUser) -> Response:
    session.delete(_get(session, receipt_id))
    session.flush()
    bump_input_revision(session)
    logger.info("«%s» slettet åpen ordre %d.", user.username, receipt_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
