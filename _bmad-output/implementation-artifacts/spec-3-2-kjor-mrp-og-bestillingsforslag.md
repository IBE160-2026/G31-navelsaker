---
title: 'Story 3.2: Kjør MRP og bestillingsforslag'
type: 'feature'
created: '2026-12-01'
status: 'done'
baseline_commit: 'eac2d77b2c1dd367d0a3e6f26323313a48594353'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Backend kjører og lagrer MRP (3.1), men planleggeren ser ingenting av det: `/forslag` er en plassholder, startsidens statuslinje er fast tekst, og det finnes ingen testplan (SM-2).

**Approach:** `/forslag` får «Kjør MRP» og forslagstabellen fra siste kjøring, startsiden viser tidspunktet for siste kjøring, og `docs/testplan.md` opprettes. Knappen og hentingen av siste kjøring lages så 3.3 og 3.4 kan gjenbruke dem.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-16, FR-9 (knappen), UX-DR6, UX-DR8, UX-DR20, NFR-6, SM-2. Test-id-er og commits viser til FR-nummeret.
- **Gjennom proxyen:** alle kall med `apiFetch` og relativ adresse (`/api/mrp-runs`, `/api/mrp-runs/latest`), så de er `same-origin` for vernet i AD-8. «Ingen kjøring» sjekkes med `== null`.
- **Feiltekst:** `detail` for 403 og 422, ingen tekst for 401 (`AuthProvider` sender til innlogging), og «Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.» for alt annet (500 har ingen norsk `detail`). Den vises i `error-banner` med `aria-live="assertive"`.
- **Knappen:** én primærknapp ved H1. Den er låst med `aria-disabled="true"` og en vakt med `useRef` mens den kjører, ikke med `disabled`, så fokus blir stående og to klikk gir ett kall. Siden bruker kjøringen fra 201-svaret og forkaster et `latest`-svar som kommer etter. «MRP er kjørt kl. HH:MM.» står i et nøytralt kort med `aria-live="polite"` til neste trykk eller feil. Brukeren blir på siden.
- **Tid:** `created_at` vises i lokal tid som «i dag kl. 10:42», ellers «30.11.2026 kl. 10:42». Formateringen tar `now` som parameter og setter sammen tallene med `padStart`, uten `toLocaleTimeString`.
- **Tabellen «Bestillingsforslag (N)»:** alle `planned_orders`, sortert på `release_week`, vare-id og `receipt_week`. Kolonnene er:
  - endring: tom til epic 5, med overskrift bare for skjermleser
  - vare: lenke til `/mrp/:vare` med fet id og navn
  - type: «Produksjon»/«Innkjøp», og «–» når `source` er ukjent eller mangler
  - antall: tabulære tall, høyrejustert
  - frigivelse: «u3», eller rød merkelapp «u−8 forfalt» med ekte minustegn når uka er ≤ 0
  - mottak: «u12»

  Under H1 står statuslinjen «Siste kjøring: …» med tiden, uten antall.
- **Startsiden:** viser ingenting før `latest` har svart. Så står det «Siste MRP-kjøring: … Resultatet ligger under Bestillingsforslag og meldinger.» (lenke) eller «Ingen MRP-kjøring ennå.», og ingenting ved feil. Aldri antall eller farge.
- **Vedtak 1 (Thobias, 2026-12-01):** hver vare i resultatet får `source`, `lead_time_weeks` og `lot_sizing` (formen fra `input.json`, uten `quantity` for L4L) ved siden av `name`/`unit`/`on_hand`, så formen endres én gang for epic 3. Det føres inn i AD-2. Fasitfeltene, rekkefølgen og FR-9 er uberørt. Lokalt holder det å slette `rbe.db`.
- **Vedtak 2 (Thobias, 2026-12-01):** `jsdom`, `@testing-library/react` og `@testing-library/dom` legges til som utviklingsavhengigheter med eksakte versjoner. Hver komponenttest har `// @vitest-environment jsdom` og `cleanup` i `afterEach`, og bruker vanlige `expect`, uten `jest-dom`. `vite.config.ts` endres ikke.
- **Testplan:** kolonnene steg, FR, forventet og resultat, gruppert per skjermbilde. Den har:
  - **`/forslag`, scenario A:** matrisen under, og kjøringen sett i nettverksfanen som `localhost:5173/api/mrp-runs` → 201
  - **innlogging (1.5):** feil passord sier ikke hvilket felt som er feil, «Fikk ikke kontakt …» beholder feltene, og en uinnlogget bruker sendes til innlogging. En dyp lenke med `?` og `#` huskes. Meldingen om utløpt sesjon kommer bare etter bekreftet innlogging, prøvd ved å starte backend på nytt uten `RBE_SESSION_SECRET` og så trykke «Kjør MRP».
  - **startside og meny (1.6):** utlogging, også med backend stoppet. Ny innlogging etter utlogging går til `/`. Dørene og menyen virker, og fokus går til H1.

  Stegene gjennomføres under Thobias sin gjennomgang, og resultatet føres i dokumentasjonscommiten. README lenker til testplanen.
- **Skjermbilde:** Thobias blir minnet på å ta skjermbilde av `/forslag` fra ekte nettleser i full skjerm når knappen og tabellen virker. 3.3 tar et nytt med meldingene.

**Never:**
- Frontend regner ikke MRP. Den bare flater ut, sorterer og formaterer.
- Ingen meldinger (3.3), MRP-tabell (3.4) eller endringsmarkering (epic 5).
- Ingen endring i `testdata/`, og i `rbe/mrp/` bare vedtak 1.
- Ingen «Kjør MRP» i menyen eller på startsiden.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Henter | `latest` har ikke svart | «Henter …» dempet | – |
| Ingen kjøring | `latest` = `null` | «Ingen MRP-kjøring ennå. Trykk Kjør MRP for å beregne.» med knappen | – |
| Kjør på A | Trykk | «Kjører …», så 19 forslag: MOT-210 (u−8 forfalt), VIN-920 (u0 forfalt), PLT-900 (u3) … RBE-000 (u14) | – |
| Dobbeltklikk | To raske trykk | Ett `POST` | – |
| Trykk under henting | `latest` svarer etter 201 | Kjøringen fra 201 står | Det sene svaret forkastes |
| Ingen forslag | Tom `planned_orders` | «Ingen bestillingsforslag fra siste kjøring.» | – |
| Kjøring feiler | 403, 422 eller 502 | Feillinjen med `detail` eller standardteksten | Knappen kan trykkes, fokus på den, forrige tabell står |
| 401 | På `POST` eller `latest` | `/logg-inn` med meldingen om utløpt sesjon, tilbake etterpå | Ingen feillinje |
| `latest` feiler | 502 | Feillinjen med «Prøv igjen», som henter på nytt | – |

</frozen-after-approval>

## Code Map

- `frontend/src/api/client.ts` -- `apiFetch`, `ApiError` (`status`, `detail`), `NetworkError`. Uendret.
- `frontend/src/auth/AuthProvider.tsx` -- `RequireAuth`, og 401 gir `expired` via `setUnauthorizedHandler`. Uendret.
- `frontend/src/components/navigation.ts` -- tilstand på modulnivå. Testene av `PageTitle` trenger `vi.resetModules()` og import på nytt i hver test.
- `frontend/src/App.tsx` -- `forslag` bruker `PlaceholderPage`. `mrp/:vare` blir stående (3.4).
- `frontend/src/pages/HomePage.tsx:58` -- den faste statuslinjen.
- `frontend/src/components/PageTitle.tsx` -- H1, dokumenttittel og fokus.
- `frontend/src/styles/global.css` -- `.button-primary`, `.error-banner`. Her legges felles klasser til 3.3 og 3.4, bare med tokens: tabell, merkelapp, tom tilstand, kort, `visually-hidden` og `numeric`.
- `ux-designs/.../mockups/key-screens.html:91-103` -- forbildet for forslagssiden og den tomme tilstanden.
- `backend/src/rbe/mrp/types.py:109` (`ItemResult`), `run.py:42` og `run.py:99` (`_item_to_dict`) -- vedtak 1.
- `backend/tests/mrp/test_llc.py:30` (`EXTRA_KEYS`) og `:101` -- utvides. `backend/tests/api/test_mrp_run.py` -- én påstand om de nye feltene i lagret `result_json`.
- `ARCHITECTURE-SPINE.md:64` -- AD-2.

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/mrp/types.py`, `run.py`, `tests/mrp/test_llc.py`, `tests/api/test_mrp_run.py`, `ARCHITECTURE-SPINE.md` -- vedtak 1. Testen sammenligner feltene med inndataene for alle varer (PLT-900 er FOQ 25, RBE-000 er L4L uten `quantity`). Commit: «FR-16: legg type, ledetid og partiregel i resultatet (AD-2)».
- [x] `frontend/src/api/mrp.ts` -- typer i `snake_case`, `getLatestRun()`, `createRun()` -- AD-2, AD-11.
- [x] `frontend/src/mrp/proposals.ts` + `.test.ts` -- rene funksjoner og tester for dem:
  - sortering
  - ukeetikett
  - type, med «–» for ukjent
  - feiltekst for 401, 403, 422, 500 og `NetworkError`
  - tid, også like før og like etter midnatt
  - `null` og `undefined`

  FR-16.
- [x] `frontend/src/mrp/useLatestRun.ts`, `RunMrpButton.tsx` -- henting og knapp etter reglene over -- FR-9, UX-DR8.
- [x] `frontend/src/pages/ProposalsPage.tsx` (+ `.css`), `App.tsx`, `HomePage.tsx` -- siden og statuslinjen -- FR-16, UX-DR6, UX-DR20.
- [x] `frontend/package.json` og testene etter vedtak 2:
  - `ProposalsPage.test.tsx`: matriseradene «Ingen kjøring», «Kjør på A», «Dobbeltklikk», «Trykk under henting» og «Kjøring feiler» (403). «401» rendres med `AuthProvider` og `MemoryRouter`, og testen sjekker at brukeren havner på `/logg-inn`.
  - `PageTitle.test.tsx`: fokus ved sidebytte, ikke ved første lasting
  - `RequireAuth.test.tsx`: en dyp lenke med `?` og `#` huskes, og etter egen utlogging huskes ingen adresse
  - `AuthProvider.test.tsx`: 401 på utlogging gir ikke `expired`
- [x] `docs/testplan.md`, `README.md`, `deferred-work.md` -- testplanen og lenken. Punktene fra 1.5 og 1.6 oppdateres med det som nå testes automatisk, og det som fortsatt bare prøves manuelt -- SM-2.

**Acceptance Criteria:**
- Gitt tastatur, når `/forslag` brukes og MRP kjøres, så nås knappen og hver varelenke med Tab med synlig fokus, fokus blir på knappen gjennom kjøringen, og dokumenttittelen er «Bestillingsforslag og meldinger – Red Ball Express».
- Gitt hele suiten, når `npm test`, `npm run build` og `npx biome check` (frontend) og `uv run python -m pytest` og `ruff check` (backend) kjøres, så gir alle 0 feil og 0 skipped.

## Implementation Notes

- **Implementert av en subagent med bare specen.** Commits: `a62f20b` (vedtak 1, backend) og `2e15f2c` (frontend, tester og testplan).
- **Kontroll etter implementeringen:** hele diffen er lest opp mot specen, og hver rad i matrisen har en test som har kjørt og bestått. Raden «401» manglet test for `latest` og er lagt til i `ProposalsPage.test.tsx`. Merkelappen hadde `radius-md` og har nå `radius-full`, som DESIGN.md krever. Begge rettingene ligger i `2e15f2c`.
- **Utover specen:** `.button-secondary` for «Prøv igjen», `HomePage.test.tsx`, og `min-height` på startsidens statuslinje, så siden ikke hopper mens den henter. README-setningen om at beregningstestene kommer i epic 2, var utdatert og er skrevet om.
- **Testdata i frontend:** `frontend/src/mrp/scenarioA.testdata.ts` bygger svaret for scenario A fra `expected.json` og `input.json` i `testdata/`, så fasiten ikke kopieres (AD-4).
- **Vaktprøver (subagenten):** vakten med `useRef`, forkastingen i `showRun`, `!loggingOutRef.current`, betingelsen i `PageTitle` og `search` i `RequireAuth` ble fjernet én om gangen. Hver gang feilet riktig test.
- **401 på utlogging:** handleren og `catch` i `logout` kjører i samme oppgave, så en test av bare utloggingen består også uten vakten. Testen gir derfor et annet kall 401 mens utloggingen venter.
- **Ikke prøvd mot ekte backend i nettleser ennå.** Det gjøres etter testplanen under Thobias sin gjennomgang.
- Frontend: 58 tester, build og Biome uten feil. Backend: 715 tester, 0 skipped, `ruff check` og `ruff format --check` uten funn.
- **Etter kodegjennomgangen:** 11 funn rettet i `7844237` (se Review Triage Log). Frontend: 61 tester. Backend: 715 tester.
- **Thobias sin gjennomgang (`bmad-walkthrough`, PR #20):** Thobias gjennomførte alle 23 stegene i testplanen i ekte nettleser mot ekte backend, og alle virket. Claude startet og stoppet backend for feilstegene. Ett avvik lå i selve testplanen: steg 11 forutsatte at backend beholder sesjonen ved omstart, men uten `RBE_SESSION_SECRET` lages en ny nøkkel ved hver start. Ingen av de tre gjennomgangene fant det. Rettet i `a0296e9`. Observasjonen hans står i PR #20.
- **Skjermbilde:** `docs/media/2026-12-01-forslag.png`, fra Thobias sitt skjermbilde i ekte nettleser. Nettleserrammen og rullefeltet er beskåret bort, og bildet er komprimert fra 187 kB til 52 kB.

## Spec Change Log

- 2026-12-01: specen ble kortet fra om lag 3 800 til 2 400 tokens før gjennomgangen, uten å ta ut krav. Thobias valgte å holde den samlet i én PR, over grensen på 1 600 tokens (vedtak 3).

## Review Triage Log

**Gjennomgang av specen før koden (2026-12-01, én subagent med adversarial, edge-case og verification-gap):** alle funn ble rettet, de fleste som foreslått og nr. 15 delvis.

| # | Funn | Vurdering | Utfall |
|---|---|---|---|
| 1 | Sent `latest`-svar overskriver ny kjøring | høy | Rettet: 201-svaret brukes, sene svar forkastes, egen rad i matrisen |
| 2 | Dobbeltklikk gir to kjøringer, og epic 5 mister endringene | middels | Rettet: vakt med `useRef` og test |
| 3 | `test` i `vite.config.ts` gir typefeil i `tsc -b` | middels | Rettet: `// @vitest-environment jsdom` per fil, `vite.config.ts` endres ikke |
| 4 | `@testing-library/dom` blir ikke låst, og det ryddes ikke mellom testene | middels | Rettet: låst med eksakt versjon, `cleanup`, ingen `jest-dom` |
| 5 | Resultatet i testplanen gir en commit etter dokumentasjonscommiten | middels | Rettet: gjennomføres under Thobias sin gjennomgang, og commit-melding for vedtak 1 |
| 6 | `disabled` tar fokus fra knappen | middels | Rettet: `aria-disabled` og vakt |
| 7 | Formatet for andre dager og tidssonen i testene er uklart | middels | Rettet: «30.11.2026 kl. 10:42», `now` som parameter, tester rundt midnatt |
| 8 | 401 på `latest`, og startsiden under henting | middels | Rettet: ingen feillinje ved 401, startsiden venter på svar |
| 9 | «Prøv igjen» og bekreftelseskortet er udefinert | middels | Rettet |
| 10 | Tre steg fra 1.5 mangler, og `RequireAuth` kan testes automatisk | middels | Rettet: stegene og `RequireAuth.test.tsx` |
| 11 | `navigation.ts` beholder tilstand mellom testene | lav | Rettet: står i Code Map |
| 12 | 401-testen kan bestå tomt | lav | Rettet: `AuthProvider` og `MemoryRouter` |
| 13 | Vedtak 1 er tynt testet, og ukjent `source` er ikke dekket | lav | Rettet |
| 14 | Gjentakelser mot regelen i CLAUDE.md | lav | Rettet |
| 15 | Skjermbilde og CSS-klasser mangler | lav | Delvis: skjermbildet tas i 3.2 etter Thobias sitt ønske, ikke i 3.3. Klassene er lagt til |

**Kodegjennomgang (2026-12-01, tre lag: Blind Hunter (BH), Edge Case Hunter (EC) og Verification Gap (VG)):** 23 funn. Ingen gjaldt specen eller intensjonen, så alle rettinger er patcher i koden, testene eller dokumentene.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | EC, EC (påstand) | `latest` feiler, så feiler «Kjør MRP» også: «Prøv igjen» forsvinner, og innholdet er tomt | lav | patch: «Prøv igjen» vises så lenge `latest` har feilet, med test. «Kjør MRP» og F5 virket fortsatt |
| 2 | VG | Ingen test viser at en vellykket kjøring etter feilet `latest` fjerner feillinjen. Uten `setError(null)` i `showRun` består alt | middels | patch: ny test |
| 3 | BH | Ingen komponenttest for en `POST` som feiler med standardteksten (502). Steg 9 i testplanen viser til 403-testen | lav | patch: ny test, og steg 9 viser til den |
| 4 | BH | «ved feil: ingenting» på startsiden kan bestå før 502 er håndtert | lav | patch: venter på kallet |
| 5 | BH | `ProposalRow.source` er `unknown` og skjuler typefeil | lav | patch: `Source \| undefined` |
| 6 | BH | Testplanen: steg 4 nevner ikke mottaksuke, og steg 5 under innlogging sier ikke at `.env` legges tilbake | lav | patch |
| 7 | BH | `epic-3-context.md` har ikke de tre feltene fra vedtak 1, og sier at 3.1 er «i review» | lav | patch |
| 8 | BH | Punktet om Vite-proxyen i `deferred-work.md` er ikke merket løst | lav | patch. Punktet i `issues.md` lukkes i dokumentasjonscommiten |
| 9 | EC | 422 med valideringsliste viser JSON i feillinjen | false | `POST /api/mrp-runs` har ingen body eller parametre, så FastAPI gir aldri en valideringsliste. 422 kommer bare fra `MrpInputError` med tekst |
| 10 | EC | Kaster `onSuccess` etter `showRun`, vises tabellen sammen med feillinjen | false | `clockTime` kaster ikke, og ugyldig dato gir «NaN:NaN», ikke unntak. Ingen annen kode i `onSuccess` kan kaste |
| 11 | EC, BH | En side som står åpen over midnatt, viser fortsatt «i dag» | lav | avvist: krever tidtaker eller lytter, og siden tegnes på nytt ved neste handling |
| 12 | VG | Under kjøring etter feilet `latest` står den gamle feillinjen ved «Kjører …» | lav | avvist: forsvinner når kjøringen er ferdig, og retting krever ny funksjon i `useLatestRun` |
| 13 | BH | Bekreftelsen står etter «Prøv igjen» | false | «Prøv igjen» vises bare når `latest` har feilet, og en vellykket kjøring fjerner den feilen. De to vises aldri samtidig |
| 14 | BH | Ingen manuelt steg viser 403 gjennom proxyen i nettleseren | false | Appens egne kall er alltid `same-origin` og kan ikke gi 403. 403 fra en annen side ble prøvd i 3.1 (skjema på `localhost:5500`). Visningen testes automatisk |
| 15 | BH | Påminnelsen om skjermbilde er ikke fulgt opp i diffen | false | Skjermbildet tas fra ekte nettleser under Thobias sin gjennomgang. Påminnelsen gis i oppsummeringen |
| 16 | BH | `ruff`-kommandoen står på tre måter | lav | avvist: retting krever endring i specen |
| 17 | BH | `evidence` for 1.6 i `deferred-work.md` er utdatert | lav | avvist: `evidence` beskriver funnet slik det var, og `summary` er oppdatert |
| 18 | BH | `aria-disabled="false"` står på den aktive knappen | false | `false` er en gyldig ARIA-verdi og betyr det samme som at attributtet mangler |
| 19 | VG | Kontrakten mellom backend og frontend | false | VG fant ingen avvik: de nye feltene når fram uendret gjennom `MrpRunOut.result` |

## Verification

**Commands:**
- `cd frontend && npm test && npm run build && npx biome check` -- expected: 0 feil
- `cd backend && uv run python -m pytest && uv run ruff check` -- expected: alle består, 0 skipped

**Manual checks:**
- Gjennomfør stegene i testplanen i en ekte nettleser på `localhost:5173`, og noter resultatet.
