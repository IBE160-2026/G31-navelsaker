---
title: 'Story 4.1: API for MPS, åpne ordre og lagerbeholdning med validering'
type: 'feature'
created: '2026-12-04'
status: 'done'
baseline_commit: 'ff98bf6a22c801656d1bb2fba4c6ba7b10f5caff'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Inndataene kan bare endres rett i SQLite. Ingen API skriver hovedplan, åpne ordre eller lager, FR-8 håndheves bare av fasitparseren og delvis av kjernen, og tabellene har ingen CHECK-begrensninger (tiltak 6 fra epic 1, R7).

**Approach:** Rutere for `mps-lines`, `scheduled-receipts` og `on_hand` på `items`, med all validering i én modul som gir FastAPIs 422-format med norske meldinger. CHECK-begrensninger i tabellene er reserven.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-5, FR-6, FR-7, FR-8, NFR-5, AD-7, tiltak 6 (R7).
- **Ruter** (i lista over beskyttede rutere i `create_app()`):
  - `GET /api/mps-lines` sortert på (`week`, `hull_no`), `POST` (201), `PUT /{id}` (200), `DELETE /{id}` (204). Felt: `id`, `item`, `week`, `quantity`, `hull_no`.
  - `/api/scheduled-receipts` på samme måte, sortert på (`week`, `item`, `id`). Felt: `id`, `item`, `week`, `quantity`, `note` (valgfri, standard `""`).
  - `GET /api/items` sortert på `id` med `id`, `name`, `source`, `unit`, `on_hand`, og `PATCH /api/items/{id}` med `{"on_hand": n}`, der `on_hand` er påkrevd (4.5 utvider kroppen).
  - Kroppen har aldri `id`, som står i stien. `POST`, `PUT` og `PATCH` gir hele raden tilbake i samme form som `GET`. `PUT` erstatter hele raden.
  - Ukjent id gir 404 med «Fant ikke MPS-linjen 7.», «Fant ikke den åpne ordren 7.» eller «Fant ikke varen XYZ.».
- **Validering i `rbe/api/validation.py`, i rekkefølgen lag 1, 404, lag 2.** Lag 2 kjører bare når lag 1 er godkjent, og ingenting skrives før lag 2 er godkjent:
  1. Pydantic i streng modus med `extra="forbid"`. En behandler for `RequestValidationError` (gjelder hele appen, også innloggingen) gir norsk tekst per feiltype: `int_type` og `int_parsing` «Må være et heltall.», `string_type` «Må være tekst.», `missing` «Feltet må fylles ut.», `extra_forbidden` «Ukjent felt.», `json_invalid` «Ugyldig JSON.», `model_attributes_type` «Kroppen må være et JSON-objekt.», og ellers «Ugyldig verdi.».
  2. Grensene mot lagrede data, med alle feil i én 422 i feltrekkefølge, høyst én feil per felt: «Uke må være mellom 1 og {horisont}.» (fra `planning_settings`), «Antall må være minst 1.», «Lagerbeholdningen kan ikke være negativ.», «Byggenummer må være minst 1.», «Byggenr. {n} finnes allerede.» (linja selv unntatt ved `PUT`), «Tallet er for stort.» (over 2 147 483 647, ellers gir SQLite `OverflowError`), «Varen {id} finnes ikke.», og for MPS på en vare som finnes, men ikke er på nivå 0, «Hovedplanen kan bare gjelde {id-ene på nivå 0}.».
  - Hvert element i `detail` er `{type, loc, msg}`, uten `input` og `ctx`. Lag 1 beholder Pydantics `type` og `loc`, og lag 2 har `type` `value_error` og `loc` `["body", felt]`.
- **Nivå 0** er en vare som ikke er barn i noen BOM-linje, lest fra `bom_lines`. Ikke med `low_level_codes`, som også avviser MPS og vareparametre (R6, tiltak 12 hører til 4.4).
- **CHECK-begrensninger med navn.** Alle tallkolonner har også `typeof(kolonne) = 'integer'`:
  - `items`: `source` i (`make`, `purchase`), `(lot_rule = 'L4L' AND lot_quantity IS NULL) OR (lot_rule = 'FOQ' AND lot_quantity IS NOT NULL AND lot_quantity >= 1)`, `lead_time_weeks`, `on_hand` og `safety_stock` ≥ 0. Skrives slik fordi SQLite godtar en CHECK som blir `NULL`.
  - `bom_lines`: `qty_per` ≥ 1, `parent` ≠ `child`. `mps_lines`: `week`, `quantity`, `hull_no` ≥ 1. `scheduled_receipts`: `week`, `quantity` ≥ 1. `planning_settings`: `first_week` = 1, `horizon_weeks` ≥ 1.
  - Uke ≤ horisont og nivå 0 går på tvers av tabeller og sjekkes bare av API-et.
- **Vedtak 1 (Thobias, 2026-12-04):** en kjøpt vare med BOM-linjer avvises ikke, fordi ingen rute i v1 kan lage tilstanden. Punktet lukkes i `deferred-work.md`.
- **Vedtak 2 (Thobias, 2026-12-04):** gammel `rbe.db` sjekkes ikke i 4.1. README og AD-5 sier at fila må slettes for å få CHECK-begrensningene. Sjekken ved oppstart kommer i 4.6.
- **Vedtak 3 (Thobias, 2026-12-04):** specen holdes samlet, over 1 600 tokens.

**Never:**
- Ingen endring i `rbe/mrp/`, `testdata/` eller frontend (4.2).
- Ingen nye varer, BOM-linjer, endring av `source`, revisjonsteller (4.6), tilbakestilling (4.3) eller nye avhengigheter.

## I/O & Edge-Case Matrix

Radene med 422 gjelder både `POST` og `PUT`, for MPS og åpne ordre der feltet finnes.

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Gyldig endring | `POST`/`PUT`/`DELETE` på MPS og åpne ordre, `PATCH` lager 0 | 201/200/204 med raden, neste `GET` viser endringen | – |
| Ukegrenser | Uke 1 og 16, så 0 og 17 | 1 og 16 godtas, 0 og 17 gir 422 på `week` | Uendret database |
| Lagret horisont 12 | `horizon_weeks` = 12 i testen, MPS i uke 14 | 422 «Uke må være mellom 1 og 12.» | Uendret database |
| Ugyldige tall | Antall 0, lager −1, byggenummer 0, antall 10^30 | 422 på feltet | Uendret database |
| Ikke heltall | `1.5`, `"1"`, `true`, `null`, felt mangler, `item` som tall | 422 med meldingen for feiltypen | Uendret database |
| Feil form | Tom kropp, kroppen `[]`, `PATCH {}`, `id` i kroppen, id «abc» i stien | 422 med meldingen for feiltypen | Uendret database |
| Duplikat byggenummer | Ny linje med byggenr. 2, eller linje 1 endret til 2 | 422 på `hull_no` | Uendret database |
| Eget byggenummer | `PUT` på byggenr. 2 med samme `hull_no` og ny uke | 200 | – |
| Feil vare | MPS for `MOT-210`, MPS for `XYZ`, åpen ordre for `XYZ` | 422 med én feil på `item`: nivå 0 eller «finnes ikke» | Uendret database |
| Flere feil | Uke 0 og antall 0 i samme kropp | Én 422 med begge feltene | Uendret database |
| Ukjent id | `PUT` id 999 med uke 0, `DELETE` id 999, `PATCH` vare `XYZ` | 404 | – |
| Tom hovedplan | Alle MPS-linjer slettet, så kjøring | 201 uten forslag og meldinger | – |
| Scenario B | Fra seedet A: `PUT` byggenr. 2 til uke 14, så kjøring | Resultat = `expected.json` B | – |
| Scenario C | Fra seedet A: `PATCH` GIR-220 `on_hand` 0, så kjøring | Resultat = `expected.json` C | – |
| CHECK som reserve | Én ugyldig rad per begrensning rett i databasen, også FOQ med `NULL` og `1.5` | `IntegrityError` med navnet på begrensningen | – |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/db/models.py` -- `__table_args__` med `CheckConstraint`. `hull_no` har allerede `unique=True`.
- `backend/src/rbe/api/mrp_runs.py` -- mønsteret for en ruter med `DbSession`, `CurrentUser` og svarmodeller. `get_session` ruller tilbake ved `HTTPException`.
- `backend/src/rbe/main.py` -- tuppelen over beskyttede rutere, og behandleren for `RequestValidationError`.
- `backend/tests/api/test_mrp_run.py:42-52` -- bare `_fasit_deviations` flyttes til en delt hjelper i `tests/api/`, ikke `_load_scenario`, så B og C må gå gjennom API-et (V3 fra epic 2).
- `backend/tests/api/test_mrp_run.py:195`, `test_seed.py:218`, `test_session_transaction.py:42` -- skriver rader rett i databasen, men bryter ingen CHECK, og skal bestå uendret. Det samme gjelder `test_routes_require_login.py` (401 kommer før kroppen valideres) og `test_cross_site.py`. `test_auth.py:77` sjekker bare status, og 422 fra innloggingen blir norsk med vilje.
- `ARCHITECTURE-SPINE.md` -- AD-7: nivå 0, formen på `detail`, de norske feiltypene og CHECK som reserve. AD-5: vedtak 2.

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/db/models.py` -- CHECK-begrensningene -- tiltak 6.
- [x] `backend/src/rbe/api/validation.py` -- behandleren, hjelperen for én 422 med flere feil, og grensesjekkene -- FR-8, AD-7.
- [x] `backend/src/rbe/api/mps_lines.py`, `scheduled_receipts.py`, `items.py`, `main.py` -- ruterne -- FR-5, FR-6, FR-7.
- [x] `backend/tests/api/test_mps.py`, `test_scheduled_receipts.py`, `test_on_hand.py` -- radene i matrisen uten 422 -- FR-5, FR-6, FR-7.
- [x] `backend/tests/api/test_validation.py` -- 422-radene parametrisert over (`POST`, `PUT`) × (MPS, åpne ordre), med `loc`, melding og formen `{type, loc, msg}`, og et øyeblikksbilde av inndatatabellene før og etter. Øyeblikksbildet viser utfallet, ikke at ingenting ble skrevet før rullingen. CHECK-raden -- FR-8, NFR-5, tiltak 6.
- [x] `ARCHITECTURE-SPINE.md`, `README.md`, `deferred-work.md` -- AD-7, AD-5, vedtak 1 og 2, og punktet fra 2.1 om verdiene i inndataene: negative mengder er løst, og mengde per kan først redigeres i 4.5.

Dokumentasjonscommiten retter også `[x ]` til `[x]` i `.logs/thobias-navelsaker/issues.md`.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Ruff, rutetest) står i `epics.md` under «Felles for alle stories».

## Implementation Notes

- **Implementert av en subagent** etter specen (`dd65005`). Claude leste hele diffen og fant at FR-6 og FR-7 var byttet. Det ble rettet sammen med funnene fra kodegjennomgangen i `ce93aec`.
- **SQLite og `typeof`:** `first_week = 1.0` lagres som heltallet 1 før CHECK kjøres, så testraden for `typeof` på `first_week` bruker 1.5.
- **Vaktprøve:** uten ukesjekken feiler 18 valideringstester (subagenten prøvde det før commit).
- **Hele suiten etter rettingen:** 884 tester består med 0 skipped. `ruff check` og `ruff format --check` er rene.
- **Manuell sjekk (2026-12-04)** med ny databasefil og backend og frontend startet, med kall gjennom Vite-proxyen på `localhost:5173`:
  - innlogging ga 200
  - `PUT /api/mps-lines/2` (byggenr. 2) med uke 14 ga 200
  - uke 17 ga 422 med `[{"type":"value_error","loc":["body","week"],"msg":"Uke må være mellom 1 og 16."}]`
  - samme `PUT` med `Sec-Fetch-Site: same-site` ga 403
  - `GET` etterpå viste uke 14

## Spec Change Log

## Review Triage Log

**Gjennomgang av specen før koden (2026-12-04, én subagent med adversarial, grensetilfeller og hull i verifiseringen).** Påstandene er prøvd med kode i midlertidige filer. Fasiten A–E bryter ingen CHECK, og RBE-000 er eneste vare på nivå 0.

| # | Funn | Vurdering | Utfall |
|---|---|---|---|
| 1 | SQLite godtar en CHECK som blir `NULL`, så FOQ med `NULL` slipper gjennom | høy | Rettet: uttrykket står i specen, og FOQ med `NULL` er en testrad |
| 2 | `IntegrityError` kan komme fra en annen regel enn den som testes | middels | Rettet: testen sjekker navnet på begrensningen |
| 3 | 10^30 består lag 2 og gir `OverflowError` (500) | middels | Rettet: «Tallet er for stort.» og en matriserad |
| 4 | MPS for `XYZ` kan gi 500 eller to feil på `item` | middels | Rettet: «finnes ikke» før nivå 0, høyst én feil per felt, og en matriserad |
| 5 | `PATCH {}` og `null` er ikke avgjort | middels | Rettet: `on_hand` er påkrevd |
| 6 | `int_parsing`, `model_attributes_type` og tom kropp gir engelsk tekst | middels | Rettet: oversatt, med reservetekst og matriserader |
| 7 | Grensene testes ikke på `PUT` | middels | Rettet: parametrisert over `POST`/`PUT` × MPS/åpne ordre |
| 8 | `id` i kroppen og svaret fra `POST` er ikke avgjort | middels | Rettet: kroppen uten `id`, svaret er hele raden |
| 9 | En delt `_load_scenario` lar B og C bestå uten API-et | middels | Rettet: bare `_fasit_deviations` flyttes, og B og C går via `PUT` og `PATCH` |
| 10 | To former på `detail` (`input`, `ctx`) | lav | Rettet: alltid `{type, loc, msg}` |
| 11 | Rekkefølgen mellom 404 og lagene er ikke avgjort | lav | Rettet: lag 1, 404, lag 2 |
| 12 | Behandleren endrer også 422 fra innloggingen | lav | Rettet: står i Code Map som med vilje |
| 13 | CHECK med `>=` stopper ikke tekst og desimaltall | lav | Rettet: `typeof = 'integer'` på tallkolonnene |
| 14 | Øyeblikksbildet skiller ikke «ikke skrevet» fra «rullet tilbake» | lav | Godtatt: testen viser utfallet, og det står i oppgaven |
| 15 | Punktet fra 2.1 i `deferred-work.md` berøres, men nevnes ikke | lav | Rettet: med i dokumentasjonsoppgaven |

**Kodegjennomgang (2026-12-04, tre lag: Blind Hunter (BH), Edge Case Hunter (EC) og Verification Gap (VG)), pluss Claude sin egen lesing av diffen (C).** Ingen funn krevde endring i specen, så alt gikk som patch eller avvisning.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | C | FR-6 og FR-7 er byttet i `items.py`, `scheduled_receipts.py` og testene (lager er FR-6, åpne ordre FR-7) | middels | patch: docstringer og testnavn rettet (NFR-7) |
| 2 | BH, EC, VG | Id i stien over 64 bit gir `OverflowError` i `session.get` og 500. VG viste det med en test | middels | patch: id utenfor 1..`MAX_INTEGER` gir 404 før oppslaget, med test |
| 3 | BH | Begrunnelsen for `MAX_INTEGER` er feil: SQLite lagrer 64-bits heltall. Den samme begrunnelsen står i den frosne specen | lav | patch: docstringen sier at grensen er fast og holder tallene langt unna SQLite-grensen. Grensen selv beholdes |
| 4 | BH, VG | Grensen for «Tallet er for stort.» er bare prøvd med 10^30 | middels | patch: 2 147 483 647 godtas og 2 147 483 648 avvises |
| 5 | BH | Horisonttesten fanger ikke en feil på én (bare uke 14 med horisont 12) | middels | patch: uke 12 godtas, 13 avvises |
| 6 | BH, VG | Rekkefølgen er bare halvveis testet: 404 før lag 2 ikke for `PATCH`, lag 1 før 404 ikke i det hele tatt | lav | patch: `PATCH XYZ` med −1 gir 404, `PUT /999` med `week: "1"` gir 422 |
| 7 | VG | Et notat som ikke er tomt, sjekkes aldri etter `POST` | lav | patch: `note` «Ny» i svaret og i `GET` |
| 8 | BH | `assert isinstance` i behandleren forsvinner med `python -O` | lav | patch: `typing.cast` |
| 9 | BH | `"note"` står i feltrekkefølgen uten noen sjekk | lav | patch: fjernet |
| 10 | BH | CHECK-testene har ikke FR-nummer, og `typeof` er ikke prøvd for alle tabellene | lav | patch: id-er `FR-8-tiltak-6-…` og desimalrader for de øvrige tallkolonnene. `first_week = 1.0` lagres som heltallet 1 i SQLite, så raden bruker 1.5 |
| 11 | BH | Ingen test viser at 422 fra innloggingen nå er norsk | lav | patch: test i `test_auth.py` |
| 12 | BH | `epic-4-context.md` omtaler vedtak 1 og tiltak 6 som åpne | lav | patch: oppdatert av Claude |
| 13 | BH, EC | Tom liste over varer på nivå 0 gir «Hovedplanen kan bare gjelde .» | false | Krever at alle varer er barn (sykel). Ingen rute kan lage BOM-linjer, og fasiten har ingen sykel. En vare uten BOM-linjer på nivå 0 følger definisjonen i specen |
| 14 | EC | `planning_settings` uten rad 1 gir 500 | false | Raden lages alltid av seed, og ingen rute sletter den (samme vurdering som nr. 11 i 3.1) |
| 15 | BH | `{"item": ""}` gir «Varen  finnes ikke.» med dobbelt mellomrom, og `note` har ingen lengdegrense | lav | Avvist: kosmetisk i en lokal app med én bruker, og rettingen krever nye grener. 4.2 velger varen fra en liste |
| 16 | BH | `PUT` uten `note` tømmer notatet | false | Følger regelen «`PUT` erstatter hele raden» i specen. 4.2 må sende `note` hver gang, og det står i AD-7 sammen med formen |
| 17 | BH | Status `in-review` i specen og `in-progress` i sprintstatus spriker | false | Specen følger skillens tilstander. Sprintstatus settes til `review` i dokumentasjonscommiten etter CLAUDE.md |

## Design Notes

Grensene sjekkes i egen kode, ikke med `Field(ge=1)`, fordi Pydantics tekst er engelsk og ikke kjenner den lagrede horisonten. Da står hver norsk melding ett sted.

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn

**Manual checks:**
- Med ny databasefil, backend og frontend startet: `PUT /api/mps-lines/{id}` for byggenr. 2 med uke 14 og så 17 fra nettleserens konsoll på `localhost:5173`. Første gir 200, andre 422 med norsk melding.
