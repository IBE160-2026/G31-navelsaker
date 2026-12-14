---
title: 'Story 6.3: README for sensor, prøvd på ren maskin'
type: 'chore'
created: '2026-12-14'
status: 'review'
baseline_commit: 'c3dcc5f'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** README mangler skjermbilder av appen slik den er nå, testede versjoner, mappestruktur, avgrensningen av v1 og veien for engelsk Excel, og den er aldri prøvd på en maskin uten prosjektet (SM-3, NFR-1, NFR-2).

**Approach:** Fyll hullene i README, prøv den på en annen Windows-PC fra kloning til innlogging og grønne tester med tid per del, rett README der Thobias står fast, og legg inn seks nye skjermbilder.

## Boundaries & Constraints

**Always:**
- **Krav:** SM-3, NFR-1, NFR-2, FR-19 (Excel).
- **Vedtak 1–4 (Thobias, 2026-12-14):**
  1. Ren maskin er **en annen Windows-PC** uten prosjektet, der Thobias installerer Git, uv og Node selv (endret 2026-12-14, se Spec Change Log).
  2. Git, uv og Node 26 LTS installeres før klokka starter. Klokka går fra `git clone` til `npm run test` er grønn, med tid per del: klonet, backend oppe, `npm install` ferdig, innlogget, pytest grønn, `npm run test` grønn. Ruff, biome og bygget er ikke med i de 15 minuttene. Thobias tar tiden og sier fra ved hver del. AC 2 i `epics.md` får Git i forutsetningene.
  3. Seks skjermbilder fra `localhost` i Edge i full skjerm: innlogging, startside, MPS og lager, BOM-tre, Bestillingsforslag og meldinger, MRP-tabell (PLT-900). Forslag og MRP-tabell viser scenario B kjørt etter A. De gamle bildene i `docs/media/` beholdes.
  4. Prøven kloner story-branchen (`git clone -b story/6-3-readme-for-sensor …`) etter push, så den nye README prøves. Claude spør før push.
- **Rekkefølge:** README → kodegjennomgang og retting → push (spør) og PR → prøven på den andre PC-en etter testplanen, med rettinger i README og ny prøve av berørte steg → skjermbilder → walkthrough → dokumentasjonscommit → Thobias fletter → forslag om retrospektiven for epic 6.
- Hindringer rettes i README. Testplanen skrives ikke om etter resultatet.

**Never:**
- Ingen endring i koden, testene, fasiten, `Dockerfile` eller `render.yaml`. Ingen nye avhengigheter.
- Ikke rør det 6.2 gjør ferdig i en annen økt: worktreen «Red Ball Express-eksport», seksjonen «Nettversjon på Render (6.2)» i testplanen, specen for 6.2, I-111, I-112 og I-114, og status for 6.2 i sprintstatus.
- Ingen `sep=;`-linje i CSV-en eller som råd i README.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ren maskin | Annen Windows-PC med bare Git, uv og Node 26 LTS, README fulgt ordrett | Innlogget som demo/demo og grønn pytest og `npm run test` på under 15 minutter | Hindring: rettes i README, berørte steg prøves på nytt, og både første og ny prøve føres |
| Os error 5 | Annen PC, uten sperren på Thobias sin PC | Kommandoene i README virker uten tiltakene under «Feilsøking» | Gir de feil, føres det som hindring |
| Engelsk Excel | CSV fra «Last ned som CSV», Excel med engelske innstillinger | README gir menynavnene på engelsk, med de norske i parentes: «Data → From Text/CSV» («Fra tekst/CSV»), File Origin «65001: Unicode (UTF-8)», Delimiter «Semicolon», «Load». Resultat: én verdi per kolonne og riktig æøå | – |

</frozen-after-approval>

## Code Map

- `README.md` -- «Status» (l. 13) skrives om til en beskrivelse av appen. Bildet øverst (l. 9) og videolenkene (l. 11). «Forutsetninger» (l. 23–29). Dokumentlista (l. 151–160).
- `docs/testplan.md` -- ny seksjon «Ren maskin (SM-3)» sist, etter «Nettversjon på Render (6.2)».
- `docs/sporbarhet.md:39,54` -- NFR-1 og SM-3 sier at prøven hører til 6.3.
- `_bmad-output/planning-artifacts/epics.md:959` -- AC 2 for 6.3 (Git, vedtak 2).
- `_bmad-output/implementation-artifacts/deferred-work.md:125-127` -- W2 fra 7.1.
- PRD §6 og §7.2 -- kilden til avgrensningen av v1. `docs/sporbarhet.md` «Kjente begrensninger» lenkes til.

## Tasks & Acceptance

**Execution:**
- [x] `README.md` -- appbeskrivelse i stedet for «Status», seksjon «Skjermbilder» (seks bilder, lenke til videoene, også `2026-12-10-uj2-sensor.mp4`), testede versjoner (uv 0.12.15, Node 26.7.0, Git 2.55) og at pakkene er låst i `uv.lock` og `package-lock.json`, «Åpne CSV i Excel med engelske innstillinger» etter matrisen, «Mappestruktur», «Avgrensning av v1» med lenke til PRD §7.2 og kjente begrensninger, og refleksjonsnotatene i dokumentlista -- SM-3, NFR-1, FR-19.
- [x] `epics.md` -- vedtak 2 i AC 2.
- [x] `docs/testplan.md` -- «Ren maskin (SM-3)»: forberedelse (installasjon av Git, uv og Node), stegene etter delene i vedtak 2 med side og plassering, kolonne for tid, og en rad for hindringer og hva som ble rettet -- SM-3.
- [x] Prøven etter vedtak 1, 2 og 4. Tid, hindringer og commit føres i testplanen. (2026-12-14, Windows 11 Home, `a9e2a4e`, 14:30. Hindring 1 rettet i `931b9a0`, steg 3 prøvd på nytt i `69f9e26`.)
- [x] Media -- seks bilder `docs/media/<dato>-<side>.png` fra Thobias, beskåret, uten cursor og komprimert. Påminnelse om `docs/media/<dato>-demo-kjerneflyt.mp4` (under 2 minutter, under 10 MB, ellers lenket). (Bildene i `5f6f5e4`. Thobias valgte en ny video framfor den fra 2026-12-10: 44 sekunder, 1 MB, i `87fa69c`.)
- [x] `docs/sporbarhet.md` -- NFR-1 og SM-3 viser til seksjonen i testplanen. `issues.md`: I-113, I-115 og I-118 lukkes. `deferred-work.md`: W2 «Løst i 6.3».

**Acceptance Criteria:**
- Gitt README, når hvert punkt i AC 1 i `epics.md` sjekkes, så har det en seksjon eller en lenke.
- Gitt testplanen etter prøven, så har seksjonen «Ren maskin (SM-3)» tid per del, total tid under 15 minutter, dato, commit og hindringer med retting.

## Spec Change Log

- **2026-12-14, vedtak 1 endret (Thobias):** Windows-sandkasse er ikke installert på Thobias sin PC (Windows 11 Business, styrt med Intune og SCCM), og den kan ikke slås på uten administratortilgang. En ny Windows-bruker krever også administratortilgang. Valgene var en ny klone med tomme cacher på samme PC (Claudes anbefaling), Mac-en hans eller å be IT om Sandbox. Thobias valgte en annen Windows-PC samme kveld. Forberedelsen i testplanen er skrevet om (F1–F5), og stegene er skrevet så de kan følges uten chatten.

## Review Triage Log

**Kodegjennomgangen (2026-12-14, fire linser i underagenter, diffen `79270e4..6968247` for `README.md`, `docs/` og `epics.md`):** 27 funn: Blind Hunter 10, Edge Case Hunter 7, Verification Gap 1 (ingen testhull, alt er dokumentasjon) og Acceptance Auditor 6 pluss en merknad om åpne oppgaver. Alle er sjekket mot repoet. Gruppert blir det 11 saker: 1 til avgjørelse og 10 som rettes. 5 er avvist.

| Nr | Funn | Kilde | Vurdering | Retting |
| --- | --- | --- | --- | --- |
| R1 | PowerShell i en ny Windows har kjørepolicyen `Restricted`. `npm install` velger `npm.ps1` (ligger ved siden av `npm.cmd`) og stopper med «running scripts is disabled». README og testplanen sier ikke hva sensor gjør | Blind 4 | **decision_needed**, middels || Thobias valgte et punkt under Feilsøking (`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, eller `npm.cmd`) med lenke fra Oppstart. Prøven viste at det ikke holdt: lenken sto etter `npm run dev`, og `npm install` stoppet (hindring 1). Thobias godkjente at merknaden om `npm.cmd` flyttes rett over npm-kommandoene (`931b9a0`) |
| R2 | E1 og E2 er byttet om i «Hva appen gjør». PRD: E1 er for lang ledetid (FR-13), E2 er forfalt bestilling (FR-14) | Edge 2 | patch, middels || Rettet etter PRD-en |
| R3 | Steg 3 gir én tid for `npm install` og `npm run dev`, men vedtak 2 krever tid når `npm install` er ferdig | Auditor 2 | patch, middels || Steg 3 er `npm install`, steg 4 er `npm run dev` |
| R4 | Kolonnen «Forventet» blander handling og forventning, steg 2–3 viser bare til README, terminal 2 sies ikke å være ny, seksjonen sier ikke at reglene øverst i testplanen ikke gjelder, ingen instruks om å føre os error 5 som hindring, og hjemmemappa er ikke nevnt som kort sti | Blind 7, Auditor 6, Edge 5 | patch, lav || Kolonnene er Steg (handling) og Forventet. Hver terminal er nevnt. Innledningen sier at reglene øverst ikke gjelder, at råd fra Feilsøking føres som hindring, og at hjemmemappa er kort |
| R5 | Ingen plass for dato og commit, og en tom tabell «Hindringer» kan ikke skilles fra en prøve som ikke er gjort | Blind 6, Auditor 3 | patch, lav || Linja «Prøvd» med dato og commit fra `git log -1`, og «(ingen)» i Hindringer |
| R6 | Steg 1 kloner `-b story/6-3-readme-for-sensor`, som ikke kan gjentas etter flettingen | Edge 3, Blind 5 | patch, lav || Steg 1 sier at `main` klones uten `-b` etter flettingen |
| R7 | `docs/sporbarhet.md` sier at SM-3 er prøvd før prøven er gjort | Blind 2, Auditor 4, Edge 6 | patch, lav || SM-3 sier at prøven føres i story 6.3 |
| R8 | Git er lagt til i AC 2, men ikke i AD-11 (`epics.md:77`) eller i regelen i `ARCHITECTURE-SPINE.md:160` | Blind 3 | patch, lav || Git lagt til i AD-11 og arkitekturregelen. AC-en for 1.7 er historikk og står som den er |
| R9 | «Prøvd med» sier ikke hvor versjonene kommer fra, og F6 fører ikke npm | Edge 4, Edge 7, Blind 9 | patch, lav || Kolonnen heter «Utviklet med», med en setning om at prøvens versjoner står i testplanen. F6 fører `npm.cmd --version` |
| R10 | Mappestrukturen mangler `_bmad/` og `.claude/`, som CLAUDE.md og gjennomgangene viser til | Blind 10 | patch, lav || `_bmad/` og `.claude/skills/` lagt til |
| R11 | «Avgrensning av v1» lenker bare til §6, og mangler alternativregler og sikkerhetslager fra trinn 2 i §7.2 | Auditor 5 | patch, lav || Egen lenke til §7.2, og alternativregler og sikkerhetslager lagt til |

**Avvist:**
- De seks bildene finnes ikke (alle fire linsene): planlagt. Media-oppgaven kommer etter prøven, og lenkesjekken i Verification fanger det før walkthroughen.
- Klokka tar ikke med installasjonen av verktøyene (Blind 8): vedtak 2.
- `NotFoundPage` er ikke nevnt under `src/pages/`, og `backend/data/` kan ha andre filer (Blind 10): lav, uten betydning for sensor.
- Windows-versjonen i Sandbox føres ikke (Blind 6): lav. Sandbox har samme versjon som verten.
- Åpne oppgaver (Auditor, merknad): står som åpne oppgaver i specen.

### Rundt diffen

1. **Testdata:** Ingen testdata er endret eller brukt.
2. **Dokumentasjon:** README hadde E1 og E2 byttet om (R2). Git manglet i AD-11 og arkitekturregelen (R8). PRD-ens NFR-1 («forutsetninger og versjoner står i README») stemmer nå. UX-dokumentene er ikke berørt. Regelen i arkitekturen sier «ingen produksjonsbygg i sensorflyten», og det stemmer fortsatt for den lokale flyten.
3. **Instrukser til Thobias:** Seksjonen «Ren maskin (SM-3)» var ikke til å følge ordrett (R3–R6), og kjørepolicyen i PowerShell ville trolig stoppet steg 3 (R1). Stegene gis ett om gangen i chatten.

Triageloggen ble committet med rettingene i `d304ba1`, ikke i dokumentasjonscommiten som CLAUDE.md sier. Denne delen og walkthroughen under er ført i dokumentasjonscommiten.

### Walkthrough (Thobias, 2026-12-14)

Godkjent. Observasjonen står i PR #47. Svar på de tre spørsmålene i `rundt-diffen.md`:
1. **Testdata:** «Ja» (bildene og videoen kan tas på nytt fra scenario A, så B).
2. **Dokumentasjon:** «Nei», ingen avvik.
3. **Instrukser:** «Nei», utover det han sa fra om underveis: kopiering fra chatten mens han satt ved en annen PC, tegnet «|», tasten PrtSc og tre spørsmål i én melding («Du må være tydeligere nå»).

Fra detaljgjennomgangen: SM-3-raden i sporbarheten sa «føres i story 6.3» og er rettet. `npm.cmd` står bare som merknad over kodeblokken. Thobias glemte `npm.cmd run dev` ved den nye prøven, kalte det et eget feilgrep, og README ble ikke endret mer. De prøvde versjonene står i testplanen, ikke i README.

**Nettlesertest og fletting:** `main` (story 6.2) ble flettet inn i `a9e2a4e` før prøven, skjermbildene og videoen. Flettingen endret ingenting i `frontend/`, så ingen steg måtte tas på nytt.

## Verification

**Commands:**
- Alle lenker og bildestier i README finnes i repoet (skript i scratchpad)
- `uv run python -m pytest` og `npm run test` -- uendret, siden koden ikke endres

**Manual checks:**
- Prøven på den andre Windows-PC-en (Thobias).
- README på GitHub etter push: bildene vises, og ankerlenkene virker.
