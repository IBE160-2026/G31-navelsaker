"""Tabellene i databasen (AD-5).

Skjemaet lages med ``create_all`` og har ingen migrering. Endres skjemaet, slettes fila.
Alle mengder og uker er heltall. CHECK-begrensningene med navn er reserven bak valideringen i
``rbe.api.validation`` (tiltak 6, AD-7). SQLite godtar en CHECK som blir ``NULL``, så uttrykkene
er skrevet så de aldri blir det, og ``typeof`` stopper tekst og desimaltall. Uke innenfor
horisonten og MPS bare for nivå 0 går på tvers av tabeller og sjekkes bare av API-et.
"""

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


def _whole(column: str, minimum: int) -> str:
    """Uttrykket for et heltall på minst ``minimum`` i ``column``."""
    return f"typeof({column}) = 'integer' AND {column} >= {minimum}"


def _checks(table: str, **rules: str) -> tuple[CheckConstraint, ...]:
    """Én navngitt CHECK per regel, med navnet ``ck_<tabell>_<regel>``."""
    return tuple(CheckConstraint(sql, name=f"ck_{table}_{rule}") for rule, sql in rules.items())


class ItemRow(Base):
    __tablename__ = "items"
    __table_args__ = _checks(
        "items",
        source="source IN ('make', 'purchase')",
        lot_sizing=(
            "(lot_rule = 'L4L' AND lot_quantity IS NULL) OR (lot_rule = 'FOQ' AND lot_quantity "
            "IS NOT NULL AND typeof(lot_quantity) = 'integer' AND lot_quantity >= 1)"
        ),
        lead_time_weeks=_whole("lead_time_weeks", 0),
        on_hand=_whole("on_hand", 0),
        safety_stock=_whole("safety_stock", 0),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str]
    source: Mapped[str]
    unit: Mapped[str]
    lead_time_weeks: Mapped[int]
    on_hand: Mapped[int]
    safety_stock: Mapped[int]
    lot_rule: Mapped[str]
    lot_quantity: Mapped[int | None]


class BomLineRow(Base):
    __tablename__ = "bom_lines"
    __table_args__ = _checks("bom_lines", qty_per=_whole("qty_per", 1), not_self="parent <> child")

    parent: Mapped[str] = mapped_column(ForeignKey("items.id"), primary_key=True)
    child: Mapped[str] = mapped_column(ForeignKey("items.id"), primary_key=True)
    qty_per: Mapped[int]


class MpsLineRow(Base):
    __tablename__ = "mps_lines"
    __table_args__ = _checks(
        "mps_lines",
        week=_whole("week", 1),
        quantity=_whole("quantity", 1),
        hull_no=_whole("hull_no", 1),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    item: Mapped[str] = mapped_column(ForeignKey("items.id"))
    week: Mapped[int]
    quantity: Mapped[int]
    hull_no: Mapped[int] = mapped_column(unique=True)  # FR-8: byggenummeret er unikt.


class ScheduledReceiptRow(Base):
    __tablename__ = "scheduled_receipts"
    __table_args__ = _checks(
        "scheduled_receipts", week=_whole("week", 1), quantity=_whole("quantity", 1)
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    item: Mapped[str] = mapped_column(ForeignKey("items.id"))
    week: Mapped[int]
    quantity: Mapped[int]
    note: Mapped[str] = mapped_column(default="")


class PlanningSettingsRow(Base):
    """Én rad med planhorisonten og revisjonstelleren for inndataene."""

    __tablename__ = "planning_settings"
    __table_args__ = _checks(
        "planning_settings",
        first_week="typeof(first_week) = 'integer' AND first_week = 1",
        horizon_weeks=_whole("horizon_weeks", 1),
        input_revision=_whole("input_revision", 0),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    first_week: Mapped[int]
    horizon_weeks: Mapped[int]
    # Øker med 1 for hver lagret endring av inndata, og blir 0 ved tilbakestilling (AD-6).
    input_revision: Mapped[int]


class MrpRunRow(Base):
    """Én MRP-kjøring som uforanderlig øyeblikksbilde (AD-6, FR-9).

    ``result_json`` er resultatet i formen fra AD-2, lagret som tekst, så to kjøringer på samme
    inndata kan sammenlignes tegn for tegn. Raden endres aldri. ``input_revision`` er revisjonen
    av inndataene kjøringen ble gjort på (story 4.6).
    """

    __tablename__ = "mrp_run"
    __table_args__ = _checks("mrp_run", input_revision=_whole("input_revision", 0))

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    created_at: Mapped[str]  # UTC ISO 8601 med sekunder, f.eks. 2026-11-30T10:15:00+00:00.
    input_revision: Mapped[int]
    result_json: Mapped[str] = mapped_column(Text)


class UserRow(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
