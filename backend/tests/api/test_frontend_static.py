"""NFR-8, AD-8, AD-12: den bygde frontend serveres fra samme opphav som API-et (story 6.2).

Appen lages med en midlertidig ``dist`` fra ``make_dist``. Filer som finnes, serveres som de er,
en fil som mangler under ``/assets/``, gir 404 (R1 i gjennomgangen), og alle andre stier utenfor
``/api/`` gir ``index.html`` uten mellomlagring (R2). Ukjente stier under ``/api/`` gir
FastAPIs 404 som JSON for alle metoder, også med ``dist`` (funn 1 fra gjennomgangen av PR #39).
Uten ``dist`` starter appen som før.
"""

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from rbe.config import Settings, get_settings
from rbe.main import create_app
from tests.api.support import APP_JS, INDEX_HTML, make_dist

NOT_FOUND = {"detail": "Not Found"}
SECRET = "RBE_SESSION_SECRET=hemmelig"


@pytest.fixture
def db_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    monkeypatch.setenv("RBE_DATABASE_URL", f"sqlite:///{(tmp_path / 'rbe.db').as_posix()}")
    get_settings.cache_clear()


@pytest.fixture
def static_client(tmp_path: Path, db_env: None) -> Iterator[TestClient]:
    """Uinnlogget klient mot en app med ``dist``, og en hemmelig fil ved siden av ``dist``."""
    dist = make_dist(tmp_path)
    (tmp_path / ".env").write_text(SECRET, encoding="utf-8")
    (tmp_path / "backend").mkdir()
    (tmp_path / "backend" / ".env").write_text(SECRET, encoding="utf-8")
    with TestClient(create_app(frontend_dist=dist)) as client:
        yield client


@pytest.mark.parametrize(
    "path", ["/", "/mrp/MOT-210", "/forslag?x=1", "/finnes-ikke.js", "/assets"]
)
def test_nfr8_paths_outside_api_give_index_html(static_client: TestClient, path: str) -> None:
    """Rot, dype lenker og andre stier utenfor ``/assets/`` gir ``index.html`` uten innlogging
    (AD-12), og nettleseren skal spørre etter den på nytt hver gang (R2)."""
    response = static_client.get(path)
    assert response.status_code == 200
    assert response.text == INDEX_HTML
    assert response.headers["content-type"].startswith("text/html")
    assert response.headers["cache-control"] == "no-cache"


@pytest.mark.parametrize("path", ["/assets/finnes-ikke.js", "/assets/", "/assets/a/b.css"])
def test_nfr8_missing_assets_give_404(static_client: TestClient, path: str) -> None:
    """R1: en fil som mangler under ``/assets/``, gir 404, ikke HTML som JavaScript."""
    response = static_client.get(path)
    assert response.status_code == 404
    assert response.json() == NOT_FOUND


def test_nfr8_head_on_root(static_client: TestClient) -> None:
    response = static_client.head("/")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")


@pytest.mark.parametrize(
    ("path", "content_type", "body"),
    [
        ("/assets/app.js", "text/javascript", APP_JS),
        ("/favicon.svg", "image/svg+xml", "<svg/>"),
    ],
)
def test_nfr8_files_are_served_as_they_are(
    static_client: TestClient, path: str, content_type: str, body: str
) -> None:
    response = static_client.get(path)
    assert response.status_code == 200
    assert response.text == body
    assert response.headers["content-type"].startswith(content_type)


@pytest.mark.parametrize(
    "path",
    [
        "/..%2fbackend%2f.env",
        "/..%2f.env",
        "/%2e%2e/.env",
        "/%2e%2e/backend/.env",
        "/assets/..%2f..%2f.env",
        "/..%5c.env",
    ],
)
def test_nfr8_no_files_outside_dist(static_client: TestClient, path: str) -> None:
    """``..`` i stien gir aldri en fil utenfor ``dist``, bare ``index.html`` eller 404."""
    response = static_client.get(path)
    assert SECRET not in response.text
    assert response.status_code == 404 or response.text == INDEX_HTML


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("GET", "/api/finnes-ikke"),
        ("GET", "/api"),
        ("GET", "/api/"),
        ("GET", "/api/mrp-runs/latest/finnes-ikke"),
        ("HEAD", "/api/finnes-ikke"),
        ("POST", "/api/finnes-ikke"),
        ("DELETE", "/api/finnes-ikke"),
    ],
)
def test_ad8_unknown_api_paths_give_json_404_with_dist(
    static_client: TestClient, method: str, path: str
) -> None:
    """Funn 1 fra PR #39: den statiske ruten fanger aldri ``/api/…``."""
    response = static_client.request(method, path)
    assert response.status_code == 404
    if method != "HEAD":
        assert response.json() == NOT_FOUND


@pytest.mark.parametrize(("method", "path"), [("GET", "/api/finnes-ikke"), ("POST", "/api")])
def test_ad8_unknown_api_paths_same_without_dist(
    tmp_path: Path, db_env: None, method: str, path: str
) -> None:
    """Svaret under ``/api/`` er det samme uten ``dist``, så frontend endrer ikke API-et."""
    with TestClient(create_app(frontend_dist=tmp_path / "ingen-dist")) as client:
        response = client.request(method, path)
    assert response.status_code == 404
    assert response.json() == NOT_FOUND


def test_nfr8_paths_beginning_with_api_letters_are_frontend(static_client: TestClient) -> None:
    """Bare ``api`` og ``api/…`` er unntatt, ikke stier som bare begynner på bokstavene."""
    assert static_client.get("/apiary").text == INDEX_HTML


def test_nfr8_without_dist_starts_as_before(tmp_path: Path, db_env: None) -> None:
    """En ny klone uten bygd frontend: appen starter, og ``/`` gir 404 som før."""
    with TestClient(create_app(frontend_dist=tmp_path / "ingen-dist")) as client:
        assert client.get("/api/health").status_code == 200
        response = client.get("/")
    assert response.status_code == 404
    assert response.json() == NOT_FOUND


def test_nfr8_dist_without_index_is_not_served(tmp_path: Path, db_env: None) -> None:
    """En halvferdig ``dist`` uten ``index.html`` gir ingen frontend-rute."""
    dist = tmp_path / "dist"
    dist.mkdir()
    with TestClient(create_app(frontend_dist=dist)) as client:
        assert client.get("/").status_code == 404


def test_nfr8_login_works_with_dist(static_client: TestClient) -> None:
    """Innloggingen og API-et virker som før når frontend serveres fra samme app."""
    response = static_client.post("/api/auth/login", json={"username": "demo", "password": "demo"})
    assert response.status_code == 200
    assert static_client.get("/api/auth/me").json() == {"username": "demo"}
