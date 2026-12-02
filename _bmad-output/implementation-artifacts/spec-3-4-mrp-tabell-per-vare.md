---
title: 'Story 3.4: MRP-tabell per vare'
type: 'feature'
created: '2026-12-02'
status: 'done'
baseline_commit: '56149691cae726562f52f862463c30b3782b34a7'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `/mrp` og `/mrp/:vare` er plassholdere, så varelenkene fra forslag og meldinger fører ingen steder, og planleggeren ser ikke hvordan behov, lager og forslag henger sammen for en vare (FR-15).

**Approach:** Siden «MRP-tabell» med vareliste til venstre og tabellen for valgt vare til høyre, lest fra samme `latest`-kjøring som `/forslag`, med samme knapp, feillinje og bekreftelse.

## Boundaries & Constraints

**Always:**
- **Krav:** FR-15, UX-DR6, UX-DR9, UX-DR10, UX-DR21, UX-DR22, NFR-6, SM-2, R5 fra retrospektiven av epic 2 (tiltak 11). Test-id-er og commits viser til FR-nummeret.
- **Gjenbruk:** `RunMrpButton`, `useLatestRun`, `scenarios.testdata.ts`, klassene fra 3.2 og 3.3, `weekLabel`, `sourceLabel`, `isPastDue`, `weeks` og `compareText` (eksporteres). H1, siste kjøring, knapp, feillinje med «Prøv igjen» og bekreftelse trekkes ut av `ProposalsPage` til én felles komponent med H1-tekst og egen dokumenttittel. Testene for `/forslag` består uendret.
- **Tittel og fokus:** H1 er «MRP-tabell». Dokumenttittelen er «MRP-tabell: {vare} – Red Ball Express» når varen finnes i kjøringen, ellers «MRP-tabell – Red Ball Express». Valg i varelista og omdirigeringen fra `/mrp` flytter ikke fokus til H1 (flagg i `location.state`, som `PageTitle` leser).
- **Vareliste:** varene fra kjøringen, én gruppe «Nivå N» per `low_level_code` stigende, sortert på varenummer, med nummer og navn. Søkefeltet har etikett og filtrerer på nummer og navn uten hensyn til store og små bokstaver. Tomme grupper skjules. Hver vare er en lenke til `/mrp/:vare` med `aria-current="page"` og `accent-subtle` når valgt. Lista har ett Tab-stopp: valgt vare hvis den synes, ellers første synlige, og ingen når ingen synes. Pil opp/ned flytter fra varen som har fokus til forrige/neste synlige, også over grupper, velger den med `replace` og flytter fokus dit. Ytterst gjør pilene ingenting. Et søk som skjuler valgt vare, endrer ikke valget eller tabellen.
- **Tabellen:** H2 med nummer og navn, og linja «{type} · Ledetid {weeks} · {L4L | FOQ n} · Lavnivåkode n», der felt som mangler i eldre kjøringer vises som «–». Radene Bruttobehov, Åpne ordre, Beregnet lager, Nettobehov, Planlagt mottak og Planlagt frigivelse er `<th scope="row">`. Kolonnene «Før u1» og 1 til arraylengden er `<th scope="col">`, med skjult «Uke» foran tallet. Nuller vises tomme, unntatt i beregnet lager. «Før u1» har `surface-muted` og fylles bare i beregnet lager (`on_hand`) og planlagt frigivelse: summen av `planned_orders` med `isPastDue`, så frigivelsesukene stigende med `weekLabel` i parentes, for eksempel «2 (u−3, u0)». Rulleområdet har `tabindex="0"`, `role="region"` og `aria-label` «MRP-tabell for {vare}», og ruller sideveis ned til 1024 px.
- **Ruter:** `/mrp` sender med `replace` til første vare i lista. Varenummeret leses med `useParams` uten egen dekoding.
- **Vedtak 1 (Thobias, 2026-12-02): R5 løses i kjernen.** Hver vare får `past_due_requirements`: én oppføring `{parent, quantity}` per forelder, sortert på forelder, der `quantity` er summen av antall × mengde per over forelderens forslag med frigivelsesuke < 1 (R11). Tom liste ellers. Feltet føres i AD-2 som ekstrafelt og er ikke en identitetsnøkkel i AD-6. Fasitfeltene og beregningen av bruttobehov endres ikke. Er lista ikke tom, står under tabellen «Bruttobehovet i uke 1 omfatter {sum} fra forfalte forslag hos {A}», «{A} og {B}» eller «{A}, {B} og {C}», der hver forelder er «{id} ({quantity})» med id som lenke. Mangler feltet (eldre kjøring), vises ingen merknad.
- **Vedtak 2 (Thobias, 2026-12-02): specen holdes samlet**, over grensen på 1 600 tokens.
- **Testplan:** ny seksjon «MRP-tabell (`/mrp`), scenario A og D» i `docs/testplan.md` med samme kolonner: stegene for matrisen, et tastatursteg (Tab til søk, lista og rulleområdet, piler over en gruppegrense), et steg ved 1024 px, F5 på `/mrp` med «Hopp til innhold» som første Tab-stopp, og D: kjør fra prosjektroten mens backend kjører (utskrift `1`), trykk «Kjør MRP», sjekk `/mrp/PLT-900` og lenken til DEK-300, og tilbake med `week=12` og «Kjør MRP»:
  `uv run --no-project python -c "import sqlite3; c=sqlite3.connect('backend/data/rbe.db'); n=c.execute('UPDATE mps_lines SET week=4 WHERE hull_no=1').rowcount; c.commit(); print(n)"`
  Steg 8 under `/forslag`, steg 4 under meldingene og steg 3 under startsiden (`/mrp` blir `/mrp/RBE-000`) skrives om, med tom «Resultat».
- **Skjermbilde:** Thobias minnes på skjermbilde av MRP-tabellen for PLT-900 fra ekte nettleser i full skjerm (F11) når den virker: `docs/media/YYYY-MM-DD-mrp-tabell.png`.

**Never:**
- Frontend regner ikke MRP. Bare summering av forfalte forslag for «Før u1».
- Ingen endringsmarkering eller «Vis verdier fra forrige kjøring» (epic 5), og ingen endring i `testdata/`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| PLT-900 i A | `/mrp/PLT-900` | «Innkjøp · Ledetid 3 uker · FOQ 25 · Lavnivåkode 3», alle seks rader lik fasiten, «Før u1» 20 i beregnet lager og ellers tom, ingen merknad | – |
| MOT-210 i A | `/mrp/MOT-210` | «Før u1» i planlagt frigivelse «1 (u−8)». Beregnet lager «0» i uke 1–6, nettobehov tomt der | – |
| RBE-000 i A | `/mrp/RBE-000` | «Produksjon · Ledetid 2 uker · L4L · Lavnivåkode 0», ingen merknad | – |
| Eldre kjøring | Vare uten `source`, `lead_time_weeks`, `lot_sizing`, `past_due_requirements` | «– · Ledetid – · – · Lavnivåkode n», ingen merknad | – |
| Forfalte hos forelder (D) | Kjøring på D | PLT-900: bruttobehov 30 i uke 1, «Før u1» «25 (u−2)», merknad med DEK-300 (8), SEK-110 (18) og STY-310 (4). PRF-910: «… 30 fra forfalte forslag hos SEK-110 (30).» MOT-210: MAS-200 (1), fra frigivelsesuke 0 | – |
| `/mrp` | Kjøring finnes, også ved første lasting og rett etter «Kjør MRP» fra tom tilstand | Adressen blir `/mrp/RBE-000` uten nytt historikkpunkt, og fokus flyttes ikke | – |
| Søk | «PLATE», så «prf», så «xyz» | Bare PLT-900 under «Nivå 3». Så bare PRF-910. Så «Ingen varer passer søket.» | – |
| Søk skjuler valgt | PLT-900 valgt, søk «mot» | Tabellen for PLT-900 står. Tab-stoppet er MOT-210, og pil ned derfra gjør ingenting | – |
| Piltaster | Fokus på STY-310, pil ned | PLT-900 (Nivå 3) er valgt, adressen og tittelen følger, fokus står på PLT-900 og ikke på H1 | – |
| Ukjent vare | `/mrp/XYZ`, `/mrp/100%25` | Varelista og «Fant ikke varen XYZ.» (eller «… 100%.») i stedet for tabellen, uten feil | – |
| Ingen kjøring, henter, `latest` feiler | Som på `/forslag` | Tom tilstand med «Kjør MRP», «Henter …» eller feillinja, uten vareliste. Tittel uten vare | Som i 3.2 |
| Ny kjøring | «Kjør MRP» lykkes eller feiler | Tabellen og lista oppdateres, og valgt vare beholdes. Feiler den, står forrige tabell | Feillinje som i 3.2 |

</frozen-after-approval>

## Code Map

- `backend/src/rbe/mrp/plan.py:55-59` -- R11-løkka i `plan_items`. Bidraget per forelder registreres når `order.release_week < 1`. `ItemPlan` får feltet.
- `backend/src/rbe/mrp/types.py` (`ItemResult`), `run.py:35-61` (`run_mrp`) og `run.py:103` (`_item_to_dict`, som lister feltene for hånd) -- feltet føres inn i alle tre.
- `backend/tests/mrp/test_llc.py:31` (`EXTRA_KEYS`), `tests/api/test_mrp_run.py:83` -- mønsteret for ekstrafelt i resultat og API-svar.
- `ARCHITECTURE-SPINE.md:64` (AD-2) -- lista over ekstrafelt.
- `frontend/src/App.tsx` -- rutene `mrp` og `mrp/:vare` går fra `PlaceholderPage` til den nye siden.
- `frontend/src/pages/ProposalsPage.tsx` -- state for feillinje, bekreftelse og «Prøv igjen» trekkes ut. `ProposalsContent` viser mønsteret for `undefined`/`null`/kjøring.
- `frontend/src/components/PageTitle.tsx`, `navigation.ts:17` -- `isInAppNavigation` gir sant ved ny `location.key`, også ved `replace` ved første lasting.
- `frontend/src/mrp/proposals.ts` -- `weekLabel`, `isPastDue`, `sourceLabel`, `compareText` (linje 49, ikke eksportert). `messages.ts:28` -- `weeks(n)`.
- `frontend/src/mrp/scenarios.testdata.ts` -- `scenarioResult("D")` virker uendret. `past_due_requirements` for D settes for hånd, med de samme tallene som backendtesten.
- `frontend/src/styles/tokens.css` -- `surface-muted`, `accent-subtle`. Bare tokens i ny CSS.
- `key-screens.html:104` (UX-mappa) -- forbildet for oppsettet (vareliste ca. 210 px).

## Tasks & Acceptance

**Execution:**
- [x] `backend/src/rbe/mrp/plan.py`, `types.py`, `run.py` + `tests/mrp/test_plan.py`, `test_fixture_scenarios.py`, `tests/api/test_mrp_run.py` -- feltet etter vedtak 1. Hele lista sjekkes for PLT-900, PRF-910 og MOT-210 i D, tom liste for alle varer i A, syntetisk test med én forelder med to forfalte forslag (summert til én oppføring), og feltet i API-svaret -- FR-12, FR-15.
- [x] `ARCHITECTURE-SPINE.md` (AD-2) -- feltet etter vedtak 1.
- [x] `frontend/src/api/mrp.ts` -- valgfritt `past_due_requirements?` på `ItemResult`.
- [x] `frontend/src/mrp/mrpTable.ts` + `.test.ts` -- rene funksjoner for vareliste, filter, tabellrader, «Før u1», overskriftslinje og merknad. Syntetiske tester for flere forfalte uker med u0, og for én, to og tre foreldre -- FR-15.
- [x] `frontend/src/mrp/RunPanel.tsx` (navn fritt), `ProposalsPage.tsx`, `PageTitle.tsx` + test -- felles del, dokumenttittel og valg uten fokusflytting -- UX-DR6, UX-DR21.
- [x] `frontend/src/pages/MrpPage.tsx` (+ `.css`), `ItemList.tsx`, `MrpTable.tsx`, `App.tsx` -- siden -- FR-15, UX-DR9, UX-DR10, UX-DR22.
- [x] `frontend/src/pages/MrpPage.test.tsx` -- én test per matriserad, og at varelenkene fra `/forslag` og meldingskortene åpner tabellen -- FR-15.
- [x] `docs/testplan.md` -- stegene etter regelen over -- SM-2. Tiltak 11 i `sprint-status.yaml` settes til `done` i dokumentasjonscommiten.

**Acceptance Criteria:**
- Given tabellen for en vare, when den leses med skjermleser, then hver celle har rad- og kolonneoverskrift, og rulleområdet har navnet «MRP-tabell for» varen.

## Verification

**Commands:**
- `cd frontend && npm test && npm run build && npx biome check` -- expected: 0 feil, 0 skipped
- `cd backend && uv run python -m pytest` -- expected: alle består, 0 skipped

**Manual checks:**
- Stegene for `/mrp` i testplanen i ekte nettleser på `localhost:5173`.

## Implementation Notes

- **Implementert av en subagent med bare specen.** Commits `2ee6df2` (kjernen, API og AD-2) og `5afc2fe` (frontend, tester og testplan).
- **Kontroll etter implementeringen:** hele diffen er lest opp mot specen, og hver av de 12 radene i matrisen har en test som har kjørt og bestått.
- **Avvik fra Code Map:** komponenten heter `MrpItemTable.tsx`, fordi `MrpTable.tsx` og `mrpTable.ts` kolliderer på Windows, der filnavn ikke skiller store og små bokstaver. `ItemList.tsx` og `MrpItemTable.tsx` ligger i `frontend/src/mrp/` sammen med de andre MRP-komponentene.
- **Biome:** `tabIndex` på rulleområdet og `role="region"` har hver sin `biome-ignore` med begrunnelse, fordi et rullbart område må kunne nås med tastatur og ha et navn (UX-DR10).
- **Felles topp:** `RunPanel` og `RunContent` er trukket ut av `ProposalsPage.tsx`. Testene for `/forslag` er uendret og består.
- **Etter kodegjennomgangen:** 10 funn rettet i `c18d9ca` (se Review Triage Log), blant annet at `KEEP_FOCUS` ikke gjelder ved Tilbake/Fram. Frontend: 126 tester, build og Biome uten feil (84 før storyen). Backend: 720 tester, 0 skipped (715 før), `ruff check` og `ruff format --check` rene.
- **Thobias sin gjennomgang (`bmad-walkthrough`, PR #23):** Thobias kjørte de 15 stegene for `/mrp` og lenkene dit i testplanen i ekte nettleser mot ekte backend 2026-12-02, og alle var OK. Claude startet backend og frontend og kjørte kommandoene for scenario D og tilbake til A. Den gamle `rbe.db` ble flyttet til `rbe.db.bak` i stedet for å slettes. Observasjonen hans står i PR #23. Ingen retting i koden.
- **Skjermbilde:** `docs/media/2026-12-02-mrp-tabell.png`, fra Thobias sitt skjermbilde i ekte nettleser i full skjerm med scenario D (PLT-900 med merknaden). Uten nettleserramme og musepeker. Komprimert fra 113 kB til 40 kB.

## Spec Change Log

- 2026-12-02: specen er om lag 3 000 tokens etter vedtak 1. Thobias valgte å holde den samlet (vedtak 2).
- 2026-12-02: alle 19 funn fra gjennomgangen av specen er rettet (se Review Triage Log). Specen er om lag 2 900 tokens uten triageloggen.

## Review Triage Log

**Gjennomgang av specen før koden (2026-12-02, én subagent med adversarial, edge-case og verification-gap):** 19 funn, alle rettet i specen.

| # | Funn | Vurdering | Utfall |
|---|---|---|---|
| 1 | `_item_to_dict` lister feltene for hånd, så Code Map ledet feil | middels | Rettet i Code Map |
| 2 | Omdirigeringen fra `/mrp` flytter fokus til H1, også ved første lasting og etter «Kjør MRP» | høy | Rettet: uten fokusflytting, rad i matrisen og F5-steg i testplanen |
| 3 | Egen dekoding etter `useParams` dobbeltdekoder, og `%` kaster `URIError` | middels | Rettet: `useParams` uten egen dekoding, `/mrp/100%25` i matrisen |
| 4 | Pilene og tabellen når søket skjuler valgt vare | middels | Rettet: regel og rad i matrisen |
| 5 | Tab-stopp uten treff og piler over grupper | lav | Rettet i regelen om varelista |
| 6 | Tittel for ukjent vare og mens kjøringen hentes | lav | Rettet i regelen og matrisen |
| 7 | Nivå 0–3 var hardkodet | lav | Rettet: én gruppe per lavnivåkode |
| 8 | Én oppføring per forelder eller per forslag | middels | Rettet: per forelder, summert, med syntetisk test |
| 9 | Tekstform for én og to foreldre | lav | Rettet: regel for sammenføyning, PRF-910 i matrisen |
| 10 | Forholdet til AD-6 og epic 5 | lav | Rettet: ikke en identitetsnøkkel |
| 11 | Kjernetesten sjekket bare summen | høy | Rettet: hele lista for PLT-900, PRF-910 og MOT-210 (u0) |
| 12 | Unntaket for nuller i beregnet lager ble ikke testet | middels | Rettet: MOT-210 uke 1–6 |
| 13 | Søket prøvde verken bokstavstørrelse eller nummer | middels | Rettet: «PLATE» og «prf» |
| 14 | Overskriftslinja bare for PLT-900 | middels | Rettet: RBE-000 og eldre kjøring |
| 15 | Flere forfalte uker og u0 kan ikke testes mot fasiten | lav | Rettet: syntetisk test |
| 16 | Testplanen manglet steg 3 under startsiden, «Kjør MRP» og sjekkene for D | middels | Rettet i testplanregelen |
| 17 | MPS-override er unødvendig i testdataene, og tallene for D er håndskrevne | lav | Rettet: `scenarioResult("D")`, samme tall som backendtesten |
| 18 | `compareText` er ikke eksportert, og `PageTitle` trenger egen dokumenttittel | lav | Rettet |
| 19 | Tall og eksempler sto både i reglene og matrisen | lav | Rettet: eksemplene står bare i matrisen |

**Kodegjennomgang (2026-12-02, tre lag: Blind Hunter (BH), Edge Case Hunter (EC) og Verification Gap (VG)):** 22 funn. Ingen gjaldt specen eller intensjonen, så alle rettinger er patcher.

| # | Lag | Funn | Vurdering | Utfall |
|---|---|---|---|---|
| 1 | EC, BH | `KEEP_FOCUS` ligger i `history.state`, så Tilbake/Frem til en oppføring fra varelista eller omdirigeringen flytter ikke fokus til H1 | middels | patch: flagget gjelder ikke ved `POP`, med test |
| 2 | EC, BH | Tidlig retur for `keepFocus` hopper over `isInAppNavigation`, så `hasNavigated` settes ikke (F5, valg i lista, Tilbake) | middels | patch: `isInAppNavigation` kalles først, med test |
| 3 | VG, BH | Ingen test går fra en annen side til `/mrp`, mens steg 3 under startsiden viser til `MrpPage.test.tsx` | middels | patch: test for omdirigering med `replace` og fokus til H1 |
| 4 | BH | Merknadsteksten bygges både i `pastDueNoteText` og i JSX, så enhetstestene kan være grønne mens siden viser noe annet | lav | patch: én kilde til teksten |
| 5 | BH, VG | `D_PAST_DUE` sier at alle sju tallene er de samme som i backendtesten, men fire er ikke sjekket der | lav | patch: backendtesten sjekker hele lista for D (alle sju stemmer i dag) |
| 6 | BH | Grensen `release_week < 1` testes ikke | lav | patch: forslag med frigivelse i uke 1 telles ikke |
| 7 | BH | «Ny kjøring lykkes» viser ikke at lista bygges på nytt | lav | patch: testen utvides |
| 8 | EC, BH | `id="mrp-item-${id}"` i `aria-labelledby` brytes av mellomrom i varenummeret | lav | patch: `useId()` |
| 9 | EC, BH | Piltastene kaller `preventDefault` også med Alt/Ctrl/Meta/Shift | lav | patch: modifikatortaster slippes gjennom |
| 10 | BH | `itemPath` eksporteres fra en komponentfil | lav | patch: flyttet til `mrpTable.ts` |
| 11 | EC, BH | `/mrp` med en kjøring uten varer gir tomt innhold | lav | avvist: kjernen avviser ikke tomme varelister, men seed og epic 4 kan ikke gi en kjøring uten varer, og rettingen er en ny gren |
| 12 | EC | Tom kjøring gir «Ingen varer passer søket.» uten søk | lav | avvist: samme tilstand som 11 |
| 13 | EC, BH | Lenkene i merknaden flytter fokus til H1 | false | Å følge en lenke til en annen vare er et sidebytte, og fokus til H1 er oppførselen UX-DR21 krever. Bare valg i lista er unntatt |
| 14 | BH | Code Map nevner `MrpTable.tsx` og `pages/ItemList.tsx`, mens filene er `mrp/MrpItemTable.tsx` og `mrp/ItemList.tsx` | lav | avvist: rettingen er å endre specen. Avviket står i Implementation Notes |
| 15 | BH | Standardverdien `()` på `past_due_requirements` kan skjule at feltet ikke er ført videre | false | Testene for D går gjennom `run_mrp` og `result_to_dict` og ville feilet med tom liste |
| 16 | VG | `sum(...) <= gross_requirements[0]` er en svak sjekk | false | Sammenligningen av hele lista på linja før låser oppførselen (VG sa det selv) |
