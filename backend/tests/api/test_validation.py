"""FR-8, NFR-5: ugyldige inndata gir 422 med norsk melding ved feltet, og databasen er uendret.

422-radene i matrisen kjøres for (``POST``, ``PUT``) × (MPS, åpne ordre) der feltet finnes.
Hvert element i ``detail`` har formen ``{type, loc, msg}``. Øyeblikksbildet av inndatatabellene
før og etter viser utfallet, ikke at ingenting ble skrevet før transaksjonen ble rullet
tilbake. Til slutt prøves CHECK-begrensningene (tiltak 6) rett i databasen.
"""

import json
from pathlib import Path
from typing import Any, NamedTuple

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from tests.api.support import input_snapshot

MISSING = object()
"""Verdi i en endring som betyr at feltet fjernes fra kroppen."""

WEEK = "Uke må være mellom 1 og 16."
WHOLE = "Må være et heltall."


class Resource(NamedTuple):
    path: str
    body: dict[str, Any]
    path_param: str


RESOURCES = {
    "MPS": Resource(
        "/api/mps-lines", {"item": "RBE-000", "week": 10, "quantity": 1, "hull_no": 3}, "line_id"
    ),
    "apen-ordre": Resource(
        "/api/scheduled-receipts",
        {"item": "PRF-910", "week": 5, "quantity": 3, "note": "Ny"},
        "receipt_id",
    ),
}
"""Ressursene, med en gyldig kropp. ``PUT`` går mot id 1, som er seedet for begge."""

Expected = list[tuple[str, list[str | int], str]]
"""Forventet ``detail`` som (type, loc, msg)."""


def _value(field: str, msg: str) -> Expected:
    return [("value_error", ["body", field], msg)]


def _pydantic(error_type: str, field: str, msg: str) -> Expected:
    return [(error_type, ["body", field], msg)]


BOTH = ("MPS", "apen-ordre")
FIELD_CASES: list[tuple[str, tuple[str, ...], dict[str, Any], Expected]] = [
    ("uke-0", BOTH, {"week": 0}, _value("week", WEEK)),
    ("uke-17", BOTH, {"week": 17}, _value("week", WEEK)),
    ("antall-0", BOTH, {"quantity": 0}, _value("quantity", "Antall må være minst 1.")),
    ("antall-10e30", BOTH, {"quantity": 10**30}, _value("quantity", "Tallet er for stort.")),
    (
        "antall-2147483648",
        BOTH,
        {"quantity": 2_147_483_648},
        _value("quantity", "Tallet er for stort."),
    ),
    ("uke-desimal", BOTH, {"week": 1.5}, _pydantic("int_type", "week", WHOLE)),
    ("uke-tekst", BOTH, {"week": "1"}, _pydantic("int_type", "week", WHOLE)),
    ("uke-true", BOTH, {"week": True}, _pydantic("int_type", "week", WHOLE)),
    ("uke-null", BOTH, {"week": None}, _pydantic("int_type", "week", WHOLE)),
    (
        "antall-mangler",
        BOTH,
        {"quantity": MISSING},
        _pydantic("missing", "quantity", "Feltet må fylles ut."),
    ),
    ("vare-som-tall", BOTH, {"item": 5}, _pydantic("string_type", "item", "Må være tekst.")),
    ("id-i-kroppen", BOTH, {"id": 1}, _pydantic("extra_forbidden", "id", "Ukjent felt.")),
    ("vare-finnes-ikke", BOTH, {"item": "XYZ"}, _value("item", "Varen XYZ finnes ikke.")),
    (
        "flere-feil",
        BOTH,
        {"week": 0, "quantity": 0},
        _value("week", WEEK) + _value("quantity", "Antall må være minst 1."),
    ),
    ("byggenr-0", ("MPS",), {"hull_no": 0}, _value("hull_no", "Byggenummer må være minst 1.")),
    (
        "byggenr-duplikat",
        ("MPS",),
        {"hull_no": 2},
        _value("hull_no", "Byggenr. 2 finnes allerede."),
    ),
    ("byggenr-10e30", ("MPS",), {"hull_no": 10**30}, _value("hull_no", "Tallet er for stort.")),
    (
        "vare-ikke-niva-0",
        ("MPS",),
        {"item": "MOT-210"},
        _value("item", "Hovedplanen kan bare gjelde RBE-000."),
    ),
    (
        "mps-vare-finnes-ikke-og-uke-0",
        ("MPS",),
        {"item": "XYZ", "week": 0},
        _value("item", "Varen XYZ finnes ikke.") + _value("week", WEEK),
    ),
    (
        "notat-som-tall",
        ("apen-ordre",),
        {"note": 5},
        _pydantic("string_type", "note", "Må være tekst."),
    ),
]


def _field_params() -> list[Any]:
    return [
        pytest.param(method, name, change, expected, id=f"FR-8-{method}-{name}-{case_id}")
        for case_id, names, change, expected in FIELD_CASES
        for name in names
        for method in ("POST", "PUT")
    ]


def _send(client: TestClient, method: str, name: str, **kwargs: Any) -> Any:
    resource = RESOURCES[name]
    path = resource.path if method == "POST" else f"{resource.path}/1"
    return client.request(method, path, **kwargs)


def _body(name: str, change: dict[str, Any]) -> dict[str, Any]:
    body = RESOURCES[name].body | change
    return {key: value for key, value in body.items() if value is not MISSING}


def _assert_422(response: Any, expected: Expected) -> None:
    assert response.status_code == 422, response.text
    detail = response.json()["detail"]
    assert all(set(error) == {"type", "loc", "msg"} for error in detail), detail
    assert [(e["type"], e["loc"], e["msg"]) for e in detail] == expected


@pytest.mark.parametrize(("method", "name", "change", "expected"), _field_params())
def test_fr8_invalid_field_gives_422_and_unchanged_db(
    logged_in_client: TestClient, method: str, name: str, change: dict[str, Any], expected: Expected
) -> None:
    before = input_snapshot(logged_in_client)
    response = _send(logged_in_client, method, name, json=_body(name, change))
    _assert_422(response, expected)
    assert input_snapshot(logged_in_client) == before


SHAPE_CASES: list[tuple[str, dict[str, Any], Expected]] = [
    ("tom-kropp", {}, [("missing", ["body"], "Feltet må fylles ut.")]),
    (
        "liste",
        {"json": []},
        [("model_attributes_type", ["body"], "Kroppen må være et JSON-objekt.")],
    ),
    (
        "ugyldig-json",
        {"content": b"{feil", "headers": {"content-type": "application/json"}},
        [("json_invalid", ["body", 1], "Ugyldig JSON.")],
    ),
]


@pytest.mark.parametrize(
    ("method", "name", "kwargs", "expected"),
    [
        pytest.param(method, name, kwargs, expected, id=f"FR-8-{method}-{name}-{case_id}")
        for case_id, kwargs, expected in SHAPE_CASES
        for name in BOTH
        for method in ("POST", "PUT")
    ],
)
def test_fr8_wrong_body_shape_gives_422_and_unchanged_db(
    logged_in_client: TestClient, method: str, name: str, kwargs: dict[str, Any], expected: Expected
) -> None:
    before = input_snapshot(logged_in_client)
    _assert_422(_send(logged_in_client, method, name, **kwargs), expected)
    assert input_snapshot(logged_in_client) == before


def test_fr8_detail_matches_contract_file(logged_in_client: TestClient, fixture_dir: Path) -> None:
    """Kontrakten med frontend (``testdata/validation-error-shape.json``, story 4.2): det ekte
    svaret på ``PUT`` av byggenr. 2 med uke 17 er eksempelet i fila, med nøklene i fila."""
    contract = json.loads(
        (fixture_dir.parent / "validation-error-shape.json").read_text(encoding="utf-8")
    )
    line = next(
        line for line in logged_in_client.get("/api/mps-lines").json() if line["hull_no"] == 2
    )
    body = {key: line[key] for key in ("item", "quantity", "hull_no")} | {"week": 17}
    response = logged_in_client.put(f"/api/mps-lines/{line['id']}", json=body)
    assert response.status_code == 422, response.text
    detail = response.json()["detail"]
    assert all(sorted(error) == sorted(contract["keys"]) for error in detail), detail
    assert detail == contract["example"]


@pytest.mark.parametrize("name", BOTH, ids=[f"FR-8-PUT-{name}-id-abc" for name in BOTH])
def test_fr8_non_integer_id_in_path_gives_422(logged_in_client: TestClient, name: str) -> None:
    resource = RESOURCES[name]
    before = input_snapshot(logged_in_client)
    response = logged_in_client.put(f"{resource.path}/abc", json=resource.body)
    _assert_422(response, [("int_parsing", ["path", resource.path_param], WHOLE)])
    assert input_snapshot(logged_in_client) == before


@pytest.mark.parametrize(
    ("method", "name", "week"),
    [
        pytest.param(method, name, week, id=f"FR-8-{method}-{name}-uke-{week}")
        for name in BOTH
        for method in ("POST", "PUT")
        for week in (1, 16)
    ],
)
def test_fr8_first_and_last_week_are_accepted(
    logged_in_client: TestClient, method: str, name: str, week: int
) -> None:
    response = _send(logged_in_client, method, name, json=_body(name, {"week": week}))
    assert response.status_code == (201 if method == "POST" else 200), response.text
    assert response.json()["week"] == week


@pytest.mark.parametrize(
    ("method", "name"),
    [
        pytest.param(method, name, id=f"FR-8-{method}-{name}-horisont-12")
        for name in BOTH
        for method in ("POST", "PUT")
    ],
)
def test_fr8_week_is_checked_against_stored_horizon(
    logged_in_client: TestClient, method: str, name: str
) -> None:
    """Uka sjekkes mot ``horizon_weeks`` i databasen, ikke mot konstanten 16 (AD-7)."""
    with logged_in_client.app.state.sessionmaker.begin() as session:
        session.execute(text("UPDATE planning_settings SET horizon_weeks = 12"))
    before = input_snapshot(logged_in_client)
    for week in (13, 14):
        response = _send(logged_in_client, method, name, json=_body(name, {"week": week}))
        _assert_422(response, _value("week", "Uke må være mellom 1 og 12."))
        assert input_snapshot(logged_in_client) == before
    response = _send(logged_in_client, method, name, json=_body(name, {"week": 12}))
    assert response.status_code == (201 if method == "POST" else 200), response.text


@pytest.mark.parametrize(
    ("method", "name"),
    [
        pytest.param(method, name, id=f"FR-8-{method}-{name}-antall-2147483647")
        for name in BOTH
        for method in ("POST", "PUT")
    ],
)
def test_fr8_largest_quantity_is_accepted(
    logged_in_client: TestClient, method: str, name: str
) -> None:
    response = _send(logged_in_client, method, name, json=_body(name, {"quantity": 2_147_483_647}))
    assert response.status_code == (201 if method == "POST" else 200), response.text
    assert response.json()["quantity"] == 2_147_483_647


ON_HAND_CASES: list[tuple[str, dict[str, Any], Expected]] = [
    (
        "negativ",
        {"json": {"on_hand": -1}},
        _value("on_hand", "Lagerbeholdningen kan ikke være negativ."),
    ),
    ("10e30", {"json": {"on_hand": 10**30}}, _value("on_hand", "Tallet er for stort.")),
    ("desimal", {"json": {"on_hand": 1.5}}, _pydantic("int_type", "on_hand", WHOLE)),
    ("tekst", {"json": {"on_hand": "1"}}, _pydantic("int_type", "on_hand", WHOLE)),
    ("true", {"json": {"on_hand": True}}, _pydantic("int_type", "on_hand", WHOLE)),
    ("null", {"json": {"on_hand": None}}, _pydantic("int_type", "on_hand", WHOLE)),
    ("tom", {"json": {}}, [("value_error", ["body"], "Minst ett felt må være med.")]),
    (
        "id-i-kroppen",
        {"json": {"on_hand": 1, "id": "GIR-220"}},
        _pydantic("extra_forbidden", "id", "Ukjent felt."),
    ),
    (
        "liste",
        {"json": []},
        [("model_attributes_type", ["body"], "Kroppen må være et JSON-objekt.")],
    ),
]


@pytest.mark.parametrize(
    ("kwargs", "expected"),
    [pytest.param(k, e, id=f"FR-8-PATCH-lager-{case_id}") for case_id, k, e in ON_HAND_CASES],
)
def test_fr8_invalid_on_hand_gives_422_and_unchanged_db(
    logged_in_client: TestClient, kwargs: dict[str, Any], expected: Expected
) -> None:
    before = input_snapshot(logged_in_client)
    _assert_422(logged_in_client.patch("/api/items/GIR-220", **kwargs), expected)
    assert input_snapshot(logged_in_client) == before


CHECK_CASES: list[tuple[str, str]] = [
    ("ck_items_source", "UPDATE items SET source = 'buy' WHERE id = 'PLT-900'"),
    ("ck_items_lot_sizing", "UPDATE items SET lot_quantity = NULL WHERE id = 'PLT-900'"),
    ("ck_items_lot_sizing", "UPDATE items SET lot_quantity = 1.5 WHERE id = 'PLT-900'"),
    ("ck_items_lot_sizing", "UPDATE items SET lot_quantity = 0 WHERE id = 'PLT-900'"),
    ("ck_items_lot_sizing", "UPDATE items SET lot_quantity = 5 WHERE id = 'RBE-000'"),
    ("ck_items_lot_sizing", "UPDATE items SET lot_rule = 'POQ' WHERE id = 'RBE-000'"),
    ("ck_items_lead_time_weeks", "UPDATE items SET lead_time_weeks = -1 WHERE id = 'GIR-220'"),
    ("ck_items_lead_time_weeks", "UPDATE items SET lead_time_weeks = 1.5 WHERE id = 'GIR-220'"),
    ("ck_items_on_hand", "UPDATE items SET on_hand = -1 WHERE id = 'GIR-220'"),
    ("ck_items_on_hand", "UPDATE items SET on_hand = 'mange' WHERE id = 'GIR-220'"),
    ("ck_items_safety_stock", "UPDATE items SET safety_stock = -1 WHERE id = 'GIR-220'"),
    ("ck_items_safety_stock", "UPDATE items SET safety_stock = 1.5 WHERE id = 'GIR-220'"),
    ("ck_bom_lines_qty_per", "UPDATE bom_lines SET qty_per = 0 WHERE child = 'SKR-100'"),
    ("ck_bom_lines_qty_per", "UPDATE bom_lines SET qty_per = 1.5 WHERE child = 'SKR-100'"),
    ("ck_bom_lines_not_self", "UPDATE bom_lines SET child = 'RBE-000' WHERE child = 'SKR-100'"),
    ("ck_mps_lines_week", "UPDATE mps_lines SET week = 0 WHERE id = 1"),
    ("ck_mps_lines_week", "UPDATE mps_lines SET week = 1.5 WHERE id = 1"),
    ("ck_mps_lines_quantity", "UPDATE mps_lines SET quantity = 0 WHERE id = 1"),
    ("ck_mps_lines_quantity", "UPDATE mps_lines SET quantity = 1.5 WHERE id = 1"),
    ("ck_mps_lines_hull_no", "UPDATE mps_lines SET hull_no = 0 WHERE id = 1"),
    ("ck_mps_lines_hull_no", "UPDATE mps_lines SET hull_no = 1.5 WHERE id = 1"),
    ("ck_scheduled_receipts_week", "UPDATE scheduled_receipts SET week = 0 WHERE id = 1"),
    ("ck_scheduled_receipts_week", "UPDATE scheduled_receipts SET week = 1.5 WHERE id = 1"),
    ("ck_scheduled_receipts_quantity", "UPDATE scheduled_receipts SET quantity = 0 WHERE id = 1"),
    ("ck_scheduled_receipts_quantity", "UPDATE scheduled_receipts SET quantity = 1.5 WHERE id = 1"),
    ("ck_planning_settings_first_week", "UPDATE planning_settings SET first_week = 2"),
    ("ck_planning_settings_first_week", "UPDATE planning_settings SET first_week = 1.5"),
    ("ck_planning_settings_horizon_weeks", "UPDATE planning_settings SET horizon_weeks = 0"),
    ("ck_planning_settings_horizon_weeks", "UPDATE planning_settings SET horizon_weeks = 1.5"),
]


@pytest.mark.parametrize(
    ("constraint", "sql"),
    [pytest.param(c, s, id=f"FR-8-tiltak-6-{c}-{i}") for i, (c, s) in enumerate(CHECK_CASES)],
)
def test_check_constraint_rejects_invalid_row(
    logged_in_client: TestClient, constraint: str, sql: str
) -> None:
    """Tiltak 6: CHECK-begrensningen er reserven bak API-et. Navnet viser at det er riktig regel."""
    with pytest.raises(IntegrityError) as raised:
        with logged_in_client.app.state.sessionmaker.begin() as session:
            session.execute(text(sql))
    assert f"CHECK constraint failed: {constraint}" in str(raised.value)
