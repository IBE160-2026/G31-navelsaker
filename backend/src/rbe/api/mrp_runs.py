"""Kjøring av MRP og siste kjøring (FR-9, FR-17, AD-6).

``POST /api/mrp-runs`` leser inndataene, kjører kjernen og lagrer resultatet som én rad i
``mrp_run`` med revisjonen inndataene hadde, alt i transaksjonen ``DbSession`` eier. ``GET
/api/mrp-runs/latest`` gir siste kjøring, eller ``null`` uten kjøringer. Det finnes med vilje ingen
rute for å endre eller slette en kjøring. Ruteren tas med med ``require_user`` i ``create_app()``
(AD-8).

Begge svarene har ``changes``: ``compare_runs`` fra kjøringen med nest høyest ``id`` til denne,
uendret. Endringene beregnes ved hver lesing og lagres ikke (kjøringer er uforanderlige).
"""

import json
import logging
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from rbe.api.deps import CurrentUser, DbSession
from rbe.db.models import MrpRunRow
from rbe.db.repository import input_revision, latest_run, previous_run, read_input, save_run
from rbe.mrp import MrpInputError, compare_runs, result_to_dict, run_mrp

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/mrp-runs", tags=["mrp-runs"])


class MrpRunOut(BaseModel):
    """En lagret kjøring. ``result`` har formen fra AD-2 (``items`` og ``exceptions``), og
    ``changes`` formen fra ``compare_runs`` (AD-6)."""

    id: int
    created_at: str
    result: dict[str, Any]
    changes: dict[str, Any]


def _out(session: Session, run: MrpRunRow) -> MrpRunOut:
    result = json.loads(run.result_json)
    previous = previous_run(session, run.id)
    before = None if previous is None else json.loads(previous.result_json)
    return MrpRunOut(
        id=run.id,
        created_at=run.created_at,
        result=result,
        changes=compare_runs(before, result),
    )


def _result_json(result: dict[str, Any]) -> str:
    """Fast tekstform, så samme inndata gir samme tekst (FR-9)."""
    return json.dumps(result, ensure_ascii=False, separators=(",", ":"))


@router.post("", status_code=status.HTTP_201_CREATED)
def create_run(session: DbSession, user: CurrentUser) -> MrpRunOut:
    try:
        result = run_mrp(read_input(session))
    except MrpInputError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Inndataene kan ikke kjøres: {error}",
        ) from error
    created_at = datetime.now(UTC).isoformat(timespec="seconds")
    revision = input_revision(session)  # Samme transaksjon som lesingen av inndataene.
    run = save_run(session, _result_json(result_to_dict(result)), created_at, revision)
    logger.info("«%s» kjørte MRP (kjøring %d).", user.username, run.id)
    return _out(session, run)


@router.get("/latest")
def get_latest_run(session: DbSession) -> MrpRunOut | None:
    run = latest_run(session)
    return None if run is None else _out(session, run)
