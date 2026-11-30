---
title: 'Tiltak 1 fra retrospektiven av epic 2 (epic-2-retro-item-10): skalatest mot inndataene'
type: 'chore'
created: '2026-11-28'
status: 'done'
baseline_commit: '5369f64b81a9a59866b2975f90cc6a0c3185805d'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-2-retro-2026-11-28.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Sjekkene i `tests/mrp/checks.py` leser åpne ordre, startlager og forslag fra kjernens eget resultat, og skalatesten sjekker ikke tidsforskyvningen. En kjerne som mister en åpen ordre eller forskyver en frigivelse med én uke, men er konsekvent ellers, består skalatesten (retrofunn R1–R4 i epic-2-retro-2026-11-28.md). Testhjelpere er dessuten kopiert mellom filer, og to docstringer stemmer ikke lenger (retrofunn V3, V5). Dette er tiltak 1 i retrospektiven, `epic-2-retro-item-10-…` i sprintstatus.

**Approach:** Nye sjekker i `checks.py` som regner det forventede ut fra inndataene, kjørt både i skalatesten og for A–E. Generatoren får flere åpne ordre i samme uke. Hjelperne samles, docstringene rettes, og beskrivelsen av epic 2 i `epics.md` tar med skalatesten (retrofunn V6).

## Boundaries & Constraints

Notasjon: «retrofunn Rn» er funn i retrospektiven, «MRP-Rn» er konvensjonene i `testdata/testfartoy-v1/README.md`. H er horisonten, og indeks w i en ukeliste er uke w + 1. Første uke er alltid 1.

**Always:**
- **`input_echo_deviations(data, result)`** i `checks.py`, for hver vare:
  - `on_hand` er lik `item.on_hand`;
  - `scheduled_receipts` er en liste med lengde H der indeks w er summen av `quantity` for varens åpne ordre med `week = w + 1`, og 0 for varer uten åpne ordre. Åpne ordre utenfor 1..H avvises av kjernen og er utenfor sjekken.
- **`timing_deviations(data, result)`** i `checks.py`, for hver vare:
  - hvert forslag har `release_week = receipt_week − lead_time_weeks` fra inndataene (MRP-R8);
  - et forslag med `receipt_week` utenfor 1..H eller `quantity ≤ 0` er et avvik. Forventede lister bygges ikke med slike forslag, så en negativ indeks ikke kan skjule avvik;
  - `planned_order_receipts[w]` = summen av forslagene med mottak i uke w + 1;
  - `planned_order_releases[w]` = summen av forslagene med frigivelse i uke w + 1, og forslag med frigivelse < 1 er ikke med (MRP-R9);
  - `gross_requirements[w]` = summen av alle MPS-linjer for varen i uke w + 1 + Σ over BOM-linjene (forelder → vare) av forelderens forslag × `qty_per` med `max(release_week, 1) = w + 1` (MRP-R3, MRP-R11).
- Begge gir `{vare: [avvik]}` som `shortfall_deviations`, og `KeyError` er greit når en vare mangler (godtatt i retrofunn R8).
- **Retrofunn R2, E2-kontrollen:** med `timing_deviations` (forslag ↔ inndata og arrays) og `shortfall_deviations` (forslag ↔ nettobehov og partiregel) er forslagene bundet til inndataene. Kontrollen av at E2 er fullstendig (`test_scale.py:221-231`) endres derfor ikke.
- **Skalatesten:** `FR-11-massebalanse` kjører også `input_echo_deviations`, og `FR-12-ingen-tapte-behov` kjører `timing_deviations`, hver i den samme ene asserten. Id-ene er uendret. Docstringene til modulen og de to testene oppdateres.
- **A–E i `test_properties.py`:** nye parametriserte tester `{s}-FR-11-dekning-og-inndata` (`shortfall_deviations` og `input_echo_deviations`) og `{s}-FR-10-FR-11-FR-12-tidsforskyvning` (`timing_deviations`, som sjekker FR-10, FR-11 og FR-12; endret av Thobias i gjennomgangen av PR #18).
- **Generatoren:** om lag 10 % av varene har 1–3 åpne ordre. Minst én vare får bevisst to åpne ordre i samme uke, så det ikke avhenger av seeden, og strukturtesten krever minst én (vare, uke) med mer enn én åpen ordre. Endringen flytter strømmen fra `rng`, så **alle** assertene i `test_scale.py` skal fortsatt holde med `SEED`. Docstringen i generatoren nevner de åpne ordrene.
- **Felles hjelpere i `tests/mrp/support.py`** (ny): `SCENARIOS`, `ResultFor`, `reversed_input` og `shuffled_input`. `test_fixture_scenarios.py`, `test_properties.py` og `test_scale.py` importerer dem som `tests.mrp.support` i stedet for egne kopier. Fixturen `scenario_a` (`scope="module"`) flyttes fra `tests/mrp/test_llc.py`, `tests/mrp/test_plan.py` og `tests/test_fixture.py` til `tests/conftest.py`, ved siden av `input_path`. De to `_item` har ulik signatur og beholdes der de er.
- **Docstringer:** `checks.py` beskriver alle funksjonene og begge returformene. `tests/mrp/conftest.py` sier at hjelpemoduler importeres som `tests.mrp.*`, og at fixturer ligger i conftest. `tests/conftest.py` nevner `scenario_a`.
- **`epics.md:375`:** setningen «og at skalatesten viser at logikken er generell» legges til ordrett som i linje 145. Resten av linja er uendret.

**Never:**
- Ingen endring i `src/` eller `testdata/`. Ingen nye avhengigheter. Ingen endring av test-id-er som finnes.

## I/O & Edge-Case Matrix

Vaktprøvene gjøres midlertidig i `src/rbe/mrp/plan.py` og tilbakestilles.

| Scenario | Mutasjon | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| A–E og skala | Ingen | Alle nye sjekker gir `{}` | – |
| Åpen ordre mistet i ekkoet | `plan.py:58`: `receipts = [0] * weeks` | `input_echo_deviations` gir avvik, også i skala | – |
| Flere åpne ordre i samme uke | `plan.py:49`: `+=` blir `=` | `input_echo_deviations` gir avvik i skala | – |
| Frigivelse forskjøvet | `plan.py:81`: `week + 1 - item.lead_time_weeks + 1` | `timing_deviations` gir avvik | – |
| R11 i feil uke | `plan.py:56`: `week = order.receipt_week` når `release_week < 1` | `timing_deviations` gir avvik i skala | – |

</frozen-after-approval>

## Code Map

- `backend/tests/mrp/checks.py` -- `mass_balance_deviations`, `lost_requirement_deviations`, `shortfall_deviations`. Nye funksjoner legges her. Docstringen i linje 1–4 er utdatert.
- `backend/tests/mrp/test_scale.py` -- docstring (1–7), `test_nfr3_generated_structure` (121), `test_fr11_mass_balance` (170), `test_fr12_no_requirements_are_lost` (181), E2-kontrollen (221–231), `_reversed` (239), `_shuffled` (249, bare her).
- `backend/tests/mrp/test_properties.py` -- `ResultFor` (22), `SCENARIOS` (24), `_reversed` (68). Bruker `load_input(input_path, s)` og `result_for`.
- `backend/tests/mrp/test_fixture_scenarios.py` -- `SCENARIOS` (26), `ResultFor` (29).
- `backend/tests/mrp/test_llc.py:36`, `backend/tests/mrp/test_plan.py:36` og `backend/tests/test_fixture.py:28` -- like fixturer `scenario_a` (`scope="module"`, `load_input(input_path, "A")`).
- `backend/tests/conftest.py` -- `input_path`, `expected` og krokene mot skip. Docstringen i linje 1–8. Her havner `scenario_a`.
- `backend/tests/mrp/conftest.py` -- `result_for`. Docstringen i linje 1–4.
- `backend/tests/mrp/scale_generator.py` -- docstring (1–11). Åpne ordre i linje 62–66, trukket før MPS (67–79).
- `backend/src/rbe/mrp/plan.py` -- MPS (46), åpne ordre (49), R11 (56), ekko (58), frigivelse (81), R9 (89). Bare til vaktprøvene. Endres ikke.
- `backend/src/rbe/mrp/llc.py:55, 97-102` -- første uke må være 1, og åpne ordre utenfor horisonten avvises.
- `_bmad-output/planning-artifacts/epics.md:145, 375` -- beskrivelsene av epic 2.

## Tasks & Acceptance

**Execution:**
- [x] `backend/tests/mrp/support.py`, `backend/tests/conftest.py`, `backend/tests/mrp/conftest.py`, `test_fixture_scenarios.py`, `test_properties.py`, `test_scale.py`, `test_llc.py`, `test_plan.py`, `backend/tests/test_fixture.py` -- felles hjelpere, `scenario_a`, docstringer -- V3, V5
- [x] `backend/tests/mrp/checks.py` -- `input_echo_deviations`, `timing_deviations`, docstring -- FR-11, FR-12
- [x] `backend/tests/mrp/test_properties.py` -- nye tester for A–E -- FR-11, FR-12
- [x] `backend/tests/mrp/scale_generator.py` og `test_scale.py` -- flere åpne ordre, nye sjekker, krav i strukturtesten, docstringer -- NFR-3
- [x] `_bmad-output/planning-artifacts/epics.md` -- linje 375 -- V6
- [x] Prøv vaktene i matrisen (rad 2–5) i `plan.py`, se at noe feiler hver gang, tilbakestill og før tallene i Implementation Notes -- SM-C2

**Prosess:** commits etter CLAUDE.md for endringer utenfor en story, én per sak, i denne rekkefølgen:
1. spec;
2. hjelpere og docstringer;
3. sjekker og tester, med generatoren;
4. `epics.md`;
5. retting etter gjennomgangen;
6. dokumentasjon til slutt.

Claude pusher, oppretter PR-en og stopper. Dokumentasjonscommiten kommer etter Thobias sin gjennomgang og setter tiltaket til `done` med skriptet når Thobias bekrefter det.

**Acceptance Criteria:**
- Given `backend/`, when `uv run python -m pytest`, `ruff check` og `ruff format --check` kjøres, then består alt med 0 funn og 0 skipped.
- Given `rg "def reversed_input|def shuffled_input|SCENARIOS = |ResultFor = " backend/tests`, when det kjøres, then finnes hvert navn bare i `tests/mrp/support.py`.
- Given `rg "def scenario_a|def _reversed|def _shuffled" backend/tests`, when det kjøres, then finnes `scenario_a` bare i `tests/conftest.py`, og `_reversed` og `_shuffled` finnes ikke.

## Implementation Notes

- Commits: `a282d86` (hjelpere og docstringer), `9407b97` (sjekker, tester og generator), `406348e` (`epics.md`).
- `uv run python -m pytest` i `backend/`: 662 består, 0 skipped (652 før, +10 nye for A–E). `ruff check` og `ruff format --check`: 0 funn. De to `rg`-kriteriene gir bare `tests/mrp/support.py` og `tests/conftest.py`.
- Den doble åpne ordren legges på `ids[0]` (første id etter stokkingen) i en tilfeldig uke. Varen kan også ha tilfeldige åpne ordre fra 10 %-trekket, så den kan få opptil 5.
- Ekstra kontroll utenfor testene: med seed 1–100 gir alle fem sjekkene `{}`, og hver seed har minst én (vare, uke) med mer enn én åpen ordre.
- Vaktprøvene (2026-11-30, `plan.py` mutert midlertidig og tilbakestilt, `git status` rent etterpå):

  | Rad | Mutasjon | Feil totalt | Nye sjekker som slo ut |
  |---|---|---|---|
  | 2 | `plan.py:58` `receipts = [0] * weeks` | 70 | `{A–E}-FR-11-dekning-og-inndata` (5) og skalaens `FR-11-massebalanse` |
  | 3 | `plan.py:49` `+=` → `=` | 3 | skalaens `FR-11-massebalanse` (`input_echo_deviations` meldte G-0152 uke 6: 6 ≠ 25) |
  | 4 | `plan.py:81` `+ 1` på frigivelsen | 315 | `{A–E}-FR-12-tidsforskyvning` (5, nå `{s}-FR-10-FR-11-FR-12-tidsforskyvning`) og skalaens `FR-12-ingen-tapte-behov` |
  | 5 | `plan.py:56` mottaksuke ved R11 | 32 | `D-FR-12-tidsforskyvning` og skalaens `FR-12-ingen-tapte-behov` (`lost_requirement_deviations` er uavhengig av uka, så det er `timing_deviations`) |

  Rad 3 fanges ikke for A–E, fordi testfartøyet ikke har to åpne ordre i samme uke. Det er skalatesten som dekker den, som matrisen sier.

## Spec Change Log

- 2026-11-30, gjennomgang av specen før godkjenning (subagent, 14 funn, alle tatt inn etter Thobias sitt ja):
  - akseptkriteriet med `rg` er skrevet om, og `scenario_a` samles i `tests/conftest.py`, med kopien i `tests/test_fixture.py`;
  - retrofunn og MRP-konvensjoner er skilt i notasjonen;
  - indekseringen for bruttobehov er presisert, og alle MPS-linjer summeres;
  - forslag utenfor horisonten regnes som avvik;
  - den doble åpne ordren lages bevisst, og alle assertene i skalatesten skal holde;
  - E2-kontrollen er begrunnet;
  - Code Map er rettet;
  - vaktprøvene har nøyaktige mutasjoner;
  - commitrekkefølgen er endret, så hjelperne kommer først;
  - ordlyden for `epics.md` er fastsatt.
- 2026-11-30, Thobias sin gjennomgang av PR #18 (`bmad-walkthrough`): Thobias ba om en nærmere vurdering av to avviste funn (rad 4 og 5 i triageloggen). Rad 4 holdt, med en sterkere begrunnelse. For rad 5 valgte Thobias å endre id-en i den låste delen fra `{s}-FR-12-tidsforskyvning` til `{s}-FR-10-FR-11-FR-12-tidsforskyvning`, fordi `timing_deviations` også sjekker FR-10 og FR-11. Vakttestene fikk samme FR-numre. Id-en i skala (`FR-12-ingen-tapte-behov`) er uendret, og docstringen forklarer hvorfor.

## Review Triage Log

Gjennomgang 2026-11-30 (blind-hunter, edge-case-hunter, verification-gap), løkke 0.

| # | Lag | Funn | Vurdering | Rute |
|---|-----|------|-----------|------|
| 1 | edge-case, blind | `timing_deviations`: docstringen sier at regelbrytende forslag ikke er med i de forventede listene, men forslag med feil frigivelse tas med | low: koden følger specen og melder avviket uansett, men docstringen villeder | patch (docstring) |
| 2 | blind, verification-gap | Ingen test viser at `input_echo_deviations` og `timing_deviations` melder avvik; alle kallere sjekker bare `== {}` | medium: en svekket sjekk ville bestått alle testene (vaktprøvene er manuelle) | patch (negativ test med skadet resultat for A) |
| 3 | blind | Asserten i `{s}-FR-11-dekning-og-inndata` mangler melding om returformen | low: direkte retting | patch |
| 4 | blind | Varer i resultatet som ikke finnes i inndataene, blir ikke oppdaget | false (presisert i Thobias sin gjennomgang): kjernen bygger resultatet fra `data.items` (`run.py:39`), A–E sjekker mengden varer mot fasiten (`test_fixture_scenarios.py:47`), og i skala gir 500 varer i begge og `KeyError` for manglende vare like mengder (`test_scale.py:131-132`) | avvist |
| 5 | blind | `timing_deviations` er merket FR-12, men sjekker også FR-11-felt | først avvist fordi id-ene står i specen; i gjennomgangen av PR #18 ba Thobias om en nærmere vurdering, som viste at den sjekker FR-10 (barnets bruttobehov), FR-11 (ledetidsoffset og arrays) og FR-12 (R11) | rettet etter Thobias sitt vedtak: ny id `{s}-FR-10-FR-11-FR-12-tidsforskyvning` |
| 6 | blind | Antakelsen om at åpne ordre utenfor horisonten avvises, er ikke testet | false: `test_plan.py:184` (`test_fr8_week_outside_horizon_is_rejected`) med uke 0 og 17 | avvist |
| 7 | blind | Summering av åpne ordre (R2) er bare testet på generert data | false: `test_plan.py:105` (`test_fr11_r2_two_scheduled_receipts_same_week_are_summed`) | avvist |
| 8 | blind | Generatoren gir nye data per seed uten notat | false: står i Implementation Notes (seed 1–100 kontrollert), og alle assertene holder med `SEED` | avvist |
| 9 | blind | `load_input` gjentas i hver parametriserte test | low: samme mønster som testene som fantes fra før; en ny fixture er mer enn en direkte retting | avvist |
| 10 | blind | `epics.md` og PRD-en definerer ikke «generell», og specen er ikke i diffen | false: endringen i `epics.md` er bestemt i specen, og specen committes i dokumentasjonscommiten | avvist |

## Verification

**Commands:**
- `uv run python -m pytest` (i `backend/`) -- expected: alle tester består, 0 skipped
- `uv run python -m ruff check` og `uv run python -m ruff format --check` (i `backend/`) -- expected: 0 funn
