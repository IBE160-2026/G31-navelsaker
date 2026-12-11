---
title: Endringsforslag — Red Ball Express på nett
date: 2026-12-11
status: godkjent
scope: moderat
---

# Endringsforslag 2026-12-11: Red Ball Express på nett

## 1. Hva som utløste endringen

Thobias vil at appen skal være tilgjengelig på nett, med en egen URL. Planene sier i dag at appen bare kjøres lokalt: NFR-1 i PRD-en, AD-11 («ingen Docker, ingen produksjonsbygg») og AD-8 («ingen ruter utenfor `/api/`»), og «Drift utenfor lokal maskin» står under Utsatt i arkitekturen.

Endringen er et nytt krav fra Thobias, ikke en feil som er funnet. Ingen stories er i arbeid. Epic 1–5 er ferdige, og epic 6 er ikke startet.

Valg som ble gjort før arbeidet med forslaget:

- **Plattform:** Render, gratisplanen. Fly.io ble vurdert. Med Fly.io overlever dataene en omstart, men det gir om lag én til to timer mer arbeid, krever betalingskort og koster noen få dollar i måneden. Appen lager testdataene på nytt ved oppstart og har «Tilbakestill til testdata», så dataene trenger ikke overleve en omstart.
- **Plassering:** ny story i epic 6.
- **Ruteregel:** de statiske filene unntas i rutetesten. Alt under `/api/` krever fortsatt innlogging.
- **Demobruker på nett:** demo/demo, som lokalt. Risikoen er lagt fram (alle som finner URL-en, kan endre dataene, også mens sensor tester) og er godtatt.
- **Nummerering:** den nye storyen blir 6.2, og README-storyen blir 6.3, så README skrives etter at URL-en finnes.

## 2. Hva endringen påvirker

| Område | Påvirkning |
| --- | --- |
| Epic 1–5 | Ingen. Ferdige, og ingen kode rulles tilbake |
| Epic 6 | Ny story 6.2 «Appen på nett». README-storyen flyttes fra 6.2 til 6.3 |
| PRD | Nytt krav NFR-8. NFR-1 og SM-3 er uendret |
| Arkitektur | Nytt vedtak AD-12, tillegg i AD-8, AD-9 og AD-11, nytt diagram, ny rad i kartet og en avgjort rad under Utsatt |
| UX | Ingen |
| Kode (i 6.2) | `main.py` (statisk servering, `Secure`-cookie), `config.py` (`RBE_HTTPS_ONLY`), `.env.example`, ny `Dockerfile` og `render.yaml`, utvidet rutetest og ny test for den statiske serveringen |
| Dokumentasjon (i 6.2 og 6.3) | README («Prøv på nett»), `docs/testplan.md` (steg på nett-URL-en) |
| Drift | Render-konto, koblet til GitHub-repoet. Bare Thobias kan sette den opp |

## 3. Anbefalt vei

**Direkte justering:** én ny story i en epic som ikke er startet, og tillegg i PRD og arkitektur. Det trengs ingen tilbakerulling og ingen endring av MVP-en. Lokal kjøring er uendret, så SM-3 og testene påvirkes ikke.

- **Arbeid:** lavt til middels. Én story med 4–5 commits, og oppsettet hos Render.
- **Risiko:** lav. Hovedrisikoen er ruteregelen i AD-8. Den dekkes av den utvidede rutetesten og av en ny test for at ukjente stier under `/api/` gir 404 som JSON.
- **Tidsplan:** epic 6 får én story mer. Den bygges før README-storyen.

## 4. Endringene i detalj

Alle fem forslagene er godkjent ett og ett av Thobias 2026-12-11, og hele forslaget er godkjent samme dag.

### 4.1 PRD (`prds/prd-Red Ball Express-2026-11-24/prd.md`)

- Front matter: `updated: 2026-12-11`.
- §5, nytt punkt etter NFR-7:

  > **NFR-8 Tilgjengelig på nett:** appen kan også brukes på en offentlig URL med HTTPS, uten installasjon. Nettversjonen bygges fra `main`. Dataene nullstilles til scenario A når tjenesten starter på nytt, og første besøk etter en pause kan ta opptil et minutt. Lokal kjøring etter README (NFR-1) er fortsatt veien for testene og SM-3. *(Lagt til 2026-12-11 etter Thobias sitt ønske om en egen URL. Se endringsforslaget fra samme dato.)*

### 4.2 Arkitektur, nytt vedtak (`ARCHITECTURE-SPINE.md`)

Nytt avsnitt etter AD-11:

> ### AD-12 — Nettversjon på Render, ett opphav fra FastAPI [ADOPTED]
>
> - **Binds:** NFR-8, AD-5, AD-8, AD-9, AD-11
> - **Prevents:** en egen oppsettsvei for nett som avviker fra den lokale, og CORS eller cookie på tvers av opphav
> - **Rule:** Nettversjonen er én webtjeneste på Render (gratisplan), bygd fra `Dockerfile` i repoets rot og beskrevet i `render.yaml`, med automatisk utrulling fra `main`. Dockerfila har to steg: Node 26 bygger `frontend/dist`, og et uv-image med Python 3.14 kjører `uv sync --frozen --no-dev` og `fastapi run` på porten Render oppgir. Render sjekker helsen på `GET /api/health`.
>   - **Ett opphav:** FastAPI serverer `frontend/dist` utenfor `/api/`. Filer som finnes, serveres som de er, og alle andre stier gir `index.html`, så React Router tar over. Ukjente stier under `/api/` gir 404 som JSON, aldri `index.html`. Mangler `dist` (ny klone, testene), starter appen som før uten frontend.
>   - **Database:** SQLite på tjenestens eget filsystem, som tømmes ved omstart og når tjenesten har sovet. Da seedes scenario A på nytt (AD-5 uendret). Én instans.
>   - **Konfigurasjon:** `RBE_SESSION_SECRET` genereres av Render og ligger bare der. `RBE_HTTPS_ONLY=true` gir cookien `Secure`. Lokalt er den av, fordi Vite kjører over http.
>   - **Demobruker:** demo/demo, som lokalt (Thobias 2026-12-11). **Kjent avveining:** alle som finner URL-en, kan logge inn og endre dataene, også mens sensor tester. «Tilbakestill til testdata» og omstart retter det. Appen har ingen ekte data.
>   - Lokal kjøring etter AD-11 er uendret. Docker brukes bare av Render, og sensor trenger det ikke.

Presisering som Thobias godkjente sammen med forslaget: valget «statiske filer unntas» betyr at rutetesten har ett fast unntak for den statiske serveringen. At appen starter uten `dist`, er nødvendig uansett, for testene og for en ny klone.

### 4.3 Arkitektur, tillegg (`ARCHITECTURE-SPINE.md`)

- **Front matter:** `scope` får «, og som demo på nett (AD-12)», `updated: '2026-12-11'`, og `binds` får `NFR-8`.
- **AD-8**, nytt punkt sist under «Presisert etter retrospektiven av epic 1»:

  > **Endret 2026-12-11 (AD-12):** utenfor `/api/` finnes nå én rute, den statiske serveringen av `frontend/dist` med `index.html` som reserve. Rutetesten godtar akkurat den og ingen andre. Alt under `/api/` krever fortsatt innlogging, med de samme to unntakene, og `/docs`, `/redoc` og `/openapi.json` er fortsatt av. På nett går trafikken over HTTPS til ett opphav, så nettleseren sender `Sec-Fetch-Site`, og begrensningen i vernet mot skrivinger fra andre sider gjelder ikke der.

- **AD-9:** listen over variabler får `RBE_HTTPS_ONLY` (standard `false`, `true` gir cookien `Secure`). `.env.example` får den med.
- **AD-11**, nytt punkt:

  > **Endret 2026-12-11 (AD-12):** «ingen Docker og ingen produksjonsbygg» gjelder fortsatt sensorflyten. Nettversjonen har sin egen `Dockerfile`, som bare Render bruker.

- **Strukturfrø:** `Dockerfile` og `render.yaml` i repoets rot, og et nytt diagram under «Lokal maskin»:

  ```mermaid
  graph LR
    subgraph Render
      B2[Nettleser] -->|HTTPS| F2[FastAPI: /api + frontend/dist]
      F2 --> S2[(SQLite, tømmes ved omstart)]
    end
  ```

- **Kart fra krav til arkitektur**, ny rad: `| NFR-8 Tilgjengelig på nett | Dockerfile, render.yaml, main.py (statisk servering) | AD-8, AD-9, AD-12 |`
- **Utsatt:** raden «Drift utenfor lokal maskin, produksjonsbygg, HTTPS, flere brukere» strykes og får teksten «Avgjort 2026-12-11 i AD-12: én demotjeneste på Render. Flere brukere er fortsatt utenfor v1.» CI-raden står som den er.

### 4.4 Epics (`epics.md`)

- **Ikke-funksjonelle krav**, nytt punkt: «**NFR-8** Tilgjengelig på nett med HTTPS uten installasjon, bygd fra `main`. Dataene nullstilles ved omstart. Lokal kjøring (NFR-1) er fortsatt veien for testene. *(Lagt til 2026-12-11.)*»
- **Tilleggskrav fra arkitekturen**, nytt punkt: «**AD-12** Én webtjeneste på Render (gratisplan) fra `Dockerfile` og `render.yaml`, utrullet fra `main`. FastAPI serverer `frontend/dist` utenfor `/api/` med `index.html` som reserve. SQLite tømmes ved omstart. `RBE_HTTPS_ONLY=true` på nett. Demo/demo også på nett.»
- **Dekning av NFR**, ny setning: «NFR-8: epic 6 (story 6.2).»
- **Epic 6** (i epic-listen og i innledningen til epicen): «… README er prøvd på en ren maskin, appen er tilgjengelig på nett, og skjermbilder og demovideo er oppdatert.» **Også:** får `NFR-8, AD-12`.
- **Ny story 6.2** før README-storyen:

  > ### Story 6.2: Appen på nett
  >
  > Som sensor
  > vil jeg kunne åpne appen på en URL uten å installere noe,
  > slik at jeg kan prøve den før eller i stedet for å kjøre den lokalt.
  >
  > **Krav:** NFR-8, FR-1, FR-2, AD-8, AD-12. **Tester:** `tests/api/test_routes_require_login.py` (utvidet), `tests/api/test_frontend_static.py` (ny), egne steg i `docs/testplan.md`. **Media:** skjermbilde av innloggingssiden på nett-URL-en.
  >
  > **Akseptansekriterier:**
  >
  > **Gitt** en bygd `frontend/dist`
  > **Når** appen får `GET /`, `GET /mrp/MOT-210` og `GET /assets/<fil>`
  > **Så** gir de to første `index.html` og den siste fila, uten innlogging
  > **Og** `GET /api/finnes-ikke` gir 404 som JSON, og alle andre ruter under `/api/` krever fortsatt innlogging (AD-8)
  >
  > **Gitt** at `frontend/dist` mangler
  > **Når** appen startes og testene kjøres
  > **Så** starter den som før, og alle tester består
  >
  > **Gitt** `RBE_HTTPS_ONLY=true`
  > **Når** innloggingen lykkes
  > **Så** har `rbe_session` flagget `Secure`, og uten variabelen har den det ikke
  >
  > **Gitt** `Dockerfile` og `render.yaml` på `main`
  > **Når** Render bygger og starter tjenesten
  > **Så** svarer `/api/health` på nett-URL-en, Thobias logger inn med demo/demo, kjører MRP og tilbakestiller, og resultatet står i testplanen med URL og dato
  > **Og** README har en del «Prøv på nett» med URL-en, at dataene nullstilles, at første besøk kan ta opptil et minutt, og at alle kan endre dataene

- **README-storyen** blir **Story 6.3: README for sensor, prøvd på ren maskin**. Listen over hva README beskriver, får også «nettversjonen (6.2)».
- **Plassering av testene og dokumentene:** «README (SM-3) skrives i 1.7 og ferdigstilles i 6.3.»
- **Skjermbilder og video:** raden for 6.2 blir 6.3 (oppdaterte skjermbilder og demovideo), og en ny rad 6.2: «Innloggingsside på nett-URL-en | –».

### 4.5 Sprintstatus (`sprint-status.yaml`)

```yaml
  epic-6: backlog
  6-1-gjennomføre-testplanen-og-sjekke-sporbarheten: backlog
  6-2-appen-på-nett: backlog
  6-3-readme-for-sensor-prøvd-på-ren-maskin: backlog
  epic-6-retrospective: optional
```

### 4.6 Endres ikke

- **UX (DESIGN.md og EXPERIENCE.md):** ingen skjermbilder eller flyter endres. Når tjenesten har sovet, viser Render sin egen venteside. Det står i README.
- **Triageloggen i specen for 1.7** (funn 10 viser til «Story 6.2 (README …)»): den er historisk og står som den er. Henvisningen gjelder nå story 6.3.
- **Testplanen og README:** begge endres i story 6.2 og 6.3, ikke i dette forslaget.

## 5. Overlevering

- **Omfang:** moderat. Planleggingsdokumentene endres, og backloggen får en ny story. Det trengs ingen ny plan.
- **Claude:** fører endringene i 4.1–4.5 inn på branchen `endring/nettversjon`, én commit per dokument, og oppretter PR-en. Senere skriver Claude specen for story 6.2 og bygger den etter det vanlige løpet for en story.
- **Thobias:** fletter PR-en for endringen, lager Render-kontoen og kobler den til repoet når storyen er klar, og prøver nettversjonen etter testplanen.
- **Ferdig når:** PRD, arkitektur, epics og sprintstatus er oppdatert og flettet. Story 6.2 er ferdig når akseptansekriteriene over er oppfylt og URL-en står i README.
