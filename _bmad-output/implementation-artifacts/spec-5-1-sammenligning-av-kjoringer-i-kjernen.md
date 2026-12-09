---
title: 'Story 5.1: Sammenligning av kjøringer i kjernen'
type: 'feature'
created: '2026-12-09'
status: 'in-review'
baseline_commit: 'fd540b33e0f6caf38ed341aafb4eecbf242233b7'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Planleggeren skal se hva som endret seg etter en ny kjøring (FR-17), men systemet har ingen måte å avgjøre at to forslag, meldinger eller celler er «de samme». Gjøres det i API eller frontend, kan to steder avgjøre det ulikt (AD-6).

**Approach:** En ren funksjon i `rbe/mrp/compare.py` som tar to kjøringer og gir endringene i formen fra AD-6, med identitetsnøklene fra PRD-en. Testet automatisk for A→B, A→C, A→E og et bygget tilfelle. API og visning kommer i 5.2 og 5.3.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-17, AD-1, AD-6, NFR-7. Tiltak 17 og 22 fra retrospektivene.
- **Ren kjerne (AD-1):** bare standardbiblioteket. `test_core_is_pure.py` dekker den nye modulen uten endring.
- **Identitet og retning:** som AD-6. I tillegg: et par er uendret bare når alle felt i meldingen er like. E1 har ingen `receipt_week` og høyst én per vare, og får 0 i nøkkelen. E1 er alltid `changed`.
- **Formen i svaret:** hvert forslag i `planned_orders.added`/`removed` er `{item, quantity, receipt_week, release_week}`. `exceptions.added`, `resolved` og `before`/`after` i `paired` er hele meldingene i formen fra AD-2, så 5.2 har `weeks_past_due`, `lead_time_weeks` og teksten til «Løst: …».
- **Celler:** de seks feltene i `WEEK_FIELDS`, uke 1 til lengden på arrayet (ikke en fast 16), pluss uke 0 («Før u1») for `projected_on_hand` (= `on_hand`) og `planned_order_releases` (= summen av `quantity` i `planned_orders` med `release_week` < 1).
- **Testene** viser FR-17 og scenarioene i id-ene, for eksempel `A-B-FR-17-forslag`.
- **Push:** Claude spør Thobias før branchen pushes og PR-en opprettes.
- **Tiltak 17:** vedtakene under ble skrevet etter at Thobias hadde svart på spørsmålene S1–S8.

- **Vedtak 1 (Thobias, 2026-12-09):** `compare_runs(previous: dict | None, latest: dict) -> dict`. Kjøringene er i formen fra `result_to_dict` (AD-2), og svaret er klart for JSON.
- **Vedtak 2 (Thobias, 2026-12-09):** hver celle er `{item, field, week, before, after}`, så 5.3 har forrige verdi. Avviket fra AD-6 føres tilbake der.
- **Vedtak 3 (Thobias, 2026-12-09):** «Før u1» i planlagt frigivelse er summen av forfalte frigivelser, som AD-6. Flyttes en forfalt frigivelse med samme antall (MOT-210 u−8 → u−10 i A→B), er cellen ikke endret.
- **Vedtak 4 (Thobias, 2026-12-09):** testene sammenligner kjøringer bygget fra fasiten: fasitfeltene fra `expected.json` og varefeltene, med `on_hand` etter overstyringen for scenarioet, fra `input.json`. De bruker ikke `run_mrp`.
- **Vedtak 5 (Thobias, 2026-12-09):** en vare som bare finnes i én kjøring, gir ingen celler. Forslagene og meldingene dens kommer med som `added`/`removed` eller `added`/`resolved`.
- **Vedtak 6 (Thobias, 2026-12-09):** forslag sorteres på (`item`, `receipt_week`). Meldingene i `added` og `resolved`, og `paired` etter `after`, sorteres på (`type`, `item`, `receipt_week` eller 0). Celler sorteres på (`item`, felt i `WEEK_FIELDS`, uke).
- **Vedtak 7 (Thobias, 2026-12-09):** har en vare ukesarrayer av ulik lengde i de to kjøringene, gir funksjonen `ValueError`.
- **Vedtak 8 (Thobias, 2026-12-09):** testene for celler sjekker antallet og varene i matrisen, uke 0 i A→C, og `before`/`after` for noen celler lest direkte fra `expected.json`. De gjentar ikke algoritmen felt for felt.
- **Vedtak 9 (Thobias, 2026-12-09, fra kodegjennomgangen):** meldinger der alle felt er like i begge kjøringene, tas ut før paringen, og resten pares etter `receipt_week`. Forrige har E2 for samme vare med mottak u6 og u10 og siste bare u10: u6 er `resolved`, og u10 er ikke med. Presiseringen av FR-17 og AD-6 føres tilbake der.

**Never:**
- Ingen endring i `testdata/testfartoy-v1/`, i `run_mrp` eller i fasitfeltene.
- Ikke API-et, `GET /api/mrp-runs/latest` eller frontend (5.2 og 5.3).
- Ingen nye avhengigheter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| A → B | A forrige, B siste | 11 `added` og 11 `removed` forslag, lik differansen i `expected.json`. E2 for MOT-210 paret `worsened` 9 → 11. E1 for MOT-210 og E2 for VIN-920 er ikke med. 96 celler, ingen i uke 0 (vedtak 3) | – |
| A → C | A forrige, C siste | Ett `added` forslag (GIR-220, 1 stk, mottak u8, frigivelse u0), ingen `removed`. Én `added` E2 for GIR-220. 11 celler, bare for GIR-220, med uke 0 for lager (1 → 0) og frigivelse (0 → 1) | – |
| A → E | A forrige, E siste | 6 `added` og 4 `removed`, bare SEK-110, PLT-900 og PRF-910. Plateordren med mottak u9 er ikke med. Ingen meldinger. 44 celler, bare for de tre varene | – |
| Bygget | Forrige er B. Siste er A, med E1 for MOT-210 endret fra ledetid 20 til 22, og der VIN-920 har én E2 (mottak u6, antall 2) mens forrige har to (mottak u6 og u10, antall 1) | E2 for MOT-210 `improved` 11 → 9. E1 for MOT-210 `changed` 20 → 22. E2 for VIN-920 med mottak u6 pares og er `changed` (samme `weeks_past_due`). Den med mottak u10 er `resolved` | – |
| Like kjøringer | A → A | Alle listene tomme | – |
| Første kjøring | Ingen forrige | Alle listene tomme | – |
| Ulik horisont | En vare med arrayer av lengde 16 og 17 | – | `ValueError` (vedtak 7) |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/mrp/run.py` -- `WEEK_FIELDS` gjenbrukes. Formen fra `result_to_dict` er inndataene. `_exception_key` kan ikke gjenbrukes, fordi den matcher på dataklasser og kaster `TypeError` på en dict. Nøkkelen for dicter er (`type`, `item`, `receipt_week` eller 0).
- `backend/src/rbe/mrp/__init__.py` -- eksporter den nye funksjonen.
- `backend/tests/conftest.py` -- fixturene `expected` og `input_path`. `rbe.fixture.load_input(path, scenario)` gir `on_hand` med overstyring.
- `backend/tests/mrp/support.py` -- `SCENARIOS`. Hjelperen som bygger en kjøring fra fasiten (vedtak 4), kommer hit.

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/mrp/compare.py` (ny), `__init__.py` -- funksjonen etter matrisen og vedtakene -- FR-17, AD-6.
- [x] `backend/tests/mrp/test_compare.py` (ny), `support.py` -- én test per rad i matrisen. Forslagene sammenlignes med differansen lest fra `expected.json`.
- [x] `ARCHITECTURE-SPINE.md` -- AD-6: funksjonsnavnet, `before`/`after` i cellene (vedtak 2), varer i bare én kjøring (vedtak 5), `item` på forslagene og hele meldingene i svaret.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Ruff) står i `epics.md` under «Felles for alle stories».

## Implementation Notes

## Spec Change Log

## Review Triage Log

**Kodegjennomgang (2026-12-09, tre lag: Blind Hunter (BH), Edge Case Hunter (EC) og Verification Gap (VG)).** Diff `fd540b3..465f9a3` uten `_bmad-output/implementation-artifacts`, så bare EC så specen. Nr. 1 endret innholdet i den godkjente delen (vedtak 9). Skillen sier da at koden skal tilbakestilles og lages på nytt, men Thobias valgte å beholde kode-commiten og rette i rettingscommiten, fordi endringen var på noen få linjer. Alle rettinger er i `a236ca9`.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | BH, EC | Meldinger pares etter plass. Er den første av to E2 for samme vare løst, pares den med den som står igjen, og den uendrede meldes som `resolved` | middels | Vedtak 9 (Thobias): like meldinger tas ut før paringen. Presisert i FR-17 og AD-6. Test `A-FR-17-vedtak-9-like-tas-ut` |
| 2 | BH, VG | Vedtak 5 (vare i bare én kjøring) er ikke testet | lav | patch: `A-FR-17-vare-i-en-kjoring` |
| 3 | VG | Rekkefølgen på `cells` og på `exceptions.added`/`resolved` er ikke låst av noen test | middels | patch: sortering sjekket i A→B, og `A-D-FR-17-rekkefolge` og `D-A-FR-17-rekkefolge` |
| 4 | BH | Ingen test viser at `fasit_run` har samme form som `result_to_dict(run_mrp(...))` | lav | patch: `A-FR-17-fasit-run-form` |
| 5 | EC | `[:3]` i `test_a_to_e` kan sjekke færre enn tre celler uten å feile | lav | patch: lengden sjekkes |
| 6 | BH | `PAST_DUE_RELEASE` er en kopi av `PastDueRelease.type` | lav | patch |
| 7 | BH | `_week_values` er annotert `list[int]`, men uke 0 kan være `None` | lav | patch |
| 8 | BH | AD-6 sier «uke 1 til lengden på arrayet» uten uke 0 | lav | patch: teksten sier uke 0 for de to feltene |
| 9 | BH | «E1 er alltid `changed`» kan leses som at alle E1-par tas med | lav | patch: «et endret E1-par» |
| 10 | BH | Antallet celler er skrevet inn som tall, og bare tre celler i A→E sjekkes mot fasiten | false | Avvist: vedtak 8 |
| 11 | BH | Ulik horisont sjekkes bare for varer i begge kjøringene | false | Avvist: følger vedtak 7, og horisonten kan ikke endres i v1 |
| 12 | EC | `latest = None` gir `TypeError` | false | Avvist: signaturen krever en kjøring, og 5.2 kaller bare funksjonen når det finnes en |

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
