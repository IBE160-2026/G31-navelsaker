"""Tilbakestill til testdata: ``POST /api/reset`` (FR-3, NFR-5, AD-5).

Alt skjer i transaksjonen ``DbSession`` eier. Fasitfila leses først, så ingenting slettes hvis
den mangler eller er ugyldig (500 med meldingen fra ``FixtureError``, vedtak 5). Så slettes alle
kjøringer og inndata, og scenario A legges inn på nytt med ``insert_input``, den samme
funksjonen seed bruker (AD-4). Feiler noe underveis, rulles alt tilbake. ``users`` røres ikke,
så demobrukeren og sesjonen beholdes. Ruteren tas med med ``require_user`` i ``create_app()``.
"""

import logging

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import delete

from rbe.api.deps import CurrentUser, DbSession
from rbe.config import get_settings
from rbe.db.models import (
    BomLineRow,
    ItemRow,
    MpsLineRow,
    MrpRunRow,
    PlanningSettingsRow,
    ScheduledReceiptRow,
)
from rbe.db.seed import check_fixture, insert_input
from rbe.fixture import FixtureError, load_input

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/reset", tags=["reset"])

# Barn før foreldre, fordi fremmednøklene er slått på.
TABLES_TO_CLEAR = (
    MrpRunRow,
    MpsLineRow,
    ScheduledReceiptRow,
    BomLineRow,
    ItemRow,
    PlanningSettingsRow,
)


@router.post("", status_code=status.HTTP_204_NO_CONTENT)
def reset_to_fixture(session: DbSession, user: CurrentUser) -> Response:
    path = get_settings().fixture_path
    try:
        check_fixture(path)
        data = load_input(path, "A")
    except FixtureError as exc:
        logger.error("Tilbakestillingen ble avbrutt: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc
    for table in TABLES_TO_CLEAR:
        session.execute(delete(table))
    insert_input(session, data)
    session.flush()
    logger.info("«%s» tilbakestilte til scenario A fra %s.", user.username, path)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
