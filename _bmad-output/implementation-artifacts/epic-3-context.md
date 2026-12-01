# Epic 3 Context: Kjør MRP og se resultatet

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Epicen kobler den ferdige, rene MRP-kjernen fra epic 2 til appen. Planleggeren trykker «Kjør MRP», backend leser inndataene, kjører kjernen og lagrer resultatet som et uforanderlig øyeblikksbilde, og frontend viser bestillingsforslag, exception-meldinger med norsk tekst og MRP-tabellen for hver vare. Det er første gang beregningen blir synlig for brukeren, og lagringen av kjøringer er grunnlaget for endringsmarkeringen i epic 5. Den manuelle testplanen (`docs/testplan.md`) opprettes her og fylles på per story.

## Stories

- Story 3.1: Kjør MRP og lagre kjøringen
- Story 3.2: Kjør MRP og bestillingsforslag
- Story 3.3: Meldinger med norsk tekst
- Story 3.4: MRP-tabell per vare

## Requirements & Constraints

- **Kjøre MRP (FR-9):** en kjøring bruker inndataene slik de er lagret når knappen trykkes, og lagres. To kjøringer på samme inndata gir identisk `result_json`. Det finnes ingen API for å endre eller slette en kjøring.
- **Resultatet fra en kjøring på scenario A** skal stemme med `expected.json` for alle varer og meldinger.
- **Ytelse (NFR-4):** resultatet vises uten merkbar ventetid. Tiden noteres i testplanen i story 6.1.
- **Robusthet (NFR-5):** gjentatte kjøringer gir ikke krasj eller inkonsistente data. En feilet kjøring beholder forrige resultat.
- **Bestillingsforslag (FR-16):** vare, type («Innkjøp»/«Produksjon»), antall, frigivelsesuke og mottaksuke, sortert på frigivelsesuke og så varenummer. Forfalte forslag (frigivelsesuke ≤ 0) er tydelig merket med tekst, ikke bare farge.
- **Meldinger (FR-13, FR-14, visning):** E1 (ledetid lengre enn horisont) og E2 (forfalt bestilling) vises som korte norske setninger. Teksten testes ikke ordrett.
- **MRP-tabell (FR-15):** seks rader (bruttobehov, åpne ordre, beregnet lager, nettobehov, planlagt mottak, planlagt frigivelse) per uke i horisonten, med en egen kolonne «Før u1» for startlager og summen av forfalte frigivelser.
- **Tilgjengelighet (NFR-6):** tastaturbruk, synlig fokus, etiketter, unik dokumenttittel per side og fokus til H1 ved sidebytte.
- **Testplan (SM-2):** fra story 3.2 legger hver story stegene for sitt skjermbilde til i `docs/testplan.md` (kolonnene steg, FR, forventet, resultat), og stegene gjennomføres før PR-en flettes.
- **Åpne tiltak fra retrospektivene som gjelder epicen** (`action_items` i sprintstatus):
  - Spec 3.4: MRP-tabellen forklarer behov i uke 1 som kommer fra forfalte forslag hos forelderen (R11). Åpent.
  - Claude leser både beskrivelse og kommentarer i en PR før det sies noe om status eller observasjoner. Åpent.
  - Spre arbeidet over flere dager og lag én loggcommit per story. Pågår.
  - Gjort i 3.1: `get_session` eier transaksjonen, og vernet mot skrivende kall fra andre lokale sider. CHECK-delen av samme tiltak hører til 4.1.

## Technical Decisions

- **Én resultatform:** lagret kjøring og API-svar bruker nøyaktig kjernens form, lik ett scenario i `expected.json`, pluss `name`, `source`, `unit`, `lead_time_weeks`, `on_hand` og `lot_sizing` per vare (`source`, `lead_time_weeks` og `lot_sizing` lagt til ved vedtak i story 3.2). Ingen omdøping eller oversettelseslag. Ukesarrayer har indeks 0 = uke 1. Meldinger er `type` + tallfelt, aldri tekst.
- **Deterministisk rekkefølge:** varer på (`low_level_code`, `id`), forslag på `receipt_week`, meldinger på (`type`, `item`, `receipt_week`). Ingen tidsstempel inne i kjernens resultat.
- **Lagring:** «Kjør MRP» leser alle inndata i én transaksjon, kaller kjernen og lagrer én rad `mrp_run(id, created_at, result_json)`. `created_at` er UTC ISO 8601-tekst og `result_json` er tekst, så FR-9 kan sjekkes tegn for tegn. Raden endres aldri, og alle kjøringer beholdes til tilbakestilling. Tabellen opprettes med `create_all` (ingen migrering). `input_revision` er ikke med i epic 3. Kolonnen kommer i story 4.6, og da må `backend/data/rbe.db` slettes.
- **Transaksjoner:** `get_session` eier én transaksjon per forespørsel (`begin()`), og hver transaksjon starter med `BEGIN IMMEDIATE` (`isolation_level = None` på pysqlite-forbindelsen). Lesingene ligger dermed i transaksjonen, og samtidige forespørsler som leser og skriver, venter på hverandre i stedet for å gi «database is locked». Forespørslene blir sekvensielle, som er greit for én lokal bruker.
- **API:** `POST /api/mrp-runs` starter og lagrer en kjøring. `GET /api/mrp-runs/latest` gir siste kjøring, og et svar uten kjøring som frontend kan vise som tom tilstand. Rutene ligger bak `require_user` (satt når ruteren tas med i `create_app()`, rutene leser brukeren med `CurrentUser`), og rutetesten må bestå uten nye unntak. Ingen ruter utenfor `/api/`. JSON beholder `snake_case`.
- **Vern mot skrivende kall fra andre sider:** middlewaren `RejectCrossSiteWrites` gir 403 på alle metoder utenom `GET`, `HEAD` og `OPTIONS` når `Sec-Fetch-Site` er `cross-site` eller `same-site`. `same-origin`, `none` og manglende header slippes gjennom. Frontend må derfor kalle `/api` gjennom Vite-proxyen (samme opphav), og trenger ingen egen header. Vernet testes i `tests/api/test_cross_site.py`, ikke av rutetesten.
- **Frontend regner aldri MRP eller LLC.** Den lager bare meldingsteksten fra `type`, tallfeltene og varenavnet. `created_at` vises i lokal tid.
- **Kjernen er ren:** `rbe.mrp` importerer ikke database, API eller rammeverk. Innlesing fra databasen og lagring skjer i `rbe.db`/`rbe.api`.
- **Tester:** API-tester i `tests/api/test_mrp_run.py` med `TestClient` og midlertidig SQLite-fil, FR-nummer i testnavn eller test-id. `uv run python -m pytest`, `uv run python -m ruff check` og `npx biome check` gir 0 feil.
- **Konvensjoner:** engelske navn i kode etter fasitens feltnavn, norsk UI-tekst, `logging` i stedet for `print`.

## UX & Interaction Patterns

- **Sider:** `/forslag` (meldinger øverst, så forslagstabell) og `/mrp/:vare` (vareliste + tabell). `/mrp` uten vare åpner RBE-000. Varenavn er lenker til `/mrp/:vare` overalt.
- **«Kjør MRP»:** står på Bestillingsforslag og meldinger og MRP-tabell (senere også MPS og lager), ikke i menyen eller på startsiden. Ved trykk: «Kjører …» og deaktivert, innholdet beholdes. Etterpå blir brukeren på siden, innholdet oppdateres, og nøytral «MRP er kjørt kl. HH:MM.» blir stående til neste handling (`aria-live="polite"`). Hopper aldri automatisk til meldingene. Feiler kjøringen, vises feillinjen, knappen blir aktiv igjen, og forrige resultat beholdes.
- **Meldingsseksjon:** «Meldinger (N)» med «Skjul/Vis», åpen ved sidestart. Rekkefølge røde (E2), rav (E1), grønne. Ett kort per melding med merkelapp i tekst («Forfalt», «Obs»). Tekst i du-form, kort, uten utropstegn, vare som «navn (varenummer)», uker som «uke 10» i setninger og «u10» i tabeller. Eksempel: «Hovedmotor (MOT-210) skulle vært bestilt for 9 uker siden. Bestilles den nå, kommer den tidligst i uke 21.»
- **Forslagstabell:** kolonner endring, vare, type, antall, frigivelse, mottak. Forfalte har rød merkelapp «u−8 forfalt». Endringskolonnen fylles først i epic 5.
- **Vareliste:** gruppert etter lavnivåkode (Nivå 0–3), sortert på varenummer, søkefelt filtrerer på nummer og navn, piltast opp/ned flytter valget, adresse og dokumenttittel («MRP-tabell: PLT-900 – Red Ball Express») følger valget.
- **MRP-tabell:** overskrift med vare, type, ledetid, partiregel og LLC. Nuller vises tomme, unntatt i beregnet lager. Ekte `<table>` med `<th scope>` i et rulleområde med `tabindex="0"`, `role="region"` og etikett, som ruller sideveis ned til 1024 px.
- **Felles tilstander:** «Ingen MRP-kjøring ennå. Trykk Kjør MRP for å beregne.» med knappen, «Ingen meldinger fra siste kjøring.», «Ingen bestillingsforslag fra siste kjøring.», «Ingen varer passer søket.», «Fant ikke varen XYZ.» og «Henter …» i dempet tekst (overskriften vises med en gang, ingen skjelett). Serverfeil: rød linje øverst i innholdet, «Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.» med «Prøv igjen» (`aria-live="assertive"`). 401 sender til innlogging med «Du er logget ut. Logg inn igjen for å fortsette.» og tilbake til siden etterpå.
- **Fargebetydning:** rød for E2, rav for E1, grønn for løst/bekreftelse. Ingen betydning bare med farge.
- **Startside:** statuslinjen viser tidspunktet for siste kjøring, uten antall og uten farge. Uten kjøring: «Ingen MRP-kjøring ennå.»
- **Media:** skjermbilde av hele `/forslag` (3.3) og av MRP-tabellen (3.4), fra ekte nettleser i full skjerm, i `docs/media/`.

## Cross-Story Dependencies

- Bygger på epic 1 (innlogging, sesjon, seed av scenario A, menylinje, designtokens, fetch-klient) og epic 2 (kjernen og resultatformen).
- 3.1 (backend for kjøring og lagring, ferdig) må være ferdig før 3.2–3.4, som leser `GET /api/mrp-runs/latest`.
- 3.2 oppretter `docs/testplan.md` og knappemønsteret «Kjør MRP», som 3.3 og 3.4 gjenbruker.
- 3.4 gjør varenavn-lenkene fra 3.2 og 3.3 gyldige.
- Epic 4 legger `input_revision` til `mrp_run` (4.6, med sletting av databasefila), øker den ved lagring og legger «Kjør MRP» på MPS og lager. Epic 5 sammenligner de to siste lagrede kjøringene og fyller endringskolonnen og cellemarkeringen, så kjøringer må aldri endres etter lagring.
