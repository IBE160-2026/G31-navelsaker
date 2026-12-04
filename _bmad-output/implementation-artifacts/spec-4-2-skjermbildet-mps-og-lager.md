---
title: 'Story 4.2: Skjermbildet MPS og lager'
type: 'feature'
created: '2026-12-04'
status: 'ready-for-dev'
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
- [ ] `testdata/validation-error-shape.json`, `backend/tests/api/test_validation.py`, `frontend/src/api/client.ts`, `client.test.ts`, `validation.contract.test.ts` -- kontrakten og lesingen av 422-lista -- FR-8.
- [ ] `backend/src/rbe/api/items.py`, `backend/tests/api/test_on_hand.py` -- `level_zero` i `GET /api/items`, etter vedtak 1 -- FR-5.
- [ ] `frontend/src/api/plan.ts` -- typer og kall for `mps-lines`, `scheduled-receipts` og `items` -- FR-5, FR-6, FR-7.
- [ ] `frontend/src/pages/PlanPage.tsx`, `PlanPage.css`, `frontend/src/plan/` (raden og redigeringstilstanden), `App.tsx` -- siden -- FR-5–FR-8, UX-DR14, UX-DR15, UX-DR17.
- [ ] `frontend/src/pages/PlanPage.test.tsx` -- radene i matrisen med stubbet `fetch`, også at `PUT` for åpne ordre har `note` -- FR-5–FR-8.
- [ ] `docs/testplan.md` -- ny seksjon «MPS og lager (`/plan`), scenario B og C»: byggenr. 2 til uke 14 og kjøring gir B (UJ-1, steg 2–3), GIR-220 til 0 og kjøring gir C, og −1 gir «Lagerbeholdningen kan ikke være negativ.» (UJ-2, steg 3 og 5), med tastatur og fokus.
- [ ] `ARCHITECTURE-SPINE.md` (AD-7: kontraktfila), `deferred-work.md` (lukk de to punktene for 4.2 fra 4.1), og `EXPERIENCE.md` (vedtak 3).
- [ ] `docs/media/YYYY-MM-DD-mps-og-lager.png` -- skjermbilde av `/plan` fra ekte nettleser i full skjerm når siden virker, beskåret og komprimert.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Biome, Ruff, rutetest) står i `epics.md` under «Felles for alle stories».

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
- `cd frontend && npm test && npm run build && npx biome check` -- expected: alle består, 0 funn

**Manual checks:**
- Stegene i den nye seksjonen i testplanen, i nettleser gjennom Vite-proxyen, med ny databasefil.
