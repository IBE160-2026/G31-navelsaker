# Story 6.3: README for sensor, prøvd på ren maskin

## 2026-12-14 kl. 22:12 — Thobias Navelsaker

### Oppgave
Fullføre README for sensor (SM-3, NFR-1, NFR-2) og prøve den på en maskin uten prosjektet, fra kloning til innlogging og grønne tester på under 15 minutter. Ta nye skjermbilder i Edge i full skjerm. Siste story i epic 6. 6.2 ble gjort ferdig i en annen økt og ble ikke rørt her.

### Plan
- Spec etter mønsteret fra 6.1, med vedtak 1–4: [spec-6-3-readme-for-sensor-provd-pa-ren-maskin.md](../../_bmad-output/implementation-artifacts/spec-6-3-readme-for-sensor-provd-pa-ren-maskin.md).
- README → kodegjennomgang (fire linser) og retting → push og PR #47 → prøven på ren maskin ett steg om gangen → retting av README og ny prøve → skjermbilder og video → walkthrough → dokumentasjonscommit → Thobias fletter → retrospektiv for epic 6.
- Vedtak 1 ble endret: Windows-sandkassen kunne ikke slås på (PC styrt av Intune og SCCM, uten administratortilgang). Prøven ble gjort på en annen Windows-PC.

### Resultat
- Commits på `story/6-3-readme-for-sensor`:
  - `79270e4` spec
  - `6968247` README, testplan, sporbarhet og epics
  - `d304ba1` retting R2–R11 og R1, med triageloggen
  - `adedd64` vedtak 1 endret
  - `a9e2a4e` fletting av main med 6.2, uten endringer i `frontend/`
  - `931b9a0` resultatet av prøven, og `npm.cmd` i Oppstart
  - `69f9e26` ny prøve av steg 3
  - `5f6f5e4` seks skjermbilder
  - `87fa69c` demovideo
  - Dokumentasjonscommiten
- Prøven, 2026-12-14:
  - PC: Windows 11 Home uten Git, uv og Node. Installert før klokka: git 2.56.1, uv 0.13.15, node v26.15.0, npm 11.21.3.
  - Klonet `a9e2a4e`. 14:30 fra `git clone` til grønne tester.
  - 1080 backendtester og 409 frontendtester (31 filer) besto.
  - Hindring 1: `npm install` stoppet med «running scripts is disabled». Merknaden om `npm.cmd` er flyttet over npm-kommandoene, og steg 3 er prøvd på nytt med bare README.
- Bilder og video:
  - Seks bilder i `docs/media/2026-12-14-*.png`, beskåret og komprimert (10–139 KB). Scenario B etter A, lagt inn gjennom API-et på ny database.
  - Demovideo `docs/media/2026-12-14-demo-kjerneflyt.mp4`: 44 sekunder, 1 MB, uten lyd. Thobias ville ha en ny framfor videoen fra 2026-12-10.
  - Lenkesjekken: alle lenker ok.
- PR #47, https://github.com/IBE160-2026/G31-navelsaker/pull/47, flettet av Thobias 2026-12-14 i `0cbdff2` (merge commit):
  - Walkthrough godkjent. Observasjonen er postet ordrett (issuecomment-7714032753).
  - Rundt diffen: ja, nei, nei.
- Lukket:
  - I-113: nettversjonen står i README fra 6.2.
  - I-115 og I-118: engelsk Excel.
  - W2 i deferred-work.
- Spec og sprintstatus: 6.3 `review`.
- Appen er stoppet, og portene 8000 og 5173 er ledige. En Vite-prosess som ble hengende, ble stoppet to ganger. Den vanlige `backend/data/rbe.db` er lagt tilbake.
- Råopptakene «Spiller inn 2026-12-14 144007.mp4» og «… 220007.mp4» ligger utracket i rotmappa, og det er opp til Thobias hva som skjer med dem.

### Åpne punkter
- Kjør bmad-retrospective for epic 6 etter at Thobias har flettet PR #47. 6.3 og epic 6 settes til done i retro-commiten, og flettehashen føres her.
