# AI-logg

Kuratert logg over vesentlige KI-prompter og beslutninger under utvikling, til bruk for sporbarhet (jf. sensorveiledningens kriterium "Prosess og KI-styring"). Dekker implementasjonsfasen (kode, tester). Planleggingsfasen (brief, PRD, arkitektur, stories) spores i egne BMAD-artefakter under `_bmad-output/` (bl.a. `.memlog.md`-filer per dokument).

## Når og hvordan logge

Legg til én ny oppføring under **Logg** etter en KI-sesjon som endrer kode, tester eller planleggingsdokumenter på en måte som er verdt å spore — ikke for trivielle rettelser (typo, formatering). Commit loggoppføringen sammen med (eller i samme PR som) endringen den beskriver, slik at git-historikken og loggen følger hverandre. Siden commits allerede får en `Co-Authored-By: Claude`-linje, gir git-loggen (`git log`) i tillegg en automatisk oversikt over hvilke commits som hadde KI-involvering.

**Format per oppføring:**

```
## YYYY-MM-DD — Kort tittel på hva som ble gjort

- **Hvorfor**: Hvilket behov, tilbakemelding eller krav som utløste dette.
- **Prompt(er)**: Kort sammendrag av hva som ble spurt om (ikke nødvendigvis ordrett — nok til å forstå hensikten).
- **Verktøy/modell**: Hvilket KI-verktøy og modell (f.eks. Claude Code, Sonnet 5).
- **Endringer**: Hvilke filer/moduler som ble endret.
- **Verifisering**: Hvordan output ble kvalitetssikret (kjørt mot fasit, test, manuell gjennomlesning, code review).
- **Commit**: Kort hash eller melding for commit(ene) endringen hører til (fylles inn etter commit).
```

## Logg

## 2026-11-24 — Avgrenset v1-omfang i product brief

- **Hvorfor**: Faglærers tilbakemelding (`_bmad-output/.../tilbakemelding-product-brief.md`) påpekte at v1 var for stort for ett semester/én person, at suksesskriteriene ikke var testbare, og at Supabase gjorde appen avhengig av ekstern konto.
- **Prompt(er)**: Oppsummer tilbakemeldingen → anbefal neste steg → skriv ny Omfang-seksjon (v1 = flernivå BOM + MRP for ett testfartøy, trinn 2 = sikkerhetslager) → oppdater resten av briefen til å stemme med det nye omfanget → forenkle BOM i v1 til fast struktur uten alternativregler, og rett emnekode IBE130 → IBE160.
- **Verktøy/modell**: Claude Code (Sonnet 5).
- **Endringer**: `_bmad-output/planning-artifacts/briefs/brief-Red Ball Express-2026-09-16/brief.md` (Sammendrag, Løsningen, Hva gjør dette annerledes, Hvem dette tjener, Suksesskriterier, Omfang, Visjon), `addendum.md` (modul-merking v1/trinn 2/utenfor v1, emnekode).
- **Verifisering**: Manuell gjennomlesning for konsistens mot ny Omfang-seksjon og mot faglærers tilbakemelding, punkt for punkt. Ingen automatisert test — dette er et planleggingsdokument, ikke kode.
- **Commit**: `378d919` — Avgrens v1-omfang i product brief til flernivå BOM + MRP

## 2026-11-24 — Testfartøy med håndregnet MRP-fasit

- **Hvorfor**: Suksesskriteriene i briefen (korrekt BOM-eksplosjon, bestillingsforslag og exception-meldinger, synlig forplantning) krever en konkret, håndregnet fasit som MRP-logikken kan testes mot. Dette sto som åpent punkt etter forrige økt.
- **Prompt(er)**: Lag et testfartøy med fast BOM på tre–fire nivåer (inkl. hovedmotor med lang ledetid) og en enkel MPS. Regn ut en komplett MRP-tabell for hånd (nettobehov, bestillingsforslag med ledetidsoffset, minst én exception). Dokumenter som fasit-fil med format og plassering valgt ut fra repoets struktur, og si fra om uklarheter i briefen.
- **Verktøy/modell**: Claude Code (Opus 5.5).
- **Endringer**: `testdata/testfartoy-v1/` (ny: `README.md` med konvensjoner R1–R10, BOM, MPS og beregning steg for steg for scenario A/B/C; `input.json`; `expected.json`). Lenker lagt til i `README.md` og i Omfang-seksjonen i `brief.md`.
- **Verifisering**: Håndregning vist steg for steg i fasiten. `expected.json` kryssjekket mot et uavhengig engangsskript (Node, ikke committet) som beregner MRP fra `input.json`: alle tre scenarier stemmer, og massebalansen går opp per vare. Skriptet ble selv testet ved å legge inn en bevisst feil i fasiten, som det fanget. Tabellene i README er gjengitt fra `expected.json`, slik at de ikke kan sprike fra JSON-en.
- **Commit**: `94a6c10` — Legg til testfartøy med håndregnet MRP-fasit for v1

## 2026-11-24 — PRD for v1, utvidet fasit (scenario D og E)

- **Hvorfor**: Neste BMAD-steg etter brief og fasit. PRD-en skulle avgjøre de åpne spørsmålene fra fasiten og gjøre akseptansekriteriene testbare mot den.
- **Prompt(er)**: Rett motoreksempelet i briefen → lag PRD med `bmad-prd` (rask vei). Brukeren ba om forslag med begrunnelse til ni beslutninger og godtok dem. Brukeren stilte så oppfølgingsspørsmål: når scenario D skal regnes ut (svar: nå), hvordan BOM kan justeres (variant b: mengde per, ledetid og partiregel, FR-18) og om teknologivalget bør utsettes (ja, til arkitekturen). Videre: hvor mange komponenter MRP-en håndterer (førte til en skalatest i NFR-3) og om 2-sekunderskravet var nødvendig (nei, fjernet). Til slutt avslutning med kvalitetssjekk.
- **Verktøy/modell**: Claude Code (Opus 5.5), BMAD-skill `bmad-prd`.
- **Endringer**: `_bmad-output/planning-artifacts/prds/prd-Red Ball Express-2026-11-24/` (`prd.md` med FR-1–FR-18, NFR-1–7, SM-1–4 og SM-C1–2; `addendum.md`; `.memlog.md` med alle beslutninger). `testdata/testfartoy-v1/` (regel R11, scenario D og E). Motoreksempelet i `brief.md` er rettet.
- **Verifisering**: Scenario D og E er regnet ut for hånd og kryssjekket mot det uavhengige kontrollskriptet (alle fem scenarier stemmer). Kontrollskriptet ble utvidet med R11 og BOM-overstyring. PRD-en er sjekket mot BMADs kvalitetsrubrikk. Det avdekket blant annet at FR-17 ikke definerte når et bestillingsforslag er «det samme» uten pegging, og det er rettet. KI-forslag som ble justert av brukeren: en BOM som bare kunne vises, ble til en BOM som kan justeres, og det faste 2-sekunderskravet ble fjernet.
- **Commit**: `7cb8d9a`, `f50d19f`, `ba85817`, pluss avslutnings-commiten som inneholder denne oppføringen.

## 2026-11-24 — Faste regler for AI-logg, commits og sporbarhet i CLAUDE.md

- **Hvorfor**: Brukeren spurte om logging og sporbarhet skjer automatisk. Det gjorde det bare delvis: sesjonsloggen, Co-Authored-By og BMADs .memlog. AI-logg, commits og FR-referanser avhang av at det sto i hver prompt.
- **Prompt(er)**: «Hva må jeg gjøre for å sørge for at loggføring og sporbarhet blir gjennomført? Skjer det automatisk?» → oversikt over hva som er automatisk og ikke, med fire forslag → brukeren valgte å utvide CLAUDE.md. Forslagene om en Stop-hook og branch/PR per story ble ikke valgt nå.
- **Verktøy/modell**: Claude Code (Opus 5.5).
- **Endringer**: `CLAUDE.md` har fått tre nye seksjoner: AI-logg, Commits og Sporbarhet fra krav til kode.
- **Verifisering**: Manuell gjennomlesning mot sensorveiledningens kriterium 1 (sporbar KI-bruk, commit-historikk, sammenheng mellom plan og kode) og mot PRD-ens NFR-7.
- **Commit**: `1f44523` — Legg regler for AI-logg, commits og sporbarhet i CLAUDE.md

## 2026-11-24 — Arkitektur for v1 og teknologivalg

- **Hvorfor**: Neste BMAD-steg etter PRD-en. Teknologivalget (database, frontend, prosjektstruktur) sto som åpent spørsmål i PRD-en og i `issues.md`, og faglærer hadde anbefalt det enkleste for sensor.
- **Prompt(er)**: Les issues, sesjonslogger, PRD, addendum, memlog, fasit og brief → lag arkitekturen med `bmad-architecture`. Brukeren ba om forslag med kort begrunnelse til åtte konkrete beslutninger (database, frontend, mappestruktur, ren MRP-kjerne og tester, testdata uten kopi, lagring av kjøringer for FR-17, innlogging, verktøy og oppstart med eller uten Docker) og presiserte: «Ikke ta valgene for meg», hold det så enkelt som v1 krever, og si fra om noe i PRD-en er uklart i stedet for å anta. KI-en la fram forslag med alternativer og to uklarheter i PRD-en. Brukeren ba KI-en lese CLAUDE.md på nytt før svaret, og godtok deretter alle forslagene. Den nye regelen der om å føre avvik tilbake i planleggingsdokumentet førte til at presiseringene ble skrevet inn i PRD-en, ikke bare i arkitekturen.
- **Verktøy/modell**: Claude Code (Opus 5.5), BMAD-skill `bmad-architecture`.
- **Endringer**: Ny mappe `_bmad-output/planning-artifacts/architecture/architecture-Red Ball Express-2026-11-24/` med `ARCHITECTURE-SPINE.md` (paradigme, AD-1–AD-11, konvensjoner, stack, strukturfrø, kart fra krav til arkitektur, utsatte beslutninger), `.memlog.md` (alle beslutninger og forkastede alternativer) og `reviews/review-gate.md`. Hovedvalg: SQLite uten migreringer, FastAPI + Vite/React-SPA, fasiten som eneste kilde til testdata, uforanderlige MRP-kjøringer med endringer beregnet i kjernen, sesjonscookie og ingen Docker. PRD: FR-8 (MPS-linjer bare for nivå 0-varen, byggenummer ≥ 1) og FR-17 («Før u1»-kolonnen regnes som celler) presisert, og §9 lukket.
- **Verifisering**: Alle versjoner i stacken ble hentet fra npm og PyPI samme dag, i stedet for fra modellens treningsdata. `lint_spine.py` ga 0 funn. Kvalitetssjekken ble kjørt sekvensielt i økta (ikke som uavhengige subagenter): avstemming mot PRD, addendum, fasit og brief, versjonssjekk, og en kritisk gjennomgang som prøvde å bygge to enheter som følger alle reglene, men likevel ikke passer sammen. Den fant seks hull i KI-ens eget utkast, som ble rettet før status `final`. Blant dem: «tom database» var udefinert, formen på endringsdata for FR-17 manglet, og det var uklart om backend eller frontend lager meldingstekst.
- **Commit**: `e416be1` — Legg til arkitektur for v1 med teknologivalg; `010d7e7` — Presiser FR-8 og FR-17 i PRD etter arkitekturen; pluss commiten som inneholder denne oppføringen.

## 2026-11-24 — Opprydding av åpne punkter etter arkitekturen

- **Hvorfor**: Brukeren ba om å løse de åpne punktene i `issues.md`.
- **Prompt(er)**: «Løs issues». KI-en løste TypeScript-punktet selv. For `technology.md` stoppet KI-en og spurte, fordi fila var lagt inn av en annen person (Bård Pettersen). Brukeren valgte å flytte og merke den i stedet for å flytte den ut av repoet. UX-skissene og branch/PR per story ble bevisst stående åpne etter brukerens valg.
- **Verktøy/modell**: Claude Code (Opus 5.5).
- **Endringer**: Arkitekturens Stack-rad for TypeScript er bekreftet mot `create-vite` 9.3.4 (`react-ts` setter `typescript ~7.0.2`). `technology.md` er flyttet til `_bmad-output/planning-artifacts/referanser/technology-pytagoras.md` med en merknad, og lenken i PRD-addendum er oppdatert.
- **Verifisering**: Malens `package.json` ble lest fra npm-pakken (lastet ned til scratchpad, ikke kjørt). `lint_spine.py` ga 0 funn etter endringen. `grep` bekreftet at ingen andre lenker pekte på den gamle stien.
- **Commit**: `75255cd` — Bekreft TypeScript-versjon i arkitekturens stack mot Vite-malen; `e3e2bd6` — Flytt Pytagoras-dokumentet til referanser og merk det; pluss commiten som inneholder denne oppføringen.

## 2026-11-24 — Regel om påminnelser for skjermbilder og video i CLAUDE.md

- **Hvorfor**: Sensorveiledningen bruker skjermbilder og video i repoet som dokumentasjon av design og funksjonalitet, og som reserve hvis appen ikke lar seg kjøre. Samtidig trekker den for store binærfiler. Brukeren ønsket å bli minnet på dette til riktig tid.
- **Prompt(er)**: «Jeg ønsker en regel som minner meg på å ta skjermbilder/videoer når det er riktig tidspunkt, ref. sensorveiledning.»
- **Verktøy/modell**: Claude Code (Opus 5.5).
- **Endringer**: `CLAUDE.md` har fått seksjonen «Skjermbilder og video». Den angir fem tidspunkter (første gang et skjermbilde virker, UX-skisser, en kjerneflyt som virker fra start til slutt, README, før innlevering), at filene lagres i `docs/media/` med datofilnavn, at videoer skal være små og komprimerte, og at påminnelser som ikke er fulgt opp, føres som åpent punkt.
- **Verifisering**: Manuell gjennomlesning mot sensorveiledningen: kriterium 4 (spor av designarbeid), kriterium 6 (README med skjermbilde), kriterium 7 (ingen store binærfiler) og kapittel 3 (skjermbilder og video som reserve).
- **Commit**: `d2c83cd` — Legg til regel om påminnelser for skjermbilder og video i CLAUDE.md

## 2026-11-24 — UX for v1: design og opplevelse

- **Hvorfor**: Neste BMAD-steg etter arkitekturen. Arkitekturen hadde utsatt visuelt uttrykk, komponentbibliotek og skjermbildenes oppbygging til UX, og skisser av skjermbildene sto som åpent punkt (faglærers tilbakemelding, sensorkriterium 4).
- **Prompt(er)**: `bmad-ux` på coaching-vei. Brukerens utgangspunkt: «rent design, behagelig og profesjonell fargepalett, svært enkelt å finne frem, ikke mange komponenter som kjemper om oppmerksomheten». KI-en viste alternativer som HTML-skisser, og brukeren valgte i hver runde. Eksempler på at brukeren styrte eller rettet KI-forslag:
  - Valgte først designretning A, men byttet til C («mest oversiktlig»).
  - Ba om en logo med symbolikk fra konvoioperasjonen i 1944. Valgte konsept 3, ba om flere varianter og valgte 3c. Valgte fontpar 7 (Manrope), selv om det fjernet serif-preget fra C.
  - Innførte prinsippet «farger skal ha betydning» (rød = varsel, grønn = forbedring). Rettet KI-ens utkast til fargekart: E1 skal være rav, og «noe som er nøytralt trenger ikke farge», i stedet for KI-ens forslag om blått for nøytrale endringer.
  - Valgte at en forverret melding skal vises som én melding («forverret: 9 → 11 uker»). Det avviker fra PRD FR-17 og ble ført tilbake.
  - Krevde en rolig startside som mellomledd for å unngå overstimulering, og at «Kjør MRP» bare vises der det er relevant.
  - Ville ha et ekte fotografi av havet, helst fra Norge, i stedet for KI-ens illustrasjon.
- **Verktøy/modell**: Claude Code (Opus 5.5), BMAD-skill `bmad-ux`. Én web-fetch-subagent for å sjekke lisens på bilder fra Unsplash.
- **Endringer**: Ny mappe `_bmad-output/planning-artifacts/ux-designs/ux-Red Ball Express-2026-11-24/`:
  - `DESIGN.md`: tokens, palett A «Varm skifer» med fast fargebetydning, Manrope og komponenter.
  - `EXPERIENCE.md`: navigasjon med adresser, endringsmarkering med paringsregel, tone, tilstander, tastatur, tilgjengelighet, UJ-1 og UJ-2.
  - `mockups/key-screens.html`, `mockups/logo-3c.svg` og `mockups/favicon.svg`.
  - `imports/` med havbilde fra Stavanger (Oleksii Topolianskyi, Unsplash-lisens, WebP 270 KB) og `KILDER.md`.
  - `.working/` med alle skissene, `reviews/` og `.memlog.md`.

  PRD FR-17 og arkitekturens AD-6 er oppdatert med paringsregelen. Arkitekturen har også fått `@fontsource/manrope` 5.3.0 og `docs/media/`.
- **Verifisering**:
  - Kontrasten for alle tekstpar ble beregnet etter WCAG (minst 4,5:1).
  - Lisensen for bildet ble sjekket på bildesiden. Et Unsplash+-bilde (betalt) ble forkastet.
  - Avstemmingen mot kildene fant at designprinsippet «synlig dataflyt» fra brief-addendumet manglet. Det ble lagt inn.
  - Brukeren valgte en kvalitetssjekk med rubrikk og tilgjengelighet. Den ble kjørt sekvensielt i økta, ikke som uavhengige subagenter. Den fant feil i KI-ens eget utkast: kanten på felt hadde for lav kontrast (1,77:1 mot kravet 3:1), forrige verdi i endrede celler var bare tilgjengelig ved hover, og 13 komponenter manglet visuell spesifikasjon. Alt ble rettet før status `final`.
- **Commit**: `22d7f65`, `5469fad`, `2dbc212`, `e08f920`, `17d50ef`, pluss commiten som inneholder denne oppføringen.

## 2026-11-24 — Skjermbilde av UX, ny medieregel og bildekreditering

- **Hvorfor**: Åpne punkter etter UX-økten: skjermbilde av nøkkelskjermbildene til `docs/media/` og kreditering av fotografen.
- **Prompt(er)**: «Må jeg ta skjermbilder eller kan du gjøre det?» og «Må vi kreditere fotografen?». KI-en svarte at den kan ta skjermbilder med Edge uten vindu, men ikke en naturlig video, og at Unsplash ikke krever kreditering. Brukeren valgte at KI-en tar skjermbildene, at regelen i CLAUDE.md endres tilsvarende, og at krediteringen blir en kort linje i README. Brukeren venter med video til appen kjører.
- **Verktøy/modell**: Claude Code (Opus 5.5). Microsoft Edge headless og Pillow.
- **Endringer**: `docs/media/2026-11-24-ux-nokkelskjermbilder.png` (ny). `CLAUDE.md`: Claude tar skjermbilder selv, brukeren tar video. `README.md`: bildekreditering, og UX er lagt til blant planleggingsdokumentene.
- **Verifisering**: Skjermbildet ble sett over før commit. Fotografi og fonter var lastet inn, alle sider kom med, og bildet er beskåret til innholdet og komprimert til 337 KB.
- **Commit**: `d2045f6`, `0000522`, `094ad9d`, pluss commiten som inneholder denne oppføringen.

## 2026-11-24 — Epics og stories for v1

- **Hvorfor**: Neste BMAD-steg etter PRD, arkitektur og UX. Implementasjonen skal kunne gjøres story for story, med én branch og én pull request per story, og hver FR skal kunne spores til story og test (NFR-7, SM-4).
- **Prompt(er)**: Lag epics og stories med `bmad-create-epics-and-stories`. Brukeren ba om forslag med kort begrunnelse og ville ta valgene selv. Seks punkter skulle avgjøres: inndeling og rekkefølge, størrelse på stories, akseptansekriterier, sporbarhet fra FR til story til test, hvor enkelttestene og dokumentene hører hjemme, og når skjermbilder og video skal tas. Uklarheter skulle meldes og føres tilbake.
- **Verktøy/modell**: Claude Code (Opus 5.5), BMAD-skillene `bmad-create-epics-and-stories` og `bmad-advanced-elicitation` (pre-mortem og gjennomgang av grensetilfeller).
- **Endringer**:
  - `_bmad-output/planning-artifacts/epics.md` (ny): 6 epics og 27 stories, kravoversikt med 22 UX-krav, sporbarhetstabell og medieplan.
  - PRD: FR-8 (unikt byggenummer) og SM-2 (testplanen dekker også UJ-1 og UJ-2).
  - Arkitektur: AD-6 (revisjonsteller `input_revision`), AD-7 og ER-diagrammet.
  - EXPERIENCE.md: en utdatert setning om FR-17 er rettet.
- **Verifisering**:
  - Akseptansekriteriene for FR-17 ble regnet mot `expected.json` før de ble brukt: A→B gir 11 nye og 11 fjernede forslag, A→C 1 og 0, A→E 6 og 4.
  - Et skript sjekket at hver FR og hver UX-DR er dekket av minst én story, og at ingen story viser til en senere story. Det fant én henvisning framover (1.5 → 4.2), som ble rettet.
- **Brukerens styring av KI-forslagene**:
  - Brukeren godtok anbefalingene om rekkefølge (skjelettet først), sammenslåing av BOM og redigering, revisjonsteller og utvidet SM-2.
  - Brukeren påpekte at KI-en skrev forslaget på engelsk selv om prosjektet er satt opp på norsk.
  - Brukeren spurte hvorfor KI-en ikke brukte Python. Den hadde byttet til Node fordi `python` på PATH bare var Store-aliaset, men skulle brukt Python via uv.
  - Pre-mortem fant at story 3.2 var for stor, og den ble delt i to.
  - Gjennomgangen av grensetilfeller avdekket at PRD-en ikke sa noe om duplikate byggenumre. Brukeren valgte å avvise duplikater.
  - KI-en sa først at det var 24 stories. Det riktige tallet med inndelingen brukeren godkjente var 26, og 27 etter delingen.
- **Commit**: `1038d5d`, `144175a`, `e0ab294`, `e0cede3`, pluss commiten som inneholder denne oppføringen.

## 2026-11-24 — Sprintstatus for v1

- **Hvorfor**: Sjekke at planene er klare for implementasjon, og lage sporingsfila for stories før første story bygges.
- **Prompt(er)**: «Fortsett» etter epics og stories. Det startet `bmad-sprint-planning` med full flyt: sjekk av om planene er klare, og deretter generering av statusfila.
- **Verktøy/modell**: Claude Code (Opus 5.5), BMAD-skill `bmad-sprint-planning` (skriptet `sprint_plan.py`).
- **Endringer**: `_bmad-output/implementation-artifacts/sprint-status.yaml` (ny): 6 epics og 27 stories i backlog, og retrospektiver som valgfrie.
- **Verifisering**:
  - Klar-sjekken ga PASS. Krav og beslutninger kan spores fram til stories, ingen story viser til en senere story, og arkitektur- og UX-beslutningene stories bygger på, er skrevet ned.
  - Skriptet validerte fila etter skriving. De tre advarslene gjaldt overskrifter som ikke er epics (dekningskart, epic-liste, sporbarhet), og de ble ignorert med vilje.
  - Skriptet kunne ikke startes via uv sitt skriptmiljø (Windows: «Ingen tilgang»). Det ble kjørt med `uv run --no-project --with ruamel.yaml python`.
- **Commit**: `d6c0931`, pluss commiten som inneholder denne oppføringen.

## 2026-11-24 — Story 1.1: backend-oppsett med helsesjekk og konfigurasjon

- **Hvorfor**: Første story i epic 1. Sensor skal kunne starte backend og kjøre testene med én kommando hver, uten manuelt oppsett og uten hemmeligheter i repoet (NFR-1, NFR-2, AD-9–AD-11).
- **Prompt(er)**: «Les spec-1-1-backend-oppsett-med-helsesjekk-og-konfigurasjon.md og implementer den. Specen er eneste sannhetskilde.» Specen fastsatte blant annet versjoner, stier, at tom `RBE_SESSION_SECRET` regnes som manglende, `basicConfig` i stedet for `dictConfig`, og demobrukeren `demo`/`demo` (Thobias' beslutning).
- **Verktøy/modell**: Claude Code (Opus 5.5), som underagent fra `bmad-build`.
- **Endringer**: Nytt uv-prosjekt `backend/` (`pyproject.toml`, `.python-version`, `uv.lock`, `.env.example`), `src/rbe/config.py`, `src/rbe/main.py`, `src/rbe/api/health.py`, `tests/test_config.py`, `tests/api/test_health.py`. `.gitignore` har fått `backend/data/`.
- **Verifisering**:
  - `uv lock` løste alle festede versjoner mot Python 3.14.7.
  - AST-sjekken av at bare `config.py` leser miljøet ble prøvd med en forbudt import lagt inn midlertidig, og den feilet som den skulle.
  - `GET /api/health` svarte `{"status":"ok"}`, og advarselen om tilfeldig nøkkel kom i loggen.
  - `git check-ignore` bekreftet at `backend/.env` og `backend/data/` ikke spores.
  - **Gjennomgang av specen før godkjenning:** to runder med en subagent ga 15 funn, og alle ble tatt inn etter brukerens valg. Eksempler: `[build-system]` manglet, og `import rbe` ville derfor feilet i testene. En lokal `.env` kunne lekke inn i testene. Logging med `dictConfig` ville slått av loggeren som testene sjekker.
  - **Gjennomgang av koden etterpå:** tre uavhengige lag (blind-hunter, edge-case-hunter, verification-gap) ga 24 funn. 10 ble rettet i `ec068af`, blant annet at standardplasseringen av `.env` og advarselen ved oppstart ikke var testet. 2 er utsatt til story 1.3 i `deferred-work.md`, og 12 ble avvist med begrunnelse i specens triagelogg.
  - Til slutt består 15 tester, og ruff gir 0 funn.
  - **Avvik:** på denne maskinen nekter Windows å kjøre filer som uv lager (`uv venv`, `pytest.exe`, `fastapi.exe`: os error 5). Løsningen var å lage `backend/.venv` med Pythons egen `venv` og bruke `uv run python -m pytest` og `uv run python -m fastapi dev`. `uv run pytest` og `uv run fastapi dev` slik de står i README-flyten, er ikke prøvd ennå. Det må gjøres på en annen maskin senest i story 1.7.
- **Commit**: `5202b6c`, `95fb071`, `29711fa`, `ec068af`, pluss commiten som inneholder denne oppføringen.

## 2026-11-26 — Story 1.2: kjernens datatyper og fasitparser

- **Hvorfor**: Seed (story 1.3) og fasittestene i epic 2 trenger testfartøyets inndata som kjernens egne typer, lest direkte fra `testdata/testfartoy-v1/input.json`, slik at app og fasit ikke kan sprike (FR-2, AD-4). MRP-kjernen skal være ren fra første linje (AD-1, AD-2).
- **Prompt(er)**: «Les spec-1-2-kjernens-datatyper-og-fasitparser.md og implementer den. Specen er eneste sannhetskilde.» Specen fastsatte typene og feltnavnene, reglene for override, hvilke feil som skal gi `FixtureError`, og lista over forbudte importer og kall i `rbe.mrp`.
- **Verktøy/modell**: Claude Code (Opus 5.5), som underagent fra `bmad-build`.
- **Endringer**: `backend/src/rbe/mrp/__init__.py` og `types.py` (nye, frosne inndatatyper), `backend/src/rbe/fixture.py` (ny, `load_input` og `FixtureError`), `backend/tests/conftest.py` (fixturene `fixture_dir` og `input_path`), `backend/tests/test_fixture.py` og `backend/tests/mrp/test_core_is_pure.py` (nye).
- **Verifisering**:
  - 65 tester består (27 nye for parseren, 23 for renhetstesten), og `ruff check` og `ruff format --check` gir 0 funn.
  - Scenario A sammenlignes felt for felt med `input.json`, og B–E sjekkes som «A pluss overstyringen» med `dataclasses.replace`.
  - Renhetstesten ble prøvd med en midlertidig `import pathlib` i `rbe/mrp/types.py`. Den feilet med `{'rbe.mrp.types': ['import pathlib (forbudt)']}`, og linjen ble fjernet før commit.
  - En test skanner `src/rbe` for varenumrene i fasiten og finner ingen.
  - **Utover specen:** parseren avviser også ukjente override-nøkler, feil felttyper, ukjent partiregel eller varetype og scenarioer i ring. Det står i specens Implementation Notes.
  - **Gjennomgang av koden etterpå:** tre uavhengige lag (blind-hunter, edge-case-hunter, verification-gap) ga 12 funn etter sammenslåing. 6 ble rettet i `2329d35`:
    - flere av avvisningene parseren gjorde, var ikke testet, og kunne fjernes uten at noen test feilet
    - et feilstavet `overide` på scenarionivå ga stille en kopi av A
    - renhetsvakten slapp gjennom `builtins`, `importlib`, `__import__`, `eval` og `exec`

    6 ble avvist med begrunnelse i specens triagelogg, blant annet full validering av grunndataene. Den hører til API-et (AD-7) og kjernen (story 2.1).
  - Til slutt består 78 tester, og ruff gir 0 funn.
  - Specen ble godkjent uten egen gjennomgang. Brukeren valgte å beholde den samlet selv om den var på omtrent 2000 tokens.
- **Commit**: `38f2ef1`, `852af8a`, `cdf0bb9`, `2329d35`, pluss commiten som inneholder denne oppføringen.

## 2026-11-26 — Story 1.3: database og seed ved tom database

- **Hvorfor**: Sensor skal møte testfartøyet og demobrukeren uten å legge inn noe selv, og passordet skal ikke lagres i klartekst (FR-2, FR-1, AD-4, AD-5).
- **Prompt(er)**: «Les spec-1-3-database-og-seed-ved-tom-database.md og implementer den. Specen er eneste sannhetskilde.» Specen fastsatte tabellene, rekkefølgen i oppstarten og I/O-matrisen. Brukeren hadde på forhånd besluttet at et endret demopassord skal oppdatere hashen ved oppstart (alternativ b), så databasefila aldri må slettes for å bytte passord.
- **Verktøy/modell**: Claude Code (Opus 5.5), som underagent fra `bmad-build`.
- **Endringer**: `backend/pyproject.toml` og `uv.lock` (`sqlalchemy==2.1.9`, `pwdlib[argon2]==0.4.2`), ny pakke `backend/src/rbe/db/` (`models.py`, `session.py`, `seed.py`, `repository.py`), `backend/src/rbe/main.py` (`lifespan` som kjører oppstarten og legger engine og sessionmaker på `app.state`) og `backend/tests/api/test_seed.py` (ny).
- **Verifisering**:
  - 87 tester består (9 nye), og `ruff check` og `ruff format --check` gir 0 funn. Testene dekker alle radene i I/O-matrisen mot en midlertidig SQLite-fil i en mappe med mellomrom som ikke finnes på forhånd.
  - `read_input` sammenlignes med `load_input(..., "A")` etter at begge er sortert likt. Fasiten har ikke varene og BOM-linjene sortert, mens specen krever at `read_input` sorterer på id og (forelder, barn).
  - Backend ble startet to ganger lokalt (`uv run python -m fastapi run`). Første gang logget den seed av scenario A og opprettelse av demobrukeren, andre gang «Databasen har allerede data» og at demobrukeren finnes. `backend/data/` ble slettet etterpå.
  - SQLite håndhever fremmednøklene (`PRAGMA foreign_keys=ON`). Etter gjennomgangen er dette testet, og orkestratoren har sjekket at testen feiler når pragmaet fjernes.
  - **Gjennomgang av koden etterpå:** tre uavhengige lag ga 17 funn etter sammenslåing.
    - 5 ble rettet i `d6fbc6b`: fremmednøklene var ikke testet, og testene brukte en engine uten pragmaet. Testen for manglende fasit traff mappenavnet i testen i stedet for feilmeldingen. Testene kunne lese en lokal `.env`. Grenen «unchanged» og loggtekstene var ikke testet, og nå brukes `verify_and_update`.
    - 1 er utsatt til story 4.6 i `deferred-work.md`: en gammel databasefil må gi en tydelig melding når skjemaet endres.
    - 11 ble avvist med begrunnelse i specens triagelogg.
  - Til slutt består 89 tester, og ruff gir 0 funn.
  - **Brukerens styring:** KI-en foreslo i specen to måter å håndtere et endret demopassord på. Brukeren spurte hvorfor databasefila måtte slettes med alternativ a), og valgte b) etter forklaringen: hashen synkroniseres ved oppstart. AD-5 i arkitekturen er presisert tilsvarende (`0830903`).
  - Ingen skjermbilder, fordi storyen ikke har noe brukergrensesnitt.
- **Commit**: `0830903` (AD-5), `5bc79c3`, `1746ff5`, `05daff7`, `d6fbc6b`, pluss commiten som inneholder denne oppføringen.

## 2026-11-26 — Story 1.4: innlogging i backend

- **Hvorfor**: Hvem som helst som nådde backend, kunne lese alt API-et ga. Planleggeren skal logge inn og ut med demobrukeren, og alle `/api`-ruter utenom innlogging og helsesjekk skal avvise uinnloggede (FR-1, AD-8).
- **Prompt(er)**: «Les spec-1-4-innlogging-i-backend.md og implementer den. Specen er eneste sannhetskilde.» Specen fastsatte cookien (`rbe_session`, 8 timer, SameSite=Lax), endepunktene, feilmeldingene, dummy-hashen ved ukjent brukernavn og at `require_user` settes på ruterne, ikke på hver rute.
- **Verktøy/modell**: Claude Code (Opus 5.5), som underagent fra `bmad-build`.
- **Endringer**: `backend/pyproject.toml` og `uv.lock` (`itsdangerous==2.2.0`), nye `backend/src/rbe/api/deps.py` (`get_session`, `require_user`, `current_user`) og `api/auth.py` (`public_router` med innlogging, `router` med utlogging og `me`), `backend/src/rbe/main.py` (`SessionMiddleware` og rutere), `backend/tests/conftest.py` (`client`, `logged_in_client`), nye `tests/api/test_auth.py` og `tests/api/test_routes_require_login.py`.
- **Verifisering**:
  - 104 tester består (15 nye), og `ruff check` og `ruff format --check` gir 0 funn. Auth-testene dekker alle radene i I/O-matrisen, blant annet tuklet cookie, slettet bruker og at passordet ikke havner i loggen. At ukjent brukernavn verifiseres mot dummy-hashen, er sjekket med en spion på `verify`.
  - Akseptansekriteriet er prøvd: med `require_user` fjernet midlertidig fra `include_router` i `create_app()` feiler rutetesten og nevner `POST /api/auth/logout` og `GET /api/auth/me`. Endringen ble tilbakestilt etterpå.
  - **To avvik fra den første planen, oppdaget underveis:**
    - FastAPI 0.165 flater ikke ut inkluderte rutere i `app.routes`, men legger inn ett objekt per ruter. Den første rutetesten fant derfor ingen ruter og besto uten å sjekke noe. Det ble oppdaget fordi testen for unntakslista feilet. Rutetesten bruker nå FastAPIs `iter_route_contexts`, som gir hver rute med avhengighetene fra `include_router`.
    - Hvis rutene selv avhenger av `require_user` for å få brukeren, finnes den i avhengighetstreet selv om ruteren mangler den, og akseptansekriteriet kan ikke oppfylles. `require_user` legger derfor brukeren på `request.state`, og rutene leser den med `current_user`, som også avviser med 401 hvis brukeren mangler.
  - **Gjennomgang med tre uavhengige lag** (blind-hunter, edge-case-hunter, verification-gap): 15 funn, hvorav 5 ble rettet og 10 avvist med begrunnelse i specens Review Triage Log.
    - Rettet: en test av at cookien signeres med `RBE_SESSION_SECRET`, en test av at innlogging tømmer en eksisterende sesjon, en test av reserveveien i `current_user`, og `%r` når brukernavnet logges (`56d2387`).
    - AD-8 er presisert i arkitekturen, siden CLAUDE.md krever at avvik føres tilbake (`29d942e`).
    - Avvist blant annet: lengdegrense på passordet, sperre av cookien etter utlogging og begrensning av antall forsøk. Dette er en lokal demoapp med én bruker, og specen holder slikt utenfor.
    - Etter rettelsene består 107 tester.
  - **Brukerens styring:** brukeren godkjente specen uten endringer og valgte å beholde den samlet, selv om den var over anbefalt lengde.
  - Ingen skjermbilder, fordi storyen ikke har noe brukergrensesnitt.
- **Commit**: `eef5a41`, `6970659`, `22912e3`, `29d942e` (AD-8), `56d2387`, pluss commiten som inneholder denne oppdateringen.

## 2026-11-26 — Story 1.5: frontend-oppsett, designtokens og innloggingsside

- **Hvorfor**: Det fantes ingen frontend. Sensor skal åpne appen i nettleseren, bli sendt til innlogging og logge inn med demobrukeren mot API-et fra story 1.4 (FR-1, NFR-6, AD-11, UX-DR1, UX-DR2, UX-DR5, UX-DR20).
- **Prompt(er)**: «Les spec-1-5-frontend-oppsett-designtokens-og-innloggingsside.md og implementer den. Specen er eneste sannhetskilde.» Specen fastsatte de festede versjonene, Biome i stedet for ESLint, proxyen, tokennavnene, oppførselen til klienten ved 401 og nettverksfeil, at adressen brukeren ba om ligger i routerens `state` (ikke i et søkeparameter, for å unngå åpen omdirigering), og alle tekstene og ARIA-attributtene på innloggingssiden.
- **Verktøy/modell**: Claude Code (Opus 5.5), som underagent fra `bmad-build`. Edge uten vindu for skjermbilde og nettlesertest.
- **Endringer**: ny mappe `frontend/` fra `create-vite` 9.4.0 (`react-ts`): `package.json` med nøyaktige versjoner, `biome.json`, `vite.config.ts` (proxy), `index.html` (`lang="no"`, favicon), `src/styles/tokens.css` og `global.css`, `src/components/Logo.tsx`, `src/api/client.ts`, `src/auth/AuthProvider.tsx` (tilstand, `RequireAuth`), `src/pages/LoginPage.tsx` og `SignedInPage.tsx`, `src/App.tsx` og `main.tsx`. Skjermbildet `docs/media/2026-11-26-innlogging.png`.
- **Verifisering**:
  - `npm run build` og `npx biome check` gir 0 feil. Backend har fortsatt 107 tester som består.
  - `curl -i http://localhost:5173/api/health` gir 200 og `{"status":"ok"}` gjennom proxyen.
  - Alle radene i I/O-matrisen er prøvd i Edge uten vindu, styrt over DevTools-protokollen med ekte Tab og Enter. Et innloggingskall ble holdt igjen for å se «Logger inn …», og utløpt sesjon ble laget ved å logge ut i backend uten at frontend visste det. Med backend stoppet svarer Vite-proxyen 502. Steg og utfall står i specens Implementation Notes.
  - **Avvik fra specen:** malen lager ikke lenger ESLint, men oxlint. Det ble fjernet i stedet. Biome fikk `lineEnding: "auto"` etter at testen viste at filer med CRLF, som git sjekker ut med `core.autocrlf=true` på Windows, ga formateringsfeil.
  - Skjermbildet er tatt med Edge uten vindu (1280 × 800), beskåret til kortet og komprimert til 6 kB.
  - **Gjennomgang med tre uavhengige lag** (blind-hunter, edge-case-hunter, verification-gap): 21 funn.
    - Rettet: Vitest 5.1.1 og 8 enhetstester for fetch-klienten (`7d659c7`). Det er prøvd at testen for 504 feiler når sjekken smalnes. I tillegg er manglende hash i denne oppføringen rettet.
    - Utsatt: en automatisk test av flyten for innlogging. Story 1.6 bygger om rutene, og arkitekturen bruker den manuelle testplanen for flyten (`deferred-work.md`).
    - Avvist: 18 funn med begrunnelse i specens Review Triage Log, blant annet mobilbredde, `vite preview` og README, som er story 1.7.
  - **Brukerens styring:** brukeren godkjente specen uten endringer og valgte å beholde den samlet, selv om den var godt over anbefalt lengde (ca. 2 800 tokens). Før storyen ba brukeren KI-en flette PR #4 uten egen gjennomgang. Valget ble gitt eksplisitt, med at det da ikke blir noen menneskelig gjennomgang av PR-en.
- **Commit**: `6f85d01`, `46b4734`, `f8c2c4b` (Biomes linjeskift), `7ae7734` (skjermbilde og AI-logg), `7d659c7` (Vitest), pluss commiten som inneholder denne oppdateringen.

## 2026-11-26 — Story 1.6: menylinje og startside

- **Hvorfor**: Etter innlogging kom man til en foreløpig side uten navigasjon. Planleggeren skal komme til en rolig startside med fire dører og ha menylinjen med utlogging på alle sider (FR-1, UX-DR3, UX-DR4, UX-DR21, UX-DR22).
- **Prompt(er)**: «Les spec-1-6-menylinje-og-startside.md og implementer den. Specen er eneste sannhetskilde.» Specen fastsatte tekstene, rekkefølgen på dørene, at utlogging uten server beholder innloggingen, at 401 på utlogging ikke skal gi meldingen om utløpt sesjon, og at fokus flyttes til H1 ved sidebytte, men ikke ved første lasting.
- **Verktøy/modell**: Claude Code (Opus 5.5), som underagent fra `bmad-build`. Edge uten vindu over DevTools-protokollen for nettlesertest og skjermbilde.
- **Endringer**: `frontend/src/auth/AuthProvider.tsx` (`logout`, notice `signed-out`), nye `components/AppLayout`, `TopNav`, `PageTitle` og `navigation.ts` (med `navigation.test.ts`), `pages/HomePage`, `PlaceholderPage` og `NotFoundPage`, havfotoet i `src/assets/`, rutene i `App.tsx`. `SignedInPage.tsx` er fjernet. Skjermbildet `docs/media/2026-11-26-startside.png`.
- **Verifisering**:
  - `npm run build`, `npx biome check` og `npm run test` (10 tester) gir 0 feil. Backend har fortsatt 107 tester som består, og `ruff` er ren.
  - Alle radene i I/O-matrisen er prøvd i Edge uten vindu med ekte Tab, Enter og museklikk: 32 av 32 sjekker besto, ved 1280 og 1024 px. Utlogging uten server ble laget ved å avvise logout-kallet i nettleseren (`Fetch.failRequest`), og 401 på utlogging ved å logge ut i backend først. Steg og utfall står i specens Implementation Notes.
  - Gjennomgangen fant én feil som ble rettet: « · » mellom brukernavn og «Logg ut» forsvant, fordi flex fjerner mellomrommene i teksten.
  - **Avvik fra specen:** ruteverneren er endret litt. Etter egen utlogging sender den til `/logg-inn` uten adresse (notice `signed-out`). Ellers ville den lagt siden man logget ut fra i `state`, og neste innlogging ville gått dit i stedet for til `/`. Navigasjonen i React Router går i en overgang (`startTransition`), så det var ikke trygt å navigere før brukeren ble satt til `null`.
  - Skjermbildet er tatt med Edge uten vindu (1280 × 800), beskåret til 1280 × 560 og redusert til 256 farger (179 kB). Paletten har tokenfargene med, så logoballen beholder fargen.
  - **Gjennomgang med tre uavhengige lag** (blind-hunter, edge-case-hunter, verification-gap): 11 funn.
    - Rettet (`8c70170`):
      - Etter utlogging husket ikke appen adressen fra en dyp lenke (nå `clearSignedOut()`).
      - Feillinjen etter mislykket utlogging fulgte med til andre sider.
      - Testnavnet viser nå til NFR-6.
      - Nettleserstegene er prøvd på nytt: 38 av 38 sjekker besto.
    - Utsatt: et testmiljø for komponenter (jsdom). Uten det er utlogging, `RequireAuth`, fokus og ruter bare prøvd manuelt (`deferred-work.md`).
    - Avvist: 6 funn med begrunnelse i specens Review Triage Log.
  - **Brukerens styring:** brukeren godkjente specen uten endringer og valgte å beholde den samlet (ca. 2 500 tokens). Før storyen prøvde brukeren innloggingen fra 1.5 selv og fikk «Fikk ikke kontakt med serveren». KI-en fant at backend ikke kjørte, og at den korte `uv run fastapi dev` stoppes av en Windows-sperre på maskinen. Etter at backend ble startet med `python -m`, bekreftet brukeren at innloggingen virket. Deretter ba brukeren KI-en flette PR #5.
- **Commit**: `593e95c` (utlogging, oppsett, menylinje, fokus), `ac5af66` (startside, plassholdere, ukjent adresse), `a27ce44` (skjermbilde og AI-logg), `8c70170` (rettelser etter gjennomgangen), pluss commiten som inneholder denne oppdateringen.

## 2026-11-26 — Vis/skjul passord på innloggingssiden

- **Hvorfor**: Brukeren prøvde innloggingssiden og savnet en måte å se passordet man skriver på (FR-1, UX-DR5, NFR-6).
- **Prompt(er)**: «Det er ikke mulig å trykke på slik at man har valget til å se passordet man skriver inn. Det ønsker jeg».
- **Verktøy/modell**: Claude Code (Opus 5.5), direkte uten `bmad-build`, fordi endringen er liten og avgrenset. Edge uten vindu for skjermbilde.
- **Endringer**:
  - `frontend/src/pages/LoginPage.tsx` og `LoginPage.css`: tekstknappen «Vis passord» / «Skjul passord» (`type="button"`, `aria-controls`) står på samme linje som etiketten «Passord». Den bytter feltet mellom `password` og `text`.
  - KI-en valgte plasseringen ved etiketten og ikke inni feltet, så knappen ikke dekker teksten og den synlige teksten er knappens navn (WCAG 2.5.3).
  - Passordet skjules igjen ved innsending.
  - Skjermbildet `docs/media/2026-11-26-innlogging.png` er oppdatert, og DESIGN.md (`login-card`) beskriver knappen.
- **Verifisering**: `npm run build`, `npx biome check` og `npm run test` (10 tester) gir 0 feil. Skjermbildet fra Edge uten vindu viser knappen til høyre for etiketten.
- **Commit**: commiten med koden og skjermbildet, og commiten med DESIGN.md og denne oppføringen.

## 2026-11-26 — Skjermbilder fra ekte nettleser i stedet for Edge uten vindu

- **Hvorfor**: Brukeren påpekte at skjermbildene tatt med Edge uten vindu ikke ga et riktig bilde av appen («Der ligger skrift utenfor boksene. Det må gjøres i en nettleser i full skjerm utenfor terminal, eller underveis i videoen»).
- **Prompt(er)**: Se over. Det er en rettelse av en KI-praksis som stod i CLAUDE.md.
- **Verktøy/modell**: Claude Code (Opus 5.5). ffmpeg (via `imageio-ffmpeg`) og Pillow.
- **Endringer**:
  - `docs/media/2026-11-26-startside.png` og `2026-11-26-innlogging.png` er tatt på nytt. Bildene er hentet fra brukerens skjermopptak i full skjerm (1902 × 1118): startsiden fra 0:34,5 og innloggingen fra 0:39,5.
  - Nettleserrammen er beskåret bort. Cursoren på startsiden er dekket med bakgrunnsfargen.
  - Bildene er komprimert til 243 kB og 20 kB.
  - CLAUDE.md, under «Skjermbilder og video», sier nå at skjermbilder av appen skal vise den i en ekte nettleser i full skjerm.
- **Verifisering**: Bildene er sjekket visuelt: ingen cursor, ingen nettleserramme og ingen hemmeligheter.
- **Commit**: commiten som inneholder bildene, CLAUDE.md og denne oppføringen.

## 2026-11-26 — Story 1.7: README v1 med oppstart og tester

- **Hvorfor**: README sa ingenting om oppstart, innlogging eller tester. Sensor skal klone repoet og få app og tester til å kjøre med bare README, på under 15 minutter og uten kontoer eller hemmeligheter (NFR-1, NFR-2, SM-3).
- **Prompt(er)**: «Les spec-1-7-readme-v1-med-oppstart-og-tester.md og implementer den. Specen er eneste sannhetskilde.» Specen fastsatte innholdet og rekkefølgen i README, og at README skulle prøves bokstavelig fra en ny klone i en mappe med mellomrom.
- **Verktøy/modell**: Claude Code (Opus 5.5), som underagent fra `bmad-build`. Edge uten vindu over DevTools-protokollen for innloggingen.
- **Endringer**:
  - `README.md` er skrevet om: hva appen gjør, skjermbilde og video, forutsetninger, oppstart i to terminaler, demobrukeren, tester og kvalitetssjekk, feilsøking og lenker til planleggingsdokumentene.
  - ARCHITECTURE-SPINE.md: AD-10 og AD-11 forklarer hvorfor README bruker `uv run python -m …`.
  - Specen har fått steg og utfall fra prøven i Implementation Notes.
- **Verifisering**:
  - Ny klone fra GitHub i en mappe med mellomrom: 107 backendtester består med `uv run python -m pytest`, og ruff gir 0 funn. Frontend har 10 tester som består, `biome` gir 0 funn, og bygget lykkes.
  - Første start av backend opprettet databasen med testfartøyet og demobrukeren, og `demo`/`demo` ga startsiden i Edge uten vindu.
  - Et lite skript fant 0 døde relative lenker i README.
  - **Prøven rettet README to steder:**
    - En klone i scratchpad feilet med «Filename too long» og manglende moduler, fordi stien ble over 260 tegn. README ber nå om en kort sti og forklarer feilen.
    - `uv python install` ble fjernet fra løsningen på os error 5, fordi den bare ga en advarsel.
  - **Avvik:** å stoppe serverne fra økten på 8000 og 5173 ble nektet av tillatelsessystemet. Backend fra klonen ble derfor prøvd på port 8001, og frontend fra klonen fikk port 5175. Raden «Backend kjører ikke» ble ikke prøvd på nytt.
  - **Brukerens styring:** brukeren valgte alternativ B for kommandoene, «den som er best og oppfyller kravene sensor stiller». Det ble `python -m`-formen, og prøven bekreftet valget: `uv run pytest` ga os error 5 i den nye klonen, mens `uv run python -m pytest` virket.
  - **Gjennomgang med tre uavhengige lag** (blind-hunter, edge-case-hunter, verification-gap): 15 funn.
    - Rettet (`f727195`):
      - README beskrev MRP-funksjoner som om de fantes. Den har nå en statusdel, og setningen om beregningstestene er rettet.
      - Det er nye setninger om `.env`, `RBE_SESSION_SECRET` og endret demobruker, og et nytt punkt om opptatt port 8000.
      - Tilbakestillingen nevner nå `RBE_DATABASE_URL`, og rådet om kort sti peker på `C:\dev`.
      - Kommandoene bruker `python -m ruff`, og formuleringen i AD-11 er presisert.
    - Avvist: 6 funn med begrunnelse i specens Review Triage Log. Tidtaking etter SM-3 på en ren maskin hører til story 6.2.
  - **Rettelse fra brukeren underveis:** skjermbildene ble tatt på nytt fra brukerens opptak i ekte nettleser (egen oppføring over).
- **Commit**: `8225c6b` (README v1), `7466eac` (rettelser etter prøven), `f3518eb` (AD-10 og AD-11), `f38907f` (første versjon av denne oppføringen og prøven i specen), `f727195` (rettelser etter gjennomgangen), pluss commiten som inneholder denne oppdateringen.

## 2026-11-27 — Retrospektiv av epic 1 og regel om retrospektiv etter hver epic

- **Hvorfor**: Brukeren spurte om dokumentasjonen holder til en refleksjonsrapport. Ett av svarene var at ingen epic var oppsummert. Brukeren ba om en retrospektiv av det som er gjort, og om at det skal gjøres etter hver epic framover.
- **Prompt(er)**: «Gjør 3. for det vi allerede har gjort og sett det opp slik at vi gjør det fremover også. Sensorveiledning ligger vel allerede inne?»
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-retrospective`, og `bmad-review` med tre underagenter: adversarial, edge-case-hunter og verification-gap. Diffen var `73f2283..24f0d85`, med `backend/` og `frontend/`.
- **Endringer**:
  - [epic-1-retro-2026-11-27.md](../_bmad-output/implementation-artifacts/epic-1-retro-2026-11-27.md) har funn med kilde, prøve av appen, 9 tiltak og vurdering av akseptansen.
  - Sprintstatus: `epic-1-retrospective` er satt til done, og de 9 tiltakene er ført inn med skriptet til skillen.
  - CLAUDE.md har fått seksjonen «Retrospektiv etter hver epic».
- **Verifisering**:
  - 107 backendtester og 10 frontendtester består, og ruff og Biome gir 0 funn.
  - Innloggingsflyten er prøvd fra start til slutt med curl mot en midlertidig backend. Prøven bekreftet at en kopiert cookie fortsatt virker etter utlogging, slik det er godtatt i triageloggen til 1.4. Avveiningen står ikke i AD-8 (tiltak 2).
  - Funnene fra underagentene som tiltakene bygger på, er sjekket mot koden: `get_session` uten `begin()` (`deps.py:13-16`), sesjonsnøkkelen uten krav til lengde (`config.py:35-43`) og innstillingene som leses to ganger (`main.py:21, 36`).
- **Resultat og vurdering**:
  - Gjennomgangen av hele diffen fant 18 nye funn som ingen enkelt story så.
  - Det viktigste er at `get_session` ikke committer, noe som må rettes før første skrivende rute i 3.1. To konfigurasjonsvariabler som README lover, mangler også tester.
  - Prosessfunnene:
    - 63 av 72 commits er fra én dag.
    - PR #4–#6 ble flettet uten menneskelig gjennomgang.
    - Prosessdokumentasjonen har ingen egne refleksjoner.
  - Maskinens vurdering er *rejected*, fordi story 1.7 står i review (PR #7 er ikke flettet). Den blir *accepted-with-open-items* når brukeren fletter PR-en og bekrefter.
  - **Sensorveiledningen:** den ligger i semestermappa utenfor repoet. Den ble flyttet dit med vilje i PRD-økten (kriterium 7). Den sier at refleksjonen vurderes i del 2, som er refleksjonsrapporten og teller 30 %. Veiledningen for del 2 finnes ikke i repoet eller i semestermappa.
- **Oppfølging samme dag**:
  - Prompt: «1. Ja 2. Hva anbefaler du? 3. Ja»
  - PR #7 er flettet (`8784631`). Story 1.7 og epic 1 er satt til done, og vurderingen er endret til *accepted-with-open-items* etter brukerens beslutning (`3506901`).
  - Brukeren godtok forslaget om refleksjonsnotater (tiltak 9). Det er laget [docs/refleksjonsnotater.md](refleksjonsnotater.md) med mal, og CLAUDE.md har fått en regel: Claude ber om to–tre setninger ved slutten av hver økt og fører dem inn ordrett (`ea544c0`).
  - `/docs`: Claude anbefalte å skru den av. Brukeren har ikke bestemt seg ennå, og det gjøres i tiltak 2.
- **Commit**: `d33e523` (retrospektiv og sprintstatus), `b89003f` (regel i CLAUDE.md), `e2ac951` (denne oppføringen), `3506901` og `ea544c0` (oppfølging), pluss commiten som inneholder denne oppdateringen.

## 2026-11-27 — Tiltak 1, 2 og 5 fra retrospektiven av epic 1

- **Hvorfor**: Retrospektiven av epic 1 fant at epics.md brukte utdaterte kommandoer (V5), at `/docs` var åpen uten innlogging og ikke ble sjekket av rutetesten (R4), at avveiningen om kopiert cookie manglet i AD-8 (V6), og at feilsøkingen i README var for snever (R5). Tiltakene skulle gjøres før story 2.1.
- **Prompt(er)**: «Gjør tiltak 1, 2 og 5». Før det spurte brukeren «Hva anbefaler du?» om `/docs`. Claude anbefalte å skru den av, og brukeren sa ikke imot.
- **Verktøy/modell**: Claude Code (Opus 5.5), gjort direkte uten `bmad-build`. Begrunnelse: endringene er små, avgrenset av retrospektiven, og har test.
- **Endringer**:
  - Tiltak 1 (`61e80fb`): epics.md og tabellene i arkitekturen bruker `uv run python -m …`. AD-11 i epics.md forklarer hvorfor.
  - Tiltak 2 (`6cd68d9`):
    - `create_app()` skrur av `/docs`, `/redoc` og `/openapi.json`.
    - Rutetesten har tre nye tester: ingen ruter utenfor `/api/`, dokumentasjonssidene gir 404, og sjekken fanger en ny rute utenfor `/api/`.
    - AD-8 forklarer valget og avveiningen om den tilstandsløse cookien.
  - Tiltak 5 (`fd86f0f`): README forklarer de tre årsakene til «Fikk ikke kontakt med serveren»: backend er ikke startet, backend har stoppet med en feil, eller en annen backend svarer på port 8000.
- **Verifisering**:
  - `uv run python -m pytest` ga 110 tester som består, og ruff ga 0 funn.
  - De tre nye rutetestene feilet når `docs_url`, `redoc_url` og `openapi_url` ble fjernet midlertidig, og besto igjen etter at de ble satt tilbake.
  - Feilmeldingen «Fant ikke fasitfila» i README er sjekket mot `rbe/db/seed.py:37`.
- **Commit**: `61e80fb`, `6cd68d9`, `fd86f0f`, pluss commiten som inneholder denne oppføringen.

## 2026-11-27 — Fast commitmønster per story og læringspunkter i refleksjonsnotatene

- **Hvorfor**: Retrospektiven av epic 1 viste at PR-ene hadde 8–14 commits mot regelen om 2–5 (funn V7). Brukeren spurte hvordan det kan unngås, og ba om at læringspunktene fra retrospektiven føres inn i refleksjonsnotatene.
- **Prompt(er)**:
  - «Du kan skrive dette under refleksjonsnotat om læringspunkter, og skriv det ut med bedre forklaring: …», med brukerens fem stikkord.
  - «Hvordan kan vi unngå at det blir for mange commits igjen?»
  - «Ja, legg det inn i CLAUDE.md. Legg det også til i refleksjonsnotatet som læringspunkt»
- **Verktøy/modell**: Claude Code (Opus 5.5).
- **Endringer**:
  - `docs/refleksjonsnotater.md` har fått seksjonen «Læringspunkter fra retrospektiven av epic 1». Stikkordene er brukerens, og forklaringene er skrevet av Claude og merket som det (`71520af`, `585fee5`).
  - CLAUDE.md: et fast mønster med 4–5 commits per story-PR. Sesjonsloggen committes én gang per story, status `done` tas med i neste spec-commit, og squash merge brukes ikke. epics.md er avstemt (`e9ac439`).
- **Verifisering**: Claude telte commitene i PR #4 for å finne årsaken. Av 11 commits var 3 loggcommits, 1–2 AI-logg, 2 overført fra forrige story og bare rundt 3 kode.
- **Brukerens styring**:
  - Brukeren valgte selv hvilke læringspunkter som skulle med.
  - Brukeren skrev at det å flette uten gjennomgang «førte til at feil ikke ble oppdaget». Claude endret det til «feil gikk videre uten at jeg så dem», fordi det ikke er sikkert at en menneskelig gjennomgang ville funnet `get_session`-feilen. Brukeren ble gjort oppmerksom på endringen.
- **Commit**: `71520af`, `e9ac439`, `585fee5`, pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-27 — Story 2.1: lavnivåkoder og resultatform

- **Hvorfor**: Første story i epic 2. Kjernen trengte lavnivåkoder og én resultatform lik fasiten før netting, R11 og meldinger kan bygges i 2.2–2.4 (FR-10, AD-2, AD-3).
- **Prompt(er)**:
  - «Fortsett med story 2.1. Les først CLAUDE.md …, åpne tiltak fra retrospektiven av epic 1 i sprint-status.yaml, og issues.md … Ta inn tiltak som gjelder story 2.1 i specen.»
  - Svarene på sjekkpunktene: «Flytt til 3.1», «Er det trygt å forkorte specen?», «Ja, bruk dem» (subagenter), «Gjennomgå specen», «Så vi bør i utgangspunktet ikke forkorte specen?», «Hva kan du jobbe med imens?» og «Godkjenn og fortsett».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`. Én subagent gikk gjennom specen, én implementerte, og tre gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap).
- **Endringer**:
  - `backend/src/rbe/mrp/`: resultattypene i `types.py`, `llc.py` med `low_level_codes` (lengste vei uten rekursjon, sjekk av inndata og sykler), og `run.py` med `run_mrp`, `result_to_dict` og sorteringen etter AD-3 på ett sted. Ukesarrayene er nuller til 2.2.
  - `backend/tests/conftest.py`: én kilde til fasitstien (`FIXTURE_DIR`, AD-4) og `pytest_generate_tests`, som lager fasittilfeller fra `expected.json` med en tabell fra felt til FR. 2.2–2.4 utvider bare tabellen.
  - `backend/tests/mrp/test_fixture_scenarios.py` (55 LLC-tilfeller for A–E, id-er som `A-FR-10-PLT-900-low_level_code`) og `test_llc.py` (resten av I/O-matrisen).
  - `_bmad-output/implementation-artifacts/epic-2-context.md` (ny) og specen for 2.1.
- **Verifisering**:
  - `uv run python -m pytest` ga 195 tester som består, og ruff ga 0 funn.
  - Vakten (SM-C2) er prøvd. Med LLC midlertidig regnet som korteste vei feilet de fem PLT-900-tilfellene og testen av rekkefølgen.
  - Spec-gjennomgangen fant 12 svakheter før koden ble skrevet. Det alvorligste var at `result_to_dict` kunne gitt tupler, og `(0, 0) == [0, 0]` er falskt i Python, så alle sammenligningene mot fasiten i 2.2 ville feilet.
  - Kodegjennomgangen gav 12 rader i triageloggen: 6 rettet og 6 avvist med begrunnelse. Viktigst var at sorteringen av meldinger ikke var testet. Testsettet besto med feil sorteringsnøkkel, og fasittestene i 2.4 sammenligner som mengde.
- **Brukerens styring**:
  - Brukeren valgte å flytte tiltak 4 fra retrospektiven (tester for egen `RBE_DEMO_USERNAME` og `RBE_FIXTURE_PATH`) fra 2.1 til 3.1, etter Claudes anbefaling. Det er ført i `deferred-work.md`.
  - Brukeren valgte ikke mellom «behold» og «kort ned» da specen var for lang, men spurte om det var trygt å korte den ned. Claude svarte at feltlistene er kontrakten for de neste storyene. Specen ble ikke kortet ned for å nå en lengde.
  - Brukeren ba om at specen ble gjennomgått før godkjenning, i stedet for å godkjenne direkte. Det fant feilen med tupler før koden ble skrevet.
- **Commit**: `69c8ea0` (spec), `0710d01` (kode med tester), `37f552c` (retting etter gjennomgangen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-27 — Story 2.2: bruttobehov, netting, partiregel og ledetidsoffset

- **Hvorfor**: Story 2.2 i epic 2. Kjernen ga bare lavnivåkoder, og ukesarrayene var nuller. Planleggeren trenger bruttobehov, nettobehov og bestillingsforslag per vare og uke (FR-10, FR-11, FR-9).
- **Prompt(er)**:
  - «Fortsett med story 2.2. Les CLAUDE.md, åpne tiltak i sprint-status.yaml, issues.md … og punktene fra spec 2.1 i deferred-work.md (særlig uke → indeks og FIELD_FR). Spec-commiten skal også sette 2.1 til done og lukke punktet om min observasjon i issues.md.»
  - Svarene på sjekkpunktene: «Krev first_week = 1», «MrpInputError nå» (uker utenfor horisonten), «Behold hele specen», «Gå gjennom specen» og «Godkjenn og fortsett».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`. Én subagent gikk gjennom specen, én implementerte, og tre gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap).
- **Endringer**:
  - `backend/src/rbe/mrp/plan.py` (ny): planlegger varene i LLC-rekkefølge etter R2, R3 og R5–R9. Barna leser forelderens `planned_orders`, så R11 kan legges til i 2.3.
  - `backend/src/rbe/mrp/llc.py`: kjernen avviser første uke ≠ 1, MPS-linjer og åpne ordre utenfor horisonten, negativ ledetid, ukjent partiregel og FOQ uten kvantum. `run.py` bruker `plan.py`.
  - `backend/tests/conftest.py`: valgfri `fasit_marks` per fasittilfelle. `tests/mrp/conftest.py` (ny) har `result_for`.
  - `backend/tests/mrp/test_fixture_scenarios.py`: alle åtte feltene for A–E. D er skipped (77 tilfeller) til R11 finnes. Nye `test_plan.py` og `test_properties.py`.
  - AD-2 i `ARCHITECTURE-SPINE.md` og `epic-2-context.md`: første uke er 1, og kjernen avviser de nye inndataene. `deferred-work.md`: punktet om uke → indeks er lukket, og punktet for 4.1 er oppdatert.
- **Verifisering**:
  - `uv run python -m pytest` gir 532 tester som består og 77 skipped. Ruff gir 0 funn.
  - Vakten (SM-C2) er prøvd. Med forfalte frigivelser lagt i uke 1 feilet 9 fasittilfeller (MOT-210, VIN-920 og GIR-220 i C) og tre enhetstester.
  - Undersøkelsen fant at fasiten ikke skiller to av reglene: ingen vare har åpen ordre og bruttobehov i samme uke (R2), og PLT-900 trenger aldri mer enn ett parti (R6). Det er sjekket med skript mot `expected.json`. Begge har nå egne enhetstester. Vakten Claude først foreslo, ville ikke fått noen test til å feile, og ble byttet før godkjenning.
  - Spec-gjennomgangen fant 15 svakheter. Den alvorligste var at Claude hadde regnet sikkerhetslageret feil i matrisen (NB 5 i uke 2 i stedet for 2 i uke 1 og 3 i uke 2).
  - Kodegjennomgangen gav 13 rader: 5 rettet og 8 avvist med begrunnelse. Viktigst var at åpne ordre i uke 0 og to åpne ordre i samme uke ikke var testet.
- **Brukerens styring**:
  - Brukeren pekte selv på uke → indeks og `FIELD_FR` som det viktigste fra 2.1, og valgte at kjernen krever første uke 1 og avviser uker utenfor horisonten.
  - Brukeren ba om gjennomgang av specen før godkjenning, som i 2.1. Den fant regnefeilen i sikkerhetslageret før koden ble skrevet.
  - Claude beholdt `skip` for D, mot subagentens forslag om `xfail`, og la begrunnelsen fram ved sjekkpunktet. Brukeren godkjente specen uten å endre det.
- **Commit**: `6989d94` (spec), `414d436` (kode med tester), `ab22f52` (retting etter gjennomgangen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-27 — Story 2.3: komponentbehov fra forfalte produksjonsordrer (R11)

- **Hvorfor**: Story 2.3 i epic 2. Uten R11 mistet barna behovet fra forslag med frigivelsesuke < 1, og i scenario D hadde PLT-900 30 i bruttobehov mot 66 i fasiten (FR-12). Thobias sin gjennomgang av PR #12 viste at ingenting ville feilet om skip-regelen for D ble stående, og at bare egenskapen «ingen behov går tapt» fanger tapet mellom forelder og barn.
- **Prompt(er)**:
  - «Fortsett med story 2.3. Les CLAUDE.md, åpne tiltak i sprint-status.yaml, issues.md … og punktene for 2.3 i deferred-work.md (særlig «ingen behov går tapt», skip-regelen for D og FR-12 i id-ene). Spec-commiten skal også sette 2.2 til done og lukke punktet om fletting av PR #12 i issues.md.»
  - Svarene på sjekkpunktene: «Gå gjennom specen» og «Godkjenn og fortsett».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`. Én subagent gikk gjennom specen og regnet R1–R11 uavhengig, én implementerte, og tre gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap).
- **Endringer**:
  - `backend/src/rbe/mrp/plan.py`: R11 er én linje, `week = max(order.release_week, 1)`. Regelen gjelder alle foreldre uansett `source`, en bevisst utvidelse av «produksjonsvare». `run.py` har oppdatert docstring.
  - `backend/tests/conftest.py`: kroken `fasit_marks` er byttet ut med en valgfri `fasit_fr`, som setter FR-nummeret både i id-en og i `case.fr`.
  - `backend/tests/mrp/test_fixture_scenarios.py`: skip for D er fjernet. De 77 D-tilfellene for feltene fra 2.2 har `D-FR-12-` i id-en, og `low_level_code` beholder FR-10.
  - `backend/tests/mrp/test_properties.py`: ny `test_fr12_no_requirements_are_lost` for A–E. `test_plan.py`: R11 i tre ledd, forelder med forfalt og gyldig forslag (to tilfeller) og kjøpt forelder.
  - AC 3 for story 2.3 i `epics.md` sjekker per vare med MPS, ikke per BOM-linje. FR-12 i PRD-en nevner utvidelsen til kjøpte foreldre. `deferred-work.md`: punktet for 2.3 er lukket.
- **Verifisering**:
  - `uv run python -m pytest` gir 619 tester som består og 0 skipped. Ruff gir 0 funn.
  - Vakten (SM-C2) er prøvd. Med R11 fjernet feilet 40 tester: 36 av 77 D-tilfeller, egenskapen for D og kjedetestene. A, B, C og E besto.
  - Egenskapen slo ut for andre varer enn specen ventet: GIR-220, MOT-210, STY-310, SEK-110 og PLT-900, ikke PRF-910. Den sammenligner med forelderens forslag i samme kjøring, så den finner tapet i leddet rett under den forfalte forelderen. Følgefeilene lenger ned fanges av fasiten for D. Tallene i specen ble rettet.
  - Spec-gjennomgangen regnet R1–R11 i et eget skript og fikk 0 avvik mot `expected.json` for A–E. Den fant 11 svakheter. Den viktigste var at AC 3 i epics («for hver BOM-linje», uten MPS) ikke kan sjekkes slik: PLT-900 har tre foreldre, og RBE-000 har MPS uten foreldre.
  - Kodegjennomgangen gav 8 rader (edge-case-hunter fant ingenting): 4 rettet og 4 avvist med begrunnelse. Viktigst var at ingen test hadde en kjøpt forelder med barn, så utvidelsen av R11 kunne forsvunnet stille.
- **Brukerens styring**:
  - Omfanget kom fra Thobias sin egen gjennomgang av PR #12: egenskapen «ingen behov går tapt», fjerning av skip-regelen og FR-12 i id-ene.
  - Brukeren ba igjen om gjennomgang av specen før godkjenning. Den fant avviket i AC 3 før koden ble skrevet.
  - Claude valgte selv at R11 gjelder alle foreldre og at LLC i D beholder FR-10, og la begge valgene fram ved sjekkpunktet. Brukeren godkjente uten å endre dem.
- **Commit**: `1c7690d` (spec), `51c43c7` (kode med tester), `84fb59e` (retting etter gjennomgangen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-27 — Gjennomgang av story 2.3 før fletting (bmad-walkthrough)

- **Hvorfor**: Tiltak 7 fra retrospektiven av epic 1: Thobias går selv gjennom PR-en og skriver én egen observasjon før fletting. Gjennomgangen viste at FR-12 i PRD-en og første AC for story 2.3 i `epics.md` fortsatt sa «produksjonsvare», mens kjernen bruker R11 på alle foreldre.
- **Prompt(er)**:
  - «/bmad-walkthrough Gå gjennom story 2.3 (R11, FR-12) … Hjelp meg å forstå og teste endringen selv, så jeg kan skrive én egen observasjon i PR-en før fletting», med fem punkter: R11 med scenario D, utvidelsen til kjøpte foreldre, egenskapen «ingen behov går tapt», `fasit_fr` og avvikene fra planleggingen.
  - «Rett epics.md:444 og første setning i FR-12».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-walkthrough`, uten subagenter. Mutantene ble kjørt som et pytest-plugin i scratchpad, uten å endre filene i repoet.
- **Endringer**:
  - `prd.md`, FR-12: første setning gjelder nå «en vare med BOM-linjer under seg», og at det også gjelder kjøpte varer, står rett etter. Den doble formuleringen fra rettingen er fjernet.
  - `epics.md`, story 2.3: første AC sier «en vare med BOM-linjer under seg (produksjonsvare eller kjøpt vare)».
- **Verifisering**:
  - `uv run python -m pytest` gir 619 tester som består og 0 skipped. `--collect-only` gir 77 id-er med `D-FR-12-` og 12 med `D-FR-10-` (11 for LLC og 1 for varesettet).
  - Uten R11 feiler 41 tester, ikke 40 som i Implementation Notes: testen for kjøpt forelder kom til i rettingen. Med en vakt som bare tar med `make`-foreldre, feiler bare `test_fr12_r11_purchased_parent_past_due`, så utvidelsen holdes oppe av én test.
  - Egenskapen «ingen behov går tapt» stopper ved første avvik (GIR-220). De fem varene i Implementation Notes ble bekreftet med et eget skript. PRF-910 og VIN-920 slår ikke ut fordi foreldrene deres ikke har forfalte forslag igjen uten R11.
- **Brukerens styring**:
  - Thobias valgte de fem punktene selv, og valgte å rette bare de to stedene i planleggingen. Andre svakheter (egenskapen viser bare første avvik, id-ene er ikke testet, alternativet å avvise kjøpte foreldre med BOM) ble lagt fram uten å bli rettet.
- **Commit**: `9e47420` (retting i PRD og epics), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-27 — Story 2.4: exception-meldinger E1 og E2

- **Hvorfor**: Story 2.4 i epic 2. Kjernen ga alltid en tom `exceptions`-liste, så planleggeren fikk ikke vite om ledetid lengre enn horisonten (FR-13) eller forslag som skulle vært frigitt før uke 1 (FR-14). To punkter fra Thobias sin gjennomgang av PR #11 (egen fasittest for meldingene, eksplisitt sorteringsnøkkel per type) og to vedtak fra gjennomgangen av PR #13 (alle avvik i én assert, krok mot skipped tester) hørte til storyen.
- **Prompt(er)**:
  - «Fortsett med story 2.4. Les CLAUDE.md, åpne tiltak i sprint-status.yaml, issues.md … og punktene for 2.4 i deferred-work.md … Vurder også det åpne punktet fra gjennomgangen av 2.3 … Følg observasjonen min fra PR #13: all gjennomgang, også min egen, skal være ferdig før dokumentasjonscommiten. Spec-commiten skal også sette 2.3 til done og lukke punktene om gjennomgangen og flettingen av PR #13 i issues.md.»
  - Svar på sjekkpunktene: regelen i CLAUDE.md i spec-commiten, Claude pusher og oppretter PR-en, specen beholdes hel over 1600 tokens, «Gjennomgå specen», «Ja, rett alle ti, ta med egenskapstesten», «Godkjenn og fortsett», og rettingen av CLAUDE.md i dokumentasjonscommiten.
  - «Hvor kommer anbefalningen om maks 1600 tokens på spec fra?» Svar: fra `bmad-build` sin SCOPE STANDARD og spec-malen, uten oppgitt kilde, og grensen er ikke et krav.
  - «Start gjennomgangen av PR #14 med bmad-walkthrough» og «Oppsummer hva vi har gjort som er relevant for observasjonene min».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build` og `bmad-walkthrough`. Subagenter: én laget epic-2-konteksten på nytt, én gikk gjennom specen og regnet E1 og E2 uavhengig, én implementerte, og tre gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap).
- **Endringer**:
  - `backend/src/rbe/mrp/exceptions.py` (ny): `find_exceptions` gir E1 per vare med bruttobehov og ledetid > horisont, og E2 per forslag med frigivelsesuke < 1, for alle varer uansett `source`.
  - `backend/src/rbe/mrp/run.py`: `run_mrp` sender meldingene til `_ordered`, og `_exception_key` har en gren per type med `match`. En ukjent type gir `TypeError`.
  - `backend/tests/mrp/test_fixture_scenarios.py`: `test_fasit_exceptions` sammenligner som multimengde per scenario og type (10 tilfeller) og feiler på ukjent type. `test_llc.py`: scenario A, tom MPS, ukjent type og tuple-sjekkene. `test_plan.py`: fire grensetilfeller fasiten ikke har. `test_properties.py`: alle avvik i én assert, og egenskapen `{s}-FR-14-forfalt-forsinkelse`.
  - `backend/tests/conftest.py`: kroker som gjør skip, `skipif`, xfail, XPASS og skip på modulnivå til feil. `tests/test_no_skip.py` prøver alle fem med `pytester` (`-p pytester` i `pyproject.toml`).
  - `CLAUDE.md`: regelen om at all gjennomgang er ferdig før dokumentasjonscommiten, og i dokumentasjonscommiten presisert mot «Push bare når brukeren ber om det» og uten force-push. `epic-2-context.md` er laget på nytt. `deferred-work.md`: avvisning av kjøpte foreldre med BOM ført for 4.1, og de to punktene for 2.4 lukket.
- **Verifisering**:
  - `uv run python -m pytest` gir 646 tester som består og 0 skipped. Ruff gir 0 funn.
  - Vaktprøvene (SM-C2) slår alle ut: `>=` i E1 (1 feil), `<= 1` i E2 (1), feil `earliest_receipt_week` (11), E1 på forslag i stedet for bruttobehov (1) og `pytest.skip` i fasittesten (10 feil, 0 skipped).
  - Spec-gjennomgangen lagde E1 og E2 etter reglene i specen og fikk 0 avvik mot `expected.json` for A–E. Den fant 10 svakheter. To var alvorlige: vaktprøven `<= 1` kunne aldri slå ut fordi ingen forslag hadde frigivelse i uke 1, og raden for ledetid lik horisonten ventet ingen meldinger, mens den gir én E2.
  - Kodegjennomgangen gav 12 rader: 3 rettet (blant annet manglende test for XPASS), 1 avgjort av Thobias (CLAUDE.md strider mot push-regelen og åpnet for force-push), 8 avvist med begrunnelse.
  - Thobias gikk gjennom PR #14 med `bmad-walkthrough` før dokumentasjonscommiten, uten nye rettinger. Observasjonen står i PR-en.
- **Brukerens styring**:
  - Rekkefølgen med gjennomgang før dokumentasjon kom fra Thobias sin observasjon i PR #13, og han valgte at den skulle stå i CLAUDE.md fra spec-commiten.
  - Thobias ba om gjennomgang av specen og godkjente alle ti rettinger, også den valgfrie egenskapstesten.
  - Thobias spurte hvor grensen på 1600 tokens kom fra, i stedet for å ta den for gitt.
  - Da kodegjennomgangen fant at regelen hans strider mot push-regelen, valgte han å rette den i dokumentasjonscommiten, uten ekstra commit.
  - Thobias ba om en oppsummering før han skrev observasjonen. Claude ga fakta som stikkord og ikke ferdige setninger, fordi teksten i PR #13 ble nesten ordrett lik oppsummeringen.
- **Commit**: `f81b899` (spec), `4e90236` og `8549abb` (kode med tester), `443f7ea` (retting etter gjennomgangen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-28 — Gjennomgang og fletting av PR #14, og story 2.5: skalatest med generert BOM

- **Hvorfor**: Story 2.5 er siste story i epic 2. Alle beregningstestene brukte testfartøyet med 16 varer, og vakten for FR-10 (lengste og ikke korteste vei) hvilte på PLT-900 alene (punkt fra Thobias sin gjennomgang av PR #11). NFR-3 og SM-C2 krever en skalatest som viser at logikken er generell. Før det skulle PR #14 (story 2.4) gås gjennom og flettes.
- **Prompt(er)**:
  - «Fortsett med story 2.5 (skalatest med generert BOM). Les CLAUDE.md, åpne tiltak i sprint-status.yaml, issues.md … og punktet for 2.5 i deferred-work.md … PR #14 er flettet. Spec-commiten skal sette 2.4 til done og lukke punktet om flettingen av PR #14 … Følg rekkefølgen i CLAUDE.md … minn meg på retrospektiven når den er flettet.»
  - «Hva skal jeg skrive i PR 14», `/bmad-walkthrough PR 14`, «Hva anbefaler du», «Ja, før punktet for 3.3», «Må jeg legge inn en observasjon?», «Ikke still meg spørsmål om det. Bare kom med forslag til hva jeg skal skrive», og observasjonen hans. Til slutt: «Du skal flette PR».
  - For 2.5: «Gå gjennom specen», «Ja, rett alle tolv», «Godkjenn og fortsett», `/bmad-walkthrough PR 15`, «Hva anbefaler du», og «Ja, rett FOQ-sjekken» med observasjonen hans.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-walkthrough` (PR #14 og PR #15) og `bmad-build`. Subagenter: én gikk gjennom specen og bygde en egen generator etter reglene (seed 0–4), én implementerte og rettet funnene, og tre gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap).
- **Endringer**:
  - PR #14 flettet med merge-commit (`88a787a`). Observasjonen fra gjennomgangen ble lagt ordrett inn i PR-beskrivelsen.
  - `backend/tests/mrp/scale_generator.py` (ny): `generate_scale_input(seed)` lager 500 varer på 10 nivåer med planlagt nivå per vare (`levels`), stokkede id-er, veier av ulik lengde, én felles komponent på nivå 0–8, blandet L4L og FOQ, lange ledetider, startlager, åpne ordre og tidlige MPS-uker.
  - `backend/tests/mrp/test_scale.py` (ny): seks tester (`NFR-3-struktur`, `FR-10-llc-lengste-vei`, `FR-11-massebalanse`, `FR-12-ingen-tapte-behov`, `FR-13-FR-14-meldinger`, `FR-9-determinisme`).
  - `backend/tests/mrp/checks.py` (ny): massebalansen og «ingen behov går tapt» flyttet fra `test_properties.py`, og ny `shortfall_deviations` (BL ≥ SS, nettobehov regnet fra arrayene, FOQ = minste multiplum ≥ NB, L4L = NB).
  - `deferred-work.md`: punkt for 3.3 om hvordan meldingene vises (fra gjennomgangen av PR #14), og punktet for 2.5 lukket. Ingen endring i `src/` eller `testdata/`.
- **Verifisering**:
  - `uv run python -m pytest` gir 652 tester som består og 0 skipped. Ruff gir 0 funn.
  - Vaktprøver (SM-C2), alle tilbakestilt: korteste vei i `llc.py` gir 6 feil og 388 avvik i LLC-testen. R11 fjernet gir 258 avvik i «ingen behov går tapt». Planlegging sortert bare på id gir `KeyError`. For lite bestilt, ett parti for mye og oppblåst nettobehov gir feil i `FR-11-massebalanse`. Edge-case-hunter kjørte seed 1–200, og alle besto.
  - Spec-gjennomgangen fant 12 svakheter før koden ble skrevet. To var alvorlige: vaktprøvene ville krasjet uten avviksliste, og MPS-kvantum 1–10 ga 150–213 varer uten behov, så sjekkene ikke sa noe om dem.
  - Kodegjennomgangen ga 11 rader: 4 rettet (blant annet at planen dekker behovet, og at E2 er fullstendig) og 7 avvist med begrunnelse.
  - Thobias gikk gjennom PR #15 med `bmad-walkthrough` før dokumentasjonscommiten og fant ett hull, som ble rettet i `1430fc5`.
- **Brukerens styring**:
  - Claude sa først at PR #14 ikke var flettet (den var åpen), og stoppet før spec-commiten. Claude sa også, feilaktig, at PR-en manglet observasjon, fordi bare kommentarene var sjekket og ikke beskrivelsen. Feilen ble rettet da beskrivelsen ble lest.
  - Thobias ba først om forslag til observasjon. Claude ga spørsmål i stedet for tekst, og Thobias avviste det: «Ikke still meg spørsmål om det. Bare kom med forslag». Claude ga tre utkast, men Thobias skrev en egen observasjon som ikke brukte noen av dem.
  - Thobias valgte å la kjernen gi én E2 per forslag og flytte grupperingen av meldinger til 3.3, i stedet for å endre kjernen og fasiten.
  - Thobias ba om gjennomgang av specen før godkjenning og godkjente alle tolv rettinger.
  - I gjennomgangen av PR #15 la Thobias vekt på hullet i FOQ-sjekken som Claude hadde vist under «Detaljer» (multiplum, men ikke minste multiplum). Han valgte å rette det og kalte det et stort hull: «Med dette hullet udekket ville hele systemet virket mot sin hensikt.» Ved rettingen la Claude også til en sjekk av selve nettobehovet, fordi en kjerne ellers kunne bestille for mye via et oppblåst nettobehov.
  - Thobias sin observasjon fra PR #14 («En ny prosessregel virker først når den er bygd inn i arbeidsflyten») ble et vedtak i specen for 2.5: Claude stoppet etter at PR-en var opprettet og ventet med dokumentasjonscommiten. Denne gangen kom dokumentasjonscommiten etter gjennomgangen.
- **Commit**: `4b1b01c` (spec), `d6ff955` og `00a4499` (kode med tester), `f8b01f8` (retting etter gjennomgangen), `1430fc5` (retting etter Thobias sin gjennomgang), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-28 — Retrospektiv av epic 2

- **Hvorfor**: Story 2.5 var siste story i epic 2, og CLAUDE.md krever en retrospektiv før neste epic starter.
- **Prompt(er)**: `/bmad-retrospective`. Thobias spurte «Hva anbefaler du?» om vurderingen, statusene for tiltakene fra epic 1 og når tiltaket for skalatesten skulle gjøres, og svarte «Ja, gjør det».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-retrospective` og `bmad-review`. Tre subagenter gikk gjennom hele diffen for `backend/`, én per linse (adversarial, edge-case, verification-gap).
- **Endringer**: `_bmad-output/implementation-artifacts/epic-2-retro-2026-11-28.md` (ny). `sprint-status.yaml` via `sprint_status.py`: 2.5, epic 2 og retrospektiven satt til `done`, tiltak 10–13 lagt til, tiltak 7 og 9 fra epic 1 satt til `done` og tiltak 8 til `in-progress`.
- **Verifisering**:
  - `detect-epic` ga ingen uferdige stories etter at 2.5 var satt til `done` (PR #15 flettet i `445d880`).
  - `uv run python -m pytest` ga 652 tester som består og 0 skipped på `retro/epic-2`.
  - Funnene fra linsene ble sjekket mot koden før de ble tatt med, for eksempel at de to `_reversed` er identiske, at docstringen i `checks.py` sier «Begge funksjonene» og at `plan.py` skriver uke 1 som tallet `1`.
  - Verification-gap la inn 12 feil med vilje i en kopi og fant at testene fanget alle som endret atferden.
- **Brukerens styring**:
  - Thobias tok ikke stilling til vurderingen før han hadde bedt om Claude sin anbefaling og begrunnelse. Han godtok da accepted-with-open-items, egen PR for tiltak 10 og statusene for tiltakene fra epic 1.
  - Retrospektiven viser at Thobias sine observasjoner i PR #11–#15 styrte epicen. Hver førte til en endring, og den i PR #15 (FOQ-sjekken) fant et hull som tre gjennomgangslag fra KI hadde oversett (P2, P3).
- **Commit**: `88b6829` (retrospektiv og sprintstatus), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-30 — Tiltak 10 fra retrospektiven av epic 2: skalatest mot inndataene

- **Hvorfor**: Tiltak 1 i retrospektiven av epic 2 (`epic-2-retro-item-10-…`, retrofunn R1–R4, V3, V5, V6). Sjekkene i skalatesten leste åpne ordre, startlager og forslag fra kjernens eget resultat, og tidsforskyvningen ble ikke sjekket. En kjerne som var konsekvent feil, kunne derfor bestå. Tiltaket skulle være ferdig før story 3.1.
- **Prompt(er)**:
  - «Fortsett med tiltak 10 fra retrospektiven av epic 2 … Fortsett med bmad-build fra sjekkpunkt 1 i steg 2 … Legg specen fram for meg igjen før du gjør noe annet … Etter retting pusher du branchen, oppretter PR-en og stopper … Tiltak 10 settes til done … først når jeg bekrefter det.»
  - «Gå gjennom specen», «Ja, gjør alle rettelsene 1–14 som foreslått», «Bør jeg gå gjennom igjen?», «Godkjenn og fortsett».
  - «bmad-walkthrough av PR #18», «Neste», «Grav i dette:» (to avviste funn), «Gjør (a), med FR-10-FR-11-FR-12 i id-en», «Jeg er ferdig med gjennomgangen, push og oppdater PR-en», «Ja, sett tiltak 10 til done».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build` (fra sjekkpunkt 1) og `bmad-walkthrough`. Subagenter:
  - én gikk gjennom specen og kjørte de foreslåtte sjekkene mot kjernen før koden ble skrevet;
  - én implementerte og rettet funnene;
  - tre gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap).
- **Endringer**:
  - `backend/tests/mrp/checks.py`: `input_echo_deviations` (startlager og åpne ordre mot inndataene) og `timing_deviations` (frigivelse = mottak − ledetid, arrayene mot `planned_orders`, barnets bruttobehov i `max(frigivelse, 1)`). Ny docstring.
  - `backend/tests/mrp/test_scale.py`: de nye sjekkene i `FR-11-massebalanse` og `FR-12-ingen-tapte-behov`, med uendrede id-er. Strukturtesten krever en dobbel åpen ordre.
  - `backend/tests/mrp/test_properties.py`:
    - `{s}-FR-11-dekning-og-inndata` og `{s}-FR-10-FR-11-FR-12-tidsforskyvning`;
    - fem vakttester som skader resultatet for A og krever avvik.
  - `backend/tests/mrp/scale_generator.py`: 1–3 åpne ordre per vare som trekkes ut, og én bevisst dobbel ordre i samme uke.
  - `backend/tests/mrp/support.py` (ny) med `SCENARIOS`, `ResultFor`, `reversed_input` og `shuffled_input`. `scenario_a` er samlet i `backend/tests/conftest.py` i stedet for tre kopier.
  - Docstringer i begge conftest-filene, og `epics.md:375`.
  - `sprint-status.yaml` via `sprint_status.py`: tiltak 10 satt til `done`.
  - Ingen endring i `src/` eller `testdata/`.
- **Verifisering**:
  - `uv run python -m pytest` gir 667 tester som består og 0 skipped (652 før). Ruff gir 0 funn. Begge akseptkriteriene med `rg` holder.
  - Vaktprøver i `plan.py`, alle tilbakestilt:

    | Mutasjon | Feil |
    |---|---|
    | Åpne ordre nullet i ekkoet | 70 |
    | `+=` blir `=` for åpne ordre | 3 (Claude kjørte også selv denne, med samme resultat) |
    | Frigivelse én uke for sent | 315 |
    | R11 i mottaksuka | 32 |
  - Seed 1–100 ga `{}` fra alle sjekkene, og hver seed hadde en dobbel åpen ordre.
  - Spec-gjennomgangen fant 14 svakheter før koden ble skrevet, blant dem akseptkriterier som ikke kunne oppfylles og en tredje kopi av `scenario_a`.
  - Kodegjennomgangen ga 10 rader:
    - 3 rettet, blant annet vakttestene som viser at sjekkene melder avvik;
    - 7 avvist;
    - etter Thobias sin gjennomgang er én av de avviste rettet.
- **Brukerens styring**:
  - Thobias stoppet ved sjekkpunkt 1 og valgte gjennomgang av specen i stedet for å godkjenne utkastet. Han godkjente alle 14 rettelsene. Han spurte om en ny gjennomgang trengtes, og fulgte anbefalingen om å godkjenne.
  - I gjennomgangen av PR #18 ba Thobias om en nærmere vurdering av to funn som Claude hadde avvist i triageloggen.
    - Det ene holdt, men Claude sin begrunnelse var svakere enn nødvendig: det var allerede dekket, ikke bare «felles for alle sjekkene».
    - Det andre var reelt. Claude hadde avvist FR-merkingen av `timing_deviations` fordi id-en sto i specen, men sjekken dekker FR-10, FR-11 og FR-12.
  - Thobias valgte å endre id-en i den låste delen av specen og ta med FR-10, som Claude hadde lagt fram som valgfritt. Rettet i `6391b51`.
  - Claude fikk en kommando til å henge med et overflødig `python -`, altså Store-aliaset. Den ble stoppet og kjørt på nytt uten at noe ble skadet.
- **Commit**: `5369f64` (spec), `a282d86` (hjelpere og docstringer), `9407b97` (sjekker, tester og generator), `406348e` (`epics.md`), `1bfd30c` (retting etter gjennomgangen), `6391b51` (retting etter Thobias sin gjennomgang), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-11-30 — Story 3.1: kjør MRP og lagre kjøringen, med tiltak 3, 4 og 6 fra epic 1

- **Hvorfor**: Første story i epic 3 (FR-9, AD-6). Kjernen ble ikke kalt fra appen, og ingen kjøring ble lagret til visning (3.2–3.4) eller sammenligning (epic 5). Retrospektiven av epic 1 la tre tiltak til spec 3.1: `get_session` uten commit (R1), manglende tester for egen `RBE_DEMO_USERNAME` og `RBE_FIXTURE_PATH` (R2, R3) og at en annen lokal side kunne sende POST med cookien (R6).
- **Prompt(er)**:
  - «Start story 3.1 … med bmad-build. Les først CLAUDE.md, issues.md, de åpne tiltakene i sprint-status.yaml og epic-2-retro-2026-11-28.md. Tiltak 3 og 4 … skal inn i specen. Spec-commiten skal også ta med de ucommittede endringene i issues.md og sesjonslogg 977 … Følg rekkefølgen i CLAUDE.md, og stopp etter PR-en.»
  - Ved sjekkpunkt 1: «Hva tror du sensor vil gi best vurdering?», «Ta med i 3.1» (tiltak 6), «Behold det som en spec», «Gå gjennom specen», «Én per sak, 4 commits», «Bør vi gjennomgå igjen?», «Godkjenn og fortsett».
  - I gjennomgangen: «bmad-walkthrough av PR #19», «Neste», «Nå forstår jeg ikke hva jeg skal gjøre», «Gi meg det jeg trenger for å skrive observasjon», «Du legger observasjonen inn. Og jeg velger A».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. Subagenter:
  - én laget `epic-3-context.md`;
  - én gikk gjennom specen før godkjenning;
  - tre gikk gjennom koden (blind-hunter, edge-case-hunter og verification-gap).

  Claude implementerte selv, ikke med en subagent, så de fire kodecommitene kunne lages i rekkefølge og bestå testene hver for seg.
- **Endringer**:
  - `backend/src/rbe/api/mrp_runs.py` (ny): `POST /api/mrp-runs` og `GET /api/mrp-runs/latest`. `MrpInputError` gir 422.
  - `backend/src/rbe/db/models.py`, `repository.py`: `MrpRunRow` (`mrp_run`), `save_run` og `latest_run`.
  - `backend/src/rbe/api/deps.py`: `get_session` med `begin()` og `scope="function"`.
  - `backend/src/rbe/db/session.py`: `isolation_level = None` og `BEGIN IMMEDIATE` i en `begin`-hendelse.
  - `backend/src/rbe/api/cross_site.py` (ny) og `main.py`: `RejectCrossSiteWrites` med `Sec-Fetch-Site`.
  - Tester: `test_mrp_run.py`, `test_session_transaction.py`, `test_cross_site.py` og `test_config_paths.py` (nye). `TABLES` i `test_seed.py`. `exception_counter` er flyttet til `tests/mrp/support.py`.
  - Frontend: teksten «Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.» i `LoginPage.tsx` og `AppLayout.tsx`, og i EXPERIENCE.md og README.
  - README: punkt under «Feilsøking» om 403 og Vite-proxyen. AD-6 og AD-8 er presisert i arkitekturen. Punkt for 3.2 i `deferred-work.md`.
  - `sprint-status.yaml`: 3.1 er satt til `review` og epic 3 til `in-progress`. Tiltak 3 og 4 er satt til `done` og tiltak 6 til `in-progress` med `sprint_status.py`.
- **Verifisering**:
  - `uv run python -m pytest` gir 714 tester som består og 0 skipped (667 før). Ruff gir 0 funn. Frontend: 10 tester, Biome og bygg er rene.
  - Scenario A–E kjøres gjennom API-et mot `expected.json`. B–E legges i databasen før kjøringen.
  - Vaktprøver for hver ny test, alle tilbakestilt. Testene feilet med:
    - `scope="request"`
    - uten `begin()`
    - vanlig `BEGIN`
    - `POST` som leser fasitfila
    - tidsstempel i `result_json`
    - `latest` sortert stigende
    - vernet uten `same-site` eller uten middleware
    - seed med faste standardverdier
  - Edge uten vindu: innlogging, kjøring på 32 ms og utlogging gjennom Vite-proxyen. Et skjema på `localhost:5500` fikk 403, og ingen kjøring ble lagret.
  - Spec-gjennomgangen fant 14 svakheter før koden, blant dem at FR-9 ikke kunne lagre noe før tiltak 3, og at SQLite ikke startet transaksjonen før en SELECT.
  - Kodegjennomgangen ga 12 rader: 4 rettet, 2 avvist og 6 usanne. Det viktigste funnet var at `autocommit = False`, som Claude først valgte, ga «database is locked» ved to samtidige skrivinger.
- **Brukerens styring**:
  - Thobias ba Claude lese tiltakene, men nevnte bare tiltak 3 og 4. Claude fant at tiltak 6 også var lagt til spec 3.1 og spurte, og Thobias valgte å ta det med.
  - Thobias spurte hva sensor ville like best, og valgte å holde det til én spec. Etter gjennomgangen av specen avviste han Claude sitt første forslag om to kodecommits og valgte én commit per sak, så sporet fra retrospektiv til kode synes.
  - Claude hadde først skrevet «Vedtak (Thobias)» om størrelsen på specen før Thobias hadde svart. Det ble rettet til at vedtaket gjelder når specen er godkjent.
  - Da Thobias prøvde selv, kjørte ikke backend, og veiledningen med utviklerverktøyene ble for vanskelig å følge. Thobias sa fra, og Claude forenklet stegene og startet backend for ham. Opplevelsen ble observasjonen i PR #19.
  - Thobias spurte to ganger «Hva anbefaler du?», fikk anbefalinger med begrunnelse og valgte tekst A for feilmeldingen. Claude skrev ikke observasjonen for ham, men ga stoff og spørsmål. Den første versjonen manglet en egen vurdering, og Thobias skrev en ny med tre vurderinger.
- **Commit**: `202fae8` (spec), `6cf80db` (tiltak 3), `df6d639` (FR-9), `7499c6a` (tiltak 6), `da1eb14` (tiltak 4), `e945bb4` (retting etter gjennomgangen), `dad09e4` (retting etter Thobias sin gjennomgang), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-01 — Story 3.2: kjør MRP og bestillingsforslag, og regel mot gjentakelser i specer

- **Hvorfor**: Backend kunne kjøre og lagre MRP etter 3.1, men planleggeren så ingenting av det. `/forslag` var en plassholder, statuslinjen på startsiden var fast tekst, og testplanen (SM-2) fantes ikke. `deferred-work.md` hadde tre punkter som skulle inn i specen: Vite-proxyen og 403 fra Thobias sin observasjon i PR #19, og testplanen og testmiljøet for komponenter fra 1.5 og 1.6.
- **Prompt(er)**:
  - «Start story 3.2 … med bmad-build. Les først CLAUDE.md, issues.md, de åpne tiltakene i sprint-status.yaml og deferred-work.md.» Spec-commiten skulle sette 3.1 til `done` og ta med de ucommittede loggendringene. Specen skulle ha punktet om Vite-proxyen, `latest` = `null` med `== null`, og punktene fra 1.5 og 1.6.
  - Underveis: «Er det ikke mulig å forkorte specen? Uten at det går på kostnad av kvalitet», «Legg inn noe i CLAUDE.md … som sier at specen ikke skal gjenta ting to ganger», «Hva anbefaler du å gjøre først nå?», «Ja, start gjennomgangen av specen», «Ja, rett specen slik», «Godkjenn og fortsett».
  - I gjennomgangen: «Hvorfor ble funn 11 og 12 avvist?», «Så det er ikke vits å fikse noen av de?», «Kjør bmad-walkthrough for PR #20», «Jeg får ikke lastet inn nettsiden», «Hvorfor skal vi slette databasen?», «Hva er forskjellen på observasjon og refleksjonsnotat?», «Godkjenn. Du fletter».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. Subagenter:
  - én kompilerte `epic-3-context.md` på nytt, fordi AD-6, AD-8 og EXPERIENCE.md var endret i 3.1;
  - én gikk gjennom specen før godkjenning;
  - én implementerte specen, med bare specen som grunnlag, og rettet funnene fra kodegjennomgangen;
  - tre gikk gjennom koden (blind-hunter, edge-case-hunter og verification-gap).
- **Endringer**:
  - `CLAUDE.md`: ny seksjon «Specer». Hvert krav står ett sted, og det som ikke styrer implementeringen, fjernes.
  - Backend (vedtak 1): `source`, `lead_time_weeks` og `lot_sizing` per vare i resultatet (`types.py`, `run.py`), med tester i `test_llc.py` og `test_mrp_run.py`. AD-2 i arkitekturen er oppdatert.
  - Frontend:
    - `api/mrp.ts` med typer, `getLatestRun` og `createRun`;
    - `mrp/proposals.ts` med sortering, ukeetikett, type, feiltekst og tid;
    - `mrp/useLatestRun.ts` og `mrp/RunMrpButton.tsx`, som 3.3 og 3.4 skal gjenbruke;
    - `pages/ProposalsPage.tsx` og statuslinjen i `HomePage.tsx`;
    - felles klasser i `global.css`.
  - Testmiljø (vedtak 2): `jsdom`, `@testing-library/react` og `@testing-library/dom`. Komponenttester for `/forslag`, startsiden, `PageTitle`, `RequireAuth` og `AuthProvider`.
  - `docs/testplan.md` (ny) med 23 steg og resultater. README lenker til den. `docs/media/2026-12-01-forslag.png`.
  - `epic-3-context.md` kompilert på nytt. Punktene om proxyen, 1.5 og 1.6 i `deferred-work.md` er oppdatert.
  - `sprint-status.yaml`: 3.1 `done` (i spec-commiten) og 3.2 `review`.
- **Verifisering**:
  - Frontend: 61 tester, `npm run build` og Biome uten feil (10 tester før). Backend: 715 tester og 0 skipped, `ruff check` og `ruff format --check` uten funn.
  - Claude leste hele diffen opp mot specen og sjekket at hver rad i matrisen hadde en test som hadde kjørt og bestått. Raden «401» manglet test for `latest`, og den ble lagt til.
  - Vaktprøver: vakten mot dobbeltklikk, forkastingen av sene svar, `setError(null)` i `showRun`, vakten ved utlogging, betingelsen i `PageTitle` og `search` i `RequireAuth` ble fjernet én om gangen. Riktig test feilet hver gang.
  - Gjennomgangen av specen fant 15 funn før koden. De alvorligste var at et sent `latest`-svar kunne overskrive en ny kjøring, og at et dobbeltklikk ga to like kjøringer, som ville gjort at epic 5 ikke fant noen endringer.
  - Kodegjennomgangen ga 23 funn: 11 rettet, 5 avvist og 7 usanne.
  - Thobias gjennomførte alle 23 stegene i testplanen i ekte nettleser mot ekte backend. Alle virket. Steg 11 i selve testplanen var feil, fordi det forutsatte fast `RBE_SESSION_SECRET`, og ingen av de tre gjennomgangene fant det.
- **Brukerens styring**:
  - Thobias svarte på tre spørsmål før godkjenning. Han valgte varedata i resultatet nå (vedtak 1) framfor et eget `GET /api/items`, testmiljø for komponenter (vedtak 2) og én samlet PR (vedtak 3).
  - Han spurte om specen kunne kortes uten å miste kvalitet. Den gikk fra om lag 3 800 til 2 400 tokens, og han ba om at regelen ble skrevet inn i CLAUDE.md.
  - Han spurte hva Claude anbefalte å gjøre først, og valgte gjennomgangen av specen før godkjenning.
  - Han stilte spørsmål ved to avviste funn (nr. 11 og 12 i kodegjennomgangen), fikk begrunnelsen og valgte å la dem være.
  - Claude hadde i testforslaget ikke sagt tydelig at frontend og backend måtte startes. Thobias fikk ikke lastet siden, og Claude startet dem for ham.
  - Han spurte hvorfor databasen måtte slettes for steg 1 på startsiden, fikk alternativet å la den automatiske testen dekke det, og valgte å slette den. Claudes første sletting feilet på grunn av feil arbeidsmappe og ble gjort på nytt med full sti.
  - Claude hadde skrevet at feilen i steg 11 «ble oppdaget først da vi prøvde det i praksis». Det var upresist: Claude oppdaget den ved å sjekke `backend/.env` før steget, og rettet det da Thobias skulle bruke det i refleksjonsnotatet. Thobias skrev teksten om.
  - Thobias spurte om observasjonen var god nok, og la til en egen vurdering: «Testplanen bør nevne sesjonsnøkkelen tidligere.»
- **Commit**: `eac2d77` (regel i CLAUDE.md), `8afc4e3` (spec), `a62f20b` (vedtak 1, backend), `2e15f2c` (frontend, tester og testplan), `7844237` (retting etter gjennomgangen), `a0296e9` (retting etter Thobias sin gjennomgang), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-01 — Regel om at Thobias fletter PR-ene selv

- **Hvorfor**: Claude hadde flettet PR #19 og #20 etter beskjed fra Thobias. Thobias spurte etterpå om han egentlig burde flette selv.
- **Prompt(er)**: «Bør jeg egentlig flette PR selv?» → «Legg det inn i CLAUDE.md som egen commit» → «Egen PR».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `sesjonslogg`.
- **Endringer**: `CLAUDE.md`, ny regel under «Commits»: Thobias fletter PR-ene selv, og Claude sjekker at PR-en kan flettes, minner om merge-commit og fører flettehashen i sesjonsloggen.
- **Verifisering**: Manuell gjennomlesning mot de andre reglene i «Commits». Regelen endrer ikke rekkefølgen med kode, gjennomgang og dokumentasjon, bare hvem som fletter.
- **Brukerens styring**: Claude svarte at det teknisk er likt, siden `gh` bruker kontoen til Thobias, men anbefalte at han fletter selv, så den siste beslutningen synes som hans. Claude foreslo en egen PR og at commiten ellers kunne tas med i 3.3. Thobias valgte egen PR. Claude tok selv bort en formulering om at Claude ikke skulle flette «heller ikke når det blir bedt om i forbifarten», fordi den bandt Thobias.
- **Commit**: `035fc08` (regelen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-02 — Story 3.3: meldinger med norsk tekst

- **Hvorfor**: Kjernen ga E1 og E2 (FR-13, FR-14), og API-et sendte dem, men `/forslag` viste bare forslagstabellen. `deferred-work.md` hadde et punkt fra 2.4 om å avgjøre gruppering av meldinger, og 3.3 skulle gjenbruke knappen, hentingen og de felles klassene fra 3.2.
- **Prompt(er)**:
  - «Start story 3.3 (meldinger med norsk tekst) med bmad-build. Les først CLAUDE.md, issues.md, de åpne tiltakene i sprint-status.yaml og deferred-work.md.» Spec-commiten skulle sette 3.2 til `done` og 3.3 til `in-progress` og ta med sesjonslogg 974. Specen skulle ha punktet om gruppering fra 2.4, gjenbruk fra 3.2 og stegene for A og C i testplanen. Påminnelse om skjermbilde av hele `/forslag`.
  - Underveis: «1a, 2a, 3a, behold samlet», «Gå gjennom specen», «Godkjenn og fortsett».
  - I gjennomgangen: «bmad-walkthrough for PR #22», «Skal jeg gjøre det i nettleser?», «Steg 1–4 OK, kjør kommandoen for scenario C», «Gi meg det som er relevant for å skrive observasjonen», «Fjern det i hakeparantes», «a, før det som punkt for epic 5».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. Subagenter:
  - én gikk gjennom specen før godkjenning;
  - én implementerte specen, med bare specen som grunnlag, og rettet funnene fra kodegjennomgangen;
  - tre gikk gjennom koden (blind-hunter, edge-case-hunter og verification-gap).
- **Endringer**:
  - Frontend:
    - `mrp/messages.ts` med tekst, entall/flertall og egen rekkefølge (E2 før E1, så vare og mottaksuke);
    - `mrp/MessagesSection.tsx` og `.css` med «Meldinger (N)», «Skjul»/«Vis» og meldingskort;
    - `ProposalsPage.tsx` med seksjonen over tabellen;
    - `card--danger`, `card--warning` og `button-text` i `global.css`.
  - Tester: `messages.test.ts` og seks nye sidetester i `ProposalsPage.test.tsx`, pluss tre etter gjennomgangen. Testdataene har fått scenario C og heter nå `scenarios.testdata.ts`.
  - `docs/testplan.md`: sju steg for meldingene i A og C, med resultater. `docs/media/2026-12-02-forslag-og-meldinger.png`.
  - `deferred-work.md`: punktet fra 2.4 er løst med vedtak 1, og et nytt punkt for 5.2 kom fra Thobias sin observasjon.
  - `sprint-status.yaml`: 3.2 `done` og 3.3 `in-progress` (i spec-commiten), og 3.3 `review`.
  - Ingen endring i kjernen, API-et eller `testdata/`.
- **Verifisering**:
  - Frontend: 84 tester, `npm run build` og Biome uten feil (61 før). Backend: 715 tester og 0 skipped, uendret.
  - Claude leste hele diffen opp mot specen og sjekket at hver rad i matrisen hadde en test som hadde kjørt og bestått.
  - Gjennomgangen av specen fant 14 funn før koden. Det alvorligste var at `expected.json` har E2 i en annen rekkefølge enn kjernen (MOT-210 før GIR-220 i C). Testdata bygd fra fasiten ville da gitt feil rekkefølge, så frontend sorterer nå selv. Python-steget for C manglet `commit()`, og endringen ville blitt rullet tilbake.
  - Kodegjennomgangen ga 22 funn, og Claude fant ett til selv (feil varenavn i testplanen). 8 er rettet, 6 avvist og 4 usanne. Det viktigste var at mottaksuka som sorteringsnøkkel ikke var testet: å fjerne den besto.
  - Kommandoen for C ble først prøvd mot en kopi av `rbe.db`. Thobias gjennomførte så de sju stegene i ekte nettleser mot ekte backend, og alle virket.
- **Brukerens styring**:
  - Thobias svarte på tre spørsmål før godkjenning. Valget ble ingen gruppering, altså ett kort per melding (vedtak 1), «navn (varenummer)» også med dobbel parentes (vedtak 2) og en Python-kommando for scenario C i testplanen framfor en ny innstilling i backend (vedtak 3). Specen ble holdt samlet på om lag 1 900 tokens.
  - Thobias valgte å la specen gå gjennom en egen gjennomgang før godkjenning. Det ga funnet om rekkefølgen i fasiten. Claude justerte vedtak 3, slik at A gjenopprettes med `on_hand=1` i stedet for å slette databasen, og la justeringen fram for Thobias.
  - Thobias spurte om stegene skulle gjøres i nettleseren. Claude startet backend og frontend, etter at det samme hadde manglet i 3.2. Claude ville også slette den gamle `rbe.db`, slik «Før du starter» sier, men tillatelsene stoppet slettingen. Claude sjekket i stedet med en spørring som bare leste at databasen allerede var i scenario A uten kjøringer.
  - Thobias spurte hva som var relevant for observasjonen. Claude samlet det Thobias hadde sett og noen spørsmål å tenke på, men skrev ikke teksten. Thobias skrev observasjonen selv og ba Claude fjerne en setning i hakeparentes etter at den var lagt inn.
  - Observasjonen til Thobias var at nye meldinger bak en skjult seksjon er lette å overse. Thobias valgte å føre det for 5.2 framfor å rette det i 3.3.
- **Commit**: `9f18cbc` (spec), `db38c90` (kode, tester og testplan), `7ae546a` (retting etter gjennomgangen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-02 — Story 3.4: MRP-tabell per vare, med tiltak 11 fra epic 2

- **Hvorfor**: `/mrp` og `/mrp/:vare` var plassholdere, så varelenkene fra `/forslag` og meldingskortene førte ingen steder (FR-15). Tiltak 11 fra retrospektiven av epic 2 (R5) krevde at tabellen forklarer behov i uke 1 som kommer fra forfalte forslag hos forelderen (R11). 3.4 er siste story i epic 3.
- **Prompt(er)**:
  - «Start story 3.4 (MRP-tabell per vare) med bmad-build. Les først CLAUDE.md, issues.md, de åpne tiltakene i sprint-status.yaml og deferred-work.md.» Restene fra 3.3 skulle i en egen commit på den nye branchen. Spec-commiten skulle sette 3.3 til `done` og 3.4 til `in-progress`. Specen skulle ta med tiltak 11 (R5), gjenbruk fra 3.2 og 3.3, varelenkene og stegene for `/mrp` i testplanen. Påminnelse om skjermbilde og om retrospektiven av epic 3.
  - Underveis: «A, og behold specen samlet», «Gå gjennom specen», «Godkjenn og fortsett».
  - I gjennomgangen: «bmad-walkthrough av PR #23», «Jeg bør vel kjøre alle 12?», «Send meg tydelig instruksjoner for testene», «Jeg får ikke åpnet linken http://localhost:5173», «Gi meg informasjon som er relevant for observasjonen», «Hva med refleksjonsnotata?».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. Subagenter:
  - én gikk gjennom specen før godkjenning;
  - én implementerte specen, med bare specen som grunnlag, og rettet funnene fra kodegjennomgangen;
  - tre gikk gjennom koden (blind-hunter, edge-case-hunter og verification-gap).
- **Endringer**:
  - Kjernen: `PastDueRequirement` og `ItemResult.past_due_requirements` i `rbe.mrp`. Feltet registreres i R11-løkka i `plan.py` når `release_week < 1`, uten å endre beregningen, og føres inn i JSON-en i `run.py`. Feltet er ført inn i AD-2 som ekstrafelt, ikke identitetsnøkkel i AD-6. `testdata/` er uendret.
  - Frontend:
    - `pages/MrpPage.tsx` og `.css`
    - `mrp/ItemList.tsx` med søk, grupper, ett Tab-stopp og piltaster
    - `mrp/MrpItemTable.tsx` med rulleområde og merknaden fra R5
    - rene funksjoner i `mrp/mrpTable.ts`
    - `mrp/RunPanel.tsx`, trukket ut av `ProposalsPage.tsx`
    - `PageTitle.tsx` med egen dokumenttittel og flagget `KEEP_FOCUS` (`navigation.ts`), som ikke gjelder ved Tilbake/Fram
  - Tester:
    - backend: hele lista for alle varer i D mot håndregnet forventning, tom i A, syntetiske tester for summering, sortering og grensen `< 1`, og API-feltet
    - frontend: `MrpPage.test.tsx` med én test per matriserad, `mrpTable.test.ts` og `PageTitle.test.tsx`
    - `scenarios.testdata.ts`: scenario D
  - `docs/testplan.md`: 12 steg for `/mrp` i A og D, og tre omskrevne lenkesteg. Alle 15 har resultat.
  - `docs/media/2026-12-02-mrp-tabell.png`.
  - `sprint-status.yaml`: 3.3 `done` og 3.4 `in-progress` i spec-commiten. 3.4 `review`, og tiltak 11 `done` med `sprint_status.py`.
- **Verifisering**:
  - Frontend: 126 tester, `npm run build` og Biome uten feil (84 før). Backend: 720 tester og 0 skipped (715 før), ruff ren.
  - Claude leste hele diffen opp mot specen og sjekket at hver av de 12 radene i matrisen hadde en test som hadde kjørt og bestått.
  - Gjennomgangen av specen fant 19 funn før koden. Det viktigste: omdirigeringen fra `/mrp` ville flyttet fokus til H1 ved første lasting, kjernetesten sjekket bare summen, `_item_to_dict` lister feltene for hånd, og varenummeret ville blitt dekodet to ganger.
  - Kodegjennomgangen ga 22 funn i 16 rader. 10 er rettet, 3 avvist og 3 usanne. Det viktigste: `KEEP_FOCUS` lå i `history.state`, så Tilbake til en vare valgt i lista flyttet ikke fokus til H1. Rettingen tok også med at første sidebytte ikke ble registrert, en manglende test for navigering til `/mrp` inne i appen, og at merknadsteksten ble bygd to steder.
  - Thobias kjørte de 15 stegene i testplanen i ekte nettleser mot ekte backend, og alle var OK.
- **Brukerens styring**:
  - Thobias valgte alternativ A for R5 (vedtak 1). Kjernen gir forklaringen, i stedet for at frontend prøver å regne den ut uten BOM-en. Han valgte også å holde specen samlet (vedtak 2) i stedet for å dele storyen.
  - Thobias valgte å la specen gå gjennom en egen gjennomgang før godkjenning. De 19 funnene ble rettet i specen før en underagent skrev koden.
  - Thobias spurte om han burde kjøre alle 12 stegene. Claude anbefalte alle, fordi testplanen krever det før fletting, og la til de tre omskrevne lenkestegene.
  - Lenken til `localhost:5173` virket ikke fordi serverne ikke kjørte, slik som i 3.3. Claude startet dem og flyttet den gamle `rbe.db` til `rbe.db.bak` i stedet for å slette den. På Lenovo-maskinen åpnet F12 Lenovo Vantage, og Claude viste Ctrl+Shift+I.
  - Thobias spurte om to røde 401-feil i konsollen. Claude forklarte at de kommer fra sjekken av innlogging og er ventet, og førte dem ikke som avvik.
  - Thobias ba om det som var relevant for observasjonen. Claude samlet fakta, men skrev ikke teksten. Thobias skrev observasjonen og refleksjonsnotatet selv, og begge er ført ordrett.
- **Commit**: `5614969` (rester fra 3.3), `885fe20` (spec), `2ee6df2` (kjernen), `5afc2fe` (frontend, tester og testplan), `c18d9ca` (retting etter gjennomgangen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-03 — Retrospektiv av epic 3

- **Hvorfor**: Story 3.4 var siste story i epic 3, og CLAUDE.md krever en retrospektiv før neste epic starter.
- **Prompt(er)**: «Kjør retrospektiven av epic 3 med bmad-retrospective.» Thobias ba Claude lese CLAUDE.md, `issues.md`, de åpne tiltakene og `deferred-work.md` først, committe loggendringene på `main` for seg, lage en egen branch, sjekke tiltakene fra epic 2 og stoppe etter PR-en.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-retrospective`, `bmad-review` og `sesjonslogg`. Tre underagenter gikk gjennom hele kodediffen for epic 3, én per linse (adversarial, edge-case, verification-gap).
- **Endringer**:
  - `97f7138` på den lokale `main`: flettehashen for PR #23 og punktet om video i sesjonslogg 972 og `issues.md`.
  - `_bmad-output/implementation-artifacts/epic-3-retro-2026-12-03.md` (ny).
  - `sprint-status.yaml`: 3.4 og epic 3 satt til `done` for hånd, som i retrospektiven av epic 2. Med `sprint_status.py` er retrospektiven satt til `done`, tiltak 14–18 lagt til og tiltak 8 fra epic 1 satt til `done`.
- **Verifisering**:
  - `detect-epic --epic 3` ga 3.4 som uferdig før statusen ble rettet, og ingen etterpå. PR #23 er flettet i `e251616`.
  - Backend: 720 tester består og 0 skipped, og ruff er ren. Frontend: 126 tester, og build og Biome er rene.
  - Uvicorn mot en database i scratchpad: 201 på kjøringen (0,25 s), 403 med `Sec-Fetch-Site: cross-site`, og `latest` lik svaret på `POST`.
  - Funnene fra linsene ble sjekket mot koden før de ble tatt med, for eksempel `EXTRA_KEYS` i `test_llc.py` mot `scenarioResult` i frontend, lenkene bygd for hånd i `ProposalsPage.tsx:76` og `MessagesSection.tsx:47`, og `sleep(0.3)` i test (e). Adversarial-funnet om eldre kjøringer uten merknad ble utelatt, fordi Thobias allerede har godtatt det i PR #23.
- **Brukerens styring**:
  - Thobias valgte accepted-with-open-items og egen PR for tiltak 14 og 15 før epic 4, som Claude anbefalte.
  - Claude foreslo å sette både tiltak 8 fra epic 1 og tiltak 13 fra epic 2 til `done`. Thobias valgte bare tiltak 8, så tiltak 13 står fortsatt `open`.
  - Claude skrev først i PR-beskrivelsen at `97f7138` lå direkte på `main`. Den var bare committet lokalt og kommer inn med PR-en, og beskrivelsen ble rettet før Thobias leste den.
  - Thobias gikk gjennom PR #24 med `bmad-walkthrough` («Kjør bmad-walkthrough for PR #24», «neste», «Hva skal jeg gjøre nå?», «Hva anbefaler du for PR 24?», «Godkjenn PR»). Under risikopunktene foreslo Claude at tiltak 16 kanskje hørte hjemme i specen for 5.1. Da Thobias ba om en anbefaling, gikk Claude tilbake på det: 5.1 er sammenligningen i den rene kjernen, mens vakten og bekreftelsen ligger i frontend, som 5.2 endrer. Thobias godkjente PR-en uten endringer.
  - Thobias ba om relevant informasjon til observasjonen. Claude samlet fakta og spørsmål, men skrev ikke teksten. Thobias skrev observasjonen selv, og den er lagt inn ordrett i PR #24.
- **Commit**: `97f7138` (logg på `main`), `9757c0a` (retrospektiv og sprintstatus), pluss dokumentasjonscommiten som inneholder denne oppføringen, etter Thobias sin gjennomgang av PR #24.

## 2026-12-03 — Tiltak 14 og 15 fra retrospektiven av epic 3: kontrakten mellom backend og frontend, og opprydding

- **Hvorfor**: Retrospektiven av epic 3 fant at feltnavnene utenfor fasiten var skrevet for hånd i begge ender, så backend og frontend kunne skille lag mens alle tester var grønne (R1). Den fant også hjelpere løst på to måter (V3), en kommentar som lovet for mye (V5), «Henter …» for alltid når `latest` ga noe annet enn en kjøring (R3), og en test som hvilte på `sleep` (R4). Thobias bestemte at tiltak 14 og 15 skulle gjøres i en egen PR før epic 4.
- **Prompt(er)**: «Start tiltak 14 og 15 fra retrospektiven av epic 3 i en egen PR før epic 4.» Thobias ba Claude lese CLAUDE.md, `issues.md`, tiltakene i sprintstatus og funnene R1, R3, R4, V3 og V5 først, lage en egen branch, committe loggrestene fra `main` for seg, og skrive en spec til godkjenning før koden. Deretter: «kjør gjennomgang av specen med en underagent først», «ta inn funn 1–14 som du anbefaler», «Specen er godkjent, start på koden», «kjør bmad-code-review med underagenter», «godkjenn avviket og rett alle 11 i én commit», «Kjør bmad-walkthrough for PR #25».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough`, `sesjonslogg` og `sprint_status.py` fra `bmad-retrospective`. Én underagent gikk gjennom specen før godkjenning, og fire underagenter gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap, acceptance-auditor).
- **Endringer**:
  - `testdata/mrp-run-keys.json` (ny): nøkkelsettene for kjøringen, resultatet, hver vare og hver oppføring i `past_due_requirements`.
  - Backend-tester: `{s}-FR-9-kontrakt` i `test_mrp_run.py`, fixturen `run_keys` i `tests/conftest.py`, `test_llc.py` uten `EXTRA_KEYS`, og testen (e) i `test_session_transaction.py` uten tråder og `sleep`.
  - Frontend: `isMrpRun` i `api/mrp.ts` for `getLatestRun` og `createRun`, `itemPath` i lenkene, én `compareText`, `weeks` flyttet til `proposals.ts`, rettet kommentar, og testene `mrp.contract.test.ts` og `useLatestRun.test.tsx` (nye), pluss R3-tester i `ProposalsPage`, `MrpPage` og `HomePage`.
  - Ingen endring i `src/` i backend eller i `testdata/testfartoy-v1/`.
  - `spec-tiltak-epic-3-14-15-kontrakt-og-opprydding.md` og `sprint-status.yaml`: tiltak 14 og 15 satt til `in-progress` og så `done` med `sprint_status.py`.
- **Verifisering**:
  - Backend: 725 tester består (720 før) og 0 skipped, og ruff er ren. Frontend: 151 tester (126 før), og build og Biome er rene.
  - Vaktprøver for hver rad i I/O-matrisen, alle tilbakestilt: omdøpt eller nytt felt i `_item_to_dict`, omdøpt felt i testdataene, nytt felt i `ItemResult` (TS2741), D uten oppføringer, `api/mrp.ts` uten formsjekken, sjekkene av `items` og `exceptions` fjernet, vanlig `BEGIN` (testen (e) feilet 20 av 20 og besto 20 av 20 uten mutasjon) og `timeout=0` i `make_engine`.
  - Før specen ble skrevet om, prøvde Claude i scratchpad at en ekstra engine med `timeout=0` får «database is locked» med `BEGIN IMMEDIATE`, og at lesingen går gjennom med vanlig `BEGIN`.
  - Kodegjennomgangen ga 17 rader: 11 rettet i `d8bfcae`, 5 avvist og 1 avvik godkjent av Thobias. Funnene ble sjekket mot koden før triagen, blant annet `PRAGMA busy_timeout` (5000 på app-engine-en, 0 med `timeout=0`).
- **Brukerens styring**:
  - Claude la loggrestene fra `main` som første commit på branchen, som i `97f7138` og `e0206a2`, og sa fra om det i stedet for å committe rett på `main`.
  - I det første utkastet til specen var tre valg merket som forslag og ikke vedtak (tiltak 17): navnet på kontraktsfila, feilteksten og testen (e). Thobias ba om gjennomgang av specen først. Den fant blant annet at frontendtesten ville feilet for A og C fra starten, og at testen (e) med en hendelse ikke kunne bevise at noe ventet. Claude anbefalte en variant uten tråder og at formsjekken skulle ligge i `api/mrp.ts`, og Thobias valgte å ta inn funn 1–14. Funn 15 ble avvist, fordi `INPUT_KEYS` fortsatt er i bruk.
  - Kodegjennomgangen viste at varianten Claude selv hadde anbefalt for testen (e), ikke lenger sjekket at appen venter. Det ble rettet med sjekken av `busy_timeout`.
  - Under kodingen fant Claude at én rad i den låste matrisen ikke kan nås på `/forslag`. Raden ble testet på hooken og ført som avvik. Thobias godkjente avviket i kodegjennomgangen.
  - I walkthrough startet Claude backend og frontend før testingen (tiltak 18). Thobias kom ikke videre med «Override content» i Edge og spurte om testen var nødvendig. Claude svarte at R3 er dekket av automatiske tester og at testplanen ikke krever den, og Thobias valgte å ikke teste R3 for hånd. Thobias ba om fakta til observasjonen og skrev den selv. Den er lagt inn ordrett i PR #25.
- **Commit**: `5122051` (loggrester fra `main`), `268ebfb` (spec), `6c8e833` (tiltak 14), `14fe2be`, `baff88e` og `2dbaed3` (tiltak 15), `d8bfcae` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-04 — Story 4.1: API for MPS, åpne ordre og lagerbeholdning med validering, med tiltak 6 fra epic 1

- **Hvorfor**: Epic 4 starter med at API-et skal kunne skrive inndata (FR-5–FR-7) med validering etter FR-8 (AD-7). Tiltak 6 fra retrospektiven av epic 1 (R7) krevde CHECK-begrensninger i specen for 4.1, og to utsatte punkter fra 2.1 og 2.3 skulle avgjøres her.
- **Prompt(er)**: «Start epic 4 med story 4.1.» Thobias ba Claude lese CLAUDE.md, `issues.md`, de åpne tiltakene (særlig 6 og 12) og epic 4 først, lage en branch, committe loggrestene på `main` for seg og skrive en spec til godkjenning. Deretter: «1A, 2A, 3 samlet, og rett [x ] i dokumentasjonscommiten», «Er det mulig å forkorte specen uten at det går på bekostning av kvalitet?», «Gå gjennom specen», «Godkjenn og fortsett», «push og opprett PR-en», «Kjør bmad-walkthrough», «Gi meg relevant info til å skrive observasjonen» og «Godkjenn».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough`, `sesjonslogg` og `sprint_status.py` fra `bmad-retrospective`. Subagenter satte sammen kontekstfila for epic 4, gikk gjennom specen før godkjenning og implementerte specen. Tre subagenter gikk gjennom koden (blind-hunter, edge-case-hunter, verification-gap).
- **Endringer**:
  - `backend/src/rbe/api/validation.py` (ny): behandler for `RequestValidationError` med norsk tekst per feiltype, `StrictBody`, `FieldErrors` og grensesjekkene. Rekkefølgen er lag 1, 404, lag 2, og `detail` har formen `{type, loc, msg}`.
  - `backend/src/rbe/api/mps_lines.py`, `scheduled_receipts.py` og `items.py` (nye), og `main.py`.
  - `backend/src/rbe/db/models.py`: navngitte CHECK-begrensninger med `typeof` (tiltak 6).
  - Tester: `test_mps.py`, `test_scheduled_receipts.py`, `test_on_hand.py` og `test_validation.py` (nye), `tests/api/support.py` (ny, med `fasit_deviations` flyttet fra `test_mrp_run.py`) og én test i `test_auth.py`.
  - AD-5 og AD-7 i arkitekturen, README (Feilsøking), `deferred-work.md` (to punkter lukket eller oppdatert, tre nye for 4.2 og 4.6) og `epic-4-context.md` (ny).
  - `sprint-status.yaml`: epic 4 og 4.1 `in-progress`, så 4.1 `review`. Tiltak 6 satt til `done` med `sprint_status.py`.
- **Verifisering**:
  - Backend: 884 tester består (714 før) og 0 skipped, og Ruff er ren. Hver rad i I/O-matrisen har en test som har kjørt. 422-radene kjøres for `POST` og `PUT` på både MPS og åpne ordre, med et øyeblikksbilde av inndatatabellene før og etter.
  - Scenario B og C gjenskapes gjennom `PUT` og `PATCH` fra seedet A og stemmer med `expected.json`. Hver CHECK er prøvd med en ugyldig rad og sjekket på navnet.
  - Vaktprøve: uten ukesjekken feiler 18 valideringstester.
  - Manuell sjekk gjennom Vite-proxyen: uke 14 ga 200, uke 17 ga 422 med norsk melding, og `Sec-Fetch-Site: same-site` ga 403.
  - Kodegjennomgangen ga 17 rader: 12 rettet i `ce93aec` og 5 avvist med begrunnelse.
- **Brukerens styring**:
  - Claude la loggrestene fra `main` som første commit på branchen og sa fra om det, som i 3.x.
  - Specen hadde tre åpne spørsmål i stedet for antatte vedtak (tiltak 17). Thobias valgte 1A (en kjøpt vare med BOM avvises ikke), 2A (ingen sjekk av gammel `rbe.db` før 4.6) og å holde specen samlet. Han ba også om at `[x ]` i `issues.md` rettes i dokumentasjonscommiten.
  - Thobias spurte om specen kunne kortes uten å miste kvalitet. Claude fjernet det som sto i CLAUDE.md eller i «Felles for alle stories», det som sto to steder, og filer som verken endres eller gjenbrukes. Specen gikk fra omtrent 3 400 til 2 500 tokens.
  - Thobias valgte gjennomgang før godkjenning. Den fant 15 funn, blant annet at SQLite godtar en CHECK som blir `NULL` (FOQ uten kvantum ville sluppet gjennom), at 10^30 ville gitt 500, og at en delt `_load_scenario` ville latt B og C bestå uten API-et. 14 ble tatt inn, og specen økte til omtrent 3 000 tokens.
  - Claude leste selv hele diffen fra subagenten og fant at FR-6 (lager) og FR-7 (åpne ordre) var byttet i koden og testene. Det ble rettet med funnene fra kodegjennomgangen.
  - Skillen ville commite status `done` og sprintstatus `review` rett etter rettingen. Claude fulgte CLAUDE.md og ventet med det til dokumentasjonscommiten etter Thobias sin gjennomgang.
  - I walkthrough startet Claude backend og frontend før testingen (tiltak 18). Men en barneprosess av `fastapi dev` fra den første sjekken holdt fortsatt port 8000 og databasefila, så Thobias kan ha sett data der byggenr. 2 allerede var flyttet. Det ble oppdaget da serverne skulle stoppes, og er ført i sesjonsloggen.
  - Thobias ba om fakta til observasjonen og skrev den selv. Den er lagt inn ordrett i PR #26, og de tre svakhetene den nevner, er ført i `deferred-work.md`.
- **Commit**: `ff98bf6` (loggrester fra `main`), `528e6de` (spec), `dd65005` (FR-5–FR-8), `ce93aec` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-04 — Story 4.2: skjermbildet MPS og lager

- **Hvorfor**: Story 4.2 gir planleggeren et skjermbilde for endringene API-et fra 4.1 kan gjøre (FR-5–FR-8, UX-DR14, UX-DR15, UX-DR17). To observasjoner fra Thobias i PR #26 skulle inn i specen: 422-lista måtte leses som data med en kontrakttest, og `note` måtte sendes ved `PUT`.
- **Prompt(er)**: «Fortsett epic 4 med story 4.2.» Thobias ba Claude lese CLAUDE.md, `issues.md`, `deferred-work.md` og story 4.2 først, committe loggrestene på `main` for seg, lage en branch og skrive en spec til godkjenning som setter 4.1 til `done`, leser `loc` og `msg` som data med en kontrakttest for `{type, loc, msg}` og sender `note` ved `PUT`. Sjekken av gammel `rbe.db` skulle bli i 4.6. Deretter: «Hva anbefaler du?» (to ganger), «Ok», «Ja, start kodegjennomgangen», «Ja, start dem», «1.», `bmad-walkthrough`, «neste» (to ganger), «Gi meg relevant info til observasjon» og observasjonen selv.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Fire subagenter gikk gjennom koden (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Koden ble skrevet av Claude selv, uten subagent.
- **Endringer**:
  - `frontend/src/api/client.ts`: `ApiError.errors` med `{type, loc, msg}`, og `detail` blir meldingene i stedet for JSON. `client.test.ts` oppdatert, og `validation.contract.test.ts` (ny).
  - `testdata/validation-error-shape.json` (ny): kontrakten med nøkler og et ekte eksempel. `test_fr8_detail_matches_contract_file` i `backend/tests/api/test_validation.py` sjekker det ekte svaret mot fila.
  - `backend/src/rbe/api/items.py`: `level_zero` i `GET` og `PATCH /api/items` (vedtak 1), med test i `test_on_hand.py`.
  - `frontend/src/pages/PlanPage.tsx` og `PlanPage.css` (nye), `frontend/src/plan/EditRow.tsx`, `fields.ts` og `useConfirmation.ts` (nye), `frontend/src/api/plan.ts` (ny) og ruten i `App.tsx`.
  - Tester: `PlanPage.test.tsx` (33 tester mot et falskt API i minnet) og `fields.test.ts`.
  - `docs/testplan.md`: 14 steg under «MPS og lager (`/plan`), scenario B og C», gjennomført av Thobias med OK.
  - AD-7 i arkitekturen, EXPERIENCE.md («✓ Slettet.», vedtak 3) og `deferred-work.md` (to punkter fra 4.1 lukket, ett nytt for 4.5).
  - `sprint-status.yaml`: 4.1 `done` og 4.2 `in-progress`, så 4.2 `review`.
- **Verifisering**:
  - Frontend: 199 tester består (155 før), og `npm run build` og Biome er rene. Backend: 886 tester består (884 før) og 0 skipped, og Ruff er ren.
  - Vaktprøve: uten sperren mot å avbryte mens raden lagrer, feiler den nye testen.
  - Manuell sjekk gjennom Vite-proxyen med ny databasefil: `level_zero` bare på RBE-000, og uke 17 ga 422 i formen fra kontraktfila.
  - Kodegjennomgangen ga 27 funn: 14 rettet i `ee7cdf1` og 13 avvist med begrunnelse.
  - Thobias gjennomførte alle 14 stegene i testplanen med resultat OK.
- **Brukerens styring**:
  - Thobias avgrenset specen på forhånd: sjekken av gammel `rbe.db` med CHECK-begrensningene hører til 4.6, og fila skulle slettes før appen startes.
  - Specen hadde tre åpne spørsmål i stedet for antatte vedtak (tiltak 17): hvilken vare en ny MPS-linje gjelder, om `note` skal vises, og om sletting skal gi en bekreftelse. Thobias spurte hva Claude anbefalte og godtok alle tre anbefalingene. Vedtakene ble skrevet først etter svaret.
  - Thobias valgte å rette alle 14 funnene fra kodegjennomgangen etter å ha spurt om en anbefaling. Det viktigste var at «Avbryt» mens en lagring pågikk kunne la et sent svar lukke en annen rad uten å si fra. Testplanen hadde også typografisk minus i «−1», som ville gitt feil melding hvis teksten ble kopiert.
  - Claude startet backend og frontend med ny databasefil før Thobias testet (tiltak 18).
  - Thobias utsatte skjermbildet av `/plan` etter å ha spurt om følgene. Det tas sammen med skjermbildet i 4.3.
  - Thobias ba om fakta til observasjonen og skrev den selv. Den er lagt inn ordrett i PR #27, og svakheten den nevner (`level_zero` uten kontraktfil), er ført i `deferred-work.md` for 4.5.
- **Commit**: `fc743d2` (loggrester fra `main`), `5bc9567` (spec), `65f6ee7` (FR-8), `1ab1a6a` (FR-5–FR-8), `ee7cdf1` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-05 — Story 4.3: tilbakestill til testdata

- **Hvorfor**: Story 4.3 lar sensor og planleggeren sette alle inndata tilbake til scenario A fra appen (FR-3, NFR-5, AD-5, UX-DR17, UX-DR18), i stedet for å stoppe backend og slette `rbe.db`. Skjermbildet av `/plan`, som ble utsatt i 4.2, skulle tas sammen med skjermbildet av dialogen.
- **Prompt(er)**: «Fortsett epic 4 med story 4.3.» Thobias ba Claude lese CLAUDE.md, `issues.md`, `deferred-work.md`, story 4.3 og tiltak 13, 17 og 18 først, lage en branch fra `main` med den upushede commiten for PR #27, og skrive en spec som setter 4.2 til `done`, tar med skjermbildene og legger åpne valg fram som spørsmål. `rbe.db` skulle slettes og serverne startes av Claude før testingen, og ingen prosess skulle stå igjen på port 8000 eller 5173. Deretter: «Hva anbefaler du», «ok», «ja» (kodegjennomgang), «1.», «Ferdig, men jeg utsetter skjermbilde», «ok» (testplan og PR), `bmad-walkthrough`, «neste» (to ganger), «hva anbefaler du», «Gi meg informasjon til å skrive observasjon», observasjonen og «godkjent».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Fire subagenter gikk gjennom koden (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Koden ble skrevet av Claude selv, uten subagent.
- **Endringer**:
  - `backend/src/rbe/api/reset.py` (ny): `POST /api/reset` i transaksjonen `get_session` eier. Fasitfila leses før noe slettes, og en fil som ikke kan leses, gir 500 med meldingen fra `FixtureError` (vedtak 5). Ruteren står i lista med `require_user` i `main.py`.
  - `backend/src/rbe/db/seed.py`: innleggingen er flyttet til `insert_input`, som seed og tilbakestilling deler (AD-4).
  - `backend/tests/api/test_reset.py` (ny, 9 tester): tilbakestilling etter endringer i alle typer inndata og to kjøringer, scenario A mot `expected.json`, brukere og cookie, feil midt i (NFR-5), fasitfil borte eller ugyldig, 401 og 403.
  - `frontend/src/plan/ResetPanel.tsx` (ny): boksen «Testdata», dialogen med `<dialog>` og `showModal()` (vedtak 1) og bekreftelsen. `PlanPage.tsx` henter tabellene og siste kjøring på nytt og monterer `RunPanel` på nytt etterpå. Stiler i `global.css` (`button-danger`, `dialog`) og `PlanPage.css`.
  - Tester: `ResetPanel.test.tsx` (13), nye tester i `PlanPage.test.tsx`, og `dialog.testutil.ts`, fordi jsdom mangler `showModal()`.
  - `docs/testplan.md`: 9 steg under «Tilbakestill til testdata (`/plan`), UJ-2», gjennomført av Thobias med OK. Steg 14 under «MPS og lager» bruker knappen.
  - README («Feilsøking»), AD-5 i arkitekturen, EXPERIENCE.md og skissen (vedtak 6: «mengde per» i dialogteksten), og `deferred-work.md` (nytt punkt for 4.6).
  - `sprint-status.yaml`: 4.2 `done` og 4.3 `in-progress`, så 4.3 `review`.
- **Verifisering**:
  - Backend: 895 tester består (886 før) og 0 skipped, og Ruff er ren. Frontend: 214 tester består (199 før), og `npm run build` og Biome er rene.
  - Vaktprøve: med en commit mellom slettingen og innleggingen feiler NFR-5-testen.
  - Manuell sjekk gjennom Vite-proxyen med ny databasefil: innlogging 200, kjøring 201, tilbakestilling 204, `latest` `null` etterpå og 403 fra en annen side.
  - Kodegjennomgangen ga 20 funn: 4 rettet i `4a9e920` og 16 avvist med begrunnelse.
  - Thobias gjennomførte de 9 stegene i testplanen med resultat OK. Serverne ble stoppet, og ingen prosess sto igjen på port 8000 eller 5173.
- **Brukerens styring**:
  - Thobias ba på forhånd om at åpne valg skulle stå som spørsmål (tiltak 17). Specen hadde seks: dialogelementet, plasseringen av knappen, låsen under redigering, hvor feil vises, meldingen når fasitfila mangler, og om dialogteksten skulle nevne mengde per. Thobias spurte hva Claude anbefalte og godtok alle seks. Vedtakene ble skrevet først etter svaret.
  - Thobias valgte å rette alle funnene som var vurdert som patch. Rettingen av funn 1 (en slettet kjøring kunne bli stående ved siden av en feil) brøt testen som låser R3 fra epic 3. Claude reverserte den og avviste funnet i stedet for å endre det tidligere valget.
  - Claude startet backend og frontend med ny databasefil før Thobias testet (tiltak 18). Da serverne ble stoppet, sto Vite igjen på port 5173, og Claude sjekket kommandolinjen før prosessen ble stoppet.
  - Thobias utsatte begge skjermbildene igjen.
  - Thobias ba om fakta til observasjonen og skrev den selv. Den står ordrett i PR #28, og punktet om `TABLES_TO_CLEAR` er ført i `deferred-work.md` for 4.6.
- **Commit**: `71bcf54` (spec), `15bb179` (FR-3, backend), `7df5eac` (FR-3, frontend og dokumenter), `4a9e920` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-06 — Story 4.4: BOM-tre, med tiltak 12 fra epic 2

- **Hvorfor**: Story 4.4 erstatter plassholderen på `/bom` med produktstrukturen til testfartøyet som et tre, med lavnivåkoden fra MRP-kjernen (FR-4, AD-7, UX-DR12). Tiltak 12 fra retrospektiven av epic 2 (R6) skulle inn i specen: `low_level_codes` avviste også ugyldig MPS og vareparametre, så BOM-treet ville nekte å vise en gyldig BOM.
- **Prompt(er)**: «Fortsett epic 4 med story 4.4 (BOM-tre).» Thobias ba Claude lese CLAUDE.md, `issues.md`, `deferred-work.md`, story 4.4, epic-4-context og tiltak 12, 13, 17 og 18 først, lage en branch fra `main` med den upushede commiten for PR #28, og skrive en spec som setter 4.3 til `done`, tar inn tiltak 12, henter LLC fra `rbe.mrp` via backend, legger åpne valg fram som spørsmål og holder redigeringspanelet utenfor. Skjermbildene fra 4.2 og 4.3 skulle ikke tas med. `rbe.db` skulle slettes og serverne startes av Claude før testingen. Deretter: «1a, 2a, 3a, 4a, 5a – godkjent», «Ja» (kodegjennomgang), «Hva anbefaler du», «ok», «Ja, push og opprett PR-en», `bmad-walkthrough`, «neste» (to ganger), «Alle 7 stegene i testplanen gikk OK», «godkjenn», «Gi meg informasjon til å skrive observasjon» og observasjonen.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Fire subagenter gikk gjennom koden (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Koden ble skrevet av Claude selv, uten subagent.
- **Endringer**:
  - `backend/src/rbe/mrp/llc.py` og `run.py`: `_check_input` er delt i `check_bom` og `check_planning` (tiltak 12). `low_level_codes` kjører bare `check_bom` og finner sykler selv. `run_mrp` kjører BOM-sjekkene og så planleggingen, som før. Kommentaren i `plan.py` og docstringen til `level_zero_items` i `validation.py` er rettet.
  - `backend/src/rbe/api/bom.py` (ny): `GET /api/bom` gir `{items, lines}` flatt og sortert på varenummer, med LLC fra `low_level_codes` (vedtak 1–3). Ruteren står i lista med `require_user` i `main.py`.
  - `testdata/bom-keys.json` (ny): nøklene i svaret, sjekket av `test_bom.py` og `bom.contract.test.ts` (vedtak 5).
  - `backend/tests/api/test_bom.py` (ny, 5 tester) og nye tester i `test_llc.py`: 8 parametriserte tilfeller der `low_level_codes` gir LLC mens `run_mrp` avviser, direkte tester for sykel og like linjer, og rekkefølgen BOM før planlegging.
  - `frontend/src/api/bom.ts`, `frontend/src/bom/tree.ts` (treet og tastene som rene funksjoner), `BomTree.tsx` (tre-semantikk, ett Tab-stopp, valget følger fokus, vedtak 4), `pages/BomPage.tsx` og `BomPage.css`. Ruten i `App.tsx` bytter fra `PlaceholderPage`, som er fjernet. `LoadError` er flyttet fra `PlanPage.tsx` til `components/`.
  - Tester: `tree.test.ts`, `BomPage.test.tsx`, `bom.contract.test.ts` og testdataene i `bom.testdata.ts`.
  - `docs/testplan.md`: 7 steg under «BOM-tre (`/bom`), UJ-2», gjennomført av Thobias med OK. AD-7 i arkitekturen er presisert med de delte sjekkene og formen på svaret.
  - `sprint-status.yaml`: 4.3 `done` og 4.4 `in-progress`, så 4.4 `review` og tiltak 12 `done` (`sprint_status.py`). `deferred-work.md`: rutetesten (VG i gjennomgangen) og 500 ved ugyldig BOM (Thobias sin observasjon).
- **Verifisering**:
  - Backend: 909 tester består (895 før) og 0 skipped, og Ruff er ren. Frontend: 237 tester består (214 før), og `npm run build` og Biome er rene.
  - Vaktprøver: med `check_planning` i `low_level_codes` feiler alle 8 tilfellene, med planleggingen sjekket før BOM-en feiler testen for rekkefølgen, og med → slått av på en utfoldet node feiler 2 frontendtester.
  - Manuell sjekk gjennom Vite-proxyen med ny databasefil: innlogging 200, `GET /api/bom` 11 varer og 12 linjer med LLC som i fasiten, og 401 uten innlogging.
  - Kodegjennomgangen ga 20 funn: 8 rettet i `7d1c647`, 1 utsatt og 11 avvist med begrunnelse. Acceptance Auditor fant ingen brudd på akseptansekriteriene.
  - Thobias gjennomførte de 7 stegene i testplanen med resultat OK, også med skjermleser. Serverne ble stoppet, og ingen prosess sto igjen på port 8000 eller 5173.
- **Brukerens styring**:
  - Thobias ba på forhånd om at åpne valg skulle stå som spørsmål (tiltak 17). Specen hadde fem: formen på svaret, feltene per vare, rekkefølgen på barna, hva klikk og Enter gjør i 4.4, og kontraktfil. Thobias valgte anbefalingen i alle fem. Vedtakene ble skrevet først etter svaret.
  - Funn 6 i kodegjennomgangen viste at delingen hadde snudd rekkefølgen på sjekkene i `run_mrp`, i strid med specen. Thobias spurte hva Claude anbefalte og valgte å rette alle de 8 funnene som var vurdert som patch.
  - Claude spurte før push, fordi specen ikke hadde noen godkjent rekkefølge for gjennomgang som regnes som en bestilling. Thobias ba om push og PR.
  - Claude startet backend og frontend med ny databasefil før Thobias testet (tiltak 18). Vite sto igjen på port 5173 etter at oppgaven var stoppet, og ble stoppet for seg.
  - Thobias ba om fakta til observasjonen og skrev den selv. Den står ordrett i PR #29, og punktet om 500 ved ugyldig BOM er ført i `deferred-work.md`.
- **Commit**: `607e142` (spec), `5d977de` (FR-4, backend), `de1480a` (FR-4, frontend og dokumenter), `7d1c647` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-07 — Story 4.5: justere mengde per, ledetid og partiregel

- **Hvorfor**: Story 4.5 lar planleggeren endre mengde per, ledetid og partiregel i BOM-treet (FR-18), med validering i backend (FR-8, AD-7) og redigeringspanelet fra UX-DR13. Scenario E skulle kunne gjenskapes gjennom API-et og skjermbildet, og ledetid 17 på GIR-220 skulle vise at E1 følger ledetiden og ikke MOT-210 (SM-C2). Thobias sin observasjon i PR #27 om en kontraktfil for `/api/items` skulle vurderes.
- **Prompt(er)**: «Fortsett epic 4 med story 4.5.» Thobias ba Claude lese CLAUDE.md, `issues.md`, `deferred-work.md`, story 4.5, epic-4-context, spec 4.4 og tiltak 13, 17 og 18 først, lage en branch fra `main` med den upushede flettehashen for PR #29, og skrive en spec som setter 4.4 til `done`, legger til panelet, validerer i backend, utvider `GET /api/bom` sammen med `bom-keys.json`, vurderer kontraktfil for `/api/items`, viser scenario E og SM-C2, legger åpne valg fram som spørsmål og holder linjen om ikke-kjørte endringer utenfor. Spørsmålet om skjermbilder skulle stilles. `rbe.db` skulle slettes og serverne startes av Claude før testingen. Deretter: «S1–S8 a, S9 utsett alle tre skjermbildene igjen», «ja, start gjennomgangen», «Rett alle», «Alle stegene i testplanen gikk OK», `bmad-walkthrough`, «Neste» (to ganger), «Hva anbefaler du», «Ok», «Godkjenn. Gi meg relevant info til å skrive observasjon» og observasjonen.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Fire subagenter gikk gjennom koden (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Koden ble skrevet av Claude selv, uten subagent.
- **Endringer**:
  - `backend/src/rbe/api/bom_lines.py` (ny): `PATCH /api/bom-lines/{parent}/{child}` tar mengde per og varedataene for barnet i ett kall og én transaksjon, og svarer `{line, item}` (vedtak 1). Ruteren står i lista med `require_user` i `main.py`.
  - `backend/src/rbe/api/items.py`: `PATCH /api/items/{id}` tar `on_hand` og varedataene, alle valgfrie med minst ett (vedtak 4). `ItemDataBody`, `check_item_data` og `apply_item_data` deles av begge rutene. `ItemOut` har fått `lead_time_weeks`, `lot_rule` og `lot_quantity`.
  - `backend/src/rbe/api/validation.py`: `omitted()`, `check_not_empty`, `check_qty_per`, `check_lead_time` og `check_lot_sizing` (vedtak 2 og 3). `backend/src/rbe/api/bom.py`: partiregel og kvantum per vare, og `bom_items` som også gir svaret fra `PATCH`.
  - `testdata/bom-keys.json` utvidet og `testdata/items-keys.json` ny (vedtak 5), med `BomItem` og `Item` i frontend og kontrakttestene på begge sider.
  - `backend/tests/api/test_bom_edit.py` (ny): scenario E mot `expected.json`, SM-C2 gjennom begge rutene med hele meldingssettet, ledetid 0, FOQ og L4L, 422-tilfellene med databasen sjekket før og etter, 404, 401 og 403. `test_on_hand.py` og `test_validation.py` er oppdatert for den nye svarformen og tom kropp.
  - `frontend/src/bom/EditPanel.tsx` (ny), `BomTree.tsx` (`onOpen` og fokus tilbake), `tree.ts` (`findNode` og `usesOf`), `api/bom.ts` (`patchBomLine` og `patchItemData`), `pages/BomPage.tsx` og `BomPage.css`. Testene står i `BomPage.test.tsx` og `tree.test.ts`.
  - `docs/testplan.md`: 9 steg under «Redigeringspanel (`/bom`), scenario E og SM-C2», og steg 6 under «BOM-tre» er endret. Alle 10 er gjennomført av Thobias med OK. AD-7 i arkitekturen er presisert.
  - `sprint-status.yaml`: 4.4 `done` og 4.5 `in-progress`, så 4.5 `review`. `deferred-work.md`: punktet om validering av mengde per og punktet om kontraktfil for `/api/items` er løst.
- **Verifisering**:
  - Backend: 967 tester består (909 før) og 0 skipped, og Ruff er ren. Frontend: 254 tester består (237 før), og `npm run build` og Biome er rene.
  - Vaktprøver: uten `key` på panelet, uten tømming av kvantum ved L4L, med `onSaved` etter sjekken av `mounted`, og uten fallback til nærmeste synlige forfar feiler én test hver. Fokustesten slo ikke til første gang, fordi `fireEvent.click` ikke flytter fokus i jsdom. Testen fokuserer nå «Avbryt» først.
  - Én panel-test feilet én gang rett etter en endring i testfila, og besto deretter i 20 kjøringer på rad.
  - Manuell sjekk gjennom Vite-proxyen med ny databasefil: innlogging 200, `GET /api/bom` med partiregel og kvantum, og mengde per 0 ga 422.
  - Kodegjennomgangen ga 23 funn: 13 rettet i `f7e7766` og 10 avvist med begrunnelse. Acceptance Auditor fant ingen brudd på intensjonen.
  - Thobias gjennomførte de 10 stegene i testplanen med resultat OK. Serverne ble stoppet, og ingen prosess sto igjen på port 8000 eller 5173.
- **Brukerens styring**:
  - Thobias ba på forhånd om at åpne valg skulle stå som spørsmål (tiltak 17). Specen hadde ni (S1–S9), blant dem ett eller to kall per lagring, feltnavn, L4L med kvantum og kontraktfila. Thobias valgte anbefalingen i S1–S8 og utsatte alle tre skjermbildene igjen (S9). Vedtakene ble skrevet først etter svaret.
  - Thobias valgte å rette alle 13 funn som var vurdert som patch. To var middels alvorlige: treet ble ikke hentet på nytt ved bytte av node under en lagring, og fokus forsvant når den åpne noden var foldet bort.
  - Claude pushet branchen og opprettet PR #30 uten å spørre først. I 4.4 spurte Claude, fordi specen ikke hadde noen godkjent rekkefølge for gjennomgang som regnes som en bestilling (CLAUDE.md), og det gjaldt også her. Claude la også observasjonen inn i PR-beskrivelsen uten å spørre, etter at Thobias hadde skrevet den i chatten.
  - Claude startet backend og frontend med ny databasefil før Thobias testet (tiltak 18). Vite sto igjen på port 5173 etter at oppgaven var stoppet, og ble stoppet for seg.
  - Thobias spurte hva Claude anbefalte i walkthrough, godkjente, ba om fakta til observasjonen og skrev den selv. Den står ordrett i PR #30.
- **Commit**: `7700ca7` (spec), `4d4586b` (FR-18, API, validering og kontrakter), `e75b3fd` (FR-18, panelet og testplanen), `f7e7766` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-08 — Story 4.6: linje om ikke-kjørte endringer

- **Hvorfor**: Story 4.6 er siste story i epic 4. Planleggeren skal se hvor mange endringer som ikke er tatt med i MRP ennå, på `/bom` og `/plan`, og få et varsel på resultatsidene når inndata er endret etter siste kjøring (UX-DR16). Det krever en teller for inndata i backend (AD-6) som øker én gang for hver lagret endring og aldri ved avviste. Første skjemaendring etter 1.3 gjorde at oppstarten måtte oppdage en gammel databasefil (AD-5, deferred-work fra 1.3 og 4.1). Observasjonen i PR #28 om `TABLES_TO_CLEAR` skulle følges opp.
- **Prompt(er)**: «Fortsett epic 4 med story 4.6.» Thobias ba Claude lese instruksene og planleggingsfilene, lage en branch fra `main` med flettehashen for PR #30, og skrive en spec som setter 4.5 til `done`, legger `input_revision` i `planning_settings` og `mrp_run`, øker telleren i alle skriveendepunktene i samme transaksjon, setter den til 0 ved tilbakestilling, viser linjen og varselet, stopper oppstarten ved gammel fil, legger åpne valg fram som spørsmål og spør før push. Spørsmålet om skjermbildene `bom-tre`, `mps-og-lager` og `tilbakestill-dialog` skulle stilles, og `rbe.db` skulle slettes og serverne startes av Claude før testingen, uten prosesser igjen på port 8000 eller 5173. Deretter: svarene på S1–S6, «Godkjent, behold kontraktfila og sett i gang», «Ja, start de fire lagene», «Hva anbefaler du?» (to ganger), «Ja, ikke lest opp, og rett alle 13», «Push og lag PR», `bmad-walkthrough`, «Neste» (to ganger), «Skriv tydeligere hva jeg skal teste i nettleser», «Vær tydeligere med testinstrukser om hvor jeg skal være», «Steg 1–9 er OK», spørsmål om skjermopptaket, «Gi meg informasjon til å skrive observasjonen», observasjonen, «Gi meg informasjon til å skrive refleksjonsnotat» og notatet.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Fire subagenter gikk gjennom koden (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Koden ble skrevet av Claude selv, uten subagent. Skjermbildene ble hentet fra Thobias sitt opptak med ffmpeg og Pillow.
- **Endringer**:
  - `backend/src/rbe/db/models.py`: `input_revision` med CHECK ≥ 0 i `planning_settings` og `mrp_run`. `repository.py`: `bump_input_revision`, `input_revision`, `pending_changes`, og revisjonen lagret med kjøringen i `save_run`.
  - De åtte skriverutene i `mps_lines.py`, `scheduled_receipts.py`, `items.py` og `bom_lines.py` øker telleren etter `flush()`, i samme transaksjon. `mrp_runs.py` lagrer revisjonen med kjøringen. `seed.py`: `insert_input` setter telleren til 0, så seed og tilbakestilling gir samme tilstand.
  - `backend/src/rbe/api/pending_changes.py` (ny): `GET /api/pending-changes` gir `{count}` (vedtak 1). `testdata/pending-changes-keys.json` (ny) med kontrakttestene på begge sider.
  - `backend/src/rbe/db/schema_check.py` (ny): før `create_all` sammenlignes kolonner og CHECK-navn i fila med modellene, og oppstarten stopper med `OutdatedSchemaError`, som nevner fila og det som mangler og sier at fila må slettes (vedtak 4).
  - `backend/tests/api/test_pending_changes.py` og `backend/tests/db/test_schema_check.py` (nye): vakttest over alle skriverutene, én økning per kall, avviste kall (422, 404, 403, 401), rollback etter økningen, kjøring, tilbakestilling, vakt over `TABLES_TO_CLEAR` mot modellene, og gamle filer uten kolonnen og uten CHECK-ene fra 4.1.
  - `frontend/src/mrp/usePendingChanges.ts`, `useRunFeedback.ts`, `PendingLine.tsx` og `RunPanel.tsx` (`RunMessages` og `notice`), `RunMrpButton.tsx` styrt utenfra, `api/pendingChanges.ts`, og sidene `PlanPage`, `BomPage`, `ProposalsPage` og `MrpPage`, med tester og `pending.testutil.ts`.
  - `README.md` (feilsøking ved gammelt skjema), AD-6 i arkitekturen presisert, `docs/testplan.md` med 10 steg under «Ikke-kjørte endringer», og `deferred-work.md` med tre punkter løst.
  - `docs/media/2026-12-08-bom-tre.png`, `2026-12-08-mps-og-lager.png` og `2026-12-08-tilbakestill-dialog.png` (vedtak 6).
  - `sprint-status.yaml`: 4.5 `done` og 4.6 `in-progress`, så 4.6 `review`.
- **Verifisering**:
  - Backend: 1005 tester består (967 før), og Ruff er ren. Frontend: 282 tester består (254 før), og `npm run build` og Biome er rene.
  - Vaktprøver: uten økningen i `PATCH /api/bom-lines`, med en tabell fjernet fra `TABLES_TO_CLEAR`, uten den felles vakten i `useRunFeedback`, uten sjekken av `generation`, med skjemasjekken etter `create_all` og uten `legacy_alter_table` i testfila feiler testene hver gang.
  - Backend startet mot en ekte `rbe.db` fra 7. desember stoppet med «… har et eldre skjema. Den mangler kolonnen mrp_run.input_revision, …». Gjennom Vite-proxyen gikk telleren 0 → 1 → 0 etter tilbakestilling.
  - Kodegjennomgangen ga 20 funn: 13 rettet i `cf2f19a`, 6 avvist med begrunnelse og 1 til vedtak 7. Acceptance Auditor fant ingen brudd på specen.
  - Thobias gjennomførte steg 1–9 med OK. Steg 10 ble prøvd av Claude. Serverne ble stoppet, og ingen prosess sto igjen på port 8000 eller 5173.
- **Brukerens styring**:
  - Specen hadde seks spørsmål (S1–S6, tiltak 17). Thobias valgte anbefalingen i alle. Det første utkastet hadde kontraktfila inne i vedtak 1 uten at Thobias var spurt. Claude flyttet den ut, og Thobias valgte å beholde den.
  - Thobias spurte hva Claude anbefalte for funn #15 og for hvilke funn som skulle rettes, og valgte at linjen ikke leses opp (vedtak 7) og at alle 13 skulle rettes. Den viktigste rettingen var én felles vakt for de to «Kjør MRP» på `/plan`.
  - Claude spurte før push, som Thobias hadde bedt om.
  - Under testingen ba Thobias først om tydeligere testinstrukser, og fant så ikke raden u12/u14 i steg 5. Dataene var riktige, men instruksen sa ikke hvor på siden. Thobias: «Vær tydeligere med testinstrukser om hvor jeg skal være.» Stegene ble skrevet om med side og sted, og regelen er lagret i minnet til Claude.
  - Thobias tok et skjermopptak i full skjerm, og Claude hentet de tre skjermbildene fra det. Vite sto igjen på port 5173 etter at oppgaven var stoppet, og ble stoppet for seg.
  - Thobias ba om fakta til observasjonen og refleksjonsnotatet og skrev begge selv. Observasjonen står ordrett i PR #31.
- **Commit**: `550d205` (spec), `0cc0648` (AD-6, teller og skjemasjekk), `bff36d5` (UX-DR16, linjen og statuslinjen), `cf2f19a` (retting), `7b00560` (testplan og skjermbilder etter gjennomgangen til Thobias), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-08 — Retrospektiv av epic 4

- **Hvorfor**: Epic 4 var ferdig da PR #31 ble flettet. CLAUDE.md sier at `bmad-retrospective` kjøres før neste epic, og at tiltakene føres i sprintstatus med skillens skript.
- **Prompt(er)**: «PR 31 er flettet. bmad-retrospective», og svarene på de tre spørsmålene om vurderingen, når tiltak 19 og 20 skal gjøres, og om tiltak 13 og 18 skal settes til `done`.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-retrospective`, `bmad-review` og `sesjonslogg`. Tre underagenter gikk gjennom kodediffen med hver sin linse (adversarial, edge-case og verification-gap). `git_evidence.py` ga commitene og filendringene, og `sprint_status.py` oppdaterte sprintstatus.
- **Endringer**:
  - `_bmad-output/implementation-artifacts/epic-4-retro-2026-12-08.md` (ny): sammendrag, 5 samlede visninger, 12 funn fra kodediffen, prøve av atferden, 8 funn om prosessen, oppfølging av tiltak 13, 16, 17 og 18, tiltak 19–22 og vurderingen.
  - `sprint-status.yaml`: 4.6, epic 4 og retrospektiven `done`, tiltak 19–22 lagt inn, og tiltak 13 fra epic 2 og 18 fra epic 3 satt til `done`.
  - Sesjonslogg 964: flettehashen for PR #31 (`fb87b6c`, på `main` før branchen).
- **Verifisering**:
  - Backend: 1005 tester består, og Ruff er ren. Frontend: 282 tester består, og `npm run build` og Biome er rene.
  - Mot ekte backend på en database i scratchpad: flyttingen av byggenr. 2 ga antall 1, uke 0 ga 422 uten å endre antallet, kjøringen var lik scenario B i `expected.json`, og tilbakestillingen ga antall 0 og ingen kjøring. Port 8765, 8000 og 5173 var ledige etterpå.
  - Funnene fra underagentene ble sjekket mot koden før de ble ført. Ett funn ble utelatt fordi det var avvist som nr. 17 i 4.6. Ett ble beholdt selv om det lignet nr. 14 i 4.3, fordi vakten det gjelder, kom først i 4.6.
- **Brukerens styring**:
  - Thobias valgte accepted-with-open-items, at tiltak 19 og 20 gjøres i en egen PR før epic 5, og at tiltak 13 og 18 settes til `done`. Alle tre var anbefalingen.
  - `detect-epic` viste 4.6 som uferdig, fordi den sto på `review` etter flettingen. Claude satte den til `done` i retrospektivcommiten, som for 3.4 i retrospektiven av epic 3.
- **Commit**: `fb87b6c` (flettehashen for PR #31), `e46e2c3` (retrospektiven og sprintstatus), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-08 — Tiltak 19 og 20 fra retrospektiven av epic 4

- **Hvorfor**: Retrospektiven av epic 4 fant at feilene lå på grensene mellom storiene, som ingen gjennomgang av én story så: tilbakestilling midt i en kjøring (R1), fokus som falt til `body` (R2), et panel som kunne skrive over varedata (R3), henting uten vakt mot svar i feil rekkefølge (R4, V4) og kvantum som ble tømt (R7). I tillegg manglet kontrakter for hovedplan, åpne ordre og svaret fra `PATCH /api/bom-lines`, scenario D gjennom API-et og en ekte 422 på rotnoden (R9–R12). Thobias bestemte at tiltak 19 og 20 skulle gjøres i en egen PR før epic 5.
- **Prompt(er)**: Thobias ba Claude lese CLAUDE.md, `issues.md`, retrospektiven, tiltakene i sprintstatus og `deferred-work.md`, lage `tiltak/epic-4-retro` fra `main` med `31d76d5`, og skrive en spec med åpne valg som spørsmål (tiltak 17). Rekkefølgen i tiltak 19 var a–e. Det skulle være én commit per tiltak og dokumentasjonen samlet til slutt. Claude skulle slette `rbe.db` og starte serverne før testingen (tiltak 18), gi steg som sier side og sted, stoppe hele prosesstreet og sjekke portene etterpå (tiltak 22), og spørre før push. Deretter: «alle anbefalte», «ja, kjør gjennomgangen», «Hva anbefaler du?», «ok», «alle steg OK», «ja, push og opprett PR-en», «Hva er neste steg», `bmad-walkthrough`, «Neste» (to ganger), «Hva anbefaler du?», «Gi meg informasjon til observasjon og til refleksjonsnotat», og observasjonen og notatet.
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Fire underagenter gikk gjennom koden (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Koden ble skrevet av Claude selv, uten underagent. `sprint_status.py` oppdaterte tiltakene.
- **Endringer**:
  - `frontend/src/bom/EditPanel.tsx` og `api/bom.ts`: `baseline` og `changes()`, så bare endrede felt sendes. «Ingen endringer å lagre.» i grått uten kall, og kvantumet beholdes ved L4L (19a, 19e).
  - `frontend/src/mrp/useRunFeedback.ts` (`clear()` og `usePageRun`), `RunPanel.tsx` (`feedback` som prop) og sidene `PlanPage`, `ProposalsPage` og `MrpPage`. `ResetPanel` er låst mens en kjøring pågår (19b).
  - `frontend/src/pages/BomPage.tsx` og `PlanPage.tsx`: generasjonsteller, med ett nummer per tabell og `Promise.allSettled` i `loadAll` på `/plan` (19c).
  - `frontend/src/mrp/PendingLine.tsx` (`onFocusLost` med opprydding i `useLayoutEffect`) og `RunMrpButton.tsx` (`ref`) (19d).
  - `testdata/mps-lines-keys.json` og `testdata/scheduled-receipts-keys.json` (nye), `bom_line_edit` i `testdata/bom-keys.json`, og `frontend/src/api/plan.contract.test.ts` (ny) (20a, 20b).
  - `backend/tests/api/test_mps.py` (kontrakt og scenario D), `test_scheduled_receipts.py` og `test_bom_edit.py`. Testene for sidene og `PendingLine` er utvidet (20a–20d).
  - `docs/testplan.md`: ny seksjon «Tiltak 19» med 8 steg, og steg 2 under «Redigeringspanel» og steg 8 under «Ikke-kjørte endringer» skrevet om.
  - Ført tilbake: Spec Change Log i specen for 4.5 og presisering i AD-7 i arkitekturen. To utsatte funn i `deferred-work.md`.
  - `sprint-status.yaml`: tiltak 19 og 20 `in-progress`, så `done`.
- **Verifisering**:
  - Backend: 1008 tester består (1005 før), og Ruff er ren. Frontend: 300 tester består (282 før), og build og Biome er rene. Hele frontendsettet besto 10 av 10 kjøringer etter rettingen.
  - Vaktprøver: hver retting ble tatt bort midlertidig, og testen for den feilte. Tabellen står i Implementation Notes i specen.
  - Før specen ble kroppen fra R12 prøvd mot backend. Den ga én feltfeil, ikke to.
  - Kodegjennomgangen ga 17 funn: 10 rettet i `d51ca8f`, 3 utsatt og 4 avvist.
  - Thobias gjennomførte de 8 nye stegene og 2 steg på nytt på en ny databasefil, med resultat OK. Begge prosesstrærne ble stoppet med `taskkill /T`, og port 8000 og 5173 var ledige.
- **Brukerens styring**:
  - Specen hadde sju spørsmål (S1–S7). Thobias valgte anbefalingen i alle med «alle anbefalte».
  - Thobias spurte hva Claude anbefalte for patch-funnene og for godkjenningen, og fulgte anbefalingen begge gangene.
  - Valg Claude tok uten å spørre: `Promise.allSettled` i `loadAll` (i rettingen), grå farge på «Ingen endringer å lagre.», og at fokustesten skulle vente på panelets fokuseffekt. Thobias var enig i oppførselen til «Prøv igjen» i observasjonen.
  - Feil fra Claude som ble fanget:
    - Funn 17 ble avvist uten å sjekke koden, og var reelt.
    - Biome-feilen før commiten for 19b ble skjult av `| tail`.
    - Docstrings i `backend/src` ble endret mot specen, og tatt tilbake.
    - En test brukte feil ledetid for GIR-220.
    - Den første R4-testen på `/plan` testet ikke det den skulle, fordi telleren ble lest etter at kallet hadde ventet. Vaktprøven viste det.
  - Claude spurte før push, som Thobias hadde bedt om.
  - Thobias ba om fakta til observasjonen og refleksjonsnotatet og skrev begge selv. Observasjonen står ordrett i PR #33.
- **Commit**: `daa5f0f` (spec), `fa69139` (19a), `fb504c8` (19b), `dfac55f` (19c), `91473ff` (19d), `120d9a2` (19e), `7269df5` (20a), `a6e2fe7` (20b), `a174a44` (20c), `ca64438` (20d), `d51ca8f` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.


## 2026-12-09 — Story 5.1: sammenligning av kjøringer i kjernen

- **Hvorfor**: Første story i epic 5 (FR-17, AD-1, AD-6). Visningen i 5.2 og 5.3 skal markere hva som endret seg siden forrige kjøring, og regelen for hva som er «det samme» forslaget, den samme meldingen og den samme cellen, skal stå ett sted, i kjernen.
- **Prompt(er)**: Thobias ba Claude starte epic 5 med 5.1:
  - lese CLAUDE.md, `issues.md`, sesjonslogg 962, retrospektiven av epic 4, tiltakene i sprintstatus og `deferred-work.md`
  - lage branchen fra `main`, så `fd540b3` blir med i spec-commiten
  - følge tiltak 17 og 22, og ta tiltak 16 og 21 inn i specen for 5.2
  - vurdere funn 10 og 11
  - skrive specen med åpne valg som spørsmål, følge det faste mønsteret, og spørre før push

  Deretter svarte Thobias:
  - «anbefalingene på alt, også funn 10 og 11»
  - «Gå gjennom specen»
  - «Brukte du ikke bmad-walkthough?» og «nei. følg anbefalingene på S6–S8»
  - «Godkjenn og fortsett», «a, og behold commiten» og «ja, push og opprett PR-en»
  - `bmad-walkthrough` på PR #34, «neste» to ganger og «godkjent»
  - «Gi meg informasjon til å skrive observasjonen» og det samme for refleksjonsnotatet, og så skrev han begge selv
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. Underagentene:
  - én kompilerte `epic-5-context.md`
  - én gikk gjennom specen før godkjenningen
  - én skrev koden og rettingene
  - tre gikk gjennom koden (Blind Hunter, Edge Case Hunter og Verification Gap)
- **Endringer**:
  - `backend/src/rbe/mrp/compare.py` (ny) med `compare_runs`, eksportert i `__init__.py`.
  - `backend/tests/mrp/test_compare.py` (ny, 15 tester) og `fasit_run` i `support.py`.
  - AD-6 i `ARCHITECTURE-SPINE.md` og FR-17 i `prd.md` er presisert: `before` og `after` i cellene, `item` på forslagene, hele meldinger og vedtak 9.
  - `epic-5-context.md` (ny), specen med vedtak 1–9 og triagelogg, og sprintstatus (5.1 og epic 5 `in-progress`, så 5.1 `review`).
  - To punkter i `deferred-work.md`: funn 10 og 11 vurderes på nytt i 6.1, og kontraktfil for svaret i 5.2.
- **Verifisering**:
  - Backend: 1023 tester består (1008 før), 0 skipped. Ruff er ren.
  - Tallene i akseptansekriteriene ble regnet ut fra `expected.json` før specen ble skrevet (A→B 11/11, A→C 1/0, A→E 6/4).
  - Fem vaktprøver: vedtak 9, sorteringen av cellene, `improved`, uke 0 for frigivelser og bare felles varer ble tatt bort én om gangen, og hver gang feilet en test.
  - A→B og A→C ble også kjørt på kjernens egne resultater i terminalen og ga det samme.
  - Kodegjennomgangen ga 12 funn: 1 ble vedtak 9, 8 er rettet i `a236ca9`, og 3 er avvist.
  - Ikke prøvd i nettleser, fordi 5.1 ikke har noen side i appen.
- **Brukerens styring**:
  - Thobias valgte anbefalingen på alle de ni spørsmålene. Det var S1–S5 og S6–S8, og funn 1 i kodegjennomgangen, som ble vedtak 9.
  - Thobias valgte å la specen gå gjennom en egen gjennomgang i stedet for å godkjenne den med en gang. Den fant 12 funn, blant dem tre feil i specen Claude hadde skrevet:
    - forslagene manglet `item`
    - raden for tilfellet som bygges i testen, kunne ikke testes
    - Code Map hevdet at `_exception_key` kunne gjenbrukes, men den kaster `TypeError` på en dict
  - Thobias spurte om `bmad-walkthrough` var brukt på specen. Den var ikke det: gjennomgangen var valget i `bmad-build`, og walkthroughen hører til PR-en.
  - Etter vedtak 9 sier `bmad-build` at koden skal tilbakestilles og lages på nytt. Thobias valgte å beholde kode-commiten og rette i rettingscommiten, fordi endringen var på noen få linjer.
  - Paringen etter plass fulgte FR-17 ord for ord. Regelen var skrevet i UX-steget, og først kodegjennomgangen viste at den gir feil resultat når den første av to like meldinger er løst.
  - Specen ble på om lag 1 750 tokens, over målet på 1 600, og Thobias godkjente den slik.
  - Valg Claude tok uten å spørre: diffen til kodegjennomgangen utelot `_bmad-output/implementation-artifacts`, så bare Edge Case Hunter så specen. Triageloggen og statusen i specen ble holdt utenfor rettingscommiten, etter CLAUDE.md og ikke etter `bmad-build`.
  - Claude spurte før push, som Thobias hadde bedt om. Thobias ba om fakta til observasjonen og refleksjonsnotatet og skrev begge selv. Observasjonen står ordrett i PR #34.
- **Commit**: `d256a3d` (spec), `465f9a3` (FR-17), `a236ca9` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-10 — Story 5.2: markering i bestillingsforslag og meldinger

- **Hvorfor**: Andre story i epic 5 (FR-17, UX-DR8, UX-DR19). `compare_runs` fra 5.1 fant endringene, men API-et sendte dem ikke, og `/forslag` markerte ingenting. Storyen tok også inn fire saker:
  - tiltak 16: kjørestatusen eies på tvers av sidene
  - tiltak 21: antallet ikke-kjørte endringer settes til 0 når en kjøring lykkes
  - observasjonen i PR #34: en kontraktfil for svaret
  - punktet fra 3.3: nye meldinger skal synes også når seksjonen er skjult
- **Prompt(er)**: Thobias ba Claude fortsette med 5.2:
  - lese CLAUDE.md, `issues.md`, sesjonslogg 961, spec 5.1, `epic-5-context.md`, tiltakene og `deferred-work.md`
  - lage branchen fra `main`, så `9a0c30e` blir med i spec-commiten
  - ta tiltak 16 og 21, PR #34 og punktet fra 3.3 inn i specen
  - legge fram åpne valg som spørsmål med anbefaling (tiltak 17)
  - slette `rbe.db` og starte serverne før testing, og stoppe hele prosesstreet etterpå (tiltak 22)
  - minne om skjermbilde og video, og spørre før push

  Deretter svarte Thobias:
  - «Anbefalingen på alle, behold hele specen»
  - «Det er ikke mulig å forkorte specen uten å miste kvalitet?» og «Ja, kort den slik før jeg godkjenner»
  - «Gå gjennom specen med underagent først», «Anbefalingen på alle, rett resten slik du foreslår» og «Godkjenn og fortsett»
  - «Send alle stegene her», «Alle stegene OK» og «Ja, push og opprett PR-en»
  - «Det kommer ikke noe "ny" … i steg 4» under videoopptaket, og «Klipp bort det mellom 01:36 og 01:41»
  - `bmad-walkthrough`, «neste» to ganger og «Godkjent, legg generatorskriptet for eksempelfila i repoet»
  - ba om fakta til observasjonen og refleksjonsnotatet, og skrev begge selv
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. Underagentene:
  - én gikk gjennom specen før godkjenningen
  - én skrev koden og laget selv kode-commiten
  - tre gikk gjennom koden (Blind Hunter, Edge Case Hunter og Verification Gap)

  ffmpeg fra PyPI-pakken `imageio-ffmpeg` gjennom uv ble brukt til å klippe og komprimere videoen.
- **Endringer**:
  - Backend:
    - `changes` i `MrpRunOut` (`api/mrp_runs.py`) og `previous_run` i `db/repository.py`
    - API-tester i `tests/api/test_mrp_run.py`
    - `change_examples` i `tests/mrp/support.py` og skriptet `tests/mrp/write_change_examples.py`
  - Testdata:
    - `mrp-run-changes-keys.json` (ny)
    - `mrp-run-changes-examples.json` (ny, ekte compare_runs-svar for seks overganger)
    - `"changes"` i `mrp-run-keys.json`
  - Frontend:
    - `RunProvider` (ny) i `AppLayout`, og `useRunPage` på alle sidene
    - `settle()` i `usePendingChanges`
    - markeringene i `messages.ts`, `MessagesSection.tsx`, `ChangeTag.tsx` (ny), `proposals.ts` og `ProposalsPage.tsx`
    - typene for `changes` i `api/mrp.ts`, og tester
  - Dokumenter:
    - presisering under AD-6 i `ARCHITECTURE-SPINE.md`, og vedtak 9 i `epic-5-context.md`
    - specen med vedtak 1–5 og triagelogg
    - 16 steg i `docs/testplan.md`, skjermbilde og video i `docs/media/`
    - `deferred-work.md`: to punkter løst og ett nytt
    - sprintstatus: 5.2 `review`, og tiltak 16 og 21 `done`
- **Verifisering**:
  - Backend: 1037 tester består (1023 før), 0 skipped. Frontend: 338 tester i 28 filer. Ruff, `tsc -b` og Biome har ingen funn.
  - Kontraktfila sjekkes mot et ekte svar i backend og mot `RunChanges` med `satisfies` i frontend. Eksempelfila sjekkes mot `compare_runs` og mot generatoren. En vaktprøve (ett forslag fjernet fra A-B) ga to feilende tester.
  - Gjennomgangen av specen ga 15 funn. 11 er rettet, og 4 ble vedtak.
  - Kodegjennomgangen ga 16 funn. 9 er rettet i `710567c`, og 7 er avvist.
  - Thobias kjørte de 16 stegene i nettleseren med ny databasefil, og alle var OK. Vite lyttet to ganger på 5173 etter at oppgaven var stoppet, og prosesstreet ble stoppet for hånd (tiltak 22).
- **Brukerens styring**:
  - **Specen:** Thobias valgte anbefalingen på alle spørsmålene (vedtak 1–5), og valgte å beholde hele specen som én story. Han spurte om specen kunne kortes uten å miste kvalitet, og den ble kortet fra om lag 3 000 tokens ved å fjerne gjentakelser. Han ba om en uavhengig gjennomgang av specen før han godkjente den. Den fant 15 funn, blant dem feilformulerte rader i matrisen Claude hadde skrevet.
  - **Videoen:** første opptak ga ingen «ny» i steg 4. Manuset til Claude hadde ingen kjøring før lageret ble endret, og Claude hadde i tillegg først kalt UJ-1 for UJ-2. Hullet viste seg å finnes også i UJ-2 i PRD-en og i README. Det er ført i `deferred-work.md` og ikke rettet, etter tiltak 17.
  - **Walkthroughen:** Thobias ba om at generatoren for eksempelfila skulle inn i repoet. Claude hadde laget fila med et engangsskript i scratchpad-mappa, og ingen av gjennomgangene hadde tatt det opp.
  - **Valg Claude tok uten å spørre:**
    - underagenten laget kode-commiten selv
    - tiltak 17 og 22 står åpne som faste arbeidsmåter, mens 16 og 21 er lukket
    - skjermbildet, testplanen og videoen ble holdt utenfor rettingscommiten og lagt i dokumentasjonscommiten, som skjermbildene i 3.x
  - **Push og PR:** Claude spurte før push, som Thobias hadde bedt om. Observasjonen hans står ordrett i PR #35.
- **Commit**: `a995e14` (spec), `8b49a17` (FR-17), `710567c` (retting), `fcbaf25` (generatoren etter walkthroughen), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-10 — Story 5.3: markering av endrede celler i MRP-tabellen

- **Hvorfor**: Siste story i epic 5 (FR-17, UX-DR11). `changes.cells` kom med i svaret fra API-et i 5.2, men `/mrp/:vare` markerte ingenting. Med denne storyen virker kjerneflyten UJ-1 fra start til slutt. Først på branchen kom to README-saker fra forrige sesjon: en utdatert statuslinje og UJ-2, som forutsatte en kjøring før lageret endres (Thobias sin observasjon i PR #35).
- **Prompt(er)**: Thobias ba Claude fortsette med 5.3 med `bmad-build`:
  - lese CLAUDE.md, `issues.md`, sesjonslogg 960, spec 5.2, `epic-5-context.md`, tiltakene og `deferred-work.md`
  - lage branchen fra `main`, så loggcommitene blir med
  - rette README linje 13 og UJ-2 i README og PRD-en i egne commits før specen, og vise teksten før commit
  - ta inn i specen at eksempelfila lages på nytt med `write_change_examples` hvis `compare_runs` eller fasiten endres
  - legge fram åpne valg som spørsmål med anbefaling (tiltak 17)
  - slette `rbe.db`, starte serverne selv og kjøre MRP på utgangspunktet før første endring, og stoppe prosesstreet etterpå (tiltak 22)
  - minne om skjermbilde og video av UJ-1, lage manus og sjekke det med ny databasefil
  - spørre før push

  Deretter svarte Thobias:
  - rettet at `main` lå to commits foran origin, ikke én
  - «Ja, commit de to README-commitene» og «Anbefalingen på alle fire»
  - «Gå gjennom specen med underagent først» og «Godkjenn og fortsett»
  - «Si hva jeg skal gjøre» (stegene skulle stå i chatten, ikke bare i testplanen) og «Alt OK»
  - spurte om adresselinjen skulle være med i videoen, og sa fra at det ikke skjedde noe når han holdt musa over GIR-220
  - «Ja, ta med steg 8 og lukk punktet» og «Sjekke at alt er riktig på videoen»
  - «Ja, push og opprett PR-en», `bmad-walkthrough`, «neste» to ganger og «Godkjenn»
  - ba om fakta til observasjonen og skrev den selv
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. Underagentene:
  - én gikk gjennom specen før godkjenningen
  - én skrev koden og laget selv de to kode-commitene, og rettet funnene fra kodegjennomgangen
  - tre gikk gjennom koden (Blind Hunter, Edge Case Hunter og Verification Gap)

  ffmpeg fra `imageio-ffmpeg` gjennom uv ble brukt til å sjekke og komprimere videoen, og Pillow til skjermbildet.
- **Endringer**:
  - README: statuslinja etter epic 1–5, ny seksjon «Prøv appen» med UJ-2 trinn for trinn, og lenke til videoen av UJ-1
  - PRD: UJ-2 kjører MRP på utgangspunktet først
  - Frontend:
    - `itemChangedCells` og `previousBefore`/`previous` i `tableRows` (`mrp/mrpTable.ts`)
    - `CellContent` og avkrysningsboksen i `mrp/MrpItemTable.tsx`, og tilstanden i `pages/MrpPage.tsx`
    - `changed-cell` i `MrpPage.css`, `.checkbox` i `global.css` og `--font-weight-changed-cell` i `tokens.css`
    - tester i `mrpTable.test.ts` og `MrpPage.test.tsx`
  - Dokumenter:
    - vedtak 1–3 i EXPERIENCE.md og DESIGN.md
    - specen med vedtak 1–4 og triagelogg
    - «Endrede celler» (12 steg) og «UJ-1 fra start til slutt» (6 steg) i `docs/testplan.md`
    - skjermbilde og video i `docs/media/`
    - sprintstatus: 5.2 `done` og 5.3 `review`
- **Verifisering**:
  - Frontend: 353 tester i 28 filer (338 før). Backend: 1037 tester, 0 skipped, og backend er urørt. Ruff, Biome og `npm run build` har ingen funn.
  - Gjennomgangen av specen ga 13 punkter. 11 er rettet, 1 er avvist og 1 var uten funn. Blant funnene var en tom markert celle i «Før u1» ved 1 → 0, og skjermleserteksten som ville gitt tallet to ganger.
  - Kodegjennomgangen ga 12 funn. 4 er rettet i `0ada195`, og 8 er avvist.
  - Thobias kjørte alle 18 stegene i nettleseren med ny databasefil, og alle var OK. Manuset til videoen ble prøvd på nytt gjennom API-et med ny databasefil før opptaket. Claude sjekket videoen bilde for bilde. Port 8000 og 5173 var ledige etterpå (tiltak 22).
- **Brukerens styring**:
  - **README:** Thobias ville se teksten før commit. README hadde ingen seksjon der sensor prøver appen, så Claude foreslo «Prøv appen», som Thobias godtok.
  - **Specen:** Thobias valgte anbefalingen på alle fire spørsmålene (vedtak 1–4) og ba om en gjennomgang før han godkjente. Den fant blant annet at «Før u1» ville bli en tom markert celle. Claude løste det etter vedtak 1 og sa fra om det, i stedet for å spørre på nytt.
  - **Nettleseren:** Claude viste først bare til testplanen. Thobias ba om stegene i chatten («Si hva jeg skal gjøre»).
  - **Videoen:** manuset ba Thobias holde musa over GIR-220 i steg 2 uten å si at ingenting skulle skje. Thobias sa fra, og Claude foreslo å hoppe over det. Thobias spurte om adresselinjen skulle være med. Svaret ble nei, etter regelen om nettleserramme i CLAUDE.md, og steg 8 ble skrevet om.
  - **Observasjonen** i PR #36 er Thobias sine egne ord. Den peker på at varelista ikke viser hvilke varer som har endringer, og det er ført som åpent punkt.
  - **Valg Claude tok uten å spørre:**
    - underagenten laget kode-commitene selv, også statuslinja i README
    - skjermbildet viser verktøytipset med boksen av, og testplanen ble rettet etter bildet i stedet for å ta et nytt
    - specen står som `in-review`, som i 5.1 og 5.2
- **Commit**: `85c8c1c` og `faaf14e` (README og UJ-2), `525c46d` (spec), `0b9e127` og `82fdcf2` (FR-17), `0ada195` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-10 — Retrospektiv av epic 5

- **Hvorfor**: Epic 5 var ferdig da PR #36 ble flettet (`7f49a47`). CLAUDE.md sier at `bmad-retrospective` kjøres før neste epic, og at tiltakene føres i sprintstatus med skriptet til skillen.
- **Prompt(er)**: Thobias ba om retrospektiven i ti punkter:
  - lese CLAUDE.md, `issues.md`, sesjonslogg 959, specene, `epic-5-context.md`, tiltakene, `deferred-work.md` og retrospektiven av epic 4
  - lage `retro/epic-5` fra `main`, så `27d2daf` blir med
  - sette 5.3, epic 5 og retrospektiven til `done`, og føre tiltakene inn med skriptet
  - sjekke tiltak 17, 18 og 22
  - ta med det han fant i epic 5, og at KI-en tilpasset dokumentasjonen etter skjermbildet i 5.3
  - vurdere hvilke åpne punkter som skal inn i specen for 6.1
  - følge tiltak 17, vise utkastet før commit og spørre før push

  Deretter svarte Thobias:
  - anbefalingen på de fire spørsmålene
  - «Ja, accepted-with-open-items, commit utkastet og CLAUDE.md»
  - «Ja, push og opprett PR-en»
  - `bmad-walkthrough`, «neste» to ganger og «godkjenn»
  - ba om fakta til observasjonen og refleksjonsnotatet, og skrev begge selv
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-retrospective`, `bmad-review`, `bmad-walkthrough` og `sesjonslogg`. Tre underagenter gikk gjennom kodediffen `13c25b4..7f49a47` med hver sin linse (adversarial, edge-case og verification-gap). `sprint_status.py` oppdaterte sprintstatus.
- **Endringer**:
  - `_bmad-output/implementation-artifacts/epic-5-retro-2026-12-10.md` (ny):
    - sammendrag og 4 samlede visninger
    - 12 funn fra kodediffen (R1–R12) og prøve av atferden
    - 8 funn om prosessen (P1–P8)
    - oppfølging av tiltak 17 og 22, tiltak 23–25, vurderingen og vedtakene
  - `sprint-status.yaml`:
    - 5.3, epic 5 og retrospektiven `done`
    - tiltak 23–25 lagt inn
    - tiltak 17 fra epic 3 og 22 fra epic 4 satt til `done`
  - `CLAUDE.md`: nye seksjoner «Vedtak og avvik» (tiltak 17, utvidet med regelen om avvik fra planen) og «Testing i nettleseren» (tiltak 18 og 22).
  - `issues.md`: punktene om retrospektiven og Vite på port 5173 er lukket, og varelista er merket «ikke i 6.1».
- **Verifisering**:
  - Backend: 1037 tester består. Ruff check og format er rene.
  - Frontend: 353 tester består (28 filer). `npm run build` og Biome er rene.
  - Mot ekte backend på en database i scratchpad:
    - A→B ga 11/11 og MOT-210 `worsened`, med celler for alle 11 varene
    - A→C ga celler bare for GIR-220, også i «Før u1»
    - to like kjøringer og første kjøring etter tilbakestilling ga tomme `changes`
    - port 8000 og 5173 var ledige etterpå
  - Linsene ga 17 funn. De ble sjekket mot koden, slått sammen der de overlappet, og 12 ble ført. Ett ble droppet: `itemChangedCells` tåler allerede at `cells` mangler.
- **Brukerens styring**:
  - Thobias ba selv om at funnene han hadde gjort, og skjermbildet i 5.3, skulle med. Det ble P1 og P3. P3 er en feil Claude gjorde i dokumentasjonscommiten for 5.3.
  - Fire spørsmål med anbefaling (Q1–Q4), og Thobias valgte anbefalingen på alle:
    - tiltak 17 og 22 lukkes og blir regler i CLAUDE.md
    - skjermbildet tas på nytt i 6.1
    - specen for 6.1 får rutetest, typesjekk i `npm test` og en gjennomgang av alle åpne punkter, uten varelista
  - Thobias avgjorde vurderingen: accepted-with-open-items.
  - Bestillingen sa at tiltak 18 sto åpent. Det var satt til `done` etter retrospektiven av epic 4, og Claude sa fra om det i stedet for å lukke det på nytt.
  - Valg Claude tok uten å spørre:
    - 5.3 og epic 5 ble satt til `done` for hånd i to linjer, fordi skriptet bare setter retro-nøkkelen, som i retrospektiven av epic 4
    - dokumentasjonscommiten ble lagt etter walkthroughen, etter CLAUDE.md
  - Thobias gikk gjennom PR #37 med `bmad-walkthrough` og godkjente uten rettinger. Observasjonen og refleksjonsnotatet skrev han selv. Observasjonen står ordrett i PR-en.
- **Commit**: `27d2daf` (flettehashen for PR #36), `8cb6d91` (retrospektiven og sprintstatus), `2668bc0` (CLAUDE.md), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-11 — Tiltak 23 og 24 fra retrospektiven av epic 5

- **Hvorfor**: Retrospektiven av epic 5 fant fem funn på grensene mellom storiene (R1–R4, R6, tiltak 23), og at det Thobias fant, lå rundt diffen der ingen gjennomgang spurte (P1, tiltak 24). Thobias valgte å ta dem i en egen PR før story 6.1, som tiltak 19 og 20 før epic 5.
- **Prompt(er)**:
  - en bestilling i seks punkter: lese kildene, lage branchen fra `main` med flettehashen for PR #37, legge fram hvordan tiltakene skulle tas som spørsmål med anbefaling, og hva specen for 6.1 skal ta inn senere
  - «A på begge, egen PR og persistent_facts»
  - «A på alle fire» (S1–S4)
  - svar på det nye spørsmålet om tiltak 15: «Vedtak 1 gjelder»
  - «Ja, start gjennomgangen», «Hva anbefaler du» og «Ja» om raden for R6
  - stegene i nettleseren, «stopp backend» og «start backend»
  - «Ja, push og opprett PR-en», `bmad-walkthrough` med «neste» to ganger og godkjenning
  - ba om grunnlag til observasjonen og refleksjonsnotatet, og skrev begge selv
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Fire underagenter gikk gjennom diffen (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Koden ble skrevet av Claude selv, uten underagent. `sprint_status.py` oppdaterte tiltakene.
- **Endringer**:
  - `frontend/src/mrp/useLatestRun.ts` (R1), `pages/ProposalsPage.tsx` (R2), `mrp/messages.ts` (R3) og `mrp/RunProvider.tsx` (R6), med tester. R4 er nye tester i `MrpPage.test.tsx`.
  - `_bmad/custom/rundt-diffen.md`, `bmad-code-review.toml` og `bmad-walkthrough.toml` (nye), og seksjonen «Gjennomgang rundt diffen» i `CLAUDE.md` (tiltak 24).
  - `docs/testplan.md`: 6 steg under «Tiltak 23».
  - DESIGN.md: vedtak 2 i `removed-row`.
  - Specen for tiltakene med vedtak, triagelogg og Implementation Notes. Merknad i specen for tiltak 15. Tiltak 23 og 24 satt til `done`.
- **Verifisering**:
  - Frontend: 359 tester består (353 før). Bygget og Biome er rene. Backend er uendret, og 1037 tester består.
  - Vaktprøve for hver retting. Testen for `/mrp/` i R6 feilet bare 2 av 5 ganger uten normaliseringen, før funn 1 ga den fast tidsrekkefølge. Etter det feilet den 6 av 6.
  - Kodegjennomgang i fire lag med de faste spørsmålene rundt diffen for første gang: 9 funn, 8 rettet i `8b8e426`, 1 avgjort av Thobias og 10 avvist.
  - Thobias gjennomførte de 6 stegene i nettleseren på en ny database, og alle var OK. Port 8000 og 5173 var ledige etterpå.
- **Brukerens styring**:
  - Thobias valgte anbefalingen på alle spørsmålene: egen PR, `persistent_facts` og S1–S4.
  - Da R1 traff vedtaket fra tiltak 15 (epic 3), stoppet Claude og stilte et nytt spørsmål i stedet for å løse det «etter vedtaket». Thobias svarte at vedtak 1 gjelder.
  - Om raden for R6 spurte Thobias «Hva anbefaler du» før han svarte, og valgte så å rette ordlyden.
  - Første utkast av observasjonen sa at walkthroughen fant tingene. Claude pekte på at det var kodegjennomgangen, og Thobias endret teksten selv.
  - Feil Claude gjorde, som ble fanget av gjennomgangen:
    - spørsmålene sto ulikt i de to filene, selv om specen sa likt
    - vaktprøven for R6 ble rapportert som god, men besto ved et tilfelle
  - Første R6-test fulgte den tvetydige ordlyden i matrisen og prøvde feil oppførsel. Claude skrev om testen, ikke koden, og sa fra om det før gjennomgangen.
  - Valg Claude tok uten å spørre:
    - vaktprøven for R4 tok bort `showRun` i stedet for å fjerne `changes` fra svaret
    - backend ble startet med fast `RBE_SESSION_SECRET`, så steg 6 ikke logget ut
- **Commit**: `4a66a0a` (spec), `35844b9`, `e274b57`, `e934abe`, `46d5e48`, `271f212` (R1–R6), `758cf3f` (tiltak 24), `8b8e426` (retting), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-11 — Endringsforslag: appen på nett via Render (NFR-8, AD-12)

- **Hvorfor**: Thobias vil at appen skal være tilgjengelig på nett med en egen URL. PRD-en og arkitekturen sa at appen bare kjøres lokalt (NFR-1, AD-8, AD-11, og «Drift utenfor lokal maskin» under Utsatt).
- **Prompt(er)**:
  - «Jeg ønsker at applikasjonen skal være tilgjengelig på nett, med en egen URL. Hvordan skal jeg gå frem?»
  - «Hvor mye mer arbeid og kostnad ved fly.io?»
  - «Vi går for Render, start med correct-course»
  - svar på fire spørsmål, «demo/demo», og godkjenning av forslag 1–5 og hele endringsforslaget
  - «Skal jeg ikke skrive observasjon til PR?», «Ja, angre, push og opprett PR-en»
  - «Kjør bmad-walkthrough», «neste» to ganger, «Hva anbefaler du», «Ja» og «Godkjenn»
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-correct-course`, `bmad-walkthrough` og `sesjonslogg`. Nettsøk for prisene hos Fly.io og Render.
- **Endringer**:
  - `_bmad-output/planning-artifacts/sprint-change-proposal-2026-12-11.md` (ny).
  - PRD: nytt krav NFR-8.
  - Arkitektur: nytt vedtak AD-12 (Render, `Dockerfile`, `render.yaml`, FastAPI serverer `frontend/dist`, SQLite tømmes ved omstart, `RBE_HTTPS_ONLY`, demo/demo). Tillegg i AD-8 (én statisk rute utenfor `/api/`), AD-9 (ny variabel) og AD-11 (Docker bare for Render). Nytt diagram, ny rad i kartet, og Utsatt-raden er avgjort.
  - `epics.md`: NFR-8 og AD-12, ny story 6.2 «Appen på nett», README-storyen flyttet til 6.3.
  - `sprint-status.yaml`: `6-2-appen-på-nett` og `6-3-readme-for-sensor-prøvd-på-ren-maskin`.
- **Verifisering**:
  - Hver tekstendring sjekket med at den gamle teksten fantes nøyaktig én gang, og diffene lest.
  - Prisene hos Fly.io og Render sjekket på nett, med forbehold der kildene sprikte. Ingen kode er endret.
  - `bmad-walkthrough` på PR #39 fant fem risikopunkter. Tre ble rettet i arkitekturen (`b580a4d`): faktafeilen i AD-8 om HTTPS, stiene i imaget og belastningen fra innloggingsforsøk i AD-12. To hører til specen for 6.2 (ruteregelen og at `RBE_HTTPS_ONLY` settes på Render).
- **Brukerens styring**:
  - Claude anbefalte Render gratis framfor Fly.io, fordi appen lager testdataene på nytt ved oppstart. Thobias valgte Render etter å ha spurt om arbeid og kostnad ved Fly.io.
  - Claude anbefalte et eget demopassord på nett. Thobias spurte om risikoen ved demo/demo, fikk den lagt fram og valgte demo/demo. Risikoen står som kjent avveining i AD-12.
  - Thobias valgte ny story i epic 6 og statiske filer som unntak i rutetesten, begge etter anbefalingen.
  - Claude oppdaget at README-storyen (6.2) ville måtte endres på nytt hvis nettstoryen kom etter. Thobias valgte å bytte nummer, så nettstoryen ble 6.2.
  - Claude spurte om en presisering av ruteregelen (appen må starte uten `dist` uansett) i stedet for å avgjøre den selv. Thobias godkjente den.
  - Thobias spurte om han ikke skulle skrive en observasjon til PR-en. Det avslørte at Claude hadde laget dokumentasjonscommiten før gjennomgangen, mot CLAUDE.md. Den ble angret lokalt før push.
  - **Feil Claude gjorde:** rettingscommiten `b580a4d` fikk også med AI-loggen, sesjonsloggen og `issues.md` fra før gjennomgangen, fordi de lå klare etter angringen og commiten ikke var begrenset til arkitekturfila. Commiten var pushet, så den står (ingen force-push). Thobias svarte «Godkjenn» uten å svare direkte på om feilen skulle stå med en merknad eller reverteres. Claude valgte merknaden og sa fra om det.
  - Thobias skrev observasjonen selv, og den står ordrett som kommentar i PR #39.
- **Commit**: `0ec3900` (endringsforslaget), `8b03e07` (PRD), `d59f447` (arkitektur), `006c864` (epics og sprintstatus), `b580a4d` (rettinger fra gjennomgangen, med loggfilene ved en feil), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-11 — Story 7.1: eksport av bestillingsforslag og MRP-tabell til CSV (FR-19)

- **Hvorfor**: Thobias spurte om sidespor kunne bygges parallelt med kjernen, og valgte idé 12 (eksport til Excel) fra en liste med forslag. Claude hadde anbefalt idé 10 (KI som testverktøy). Bestillingsforslagene og MRP-tabellen fantes bare som visning, så planleggeren kunne ikke ta dem med til innkjøp.
- **Prompt(er)**:
  - «Er det mulig å jobbe med sidespor, som enkelte nye funksjoner, parallellt med at jeg jobber med kjernen av systemet?», «Hvilken av disse vil du anbefale?» og «Jeg ønsker 12.»
  - svar på spørsmålene om FR-19 og epic 7, CSV for Excel, innholdet og worktree. «Vent med Vite-endringen»
  - «Unntak som kan kuttes» om SM-C1, «Alle samlet» og «Godkjent, før inn endringene»
  - «Ja, start specen for 7.1», svar på de fem åpne valgene, «Gå gjennom», «Før u1» = 0 og «Godkjenn og fortsett»
  - «Godta avviket (Recommended)» om `userEvent.tab()`
  - stegene i nettleseren: «ja», «Jeg trenger mer tid» og «Skjermbildet ligger under redd ball express. Alt funket.»
  - «Ja» til push og PR, `bmad-walkthrough` med «Neste» to ganger, «Hva anbefaler du?», «Godkjenn» og grunnlag til observasjonen, som Thobias skrev selv
- **Verktøy/modell**: Claude Code (Opus 5.5) i en egen git worktree (`Red Ball Express-eksport`), med `bmad-correct-course`, `bmad-build`, `bmad-walkthrough` og `sesjonslogg`. En underagent gikk gjennom specen før godkjenningen. Kodegjennomgangen hadde tre lag med underagenter (Blind Hunter, Edge Case Hunter og Verification Gap). Koden ble skrevet av Claude selv. Pillow komprimerte skjermbildet.
- **Endringer**:
  - Planendringen: FR-19 i PRD-en som unntak fra SM-C1, epic 7 med story 7.1 i `epics.md` og sprintstatus, raden i arkitekturen og i EXPERIENCE.md, og `sprint-change-proposal-2026-12-11-eksport-csv.md`.
  - `frontend/src/mrp/csv.ts`, `download.ts` og `DownloadCsvButton.tsx` (nye), med tester i `csv.test.ts` og `download.test.ts`. Knappen på `/forslag` og `/mrp/:vare`, med tester i begge sidetestene. `ROWS`, `pad` og `pastDueTotal` eksporteres.
  - `docs/testplan.md`: 12 steg under «Eksport til CSV». README, DESIGN.md og raden for FR-19 i `epics.md`.
  - `docs/media/2026-12-11-eksport-i-excel.png`.
- **Verifisering**:
  - Frontend: 378 tester består etter flettingen av main (359 før storyen, 372 før flettingen). Bygget og Biome er rene. Backend er uendret, og 1037 tester består.
  - Vaktprøver for innholdet og formatet: forslag fra `visible`, tom «Før u1», uten BOM og uten doblede `"`. Hver mutasjon fikk minst én test til å feile.
  - Specgjennomgang: 15 punkter, 13 rettet og 1 avgjort av Thobias. Kodegjennomgang: 14 funn, 6 rettet i `6f1f334`, 1 utsatt, 6 avvist og 1 avvik godtatt av Thobias.
  - Thobias gikk gjennom alle 12 stegene i nettleseren og i Excel, og alle var OK. Port 8000 og 5173 var ledige etterpå.
  - `bmad-walkthrough` på PR #40 fant fire risikopunkter. Ingen ble rettet, og ett er utsatt til story 6.3 (engelsk Excel).
- **Brukerens styring**:
  - Thobias valgte idé 12 framfor Claudes anbefaling (idé 10).
  - Claude skrev først «bestillingsforslagene på /plan» i et spørsmål og rettet det selv til `/forslag`.
  - Claude oppdaget at FR-19 bryter SM-C1 (mer funksjonalitet er ikke et mål før SM-1 til SM-3 er nådd), og la det fram som et nytt spørsmål. Thobias valgte at eksporten er et unntak som kuttes hvis 7.1 ikke er flettet før 6.1.
  - De fem åpne valgene ble lagt fram med anbefaling, og Thobias valgte anbefalingen på alle.
  - Gjennomgangen av specen fant at «Før u1» uten forfalte forslag var uklart. Thobias avgjorde at det skal stå `0`.
  - Oppgavelista krevde `userEvent.tab()`, men pakken finnes ikke, og specen forbyr nye avhengigheter. Claude la det fram som avvik, og Thobias godtok det med Tab og Enter prøvd for hånd.
  - Mens storyen pågikk, ble PR #38 og #39 flettet. Endringsforslaget for nettversjonen hadde samme filnavn som forslaget for eksporten. Claude ga sitt eget forslag nytt navn (`cc5dcc8`) i stedet for å røre den andre sesjonens fil, og flettet main inn (`9e3db5c`) før PR-en.
  - Feil Claude gjorde: et testnavn var gjettet til «Hovedmotor» (riktig er «Hovedmotor (import)»), og testen leser nå navnet fra `input.json`. To mutasjoner ble først kjørt samtidig, så den ene skjulte den andre, og de ble kjørt på nytt hver for seg.
  - Thobias skrev observasjonen selv, og den står ordrett som kommentar i PR #40.
- **Commit**: `f0a37f6` (planendringen), `4e12105` (spec), `0e0fddf` (kode), `6a48937` (dokumenter), `6f1f334` (retting), `cc5dcc8` (filnavn), `9e3db5c` (fletting av main), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-11 — Retrospektiv av epic 7

- **Hvorfor**: Epic 7 var ferdig da PR #40 ble flettet (`07290e9`). CLAUDE.md sier at `bmad-retrospective` kjøres før neste epic, og `issues.md` hadde punktet «kjør retrospektiven for epic 7 før story 6.1».
- **Prompt(er)**: Thobias ba om å fortsette med specen for 6.1 i sju punkter. Bestillingen var skrevet før PR #39 og #40 ble flettet, og ba om å rydde i et notat som allerede lå på `main`, og avklare PR #39, som allerede var flettet.

  Deretter svarte Thobias:
  - «Kjør retroen først (Recommended)» da Claude viste at epic 7 var flettet uten retrospektiv
  - anbefalingen på de fire spørsmålene i retrospektiven
  - «Ja. Skal vi ikke gå gjennom den først?» om push, og deretter gjennomgang på PR-en etter push
  - `bmad-walkthrough` med «neste» to ganger, «godkjenn» og «rett den i en egen commit» om R2
  - «Gi meg informasjon til observasjon», og skrev observasjonen selv
- **Verktøy/modell**: Claude Code (Opus 5.5) i worktreen `Red Ball Express-eksport`, med `bmad-retrospective`, `bmad-review`, `bmad-walkthrough` og `sesjonslogg`. Tre underagenter gikk gjennom kodediffen for 7.1 med hver sin linse (adversarial, edge-case og verification-gap). `sprint_status.py` oppdaterte sprintstatus. Rolldown pakket `csv.ts` til prøven mot ekte backend.
- **Endringer**:
  - `_bmad-output/implementation-artifacts/epic-7-retro-2026-12-11.md` (ny):
    - sammendrag og 4 samlede visninger
    - 12 funn fra kodediffen (R1–R12) og prøve av atferden
    - 7 funn om prosessen (P1–P7)
    - oppfølging av tiltak 25, tiltak 26, vurderingen og vedtakene
  - `sprint-status.yaml`: 7.1, epic 7 og retrospektiven `done`. Tiltak 26 lagt inn.
  - Sesjonslogg 957: flettehashen for PR #38. Sesjonslogg 955 og `issues.md`: flettehashen for PR #40 (`bb42e71`, fra før økten).
- **Verifisering**:
  - Backend: 1037 tester består. Ruff check og format er rene.
  - Frontend: 378 tester består (30 filer). `npm run build` og Biome er rene. `csv.test.ts` består også med `TZ=UTC`, som viser hullet i R2.
  - Mot ekte backend på port 8011 med en database i scratchpad: CSV fra en ekte kjøring ga 19 forslag med BOM og PLT-900 lik `expected.json`, med filnavn i lokal tid. Port 8000, 8011 og 5173 var ledige etterpå.
  - Linsene ga 21 funn. De ble sjekket mot koden, slått sammen der de overlappet, og 12 ble ført. Tre ble droppet: tom fil uten uker (funn 14 i triageloggen), filteret i `proposalsCsv` (kontrakten står i kommentaren og testes på siden) og mellomrom i navn (W1).
- **Brukerens styring**:
  - Claude viste at bestillingen var utdatert (steg 2–4 var allerede gjort) og at epic 7 manglet retrospektiv. Thobias valgte å ta retroen før 6.1.
  - Fire spørsmål med anbefaling, og Thobias valgte anbefalingen på alle:
    - R1–R6 blir tiltak 26 i 6.1
    - vedtak 4 beholdes (R7)
    - ingen ny regel om worktrees (P1)
    - accepted-with-open-items
  - R7 ville endret vedtak 4, og Claude la det fram som spørsmål i stedet for å godta det selv.
  - Thobias spurte om PR-en ikke skulle gjennomgås før push. Claude viste til rekkefølgen i CLAUDE.md og spurte, og Thobias valgte gjennomgang på PR-en.
  - Walkthroughen fant at R2 påsto at hullet gjaldt tjeneren for nettversjonen. Det var en feil Claude gjorde, fordi filnavnet lages i nettleseren. Thobias valgte å rette den (`17f2c66`).
  - Valg Claude tok uten å spørre:
    - Flettehashen for PR #38 ble først committet på `main`, så flyttet til `retro/epic-7` med `cherry-pick`, og lokal `main` ble satt tilbake til `origin/main`.
    - 7.1 og epic 7 ble satt til `done` for hånd i to linjer, som i retrospektiven av epic 5.
    - Specen for 7.1 står fortsatt på `in-review`, som 5.3.
  - Thobias skrev observasjonen selv etter fakta fra Claude, og den står ordrett i PR #41.
- **Commit**: `c6951b1` (flettehashen for PR #38), `93fb099` (retrospektiven og sprintstatus), `17f2c66` (rettingen av R2), pluss dokumentasjonscommiten som inneholder denne oppføringen.

## 2026-12-13 — Tillegg til retrospektiven av epic 7

- **Hvorfor**: Thobias ba om retrospektiven av epic 7 med fem punkter han ville ha sett på. Den var allerede gjort og flettet (PR #41), men punkt 2, 3 og 5 var ikke avgjort i den.
- **Prompt(er)**: «Kjør bmad-retrospective for epic 7» med fem punkter: sidesporet i egen worktree, unntaket fra SM-C1, nettlesertest etter siste fletting, tiltakene fra epic 5 og utsatt arbeid til 6.1 og 6.3. Bestillingen sa at worktreen «Red Ball Express-eksport» sto på `retro/epic-7` med `bb42e71` upushet. Etter at Claude viste tilstanden: «ja, lag tillegget på ny branch fra main».
- **Verktøy/modell**: Claude Code (Opus 5.5) med `sprint_status.py` fra `bmad-retrospective` og `sesjonslogg`. Ingen underagenter.
- **Endringer**:
  - `prd.md` (§7.1 og §8) og `epics.md` (epic 7): én setning om at 7.1 ble flettet før 6.1 (T1).
  - `epic-7-retro-2026-12-11.md`: tiltak 27 og avsnittet «Tillegg 2026-12-13» med T1–T3.
  - `sprint-status.yaml`: tiltak 27 lagt inn og satt til `done` med skriptet.
  - `CLAUDE.md`: regel under «Testing i nettleseren» om at nettlesertesten gjelder koden etter siste fletting (tiltak 27).
- **Verifisering**:
  - T1: `git log` viser flettingen av PR #40 kl. 12.43 og specen for 6.1 kl. 15.56 samme dag.
  - T2: `git diff --stat 9e3db5c^1 9e3db5c -- frontend` viser sju endrede kildefiler i frontend, blant dem `ProposalsPage.tsx`. W4 i triageloggen for 7.1 viser at Thobias godkjente uten ny test.
  - T3: lest `deferred-work.md` og specen for 6.1 på `story/6-1-testplan-og-sporbarhet`. Setningen om FR-15/16 rettes i oppgave 7, og engelsk Excel står åpen for 6.3.
  - Skriptet returnerte `ok: true` for begge kallene. Ingen kode er endret, så ingen tester er kjørt.
- **Brukerens styring**:
  - Claude viste at bestillingen var utdatert før noe ble endret: retrospektiven var flettet, worktreen var på `story/6-2-appen-pa-nett`, og hovedmappen var ikke på `main`. Claude kjørte ikke retrospektiven på nytt.
  - Claude anbefalte et tillegg i stedet for en ny retrospektiv, og Thobias svarte «ja».
  - Valg Claude tok uten å spørre:
    - Ny worktree `Red Ball Express-retro7` på `retro/epic-7-tillegg` fra `origin/main`, så verken hovedmappen eller 6.2-worktreen ble rørt.
    - Tiltak 27 ble satt til `done` med en gang, fordi regelen kom inn i CLAUDE.md i samme branch.
    - Ordlyden i regelen er Claudes og ble ikke lagt fram før commit.
- **Commit**: `c9af7c5` (T1), `e1adade` (tillegget og tiltak 27), `81cd093` (regelen i CLAUDE.md), og dokumentasjonscommiten.

## 2026-12-11 — Story 6.1: gjennomføre testplanen og sjekke sporbarheten (SM-1, SM-2, SM-4, NFR-6, NFR-7)

- **Hvorfor**: Sensor skal kunne etterprøve testene og spore hvert krav til kode og test. Testplanen var ført bit for bit, sporbarhetstabellen i `epics.md` var utdatert, og R5 og R8 (epic 5) og tiltak 25 og 26 (epic 7) sto åpne.
- **Prompt(er)**: Lag spec for 6.1 med vedtak 1–10 → kode (R5, R8, tiltak 26) → kodegjennomgang og retting → gjennomfør testplanen i tre økter med stegene i chatten → tiltak 25, sporbarhet og opprydding → «Automatiske tester» på siste commit → push og PR → walkthrough → dokumentasjon.
- **Verktøy/modell**: Claude Code (Opus 5.5), `bmad-spec`, `bmad-code-review` med tre linser i underagenter, `bmad-walkthrough`, `sprint_status.py` fra `bmad-retrospective`, Pillow for skjermbildet, `sesjonslogg`. Claude startet og stoppet backend og frontend og endret databasen med SQL for scenario C og D.
- **Endringer**:
  - `4869173` (FR-15): én rute `mrp/:vare?` og ny `App.test.tsx`.
  - `1dc34d7` (FR-17, FR-19): `"test": "tsc -b && vitest run"`, typevakten `assertRunChanges`, TZ låst i `vite.config.ts`, CSV-testhullene R1–R6.
  - `10ba59c` (SM-2, NFR-6): testplanen med «Automatiske tester», steg 11 i «Endrede celler» og «Tastatur og farger».
  - `fecd289`: retting av 12 funn fra kodegjennomgangen. Triageloggen i specen kom med i denne commiten, ikke i dokumentasjonscommiten som mønsteret sier.
  - `57dbd15`: resultatene fra økt (a) og endringen av vedtak 2.
  - `07ec12a`: resultatene fra økt (b).
  - `ed11941`: resultatene fra økt (c), og «Forventet» i steg 8 under Tiltak 19 rettet fra «Siste kjøring: nå» til «i dag kl. HH:MM».
  - `694e4f6` (tiltak 25): `docs/media/2026-12-14-endrede-celler.png` med boksen på, teksten tilbake til steg 4 i «Endrede celler», og det gamle bildet slettet.
  - `bbe6684` (SM-4, NFR-7): `docs/sporbarhet.md`, lenke fra `epics.md` (tabellen erstattet) og README.
  - `8d5d9d3`, `f174497`, `249dc78`: kommentar om I-110 i begge `.toml`-filene, `deferred-work.md` ryddet, og tiltak 25 og 26 satt til `done` med skriptet.
  - `447531b` (FR-18): fire fokussjekker i `BomPage.test.tsx` venter på effekten i `EditPanel.tsx` (I-99). Bare testene er endret.
  - `ef44281`: «Automatiske tester» på `447531b`.
  - `68c9812`: `main` med 6.2 flettet inn (vedtak 10). Konfliktene i `docs/testplan.md` og `sprint-status.yaml` er løst ved å beholde begge sidene.
  - `02e10f6`, `f28741d`: 6.2 i sporbarheten (NFR-8, FR-1, FR-2, NFR-2), og «Automatiske tester» på nytt etter flettingen.
- **Verifisering**:
  - Etter rettingen av kodegjennomgangen: frontend 409 tester i 31 filer, også med `TZ=UTC`. Biome og bygget er uten feil. Backend 1037 passed, ruff uten feil.
  - Etter flettingen av `main` (`02e10f6`): backend 1080 passed, 0 skipped, og ruff uten feil. Frontend 409 tester, også med `TZ=UTC`, og Biome og bygget uten feil.
  - Ustabile tester: på `249dc78` feilet én av 14 frontendkjøringer. 30 kjøringer med lagrede utdata viste 4 feil i to tester i `BomPage.test.tsx`. Etter `447531b` besto 30 av 30.
  - Sporbarheten: et skript sjekket at alle 55 stiene finnes, at hver seksjon finnes i testplanen, og at FR-1–FR-19 har en rad.
  - Økt (a) i nettleseren på `fecd289`: Bestillingsforslag 1–11, Meldinger 1–7, MRP-tabell 1–12 og Endrede celler 9–12 er OK. Før et steg ble ført, sjekket Claude backend-loggen for kallene og databasen for tilstanden.
  - Økt (b) på `fecd289`: UJ-1, MPS og lager, Tilbakestill til testdata, BOM-tre og Redigeringspanel, alle 45 stegene OK.
  - Økt (c) på `fecd289`: Ikke-kjørte endringer 1–9, Tiltak 19, Innlogging, Startside og meny og Tastatur og farger, alle 41 stegene OK. Claude startet backend uten `backend/.env` for Innlogging steg 5, og målte at en kjøring tar om lag 0,25 s for å forklare to kjøringer etter flere trykk i Tiltak 19 steg 8.
- **Brukerens styring**:
  - R5 var ikke en feil, fordi testene består også med to ruter. Thobias valgte likevel å beholde én rute og testene.
  - Thobias spurte om alle stegene var nødvendige, fordi mye testes flere ganger. Claude målte endringene i appkoden siden hver testdato og la fram tre valg med anbefaling. Thobias valgte «etter alder», og vedtak 2 ble endret i Spec Change Log.
  - Thobias sa at instruksene var dårlige da han falt av i en blokk med tette steg. Claude gikk over til ett steg per melding, med én handling per linje.
  - Claude førte ikke «ok» og «det funker» som OK når backend-loggen viste at stegene ikke var gjort (backend aldri stoppet, GIR-220 aldri endret, ingen kall etter omstart). Spurte i stedet.
  - Feil fra Claude: da tilstanden for scenario E ble laget på nytt via API-et, satte Claude mengden for SEK-110 til 6 i stedet for 4. Det ga feil antall uthevede celler. Claude fant det ved å sammenligne med `mrp-run-changes-examples.json`, rettet det og sa fra før steget ble prøvd på nytt.
  - Økt (b): Claude hoppet over skjermleseren i MPS og lager steg 6 med feil begrunnelse og rettet seg selv. I Redigeringspanel steg 9 ba instruksen om å lagre en verdi som allerede var lagret, som ikke gir noe kall (tiltak 19b). Backend-loggen avslørte det.
  - Økt (c): «Siste kjøring: nå» i Tiltak 19 steg 8 var feil i testplanen fra `d51ca8f`, fordi `formatRunTime` aldri har gitt «nå». Claude rettet ikke planen selv, men la fram valget, og Thobias valgte å rette «Forventet» og føre steget som OK.
  - Økt (c): Thobias ville ikke skrive ned det skjermleseren leste i Tastatur og farger steg 12. Claude foreslo å kopiere med Caps Lock+Ctrl+X, men ba om pil ned, mens merkelappene står foran lenken i kortet. Etter to forsøk satte Thobias steget som godkjent. Resultatet sier hva som ble kopiert, og at linja med «Forverret» ikke ble det.
  - Økt (c): Thobias godtok at Tastatur og farger steg 9 føres som OK med merknad, selv om to kjøringer ble slått sammen.
  - 2026-12-14: skjermleseren hadde lest «Visual Studio Code vindu». Claude spurte før noe annet om øktene var kjørt i nettleseren i VS Code. Thobias svarte Edge, så resultatene gjelder.
  - Tiltak 25: det første skjermbildet var et utsnitt uten menyen. Claude brukte det ikke, men viste avviket fra «hele siden» i testplanen og spurte. Thobias tok et nytt bilde (P3 fra retroen av epic 5 var nettopp at bildet ikke stemte med planen).
  - Én av 14 frontendkjøringer feilet, og testen var ukjent. Claude la fram to valg med anbefaling: 30 nye kjøringer for å finne testen, eller føre avviket. Thobias valgte 30 kjøringer, som fant årsaken.
  - Bestillingen sa «ikke flett main», men vedtak 10 sier at `main` flettes inn når 6.2 er flettet først, og det var det. Claude flettet ikke, men viste konfliktene fra `git merge-tree` og spurte. Thobias valgte å flette.
  - Walkthroughen: Claude pekte på at akseptansekriteriet for 6.1 i `epics.md` fortsatt sier at tabellen står «sist i dette dokumentet». Thobias valgte å la kriteriet stå, fordi lenken holder.
- **Commit**: `3798931`, `4869173`, `1dc34d7`, `10ba59c`, `fecd289`, `57dbd15`, `07ec12a`, `ed11941`, `694e4f6`, `bbe6684`, `8d5d9d3`, `f174497`, `249dc78`, `447531b`, `ef44281`, `68c9812`, `02e10f6`, `f28741d`, pluss dokumentasjonscommiten som inneholder denne oppføringen. PR #46.

## 2026-12-14 — Story 6.2: appen på nett (NFR-8, AD-12)

- **Hvorfor**: Sensor kunne bare prøve appen ved å installere uv og Node og starte to prosesser. NFR-8 og AD-12 ble lagt til 2026-12-11, og 6.2 skulle gi én tjeneste på Render med HTTPS. Funn 1 og 5 fra gjennomgangen av PR #39 skulle tas med.
- **Prompt(er)**:
  - Bestillingen: les sesjonsloggen 956, `issues.md`, story 6.2 og AD-12. Svar først på trinnvise instrukser for Render, med side og plassering, og legg fram tjenestenavn og eget domene som spørsmål med anbefaling, med priser sjekket på nett. Skriv så specen med funn 1 og 5 fra PR #39.
  - «Kan jeg fortsette med C og D, før jeg har fått godkjenning fra faglærer? Hvorfor ikke bare kjøpe et domene når det er så billig?», «må det være bindestrek? og hvorfor frankfurt?», «Hva anbefaler du?» to ganger og «Ja, skriv specen med de fire vedtakene»
  - «Gpdkjent», «Ja, start gjennomgangen» og «1, og rett alle ni i én commit»
  - domenet: «Skal jeg ta web 5?», «Er domene.no riktig nettsted å kjøpe fra?» og «Domenet er kjøpt hos domene.no»
  - GitHub: «Hvordan sjekker jeg om faglærer har godkjent?», «ok. PR 44 er flettet», «Ja til 2 og 3, det var meningen», «Er det et dårlig alternativ? Jeg har fortsatt ikke fått godkjenning» og «Vi går for offentlig URL»
  - oppsett C–E og steg 1–12 med skjermbilder, ett steg om gangen, og «Vi går for omstart i stedet for dvale»
  - «Start walkthrough av PR #48», «neste» to ganger, «Rett steg 3 til Application, ellers godkjent», «Gi meg informasjon til å skrive observasjon» og «Ja, post den ordrett»
  - «Ta stegene lokalt, flett main inn» etter at Claude viste at 6.1 var flettet og ga konflikter
- **Verktøy/modell**: Claude Code (Opus 5.5) i worktreen `Red Ball Express-eksport`, med `bmad-code-review`, `bmad-walkthrough` og `sesjonslogg`. Kodegjennomgangen hadde fire underagenter (Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor). Websøk for priser og Render-dokumentasjonen. `imageio-ffmpeg` og Pillow hentet ut og komprimerte skjermbildet.
- **Endringer**:
  - Backend: `rbe/api/frontend.py` (ny) med stikonverteringen `frontend` som aldri passer med `api/`, 404 under `/assets/` og `no-cache` på `index.html`. `create_app(frontend_dist)`, `FRONTEND_DIST` og `https_only` i `config.py`, `RBE_HTTPS_ONLY` i `.env.example`.
  - Tester: `test_frontend_static.py` og `test_render_yaml.py` (nye), utvidet `test_routes_require_login.py`, `test_auth.py`, `conftest.py` og `support.py`. `pyyaml` som utviklingsavhengighet.
  - `Dockerfile`, `.dockerignore` og `render.yaml` i repoets rot.
  - `docs/testplan.md`: «Nettversjon på Render (6.2)» med oppsett A–E og steg 1–12, resultater og funnet om dvale. README: «Prøv på nett» med skjermbilde, og feilsøking. AD-12 og story 6.2 i `epics.md`.
  - `docs/media/2026-12-14-innlogging-pa-nett.png`.
- **Verifisering**:
  - Backend: 1080 tester består (1037 før), ruff uten funn. Vaktprøver: uten unntaket for `api` feiler 7 tester, uten `is_relative_to` 4, og med `value: true` uten anførselstegn feiler testen for funn 5.
  - Ekte `npm run build` prøvd gjennom `TestClient`. Docker finnes ikke lokalt, så imaget ble bygd første gang på Render, og det gikk på første forsøk (`f8fce3e`).
  - Kodegjennomgang: 25 funn i 11 grupper. R1–R10 rettet i `8c60d50`, R11 utsatt (Docker-bygget prøves bare på Render), 10 avvist.
  - Claude sjekket tjenesten fra terminalen (helse, 404 som JSON, `Secure` på cookien, `no-cache`, DNS og videresending fra http og www). Thobias gikk gjennom oppsett C–E og steg 1–12 i Edge 2026-12-14, og alt var OK etter at steg 11–12 ble lagt om.
  - `bmad-walkthrough` på PR #48 fant fire risikopunkter. Ett ble rettet (`4fa98c7`).
  - Etter flettingen av `main` med 6.1 (`1bd5103`) tok Thobias steg 2, 4 og 5 på nytt lokalt med bygd frontend servert av backend (tiltak 27), og alle var OK. 1080 backendtester og 409 frontendtester består.
- **Brukerens styring**:
  - Thobias valgte navnet `redballexpress` uten bindestrek, og eget domene med en gang («Nå»). Han kjøpte det hos domene.no, ikke hos Domeneshop som Claude hadde sjekket prisene hos.
  - Thobias flettet PR #44 og PR #45 før dokumentasjonen var ferdig, med vilje. Tjenesten ble derfor opprettet fra `main`, og arbeidet fortsatte på samme branch med nye PR-er.
  - Godkjenningen av Render-appen i organisasjonen kom ikke. Claude la fram offentlig URL, kopi av repoet og venting. Thobias valgte offentlig URL og manuell utrulling, og avviket er ført i AD-12.
  - Dvaletesten feilet: tjenesten sov ikke, fordi roboter sendte `GET /` flere ganger i minuttet. Claude stoppet og spurte i stedet for å rette testplanen etter resultatet. Thobias valgte omstart, og README lover ikke lenger dvale.
  - I gjennomgangen ba Thobias om at steg 3 skulle si **Application**. Observasjonen skrev han selv, og Claude postet den ordrett i PR #48 etter at han ba om det.
  - Feil Claude gjorde: `git checkout origin/main --` løsnet HEAD i worktreen (ingenting gikk tapt). Antall funn i triageloggen ble først talt til 33, riktig er 25. Datoformatet i `last_updated` ble først skrevet som DD-MM-YYYY. Et `git commit -a` med stier feilet før rettingscommiten.
  - Claude advarte mot å installere Render-appen på den personlige kontoen, og om at support-PIN-en hos domene.no ikke må med på bilder i repoet.
- **Commit**: `2f3d3a7` (spec), `a5c5374` og `d8200c5` (kode), `99baa88` (dokumenter), `8c60d50` (retting), `4dd0e2b` (fletting av main), `260a9f8` og `1ba18b9` (PR #45), `49fc1bc`, `5203ed3`, `78f7fa9` og `4fa98c7` (PR #48), `1bd5103` (fletting av main med 6.1), og dokumentasjonscommiten.

## 2026-12-14 — Story 6.3: README for sensor, prøvd på ren maskin (SM-3, NFR-1, NFR-2)

- **Hvorfor**: Sensor skal kunne kjøre appen fra README alene på under 15 minutter (SM-3). README manglet skjermbilder av appen slik den er nå, versjoner, mappestruktur, avgrensningen av v1 og veien for engelsk Excel (W2 fra 7.1, I-115, I-118), og den var aldri prøvd på en maskin uten prosjektet. Siste story i epic 6.
- **Prompt(er)**:
  - Bestillingen: les CLAUDE.md, minnet, story 6.3, README, sporbarhet, testplan, deferred-work og I-111–I-118. Avklar status for 6.2 først, sjekk README mot AC 1, skriv specen etter mønsteret fra 6.1 med åpne valg som spørsmål, og la Thobias gjøre prøven selv ett steg om gangen. «Spør meg før push. Jeg går gjennom PR-en med bmad-walkthrough og fletter selv.»
  - «Jeg jobber med 6.2 i en annen sesjon», og svar på de fire spørsmålene (alle anbefalte), «Ja, commit specen og gå videre med README», «La den bli, og kjør kodegjennomgangen», «1.» (R1)
  - Prøven: «Må dette gjøres? Jeg finner ikke windows sandbox», «Jeg har ikke tilgang til å gjøre det», «Jeg kan bruke en annen windows PC senere i kveld. Gi meg instrulsjoner», og så ett steg om gangen fra F1 til steg 7
  - «Ja, rett README-en slik», «Ja, push den», «Bør vi ikke ta video nå med det samme?», «Nei vi tar ny. Blir ikke det best?», «Du kan kutte de siste 5 sekundene. Sjekk at det ble bra»
  - `/bmad-walkthrough`, «neste» to ganger, «Godkjenn. Gi meg infromasjon til observasjon» og «Ja, legg den inn i PR-en»
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-code-review` (fire underagenter: Blind Hunter, Edge Case Hunter, Verification Gap og Acceptance Auditor), `bmad-walkthrough` og `sesjonslogg`. Et lenkeskript i scratchpad sjekket alle relative lenker og ankre i README. Pillow beskar og komprimerte bildene, og `imageio-ffmpeg` kuttet og komprimerte videoen. `curl` mot API-et la inn scenario A og B før bildene og videoen.
- **Endringer**:
  - `README.md`: «Hva appen gjør» i stedet for «Status», toppbilde, «Skjermbilder» med seks bilder, ny demovideo, «Forutsetninger» med Git og versjonene fra utviklingsmaskinen, «Åpne CSV i Excel» med veien for engelsk Excel, merknad om `npm.cmd` i Oppstart og Tester, punkt i Feilsøking om kjørepolicyen, «Mappestruktur», «Avgrensning av v1» og flere dokumenter i lista.
  - `docs/testplan.md`: ny seksjon «Ren maskin (SM-3)» med forberedelse F1–F5, steg 1–8 med klokke, resultatene og hindring 1.
  - `docs/media/2026-12-14-{innlogging,startside,mps-og-lager,bom-tre,forslag-og-meldinger,mrp-tabell}.png` og `2026-12-14-demo-kjerneflyt.mp4`.
  - Git lagt til i AC 2 for 6.3 og AD-11 i `epics.md` og i arkitekturregelen. SM-3 og NFR-1 i `docs/sporbarhet.md`.
- **Verifisering**:
  - Ingen kode er endret, så testene er ikke kjørt på nytt lokalt. Lenkesjekken: alle lenker og ankre ok.
  - Kodegjennomgang: 27 funn i 11 saker. R1 var Thobias sitt valg, R2–R11 ble rettet i `d304ba1`, og 5 ble avvist.
  - Prøven på ren maskin: Thobias, 2026-12-14, en annen PC med Windows 11 Home uten Git, uv og Node, klonet `a9e2a4e`. Det tok 14:30 fra `git clone` til grønne tester. 1080 backendtester og 409 frontendtester besto. Hindring 1: `npm install` stoppet på kjørepolicyen i PowerShell. Rettet i `931b9a0`, og steg 3 ble prøvd på nytt med bare README.
  - Skjermbildene og videoen ble tatt i Edge i full skjerm på en ny database med scenario A og så B. Thobias så at de vises på GitHub.
  - `bmad-walkthrough` på PR #47: godkjent. Thobias svarte ja, nei og nei på de tre spørsmålene i `rundt-diffen.md`.
- **Brukerens styring**:
  - Thobias stoppet Claude da den begynte å undersøke 6.2 («Jeg jobber med 6.2 i en annen sesjon»), og 6.2 ble ikke rørt.
  - Windows-sandkassen kunne ikke brukes på PC-en hans (Intune og SCCM, uten administratortilgang). Claude anbefalte en ny klone med tomme cacher på samme PC. Thobias spurte om Mac-en, ba så Claude prøve å få det til på denne PC-en («Jeg har ikke tilgang til å gjøre det»), og valgte til slutt en annen Windows-PC samme kveld. Vedtak 1 er endret i specen.
  - Prøven fant det R1-rådet ikke dekket: tipset sto etter `npm run dev`. Claude foreslo å flytte det rett over npm-kommandoene, og Thobias godkjente. Ved den nye prøven glemte han først `npm.cmd run dev`, kalte det et eget feilgrep, og README ble ikke endret mer.
  - Claude foreslo å beholde videoen fra 2026-12-10. Thobias ville ha en ny, så videoen viser appen slik den er nå, med CSV-knappen.
  - Feil Claude gjorde: ba Thobias kopiere en kommando fra chatten mens han satt ved en annen PC («Jeg bruker jo en annen pc din gjøk»). Stilte tre spørsmål i én melding («Du må være tydeligere nå»). Ba ham lukke alle PowerShell-vinduene før den nye prøven, så backend stoppet. Tok skjermbilder med et skript før svaret hadde nådd ham, så alle viste VS Code. Foreslo et nytt videoopptak uten å sjekke at UJ-1 allerede var tatt opp.
  - Triageloggen ble committet med rettingene i `d304ba1`, ikke i dokumentasjonscommiten, og det er ført i specen.
  - En loggcommit fra en annen økt (`902e7af`) havnet på branchen. Thobias: «La den bli».
- **Commit**: `79270e4` (spec), `6968247` (README og testplan), `d304ba1` (retting), `adedd64` (vedtak 1 endret), `a9e2a4e` (fletting av main med 6.2), `931b9a0` og `69f9e26` (prøven og retting av README), `5f6f5e4` (skjermbilder), `87fa69c` (video), og dokumentasjonscommiten.

## 2026-12-14 — Retrospektiv av epic 6

- **Hvorfor**: Epic 6 var ferdig da PR #47 ble flettet (`0cbdff2`). CLAUDE.md sier at `bmad-retrospective` kjøres når siste story i en epic er flettet, og sesjonslogg 950 hadde det som åpent punkt.
- **Prompt(er)**: «Kjør bmad-retrospective for epic 6 (stories 6.1, 6.2 og 6.3).» Bestillingen ba om å se særlig på to ting:
  - 6.3: sandkassen som ikke var sjekket, `npm.cmd`-tipset på feil sted selv om R1 hadde funnet problemet, instrukser som ikke sto på egne ben, videoen som ble foreslått uten å sjekke, og triageloggen i rettingscommiten
  - 6.2: det vi lærte om Render, dvaletesten og offentlig URL

  Bestillingen sa også at tiltakene skulle føres med skriptet, og at 6.3, epic 6 og retrospektiven skulle settes til `done` i retro-commiten.

  Deretter svarte Thobias:
  - anbefalingen på tre spørsmål (triageloggen, instruksene og sjekk før vedtak)
  - «Hva mener du med dette spørsmålet?» om `npm` i testplanen, og så «Ja, rett de tre stegene» etter forklaringen
  - anbefalingen på tiltaket før innleveringen, på vurderingen og på å sette tiltak 28–31 til `done`
- **Verktøy/modell**: Claude Code (Opus 5.5) med `bmad-retrospective`, `sprint_status.py` og `git_evidence.py` fra skillen, `gh` for antall commits per PR, og `sesjonslogg`. Ingen underagenter.
- **Endringer**:
  - `_bmad-output/implementation-artifacts/epic-6-retro-2026-12-14.md` (ny):
    - sammendrag og 4 samlede visninger
    - prøve av testene og nettversjonen
    - 8 funn om prosessen i 6.3 (P1–P8) og 5 om Render i 6.2 (L1–L5)
    - oppfølging av tiltak 25–27, tiltak 28–32, vurderingen og vedtakene
  - `sprint-status.yaml`:
    - retrospektiven `done` og tiltak 28–32 med skriptet
    - 6.3 og epic 6 `done` for hånd, fordi skriptet bare setter retrospektiven
    - tiltak 28–31 `done` med skriptet etter at Thobias bekreftet det
  - `CLAUDE.md`:
    - triageloggen og «Rundt diffen» i rettingscommiten (tiltak 28)
    - regel om instrukser som står på egne ben (tiltak 29)
    - regel om sjekk før vedtak og forslag (tiltak 30)
  - `docs/testplan.md`: `npm.cmd` i steg 3, 4 og 7 av «Ren maskin (SM-3)» (tiltak 31).
- **Verifisering**:
  - Backend: 1080 tester består, og ruff er ren. Frontend: `npm run test` gir 409 tester i 31 filer.
  - Nettversjonen fra terminalen: helsesjekken gir 200, `/` og `/mrp/MOT-210` gir `index.html` med `no-cache`, og `/api/finnes-ikke` gir 404.
  - `git diff --stat 3798931^ 0cbdff2 -- backend/src/rbe/mrp testdata` er tom, så kjernen og fasiten er urørt.
  - Skriptet ga `ok: true` for alle tre kallene. Port 8000 og 5173 har ingen lytter.
- **Brukerens styring**:
  - Thobias valgte anbefalingen på alle seks spørsmålene.
  - Spørsmålet om `npm` i testplanen var for kort. Thobias spurte hva det betydde, og Claude forklarte det og stilte det på nytt.
  - P3 (`npm` i steg 3, 4 og 7) var ikke med i bestillingen. Claude fant det ved å lese testplanen og la det fram som spørsmål i stedet for å rette det selv.
  - Valg Claude tok uten å spørre:
    - Kodediffen ble ikke gjennomgått på nytt med underagenter, fordi hver story hadde sin egen gjennomgang med tre eller fire linser. Det står i retrospektiven at gjennomgangen ble smalere.
    - Ordlyden i de tre reglene i CLAUDE.md er Claudes og ble ikke lagt fram før commit.
- **Commit**: `2f0b20a` (retrospektiven og sprintstatus), `98ad134` (tiltak 28), `74de234` (tiltak 29), `7cf3842` (tiltak 30), `ccbd024` (tiltak 31), og dokumentasjonscommiten.
