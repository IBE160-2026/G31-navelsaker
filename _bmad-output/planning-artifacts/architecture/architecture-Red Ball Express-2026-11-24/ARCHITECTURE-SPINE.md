---
name: 'Red Ball Express v1'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: 'Funksjonell kjerne, imperativt skall (functional core, imperative shell)'
scope: 'Red Ball Express v1: flernivå BOM + MRP for ett testfartøy, kjørt lokalt av én demobruker, og som demo på nett (AD-12)'
status: final
created: '2026-11-24'
updated: '2026-12-11'
binds: [FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, NFR-1, NFR-2, NFR-3, NFR-4, NFR-5, NFR-6, NFR-7, NFR-8, SM-1, SM-2, SM-3, SM-4, SM-C2]
sources:
  - ../../prds/prd-Red Ball Express-2026-11-24/prd.md
  - ../../prds/prd-Red Ball Express-2026-11-24/addendum.md
  - ../../prds/prd-Red Ball Express-2026-11-24/.memlog.md
  - ../../../../testdata/testfartoy-v1/README.md
  - ../../briefs/brief-Red Ball Express-2026-09-16/brief.md
companions: [.memlog.md]
---

# Arkitektur — Red Ball Express v1

Beslutningene her binder alle stories i v1. Begrunnelser og forkastede alternativer står i [.memlog.md](.memlog.md). Begrepene følger ordlisten i [PRD-en](../../prds/prd-Red%20Ball%20Express-2026-11-24/prd.md) §3, og regnereglene R1–R11 står i [fasiten](../../../../testdata/testfartoy-v1/README.md).

## Designparadigme

**Funksjonell kjerne, imperativt skall.** MRP-beregningen og sammenligningen av kjøringer er rene funksjoner i `rbe.mrp`. Alt som har tilstand eller gjør I/O (database, HTTP, innlogging, filer), ligger i skallet rundt og kaller kjernen.

| Lag | Pakke / mappe | Ansvar |
| --- | --- | --- |
| Kjerne | `backend/src/rbe/mrp/` | LLC, bruttobehov, netting, partiregler, ledetidsoffset, R11, exception-meldinger, sammenligning av kjøringer |
| Fasitparser | `backend/src/rbe/fixture.py` | Leser `input.json` (med scenario-overstyring) til kjernens inndatatyper |
| Lagring | `backend/src/rbe/db/` | Tabeller, sesjon, seed, tilbakestilling, lese og skrive inndata og kjøringer |
| Web | `backend/src/rbe/api/` | FastAPI-rutere, Pydantic-skjemaer, validering, innlogging |
| Klient | `frontend/src/` | Skjermbilder. Viser data og sender endringer. Regner aldri MRP |

## Invarianter og regler

```mermaid
graph LR
  FE[frontend] -->|HTTP /api| API[rbe.api]
  API --> DB[rbe.db]
  API --> MRP[rbe.mrp]
  DB --> FIX[rbe.fixture]
  DB --> MRP
  FIX --> MRP
  TESTS[tests] --> FIX
  TESTS --> MRP
  TESTS --> API
```

Pilene viser lovlig importretning. Ingen pil går inn i `rbe.api` fra backend, og ingen pil går ut av `rbe.mrp`.

### AD-1 — MRP-kjernen er ren [ADOPTED]

- **Binds:** NFR-3, FR-9 til FR-14, FR-17
- **Prevents:** at beregningslogikk havner i ruter eller ORM-modeller og ikke kan testes uten database og web
- **Rule:** `rbe.mrp` importerer bare standardbiblioteket og egne moduler. Den importerer aldri `rbe.db`, `rbe.api`, `rbe.fixture`, `fastapi`, `sqlalchemy`, `pydantic` eller `pydantic_settings`, og gjør ingen fil-, nett- eller klokkekall. En pytest-test (`tests/mrp/test_core_is_pure.py`) leser importene i `src/rbe/mrp/` med `ast` og feiler ved brudd. Inndata og resultat er frosne dataklasser.

### AD-2 — Én resultatform, lik fasiten [ADOPTED]

- **Binds:** FR-9 til FR-17, NFR-3
- **Prevents:** oversettelseslag og sprik mellom fasit, kjerne, lagret kjøring, API-svar og visning
- **Rule:** Kjernen returnerer et resultat med samme struktur og feltnavn som ett scenario i `expected.json`: per vare `low_level_code`, ukesarrayene `gross_requirements`, `scheduled_receipts`, `projected_on_hand`, `net_requirements`, `planned_order_receipts` og `planned_order_releases` (lengde = horisont, indeks 0 = uke 1), `planned_orders` (`receipt_week`, `release_week`, `quantity`), og en `exceptions`-liste med fasitens `type`-koder og tallfelt. Lagret kjøring og API-svar bruker den samme strukturen uten å endre navn. Hver vare får i tillegg `name`, `source`, `unit`, `lead_time_weeks`, `on_hand` (startlager) og `lot_sizing` (formen fra `input.json`, uten `quantity` for L4L) ved siden av fasitfeltene, slik at visningen ikke trenger et eget oppslag (`source`, `lead_time_weeks` og `lot_sizing` lagt til i story 3.2, Thobias sitt vedtak 2026-12-01). Hver vare får også `past_due_requirements`: én oppføring `{parent, quantity}` per forelder, sortert på forelder, der `quantity` er summen av antall × mengde per over forelderens forslag med frigivelsesuke < 1 (R11), og tom liste ellers. Feltet forklarer bruttobehovet i uke 1 i MRP-tabellen og er ikke en identitetsnøkkel i AD-6 (story 3.4, Thobias sitt vedtak 2026-12-02). Fasitfeltene endres aldri. Kjernen returnerer meldinger som `type` + tallfelt, ikke som tekst. Første planuke er alltid 1, og kjernen avviser `first_week` ≠ 1, MPS-linjer og åpne ordre utenfor horisonten, negativ ledetid, ukjent partiregel og FOQ uten kvantum med `MrpInputError` (presisert i story 2.2, Thobias sitt valg 2026-11-27). API-et avviser de samme verdiene etter FR-8.

### AD-3 — Deterministisk rekkefølge [ADOPTED]

- **Binds:** FR-9, FR-17
- **Prevents:** at to kjøringer på samme inndata gir ulik JSON, og at endringsmarkering slår ut på rekkefølge alene
- **Rule:** Varer sorteres på (`low_level_code`, `id`). `planned_orders` sorteres på `receipt_week`. `exceptions` sorteres på (`type`, `item`, `receipt_week` der feltet finnes). Ingen tidsstempel, tilfeldighet eller hash-rekkefølge i kjernens resultat.

### AD-4 — Fasiten er eneste kilde til testdata [ADOPTED]

- **Binds:** FR-2, FR-3, NFR-3, NFR-7
- **Prevents:** at seed-data og testdata blir to kopier som spriker fra `testdata/testfartoy-v1/`
- **Rule:** Ingen kopi av `input.json` eller av innholdet i kode, SQL eller andre filer. `rbe.fixture` er den eneste parseren av fasitformatet. Den brukes både av seed (alltid scenario A) og av tester (scenario A–E via `override`). Appen finner fila via `RBE_FIXTURE_PATH`, med repoets `testdata/testfartoy-v1/input.json` som standard. Tester finner fasiten via en sti fra `tests/conftest.py`.

### AD-5 — Databasen er avledet tilstand [ADOPTED]

- **Binds:** FR-2, FR-3, NFR-1, NFR-5
- **Prevents:** schemaforvaltning, migreringsfeil hos sensor og halvveis tilbakestilte data
- **Rule:** SQLite-fil i `backend/data/` (gitignorert). Tabellene opprettes med `create_all` ved oppstart, uten Alembic. Endres schemaet under utvikling, slettes fila. Ved oppstart: er varetabellen tom, seedes scenario A, og mangler demobrukeren, opprettes den. Finnes demobrukeren, men passordet i konfigurasjonen ikke stemmer med hashen, oppdateres hashen, så `RBE_DEMO_PASSWORD` alltid gjelder (presisert i story 1.3, 2026-11-26). De to sjekkes hver for seg. «Tilbakestill til testdata» kjører i én transaksjon: slett alle inndata og alle MRP-kjøringer, last scenario A på nytt via `rbe.fixture`, og behold demobrukeren.
- **Presisert i story 4.1 (2026-12-04, vedtak 2):** tabellene har CHECK-begrensninger med navn (tiltak 6). `create_all` legger dem ikke til i en `rbe.db` som finnes, så fila må slettes for å få dem. Oppstarten sjekker ikke gammel fil i 4.1. Den sjekken kommer i story 4.6.
- **Presisert i story 4.3 (2026-12-05):** tilbakestillingen er `POST /api/reset` (204) i transaksjonen `get_session` eier. Fasitfila leses før noe slettes, og kan den ikke leses, gir kallet 500 med meldingen fra `FixtureError`. Seed og tilbakestilling legger inn radene med den samme funksjonen `insert_input` i `rbe.db.seed` (AD-4). `users` røres ikke, så også sesjonen beholdes.

### AD-6 — Kjøringer er uforanderlige øyeblikksbilder, og endringer beregnes i kjernen [ADOPTED]

- **Binds:** FR-9, FR-15, FR-16, FR-17
- **Prevents:** to måter å avgjøre «det samme forslaget» på, og endringsmarkering som avhenger av lagringsformat
- **Rule:** «Kjør MRP» leser alle inndata i én transaksjon, kaller kjernen og lagrer resultatet (AD-2) som én rad `mrp_run(id, created_at, input_revision, result_json)`. Raden endres aldri. Alle kjøringer beholdes til tilbakestilling. Endringene mellom siste og nest siste kjøring beregnes ved lesing av en ren funksjon i `rbe.mrp`, med identitetsnøklene fra PRD-en:
  - bestillingsforslag: (`item`, `quantity`, `receipt_week`, `release_week`)
  - exception-melding: pares på (`type`, `item`). Flere meldinger av samme type for samme vare pares i rekkefølge etter `receipt_week`. Et par med like tallfelt er uendret. For E2 er et par med høyere `weeks_past_due` `worsened`, med lavere `improved`, og ellers `changed`. Meldinger uten par er `added` eller `resolved` (PRD FR-17, endret etter UX 2026-11-24)
  - celle: (`item`, felt, uke), der «Før u1»-kolonnen (startlager og forfalte frigivelser) også regnes som celler

  Uke 0 i en cellenøkkel betyr «Før u1»: `projected_on_hand` uke 0 er startlageret, og `planned_order_releases` uke 0 er summen av forfalte frigivelser. Funksjonen returnerer `{planned_orders: {added, removed}, exceptions: {added, resolved, paired: [{before, after, direction}]}, cells: [{item, field, week}]}`, der `direction` er `worsened`, `improved` eller `changed`, og API-et sender dette uendret ved siden av siste kjørings resultat. Uten nest siste kjøring er alle listene tomme. Funksjonen testes automatisk for A→B, A→C og A→E mot akseptansekriteriene i FR-17.

  **Presisert i story 3.1 (2026-11-30):** `mrp_run` ble laget uten `input_revision`, som epics.md sier (`id`, `created_at` som UTC ISO 8601-tekst, `result_json` som tekst, så FR-9 kan sjekkes tegn for tegn). Kolonnen kommer i story 4.6. Fordi `create_all` ikke legger til kolonner i en tabell som finnes, må `backend/data/rbe.db` slettes da, og lagrede kjøringer forsvinner. Én transaksjon per forespørsel eies av `get_session` (`begin()`, `scope="function"`), og hver transaksjon starter med `BEGIN IMMEDIATE` (SQLAlchemys oppskrift for pysqlite, `isolation_level = None` på forbindelsen). Da ligger også lesingene av inndataene i transaksjonen, og to forespørsler som leser og så skriver, venter på hverandre i stedet for å gi «database is locked». Forespørslene blir dermed sekvensielle, som er greit for en lokal app med én bruker. `autocommit = False` (PEP 249-modus) ble prøvd først, men ga nettopp den låsingen (kodegjennomgangen av 3.1).

  Ikke-kjørte endringer (EXPERIENCE.md, linjen «Du har N endringer …») telles med `input_revision` i planinnstillingene. Telleren økes i samme transaksjon som hver lagret endring av inndata, men ikke ved avviste endringer. Hver `mrp_run` lagrer revisjonen den ble kjørt på. N er differansen mot siste kjøring, eller telleren selv når det ikke finnes noen kjøring. Tilbakestilling setter telleren til 0 (lagt til etter epics og stories 2026-11-24)

  **Presisert i story 4.6 (2026-12-08):** `planning_settings.input_revision` og `mrp_run.input_revision` er heltall ≥ 0 med navngitt CHECK. `bump_input_revision` i `rbe/db/repository.py` kalles etter `flush()` i hver skrivende rute for inndata (MPS-linjer, åpne ordre, `PATCH /api/items/{id}` og `PATCH /api/bom-lines/{parent}/{child}`), én gang per vellykket kall, også når kallet ikke endrer noen verdi (vedtak 2). Frontend leser antallet fra `GET /api/pending-changes` (`{"count": N}`, låst i `testdata/pending-changes-keys.json`), og `MrpRunOut` er uendret (vedtak 1). En vakttest krever at hver ny skrivende rute øker telleren eller står på lista over ruter som ikke endrer inndata, og en annen at `TABLES_TO_CLEAR` i `reset.py` har alle tabellene utenom `users`. Oppstarten sammenligner kolonner og CHECK-navn i tabellene som finnes i databasefila, med modellene før `create_all` (`rbe/db/schema_check.py`), og stopper med en melding om å slette fila når noe mangler. Fila røres ikke og slettes aldri automatisk (vedtak 4, AD-5). Sjekken fanger nye kolonner og nye navngitte CHECK-begrensninger, men ikke et endret CHECK-uttrykk med samme navn, endret type eller `NOT NULL`, eller en kolonne som er fjernet. En slik endring trenger et nytt navn på begrensningen eller en egen sjekk.

  **Presisert i story 5.1 (2026-12-09, Thobias sine vedtak):** funksjonen er `compare_runs(previous, latest)` i `rbe/mrp/compare.py`, og den tar to kjøringer i formen fra `result_to_dict` (vedtak 1). Hver celle er `{item, field, week, before, after}`, så visningen har forrige verdi (vedtak 2, avvik fra formen over). Hvert forslag i `added`/`removed` er `{item, quantity, receipt_week, release_week}`, og meldingene i `added`, `resolved` og `before`/`after` er hele meldingene i formen fra AD-2. Meldinger der alle felt er like i begge kjøringene, tas ut (som multimengde) før paringen, og resten pares etter `receipt_week` (vedtak 9). Et meldingspar er uendret bare når alle felt er like, og et endret E1-par (uten `receipt_week`, nøkkel 0) får alltid `direction: changed`. En vare som bare finnes i én kjøring, gir ingen celler, men forslagene og meldingene dens kommer med (vedtak 5). Cellene gjelder uke 0 til lengden på arrayet, med uke 0 bare for `projected_on_hand` og `planned_order_releases`, og ukesarrayer av ulik lengde for samme vare gir `ValueError` (vedtak 7). Rekkefølge: forslag på (`item`, `receipt_week`), meldinger og par (etter `after`) på (`type`, `item`, `receipt_week` eller 0), celler på (`item`, felt i `WEEK_FIELDS`, uke).

  **Presisert i story 5.2 (2026-12-10):** returformen over er `cells: [{item, field, week, before, after}]`, som vedtak 2 i 5.1 sier. `changes` står i både 201-svaret fra `POST /api/mrp-runs` og `GET /api/mrp-runs/latest`, og er `compare_runs(previous, latest)` uendret, der `previous` er kjøringen med nest høyest `id` (`previous_run` i `rbe/db/repository.py`, sortert på `id` som `latest_run`), ellers `None`. Endringene beregnes ved hver lesing og lagres ikke. Nøklene i `changes`, `planned_orders`, `exceptions`, hvert forslag, hvert par og hver celle er låst i `testdata/mrp-run-changes-keys.json`, og `run` i `testdata/mrp-run-keys.json` har `changes`. Backend sjekker ekte svar fra `latest` etter C→B og A→C mot fila, og frontend sjekker typene med `satisfies`. Frontend finner en melding i `changes` når alle feltene er like, og et forslag på (`item`, `quantity`, `receipt_week`, `release_week`), og regner aldri endringer selv.

### AD-7 — Alle skrivinger går via backend, validert mot lagrede data [ADOPTED]

- **Binds:** FR-5, FR-6, FR-7, FR-8, FR-18, NFR-5, SM-C2
- **Prevents:** at frontend og backend validerer ulikt, at horisonten blir hardkodet, og at en ugyldig endring lagres halvveis
- **Rule:** Frontend sender endringer til `/api` og beregner aldri MRP eller lavnivåkoder selv. BOM-treet får LLC fra backend, som henter den fra `rbe.mrp`. Hver endring valideres i backend og lagres i én transaksjon, eller avvises uten at noe lagres. Grensene i FR-8 håndheves i backend. Uke valideres mot den lagrede horisonten, ikke mot konstanten 16. MPS-linjer kan bare gjelde nivå 0-varen, og byggenummer må være et heltall ≥ 1 og unikt i hovedplanen. Feil returneres i FastAPIs 422-format (`detail[].loc`, `detail[].msg`) med norske meldinger, og frontend viser dem ved feltet som `loc` peker på. Frontend kan validere tidlig for brukervennlighet, men backend er fasit.
- **Presisert i story 4.1 (2026-12-04):**
  - **Rekkefølge:** lag 1 (Pydantic i streng modus med `extra="forbid"`), så 404 for ukjent id i stien, så lag 2 (grensene mot lagrede data i `rbe/api/validation.py`). Ingenting skrives før lag 2 er godkjent. Lag 2 gir alle feil i én 422 i feltrekkefølge, høyst én feil per felt.
  - **Formen på `detail`:** hvert element er `{type, loc, msg}`, uten `input` og `ctx`. Lag 1 beholder Pydantics `type` og `loc` med norsk tekst per feiltype (`int_type`/`int_parsing`, `string_type`, `missing`, `extra_forbidden`, `json_invalid`, `model_attributes_type`, ellers «Ugyldig verdi.»). Behandleren gjelder hele appen, også innloggingen. Lag 2 har `type` `value_error` og `loc` `["body", felt]`. Tall over 2 147 483 647 gir «Tallet er for stort.». Formen og et ekte eksempel er låst i `testdata/validation-error-shape.json`, som både backendtesten og frontendtesten sjekker mot, og frontend leser lista som data i `ApiError.errors` (story 4.2).
  - **`PUT` erstatter hele raden**, og `note` på åpne ordre er valgfri med `""` som standard. Frontend sender derfor alle felt, også `note`, ellers tømmes notatet.
  - **Nivå 0 i frontend (story 4.2, vedtak 1):** `GET /api/items` gir `level_zero` fra den samme regelen som valideringen, så `/plan` vet hvilken vare en ny MPS-linje gjelder uten å regne nivåer selv.
  - **Nivå 0** er en vare som ikke er barn i noen BOM-linje, lest fra `bom_lines`, ikke med `low_level_codes`.
  - **CHECK som reserve:** tabellene har navngitte CHECK-begrensninger (`ck_<tabell>_<regel>`) for `source`, partiregel med kvantum, ikke-negative og positive heltall (med `typeof = 'integer'`) og `parent` ≠ `child`. Uke ≤ horisont og nivå 0 går på tvers av tabeller og sjekkes bare av API-et.
  - **Vedtak 1 (Thobias):** en kjøpt vare med BOM-linjer avvises ikke, fordi ingen rute i v1 kan lage tilstanden.
- **Presisert i story 4.4 (2026-12-06):**
  - **Sjekkene i kjernen er delt (tiltak 12 fra epic 2):** `check_bom` (like varer eller linjer, ukjente varer i en linje, og sykel i `low_level_codes`) og `check_planning` (første uke, MPS og åpne ordre, ledetid og partiregel). `low_level_codes` kjører bare BOM-sjekkene, så BOM-treet får LLC selv om planleggingen er ugyldig. `run_mrp` kjører begge.
  - **`GET /api/bom`** gir `{items, lines}` flatt og sortert på varenummer (vedtak 1 og 3). Varene har `id`, `name`, `source`, `lead_time_weeks` og `low_level_code` (vedtak 2), og nøklene er låst i `testdata/bom-keys.json` (vedtak 5). Frontend bygger treet av linjene, men regner ikke LLC.
- **Presisert i story 4.5 (2026-12-07):**
  - **Mengde per og varedata:** `PATCH /api/bom-lines/{parent}/{child}` tar `qty_per` og varedataene for barnet (`lead_time_weeks`, `lot_rule`, `lot_quantity`) i ett kall og én transaksjon, så redigeringspanelet aldri lagrer halvveis (vedtak 1). Svaret er `{line, item}` i formen fra `GET /api/bom`. `PATCH /api/items/{id}` tar `on_hand` og de samme varedataene, også for nivå 0-varen, som ikke har noen BOM-linje. Begge rutene bruker de samme sjekkene. **Presisert i tiltak 19 (2026-12-08):** redigeringspanelet sender bare feltene som er endret siden det åpnet eller siste lagring, så et panel fra et gammelt tre ikke skriver nyere varedata tilbake. Partiregel og kvantum sendes alltid sammen, fordi rutene krever regelen når kvantumet sendes. Nøklene i svaret `{line, item}` er låst i `bom_line_edit` i `testdata/bom-keys.json`, og MPS-linjer og åpne ordre i `testdata/mps-lines-keys.json` og `testdata/scheduled-receipts-keys.json`.
  - **Valgfrie felt (vedtak 4):** alle felt i kroppene er valgfrie, men minst ett må være med («Minst ett felt må være med.» med `loc` `["body"]`). Et utelatt felt endres ikke, mens `null` i et tallfelt avvises. `lot_quantity` sendes bare sammen med `lot_rule`.
  - **Partiregel (vedtak 2 og 3):** flate felt `lot_rule` (`L4L` eller `FOQ`, sjekket i lag 2 for norsk melding) og `lot_quantity`. FOQ krever kvantum ≥ 1. L4L med et kvantum avvises, og ny regel uten kvantum fjerner det.
  - **Kontrakter:** `GET /api/bom` gir også `lot_rule` og `lot_quantity` per vare (`testdata/bom-keys.json`), og nøklene i `GET` og `PATCH /api/items`, med `level_zero` og varedataene, er låst i `testdata/items-keys.json` (vedtak 5).

### AD-8 — Innlogging med sesjonscookie, påkrevd som standard [ADOPTED]

- **Binds:** FR-1, NFR-2
- **Prevents:** ruter som glemmer innloggingssjekken, og token-håndtering i frontend
- **Rule:** Starlette `SessionMiddleware` gir en signert cookie (httpOnly, SameSite=Lax). Passord hashes med `pwdlib` (argon2). Alle rutere under `/api` får avhengigheten `require_user`. De eneste unntakene er `POST /api/auth/login` og `GET /api/health`. En test går gjennom `app.routes` og sjekker at alle andre ruter gir 401 uten innlogging. Feil brukernavn og feil passord gir samme feilmelding.
- **Presisert i story 1.4:** `require_user` settes når ruteren tas med i `create_app()`, ikke på hver rute. Rutene leser brukeren med `CurrentUser` (`current_user`, som leser `request.state.user` og gir 401 hvis den mangler), og avhenger aldri av `require_user` selv. Gjorde de det, ville rutetesten ikke oppdage en ruter som er tatt med uten innloggingskravet. Rutetesten bruker `fastapi.routing.iter_route_contexts`, fordi FastAPI 0.165 ikke flater ut inkluderte rutere i `app.routes`. Sesjonscookien heter `rbe_session` og varer 8 timer.
- **Presisert etter retrospektiven av epic 1 (2026-11-27):**
  - **Ingen ruter utenfor `/api/`.** FastAPIs `/docs`, `/redoc` og `/openapi.json` er skrudd av i `create_app()`, og rutetesten feiler på alle ruter utenfor `/api/`. Valgt av Thobias etter Claudes anbefaling. Sensor bruker appen gjennom README og nettleseren, og de åpne sidene var de eneste rutene utenom unntakene som ikke krevde innlogging.
  - **Vern mot skrivende kall fra andre sider (story 3.1, tiltak 6, R6):** `SameSite=Lax` skiller ikke mellom porter på `localhost`, så en annen lokal side kunne sende en POST med cookien. Middlewaren `RejectCrossSiteWrites` (`rbe/api/cross_site.py`) gir 403 på `POST`, `PUT`, `PATCH` og `DELETE` når nettleserens `Sec-Fetch-Site` er `cross-site` eller `same-site`. `same-origin` (frontend gjennom Vite-proxyen), `none` og manglende header slippes gjennom. Valgt framfor en egen header, fordi nettleseren setter `Sec-Fetch-Site` selv, en side ikke kan forfalske den, og frontend ikke må endres. Alle metoder utenom `GET`, `HEAD` og `OPTIONS` regnes som skrivende. **Begrensning:** over http til en annen adresse enn `localhost`/`127.0.0.1`, og i eldre nettlesere uten `Sec-Fetch-Site` (f.eks. Safari før 16.4), mangler headeren, og da slipper vernet alt. En sjekk av `Origin` som reserve er vurdert og ikke tatt med. Appen kjøres bare lokalt (AD-11). Rutetesten fanger ikke endringer i middlewaren, så `tests/api/test_cross_site.py` er vernet. CHECK-begrensningene fra samme tiltak (R7) hører til 4.1.
  - **Kjent avveining:** cookien er tilstandsløs. Utlogging tømmer cookien i nettleseren, men en kopi av den er gyldig til den går ut, i opptil 8 timer. Det samme gjelder etter at passordet er endret eller databasen er tilbakestilt. Å sperre den ville kreve sesjonstilstand i databasen. Det er godtatt for en lokal demoapp med én bruker (triageloggen i story 1.4, nr. 7, og prøven i retrospektiven).
  - **Endret 2026-12-11 (AD-12):** utenfor `/api/` finnes nå én rute, den statiske serveringen av `frontend/dist` med `index.html` som reserve. Rutetesten godtar akkurat den og ingen andre. Alt under `/api/` krever fortsatt innlogging, med de samme to unntakene, og `/docs`, `/redoc` og `/openapi.json` er fortsatt av. På nett går trafikken over HTTPS til ett opphav, så begrensningen for http mot andre adresser enn `localhost` gjelder ikke der. Eldre nettlesere uten `Sec-Fetch-Site` slipper fortsatt gjennom vernet (rettet i gjennomgangen av PR #39).

### AD-9 — Konfigurasjon fra miljøvariabler med trygge standardverdier [ADOPTED]

- **Binds:** NFR-1, NFR-2, SM-3
- **Prevents:** hemmeligheter i repoet, og at appen ikke starter uten manuell oppsett
- **Rule:** All konfigurasjon leses med `pydantic-settings`, med prefikset `RBE_`: `RBE_DATABASE_URL`, `RBE_FIXTURE_PATH`, `RBE_SESSION_SECRET`, `RBE_DEMO_USERNAME`, `RBE_DEMO_PASSWORD` og `RBE_HTTPS_ONLY` (standard `false`, `true` gir cookien `Secure`, lagt til 2026-12-11 i AD-12). `.env` er valgfri og gitignorert. `backend/.env.example` lister alle variablene uten ekte verdier. Mangler `RBE_SESSION_SECRET`, lager appen en tilfeldig nøkkel ved oppstart og logger en advarsel. Demopassordet er et kjent demopassord og står i README. Ingen annen kode leser `os.environ`.

### AD-10 — Testene kjøres med én kommando og viser til krav og scenario [ADOPTED]

- **Binds:** NFR-3, NFR-7, SM-1, SM-4, SM-C2
- **Prevents:** tester som ikke kan spores til krav, og en kjerne som bare består fordi den er tilpasset testfartøyet
- **Rule:** `uv run pytest` i `backend/` kjører alle backendtester. README anbefaler formen `uv run python -m pytest`, som kjører de samme testene (se AD-11).
  - Fasittestene er parametrisert over scenario × vare × felt og sammenligner hele ukesarrayer. Testnavnet eller test-id-en oppgir scenario og FR-nummer. `exceptions` sammenlignes som usortert mengde.
  - Skalatesten bruker en generator med fast seed (~500 varer, 10 nivåer, en felles komponent på flere nivåer). Den sjekker at beregningen fullfører, at LLC stemmer med en uavhengig beregning av lengste vei, og at massebalansen fra NFR-3 går opp for alle varer.
  - Integrasjonstester mot `TestClient` og en midlertidig SQLite-fil dekker FR-1, FR-2, FR-3, FR-8 og AD-8.

### AD-11 — Lokal kjøring med to prosesser og samme opphav [ADOPTED]

- **Binds:** NFR-1, SM-3, AD-8
- **Prevents:** CORS-oppsett, cookie-problemer på tvers av porter, og tunge forutsetninger for sensor
- **Rule:** Forutsetninger: Git, uv og Node 26 LTS (Git lagt til i story 6.3). uv henter Python 3.14 fra `.python-version`. Backend startes med `uv run fastapi dev src/rbe/main.py` i `backend/`, og frontend med `npm run dev` i `frontend/`. Vite sender `/api` videre til backend, så nettleseren ser ett opphav. Ingen Docker, ingen produksjonsbygg i sensorflyten, og ingen eksterne tjenester.
- **Presisert i story 1.7 (2026-11-26):** README bruker `uv run python -m fastapi dev src/rbe/main.py` og `uv run python -m pytest` som hovedkommandoer. Noen Windows-maskiner nekter å kjøre konsollskriptene uv lager (`fastapi.exe`, `pytest.exe`, os error 5), og `python -m`-formen virker både med og uten den sperren. Prøven fra en ny klone viste sperren på skriptene. Der den også gjelder Python i `.venv`, lages `.venv` med Pythons egen `venv` før `uv sync`, som README forklarer under Feilsøking. Kommandoene over gjelder fortsatt på maskiner uten sperren. Valgt av Thobias framfor å beholde de korte kommandoene med en egen feilsøkingsdel.
- **Endret 2026-12-11 (AD-12):** «ingen Docker og ingen produksjonsbygg» gjelder fortsatt sensorflyten. Nettversjonen har sin egen `Dockerfile`, som bare Render bruker.

### AD-12 — Nettversjon på Render, ett opphav fra FastAPI [ADOPTED]

- **Binds:** NFR-8, AD-5, AD-8, AD-9, AD-11
- **Prevents:** en egen oppsettsvei for nett som avviker fra den lokale, og CORS eller cookie på tvers av opphav
- **Rule:** Nettversjonen er én webtjeneste på Render (gratisplan), bygd fra `Dockerfile` i repoets rot og beskrevet i `render.yaml`, med automatisk utrulling fra `main`. Dockerfila har to steg: Node 26 bygger `frontend/dist`, og et uv-image med Python 3.14 kjører `uv sync --frozen --no-dev` og `fastapi run` på porten Render oppgir. Render sjekker helsen på `GET /api/health`. I imaget kopieres `testdata/`, og `render.yaml` setter `RBE_FIXTURE_PATH` og `RBE_DATABASE_URL` til faste stier, fordi standardstiene regnes ut fra pakkens plassering (AD-4, AD-9; lagt til i gjennomgangen av PR #39). Lagt til 2026-12-11 etter [endringsforslaget](../../sprint-change-proposal-2026-12-11.md), med Thobias sine valg.
  - **Ett opphav:** FastAPI serverer `frontend/dist` utenfor `/api/`. Filer som finnes, serveres som de er, og alle andre stier gir `index.html`, så React Router tar over. Ukjente stier under `/api/` gir 404 som JSON, aldri `index.html`. Mangler `dist` (ny klone, testene), starter appen som før uten frontend.
  - **Database:** SQLite på tjenestens eget filsystem, som tømmes ved omstart og når tjenesten har sovet. Da seedes scenario A på nytt (AD-5 uendret). Én instans.
  - **Konfigurasjon:** `RBE_SESSION_SECRET` genereres av Render og ligger bare der. `RBE_HTTPS_ONLY=true` gir cookien `Secure`. Lokalt er den av, fordi Vite kjører over http.
  - **Demobruker:** demo/demo, som lokalt (Thobias 2026-12-11). **Kjent avveining:** alle som finner URL-en, kan logge inn og endre dataene, også mens sensor tester. «Tilbakestill til testdata» og omstart retter det. Mange innloggingsforsøk kan også gjøre den lille maskinen treg, fordi argon2 krever mye regnekraft, og det er ikke vernet mot. Appen har ingen ekte data.
  - Lokal kjøring etter AD-11 er uendret. Docker brukes bare av Render, og sensor trenger det ikke.
  - **Presisert i story 6.2 (Thobias, 2026-12-13):** tjenesten heter `redballexpress` og ligger i Frankfurt. Den har det egne domenet `redballexpress.no` under `domains` i `render.yaml`, med `www` som videresending, og `redballexpress.onrender.com` virker fortsatt. Tjenesten opprettes fra `main` og følger branchen til Blueprinten, så `render.yaml` har ikke `branch`. Planen var å opprette den fra story-branchen før flettingen, men Thobias flettet PR #44 før godkjenningen fra GitHub kom, og valgte `main`. Godkjenningen av Render-appen i IBE160-2026 var heller ikke kommet 2026-12-14, så tjenesten bygges fra den offentlige URL-en til repoet (Thobias, framfor en fork eller å vente). **Avvik fra regelen over:** utrullingen er manuell (**Manual Deploy**) etter hver fletting til `main`, ikke automatisk. Kommer godkjenningen senere, kan tjenesten kobles til GitHub for automatisk utrulling. Den statiske ruten er `/{path:frontend}`, der stikonverteringen aldri passer med `api` eller `api/…`, så ukjente stier under `/api/` gir 404 som JSON for alle metoder. `create_app()` tar mappa med den bygde frontend som parameter, og testene peker den bort, så de ikke avhenger av et lokalt bygg.
  - **Endret i gjennomgangen av 6.2 (Thobias, 2026-12-13):** en fil som mangler under `/assets/`, gir 404, ikke `index.html`, så en fane som er åpen under en ny utrulling, får en feil i stedet for HTML som JavaScript. `index.html` sendes med `Cache-Control: no-cache`. `fastapi run` startes med `--proxy-headers --forwarded-allow-ips='*'`, så appen ser `https` bak Renders proxy.

## Konsistenskonvensjoner

| Område | Konvensjon |
| --- | --- |
| Navn i kode | Engelsk, etter feltnavnene i fasitens JSON: `item`, `bom`, `qty_per`, `mps`, `hull_no`, `on_hand`, `scheduled_receipt`, `planned_order`, `low_level_code`, `lot_sizing`. Python `snake_case`, TypeScript `camelCase` for variabler og `PascalCase` for komponenter. JSON over API-et beholder `snake_case` |
| Tekst i brukergrensesnittet | Norsk, med begrepene fra PRD §3 (vare, bestillingsforslag, exception-melding, byggenummer) |
| Uker | Heltall. Uke 1 er første planuke. Forfalte frigivelser har `release_week` ≤ 0 (R9). Arrayindeks 0 = uke 1 |
| Mengder | Heltall overalt (FR-8). Ingen flyttall i kjernen |
| Id-er | Fasitens varenummer (f.eks. `MOT-210`) er primærnøkkel for varer, og (forelder, barn) for BOM-linjer. MPS-linjer og åpne ordre får heltalls-id fra databasen, siden fasiten ikke gir dem id |
| Meldingstekst | Frontend lager den norske teksten for exception-meldinger fra `type`, tallfeltene og varenavnet. Backend lager bare valideringsmeldinger (AD-7) |
| API | REST med JSON under `/api`. Ressurser i flertall med bindestrek (`/api/mps-lines`). Feil: FastAPIs standardformat (`detail`) |
| Tid | `created_at` på kjøringer lagres som UTC ISO 8601 og vises i lokal tid |
| Logging | Standardbibliotekets `logging` i backend. Ingen `print` i appkode |
| Lint og format | Backend: `uv run python -m ruff check` og `uv run python -m ruff format`. Frontend: `npx biome check`. Konfigurasjonen ligger i `pyproject.toml` og `biome.json` |
| Sporbarhet | Tester, commits og stories viser til FR-nummer, og beregningstester oppgir scenario (CLAUDE.md) |

## Stack

| Navn | Versjon |
| --- | --- |
| Python (via uv, `.python-version`) | 3.14 |
| uv | ≥ 0.12 |
| FastAPI (`fastapi[standard]`, med CLI og Uvicorn) | 0.165.0 |
| SQLAlchemy | 2.1.9 |
| SQLite | følger med Python (`sqlite3`) |
| pydantic-settings | 2.16.3 |
| pwdlib (`pwdlib[argon2]`) | 0.4.2 |
| itsdangerous (for `SessionMiddleware`) | 2.2.0 |
| pytest | 9.2.0 |
| ruff | 0.17.6 |
| Node.js | 26 LTS |
| Vite (mal `react-ts`) | 8.3.8 |
| React | 19.3.1 |
| React Router | 8.5.2 |
| TypeScript (som Vite-malen `react-ts` setter) | ~7.0.2 |
| Biome | 2.6.8 |
| @fontsource/manrope (font, serveres lokalt) | 5.3.0 |
| Vitest (bare ved behov for ren frontendlogikk) | 5.1.1 |

## Strukturfrø

Utgangspunkt ved oppstart. Når koden finnes, er det koden som gjelder.

```text
backend/
  pyproject.toml  uv.lock  .python-version  .env.example
  data/                 # SQLite-fil (gitignorert)
  src/rbe/
    main.py             # FastAPI-app, middleware, oppstart (create_all + seed)
    config.py           # pydantic-settings (AD-9)
    fixture.py          # eneste parser av fasitformatet (AD-4)
    mrp/                # ren kjerne (AD-1): typer, llc, netting, exceptions, compare
    db/                 # tabeller, sesjon, seed, reset, repositories
    api/                # rutere, skjemaer, auth
  tests/
    conftest.py         # sti til testdata/testfartoy-v1
    mrp/                # fasittester A–E, skalatest, renhetstest
    api/                # integrasjonstester
frontend/
  package.json  vite.config.ts  biome.json
  src/
    api/                # fetch-klient mot /api
    pages/              # innlogging + de fire skjermbildene
    components/
testdata/testfartoy-v1/ # fasit (uendret)
docs/                   # ai-log.md, manuell testplan (SM-2)
  media/                # skjermbilder og video (CLAUDE.md), YYYY-MM-DD-<hva>.png/.mp4
_bmad-output/           # planleggingsdokumenter
Dockerfile              # nettversjonen (AD-12)
render.yaml             # tjenesten på Render (AD-12)
README.md
```

```mermaid
erDiagram
  ITEM ||--o{ BOM_LINE : "forelder i"
  ITEM ||--o{ BOM_LINE : "barn i"
  ITEM ||--o{ MPS_LINE : "planlagt i"
  ITEM ||--o{ SCHEDULED_RECEIPT : "har"
  PLANNING_SETTINGS {
    int horizon_weeks
    int input_revision
  }
  USER {
    string username
  }
  MRP_RUN {
    int input_revision
    string result_json
  }
```

```mermaid
graph LR
  subgraph Lokal maskin
    B[Nettleser] -->|localhost Vite| V[Vite dev-server]
    V -->|proxy /api| F[FastAPI dev-server]
    F --> S[(SQLite-fil backend/data)]
    F -->|leser ved seed og tilbakestilling| J[testdata/testfartoy-v1/input.json]
  end
```

```mermaid
graph LR
  subgraph Render
    B2[Nettleser] -->|HTTPS| F2[FastAPI: /api + frontend/dist]
    F2 --> S2[(SQLite, tømmes ved omstart)]
  end
```

## Kart fra krav til arkitektur

| Krav | Ligger i | Styres av |
| --- | --- | --- |
| FR-1 Innlogging | `rbe.api` (auth), `rbe.db` (bruker) | AD-8, AD-9 |
| FR-2, FR-3 Testdata og tilbakestilling | `rbe.db` (seed, reset), `rbe.fixture` | AD-4, AD-5 |
| FR-4 BOM-tre | `rbe.api` → `rbe.mrp` (LLC), `frontend/pages` | AD-2 |
| FR-5–FR-8, FR-18 Redigering og validering | `rbe.api`, `rbe.db` | AD-7 |
| FR-9 Kjøre MRP | `rbe.api` → `rbe.db` → `rbe.mrp` | AD-1, AD-3, AD-6 |
| FR-10–FR-14 Beregning og meldinger | `rbe.mrp` | AD-1, AD-2, AD-10 |
| FR-15, FR-16 Visninger | `frontend/pages` | AD-2 |
| FR-17 Endringsmarkering | `rbe.mrp` (sammenligning), `frontend` (visning) | AD-6 |
| FR-19 Eksport til CSV | `frontend` (`mrp/csv.ts`, `mrp/download.ts`), fra kjøringen siden har. Ingen ny rute, så AD-8 er dekket av at kjøringen er hentet bak innlogging (vedtak 1 i story 7.1) | AD-6, AD-8 |
| NFR-1, SM-3 Kjørbar lokalt | README, `backend/`, `frontend/` | AD-9, AD-11 |
| NFR-2 Ingen hemmeligheter | `config.py`, `.env.example` | AD-9 |
| NFR-3, SM-1, SM-C2 Testbar kjerne | `rbe.mrp`, `tests/mrp` | AD-1, AD-4, AD-10 |
| NFR-4 Respons | `rbe.mrp` (synkron beregning i forespørselen) | AD-6 |
| NFR-5 Stabilitet | `rbe.api`, `rbe.db` | AD-5, AD-7 |
| NFR-6 Tilgjengelighet | `frontend` | [EXPERIENCE.md](../../ux-designs/ux-Red%20Ball%20Express-2026-11-24/EXPERIENCE.md) → Accessibility Floor, [DESIGN.md](../../ux-designs/ux-Red%20Ball%20Express-2026-11-24/DESIGN.md) → Colors |
| NFR-7, SM-4 Sporbarhet | tester, commits, stories | AD-10, konvensjoner |
| NFR-8 Tilgjengelig på nett | `Dockerfile`, `render.yaml`, `main.py` (statisk servering) | AD-8, AD-9, AD-12 |
| SM-2 Manuell testplan | `docs/` | AD-6 |

## Utsatt

| Beslutning | Hvorfor den kan vente |
| --- | --- |
| ~~Visuelt uttrykk, komponentbibliotek, CSS-tilnærming og skjermbildenes oppbygging (NFR-6)~~ | Avgjort i UX-steget 2026-11-24: [DESIGN.md](../../ux-designs/ux-Red%20Ball%20Express-2026-11-24/DESIGN.md) og [EXPERIENCE.md](../../ux-designs/ux-Red%20Ball%20Express-2026-11-24/EXPERIENCE.md). Ingen komponentbibliotek, egen CSS med tokens |
| Endepunktenes eksakte stier og nyttelast | Følger av stories innenfor AD-2, AD-7 og API-konvensjonen |
| Omfang av frontendtester (Vitest) og ende-til-ende-tester | FR-15–FR-17 dekkes av manuell testplan (SM-2). Vurderes når skjermbildene finnes |
| Statisk typesjekk i Python (mypy/pyright/ty) | Ruff og testene dekker v1. Kan legges til uten å endre strukturen |
| CI (GitHub Actions) | Ikke et krav. `uv run python -m pytest` lokalt er sensorflyten. Kan legges til senere uten arkitekturendring |
| ~~Drift utenfor lokal maskin, produksjonsbygg, HTTPS, flere brukere~~ | Avgjort 2026-12-11 i AD-12: én demotjeneste på Render. Flere brukere er fortsatt utenfor v1 |
| Alt i trinn 2 (strukturredigering av BOM, sikkerhetslager, meldinger for åpne ordre) | PRD §7.2. v1 designes ikke for det |
