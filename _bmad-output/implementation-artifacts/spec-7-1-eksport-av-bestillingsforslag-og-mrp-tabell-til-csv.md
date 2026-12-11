---
title: 'Story 7.1: Eksport av bestillingsforslag og MRP-tabell til CSV'
type: 'feature'
created: '2026-12-11'
status: 'in-review'
baseline_commit: 'f0a37f6ef3e9b5797492f058def1c8acf73af595'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-7-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Bestillingsforslagene og MRP-tabellen finnes bare som visning, så planleggeren kan ikke ta dem med til innkjøp eller regne videre på dem (FR-19).

**Approach:** En knapp på `/forslag` og en på `/mrp/:vare` laster ned det siden viser fra siste kjøring som CSV for norsk Excel. Fila lages i nettleseren. Bare frontend endres.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-19, AD-6, AD-8, NFR-1, NFR-6, UX-DR21.
- **Format:** semikolon mellom feltene, CRLF mellom radene, UTF-8 med BOM (tegnet U+FEFF først). Felt med `;`, `"` eller linjeskift settes i anførselstegn, med `""` for `"`.
- **Tall som Excel kan regne med:** uker og mengder er heltall med vanlig bindestrek som minus (`-8`), ikke «u−8» med U+2212.
- **Samme rader som skjermen:** forslagene er `current` fra `ProposalsSection`. Ukekolonnene følger `weekCount(item)`, og A gir 16. Mangler typen, står «–» som på skjermen. Varenummeret brukes i filnavnet som det er.

- **Vedtak 1 (Thobias, 2026-12-11):** fila lages i nettleseren fra kjøringen siden allerede har, med de samme radene som tabellene, og lastes ned som `Blob`. Ingen ny rute.
- **Vedtak 2 (Thobias, 2026-12-11):** forslag har kolonnene «Vare», «Navn», «Type», «Antall», «Frigivelsesuke», «Mottaksuke» og «Forfalt» («Ja»/«Nei»). MRP-tabellen har «Rad», «Før u1» og «Uke 1» … «Uke N», med `0` der skjermen har tom celle. «Før u1» er lagerbeholdningen i beregnet lager og summen av de forfalte forslagene i planlagt frigivelse, `0` når det ikke finnes noen (presisert etter gjennomgangen av specen). I de fire andre radene er «Før u1» tom.
- **Vedtak 3 (Thobias, 2026-12-11):** fila med forslag har bare forslagene i siste kjøring, uten endringsmarkeringer, også når de borte forslagene vises på siden.
- **Vedtak 4 (Thobias, 2026-12-11):** filnavnet har tidspunktet for kjøringen i lokal tid: `bestillingsforslag-2026-12-11-1042.csv` og `mrp-tabell-PLT-900-2026-12-11-1042.csv`.
- **Vedtak 5 (Thobias, 2026-12-11):** sekundærknapp med teksten «Last ned som CSV», til høyre for overskriften «Bestillingsforslag (N)» på `/forslag`, og i overskriftslinja ved varen på `/mrp/:vare`. Primærknappen er forbeholdt «Kjør MRP».

**Never:**
- Ingen endring i backend, `rbe.mrp`, fasiten, `compare_runs` eller kontraktfilene. Ingen nye avhengigheter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Forslag, A | `/forslag`, kjøring på A | Overskriftsrad og 19 rader i samme rekkefølge som tabellen. MOT-210 (−8) og VIN-920 (0) har «Ja» | – |
| Forslag, borte | B etter A, «Vis … som er borte» på | 19 rader, ingen av de 11 borte (vedtak 3) | – |
| Forslag, ingen | A med `planned_orders` tømt for alle varer, med `withChanges(…, "A-B")` | Ingen knapp. Siden som før | – |
| MRP-tabell, PLT-900 | `/mrp/PLT-900`, A | Overskriftsrad og seks rader med fasitens tall for PLT-900. «Før u1» i planlagt frigivelse er `0` | – |
| MRP-tabell, forfalt | `/mrp/MOT-210`, A | «Før u1» i planlagt frigivelse er summen av de forfalte forslagene | – |
| Ingen kjøring | `/forslag`, `/mrp` | Ingen knapp. Tom tilstand som før | – |
| Ukjent vare | `/mrp/XYZ` | Ingen knapp. «Fant ikke varen XYZ.» som før | – |
| Tegn i navn | `name` med `;` og `"` i kjøringen fra `scenarioAResult()` | Feltet er i anførselstegn, og alle rader har like mange felt | – |

</frozen-after-approval>

## Code Map

- `frontend/src/mrp/proposals.ts` -- `proposalRows` gir radene på `/forslag`. `sourceLabel` gir «Innkjøp»/«Produksjon»/«–», `isPastDue` forfalt. `weekLabel` bruker U+2212 og skal ikke brukes i fila. `pad` er privat og må eksporteres.
- `frontend/src/mrp/mrpTable.ts` -- `ROWS` (feltene og radnavnene) er privat og må eksporteres. `weekCount` gir antall uker. `pastDueReleases` gir skjermtekst («2 (u−3, u0)»). Summen skilles ut i en tallfunksjon som både den og CSV-koden bruker, så summeringen står ett sted (fila-kommentaren sier det).
- `frontend/src/pages/ProposalsPage.tsx` -- `ProposalsSection` har H2 og `current`. Den trenger `run.created_at` fra `ProposalsPage`.
- `frontend/src/mrp/MrpItemTable.tsx` -- props er `id`, `item`, `changedCells`, `showPrevious` og `onShowPreviousChange`. Den får en ny prop med `created_at` fra render-propen i `MrpPage.tsx`. `mrp-item__header` har H2, sammendraget og avkrysningsboksen.
- `frontend/src/mrp/scenarios.testdata.ts` -- kjøringer på A–E fra fasiten, `scenarioAResult()` og `withChanges(run, "A-B")`. `mrp/run.testutil.tsx` -- `renderWithRun`. `proposals.test.ts` -- `local(...)` lager tidspunkt i lokal tid.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/mrp/proposals.ts`, `mrpTable.ts` -- eksporter `pad` og `ROWS`, og skill ut summen av forfalte forslag. Skjermen er uendret, og testene for den består.
- [x] `frontend/src/mrp/csv.ts`, `csv.test.ts` -- CSV-teksten som streng (BOM, `;`, CRLF, anførselstegn), radene for forslag og MRP-tabell og filnavnet. Tester for radene i matrisen mot fasiten, med `created_at` laget med `local(...)` -- FR-19.
- [x] `frontend/src/mrp/download.ts` -- `Blob` med `text/csv;charset=utf-8`, et midlertidig `<a download>`, klikk, og `URL.revokeObjectURL` i `setTimeout` etterpå -- FR-19.
- [x] `frontend/src/pages/ProposalsPage.tsx`, `mrp/MrpItemTable.tsx`, `pages/MrpPage.tsx`, CSS -- knappene etter vedtak 5. Tester i `ProposalsPage.test.tsx` og `MrpPage.test.tsx` med `vi.mock("../mrp/download")`: knappen finnes, mangler uten innhold, nås med `userEvent.tab()` og sender riktig filnavn og tekst -- FR-19, NFR-6.
- [x] `ARCHITECTURE-SPINE.md` -- raden for FR-19: `frontend`, og at AD-8 er dekket fordi dataene er hentet bak innlogging. `EXPERIENCE.md` -- knappen i beskrivelsen av de to sidene. `DESIGN.md` -- «Last ned som CSV» under `button-secondary`.
- [x] `docs/testplan.md` -- ny seksjon «Eksport til CSV (`/forslag`, `/mrp`), scenario A»: last ned på begge sider, åpne i Excel, sjekk æøå, kolonner og tallene for PLT-900 mot fasiten. Hvert steg sier side og plass.
- [x] `README.md` -- statuslinjen nevner eksporten. `epics.md` -- raden for FR-19: testfilene og seksjonen i testplanen.
- [x] Media -- skjermbilde `docs/media/2026-12-11-eksport-i-excel.png` fra Thobias sitt opptak.

**Acceptance Criteria:**
- Gitt filene fra `/forslag` og `/mrp/PLT-900` på A, når de åpnes i norsk Excel, så er formatreglene oppfylt slik Excel viser dem.

## Implementation Notes

- Commits: spec `4e12105`, kode `0e0fddf`, dokumenter `6a48937`, retting `6f1f334`. Planendringen før specen: `f0a37f6`. Etter push av main: `cc5dcc8` (eget filnavn for endringsforslaget, som kolliderte med forslaget for nettversjonen) og `9e3db5c` (fletting av main etter PR #38 og #39; 378 tester består).
- Frontend: 371 tester består (359 før). `npm run build` og `npm run check` er rene. Backend er uendret, og 1037 tester består.
- **Avvik fra oppgavelista:** prosjektet har ikke `@testing-library/user-event`, og specen forbyr nye avhengigheter, så `userEvent.tab()` er ikke brukt. Sidetestene sjekker i stedet at knappen er en `<button>` uten `tabindex`, at den kan få fokus, og at klikk sender riktig filnavn og tekst. Tab og Enter prøves manuelt i steg 6 i testplanen.
- **Valg uten å spørre:** knappen er en egen komponent, `mrp/DownloadCsvButton.tsx`, brukt på begge sidene. Teksten lages først når knappen trykkes. `csv.test.ts` har sin egen `local(...)`, som i `proposals.test.ts`.
- **Vaktprøver** (2026-12-11, midlertidig mutert og tilbakestilt):

  | Mutasjon | Resultat |
  |---|---|
  | Fila med forslag fra `visible` i stedet for `current` | «B etter A» i `ProposalsPage.test.tsx` feiler |
  | «Før u1» i planlagt frigivelse tom når summen er 0 | «PLT-900» i `csv.test.ts` feiler |
  | BOM tatt bort | 8 av 10 tester i `csv.test.ts` feiler |
  | `"` ikke doblet i anførselstegn | «formatet» og «tegn i navn» feiler |

- **Matrisen:** hver rad har en test som har kjørt: «Forslag, A», «Forslag, borte», «Tegn i navn», PLT-900 og MOT-210 i `csv.test.ts`. «Forslag, ingen», «Ingen kjøring» og «Ukjent vare» i sidetestene. «Forslag, A», «Forslag, borte» og PLT-900 også i sidetestene.
- **Nettlesertest (2026-12-11):** Thobias gikk gjennom alle 12 stegene under «Eksport til CSV» i testplanen, og alle var OK. Dermed er akseptansekriteriet oppfylt. Backend ble startet med `uvicorn` fordi `fastapi dev` ga «Ingen tilgang». Vite måtte startes på nytt etter at den stoppet første gang. Etterpå ble begge prosessene stoppet, og port 8000 og 5173 var ledige. Skjermbildet `docs/media/2026-12-11-eksport-i-excel.png` er tatt fra Thobias sitt skjermbilde av Excel og komprimert fra 93 til 35 kB.

## Spec Change Log

## Review Triage Log

**Gjennomgang av specen (2026-12-11, underagent, før godkjenningen):** 15 punkter. 1 avgjort av Thobias: «Før u1» i planlagt frigivelse er `0` uten forfalte forslag (vedtak 2). 13 rettet: `ROWS` og `pad` er private, summen av forfalte skilles ut så den står ett sted, `MrpItemTable` manglet `created_at`, én vei til forslagsradene, ukekolonner etter `weekCount`, testdata for «ingen forslag» og «tegn i navn», tidssone i testene, nedlasting i jsdom med `vi.mock`, `revokeObjectURL` i `setTimeout`, «–» for manglende type, varenummer i filnavn, gjentakelser i akseptansekriteriene, BOM-tegnet sto usynlig, og raden for FR-19 og DESIGN.md manglet i oppgavene. 1 uten funn: ingen konflikt med PRD-en.

**Kodegjennomgang (2026-12-11, løkke 0, tre lag: Blind Hunter (BH), Edge Case Hunter (EC) og Verification Gap (VG)).** Diff `f0a37f6..6a48937` uten `_bmad-output/implementation-artifacts`, så bare EC så specen. VG fant ingen hull. «Rundt» er svarene på de tre faste spørsmålene fra tiltak 24, lest fra `tiltak/epic-5-retro` fordi PR #38 ikke er flettet.

| # | Lag | Funn | Vurdering | Rute |
|---|---|---|---|---|
| 1 | EC | Fila med forslag tar ikke `userEvent.tab()` som oppgavelista sier. Testene sjekker fokus, ikke tabrekkefølgen | Avvik fra oppgavelista. `@testing-library/user-event` finnes ikke, og specen forbyr nye avhengigheter | Thobias godtok avviket 2026-12-11: fokus- og klikktest, og Tab og Enter manuelt i steg 6 |
| 2 | BH | Testen «B etter A» i `csv.test.ts` sjekker `not.toContain("ny")`, som aldri kan feile | low: radene sammenlignes nå med forslagene i fasitens B, og hver rad har 7 felt | patch |
| 3 | BH | Klikktestene sjekker ikke antall kall | low: `toHaveBeenCalledTimes(1)` i begge sidetestene | patch |
| 4 | BH | Summen 106 i steg 5 i testplanen er bare manuell | low: ny test summerer antallene mot fasiten | patch |
| 5 | BH | README sier ikke at fila krever norske innstillinger i Excel | low: én setning i README | patch |
| 6 | BH | Knappen heter «Last ned som CSV» på begge sidene, uten sammenheng for skjermleser | low: `aria-describedby` til overskriften, med test | patch |
| 7 | BH | `revokeObjectURL` etter 0 ms kan være for tidlig i enkelte nettlesere | low: 1 sekund. Prøves i steg 3 og 6 i testplanen | patch |
| 8 | BH | Setningen «FR-15 og FR-16 har bare manuelle tester, fordi frontendtester er utsatt» i `epics.md` er utdatert | Fantes før denne storyen. Sporbarheten sjekkes i 6.1 | defer |
| 9 | EC, BH | Filnavn med «NaN» når `created_at` ikke kan leses | false: backend lager alltid `isoformat` med sone (`mrp_runs.py`), som `Date` leser | avvist |
| 10 | EC, BH | CSV-injeksjon når navn eller varenummer starter med `=`, `+`, `-` eller `@` | low: navn og varenummer kommer bare fra fasiten og kan ikke endres i appen, og ingen starter med de tegnene. Vakten ville lagt til en gren | avvist |
| 11 | EC, BH | Varenummer med tegn som er ugyldige i filnavn | false: alle varenummer i fasiten er `[A-Z0-9-]`. Vedtak 4 bruker nummeret som det er | avvist |
| 12 | BH | Ingen test av at MRP-fila er uten endringsmarkeringer | false: `mrpTableCsv(item)` får ikke `changes` og kan ikke ta dem med | avvist |
| 13 | BH | `pad` hører ikke hjemme i `proposals.ts` | false: ingen skade navngitt. Den sto der fra før og brukes til tid begge steder | avvist |
| 14 | BH | Manglende ukesarray blir `0` i fila | false: nøklene er låst i `testdata/mrp-run-keys.json` og sjekkes fra begge ender | avvist |

### Rundt diffen

1. **Kan testdataene lages på nytt fra repoet?** Ja. Ingen testdata er endret. Testene leser `expected.json` og `input.json` direkte, og `withChanges` leser `testdata/mrp-run-changes-examples.json`, som lages av `backend/tests/mrp/write_change_examples.py` og holdes lik av `test_compare.py`.
2. **Stemmer README, PRD, testplan og UX-dokumentene?** FR-19 i PRD-en stemmer med vedtakene. README, EXPERIENCE.md, DESIGN.md, arkitekturen og testplanen er oppdatert i `6a48937`. README manglet at fila krever norske innstillinger i Excel (funn 5). Setningen om frontendtester i `epics.md` er utdatert fra før (funn 8).
3. **Er instruksene til Thobias til å følge?** Hvert steg under «Eksport til CSV» sier side, plassering og hva som skal skje, også at knappen ikke skal finnes (steg 1 og 10). Steg 4 og 8 har tallene som skal stå i Excel.

**Thobias sin gjennomgang (2026-12-11, `bmad-walkthrough` på PR #40):** fire risikopunkter, ingen retting.

| # | Punkt | Vurdering | Rute |
|---|---|---|---|
| W1 | Formelinjeksjon (funn 10) avvist før NFR-8 (appen på nett) | Sjekket på nytt: `ItemPatch` tar bare ledetid, partiregel og lagerbeholdning, så navn og varenummer kan ikke endres heller ikke på nett. Må vurderes på nytt hvis navn blir redigerbare | avvisningen står |
| W2 | Med engelske innstillinger i Excel havner alt i kolonne A | README sier det. Veien med «Data → Fra tekst/CSV» for sensor hører til README i 6.3 | defer |
| W3 | Skjermen og fila deler `pastDueTotal` | Ment slik (summen står ett sted), og skjermtestene består | ingen |
| W4 | Flettingen av main (`9e3db5c`) kom etter nettlesertesten | Ingen konflikt i `ProposalsPage.tsx`, og 378 tester består. Thobias godkjente uten ny nettlesertest | ingen |

Thobias godkjente, og observasjonen hans står ordrett som kommentar i PR #40.

## Verification

**Commands:**
- `npm test`, `npm run build` og `npm run check` (i `frontend/`) -- forventet: alt består
- `uv run python -m pytest` (i `backend/`) -- forventet: uendret, alle består

**Manual checks:**
- Stegene i testplanen, med filene åpnet i Excel.
