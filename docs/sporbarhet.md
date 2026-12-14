# Sporbarhet fra krav til story og test

Hvert krav i [PRD-en](../_bmad-output/planning-artifacts/prds/prd-Red%20Ball%20Express-2026-11-24/prd.md) (FR-n, NFR-n, SM-n) kan spores til storyen som realiserer det, til de automatiske testene og til seksjonene i [den manuelle testplanen](testplan.md) (SM-4, NFR-7). Storyene står i [epics.md](../_bmad-output/planning-artifacts/epics.md). Testene har kravet i navnet eller i test-id-en, for eksempel `test_fr17_changes_keys_match_contract` og `A-FR-13-meldinger`, og beregningstestene oppgir scenario A–E i [fasiten](../testdata/testfartoy-v1/README.md).

Tabellene er sjekket mot repoet 2026-12-14 i story 6.1: hver sti finnes, og hver seksjon i testplanen finnes med overskriften som starter slik den står her. Testfilene står med full sti fra rotmappa.

## Funksjonelle krav (FR)

Alle FR-1–FR-19 har minst én story og minst én test.

| FR | Story | Automatiske tester | Testplan (seksjon) |
| --- | --- | --- | --- |
| FR-1 Logge inn og ut | 1.3, 1.4, 1.5, 6.2 | `backend/tests/api/test_auth.py`, `backend/tests/api/test_routes_require_login.py`, `backend/tests/api/test_seed.py` (passordhash), `backend/tests/api/test_cross_site.py`, `backend/tests/api/test_config_paths.py`, `frontend/src/auth/AuthProvider.test.tsx`, `frontend/src/auth/RequireAuth.test.tsx`, `frontend/src/api/client.test.ts`, `backend/tests/api/test_frontend_static.py` (innlogging med den bygde frontend) | Innlogging, Startside og meny, Nettversjon på Render |
| FR-2 Testdata ved oppstart | 1.2, 1.3, 6.2 | `backend/tests/test_fixture.py`, `backend/tests/api/test_seed.py`, `backend/tests/api/test_config_paths.py` | – (hver seksjon starter med ny databasefil, se «Før du starter») |
| FR-3 Tilbakestille til testdata | 4.3 | `backend/tests/api/test_reset.py`, `frontend/src/plan/ResetPanel.test.tsx`, `frontend/src/pages/PlanPage.test.tsx` | Tilbakestill til testdata, Ikke-kjørte endringer, Tiltak 19 |
| FR-4 Vise BOM-treet | 4.4 | `backend/tests/api/test_bom.py`, `frontend/src/pages/BomPage.test.tsx`, `frontend/src/bom/tree.test.ts`, `frontend/src/api/bom.contract.test.ts` | BOM-tre |
| FR-5 Redigere MPS | 4.1, 4.2 | `backend/tests/api/test_mps.py`, `frontend/src/pages/PlanPage.test.tsx`, `frontend/src/api/plan.contract.test.ts` | MPS og lager, UJ-1 |
| FR-6 Redigere lagerbeholdning | 4.1, 4.2 | `backend/tests/api/test_on_hand.py`, `frontend/src/pages/PlanPage.test.tsx`, `frontend/src/api/items.contract.test.ts` | MPS og lager, Tilbakestill til testdata |
| FR-7 Redigere åpne ordre | 4.1, 4.2 | `backend/tests/api/test_scheduled_receipts.py`, `frontend/src/pages/PlanPage.test.tsx`, `frontend/src/api/plan.contract.test.ts` | MPS og lager |
| FR-8 Validere inndata | 4.1, 4.2, 4.5 | `backend/tests/api/test_validation.py`, `backend/tests/api/test_bom_edit.py`, `frontend/src/api/validation.contract.test.ts`, `frontend/src/plan/fields.test.ts`, `frontend/src/api/client.test.ts`, `frontend/src/pages/PlanPage.test.tsx` | MPS og lager, Redigeringspanel, Ikke-kjørte endringer |
| FR-9 Kjøre MRP | 2.2, 3.1, 3.2 | `backend/tests/api/test_mrp_run.py`, `backend/tests/mrp/test_properties.py` (determinisme), `frontend/src/api/mrp.contract.test.ts`, `frontend/src/mrp/useLatestRun.test.tsx`, `frontend/src/pages/ProposalsPage.test.tsx`, `frontend/src/pages/MrpPage.test.tsx` | Bestillingsforslag og meldinger, UJ-1, Tiltak 23, Innlogging |
| FR-10 BOM-eksplosjon med lavnivåkoder | 2.1, 2.2 | `backend/tests/mrp/test_fixture_scenarios.py` (A–E), `backend/tests/mrp/test_llc.py`, `backend/tests/mrp/test_plan.py`, `backend/tests/mrp/test_properties.py`, `backend/tests/mrp/test_scale.py` | – |
| FR-11 Netting, partiregel og ledetidsoffset | 2.2 | `backend/tests/mrp/test_fixture_scenarios.py` (A–E), `backend/tests/mrp/test_plan.py`, `backend/tests/mrp/test_properties.py`, `backend/tests/mrp/test_scale.py` | – |
| FR-12 Behov fra forfalte produksjonsordrer | 2.3 | `backend/tests/mrp/test_fixture_scenarios.py` (D), `backend/tests/mrp/test_plan.py`, `backend/tests/mrp/test_properties.py`, `backend/tests/api/test_mps.py` | MRP-tabell (scenario D) |
| FR-13 Ledetid lengre enn horisont (E1) | 2.4, 3.3 | `backend/tests/mrp/test_fixture_scenarios.py` (A–E), `backend/tests/mrp/test_llc.py`, `frontend/src/mrp/messages.test.ts`, `frontend/src/mrp/proposals.test.ts`, `frontend/src/pages/ProposalsPage.test.tsx` | Meldinger, scenario A og C |
| FR-14 Forfalt bestilling (E2) | 2.4, 3.3 | `backend/tests/mrp/test_fixture_scenarios.py` (A–E), `backend/tests/mrp/test_plan.py`, `frontend/src/mrp/messages.test.ts`, `frontend/src/mrp/proposals.test.ts`, `frontend/src/pages/ProposalsPage.test.tsx` | Meldinger, scenario A og C |
| FR-15 MRP-tabell per vare | 3.4, 5.3, 6.1 (ruten) | `frontend/src/mrp/mrpTable.test.ts`, `frontend/src/pages/MrpPage.test.tsx`, `frontend/src/App.test.tsx` | MRP-tabell, Endrede celler (steg 11) |
| FR-16 Bestillingsforslag og meldinger | 3.2, 3.3, 5.2 | `frontend/src/mrp/proposals.test.ts`, `frontend/src/pages/ProposalsPage.test.tsx`, `frontend/src/pages/HomePage.test.tsx` | Bestillingsforslag og meldinger, Meldinger, UJ-1, Startside og meny |
| FR-17 Markere endringer siden forrige kjøring | 5.1, 5.2, 5.3 | `backend/tests/mrp/test_compare.py` (A→B, A→C, A→E), `backend/tests/api/test_mrp_run.py`, `frontend/src/api/mrp.contract.test.ts`, `frontend/src/mrp/messages.test.ts`, `frontend/src/mrp/mrpTable.test.ts`, `frontend/src/mrp/proposals.test.ts`, `frontend/src/pages/ProposalsPage.test.tsx`, `frontend/src/pages/MrpPage.test.tsx`, `frontend/src/App.test.tsx` | Endringer siden forrige kjøring, Endrede celler, UJ-1, Tiltak 23 |
| FR-18 Justere BOM-linjer og varedata | 4.5 | `backend/tests/api/test_bom_edit.py` (scenario E), `frontend/src/bom/tree.test.ts` | Redigeringspanel, Tiltak 19 |
| FR-19 Eksportere til CSV | 7.1 | `frontend/src/mrp/csv.test.ts` (A, B etter A), `frontend/src/mrp/download.test.ts`, `frontend/src/pages/ProposalsPage.test.tsx`, `frontend/src/pages/MrpPage.test.tsx` | Eksport til CSV |

FR-2, FR-10 og FR-11 har ingen egen seksjon i testplanen. De er beregnings- og oppstartskrav som fasittestene og seed-testene dekker, og alle seksjonene bygger på dem. Story 4.6 (linja om ikke-kjørte endringer) dekker ikke en FR, men UX-DR16. Den testes i `backend/tests/api/test_pending_changes.py`, `frontend/src/mrp/PendingLine.test.tsx` og «Ikke-kjørte endringer».

## Ikke-funksjonelle krav (NFR)

| NFR | Story | Automatiske tester | Testplan og annet |
| --- | --- | --- | --- |
| NFR-1 Kjørbar lokalt | 1.1, 1.7, 6.3 | `backend/tests/test_config.py`, `backend/tests/api/test_health.py` | Oppstart i [README](../README.md). Ren maskin (SM-3) i testplanen. |
| NFR-2 Ingen hemmeligheter i repoet | 1.1, 1.7, 6.2 | `backend/tests/test_config.py`, `backend/tests/test_render_yaml.py` (ingen `.env` eller database i imaget) | [`backend/.env.example`](../backend/.env.example) uten ekte verdier. Demopassordet står i README. |
| NFR-3 Testbar beregningskjerne | 1.2, 2.5 | `backend/tests/mrp/test_core_is_pure.py`, `backend/tests/mrp/test_fixture_scenarios.py`, `backend/tests/mrp/test_scale.py` | Automatiske tester |
| NFR-4 Respons | 3.1 | Ingen test med tidskrav. | Kjøringen tar om lag 0,25 s lokalt (målt i økt (c) av testplanen i 6.1). |
| NFR-5 Stabilitet | 3.1, 4.1, 4.3 | `backend/tests/api/test_mrp_run.py`, `backend/tests/api/test_validation.py`, `backend/tests/api/test_reset.py`, `backend/tests/api/test_pending_changes.py` | Tilbakestill til testdata |
| NFR-6 Tilgjengelighet | 1.5, 7.1, 6.1 | `frontend/src/components/PageTitle.test.tsx`, `frontend/src/components/navigation.test.ts`, `frontend/src/auth/RequireAuth.test.tsx` | Tastatur og farger, og et NFR-6-steg i hver seksjon for et skjermbilde |
| NFR-7 Sporbarhet | 6.1 | Kravnummeret i testnavnene og test-id-ene | Dette dokumentet |
| NFR-8 Tilgjengelig på nett | 6.2 | `backend/tests/api/test_frontend_static.py`, `backend/tests/test_render_yaml.py`, `backend/tests/api/test_routes_require_login.py` | Nettversjon på Render. Nettadressen står i README under «Prøv på nett». |

## Suksesskriterier (SM)

| SM | Story | Hvor det er vist |
| --- | --- | --- |
| SM-1 Riktig beregning | 2.2–2.4, 6.1 | `backend/tests/mrp/test_fixture_scenarios.py` mot `testdata/testfartoy-v1/expected.json`, og `backend/tests/test_no_skip.py`, som feiler hvis en test hoppes over. Resultatet står i testplanen under «Automatiske tester». |
| SM-2 Synlig forplantning | 3.2 (planen), 6.1 (gjennomført) | [`docs/testplan.md`](testplan.md): scenario A, B, C og E, UJ-1 og UJ-2, med dato og commit for hvert steg. |
| SM-3 Kjørbar for sensor | 1.7, 6.3 | README. Prøven på en annen Windows-PC uten prosjektet (2026-12-14, 14:30) står i «Ren maskin (SM-3)» i testplanen. |
| SM-4 Sporbarhet | 6.1 | Dette dokumentet. |
| SM-C2 Tilpasning til fasiten | 2.3, 2.5, 4.5 | Scenario D i `backend/tests/mrp/test_fixture_scenarios.py`, `backend/tests/mrp/test_scale.py`, `backend/tests/mrp/test_properties.py` og «Redigeringspanel» (scenario E og SM-C2). |

## Kjente begrensninger og mulig videreutvikling

### Kjente begrensninger

Disse punktene er vurdert og godtatt. Ingen av dem kan gi feil tall i en MRP-kjøring.

- **Panelet i BOM-treet bruker verdiene det åpnet med** (funn 10 fra tiltak 19 og 20). Er treet ikke hentet på nytt etter en lagring, sammenligner panelet med gamle verdier. Det kan gi «Ingen endringer å lagre.», eller sende den gamle partiregelen når bare kvantumet endres. Skjer bare når samme vare står flere steder i treet, og hentingen etter lagringen ikke er kommet eller har feilet.
- **En vellykket lagring på `/plan` fjerner feilen fra «Prøv igjen»** for de andre tabellene, selv om de ikke er hentet på nytt (funn 11 fra tiltak 19 og 20). De gamle radene står, så ingenting vises feil.
- **Retningsteksten i meldingene har «→» som tekst** (R7 i retrospektiven av epic 5). I MRP-tabellen får skjermleseren «endret fra», mens «Forverret: 9 → 11 uker» i meldingskortene leses med pila. Steg 12 i «Tastatur og farger» ble prøvd med Windows Skjermleser 2026-12-13. Det som ble kopiert ordrett, var «Meldinger (3: 1 forverret) region, kobling, Hovedmotor (import) (MOT-210)». Linja med «Forverret: 9 → 11 uker» ble ikke kopiert, men retningen kom fram i overskriften, og Thobias godkjente steget.
- **To kjøringer i samme minutt gir samme filnavn ved CSV-eksport** (R7 i retrospektiven av epic 7). Nettleseren legger til «(1)». Innholdet er riktig.
- **`GET /api/bom` gir 500 i stedet for 422 ved en ugyldig BOM**, for eksempel en sykel. I v1 kan ingen rute lage nye BOM-linjer, så tilstanden kan ikke nås.
- **Skjemasjekken ved oppstart** finner manglende kolonner, tabeller og CHECK-navn i en gammel `rbe.db`, men ikke endrede typer eller standardverdier.
- **Endringene siden forrige kjøring beregnes ved hver lesing** av siste kjøring (AD-6). Med testfartøyet merkes det ikke, men det er det første som bør mellomlagres ved større data.
- **Kjernen sjekker ikke horisont ≤ 0.** Horisonten kan ikke redigeres i v1, og en CHECK-begrensning i databasen stopper `horizon_weeks` < 1.

### Mulig videreutvikling

- **Markering i varelista på `/mrp`** av varene som har endrede celler (Thobias sin observasjon i PR #36). I dag må planleggeren klikke seg gjennom varene eller gå via `/forslag` for å følge forplantningen. Det krever en beslutning om tastatur og skjermleser i lista.
