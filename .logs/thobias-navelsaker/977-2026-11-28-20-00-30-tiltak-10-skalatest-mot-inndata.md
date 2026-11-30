# Tiltak 10: skalatest mot inndataene

## 2026-11-28 kl. 20:00 — Thobias Navelsaker

### Oppgave
Starte tiltak 10 fra retrospektiven av epic 2 (R1–R4, V3, V5, V6): styrke skalatesten mot inndataene, samle testhjelperne, rette docstringene og ta med skalatesten i `epics.md:375`. Thobias stoppet økten etter utkastet til spec og ba om at ingenting committes eller pushes i kveld.

### Plan
- `bmad-build` på branchen `tiltak/epic-2-skalatest`, laget fra `main` (`d765781`).
- Utkast til spec: [spec-tiltak-epic-2-10-skalatest-mot-inndata.md](../../_bmad-output/implementation-artifacts/spec-tiltak-epic-2-10-skalatest-mot-inndata.md).

### Resultat
- **Så langt kom utkastet:** specen er skrevet og har status `draft`, med om lag 2000 tokens. Den beskriver:
  - to nye sjekker i `checks.py` som regner ut fra inndataene (`input_echo_deviations` og `timing_deviations`);
  - at sjekkene kjøres i skalatesten og for A–E;
  - flere åpne ordre i samme uke i generatoren;
  - felles hjelpere i `tests/mrp/support.py`, med `scenario_a` flyttet til conftest;
  - rettede docstringer og `epics.md:375`;
  - fire vaktprøver.
- Specen ble lagt fram ved sjekkpunkt 1, men er ikke godkjent ennå. Ingen kode er endret.
- **Ikke committet** etter Thobias sin beskjed: specen, denne loggen og `issues.md` tas med i den første commiten 2026-11-29.

### Åpne punkter
- Utkast til spec for tiltak 10 (skalatest mot inndataene) ligger ucommittet på den lokale branchen tiltak/epic-2-skalatest, status draft. Gjør det ferdig før story 3.1.
- **Det som gjenstår:**
  1. Thobias velger ved sjekkpunkt 1: godkjenn, eller gå gjennom specen først.
  2. Implementering og vaktprøver.
  3. Kodegjennomgang og retting.
  4. Push og PR.
  5. Thobias sin gjennomgang.
  6. Dokumentasjonscommit, der tiltak 10 settes til `done` med skriptet når Thobias bekrefter det.
