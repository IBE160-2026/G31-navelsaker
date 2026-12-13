"""AD-8, FR-1: alle ``/api``-ruter krever innlogging, utenom unntakslista.

Testen går gjennom ``app.routes``. FastAPI 0.165 legger en inkludert ruter inn som ett objekt,
så rutene og avhengighetene de får fra ``include_router`` hentes med ``iter_route_contexts``.
For hver rute under ``/api`` som ikke er unntatt, sjekkes at ``require_user`` finnes i
avhengighetstreet, og at et kall uten innlogging gir 401. En ny rute som glemmer innloggingen,
får dermed testen til å feile og nevne ruten. Ingen ruter får ligge utenfor ``/api/``, så
FastAPIs ``/docs``, ``/redoc`` og ``/openapi.json`` er skrudd av, og en ny rute utenfor
``/api/`` blir fanget. Med en bygd frontend finnes akkurat én rute utenfor ``/api/``, den
statiske ruten fra ``rbe.api.frontend`` (AD-12, story 6.2).
"""

import re
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.dependencies.models import Dependant
from fastapi.routing import APIRoute, RouteContext, iter_route_contexts
from fastapi.testclient import TestClient

from rbe.api.deps import CurrentUser, require_user
from rbe.api.frontend import FRONTEND_ROUTE
from rbe.config import Settings, get_settings
from rbe.main import create_app
from tests.api.support import make_dist

PUBLIC_ROUTES = {("GET", "/api/health"), ("POST", "/api/auth/login")}


def _depends_on_require_user(dependant: Dependant) -> bool:
    return any(
        dep.call is require_user or _depends_on_require_user(dep) for dep in dependant.dependencies
    )


def api_routes(client: TestClient) -> list[RouteContext]:
    """Alle ``APIRoute`` under ``/api``, med stien og avhengighetene fra ``include_router``."""
    return [
        route
        for route in iter_route_contexts(client.app.routes)
        if isinstance(route.original_route, APIRoute) and route.path.startswith("/api")
    ]


def find_open_routes(client: TestClient) -> list[str]:
    """Gi rutene under ``/api`` som ikke er unntatt og som ikke krever innlogging."""
    problems: list[str] = []
    for route in api_routes(client):
        for method in sorted(route.methods):
            if (method, route.path) in PUBLIC_ROUTES:
                continue
            name = f"{method} {route.path}"
            if not _depends_on_require_user(route.dependant):
                problems.append(f"{name}: mangler require_user")
            url = re.sub(r"\{[^}]+\}", "1", route.path)  # Stiparametre får en dummyverdi.
            status = client.request(method, url).status_code
            if status != 401:
                problems.append(f"{name}: ga {status} uten innlogging, ikke 401")
    return problems


def routes_outside_api(client: TestClient) -> list[str]:
    """Alle ruter, også FastAPIs egne, som ikke ligger under ``/api/``."""
    return sorted(
        route.path
        for route in iter_route_contexts(client.app.routes)
        if not route.path.startswith("/api/")
    )


def test_ad8_all_api_routes_require_login(client: TestClient) -> None:
    assert find_open_routes(client) == []


def test_ad8_public_routes_exist(client: TestClient) -> None:
    """Unntakslista skal bare inneholde ruter som finnes."""
    routes = {(method, route.path) for route in api_routes(client) for method in route.methods}
    assert PUBLIC_ROUTES <= routes
    assert {"/api/auth/me", "/api/auth/logout"} <= {path for _, path in routes}


def test_ad8_route_check_finds_open_route(client: TestClient) -> None:
    """Sjekken fanger en rute under ``/api`` som er lagt til uten ``require_user``."""

    @client.app.get("/api/open-items/{item_id}")
    def open_route(item_id: str) -> dict[str, str]:
        return {"item_id": item_id}

    assert find_open_routes(client) == [
        "GET /api/open-items/{item_id}: mangler require_user",
        "GET /api/open-items/{item_id}: ga 200 uten innlogging, ikke 401",
    ]


def test_ad8_current_user_without_require_user_gives_401() -> None:
    """Reserveveien: en rute med ``CurrentUser`` på en ruter uten ``require_user`` avviser."""
    app = FastAPI()

    @app.get("/api/whoami")
    def whoami(user: CurrentUser) -> dict[str, str]:
        return {"username": user.username}

    response = TestClient(app).get("/api/whoami")
    assert response.status_code == 401
    assert response.json() == {"detail": "Du er ikke logget inn."}


def test_ad8_no_routes_outside_api(client: TestClient) -> None:
    assert routes_outside_api(client) == []


def test_ad8_api_docs_are_disabled(client: TestClient) -> None:
    """``/docs``, ``/redoc`` og ``/openapi.json`` finnes ikke (retrospektiven av epic 1, R4)."""
    for path in ("/docs", "/redoc", "/openapi.json"):
        assert client.get(path).status_code == 404, path


def test_ad8_route_check_finds_route_outside_api(client: TestClient) -> None:
    """Sjekken fanger en rute som er lagt til utenfor ``/api/``."""

    @client.app.get("/status")
    def status_route() -> dict[str, str]:
        return {"status": "ok"}

    assert routes_outside_api(client) == ["/status"]


@pytest.fixture
def client_with_dist(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """Som ``client``, men med en bygd frontend (AD-12)."""
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("RBE_DATABASE_URL", f"sqlite:///{(tmp_path / 'rbe.db').as_posix()}")
    get_settings.cache_clear()
    with TestClient(create_app(frontend_dist=make_dist(tmp_path))) as test_client:
        yield test_client


def test_ad8_only_frontend_route_outside_api_with_dist(client_with_dist: TestClient) -> None:
    """Med ``dist`` godtas akkurat den statiske ruten utenfor ``/api/`` (AD-8, endret i AD-12)."""
    assert routes_outside_api(client_with_dist) == [FRONTEND_ROUTE]


def test_ad8_all_api_routes_require_login_with_dist(client_with_dist: TestClient) -> None:
    """Den statiske ruten åpner ingen ruter under ``/api/`` (funn 1 fra PR #39)."""
    assert find_open_routes(client_with_dist) == []


def test_ad8_route_check_finds_extra_route_with_dist(client_with_dist: TestClient) -> None:
    """En ny rute utenfor ``/api/`` blir fanget også når den statiske ruten finnes."""

    @client_with_dist.app.get("/status")
    def status_route() -> dict[str, str]:
        return {"status": "ok"}

    assert routes_outside_api(client_with_dist) == sorted([FRONTEND_ROUTE, "/status"])
