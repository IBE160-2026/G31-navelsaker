# Story 4.3: Tilbakestill til testdata

## 2026-12-05 kl. 17:14 — Thobias Navelsaker

### Oppgave
Fortsette epic 4 med story 4.3: en knapp og en dialog på `/plan` som setter alle inndata tilbake til scenario A og sletter kjøringene (FR-3, NFR-5, AD-5). Spec til godkjenning først med åpne valg som spørsmål (tiltak 17), skjermbildene av `/plan` og dialogen, og serverne startet av Claude før testingen (tiltak 18).

### Plan
- Les CLAUDE.md, `issues.md`, `deferred-work.md`, story 4.3 og tiltak 13, 17 og 18. Branch `story/4.3-tilbakestill-til-testdata` fra `main`, så flettehashen for PR #27 (`5b6d305`) blir med.
- Spec: [spec-4-3-tilbakestill-til-testdata.md](../../_bmad-output/implementation-artifacts/spec-4-3-tilbakestill-til-testdata.md), med seks spørsmål som ble vedtak 1–6 etter Thobias sitt svar.
- Backend, så frontend, så kodegjennomgang i fire lag, retting, testplan med servere startet av Claude, PR, Thobias sin gjennomgang og dokumentasjonscommit.

### Resultat
- Commits på branchen: `71bcf54` (spec, 4.2 `done`, 4.3 `in-progress`), `15bb179` (`POST /api/reset`, `insert_input` delt med seed, `test_reset.py`), `7df5eac` (`ResetPanel`, `PlanPage`, testplan, README, AD-5, EXPERIENCE.md, skisse), `4a9e920` (retting), og dokumentasjonscommiten med denne loggen.
- Vedtak (Thobias): `<dialog>` med `showModal()`, egen boks «Testdata» nederst, knappen låst under redigering, feil under knappen etter at dialogen lukkes, 500 med meldingen fra `FixtureError`, og «mengde per» i dialogteksten.
- Tester: backend 895 (886 før), frontend 214 (199 før), alle grønne. Ruff, Biome og build rene. Vaktprøve for NFR-5-testen virker.
- Kodegjennomgang: 20 funn, 4 rettet, 16 avvist. Funn 1 ble prøvd rettet, men brøt testen for R3 fra epic 3 og ble avvist.
- `rbe.db` slettet, og serverne startet av Claude. Sjekket gjennom proxyen: innlogging 200, kjøring 201, tilbakestilling 204, `latest` `null` og 403 fra annen side. Thobias gjennomførte de 9 stegene i testplanen med OK. Serverne stoppet: Vite sto igjen på port 5173 og ble stoppet for seg, så ingenting lyttet på 8000 eller 5173.
- PR #28 opprettet, med Thobias sin observasjon ordrett. Ingen kommentarer i PR-en. Thobias godkjente etter `bmad-walkthrough`.
- Sprintstatus: 4.3 `review`. Nytt punkt i `deferred-work.md` for 4.6.
- PR #28 flettet av Thobias med «Create a merge commit»: `0fb5a5a`. Refleksjonsnotatet er ført i `f9aa9b4`. Status `done` for 4.3 tas med i spec-commiten for 4.4.

### Åpne punkter
- Skjermbildene `docs/media/YYYY-MM-DD-mps-og-lager.png` og `docs/media/YYYY-MM-DD-tilbakestill-dialog.png` fra ekte nettleser i full skjerm, utsatt av Thobias igjen og tas senere.
- Story 4.6 må sette `input_revision` til 0 ved tilbakestilling, og nye tabeller med inndata må legges til i `TABLES_TO_CLEAR` (Thobias sin observasjon i PR #28, deferred-work.md).
