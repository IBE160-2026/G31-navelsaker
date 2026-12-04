# Tiltak 14 og 15: kontrakt og opprydding

## 2026-12-03 kl. 19:21 — Thobias Navelsaker

### Oppgave
Gjøre tiltak 14 og 15 fra retrospektiven av epic 3 i en egen PR før epic 4. Tiltak 14 er å teste kontrakten mellom backend og frontend (R1). Tiltak 15 er å rydde opp etter grensene mellom storiene (V3, V5, R3, R4). Thobias ba om en egen branch, at loggrestene fra `main` ble committet for seg først, og en spec til godkjenning før koden.

### Plan
- Lese CLAUDE.md, `issues.md`, tiltakene i sprintstatus og funnene i [epic-3-retro-2026-12-03.md](../../_bmad-output/implementation-artifacts/epic-3-retro-2026-12-03.md).
- Branch `tiltak/epic-3-kontrakt-og-opprydding`, med loggrestene fra `main` som første commit.
- Spec: [spec-tiltak-epic-3-14-15-kontrakt-og-opprydding.md](../../_bmad-output/implementation-artifacts/spec-tiltak-epic-3-14-15-kontrakt-og-opprydding.md). Specen ble gjennomgått av en underagent før godkjenning, og funn 1–14 ble tatt inn.
- Koden i én commit for tiltak 14 og tre for tiltak 15, med vaktprøver for hver rad i I/O-matrisen.
- `bmad-code-review` i fire lag, retting i én commit, push og PR, og så Thobias sin `bmad-walkthrough`.
- Dokumentasjonscommit til slutt.

### Resultat
- Commits på branchen:
  - `5122051`: loggrester fra `main` (flettehashen `77ce29a` for PR #24, refleksjonsnotatet for retrospektiven, avkrysninger i `issues.md`);
  - `268ebfb`: spec, med tiltak 14 og 15 satt til `in-progress`;
  - `6c8e833`: tiltak 14, med `testdata/mrp-run-keys.json`, `{s}-FR-9-kontrakt`, `test_llc` mot fila, `mrp.contract.test.ts` og `ItemResult` bundet med `satisfies`;
  - `14fe2be`: `itemPath`, én `compareText`, `weeks` i `proposals.ts`, og kommentaren i `api/mrp.ts` (V3, V5);
  - `baff88e`: `isMrpRun` i `getLatestRun` og `createRun`, med feillinje i stedet for «Henter …» (R3);
  - `2dbaed3`: testen (e) uten tråder og `sleep`, med en ekstra engine med `timeout=0` (R4);
  - `d8bfcae`: 11 funn fra kodegjennomgangen rettet, blant annet `busy_timeout` > 0 i testen (e) og en tabelltest for `isMrpRun`.
- Tester: backend 725 består (720 før), 0 skipped, og ruff er ren. Frontend 151 består (126 før), og build og Biome er rene. Alle vaktprøvene feilet som de skulle og er tilbakestilt (se Implementation Notes i specen).
- Kodegjennomgang: 17 rader. 11 rettet, 5 avvist, og 1 avvik godkjent av Thobias (én R3-rad testet på hooken fordi den ikke kan nås på `/forslag`). Triageloggen står i specen.
- PR #25 er opprettet og pushet. Den kan flettes (MERGEABLE, CLEAN).
- Thobias gikk gjennom PR #25 med `bmad-walkthrough`. Claude startet backend og frontend for testen i nettleseren (tiltak 18). R3 ble ikke testet for hånd, fordi «Override content» i Edge ikke virket, og testene dekker den. Thobias skrev observasjonen selv, og den står ordrett i PR #25. Thobias godkjente PR-en uten endringer.
- Tiltak 14 og 15 er satt til `done` med `sprint_status.py`, og specen til `done`. AI-loggen har en oppføring for økten.
- Punktet «tiltak 14 og 15 … egen PR før epic 4» i `issues.md` er lukket.

**Refleksjonsnotat:** Thobias skrev notatet selv ut fra fakta Claude samlet, og det er ført ordrett i [refleksjonsnotater.md](../../docs/refleksjonsnotater.md) under 2026-12-03.

**Etter dokumentasjonscommiten:** Thobias flettet PR #25 selv med merge-commit `06925da`. Claude sjekket at det er en ekte merge-commit med `77ce29a` og `a669a64` som foreldre.

### Åpne punkter
- `satisfies`-sjekken i `mrp.contract.test.ts` kjøres bare av `npm run build`, ikke av `npm test`, og prosjektet har ingen CI (Thobias sin observasjon i PR #25). Vurder det før epic 4 eller i testplanen i 6.1.
