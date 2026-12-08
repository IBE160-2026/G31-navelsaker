"""Sjekk av skjemaet i en databasefil som finnes fra før (AD-5, story 4.6, vedtak 4).

Skjemaet lages med ``create_all`` uten migrering. ``create_all`` lager tabeller som mangler, men
legger ikke til kolonner eller CHECK-begrensninger i tabeller som finnes. En ``rbe.db`` fra en
eldre versjon virker derfor til første spørring mot det nye, eller helt uten begrensningene fra
4.1. Før ``create_all`` sammenlignes hver tabell som finnes i fila, med ``Base.metadata``: mangler
den en kolonne eller en CHECK-begrensning (sammenlignet på navn), stopper oppstarten med en
melding om å slette fila, og fila er urørt. Tabeller som mangler helt, lager ``create_all``.

Sjekken fanger skjemaendringer som legger til kolonner eller navngitte CHECK-begrensninger, som i
4.1 og 4.6. Den fanger ikke et endret CHECK-uttrykk med samme navn, endret type eller
``NOT NULL``, eller en kolonne som er fjernet fra modellene. En slik endring må få et nytt navn
på begrensningen, eller en egen sjekk.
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
        if not inspector.has_table(table.name):
            continue  # Lages av ``create_all``.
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
