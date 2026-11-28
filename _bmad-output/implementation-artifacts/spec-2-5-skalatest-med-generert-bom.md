---
title: 'Story 2.5: Skalatest med generert BOM'
type: 'feature'
created: '2026-11-28'
status: 'done'
baseline_commit: '88a787a7b1e43d0405addad63ec346f589b32613'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-2-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Alle beregningstester bruker testfartøyet med 16 varer. Vakten for FR-10 (lengste og ikke korteste vei) hviler på én vare, PLT-900. Ingenting viser at kjernen virker for en stor struktur som ikke er laget for hånd (NFR-3, SM-C2).

**Approach:** En generator med fast seed lager en BOM på 500 varer og 10 nivåer. Skalatesten kjører kjernen på den og sjekker LLC mot en uavhengig beregning, massebalansen, at ingen behov går tapt, meldingene og at to kjøringer gir likt resultat.

## Boundaries & Constraints

**Always:**
- **Generator (`tests/mrp/scale_generator.py`):** `generate_scale_input(seed) -> ScaleInput`, en `NamedTuple(data: MrpInput, levels: dict[str, int])`. `levels` er nivået generatoren har planlagt for hver vare. Den bruker bare `random.Random(seed)`, aldri den globale `random`. `SEED` er en konstant i modulen. Horisonten er 16 uker, og første uke er 1.
- **Struktur:** 500 varer på nivå 0–9, med 5 sluttprodukter på nivå 0 og resten fordelt jevnt på nivå 1–9. En vare på nivå L ≥ 1 har minst én forelder på nivå L − 1. Om lag halvparten av varene på nivå 2–9 har i tillegg en forelder på et tilfeldig nivå ≤ L − 2, så de har veier av ulik lengde. Én felles komponent på nivå 9 har én forelder på hvert av nivåene 0–8. Kantene samles i en `set` av (forelder, barn) før `BomLine` lages, så ingen linjer er like. Mengde per er 1–3.
- **Id-er:** `G-0000` til `G-0499` i en stokket rekkefølge, så rekkefølgen på id-ene ikke sier noe om nivået. Da kan ikke en planlegging sortert bare på id bestå testen.
- **Varene:** `name` «Generert vare G-…», `unit` «stk». `source` er `make` med barn og ellers `purchase`. Ledetid 0–3, og om lag 2 % har ledetid 17–20 (lengre enn horisonten). Om lag 30 % FOQ med kvantum 5–50 (alltid ≥ 1), resten L4L. Startlager 0–20, sikkerhetslager 0. Om lag 10 % har én åpen ordre med kvantum 1–30 i uke 1–16. Hvert sluttprodukt har 2–4 MPS-linjer i uke 1–16 med kvantum 10–50 og `hull_no` 1–3, også tidlig i horisonten, så det oppstår forfalte forslag og R11 brukes nedover i flere ledd.
- **Felles sjekker (`tests/mrp/checks.py`):** `mass_balance_deviations(result)` og `lost_requirement_deviations(data, result)` tar `result` som dict fra `result_to_dict` og `data` som `MrpInput`, og gir `{vare: (faktisk, forventet)}`. `test_properties.py` og skalatesten bruker dem. Test-id-ene i `test_properties.py` er uendret, men massebalansen melder nå alle avvik i én assert i stedet for å stoppe ved første vare (som vedtak 1 i 2.4). Import med `from tests.mrp.checks import …` er prøvd med `python -m pytest` fra `backend/`, fra en annen mappe og med `python -P`.
- **Uavhengig LLC i testen:** testen kaller `low_level_codes(data)` direkte, så en feil i LLC gir en liste over avvik og ikke et krasj i planleggingen. Den sammenlignes med lengste vei fra en vare uten forelder, beregnet rekursivt over foreldrene med `functools.cache`, og med `levels`. Rekursjonen bruker samme definisjon som kjernen og fanger feil i Kahn-gjennomgangen. Det er `levels`, nivået generatoren bygde, som er den virkelig uavhengige sjekken.
- **Skalatesten (`tests/mrp/test_scale.py`)** med id-er som oppgir krav (`NFR-3-…`, `FR-9-…`, `FR-10-…`, `FR-11-…`, `FR-12-…`, `FR-13-…`, `FR-14-…`). Resultatet (`result_to_dict`) beregnes én gang per modul.
  1. Strukturen: 500 varer, alle nivå 0–9 finnes, den felles komponenten har foreldre på 9 ulike nivåer, minst 100 varer der korteste vei ≠ lengste vei, både L4L og FOQ, åpne ordre, startlager > 0, ledetid > horisont og minst 95 % av varene med bruttobehov > 0.
  2. LLC for alle varer = uavhengig beregning = `levels`. Alle avvik samles i én assert.
  3. Massebalansen for alle varer.
  4. Ingen behov går tapt for alle varer, og det finnes E2 på varer med BOM-linjer under seg på minst to nivåer, så R11 er brukt i flere ledd.
  5. Meldingene: antall E1 = antall varer med ledetid > horisont og bruttobehov > 0 (minst én), og for hver E2 stemmer feltene (`earliest_receipt_week − receipt_week = weeks_past_due` og `release_week = 1 − weeks_past_due`).
  6. Generatoren gir like inndata to ganger, også når den globale `random` får ulik seed før hvert kall. Kjernen gir likt resultat to ganger, og også med inndataene i omvendt rekkefølge.
- Ingen tidskrav. Testen kjøres med `uv run python -m pytest` som de andre.
- **Vedtak (Thobias, observasjon i PR #14): prosessregelen bygges inn i flyten.** Claude stopper etter at PR-en er opprettet og venter med dokumentasjonscommiten til Thobias har skrevet observasjonen sin i PR-en.

**Never:**
- Ingen endring i `src/` eller `testdata/`. Kjernen skal bestå som den er. Feiler den, er det et funn som rettes i en egen commit med begrunnelse.
- Ingen nye avhengigheter (ikke Hypothesis). Ingen tidtaking eller merker som `slow`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Generert BOM | `generate_scale_input(SEED)` | `run_mrp` fullfører, LLC = uavhengig = `levels` for alle 500 | – |
| Veier av ulik lengde | Varer med foreldre på L − 1 og ≤ L − 2 | LLC = L (lengste vei), ikke den korteste | – |
| Felles komponent | Foreldre på nivå 0–8 | LLC 9, ett samlet bruttobehov | – |
| Forfalte forslag i flere ledd | Tidlige MPS-uker og ledetider som summerer seg | E2 på varer med barn på minst to nivåer, og ingen behov går tapt (R11) | – |
| Lang ledetid | Varer med ledetid 17–20 og behov | Én E1 per slik vare | – |
| Samme seed to ganger | `generate_scale_input(SEED)` × 2, ulik global seed | Like `MrpInput` | – |
| Omvendt rekkefølge | Varer, BOM, MPS og åpne ordre reversert | Likt `MrpResult` | – |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/mrp/llc.py` -- `low_level_codes(data)` med Kahn, eksportert fra `rbe.mrp`. Testen kaller den direkte. Endres ikke.
- `backend/src/rbe/mrp/types.py` -- `MrpInput`, `Item`, `BomLine`, `MpsLine`, `ScheduledReceipt`, `LotSizing`, `Horizon`. Generatoren bygger disse direkte, uten `rbe.fixture`.
- `backend/src/rbe/mrp/run.py` -- `run_mrp`, `result_to_dict` (gir `items` som dict per vare-id, `exceptions` som liste).
- `backend/src/rbe/mrp/plan.py` -- `plan_items` slår opp `plans[line.parent]`, så feil planleggingsrekkefølge gir `KeyError`.
- `backend/tests/mrp/test_properties.py` -- massebalansen (linje 27) og «ingen behov går tapt» (linje 44) flyttes til `checks.py`. Test-id-ene og docstringene beholdes.
- `backend/tests/mrp/conftest.py` -- `result_for` per scenario. Skalatesten har sin egen fixture med `scope="module"`.
- `backend/tests/conftest.py` -- krokene mot skip gjelder også skalatesten.
- `backend/tests/mrp/test_core_is_pure.py` -- sjekker bare `src/rbe/mrp/`, så `random` i testene er lov.

## Tasks & Acceptance

**Execution:**
- [x] `backend/tests/mrp/scale_generator.py` -- generatoren med fast seed etter reglene over -- NFR-3, SM-C2
- [x] `backend/tests/mrp/checks.py` -- massebalanse og ingen tapte behov som funksjoner som gir avvik -- FR-11, FR-12
- [x] `backend/tests/mrp/test_properties.py` -- bruk `checks.py` -- FR-11, FR-12
- [x] `backend/tests/mrp/test_scale.py` -- de seks testene over -- NFR-3, FR-9–FR-14
- [x] Prøv vaktene: (1) korteste vei i `llc.py` (`codes[child]` settes bare første gang barnet nås, i stedet for `max`), (2) R11 fjernet i `plan.py` (forslag med frigivelse < 1 gir ikke barna behov), (3) planlegging sortert bare på id i `plan_items`, (4) en ny seed. (1) skal gi avvik i LLC-testen, (2) avvik i «ingen behov går tapt», (3) feil eller error (krasj), og (4) skal bestå. Tilbakestill og før tallene i Implementation Notes -- SM-C2

**Prosess:** 4–5 commits etter CLAUDE.md på `story/2.5-skalatest`. Spec-commiten setter 2.4 til `done` og 2.5 til `in-progress`, lukker punktet om flettingen av PR #14 i issues.md og legger punktet for 3.3 om hvordan meldingene vises i deferred-work.md. Etter retting pusher Claude, oppretter PR-en og stopper. Dokumentasjonscommiten kommer etter Thobias sin gjennomgang og lukker punktet for 2.5 i deferred-work.md.

**Acceptance Criteria:**
- Given `backend/`, when `uv run python -m pytest`, `ruff check` og `ruff format --check` kjøres, then består alt med 0 funn og 0 skipped.
- Given pytest med `-v`, when skalatestene listes, then oppgir hver test-id kravet den tester.
- Given vaktprøve (1)–(3), when skalatesten kjøres, then feiler minst én test i hver, eller kjøringen krasjer i (3).

## Implementation Notes

Implementert i `d6ff955` (checks.py) og `00a4499` (generator og skalatest). `SEED = 20261128`.

- **Generert BOM med `SEED`:** 713 BOM-linjer, 387 varer med korteste vei ≠ lengste vei, alle 500 varer med bruttobehov, 12 E1, 532 E2, 171 varer med E2 og BOM-linjer under seg på minst to nivåer, 55 åpne ordre. Seed 1, 2 og 3 gir 725–738 linjer, 382–389 varer med ulike veier, 499–500 med behov og 7–16 E1.
- **Test-id-er:** `seed` parametriseres med `SEED`, og id-en er kravet: `NFR-3-struktur`, `FR-10-llc-lengste-vei`, `FR-11-massebalanse`, `FR-12-ingen-tapte-behov`, `FR-13-FR-14-meldinger`, `FR-9-determinisme`. Resultatet beregnes én gang per seed i en fixture med `scope="module"`. LLC-testen bruker ikke fixturen, men kaller `generate_scale_input` og `low_level_codes` direkte, så den ikke krasjer når planleggingen gjør det.
- **R11 i flere ledd:** testen krever både minst én E2 på en vare med BOM-linjer under seg på minst to nivåer, og at varene med E2 og barn står på minst to ulike nivåer.
- **Import:** `from tests.mrp.checks import …` virker med `python -m pytest` fra `backend/`, fra rotmappa (`uv run --project backend python -m pytest backend/...`), fra en mappe utenfor repoet og med `python -P`. `--import-mode=importlib` legger `tests` og `tests.mrp` inn i `sys.modules` fra rotmappa til pytest, så det trengs ingen `pythonpath` i `pyproject.toml`.
- **Vaktprøvene (skalatesten, 6 tester):**
  1. Korteste vei i `llc.py` (`codes[child]` settes bare første gang barnet nås): 6 feil. LLC-testen gir 388 avvik, og de fem andre feiler med `KeyError` i `plan_items`.
  2. R11 fjernet i `plan.py`: 2 feil. «Ingen behov går tapt» gir 258 avvik, og strukturtesten feiler fordi bare 446 av 500 varer får bruttobehov (krav ≥ 475). Massebalansen, LLC, meldingene og determinismen består. Design Notes sier at bare «ingen behov går tapt» feiler, men kravet om ≥ 95 % med behov slår også ut, fordi behovet som forsvinner, gjør at varer lenger ned ikke får behov.
  3. Planlegging sortert bare på id i `plan_items`: 5 feil med `KeyError`. LLC-testen består, fordi LLC er riktig.
  4. Ny seed (1, 2, 3, 42): alle 6 består.
  Alle prøvene er tilbakestilt med `git checkout src`, og `src/` er uendret.
- **Rettet etter kodegjennomgangen** (`f8b01f8`): `shortfall_deviations` i `checks.py` (BL ≥ SS, FOQ-multiplum, L4L = NB) kalles fra `FR-11-massebalanse`. FOQ ignorert og ett for lite bestilt får den testen til å feile, og de andre fem består. E2 sammenlignes som multimengde med forslagene med frigivelse < 1, og `earliest_receipt_week` sjekkes mot ledetiden i inndataene. Determinismen prøves også med stokket rekkefølge, og strukturtesten bruker `ITEM_COUNT` og `LEVELS`. 652 tester består, 0 skipped. Vakt (1) er prøvd på nytt av Claude: 6 feil, 388 avvik i LLC-testen.
- **Rettet etter Thobias sin gjennomgang** (`1430fc5`): FOQ-sjekken krevde bare et multiplum av kvantumet. Nå regnes nettobehovet ut fra arrayene (R7), og FOQ-mottaket må være det minste multiplum ≥ NB (R6). Ett parti for mye og nettobehov + 1 i uker med behov gir hver 1 feil (`FR-11-massebalanse`), og de andre fem består. 652 tester består, 0 skipped.

## Spec Change Log

## Review Triage Log

Spec-gjennomgang før godkjenning (2026-11-28, én subagent). Den bygde en egen generator etter reglene og prøvde seed 0–4: 723–738 BOM-linjer, 368–389 varer med korteste vei ≠ lengste vei, og kjernens LLC lik `levels` for alle 500. 12 funn, alle rettet i specen etter Thobias sitt ja:
- Vakt (1) og (3) ga `KeyError` i `plan_items`, så fixturen for modulen ga error uten avviksliste. LLC-testen kaller nå `low_level_codes` direkte, og krasj godtas for (3) (1, high).
- MPS-kvantum var ikke angitt. Med 1–10 fikk 150–213 varer null behov. Nå 10–50, og krav om ≥ 95 % med behov (2, high).
- «Minst én E2» viste ikke R11. Nå E2 på varer med barn på minst to nivåer (3, medium).
- E1 ble ikke sjekket. Ny test for E1 og feltene i E2 (4, medium).
- Vakt (2) slår ut i én test (200 avvik), skrevet i Design Notes (5, medium).
- Formen på `result` i `checks.py` (6, medium). Endret melding i massebalansen (7), importen prøvd på tre måter (8), unike kanter, FOQ ≥ 1, uker, kvantum, `name` og `unit` (9), ulik global seed (10), `levels` som uavhengig sjekk (11) og nøyaktig vakt (1) (12), alle low.

Runde 1 av kodegjennomgangen (2026-11-28, lagene blind-hunter (BH), edge-case-hunter (ECH) og verification-gap (VG), mot `88a787a`, uten specen i diffen). VG fant ingen hull i verifiseringen. ECH kjørte struktur-, FR-12- og meldingstestene for seed 1–200, og alle besto. Rute: patch (P) eller avvist (A). Ingen funn var `intent_gap` eller `bad_spec`.

| # | Lag | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 1 | BH | Ingen sjekk av at planen dekker behovet. En kjerne som bestiller for lite eller ignorerer FOQ, består massebalansen og «ingen behov går tapt» | medium | Stemmer: BL regnes med R7 uansett PM, og summen av BB avhenger ikke av PM. Fasittestene fanger det for testfartøyet, men ikke i skala. Ny `shortfall_deviations` (BL ≥ SS, FOQ-multiplum, L4L = NB) | P |
| 2 | BH, VG, ECH | E2 sjekkes ikke for fullstendighet eller mot inndataene. Manglende, ekstra eller falske E2 (`weeks_past_due` ≤ 0) består | medium | Stemmer: bare `assert e2` og indre samsvar. Multimengde av E2 mot forslag med frigivelse < 1, og `earliest_receipt_week` mot ledetiden i inndataene | P |
| 3 | BH | Determinismen prøves bare med omvendt rekkefølge | low | En rekkefølge som tilfeldigvis går opp etter reversering, fanges ikke. Stokking med `Random(seed)` er én linje per samling | P |
| 4 | BH | 500, `range(10)` og 9 er skrevet inn i strukturtesten | low | Endres `ITEM_COUNT` eller `LEVELS`, feiler testen uklart. Direkte retting | P |
| 5 | BH | `first_week` er hardkodet til 1 i testen | false | Kjernen avviser første uke ≠ 1 (AD-2, `MrpInputError`), så generatoren kan ikke bruke en annen. Rettingen i 2 leser likevel `first_week` fra inndataene | A |
| 6 | BH | Sikkerhetslager er alltid 0 | false | Sikkerhetslager 0 er valgt i specen (v1, SS = 0 i fasiten). Retting ville endre specen | A |
| 7 | BH | Bare én seed kjøres i testene | low | Fast seed er kravet i epics. ECH viste at seed 1–200 består, og det står her. Flere seeds gir flere id-er uten ny vakt | A |
| 8 | BH | LLC-testen sjekker ikke mengden av nøkler | false | `low_level_codes` gir én kode per vare i `data.items`, og en manglende vare gir `None` og et avvik. Den felles komponenten ligger på nivå 9 i `levels` | A |
| 9 | BH | Massebalansen i skala mangler docstring og sjekk av arraylengde | low | Lengden = horisont sjekkes i `test_fr9_horizon_comes_from_input`. Docstring er kosmetisk | A |
| 10 | BH | Lange assert-meldinger ved hundrevis av avvik | low | Pytest korter ned lange dict-er uten `-vv`, og meldingen sier hva tuppelen er | A |
| 11 | ECH | `projected_on_hand[-1]` gir `IndexError` når horisonten er 0 | false | Horisont ≤ 0 kan ikke nås (horisonten kan ikke redigeres, deferred-work.md), og generatoren og fasiten har 16 | A |

Thobias sin gjennomgang av PR #15 (2026-11-28, `bmad-walkthrough`):

| # | Kilde | Funn | Vurdering | Begrunnelse | Rute |
|---|---|---|---|---|---|
| 12 | Thobias | FOQ-sjekken krever bare et multiplum av kvantumet, ikke det minste multiplum som dekker nettobehovet. En kjerne som bestiller for mye, består | medium | Stemmer: ett parti for mye besto hele skalatesten. Fasittestene fanger det bare for testfartøyet. Rettet i `1430fc5`, sammen med en sjekk av selve nettobehovet, så et oppblåst NB heller ikke slipper gjennom | P |

## Design Notes

Testen sjekker LLC på to måter. Rekursjonen fanger feil i Kahn-gjennomgangen, og `levels` fanger at begge beregningene tar feil på samme måte. Kravet om minst 100 varer med veier av ulik lengde gjør at vakten for lengste vei ikke lenger hviler på én vare, og det sjekkes i testen, så vakten ikke kan forsvinne stille hvis generatoren endres. Kravet om behov på minst 95 % av varene hindrer at massebalansen og «ingen behov går tapt» består fordi varene ikke har noe å regne med.

Uten R11 feiler «ingen behov går tapt» (258 avvik) og strukturtesten (446 av 500 varer med behov). Massebalansen og LLC går opp likevel, fordi behovet forsvinner mellom forelder og barn og ikke innenfor én vare. «Ingen behov går tapt» er derfor vakten for R11 i skalatesten, som i fasittestene. At strukturtesten også feiler, er en bivirkning: varer lenger ned mister behovet sitt.

Sjekkene flyttes til `checks.py`, så fasiten og skalatesten bruker samme definisjon av massebalanse og tapte behov.

## Verification

**Commands:**
- `uv run python -m pytest` (i `backend/`) -- expected: alle tester består, 0 skipped
- `uv run python -m pytest -v tests/mrp/test_scale.py` -- expected: test-id-er med kravnummer
- `uv run python -m ruff check` og `uv run python -m ruff format --check` (i `backend/`) -- expected: 0 funn
