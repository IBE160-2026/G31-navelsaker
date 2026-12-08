---
title: 'Tiltak 19 og 20 fra retrospektiven av epic 4: grensene mellom storiene i frontend, og kontrakter og tester'
type: 'chore'
created: '2026-12-08'
status: 'in-progress'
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
- [ ] `EditPanel.tsx`, `BomPage.test.tsx` -- «Tiltak 19a: send bare endrede felt fra panelet i BOM-treet» -- R3, FR-18
- [ ] `useRunFeedback.ts`, `RunPanel.tsx`, `PlanPage.tsx`, `ProposalsPage.tsx`, `MrpPage.tsx`, `PlanPage.test.tsx` -- «Tiltak 19b: lås tilbakestillingen mens en kjøring pågår» -- R1, FR-3, FR-9
- [ ] `BomPage.tsx`, `PlanPage.tsx` med tester -- «Tiltak 19c: bruk bare svar på siste henting på /bom og /plan» -- R4, V4
- [ ] `PendingLine.tsx` og sidene, med tester -- «Tiltak 19d: flytt fokus før linjen med Kjør MRP forsvinner» -- R2, UX-DR16
- [ ] `EditPanel.tsx`, `BomPage.test.tsx`, `docs/testplan.md` -- «Tiltak 19e: behold FOQ-kvantumet når regelen byttes frem og tilbake» -- R7, FR-18
- [ ] `testdata/mps-lines-keys.json`, `testdata/scheduled-receipts-keys.json`, backend- og frontendtester -- «Tiltak 20a: lås nøklene for hovedplan og åpne ordre» -- R9, FR-5, FR-7
- [ ] `testdata/bom-keys.json`, `test_bom_edit.py`, `bom.contract.test.ts` -- «Tiltak 20b: lås svaret fra PATCH /api/bom-lines i bom-keys.json» -- R10, FR-18
- [ ] `test_mps.py` -- «Tiltak 20c: gjenskap scenario D gjennom API-et» -- R11, FR-5, FR-12
- [ ] `BomPage.test.tsx` -- «Tiltak 20d: test 422 med feltfeil på rotnoden» -- R12, FR-8
- [ ] Vaktprøver: tilbakestill hver retting midlertidig og se at testen for den feiler. Før resultatet i Implementation Notes.

**Prosess:** spec-commit med tiltak 19 og 20 satt til `in-progress` med `sprint_status.py`. Så kodecommitene, kodegjennomgang og én commit for rettingene. Claude sletter `backend/data/rbe.db`, starter backend og frontend, og gir en testplan der hvert steg sier side og hvor på siden. Etter testingen stoppes hele prosesstreet, og port 8000 og 5173 sjekkes (tiltak 22). Claude spør før push. Thobias går gjennom PR-en. Dokumentasjonen kommer til slutt i én commit, med tiltakene satt til `done` når Thobias bekrefter det.

## Verification

**Commands:**
- `uv run python -m pytest`, `uv run python -m ruff check` og `uv run python -m ruff format --check` (i `backend/`) -- forventet: alle tester består, 0 skipped, 0 funn
- `npm test`, `npm run build` og `npm run check` (i `frontend/`) -- forventet: alt består
