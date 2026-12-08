"""Hovedplanen: liste, legge til, endre og slette MPS-linjer (FR-5, FR-8, AD-7).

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
    check_hull_no,
    check_mps_item,
    check_quantity,
    check_week,
    not_found,
)
from rbe.db.models import MpsLineRow
from rbe.db.repository import bump_input_revision

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/mps-lines", tags=["mps-lines"])


class MpsLineIn(StrictBody):
    item: str
    week: int
    quantity: int
    hull_no: int


class MpsLineOut(BaseModel):
    id: int
    item: str
    week: int
    quantity: int
    hull_no: int


def _out(row: MpsLineRow) -> MpsLineOut:
    return MpsLineOut(
        id=row.id, item=row.item, week=row.week, quantity=row.quantity, hull_no=row.hull_no
    )


def _get(session: Session, line_id: int) -> MpsLineRow:
    if not 1 <= line_id <= MAX_INTEGER:  # Større id-er gir OverflowError i SQLite.
        raise not_found(f"Fant ikke MPS-linjen {line_id}.")
    row = session.get(MpsLineRow, line_id)
    if row is None:
        raise not_found(f"Fant ikke MPS-linjen {line_id}.")
    return row


def _validate(session: Session, body: MpsLineIn, own_id: int | None = None) -> None:
    errors = FieldErrors(("item", "week", "quantity", "hull_no"))
    check_mps_item(session, errors, body.item)
    check_week(session, errors, body.week)
    check_quantity(errors, body.quantity)
    check_hull_no(session, errors, body.hull_no, own_id)
    errors.raise_if_any()


@router.get("")
def list_mps_lines(session: DbSession) -> list[MpsLineOut]:
    rows = session.scalars(select(MpsLineRow).order_by(MpsLineRow.week, MpsLineRow.hull_no))
    return [_out(row) for row in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_mps_line(body: MpsLineIn, session: DbSession, user: CurrentUser) -> MpsLineOut:
    _validate(session, body)
    row = MpsLineRow(**body.model_dump())
    session.add(row)
    session.flush()
    bump_input_revision(session)
    logger.info("«%s» la til MPS-linje %d.", user.username, row.id)
    return _out(row)


@router.put("/{line_id}")
def replace_mps_line(
    line_id: int, body: MpsLineIn, session: DbSession, user: CurrentUser
) -> MpsLineOut:
    row = _get(session, line_id)
    _validate(session, body, own_id=line_id)
    for field, value in body.model_dump().items():
        setattr(row, field, value)
    session.flush()
    bump_input_revision(session)
    logger.info("«%s» endret MPS-linje %d.", user.username, row.id)
    return _out(row)


@router.delete("/{line_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_mps_line(line_id: int, session: DbSession, user: CurrentUser) -> Response:
    session.delete(_get(session, line_id))
    session.flush()
    bump_input_revision(session)
    logger.info("«%s» slettet MPS-linje %d.", user.username, line_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
