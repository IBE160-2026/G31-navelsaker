# Epic 4 Context: Endre inndata og tilbakestille

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Epicen gjør appen til et verktøy for å prøve planer. Planleggeren ser BOM-treet, endrer MPS, åpne ordre, lagerbeholdning, mengde per, ledetid og partiregel med validering i backend, ser hvor mange endringer som ikke er tatt med i MRP ennå, og kan tilbakestille alt til testdataene. Det er første gang API-et skriver inndata, så valideringen (FR-8) og «én transaksjon eller ingenting» (NFR-5) er kjernen i epicen. Scenario B, C og E skal kunne gjenskapes gjennom API-et og skjermbildene, og testplanen utvides med UJ-1 og UJ-2. Epicen er grunnlaget for endringsmarkeringen i epic 5.

## Stories

- Story 4.1: API for MPS, åpne ordre og lagerbeholdning med validering
- Story 4.2: Skjermbildet MPS og lager
- Story 4.3: Tilbakestill til testdata
- Story 4.4: BOM-tre
- Story 4.5: Justere mengde per, ledetid og partiregel
- Story 4.6: Linje om ikke-kjørte endringer

## Requirements & Constraints

- **Redigere (FR-5, FR-6, FR-7):** legge til, endre (uke, antall) og slette MPS-linjer og åpne ordre, og endre lagerbeholdning per vare. Hver gyldig endring vises ved neste lesing.
- **Justere BOM og varedata (FR-18):** mengde per på eksisterende BOM-linjer, ledetid og partiregel (L4L, eller FOQ med kvantum) på eksisterende varer. Ingen nye varer eller BOM-linjer. Bytte fra FOQ til L4L fjerner kvantumet. Ledetid 0 er gyldig.
- **Validering (FR-8):** uke i horisonten (1 til lagret horisont), antall ≥ 1, lager ≥ 0, MPS bare for nivå 0-varen, byggenummer ≥ 1 og unikt i hovedplanen, mengde per ≥ 1, ledetid ≥ 0, FOQ-kvantum ≥ 1, alle som heltall (desimaltall og tekst avvises). Ugyldig verdi gir 422 med norsk melding ved feltet, og databasen er uendret, sjekket før og etter i testen. Grensene uke 1 og siste uke godtas, uke 0 og uka etter avvises.
- **Tilbakestilling (FR-3):** erstatter alle inndata med scenario A og sletter alle kjøringer, etter bekreftelse. En kjøring rett etterpå gir scenario A i `expected.json`.
- **BOM-tre (FR-4):** alle nivåer og alle 12 BOM-linjer, PLT-900 under hver av SEK-110, STY-310 og DEK-300. Hver node viser varenummer, navn, mengde per, type, ledetid og LLC.
- **Scenarioer via API-et:** byggenr. 2 til uke 14 gir scenario B, lager for GIR-220 til 0 gir C, mengde per SKR-100 → SEK-110 til 5 gir E. Tom hovedplan gir ingen forslag og ingen meldinger, uten feil. Ledetid 17 på GIR-220 gir E1 for GIR-220, så E1 ikke er knyttet til MOT-210 (SM-C2).
- **Robusthet (NFR-5):** ugyldig input og tilbakestilling midt i bruk gir ikke krasj eller inkonsistente data. En tilbakestilling som feiler halvveis, etterlater databasen uendret.
- **Tilgjengelighet (NFR-6)** og testplan (SM-2): hver story med skjermbilde legger stegene sine i `docs/testplan.md` (scenario B, C, E, UJ-1 og UJ-2), og stegene gjennomføres før PR-en flettes.
- **4.6 er den eneste storyen i v1 som kan kuttes.** Kuttes den, føres avviket tilbake i EXPERIENCE.md.
- **Åpne tiltak og utsatte punkter som gjelder epicen:**
  - Spec 4.1: CHECK-begrensninger i tabellene (`lot_rule`, FOQ-kvantum, `source`, ikke-negative tall), fordi reglene i dag bare finnes i fasitparseren (tiltak 6 fra epic 1, in-progress).
  - Spec 4.1: avgjør om API-et skal avvise en kjøpt vare med BOM-linjer under seg. Kjernen bruker R11 også på kjøpte foreldre, og det beholdes.
  - Spec 4.1: mengde per < 1 og negative mengder sjekkes bare av API-et. Kjernen avviser allerede uke utenfor horisonten, negativ ledetid, ukjent regel og FOQ uten kvantum.
  - Spec 4.4: skill sjekkene for BOM-en fra sjekkene for planleggingen, så BOM-treet kan vise LLC selv om MPS eller vareparametre er ugyldige (tiltak 12, open).
  - Spec 4.6: oppstarten bør oppdage en gammel databasefil uten den nye kolonnen og si tydelig at den må slettes.
  - Les både beskrivelse og kommentarer i en PR før det sies noe om status (tiltak 13). Skriv et vedtak først når Thobias har svart (tiltak 17). Start backend og frontend selv før Thobias gjennomfører stegene i testplanen (tiltak 18).

## Technical Decisions

- **Alle skrivinger går via backend (AD-7):** hver endring valideres og lagres i én transaksjon, eller avvises uten at noe lagres. Uke valideres mot `horizon_weeks` i planinnstillingene, ikke mot konstanten 16 (testes med horisont 12). Frontend kan validere tidlig, men backend er fasit. Frontend regner aldri MRP eller LLC. BOM-treet får LLC fra `rbe.mrp` via backend.
- **Feilformat:** FastAPIs 422 (`detail[].loc`, `detail[].msg`) med norske meldinger, for eksempel «Lagerbeholdningen kan ikke være negativ.», «Uke må være mellom 1 og 16.» og «Byggenr. 2 finnes allerede.» Backend lager bare valideringsmeldinger. Duplikat byggenummer avvises både ved ny linje og ved endring av en annen linje.
- **API:** REST under `/api`, ressurser i flertall med bindestrek: `/api/mps-lines` og `/api/scheduled-receipts` (liste, legge til, endre, slette), `on_hand` på `/api/items/{id}`, `GET /api/bom`. `POST /api/reset` er et bevisst endepunkt for en handling, ikke en ressurs. Alle ruter bak `require_user`, og rutetesten består uten nye unntak. JSON beholder `snake_case`.
- **Id-er:** varenummeret (for eksempel `MOT-210`) er nøkkel for varer, og (forelder, barn) for BOM-linjer. MPS-linjer og åpne ordre får heltalls-id fra databasen.
- **Transaksjoner:** `get_session` eier én transaksjon per forespørsel med `BEGIN IMMEDIATE`, så samtidige forespørsler venter på hverandre. Skrivende kall fra andre sider avvises med 403 av `RejectCrossSiteWrites`, så frontend må kalle `/api` gjennom Vite-proxyen med relative adresser.
- **Tilbakestilling (AD-5):** én transaksjon som sletter alle inndata og alle MRP-kjøringer, laster scenario A på nytt via `rbe.fixture` (eneste parser av fasitformatet) og beholder demobrukeren. Databasen er da lik `input.json`.
- **Revisjonsteller (AD-6, 4.6):** `input_revision` i `planning_settings` økes i samme transaksjon som hver lagret endring av inndata (MPS, åpne ordre, lager, BOM-linje, varedata), ikke ved avviste endringer. `mrp_run` får kolonnen `input_revision` med revisjonen kjøringen ble gjort på. Antall ikke-kjørte endringer er differansen mot siste kjøring, eller telleren selv uten kjøring. Tilbakestilling setter telleren til 0. Kjøringer endres aldri.
- **Skjemaendring:** `create_all` uten migrering legger ikke til kolonner i tabeller som finnes, så `backend/data/rbe.db` må slettes når `mrp_run` eller andre tabeller endres (4.6, og 4.1 hvis CHECK-begrensninger legges til).
- **Tester:** API-tester med `TestClient` og midlertidig SQLite-fil (`test_mps.py`, `test_scheduled_receipts.py`, `test_on_hand.py`, `test_validation.py`, `test_reset.py`, `test_bom.py`, `test_bom_edit.py`, `test_pending_changes.py`), FR-nummer og eventuelt scenario i testnavn eller test-id. Scenariotestene sammenligner med `expected.json` direkte. `uv run python -m pytest`, `ruff check`, `ruff format --check` og `npx biome check` gir 0 feil.
- **Konvensjoner:** engelske navn i kode etter fasitens feltnavn (`hull_no`, `qty_per`, `on_hand`, `lot_sizing`, `scheduled_receipt`), heltall overalt, norsk UI-tekst, `logging` i stedet for `print`.

## UX & Interaction Patterns

- **Sider:** `/plan` (MPS og lager) og `/bom` (BOM-tre), begge i menyen og som dør på startsiden. Varenavn lenker til `/mrp/:vare`.
- **`/plan`:** hovedplan, åpne ordre og lagerbeholdning som tre tabeller under hverandre, maks ca. 820 px, ingen faner. «Kjør MRP» øverst (samme mønster som i epic 3) og sekundærknappen «Tilbakestill til testdata …».
- **Radredigering:** «Endre» gjør én rad om gangen til felt med «Lagre» og «Avbryt». Enter lagrer, Esc avbryter, fokus tilbake til «Endre». «Slett» gir bekreftelse i raden («Slette byggenr. 2? Ja / Nei») med fokus på «Nei». «+ Legg til byggenummer» og «+ Legg til åpen ordre» gir en tom rad i redigeringsmodus. Tomme tilstander: «Ingen byggenummer i planen. MRP gir da ingen behov.» og «Ingen åpne ordre.».
- **Felt med feil:** meldingen fra backend står under feltet `loc` peker på, med rød kant, `aria-invalid` og `aria-describedby`. Fokus til første felt med feil. Ingenting lagres, og skjemadata beholdes ved serverfeil.
- **Bekreftelser:** grønn «✓ Lagret.» og «✓ Testdata er lastet inn på nytt.» forsvinner etter 5 sekunder (`aria-live="polite"`). Nøytral «MRP er kjørt kl. …» blir stående.
- **Tilbakestillingsdialog:** den eneste dialogen i appen. Forklarer hva som går tapt, «Avbryt» har fokus, «Tilbakestill» er rød, Esc avbryter, fokus holdes i dialogen og går tilbake til knappen. Etterpå viser resultatsidene «Ingen MRP-kjøring ennå».
- **BOM-tre:** hele treet utfoldet ved start, varer med flere foreldre vises under hver forelder. Node: varenummer, navn, «× mengde per», type, ledetid og LLC. `role="tree"`/`treeitem`, `aria-expanded`, piltaster flytter og folder, valgt node er markert. Klikk eller Enter åpner redigeringspanelet.
- **Redigeringspanel:** valgt vare og «Valgt under …», fieldset «Denne BOM-linjen» (mengde per) og «Varedata» (ledetid, partiregel L4L/FOQ, kvantum bare ved FOQ) med «gjelder alle N steder varen brukes». «Lagre» og «Avbryt», Esc avbryter, lenken «Vis MRP-tabell». Fokus til første felt ved åpning og tilbake til noden ved lukking.
- **Ikke-kjørte endringer:** på `/bom` og `/plan`: «Du har 2 endringer som ikke er tatt med i MRP ennå.» («1 endring» i entall) med en liten «Kjør MRP», uten farge, borte etter kjøring. Resultatsidene viser i mellomtiden «Inndata er endret etter siste kjøring.»
- **Fargebetydning:** rød bare for feil og E2, grønn for bekreftelse. Ingen betydning bare med farge.
- **Media:** skjermbilder `mps-og-lager` (4.2), `tilbakestill-dialog` (4.3) og `bom-tre` med panelet åpent (4.5) i `docs/media/`, fra ekte nettleser i full skjerm.

## Cross-Story Dependencies

- Bygger på epic 1 (innlogging, seed via `rbe.fixture`, menylinje, fetch-klient), epic 2 (kjernen, `low_level_codes`) og epic 3 (kjøring og lagring, knappemønsteret «Kjør MRP», testplanen, vernet mot andre sider).
- 4.1 (API og validering) må være ferdig før 4.2 (skjermbildet `/plan`). 4.3 legger tilbakestillingsknappen på `/plan` fra 4.2.
- 4.4 (`GET /api/bom` og treet) må være ferdig før 4.5, som legger redigeringspanelet og skriveendepunktene for BOM-linjer og varedata i treet.
- 4.6 trenger alle skrivende endepunkter (4.1, 4.5) og tilbakestillingen (4.3), så telleren økes overalt og nullstilles ved tilbakestilling. Den krever at `rbe.db` slettes.
- Epic 5 sammenligner de to siste lagrede kjøringene. Scenario B, C og E fra denne epicen er grunnlaget for A→B, A→C og A→E, og UJ-1 virker fra start til slutt først der.
