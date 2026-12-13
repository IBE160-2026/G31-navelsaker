---
title: 'Story 6.2: Appen på nett'
type: 'feature'
created: '2026-12-13'
status: 'in-progress'
baseline_commit: '014e049'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/planning-artifacts/architecture/architecture-Red Ball Express-2026-11-24/ARCHITECTURE-SPINE.md'
  - '{project-root}/_bmad-output/planning-artifacts/sprint-change-proposal-2026-12-11.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Sensor kan bare prøve appen ved å installere uv og Node og starte to prosesser (NFR-8).

**Approach:** FastAPI serverer den bygde frontend utenfor `/api/`, cookien får `Secure` med `RBE_HTTPS_ONLY=true`, og en `Dockerfile` og `render.yaml` gir én tjeneste på Render med domenet `redballexpress.no` (AD-12). Lokal kjøring er uendret.

## Boundaries & Constraints

**Always:**
- **Krav:** NFR-8, FR-1, FR-2, AD-8, AD-9, AD-12.
- **Vedtak 1 (Thobias, 2026-12-13):** tjenesten heter `redballexpress`, med region `frankfurt` og plan `free`.
- **Vedtak 2 (Thobias, 2026-12-13):** eget domene `redballexpress.no`. Thobias kjøper det hos Domeneshop. Domenet står under `domains` i `render.yaml`, og Render legger til `www` som videresending. `redballexpress.onrender.com` virker fortsatt.
- **Vedtak 3 (Thobias, 2026-12-13):** tjenesten opprettes fra story-branchen etter push, så nettstegene prøves før gjennomgangen og dokumentasjonscommiten. Etter flettingen kobles den til `main`. Dokumentasjonen til Render sier ikke at branchen til en Blueprint kan byttes. Går det ikke, slettes Blueprinten og tjenesten, og de lages på nytt fra `main`.
- **Vedtak 4 (Thobias, 2026-12-13):** oppsettet på Render (A–E) og nettstegene står i en ny seksjon i `docs/testplan.md`. README får bare delen «Prøv på nett» for sensor.
- **Rekkefølge:** kode → kodegjennomgang og retting → push og PR → oppsett C–E og nettstegene (Thobias, ett steg om gangen) → walkthrough og retting → dokumentasjonscommit → Thobias fletter → tjenesten kobles til `main`, og helsesjekk og innlogging prøves på nytt. Den siste prøven føres i spec-commiten for 6.3.
- **Stier i imaget:** repoet ligger i `/app`, så `REPO_DIR` blir `/app`. `RBE_FIXTURE_PATH=/app/testdata/testfartoy-v1/input.json` og `RBE_DATABASE_URL=sqlite:////app/backend/data/rbe.db` står likevel i `render.yaml` (AD-12). `RBE_SESSION_SECRET` har `generateValue: true` og ingen verdi i repoet. `RBE_HTTPS_ONLY` er `"true"` som streng.
- **Den statiske ruten** er én rute for `GET` og `HEAD`, registrert sist i `create_app()` og bare når `dist/index.html` finnes. Mappa gis til `create_app()` som parameter med `REPO_DIR / "frontend/dist"` som standard, så testene kan bruke en midlertidig mappe. Ingen ny miljøvariabel.

**Never:**
- Ingen endring i `rbe.mrp`, fasiten, kontraktfilene, frontendkoden eller Vite-proxyen. Ingen nye pakker i imaget eller i `uv.lock`. `pyyaml` finnes allerede i låsefila (via `uvicorn[standard]`), og føres i `dev`-gruppen med samme versjon, så testen ikke hviler på en indirekte avhengighet.
- Ikke rør det 6.1 eier: seksjonene som finnes i `docs/testplan.md`, og `docs/sporbarhet.md`. Ikke start servere mens 6.1 har en økt i gang (vedtak 10 i 6.1).
- `backend/.env`, `.venv`, `node_modules` og `backend/data` kommer ikke med i imaget (`.dockerignore`).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Rot | `dist` med `index.html` og `assets/app.js`, `GET /` og `HEAD /` | 200 med `index.html`, uten innlogging | – |
| Dyp lenke | `GET /mrp/MOT-210`, `GET /forslag?x=1` | 200 med `index.html` | – |
| Fil | `GET /assets/app.js`, `GET /favicon.svg` | Fila med riktig `content-type` | – |
| Ukjent fil | `GET /assets/finnes-ikke.js` | `index.html` (AD-12: alle andre stier) | – |
| Ut av mappa | `GET /..%2fbackend%2f.env`, `GET /%2e%2e/%2e%2e/README.md` | Aldri en fil utenfor `dist`. `index.html` eller 404 | – |
| Ukjent API (funn 1) | `dist` finnes, `GET /api/finnes-ikke`, `GET /api`, `POST /api/finnes-ikke` | 404 med `{"detail": "Not Found"}`, aldri `index.html`. Samme svar som uten `dist` | – |
| API krever innlogging | `dist` finnes | Alle ruter under `/api/` gir 401 uten innlogging, utenom de to unntakene | – |
| Rutetesten | `dist` finnes / mangler | Utenfor `/api/` finnes akkurat den statiske ruten / ingen ruter | En ekstra rute utenfor `/api/` feiler testen |
| Uten `dist` | Ny klone, testene | Appen starter, `GET /` gir 404 som før, og alle tester består | – |
| Secure | `RBE_HTTPS_ONLY=true`, innlogging | `set-cookie` for `rbe_session` har `Secure`. Uten variabelen har den det ikke | – |
| render.yaml (funn 5) | `render.yaml` lest med `yaml.safe_load` | `RBE_HTTPS_ONLY` er `"true"`. Navn, region, plan, `healthCheckPath: /api/health`, `domains` og `generateValue` for nøkkelen er som i vedtakene. Fasitstien uten `/app/` finnes i repoet | – |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/main.py` -- `create_app()` tar `frontend_dist`. `SessionMiddleware` får `https_only=settings.https_only` i stedet for `False`. Den statiske ruten løser stien med `resolve()` og sjekker at den ligger under `dist` før `FileResponse`. Stier som er `api` eller begynner med `api/`, gir `HTTPException(404)`. Uten egen behandling gir en `POST` mot en `GET`-rute 405, så `POST /api/finnes-ikke` må prøves.
- `backend/src/rbe/config.py` -- `https_only: bool = False` (AD-9). `REPO_DIR` gir standardstien til `dist`.
- `backend/.env.example` -- `RBE_HTTPS_ONLY` med forklaring.
- `backend/tests/api/test_routes_require_login.py` -- `routes_outside_api` og `test_ad8_no_routes_outside_api`. Nye tester med `dist`: akkurat den statiske ruten utenfor `/api/`, og `find_open_routes` er fortsatt tom.
- `backend/tests/conftest.py` -- fixturen `client` bygger `create_app()`. Den nye fila lager sin egen app med en midlertidig `dist`.
- `backend/tests/api/test_auth.py` -- mønsteret for innlogging og `set-cookie`.
- `backend/src/rbe/db/session.py:16` -- lager mappa for SQLite-fila, så `/app/backend/data` trenger ikke lages i Dockerfila.
- `docs/testplan.md` -- seksjonene slutter med «Startside og meny». Den nye seksjonen legges sist. 6.1 endrer fila samtidig, så den flettes ved PR-en.

## Tasks & Acceptance

**Execution:**
- [x] `config.py`, `main.py`, `.env.example` -- `https_only` og den statiske ruten etter matrisen -- NFR-8, AD-8, AD-9.
- [x] `backend/tests/api/test_frontend_static.py` (ny) -- matriseradene for rot, dyp lenke, fil, ukjent fil, ut av mappa, ukjent API og uten `dist`. Vaktprøve: uten sjekken for `api/` feiler testen for funn 1 -- NFR-8, AD-8.
- [x] `test_routes_require_login.py`, `test_auth.py` -- rutetesten med og uten `dist`, og `Secure` med og uten `RBE_HTTPS_ONLY` -- FR-1, AD-8.
- [x] `Dockerfile`, `.dockerignore`, `render.yaml` i repoets rot -- to steg etter AD-12: `node:26` med `npm ci` og `npm run build`, så `ghcr.io/astral-sh/uv` med Python 3.14, `uv sync --frozen --no-dev` og `fastapi run src/rbe/main.py --host 0.0.0.0 --port ${PORT:-10000}`. `render.yaml` etter vedtak 1 og 2 med `autoDeployTrigger: commit` og uten `branch` (følger Blueprinten, vedtak 3) -- NFR-8.
- [x] `backend/pyproject.toml`, `backend/tests/test_render_yaml.py` (ny) -- `pyyaml` i `dev`, og raden for `render.yaml` i matrisen -- AD-9, AD-12.
- [x] `docs/testplan.md` -- ny seksjon «Nettversjon på Render (6.2)». Oppsett: A konto og B GitHub (gjort 2026-12-13, venter på godkjenning fra eieren av IBE160-2026), C Blueprint fra story-branchen, D miljøvariablene, E DNS hos Domeneshop (`A` for `redballexpress.no` til `216.24.57.1`, `CNAME` for `www` til `redballexpress.onrender.com`, ingen `AAAA`) og **Verify** under Custom Domains. Steg: `/api/health`, innlogging med demo/demo, `Secure` på `rbe_session` i utviklerverktøyene, «Kjør MRP», F5 på `/mrp/MOT-210`, `/api/finnes-ikke`, «Tilbakestill til testdata», `www.redballexpress.no` videresendes, og http gir https. Hvert steg har side og plassering.
- [x] `README.md` -- «Prøv på nett» med `https://redballexpress.no`, demo/demo, at dataene nullstilles ved omstart, at første besøk kan ta opptil et minutt, at alle kan endre dataene, og at lokal kjøring er veien for testene. Statuslinjen nevner nettversjonen.
- [x] `ARCHITECTURE-SPINE.md` -- AD-12: domenet fra vedtak 2 og planen for branchen fra vedtak 3. `epics.md` -- «Tester»-linja for story 6.2 får testfilene (sporbarhetstabellen har bare rader for FR).
- [ ] Media -- `docs/media/<dato>-innlogging-pa-nett.png` fra Thobias sitt opptak, med adressefeltet beskåret bort og URL-en nevnt i teksten.

**Acceptance Criteria:**
- Gitt tjenesten fra story-branchen, når nettstegene gjennomføres på `https://redballexpress.no`, så har hvert steg OK med dato og commit i testplanen.
- Gitt at Render ikke bygger imaget, så rettes `Dockerfile` på branchen og bygges på nytt. Specen skrives ikke om etter det Render godtar.

## Implementation Notes

- Commits: spec `2f3d3a7`, backend `a5c5374`, Dockerfile og `render.yaml` `d8200c5`.
- **Stikonvertering i stedet for en sjekk i ruten:** en `GET`-rute på `/{path:path}` gir 405, ikke 404, på `POST /api/finnes-ikke`, fordi stien passer og bare metoden ikke gjør det. Ruten bruker derfor stikonverteringen `frontend` med `(?!api(?:/|$)).*`, så stier under `/api/` aldri passer, og FastAPIs vanlige 404 gjelder for alle metoder.
- **Testene peker `FRONTEND_DIST` bort** (autouse i `conftest.py`). Uten det ville rutetesten gitt ulikt svar på en maskin med `frontend/dist` bygd. `create_app()` leser derfor standarden når den kalles. Prøven med ekte `dist` er gjort med `TestClient` (Verification), ikke som test, fordi en test som bare kan kjøres etter et bygg ville vært en skip (SM-1).
- **Vaktprøver:** uten unntaket for `api` i stikonverteringen feiler 7 tester for funn 1. Uten `is_relative_to` feiler 4 tester for stier ut av `dist`. Med `value: true` uten anførselstegn i `render.yaml` feiler testen for funn 5.
- `tsc -b` i bygget typesjekker også testene, som leser JSON i `testdata/`, så Dockerfila kopierer `testdata/` også inn i byggesteget for frontend.
- Backend: 1072 tester består (1037 før), ruff uten funn. Docker er ikke installert her, så imaget bygges første gang på Render.

## Verification

**Commands:**
- `uv run python -m pytest`, `uv run python -m ruff check`, `uv run python -m ruff format --check` (i `backend/`) -- alt består, også uten `frontend/dist`
- `npm run build` (i `frontend/`), så `create_app()` med ekte `dist` gjennom `TestClient` -- `/`, `/mrp/MOT-210` og en fil i `assets/` gir 200, og `GET` og `POST /api/finnes-ikke` gir 404 som JSON
- Byggeloggen på Render -- begge stegene i Dockerfila fullfører, og helsesjekken går grønt

**Manual checks:**
- Nettstegene i testplanen, gjennomført av Thobias.
