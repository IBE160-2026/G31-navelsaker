"""AD-8, tiltak 6 fra retrospektiven av epic 1 (R6): skrivende kall fra andre sider avvises.

``SameSite=Lax`` skiller ikke porter på ``localhost``, så vernet bygger på ``Sec-Fetch-Site``,
som nettleseren setter selv. TestClient sender ikke headeren, så testene setter den. Rutetesten
fanger ikke endringer i middlewaren, så denne fila er vernet. Gjelder også FR-9 og FR-1.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from rbe.api.cross_site import FROM_OTHER_SITE
from rbe.db.models import MrpRunRow

REJECTED = ["same-site", "cross-site", "Cross-Site"]
ALLOWED = ["same-origin", "none", None]


def _headers(site: str | None) -> dict[str, str]:
    return {} if site is None else {"Sec-Fetch-Site": site}


def _run_count(client: TestClient) -> int:
    with client.app.state.sessionmaker() as session:
        return session.scalar(select(func.count()).select_from(MrpRunRow)) or 0


@pytest.mark.parametrize("site", REJECTED)
def test_tiltak6_fr9_run_from_other_site_is_rejected(
    logged_in_client: TestClient, site: str
) -> None:
    response = logged_in_client.post("/api/mrp-runs", headers=_headers(site))
    assert response.status_code == 403
    assert response.json() == {"detail": FROM_OTHER_SITE}
    assert _run_count(logged_in_client) == 0


@pytest.mark.parametrize("site", ALLOWED, ids=["same-origin", "none", "uten-header"])
def test_tiltak6_fr9_run_from_own_page_is_allowed(
    logged_in_client: TestClient, site: str | None
) -> None:
    response = logged_in_client.post("/api/mrp-runs", headers=_headers(site))
    assert response.status_code == 201, response.text
    assert _run_count(logged_in_client) == 1


@pytest.mark.parametrize("site", REJECTED)
def test_tiltak6_fr1_logout_from_other_site_is_rejected(
    logged_in_client: TestClient, site: str
) -> None:
    """En annen side kan ikke logge brukeren ut. Sesjonen er urørt etterpå."""
    response = logged_in_client.post("/api/auth/logout", headers=_headers(site))
    assert response.status_code == 403
    assert logged_in_client.get("/api/auth/me").status_code == 200


@pytest.mark.parametrize("site", REJECTED)
def test_tiltak6_fr1_login_from_other_site_is_rejected(client: TestClient, site: str) -> None:
    """En annen side kan ikke logge nettleseren inn som en bruker den velger."""
    response = client.post(
        "/api/auth/login", json={"username": "demo", "password": "demo"}, headers=_headers(site)
    )
    assert response.status_code == 403
    assert "set-cookie" not in response.headers
    assert client.get("/api/auth/me").status_code == 401


@pytest.mark.parametrize("method", ["PUT", "PATCH", "DELETE", "PROPFIND"])
def test_tiltak6_other_unsafe_methods_are_rejected(
    logged_in_client: TestClient, method: str
) -> None:
    """Alle metoder utenom GET, HEAD og OPTIONS avvises før rutingen, også ukjente metoder."""
    response = logged_in_client.request(method, "/api/mrp-runs", headers=_headers("cross-site"))
    assert response.status_code == 403


@pytest.mark.parametrize("site", REJECTED)
def test_tiltak6_reads_from_other_site_are_untouched(
    logged_in_client: TestClient, site: str
) -> None:
    """Lesing endrer ingenting og slippes gjennom. Svaret kan ikke leses av en annen side uten
    CORS."""
    assert logged_in_client.get("/api/mrp-runs/latest", headers=_headers(site)).status_code == 200
    assert logged_in_client.get("/api/auth/me", headers=_headers(site)).status_code == 200


@pytest.mark.parametrize("method", ["HEAD", "OPTIONS"])
def test_tiltak6_safe_methods_from_other_site_pass(
    logged_in_client: TestClient, method: str
) -> None:
    """HEAD og OPTIONS endrer ingenting og når rutingen (405 eller 200, ikke 403)."""
    response = logged_in_client.request(
        method, "/api/mrp-runs/latest", headers=_headers("cross-site")
    )
    assert response.status_code != 403
