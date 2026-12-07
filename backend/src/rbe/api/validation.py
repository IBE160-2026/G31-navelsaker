"""Validering av inndata med norske meldinger i FastAPIs 422-format (FR-8, AD-7, NFR-5).

Valideringen går i tre steg: lag 1, 404, lag 2.

1. Pydantic i streng modus med ``extra="forbid"`` (``StrictBody``). ``validation_error_handler``
   gir hver feil norsk tekst etter feiltypen, for hele appen.
2. Ruten slår opp raden i stien og gir 404 hvis den ikke finnes.
3. ``FieldErrors`` samler grensene mot lagrede data, høyst én feil per felt, og
   ``raise_if_any`` gir alle i én 422 i feltrekkefølge før noe skrives.

Hvert element i ``detail`` er ``{type, loc, msg}``. Grensene sjekkes her og ikke med
``Field(ge=1)``, så hver norsk melding står ett sted og uka kan sjekkes mot lagret horisont.
"""

from typing import Any, cast

from fastapi import HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import exists, select
from sqlalchemy.orm import Session

from rbe.db.models import BomLineRow, ItemRow, MpsLineRow, PlanningSettingsRow

MAX_INTEGER = 2_147_483_647
"""Fast øvre grense for tall i inndataene. SQLite lagrer 64-bits heltall og gir først
``OverflowError`` over 2**63 − 1, så grensen holder tallene langt unna den."""

_TYPE_MESSAGES = {
    "int_type": "Må være et heltall.",
    "int_parsing": "Må være et heltall.",
    "string_type": "Må være tekst.",
    "missing": "Feltet må fylles ut.",
    "extra_forbidden": "Ukjent felt.",
    "json_invalid": "Ugyldig JSON.",
    "model_attributes_type": "Kroppen må være et JSON-objekt.",
}
_FALLBACK_MESSAGE = "Ugyldig verdi."


class StrictBody(BaseModel):
    """Grunnklasse for kropper som skriver inndata: bare heltall som heltall, ingen ukjente felt."""

    model_config = ConfigDict(strict=True, extra="forbid")


def omitted() -> Any:
    """Et valgfritt felt i en ``PATCH`` (story 4.5, vedtak 4). Standardverdien valideres ikke,
    så et utelatt felt blir ``None``, mens ``null`` sendt i kroppen fortsatt avvises der typen er
    ``int``. Hvilke felt som ble sendt, står i ``model_fields_set``."""
    return Field(default=None)


def _error(error_type: str, loc: list[str | int], msg: str) -> dict[str, Any]:
    return {"type": error_type, "loc": loc, "msg": msg}


async def validation_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    """Gi lag 1-feil som ``{type, loc, msg}`` med norsk tekst per feiltype."""
    errors = cast(RequestValidationError, exc).errors()
    detail = [
        _error(
            error["type"],
            list(error["loc"]),
            _TYPE_MESSAGES.get(error["type"], _FALLBACK_MESSAGE),
        )
        for error in errors
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, content={"detail": detail}
    )


def not_found(message: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=message)


class FieldErrors:
    """Feil fra lag 2, høyst én per felt, gitt samlet i feltrekkefølge."""

    def __init__(self, field_order: tuple[str, ...]) -> None:
        self._order = field_order
        self._errors: dict[str, str] = {}

    def add(self, field: str, message: str) -> None:
        self._errors.setdefault(field, message)

    def has(self, field: str) -> bool:
        return field in self._errors

    def raise_if_any(self) -> None:
        if not self._errors:
            return
        detail = [
            _error("value_error", ["body", field], self._errors[field])
            for field in self._order
            if field in self._errors
        ]
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=detail)


def horizon_weeks(session: Session) -> int:
    return session.get_one(PlanningSettingsRow, 1).horizon_weeks


def level_zero_items(session: Session) -> list[str]:
    """Varene som ikke er barn i noen BOM-linje, sortert. Leses rett fra ``bom_lines``, så
    valideringen ikke trenger å lese alle inndataene for å regne lavnivåkoder."""
    is_child = exists().where(BomLineRow.child == ItemRow.id)
    return list(session.scalars(select(ItemRow.id).where(~is_child).order_by(ItemRow.id)))


def check_item_exists(session: Session, errors: FieldErrors, item: str) -> bool:
    if session.get(ItemRow, item) is None:
        errors.add("item", f"Varen {item} finnes ikke.")
        return False
    return True


def check_mps_item(session: Session, errors: FieldErrors, item: str) -> None:
    """Varen må finnes og være på nivå 0. «Finnes ikke» kommer før nivå 0."""
    if not check_item_exists(session, errors, item):
        return
    level_zero = level_zero_items(session)
    if item not in level_zero:
        errors.add("item", f"Hovedplanen kan bare gjelde {', '.join(level_zero)}.")


def check_week(session: Session, errors: FieldErrors, week: int) -> None:
    horizon = horizon_weeks(session)
    if not 1 <= week <= horizon:
        errors.add("week", f"Uke må være mellom 1 og {horizon}.")


def _check_at_least(errors: FieldErrors, field: str, value: int, minimum: int, msg: str) -> None:
    if value < minimum:
        errors.add(field, msg)
    elif value > MAX_INTEGER:
        errors.add(field, "Tallet er for stort.")


def check_quantity(errors: FieldErrors, quantity: int) -> None:
    _check_at_least(errors, "quantity", quantity, 1, "Antall må være minst 1.")


def check_on_hand(errors: FieldErrors, on_hand: int) -> None:
    _check_at_least(errors, "on_hand", on_hand, 0, "Lagerbeholdningen kan ikke være negativ.")


def check_hull_no(
    session: Session, errors: FieldErrors, hull_no: int, own_id: int | None = None
) -> None:
    """Byggenummeret må være minst 1 og unikt i hovedplanen, linja selv unntatt ved ``PUT``."""
    _check_at_least(errors, "hull_no", hull_no, 1, "Byggenummer må være minst 1.")
    if errors.has("hull_no"):
        return
    taken = select(MpsLineRow.id).where(MpsLineRow.hull_no == hull_no)
    if own_id is not None:
        taken = taken.where(MpsLineRow.id != own_id)
    if session.scalar(taken.limit(1)) is not None:
        errors.add("hull_no", f"Byggenr. {hull_no} finnes allerede.")


def check_not_empty(fields_set: set[str]) -> None:
    """En ``PATCH`` uten felt er en feil, ikke et kall som ikke gjør noe (story 4.5, vedtak 4)."""
    if not fields_set:
        detail = [_error("value_error", ["body"], "Minst ett felt må være med.")]
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_CONTENT, detail=detail)


def check_qty_per(errors: FieldErrors, qty_per: int) -> None:
    _check_at_least(errors, "qty_per", qty_per, 1, "Mengde per må være minst 1.")


def check_lead_time(errors: FieldErrors, lead_time_weeks: int) -> None:
    _check_at_least(errors, "lead_time_weeks", lead_time_weeks, 0, "Ledetid kan ikke være negativ.")


LOT_RULES = ("L4L", "FOQ")


def check_lot_sizing(
    errors: FieldErrors, fields_set: set[str], rule: str | None, quantity: int | None
) -> None:
    """Partiregel og kvantum (FR-18, story 4.5, vedtak 3 og 4).

    Kvantum sendes bare sammen med regelen. FOQ krever et kvantum på minst 1, og L4L tar ikke
    et kvantum (``null`` eller utelatt fjerner det). Regelen sjekkes her og ikke med en
    ``Literal`` i lag 1, så meldingen blir norsk.
    """
    if "lot_rule" not in fields_set:
        if "lot_quantity" in fields_set:
            errors.add("lot_quantity", "Kvantum må sendes sammen med partiregel.")
        return
    if rule not in LOT_RULES:
        errors.add("lot_rule", "Partiregel må være L4L eller FOQ.")
    elif rule == "FOQ":
        if quantity is None:
            errors.add("lot_quantity", "Kvantum må fylles ut ved FOQ.")
        else:
            _check_at_least(errors, "lot_quantity", quantity, 1, "Kvantum må være minst 1.")
    elif quantity is not None:
        errors.add("lot_quantity", "Kvantum brukes bare ved FOQ.")
