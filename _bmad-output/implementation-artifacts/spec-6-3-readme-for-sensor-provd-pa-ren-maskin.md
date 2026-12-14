---
title: 'Story 6.3: README for sensor, prøvd på ren maskin'
type: 'chore'
created: '2026-12-14'
status: 'in-progress'
baseline_commit: 'c3dcc5f'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** README mangler skjermbilder av appen slik den er nå, testede versjoner, mappestruktur, avgrensningen av v1 og veien for engelsk Excel, og den er aldri prøvd på en maskin uten prosjektet (SM-3, NFR-1, NFR-2).

**Approach:** Fyll hullene i README, prøv den i Windows Sandbox fra kloning til innlogging og grønne tester med tid per del, rett README der Thobias står fast, og legg inn seks nye skjermbilder.

## Boundaries & Constraints

**Always:**
- **Krav:** SM-3, NFR-1, NFR-2, FR-19 (Excel).
- **Vedtak 1–4 (Thobias, 2026-12-14):**
  1. Ren maskin er **Windows Sandbox** på Thobias sin PC. Kan den ikke slås på, blir det et nytt spørsmål.
  2. Git, uv og Node 26 LTS installeres før klokka starter. Klokka går fra `git clone` til `npm run test` er grønn, med tid per del: klonet, backend oppe, `npm install` ferdig, innlogget, pytest grønn, `npm run test` grønn. Ruff, biome og bygget er ikke med i de 15 minuttene. Thobias tar tiden og sier fra ved hver del. AC 2 i `epics.md` får Git i forutsetningene.
  3. Seks skjermbilder fra `localhost` i Edge i full skjerm: innlogging, startside, MPS og lager, BOM-tre, Bestillingsforslag og meldinger, MRP-tabell (PLT-900). Forslag og MRP-tabell viser scenario B kjørt etter A. De gamle bildene i `docs/media/` beholdes.
  4. Prøven kloner story-branchen (`git clone -b story/6-3-readme-for-sensor …`) etter push, så den nye README prøves. Claude spør før push.
- **Rekkefølge:** README → kodegjennomgang og retting → push (spør) og PR → prøven i Sandbox, ett steg om gangen, med rettinger i README og ny prøve av berørte steg → skjermbilder → walkthrough → dokumentasjonscommit → Thobias fletter → forslag om retrospektiven for epic 6.
- Hindringer rettes i README. Testplanen skrives ikke om etter resultatet.

**Never:**
- Ingen endring i koden, testene, fasiten, `Dockerfile` eller `render.yaml`. Ingen nye avhengigheter.
- Ikke rør det 6.2 gjør ferdig i en annen økt: worktreen «Red Ball Express-eksport», seksjonen «Nettversjon på Render (6.2)» i testplanen, specen for 6.2, I-111, I-112 og I-114, og status for 6.2 i sprintstatus.
- Ingen `sep=;`-linje i CSV-en eller som råd i README.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ren maskin | Sandbox med bare Git, uv og Node 26 LTS, README fulgt ordrett | Innlogget som demo/demo og grønn pytest og `npm run test` på under 15 minutter | Hindring: rettes i README, berørte steg prøves på nytt, og både første og ny prøve føres |
| Os error 5 | Sandbox uten sperren på Thobias sin PC | Kommandoene i README virker uten tiltakene under «Feilsøking» | Gir de feil, føres det som hindring |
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
- [x] `docs/testplan.md` -- «Ren maskin (SM-3)»: forberedelse (Sandbox, installasjon av Git, uv og Node), stegene etter delene i vedtak 2 med side og plassering, kolonne for tid, og en rad for hindringer og hva som ble rettet -- SM-3.
- [ ] Prøven etter vedtak 1, 2 og 4. Ett steg per melding. Tid, hindringer og commit føres i testplanen.
- [ ] Media -- seks bilder `docs/media/<dato>-<side>.png` fra Thobias, beskåret, uten cursor og komprimert. Påminnelse om `docs/media/<dato>-demo-kjerneflyt.mp4` (under 2 minutter, under 10 MB, ellers lenket).
- [ ] `docs/sporbarhet.md` -- NFR-1 og SM-3 viser til seksjonen i testplanen. `issues.md`: I-113, I-115 og I-118 lukkes. `deferred-work.md`: W2 «Løst i 6.3».

**Acceptance Criteria:**
- Gitt README, når hvert punkt i AC 1 i `epics.md` sjekkes, så har det en seksjon eller en lenke.
- Gitt testplanen etter prøven, så har seksjonen «Ren maskin (SM-3)» tid per del, total tid under 15 minutter, dato, commit og hindringer med retting.

## Verification

**Commands:**
- Alle lenker og bildestier i README finnes i repoet (skript i scratchpad)
- `uv run python -m pytest` og `npm run test` -- uendret, siden koden ikke endres

**Manual checks:**
- Prøven i Windows Sandbox (Thobias).
- README på GitHub etter push: bildene vises, og ankerlenkene virker.
