---
title: 'Story 3.1: Kjør MRP og lagre kjøringen'
type: 'feature'
created: '2026-11-30'
status: 'in-progress'
baseline_commit: 'e6e0dc6f051746994da5e2d55cf2e5f000738353'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Kjernen (`run_mrp`) kalles ikke fra appen ennå. Planleggeren kan ikke starte en kjøring, og ingen kjøring lagres som kan vises (3.2–3.4) eller sammenlignes (epic 5). Det er heller ingen rute som skriver, og `get_session` committer ikke (tiltak 3 fra epic 1, R1).

**Approach:** `POST /api/mrp-runs` leser inndataene, kjører kjernen og lagrer resultatet (AD-2) som én uforanderlig rad i `mrp_run`, i samme transaksjon. `GET /api/mrp-runs/latest` gir siste kjøring. Storyen tar med tre tiltak fra retrospektiven av epic 1: `get_session` eier transaksjonen (tiltak 3), tester for egen `RBE_DEMO_USERNAME` og `RBE_FIXTURE_PATH` (tiltak 4) og vern mot forespørsler fra andre lokale sider (tiltak 6, R6).

## Boundaries & Constraints

**Always:**
- **Krav:** FR-9, NFR-4, NFR-5, AD-2, AD-6 (lagring), AD-8. Test-id-er og commits viser til FR-nummeret.
- **Tabell `mrp_run`:** `id` (heltall, autoincrement), `created_at` (tekst, UTC ISO 8601 med sekunder, f.eks. `2026-11-30T10:15:00+00:00`), `result_json` (tekst). Ingen `input_revision` ennå: den kommer i story 4.6 (`epics.md:777`), og AD-6 beskriver sluttformen. Tabellen lages av `create_all` ved oppstart, også i en eksisterende `rbe.db`, så fila trenger ikke slettes nå. I 4.6 må fila slettes, fordi `create_all` ikke legger til kolonner, og da forsvinner lagrede kjøringer. Det står i merknaden til AD-6. `TABLES` i `tests/api/test_seed.py:28` får `mrp_run`.
- **`result_json`** er `json.dumps(result_to_dict(run_mrp(data)), ensure_ascii=False, separators=(",", ":"))`. Samme inndata gir byte-identisk tekst (FR-9). Den skrives aldri om.
- **Transaksjon (tiltak 3):** `get_session` bruker `sessionmaker.begin()`, så hver forespørsel er én transaksjon som committes når ruten lykkes og rulles tilbake ved unntak. Avhengigheten får `scope="function"`, så commit skjer før svaret sendes, og en feil ved commit gir 500 og ikke 201. Lesingen av inndataene og lagringen av kjøringen skjer i denne ene transaksjonen. Ruten og `require_user` deler sesjonen fordi begge bruker `DbSession`.
- **Ekte transaksjon i SQLite:** pysqlite sender i dag ikke `BEGIN` før en SELECT, så lesingene i `read_input` går utenfor transaksjon (sjekket: `in_transaction` er `False`). `make_engine` gir SQLite `connect_args={"autocommit": False}` (PEP 249-modus i `sqlite3`, Python ≥ 3.12), eller SQLAlchemys oppskrift med `BEGIN` i en `begin`-hendelse hvis det første ikke virker med SQLAlchemy 2.1. En test sjekker at DBAPI-forbindelsen er i en transaksjon etter første SELECT i en forespørsel.
- **`POST /api/mrp-runs`** uten body gir 201 og kjøringen. **`GET /api/mrp-runs/latest`** gir 200 og siste kjøring (høyeste `id`, ikke `created_at`, siden to kjøringer kan ha samme sekund). Formen er `{"id": int, "created_at": str, "result": {items, exceptions}}`, der `result` er `result_json` lest tilbake. Uten kjøringer gir `latest` 200 med body `null`, som frontend viser som «Ingen MRP-kjøring ennå».
- **Ugyldige inndata:** `MrpInputError` gir 422 med `detail` «Inndataene kan ikke kjøres: <meldingen fra kjernen>» (meldingen slutter allerede med punktum), og ingen rad lagres. Det kan ikke skje gjennom API-et før epic 4, men testes med en rad skrevet rett i databasen.
- **Ruteren** `rbe/api/mrp_runs.py` legges i lista over beskyttede rutere i `create_app()` og leser brukeren med `CurrentUser` hvis den trenger den, aldri `require_user` direkte (AD-8). Rutetesten dekker den da uten endring.
- **Vern mot andre lokale sider (tiltak 6):** en middleware avviser `POST`, `PUT`, `PATCH` og `DELETE` med 403 og `detail` «Forespørselen kom fra en annen side.» når `Sec-Fetch-Site` er `cross-site` eller `same-site`. `same-origin`, `none` og manglende header slippes gjennom (frontend via Vite-proxyen er `same-origin`; TestClient og curl sender ikke headeren). `SameSite=Lax` skiller ikke porter på `localhost`, så `same-site` må avvises. Gjelder alle `/api`-ruter, også innlogging og utlogging. Valget, begrunnelsen og begrensningen føres i AD-8: over http på en annen adresse enn `localhost`/`127.0.0.1` sender ikke nettleseren headeren, og da slipper vernet alt (appen kjøres bare lokalt, AD-11). Rutetesten fanger ikke endringer i middlewaren, så `test_cross_site.py` er vernet. Tiltak 6 settes til `in-progress` etter 3.1, ikke `done`, fordi CHECK-delen (R7) hører til 4.1.
- **Tiltak 4:** tester som starter appen med egen `RBE_DEMO_USERNAME` (innlogging med det navnet virker, `demo` gir 401) og med egen `RBE_FIXTURE_PATH` (en kopi av `input.json` i `tmp_path` med en verdi som bare finnes i kopien, f.eks. et annet startlager, og databasen får den verdien, så testen ikke består med den vanlige fasitfila). `test_fr2_missing_fixture_stops_startup` i `test_seed.py` beholdes, siden den tester en fil som mangler.
- **Vedtak (2026-11-30):** tiltak 6 tas med i 3.1 med `Sec-Fetch-Site` (Thobias). Specen holdes samlet i én PR (Thobias). Koden deles i fire commits, én per sak og i denne rekkefølgen, fordi FR-9 trenger tiltak 3 for å lagre noe: tiltak 3 (transaksjonen), FR-9 (kjøring og lagring), tiltak 6 (vernet) og tiltak 4 (konfigurasjonstestene). PR-en får dermed om lag 7 commits, mot 4–5 i CLAUDE.md. Avviket begrunnes i PR-en: grensen kom fra like loggcommits, og her er hver kodecommit én sak (Thobias, etter gjennomgangen av specen).
- **Fasittest gjennom API-et:** for hvert scenario A–E legges scenarioets inndata i databasen (inndatatabellene tømmes med barna først, `bom_lines`, `mps_lines` og `scheduled_receipts` før `items`, fordi fremmednøklene er på, og seedes så med `seed_if_empty`), `POST` kjøres, og `result` sammenlignes med `expected.json`: samme varesett, og for hver vare er alle feltene i fasiten like (`name`, `unit` og `on_hand` finnes bare i resultatet), og meldingene som multimengde, som `test_fasit_exceptions`. FR-9-testen for to kjøringer sammenligner kolonnen `result_json` i databasen, ikke API-svaret. A dekker akseptansekriteriet, og B–E viser at lagrede endringer er med.

**Never:**
- Ingen rute for å endre eller slette en kjøring. Ingen endring i `rbe/mrp/` eller `testdata/`.
- Ingen frontend-endring (knappen og visningen kommer i 3.2). Ingen nye avhengigheter.
- Ikke sammenligning av kjøringer (epic 5) eller telling av ikke-kjørte endringer (4.6).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Kjør på seedet database | Innlogget, scenario A | 201, `result` = fasit A, én ny rad i `mrp_run` | – |
| Kjør to ganger | Samme inndata | To rader, identisk `result_json`, `latest` gir den siste | – |
| Endring før kjøring | Inndata for B–E i databasen | `result` = fasit for scenarioet | – |
| Ingen kjøringer | Tom `mrp_run` | `latest` gir 200 og `null` | – |
| Ugyldige inndata | MPS-linje i uke 99 skrevet i databasen | 422 med norsk tekst | Ingen rad lagret |
| Ikke innlogget | Uten cookie | 401 på begge rutene | Rutetesten |
| Annen lokal side | `POST` med `Sec-Fetch-Site: same-site` eller `cross-site` | 403, ingen rad lagret | Også for `/api/auth/logout` |
| Egen nettleserside | `POST` med `Sec-Fetch-Site: same-origin` | 201 | – |
| Skriving overlever | Rute skriver, ny sesjon leser | Raden finnes etter svaret | Unntak i ruten gir tilbakerulling |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/api/deps.py` -- `get_session` åpner sesjonen uten `begin()` (R1). Endres til `begin()` og `DbSession = Annotated[Session, Depends(get_session, scope="function")]`. `require_user` og `current_user` beholdes.
- `backend/src/rbe/main.py` -- `create_app()`: legg `mrp_runs.router` i lista over beskyttede rutere og legg til middlewaren for `Sec-Fetch-Site`. `SessionMiddleware` står som før.
- `backend/src/rbe/db/models.py` -- legg til `MrpRunRow` (`__tablename__ = "mrp_run"`).
- `backend/src/rbe/db/repository.py` -- `read_input(session)` gir `MrpInput` sortert. Gjenbrukes. Legg til lagring og henting av siste kjøring her.
- `backend/src/rbe/db/seed.py` -- `seed_if_empty(session, data)` gjenbrukes av fasittesten. `startup` kjører `create_all`. Endres ikke.
- `backend/src/rbe/mrp/__init__.py` -- `run_mrp`, `result_to_dict`, `MrpInputError`. Endres ikke.
- `backend/tests/conftest.py` -- `client`, `logged_in_client`, `expected`, `input_path`, `FIXTURE_DIR`. `clean_env` tømmer `RBE_`-variablene.
- `backend/src/rbe/db/session.py` -- `make_engine` får `connect_args={"autocommit": False}` for SQLite, ved siden av `PRAGMA foreign_keys=ON`.
- `backend/tests/api/test_seed.py` -- `_start()`, `db_file` og `no_env_file` viser mønsteret for tester som starter appen med egne miljøvariabler. `TABLES` (linje 28) får `mrp_run`.
- `backend/tests/mrp/test_fixture_scenarios.py:54` -- `_exception_counter` for meldinger som multimengde. Kopier ikke: flytt til en delt hjelper hvis begge trenger den (lærdom V3 fra epic 2).
- `backend/tests/api/test_routes_require_login.py` -- går gjennom alle ruter. Skal bestå uendret med de nye rutene.
- `_bmad-output/planning-artifacts/architecture/architecture-Red Ball Express-2026-11-24/ARCHITECTURE-SPINE.md` -- AD-8 (linje 103–111) får presiseringen om `Sec-Fetch-Site`, og AD-6 en merknad om at `input_revision` kommer i 4.6.

## Tasks & Acceptance

**Execution:**
- [ ] `backend/src/rbe/api/deps.py` -- `begin()` og `scope="function"` -- tiltak 3, skrivende ruter må committe før svaret.
- [ ] `backend/src/rbe/db/models.py`, `backend/src/rbe/db/repository.py` -- `MrpRunRow`, `save_run(session, result_json, created_at)` og `latest_run(session)` -- AD-6.
- [ ] `backend/src/rbe/api/mrp_runs.py` -- `POST /api/mrp-runs` og `GET /api/mrp-runs/latest` med svarmodell -- FR-9.
- [ ] `backend/src/rbe/main.py` -- ruteren og middlewaren for `Sec-Fetch-Site` -- AD-8, tiltak 6.
- [ ] `backend/tests/api/test_mrp_run.py` -- matrisen over: fasit A–E gjennom API-et, to kjøringer gir identisk `result_json`, `latest` med og uten kjøringer, `created_at` i UTC ISO 8601, 422 uten lagret rad, ingen andre metoder enn `GET` og `POST` under `/api/mrp-runs` -- FR-9, NFR-5.
- [ ] `backend/tests/api/test_session_transaction.py` -- testruter på en egen app med `DbSession`: (a) en rute skriver, og en ny sesjon leser raden; (b) en rute som skriver og så kaster unntak, etterlater ingenting; (c) en rute som legger til en rad som bryter en fremmednøkkel uten `flush`, så feilen kommer ved commit, gir 500 med `TestClient(raise_server_exceptions=False)` (med `scope="request"` ville svaret vært 200, så testen slår ut); (d) forbindelsen er i en transaksjon etter første SELECT -- tiltak 3.
- [ ] `backend/tests/api/test_cross_site.py` -- 403 for `same-site` og `cross-site` på `POST /api/mrp-runs` og `/api/auth/logout`, gjennomslipp for `same-origin`, `none` og manglende header, og `GET` uberørt -- tiltak 6.
- [ ] `backend/tests/api/test_config_paths.py` -- egen `RBE_DEMO_USERNAME` og egen `RBE_FIXTURE_PATH` gjennom oppstart, seed og innlogging -- tiltak 4.
- [ ] `ARCHITECTURE-SPINE.md` -- presisering i AD-8 og merknad i AD-6 -- føre avvik tilbake.

**Acceptance Criteria:**
- Gitt en seedet database og innlogget bruker, når `POST /api/mrp-runs` sendes, så lagres én rad i `mrp_run`, og `result` stemmer med `expected.json` for scenario A for alle varer og meldinger.
- Gitt samme inndata, når MRP kjøres to ganger, så er `result_json` byte-identisk i de to radene.
- Gitt at det finnes kjøringer, når `GET /api/mrp-runs/latest` sendes, så gis kjøringen med høyest `id` med `created_at` i UTC ISO 8601, og uten kjøringer gis 200 med `null`.
- Gitt appen, når rutene listes, så finnes ingen `PUT`, `PATCH` eller `DELETE` under `/api/mrp-runs`.
- Gitt frontend og backend kjørt lokalt, når demobrukeren logger inn og ut i nettleseren, så virker det som før med vernet på (prøvd i nettleser, ikke bare i testene).
- Gitt hele testsuiten, når `uv run python -m pytest` kjøres, så består alle tester med 0 skipped, og `ruff check` gir 0 funn.

## Implementation Notes

## Spec Change Log

## Review Triage Log

**Gjennomgang av specen før koden (2026-11-30, én subagent med adversarial, edge-case og verification-gap):**

| # | Funn | Vurdering | Utfall |
|---|---|---|---|
| 1 | FR-9-commiten feiler uten tiltak 3, og tiltak 3, 4 og 6 i én commit er flere saker | høy | Rettet: fire commits med tiltak 3 først (Thobias valgte) |
| 2 | SQLite sender ikke `BEGIN` før SELECT, så «én transaksjon» stemmer ikke | middels | Rettet: `autocommit=False` i `make_engine` og test (d) |
| 3 | `TABLES` i `test_seed.py` feiler med `mrp_run` | middels | Rettet: med i Code Map |
| 4 | Ingen test viser at `scope="function"` virker | middels | Rettet: test (c) med feil ved commit og `raise_server_exceptions=False` |
| 5 | `scope="function"` med `require_user` | lav | Sjekket og virker. Merknad om felles `DbSession` lagt til |
| 6 | Lik dict per vare feiler på `name`, `unit` og `on_hand` | middels | Rettet: fasitens felt og samme varesett |
| 7 | To punktum i 422-teksten | lav | Rettet |
| 8 | Rekkefølgen ved tømming av tabellene | lav | Rettet: barna før `items` |
| 9 | `rbe.db` må slettes i 4.6, og kjøringene forsvinner | lav | Rettet: står i merknaden til AD-6 |
| 10 | Tiltak 6 gjelder også CHECK i 4.1 | lav | Rettet: tiltak 6 blir `in-progress`, ikke `done` |
| 11 | Vernet slipper gjennom uten header (http på en LAN-adresse) | lav | Rettet: begrensningen føres i AD-8 |
| 12 | Tiltak 4 må bruke en verdi som bare finnes i kopien, og hva skjer med den gamle testen | lav | Rettet: presisert, og den gamle testen beholdes |
| 13 | FR-9-vakten kan i praksis ikke slå ut | lav | Delvis: testen sammenligner kolonnen i databasen. Den fanger tidsstempel eller tilstand i `result_json`, og det er det den skal fange |
| 14 | `null` gir `null` og ikke `undefined` i `apiFetch` | lav | Rettet: merknad til 3.2 i Design Notes |

## Design Notes

**Hvorfor `Sec-Fetch-Site` og ikke egen header:** retrospektiven nevnte begge. En egen header krever endring i `client.ts` og i alle framtidige kall, mens `Sec-Fetch-Site` settes av nettleseren selv og ikke kan forfalskes fra en side. Alle nettlesere som støttes i dag, sender den. En klient uten headeren er ikke en nettleser, og har ikke cookien med seg uten at brukeren har gitt den.

**Til 3.2:** `latest` uten kjøringer gir body `null`, og `apiFetch` gir da `null`, ikke `undefined`. Frontend må sjekke begge (`== null`).

**Hvorfor tekst og ikke JSON-kolonne:** `result_json` som tekst gjør FR-9 til en sammenligning av to strenger, og ingen databasedriver kan endre rekkefølge eller tall underveis.

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run ruff check && uv run ruff format --check` -- expected: 0 funn

**Manual checks (if no CLI):**
- Start backend og frontend som i README, logg inn og ut i nettleseren, og send `POST /api/mrp-runs` fra nettleserens konsoll på `localhost:5173` (gir 201). Noter tiden for kjøringen på scenario A i Implementation Notes (NFR-4, til testplanen i 6.1).
