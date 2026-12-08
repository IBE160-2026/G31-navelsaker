# Story 4.6: Linje om ikke-kjørte endringer

## 2026-12-08 kl. 10:48 — Thobias Navelsaker

### Oppgave
Fullføre epic 4 med story 4.6. Planleggeren skal se hvor mange endringer som ikke er tatt med i MRP ennå (UX-DR16), med en teller for inndata i backend (AD-6).

Specen skulle legges fram til godkjenning før koden. Den skulle:
- sette 4.5 til `done`
- legge `input_revision` i `planning_settings` og `mrp_run`, og øke telleren i samme transaksjon som hver lagrede endring i alle skriveendepunktene, men ikke ved avviste endringer
- sette telleren til 0 ved tilbakestilling og sjekke `TABLES_TO_CLEAR` (observasjonen i PR #28)
- vise linjen med en liten «Kjør MRP» på `/bom` og `/plan`, og varselet på resultatsidene
- stoppe oppstarten med en tydelig melding når databasefila er eldre (uten den nye kolonnen og uten CHECK-ene fra 4.1)
- legge åpne valg fram som spørsmål (tiltak 17)

Spørsmålet om de tre skjermbildene skulle stilles. Serverne skulle startes av Claude på en ny databasefil før testingen (tiltak 18), og ingen prosess skulle stå igjen på port 8000 eller 5173. Claude skulle spørre før push.

### Plan
- Les CLAUDE.md, `issues.md`, `deferred-work.md`, story 4.6, epic-4-context og tiltakene.
- Branch `story/4.6-ikke-kjorte-endringer` fra `main`, så flettehashen for PR #30 (`5758173`) blir med.
- Spec: [spec-4-6-linje-om-ikke-kjorte-endringer.md](../../_bmad-output/implementation-artifacts/spec-4-6-linje-om-ikke-kjorte-endringer.md), med seks spørsmål (S1–S6) som ble vedtak 1–6 etter svaret fra Thobias. Vedtak 7 kom fra kodegjennomgangen.
- Rekkefølge:
  1. backend, så frontend
  2. kodegjennomgang i fire lag og retting
  3. push og PR etter spørsmål
  4. testplan med servere startet av Claude, walkthrough og observasjon fra Thobias
  5. skjermbilder fra opptaket til Thobias
  6. dokumentasjonscommit

### Resultat
- **Commits på branchen:**
  - `550d205`: spec, 4.5 `done` og 4.6 `in-progress`.
  - `0cc0648`: `input_revision` med CHECK i modellene, `bump_input_revision` i de åtte skriverutene, `GET /api/pending-changes`, revisjonen lagret med kjøringen, telleren 0 ved tilbakestilling, `schema_check.py` før `create_all`, kontraktfila `pending-changes-keys.json`, og testene.
  - `bff36d5`: `usePendingChanges`, `useRunFeedback`, `PendingLine`, `RunMessages` og `notice` i `RunPanel`, sidene, testene, README, AD-6 og testplanen.
  - `cf2f19a`: retting etter gjennomgangen.
  - `7b00560`: tydeligere testplan etter gjennomgangen til Thobias, og de tre skjermbildene.
  - Dokumentasjonscommiten med denne loggen.
- **Vedtak (Thobias):**
  - S1–S6 som anbefalt:
    - egen rute `GET /api/pending-changes`
    - en lagring uten endring teller
    - knappen også på `/plan`
    - oppstarten stopper ved gammel fil
    - ingen linje ved feil i hentingen
    - skjermbildene tas i 4.6
  - Kontraktfila beholdes.
  - Vedtak 7 (funn #15): linjen leses ikke opp av skjermleseren.
- **Tester:**
  - Backend: 1005 (967 før). Frontend: 282 (254 før). Alle er grønne, og Ruff, Biome og build er rene.
  - Seks vaktprøver virker: økningen fjernet, en tabell fjernet fra `TABLES_TO_CLEAR`, felles vakt fjernet fra `useRunFeedback`, sjekken av `generation` fjernet, skjemasjekken flyttet etter `create_all`, og `legacy_alter_table` fjernet.
  - Backend startet mot en ekte `rbe.db` fra 7. desember stoppet med meldingen.
- **Kodegjennomgang:** 20 funn. 13 rettet, 6 avvist og 1 ble vedtak 7. Det viktigste: de to «Kjør MRP» på `/plan` kunne gi to kjøringer, og har nå én felles vakt.
- **Servere og testplan:**
  - `rbe.db` ble slettet, og backend og frontend startet av Claude.
  - Thobias gjennomførte steg 1–9 med OK. I steg 5 fant han ikke raden u12/u14, fordi instruksen ikke sa hvor på siden den står. Stegene sier nå side og sted, og det er lagret som fast regel for Claude.
  - Steg 10 (gammel databasefil) ble prøvd av Claude, ikke av Thobias.
  - Serverne ble stoppet. Vite sto igjen på port 5173 og ble stoppet for seg. Ingen prosess sto igjen på port 8000 eller 5173 etterpå.
- **Skjermbilder:** `docs/media/2026-12-08-bom-tre.png`, `2026-12-08-mps-og-lager.png` og `2026-12-08-tilbakestill-dialog.png`, tatt fra opptaket til Thobias i full skjerm, med cursoren fjernet og komprimert. Selve opptaket er ikke committet.
- **PR #31:**
  - Claude spurte før push, og Thobias svarte «Push og lag PR».
  - Thobias gikk gjennom PR-en med walkthrough og skrev observasjonen selv. Claude la den ordrett inn i PR-beskrivelsen.
  - Observasjonen førte ikke til flere endringer enn `7b00560`.
  - Thobias flettet PR #31 med merge-commit `01b2e43` (2026-12-08). 4.6 settes til `done` når epic 4 avsluttes.
- **Lukket i `issues.md`:**
  - tydelig melding ved gammel databasefil (2026-11-26)
  - skjermbildene av `/plan` og tilbakestillingsdialogen (2026-12-04 og 2026-12-05)
  - telleren 0 ved tilbakestilling og `TABLES_TO_CLEAR` (2026-12-05)
  - skjermbildet `bom-tre` med panelet åpent (2026-12-07)
  - økning i `PATCH /api/bom-lines` og varedata (2026-12-07)

### Åpne punkter
- `bmad-retrospective` for epic 4 skal kjøres når PR #31 er flettet, før epic 5.
- Skjemasjekken fanger manglende kolonner, tabeller og CHECK-navn, men ikke endrede typer eller standardverdier (står i docstringen og AD-6).
- `npm run dev` lar Vite stå igjen på port 5173 når oppgaven stoppes, også denne gangen. Porten må sjekkes og prosessen stoppes for hånd.
