"""NFR-8, AD-9, AD-12: ``render.yaml``, ``Dockerfile`` og ``.dockerignore`` passer sammen (6.2).

Docker kjøres ikke i testene, og imaget bygges bare på Render. Testene leser derfor filene og
sjekker vedtakene i specen: navn, region, plan, helsesjekk og domene, at ``RBE_HTTPS_ONLY`` er
``"true"`` (funn 5 fra gjennomgangen av PR #39), at nøkkelen lages av Render, og at de faste
stiene finnes i repoet slik Dockerfila kopierer det til ``/app``.
"""

from pathlib import Path
from typing import Any

import pytest
import yaml

from rbe.config import FRONTEND_DIST

REPO_DIR = Path(__file__).resolve().parents[2]
IMAGE_ROOT = "/app/"


def _dockerfile_lines() -> list[str]:
    """Linjene i Dockerfila med mellomrom slått sammen, uten kommentarer."""
    text = (REPO_DIR / "Dockerfile").read_text(encoding="utf-8")
    return [" ".join(line.split()) for line in text.splitlines() if not line.startswith("#")]


def _copy_targets() -> dict[str, str]:
    """Kilde → mål for hver ``COPY`` i Dockerfila, uten flagg som ``--chown``."""
    targets: dict[str, str] = {}
    for line in _dockerfile_lines():
        words = line.split()
        if words[:1] == ["COPY"]:
            args = [w for w in words[1:] if not w.startswith("--") or w.startswith("--from=")]
            *sources, target = [w for w in args if not w.startswith("--from=")]
            for source in sources:
                targets[source] = target
    return targets


@pytest.fixture(scope="module")
def service() -> dict[str, Any]:
    blueprint = yaml.safe_load((REPO_DIR / "render.yaml").read_text(encoding="utf-8"))
    (web,) = blueprint["services"]
    return web


@pytest.fixture(scope="module")
def env(service: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {var["key"]: var for var in service["envVars"]}


def test_ad12_service_matches_decisions(service: dict[str, Any]) -> None:
    """Vedtak 1 og 2, og at tjenesten følger branchen til Blueprinten (vedtak 3)."""
    assert service["type"] == "web"
    assert service["runtime"] == "docker"
    assert service["name"] == "redballexpress"
    assert service["region"] == "frankfurt"
    assert service["plan"] == "free"
    assert service["healthCheckPath"] == "/api/health"
    assert service["domains"] == ["redballexpress.no"]
    assert service["dockerfilePath"] == "./Dockerfile"
    assert "branch" not in service
    assert (REPO_DIR / service["dockerfilePath"]).is_file()


def test_ad12_https_only_is_true(env: dict[str, dict[str, Any]]) -> None:
    """Funn 5 fra PR #39: strengen ``"true"``, ikke YAML-verdien ``true``."""
    assert env["RBE_HTTPS_ONLY"]["value"] == "true"


def test_ad9_session_secret_generated_by_render(env: dict[str, dict[str, Any]]) -> None:
    assert env["RBE_SESSION_SECRET"] == {"key": "RBE_SESSION_SECRET", "generateValue": True}


def test_ad9_only_known_variables(env: dict[str, dict[str, Any]]) -> None:
    assert set(env) == {
        "RBE_SESSION_SECRET",
        "RBE_HTTPS_ONLY",
        "RBE_FIXTURE_PATH",
        "RBE_DATABASE_URL",
    }


def test_ad12_fixed_paths_exist_in_image(env: dict[str, dict[str, Any]]) -> None:
    """Stiene under ``/app`` svarer til repoet, som Dockerfila kopierer dit."""
    fixture = env["RBE_FIXTURE_PATH"]["value"]
    assert fixture.startswith(IMAGE_ROOT)
    assert (REPO_DIR / fixture.removeprefix(IMAGE_ROOT)).is_file()

    database = env["RBE_DATABASE_URL"]["value"]
    assert database.startswith(f"sqlite:///{IMAGE_ROOT}backend/data/")

    copies = _copy_targets()
    assert copies["testdata"] == f"{IMAGE_ROOT}testdata"
    assert f"WORKDIR {IMAGE_ROOT}backend" in _dockerfile_lines()


def test_ad12_frontend_dist_where_the_app_looks() -> None:
    """R3: Dockerfila legger det bygde frontend der ``rbe.config.FRONTEND_DIST`` peker i imaget.

    ``conftest.py`` peker ``rbe.main.FRONTEND_DIST`` bort, men ikke ``rbe.config``.
    """
    assert FRONTEND_DIST.relative_to(REPO_DIR).as_posix() == "frontend/dist"
    expected = f"{IMAGE_ROOT}{FRONTEND_DIST.relative_to(REPO_DIR).as_posix()}"
    assert _copy_targets()[expected] == expected


def test_ad12_app_trusts_render_proxy() -> None:
    """R4: ``fastapi run`` leser ``X-Forwarded-Proto`` fra Render, og lytter på ``PORT``."""
    (cmd,) = [line for line in _dockerfile_lines() if line.startswith("CMD")]
    assert "fastapi run src/rbe/main.py" in cmd
    assert "--port ${PORT:-10000}" in cmd
    assert "--proxy-headers" in cmd
    assert "--forwarded-allow-ips='*'" in cmd


def test_ad9_secrets_and_local_data_stay_out_of_image() -> None:
    """``backend/.env`` og den lokale databasen kommer ikke med i imaget (NFR-2)."""
    ignored = (REPO_DIR / ".dockerignore").read_text(encoding="utf-8").splitlines()
    assert {"**/.env", "**/.env.*", "backend/data", "**/node_modules", "**/.venv"} <= set(ignored)
