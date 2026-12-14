---
title: 'Story 6.2: Appen på nett'
type: 'feature'
created: '2026-12-13'
status: 'in-review'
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
| Ukjent fil | `GET /assets/finnes-ikke.js`, `GET /finnes-ikke.js` | 404 som JSON under `/assets/` (endret, se Spec Change Log). `index.html` med `Cache-Control: no-cache` utenfor | – |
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
- [x] `docs/testplan.md` -- ny seksjon «Nettversjon på Render (6.2)». Oppsett: A konto og B GitHub (gjort 2026-12-13, venter på godkjenning fra eieren av IBE160-2026), C Blueprint fra story-branchen, D miljøvariablene, E DNS hos registraren (`A` for `redballexpress.no` til `216.24.57.1`, `CNAME` for `www` til `redballexpress.onrender.com`, ingen `AAAA`) og **Verify** under Custom Domains. Steg: `/api/health`, innlogging med demo/demo, `Secure` på `rbe_session` i utviklerverktøyene, «Kjør MRP», F5 på `/mrp/MOT-210`, `/api/finnes-ikke`, «Tilbakestill til testdata», `www.redballexpress.no` videresendes, og http gir https. Hvert steg har side og plassering.
- [x] `README.md` -- «Prøv på nett» med `https://redballexpress.no`, demo/demo, at dataene nullstilles ved omstart, at første besøk kan ta opptil et minutt, at alle kan endre dataene, og at lokal kjøring er veien for testene. Statuslinjen nevner nettversjonen.
- [x] `ARCHITECTURE-SPINE.md` -- AD-12: domenet fra vedtak 2 og planen for branchen fra vedtak 3. `epics.md` -- «Tester»-linja for story 6.2 får testfilene (sporbarhetstabellen har bare rader for FR).
- [x] Media -- `docs/media/2026-12-14-innlogging-pa-nett.png` fra Thobias sitt opptak, med adressefeltet beskåret bort og URL-en nevnt i teksten.

**Acceptance Criteria:**
- Gitt tjenesten fra story-branchen, når nettstegene gjennomføres på `https://redballexpress.no`, så har hvert steg OK med dato og commit i testplanen.
- Gitt at Render ikke bygger imaget, så rettes `Dockerfile` på branchen og bygges på nytt. Specen skrives ikke om etter det Render godtar.

## Implementation Notes

- Commits: spec `2f3d3a7`, backend `a5c5374`, Dockerfile og `render.yaml` `d8200c5`, dokumenter `99baa88`, retting etter gjennomgangen `8c60d50`.
- **Stikonvertering i stedet for en sjekk i ruten:** en `GET`-rute på `/{path:path}` gir 405, ikke 404, på `POST /api/finnes-ikke`, fordi stien passer og bare metoden ikke gjør det. Ruten bruker derfor stikonverteringen `frontend` med `(?!api(?:/|$)).*`, så stier under `/api/` aldri passer, og FastAPIs vanlige 404 gjelder for alle metoder.
- **Testene peker `FRONTEND_DIST` bort** (autouse i `conftest.py`). Uten det ville rutetesten gitt ulikt svar på en maskin med `frontend/dist` bygd. `create_app()` leser derfor standarden når den kalles. Prøven med ekte `dist` er gjort med `TestClient` (Verification), ikke som test, fordi en test som bare kan kjøres etter et bygg ville vært en skip (SM-1).
- **Vaktprøver:** uten unntaket for `api` i stikonverteringen feiler 7 tester for funn 1. Uten `is_relative_to` feiler 4 tester for stier ut av `dist`. Med `value: true` uten anførselstegn i `render.yaml` feiler testen for funn 5.
- `tsc -b` i bygget typesjekker også testene, som leser JSON i `testdata/`, så Dockerfila kopierer `testdata/` også inn i byggesteget for frontend.
- Backend: 1072 tester består (1037 før), ruff uten funn. Etter rettingen: 1080.
- `4dd0e2b`: `main` flettet inn etter PR #42 (tillegget til retrospektiven av epic 7), med konflikt bare i `last_updated` i sprintstatus. Flettingen endret ingen filer i `frontend/` eller `backend/`, så ingen nettlesersteg berøres (tiltak 27). Docker er ikke installert her, så imaget bygges første gang på Render.
- Etter PR #44 (`b8a50d4`, flettet av Thobias før godkjenningen fra GitHub kom): `260a9f8` (domene.no i oppsett E) og `1ba18b9` (tjenesten fra `main`), flettet som PR #45 (`f8fce3e`). Så PR #48: `49fc1bc` (offentlig URL og manuell utrulling), `5203ed3` (nettesten og omstart i stedet for dvale), `78f7fa9` (skjermbildet) og `4fa98c7` (retting fra Thobias sin gjennomgang).
- Render bygde imaget fra `f8fce3e` på første forsøk, så Dockerfila virker. Claude sjekket fra terminalen før nettesten: helsesjekken, `index.html`, 404 som JSON for `/api/finnes-ikke` og `/assets/finnes-ikke.js`, `no-cache` på `/mrp/MOT-210`, og `Set-Cookie` med `secure` etter innlogging.
- Nettesten 2026-12-14: oppsett C–E og steg 1–12 OK mot `f8fce3e`. Det første forsøket på steg 11–12 feilet (se Spec Change Log), og omstarten ga GIR-220 lik 1.
- `bmad-walkthrough` på PR #48: Thobias ba om at steg 3 skulle si **Application**, ikke **Program** (`4fa98c7`). Observasjonen hans står ordrett som kommentar i PR #48.
- `1bd5103`: `main` flettet inn etter PR #46 (story 6.1), uten konflikter i koden. Flettingen endret `frontend/`, blant annet `App.tsx` og `MrpPage.tsx`, så steg 2, 4 og 5 ble tatt på nytt av Thobias 2026-12-14 (tiltak 27). Det skjedde lokalt på `http://localhost:8000` med bygd frontend servert av backend, slik Render kjører den, og alle tre var OK. Steg 1, 3 og 6–12 gjelder tjenesten, cookien og domenet og berøres ikke. Etter flettingen består 1080 backendtester og 409 frontendtester, og bygget er rent.

## Spec Change Log

- **2026-12-14, steg 11–12 i testplanen endret fra dvale til omstart (Thobias):** R7 la inn et steg som ventet 20 minutter på at tjenesten skulle sovne og nullstille dataene. I nettesten lastet `/plan` på 2 sekunder, og GIR-220 viste fortsatt 0. Loggen i Render viste `GET /` flere ganger i minuttet fra adresser utenfor Render, sannsynligvis roboter som skanner nye domener, og den trafikken holdt tjenesten våken. Valgene var omstart i Render (Claudes anbefaling), å prøve dvalen igjen, eller å føre steget som feilet. Thobias valgte omstart. README sier nå at tjenesten *kan* sovne, og at dataene nullstilles ved omstart, for eksempel ved en ny versjon. Forsøket er ført som funn i testplanen.

- **2026-12-13, matriseraden «Ukjent fil» endret (Thobias, R1 i kodegjennomgangen):** AD-12 sa at alle andre stier gir `index.html`. En fane som er åpen under en ny utrulling, ber om JS-filer som er borte, og fikk HTML med 200 og en tom side. Valgene var 404 under `/assets/` (Claudes anbefaling) eller å beholde `index.html` og bare legge `no-cache` på den (R2). Thobias valgte 404. AD-12 er endret tilsvarende.

- **2026-12-13, vedtak 2 endret (Thobias):** domenet `redballexpress.no` er kjøpt hos domene.no, ikke hos Domeneshop (domene.shop) som vedtaket sa. Domene.no er en annen registrar. DNS-postene er de samme. Oppsett E i testplanen nevner nå domene.no, uten menynavn, fordi Claude ikke fant hjelpesidene deres. Navnene føres inn når steget gjøres.
- **2026-12-13, vedtak 3 og rekkefølgen endret (Thobias):** Thobias flettet PR #44 (`b8a50d4`) med vilje før nettstegene, sin egen gjennomgang og dokumentasjonscommiten. Godkjenningen av Render-appen i IBE160-2026 var ikke kommet. Tjenesten opprettes derfor fra `main` (Claudes anbefaling), og byttet av branch faller bort. Nettstegene, eventuelle rettinger etter bygget på Render, skjermbildet, gjennomgangen og dokumentasjonen gjøres videre på `story/6-2-appen-pa-nett` med en ny PR. Thobias skriver observasjonen fra gjennomgangen i PR #44.
- **2026-12-14, vedtak 3 endret igjen (Thobias):** godkjenningen av Render-appen var ikke kommet. Valgene var en fork til RedBallExpress1, den offentlige URL-en til originalrepoet uten GitHub-appen (Claudes anbefaling), eller å vente. Thobias valgte den offentlige URL-en. Utrullingen blir manuell, og det står som avvik i AD-12. Om Blueprint virker med en offentlig URL, var ikke bekreftet i dokumentasjonen. Siden i Render viser valget. Virker det ikke, er forken reserven, og det blir et nytt spørsmål.

## Review Triage Log

**Kodegjennomgangen (2026-12-13, fire linser i underagenter, diffen `014e049..99baa88` uten specen og sprintstatus):** 25 funn: Blind Hunter 10, Edge Case Hunter 3, Verification Gap 3 og Acceptance Auditor 9. Alle er sjekket mot koden. Gruppert blir det 11 saker: 1 til avgjørelse, 9 som rettes og 1 utsatt. 10 er avvist.

| Nr | Funn | Kilde | Vurdering | Retting |
| --- | --- | --- | --- | --- |
| R1 | En fil som mangler under `/assets/`, gir `index.html` med 200. En gammel fane etter ny utrulling får HTML i stedet for JS og en tom side | Blind 3, Edge 2 | **decision_needed**, lav: AD-12 sier «alle andre stier gir `index.html`» | Thobias valgte 404 under `/assets/` (Spec Change Log). Test for tre stier |
| R2 | `index.html` sendes uten `Cache-Control`, så nettleseren kan bruke en gammel `index.html` som peker på filer som er borte etter ny utrulling | Blind 2, Edge 2 | patch, middels | `Cache-Control: no-cache` på `index.html`, med test |
| R3 | Standardstien `FRONTEND_DIST` testes aldri mot målet i Dockerfila. Testen sjekker linjer ordrett | Verif 1, Blind 10 | patch, middels | Testen regner ut målet fra `rbe.config.FRONTEND_DIST` og `REPO_DIR`, og leser `COPY`-linjene uten å kreve nøyaktig tekst |
| R4 | `fastapi run` har `proxy_headers` av, så appen ser `http` bak Render. Omdirigering på skråstrek gir `Location: http://…` (prøvd: `/api/health/` gir 307 til `http://`) | Blind 8, Edge 3 | patch, lav | `--proxy-headers --forwarded-allow-ips='*'` i `CMD`. Bare Render når containeren. Test i `test_render_yaml.py` |
| R5 | `.dockerignore` stenger bare `**/.env`, ikke `.env.local` eller `.env.production`, som Vite bygger inn i frontend | Blind 7 | patch, lav | `**/.env.*` og testen utvidet |
| R6 | Feilsøking i README sier at et produksjonsbygg mot port 8000 avvises. Etter `npm run build` (README linje 99) serverer backend bygget selv på 8000, fra samme opphav, og det er bygget fra da kommandoen ble kjørt | Blind 4 | patch, lav | Punktet rettes, og et nytt punkt sier at http://localhost:8000 viser siste bygg, ikke koden under arbeid |
| R7 | Testplanen prøver ikke det README lover om nullstilling og ventetid etter dvale | Blind 5 | patch, lav | Nytt steg: endre GIR-220, vent 20 minutter uten trafikk, åpne `/plan` og se at lageret er 1 igjen og hvor lang tid første lasting tok |
| R8 | Specen ber om «http gir https» og «www videresendes» som to ting. Testplanen har dem i ett steg med `http://www.` | Auditor 3 | patch, lav | Eget steg for `http://redballexpress.no` |
| R9 | «Krav»-linja for 6.2 i `epics.md` mangler AD-9 | Auditor 5 | patch, lav | AD-9 lagt til |
| R10 | Testen for stier ut av `dist` bruker andre stier enn matrisen | Auditor 7 | patch, lav | Matrisens `/..%2fbackend%2f.env` med en plantet `backend/.env` lagt til |
| R11 | Docker-bygget og `CMD` prøves bare som tekst og manuelt | Verif 2 | defer | AD-11: testene skal ikke trenge Docker. Første bygg på Render og nettstegene viser det. Står i `deferred-work.md` |

**Avvist:**
- README viser URL-en før tjenesten finnes (Blind 1, Auditor 6), og «bygges fra `main`» stemmer ikke før flettingen: rekkefølgen gjør oppsettet og nettstegene før dokumentasjonscommiten, og specen ber om delen. Kommer ikke godkjenningen fra eieren av IBE160-2026, blir det et nytt spørsmål.
- Containeren kjører som root (Blind 6): lav, og en egen bruker som eier `/app/backend/data` legger til mer enn en direkte retting. Appen har ingen ekte data, og Render gir ingen shell på gratisplanen.
- Mediefil mangler (Blind 9, Auditor 2): planlagt etter oppsettet (oppgaven står åpen).
- Kriteriet «OK med dato og commit» er ikke oppfylt ennå (Auditor 1): stegene er ikke gjort. Formatet er «OK 2026-12-13 `abc1234`», som i vedtak 3 i 6.1.
- Code Map beskriver `HTTPException` i `main.py` (Auditor 4): retting av specen, og avviket står i Implementation Notes og AD-12.
- Merknaden i `epics.md` om at README skrives etter URL-en (Auditor 6): gjelder flyttingen av README-storyen til 6.3, som fortsatt stemmer.
- `RBE_HTTPS_ONLY=false` i stedet for uten variabelen (Auditor 8): det tilfellet dekkes av `test_fr1_login_sets_session_cookie`.
- Testen for stier ut av `dist` når kanskje ikke vakten (Verif, merknad): feil, vaktprøven uten `is_relative_to` fikk alle fire testene til å feile.
- Dockerfila bruker `node:26-slim`, og `uv_build` hentes under bygget (Auditor 9): ingen avvik. Det er en byggepakke, ikke en pakke i imaget.
- NUL-byte i stien gir 500 (Edge 1): feil her, `/%00` og `/a%00b` gir 200 med `index.html` (prøvd på Windows med Python 3.14). Kan ikke prøves på Linux her, og en søppeladresse som gir 500, skader ingen.

Etter rettingen (`8c60d50`): backend 1080 tester, ruff uten funn.

### Rundt diffen

1. **Testdata:** Ingen testdata er endret. `make_dist` lager en midlertidig `dist` i hver test, og `test_render_yaml.py` leser `render.yaml`, `Dockerfile`, `.dockerignore` og fasitstien fra repoet. Ingen generator trengs.
2. **Dokumentasjon:** Feilsøking i README stemmer ikke lenger med at backend serverer bygget (R6). Testplanen dekket ikke nullstillingen og ventetiden som README lover (R7). PRD-ens NFR-8 stemmer: HTTPS, bygd fra `main` etter flettingen, nullstilling og ventetid. UX-dokumentene omtaler ikke kjøringen, bortsett fra at skriften serveres lokalt, og det gjør den fortsatt fra samme app.
3. **Instrukser til Thobias:** Oppsettet A–E og stegene 1–9 sier side og plassering. Knappenavnene i Render er hentet fra dokumentasjonen, og for domene.no er de ikke kjent ennå, ikke sett i appen. Navnet på fanen i Edge («Program») er ikke sjekket. Stegene gis ett om gangen i chatten, og avvik i navnene rettes i testplanen under gjennomføringen. Steget for dvale (R7) og for http uten www (R8) manglet.

## Verification

**Commands:**
- `uv run python -m pytest`, `uv run python -m ruff check`, `uv run python -m ruff format --check` (i `backend/`) -- alt består, også uten `frontend/dist`
- `npm run build` (i `frontend/`), så `create_app()` med ekte `dist` gjennom `TestClient` -- `/`, `/mrp/MOT-210` og en fil i `assets/` gir 200, og `GET` og `POST /api/finnes-ikke` gir 404 som JSON
- Byggeloggen på Render -- begge stegene i Dockerfila fullfører, og helsesjekken går grønt (2026-12-14, `f8fce3e`)

**Manual checks:**
- Nettstegene i testplanen, gjennomført av Thobias 2026-12-14: oppsett C–E og steg 1–12 OK.
