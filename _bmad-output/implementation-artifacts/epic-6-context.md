# Epic 6 Context: Klar for sensor

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Sensor skal kunne etterprøve appen uten å kjenne prosjektet. Den manuelle testplanen er gjennomført fra en nylig tilbakestilt app og dokumentert, sporbarheten fra krav til story og test er sjekket, appen er tilgjengelig på en HTTPS-URL, README er prøvd på en ren maskin, og skjermbilder og demovideo er oppdatert. Epicen gir ingen nye funksjonelle krav. Den er siste epic før innlevering.

## Stories

- Story 6.1: Gjennomføre testplanen og sjekke sporbarheten
- Story 6.2: Appen på nett
- Story 6.3: README for sensor, prøvd på ren maskin

## Requirements & Constraints

- **Testplanen (SM-2):** `docs/testplan.md` gjennomføres for scenario A, B, C og E og UJ-1 og UJ-2, fra en nylig tilbakestilt app. Hvert steg får resultat med dato og commit, uten avvik, eller med avvik som er rettet og testet på nytt. Tastaturgjennomgang av alle sidene og sjekk av fargebetydningen føres også (NFR-6).
- **Automatiske tester (SM-1):** alle backendtester består, også fasittestene for A–E og skalatesten, og sammendraget føres i testplanen.
- **Sporbarhet (SM-4, NFR-7):** hver FR-1–FR-19 har minst én story og én test, og hver testfil og hvert testplansteg tabellen viser til, finnes i repoet. Epic 7 (FR-19) er flettet (PR #40, retrospektiven i 014e049), så FR-19 tas med. Tabellen legges i `docs/sporbarhet.md` med lenke fra README. Setningen om at FR-15 og FR-16 bare har manuelle tester fordi frontendtester er utsatt, er utdatert: frontend har Vitest-tester for sidene.
- **På nett (NFR-8):** HTTPS uten installasjon, bygd fra `main`. Dataene nullstilles ved omstart, og første besøk kan ta opptil et minutt. Lokal kjøring er fortsatt veien for testene.
- **README (SM-3, NFR-1, NFR-2):** en person med bare uv og Node 26 LTS får appen og testene til å kjøre på under 15 minutter. Ingen kontoer, nøkler eller hemmeligheter i repoet. Demopassordet står i README.
- **Media:** skjermbilder fra ekte nettleser i full skjerm, beskåret, uten cursor og komprimert. Video tas av Thobias, under 2 minutter og helst under 10 MB, ellers lenket.

## Technical Decisions

- **Nettversjonen:** én webtjeneste på Render (gratisplan) fra `Dockerfile` i rota og `render.yaml`, utrullet automatisk fra `main`. Node 26 bygger `frontend/dist`, og et uv-image med Python 3.14 kjører `uv sync --frozen --no-dev` og `fastapi run` på porten Render oppgir. Helsesjekk på `GET /api/health`. SQLite tømmes ved omstart, og seed gir scenario A og demo/demo.
- **Statisk servering:** FastAPI serverer `frontend/dist` utenfor `/api/` med `index.html` som reserve. Ukjent rute under `/api/` gir 404 som JSON. Mangler `dist`, starter appen som før. Rutetesten godtar akkurat den statiske ruten utenfor `/api/`, og alt under `/api/` krever innlogging med de to faste unntakene. `/docs`, `/redoc` og `/openapi.json` er fortsatt av.
- **Konfigurasjon:** `RBE_HTTPS_ONLY` (standard `false`) gir cookien `rbe_session` flagget `Secure`. `RBE_SESSION_SECRET` genereres av Render og ligger bare der. Ny variabel føres i `backend/.env.example`. Ingen annen kode enn konfigurasjonen leser miljøet.
- **Docker gjelder bare Render.** Sensorflyten lokalt er uendret: `uv run python -m ...` og `npm run dev` med Vite-proxy for `/api`.
- **Kjernen (`rbe.mrp`) endres ikke** i denne epicen.
- **Konvensjoner:** `uv run python -m pytest`, `ruff check`, `ruff format --check` og `npx biome check` gir 0 feil. Tester og commits viser til FR-nummer, beregningstester til scenario.

## UX & Interaction Patterns

- Ingen skjermbilder eller flyter endres. Når tjenesten på Render har sovet, vises Renders egen venteside, og det står i README.
- Testplanstegene oppgir side og plassering på siden. Claude starter backend og frontend før Thobias tester, og stopper hele prosesstreet etterpå (port 8000 og 5173 ledige).
- **Media:** 6.2 skjermbilde av innloggingssiden på nett-URL-en. 6.3 oppdaterte skjermbilder av innlogging, startside og de fire skjermbildene, og påminnelse om demovideoen `docs/media/YYYY-MM-DD-demo-kjerneflyt.mp4`.

## Cross-Story Dependencies

- **6.1 og 6.2 går parallelt** i hver sin worktree. 6.2 rører `main.py`, `config.py`, `.env.example`, rutetesten og testplanen (egne steg på nett-URL-en), så den som flettes sist, fletter `main` inn først og løser konflikter i `docs/testplan.md`. Bare én app kan kjøre lokalt om gangen, fordi Vite sender `/api` til port 8000.
- **6.3 kommer etter 6.1 og 6.2:** README lenker til `docs/sporbarhet.md` og testplanen og beskriver nettversjonen med URL-en.
- **Åpne tiltak som tas inn i specen for 6.1:**
  - Tiltak 25 (epic 5): ta `endrede-celler.png` på nytt med boksen «Vis verdier fra forrige kjøring» på («24 ← 0»), og sett steg 3 og 4 i testplanen tilbake i samme commit. Thobias tar bildet.
  - Tiltak 26 (epic 7): testhullene i CSV-eksporten. Nedlasting etter ny kjøring på samme side (`/forslag` og `/mrp/:vare`), tidssonen låst til `Europe/Oslo` i Vitest-oppsettet uten ny avhengighet, kolonnen for VIN-920, felt med bare `\r`, `vi.spyOn` for URL-funksjonene og at knappen mangler på `/mrp/PLT-900` uten kjøring.
  - Fra retrospektiven av epic 5: rutetest for `App.tsx` med rutene for `/mrp` (R5), at `npm test` typesjekker uten `as RunChanges` (R8, sammen med tidssonen fra tiltak 26), og en gjennomgang av åpne punkter i `issues.md` og `deferred-work.md` (blant annet panelet i BOM-treet og feilen på `/plan`, som skal vurderes på nytt i 6.1).
