# Epic 5 Context: Se hva som endret seg

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Epicen viser planleggeren konsekvensen av en endring uten at hun må sammenligne selv. Etter en ny kjøring markeres nye og fjernede bestillingsforslag, nye, forverrede, forbedrede, endrede og løste meldinger, og endrede celler i MRP-tabellen, også i «Før u1». Sammenligningen er en ren funksjon i kjernen, testet automatisk for A→B, A→C og A→E. Frontend viser bare det funksjonen returnerer. Epicen leverer hele FR-17, og kjerneflyten UJ-1 (flytt byggenr. 2 til uke 14, kjør MRP, se markeringene) virker da fra start til slutt.

## Stories

- Story 5.1: Sammenligning av kjøringer i kjernen
- Story 5.2: Markering i bestillingsforslag og meldinger
- Story 5.3: Markering av endrede celler i MRP-tabellen

## Requirements & Constraints

- **Endringsmarkering (FR-17):** sammenligner siste kjøring med nest siste. Første kjøring (også rett etter tilbakestilling) har ingen forrige kjøring og viser ingen markeringer.
- **Identitet:** et bestillingsforslag er det samme når vare, antall, mottaksuke og frigivelsesuke er like. Ellers er det nytt, og det gamle er fjernet. Meldinger pares på (type, vare), flere av samme type for samme vare i rekkefølge etter `receipt_week`. Meldinger som er helt like i begge kjøringene, tas ut før paringen (vedtak 9 i 5.1). Et par er uendret bare når alle felt er like, og er da ikke med. For E2 gir høyere `weeks_past_due` `worsened`, lavere `improved`, ellers `changed`. Meldinger uten par er `added` eller `resolved`. Celler har nøkkel (vare, felt, uke).
- **Fasit for sammenligningen:**
  - A→B: 11 nye og 11 fjernede forslag, alle for byggenr. 2. E2 for MOT-210 er `worsened` fra 9 til 11 uker. E2 for VIN-920 og E1 for MOT-210 er uendret.
  - A→C: bare GIR-220 endret: ett nytt forslag (1 stk, mottak u8, frigivelse u0), én ny E2, og endrede celler bare for GIR-220, også i uke 0.
  - A→E: 6 nye og 4 fjernede forslag, bare for SEK-110, PLT-900 og PRF-910. Plateordren med mottak i uke 9 er ikke med. Meldingene er uendret.
  - Bygget i testen: B→A gir `improved` for MOT-210, endret ledetid gir E1 `changed`, og to meldinger av samme type for samme vare pares etter `receipt_week`.
- **Tester:** de forventede settene leses fra `expected.json` i testen, ikke fra en kopi (SM-C2). Test-id-ene har FR-17 og scenarioovergangen. Visningen (5.2, 5.3) testes manuelt med stegene for B, C, E og UJ-1 i `docs/testplan.md`, gjennomført før PR-en flettes.
- **Åpne tiltak og utsatte punkter som gjelder epicen:**
  - Spec 5.2 (tiltak 16): kjørestatusen eies over rutene, og det avgjøres om bekreftelsen og feillinjen skal stå når en annen vare velges. Thobias velger.
  - Spec 5.2 (tiltak 21): antallet ikke-kjørte endringer settes til 0 når en kjøring lykkes, så «Inndata er endret etter siste kjøring.» ikke blinker ved siden av den nye kjøringen.
  - Spec 5.2 (utsatt fra 3.3): nye og endrede meldinger må synes også når meldingsseksjonen er skjult, for eksempel «Meldinger (4, 1 ny)». Skjult seksjon forblir skjult gjennom en ny kjøring.
  - Skriv et vedtak først når Thobias har svart, og en årsak bare når kilden viser den (tiltak 17). Stopp hele prosesstreet etter testingen og sjekk at port 8000 og 5173 er ledige (tiltak 22).

## Technical Decisions

- **Ren funksjon i kjernen (AD-1, AD-6):** sammenligningen ligger i `rbe.mrp` (planlagt som modulen `compare`), importerer bare standardbiblioteket og egne moduler og tar to resultater i formen fra AD-2. Den er generell, ikke tilpasset testfartøyet.
- **Returform (AD-6, presisert i 5.1):** `compare_runs(previous, latest)` i `rbe/mrp/compare.py` gir `{planned_orders: {added, removed}, exceptions: {added, resolved, paired: [{before, after, direction}]}, cells: [{item, field, week, before, after}]}`, der `direction` er `worsened`, `improved` eller `changed`. Forslagene er `{item, quantity, receipt_week, release_week}`, og meldingene er hele meldingene i formen fra AD-2. Et endret E1-par er alltid `changed`. Rekkefølge: forslag på (`item`, `receipt_week`), meldinger og par (etter `after`) på (`type`, `item`, `receipt_week` eller 0), celler på (`item`, felt, uke). Uten nest siste kjøring er alle listene tomme.
- **Uke 0 i cellenøkkelen er «Før u1»:** `projected_on_hand` uke 0 er startlageret (`on_hand`), og `planned_order_releases` uke 0 er summen av forfalte frigivelser. Ukesarrayene har ellers indeks 0 = uke 1.
- **Deterministisk rekkefølge (AD-3):** varer på (`low_level_code`, `id`), forslag på `receipt_week`, meldinger på (`type`, `item`, `receipt_week`).
- **Ikke identitetsnøkler:** `past_due_requirements` og de beskrivende feltene per vare (`name`, `source`, `unit` osv.) inngår ikke i sammenligningen.
- **Kjøringer er uforanderlige:** endringene beregnes ved lesing, ikke lagres. `GET /api/mrp-runs/latest` sender endringene uendret ved siden av siste kjørings resultat (5.2). Formen på API-svaret er låst i `testdata/mrp-run-keys.json` og sjekkes fra begge ender, så en ny nøkkel må inn der.
- **Meldingstekst i frontend:** API-et sender `type` + tallfelt. Frontend lager norsk tekst og retningstekstene, og regner aldri MRP eller endringer selv.
- **Konvensjoner:** engelske navn etter fasitens feltnavn, `snake_case` i JSON, heltall, `logging` i stedet for `print`. `uv run python -m pytest`, `ruff check`, `ruff format --check` og `npx biome check` gir 0 feil.

## UX & Interaction Patterns

- **Forslag på `/forslag`:** nye forslag har merkelappen «ny». Fjernede ligger bak «Vis N forslag som er borte siden forrige kjøring» og vises dempet og gjennomstreket med «borte». Umerkede forslag er uendret.
- **Meldinger:** par vises som én melding. E2 forverret: «▲ Forverret: 9 → 11 uker» i rødt. Forbedret: «▼ Forbedret: 11 → 9 uker» i grønt. Samme antall uker men andre tall: «Endret» uten egen farge, meldingen beholder rødt. E1 med ny ledetid: «Endret: ledetid 20 → 22 uker», beholder rav. Ny melding: vanlig farge og «ny». Løste: grønt under meldingene, «Løst: …», bare i denne visningen. Rekkefølge: røde, rav, grønne.
- **Endrede celler på `/mrp/:vare`:** vekt 800 med prikket understrek, uten farge (`changed-cell`), verktøytips «Forrige kjøring: 8», skjult tekst for skjermleser («24, endret fra 0»). Avkrysningsboksen «Vis verdier fra forrige kjøring» over tabellen viser «24 ← 0» med forrige verdi dempet, så verdien nås uten hover.
- **Fargebetydning:** rød for E2, forverret og feil, rav for E1, grønn for forbedret, løst og bekreftelser. Nøytrale endringer bruker tekst og form. Ingen betydning bare med farge.
- **Kjør MRP:** brukeren blir på siden, innholdet oppdateres, og «MRP er kjørt kl. …» vises. Hopper aldri automatisk til meldingene.
- **Media:** skjermbilde `endringer-forslag` etter scenario B (5.2) og `endrede-celler` (5.3) i `docs/media/`, fra ekte nettleser i full skjerm. Påminnelse om video av UJ-2 (5.2, `uj2-sensor.mp4`) og UJ-1 (5.3, `uj1-framskynd-byggenr2.mp4`).

## Cross-Story Dependencies

- 5.1 (kjernefunksjonen) må være ferdig før 5.2 og 5.3. 5.2 legger endringene i `GET /api/mrp-runs/latest` og i kontraktsfila, og 5.3 bruker samme svar for cellene.
- Bygger på epic 2 (kjernen og resultatformen), epic 3 (lagrede kjøringer, `/forslag`, `/mrp/:vare`, meldingskort, knappemønsteret og testplanen) og epic 4 (redigering og tilbakestilling, så B, C og E kan lages i appen, og linjen om ikke-kjørte endringer).
- Etter siste story kjøres retrospektiven for epic 5 før epic 6, der testplanen gjennomføres i sin helhet.
