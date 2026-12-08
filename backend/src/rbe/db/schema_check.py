"""Sjekk av skjemaet i en databasefil som finnes fra før (AD-5, story 4.6, vedtak 4).

Skjemaet lages med ``create_all`` uten migrering. ``create_all`` lager tabeller som mangler, men
legger ikke til kolonner eller CHECK-begrensninger i tabeller som finnes. En ``rbe.db`` fra en
eldre versjon virker derfor til første spørring mot det nye, eller helt uten begrensningene fra
4.1. Etter ``create_all`` sammenlignes hver tabell i fila med ``Base.metadata``: kolonnenavn og
navnene på CHECK-begrensningene. Mangler noe, stopper oppstarten med en melding om å slette
fila. Sjekken er generell, så den fanger også neste skjemaendring.
"""

from sqlalchemy import CheckConstraint, Engine, inspect

from rbe.db.models import Base


class OutdatedSchemaError(RuntimeError):
    """Databasefila har et eldre skjema enn modellene."""


def missing_schema_parts(engine: Engine) -> list[str]:
    """Gi det som finnes i modellene, men mangler i databasen, for eksempel
    «kolonnen mrp_run.input_revision» eller «CHECK-begrensningen ck_items_on_hand»."""
    inspector = inspect(engine)
    missing: list[str] = []
    for table in Base.metadata.sorted_tables:
        columns = {column["name"] for column in inspector.get_columns(table.name)}
        checks = {check["name"] for check in inspector.get_check_constraints(table.name)}
        missing += [
            f"kolonnen {table.name}.{column.name}"
            for column in table.columns
            if column.name not in columns
        ]
        missing += [
            f"CHECK-begrensningen {constraint.name}"
            for constraint in table.constraints
            if isinstance(constraint, CheckConstraint) and constraint.name not in checks
        ]
    return missing


def check_schema(engine: Engine) -> None:
    """Stopp oppstarten med ``OutdatedSchemaError`` hvis databasen mangler noe fra modellene."""
    missing = missing_schema_parts(engine)
    if not missing:
        return
    database = engine.url.database or str(engine.url)
    raise OutdatedSchemaError(
        f"Databasefila {database} har et eldre skjema. Den mangler {', '.join(missing)}. "
        "Slett fila og start backend på nytt. Inndataene lastes da inn fra testdataene på nytt, "
        "og lagrede endringer og kjøringer forsvinner."
    )
