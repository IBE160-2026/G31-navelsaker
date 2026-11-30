---
title: 'Tiltak 1 fra retrospektiven av epic 2 (epic-2-retro-item-10): skalatest mot inndataene'
type: 'chore'
created: '2026-11-28'
status: 'ready-for-dev'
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
- **A–E i `test_properties.py`:** nye parametriserte tester `{s}-FR-11-dekning-og-inndata` (`shortfall_deviations` og `input_echo_deviations`) og `{s}-FR-12-tidsforskyvning` (`timing_deviations`).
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
- [ ] `backend/tests/mrp/support.py`, `backend/tests/conftest.py`, `backend/tests/mrp/conftest.py`, `test_fixture_scenarios.py`, `test_properties.py`, `test_scale.py`, `test_llc.py`, `test_plan.py`, `backend/tests/test_fixture.py` -- felles hjelpere, `scenario_a`, docstringer -- V3, V5
- [ ] `backend/tests/mrp/checks.py` -- `input_echo_deviations`, `timing_deviations`, docstring -- FR-11, FR-12
- [ ] `backend/tests/mrp/test_properties.py` -- nye tester for A–E -- FR-11, FR-12
- [ ] `backend/tests/mrp/scale_generator.py` og `test_scale.py` -- flere åpne ordre, nye sjekker, krav i strukturtesten, docstringer -- NFR-3
- [ ] `_bmad-output/planning-artifacts/epics.md` -- linje 375 -- V6
- [ ] Prøv vaktene i matrisen (rad 2–5) i `plan.py`, se at noe feiler hver gang, tilbakestill og før tallene i Implementation Notes -- SM-C2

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

## Review Triage Log

## Verification

**Commands:**
- `uv run python -m pytest` (i `backend/`) -- expected: alle tester består, 0 skipped
- `uv run python -m ruff check` og `uv run python -m ruff format --check` (i `backend/`) -- expected: 0 funn
