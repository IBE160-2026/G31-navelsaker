---
title: 'Story 3.3: Meldinger med norsk tekst'
type: 'feature'
created: '2026-12-02'
status: 'done'
baseline_commit: '194006b3e76d9c0924173467c007faa1b0250a96'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Kjernen gir E1 og E2 i `exceptions` (FR-13, FR-14), og API-et sender dem til frontend, men `/forslag` viser bare forslagstabellen. Planleggeren ser ikke hva som er for sent.

**Approach:** En meldingsseksjon over forslagstabellen på `/forslag`, med én norsk setning per melding laget i frontend fra `type`, tallfeltene og varenavnet. Siden gjenbruker `RunMrpButton`, `useLatestRun` og de felles klassene fra 3.2.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-13 og FR-14 (visning), FR-16, UX-DR7, UX-DR19, UX-DR20, NFR-6, SM-2. Test-id-er og commits viser til FR-nummeret.
- **Gjenbruk fra 3.2:** `RunMrpButton`, `useLatestRun` og klassene `card`, `tag`, `tag--danger`, `tag--warning`, `section-title`, `empty-state` og `visually-hidden`. Meldingene kommer fra samme kjøring som tabellen, uten eget kall.
- **Seksjonen:** står over «Bestillingsforslag (N)». Overskriften er H2 «Meldinger (N)», der N er antall viste meldinger. Etter den står tekstknappen «Skjul»/«Vis», med skjult tekst så navnet blir «Skjul meldinger»/«Vis meldinger», og `aria-expanded` og `aria-controls` mot en beholder med fast `id` som alltid står i DOM og skjules med `hidden`. Seksjonen er åpen når siden åpnes, og valget huskes ikke mellom sidebesøk.
- **Rekkefølge:** `messages.ts` sorterer selv: alle E2 før alle E1, og innenfor en type på vare-id og så mottaksuke. Rekkefølgen i `expected.json` er ikke kjernens og brukes ikke.
- **Kortet:** ett `card` per melding med 4 px kant til venstre i meldingens farge (ny modifikator `card--danger`/`card--warning` i `global.css`, bare tokens). Kortene står i et rutenett med tre kolonner på bred skjerm, som i `key-screens.html:92-95`. Merkelappen er `tag--danger` «Forfalt» for E2 og `tag--warning` «Obs» for E1. Varen i setningen er en lenke til `/mrp/:vare`.
- **Tekst:** du-form, uten utropstegn, uker som «uke 21» (ikke `weekLabel`). Alle ukeantall (`weeks_past_due`, `lead_time_weeks`, `horizon_weeks`) går gjennom én hjelper, så 1 gir «1 uke». Tekstene testes ikke ordrett, bare at de inneholder varen og tallene:
  - E2: «Hovedmotor (import) (MOT-210) skulle vært bestilt for 9 uker siden. Bestilles den nå, kommer den tidligst i uke 21.»
  - E1: «Hovedmotor (import) (MOT-210) har ledetid 20 uker, som er lengre enn horisonten på 16 uker.»
- **Inndata:** `messages.ts` tar `MrpResult` og sjekker defensivt, så ukjent `type` og manglende `exceptions` håndteres. API-typene endres ikke. Testene lager avvikene med eksplisitt cast.
- **Vedtak 1 (Thobias, 2026-12-02): ingen gruppering.** Ett kort per melding, også når samme vare har flere E2, og E1 og E2 på MOT-210 er to kort. N = antall meldinger. Punktet fra 2.4 i `deferred-work.md` merkes løst med dette.
- **Vedtak 2 (Thobias, 2026-12-02): «navn (varenummer)» som i UX-DR7**, også når navnet har parentes. Navnet endres ikke i frontend.
- **Vedtak 3 (Thobias, 2026-12-02): scenario C med et Python-steg i testplanen**, fra prosjektroten mens backend kjører, før «Kjør MRP». Ingen kodeendring. Kommandoen skrives ferdig, med forventet utskrift `1`:
  `uv run --no-project python -c "import sqlite3; c=sqlite3.connect('backend/data/rbe.db'); n=c.execute('UPDATE items SET on_hand=0 WHERE id=?', ('GIR-220',)).rowcount; c.commit(); print(n)"`
  Tilbake til A: samme kommando med `on_hand=1`.
- **Testplan:** under `/forslag` i `docs/testplan.md`, med samme kolonner: stegene for A og C, «Skjul»/«Vis», og et tastatursteg (NFR-6): «Skjul meldinger» og hver varelenke i kortene nås med Tab med synlig fokus, før forslagstabellen.
- **Skjermbilde:** Thobias blir minnet på skjermbilde av hele `/forslag` fra ekte nettleser i full skjerm (F11) når meldingene virker: `docs/media/YYYY-MM-DD-forslag-og-meldinger.png`.

**Never:**
- Ingen endring i `rbe/mrp/`, i API-et eller i `testdata/`. Rekkefølgen settes i visningen, ikke i kjernen.
- Ingen grønne meldinger, merkelapper for forverret/forbedret eller endringsmarkering (epic 5).
- Ingen MRP-tabell (3.4). Lenkene peker på plassholderen.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Scenario A | Kjøring på A | «Meldinger (3)», åpen: E2 MOT-210 (9 uker, uke 21), E2 VIN-920 (1 uke, uke 7), E1 MOT-210 (20 og 16 uker) | – |
| Scenario C | Kjøring på C (GIR-220 lager 0) | «Meldinger (4)»: E2 GIR-220 (1 uke, uke 9), E2 MOT-210, E2 VIN-920, så E1 MOT-210, også når `exceptions` kommer i fasitens rekkefølge | – |
| Skjul og vis | Trykk «Skjul», så «Vis» | Kortene skjules og vises, overskriften med N står, `aria-expanded` følger, fokus blir på knappen | – |
| Ingen meldinger | Tom `exceptions` | «Meldinger (0)» og «Ingen meldinger fra siste kjøring.» i nøytral tekst, uten «Skjul»/«Vis» | – |
| Ny kjøring | «Kjør MRP» lykkes | Meldingene byttes ut sammen med tabellen. Var seksjonen skjult, forblir den skjult | Feiler kjøringen, står forrige meldinger |
| Ingen kjøring, henter eller `latest` feiler | Som i 3.2 | Ingen meldingsseksjon | Som i 3.2 |
| Avvik i data | Vare mangler i `items`, ukjent `type`, `exceptions` mangler | Varenummeret alene, fortsatt som lenke. Ukjent type utelatt og ikke telt. Manglende liste som tom | – |

</frozen-after-approval>

## Code Map

- `frontend/src/pages/ProposalsPage.tsx` -- `ProposalsContent` får meldingsseksjonen før forslagsseksjonen når `run` finnes. Knappen, feillinja og bekreftelsen er uendret.
- `frontend/src/api/mrp.ts` -- typene `MrpResult`, `MrpException`, `LeadTimeExceedsHorizon`, `PastDueRelease`. Uendret.
- `frontend/src/mrp/proposals.ts` -- mønsteret med rene funksjoner og testfil følges.
- `frontend/src/mrp/scenarioA.testdata.ts` -- bygger kjøringen fra fasiten. Utvides med C (A med `on_hand` GIR-220 = 0, fasitfeltene og `exceptions` fra `expected.json` i fasitens rekkefølge), uten å kopiere fasiten.
- `frontend/src/styles/global.css:135-220` -- `card`, `tag--danger`, `tag--warning`. Nye klasser legges her.
- `frontend/src/pages/ProposalsPage.test.tsx` -- mønsteret for sidetester (`fetch`-mock, `cleanup`, jsdom per fil). Testene «ingen kjøring», «henter» og «latest feiler» finnes.
- `backend/src/rbe/db/repository.py` -- `read_input` leser `items` ved hver kjøring, så steget for C virker uten omstart.

## Tasks & Acceptance

**Execution:**
- [x] `frontend/src/mrp/messages.ts` + `.test.ts` -- rene funksjoner: rekkefølge, tekst for E1 og E2 med 1 i hvert ukefelt, og raden «Avvik i data». Tester for A og C fra fasiten -- FR-13, FR-14.
- [x] `frontend/src/mrp/MessagesSection.tsx` (+ `.css` ved behov), `global.css` -- seksjonen, kortene og «Skjul»/«Vis» -- UX-DR7, UX-DR19.
- [x] `frontend/src/pages/ProposalsPage.tsx` -- seksjonen over forslagene -- FR-16.
- [x] `frontend/src/mrp/scenarioA.testdata.ts`, `ProposalsPage.test.tsx` -- matriseradene:
  - «Scenario A»: merkelappen per kort og `href` for varelenken
  - «Scenario C», «Skjul og vis» (med at `aria-controls` peker på et element som finnes) og «Ingen meldinger»
  - «Ny kjøring», både når kjøringen lykkes og når den feiler
  - de eksisterende testene «ingen kjøring», «henter» og «latest feiler» utvides med at meldingsseksjonen mangler
- [x] `docs/testplan.md`, `deferred-work.md` -- stegene etter reglene over, og punktet fra 2.4 merket løst med vedtak 1 -- SM-2.

## Implementation Notes

- **Implementert av en subagent med bare specen.** Commit `db38c90` (kode, tester, testplan og `deferred-work.md`).
- **Kontroll etter implementeringen:** hele diffen er lest opp mot specen, og hver rad i matrisen har en test som har kjørt og bestått.
- **Utover specen:** klassen `.button-text` i `global.css` for «Skjul»/«Vis» (aksentfarge `#3F4A5A` på hvitt, god kontrast). Tabellen er flyttet ut i `ProposalsSection` i `ProposalsPage.tsx`. Kortene står i tre kolonner fra 900 px bredde. React-nøklene har indeksen lagt til, så to like meldinger ikke kolliderer.
- **jsdom og skjult tekst:** mellomrommet må stå som `{" "}` før `<span class="visually-hidden">`, ellers leser jsdom navnet som «Skjulmeldinger».
- **Steget for C** er prøvd mot en kopi av `rbe.db` og ga `1`. Den ekte databasen er ikke rørt.
- Frontend: 81 tester, build og Biome uten feil. Backend: 715 tester, 0 skipped.
- **Etter kodegjennomgangen:** 8 funn rettet i `7ae546a` (se Review Triage Log), blant annet nytt navn `scenarios.testdata.ts`. Frontend: 84 tester. Backend: 715 tester.
- **Thobias sin gjennomgang (`bmad-walkthrough`, PR #22):** Thobias gjennomførte de sju stegene for meldingene i testplanen i ekte nettleser mot ekte backend 2026-12-02, og alle virket. Claude kjørte kommandoene for scenario C og tilbake til A. Observasjonen hans står i PR #22: nye meldinger bak en skjult seksjon er lette å overse. Thobias valgte å føre det for story 5.2 i `deferred-work.md` og beholde vedtaket i matrisen. Ingen retting i koden.
- **Skjermbilde:** `docs/media/2026-12-02-forslag-og-meldinger.png`, fra Thobias sitt skjermbilde i ekte nettleser med scenario A. De fire øverste pikselradene fra nettleserrammen er beskåret bort, og bildet er komprimert fra 160 kB til 54 kB.

## Spec Change Log

- 2026-12-02: specen er om lag 1 900 tokens. Thobias valgte å holde den samlet, over grensen på 1 600 tokens.

## Review Triage Log

**Gjennomgang av specen før koden (2026-12-02, én subagent med adversarial, edge-case og verification-gap):** 14 funn, alle rettet i specen.

| # | Funn | Vurdering | Utfall |
|---|---|---|---|
| 1 | Fasitens rekkefølge for E2 i C er ikke kjernens (MOT-210 før GIR-220), så testdata fra fasiten gir feil rekkefølge | høy | Rettet: `messages.ts` sorterer selv, og matrisen tester fasitens rekkefølge inn |
| 2 | «Never» snakket om gruppering, i strid med vedtak 1 | middels | Rettet |
| 3 | Eksemplene brukte «Hovedmotor (MOT-210)», ikke navnet fra fasiten | lav | Rettet |
| 4 | Python-steget var uferdig, og uten `commit()` rulles endringen tilbake | høy | Rettet: ferdig kommando med forventet utskrift |
| 5 | Å slette `rbe.db` fjerner også kjøringene, og fila er låst mens backend kjører | lav | Rettet: tilbake til A med `on_hand=1` (justering av vedtak 3) |
| 6 | «Skjul»/«Vis» har uklart navn, og `aria-controls` kan peke på et element som er fjernet | middels | Rettet: skjult tekst, fast `id` og `hidden` |
| 7 | Knappen ved 0 meldinger og skjult tilstand etter ny kjøring var udefinert | middels | Rettet i matrisen |
| 8 | Om varenummeret alene fortsatt er en lenke | lav | Rettet: fortsatt lenke |
| 9 | Entall bare for `weeks_past_due` | lav | Rettet: én hjelper for alle ukefelt |
| 10 | Tastatur-AC uten test eller steg | middels | Rettet: steg i testplanen, AC-en flyttet dit |
| 11 | Tilstandene uten seksjon og «Ny kjøring» som feiler var ikke testet | middels | Rettet i oppgavelista |
| 12 | Merkelapp og lenke ikke testet på sidenivå | lav | Rettet |
| 13 | Gjentakelser og krav i Code Map (CLAUDE.md) | lav | Rettet: rutenettet flyttet til «Kortet», gjentakelser og AC om suiten strøket |
| 14 | Lukket union i `MrpException` kan ikke uttrykke avvikene | lav | Rettet: defensiv sjekk og cast i testene |

**Kodegjennomgang (2026-12-02, tre lag: Blind Hunter (BH), Edge Case Hunter (EC) og Verification Gap (VG)):** 22 funn, og ett fra Claude sin egen lesing (C). Ingen gjaldt specen eller intensjonen, så alle rettinger er patcher.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | VG | Mottaksuka som siste sorteringsnøkkel testes ikke. Å fjerne eller snu den består | middels | patch: testen sjekker rekkefølgen innenfor hver vare |
| 2 | EC, BH | Oppslaget i `items` finner arvede egenskaper («constructor») | lav | patch: `Object.hasOwn` |
| 3 | BH | «Fortsatt som lenke» for vare som mangler, er ikke testet på sidenivå | lav | patch: sidetest |
| 4 | BH | «Huskes ikke mellom sidebesøk» er ikke testet automatisk | lav | patch: sidetest med ny rendering |
| 5 | BH | Sidetesten for C sjekker ikke lenketeksten for GIR-220 | lav | patch |
| 6 | BH | `toContain("1 uke ")` er skjørt | lav | patch: regulært uttrykk |
| 7 | BH | `scenarioA.testdata.ts` har også C | lav | patch: nytt navn `scenarios.testdata.ts` |
| 8 | BH, C | Steg 7 i testplanen skriver ikke ut kommandoen, og steg 1 kaller VIN-920 «Vinduspakke» | lav | patch |
| 9 | EC, BH | Manglende `item` gir tom lenke til `/mrp/` | lav | avvist: kjernen gir alltid `item`, og rettingen krever en ny sperre |
| 10 | EC, EC, BH | Manglende eller ikke-numeriske tallfelt gir «NaN uker» og usikker sortering | lav | avvist: kjernen gir alltid tallene (AD-2), og rettingen krever nye sperrer. Specen ber bare om sjekk for ukjent `type` og manglende `exceptions` |
| 11 | EC | Fokus forsvinner når en ny kjøring gir 0 meldinger mens fokus står på «Skjul» | false | Fokus står på «Kjør MRP» når kjøringen startes, ikke på «Skjul» |
| 12 | EC | Skjult seksjon forblir skjult gjennom en kjøring med 0 meldinger | false | Det er oppførselen matrisen krever («Ny kjøring») |
| 13 | EC | `#messages-list` står ikke i DOM ved 0 meldinger | lav | avvist: ved 0 er det ingen knapp og ingen `aria-controls` som peker dit, og rettingen ville være å endre specen |
| 14 | BH | Sesjonslogg 974 hører ikke til story 3.3 | false | Thobias ba om at den skulle med i spec-commiten |
| 15 | BH | `.button-text` står ikke i specen, og kontrasten er usjekket | lav | avvist: rettingen er å endre specen. Står nå i Implementation Notes, og `#3F4A5A` på hvitt har god kontrast |
| 16 | BH | Implementation Notes er tom, og statusen avviker fra sprintstatus | lav | avvist: rettingen er å endre specen. Notatene er fylt ut, og sprintstatus settes til `review` i dokumentasjonscommiten |
| 17 | BH | Indeksen i React-nøkkelen bygger alle kort på nytt når rekkefølgen endres | lav | avvist: ubetydelig med noen få kort, og rettingen gjør koden mer kompleks |
| 18 | BH | Like E2 for samme vare og mottaksuke har ingen bestemt rekkefølge | false | Kjernen gir ett forslag per vare og mottaksuke, så to slike E2 kan ikke oppstå |

## Verification

**Commands:**
- `cd frontend && npm test && npm run build && npx biome check` -- expected: 0 feil, 0 skipped
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped

**Manual checks:**
- Gjennomfør stegene for `/forslag` i testplanen i ekte nettleser på `localhost:5173`, for A og C.
