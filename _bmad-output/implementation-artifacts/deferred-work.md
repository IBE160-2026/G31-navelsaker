# Utsatt arbeid

- source_spec: `_bmad-output/implementation-artifacts/spec-1-1-backend-oppsett-med-helsesjekk-og-konfigurasjon.md`
  summary: Story 1.3 må opprette `backend/data/` før databasen åpnes, og gi en tydelig feil ved oppstart hvis `fixture_path` ikke finnes. *Løst i story 1.3 (`5bc79c3`, `1746ff5`), lukket i 6.1 (2026-12-14):* `make_engine` i `backend/src/rbe/db/session.py` lager mappa før databasen åpnes, og `check_fixture` i `backend/src/rbe/db/seed.py` stopper oppstarten med «Fant ikke fasitfila … Sjekk RBE_FIXTURE_PATH.»
  evidence: `database_url` peker på `backend/data/rbe.db`, men mappa er gitignorert og blir ikke opprettet, så SQLite feiler på en ren klone. `fixture_path` valideres ikke før seed leser den (gjennomgang av story 1.1, punkt 11–12).

- source_spec: `_bmad-output/implementation-artifacts/spec-1-3-database-og-seed-ved-tom-database.md`
  summary: Når skjemaet endres (første gang i story 4.6 med `input_revision`), bør oppstarten oppdage en gammel databasefil og gi en tydelig melding om å slette den, i stedet for en uklar feil ved første spørring. *Løst i story 4.6 (2026-12-08):* før `create_all` sammenligner `check_schema` i `backend/src/rbe/db/schema_check.py` kolonner og CHECK-navn i fila med modellene og stopper oppstarten med `OutdatedSchemaError`, som nevner fila og det som mangler og sier at fila må slettes (vedtak 4). `test_schema_check.py` prøver en fil uten `input_revision` og en fil uten CHECK-begrensningene fra 4.1.
  evidence: `create_all` legger ikke til nye kolonner i tabeller som allerede finnes. AD-5 sier at fila slettes ved skjemaendring, men ingenting forteller utvikleren det (gjennomgang av story 1.3, funn 7).

- source_spec: `_bmad-output/implementation-artifacts/spec-1-5-frontend-oppsett-designtokens-og-innloggingsside.md`
  summary: Flyten for innlogging i frontend (adressen brukeren ba om ligger i routerens `state`, meldingen om utløpt sesjon vises bare etter bekreftet innlogging) bør prøves på nytt når story 1.6 bygger om rutene i `App.tsx`, og føres i testplanen i story 3.2. *Oppdatert i story 3.2 (2026-12-01):* testes nå automatisk: en dyp lenke med `?` og `#` huskes gjennom innloggingen (`RequireAuth.test.tsx`), og 401 på «Kjør MRP» etter bekreftet innlogging sender til `/logg-inn` med meldingen om utløpt sesjon (`ProposalsPage.test.tsx`). Prøves fortsatt bare manuelt, i [testplanen](../../docs/testplan.md) under «Innlogging»: feil passord uten å si hvilket felt, «Fikk ikke kontakt …» med feltene beholdt, uinnlogget bruker sendt til innlogging uten melding, og utløpt sesjon mot ekte backend startet på nytt uten `RBE_SESSION_SECRET`. *Løst i 6.1:* alle fem stegene under «Innlogging» er OK 2026-12-13 på `fecd289`.
  evidence: Flyten er bare prøvd manuelt i story 1.5. Et tapt `search`/`hash` i `RequireAuth` eller en fjernet vakt rundt `userRef.current` passerer build, Biome og backendtestene (gjennomgang av story 1.5, funn 2).

- source_spec: `_bmad-output/implementation-artifacts/spec-1-6-menylinje-og-startside.md`
  summary: Frontend mangler et testmiljø for komponenter (jsdom og testing-library), så utloggingen i `AuthProvider` (204/401/nettverksfeil og vakten mot meldingen om utløpt sesjon), `RequireAuth` etter egen utlogging, fokus til H1 i `PageTitle` og rutene for menyen og dørene er bare prøvd manuelt. *Oppdatert i story 3.2 (2026-12-01):* testmiljøet er lagt til (`jsdom` og testing-library). Testes nå automatisk: 401 på utlogging gir ikke meldingen om utløpt sesjon, også med et annet kall som får 401 mens utloggingen pågår (`AuthProvider.test.tsx`), ingen husket adresse etter egen utlogging (`RequireAuth.test.tsx`), og fokus til H1 ved sidebytte, men ikke ved første lasting (`PageTitle.test.tsx`). Prøves fortsatt bare manuelt, i [testplanen](../../docs/testplan.md) under «Startside og meny»: utlogging med backend stoppet (nettverksfeil), rutene for menyen og dørene, og «Hopp til innhold» som første Tab-stopp. *Løst i 6.1:* stegene under «Startside og meny» er OK 2026-12-13 på `fecd289`, og rutene for alle sidene testes i `frontend/src/App.test.tsx`.
  evidence: Å fjerne vakten `loggingOutRef`, snu betingelsen i `PageTitle` eller endre en rutesti passerer build, Biome og Vitest (gjennomgang av story 1.6, VG-funn 1–4). Vurder testmiljøet når skjermbildene i epic 3 og 4 kommer, eller før stegene i testplanen i 3.2.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-lavnivakoder-og-resultatform.md`
  summary: Tiltak 4 fra retrospektiven av epic 1 (tester for egen RBE_DEMO_USERNAME og egen RBE_FIXTURE_PATH gjennom seed og innlogging, R2 og R3) tas inn i specen for story 3.1.
  evidence: Retrospektiven la tiltaket til «neste backend-story». Thobias valgte 2026-11-27 å flytte det fra 2.1, som bare gjelder den rene kjernen, til 3.1, som uansett endrer deps.py og legger til API-tester. *Løst i story 3.1 (`da1eb14`), lukket i 6.1:* `backend/tests/api/test_config_paths.py`.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-lavnivakoder-og-resultatform.md`
  summary: Story 2.2 må bestemme hvordan uke gjøres om til arrayindeks. `Horizon.first_week` brukes ikke i dag, mens `ItemResult` sier at indeks 0 er uke 1. *Løst i story 2.2 (2026-11-27):* Thobias valgte at kjernen krever første uke 1 og gir `MrpInputError` ellers. Indeks = uke − 1 (AD-2).
  evidence: Thobias sin gjennomgang av PR #11, risikopunkt 2 (`backend/src/rbe/mrp/types.py`, docstringen til `ItemResult`). Fasiten har `first_week` 1, så en kode som antar uke 1 består fasittestene uansett.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-lavnivakoder-og-resultatform.md`
  summary: Verdiene i inndataene (negativ `qty_per` eller ledetid, MPS-uker utenfor horisonten, horisont ≤ 0) sjekkes ikke av kjernen. Avklar i specen for 4.1 at API-et avviser dem (AD-7, FR-8), og vurder om kjernen skal gi `MrpInputError` i tillegg. *Oppdatert i story 2.2:* kjernen avviser nå første uke ≠ 1, MPS-linjer og åpne ordre utenfor horisonten, negativ ledetid, ukjent partiregel og FOQ uten kvantum. Mengde per < 1 og negative mengder sjekkes fortsatt bare av API-et i 4.1. Horisont ≤ 0 sjekkes ikke, fordi horisonten ikke kan redigeres. *Oppdatert i story 4.1 (2026-12-04):* negative mengder er løst. API-et avviser antall < 1 og negativ lagerbeholdning (`backend/src/rbe/api/validation.py`), og CHECK-begrensningene stopper dem i databasen, også `qty_per` < 1 og `horizon_weeks` < 1. Mengde per kan først redigeres gjennom API-et i 4.5, som må validere den. *Løst i story 4.5 (2026-12-07):* `PATCH /api/bom-lines/{parent}/{child}` avviser mengde per < 1, og `PATCH /api/items/{id}` og BOM-linjeruten avviser ledetid < 0, ukjent partiregel og FOQ uten kvantum eller med kvantum < 1, alle med 422 og databasen uendret (`check_qty_per`, `check_lead_time` og `check_lot_sizing` i `validation.py`, `test_bom_edit.py`).
  evidence: Thobias sin gjennomgang av PR #11, risikopunkt 3. `_check_input` i `backend/src/rbe/mrp/llc.py` sjekker bare duplikater og referanser. Horisont ≤ 0 ble avvist i triage nr. 7, fordi tilstanden ikke kan nås før epic 4. *Lukket i 6.1:* horisont ≤ 0 står som kjent begrensning i [`docs/sporbarhet.md`](../../docs/sporbarhet.md).

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-lavnivakoder-og-resultatform.md`
  summary: Story 2.4 må gjøre sorteringsnøkkelen for meldinger eksplisitt per type, i stedet for `getattr(e, "receipt_week", 0)`, så en ny meldingstype ikke kan sorteres feil uten at noe sier fra. *Løst i story 2.4 (2026-11-27):* `_exception_key` i `run.py` har en gren per type med `match`, og en ukjent type gir `TypeError` (`test_ad3_unknown_exception_type_is_rejected`).
  evidence: Thobias sin gjennomgang av PR #11, risikopunkt 4 (`_ordered` i `backend/src/rbe/mrp/run.py`). I dag finnes bare E1 og E2, og testen for `_ordered` dekker begge.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-lavnivakoder-og-resultatform.md`
  summary: Story 2.4 trenger en egen fasittest for `exceptions`, sammenlignet som usortert mengde per scenario, fordi `pytest_generate_tests` i `tests/conftest.py` bare lager tilfeller for felt per vare. *Løst i story 2.4 (2026-11-27):* `test_fasit_exceptions` i `tests/mrp/test_fixture_scenarios.py` sammenligner meldingene som multimengde per scenario og type, med id-er fra `A-FR-13-meldinger` til `E-FR-14-meldinger`, og feiler på ukjent type.
  evidence: Thobias sin gjennomgang av PR #11, risikopunkt 5. `fasit_cases` leser bare `result["items"]`.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-1-lavnivakoder-og-resultatform.md`
  summary: Vakten for FR-10 i fasittesten hviler på én vare. PLT-900 er den eneste der lengste og korteste vei gir ulik LLC, så skalatesten i 2.5 må ha flere varer med flere veier av ulik lengde og sjekke LLC mot en uavhengig beregning. *Løst i story 2.5 (2026-11-28):* `tests/mrp/test_scale.py` kjører kjernen på en generert BOM med 500 varer på 10 nivåer (`scale_generator.py`, fast seed). 387 varer har veier av ulik lengde, og `FR-10-llc-lengste-vei` sammenligner `low_level_codes` med en rekursiv lengste vei og med nivået generatoren bygde. Korteste vei i `llc.py` gir 388 avvik.
  evidence: Thobias sin gjennomgang av PR #11: korteste vei gir 6 feil av 112, alle på PLT-900 og rekkefølgetesten. Endres BOM-en i fasiten, kan vakten forsvinne uten at noe feiler.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-bruttobehov-netting-partiregel-og-ledetidsoffset.md`
  summary: Story 2.3 må legge til egenskapen «ingen behov går tapt» (sum av barnets bruttobehov = sum av foreldrenes `planned_orders` × mengde per, for A–E), fjerne `fasit_marks` og `R11_SKIP` i `tests/mrp/test_fixture_scenarios.py`, og gi D-tilfellene FR-12 i test-id-en. *Løst i story 2.3 (2026-11-27):* R11 er på plass, skip-regelen og `fasit_marks` er fjernet, D-tilfellene for feltene fra 2.2 har FR-12 i id-en, og `test_fr12_no_requirements_are_lost` sjekker egenskapen per vare for A–E (AC 3 i epics er skrevet om fra per BOM-linje til per vare).
  evidence: Thobias sin gjennomgang av PR #12. Ingenting feiler hvis skip-regelen blir stående etter at R11 er på plass: de 77 tilfellene forblir skipped og alt er grønt. Uten R11 er summen av bruttobehov for PLT-900 i D 30, mens fasiten har 66. Behovet forsvinner mellom forelder og barn, så bare egenskapen over fanger det. Massebalansen per vare går opp i D også uten R11, og D er derfor tatt med i den testen.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-komponentbehov-fra-forfalte-produksjonsordrer-r11.md`
  summary: Story 4.1 må avgjøre om API-et skal avvise en kjøpt vare (`source` = `purchase`) med BOM-linjer under seg, sammen med CHECK-begrensningene fra tiltak 6 i retrospektiven av epic 1 (R7). *Lukket i story 4.1 (2026-12-04) med vedtak 1 (Thobias):* en kjøpt vare med BOM-linjer avvises ikke, fordi ingen rute i v1 kan lage tilstanden (ingen nye BOM-linjer og ingen endring av `source`). CHECK-begrensningene er lagt til i `backend/src/rbe/db/models.py`.
  evidence: Thobias sin gjennomgang av PR #13. Kjernen bruker R11 på alle foreldre, også kjøpte, så ingen behov går tapt, og det beholdes (vedtak 2026-11-27). Fasiten har ingen kjøpte foreldre, og `test_fr12_r11_purchased_parent_past_due` i `tests/mrp/test_plan.py` er eneste test. Om en slik vare er en feil i inndataene, er et spørsmål for valideringen i 4.1, ikke for kjernen.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-4-exception-meldinger-e1-og-e2.md`
  summary: Story 3.3 må avgjøre hvordan meldingene vises: om flere E2 for samme vare skal slås sammen til én linje, og om E1 og E2 på samme vare (MOT-210) skal vises som to meldinger eller én. Kjernen gir fortsatt én E2 per forslag, som i fasiten. Grupperingen gjøres i teksten og visningen, ikke i kjernen. *Løst i story 3.3 (2026-12-02) med vedtak 1 (Thobias): ingen gruppering.* Ett kort per melding, også når samme vare har flere E2, og E1 og E2 på MOT-210 er to kort. «Meldinger (N)» teller meldingene. Visningen sorterer alle E2 før alle E1, og innenfor en type på vare-id og mottaksuke (`frontend/src/mrp/messages.ts`, `messages.test.ts`).
  evidence: Thobias sin gjennomgang av PR #14. Scenario D gir 10 meldinger, 9 av dem E2. MOT-210 får både E1 (20, 16) og en E2 som er 20 uker forfalt, med tidligste mottak i uke 21, utenfor horisonten. Å endre kjernen ville kreve at `expected.json` endres.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-kjor-mrp-og-lagre-kjoringen.md`
  summary: Specen for 3.2 må ta med at knappen «Kjør MRP» kaller `POST /api/mrp-runs` med `apiFetch` og relativ adresse, så kallet går gjennom Vite-proxyen, at 403 «Forespørselen kom fra en annen side.» vises som en vanlig feillinje, og at testplanen prøver kjøringen i nettleseren gjennom proxyen. *Løst i story 3.2 (2026-12-01):* kallene bruker `apiFetch` med relative adresser (`frontend/src/api/mrp.ts`), 403 viser `detail` i feillinjen (`proposals.test.ts`, `ProposalsPage.test.tsx`), og steg 2 i [testplanen](../../docs/testplan.md) sjekker at `localhost:5173/api/mrp-runs` gir 201.
  evidence: Thobias sin observasjon i PR #19: vernet mot andre sider (AD-8, tiltak 6) står og faller på Vite-proxyen og bør stå tydeligere enn bare i AD-8. README har fått et punkt under «Feilsøking». 3.2 er første story der frontend sender et skrivende kall utenom innloggingen.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-3-meldinger-med-norsk-tekst.md`
  summary: Story 5.2 må gjøre nye og endrede meldinger synlige også når meldingsseksjonen på `/forslag` er skjult, for eksempel med antall nye i overskriften («Meldinger (4, 1 ny)»). *Løst i story 5.2 (2026-12-10):* overskriften viser endringene også når seksjonen er skjult, for eksempel «Meldinger (4: 1 ny)» (vedtak 2, `messagesHeading` i `frontend/src/mrp/messages.ts`), og «Løst: …» skjules sammen med kortene.
  evidence: Thobias sin observasjon i PR #22: når seksjonen er skjult, er det bare tallet i overskriften som viser at det har kommet nye meldinger, og det kan være lett å overse. Steg 6 i testplanen (scenario C med skjult seksjon) viste det. 3.3 beholder vedtaket i matrisen om at skjult seksjon forblir skjult gjennom en ny kjøring (vedtak 2026-12-02, Thobias).

- source_spec: `_bmad-output/implementation-artifacts/spec-4-1-api-for-mps-apne-ordre-og-lagerbeholdning-med-validering.md`
  summary: Specen for 4.2 må lese `loc` og `msg` fra 422-lista som data og vise meldingen ved feltet, i stedet for JSON-teksten `detailOf` gir i dag (`frontend/src/api/client.ts`), og legge til en kontrakttest for formen `{type, loc, msg}`, slik `testdata/mrp-run-keys.json` er for kjøringene. *Løst i story 4.2 (2026-12-04):* `ApiError.errors` har valideringsfeilene som data, og `detail` er meldingene (`frontend/src/api/client.ts`). `/plan` viser meldingen under feltet `loc` peker på. Formen og et ekte eksempel ligger i `testdata/validation-error-shape.json`, som `test_fr8_detail_matches_contract_file` og `validation.contract.test.ts` sjekker mot.
  evidence: Thobias sin observasjon i PR #26. `detailOf` gjør en liste i `detail` om til `JSON.stringify`, og `client.test.ts` låser den oppførselen. Formen er låst i AD-7 og i `test_validation.py` på backendsiden, men ingenting på frontendsiden sjekker den.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-1-api-for-mps-apne-ordre-og-lagerbeholdning-med-validering.md`
  summary: Specen for 4.2 må sende `note` på `PUT /api/scheduled-receipts/{id}`, fordi `PUT` erstatter hele raden og `note` har `""` som standard. *Løst i story 4.2 (2026-12-04):* `/plan` sender det lagrede notatet ved `PUT` og `""` ved `POST` (vedtak 2: notatet vises ikke). `PlanPage.test.tsx` sjekker kroppen, og steg 10 i testplanen under «MPS og lager» sjekker databasen.
  evidence: Thobias sin observasjon i PR #26. `test_fr7_put_replaces_row_including_note` viser at notatet tømmes når feltet ikke sendes. Regelen står i AD-7.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-1-api-for-mps-apne-ordre-og-lagerbeholdning-med-validering.md`
  summary: Sjekken i 4.6 for gammel databasefil må også dekke CHECK-begrensningene fra 4.1, ikke bare den nye kolonnen `input_revision`. *Løst i story 4.6 (2026-12-08):* sjekken sammenligner også navnene på CHECK-begrensningene (`test_ad5_file_without_checks_from_4_1_stops_startup`).
  evidence: Thobias sin observasjon i PR #26 og vedtak 2 i specen for 4.1. `create_all` legger ikke CHECK-begrensninger til i tabeller som finnes, så en `rbe.db` fra før 4.1 virker uten dem, og ingenting sier fra.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-skjermbildet-mps-og-lager.md`
  summary: Feltet `level_zero` i `GET` og `PATCH /api/items` er ikke med i noen kontraktfil. Story 4.5 utvider `PATCH /api/items/{id}` med ledetid og partiregel, og bør da vurdere å låse svarformen for varene i en kontraktfil, slik `testdata/mrp-run-keys.json` og `testdata/validation-error-shape.json` gjør. *Løst i story 4.5 (2026-12-07) med vedtak 5 (Thobias):* `testdata/items-keys.json` låser nøklene i `ItemOut`, med `level_zero` og varedataene. `test_fr6_keys_match_contract` sjekker et ekte svar fra `GET` og `PATCH`, og `items.contract.test.ts` sjekker typen `Item`.
  evidence: Thobias sin observasjon i PR #27. I dag er feltet bare låst av `test_fr5_level_zero_marks_only_the_vessel` i backend og typen `Item` i `frontend/src/api/plan.ts`, så et omdøpt felt i én ende fanges ikke av en test i den andre.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-tilbakestill-til-testdata.md`
  summary: Story 4.6 må sette `input_revision` til 0 ved tilbakestilling (AD-6), og en ny tabell med inndata i en senere story må legges til i `TABLES_TO_CLEAR` i `backend/src/rbe/api/reset.py`, ellers blir den stående etter tilbakestillingen. *Løst i story 4.6 (2026-12-08):* `insert_input` setter telleren til 0, så seed og tilbakestilling gir samme tilstand (`test_fr3_reset_sets_revision_to_zero`). `test_fr3_tables_to_clear_has_every_table_but_users` feiler hvis en tabell i modellene mangler i `TABLES_TO_CLEAR`.
  evidence: Thobias sin observasjon i PR #28 og risikopunktet i gjennomgangen. Lista er fast, og ingen test feiler hvis en ny tabell mangler i den. `planning_settings`, der telleren skal ligge, er allerede med, så `insert_input` må sette telleren.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-4-bom-tre.md`
  summary: Ingen frontendtest renderer rutetabellen i `App.tsx`, så en feil rute til `/bom` (eller en annen side) fanges bare av steg 1 i testplanen. Vurder en rutetest for alle sidene i testplanen i 6.1. *Løst i 6.1 (`4869173`):* `frontend/src/App.test.tsx` renderer rutetabellen i `App.tsx` for alle sidene og en ukjent sti.
  evidence: Kodegjennomgangen av story 4.4 (VG, nr. 17). `BomPage.test.tsx` setter opp sin egen `Route`, og ingen test importerer `App`.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-4-bom-tre.md`
  summary: `GET /api/bom` gir 500 i stedet for 422 med en forklaring hvis BOM-en har en sykel eller er ugyldig på annen måte, fordi `MrpInputError` fra `low_level_codes` ikke fanges i `backend/src/rbe/api/bom.py`. Ta det opp igjen hvis en senere endring lar planleggeren lage nye BOM-linjer.
  evidence: Thobias sin observasjon i PR #29, og nr. 1 i triageloggen for 4.4. I v1 stopper primærnøkkelen like linjer og fremmednøklene ukjente varer, og 4.5 endrer bare mengde per på linjer som finnes, så tilstanden kan ikke nås. *Lukket i 6.1:* kjent begrensning i [`docs/sporbarhet.md`](../../docs/sporbarhet.md).

## Deferred from: code review of spec-tiltak-epic-4-19-20-grenser-og-kontrakter.md (2026-12-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-tiltak-epic-4-19-20-grenser-og-kontrakter.md`
  summary: Panelet i BOM-treet sammenligner med verdiene det åpnet med (vedtak 1 i tiltak 19). Er treet ikke hentet på nytt etter en lagring, er de gamle. Skrives ledetiden fram og tilbake til den gamle verdien, gir det «Ingen endringer å lagre.» selv om backend har en annen. Endres bare kvantumet ved FOQ, sendes også den gamle regelen, fordi backend krever regel og kvantum sammen (`check_lot_sizing`), og det kan skrive over en L4L som nettopp er lagret. Ta det opp igjen hvis panelet skal bytte startverdiene når et nytt tre kommer, eller hvis backend skal ta kvantum uten regel. *Vurdert 2026-12-09 (Thobias):* hører ikke til epic 5, fordi ingen story der endrer `/bom`. Vurderes på nytt i 6.1.
  evidence: Kodegjennomgangen av tiltak 19 og 20, nr. 10 (blind-hunter og edge-case-hunter). Bare når samme vare står flere steder i treet, og hentingen etter lagringen ikke har kommet eller har feilet. *Lukket i 6.1:* kjent begrensning i [`docs/sporbarhet.md`](../../docs/sporbarhet.md).

- source_spec: `_bmad-output/implementation-artifacts/spec-tiltak-epic-4-19-20-grenser-og-kontrakter.md`
  summary: På `/plan` fjerner en vellykket `reload(table)` etter en lagring også en feil fra `loadAll`, selv om de andre tabellene ikke er hentet på nytt. Feilen kan nøkles per tabell hvis det blir et problem. *Vurdert 2026-12-09 (Thobias):* hører ikke til epic 5, fordi ingen story der endrer `/plan`. Vurderes på nytt i 6.1.
  evidence: Kodegjennomgangen av tiltak 19 og 20, nr. 11. Fantes før tiltaket (`setLoadError(null)` i `reload` i `daa5f0f`). De gamle radene står, så ingenting vises feil, men «Prøv igjen» forsvinner. *Lukket i 6.1:* kjent begrensning i [`docs/sporbarhet.md`](../../docs/sporbarhet.md).

## Deferred from: Thobias sin gjennomgang av story 5.1 (2026-12-09)

- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-sammenligning-av-kjoringer-i-kjernen.md`
  summary: Specen for 5.2 må vurdere en kontraktfil for formen på svaret fra `compare_runs` (`planned_orders`, `exceptions` og `cells` med `before`/`after`), sjekket mot et ekte svar fra `GET /api/mrp-runs/latest` i backend og mot typen i frontend, slik `testdata/mrp-run-keys.json` er for kjøringene (tiltak 14). *Løst i story 5.2 (2026-12-10):* `testdata/mrp-run-changes-keys.json` sjekkes mot et ekte svar i `test_fr17_changes_keys_match_contract` og mot `RunChanges` med `satisfies` i `mrp.contract.test.ts`. Frontendtestene bruker ekte svar fra `testdata/mrp-run-changes-examples.json`, som skrives av `tests/mrp/write_change_examples.py`.
  evidence: Thobias sin observasjon i PR #34. I dag er formen bare låst av testene i `backend/tests/mrp/test_compare.py`, så et omdøpt felt fanges ikke av noen test i frontend.

- source_spec: `_bmad-output/implementation-artifacts/spec-5-2-markering-i-bestillingsforslag-og-meldinger.md`
  summary: UJ-2 i PRD-en og README må si at sensor kjører MRP én gang før lagerbeholdningen for giret settes til 0. Ellers er kjøringen den første etter en ny databasefil eller en tilbakestilling, og ingenting blir markert som «ny». Tas i README-storyen eller i 5.3. *Løst 2026-12-10 i `faaf14e`, først på branchen for 5.3:* UJ-2 i PRD-en kjører MRP på utgangspunktet først, og README har fått seksjonen «Prøv appen» med det som steg 2.
  evidence: Videoen av UJ-2 (2026-12-10): med ny databasefil ga steg 4 ingen «ny», fordi første kjøring ikke har noe å sammenligne med (raden «Første kjøring» i matrisen). Thobias sin observasjon i PR #35.

## Deferred from: Thobias sin gjennomgang av story 5.3 (2026-12-10)

- source_spec: `_bmad-output/implementation-artifacts/spec-5-3-markering-av-endrede-celler-i-mrp-tabellen.md`
  summary: Varelista på `/mrp` viser ikke hvilke varer som har endrede celler (vedtak 4), så for å følge forplantningen må planleggeren klikke seg gjennom varene eller gå via `/forslag`. Vurder en markering i varelista i epic 6 eller senere, med en beslutning om tastatur og skjermleser i lista.
  evidence: Thobias sin observasjon i PR #36. I B etter A har alle 11 varene endrede celler, i C etter A bare GIR-220 og i E etter A tre varer. *Lukket i 6.1:* ført under «Mulig videreutvikling» i [`docs/sporbarhet.md`](../../docs/sporbarhet.md).

## Deferred from: kodegjennomgangen av story 7.1 (2026-12-11)

- source_spec: `_bmad-output/implementation-artifacts/spec-7-1-eksport-av-bestillingsforslag-og-mrp-tabell-til-csv.md`
  summary: Setningen «FR-15 og FR-16 har bare manuelle tester, fordi frontendtester er utsatt i arkitekturen» under sporbarhetstabellen i `epics.md` er utdatert, siden frontend har Vitest-tester for sidene. Rett den i story 6.1 når sporbarheten sjekkes. *Løst i 6.1 (`bbe6684`):* tabellen er flyttet til [`docs/sporbarhet.md`](../../docs/sporbarhet.md), og setningen er fjernet.
  evidence: Funn 8 i kodegjennomgangen av 7.1 (Blind Hunter). Raden for FR-19 viser nå til fire frontendtestfiler rett over setningen.

## Deferred from: Thobias sin gjennomgang av story 7.1 (2026-12-11)

- source_spec: `_bmad-output/implementation-artifacts/spec-7-1-eksport-av-bestillingsforslag-og-mrp-tabell-til-csv.md`
  summary: Med engelske innstillinger i Excel havner hele CSV-fila i kolonne A. README sier det, men ikke hvordan sensor da åpner fila. Ta med veien «Data → Fra tekst/CSV», semikolon som skilletegn og UTF-8 i README i story 6.3. En `sep=;`-linje først er ikke en løsning, fordi Excel da overser BOM-en og æøå blir feil. *Løst i 6.3 (`6968247`):* README har seksjonen «Åpne CSV i Excel» med veien for engelsk Excel («Data → From Text/CSV», UTF-8, semikolon), uten `sep=;`.
  evidence: Risikopunkt W2 i `bmad-walkthrough` på PR #40.
## Deferred from: code review of spec-6-2-appen-pa-nett (2026-12-13)

- Docker-bygget og `CMD` i `Dockerfile` prøves bare som tekst i `tests/test_render_yaml.py` og manuelt på Render. AD-11 sier at testene ikke skal trenge Docker, så et bygg i testene er ikke tatt med. Første bygg på Render og nettstegene i testplanen viser at imaget virker. Ta det opp igjen hvis prosjektet får CI.
