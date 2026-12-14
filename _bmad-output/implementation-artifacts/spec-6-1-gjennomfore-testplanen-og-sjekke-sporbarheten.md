---
title: 'Story 6.1: Gjennomføre testplanen og sjekke sporbarheten'
type: 'chore'
created: '2026-12-11'
status: 'in-review'
baseline_commit: '379893110d3327b2c61d86f5f675b46663588b3a'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-6-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Sensor skal kunne etterprøve testene og spore hvert krav til kode og test (SM-1, SM-2, SM-4, NFR-6, NFR-7), men testplanen er ført bit for bit, sporbarhetstabellen er utdatert, og tiltak fra retroene av epic 5 og 7 står åpne.

**Approach:** Rett koden og testene (R5, R8, tiltak 26) og gå gjennom dem. Gjennomfør så hele testplanen på den endelige koden, og flytt sporbarheten til `docs/sporbarhet.md` med en gjennomgang av alle åpne punkter.

## Boundaries & Constraints

**Always:**
- **Krav:** SM-1, SM-2, SM-4, NFR-6, NFR-7, FR-1–FR-19.
- **Vedtak 1–10 (Thobias, 2026-12-11):**
  1. Alt i én spec og én PR.
  2. Testplanen kjøres på nytt etter alder (endret 2026-12-11, se Spec Change Log): seksjonene som er prøvd 1.–8. desember, «Tastatur og farger», UJ-1, og stegene som berøres av ruten `/mrp` (MRP-tabell 1, 5, 7, 8, Endrede celler 9–12, Startside 3). Endringer, resten av Endrede celler, Eksport og Tiltak 23 (prøvd 10.–11. desember) beholder resultatene. Tre økter: (a) Forslag, Meldinger, MRP-tabell, Endrede celler 9–12; (b) UJ-1, MPS og lager, Tilbakestill, BOM-tre, Redigeringspanel; (c) Ikke-kjørte endringer, Tiltak 19, Innlogging, Startside, Tastatur og farger.
  3. Resultat i Resultat-kolonnen: «OK 2026-12-12 `abc1234`». Rader med `||` rettes til fire kolonner.
  4. Ny seksjon «Tastatur og farger (NFR-6)»: ett steg per side (Tab, synlig fokus, Enter/Space), ett per farge (rødt E2/feil, gult E1, grønt «▼ Forbedret»/«Løst»/«✓ Lagret», endringsmerkelapper, markerte celler), og ett der «Forverret: 9 → 11 uker» leses med Windows Skjermleser og det som leses, føres (R7, epic 5).
  5. Sporbarheten flyttes til `docs/sporbarhet.md`. `epics.md` får en lenke.
  6. Én rute `mrp/:vare?`. Menyklikk på «MRP-tabell» er ikke å forlate `/mrp`.
  7. `"test": "tsc -b && vitest run"`.
  8. `as RunChanges` erstattes av en typevakt som under kjøring sjekker `type`, `direction` og `field` mot unionene i `api/mrp.ts`.
  9. Rekkefølge: kode → kodegjennomgang og retting → gjennomføring → sporbarhet → push og PR → walkthrough → dokumentasjon. Rettinger fra walkthroughen gir ny prøve bare av berørte steg.
  10. `main` flettes ikke inn under øktene, og 6.2 kjører ikke servere samtidig. Er 6.2 flettet først, flettes `main` inn før PR-en, og berørte steg prøves på nytt.

**Never:**
- Ikke rør det 6.2 eier: statisk servering, `RBE_HTTPS_ONLY`, `Dockerfile`, `render.yaml`, README-delen «Prøv på nett».
- Ingen nye avhengigheter. Ingen endring i `rbe.mrp`, fasiten eller kontraktfilene.
- Testplanen skrives ikke om etter resultatet. Avvik rettes i koden og prøves på nytt, eller Thobias spørres.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Menyklikk fra vare (R5) | B etter A, `/mrp/PLT-900`, boksen på, klikk «MRP-tabell» | `/mrp/RBE-000`, boksen på, fokus på H1, «MRP er kjørt kl. …» borte, ingen ny henting av `latest` eller `pending` | – |
| Tilbake etter menyklikk | Som over, så tilbakeknappen | `/mrp/PLT-900`, boksen på | – |
| Bort fra /mrp | Boksen på, menyen til «Bestillingsforslag» og tilbake | Boksen av | – |
| /mrp uten kjøring | `latest` gir `null`, `/mrp` og `/mrp/` | Tom tilstand, ingen videresending | – |
| Ny kjøring, så CSV (R1) | A, så «Kjør MRP» gir B med ny `created_at`, på `/mrp/PLT-900` og `/forslag` | Filnavn og innhold fra B | – |
| Tidssone (R2) | `TZ=UTC npm test` (Git Bash), `created_at` `2026-12-11T09:42:00Z` | `bestillingsforslag-2026-12-11-1042.csv` | Feiler hvis `runStamp` bruker UTC |
| Ingen kjøring, vare i adressen (R6) | `/mrp/PLT-900`, `latest` gir `null` | Ingen «Last ned som CSV» | – |
| Typefeil (R8) | Feil type i en kontrakttest | `npm test` stopper før Vitest | – |
| Ukjent verdi (R8) | `direction: "sideways"` i en kopi av et eksempel | Typevakten kaster | – |

</frozen-after-approval>

## Code Map

- `frontend/src/App.tsx:23-24` -- to ruter for `/mrp`. Kopier i `pages/MrpPage.test.tsx:118-119`, `components/AppLayout.test.tsx:41-42` og `mrp/RunProvider.test.tsx:88-89`.
- `frontend/src/pages/MrpPage.tsx` -- `showPrevious` (32), videresending med `KEEP_FOCUS` (51-55), doc-kommentaren om to ruter (22-28).
- `App.test.tsx` -- mønster: `renderApp` i `components/AppLayout.test.tsx:33`, `vi.resetModules()` og dynamisk import som i `MrpPage.test.tsx:43` (modultilstand i `rememberInitialLocation`).
- `frontend/src/mrp/scenarios.testdata.ts:139` -- `as RunChanges` i `withChanges`.
- `frontend/vite.config.ts` -- `defineConfig` fra `vitest/config`, `test.env.TZ = "Europe/Oslo"`.
- `frontend/src/mrp/csv.test.ts:~54` («formatet», R4), `:89` (VIN-920, R3). `download.test.ts:15` (`Object.assign(URL, …)` → `vi.spyOn`, eller lagre og sett tilbake i `afterEach`, R5).
- `MrpPage.test.tsx:~774` og `ProposalsPage.test.tsx:~994` -- mønsteret for ny kjøring. FR-19-blokkene: `MrpPage.test.tsx:~915-964` (R6 på 959), `ProposalsPage.test.tsx:~1068-1148`.
- `docs/testplan.md` -- `||` i l. 53–68 og 152–165. Endrede celler steg 3–4 i l. 101–102 (teksten om bildet var i steg 4 før `cab961a`). Ikke-kjørte endringer steg 10 kjører `git switch --detach`.
- `_bmad-output/planning-artifacts/epics.md:1001-1027` -- sporbarhetstabellen. Backend-stier er relative til `backend/`.

## Tasks & Acceptance

**Execution:**
- [x] `App.tsx`, `MrpPage.tsx`, rutekopiene, ny `App.test.tsx` -- vedtak 6, rutetest for alle sidene og en ukjent sti, og matriseradene for `/mrp` -- R5.
- [x] `frontend/package.json`, `scenarios.testdata.ts` -- vedtak 7 og 8 med matriseradene for R8 -- R8.
- [x] `vite.config.ts`, `csv.test.ts`, `download.test.ts`, `MrpPage.test.tsx`, `ProposalsPage.test.tsx` -- tiltak 26 med matriseradene. Vaktprøve: `getUTCHours` i `runStamp` feiler med `TZ=UTC` -- FR-19.
- [x] `docs/testplan.md` -- vedtak 3 og 4, steg for menyklikket under «Endrede celler» etter steg 10, seksjon «Automatiske tester» med pytest-sammendraget (fasittestene A–E og `test_scale.py` nevnt) og npm-sammendraget, og beskjed om å committe resultatene før `git switch --detach`.
- [ ] Gjennomføring etter vedtak 2. Per seksjon: ny `rbe.db` der planen sier det, fast `RBE_SESSION_SECRET` i `backend/.env` eller ingen nøkkel, som seksjonen krever, og stegene i chatten. Resultatene committes per økt, og portene sjekkes etter hver økt.
- [ ] Tiltak 25 i én commit: `docs/media/<dato>-endrede-celler.png` med boksen på (Thobias), teksten om bildet tilbake til steg 4, og `2026-12-10-endrede-celler.png` slettet.
- [ ] `docs/sporbarhet.md` (ny), `epics.md`, `README.md` -- FR-1–FR-19 med story, testfiler med full sti og testplanseksjoner, NFR- og SM-dekning, og «Kjente begrensninger og mulig videreutvikling». Lenke fra `epics.md` og fra dokumentlista i README -- SM-4, NFR-7.
- [ ] `issues.md`, `deferred-work.md`, `_bmad/custom/*.toml`, `sprint-status.yaml` -- etter Design Notes. Tiltak 25 og 26 settes til `done` med skriptet til `bmad-retrospective`.

**Acceptance Criteria:**
- Gitt `docs/sporbarhet.md`, når hver sti og hvert seksjonsnavn sjekkes mot repoet, så finnes de, og hver FR-1–FR-19 har minst én story og én test.
- Gitt testplanen etter gjennomføringen, så har hvert steg som kjøres etter vedtak 2, OK med dato og commit, eller et avvik som er rettet og prøvd på nytt. De andre stegene har sitt tidligere resultat.

## Implementation Notes

- Commits: `4869173` (R5), `1dc34d7` (R8, tiltak 26), `10ba59c` (testplanen). Frontend: 402 tester (31 filer), også med `TZ=UTC`. Backend: 1037. Vaktprøvene i oppgave 2 og 3 feilet som de skulle.
- **R5 var ikke en feil (Thobias, 2026-12-11):** med de to gamle rutene består alle 15 testene i `App.test.tsx`, også menyklikket med boksen på. React gjenbruker `MrpPage` når begge rutene har samme element på samme plass. Funnet i retroen av epic 5 kom fra en linse som leste koden, og ble aldri prøvd. Thobias valgte å beholde én rute (vedtak 6) og testene som tester av atferden. Steg 11 under «Endrede celler» viser atferden i nettleseren. Kommentarene i `App.tsx` og `MrpPage.tsx` er rettet, så de ikke sier at ruten hindrer en ny montering.

## Spec Change Log

- **2026-12-11, vedtak 2 endret (Thobias):** etter seksjonene «Bestillingsforslag» og «Meldinger» i økt (a) spurte Thobias om alle stegene var nødvendige, fordi mye prøves flere ganger (scenario B i sju seksjoner). Appkoden i 6.1 er bare `App.tsx` og `MrpPage.tsx` (ruten `/mrp`). Seksjonene fra 10.–11. desember er prøvd på kode som bare skiller seg der, mens seksjonene fra 1.–8. desember er prøvd på kode som er endret med 2 000–6 600 linjer siden. Valgene var hele planen, bare det som er berørt, eller etter alder. Thobias valgte etter alder (Claudes anbefaling). Akseptansekriteriet for testplanen er endret tilsvarende.

## Review Triage Log

**Gjennomgang av specen (2026-12-11, underagent, før godkjenningen):** 14 funn. 4 avgjort av Thobias (vedtak 8–10 og grønt og skjermleser i vedtak 4). 10 rettet: vaktprøven for tidssonen, plasseringen av steget for menyklikket, tiltak 25 i én commit, `git switch --detach`, oppstarten per seksjon, D-numrene, oppgavene for `.toml` og sprintstatus, Code Map, tre nye matriserader, og gjentakelser.

**Kodegjennomgangen (2026-12-11, tre linser i underagenter, diffen `3798931..10ba59c` for `frontend/` og `docs/`):** 15 funn, Blind Hunter 10, Edge Case Hunter 5, Verification Gap 0. Alle sjekket mot koden. 12 rettet, i commiten «Rett funn fra gjennomgangen av story 6.1»:

| Funn | Vurdering | Retting |
| --- | --- | --- |
| `assertRunChanges` godtar `null`, et tall, `{}` og lister som ikke er lister (Blind 6, Edge 2 og 3) | patch | Vakten krever at de fire listene finnes og er lister. Nye tester for `null`, tall, `{}` og `cells: {}`, og for ukjent type i `added`, `resolved` og `before`. |
| VIN-920-filteret i `csv.test.ts` tar første treff uten å sjekke antallet (Edge 1) | patch | `expect(released).toHaveLength(1)` før raden brukes. |
| App-testen sjekker bare to av kallene (Edge 5) | patch | `expect(calls).toEqual(before)`. |
| Kommandoene i «Automatiske tester» er ikke de samme som i README, og README sier ikke at testene typesjekker (Blind 2) | patch | Testplanen bruker README sine kommandoer. README har en setning om `tsc -b` og den låste tidssonen. |
| «Ingen hoppet over» står ikke i resultatet (Blind 3) | patch | «0 skipped». |
| Kommentaren i `MrpPage.tsx` peker på `App.test.tsx`, mens testfila sier at testene ikke viser rutetabellen (Blind 4) | patch | Begge kommentarene viser til vedtak 6 og sier at atferden er testet. |
| Navnet på TZ-testen lover «uansett maskin» (Blind 5) | patch | «også med TZ=UTC (låst i vite.config.ts)». |
| Steg 11 i «Endrede celler» sier «ingen boks» på RBE-000, men testen ser boksen der (Blind 7) | patch, ikke en motsigelse | Den manuelle flyten står i scenario E, der RBE-000 er uendret. Testen bruker B etter A. Steget sier det nå. |
| NFR-6-stegene 2, 4, 9, 10 og 11 mangler side, plassering eller forventet resultat (Blind 8) | patch | Side og plassering lagt til, og forventet resultat for Tilbake, Enter i varelista og de 16 cellene. |
| Steg 12 forutsier hva skjermleseren sier (Blind 9) | patch | Ordrett i resultatet, godkjent når retning og begge tallene kommer fram, ellers R7. |
| Resultatene er logget mot `1dc34d7`, ikke koden som leveres (Blind 1) | avvist | Vedtak 9: «Automatiske tester» kjøres på nytt på siste commit før PR-en. |
| Steg 3 i «Tastatur og farger» venter fokus på en låst knapp (Blind 10) | feil funn | Knappen låses med `aria-disabled`, ikke `disabled`, så fokus blir stående (`RunMrpButton.tsx`). |
| Et par med ulik type i `before` og `after` slipper gjennom (Edge 4) | avvist, lav | Parene er ekte svar fra `compare_runs`, og backendtesten for eksemplene sjekker dem. |

Etter rettingen: `npm run test` 409 tester i 31 filer, også med `TZ=UTC`. `npx biome check` og `npm run build` uten feil. Backend 1037 passed, ruff uten feil.

**Rundt diffen** (`_bmad/custom/rundt-diffen.md`, andre gang):
1. **Testdata:** Ingen testdata er endret. Typevakten leser `testdata/mrp-run-changes-examples.json`, som backendtesten `{pair}-FR-17-eksempler` holder lik `compare_runs`.
2. **Dokumentasjon:** README manglet at `npm run test` typesjekker, og kommandoene i testplanen var ikke de samme som i README. Begge er rettet. PRD og UX-dokumentene er ikke berørt, fordi én rute for `/mrp` gir samme atferd som to. Setningen om FR-15/16 i `epics.md` rettes i oppgave 7.
3. **Instrukser til Thobias:** Fem av de nye NFR-6-stegene manglet side, plassering eller forventet resultat (Blind 8), og steg 12 forutsa skjermleseren (Blind 9). Begge er rettet. Stegene gis i chatten med side og plassering i hver økt.

## Design Notes

Gjennomgangen av åpne punkter (Claudes valg):
- **Lukkes i `issues.md`:** I-60, I-67, I-74, I-89, I-108, I-109, I-117. I-110 lukkes med en kommentar i begge `.toml`-filene om å sjekke filnavnene på stegene etter en oppdatering av BMAD.
- **Lukkes i `deferred-work.md` med «Løst i 6.1»:** `backend/data/` og `fixture_path`, innloggingsflyten og testmiljøet for komponenter, tiltak 4 fra epic 1, rutetesten og setningen om FR-15/16.
- **Kjente begrensninger i `docs/sporbarhet.md`, punktene lukkes med henvisning:** funn 10 og 11, R7 (epic 5, med det skjermleseren leste), R7 (epic 7), I-87, I-93, I-102 og horisont ≤ 0.
- **Mulig videreutvikling:** I-104 (varelista på `/mrp`).
- **Følges:** I-99. Lukkes hvis testen er stabil i alle kjøringene.
- **Står åpne:** I-55, I-111–I-115 og engelsk Excel (6.2, 6.3).

## Verification

**Commands:**
- `npm run test`, `TZ=UTC npm run test` (Git Bash), `npx biome check`, `npm run build` (i `frontend/`) -- alt består
- `uv run python -m pytest`, `uv run python -m ruff check`, `uv run python -m ruff format --check` (i `backend/`) -- alt består
