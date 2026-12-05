---
title: 'Story 4.3: Tilbakestill til testdata'
type: 'feature'
created: '2026-12-05'
status: 'in-review'
baseline_commit: '5b6d305'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Den eneste måten å komme tilbake til scenario A på er å stoppe backend, slette `backend/data/rbe.db` og starte på nytt (README, «Feilsøking», og steg 14 under «MPS og lager» i testplanen). Sensor kan ikke eksperimentere fritt i appen (FR-3, UJ-2).

**Approach:** `POST /api/reset` sletter alle inndata og kjøringer og laster scenario A på nytt via `rbe.fixture`, i transaksjonen `get_session` eier (AD-5). `/plan` får knappen «Tilbakestill til testdata …», appens eneste dialog (UX-DR18), og bekreftelsen «✓ Testdata er lastet inn på nytt.» (UX-DR17).

## Boundaries & Constraints

**Always:**
- **Krav:** FR-3, NFR-5, AD-4, AD-5, UX-DR17, UX-DR18. Tiltak 13, 17 og 18 fra epic 3.
- **Endepunktet:** `POST /api/reset` i en ny ruter `rbe/api/reset.py`, med `require_user` i lista i `create_app()`, så rutetesten består uten nye unntak. Svaret er 204 uten kropp, som `DELETE` i 4.1. Vernet mot andre sider (`RejectCrossSiteWrites`) gjelder som for andre skrivende kall.
- **Rekkefølgen i transaksjonen:** les og parse scenario A med `load_input(settings.fixture_path, "A")` først, så ingenting slettes hvis fila ikke kan leses. Slett så `mrp_run`, `mps_lines`, `scheduled_receipts`, `bom_lines`, `items` og `planning_settings` (barn før foreldre, fremmednøklene er på), og legg inn scenario A. `users` røres ikke, så demobrukeren og sesjonen beholdes.
- **Én innlasting (AD-4):** innleggingen av radene flyttes fra `seed_if_empty` til en egen funksjon i `rbe/db/seed.py` som både seed og tilbakestilling kaller. `seed_if_empty` beholder sjekken av tom varetabell.
- **Dialogen:** tekster fra skissen i `mockups/key-screens.html` (linje 119–121): tittel «Tilbakestille til testdata?», forklaring, «Avbryt» (sekundær, fokus ved åpning) og rød «Tilbakestill» (`button-danger`). Esc og «Avbryt» lukker uten kall. Fokus holdes i dialogen og går tilbake til «Tilbakestill til testdata …» når den lukkes, også etter vellykket tilbakestilling. Mens kallet pågår, er begge knappene `disabled`, og Esc gjør ingenting.
- **Etter vellykket tilbakestilling** henter `/plan` tabellene og siste kjøring på nytt: tabellene viser scenario A, «Siste kjøring: …» og «MRP er kjørt kl. …» forsvinner, og grønn «✓ Testdata er lastet inn på nytt.» står i `aria-live="polite"` og forsvinner etter 5 sekunder (`useConfirmation` fra 4.2). Resultatsidene henter siste kjøring når de åpnes, og viser da «Ingen MRP-kjøring ennå».
- **Tiltak 18:** Claude sletter `backend/data/rbe.db` og starter backend og frontend før Thobias gjennomfører stegene i testplanen, og sjekker etterpå at ingen prosess står igjen på port 8000 eller 5173.
- **Tiltak 13:** les både beskrivelsen og kommentarene i PR-en før det sies noe om status eller observasjoner.
- **Skjermbildene** av `/plan` (utsatt fra 4.2) og av den åpne dialogen tas sammen, fra ekte nettleser i full skjerm, beskåret uten nettleserramme og cursor, og komprimert: `docs/media/YYYY-MM-DD-mps-og-lager.png` og `docs/media/YYYY-MM-DD-tilbakestill-dialog.png`.

- **Vedtak 1 (Thobias, 2026-12-05):** dialogen er nettleserens `<dialog>` med `showModal()`. Nettleseren holder fokus inne, gjør resten av siden inert og lukker på Esc (`cancel`-hendelsen). jsdom 27 har ikke `showModal()`, så testoppsettet får en liten stubb, og fokusfangen prøves i testplanen.
- **Vedtak 2 (Thobias, 2026-12-05):** knappen står i en egen boks «Testdata» nederst på `/plan`, under de tre tabellene, med forklaringen «Setter alle inndata tilbake til testfartøyet i fasiten og sletter tidligere MRP-kjøringer.», som i skissen.
- **Vedtak 3 (Thobias, 2026-12-05):** «Tilbakestill til testdata …» er `disabled` mens en rad redigeres eller skal bekrefte sletting, som «Endre» og «+ Legg til …» (UX-DR14).
- **Vedtak 4 (Thobias, 2026-12-05):** ved feil lukkes dialogen, feilen står som feillinje (`role="alert"`) i boksen «Testdata», og fokus går til knappen.
- **Vedtak 5 (Thobias, 2026-12-05):** fasitfila borte eller ugyldig gir 500 med teksten fra `FixtureError` i `detail`, som ved oppstart («Fant ikke fasitfila … Sjekk RBE_FIXTURE_PATH.»).
- **Vedtak 6 (Thobias, 2026-12-05):** forklaringen i dialogen er «Alle endringer i hovedplan, lager, åpne ordre, mengde per og varedata går tapt, og tidligere MRP-kjøringer slettes. Dette kan ikke angres.» Skissen og EXPERIENCE.md oppdateres.

**Never:**
- Ingen endring i `rbe/mrp/`, `rbe/fixture.py` eller `testdata/testfartoy-v1/`, og ingen kopi av innholdet i `input.json` (AD-4).
- Ingen sletting eller endring i `users`, ingen `input_revision` eller linje om ikke-kjørte endringer (4.6), ingen sjekk av gammel `rbe.db` (4.6) og ingen nye avhengigheter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Tilbakestill | Endret MPS, lager, åpne ordre, mengde per, ledetid, partiregel og horisont, og to kjøringer | 204. Inndatatabellene er like en nyseedet database, `mrp_run` er tom, og `GET /api/mrp-runs/latest` gir `null` | – |
| Kjøring etterpå | Rett etter tilbakestilling | `POST /api/mrp-runs` gir scenario A i `expected.json` | – |
| Allerede A | Seedet A uten kjøringer | 204, og databasen er uendret | – |
| Brukere | Demobruker og en annen bruker, innlogget | Begge brukerne finnes etterpå, og samme cookie gir 200 på neste kall | – |
| Feil midt i | Innleggingen feiler etter at slettingen er gjort (simulert i testen) | 500 | Inndatatabeller og `mrp_run` er like før og etter (NFR-5) |
| Fasitfila | Fila er borte eller ugyldig når `POST /api/reset` kommer | 500 med teksten fra `FixtureError` (vedtak 5) | Ingenting slettet |
| Uten innlogging | Ingen cookie | 401 | Ingenting slettet |
| Annen side | `Origin` fra en annen side | 403 «Forespørselen kom fra en annen side.» | Ingenting slettet |
| Åpne dialogen | «Tilbakestill til testdata …» | Dialog med tittel og forklaring, fokus på «Avbryt» | – |
| Avbryt | «Avbryt» eller Esc | Ingen kall, dialogen lukkes, fokus på «Tilbakestill til testdata …» | – |
| Fokusfange | Tab og Shift+Tab i dialogen | Fokus går mellom «Avbryt» og «Tilbakestill» og forlater ikke dialogen | – |
| Bekreft | «Tilbakestill» | `POST /api/reset`, dialogen lukkes, tabellene viser A, «Siste kjøring» borte, «✓ Testdata er lastet inn på nytt.» i 5 sekunder, fokus på knappen | – |
| Resultatsidene | `/forslag` og `/mrp` etter tilbakestilling | «Ingen MRP-kjøring ennå.» | – |
| Feil i frontend | 500, 403 eller nettverk på `POST /api/reset` | Dialogen lukkes, feillinje i «Testdata», fokus på knappen (vedtak 4). Tabellene er uendret | 401 håndteres av `AuthProvider` |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/db/seed.py` -- `seed_if_empty` deles i sjekken og innleggingen, som tilbakestillingen gjenbruker.
- `backend/src/rbe/main.py` -- ruteren legges i lista over rutere med `require_user`.
- `backend/src/rbe/api/mps_lines.py` -- mønsteret for ruter, logging og 204.
- `backend/tests/api/support.py` -- `input_snapshot` og `INPUT_TABLES` for før og etter. `mrp_run` sjekkes i tillegg.
- `frontend/src/pages/PlanPage.tsx` -- siden med `RunPanel`, `loadAll`, `active` (én rad om gangen) og `useConfirmation`.
- `frontend/src/mrp/RunPanel.tsx`, `useLatestRun.ts` -- «Siste kjøring» og «MRP er kjørt kl. …», som må forsvinne etter tilbakestillingen.
- `frontend/src/api/client.ts` -- `apiFetch` og `ApiError` for kallet.
- `frontend/src/styles/global.css` -- `button-danger` og dialogen etter DESIGN.md (`rounded.lg`, skygge).

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/db/seed.py`, `backend/src/rbe/api/reset.py`, `backend/src/rbe/main.py` -- innleggingen som egen funksjon og `POST /api/reset` -- FR-3, AD-5.
- [x] `backend/tests/api/test_reset.py` -- radene i matrisen for backend: tilbakestilling etter endringer gjennom API-et (MPS, åpne ordre, lager) og direkte i databasen for det API-et ikke kan endre før 4.5 (mengde per, ledetid, partiregel, horisont), og to kjøringer, sammenlignet med en nyseedet database, kjøring etterpå mot `expected.json` (scenario A), brukere og cookie, feil midt i med `input_snapshot` og `mrp_run` før og etter, fasitfila borte, 401 og 403 -- FR-3, NFR-5.
- [x] `frontend/src/api/plan.ts` -- `resetToFixture()` -- FR-3.
- [x] `frontend/src/plan/ResetPanel.tsx` (komponenten fikk navnet `ResetPanel`, fordi den også har boksen og bekreftelsen), `PlanPage.tsx`, `PlanPage.css`, `global.css` -- knappen, dialogen og bekreftelsen, etter vedtak 1–4 og 6 -- FR-3, UX-DR17, UX-DR18.
- [x] `frontend/src/plan/ResetPanel.test.tsx`, `dialog.testutil.ts` og `PlanPage.test.tsx` -- radene i matrisen for frontend med stubbet `fetch` -- FR-3.
- [x] `docs/testplan.md` -- ny seksjon «Tilbakestill til testdata (`/plan`), UJ-2»: endre lager og byggenummer og kjør, åpne dialogen, tastatur og fokus, Avbryt og Esc, tilbakestill, sjekk tabellene og «Ingen MRP-kjøring ennå» på resultatsidene, og kjør MRP for å få A. Steg 14 under «MPS og lager» bruker knappen i stedet for å slette fila.
- [x] `README.md` -- «Tilbakestill databasen» under «Feilsøking» viser til knappen, og sletting av fila står igjen bare for endrede tabeller og for å fjerne en gammel demobruker (linje 57).
- [x] `ARCHITECTURE-SPINE.md` (AD-5: innleggingen delt mellom seed og tilbakestilling), og skissen og EXPERIENCE.md (vedtak 6).
- [ ] `docs/media/YYYY-MM-DD-mps-og-lager.png` og `docs/media/YYYY-MM-DD-tilbakestill-dialog.png`  *(utsatt av Thobias 2026-12-05)* -- fra Thobias sitt skjermopptak i full skjerm, beskåret og komprimert.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Biome, Ruff, rutetest) står i `epics.md` under «Felles for alle stories».

## Implementation Notes

- **ID-er etter tilbakestilling:** `INTEGER PRIMARY KEY` uten `AUTOINCREMENT` begynner på 1 igjen etter `DELETE`, så MPS-linjene og de åpne ordrene får de samme id-ene som etter seed. `test_fr3_reset_restores_seeded_input_and_deletes_runs` sammenligner med id-ene (triage nr. 15).

- **Vaktprøve:** med `session.commit()` mellom slettingen og innleggingen feiler `test_nfr5_failure_after_delete_rolls_back_everything`.
- **Hele suiten etter rettingen:** 214 frontendtester og 895 backendtester består med 0 skipped. `npm run build`, Biome og Ruff er rene.
- **Manuell sjekk (2026-12-05)** med ny databasefil og backend og frontend startet av Claude (tiltak 18): gjennom Vite-proxyen ga innlogging 200, kjøring 201, tilbakestilling 204, `latest` `null` etterpå og 403 fra en annen side. Thobias gjennomførte de 9 stegene under «Tilbakestill til testdata» i testplanen med resultat OK. Ingen prosess sto igjen på port 8000 eller 5173 etterpå (Vite måtte stoppes for seg).
- **Skjermbildene** er utsatt av Thobias igjen (2026-12-05), også det av `/plan` fra 4.2.

## Spec Change Log

## Review Triage Log

**Kodegjennomgang (2026-12-05, fire lag: Blind Hunter (BH), Edge Case Hunter (EC), Verification Gap (VG) og Acceptance Auditor (AA)).** Diff `71bcf54..7df5eac`. VG fant ingen hull i testene. Ingen funn krevde endring i specen eller et valg fra Thobias. Fire funn er rettet (nr. 2–5).

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | EC | Feiler `GET /api/mrp-runs/latest` rett etter tilbakestillingen, står den slettede kjøringen igjen som «Siste kjøring» ved siden av feilen, fordi `reload` i `useLatestRun` ikke nullstiller `run` | lav | Avvist etter forsøk: rettingen brøt testen «en kjøring som vises, står uendret når en ny henting gir index.html» i `useLatestRun.test.tsx`, som låser R3 fra epic 3. Krever nettverksfeil rett etter et vellykket kall, og feillinja med «Prøv igjen» står |
| 2 | EC | `showModal()` kalles to ganger i StrictMode (`main.tsx`), og eldre nettlesere gir da `InvalidStateError` på en dialog som er åpen | lav | patch: `showModal()` bare når dialogen ikke er åpen |
| 3 | AA | README gjør sletting av fila til et generelt punkt, men specen sier at det bare skal stå igjen for endrede tabeller og for å fjerne en gammel demobruker | lav | patch: punktet avgrenses |
| 4 | AA | «Feil midt i» sammenligner bare antallet rader i `mrp_run`, ikke innholdet, som matrisen krever | lav | patch: testen sammenligner radene |
| 5 | BH | Steg 8 i testplanen viser til «steg 1», som kan leses som steg 1 i samme seksjon (GIR-220 0, byggenr. 1 u4) | lav | patch: viser til steg 1 i seksjonen «Bestillingsforslag og meldinger» |
| 6 | EC | Feiler hentingen av tabellene etter tilbakestillingen, står de gamle verdiene under den grønne bekreftelsen | lav | Avvist: feillinja med «Prøv igjen» står øverst, og det krever nettverksfeil rett etter et vellykket kall |
| 7 | EC, BH | `ResetPanel` vises ikke når den første hentingen feiler | lav | Avvist: ingen tilstand i v1 lar hentingen feile mens tilbakestillingen virker. Backend nede stopper begge |
| 8 | EC | `IntegrityError` under `insert_input` gir 500 uten `detail` | lav | Avvist: `rbe.fixture` sjekker fasiten før innleggingen, alt rulles tilbake, og feilen står i loggen |
| 9 | AA | Matrisen sier `Origin`, men testen og `RejectCrossSiteWrites` bruker `Sec-Fetch-Site` | false | Koden og testen er riktige. Det er matrisen som har feil header, og specen endres ikke etter godkjenning |
| 10 | AA | Raden «Resultatsidene» har ingen automatisk test | false | `latest` gir `null` etter tilbakestillingen (`test_reset.py`), og tom tilstand ved `null` er testet i `ProposalsPage.test.tsx` og `MrpPage.test.tsx` |
| 11 | AA | «Allerede A» sjekker ikke `mrp_run` | false | Startpunktet har ingen kjøringer, og ingen kode lager kjøringer i en tilbakestilling |
| 12 | AA | `check_fixture` kalles før `load_input` | false | Gir meldingen «… Sjekk RBE_FIXTURE_PATH.» fra vedtak 5, og det skjer fortsatt før noe slettes |
| 13 | AA | `.button-secondary:disabled` er lagt til globalt | false | Gjelder bare sekundærknapper som er `disabled`, og ingen fantes før 4.3 |
| 14 | BH | Tilbakestillingen er ikke låst mens en MRP-kjøring pågår | lav | Avvist: forespørslene er sekvensielle (`BEGIN IMMEDIATE`), en kjøring tar millisekunder, og databasen blir riktig uansett rekkefølge |
| 15 | BH | ID-ene begynner på 1 igjen etter tilbakestillingen, og testen bygger på det | lav | Avvist: alle kjøringer slettes, så sammenligningen i epic 5 kan ikke blande gamle og nye. En annen fane med gamle data krever flere brukere (samme vurdering som nr. 21 i 4.2). Står under Implementation Notes |
| 16 | BH | Dialogteksten nevner ikke planhorisonten | false | Horisonten kan ikke endres i v1 |
| 17 | BH | Gyldig JSON som `rbe.fixture` avviser, er ikke testet | lav | Avvist: samme gren (`FixtureError`) som ugyldig JSON, som er testet |
| 18 | BH | `detail` viser hele stien til fasitfila | false | Bevisst etter vedtak 5, appen kjører lokalt |
| 19 | BH | Fila sjekkes to ganger (`check_fixture` og `load_input`) | lav | Avvist: begge gir en lesbar melding, og sjekken er den samme som ved oppstart |
| 20 | BH | «✓ Lagret.» fra rett før tilbakestillingen kan stå i opptil 5 sekunder etterpå | lav | Avvist: krever lagring og tilbakestilling innen 5 sekunder, og rettingen trenger ny tilstand i `useConfirmation` |

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
- `cd frontend && npm test && npm run build && npx biome check` -- expected: alle består, 0 funn

**Manual checks:**
- Stegene i den nye seksjonen i testplanen, i nettleser gjennom Vite-proxyen, med ny databasefil og servere startet av Claude.
- Ingen prosess på port 8000 eller 5173 etter at serverne er stoppet.
