---
title: 'Tiltak 14 og 15 fra retrospektiven av epic 3: kontrakten mellom backend og frontend, og opprydding etter grensene mellom storiene'
type: 'chore'
created: '2026-12-03'
status: 'in-progress'
baseline_commit: '5122051fec8cdabc0edef3dc4e1d85cde6bfd853'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-retro-2026-12-03.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Feltene i kjøringen som ikke står i fasiten (`source`, `lead_time_weeks`, `lot_sizing`, `past_due_requirements`), er skrevet for hånd både i backendtestene og i testdataene i frontend. Feltene er valgfrie i TypeScript, så et nytt navn i backend gir «–» og ingen merknad i nettleseren mens alle tester er grønne (retrofunn R1). I tillegg er tre hjelpere løst på to måter fordi de ble laget i ulike stories (V3), en kommentar lover en rekkefølge som et JavaScript-objekt ikke holder (V5), `/forslag` og `/mrp` blir stående på «Henter …» når `latest` gir 200 med noe annet enn en kjøring (R3), og testen (e) for `BEGIN IMMEDIATE` avhenger av `sleep` (R4). Dette er tiltak 14 og 15, `epic-3-retro-item-14-…` og `epic-3-retro-item-15-…` i sprintstatus.

**Approach:** En felles fil med nøkkelsettene i en kjøring, som en backendtest sjekker mot ekte svar fra API-et og en frontendtest sjekker mot testdataene og typen. Så oppryddingen fra tiltak 15, uten ny funksjonalitet.

## Boundaries & Constraints

**Always:**
- **Kontraktsfila `testdata/mrp-run-keys.json`** (ny, utenfor `testfartoy-v1/`, så fasitregelen gjelder ikke). Den har `description` og fire sorterte lister: `run` (`created_at`, `id`, `result`), `result` (`exceptions`, `items`), `item` (de 15 feltene `_item_to_dict` gir i dag) og `past_due_requirement` (`parent`, `quantity`). Fila endres bare i samme commit som `_item_to_dict`, `ItemResult` og `scenarios.testdata.ts`.
- **Nøklene i `planned_orders`, `exceptions` og `lot_sizing` er med vilje utenfor fila.** De to første kommer fra fasiten og sammenlignes med verdier (`test_mrp_run.py:71-73`). `lot_sizing` har to former og er festet av `test_fr16_stored_result_has_item_fields_from_input`.
- **Begge kontraktstestene** sjekker at nøkkelsettet for kjøringen, resultatet, hver vare og hver oppføring i `past_due_requirements` er likt fila, og krever minst én oppføring i scenario D, så sjekken av oppføringene ikke er tom.
- **Backend:** `test_fr9_api_keys_match_contract` i `tests/api/test_mrp_run.py`, parametrisert over `SCENARIOS` med id-ene `{s}-FR-9-kontrakt`. For hvert scenario legges inndataene i databasen (`_load_scenario`), så sjekkes 201-svaret fra `POST /api/mrp-runs` og deretter svaret fra `GET /api/mrp-runs/latest`.
- **`test_llc.py`:** `test_ad2_json_shape_matches_fasit` sjekker nøkkelsettet per vare mot `item` i fila, og at fasitfeltene er en delmengde av den. `EXTRA_KEYS` fjernes. `INPUT_KEYS` blir (linje 110).
- **Frontend:** `scenarioResult` i `scenarios.testdata.ts` setter `past_due_requirements: []`, som backend gjør, og `scenarioDRun` overstyrer som før. Ny test `src/api/mrp.contract.test.ts` sjekker `scenarioARun`, `scenarioCRun` og `scenarioDRun` mot fila. Den har også `const ITEM_KEYS = {…} satisfies Record<keyof ItemResult, true>` og sjekker at de sorterte nøklene er lik `item` i fila, så typen er bundet til fila ved kompilering. Fila importeres slik `expected.json` gjør i dag.
- **Lenker (V3):** `ProposalsPage.tsx:76` og `MessagesSection.tsx:47` bruker `itemPath` fra `mrpTable.ts`.
- **Hjelpere (V3):** kopien av `compareText` i `messages.ts` fjernes, og `messages.ts` importerer den fra `proposals.ts`. `weeks` flyttes fra `messages.ts` til `proposals.ts`, der `weekLabel` og `sourceLabel` står, med testene sine. `messages.ts` og `mrpTable.ts` importerer den derfra.
- **Kommentaren i `api/mrp.ts:76` (V5)** sier at `items` er et objekt, så rekkefølgen fra backend (AD-3) holder ikke (nøkler som ser ut som heltall, kommer først), og at visningene sorterer selv.
- **Formsjekk i `api/mrp.ts` (R3):** `isMrpRun(value)` godtar et objekt som ikke er `null`, med tall `id`, tekst `created_at`, og `result` der `items` er et objekt som verken er `null` eller en liste, og `exceptions` er en liste (`Array.isArray`). `getLatestRun` gir `null` eller en kjøring som består sjekken, og kaster ellers en vanlig `Error`. `createRun` gir en kjøring som består sjekken, og kaster ellers. `errorText` gir da `SERVER_ERROR_TEXT` i begge tilfellene.
- **Testen (e) (R4):** `test_tiltak3_concurrent_writers_wait_instead_of_failing` bruker verken tråder eller `sleep`. Den lager en ekstra engine mot samme fil med `timeout=0` i URL-en (fra `app_client.app.state.engine.url`), med `make_engine`, så den får de samme lytterne. Mens den første transaksjonen holder skrivelåsen (etter `flush`), gir første lesing i en transaksjon på den ekstra engine-en `OperationalError` med «database is locked». Etter commit kan den ekstra engine-en lese og skrive. Den ekstra engine-en avsluttes med `dispose()` i `finally`. Id-en og docstringen beskriver det samme som før: den andre venter i stedet for å feile, og `timeout=0` gjør ventingen synlig som en lås ved start.

**Never:**
- Ingen endring i `src/` i backend, i `testdata/testfartoy-v1/`, i `useLatestRun`, `RunPanel` eller `RunMrpButton`, eller i testplanen. Ingen nye avhengigheter. Ingen endring av test-id-er som finnes. Feltene i `ItemResult` forblir valgfrie, fordi eldre kjøringer mangler dem.

## I/O & Edge-Case Matrix

Vaktprøvene gjøres midlertidig og tilbakestilles. R3-radene testes i `ProposalsPage.test.tsx` med mock av `fetch` per sti.

| Scenario | Mutasjon eller inndata | Expected Output / Behavior |
|---|---|---|
| A–E | Ingen | Kontraktstestene i begge ender består |
| Felt omdøpt i backend | `run.py`: `"lot_sizing"` → `"lot_rule"` i `_item_to_dict` | Backendtesten og `test_llc` feiler |
| Felt lagt til i backend | `run.py`: nytt felt i `_item_to_dict` | Backendtesten feiler til fila oppdateres |
| Felt omdøpt i frontend | `scenarios.testdata.ts`: `lead_time_weeks` → `leadTime` | Frontendtesten og `npm run build` feiler |
| Felt lagt til i typen | `ItemResult` får et valgfritt felt som ikke er i fila | `npm run build` feiler (`satisfies`) |
| `past_due_requirements` borte i D | `scenarioDRun` setter ikke feltet | Frontendtesten feiler |
| `latest` gir 200 uten kjøring, før en kjøring er vist | HTML-body, `{}` eller `[]` | Feillinje med `SERVER_ERROR_TEXT` og «Prøv igjen», ingen «Henter …» |
| `latest` gir 200 uten kjøring etter en gyldig kjøring («Prøv igjen») | HTML-body | Feillinje med «Prøv igjen», og den viste kjøringen står uendret |
| `POST` gir 201 uten kjøring | HTML-body | Feillinje med `SERVER_ERROR_TEXT`, ingen bekreftelse, og den viste kjøringen står uendret |
| `latest` gir 200 med `null` | – | Uendret: ingen kjøring, ingen feillinje |
| Statuslinja på forsiden ved feil form | HTML-body fra `latest` | Uendret: viser ingenting (`HomePage.tsx:67-72`) |
| Vanlig `BEGIN` | `session.py:45`: `"BEGIN IMMEDIATE"` → `"BEGIN"` | Testen (e) feiler i 20 av 20 kjøringer |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/mrp/run.py:104-128` -- `_item_to_dict`, kilden til nøkkelsettet. Bare til vaktprøvene.
- `backend/tests/api/test_mrp_run.py` -- `_load_scenario` (34), id-mønsteret (52-54), `SCENARIOS` fra `tests.mrp.support`. Den nye testen legges her.
- `backend/tests/mrp/test_llc.py:31-32, 69-76` -- `INPUT_KEYS`, `EXTRA_KEYS` og `test_ad2_json_shape_matches_fasit`.
- `backend/tests/conftest.py:75` -- `FIXTURE_DIR`. Kontraktsfila ligger i `FIXTURE_DIR.parent`.
- `backend/tests/api/test_session_transaction.py:103-132` -- testen (e). Bare den bruker `threading` og `time`, så begge importene fjernes.
- `backend/src/rbe/db/session.py:10-21, 45` -- `make_engine` med lytterne, og `BEGIN IMMEDIATE` til vaktprøven.
- `frontend/src/mrp/scenarios.testdata.ts:16-39, 83-92` -- `scenarioResult` og `scenarioDRun`.
- `frontend/src/api/mrp.ts:39-55, 76, 90-97` -- `ItemResult`, kommentaren, `getLatestRun` og `createRun`.
- `frontend/src/api/client.ts:84-94` -- `readJson` gir `undefined` for en body som ikke er JSON.
- `frontend/src/mrp/mrpTable.ts:13, 19` -- import av `weeks`, og `itemPath`.
- `frontend/src/mrp/messages.ts:28, 97` -- `weeks` og kopien av `compareText`. `messages.test.ts:147` tester `weeks`.
- `frontend/src/mrp/proposals.ts:10, 55, 82` -- `SERVER_ERROR_TEXT`, `compareText` og `errorText`.
- `frontend/src/pages/ProposalsPage.tsx:76`, `frontend/src/mrp/MessagesSection.tsx:47` -- lenkene.
- `frontend/src/pages/ProposalsPage.test.tsx:22-32` -- mock av `fetch` per sti.

## Tasks & Acceptance

**Execution:**
- [ ] `testdata/mrp-run-keys.json`, `backend/tests/api/test_mrp_run.py`, `backend/tests/mrp/test_llc.py`, `frontend/src/mrp/scenarios.testdata.ts`, `frontend/src/api/mrp.contract.test.ts` -- kontraktsfila og testene i begge ender -- R1, FR-9, FR-15, FR-16
- [ ] `ProposalsPage.tsx`, `MessagesSection.tsx`, `messages.ts`, `proposals.ts`, `mrpTable.ts`, `messages.test.ts`, `proposals.test.ts`, kommentaren i `api/mrp.ts` -- lenker, hjelpere og kommentar -- V3, V5
- [ ] `frontend/src/api/mrp.ts` og `frontend/src/pages/ProposalsPage.test.tsx` -- formsjekken med testene for R3-radene i matrisen -- R3, FR-9
- [ ] `backend/tests/api/test_session_transaction.py` -- testen (e) uten tråder og `sleep` -- R4
- [ ] Prøv vaktene i matrisen (rad 2–6 og den siste), se at testene feiler, tilbakestill og før resultatet i Implementation Notes. Den siste raden kjøres i `backend/` med `for i in $(seq 20); do uv run python -m pytest -q -k concurrent_writers || echo FEIL; done`.

**Prosess:** commits etter CLAUDE.md for endringer utenfor en story, én per sak, i denne rekkefølgen:
1. spec, med tiltak 14 og 15 satt til `in-progress` med skriptet;
2. «Tiltak 14: test kontrakten mellom backend og frontend»;
3. «Tiltak 15: bruk felles hjelpere for lenker, tekstsortering og ukeantall»;
4. «Tiltak 15: gi feillinje når API-et ikke svarer med en kjøring»;
5. «Tiltak 15: test BEGIN IMMEDIATE uten tråder og sleep»;
6. retting etter gjennomgangen;
7. dokumentasjon til slutt, med tiltakene satt til `done` med skriptet når Thobias bekrefter det.

Claude pusher, oppretter PR-en og stopper til Thobias har gått gjennom den.

**Acceptance Criteria:**
- Given `rg "encodeURIComponent|function compareText|function weeks|EXTRA_KEYS|time\.sleep" frontend/src backend/tests`, when det kjøres, then gir det bare `itemPath` i `mrpTable.ts` og `compareText` og `weeks` i `proposals.ts`.

## Spec Change Log

- 2026-12-03, gjennomgang av specen før godkjenning (underagent, 15 funn). Funn 1–14 er tatt inn etter Thobias sitt ja. Funn 15 er avvist, fordi `INPUT_KEYS` brukes i `test_llc.py:110`.
  - `scenarioResult` setter `past_due_requirements: []`, ellers ville frontendtesten feilet for A og C;
  - testen (e) bruker en ekstra engine med `timeout=0` i stedet for tråder og en hendelse, fordi en hendelse før `BEGIN IMMEDIATE` ikke kan vise at den andre venter, og fordi tråder kan henge;
  - formsjekken ligger i `api/mrp.ts` og gjelder også 201-svaret fra `POST`, ikke bare `latest`;
  - formsjekken avviser `null` og lister, og en vist kjøring står uendret ved feil;
  - `ItemResult` bindes til fila med `satisfies`, og nøkler som holdes utenfor fila, er begrunnet;
  - statuslinja og testfila for R3 er nevnt, `rg`-kriteriet bruker `time\.sleep`, og løkka for 20 kjøringer og id-ene for backendtesten er angitt;
  - gjentakelser mellom regler, matrise, akseptansekriterier og Verification er fjernet.

## Verification

**Commands:**
- `uv run python -m pytest`, `uv run python -m ruff check` og `uv run python -m ruff format --check` (i `backend/`) -- expected: alle tester består, 0 skipped, 0 funn
- `npm test`, `npm run build` og `npm run check` (i `frontend/`) -- expected: alt består
