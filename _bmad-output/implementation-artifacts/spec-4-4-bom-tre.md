---
title: 'Story 4.4: BOM-tre'
type: 'feature'
created: '2026-12-06'
status: 'in-review'
baseline_commit: 'f0a3863'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/bom` er en plassholder. Planleggeren og sensor kan ikke se produktstrukturen, hvor PLT-900 brukes, eller hvorfor den har LLC 3 (FR-4, UJ-2). Dessuten avviser `low_level_codes` også ugyldig MPS og ugyldige vareparametre (R6 i retrospektiven av epic 2), så et BOM-tre som henter LLC fra kjernen, ville nekte å vise en gyldig BOM.

**Approach:** Kjernens sjekker deles i sjekker for BOM-en og sjekker for planleggingen, og bare de første kjøres av `low_level_codes` (tiltak 12). `GET /api/bom` gir BOM-linjene og varedata med LLC fra `rbe.mrp`, og `/bom` viser treet utfoldet med tre-semantikk og tastaturnavigasjon (UX-DR12). Redigeringspanelet kommer i 4.5.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-4, AD-7, UX-DR12, NFR-6. Tiltak 12 fra epic 2, og 13, 17 og 18 fra epic 3.
- **Sjekkene i kjernen (tiltak 12):** `_check_input` i `rbe/mrp/llc.py` deles i to. *BOM-sjekkene* er det LLC trenger: unike vare-id-er, unike BOM-linjer, kjente varer i BOM-linjene og ingen sykel. *Planleggingssjekkene* er resten: første uke = 1, kjente varer og uker i horisonten for MPS og åpne ordre, og ledetid, partiregel og FOQ-kvantum (`_check_item`). `low_level_codes` kjører bare BOM-sjekkene. `run_mrp` kjører begge og avviser fortsatt alt den avviser i dag, med de samme meldingene. Docstringene til `MrpInputError`, `low_level_codes` og `run.py` oppdateres.
- **Endepunktet:** `GET /api/bom` i en ny ruter `rbe/api/bom.py` (form etter vedtak 1–3), med `require_user` i lista i `create_app()`, så rutetesten består uten nye unntak. Ruten leser inndataene med `read_input` og regner LLC med `low_level_codes`. Frontend regner aldri LLC (AD-7).
- **Siden `/bom`:** H1 «BOM-tre» og undertittelen «N varer · M BOM-linjer», talt fra svaret. Ingen «Kjør MRP» (EXPERIENCE.md, linjen om ikke-kjørte endringer kommer i 4.6). Treet er maks ca. 820 px bredt, og plassen til høyre står åpen for panelet i 4.5.
- **Treet:** rotnoden er nivå 0-varen (varer som ikke er barn i noen BOM-linje), og hver BOM-linje er én node under forelderen, så en vare med flere foreldre vises under hver av dem. Alt er utfoldet når siden åpnes. Noden viser foldepil (▾/▸, bare når noden har barn), varenummer i fet skrift, navn, «× mengde per» (ikke på rotnoden) og «Produksjon · LT 2 · LLC 0» til høyre i dempet tekst, etter `tree-node` i DESIGN.md. Typen kommer fra `sourceLabel` i `mrp/proposals.ts`.
- **Tre-semantikk og tastatur (ARIA-mønsteret for tre):** `role="tree"` med navn, `treeitem` per node og `role="group"` for barna, `aria-expanded` bare på noder med barn, og `aria-selected` på valgt node. Treet er ett Tab-stopp (flyttbar `tabindex`). ↓ og ↑ flytter mellom synlige noder, → folder ut eller går til første barn, ← folder inn eller går til forelderen, Home og End går til første og siste synlige node. Valgt node har `list-item-selected` (DESIGN.md). Folder man inn en node som har fokus inne i seg, går fokus til noden.
- **Tilstander:** «Henter …» mens svaret kommer. Feil gir feillinje (`role="alert"`) med «Prøv igjen», som på `/plan`. 401 håndteres av `AuthProvider`.
- **Tiltak 18:** Claude sletter `backend/data/rbe.db` og starter backend og frontend før Thobias gjennomfører stegene i testplanen, og sjekker etterpå at ingen prosess står igjen på port 8000 eller 5173.
- **Tiltak 13:** les både beskrivelsen og kommentarene i PR-en før det sies noe om status eller observasjoner.

- **Vedtak 1 (Thobias, 2026-12-06):** svaret er flatt: `{"items": [...], "lines": [{"parent", "child", "qty_per"}]}`, og frontend bygger treet av linjene. 4.5 lagrer på (forelder, barn) og vare-id.
- **Vedtak 2 (Thobias, 2026-12-06):** hver vare har bare det noden viser: `id`, `name`, `source`, `lead_time_weeks` og `low_level_code`. 4.5 utvider med partiregel og kvantum.
- **Vedtak 3 (Thobias, 2026-12-06):** varene og linjene sorteres på varenummer i backend (linjene på forelder og barn), og frontend beholder rekkefølgen: DEK-300, MAS-200, SKR-100 under RBE-000, og PLT-900 før STY-310 under DEK-300.
- **Vedtak 4 (Thobias, 2026-12-06):** valget følger fokus. Piltastene, klikk og Enter gjør noden valgt og markert, og ingenting mer. Nodene har ingen lenker, og «Vis MRP-tabell» kommer i panelet i 4.5.
- **Vedtak 5 (Thobias, 2026-12-06):** `testdata/bom-keys.json` har nøklene på toppnivå, per vare og per linje. `test_bom.py` sjekker et ekte svar mot fila, og `bom.contract.test.ts` sjekker typen i frontend mot den.

**Never:**
- Ikke redigeringspanelet, skriveendepunkter for BOM-linjer eller varedata, eller linjen om ikke-kjørte endringer (4.5 og 4.6).
- Ingen endring i `testdata/testfartoy-v1/`, ingen ny beregning av LLC eller nivåer i frontend, ingen skjemaendring og ingen nye avhengigheter.
- Ikke skjermbildene av `/plan` og tilbakestillingsdialogen fra 4.2 og 4.3 (utsatt av Thobias). Skjermbildet `bom-tre` tas i 4.5 med panelet åpent.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Seedet A | `GET /api/bom` | 200 med 11 varer og 12 linjer. LLC per vare er lik `low_level_code` i `expected.json`, scenario A | – |
| Ugyldig planlegging | Horisonten satt til 4 i databasen, så MPS-linjene er utenfor | `GET /api/bom` gir 200 med de samme LLC-ene. `POST /api/mrp-runs` gir fortsatt 422 | – |
| Kjernen | `low_level_codes` med første uke 2, MPS-uke eller åpen ordre utenfor horisonten, ukjent vare i MPS, negativ ledetid, ukjent partiregel eller FOQ uten kvantum | Gir LLC som for gyldige inndata. `run_mrp` gir `MrpInputError` med samme melding som i dag | – |
| Ugyldig BOM | `low_level_codes` med sykel, ukjent vare i en linje, like linjer eller like varer | `MrpInputError` som i dag | Kan ikke nås gjennom API-et i v1 (ingen nye linjer) |
| Uten innlogging | Ingen cookie | 401 | – |
| Siden vises | `/bom` med seedet A | Hele treet utfoldet: 13 noder (roten og 12 linjer), PLT-900 under SEK-110 (× 6), STY-310 (× 4) og DEK-300 (× 8), alle med LLC 3. Undertittel «11 varer · 12 BOM-linjer» | – |
| Fokus inn | Tab inn i treet | Fokus på valgt node, eller rotnoden når ingen er valgt | – |
| Flytte | ↓, ↑, Home, End | Fokus og markering flytter mellom synlige noder, og stopper ved første og siste | – |
| Folde | ← på en utfoldet node med barn, så → | Barna skjules og `aria-expanded="false"`, så vises de igjen | – |
| Foreldre og barn | ← på en node uten barn eller en innfoldet node, → på en utfoldet node | Til forelderen, og til første barn | ← på roten gjør ingenting |
| Klikk på foldepil | Klikk på ▾ | Folder inn uten å flytte fokus ut av treet | – |
| Feil | 500 eller nettverk på `GET /api/bom` | Feillinje med «Prøv igjen», som henter på nytt | 401 til `AuthProvider` |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/mrp/llc.py`, `run.py` -- `_check_input` deles, og `run_mrp` kjører begge sjekkene.
- `backend/tests/mrp/test_llc.py` -- `test_fr10_low_level_codes_checks_input_directly` dekker BOM-sjekkene, og nye tester dekker planleggingssjekkene.
- `backend/src/rbe/db/repository.py` -- `read_input` leser inndataene som `MrpInput`.
- `backend/src/rbe/api/items.py`, `main.py` -- mønsteret for en ruter, og lista over rutere med `require_user`.
- `backend/tests/api/support.py` -- klient med innlogging og midlertidig database.
- `frontend/src/App.tsx` -- ruten `bom` byttes fra `PlaceholderPage` til den nye siden.
- `frontend/src/api/plan.ts`, `client.ts` -- mønsteret for hentefunksjoner med `apiFetch`.
- `frontend/src/pages/PlanPage.tsx` -- «Henter …», feillinja og «Prøv igjen».
- `frontend/src/mrp/proposals.ts` -- `sourceLabel`.
- `frontend/src/mrp/ItemList.tsx` -- piltastene og markeringen i varelista, som treet bør ligne.
- `frontend/src/styles/global.css` -- `list-item-selected` og fargetokenene.

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/mrp/llc.py`, `run.py` -- del sjekkene etter tiltak 12 -- FR-10, AD-7.
- [x] `backend/tests/mrp/test_llc.py` -- radene «Kjernen» og «Ugyldig BOM» i matrisen: `low_level_codes` gir LLC for hver ugyldige planleggingsverdi, og `run_mrp` avviser den samme -- FR-10.
- [x] `backend/src/rbe/api/bom.py`, `main.py` -- `GET /api/bom` etter vedtakene om svaret -- FR-4, AD-7.
- [x] `backend/tests/api/test_bom.py` -- radene for backend: alle 12 linjer og LLC mot `expected.json` (scenario A), sorteringen, nøklene mot `bom-keys.json`, ugyldig planlegging, og 401 -- FR-4.
- [x] `frontend/src/api/bom.ts` -- `fetchBom()` og typene -- FR-4.
- [x] `frontend/src/bom/` (treet bygd av svaret i `tree.ts`, fordi `bomTree.ts` og `BomTree.tsx` kolliderer på Windows, og tastaturet i `BomTree.tsx`), `frontend/src/pages/BomPage.tsx`, `BomPage.css`, `App.tsx` -- siden og treet -- FR-4, UX-DR12.
- [x] `frontend/src/bom/*.test.ts(x)`, `BomPage.test.tsx` og `frontend/src/api/bom.contract.test.ts` -- radene for frontend med stubbet `fetch`, og typen mot `bom-keys.json` -- FR-4, UX-DR12.
- [x] `docs/testplan.md` -- ny seksjon «BOM-tre (`/bom`), UJ-2»: fire nivåer, PLT-900 under tre foreldre med LLC 3, tastaturet og foldingen, og treet med skjermleser.
- [x] `ARCHITECTURE-SPINE.md` -- AD-7: `low_level_codes` kjører bare BOM-sjekkene (tiltak 12), og `GET /api/bom` sin form.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Biome, Ruff, rutetest) står i `epics.md` under «Felles for alle stories».

## Implementation Notes

- **Navnet til en `treeitem`** regnes ellers ut fra hele innholdet, også barna. Noden får derfor `aria-labelledby` som peker på sin egen linje.
- **Nøkkelen til en node** er stien fra roten (for eksempel `RBE-000/SKR-100/SEK-110/PLT-900`), fordi PLT-900 står tre steder.
- **Rollene står på `div`, ikke `ul`/`li`,** fordi Biome sine a11y-regler avviser `treeitem` på `li` og `group` på `ul`. Klikket ligger på `treeitem`, og tastene håndteres samlet på `tree`. To `biome-ignore` med begrunnelse står i `BomTree.tsx`.
- **Utenfor specen:** `LoadError` er flyttet fra `PlanPage.tsx` til `components/LoadError.tsx` og brukes av begge sidene. Valget `alert` gir `role="alert"` på `/bom`. `/plan` er uendret, fordi testene der regner med én alert. `PlaceholderPage` er fjernet, fordi ingen rute bruker den lenger.
- **Vaktprøver:** med `check_planning` i `low_level_codes` feiler alle 8 tilfellene i `test_fr10_low_level_codes_ignores_planning_checks`. Med planleggingen sjekket før BOM-en feiler `test_ad2_bom_is_checked_before_planning`. Med → slått av på en utfoldet node feiler 2 frontendtester.
- **Hele suiten etter rettingen:** 909 backendtester og 237 frontendtester består med 0 skipped. `npm run build`, Biome og Ruff er rene.
- **Manuell sjekk (2026-12-06)** med ny databasefil og backend og frontend startet av Claude (tiltak 18): gjennom Vite-proxyen ga innlogging 200, `GET /api/bom` 11 varer og 12 linjer med LLC som i fasiten, og 401 uten innlogging. Thobias gjennomførte de 7 stegene under «BOM-tre» i testplanen med resultat OK. Ingen prosess sto igjen på port 8000 eller 5173 etterpå (Vite måtte stoppes for seg).
- **Thobias sin gjennomgang (PR #29):** observasjonen førte ikke til endringer i koden. Punktet om 500 ved ugyldig BOM er ført i `deferred-work.md`.

## Spec Change Log

## Review Triage Log

**Kodegjennomgang (2026-12-06, fire lag: Blind Hunter (BH), Edge Case Hunter (EC), Verification Gap (VG) og Acceptance Auditor (AA)).** Diff `607e142..de1480a`. AA fant ingen brudd på akseptansekriteriene. Ingen funn krevde endring i specen eller et valg fra Thobias. Thobias valgte å rette alle 8 som var vurdert som patch.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | EC, BH | `GET /api/bom` gir 500 hvis BOM-en har sykel, like linjer eller ukjente varer, fordi `MrpInputError` ikke fanges | false | Kan ikke nås: primærnøkkelen stopper like linjer, fremmednøklene (`PRAGMA foreign_keys=ON`) stopper ukjente varer, og ingen rute i v1 lager nye linjer (matrisen, «Ugyldig BOM») |
| 2 | EC, BH | Et tomt svar gir et tomt tre uten Tab-stopp | false | Kan ikke nås: ingen rute sletter varer, og tilbakestillingen laster A |
| 3 | EC | 401 gir «Henter …» hvis omdirigeringen uteblir | false | `AuthProvider` sender til innlogging ved 401, som på `/plan` |
| 4 | EC | Mellomrom i et varenummer deler `aria-labelledby` | false | Varenumrene kommer fra fasiten, og ingen rute lager nye varer |
| 5 | EC, VG, AA | Kommentaren i `plan.py:119` viser til `_check_input`, som ikke finnes lenger | lav | patch, rettet i `7d1c647` |
| 6 | EC, BH, AA | `run_mrp` kjører `check_planning` før BOM-sjekkene, så inndata med feil begge steder gir en annen melding enn før | lav | patch, rettet i `7d1c647`: BOM-sjekkene først, som før, med test. Første uke kommer nå etter BOM-sjekkene, og ingen av kombinasjonene kan nås gjennom API-et |
| 7 | BH | Sorteringen i `GET /api/bom` hviler på `order_by` i `read_input` uten at `bom.py` sier det | false | `test_fr4_items_and_lines_are_sorted_by_item_id` feiler hvis rekkefølgen endres |
| 8 | BH | Docstringen til `MrpInputError` legger sykelen under `check_bom`, men den finnes av `low_level_codes` | lav | patch, rettet i `7d1c647` |
| 9 | BH | `source` er `str` og `string`, ikke `"make" \| "purchase"` | lav | Avvist: CHECK-begrensningen holder verdiene, `sourceLabel` gir «–» for alt annet, og `/api/items` har samme type |
| 10 | BH | En treg feil fra første henting kan komme etter et vellykket «Prøv igjen» | false | «Prøv igjen» vises først når den første hentingen har feilet |
| 11 | BH | Sorteringstesten lover rekkefølgen under RBE-000 i docstringen, men sjekker den ikke | lav | patch, rettet i `7d1c647` |
| 12 | BH | `list-style`, `margin` og `padding` på `.bom-tree` og `.bom-tree__group` gjelder lister, men treet er `div` | lav | patch, rettet i `7d1c647`: regelen er fjernet |
| 13 | BH | `VisibleNode.depth` brukes ikke | lav | patch, rettet i `7d1c647`: feltet er fjernet |
| 14 | BH | Ingen test for å folde inn en forelder til valgt node | false | Klikktesten i `BomPage.test.tsx` velger PLT-900 under SEK-110 og folder inn SKR-100 |
| 15 | BH | `*` og søk på første bokstav fra ARIA-mønsteret mangler | false | Valgfrie i mønsteret, og specen lister tastene som skal være med |
| 16 | BH | Skjermbilde av `/bom` mangler | false | Specen legger skjermbildet `bom-tre` til 4.5, med panelet åpent |
| 17 | VG | Ingen test sjekker at ruten `/bom` i `App.tsx` viser `BomPage` | defer | Ingen side har rutetest i dag. Steg 1 i testplanen dekker det. Ført i `deferred-work.md` |
| 18 | VG | Docstringen til `level_zero_items` sier at `low_level_codes` avviser ugyldig MPS og vareparametre, som ikke lenger stemmer | lav | patch, rettet i `7d1c647` |
| 19 | AA | Raden «Ugyldig BOM» er testet gjennom `run_mrp`, men sykel og like linjer ikke med `low_level_codes` direkte | lav | patch, rettet i `7d1c647` |
| 20 | AA | Valgt node bruker `.bom-node--selected`, ikke en delt `list-item-selected` | lav | Avvist: klassen finnes ikke i `global.css`, varelista har sin egen, og en delt klasse krever omskriving av `/mrp` |

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
- `cd frontend && npm test && npm run build && npx biome check` -- expected: alle består, 0 funn

**Manual checks:**
- Stegene i den nye seksjonen i testplanen, i nettleser gjennom Vite-proxyen, med ny databasefil og servere startet av Claude.
- Ingen prosess på port 8000 eller 5173 etter at serverne er stoppet.
