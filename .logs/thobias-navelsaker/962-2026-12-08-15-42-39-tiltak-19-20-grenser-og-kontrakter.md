# Tiltak 19 og 20: grensene mellom storiene og kontraktene

## 2026-12-08 kl. 15:42 — Thobias Navelsaker

### Oppgave
Thobias ba Claude gjøre tiltak 19 og 20 fra retrospektiven av epic 4 i en egen PR før epic 5. Tiltak 19 er fem rettinger på grensene mellom storiene i frontend (R1–R4, R7, V4), og tiltak 20 er tre kontrakter og to tester (R9–R12). Specen skulle godkjennes før koden, med åpne valg som spørsmål (tiltak 17). Det skulle være én commit per tiltak, `rbe.db` skulle slettes og serverne startes før testingen (tiltak 18), prosesstreet skulle stoppes og portene sjekkes etterpå (tiltak 22), og Claude skulle spørre før push.

### Plan
- Branchen `tiltak/epic-4-retro` fra `main` med `31d76d5` (flettehashen for PR #32 i sesjonslogg 963).
- Spec med sju spørsmål (S1–S7): [spec-tiltak-epic-4-19-20-grenser-og-kontrakter.md](../../_bmad-output/implementation-artifacts/spec-tiltak-epic-4-19-20-grenser-og-kontrakter.md). Thobias valgte anbefalingen i alle.
- Én commit per bokstav med en vaktprøve for hver, så `bmad-code-review` i fire lag, retting, testing i nettleser, PR og `bmad-walkthrough`.

### Resultat
- **Commits:**
  - `daa5f0f`: spec, og tiltak 19 og 20 satt til `in-progress` med `sprint_status.py`.
  - 19a `fa69139`: panelet sender bare endrede felt, og gir «Ingen endringer å lagre.» uten kall.
  - 19b `fb504c8`: `usePageRun`, `clear()`, og låsen på tilbakestillingen mens en kjøring pågår.
  - 19c `dfac55f`: generasjonsteller i `load`, `loadAll` og `reload`.
  - 19d `91473ff`: fokus flyttes før linjen forsvinner, til «Kjør MRP» øverst på `/plan` og til H1 på `/bom`.
  - 19e `120d9a2`: FOQ-kvantumet beholdes. Det er avvik fra specen for 4.5.
  - 20a `7269df5`: `mps-lines-keys.json` og `scheduled-receipts-keys.json`.
  - 20b `a6e2fe7`: `bom_line_edit` i `bom-keys.json`.
  - 20c `a174a44`: scenario D gjennom `PUT`.
  - 20d `ca64438`: rotnoden med 422. Med «to» gir backend én feil, ikke to som R12 sa.
  - `d51ca8f`: retting etter gjennomgangen, blant annet `Promise.allSettled` i `loadAll`, grå «Ingen endringer», testplanen og en ustabil fokustest.
  - Dokumentasjonscommiten med denne loggen.
- **Tester:** backend 1008 (1005 før), frontend 300 (282 før). Build, Biome og Ruff er rene. Hele frontendsettet besto 10 av 10 kjøringer etter rettingen. «422 gir meldingen …» feilet én gang av 16 før den, og ikke etterpå.
- **Kodegjennomgangen:** 17 funn. 10 er rettet, 3 utsatt (funn 10 og 11 i `deferred-work.md`, og avviket i 4.5 og AD-7, som er ført tilbake i dokumentasjonscommiten), og 4 avvist. Claude avviste først funn 17 uten å sjekke det, og det var reelt.
- **Testing:** `rbe.db` ble slettet, og backend (uvicorn) og frontend ble startet av Claude. Thobias gjennomførte de 8 stegene under «Tiltak 19» og steg 2 og 8 på nytt, med resultat OK 2026-12-08. Begge prosesstrærne (uv → python → python og npm → cmd → node) ble stoppet med `taskkill /T`, og port 8000 og 5173 var ledige (tiltak 22).
- **PR #33:** opprettet etter at Thobias sa ja til push. Thobias gikk gjennom den med `bmad-walkthrough`, og skrev observasjonen og refleksjonsnotatet selv. Observasjonen står ordrett i PR-en.
- **Dokumentasjonscommiten:**
  - avviket i 19e og endringen av vedtak 1 ført tilbake i specen for 4.5 og AD-7
  - tiltak 19 og 20 satt til `done` med skriptet
  - triagelogg og vaktprøver i specen
- **Lukket i `issues.md`:** tiltak 19 og 20 (punktet fra 2026-12-08).
- **Fletting:** Thobias flettet PR #33 med merge-commit `13c25b4` (2026-12-08).

### Åpne punkter
- Et panel fra et gammelt tre sender den gamle partiregelen når bare kvantumet endres, og kan gi feil «Ingen endringer å lagre.» (funn 10, `deferred-work.md`).
- En vellykket `reload` på `/plan` fjerner også en feil fra «Prøv igjen» for de andre tabellene (funn 11, `deferred-work.md`, fantes før).
- «422 gir meldingen under feltet …» i `BomPage.test.tsx` eller `PlanPage.test.tsx` feilet én gang under last før rettingen. Følg med om den kommer igjen.
