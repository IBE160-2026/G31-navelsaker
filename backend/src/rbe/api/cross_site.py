"""Vern mot skrivende forespørsler fra andre sider (AD-8, tiltak 6 fra epic 1, R6).

``SameSite=Lax`` skiller ikke mellom porter på ``localhost``, så en annen lokal side kan sende
en POST med sesjonscookien. Nettleseren merker hver forespørsel med ``Sec-Fetch-Site``, som en
side ikke kan endre. Alle metoder utenom ``GET``, ``HEAD`` og ``OPTIONS`` avvises når den er
``cross-site`` eller ``same-site``, så også en ny skrivende metode er dekket.
``same-origin`` (frontend gjennom Vite-proxyen), ``none`` (brukeren selv) og manglende header
(ikke en nettleser, f.eks. TestClient eller curl) slippes gjennom.
"""

from starlette.requests import Request
from starlette.responses import JSONResponse, Response
from starlette.types import ASGIApp, Receive, Scope, Send

FROM_OTHER_SITE = "Forespørselen kom fra en annen side."
SAFE_METHODS = frozenset({"GET", "HEAD", "OPTIONS"})
REJECTED_SITES = frozenset({"cross-site", "same-site"})


class RejectCrossSiteWrites:
    """ASGI-middleware som gir 403 på skrivende forespørsler fra en annen side."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] == "http" and _from_other_site(Request(scope)):
            response: Response = JSONResponse({"detail": FROM_OTHER_SITE}, status_code=403)
            await response(scope, receive, send)
            return
        await self.app(scope, receive, send)


def _from_other_site(request: Request) -> bool:
    site = request.headers.get("sec-fetch-site", "").strip().lower()
    return request.method not in SAFE_METHODS and site in REJECTED_SITES
