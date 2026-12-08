"""AD-6, UX-DR16: revisjonstelleren og antallet ikke-kjørte endringer (story 4.6).

Telleren ``input_revision`` i ``planning_settings`` øker med 1 for hvert vellykket skrivende kall
for inndata, og hver kjøring lagrer revisjonen den ble kjørt på. ``GET /api/pending-changes``
gir differansen. To vakttester holder dette sant for nye ruter og tabeller: alle skrivende ruter
må stå i ``VALID_CALLS`` og øke telleren med nøyaktig 1, og ``TABLES_TO_CLEAR`` må ha alle
tabellene utenom ``users``. At en tilbakestilling som feiler, lar telleren stå, dekkes av
``input_snapshot`` i ``test_reset.py``, der ``planning_settings`` er med.
"""

import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

import rbe.api.mps_lines
from rbe.api.reset import TABLES_TO_CLEAR
from rbe.db.models import Base, UserRow
from tests.api.support import input_snapshot
from tests.api.test_routes_require_login import api_routes

PENDING = "/api/pending-changes"
RUNS = "/api/mrp-runs"
MPS = "/api/mps-lines"
RECEIPTS = "/api/scheduled-receipts"
WRITE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}

# Skrivende ruter som ikke endrer inndata og derfor ikke øker telleren.
NOT_INPUT = {
    ("POST", "/api/auth/login"),
    ("POST", "/api/auth/logout"),
    ("POST", RUNS),
    ("POST", "/api/reset"),
}


def _revision(client: TestClient) -> int:
    with client.app.state.engine.connect() as connection:
        return connection.execute(text("SELECT input_revision FROM planning_settings")).scalar_one()


def _pending(client: TestClient) -> int:
    response = client.get(PENDING)
    assert response.status_code == 200
    return response.json()["count"]


def _hull(client: TestClient, hull_no: int) -> dict[str, Any]:
    (line,) = [line for line in client.get(MPS).json() if line["hull_no"] == hull_no]
    return line


def _receipt_id(client: TestClient) -> int:
    return client.get(RECEIPTS).json()[0]["id"]


def _move_hull_2(client: TestClient, week: int = 14) -> None:
    body = {"item": "RBE-000", "week": week, "quantity": 1, "hull_no": 2}
    assert client.put(f"{MPS}/{_hull(client, 2)['id']}", json=body).status_code == 200


# Ett gyldig kall per skrivende rute for inndata: metode, sti og en funksjon som gir adresse
# og kropp. En ny skrivende rute må legges til her, ellers feiler vakttesten.
Call = Callable[[TestClient], tuple[str, dict[str, Any] | None]]
VALID_CALLS: dict[tuple[str, str], Call] = {
    ("POST", MPS): lambda c: (MPS, {"item": "RBE-000", "week": 8, "quantity": 1, "hull_no": 3}),
    ("PUT", f"{MPS}/{{line_id}}"): lambda c: (
        f"{MPS}/{_hull(c, 2)['id']}",
        {"item": "RBE-000", "week": 14, "quantity": 1, "hull_no": 2},
    ),
    ("DELETE", f"{MPS}/{{line_id}}"): lambda c: (f"{MPS}/{_hull(c, 2)['id']}", None),
    ("POST", RECEIPTS): lambda c: (RECEIPTS, {"item": "GIR-220", "week": 3, "quantity": 5}),
    ("PUT", f"{RECEIPTS}/{{receipt_id}}"): lambda c: (
        f"{RECEIPTS}/{_receipt_id(c)}",
        {"item": "GIR-220", "week": 3, "quantity": 5},
    ),
    ("DELETE", f"{RECEIPTS}/{{receipt_id}}"): lambda c: (f"{RECEIPTS}/{_receipt_id(c)}", None),
    ("PATCH", "/api/items/{item_id}"): lambda c: (
        "/api/items/GIR-220",
        {"on_hand": 0, "lead_time_weeks": 4, "lot_rule": "FOQ", "lot_quantity": 10},
    ),
    ("PATCH", "/api/bom-lines/{parent}/{child}"): lambda c: (
        "/api/bom-lines/SKR-100/SEK-110",
        {"qty_per": 5, "lead_time_weeks": 2, "lot_rule": "L4L", "lot_quantity": None},
    ),
}

# Et kall per rute som valideringen avviser med 422 (eller 404 når adressen ikke finnes).
INVALID_CALLS: dict[tuple[str, str], Call] = {
    ("POST", MPS): lambda c: (MPS, {"item": "RBE-000", "week": 0, "quantity": 1, "hull_no": 3}),
    ("PUT", f"{MPS}/{{line_id}}"): lambda c: (
        f"{MPS}/{_hull(c, 2)['id']}",
        {"item": "RBE-000", "week": 14, "quantity": 0, "hull_no": 2},
    ),
    ("DELETE", f"{MPS}/{{line_id}}"): lambda c: (f"{MPS}/999999", None),
    ("POST", RECEIPTS): lambda c: (RECEIPTS, {"item": "GIR-220", "week": 3, "quantity": 0}),
    ("PUT", f"{RECEIPTS}/{{receipt_id}}"): lambda c: (
        f"{RECEIPTS}/{_receipt_id(c)}",
        {"item": "GIR-220", "week": 17, "quantity": 5},
    ),
    ("DELETE", f"{RECEIPTS}/{{receipt_id}}"): lambda c: (f"{RECEIPTS}/999999", None),
    ("PATCH", "/api/items/{item_id}"): lambda c: ("/api/items/GIR-220", {"on_hand": -1}),
    ("PATCH", "/api/bom-lines/{parent}/{child}"): lambda c: (
        "/api/bom-lines/SKR-100/SEK-110",
        {"qty_per": 5, "lead_time_weeks": -1},
    ),
}


def _send(client: TestClient, method: str, call: Call, **kwargs: Any) -> int:
    url, body = call(client)
    return client.request(method, url, json=body, **kwargs).status_code


def _write_routes(client: TestClient) -> set[tuple[str, str]]:
    return {
        (method, route.path)
        for route in api_routes(client)
        for method in route.methods
        if method in WRITE_METHODS
    }


def test_ad6_every_write_route_for_input_is_listed(logged_in_client: TestClient) -> None:
    """Vakt: en ny skrivende rute må få et kall i ``VALID_CALLS``, så økningen testes."""
    unlisted = _write_routes(logged_in_client) - NOT_INPUT - VALID_CALLS.keys()
    assert not unlisted, f"Skrivende ruter uten kall i VALID_CALLS: {sorted(unlisted)}"
    assert VALID_CALLS.keys() <= _write_routes(logged_in_client)
    assert INVALID_CALLS.keys() == VALID_CALLS.keys()


@pytest.mark.parametrize(
    ("method", "path"), [pytest.param(*key, id=f"AD-6-{key[0]}-{key[1]}") for key in VALID_CALLS]
)
def test_ad6_each_saved_change_bumps_revision_once(
    logged_in_client: TestClient, method: str, path: str
) -> None:
    """Én økning per vellykket kall, også når kallet endrer flere felt (vedtak 2)."""
    before = _revision(logged_in_client)
    assert _send(logged_in_client, method, VALID_CALLS[(method, path)]) in {200, 201, 204}
    assert _revision(logged_in_client) == before + 1
    assert _pending(logged_in_client) == before + 1


@pytest.mark.parametrize(
    ("method", "path"), [pytest.param(*key, id=f"AD-6-{key[0]}-{key[1]}") for key in VALID_CALLS]
)
def test_ad6_rejected_change_leaves_revision(
    logged_in_client: TestClient, method: str, path: str
) -> None:
    """422 eller 404, 403 fra en annen side og 401 uten innlogging: inndataene og telleren er
    uendret."""
    before = input_snapshot(logged_in_client)
    status = _send(logged_in_client, method, INVALID_CALLS[(method, path)])
    assert status in {404, 422}
    other_site = {"headers": {"Sec-Fetch-Site": "cross-site"}}
    assert _send(logged_in_client, method, VALID_CALLS[(method, path)], **other_site) == 403
    assert input_snapshot(logged_in_client) == before

    url, body = VALID_CALLS[(method, path)](logged_in_client)  # Id-ene slås opp innlogget.
    logged_in_client.cookies.clear()
    assert logged_in_client.request(method, url, json=body).status_code == 401
    assert input_snapshot(logged_in_client) == before
    assert _revision(logged_in_client) == 0


def test_ad6_seeded_database_has_no_pending_changes(logged_in_client: TestClient) -> None:
    assert _revision(logged_in_client) == 0
    assert _pending(logged_in_client) == 0


def test_ad6_run_stores_revision_and_clears_pending(logged_in_client: TestClient) -> None:
    _move_hull_2(logged_in_client)
    assert logged_in_client.patch("/api/items/GIR-220", json={"on_hand": 0}).status_code == 200
    assert _pending(logged_in_client) == 2

    assert logged_in_client.post(RUNS).status_code == 201

    with logged_in_client.app.state.engine.connect() as connection:
        stored = connection.execute(text("SELECT input_revision FROM mrp_run")).scalar_one()
    assert stored == 2
    assert _revision(logged_in_client) == 2
    assert _pending(logged_in_client) == 0


def test_ad6_changes_after_run_are_counted_until_next_run(logged_in_client: TestClient) -> None:
    assert logged_in_client.post(RUNS).status_code == 201
    _move_hull_2(logged_in_client, 14)
    _move_hull_2(logged_in_client, 15)
    assert _pending(logged_in_client) == 2
    assert logged_in_client.post(RUNS).status_code == 201
    assert _pending(logged_in_client) == 0


def test_ad6_without_run_pending_equals_changes_since_reset(logged_in_client: TestClient) -> None:
    _move_hull_2(logged_in_client)
    assert logged_in_client.post(RUNS).status_code == 201
    assert logged_in_client.post("/api/reset").status_code == 204
    for week in (12, 13, 14):
        _move_hull_2(logged_in_client, week)
    assert _pending(logged_in_client) == 3
    assert _revision(logged_in_client) == 3


def test_ad6_unchanged_save_is_counted(logged_in_client: TestClient) -> None:
    """Vedtak 2: et kall som lagrer samme verdi, telles også."""
    on_hand = next(i for i in logged_in_client.get("/api/items").json() if i["id"] == "GIR-220")
    body = {"on_hand": on_hand["on_hand"]}
    assert logged_in_client.patch("/api/items/GIR-220", json=body).status_code == 200
    assert _pending(logged_in_client) == 1


def test_ad6_failed_run_saves_nothing(logged_in_client: TestClient) -> None:
    """Kjernen avviser byggenr. 2 i uke 16 med horisont 12: ingen ny kjøring, antallet står."""
    _move_hull_2(logged_in_client)
    with logged_in_client.app.state.engine.begin() as connection:
        connection.execute(text("UPDATE planning_settings SET horizon_weeks = 12"))
    response = logged_in_client.post(RUNS)
    assert response.status_code == 422
    assert logged_in_client.get(f"{RUNS}/latest").json() is None
    assert _pending(logged_in_client) == 1


def test_fr3_reset_sets_revision_to_zero(logged_in_client: TestClient) -> None:
    _move_hull_2(logged_in_client)
    assert logged_in_client.post(RUNS).status_code == 201
    _move_hull_2(logged_in_client, 15)

    assert logged_in_client.post("/api/reset").status_code == 204

    assert _revision(logged_in_client) == 0
    assert _pending(logged_in_client) == 0
    assert logged_in_client.get(f"{RUNS}/latest").json() is None


def test_fr3_tables_to_clear_has_every_table_but_users() -> None:
    """Vakt (Thobias sin observasjon i PR #28): en ny tabell må tas med i tilbakestillingen."""
    cleared = {table.__table__.name for table in TABLES_TO_CLEAR}
    assert cleared == set(Base.metadata.tables) - {UserRow.__tablename__}


REVISION_CHECKS = [
    ("ck_planning_settings_input_revision", "UPDATE planning_settings SET input_revision = -1"),
    ("ck_planning_settings_input_revision", "UPDATE planning_settings SET input_revision = 1.5"),
    ("ck_mrp_run_input_revision", "UPDATE mrp_run SET input_revision = -1"),
    ("ck_mrp_run_input_revision", "UPDATE mrp_run SET input_revision = 'to'"),
]


@pytest.mark.parametrize(
    ("constraint", "sql"),
    [
        pytest.param(constraint, sql, id=f"AD-6-{constraint}-{i}")
        for i, (constraint, sql) in enumerate(REVISION_CHECKS)
    ],
)
def test_ad6_check_constraint_rejects_invalid_revision(
    logged_in_client: TestClient, constraint: str, sql: str
) -> None:
    assert logged_in_client.post(RUNS).status_code == 201
    with pytest.raises(IntegrityError) as raised:
        with logged_in_client.app.state.sessionmaker.begin() as session:
            session.execute(text(sql))
    assert f"CHECK constraint failed: {constraint}" in str(raised.value)


def test_ad6_keys_match_contract(logged_in_client: TestClient, fixture_dir: Path) -> None:
    """Vedtak 1: svaret har nøklene i ``testdata/pending-changes-keys.json``."""
    path = fixture_dir.parent / "pending-changes-keys.json"
    contract = json.loads(path.read_text(encoding="utf-8"))
    assert set(logged_in_client.get(PENDING).json()) == set(contract["pending_changes"])


def test_ad6_pending_changes_requires_login(client: TestClient) -> None:
    assert client.get(PENDING).status_code == 401


def test_ad6_failure_after_bump_rolls_back_change_and_revision(
    logged_in_client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Feiler ruten etter økningen, rulles både endringen og telleren tilbake (NFR-5)."""
    before = input_snapshot(logged_in_client)

    def fail(*args: object, **kwargs: object) -> None:
        raise RuntimeError("simulert feil etter økningen")

    monkeypatch.setattr(rbe.api.mps_lines.logger, "info", fail)
    with pytest.raises(RuntimeError, match="simulert feil"):
        _move_hull_2(logged_in_client)

    assert input_snapshot(logged_in_client) == before
    assert _revision(logged_in_client) == 0
