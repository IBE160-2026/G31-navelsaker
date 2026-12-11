# Epic 7 Context: Ta resultatet med ut av appen

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Planleggeren kan laste ned bestillingsforslagene fra siste MRP-kjøring og MRP-tabellen for varen som vises, som CSV-filer som åpnes riktig i norsk Excel, for eksempel for å sende dem til innkjøp. Epicen er lagt til 2026-12-11 som et sidespor i egen worktree og er et bevisst unntak fra motmålet om ikke å legge til funksjoner før testplanen og README er ferdige. Den kuttes hvis story 7.1 ikke er flettet før story 6.1 starter.

## Stories

- Story 7.1: Eksport av bestillingsforslag og MRP-tabell til CSV

## Requirements & Constraints

- **Format:** semikolon som skilletegn, UTF-8 med BOM, slik at æøå og kolonnene blir riktige i Excel. Ingen ny avhengighet.
- **Innhold:** bestillingsforslagene på `/forslag` og MRP-tabellen for varen på `/mrp/:vare`, fra siste kjøring. Tallene er de samme som i visningen og stemmer med fasiten etter tilbakestilling og kjøring (scenario A: 19 forslag, tabellen for PLT-900).
- **Uten kjøring finnes ingen eksport.** Eksporten endrer ingenting og krever innlogging.
- **Ikke en innkjøpsmodul:** fila er ikke en ordre.
- **Ingen eksterne tjenester** (appen skal kjøre lokalt uten kontoer eller nøkler).
- **Tilgjengelighet:** nedlastingen nås med Tab, startes med Enter og har synlig tekst. Norsk tekst i du-form.
- **Sporbarhet:** tester og commits viser til FR-19, og beregningstester til scenarioet. Fasiten leses direkte, ikke fra en kopi.

## Technical Decisions

- **Leser lagret kjøring:** kjøringer er uforanderlige øyeblikksbilder. Siste kjøring hentes med `GET /api/mrp-runs/latest`, som også gir endringene mot forrige kjøring. Formen på svaret er låst i `testdata/mrp-run-keys.json`.
- **Ruter:** alle ruter ligger under `/api` og krever innlogging (`require_user`). En test går gjennom alle ruter og feiler hvis en ny rute mangler innlogging, så en ny rute trenger ikke nye unntak.
- **Kjernen (`rbe.mrp`) endres ikke.** Frontend regner aldri MRP eller endringer selv.
- **Hvor fila lages** (backend eller nettleser) er ikke avgjort og avgjøres i specen. Valget føres tilbake i arkitekturens kart fra krav til arkitektur.
- **Konvensjoner:** `uv run python -m pytest`, `ruff check`, `ruff format --check` og `npx biome check` gir 0 feil. Frontendtester med Vitest finnes og brukes.

## UX & Interaction Patterns

- `/forslag` viser forslagstabellen sortert på frigivelsesuke og varenummer, med kolonnene endring, vare, type («Innkjøp»/«Produksjon»), antall, frigivelse og mottak. Forfalte forslag har merkelappen «u−8 forfalt».
- `/mrp/:vare` viser seks rader (bruttobehov, åpne ordre, beregnet lager, nettobehov, planlagt mottak, planlagt frigivelse) og kolonnene «Før u1» og uke 1–16. Nuller er tomme celler på skjermen, unntatt i beregnet lager.
- Plassering og tekst på knappen avgjøres i specen. Knappen bruker en knappetype som finnes i DESIGN.md.
- **Media:** skjermbilde av den eksporterte fila åpnet i Excel, fra ekte skjerm, beskåret og komprimert.

## Cross-Story Dependencies

- Bygger på epic 3 (`/forslag`, `/mrp/:vare`, lagrede kjøringer) og epic 5 (endringene i svaret fra `latest`).
- Tiltak 23 og 24 fra retrospektiven av epic 5 er på en egen branch (PR #38) som ikke er flettet. Tiltak 23 endrer filer i `frontend/src/mrp/` og `pages/ProposalsPage.tsx`. Flett `main` inn i branchen etter PR #38, før PR-en for 7.1. Tiltak 24 (spørsmålene i `_bmad/custom/rundt-diffen.md`) brukes i gjennomgangen av 7.1 selv om fila ikke finnes i branchen ennå.
- Story 6.1 sjekker FR-19 bare hvis 7.1 er flettet før den starter.
- Testing i nettleseren: bare én app kan kjøre om gangen, fordi Vite sender `/api` til port 8000.
