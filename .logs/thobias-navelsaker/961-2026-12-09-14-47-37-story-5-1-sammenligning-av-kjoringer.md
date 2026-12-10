# Story 5.1: sammenligning av kjøringer i kjernen

## 2026-12-09 kl. 14:47 — Thobias Navelsaker

### Oppgave
Thobias ba Claude starte epic 5 med story 5.1: en ren funksjon i kjernen som finner hva som endret seg mellom to kjøringer (FR-17, AD-6). Claude skulle først lese CLAUDE.md, `issues.md`, sesjonslogg 962, retrospektiven av epic 4, tiltakene og `deferred-work.md`. Specen skulle ha åpne valg som spørsmål med anbefaling (tiltak 17), arbeidet skulle følge det faste mønsteret for story-PR-er, og Claude skulle spørre før push.

### Plan
- Branchen `story/5-1-sammenligning-av-kjoringer` fra `main` med `fd540b3` (flettehashen for PR #33), som ikke skulle pushes alene.
- `bmad-build`: kontekstfila for epic 5, spec med spørsmål, gjennomgang av specen, kode og tester fra en underagent, kodegjennomgang i tre lag og retting.
- Spec: [spec-5-1-sammenligning-av-kjoringer-i-kjernen.md](../../_bmad-output/implementation-artifacts/spec-5-1-sammenligning-av-kjoringer-i-kjernen.md). Thobias valgte anbefalingen på S1–S8 og på funn 1 fra kodegjennomgangen (vedtak 1–9).
- Push og PR, Thobias sin `bmad-walkthrough`, og dokumentasjonscommiten til slutt.

### Resultat
- **Commits:**
  - spec `d256a3d` (med `epic-5-context.md`, og 5.1 og epic 5 satt til `in-progress`)
  - FR-17 `465f9a3`: `compare_runs` i `backend/src/rbe/mrp/compare.py`, `fasit_run` i `tests/mrp/support.py`, `tests/mrp/test_compare.py` og presiseringen i AD-6
  - retting `a236ca9`: vedtak 9 (like meldinger tas ut før paringen), nye tester og presisering i FR-17 og AD-6
  - dokumentasjonscommiten med denne loggen
- **Tester:** backend 1023 (1008 før), 0 skipped, og Ruff er ren. Fem vaktprøver viste at hver regel har en test som feiler når regelen tas bort.
- **Gjennomgang av specen** (underagent, før godkjenningen): 12 funn, blant dem at forslagene manglet `item`, at tilfellet som bygges i testen ikke kunne testes, og at `_exception_key` ikke kan gjenbrukes på en dict. De ble rettet i specen eller ble spørsmål (S6–S8).
- **Kodegjennomgangen:** 12 funn. 1 ble vedtak 9, 8 er rettet og 3 avvist. Thobias valgte å beholde kode-commiten i stedet for å lage koden på nytt, som `bmad-build` sier.
- **Nettleser:** ikke aktuelt, fordi 5.1 ikke har noen side i appen. `rbe.db` ble ikke slettet og serverne ikke startet.
- **PR #34:** opprettet etter at Thobias sa ja til push. Thobias gikk gjennom den med `bmad-walkthrough` og godkjente. Observasjonen og refleksjonsnotatet skrev han selv, og observasjonen står ordrett i PR-en.
- **Funn 10 og 11 fra tiltak 19 og 20:** blir stående i `deferred-work.md` og vurderes på nytt i 6.1, fordi ingen story i epic 5 endrer `/bom` eller `/plan` (Thobias).
- **Ført tilbake:** AD-6 i arkitekturen og FR-17 i PRD-en.
- **Fletting:** Thobias flettet PR #34 med merge-commit `7ad6bd1` (2026-12-09). 5.1 settes til `done` i spec-commiten for 5.2.

### Åpne punkter
- Specen for 5.2 må vurdere en kontraktfil for formen på svaret fra `compare_runs`, som frontend også sjekker (Thobias sin observasjon i PR #34, `deferred-work.md`).
- Tiltak 16 og 21 skal inn i specen for 5.2. De står allerede i `issues.md`.
