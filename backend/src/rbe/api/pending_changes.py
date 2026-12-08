"""Antall ikke-kjørte endringer: ``GET /api/pending-changes`` (AD-6, UX-DR16, story 4.6).

Gir ``{"count": N}``, der N er lagrede endringer av inndata som ikke er tatt med i siste
kjøring (vedtak 1). Formen er låst i ``testdata/pending-changes-keys.json``. Ruteren tas med med
``require_user`` i ``create_app()`` (AD-8).
"""

from fastapi import APIRouter
from pydantic import BaseModel

from rbe.api.deps import DbSession
from rbe.db.repository import pending_changes

router = APIRouter(prefix="/api/pending-changes", tags=["pending-changes"])


class PendingChangesOut(BaseModel):
    count: int


@router.get("")
def get_pending_changes(session: DbSession) -> PendingChangesOut:
    return PendingChangesOut(count=pending_changes(session))
