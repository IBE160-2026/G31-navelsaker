# Story 3.4: MRP-tabell per vare

## 2026-12-02 kl. 16:37 — Thobias Navelsaker

### Oppgave
Thobias ba om å starte story 3.4 (FR-15) med `bmad-build`, etter å ha lest CLAUDE.md, `issues.md`, de åpne tiltakene i sprintstatus og `deferred-work.md`. Det som lå igjen fra 3.3 på main, skulle først få en egen commit på den nye branchen. Spec-commiten skulle sette 3.3 til `done` og 3.4 til `in-progress`.

Specen skulle ta med:
- tiltak 11 fra retrospektiven av epic 2 (R5): MRP-tabellen forklarer behov i uke 1 fra forfalte forslag hos forelderen
- gjenbruk av `RunMrpButton`, `useLatestRun`, `scenarios.testdata.ts` og de felles klassene, og varelenkene fra `/forslag` og meldingskortene
- stegene for `/mrp` i testplanen, med omskriving av plassholderstegene

Claude skulle følge rekkefølgen i CLAUDE.md og stoppe etter PR-en, så Thobias kunne gå gjennom den. Thobias fletter selv. Claude skulle også minne om skjermbilde av MRP-tabellen. 3.4 er siste story i epic 3.

### Plan
- **Spec:** [spec-3-4-mrp-tabell-per-vare.md](../../_bmad-output/implementation-artifacts/spec-3-4-mrp-tabell-per-vare.md).
- **Vedtak fra Thobias:**
  1. Alternativ A for R5: kjernen gir `past_due_requirements` per vare, bidraget fra hver forelders forfalte forslag.
  2. Specen holdes samlet, på om lag 2 900 tokens.
- **Gjennomgang av specen:** en subagent fant 19 funn. Alle ble rettet før godkjenning.
- **Implementering:** en subagent implementerte specen ut fra specen alene. Claude kontrollerte diffen og matrisen, og tre lag gikk gjennom koden.
- **Til slutt:** push og PR #23, `bmad-walkthrough` med testplanen i ekte nettleser, observasjon, refleksjonsnotat og dokumentasjon.

### Resultat

**Commits:**
- `5614969`: refleksjonsnotat og fletting av 3.3
- `885fe20`: spec, med 3.3 `done` og 3.4 `in-progress`
- `2ee6df2`: FR-12, FR-15, `past_due_requirements` i kjernen, API og AD-2
- `5afc2fe`: FR-15, `/mrp/:vare` med vareliste, tabell og `RunPanel`, tester og testplan
- `c18d9ca`: retting etter kodegjennomgangen
- dokumentasjonscommiten med denne loggen

**Funksjoner:**
- **Varelista:** én gruppe per lavnivåkode, og søk. Hele lista er ett Tab-stopp, og piltastene flytter valget med `replace` og `KEEP_FOCUS`.
- **Tabellen:** seks rader og «Før u1». Den står i et rulleområde med `role="region"`. Under tabellen står merknaden fra R5, med lenker til foreldrene.
- **Ruter:** `/mrp` går videre til RBE-000. En ukjent vare gir «Fant ikke varen».
- **Delt med `/forslag`:** toppen er trukket ut til `RunPanel`.

**Gjennomganger:**
- **Specen:** 19 funn, alle rettet.
- **Koden:** 22 funn i 16 rader.
  - 10 er rettet i `c18d9ca`. Det viktigste: `KEEP_FOCUS` lå igjen i historikken.
  - 3 er avvist: kjøring uten varer (to rader), og Code Map med gamle filnavn.
  - 3 er usanne.

**Tester:**
- Frontend: 126 tester, build og Biome uten feil.
- Backend: 720 tester, 0 skipped, og ruff ren.

**Thobias sin gjennomgang:**
- Han kjørte alle de 15 stegene i testplanen (3 for lenkene, 12 for `/mrp`) i ekte nettleser mot ekte backend. Alle var OK 2026-12-02.
- Claude startet backend og frontend og kjørte kommandoene for scenario D og tilbake til A. Den gamle `backend/data/rbe.db` ble flyttet til `rbe.db.bak` (lokalt, ignorert av git).
- På Lenovo-maskinen åpnet F12 Lenovo Vantage. Ctrl+Shift+I virket.
- De to 401-feilene fra `/api/auth/me` i konsollen er sjekken av innlogging, og de er ventet.
- Observasjonen står ordrett i PR #23. Ingen retting i koden.

**Skjermbilde:** `docs/media/2026-12-02-mrp-tabell.png`, scenario D med merknaden, i full skjerm. Det er komprimert fra 113 kB til 40 kB.

**Ellers i dokumentasjonscommiten:**
- Refleksjonsnotatet er ført ordrett i `docs/refleksjonsnotater.md`.
- Sprintstatus: 3.4 er satt til `review`. Tiltak 11 er satt til `done` med `sprint_status.py`.

**Lukket i `issues.md`:** tiltak 11 (R5). Tiltak 12 (R6 for 4.4) er ført som eget åpent punkt.

**Etter dokumentasjonscommiten:** Thobias flettet PR #23 selv med merge-commit `e251616`. Claude sjekket at det er en ekte merge-commit med `0c129ec` og `eb39662` som foreldre.

### Åpne punkter
- Sett 3.4 til `done` i neste spec- eller retro-commit (PR #23 er flettet i `e251616`).
- Kjør retrospektiven av epic 3 (`bmad-retrospective`) etter flettingen, før epic 4 starter.
- Kjøringer uten varer gir tom `/mrp`. Det må tas opp igjen hvis epic 4 lar planleggeren slette varer (rad 11 i triageloggen).
- Video av kjerneflyten i `/mrp` (under 2 minutter, komprimert): «Kjør MRP», valg av vare med piltastene og merknaden i scenario D, til `docs/media/2026-12-02-mrp-tabell.mp4`. Thobias tar videoen.
