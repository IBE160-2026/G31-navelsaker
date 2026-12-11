---
title: 'Endringsforslag: eksport av bestillingsforslag og MRP-tabell til CSV (FR-19)'
created: '2026-12-11'
status: 'godkjent'
approved: '2026-12-11 av Thobias («Godkjent, før inn endringene»)'
branch: 'story/7-1-eksport-csv'
scope: 'moderat'
---

# Endringsforslag 2026-12-11: eksport til CSV (FR-19)

## 1. Hva som utløste endringen

Ikke en feil, men et nytt krav fra Thobias. Han ba om forslag til sidespor som kunne bygges parallelt med kjernen, og valgte forslag 12: eksport til Excel/CSV, «noe innkjøpere faktisk ber om». Bestillingsforslagene og MRP-tabellen finnes bare som visning i dag (FR-15, FR-16). Planleggeren har ingen måte å ta dem med ut av appen.

Vedtak fra Thobias 2026-12-11, gitt som svar på spørsmål med anbefaling:

| # | Spørsmål | Svar |
|---|---|---|
| V1 | Hvordan inn i planen | Nytt krav FR-19 og ny epic 7 med story 7.1. Epic 6 er fortsatt siste epic og tar med eksporten |
| V2 | Format | CSV for Excel: semikolon som skilletegn, UTF-8 med BOM, ingen ny avhengighet |
| V3 | Innhold | Bestillingsforslagene på `/forslag` og MRP-tabellen for varen som vises på `/mrp/:vare` |
| V4 | Oppstart | Egen worktree og branch `story/7-1-eksport-csv` fra `main` (59a3e76), parallelt med tiltaksbranchen |
| V5 | Vite-proxy til andre porter | Utsatt. Bare én app kan kjøre i nettleseren om gangen |
| V6 | Forholdet til SM-C1 | Bevisst unntak som kan kuttes: story 7.1 må være flettet før story 6.1 starter, ellers kuttes den |

V6 kom fra et funn under analysen. SM-C1 sier at mer funksjonalitet ikke er et mål før SM-1 til SM-3 er nådd, og SM-2 og SM-3 er ikke nådd. Claude stilte det som et nytt spørsmål i stedet for å skrive V1 rett inn.

## 2. Konsekvenser

### Epics

- **Epic 1–5:** ingen endring. Alle er `done`.
- **Epic 6:** omfanget er det samme. Story 6.1 skal sjekke FR-1–FR-19 i stedet for FR-1–FR-18 hvis 7.1 er flettet, og testplanen får steg for eksporten fra 7.1. 6.2 er uendret, fordi skjermbildene i README fortsatt er de fire skjermbildene.
- **Epic 7 (ny):** én story, 7.1. Nummereres etter epic 6, men bygges før 6.1 starter (V6).
- **Rekkefølge:** 6.1 venter ikke på 7.1. Når 6.1 starter, er 7.1 enten flettet eller kuttet.

### Dokumenter

| Dokument | Konsekvens |
|---|---|
| PRD | Nytt FR-19 (ny §4.8). §6, §7.1 og §8 (SM-2 og SM-C1) får hver en linje |
| epics.md | FR-19 i kravoversikten og dekningstabellen, epic 7 i epic-lista, beslutning 2026-12-11, story 7.1, FR-19 i 6.1, sporbarhetstabellen og mediatabellen |
| Arkitektur | Ingen ny AD. Raden FR-19 i «Kart fra krav til arkitektur». Om fila lages i backend eller frontend, avgjøres i specen for 7.1 (se §5) og føres tilbake her |
| EXPERIENCE.md | FR-19 i IA-tabellen for `/forslag` og `/mrp/:vare`. Plassering og tekst på knappen avgjøres i specen |
| DESIGN.md | Ingen endring. Knappen bruker en knappetype som finnes |
| sprint-status.yaml | `epic-7`, `7-1-…` og `epic-7-retrospective` |
| README, testplan | Endres i story 7.1, ikke nå |

### Teknisk

- Leser bare den lagrede kjøringen (AD-6). Ingen endring i kjernen (`rbe.mrp`), databasen eller beregningen.
- Ingen ny avhengighet. CSV lages med standardbiblioteket eller i nettleseren.
- NFR-1 holder: ingen eksterne tjenester.
- Mulige flettekonflikter med andre brancher: `sprint-status.yaml`, `docs/ai-log.md`, `epics.md` og PRD-en. Begge sidene beholdes.

## 3. Anbefalt vei

**Direkte justering (alternativ 1):** et nytt krav og en ny story i en ny epic, uten å endre ferdig arbeid. Tilbakerulling (alternativ 2) er ikke aktuelt. Gjennomgang av MVP-en (alternativ 3) er tatt i V6: eksporten er utenfor det opprinnelige MVP-omfanget, og den kan kuttes.

- **Innsats:** liten. Én story med 4–5 commits.
- **Risiko:** lav for kjernen, middels for tidsplanen. Unntaket fra SM-C1 kan ta tid fra epic 6. Kuttregelen i V6 begrenser det.

## 4. Endringsforslag

### 4.1 PRD (`prds/prd-Red Ball Express-2026-11-24/prd.md`)

**Frontmatter:** `updated: 2026-11-24` → `updated: 2026-12-11`.

**Ny §4.8, etter FR-17:**

```markdown
### 4.8 Eksport

**Beskrivelse:** Planleggeren kan ta resultatet av siste MRP-kjøring med seg ut av appen, for eksempel for å sende det til innkjøp. Lagt til 2026-12-11 som et bevisst unntak fra SM-C1 (se §8).

#### FR-19: Eksportere bestillingsforslag og MRP-tabell til CSV
Planleggeren kan laste ned bestillingsforslagene fra siste kjøring og MRP-tabellen for varen som vises, som CSV-filer som åpnes riktig i norsk Excel.

**Konsekvenser (testbare):**
- Fila har semikolon som skilletegn og er UTF-8 med BOM, slik at æøå og kolonnene blir riktige når den åpnes i Excel.
- Tallene er de samme som i visningen av siste kjøring. Etter tilbakestilling og kjøring (scenario A) stemmer de med fasiten.
- Uten kjøring finnes ingen eksport.
- Eksporten endrer ingenting og krever innlogging.
```

**§6 Ikke-mål**, linjen om innkjøpsmodul:

- OLD: `- Ingen innkjøpsmodul: bestillingsforslag blir ikke til faktiske ordre i appen.`
- NEW: `- Ingen innkjøpsmodul: bestillingsforslag blir ikke til faktiske ordre i appen. Eksporten i FR-19 er en fil, ikke en ordre.`

**§7.1 Inn**, ny linje sist:

`- Eksport av bestillingsforslag og MRP-tabell til CSV (FR-19). Lagt til 2026-12-11 og kuttes hvis story 7.1 ikke er flettet før story 6.1 starter.`

**§8 SM-2:** «Validerer FR-15 til FR-18» → «Validerer FR-15 til FR-19».

**§8 SM-C1**, ny setning sist:

`Unntak vedtatt av Thobias 2026-12-11: FR-19 bygges parallelt med epic 6 og kuttes hvis story 7.1 ikke er flettet før story 6.1 starter.`

### 4.2 epics.md

**Kravoversikt**, ny linje etter FR-18:

`- **FR-19** Eksportere bestillingsforslag og MRP-tabell for valgt vare fra siste kjøring til CSV for norsk Excel (semikolon, UTF-8 med BOM). Lagt til 2026-12-11.`

**Dekning fra FR til epic**, ny rad: `| FR-19 | 7 | Eksport til CSV |`

**Epic-liste**, etter epic 6:

```markdown
### Epic 7: Ta resultatet med ut av appen

Planleggeren laster ned bestillingsforslagene og MRP-tabellen for en vare som CSV og åpner dem i Excel. Lagt til 2026-12-11 som et unntak fra SM-C1. Nummereres etter epic 6, men bygges før 6.1 starter, og kuttes hvis den ikke er flettet da.
**FR:** FR-19. **Også:** AD-6 (leser lagret kjøring), AD-8, NFR-1, NFR-6.
```

**Beslutninger fra nedbrytingen**, ny linje sist:

`- 2026-12-11 (endringsforslag, Thobias): FR-19 og epic 7 er lagt til som sidespor i egen worktree. Epic 6 er fortsatt siste epic, og 6.1 sjekker FR-19 hvis 7.1 er flettet. Se [sprint-change-proposal-2026-12-11-eksport-csv.md](sprint-change-proposal-2026-12-11-eksport-csv.md).`

**Ny seksjon etter epic 6, før «Sporbarhet fra FR til story og test»:**

```markdown
## Epic 7: Ta resultatet med ut av appen

Planleggeren laster ned resultatet av siste kjøring som CSV for Excel.

### Story 7.1: Eksport av bestillingsforslag og MRP-tabell til CSV

Som planlegger
vil jeg laste ned bestillingsforslagene og MRP-tabellen for en vare som en fil Excel åpner riktig,
slik at jeg kan sende dem videre til innkjøp eller regne videre på dem.

**Krav:** FR-19, AD-6, AD-8, NFR-6, UX-DR21. **Tester:** automatiske tester av filinnholdet mot scenario A, og testplanen. **Media:** skjermbilde `docs/media/YYYY-MM-DD-eksport-i-excel.png` (fila fra `/forslag` åpnet i Excel).

**Akseptansekriterier:**

**Gitt** en kjøring på scenario A
**Når** jeg laster ned bestillingsforslagene på `/forslag`
**Så** inneholder fila de 19 forslagene i samme rekkefølge og med de samme tallene som tabellen på siden
**Og** åpnes den i Excel med æøå og én verdi per kolonne

**Gitt** en kjøring på scenario A
**Når** jeg laster ned MRP-tabellen på `/mrp/PLT-900`
**Så** har fila de seks radene og kolonnene «Før u1» og uke 1–16, med de samme tallene som tabellen for PLT-900 i fasiten

**Gitt** at det ikke finnes noen kjøring
**Når** jeg åpner `/forslag` eller `/mrp`
**Så** finnes ingen nedlasting, og den tomme tilstanden er uendret

**Gitt** nedlastingen
**Når** jeg bruker tastatur
**Så** kan den nås med Tab og startes med Enter, og den har synlig tekst
**Og** stegene for eksporten er lagt til i testplanen
```

**Story 6.1**, akseptansekriteriet om sporbarhet:

- OLD: `og hver FR-1–FR-18 har minst én story og én test (SM-4)`
- NEW: `og hver FR-1–FR-19 har minst én story og én test (SM-4). FR-19 tas bare med hvis story 7.1 er flettet`

**Sporbarhetstabellen**, ny rad: `| FR-19 | 7.1 | Settes i specen for 7.1 | Eksport |`

**Mediatabellen**, ny rad: `| 7.1 | Eksportert fil åpnet i Excel | – |`

### 4.3 Arkitektur (`ARCHITECTURE-SPINE.md`)

**Kart fra krav til arkitektur**, ny rad etter FR-17:

`| FR-19 Eksport til CSV | avgjøres i specen for 7.1 (`rbe.api` eller `frontend`) | AD-6, AD-8 |`

### 4.4 EXPERIENCE.md

**Information Architecture**, kolonnen for krav:

- `/forslag`: `FR-13, FR-14, FR-16, FR-17` → `FR-13, FR-14, FR-16, FR-17, FR-19`
- `/mrp/:vare`: `FR-15, FR-17` → `FR-15, FR-17, FR-19`

### 4.5 sprint-status.yaml

Etter blokken for epic 6:

```yaml
  epic-7: backlog
  7-1-eksport-av-bestillingsforslag-og-mrp-tabell-til-csv: backlog
  epic-7-retrospective: optional
```

## 5. Overlevering

**Omfang: moderat.** Nytt krav og ny epic, men ingen ny planlegging av arkitekturen. Claude (utviklerrollen) fører inn endringene i §4 etter godkjenning, og lager så specen for 7.1 med `bmad-build`, etter det faste mønsteret i CLAUDE.md.

**Avgjøres i specen for 7.1,** som spørsmål med anbefaling:

1. Lages fila i backend (nytt endepunkt under `/api`, testet med pytest) eller i nettleseren (fra data som alt er hentet)?
2. Kolonner og kolonnenavn, og om nuller står som `0` eller tom celle (på skjermen er de tomme).
3. Om markeringene av endringer («ny», «borte», «forverret») kommer med i fila.
4. Filnavn, for eksempel med vare og tidspunkt for kjøringen.
5. Hvor knappen står og hva den heter.

**Suksesskriterier:**

- Story 7.1 er flettet før story 6.1 starter, eller kuttet med en linje om det i sprintstatus og epics.md.
- Automatiske tester viser at filinnholdet stemmer med scenario A, og testplanens steg for eksporten er gjennomført.
- Kjernen og de andre testene er uendret.
