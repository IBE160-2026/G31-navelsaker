---
title: 'Story 4.2: Skjermbildet MPS og lager'
type: 'feature'
created: '2026-12-04'
status: 'in-review'
baseline_commit: 'fc743d288a40dee0974f5fbf26ab1443aead3df8'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/plan` er en plassholder. API-et fra 4.1 kan endre hovedplan, åpne ordre og lager, men frontend bruker det ikke, og `detailOf` i `client.ts` gjør 422-lista om til JSON-tekst, så meldingen ikke kan stå ved feltet (Thobias sin observasjon i PR #26).

**Approach:** Siden `/plan` med tre tabeller og radredigering over API-et fra 4.1. `client.ts` leser 422-lista som data, og en kontraktfil binder formen `{type, loc, msg}` i begge ender, slik `mrp-run-keys.json` gjør for kjøringene.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-5, FR-6, FR-7, FR-8, UX-DR6, UX-DR14, UX-DR15, UX-DR17. Tiltak 17 og 18 fra epic 3.
- **Siden** har H1 «MPS og lager» i `RunPanel` («Kjør MRP» øverst, som i epic 3), og så tre seksjoner under hverandre, maks ca. 820 px, ingen faner. Kolonner etter skissen i `mockups/key-screens.html`:
  - **Hovedplan (MPS) · {vare på nivå 0}:** Byggenummer («Byggenr. 2»), Leveringsuke (`u14`, med `weekLabel`), Antall, «Endre» · «Slett». «Endre» gir felt for uke og antall. En ny rad har også felt for byggenummer, ferdig utfylt med høyeste + 1 (1 i tom plan).
  - **Åpne ordre:** Vare (nummer i fet og navn), Mottak, Antall, «Endre» · «Slett». «Endre» gir felt for uke og antall. En ny rad har en nedtrekksliste med varene fra `GET /api/items`.
  - **Lagerbeholdning · ved start av uke 1:** Vare, Beholdning, bare «Endre».
- **Lagring sender hele raden** og henter tabellen på nytt etterpå. MPS: `{item, week, quantity, hull_no}`. Åpne ordre: `{item, week, quantity, note}`, der `note` ved `PUT` er radens lagrede verdi og ved `POST` `""`, fordi `PUT` erstatter hele raden (AD-7). Lager: `PATCH {on_hand}`.
- **Tallfelt** er tekstfelt med `inputMode="numeric"`. Et heltall (`/^-?\d+$/`) sendes som tall, alt annet som teksten selv, så backend avgjør («Må være et heltall.»). Frontend sjekker ingen grenser.
- **Én rad om gangen på hele siden.** Mens en rad redigeres, er de andre radenes knapper og «+ Legg til …» `disabled`. Fokus går til første felt ved åpning. Enter i et felt lagrer, Esc avbryter uten kall. Etter lagring eller avbryt går fokus til radens «Endre». En avbrutt ny rad forsvinner, og fokus går til «+ Legg til …».
- **`client.ts`:** `ApiError` får `errors: ValidationError[]`, lest fra en `detail`-liste der elementet har `type` (tekst), `loc` (liste av tekst og tall) og `msg` (tekst). Elementer med annen form hoppes over. `detail` blir meldingene skilt med mellomrom, ikke JSON. Tekst i `detail` er uendret, og `errors` er da `[]`.
- **Feltfeil (UX-DR15):** et element med `loc` `["body", felt]`, der feltet finnes i raden, står under feltet med rød kant, `aria-invalid="true"` og `aria-describedby`, og fokus går til første felt med feil i kolonnerekkefølgen. Alle andre feil (422 uten kjent felt, 403, 404, 500, nettverk) står som feillinje i raden, og fokus går til første felt. Raden blir i redigering med verdiene som er skrevet. 401 håndteres av `AuthProvider`.
- **Slett:** raden viser «Slette byggenr. 2? Ja / Nei» eller «Slette åpen ordre for MOT-210 i u7? Ja / Nei» med fokus på «Nei». «Nei» gir fokus tilbake til «Slett». «Ja» sletter og gir fokus til «+ Legg til …» i tabellen.
- **Bekreftelse (UX-DR17):** grønn «✓ Lagret.» eller «✓ Slettet.» i seksjonen som ble endret, `aria-live="polite"`, borte etter 5 sekunder. En ny bekreftelse starter tiden på nytt.
- **Kontrakten:** `testdata/validation-error-shape.json` har nøklene `["loc", "msg", "type"]` og et eksempel: `detail` fra `PUT` av byggenr. 2 med uke 17 i seedet A. Backendtesten sjekker det ekte svaret mot eksempelet. Frontendtesten sjekker at `ApiError.errors` gir eksempelet tilbake, og at typen `ValidationError` har nøklene i fila (`satisfies`, som i `mrp.contract.test.ts`).
- **Tiltak 18:** Claude sletter `backend/data/rbe.db` (mangler CHECK-begrensningene fra 4.1) og starter backend og frontend før Thobias gjennomfører stegene i testplanen.

- **Vedtak 1 (Thobias, 2026-12-04):** `GET /api/items` får feltet `level_zero` (bool) fra `level_zero_items` i `validation.py`. En ny MPS-linje gjelder den første varen med `true`, og den står i overskriften. Frontend regner ikke nivåer (AD-7), og en tom hovedplan har ingen linje å lese varen fra.
- **Vedtak 2 (Thobias, 2026-12-04):** `note` vises ikke og kan ikke redigeres i 4.2, men bevares ved `PUT`. Skissen har ikke kolonnen.
- **Vedtak 3 (Thobias, 2026-12-04):** grønn «✓ Slettet.» etter sletting, på samme måte som «✓ Lagret.», så skjermleseren får beskjed. Føres inn i EXPERIENCE.md.

**Never:**
- Ingen endring i `rbe/mrp/` eller `testdata/testfartoy-v1/`, og ingen endring i API-et utover vedtak 1.
- Ingen tilbakestilling (4.3), linje om ikke-kjørte endringer (4.6), sjekk av gammel `rbe.db` med CHECK-begrensningene (4.6) eller nye avhengigheter.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Visning | Seedet A | Tre tabeller i rekkefølgen over, sortert som API-et gir dem | Henting feiler: feillinje med «Prøv igjen» |
| Lagre MPS | «Endre» på byggenr. 2, uke 14, Enter | `PUT` med hele raden, «✓ Lagret.», visning med `u14`, fokus på «Endre» | – |
| Lagre åpen ordre | Ordre med `note` «Bekreftet», antall endret | `PUT` med `note` «Bekreftet» | – |
| Lagre lager | GIR-220 til 0 | `PATCH {on_hand: 0}`, «✓ Lagret.» | – |
| Ny MPS-linje | «+ Legg til byggenummer», uke og antall, Enter | `POST` med `hull_no` høyeste + 1 og varen fra vedtak 1 | – |
| Ny åpen ordre | «+ Legg til åpen ordre», vare, uke og antall | `POST` med `note` `""` | – |
| Avbryt | Endret verdi, Esc, eller «Avbryt» | Ingen kall, opprinnelig verdi, fokus på «Endre» | – |
| Én rad | En rad i redigering | Andre «Endre», «Slett» og «+ Legg til …» er `disabled` | – |
| Feltfeil | Lager −1 | «Lagerbeholdningen kan ikke være negativ.» under feltet, rød kant, `aria-invalid`, `aria-describedby`, fokus til feltet | Raden i redigering med −1, ingenting lagret |
| Flere feil | Uke 0 og antall 0 | To meldinger, fokus til uke | Som over |
| Ikke heltall | «1,5», «abc» eller tomt felt | Sendt som tekst, «Må være et heltall.» under feltet | Som over |
| Duplikat | Ny linje med byggenr. 2 | «Byggenr. 2 finnes allerede.» under byggenummer | Som over |
| Feil uten felt | 404, 500 eller nettverk ved lagring | Feillinje i raden, fokus til første felt | Verdiene beholdes |
| Slett | «Slett», så «Nei» eller «Ja» | «Nei»: fokus til «Slett». «Ja»: `DELETE`, raden borte, «✓ Slettet.», fokus til «+ Legg til …» | Feil: feillinje i raden |
| Tom tabell | Ingen MPS-linjer, ingen åpne ordre | «Ingen byggenummer i planen. MRP gir da ingen behov.» og «Ingen åpne ordre.», med «+ Legg til …» | – |
| Liste i `detail` | Gyldige og ugyldige elementer | `errors` har bare de gyldige, `detail` er meldingene | Tekst i `detail`: uendret, `errors` `[]` |

</frozen-after-approval>

## Code Map

- `frontend/src/api/client.ts` -- `detailOf` og `ApiError`. `client.test.ts` har testen «liste-detail (422) kommer tilbake som JSON-tekst», som erstattes.
- `frontend/src/mrp/proposals.ts` -- `errorText` viser `detail` ved 422 fra kjøringen, og får nå meldingene i stedet for JSON.
- `frontend/src/mrp/RunPanel.tsx`, `useLatestRun.ts` -- toppen med «Kjør MRP», som siden eier.
- `frontend/src/api/mrp.contract.test.ts`, `testdata/mrp-run-keys.json` -- mønsteret for kontrakten.
- `frontend/src/App.tsx` -- ruten `plan` bytter `PlaceholderPage` med siden.
- `backend/tests/api/test_validation.py:138` -- sjekker formen i dag, og får sjekken mot kontraktfila.
- `backend/src/rbe/api/items.py`, `validation.py:100` -- `ItemOut` og `level_zero_items`, etter vedtak 1.

## Tasks & Acceptance

**Execution:**
- [x] `testdata/validation-error-shape.json`, `backend/tests/api/test_validation.py`, `frontend/src/api/client.ts`, `client.test.ts`, `validation.contract.test.ts` -- kontrakten og lesingen av 422-lista -- FR-8.
- [x] `backend/src/rbe/api/items.py`, `backend/tests/api/test_on_hand.py` -- `level_zero` i `GET /api/items`, etter vedtak 1 -- FR-5.
- [x] `frontend/src/api/plan.ts` -- typer og kall for `mps-lines`, `scheduled-receipts` og `items` -- FR-5, FR-6, FR-7.
- [x] `frontend/src/pages/PlanPage.tsx`, `PlanPage.css`, `frontend/src/plan/` (raden og redigeringstilstanden), `App.tsx` -- siden -- FR-5–FR-8, UX-DR14, UX-DR15, UX-DR17.
- [x] `frontend/src/pages/PlanPage.test.tsx` -- radene i matrisen med stubbet `fetch`, også at `PUT` for åpne ordre har `note` -- FR-5–FR-8.
- [x] `docs/testplan.md` -- ny seksjon «MPS og lager (`/plan`), scenario B og C»: byggenr. 2 til uke 14 og kjøring gir B (UJ-1, steg 2–3), GIR-220 til 0 og kjøring gir C, og −1 gir «Lagerbeholdningen kan ikke være negativ.» (UJ-2, steg 3 og 5), med tastatur og fokus.
- [x] `ARCHITECTURE-SPINE.md` (AD-7: kontraktfila), `deferred-work.md` (lukk de to punktene for 4.2 fra 4.1), og `EXPERIENCE.md` (vedtak 3).
- [ ] `docs/media/YYYY-MM-DD-mps-og-lager.png`  *(utsatt av Thobias 2026-12-04, tas sammen med skjermbildet i 4.3)* -- skjermbilde av `/plan` fra ekte nettleser i full skjerm når siden virker, beskåret og komprimert.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Biome, Ruff, rutetest) står i `epics.md` under «Felles for alle stories».

## Implementation Notes

- **Kontrakten:** `testdata/validation-error-shape.json` har eksempelet fra et ekte `PUT` av byggenr. 2 med uke 17. Backendtesten sammenligner hele `detail` med eksempelet, så teksten «Uke må være mellom 1 og 16.» er også låst.
- **Tallfelt:** `intInput` fjerner mellomrom rundt verdien før sjekken, så « 14 » sendes som 14. Utfallet i backend er det samme (triage nr. 24).
- **Vaktprøve:** uten sperren i `cancel` i `EditRow.tsx` feiler testen «mens raden lagrer».
- **Hele suiten etter rettingen:** 199 frontendtester og 886 backendtester består med 0 skipped. `npm run build`, Biome og Ruff er rene.
- **Manuell sjekk (2026-12-04)** med ny databasefil og backend og frontend startet av Claude (tiltak 18): innlogging 200, `level_zero` bare på RBE-000, og uke 17 ga 422 i formen fra kontraktfila. Thobias gjennomførte alle 14 stegene under «MPS og lager» i testplanen med resultat OK.
- **Skjermbildet** er utsatt av Thobias og tas sammen med skjermbildet av tilbakestillingsdialogen i 4.3.

## Spec Change Log

## Review Triage Log

**Kodegjennomgang (2026-12-04, fire lag: Blind Hunter (BH), Edge Case Hunter (EC), Verification Gap (VG) og Acceptance Auditor (AA)).** Diff `5bc9567..1ab1a6a`. Ingen funn krevde endring i specen eller et valg fra Thobias.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | BH, EC | «Avbryt» og Esc virker mens lagringen pågår. Åpnes en annen rad før svaret, lukker `finish` den nye raden uten å si fra | middels | patch: avbryt gjør ingenting mens raden lagrer |
| 2 | VG, BH | Ingen test for en 422-feil med `loc` som ikke er et felt i raden (for eksempel `item` på MPS). Uten `rest` ville feilen ikke vises noe sted | middels | patch: test i `PlanPage.test.tsx` |
| 3 | VG, BH | Ingen test for at henting som feiler etter en vellykket lagring, ikke blir en feil i raden (det ville gi ny `POST`) | middels | patch: test |
| 4 | BH, EC | `focusId` blir hengende når elementet ikke finnes (henting feilet etter `POST`), og tar fokus senere | lav | patch: nullstilles etter hvert forsøk |
| 5 | EC | Feillinja øverst blir stående etter at en senere henting lykkes | lav | patch: nullstilles ved vellykket henting |
| 6 | EC | Feilraden ved sletting har ingen `key` i lista fra `map` | lav | patch |
| 7 | BH | Feillinja i raden leses ikke opp når fokus allerede står i feltet. Feilen ved sletting har `role="alert"`, feillinja i raden ikke | lav | patch: `role="alert"` på feillinja i raden |
| 8 | BH, EC | Esc avbryter slettingen bare fra «Nei», ikke fra «Ja» | lav | patch |
| 9 | EC, AA | Steg 6 i testplanen har «−1» med typografisk minus (U+2212), som gir «Må være et heltall.» | lav | patch: bindestrek i testplanen |
| 10 | AA | Varenavnene lenker ikke til `/mrp/:vare`, som `epic-4-context.md` sier | lav | patch: lenke med `itemPath` i visningsradene |
| 11 | VG | 401 og 403 i `saveErrors` har ingen test | lav | patch: `fields.test.ts` |
| 12 | AA, BH | Testene mangler «abc», «Avbryt» på en rad som finnes, verdier og fokus ved nettverksfeil, ny bekreftelse som starter tiden på nytt og dobbel Enter | lav | patch: testene lagt til |
| 13 | BH, EC | Backendtesten krever at `keys` står sortert i kontraktfila | lav | patch: `sorted` på begge sider |
| 14 | BH | Kommentaren til `writes()` i testen stemmer ikke, og `map` gjør ingenting | lav | patch |
| 15 | BH, EC | Ingen eller flere varer med `level_zero` | false | Ingen rute i v1 lager varer eller BOM-linjer, og fasiten har bare RBE-000 på nivå 0 |
| 16 | EC | Tom vareliste ved ny åpen ordre | false | Samme grunn som nr. 15 |
| 17 | BH, EC, AA | `intInput` gjør tall med 22 eller flere sifre om til eksponentform | lav | Avvist: opp til 1e21 gir backend «Tallet er for stort.», og over det gir også tekst «Må være et heltall.», så rettingen endrer ikke meldingen |
| 18 | BH | Innloggingen mistet testen for liste i `detail` | false | `LoginPage` leser bare status 401 og bruker aldri `detail`. Lesingen av lista er testet i `client.test.ts` |
| 19 | BH | Elementer med feil form hoppes over uten å si fra | false | Står i specen. Kontrakttestene i begge ender vokter formen |
| 20 | EC | Dobbelt trykk på «Ja» gir to `DELETE` | lav | Avvist: den andre 404-en blir ryddet bort av `finish`, og vakten ville bety ny tilstand |
| 21 | EC, AA | «Prøv igjen» mens en rad redigeres, og raden er borte etter hentingen | lav | Avvist: krever at en annen klient sletter raden, og appen har én bruker |
| 22 | BH | `_out` slår opp i en liste, ikke en `set` | lav | Avvist: elleve varer, én på nivå 0 |
| 23 | EC | Feil på `item` i MPS havner i feillinja, ikke under et felt | false | Står slik i specen: feil uten felt i raden står i feillinja |
| 24 | AA | `intInput` fjerner mellomrom før sjekken | false | Mellomrom rundt et heltall gir samme utfall i backend som uten mellomrom |
| 25 | AA | Overskriften har «RBE-000 Testfartøy», skissen «Testfartøy RBE-000» | lav | Avvist: følger samme stil som varene ellers på siden |
| 26 | AA | Skjermbildet `docs/media/…-mps-og-lager.png` mangler | false | Ikke en feil i koden. Står som oppgave og tas før dokumentasjonscommiten |
| 27 | BH | Ingen test for sletting av en MPS-linje | lav | Avvist: samme kode som slettingen av åpne ordre, som er testet |

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
- `cd frontend && npm test && npm run build && npx biome check` -- expected: alle består, 0 funn

**Manual checks:**
- Stegene i den nye seksjonen i testplanen, i nettleser gjennom Vite-proxyen, med ny databasefil.
