---
title: 'Tiltak 23 og 24 fra retrospektiven av epic 5: grensene mellom storiene, og faste spørsmål om det som ligger rundt diffen'
type: 'chore'
created: '2026-12-11'
status: 'in-progress'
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
| R6 | Bekreftelse, så til `/mrp/` med skråstrek og videresending til første vare | Bekreftelsen står |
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
- [ ] `useLatestRun.ts` med tester -- «Tiltak 23 R1: vis ikke en gammel kjøring når hentingen feiler» -- FR-9, FR-16
- [ ] `ProposalsPage.tsx` med test -- «Tiltak 23 R2: gi fjernede forslag nøytral frigivelsesuke» -- FR-16, UX-DR19
- [ ] `messages.ts`, `messages.test.ts` -- «Tiltak 23 R3: skriv nye i flertall i overskriften» -- FR-17
- [ ] `MrpPage.test.tsx`, eventuelt `RunProvider.test.tsx` -- «Tiltak 23 R4: test at cellene på /mrp følger en ny kjøring» -- FR-16
- [ ] `RunProvider.tsx` med tester -- «Tiltak 23 R6: behold bekreftelsen ved lenke til samme side og /mrp/» -- FR-9
- [ ] `_bmad/custom/bmad-code-review.toml`, `_bmad/custom/bmad-walkthrough.toml`, `CLAUDE.md` -- «Tiltak 24: gi kodegjennomgangen og walkthroughen faste spørsmål om det som ligger rundt diffen»
- [ ] `docs/testplan.md` -- steg under «Tiltak 23», i commiten for rettingene eller for seg.
- [ ] Vaktprøver: tilbakestill hver retting i R1, R2, R3 og R6 midlertidig og se at testen feiler. For R4: fjern `changes` fra svaret på kjøringen og se at de nye testene feiler. Før resultatet i Implementation Notes.

**Prosess:** spec-commit med tiltak 23 og 24 satt til `in-progress` med `sprint_status.py`. Så kodecommitene, kodegjennomgang (med de nye spørsmålene) og én commit for rettingene. Claude sletter `backend/data/rbe.db`, starter backend og frontend og gir stegene i chatten med side og plassering. Etterpå stoppes hele prosesstreet, og port 8000 og 5173 sjekkes. Claude spør før push. Thobias går gjennom PR-en med `bmad-walkthrough`. Dokumentasjonen kommer til slutt i én commit, med tiltakene satt til `done` når Thobias bekrefter det.

## Verification

**Commands:**
- `npm test`, `npm run build` og `npm run check` (i `frontend/`) -- forventet: alt består
- `uv run python -m pytest` (i `backend/`) -- forventet: uendret, alle består
- `uv run _bmad/scripts/resolve_customization.py --skill .claude/skills/bmad-code-review --project-root . --key workflow.persistent_facts`, og det samme for `bmad-walkthrough` -- forventet: de tre spørsmålene
