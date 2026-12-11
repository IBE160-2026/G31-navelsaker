---
title: 'Tiltak 23 og 24 fra retrospektiven av epic 5: grensene mellom storiene, og faste spørsmål om det som ligger rundt diffen'
type: 'chore'
created: '2026-12-11'
status: 'in-review'
baseline_commit: '59a3e76d8e1e7ff240507e92ad628fde6e5a9052'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/_bmad-output/implementation-artifacts/epic-5-retro-2026-12-10.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-5-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Storiene i epic 5 ble gjennomgått hver for seg, og fem funn ligger på grensene mellom dem (R1–R4 og R6 i retrospektiven). Det Thobias fant i epicen, lå rundt diffen, og ingen gjennomgang spurte etter det (P1). Dette er tiltak 23 og 24, `epic-5-retro-item-23-…` og `epic-5-retro-item-24-…` i sprintstatus.

**Approach:** Små rettinger i frontend der funnene sitter, uten ny funksjonalitet og uten endring i backend. Tiltak 24 legges inn som `persistent_facts` i overstyringer for `bmad-code-review` og `bmad-walkthrough` (Thobias, 2026-12-11), og prøves første gang på denne PR-en.

## Vedtak

Alle fire er Thobias sitt svar på S1–S4 (2026-12-11, «A på alle fire»).

- **Vedtak 1 (R1):** `reload` i `useLatestRun` setter kjøringen til `undefined` når hentingen feiler, også ved «Prøv igjen» og etter tilbakestilling. Siden viser da bare feillinja med «Prøv igjen». Mens hentingen pågår, står forrige kjøring som før.
- **Vedtak 2 (R2):** på en rad med «borte» står «u−8 forfalt» som tekst uten merkelapp, dempet og gjennomstreket som resten av raden.
- **Vedtak 3 (R3):** bare «ny» bøyes etter antallet («1 ny», «2 nye»). De andre ordene står som merkelappene på kortene.
- **Vedtak 4 (tiltak 24):** kodegjennomgangen fører svarene på de tre spørsmålene i triageloggen i specen, under overskriften «Rundt diffen», med funn som egne rader. Walkthroughen stiller dem i teststeget og i oppsummeringen.

## Boundaries & Constraints

**Always:**
- **R6:** bekreftelsen og feillinja fjernes bare når stien endres. Stien sammenlignes uten skråstrek til slutt, så `/mrp/` og `/mrp` er like. Unntaket for videresendingen fra `/mrp` til første vare gjelder fortsatt.
- **R4:** testene bruker ekte svar fra `withChanges` (`testdata/mrp-run-changes-examples.json`), med et par der de markerte cellene er ulike før og etter kjøringen.
- **Tiltak 24:** de tre spørsmålene står likt i begge filene:
  1. Kan testdata og eksempelfiler som endres eller brukes, lages på nytt fra repoet, med en generator eller et skript som er sjekket inn?
  2. Stemmer README, PRD-en (brukerreisene UJ-n og FR-tekstene), testplanen og UX-dokumentene fortsatt med det som er levert?
  3. Er instruksene til Thobias (nettlesersteg, manus til video og skjermbilder) til å følge, med side, plassering på siden og hva som skal skje?
  CLAUDE.md får én linje under «Commits» eller en ny kort seksjon som viser til filene.

**Never:**
- Ingen endring i `backend/`, i `testdata/` eller i avhengighetene. Ingen endring av R5, R7–R12 (de er utsatt eller godtatt i retrospektiven). Ingen endring i `.claude/skills/` (filene der blir overskrevet ved oppdatering).

## I/O & Edge-Case Matrix

| Tiltak | Situasjon | Forventet |
|---|---|---|
| R1 | `/forslag` med B etter A, så til `/mrp`, der `latest` feiler | Bare feillinja med «Prøv igjen». Ingen tabell, ingen «Siste kjøring: …», ingen markerte celler |
| R1 | Det samme, og «Prøv igjen» lykkes | Kjøringen fra svaret vises |
| R1 | Tilbakestilling på `/plan`, og hentingen etterpå feiler | Ingen kjøring fra før tilbakestillingen vises |
| R1 | Sidebytte der `latest` lykkes | Som før: forrige kjøring står til svaret kommer |
| R2 | B etter A på `/forslag`, raden for MOT-210 med «borte» | Frigivelsesuka uten `tag--danger`. Rader som ikke er «borte» og er forfalt, har fortsatt rød merkelapp |
| R3 | 1 ny melding | «1 ny» |
| R3 | 2 nye meldinger | «2 nye» |
| R4 | `/mrp/<vare>` med ett par, så «Kjør MRP» som svarer med et par der andre celler for varen er endret | De markerte cellene er de fra det nye paret, og ingen fra det gamle står igjen |
| R4 | «Kjør MRP» på `/forslag`, til `/mrp/<vare>` før svaret, så svaret kommer | Cellene for varen er markert fra den nye kjøringen, og «MRP er kjørt kl. …» står |
| R6 | Bekreftelse på `/forslag`, så klikk på menylenken «Bestillingsforslag» | Bekreftelsen står |
| R6 | «Kjør MRP» på `/mrp/` med skråstrek, og videresending til første vare | Bekreftelsen står (ordlyden rettet etter funn 9, Thobias 2026-12-11) |
| R6 | Bekreftelse, så til en annen side eller en annen vare på `/mrp` | Bekreftelsen fjernes (som før) |
| 24 | `resolve_customization.py --key workflow.persistent_facts` for hver skill | Viser de tre spørsmålene |

</frozen-after-approval>

## Code Map

- `frontend/src/mrp/useLatestRun.ts:29-42` -- `reload` og feilgrenen (R1).
- `frontend/src/mrp/RunPanel.tsx:113-135` -- feillinja og `RunContent` (R1).
- `frontend/src/pages/ProposalsPage.tsx:141-148` -- frigivelsesuka (R2).
- `frontend/src/mrp/messages.ts:223-247`, `messages.test.ts:231` -- `SUMMARY` og `messagesHeading` (R3).
- `frontend/src/pages/MrpPage.test.tsx:749-790`, `mrp/RunProvider.test.tsx`, `pages/ProposalsPage.test.tsx:932` -- testene og mønsteret (R4).
- `frontend/src/mrp/RunProvider.tsx:51-61` -- `clear` ved ny adresse (R6).
- `.claude/skills/bmad-code-review/customize.toml`, `.claude/skills/bmad-walkthrough/customize.toml` -- formen på overstyringene, som legges i `_bmad/custom/bmad-code-review.toml` og `_bmad/custom/bmad-walkthrough.toml` (24).
- `docs/testplan.md` -- nye steg under «Tiltak 23».

## Tasks & Acceptance

**Execution (én commit per linje):**
- [x] `useLatestRun.ts` med tester -- «Tiltak 23 R1: vis ikke en gammel kjøring når hentingen feiler» -- FR-9, FR-16
- [x] `ProposalsPage.tsx` med test -- «Tiltak 23 R2: gi fjernede forslag nøytral frigivelsesuke» -- FR-16, UX-DR19
- [x] `messages.ts`, `messages.test.ts` -- «Tiltak 23 R3: skriv nye i flertall i overskriften» -- FR-17
- [x] `MrpPage.test.tsx`, eventuelt `RunProvider.test.tsx` -- «Tiltak 23 R4: test at cellene på /mrp følger en ny kjøring» -- FR-16
- [x] `RunProvider.tsx` med tester -- «Tiltak 23 R6: behold bekreftelsen ved lenke til samme side og /mrp/» -- FR-9
- [x] `_bmad/custom/bmad-code-review.toml`, `_bmad/custom/bmad-walkthrough.toml`, `CLAUDE.md` -- «Tiltak 24: gi kodegjennomgangen og walkthroughen faste spørsmål om det som ligger rundt diffen»
- [x] `docs/testplan.md` -- steg under «Tiltak 23», i commiten for rettingene eller for seg.
- [x] Vaktprøver: tilbakestill hver retting i R1, R2, R3 og R6 midlertidig og se at testen feiler. For R4: fjern `changes` fra svaret på kjøringen og se at de nye testene feiler. Før resultatet i Implementation Notes.

**Prosess:** spec-commit med tiltak 23 og 24 satt til `in-progress` med `sprint_status.py`. Så kodecommitene, kodegjennomgang (med de nye spørsmålene) og én commit for rettingene. Claude sletter `backend/data/rbe.db`, starter backend og frontend og gir stegene i chatten med side og plassering. Etterpå stoppes hele prosesstreet, og port 8000 og 5173 sjekkes. Claude spør før push. Thobias går gjennom PR-en med `bmad-walkthrough`. Dokumentasjonen kommer til slutt i én commit, med tiltakene satt til `done` når Thobias bekrefter det.

## Implementation Notes

- Commits: spec `4a66a0a`, R1 `35844b9`, R2 `e274b57`, R3 `e934abe`, R4 `46d5e48`, R6 `271f212`, tiltak 24 `758cf3f`, og retting `8b8e426`. Flettehashen for PR #37 (`59a3e76`) ble med fra `main`.
- Frontend: 359 tester består (353 før). `npm run build` og `npm run check` er rene. Backend er uendret, og 1037 tester består.
- **Avvik og presiseringer:**
  - **R1 snur en rad i specen for tiltak 15** (epic 3, raden «`latest` gir 200 uten kjøring etter en gyldig kjøring»), der den viste kjøringen sto uendret. Testen i `useLatestRun.test.tsx` som låste det, er snudd. Thobias avgjorde det 2026-12-11 etter et nytt spørsmål («Vedtak 1 gjelder»). Merknaden står i specen for tiltak 15.
  - **Raden for R6 i matrisen** var tvetydig og er rettet etter funn 9. Første utgave av R6-testen fulgte den bokstavelige ordlyden og feilet, fordi en navigering fra `/mrp/PLT-900` til `/mrp/` er en ny sti, som etter vedtak 1 fjerner bekreftelsen. Testen ble skrevet om, ikke koden.
  - **Vaktprøven for R4** tok bort `showRun` i `RunProvider` i stedet for å fjerne `changes` fra svaret, fordi det prøver koden og ikke stubben.
  - **Tiltak 24:** spørsmålene ble flyttet fra de to TOML-filene til `_bmad/custom/rundt-diffen.md` (funn 2), så de står ett sted.
  - **Steg 4 i testplanen** krevde en overgang med flere nye meldinger. A→D ble kjørt i kjernen før steget ble skrevet (7 nye og 2 forverret, 10 meldinger i D).
- **Vaktprøver** (2026-12-11, midlertidig mutert og tilbakestilt):

  | Tiltak | Mutasjon | Resultat |
  |---|---|---|
  | R1 | `setRun(undefined)` fjernet | 3 tester feiler |
  | R2 | `ReleaseWeek` tatt bort (rød pille også på «borte») | 1 test feiler |
  | R3 | alltid «ny» | 1 test feiler |
  | R4 | `showRun(run)` i `RunProvider` tatt bort | begge R4-testene feiler |
  | R6 | `RunProvider` fra før R6 | begge R6-testene feiler |
  | R6 | bare `withoutTrailingSlash` tatt bort, før funn 1 | testen for `/mrp/` feilet 2 av 5 ganger (Verification Gap) |
  | R6 | det samme etter funn 1 | 6 av 6 feiler |

- **Manuell testing (2026-12-11):** `rbe.db` slettet, backend startet med uvicorn og fast `RBE_SESSION_SECRET` og frontend med Vite av Claude. Thobias gjennomførte de 6 stegene under «Tiltak 23», og alle var OK. Backend ble stoppet før steg 5 og startet igjen før steg 6. Etterpå ble begge prosesstrærne stoppet med `taskkill /T`, og port 8000 og 5173 var ledige.
- **Thobias sin gjennomgang (PR #38):** han godkjente i `bmad-walkthrough` uten rettinger, og sa at instruksene var greie. Observasjonen står ordrett i PR-en. I første utkast sto det at walkthroughen fant tingene. Claude pekte på at det var kodegjennomgangen, og Thobias endret teksten selv.

## Verification

**Commands:**
- `npm test`, `npm run build` og `npm run check` (i `frontend/`) -- forventet: alt består
- `uv run python -m pytest` (i `backend/`) -- forventet: uendret, alle består
- `uv run _bmad/scripts/resolve_customization.py --skill .claude/skills/bmad-code-review --project-root . --key workflow.persistent_facts`, og det samme for `bmad-walkthrough` -- forventet: de tre spørsmålene

## Review Triage Log

Gjennomgang 2026-12-11 (blind-hunter, edge-case-hunter, verification-gap, acceptance-auditor), løkke 0, diff `4a66a0a..271f212` og `758cf3f`. Lag: BH, EC, VG, AA og «rundt» (svarene under «Rundt diffen»).

| # | Lag | Funn | Vurdering | Rute |
|---|-----|------|-----------|------|
| 1 | VG | R6-testen for `/mrp/` fanger ikke sikkert at `withoutTrailingSlash` fjernes: med mutasjonen besto den 3 av 5 ganger, fordi `clear()` og bekreftelsen kappløper rundt `<Navigate>` | medium: vaktprøven for halve R6 kan bestå ved et tilfelle. Rettingen er å gjøre tidsrekkefølgen fast med `deferred()` og `act`, som testene for tiltak 16 | rettet i `8b8e426` |
| 2 | AA, BH, EC | De tre spørsmålene står ulikt i de to TOML-filene. Walkthroughen viser til «step 4» og «step 5», som også er navn på aktiveringsstegene i SKILL.md. Det står ikke hvor svarene går uten spec, eller at de skal gis også når gjennomgangen er ren | medium: kravet «står likt i begge filene» er brutt, og kopiene vil gli fra hverandre. Rettingen er én felles fil som begge viser til med `file:`, steg med filnavn, og svar i chatten uten spec | rettet i `8b8e426` |
| 3 | AA, BH | R4-testene kan ikke vise at ingen celler fra det gamle paret står igjen: A-C er en delmengde av C-B for GIR-220, og test 2 sjekker bare antallet | low: rettingen er direkte. Test 1 bruker C-B før og B-A etter (19 → 8), og test 2 får en sjekk av verktøytipset på én celle | rettet i `8b8e426` |
| 4 | AA | R1-testen bruker A uten endringer, så den viser ikke at markeringene forsvinner | low: rettingen er direkte, med B etter A | rettet i `8b8e426` |
| 5 | EC | `withoutTrailingSlash("//")` gir tom streng | low: rettingen er direkte (`… \|\| "/"`) og enklere enn sjekken av lengden | rettet i `8b8e426` |
| 6 | BH | Kommentaren om bøying forklarer ikke «løst», som står utenfor `SUMMARY` | low: én setning i kommentaren | rettet i `8b8e426` |
| 7 | rundt, AA | Ingen steg under «Tiltak 23» i testplanen (spørsmål 3) | planlagt i oppgavelista, kommer i rettingscommiten | rettet i `8b8e426` |
| 8 | rundt | DESIGN.md (`removed-row`) sier ikke at «forfalt» står uten rød merkelapp på en rad som er borte (spørsmål 2) | low: én setning, som vedtakene i 5.3 ble ført i DESIGN.md | rettet i `8b8e426` |
| 9 | AA | Raden for R6 i matrisen, «Bekreftelse, så til `/mrp/` … videresending», kan leses som en navigering fra en annen side, som etter vedtak 1 fjerner bekreftelsen. Koden og testen gjelder videresendingen når kjøringen startes på `/mrp/` | rettingen er ordlyden i specen | Thobias valgte å rette ordlyden (alternativ 1), i dokumentasjonscommiten |

### Rundt diffen

1. **Kan testdataene lages på nytt fra repoet?** Ja. Diffen endrer ingen testdata. R4 bruker `testdata/mrp-run-changes-examples.json` gjennom `withChanges`. Fila skrives av `backend/tests/mrp/write_change_examples.py`, og `test_compare.py` holder den lik generatoren.
2. **Stemmer README, PRD, testplan og UX-dokumentene?** README og PRD-en omtaler ikke det som er endret. EXPERIENCE.md (linje 128, «Serverfeil eller ingen kontakt») stemmer med R1, og linje 125 gjelder en kjøring som feiler, som ikke er endret. Testplanen har ingen tekst med «2 ny». DESIGN.md mangler vedtak 2 (funn 8).
3. **Er instruksene til Thobias til å følge?** Stegene under «Tiltak 23» finnes ikke ennå (funn 7). De skrives med side, plassering og forventet resultat, og gis i chatten.

### Avvist

- 401 tømmer også kjøringen (EC, BH): low. `onUnauthorized` kalles før kallet kaster, så brukeren logges ut og sendes til innloggingen. En kjøring fra en økt som er logget ut, trenger ikke stå. Kommentaren stemmer fortsatt, fordi `error` aldri er satt uten at `run` er `undefined`.
- Søkestreng og `#` fjerner ikke lenger bekreftelsen (EC, BH): false. Ingen side velger innhold med søkestreng eller `#`. Med `location.key` fjernet før en lenke til et anker bekreftelsen.
- Menylenken «MRP-tabell» fra `/mrp/<vare>` fjerner bekreftelsen (BH): dette er R5, som retrospektiven la til 6.1. Specen sier at R5 ikke endres her.
- «2 løst» bøyes ikke (BH): avgjort i vedtak 3.
- «forfalt» står fortsatt som tekst på en rad som er borte (BH): avgjort i vedtak 2. Skjermleseren får «borte» i første kolonne.
- R2-testen finner cellen etter plassering (BH): low. Testene for forfalte rader gjør det samme (`cells(row)[4]`).
- CLAUDE.md sier ikke hva walkthroughen gjør med svarene, eller hvilken commit rettingene havner i (BH): low. Faktaene for walkthroughen sier det, og commit-mønsteret i CLAUDE.md gjelder allerede.
- Ingen test for tilbakestilling på `/plan` med feilet henting (AA): low. Tilbakestillingen kaller den samme `latest.reload` (`PlanPage.tsx:195`), og hooktesten dekker feilgrenen.
- Vaktprøvene er ikke ført (AA, VG): false. De er kjørt for hver commit og føres i Implementation Notes i dokumentasjonscommiten, som i tiltak 19 og 20.
- «lag «rundt»» er ikke vedtatt (AA): low. Vedtak 4 sier at funnene blir egne rader, og triagetabellen har kolonnen Lag, så raden trenger en verdi.
