---
title: 'Story 5.3: Markering av endrede celler i MRP-tabellen'
type: 'feature'
created: '2026-12-10'
status: 'ready-for-dev'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `GET /api/mrp-runs/latest` sender `changes.cells` (5.2), men `/mrp/:vare` markerer ingenting, så planleggeren ser ikke hvordan en endring forplanter seg gjennom strukturen (FR-17, UX-DR11).

**Approach:** Tabellen slår opp cellene for valgt vare i `changes.cells` og markerer dem etter UX-DR11. Bare frontend endres.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-17, UX-DR11, NFR-6, AD-6.
- **Oppslag, ikke beregning:** en celle er endret når (`item`, `field`, `week`) finnes i `changes.cells`. Uke 0 er «Før u1» og finnes bare for beregnet lager og planlagt frigivelse. Uke n er indeks n−1 i ukesarrayen. Forrige verdi er `before` fra `changes.cells`. Frontend sammenligner aldri to kjøringer selv, og bare cellene i `changes.cells` endres.
- **Endret celle:** klassen `changed-cell` (vekt 800 og prikket understrek, uten farge) og `title` «Forrige kjøring: {before}» for mus. Etter det synlige tallet står den skjulte teksten «, endret fra {before}», så skjermleseren leser «24, endret fra 0» én gang. Med avkrysningsboksen på står «← {before}» dempet etter tallet, med `aria-hidden`.
- **«Før u1» i planlagt frigivelse** viser teksten som før, for eksempel «1 (u0)», og «0» når summen er blitt 0 (vedtak 1).
- **Avkrysningsboksen** «Vis verdier fra forrige kjøring» er en native `<input type="checkbox">` med `<label>`, over tabellen.
- **Eksempelfila:** endres `compare_runs` eller fasiten, lages `testdata/mrp-run-changes-examples.json` på nytt med `cd backend && uv run python -m tests.mrp.write_change_examples` i samme commit.

- **Vedtak 1 (Thobias, 2026-12-10):** en endret celle viser alltid tallet, også «0» i rader der null ellers er tom. Avviket føres tilbake i EXPERIENCE.md.
- **Vedtak 2 (Thobias, 2026-12-10):** avkrysningsboksen står når brukeren bytter vare og gjennom en ny kjøring, og nullstilles når brukeren forlater `/mrp`.
- **Vedtak 3 (Thobias, 2026-12-10):** avkrysningsboksen vises bare når valgt vare har endrede celler. Avviket føres tilbake i EXPERIENCE.md og DESIGN.md.
- **Vedtak 4 (Thobias, 2026-12-10):** varelista markerer ingenting.

**Never:**
- Ingen endring i backend, `compare_runs`, fasiten, kontraktfilene eller `/forslag`.
- Ingen nye avhengigheter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| B etter A | `/mrp/PLT-900` | 16 celler markert, blant dem bruttobehov uke 7 «24» med «Forrige kjøring: 0» og skjult «24, endret fra 0». Umarkerte celler er som før | – |
| C etter A | `/mrp/GIR-220` | 11 celler: «Før u1» i beregnet lager (0, forrige 1) og i planlagt frigivelse («1 (u0)», forrige 0), beregnet lager uke 1–7, nettobehov og planlagt mottak uke 8. Alle andre varer: ingen markerte celler | – |
| A etter C | `/mrp/GIR-220` | «Før u1» i planlagt frigivelse viser «0» markert, forrige 1 | – |
| E etter A | Alle varer | Markerte celler bare for PLT-900 (24), PRF-910 (12) og SEK-110 (8) | – |
| Avkrysningsboks på | B etter A, PLT-900, mus eller mellomrom | Bruttobehov uke 7 viser «24 ← 0» og uke 9 «0 ← 24». Umarkerte celler uendret | – |
| Varebytte med boksen på | E etter A: PLT-900, så VIN-920, så SEK-110 | VIN-920 har ingen markerte celler og ingen boks. SEK-110 viser forrige verdier, og boksen er fortsatt på | – |
| Første kjøring | Én kjøring, også etter tilbakestilling | Ingen markerte celler | – |
| Ingen endrede celler | `changes.cells` er tom | Tabellen som i 3.4, uten boks | – |

</frozen-after-approval>

## Code Map

- `frontend/src/mrp/mrpTable.ts` -- `TableRow.before` er allerede teksten i «Før u1». Forrige verdier får egne navn, for eksempel `previous` for ukene og `previousBefore` for «Før u1», `null` når cellen er uendret. `ROWS` har feltnavnene fra fasiten, som er de samme som `field` i `changes.cells`. `pastDueReleases` gir teksten i «Før u1».
- `frontend/src/mrp/MrpItemTable.tsx` -- tegner cellene. `key={vare}` i `MrpPage` monterer den på nytt ved varebytte, så tilstanden til boksen ligger i `MrpPage`, over `RunContent`. `App.tsx` har `<MrpPage />` uten `key` for både `/mrp` og `/mrp/:vare`, så siden står ved varebytte og avmonteres ved sidebytte.
- `frontend/src/pages/MrpPage.tsx` -- `latest.run.changes` sendes til tabellen.
- `frontend/src/mrp/scenarios.testdata.ts` -- `withChanges(run, "A-B")` gir ekte `changes`. `scenarioBRun`, `scenarioCRun` og `scenarioERun` finnes.
- `frontend/src/pages/MrpPage.test.tsx` -- mønsteret for sidetestene. `renderWithRun` i `mrp/run.testutil.tsx`.
- `frontend/src/styles/tokens.css`, `global.css` -- `.visually-hidden` finnes. DESIGN.md: `changed-cell` og `checkbox`.
- `docs/testplan.md` -- seksjonen «MRP-tabell (`/mrp`), scenario A og D» er mønsteret for den nye seksjonen.

## Tasks & Acceptance

**Execution:**
- [ ] `frontend/src/mrp/mrpTable.ts`, `mrpTable.test.ts` -- endringen per celle fra `changes.cells`, med tester for uke 0, uke 16 og tom `cells` -- FR-17.
- [ ] `frontend/src/mrp/MrpItemTable.tsx`, `pages/MrpPage.tsx`, `MrpPage.css`, `styles/tokens.css` -- `changed-cell`, verktøytips, skjult tekst og avkrysningsboksen. `--font-weight-changed-cell: 800` og stilen for avkrysningsboksen etter DESIGN.md -- UX-DR11.
- [ ] `frontend/src/pages/MrpPage.test.tsx` -- radene i matrisen med `withChanges`, at skjermleserteksten er «24, endret fra 0» én gang, og vedtak 2: boksen står gjennom en ny kjøring og er av etter besøk på en annen side.
- [ ] `EXPERIENCE.md`, `DESIGN.md` (UX) -- vedtak 1 og 3 i avsnittet om celler, i raden for MRP-tabell og under `checkbox`.
- [ ] `docs/testplan.md` -- ny seksjon «Endrede celler (`/mrp`), scenario B, C og E» etter seksjonen for `/mrp`, og en seksjon «UJ-1 fra start til slutt»: ny databasefil, kjør MRP på A, flytt byggenr. 2 til uke 14 på `/plan`, kjør, se markeringene på `/forslag` og cellene i `/mrp/PLT-900`. Hvert steg sier side og plass på siden.
- [ ] `README.md` -- statuslinjen nevner endrede celler i MRP-tabellen når storyen er ferdig.
- [ ] Media -- minn Thobias på `docs/media/YYYY-MM-DD-endrede-celler.png` og videoen `docs/media/YYYY-MM-DD-uj1-framskynd-byggenr2.mp4`, og om den dekker videoen av `/mrp` fra 3.4.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Ruff, Biome) står i `epics.md` under «Felles for alle stories».

## Implementation Notes

## Spec Change Log

## Review Triage Log

**Gjennomgang av specen (2026-12-10, underagent, før godkjenningen):** 13 punkter: 11 rettet, 1 avvist og 1 uten funn (vedtak 2 lar seg gjennomføre). Rettet blant annet: «Før u1» i planlagt frigivelse ble tom ved 1 → 0 (A etter C, rettet etter vedtak 1), den skjulte teksten ville blitt lest sammen med tallet to ganger, raden for eldre kjøring kunne ikke nås fordi `isMrpRun` krever `changes`, navnekollisjon med `TableRow.before`, og vedtak 3 manglet i oppgaven for UX-dokumentene. Tallene i matrisen stemmer med eksempelfila. Punktet om eksempelfila står, fordi Thobias ba om det. Avvist: fokus når boksen forsvinner under en kjøring, fordi fokus da står på «Kjør MRP».

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped (sjekker at backend er urørt)
- `cd frontend && npm test && npm run build && npx biome check` -- expected: 0 feil
