---
title: 'Story 4.6: Linje om ikke-kjørte endringer'
type: 'feature'
created: '2026-12-08'
status: 'in-progress'
baseline_commit: '5758173'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Etter en endring på `/plan` eller `/bom` viser resultatsidene fortsatt siste kjøring uten å si at den er utdatert. Planleggeren vet ikke om det hun ser, bygger på inndataene som er lagret nå. I tillegg starter backend uten å si fra når `backend/data/rbe.db` har et eldre skjema, og 4.6 er første story som legger til en kolonne.

**Approach:** En revisjonsteller `input_revision` i `planning_settings` og i `mrp_run` (AD-6). Hver lagret endring av inndata øker telleren med 1 i samme transaksjon, og hver kjøring lagrer revisjonen den ble kjørt på. Antall ikke-kjørte endringer er differansen. Frontend viser linjen om ikke-kjørte endringer på `/bom` og `/plan` og statuslinjen på resultatsidene (UX-DR16). Oppstarten sammenligner skjemaet i fila med modellene og stopper med en tydelig melding.

## Boundaries & Constraints

**Always:**
- **Krav:** UX-DR16, AD-6, AD-5, NFR-5. Tiltak 13, 17 og 18 fra epic 3. Utsatte punkter fra 1.3, 4.1 og 4.3 i `deferred-work.md`.
- **Telleren (AD-6):** `planning_settings.input_revision` og `mrp_run.input_revision`, heltall ≥ 0 med navngitt CHECK etter mønsteret i `models.py`. Økes med én funksjon i `rbe/db/repository.py`, kalt etter `flush()` i hver skrivende rute for inndata: `POST`, `PUT` og `DELETE` på `/api/mps-lines` og `/api/scheduled-receipts`, `PATCH /api/items/{id}` og `PATCH /api/bom-lines/{parent}/{child}`. Én økning per vellykket kall, uansett hvor mange felt eller rader kallet endrer. Avviste kall (401, 403, 404, 422) når aldri økningen, fordi den kommer etter valideringen og transaksjonen rulles tilbake ved feil.
- **Kjøringen:** `POST /api/mrp-runs` leser telleren i samme transaksjon som inndataene og lagrer den i raden. Kjøringen endrer ikke telleren.
- **Tilbakestilling:** `insert_input` setter telleren til 0, så seed og `POST /api/reset` gir samme tilstand. Kjøringene slettes allerede.
- **Vakt for `TABLES_TO_CLEAR` (Thobias sin observasjon i PR #28):** en test sjekker at `TABLES_TO_CLEAR` i `reset.py` har alle tabellene i `Base.metadata` utenom `users`, så en ny tabell med inndata som mangler i lista, får testen til å feile.
- **Vakt for økningen:** en test går gjennom alle skrivende ruter under `/api` (som rutetesten for innlogging), utenom `/api/auth/*`, `POST /api/mrp-runs` og `POST /api/reset`, gjør ett gyldig kall per rute og sjekker at telleren økte med nøyaktig 1. En ny skrivende rute uten økning får testen til å feile og nevne ruten.
- **Sjekk av gammel databasefil (deferred-work.md, 1.3 og 4.1):** etter `create_all` i `startup` sammenlignes hver tabell i fila med `Base.metadata`: kolonnenavn og navnene på CHECK-begrensningene (`inspect(engine).get_columns` og `get_check_constraints`, prøvd mot SQLite 2026-12-08). Mangler noe, stopper oppstarten med én feilmelding som nevner fila og hva som mangler, og sier at fila må slettes. Sjekken er generell, så den fanger også neste skjemaendring.
- **Linjen (UX-DR16, `pending-line` i DESIGN.md):** på `/bom` og `/plan` når antallet er ≥ 1. Hvit med stiplet kant i `text-muted`, uten farge, med en liten primærknapp «Kjør MRP» som oppfører seg som knappen fra epic 3 («Kjører …», `aria-disabled`, ett kall ved to trykk). Antallet hentes ved lasting av siden og på nytt etter hver lagring, sletting, tilbakestilling og kjøring på siden.
- **Kontrakt for antallet:** formen på `GET /api/pending-changes` låses i `testdata/pending-changes-keys.json`, sjekket mot et ekte svar i backend og mot typen i frontend, som for kjøringene og varene (tiltak 14).
- **Statuslinjen:** på `/forslag` og `/mrp`, under «Siste kjøring: …» i `RunPanel`, i stilen `status-line`. Bare når det finnes en kjøring og antallet er ≥ 1.
- **Tiltak 17:** vedtakene under ble skrevet etter at Thobias hadde svart på spørsmålene S1–S6.
- **Tiltak 18:** Claude sletter `backend/data/rbe.db` og starter backend og frontend før Thobias gjennomfører stegene i testplanen, og sjekker etterpå at ingen prosess står igjen på port 8000 eller 5173.
- **Tiltak 13:** les både beskrivelsen og kommentarene i PR-en før det sies noe om status eller observasjoner.
- **Push:** specen har ingen godkjent rekkefølge for gjennomgang, så Claude spør Thobias før branchen pushes og PR-en opprettes.

- **Vedtak 1 (Thobias, 2026-12-08):** egen rute `GET /api/pending-changes` med `{"count": N}`, bak `require_user`. `MrpRunOut` og `testdata/mrp-run-keys.json` er uendret.
- **Vedtak 2 (Thobias, 2026-12-08):** en lagring som ikke endrer noen verdi, telles også. Hvert vellykket skrivende kall gir +1.
- **Vedtak 3 (Thobias, 2026-12-08):** også `/plan` får den lille «Kjør MRP» i linjen, selv om siden har knappen øverst. Begge knappene viser «MRP er kjørt kl. …» og feillinjen på samme sted i `RunPanel`.
- **Vedtak 4 (Thobias, 2026-12-08):** et gammelt skjema stopper oppstarten. Utvikleren sletter fila selv.
- **Vedtak 5 (Thobias, 2026-12-08):** feiler hentingen av antallet, vises ingen linje og ingen feilmelding.
- **Vedtak 6 (Thobias, 2026-12-08):** skjermbildene `bom-tre` (med panelet åpent), `mps-og-lager` og `tilbakestill-dialog` tas i denne storyen, fra Thobias sitt skjermopptak i full skjerm mens appen kjører for testplanen.

**Never:**
- Ingen migrering og ingen automatisk sletting av databasefila (AD-5).
- Telleren går aldri ned, unntatt til 0 ved tilbakestilling, og kjøringer endres aldri etter at de er lagret.
- Ingen endring i `testdata/testfartoy-v1/` og ingen nye avhengigheter.
- Ikke sammenligningen av kjøringer eller markeringene (epic 5).
- Ingen linje på startsiden (EXPERIENCE.md: statuslinjen der er uten antall).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Seedet | Ny database | `input_revision` 0, ingen kjøring, antall 0 | – |
| Én lagring | `PUT /api/mps-lines/{id}` for byggenr. 2 til uke 14 | 200, telleren 1, antall 1 | – |
| Én per kall | `PATCH /api/bom-lines/SKR-100/SEK-110` med mengde per og alle varedata, og `PATCH /api/items/GIR-220` med lager og ledetid | Telleren øker med 1 per kall, ikke per felt | – |
| Sletting | `DELETE` på en MPS-linje og en åpen ordre | 204, telleren øker med 1 per kall | – |
| Avvist | 422, 404, 401 og 403 på hver skrivende rute | Inndatatabellene, også telleren, uendret (`input_snapshot`) | – |
| Kjøring | To lagringer, så `POST /api/mrp-runs` | Raden har `input_revision` 2, antallet går fra 2 til 0, telleren er fortsatt 2 | – |
| Etter kjøring | To nye lagringer | Antall 2. Ny kjøring gir 0 | – |
| Uten kjøring | Tre lagringer etter tilbakestilling | Antall 3, lik telleren | – |
| Kjøring som feiler | Inndata kjernen avviser (422 «Inndataene kan ikke kjøres …») | Ingen ny rad, antallet uendret | – |
| Tilbakestilling | Lagringer og kjøringer, så `POST /api/reset` | Telleren 0, ingen kjøringer, antall 0 | Feiler den halvveis, er telleren uendret (NFR-5) |
| Gammel fil uten kolonnen | `rbe.db` med `mrp_run` uten `input_revision` | Oppstarten stopper (vedtak 4) med en melding som nevner fila, `mrp_run.input_revision` og at fila må slettes | – |
| Gammel fil uten CHECK | `rbe.db` fra før 4.1 | Samme, og meldingen nevner de manglende CHECK-begrensningene | – |
| Ny fil | Ingen `rbe.db` | Oppstarten lager fila og seeder som før | – |
| Linjen, flertall | `/plan` eller `/bom` med antall 2 | «Du har 2 endringer som ikke er tatt med i MRP ennå.» med «Kjør MRP» | – |
| Linjen, entall | Antall 1 | «Du har 1 endring som ikke er tatt med i MRP ennå.» | – |
| Ingen endringer | Antall 0 | Ingen linje | – |
| Lagre på siden | «Lagre» på en rad på `/plan` eller i panelet på `/bom` | Linjen vises eller teller opp uten at siden lastes på nytt | – |
| Kjør fra linjen | «Kjør MRP» i linjen | «Kjører …», så forsvinner linjen og «MRP er kjørt kl. HH:MM.» vises | Feil: feillinjen som i epic 3, og linjen blir stående. 401 til `AuthProvider` |
| Tilbakestille | «Tilbakestill» på `/plan` | Linjen forsvinner | – |
| Resultatside | `/forslag` eller `/mrp` med kjøring og antall ≥ 1 | «Inndata er endret etter siste kjøring.» under «Siste kjøring: …». Borte etter «Kjør MRP» på siden | – |
| Resultatside uten kjøring | Ingen kjøring, antall ≥ 1 | Bare «Ingen MRP-kjøring ennå.», ingen statuslinje | – |
| Henting feiler | `GET` for antallet gir nettverksfeil eller 500 | Ingen linje og ingen statuslinje, ingen feilmelding (vedtak 5) | 401 til `AuthProvider` |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/db/models.py` -- `PlanningSettingsRow`, `MrpRunRow` og `_checks`/`_whole`.
- `backend/src/rbe/db/repository.py` -- `save_run` og `latest_run`. Økningen og antallet kommer hit.
- `backend/src/rbe/db/seed.py` -- `insert_input` og `startup`, der sjekken av skjemaet kommer etter `create_all`.
- `backend/src/rbe/api/mps_lines.py`, `scheduled_receipts.py`, `items.py`, `bom_lines.py` -- de skrivende rutene.
- `backend/src/rbe/api/mrp_runs.py`, `reset.py` -- kjøringen og `TABLES_TO_CLEAR`.
- `backend/tests/api/support.py`, `test_routes_require_login.py` -- `input_snapshot` og `api_routes`, som vakttesten gjenbruker.
- `frontend/src/mrp/RunPanel.tsx`, `RunMrpButton.tsx`, `useLatestRun.ts` -- toppen på sidene med «Kjør MRP».
- `frontend/src/pages/PlanPage.tsx`, `BomPage.tsx`, `ProposalsPage.tsx`, `MrpPage.tsx` -- sidene som får linjen eller statuslinjen.

## Tasks & Acceptance

**Execution:**
- [ ] `backend/src/rbe/db/models.py`, `seed.py` -- kolonnene med CHECK, telleren 0 i `insert_input` -- AD-6.
- [ ] `backend/src/rbe/db/schema_check.py` (ny), `seed.py` -- sjekken av gammel databasefil (vedtak 4) -- AD-5.
- [ ] `backend/src/rbe/db/repository.py` og de fire ruterne for inndata -- økningen etter `flush()` -- AD-6.
- [ ] `backend/src/rbe/api/mrp_runs.py` `backend/src/rbe/api/pending_changes.py` (ny), `main.py`, `testdata/pending-changes-keys.json` -- vedtak 1 -- AD-6.
- [ ] `backend/tests/api/test_pending_changes.py` -- radene for backend, vakttesten for økningen og vakttesten for `TABLES_TO_CLEAR`.
- [ ] `backend/tests/db/test_schema_check.py` (ny) -- gammel fil uten kolonnen, uten CHECK, og ny fil.
- [ ] `frontend/src/api/` og en hook for antallet, `frontend/src/mrp/PendingLine.tsx` (ny) -- linjen og statuslinjen -- UX-DR16.
- [ ] `PlanPage.tsx`, `BomPage.tsx`, `RunPanel.tsx` og testene deres -- radene for frontend med stubbet `fetch`.
- [ ] `docs/testplan.md` -- UJ-1 til og med linjen: flytt byggenr. 2, se linjen, kjør fra linjen, se statuslinjen på `/forslag` før kjøring. Og steget for gammel databasefil.
- [ ] `docs/media/` -- skjermbildene etter vedtak 6, beskåret, uten cursor og komprimert.
- [ ] `README.md` -- under «Feilsøking»: meldingen om gammelt skjema og at fila slettes.
- [ ] `ARCHITECTURE-SPINE.md` -- AD-6: kolonnene, ruten for antallet og sjekken av skjemaet.
- [ ] `deferred-work.md` -- punktene fra 1.3, 4.1 og 4.3 markeres som løst.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Biome, Ruff, rutetest) står i `epics.md` under «Felles for alle stories».

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
- `cd frontend && npm test && npm run build && npx biome check` -- expected: alle består, 0 funn

**Manual checks:**
- Backend startet mot en kopi av en gammel `rbe.db` stopper med meldingen.
- Stegene i testplanen, i nettleser gjennom Vite-proxyen, med ny databasefil og servere startet av Claude.
- Ingen prosess på port 8000 eller 5173 etter at serverne er stoppet.
