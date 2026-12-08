---
title: 'Tiltak 19 og 20 fra retrospektiven av epic 4: grensene mellom storiene i frontend, og kontrakter og tester'
type: 'chore'
created: '2026-12-08'
status: 'in-review'
baseline_commit: '31d76d53db66c65abd063645266f336c59e6d6f7'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-retro-2026-12-08.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Hver story i epic 4 ble gjennomgått for seg, så tilstand som deles mellom storiene, ble ikke sjekket (retrofunn P5). På `/bom` kan et panel skrive gamle varedata tilbake (R3). På `/plan` kan tilbakestillingen fjerne vakten mot to kjøringer (R1), og henting som startes fra flere steder, har ingen vakt mot svar som kommer i feil rekkefølge (R4, V4). Fokus faller til `body` når linjen med «Kjør MRP» forsvinner (R2), og kvantumet for FOQ tømmes når regelen byttes frem og tilbake (R7). I tillegg mangler tre kontrakter og to tester (R9–R12). Dette er tiltak 19 og 20, `epic-4-retro-item-19-…` og `epic-4-retro-item-20-…` i sprintstatus.

**Approach:** Små rettinger der funnene sitter, i rekkefølgen fra bestillingen (19a–e, så 20a–d), uten ny funksjonalitet og uten endring i backend utenom testene.

## Vedtak

Alle syv er Thobias sitt svar på spørsmålene S1–S7 (2026-12-08, «alle anbefalte»).

- **Vedtak 1 (19a, R3):** panelet sender bare feltene som er endret siden det åpnet, eller siden siste lagring. Endres regel eller kvantum, sendes begge, fordi backend krever regelen sammen med kvantumet. Etter lagringen viser panelet det backend svarte. Vedtak 1 i 4.5 («Lagre sender alltid alle varedataene») endres.
- **Vedtak 2 (19a):** «Lagre» uten endringer gir ikke noe kall, og teksten «Ingen endringer å lagre.» står der «✓ Lagret.» ellers står.
- **Vedtak 3 (19b, R1):** siden eier `useRunFeedback` og gir den til `RunPanel`, gjennom en felles hjelper på `/plan`, `/forslag` og `/mrp`. «Tilbakestill til testdata …» er låst mens `running` er sann. `key={resets}` fjernes, og bekreftelsen fjernes med en ny `clear()` i `useRunFeedback`.
- **Vedtak 4 (19c, R4, V4):** generasjonstelleren skrives rett i `BomPage` og `PlanPage` med `useRef`, som i `useLatestRun` og `usePendingChanges`.
- **Vedtak 5 (19d, R2):** fokus går til «Kjør MRP» øverst på `/plan` og til H1 «BOM-tre» på `/bom`.
- **Vedtak 6 (20d, R12):** testen for rotnoden som finnes, beholder kroppen, og stubben svarer det backend gir: `int_type` «Må være et heltall.» på ledetid. En ny test sender ledetid `-1` og FOQ uten kvantum og får to feltfeil.
- **Vedtak 7 (prosess):** én commit per bokstav, 19a–e og 20a–d.

## Boundaries & Constraints

**Always:**
- **19a:** Testene som sjekker kroppen i `BomPage.test.tsx`, oppdateres til den nye kroppen.
- **19b:** `ResetPanel` er låst når en rad redigeres (som før) eller en kjøring pågår.
- **19c:** `load` i `BomPage` og `loadAll` og `reload` i `PlanPage` bruker bare svar på siste henting. På `/plan` har hver tabell sitt eget nummer. `loadAll` øker alle tre, og `reload(table)` øker bare sin egen, så et senere `reload("mps")` forkaster `mps` fra en `loadAll` som er eldre, men ikke de to andre tabellene. Feil fra en henting som er forkastet, vises ikke. Ved avmontering økes numrene, som i krokene.
- **19d:** gjelder bare når fokus var inne i linjen da den forsvant. Fokus står på et element som finnes, aldri på `body`.
- **19e:** kvantumet blir stående i tilstanden når regelen byttes til L4L. Det vises ikke og sendes ikke ved L4L (`lot_quantity: null`). **Avvik fra specen for 4.5** (raden «Bytte regel» i matrisen) og steg 2 under «Redigeringspanel» i testplanen. Begge føres tilbake.
- **20a:** nye filer `testdata/mps-lines-keys.json` (`mps_line`: `hull_no`, `id`, `item`, `quantity`, `week`) og `testdata/scheduled-receipts-keys.json` (`scheduled_receipt`: `id`, `item`, `note`, `quantity`, `week`), med `description` som de andre kontraktfilene. Backend sjekker svarene fra `GET`, `POST` og `PUT` mot fila i `test_mps.py` og `test_scheduled_receipts.py`. Frontend binder typene `MpsLine` og `ScheduledReceipt` til fila med `satisfies`, som `items.contract.test.ts`. Stubbene i `PlanPage.test.tsx` er typet med disse typene, så `npm run build` fanger et felt som ikke finnes.
- **20b:** `bom-keys.json` får `bom_line_edit` (`item`, `line`). `test_fr18_edit_response_keys_match_contract` bruker den i stedet for lista som er skrevet inn i testen, og `bom.contract.test.ts` binder `BomLineEdit` til den.
- **20c:** `test_fr5_scenario_d_through_api` i `test_mps.py`: fra seedet A flyttes byggenr. 1 til uke 4 med `PUT`, og kjøringen sammenlignes med `expected["D"]` som B i `test_fr5_scenario_b_through_api`.
- Hver kontraktfil endres bare i samme commit som kildene den nevner.

**Never:**
- Ingen endring i `backend/src/`, i `testdata/testfartoy-v1/` eller i avhengighetene. Ingen endring av test-id-er som finnes. Ingen endring av hvordan `/forslag` og `/mrp` ser ut eller virker.

## I/O & Edge-Case Matrix

| Tiltak | Situasjon | Forventet |
|---|---|---|
| 19a | PLT-900 lagret med ledetid 5 under SEK-110. Panelet for PLT-900 under STY-310 åpnes før treet er hentet på nytt (viser ledetid 3), mengde per endres og lagres | `PATCH` med bare `qty_per`. Ledetiden er fortsatt 5 i backend, og panelet viser 5 etter svaret |
| 19a | Bare ledetiden endres på en linje | `PATCH /api/bom-lines/…` med bare `lead_time_weeks` |
| 19a | Bare kvantumet endres ved FOQ | `lot_rule` og `lot_quantity` sendes |
| 19a | Regelen byttes fra FOQ til L4L | `lot_rule: "L4L"` og `lot_quantity: null` |
| 19a | Ingen endring, «Lagre» | Ingen kall, «Ingen endringer å lagre.» |
| 19a | To lagringer etter hverandre i samme panel | Andre lagring sender bare det som er endret etter første |
| 19b | «Kjør MRP» pågår på `/plan` | «Tilbakestill til testdata …» er låst, og låses opp når kjøringen er ferdig, også ved feil |
| 19b | Tilbakestilling, så to raske trykk på «Kjør MRP» | Ett `POST /api/mrp-runs`, og «MRP er kjørt kl. …» fra før tilbakestillingen er borte |
| 19c | `/bom`: to `GET /api/bom` der det første svaret kommer sist | Treet viser det andre svaret |
| 19c | `/plan`: «Prøv igjen» (`loadAll`) og så lagring av en MPS-rad (`reload("mps")`), og svaret på `loadAll` kommer sist | Hovedplanen viser svaret fra `reload`. Åpne ordre og lager viser svaret fra `loadAll` |
| 19c | `/plan`: en forkastet henting feiler | Ingen feillinje |
| 19d | `/plan`: «Kjør MRP» i linjen trykkes med tastatur og lykkes | Linjen forsvinner, fokus på «Kjør MRP» øverst |
| 19d | `/bom`: det samme | Fokus på H1 «BOM-tre» |
| 19d | Kjøringen feiler | Linjen står, fokus står på knappen |
| 19d | Linjen forsvinner mens fokus er et annet sted, for eksempel i panelet | Fokus flyttes ikke |
| 19e | FOQ 25 → L4L → FOQ før lagring | Kvantum viser 25 igjen |
| 19e | FOQ 25 → L4L, lagre, så FOQ | Kvantum er tomt |
| 20a–b | Felt omdøpt i backend (`hull_no` i `MpsLineOut`, `note` i `ScheduledReceiptOut`, `line` i `BomLineEditOut`) | Backendtesten feiler |
| 20a–b | Felt omdøpt eller lagt til i typen i frontend | `npm run build` eller frontendtesten feiler |
| 20c | Scenario D gjennom `PUT` | Resultat og meldinger lik `expected["D"]` |
| 20d | Rotnoden med ledetid «to» og FOQ uten kvantum | «Må være et heltall.» under ledetid, ingen «✓ Lagret.» |
| 20d | Rotnoden med ledetid `-1` og FOQ uten kvantum | «Ledetid kan ikke være negativ.» og «Kvantum må fylles ut ved FOQ.» under hvert sitt felt, fokus i ledetid |

</frozen-after-approval>

## Code Map

- `frontend/src/bom/EditPanel.tsx:134-153, 215-259, 280-286` -- `initialValues`, `savedValues`, `itemData`, `save` og `setValue` (19a, 19e).
- `frontend/src/pages/BomPage.tsx:34-46, 68` -- `load`, `afterSave` og `PendingLine` (19c, 19d).
- `frontend/src/pages/PlanPage.tsx:67-104, 151-157, 162-168, 506-512, 616` -- `resets`, `loadAll`, `reload`, `afterReset`, `RunPanel` og `ResetPanel` (19b, 19c).
- `frontend/src/mrp/useRunFeedback.ts`, `RunPanel.tsx:72-112`, `PendingLine.tsx`, `RunMrpButton.tsx` -- kjøringen, linjen og knappen (19b, 19d).
- `frontend/src/pages/ProposalsPage.tsx`, `MrpPage.tsx` -- bruker `RunPanel` (19b).
- `frontend/src/plan/ResetPanel.tsx:20-25` -- `disabled` (19b).
- `frontend/src/mrp/usePendingChanges.ts:513-534` -- mønsteret for generasjonstelleren (19c).
- `frontend/src/api/plan.ts:97-111`, `frontend/src/api/bom.ts:52`, `api/items.contract.test.ts`, `api/bom.contract.test.ts` -- typene og mønsteret for kontrakttestene (20a, 20b).
- `backend/tests/api/test_mps.py:108-118`, `test_scheduled_receipts.py`, `test_bom_edit.py:161-169`, `test_on_hand.py:52` -- scenario B, kontraktsjekkene og mønsteret (20a–c).
- `frontend/src/pages/BomPage.test.tsx:290-310, 370-426` -- stubben `ok` og testene for regel og rotnode (19a, 19e, 20d).
- `docs/testplan.md:132` -- steg 2 under «Redigeringspanel» (19e).

## Tasks & Acceptance

**Execution (én commit per linje, vedtak 7):**
- [x] `EditPanel.tsx`, `BomPage.test.tsx` -- «Tiltak 19a: send bare endrede felt fra panelet i BOM-treet» -- R3, FR-18
- [x] `useRunFeedback.ts`, `RunPanel.tsx`, `PlanPage.tsx`, `ProposalsPage.tsx`, `MrpPage.tsx`, `PlanPage.test.tsx` -- «Tiltak 19b: lås tilbakestillingen mens en kjøring pågår» -- R1, FR-3, FR-9
- [x] `BomPage.tsx`, `PlanPage.tsx` med tester -- «Tiltak 19c: bruk bare svar på siste henting på /bom og /plan» -- R4, V4
- [x] `PendingLine.tsx` og sidene, med tester -- «Tiltak 19d: flytt fokus før linjen med Kjør MRP forsvinner» -- R2, UX-DR16
- [x] `EditPanel.tsx`, `BomPage.test.tsx`, `docs/testplan.md` -- «Tiltak 19e: behold FOQ-kvantumet når regelen byttes frem og tilbake» -- R7, FR-18
- [x] `testdata/mps-lines-keys.json`, `testdata/scheduled-receipts-keys.json`, backend- og frontendtester -- «Tiltak 20a: lås nøklene for hovedplan og åpne ordre» -- R9, FR-5, FR-7
- [x] `testdata/bom-keys.json`, `test_bom_edit.py`, `bom.contract.test.ts` -- «Tiltak 20b: lås svaret fra PATCH /api/bom-lines i bom-keys.json» -- R10, FR-18
- [x] `test_mps.py` -- «Tiltak 20c: gjenskap scenario D gjennom API-et» -- R11, FR-5, FR-12
- [x] `BomPage.test.tsx` -- «Tiltak 20d: test 422 med feltfeil på rotnoden» -- R12, FR-8
- [x] Vaktprøver: tilbakestill hver retting midlertidig og se at testen for den feiler. Før resultatet i Implementation Notes.

**Prosess:** spec-commit med tiltak 19 og 20 satt til `in-progress` med `sprint_status.py`. Så kodecommitene, kodegjennomgang og én commit for rettingene. Claude sletter `backend/data/rbe.db`, starter backend og frontend, og gir en testplan der hvert steg sier side og hvor på siden. Etter testingen stoppes hele prosesstreet, og port 8000 og 5173 sjekkes (tiltak 22). Claude spør før push. Thobias går gjennom PR-en. Dokumentasjonen kommer til slutt i én commit, med tiltakene satt til `done` når Thobias bekrefter det.

## Implementation Notes

- Commits: 19a `fa69139`, 19b `fb504c8`, 19c `dfac55f`, 19d `91473ff`, 19e `120d9a2`, 20a `7269df5`, 20b `a6e2fe7`, 20c `a174a44`, 20d `ca64438`, og retting `d51ca8f`.
- Backend: 1008 tester består (1005 før), 0 skipped. `ruff check` og `ruff format --check` er rene. Frontend: 300 tester består (282 før). `npm run build` og `npm run check` er rene.
- **Avvik fra den låste delen:**
  - 20d: R12 sa at kroppen i testen for rotnoden gir to feltfeil. Backend gir én («to» stopper i lag 1). Det ble prøvd mot backend før specen ble skrevet, og vedtak 6 bygger på det.
  - 19c: `loadAll` tar hver tabell for seg med `Promise.allSettled` (funn 1 i gjennomgangen). Med `Promise.all` kunne ikke raden «en forkastet henting feiler» gjelde på `/plan`, fordi én tabell som feilet, ga feil for alle. Thobias var enig i oppførselen i observasjonen i PR #33.
  - Steg 8 under «Ikke-kjørte endringer» i testplanen (4.6) lagret uten endring. Etter 19a sender det ikke noe kall, så steget endrer mengde per.
- **19d** hviler på at React kjører oppryddingen i `useLayoutEffect` før DOM-noden fjernes. Det er bekreftet i ekte nettleser i steg 5 og 6 under «Tiltak 19».
- **Docstrings i `backend/src`** som nevnte de nye kontraktfilene, ble tatt tilbake før commiten for 20a, fordi specen ikke tillater endring der. Kontraktfilene nevner kildene.
- **Biome-feil skjult av `| tail`:** commiten for 19b ble laget mens `npm run check` feilet, fordi exit-koden forsvant i et rør. Feilen ble funnet rett etter og rettet i samme commit før push. Etter det ble `npm run check` kjørt uten rør.
- **Vaktprøver** (2026-12-08, midlertidig mutert og tilbakestilt):

  | Tiltak | Mutasjon | Resultat |
  |---|---|---|
  | 19a | ledetiden sendt hver gang | 5 tester feiler |
  | 19b | `|| feedback.running` fjernet | de 2 testene for låsen feiler |
  | 19b | `feedback.clear()` fjernet | 2 tester feiler |
  | 19c | generasjonssjekkene fjernet på `/bom` | 2 tester feiler |
  | 19c | sjekken per tabell fjernet i `loadAll` | før rettingen 1 test, etter rettingen begge R4-testene på `/plan` |
  | 19c | bare `mps` flettet inn etter rettingen | begge R4-testene på `/plan` feiler |
  | 19d | kallet til `onFocusLost` fjernet | 3 tester feiler |
  | 19e | kvantumet tømt igjen ved L4L | 1 test feiler |
  | 20a | ekstra felt i `MpsLineOut` | `test_fr5_keys_match_contract` feiler |
  | 20a | ekstra felt i `ScheduledReceipt` | `tsc -b` feiler |
  | 20b | ekstra felt i `BomLineEdit` | `tsc -b` feiler |
  | 20c | uker før 5 avvist i `check_week` | D feiler, B består |
  | 20d | kvantumet tatt ut av feltlista | testen med to feltfeil feiler |

- **Ustabile tester:** testen for linjen på `/bom` feilet av og til under last, fordi panelets fokuseffekt etter lagringen kom etter at testen hadde satt fokus i linjen. Den er rettet i testen i `d51ca8f`, og hele settet besto 10 av 10. «422 gir meldingen under feltet …» feilet én gang av 16 før det, og er ikke endret i tiltaket.
- **Manuell testing (2026-12-08):** `rbe.db` slettet, backend startet med uvicorn og frontend med Vite av Claude (tiltak 18). Thobias gjennomførte de 8 stegene under «Tiltak 19» og steg 2 og 8 på nytt, alle OK. Begge prosesstrærne ble stoppet med `taskkill /T`, og port 8000 og 5173 var ledige (tiltak 22).
- **Thobias sin gjennomgang (PR #33):** han testet stegene, var enig i oppførselen til «Prøv igjen» og i å utsette funn 10, og pekte på at to tiltak påvirket hverandre (steg 8 fra 4.6) og at R12 ikke stemte med backend. Observasjonen førte ikke til endringer i koden.

## Review Triage Log

Gjennomgang 2026-12-08 (blind-hunter, edge-case-hunter, verification-gap, acceptance-auditor), løkke 0, diff `daa5f0f..ca64438`. Lag: BH, EC, VG og AA.

| # | Lag | Funn | Vurdering | Rute |
|---|-----|------|-----------|------|
| 1 | VG, AA | `/plan` har ingen test for at en forkastet henting som feiler, holdes unna feillinjen. R4-testen lykkes på den forkastede hentingen, så begge vaktene i feilgrenene kan fjernes uten at noe feiler | medium: en rad i matrisen er ikke låst på `/plan`. Med `Promise.all` kunne den ikke låses, fordi én tabell som feilet, ga feil for alle. `loadAll` bruker nå `Promise.allSettled` per tabell | rettet i `d51ca8f` |
| 2 | AA | R4-testen på `/plan` sjekker bare hovedplanen, ikke at åpne ordre og lager fra `loadAll` blir vist | low: raden i matrisen er bare halvt testet, og rettingen er en påstand til | rettet i `d51ca8f` |
| 3 | AA, BH | Den nye stubben i R4-testen er ikke typet med `MpsLine`, mens `plan.contract.test.ts` lover at stubbene er typet | low: direkte retting med `satisfies MpsLine[]` | rettet i `d51ca8f` |
| 4 | AA, BH | Steg 2 i testplanen har ny forventning, men resultatet «OK 2026-12-07» gjaldt den gamle oppførselen | low: direkte retting, og steget prøves på nytt i nettleseren | rettet i `d51ca8f` |
| 5 | BH | «Ingen endringer å lagre.» vises med den grønne fargen for bekreftelser (`--color-success`), så det ser ut som en vellykket lagring | low: UX-DR17 bruker grønt til bekreftelser, og rettingen er en nøytral klasse for denne teksten | rettet i `d51ca8f` |
| 6 | BH | Testen «to raske trykk … gir ett kall» teller alle kjøringene (2), også den før tilbakestillingen, og sjekker ikke at `clear()` fjerner en feillinje fra kjøringen | low: testen sier noe annet enn tittelen, og rettingen er direkte | rettet i `d51ca8f` |
| 7 | BH | De nye oppførslene (R1, R2, R3, «Lagre» uten endringer) mangler steg i testplanen, og fokusflyttingen i R2 er bare prøvd i jsdom | low: testplanen skal ha dem før testingen i nettleseren. Steg 8 under «Ikke-kjørte endringer» lagret uten endring og ventet at linjen kom, og er skrevet om | rettet i `d51ca8f` |
| 8 | BH | Testene skriver «Ingen endringer å lagre.» selv i stedet for å bruke `NO_CHANGES`, og `usePageRun` sier ikke hvorfor `/bom` bruker `useRunFeedback` direkte | low: direkte retting | rettet i `d51ca8f` |
| 9 | – | Biome advarer om `noAccumulatingSpread` i `loadAll` (funnet av Claude etter commiten for 19c) | low: direkte retting | rettet i `d51ca8f` |
| 10 | BH, EC | Et panel som er åpnet fra et gammelt tre, sammenligner med de gamle verdiene. Skrives ledetiden fram og tilbake til den gamle verdien, gir det «Ingen endringer å lagre.» selv om backend har en annen. Endres bare kvantumet ved FOQ, sendes også den gamle regelen, fordi backend krever regel og kvantum sammen, og den kan skrive over en L4L som nettopp er lagret | low: grensen for vedtak 1 når treet ikke er hentet på nytt. Rettingen er å bytte startverdiene når et nytt tre kommer, eller en endring i backend (utenfor specen) | defer |
| 11 | EC, BH | En vellykket `reload(table)` fjerner også en feil fra `loadAll` for de andre tabellene, som ikke er hentet på nytt | low: fantes før (`setLoadError(null)` i `reload` i `daa5f0f`), og de gamle radene står | defer |
| 12 | AA, BH | Avviket i 19e og endringen av vedtak 1 i 4.5 er ikke ført tilbake i specen for 4.5 eller i AD-7 | rettingen endrer andre dokumenter, så det hører til dokumentasjonscommiten | defer (dokumentasjonscommiten) |
| 13 | AA | Vaktprøvene står ikke i Implementation Notes | false: vaktprøvene er kjørt for hver commit (19a–20d). Det som mangler, er bare at de er ført inn, og det skjer i dokumentasjonscommiten | avvist |
| 14 | EC | «08» eller «8 » mot «8» regnes som en endring og gir et `PATCH` uten reell endring | low: før ble alt sendt hver gang, og det er sjelden. Rettingen ville lagt til tallsammenligning | avvist |
| 15 | BH | Ingen test avmonterer siden mens en henting pågår | low: React 19 gir ingen feil ved `setState` etter avmontering, og rettingen er nye tester for noe brukeren ikke ser | avvist |
| 16 | BH | `BomPage` finner H1 med `querySelector("h1")` i stedet for en ref fra `PageTitle` | low: en ref ville gitt `PageTitle` en ny prop, og H1 i toppen av siden er ikke tvetydig | avvist |
| 17 | BH | En linje i kommentaren til `EditPanel` er for lang | low: linje 66 har 137 tegn, fordi Biome ikke bryter kommentarer. Claude avviste først uten å sjekke | rettet i `d51ca8f` |

## Verification

**Commands:**
- `uv run python -m pytest`, `uv run python -m ruff check` og `uv run python -m ruff format --check` (i `backend/`) -- forventet: alle tester består, 0 skipped, 0 funn
- `npm test`, `npm run build` og `npm run check` (i `frontend/`) -- forventet: alt består
