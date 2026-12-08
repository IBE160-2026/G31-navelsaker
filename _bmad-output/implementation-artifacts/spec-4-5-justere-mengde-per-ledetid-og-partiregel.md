---
title: 'Story 4.5: Justere mengde per, ledetid og partiregel'
type: 'feature'
created: '2026-12-07'
status: 'in-review'
baseline_commit: '05b7d4d'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-4-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** BOM-treet på `/bom` kan bare vises. Planleggeren kan ikke endre mengde per, ledetid eller partiregel (FR-18), så scenario E kan ikke gjenskapes gjennom appen, og det er ikke vist at E1 følger ledetiden og ikke MOT-210 (SM-C2).

**Approach:** Skriveendepunkter for BOM-linjer og varedata med validering i backend etter mønsteret fra 4.1 (lag 1, 404, lag 2, `{type, loc, msg}`). `GET /api/bom` får partiregel og kvantum, og treet får redigeringspanelet til høyre (UX-DR13), med feltfeil etter UX-DR15.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-18, FR-8, AD-7, UX-DR13, UX-DR15, SM-C2. Tiltak 13, 17 og 18 fra epic 3.
- **Validering (FR-8, AD-7):** i `rbe/api/validation.py`, med én funksjon per grense som 4.1: mengde per ≥ 1, ledetid ≥ 0, partiregel L4L eller FOQ, FOQ-kvantum ≥ 1, og `MAX_INTEGER` som øvre grense. Partiregelen sjekkes i lag 2, så meldingen er norsk (en `Literal` i lag 1 ville gitt «Ugyldig verdi.»). Alle feil kommer i én 422 i feltrekkefølge før noe skrives, og databasen er uendret, sjekket før og etter i testen.
- **`GET /api/bom`:** hver vare får `lot_rule` og `lot_quantity` (vedtak 2). `testdata/bom-keys.json`, `BomItemOut` og `BomItem` endres i samme commit (vedtak 5 i 4.4).
- **Panelet (UX-DR13, `edit-panel` i DESIGN.md):** ca. 320 px til høyre for treet. Tittel med varenummer og navn, «Valgt under {forelder} {navn}», fieldset «Denne BOM-linjen» med «Mengde per {forelder}» og fieldset «Varedata» med «Ledetid (uker)», «Partiregel» (nedtrekk «FOQ (fast kvantum)» og «L4L (nøyaktig behov)») og «Kvantum» bare ved FOQ. «Lagre» og «Avbryt» nederst, og lenken «Vis MRP-tabell» til `/mrp/:vare` med `itemPath`. Fokus til første felt ved åpning. Esc og «Avbryt» lukker uten kall, og fokus går tilbake til noden. Enter i et felt lagrer.
- **Feltfeil (UX-DR15):** som på `/plan`: meldingen under feltet `loc` peker på, rød kant, `aria-invalid` og `aria-describedby`, fokus til første felt med feil, og verdiene beholdes. Tallfelt som ikke er heltall, sendes som teksten selv (`IntInput`), så backend avgjør.
- **Ingen beregning i frontend (AD-7):** LLC og nivåer kommer fortsatt fra `GET /api/bom`.
- **Tiltak 18:** Claude sletter `backend/data/rbe.db` og starter backend og frontend før Thobias gjennomfører stegene i testplanen, og sjekker etterpå at ingen prosess står igjen på port 8000 eller 5173.
- **Tiltak 13:** les både beskrivelsen og kommentarene i PR-en før det sies noe om status eller observasjoner.

- **Vedtak 1 (Thobias, 2026-12-07):** ett kall og én transaksjon per lagring. `PATCH /api/bom-lines/{parent}/{child}` tar `qty_per` og varedataene for barnet, og validerer alt før noe skrives. Rotnoden har ingen BOM-linje og lagres med `PATCH /api/items/{id}`. Begge rutene bruker de samme sjekkene for varedata. Svaret fra `PATCH /api/bom-lines` er `{"line": BomLineOut, "item": BomItemOut}`.
- **Vedtak 2 (Thobias, 2026-12-07):** flate felt `lot_rule` (`"L4L"` eller `"FOQ"`) og `lot_quantity` (heltall eller `null`), som kolonnene i databasen.
- **Vedtak 3 (Thobias, 2026-12-07):** L4L med et kvantum som ikke er `null`, avvises med 422 ved kvantumet: «Kvantum brukes bare ved FOQ.»
- **Vedtak 4 (Thobias, 2026-12-07):** alle felt i kroppene er valgfrie, men minst ett må være med. `lot_quantity` sendes bare sammen med `lot_rule`. `PATCH /api/items/{id}` med bare `on_hand` virker som før, så `/plan` er uendret.
- **Vedtak 5 (Thobias, 2026-12-07):** `testdata/items-keys.json` låser nøklene i `ItemOut`, sjekket mot et ekte svar i backend og mot typen `Item` i frontend. `ItemOut` får `lead_time_weeks`, `lot_rule` og `lot_quantity`.
- **Vedtak 6 (Thobias, 2026-12-07):** etter «Lagre» blir panelet stående med de lagrede verdiene og grønn «✓ Lagret.» (5 sekunder, `aria-live="polite"`), treet hentes på nytt, og fokus blir på «Lagre».
- **Vedtak 7 (Thobias, 2026-12-07):** piltastene flytter bare valget. Klikk eller Enter på en annen node bytter panelet til den noden, og ulagrede endringer forkastes uten spørsmål.
- **Vedtak 8 (Thobias, 2026-12-07):** for rotnoden viser panelet bare «Varedata», uten «Valgt under …» og «Denne BOM-linjen». «gjelder alle N steder varen brukes» (N med siffer) vises bare når N ≥ 2.
- **Vedtak 9 (Thobias, 2026-12-07):** skjermbildene `bom-tre` (4.5), `mps-og-lager` (4.2) og `tilbakestill-dialog` (4.3) utsettes igjen.

**Never:**
- Ingen nye varer eller BOM-linjer, og ingen endring av `source`, navn eller enhet.
- Ikke linjen om ikke-kjørte endringer eller `input_revision` (4.6).
- Ingen endring i `testdata/testfartoy-v1/`, ingen skjemaendring og ingen nye avhengigheter.
- Ikke skjermbildene `bom-tre`, `mps-og-lager` og `tilbakestill-dialog` (vedtak 9).
- 500 ved ugyldig BOM i `GET /api/bom` (utsatt fra 4.4) tas ikke opp: 4.5 endrer bare mengde per på linjer som finnes, så sykler og nye linjer kan fortsatt ikke oppstå.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Scenario E | Seedet A, `PATCH /api/bom-lines/SKR-100/SEK-110` med `qty_per` 5, så `POST /api/mrp-runs` | 200, og kjøringen er lik scenario E i `expected.json` (varer og meldinger) | – |
| SM-C2 | Seedet A, `PATCH /api/items/GIR-220` med `lead_time_weeks` 17, så kjøring | E1 for GIR-220 med ledetid 17 og horisont 16, i tillegg til E1 for MOT-210 | – |
| Ledetid 0 | `lead_time_weeks` 0 på GIR-220, så kjøring | 200. GIR-220 har frigivelse i samme uke som mottak (`planned_order_releases` = `planned_order_receipts`) | – |
| FOQ til L4L | PLT-900 med `lot_rule` L4L og `lot_quantity` `null` | 200. Kvantumet er `NULL` i databasen og `null` i `GET /api/bom` | – |
| L4L til FOQ | GIR-220 med `lot_rule` FOQ uten kvantum, med 0, og med 10 | 422 «Kvantum må fylles ut ved FOQ.», 422 «Kvantum må være minst 1.», og 200 | – |
| Ugyldige verdier | `qty_per` 0, `lead_time_weeks` −1, `lot_rule` «EOQ», `lot_quantity` over `MAX_INTEGER` | 422 ved feltet: «Mengde per må være minst 1.», «Ledetid kan ikke være negativ.», «Partiregel må være L4L eller FOQ.», «Tallet er for stort.» | Databasen uendret |
| Feil type | `2.5`, `"3"` eller `true` i et tallfelt | 422 «Må være et heltall.» (lag 1) | Databasen uendret |
| Flere feil | `qty_per` 0 og `lead_time_weeks` −1 i ett kall | Begge i én 422, i feltrekkefølge | Ingenting lagres |
| Tom kropp | `{}` | 422 «Minst ett felt må være med.» | – |
| Finnes ikke | Ukjent vare eller BOM-linje (for eksempel SEK-110 → SKR-100) | 404 «Fant ikke varen X.» eller «Fant ikke BOM-linjen SEK-110 → SKR-100.» | – |
| Uten innlogging, annen side | Ingen cookie, eller `Origin` fra en annen side | 401, og 403 fra `RejectCrossSiteWrites` | – |
| Åpne panelet | Klikk eller Enter på PLT-900 under SEK-110 | Panelet viser «Valgt under SEK-110 Skrogseksjon (blokk)», mengde per 6, ledetid 3, FOQ, kvantum 25, «gjelder alle 3 steder varen brukes» og «Vis MRP-tabell». Fokus i «Mengde per SEK-110» | – |
| Bytte regel | FOQ til L4L i panelet, så tilbake | Kvantum skjules, og vises igjen tomt | – |
| Lagre | Gyldige endringer | Ett kall, «✓ Lagret.», og treet viser ny mengde per og ledetid | – |
| Feil fra backend | 422 på `lead_time_weeks` | Meldingen under ledetid, rød kant, `aria-invalid`, fokus dit, verdiene beholdt | – |
| Serverfeil | 500 eller nettverk på lagring | Feillinje i panelet, verdiene beholdt | 401 til `AuthProvider` |
| Avbryte | Esc eller «Avbryt» | Panelet lukkes uten kall, fokus tilbake til noden | – |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/api/validation.py` -- `FieldErrors`, `_check_at_least`, `MAX_INTEGER` og `not_found`.
- `backend/src/rbe/api/items.py` -- `PATCH /api/items/{id}` og `ItemOut`, som utvides.
- `backend/src/rbe/api/bom.py`, `main.py` -- `BomItemOut`, og lista over rutere med `require_user`.
- `backend/src/rbe/db/models.py` -- `ItemRow.lot_rule`, `lot_quantity` og `BomLineRow`.
- `backend/tests/api/support.py`, `test_on_hand.py`, `test_bom.py` -- klienten, scenario C-mønsteret mot `expected.json`, og kontraktsjekken.
- `testdata/bom-keys.json` -- utvides med partiregel og kvantum.
- `frontend/src/api/bom.ts`, `plan.ts`, `client.ts` -- typene, `IntInput` og `ApiError.errors`.
- `frontend/src/bom/BomTree.tsx`, `tree.ts`, `pages/BomPage.tsx`, `BomPage.css` -- treet og siden, der panelet kommer til høyre.
- `frontend/src/pages/PlanPage.tsx` -- feltfeil, «✓ Lagret.» og fokus til første feil.
- `frontend/src/mrp/` -- `itemPath`.

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/api/validation.py` -- grensene for mengde per, ledetid, partiregel og kvantum -- FR-8, AD-7.
- [x] `backend/src/rbe/api/bom_lines.py` (ny), `items.py`, `main.py` -- skriveendepunktene etter vedtak 1–4 -- FR-18.
- [x] `backend/src/rbe/api/bom.py`, `testdata/bom-keys.json`, `frontend/src/api/bom.ts` -- partiregel og kvantum i samme commit -- FR-4, FR-18.
- [x] `testdata/items-keys.json`, `backend/tests/api/test_on_hand.py`, `frontend/src/api/items.contract.test.ts` -- vedtak 5.
- [x] `backend/tests/api/test_bom_edit.py` -- radene for backend, med databasen sjekket før og etter hver 422, scenario E mot `expected.json` og SM-C2 med E1 for GIR-220 -- FR-18, FR-8, SM-C2.
- [x] `frontend/src/bom/EditPanel.tsx` (ny), `BomTree.tsx`, `BomPage.tsx`, `BomPage.css`, `frontend/src/api/bom.ts` -- panelet og kallet -- FR-18, UX-DR13, UX-DR15.
- [x] `frontend/src/pages/BomPage.test.tsx` (ikke en egen `EditPanel.test.tsx`, se Implementation Notes) -- radene for frontend med stubbet `fetch` -- UX-DR13, UX-DR15.
- [x] `docs/testplan.md` -- under «BOM-tre»: scenario E gjennom panelet og «Kjør MRP» på `/forslag`, GIR-220 med ledetid 17 gir E1 for GIR-220, feltfeil, FOQ og L4L, og panelet med tastatur og skjermleser.
- [x] `ARCHITECTURE-SPINE.md` -- AD-7: de nye rutene og feltene.
- [x] `deferred-work.md` -- punktet om kontraktfil for `/api/items` (vedtak 5) og punktet om at mengde per må valideres i 4.5 oppdateres.

**Acceptance Criteria:** matrisen over. Felles krav (tester, Biome, Ruff, rutetest) står i `epics.md` under «Felles for alle stories».

## Implementation Notes

- **Valgfrie felt:** `omitted()` i `validation.py` gir `Field(default=None)`. Standardverdien valideres ikke, så et utelatt felt blir `None`, mens `null` i et tallfelt fortsatt gir «Må være et heltall.». Hvilke felt som ble sendt, leses fra `model_fields_set`.
- **Utenfor specen:** klikk på foldepila folder bare og åpner ikke panelet, fordi folding ikke er å velge en vare for redigering. Panelets tester ligger i `BomPage.test.tsx`, fordi de går gjennom treet slik brukeren gjør. Stegene i testplanen står i en egen seksjon etter «BOM-tre», så resultatene fra 4.4 står for seg.
- **Panelet sender alltid alle varedataene,** og `lot_quantity` er `null` ved L4L og ved FOQ med tomt felt, så backend gir «Kvantum må fylles ut ved FOQ.» i stedet for «Må være et heltall.».
- **Vaktprøver:** uten `key` på panelet feiler testen for vedtak 7. Uten tømming av kvantum ved L4L feiler testen for å bytte regel. Med `onSaved` etter sjekken av `mounted` feiler testen for bytte under lagring. Uten fallback til nærmeste synlige forfar feiler fokustesten (testen fokuserer «Avbryt» først, fordi `fireEvent.click` ikke flytter fokus i jsdom).
- **Én ustabil kjøring:** «Lagre sender linjen …» feilet én gang rett etter en endring i testfila, og besto deretter i 20 kjøringer på rad. Sannsynligvis tidsgrensen på 1 sekund i `findByText` mens maskinen var opptatt.
- **Manuell sjekk (2026-12-07)** med ny databasefil og backend og frontend startet av Claude (tiltak 18): gjennom Vite-proxyen ga innlogging 200, `GET /api/bom` 11 varer og 12 linjer med partiregel og kvantum, og mengde per 0 ga 422 «Mengde per må være minst 1.». Thobias gjennomførte steg 6 under «BOM-tre» og de 9 stegene under «Redigeringspanel» med resultat OK. Ingen prosess sto igjen på port 8000 eller 5173 etterpå (Vite måtte stoppes for seg).
- **Thobias sin gjennomgang (PR #30):** observasjonen førte ikke til endringer i koden.
- **Hele suiten etter rettingen:** 967 backendtester og 254 frontendtester består med 0 skipped. `npm run build`, Biome og Ruff er rene.

## Spec Change Log

- 2026-12-08, etter flettingen, tiltak 19 fra retrospektiven av epic 4 ([spec-tiltak-epic-4-19-20-grenser-og-kontrakter.md](spec-tiltak-epic-4-19-20-grenser-og-kontrakter.md)). Den låste delen over er ikke endret, men to ting gjelder ikke lenger:
  - Panelet sender bare feltene som er endret siden det åpnet eller siste lagring, ikke alle varedataene (vedtak 1 der). Uten endringer sendes ikke noe kall (vedtak 2 der). Grunnen er R3: et panel som var åpnet fra et gammelt tre, kunne skrive varedata som nettopp var lagret, tilbake.
  - Raden «Bytte regel» i matrisen («vises igjen tomt»): kvantumet blir nå stående når regelen byttes til L4L og tilbake til FOQ før lagring (19e, R7).

## Review Triage Log

**Kodegjennomgang (2026-12-07, fire lag: Blind Hunter (BH), Edge Case Hunter (EC), Verification Gap (VG) og Acceptance Auditor (AA)).** Diff `7700ca7..e75b3fd`. AA fant ingen brudd på intensjonen eller Never-lista. Ingen funn krever et valg fra Thobias eller endring i specen. Thobias valgte å rette alle 13 som var vurdert som patch.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | VG | Ingen test for at ny henting av treet feiler etter en vellykket lagring (feillinjen over treet) | lav | patch, rettet i `f7e7766` |
| 2 | VG, BH | Ingen test for at «Lagre», «Avbryt» og Esc er sperret mens panelet lagrer | lav | patch, rettet i `f7e7766` |
| 3 | EC | Åpnes en annen node mens lagringen pågår, avmonteres panelet før svaret, og `onSaved` kalles ikke. Treet viser da gamle verdier, selv om databasen er endret | middels | patch, rettet i `f7e7766`: hent treet på nytt også når panelet er lukket |
| 4 | EC, BH | Folder brukeren inn en forfar til den åpne noden og trykker Esc, er noden skjult, og fokus havner på `body` | middels | patch, rettet i `f7e7766`: fokus til nærmeste synlige forfar |
| 5 | EC | Klikk på foldepila gjør forfaren valgt mens panelet står åpent for en annen node | false | Samme tilstand som piltastene gir etter vedtak 7: valget flytter seg, panelet blir stående |
| 6 | EC | To raske lagringer gir to hentinger av treet, og et eldre svar kan komme sist | lav | Avvist: «Lagre» er sperret til svaret kommer, så hentingene starter etter hverandre. En vakt med sekvensnummer gir mer kode for et tilfelle som knapt kan oppstå lokalt |
| 7 | EC | Åpnes samme node på nytt, beholdes ulagrede verdier | false | Vedtak 7 gjelder en annen node. Ingen data går tapt, og verdiene er de lagrede etter en lagring |
| 8 | BH, AA | Etter «Lagre» viser panelet teksten slik den ble skrevet («05»), ikke det som ble lagret (vedtak 6) | lav | patch, rettet i `f7e7766`: verdiene settes fra svaret |
| 9 | BH | «Lagre» sender alle varedataene, også når bare mengde per er endret, og kan skrive over en endring fra en annen fane | lav | Avvist: én planlegger i v1, og verdiene er de panelet viser. Å sende bare endrede felt gir mer logikk |
| 10 | BH | `initialValues` gjør en ukjent partiregel om til L4L | false | `ck_items_lot_sizing` tillater bare L4L og FOQ |
| 11 | BH | Backend testes ikke med kroppen frontend sender: `{"lot_rule": "FOQ", "lot_quantity": null}`, og L4L med `null` på `/api/items` | lav | patch, rettet i `f7e7766` |
| 12 | BH | Ingen test for at utelatte felt står urørt på `PATCH /api/items` (vedtak 4) | lav | patch, rettet i `f7e7766` |
| 13 | BH | Største kvantum (2 147 483 647) er ikke testet som godtatt | lav | patch, rettet i `f7e7766` |
| 14 | BH | Steg 8 i testplanen viser til SM-C2-testen for fem meldinger, men testen sjekker bare E1 | lav | patch, rettet i `f7e7766`: testen sjekker hele meldingssettet |
| 15 | BH | Oppsettet har ikke brytepunkt for smale vinduer eller `sticky` panel | false | EXPERIENCE.md har samme layout fra 1024 px, og `minmax(0, 820px)` krymper treet. Treet har 13 noder og får plass i høyden |
| 16 | BH | Ingen synlig «Lagrer …», og «✓ Lagret.» står mens brukeren endrer igjen | lav | Avvist: samme mønster som på `/plan`, og meldingen forsvinner etter 5 sekunder |
| 17 | BH | `omitted()` ligger i `items.py`, men hører til valideringen | lav | patch, rettet i `f7e7766`: flyttes til `validation.py`. OpenAPI-delen er false, fordi `/docs` er skrudd av (AD-8) |
| 18 | BH | Nye kommentarlinjer er lengre enn 100 tegn (`plan.ts`, `bom.testdata.ts`, `BomPage.css`) | lav | patch, rettet i `f7e7766` |
| 19 | AA | `deferred-work.md` er ikke oppdatert (siste oppgave) | lav | patch, rettet i dokumentasjonscommiten |
| 20 | AA | Panelets tester ligger i `BomPage.test.tsx`, ikke i `EditPanel.test.tsx` | lav | Avvist: testene går gjennom siden med treet, slik brukeren gjør. Ført i Implementation Notes |
| 21 | AA | Ingen test for 401 på lagring fra panelet | lav | patch, rettet i `f7e7766` |
| 22 | AA | Stegene i testplanen står i en egen seksjon, ikke under «BOM-tre» | lav | Avvist: innholdet er det oppgaven ber om, og en egen seksjon holder resultatene fra 4.4 adskilt |
| 23 | AA | Raden «annen side» er testet med `Sec-Fetch-Site`, ikke `Origin` | false | `RejectCrossSiteWrites` leser bare `Sec-Fetch-Site` (AD-8). Ordet `Origin` i matrisen er unøyaktig, og testen dekker vernet slik det er |

## Verification

**Commands:**
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped
- `cd backend && uv run python -m ruff check && uv run python -m ruff format --check` -- expected: 0 funn
- `cd frontend && npm test && npm run build && npx biome check` -- expected: alle består, 0 funn

**Manual checks:**
- Stegene i testplanen under «BOM-tre», i nettleser gjennom Vite-proxyen, med ny databasefil og servere startet av Claude.
- Ingen prosess på port 8000 eller 5173 etter at serverne er stoppet.
