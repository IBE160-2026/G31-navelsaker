---
title: 'Story 6.1: Gjennomføre testplanen og sjekke sporbarheten'
type: 'chore'
created: '2026-12-11'
status: 'ready-for-dev'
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
  2. Hele testplanen på nytt fra tilbakestilt app, i tre økter: (a) Forslag, Meldinger, Endringer, MRP-tabell, Endrede celler; (b) Eksport, UJ-1, MPS og lager, Tilbakestill, BOM-tre, Redigeringspanel; (c) Ikke-kjørte endringer, Tiltak 19, Tiltak 23, Innlogging, Startside, Tastatur og farger.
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
- [ ] `App.tsx`, `MrpPage.tsx`, rutekopiene, ny `App.test.tsx` -- vedtak 6, rutetest for alle sidene og en ukjent sti, og matriseradene for `/mrp` -- R5.
- [ ] `frontend/package.json`, `scenarios.testdata.ts` -- vedtak 7 og 8 med matriseradene for R8 -- R8.
- [ ] `vite.config.ts`, `csv.test.ts`, `download.test.ts`, `MrpPage.test.tsx`, `ProposalsPage.test.tsx` -- tiltak 26 med matriseradene. Vaktprøve: `getUTCHours` i `runStamp` feiler med `TZ=UTC` -- FR-19.
- [ ] `docs/testplan.md` -- vedtak 3 og 4, steg for menyklikket under «Endrede celler» etter steg 10, seksjon «Automatiske tester» med pytest-sammendraget (fasittestene A–E og `test_scale.py` nevnt) og npm-sammendraget, og beskjed om å committe resultatene før `git switch --detach`.
- [ ] Gjennomføring etter vedtak 2. Per seksjon: ny `rbe.db` der planen sier det, fast `RBE_SESSION_SECRET` i `backend/.env` eller ingen nøkkel, som seksjonen krever, og stegene i chatten. Resultatene committes per økt, og portene sjekkes etter hver økt.
- [ ] Tiltak 25 i én commit: `docs/media/<dato>-endrede-celler.png` med boksen på (Thobias), teksten om bildet tilbake til steg 4, og `2026-12-10-endrede-celler.png` slettet.
- [ ] `docs/sporbarhet.md` (ny), `epics.md`, `README.md` -- FR-1–FR-19 med story, testfiler med full sti og testplanseksjoner, NFR- og SM-dekning, og «Kjente begrensninger og mulig videreutvikling». Lenke fra `epics.md` og fra dokumentlista i README -- SM-4, NFR-7.
- [ ] `issues.md`, `deferred-work.md`, `_bmad/custom/*.toml`, `sprint-status.yaml` -- etter Design Notes. Tiltak 25 og 26 settes til `done` med skriptet til `bmad-retrospective`.

**Acceptance Criteria:**
- Gitt `docs/sporbarhet.md`, når hver sti og hvert seksjonsnavn sjekkes mot repoet, så finnes de, og hver FR-1–FR-19 har minst én story og én test.
- Gitt testplanen etter gjennomføringen, så har hvert steg OK med dato og commit, eller et avvik som er rettet og prøvd på nytt.

## Implementation Notes

## Spec Change Log

## Review Triage Log

**Gjennomgang av specen (2026-12-11, underagent, før godkjenningen):** 14 funn. 4 avgjort av Thobias (vedtak 8–10 og grønt og skjermleser i vedtak 4). 10 rettet: vaktprøven for tidssonen, plasseringen av steget for menyklikket, tiltak 25 i én commit, `git switch --detach`, oppstarten per seksjon, D-numrene, oppgavene for `.toml` og sprintstatus, Code Map, tre nye matriserader, og gjentakelser.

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
- `npm test`, `TZ=UTC npm test` (Git Bash), `npm run build`, `npm run check` (i `frontend/`) -- alt består
- `uv run python -m pytest`, `uv run ruff check`, `uv run ruff format --check` (i `backend/`) -- alt består
