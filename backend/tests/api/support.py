"""Felles hjelpere for API-testene: avvik fra fasiten og øyeblikksbilde av inndataene.

Importeres som ``tests.api.support``. Scenarioene B og C legges med vilje ikke inn her, men går
gjennom API-et i testene (V3 fra epic 2).
"""

from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import text

INPUT_TABLES = ("items", "bom_lines", "mps_lines", "scheduled_receipts", "planning_settings")
"""Tabellene med inndata, som valideringstestene sammenligner før og etter."""


def fasit_deviations(result: dict[str, Any], fasit: dict[str, Any]) -> list[str]:
    """Avvik i fasitens felt per vare (tilleggsfeltene fra AD-2 er bare i resultatet)."""
    return [
        f"{item}.{field}: {result['items'][item][field]} != {expected}"
        for item, values in fasit["items"].items()
        for field, expected in values.items()
        if result["items"][item][field] != expected
    ]


def input_snapshot(client: TestClient) -> dict[str, list[tuple[Any, ...]]]:
    """Alle rader i inndatatabellene, sortert, så to øyeblikksbilder kan sammenlignes."""
    with client.app.state.engine.connect() as connection:
        return {
            table: sorted(
                (tuple(row) for row in connection.execute(text(f"SELECT * FROM {table}"))),
                key=repr,
            )
            for table in INPUT_TABLES
        }
