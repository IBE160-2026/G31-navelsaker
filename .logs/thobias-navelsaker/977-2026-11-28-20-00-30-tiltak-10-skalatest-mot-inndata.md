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

## 2026-11-30 kl. 11:42 — Thobias Navelsaker

### Oppgave
Fortsette tiltak 10 fra sjekkpunkt 1 i `bmad-build`: legge fram specen igjen, gjøre ferdig implementering og gjennomgang, pushe og opprette PR-en, og stoppe for Thobias sin gjennomgang før dokumentasjonscommiten. Tiltaket skulle settes til `done` først når Thobias bekreftet det.

### Plan
- `bmad-build` fra sjekkpunkt 1. Thobias valgte gjennomgang av specen: én subagent ga 14 funn, og alle ble tatt inn etter Thobias sitt ja. Deretter godkjent.
- Implementering i en subagent, kodegjennomgang i tre lag (blind-hunter, edge-case-hunter, verification-gap), og retting.
- Push, PR #18, så `bmad-walkthrough` med Thobias.
- Spec: [spec-tiltak-epic-2-10-skalatest-mot-inndata.md](../../_bmad-output/implementation-artifacts/spec-tiltak-epic-2-10-skalatest-mot-inndata.md).

### Resultat
- **Commits:**
  - `5369f64` spec, med denne loggen og `issues.md` fra 2026-11-28;
  - `a282d86` hjelpere og docstringer;
  - `9407b97` sjekker, tester og generator;
  - `406348e` `epics.md`;
  - `1bfd30c` retting etter gjennomgangen;
  - `6391b51` retting etter Thobias sin gjennomgang.
- **Nytt i testene:**
  - `input_echo_deviations` og `timing_deviations` i `checks.py`, kjørt i skalatesten og for A–E (`{s}-FR-11-dekning-og-inndata`, `{s}-FR-10-FR-11-FR-12-tidsforskyvning`);
  - fem vakttester som skader resultatet for A;
  - generator med en dobbel åpen ordre;
  - `tests/mrp/support.py`, og `scenario_a` i `tests/conftest.py`.
- **Verifisering:** 667 tester består, 0 skipped, og ruff gir 0 funn. Vaktprøvene i `plan.py` ga 70, 3, 315 og 32 feil, og alle er tilbakestilt. Ingen endring i `src/` eller `testdata/`.
- **Kodegjennomgangen** ga 10 rader: 3 rettet og 7 avvist.
- **Thobias sin gjennomgang:** Thobias ba om en nærmere vurdering av to avviste funn.
  - Det ene holdt, med en sterkere begrunnelse.
  - Det andre gjaldt FR-merkingen av tidsforskyvningstesten. Thobias valgte å endre id-en til FR-10-FR-11-FR-12, rettet i `6391b51`.
- **PR #18:** pushet, og beskrivelsen er oppdatert.
- **Tiltak 10** er satt til `done` i `sprint-status.yaml` med `sprint_status.py`, etter Thobias sin bekreftelse.
- Punktene om tiltak 10 og om utkastet til spec i `issues.md` er lukket.
- **Etter dokumentasjonscommiten:**
  - refleksjonsnotatet er ført ordrett (`e0206a2`);
  - Thobias sin observasjon står ordrett i PR #18;
  - PR #18 er flettet med merge-commit `e6e0dc6`.

### Åpne punkter
- Etter flettingen av PR #18 (`e6e0dc6`): slett alle flettede brancher samlet etter at sensor har vurdert prosjektet, ikke før. Begrunnelsen står i `issues.md`.
