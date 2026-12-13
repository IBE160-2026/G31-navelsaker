"""Den bygde frontend fra samme opphav som API-et (AD-12, NFR-8).

Én rute for ``GET`` og ``HEAD`` utenfor ``/api/``. Filer som finnes i ``dist``, serveres som de
er, og alle andre stier gir ``index.html``, så React Router tar over. Stien passer aldri med
``api`` eller ``api/…`` (stikonverteringen ``frontend``), så ukjente stier under ``/api/`` får
FastAPIs vanlige 404 som JSON for alle metoder, ikke ``index.html`` (funn 1 fra PR #39).
Rutetesten i ``test_routes_require_login.py`` godtar akkurat denne ruten utenfor ``/api/``.
"""

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from starlette.convertors import Convertor, register_url_convertor

FRONTEND_ROUTE = "/{path:frontend}"


class FrontendPathConvertor(Convertor[str]):
    """Som ``path``, men aldri ``api`` eller noe under ``api/``."""

    regex = r"(?!api(?:/|$)).*"

    def convert(self, value: str) -> str:
        return value

    def to_string(self, value: str) -> str:
        return value


register_url_convertor("frontend", FrontendPathConvertor())


def add_frontend(app: FastAPI, dist: Path) -> None:
    """Legg til ruten for ``dist``. Kalles sist, så alle ruter under ``/api/`` går foran."""
    root = dist.resolve()
    index = root / "index.html"

    @app.api_route(FRONTEND_ROUTE, methods=["GET", "HEAD"], include_in_schema=False)
    def frontend(path: str) -> FileResponse:
        candidate = (root / path).resolve()
        # resolve() og is_relative_to hindrer at «..» gir filer utenfor dist.
        if candidate.is_relative_to(root) and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(index)
