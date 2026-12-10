---
title: 'Story 5.2: Markering i bestillingsforslag og meldinger'
type: 'feature'
created: '2026-12-10'
status: 'in-review'
baseline_commit: '9a0c30e11ff45367d8df3cdb1926dd356e9ea34c'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `compare_runs` (5.1) finner endringene, men API-et sender dem ikke, og `/forslag` markerer ingenting. Kjørestatusen eies av hver side og mistes ved sidebytte (tiltak 16), og statuslinjen blinker etter en vellykket kjøring (tiltak 21).

**Approach:** `changes` i svaret fra API-et, låst i en kontraktfil fra begge ender, markeringer på `/forslag` etter UX-DR8 og UX-DR19, og kjørestatusen i en provider i `AppLayout`.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-17, AD-6, UX-DR8, UX-DR19, NFR-6, tiltak 16 og 21, punktet fra 3.3 og Thobias sin observasjon i PR #34 (`deferred-work.md`).
- **`changes`** i både 201-svaret fra `POST /api/mrp-runs` og `GET /api/mrp-runs/latest` er `compare_runs(previous, latest)` uendret. `previous` er kjøringen med nest høyest `id`, ellers `None`. Endringene beregnes ved hver lesing og lagres ikke.
- **Frontend regner aldri endringer selv.** Den finner en melding i `changes` når alle feltene er like, og et forslag på (`item`, `quantity`, `receipt_week`, `release_week`). Like duplikater tas i rekkefølge.
- **Kontraktfil (PR #34):** `testdata/mrp-run-changes-keys.json` låser nøklene i `changes`, `planned_orders`, `exceptions`, hvert forslag, hvert par og hver celle, og `run` i `mrp-run-keys.json` får `changes`. Backend sjekker ekte svar fra `latest` etter C→B og A→C, som til sammen har minst én oppføring i hver liste. Frontend sjekker typene med `satisfies` og testdata med minst én oppføring i hver liste. Nøklene i selve meldingene er festet av fasittestene, som før.
- **Kjørestatus (tiltak 16):** `RunProvider` i `AppLayout` eier `useLatestRun`, `usePendingChanges` og kjøringen (vakten, «Kjører …», feillinja og bekreftelsen). `/`, `/forslag`, `/mrp`, `/plan` og `/bom` bruker den. Hver side henter siste kjøring og antallet på nytt når den monteres. Et varebytte på `/mrp` henter ikke på nytt.
- **Meldingskort:** endringen er en egen merkelapp etter typemerkelappen, med tekstene fra UX-DR19. Et par vises med `after`. «Løst: » + teksten til den løste meldingen står under meldingene.
- **Navn og type** for fjernede forslag og løste meldinger hentes fra varene i siste kjøring (varer kan ikke slettes i v1).
- **«Vis … borte»** har `aria-expanded`, nullstilles ved sidebesøk og står gjennom en ny kjøring, som meldingsseksjonen.

- **Vedtak 1 (Thobias, 2026-12-10):** bekreftelsen og feillinja fjernes når brukeren går til en ny adresse, også en annen vare på `/mrp`. Videresendingen fra `/mrp` til første vare regnes ikke. Et svar som kommer etter byttet, vises på siden brukeren står på.
- **Vedtak 2 (Thobias, 2026-12-10):** overskriften er for eksempel «Meldinger (3: 1 forverret, 1 løst)», med bare typene som finnes, i rekkefølgen ny, forverret, forbedret, endret, løst. Tallet er meldingene i siste kjøring. Løste telles bare i parentesen. Overskriften vises alltid, og uten endringer er den «Meldinger (3)» som før. Uten meldinger i siste kjøring står «Ingen meldinger fra siste kjøring.» med «Løst: …» under.
- **Vedtak 3 (Thobias, 2026-12-10):** en forbedret E2 vises med hele kortet grønt, sortert etter de rav, som i EXPERIENCE.md.
- **Vedtak 4 (Thobias, 2026-12-10):** fjernede forslag står i samme tabell, sortert sammen med de andre på frigivelsesuke og varenummer. «Bestillingsforslag (N)» teller bare forslagene i siste kjøring. Knappen «Vis …» står mellom overskriften og tabellen. Uten forslag i siste kjøring står den tomme tilstanden med knappen under.
- **Vedtak 5 (Thobias, 2026-12-10):** alle markeringene, også «Løst», vises på `/forslag` så lenge kjøringen er siste, også etter et nytt besøk.

**Never:**
- Ingen endring i `compare_runs`, `run_mrp`, fasiten eller lagrede kjøringer.
- Ikke celler i `/mrp` (5.3). Ingen nye avhengigheter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| API, to kjøringer | A, så B | `changes` i 201-svaret og i `latest` er lik `compare_runs(A, B)` | – |
| Første kjøring | Én kjøring, også etter tilbakestilling | Alle listene i `changes` er tomme. `/forslag` viser ingen merkelapper, ingen «Vis … borte» og ingen «Løst» | – |
| B etter A | `/forslag` | Hovedmotoren øverst i rødt med «▲ Forverret: 9 → 11 uker». 11 forslag har «ny», byggenr. 1 er umerket. «Vis 11 forslag som er borte siden forrige kjøring» viser 11 rader dempet og gjennomstreket med «borte» | – |
| C etter A | `/forslag` | E2 for GIR-220 og forslaget for GIR-220 har «ny». Ingenting annet er markert | – |
| E etter A | `/forslag` | 6 forslag med «ny», «Vis 4 forslag …», ingen meldinger markert | – |
| A etter B | `/forslag` | «▼ Forbedret: 11 → 9 uker» for MOT-210, grønt kort. 11 forslag med «ny», «Vis 11 forslag …» | – |
| A etter C | `/forslag` | «Løst: …» for GIR-220 i grønt under meldingene. «Vis 1 forslag …», ingen «ny» | – |
| Ny ledetid | A, MOT-210 20 → 22 på `/bom`, kjør | E1 med «Endret: ledetid 20 → 22 uker», rav. E2 for MOT-210 med «▲ Forverret: 9 → 11 uker». Forslag for MOT-210 og barna med «ny» og «borte» | – |
| Skjult seksjon | Meldinger skjult, kjør B etter A | Seksjonen står skjult, overskriften viser endringene (vedtak 2) | – |
| Sidebytte under kjøring | Kjør på `/forslag`, gå til `/mrp` før svaret | «Kjører …» og vakten står på `/mrp`, og bekreftelsen eller feilen vises der | – |
| Kjøring fra tom `/mrp` | Etter tilbakestilling, kjør på `/mrp` | Videresendt til første vare, og bekreftelsen står | – |
| Tilbakestilling under kjøring | Kjør på `/forslag`, gå til `/plan` før svaret | Tilbakestillingen er låst til svaret kommer | – |
| Vellykket kjøring (tiltak 21) | Ikke-kjørte endringer > 0 | Antallet settes til 0 før det hentes på nytt, et eldre svar forkastes, og statuslinjen blinker ikke | Henting av antallet feiler: ingen linje |

</frozen-after-approval>

## Code Map

Bare det oppgavelista ikke sier:

- `backend/src/rbe/db/repository.py` -- `latest_run` sorterer på `id`. `previous_run(session, run_id)` gjør det samme under `run_id`.
- `backend/src/rbe/mrp/compare.py` -- `compare_runs` gjenbrukes uendret på `json.loads` av begge radene.
- `backend/tests/api/test_mrp_run.py`, `tests/conftest.py` -- `_load_scenario`, `_contract_deviations`, `test_fr9_api_keys_match_contract` og fixturen `run_keys` gjenbrukes.
- `frontend/src/api/mrp.contract.test.ts` -- mønsteret med `satisfies Record<keyof …, true>` gjenbrukes. `isMrpRun` krever objektet `changes`.
- `frontend/src/mrp/useRunFeedback.ts` -- vakten med `runningRef` beholdes. `useRunFeedback` og `usePageRun` erstattes av provideren.
- `frontend/src/components/AppLayout.tsx` -- sidebytte følges med `useLocation`, som feillinja for utlogging. Videresendingen i `MrpPage.tsx` bruker `replace` og `state={KEEP_FOCUS}`.
- `frontend/src/pages/PlanPage.tsx` -- låser tilbakestillingen med `running` og kaller `clear`. Testene for R1 og R4 (tiltak 19) skal oppføre seg som før.
- `frontend/src/pages/HomePage.tsx` -- `StatusLine` har sin egen `useLatestRun`, som erstattes av provideren.
- `frontend/src/mrp/messages.ts` -- «Løst: » gjenbruker `messageText`. Kolonnen `proposals__change` i `ProposalsPage` står tom og klar. Nøkkelen per rad (`ProposalsPage.tsx:83`) får antall og status.
- `frontend/src/styles/` -- `.tag--danger`, `.tag--warning`, `--color-success` og `--color-success-subtle` finnes.

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/db/repository.py`, `api/mrp_runs.py` -- `previous_run` og `changes` i `MrpRunOut` -- FR-17, AD-6.
- [x] `testdata/mrp-run-changes-keys.json` (ny), `mrp-run-keys.json` (også beskrivelsen), `backend/tests/api/test_mrp_run.py` -- kontraktfila og testene for API-radene i matrisen og C→B og A→C mot fila.
- [x] `frontend/src/api/mrp.ts`, `mrp.contract.test.ts`, `mrp/scenarios.testdata.ts` -- typene for `changes`, kontrakttesten, tomme `changes` i scenariokjøringene og testdata med minst én oppføring i hver liste.
- [x] `frontend/src/mrp/RunProvider.tsx` (ny), `useRunFeedback.ts`, `useLatestRun.ts`, `usePendingChanges.ts`, `RunPanel.tsx`, `components/AppLayout.tsx`, `pages/HomePage.tsx` og de fire sidene med «Kjør MRP» -- tiltak 16 og 21. En felles testhjelper `renderWithRun` for sidetestene, og tester for de fire siste radene i matrisen.
- [x] `frontend/src/mrp/messages.ts`, `proposals.ts`, `MessagesSection.tsx`, `pages/ProposalsPage.tsx`, CSS -- markeringene, med tester for radene for `/forslag` i matrisen.
- [x] `docs/testplan.md` -- ny seksjon etter «Meldinger, scenario A og C» med radene for `/forslag`, sidebytte og tilbakestilling under kjøring, med side og plass på siden.
- [x] `ARCHITECTURE-SPINE.md` -- AD-6: `changes` også i 201-svaret, forrige er nest høyest `id`, kontraktfila og `before`/`after` i cellene i returformen.
- [x] Media -- minn Thobias på `docs/media/YYYY-MM-DD-endringer-forslag.png` etter scenario B og videoen `docs/media/YYYY-MM-DD-uj2-sensor.mp4`.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Ruff, Biome) står i `epics.md` under «Felles for alle stories».

## Review Triage Log

**Gjennomgang av specen (2026-12-10, underagent, før godkjenningen):** 15 funn. 11 ble rettet i specen, og 4 ble spørsmål som Thobias svarte på (vedtak 1, 2, 4 og 5).

**Kodegjennomgang (2026-12-10, tre lag: Blind Hunter (BH), Edge Case Hunter (EC) og Verification Gap (VG)).** Diff `9a0c30e..8b49a17` uten `_bmad-output/implementation-artifacts`, så bare EC så specen. Nr. 1 er et avvik Claude fant da diffen ble lest, før gjennomgangen.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | Claude | `/` henter bare siste kjøring og `/bom` bare antallet, men specen sier at hver side henter begge | lav | patch: alle sidene henter begge |
| 2 | VG | Ingen test viser at `RunProvider` ligger i `AppLayout`, fordi `renderWithRun` gir provideren i alle sidetestene | middels | patch: `AppLayout.test.tsx` uten `renderWithRun` |
| 3 | VG | Ingen test skjuler seksjonen mens det finnes løste meldinger (`hidden` og `aria-controls` på `#messages-resolved`) | lav | patch: tilfelle med C→A |
| 4 | BH | `testChanges` i `scenarios.testdata.ts` er en kopi av `compare_runs`, som ingenting sjekker mot backend, og den parer på plass i stedet for etter `receipt_week` | middels | patch: ekte svar i en fil i `testdata/`, sjekket av en backendtest |
| 5 | BH | `_empty_changes()` lages av `compare_runs(None, …)`, så testene for første kjøring er sirkulære | lav | patch: den bokstavelige tomme strukturen |
| 6 | BH | `ResolvedMessage.itemId` brukes ikke | lav | patch: feltet fjernes |
| 7 | BH | ▲ og ▼ leses opp av skjermlesere | lav | patch: pilen får `aria-hidden` |
| 8 | BH | `ChangeCell` og `ChangeTag` lager samme merkelapp hver for seg | lav | patch: én komponent |
| 9 | BH | Testen for like duplikater i `proposals.test.ts` bruker en tilstand `compare_runs` ikke kan gi | lav | patch: realistisk tilfelle |
| 10 | BH, EC | `ValueError` fra `compare_runs` (ulik horisont) gir 500 på `latest` | false | Avvist: horisonten kan ikke endres i v1 (nr. 11 i triageloggen for 5.1) |
| 11 | EC | En forrige kjøring fra før 3.2 eller 3.4 gir `KeyError` | false | Avvist: `compare_runs` bruker bare felt som har vært med siden 3.1, og skjemasjekken fra 4.6 stopper eldre databasefiler ved oppstart |
| 12 | EC | Et par uten `before` krasjer `/forslag` | false | Avvist: `compare_runs` gir alltid `before`, og kontraktfila låser nøkkelen |
| 13 | BH | `showRemoved` står når en kjøring har 0 borte, så en senere kjøring kan vise dem utvidet | false | Avvist: følger regelen om at valget står gjennom en ny kjøring, og knappen sier da «Skjul …» |
| 14 | BH | `changes` er `dict[str, Any]` uten Pydantic-modeller | lav | Avvist: formen er låst av kontraktfila, og modellene gir mer kode uten en feil de fanger |
| 15 | BH | Kontrasten for grønn tekst er ikke sjekket, og «Meldinger (0: 3 løst)» er kronglete | false | Avvist: `--color-success` på `--color-success-subtle` gir om lag 5,5:1, og overskriften følger vedtak 2 |
| 16 | BH | Hvert sidebesøk leser to kjøringer og kjører `compare_runs` | lav | Avvist: ubetydelig med testfartøyet, og at endringene beregnes ved lesing er bestemt i AD-6 |

**Thobias sin gjennomgang (2026-12-10, `bmad-walkthrough`, PR #35):** `testdata/mrp-run-changes-examples.json` var laget av et engangsskript utenfor repoet, så fila kunne ikke lages på nytt når `compare_runs` eller fasiten endres. Rettet i `fcbaf25`: `change_examples` i `tests/mrp/support.py`, skriptet `tests/mrp/write_change_examples.py` og en test som sjekker hele fila mot generatoren. Videoen av UJ-2 viste at UJ-2 og README forutsetter en kjøring før lageret endres. Det er ført som åpent punkt for README-storyen eller 5.3, ikke rettet her.

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
- `cd frontend && npm test && npm run build && npx biome check` -- expected: 0 feil
