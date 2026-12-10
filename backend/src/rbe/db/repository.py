"""Lesing av inndataene som kjernens typer, revisjonstelleren og MRP-kjøringer (AD-5, AD-6)."""

from typing import cast

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from rbe.db.models import (
    BomLineRow,
    ItemRow,
    MpsLineRow,
    MrpRunRow,
    PlanningSettingsRow,
    ScheduledReceiptRow,
)
from rbe.mrp.types import (
    BomLine,
    Horizon,
    Item,
    LotRule,
    LotSizing,
    MpsLine,
    MrpInput,
    ScheduledReceipt,
    Source,
)


def read_input(session: Session) -> MrpInput:
    """Gi inndataene i databasen som ``MrpInput``, sortert deterministisk."""
    settings = session.get_one(PlanningSettingsRow, 1)
    items = session.scalars(select(ItemRow).order_by(ItemRow.id))
    bom = session.scalars(select(BomLineRow).order_by(BomLineRow.parent, BomLineRow.child))
    mps = session.scalars(select(MpsLineRow).order_by(MpsLineRow.id))
    receipts = session.scalars(select(ScheduledReceiptRow).order_by(ScheduledReceiptRow.id))
    return MrpInput(
        horizon=Horizon(first_week=settings.first_week, weeks=settings.horizon_weeks),
        items=tuple(
            Item(
                id=row.id,
                name=row.name,
                source=cast(Source, row.source),
                unit=row.unit,
                lead_time_weeks=row.lead_time_weeks,
                on_hand=row.on_hand,
                safety_stock=row.safety_stock,
                lot_sizing=LotSizing(rule=cast(LotRule, row.lot_rule), quantity=row.lot_quantity),
            )
            for row in items
        ),
        bom=tuple(BomLine(parent=r.parent, child=r.child, qty_per=r.qty_per) for r in bom),
        mps=tuple(
            MpsLine(item=r.item, week=r.week, quantity=r.quantity, hull_no=r.hull_no) for r in mps
        ),
        scheduled_receipts=tuple(
            ScheduledReceipt(item=r.item, week=r.week, quantity=r.quantity, note=r.note)
            for r in receipts
        ),
    )


def bump_input_revision(session: Session) -> None:
    """Øk revisjonstelleren med 1 for en lagret endring av inndata (AD-6, story 4.6).

    Kalles av hver skrivende rute for inndata etter at endringen er validert og skrevet, i samme
    transaksjon. En avvist endring når aldri hit, og en feil senere ruller tilbake begge deler.
    Én økning per kall, uansett hvor mange felt eller rader kallet endrer (vedtak 2).
    """
    session.execute(
        update(PlanningSettingsRow)
        .where(PlanningSettingsRow.id == 1)
        .values(input_revision=PlanningSettingsRow.input_revision + 1)
    )


def input_revision(session: Session) -> int:
    """Gi revisjonen inndataene har nå."""
    return session.get_one(PlanningSettingsRow, 1).input_revision


def pending_changes(session: Session) -> int:
    """Antall lagrede endringer som ikke er tatt med i siste kjøring (AD-6).

    Differansen mellom telleren og revisjonen til siste kjøring, eller telleren selv når det
    ikke finnes noen kjøring.
    """
    run = latest_run(session)
    return input_revision(session) - (0 if run is None else run.input_revision)


def save_run(session: Session, result_json: str, created_at: str, revision: int) -> MrpRunRow:
    """Legg til en kjøring gjort på ``revision`` og gi raden med ``id``.

    Committes av transaksjonen til kalleren.
    """
    run = MrpRunRow(created_at=created_at, result_json=result_json, input_revision=revision)
    session.add(run)
    session.flush()
    return run


def latest_run(session: Session) -> MrpRunRow | None:
    """Gi kjøringen med høyest ``id``, eller ``None`` uten kjøringer.

    Sorteres på ``id`` og ikke ``created_at``, fordi to kjøringer kan ha samme sekund.
    """
    return session.scalars(select(MrpRunRow).order_by(MrpRunRow.id.desc()).limit(1)).first()


def previous_run(session: Session, run_id: int) -> MrpRunRow | None:
    """Gi kjøringen med høyest ``id`` under ``run_id``, eller ``None`` uten en slik (FR-17).

    Sorteres på ``id`` som ``latest_run``.
    """
    return session.scalars(
        select(MrpRunRow).where(MrpRunRow.id < run_id).order_by(MrpRunRow.id.desc()).limit(1)
    ).first()
