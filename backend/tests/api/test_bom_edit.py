"""FR-18, FR-8, SM-C2: mengde per, ledetid og partiregel gjennom API-et (story 4.5, AD-7).

``PATCH /api/bom-lines/{parent}/{child}`` tar mengde per og varedataene for barnet i ett kall
(vedtak 1), og ``PATCH /api/items/{id}`` tar varedataene for alle varer, også rotnoden. Hver 422
sjekkes mot inndatatabellene før og etter. Scenario E går gjennom API-et og sammenlignes med
``expected.json`` direkte, og ledetid 17 på GIR-220 viser at E1 følger ledetiden og ikke er
knyttet til MOT-210 (SM-C2).
"""

import json
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from rbe.api.cross_site import FROM_OTHER_SITE
from tests.api.support import fasit_deviations, input_snapshot
from tests.mrp.support import exception_counter

LINES = "/api/bom-lines"
ITEMS = "/api/items"
RUNS = "/api/mrp-runs"
WHOLE = "Må være et heltall."

Expected = list[tuple[str, list[str | int], str]]


def _value(field: str, msg: str) -> Expected:
    return [("value_error", ["body", field], msg)]


def _pydantic(error_type: str, field: str, msg: str) -> Expected:
    return [(error_type, ["body", field], msg)]


def _assert_422(response: Any, expected: Expected) -> None:
    assert response.status_code == 422, response.text
    detail = response.json()["detail"]
    assert [(e["type"], e["loc"], e["msg"]) for e in detail] == expected


def _run(client: TestClient) -> dict[str, Any]:
    response = client.post(RUNS)
    assert response.status_code == 201, response.text
    return response.json()["result"]


def _bom_item(client: TestClient, item_id: str) -> dict[str, Any]:
    (item,) = [item for item in client.get("/api/bom").json()["items"] if item["id"] == item_id]
    return item


def _qty_per(client: TestClient, parent: str, child: str) -> int:
    lines = client.get("/api/bom").json()["lines"]
    (line,) = [line for line in lines if (line["parent"], line["child"]) == (parent, child)]
    return line["qty_per"]


# Begge rutene til varedataene for GIR-220: BOM-linjen under MAS-200 og varen selv.
GIR_220_ROUTES = [
    pytest.param(f"{LINES}/MAS-200/GIR-220", id="bom-linje"),
    pytest.param(f"{ITEMS}/GIR-220", id="vare"),
]


def test_fr18_scenario_e_through_api(
    logged_in_client: TestClient, expected: dict[str, Any]
) -> None:
    """Scenario E: fra seedet A settes mengde per for SKR-100 → SEK-110 til 5, og kjøringen
    er E."""
    response = logged_in_client.patch(f"{LINES}/SKR-100/SEK-110", json={"qty_per": 5})
    assert response.status_code == 200, response.text
    result = _run(logged_in_client)
    assert set(result["items"]) == set(expected["E"]["items"])
    assert fasit_deviations(result, expected["E"]) == []
    assert exception_counter(result["exceptions"]) == exception_counter(expected["E"]["exceptions"])


@pytest.mark.parametrize("path", GIR_220_ROUTES)
def test_sm_c2_lead_time_17_gives_e1_for_gir_220(logged_in_client: TestClient, path: str) -> None:
    """SM-C2: E1 kommer av ledetid lengre enn horisonten, ikke av at varen er MOT-210."""
    response = logged_in_client.patch(path, json={"lead_time_weeks": 17})
    assert response.status_code == 200, response.text
    exceptions = _run(logged_in_client)["exceptions"]
    e2 = [
        (e["item"], e["weeks_past_due"], e["earliest_receipt_week"])
        for e in exceptions
        if e["type"] == "PAST_DUE_RELEASE"
    ]
    assert sorted(e2) == [("GIR-220", 6, 18), ("MOT-210", 9, 21), ("VIN-920", 1, 7)]
    e1 = [e for e in exceptions if e["type"] == "LEAD_TIME_EXCEEDS_HORIZON"]
    assert len(exceptions) == 5
    assert sorted(e1, key=lambda e: e["item"]) == [
        {
            "type": "LEAD_TIME_EXCEEDS_HORIZON",
            "item": "GIR-220",
            "lead_time_weeks": 17,
            "horizon_weeks": 16,
        },
        {
            "type": "LEAD_TIME_EXCEEDS_HORIZON",
            "item": "MOT-210",
            "lead_time_weeks": 20,
            "horizon_weeks": 16,
        },
    ]


def test_fr18_lead_time_0_releases_in_receipt_week(logged_in_client: TestClient) -> None:
    response = logged_in_client.patch(f"{ITEMS}/GIR-220", json={"lead_time_weeks": 0})
    assert response.status_code == 200, response.text
    assert response.json()["lead_time_weeks"] == 0
    gir = _run(logged_in_client)["items"]["GIR-220"]
    assert any(gir["planned_order_receipts"])
    assert gir["planned_order_releases"] == gir["planned_order_receipts"]


def test_fr18_foq_to_l4l_removes_quantity(logged_in_client: TestClient) -> None:
    """PLT-900 bytter fra FOQ 25 til L4L gjennom BOM-linjen under SEK-110. Svaret er linjen
    og barnet i formen fra ``GET /api/bom``, med nøklene fra ``bom-keys.json``."""
    response = logged_in_client.patch(
        f"{LINES}/SEK-110/PLT-900", json={"lot_rule": "L4L", "lot_quantity": None}
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["line"] == {"parent": "SEK-110", "child": "PLT-900", "qty_per": 6}
    assert (body["item"]["lot_rule"], body["item"]["lot_quantity"]) == ("L4L", None)
    assert body["item"] == _bom_item(logged_in_client, "PLT-900")
    with logged_in_client.app.state.engine.connect() as connection:
        row = connection.exec_driver_sql(
            "SELECT lot_rule, lot_quantity FROM items WHERE id = 'PLT-900'"
        ).one()
    assert tuple(row) == ("L4L", None)


def test_fr18_l4l_without_quantity_field_removes_quantity(logged_in_client: TestClient) -> None:
    response = logged_in_client.patch(f"{ITEMS}/PLT-900", json={"lot_rule": "L4L"})
    assert response.status_code == 200, response.text
    assert (response.json()["lot_rule"], response.json()["lot_quantity"]) == ("L4L", None)


def test_fr18_l4l_with_null_through_items_removes_quantity(logged_in_client: TestClient) -> None:
    """Kroppen panelet sender for rotnoden ved L4L, med ``lot_quantity`` som ``null``."""
    response = logged_in_client.patch(
        f"{ITEMS}/PLT-900", json={"lead_time_weeks": 3, "lot_rule": "L4L", "lot_quantity": None}
    )
    assert response.status_code == 200, response.text
    assert (response.json()["lot_rule"], response.json()["lot_quantity"]) == ("L4L", None)


def test_fr18_omitted_fields_are_left_on_items(logged_in_client: TestClient) -> None:
    """Vedtak 4: ``PATCH /api/items`` endrer bare feltene som er sendt."""
    before = next(i for i in logged_in_client.get(ITEMS).json() if i["id"] == "PLT-900")
    lead = logged_in_client.patch(f"{ITEMS}/PLT-900", json={"lead_time_weeks": 17}).json()
    assert lead == before | {"lead_time_weeks": 17}
    stock = logged_in_client.patch(f"{ITEMS}/PLT-900", json={"on_hand": 2}).json()
    assert stock == before | {"lead_time_weeks": 17, "on_hand": 2}


def test_fr18_edit_response_keys_match_contract(
    logged_in_client: TestClient, fixture_dir: Path
) -> None:
    contract = json.loads((fixture_dir.parent / "bom-keys.json").read_text(encoding="utf-8"))
    body = logged_in_client.patch(f"{LINES}/SKR-100/SEK-110", json={"qty_per": 4}).json()
    assert sorted(body) == contract["bom_line_edit"]
    assert sorted(body["line"]) == contract["line"]
    assert sorted(body["item"]) == contract["item"]


@pytest.mark.parametrize("path", GIR_220_ROUTES)
def test_fr18_l4l_to_foq_requires_quantity(logged_in_client: TestClient, path: str) -> None:
    before = input_snapshot(logged_in_client)
    _assert_422(
        logged_in_client.patch(path, json={"lot_rule": "FOQ"}),
        _value("lot_quantity", "Kvantum må fylles ut ved FOQ."),
    )
    _assert_422(
        logged_in_client.patch(path, json={"lot_rule": "FOQ", "lot_quantity": 0}),
        _value("lot_quantity", "Kvantum må være minst 1."),
    )
    assert input_snapshot(logged_in_client) == before
    response = logged_in_client.patch(path, json={"lot_rule": "FOQ", "lot_quantity": 10})
    assert response.status_code == 200, response.text
    item = _bom_item(logged_in_client, "GIR-220")
    assert (item["lot_rule"], item["lot_quantity"]) == ("FOQ", 10)


def test_fr18_only_qty_per_leaves_item_data(logged_in_client: TestClient) -> None:
    before = _bom_item(logged_in_client, "PLT-900")
    response = logged_in_client.patch(f"{LINES}/SEK-110/PLT-900", json={"qty_per": 7})
    assert response.status_code == 200, response.text
    assert _bom_item(logged_in_client, "PLT-900") == before
    assert _qty_per(logged_in_client, "SEK-110", "PLT-900") == 7
    assert _qty_per(logged_in_client, "STY-310", "PLT-900") == 4


def test_fr18_item_data_through_line_applies_to_all_uses(logged_in_client: TestClient) -> None:
    """Varedataene gjelder varen, så de vises likt under alle tre foreldrene til PLT-900, og
    mengde per på linjen er uendret."""
    response = logged_in_client.patch(f"{LINES}/STY-310/PLT-900", json={"lead_time_weeks": 5})
    assert response.status_code == 200, response.text
    assert response.json()["line"]["qty_per"] == 4
    assert _bom_item(logged_in_client, "PLT-900")["lead_time_weeks"] == 5


def test_fr18_root_item_data_through_items(logged_in_client: TestClient) -> None:
    """Rotnoden har ingen BOM-linje, så varedataene lagres med ``PATCH /api/items``."""
    response = logged_in_client.patch(f"{ITEMS}/RBE-000", json={"lead_time_weeks": 3})
    assert response.status_code == 200, response.text
    assert _bom_item(logged_in_client, "RBE-000")["lead_time_weeks"] == 3


@pytest.mark.parametrize(
    ("body", "field"),
    [
        pytest.param({"qty_per": 1}, "qty_per", id="FR-8-mengde-per-1"),
        pytest.param({"qty_per": 2_147_483_647}, "qty_per", id="FR-8-mengde-per-maks"),
        pytest.param({"lead_time_weeks": 2_147_483_647}, "lead_time_weeks", id="FR-8-ledetid-maks"),
        pytest.param({"lot_rule": "FOQ", "lot_quantity": 1}, "lot_quantity", id="FR-8-kvantum-1"),
        pytest.param(
            {"lot_rule": "FOQ", "lot_quantity": 2_147_483_647},
            "lot_quantity",
            id="FR-8-kvantum-maks",
        ),
    ],
)
def test_fr8_bounds_are_accepted(
    logged_in_client: TestClient, body: dict[str, Any], field: str
) -> None:
    response = logged_in_client.patch(f"{LINES}/SKR-100/SEK-110", json=body)
    assert response.status_code == 200, response.text
    edited = response.json()["line" if field == "qty_per" else "item"]
    assert edited[field] == body[field]


ITEM_DATA_CASES: list[tuple[str, dict[str, Any], Expected]] = [
    (
        "ledetid-negativ",
        {"lead_time_weeks": -1},
        _value("lead_time_weeks", "Ledetid kan ikke være negativ."),
    ),
    (
        "ledetid-10e30",
        {"lead_time_weeks": 10**30},
        _value("lead_time_weeks", "Tallet er for stort."),
    ),
    ("ledetid-desimal", {"lead_time_weeks": 2.5}, _pydantic("int_type", "lead_time_weeks", WHOLE)),
    ("ledetid-tekst", {"lead_time_weeks": "3"}, _pydantic("int_type", "lead_time_weeks", WHOLE)),
    ("ledetid-true", {"lead_time_weeks": True}, _pydantic("int_type", "lead_time_weeks", WHOLE)),
    ("ledetid-null", {"lead_time_weeks": None}, _pydantic("int_type", "lead_time_weeks", WHOLE)),
    ("ukjent-regel", {"lot_rule": "EOQ"}, _value("lot_rule", "Partiregel må være L4L eller FOQ.")),
    ("regel-null", {"lot_rule": None}, _pydantic("string_type", "lot_rule", "Må være tekst.")),
    (
        "kvantum-uten-regel",
        {"lot_quantity": 10},
        _value("lot_quantity", "Kvantum må sendes sammen med partiregel."),
    ),
    (
        "foq-kvantum-null",
        {"lot_rule": "FOQ", "lot_quantity": None},
        _value("lot_quantity", "Kvantum må fylles ut ved FOQ."),
    ),
    (
        "l4l-med-kvantum",
        {"lot_rule": "L4L", "lot_quantity": 25},
        _value("lot_quantity", "Kvantum brukes bare ved FOQ."),
    ),
    (
        "kvantum-10e30",
        {"lot_rule": "FOQ", "lot_quantity": 10**30},
        _value("lot_quantity", "Tallet er for stort."),
    ),
    (
        "kvantum-desimal",
        {"lot_rule": "FOQ", "lot_quantity": 2.5},
        _pydantic("int_type", "lot_quantity", WHOLE),
    ),
    ("tom", {}, [("value_error", ["body"], "Minst ett felt må være med.")]),
]

LINE_CASES: list[tuple[str, dict[str, Any], Expected]] = [
    ("mengde-per-0", {"qty_per": 0}, _value("qty_per", "Mengde per må være minst 1.")),
    ("mengde-per-10e30", {"qty_per": 10**30}, _value("qty_per", "Tallet er for stort.")),
    ("mengde-per-tekst", {"qty_per": "5"}, _pydantic("int_type", "qty_per", WHOLE)),
    ("mengde-per-null", {"qty_per": None}, _pydantic("int_type", "qty_per", WHOLE)),
    (
        "flere-feil",
        {"lot_rule": "FOQ", "lead_time_weeks": -1, "qty_per": 0},
        _value("qty_per", "Mengde per må være minst 1.")
        + _value("lead_time_weeks", "Ledetid kan ikke være negativ.")
        + _value("lot_quantity", "Kvantum må fylles ut ved FOQ."),
    ),
    ("lager-i-linjen", {"on_hand": 1}, _pydantic("extra_forbidden", "on_hand", "Ukjent felt.")),
]


def _invalid_params() -> list[Any]:
    line = f"{LINES}/SEK-110/PLT-900"
    item = f"{ITEMS}/PLT-900"
    return [
        pytest.param(path, body, expected, id=f"FR-8-{route}-{case_id}")
        for case_id, body, expected in ITEM_DATA_CASES
        for route, path in (("bom-linje", line), ("vare", item))
    ] + [
        pytest.param(line, body, expected, id=f"FR-8-bom-linje-{case_id}")
        for case_id, body, expected in LINE_CASES
    ]


@pytest.mark.parametrize(("path", "body", "expected"), _invalid_params())
def test_fr8_invalid_edit_gives_422_and_unchanged_db(
    logged_in_client: TestClient, path: str, body: dict[str, Any], expected: Expected
) -> None:
    before = input_snapshot(logged_in_client)
    _assert_422(logged_in_client.patch(path, json=body), expected)
    assert input_snapshot(logged_in_client) == before


@pytest.mark.parametrize(
    ("path", "message"),
    [
        pytest.param(
            f"{LINES}/SEK-110/SKR-100", "Fant ikke BOM-linjen SEK-110 → SKR-100.", id="snudd-linje"
        ),
        pytest.param(
            f"{LINES}/XYZ/PLT-900", "Fant ikke BOM-linjen XYZ → PLT-900.", id="ukjent-vare"
        ),
    ],
)
def test_fr18_unknown_line_gives_404_before_bounds(
    logged_in_client: TestClient, path: str, message: str
) -> None:
    response = logged_in_client.patch(path, json={"qty_per": 0})
    assert response.status_code == 404
    assert response.json() == {"detail": message}


def test_fr18_requires_login(client: TestClient) -> None:
    assert client.patch(f"{LINES}/SKR-100/SEK-110", json={"qty_per": 5}).status_code == 401


def test_tiltak6_edit_from_other_site_is_rejected(logged_in_client: TestClient) -> None:
    before = input_snapshot(logged_in_client)
    response = logged_in_client.patch(
        f"{LINES}/SKR-100/SEK-110", json={"qty_per": 5}, headers={"Sec-Fetch-Site": "cross-site"}
    )
    assert response.status_code == 403
    assert response.json() == {"detail": FROM_OTHER_SITE}
    assert input_snapshot(logged_in_client) == before
