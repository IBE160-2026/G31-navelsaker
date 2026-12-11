---
title: 'Story 7.1: Eksport av bestillingsforslag og MRP-tabell til CSV'
type: 'feature'
created: '2026-12-11'
status: 'in-progress'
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
- [ ] `frontend/src/mrp/proposals.ts`, `mrpTable.ts` -- eksporter `pad` og `ROWS`, og skill ut summen av forfalte forslag. Skjermen er uendret, og testene for den består.
- [ ] `frontend/src/mrp/csv.ts`, `csv.test.ts` -- CSV-teksten som streng (BOM, `;`, CRLF, anførselstegn), radene for forslag og MRP-tabell og filnavnet. Tester for radene i matrisen mot fasiten, med `created_at` laget med `local(...)` -- FR-19.
- [ ] `frontend/src/mrp/download.ts` -- `Blob` med `text/csv;charset=utf-8`, et midlertidig `<a download>`, klikk, og `URL.revokeObjectURL` i `setTimeout` etterpå -- FR-19.
- [ ] `frontend/src/pages/ProposalsPage.tsx`, `mrp/MrpItemTable.tsx`, `pages/MrpPage.tsx`, CSS -- knappene etter vedtak 5. Tester i `ProposalsPage.test.tsx` og `MrpPage.test.tsx` med `vi.mock("../mrp/download")`: knappen finnes, mangler uten innhold, nås med `userEvent.tab()` og sender riktig filnavn og tekst -- FR-19, NFR-6.
- [ ] `ARCHITECTURE-SPINE.md` -- raden for FR-19: `frontend`, og at AD-8 er dekket fordi dataene er hentet bak innlogging. `EXPERIENCE.md` -- knappen i beskrivelsen av de to sidene. `DESIGN.md` -- «Last ned som CSV» under `button-secondary`.
- [ ] `docs/testplan.md` -- ny seksjon «Eksport til CSV (`/forslag`, `/mrp`), scenario A»: last ned på begge sider, åpne i Excel, sjekk æøå, kolonner og tallene for PLT-900 mot fasiten. Hvert steg sier side og plass.
- [ ] `README.md` -- statuslinjen nevner eksporten. `epics.md` -- raden for FR-19: testfilene og seksjonen i testplanen.
- [ ] Media -- skjermbilde `docs/media/YYYY-MM-DD-eksport-i-excel.png` fra Thobias sitt opptak.

**Acceptance Criteria:**
- Gitt filene fra `/forslag` og `/mrp/PLT-900` på A, når de åpnes i norsk Excel, så er formatreglene oppfylt slik Excel viser dem.

## Implementation Notes

## Spec Change Log

## Review Triage Log

**Gjennomgang av specen (2026-12-11, underagent, før godkjenningen):** 15 punkter. 1 avgjort av Thobias: «Før u1» i planlagt frigivelse er `0` uten forfalte forslag (vedtak 2). 13 rettet: `ROWS` og `pad` er private, summen av forfalte skilles ut så den står ett sted, `MrpItemTable` manglet `created_at`, én vei til forslagsradene, ukekolonner etter `weekCount`, testdata for «ingen forslag» og «tegn i navn», tidssone i testene, nedlasting i jsdom med `vi.mock`, `revokeObjectURL` i `setTimeout`, «–» for manglende type, varenummer i filnavn, gjentakelser i akseptansekriteriene, BOM-tegnet sto usynlig, og raden for FR-19 og DESIGN.md manglet i oppgavene. 1 uten funn: ingen konflikt med PRD-en.

## Verification

**Commands:**
- `npm test`, `npm run build` og `npm run check` (i `frontend/`) -- forventet: alt består
- `uv run python -m pytest` (i `backend/`) -- forventet: uendret, alle består

**Manual checks:**
- Stegene i testplanen, med filene åpnet i Excel.
