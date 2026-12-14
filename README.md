# G31 — Red Ball Express

Red Ball Express er en MRP-app (materialbehovsplanlegging) for skipsbygging. Den bryter ned stykklista (BOM) for et testfartøy på fire nivåer, regner ut nettobehov uke for uke ut fra hovedplanen (MPS), lager og åpne ordre, og foreslår bestillinger med riktig ledetid. Beregningen er testet mot en håndregnet fasit.

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng). Repoet inneholder appen og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

![Bestillingsforslag og meldinger etter en ny kjøring, med endringene markert](docs/media/2026-12-14-forslag-og-meldinger.png)

## Hva appen gjør

Planleggeren logger inn og ser på startsiden når MRP sist ble kjørt, og om inndata er endret siden.

- **MPS og lager:** hovedplanen (byggenumre og leveringsuker), åpne ordre og lagerbeholdning kan endres. Alt kan tilbakestilles til testdataene.
- **BOM-tre:** testfartøyets fire nivåer. Mengde per, ledetid og partiregel kan justeres for hver vare.
- **Kjør MRP:** regner ut planen og lagrer kjøringen.
- **Bestillingsforslag og meldinger:** forslagene, og meldinger om for lang ledetid (E1) og forfalte bestillinger (E2). Siden markerer hva som er nytt, borte, forverret, forbedret eller løst siden forrige kjøring.
- **MRP-tabell:** tabellen uke for uke for hver vare. Celler som er endret siden forrige kjøring, er uthevet.
- **Eksport:** bestillingsforslagene og MRP-tabellen for en vare kan lastes ned som CSV for Excel (se [Åpne CSV i Excel](#åpne-csv-i-excel)).

Appen kan prøves på nett uten installasjon, eller kjøres lokalt med testene.

## Skjermbilder

| | |
| --- | --- |
| ![Innloggingssiden](docs/media/2026-12-14-innlogging.png) Innlogging | ![Startsiden med menylinjen](docs/media/2026-12-14-startside.png) Startside |
| ![MPS og lager](docs/media/2026-12-14-mps-og-lager.png) MPS og lager | ![BOM-treet for testfartøyet](docs/media/2026-12-14-bom-tre.png) BOM-tre |
| ![Bestillingsforslag og meldinger](docs/media/2026-12-14-forslag-og-meldinger.png) Bestillingsforslag og meldinger | ![MRP-tabellen for PLT-900 med endrede celler](docs/media/2026-12-14-mrp-tabell.png) MRP-tabell (PLT-900) |

Bestillingsforslag og MRP-tabell viser scenario B kjørt etter scenario A, så endringene er markert.

Video:
- [Demo av kjerneflyten (UJ-1): logg inn, flytt byggenr. 2 til uke 14, kjør MRP og se hva som endret seg](docs/media/2026-12-14-demo-kjerneflyt.mp4) (44 sekunder)
- [Innlogging, startside og meny](docs/media/2026-11-26-innlogging-og-meny.mp4)
- [UJ-1: framskynd byggenr. 2 og se hva som endret seg](docs/media/2026-12-10-uj1-framskynd-byggenr2.mp4)
- [UJ-2: sensor prøver appen](docs/media/2026-12-10-uj2-sensor.mp4)

## Prøv på nett

Appen ligger på **<https://redballexpress.no>**, uten installasjon. Logg inn med brukernavn `demo` og passord `demo`.

![Innloggingssiden på https://redballexpress.no](docs/media/2026-12-14-innlogging-pa-nett.png)

- **Første besøk kan ta opptil et minutt.** Tjenesten kan sovne når ingen bruker den, og startes når noen åpner siden.
- **Dataene nullstilles** til testdataene (scenario A) hver gang tjenesten starter på nytt, for eksempel ved en ny versjon. Kjøringer og endringer blir ikke tatt vare på.
- **Alle som har adressen, kan logge inn og endre dataene**, også mens du prøver appen. Ser noe rart ut, trykker du «Tilbakestill til testdata …» nederst på **MPS og lager**.
- Nettversjonen bygges fra `main` (`Dockerfile` og `render.yaml`). Testene og [testplanen](docs/testplan.md) kjøres lokalt, som beskrevet under.

## Forutsetninger

| Verktøy | Utviklet med | Merknad |
| --- | --- | --- |
| [Git](https://git-scm.com/downloads) | 2.55 | For å klone repoet |
| [uv](https://docs.astral.sh/uv/getting-started/installation/) | 0.12.15 | Henter selv Python 3.14 første gang |
| [Node.js 26 LTS](https://nodejs.org/en/download) | 26.7.0 (npm 11.19) | npm følger med |

Versjonene er fra maskinen appen er utviklet på. Prøven på en ren maskin står i [testplanen](docs/testplan.md#ren-maskin-sm-3), med versjonene som ble brukt der.

Pakkene er låst i `backend/uv.lock` og `frontend/package-lock.json`, blant annet FastAPI 0.165, SQLAlchemy 2.1, React 19.3, Vite 8.3 og TypeScript 7.0. uv og npm henter de samme versjonene på alle maskiner.

Det trengs ingen kontoer, nøkler, Docker eller eksterne tjenester. Stien til repoet kan godt ha mellomrom.

## Oppstart

Klon repoet og gå inn i mappa. På Windows bør mappa du kloner i, ha en kort sti (se [Feilsøking](#feilsøking)).

```sh
git clone https://github.com/IBE160-2026/G31-navelsaker.git
cd G31-navelsaker
```

**Terminal 1 — backend** (port 8000):

```sh
cd backend
uv run python -m fastapi dev src/rbe/main.py
```

Første gang laster uv ned Python og pakkene, så det kan ta et minutt. Første start oppretter databasen `backend/data/rbe.db` og legger inn testfartøyet og demobrukeren. Advarselen om tilfeldig sesjonsnøkkel i loggen er forventet. La terminalen stå åpen.

**Terminal 2 — frontend** (port 5173), fra repoets rotmappe:

I PowerShell på Windows: skriv `npm.cmd` i stedet for `npm` (for eksempel `npm.cmd install`). Ellers stopper Windows kommandoen med «running scripts is disabled on this system» (se [Feilsøking](#feilsøking)).

```sh
cd frontend
npm install
npm run dev
```

Åpne <http://localhost:5173> i nettleseren.

## Innlogging

| Brukernavn | Passord |
| --- | --- |
| `demo` | `demo` |

Dette er det kjente demopassordet og ingen hemmelighet. Brukernavn og passord kan endres med miljøvariablene `RBE_DEMO_USERNAME` og `RBE_DEMO_PASSWORD`. [backend/.env.example](backend/.env.example) lister alle variablene, og alle er valgfrie. Kopier den til `backend/.env` for å sette variablene. Sett `RBE_SESSION_SECRET` hvis du ikke vil bli logget ut hver gang backend starter på nytt, også når `fastapi dev` laster koden på nytt. Endrer du `RBE_DEMO_USERNAME`, lages en ny bruker, og den gamle står igjen til databasefila slettes.

## Prøv appen

Slik prøver du brukerreisen UJ-2 fra [PRD-en](_bmad-output/planning-artifacts/prds/prd-Red%20Ball%20Express-2026-11-24/prd.md) (scenario C og D i fasiten). Start med en ny databasefil eller rett etter «Tilbakestill til testdata …».

1. Logg inn med demobrukeren og velg **BOM-tre** i menyen. Treet viser testfartøyets fire nivåer.
2. Velg **Bestillingsforslag og meldinger** og trykk «Kjør MRP» øverst på siden. **Gjør dette før du endrer noe.** Endringene markeres mot forrige kjøring. Uten denne kjøringen blir ingenting markert som «ny» i steg 4.
3. Velg **MPS og lager**. Trykk «Endre» på GIR-220 i tabellen «Lagerbeholdning», skriv 0 og trykk Enter.
4. Trykk «Kjør MRP» øverst på siden, og velg **Bestillingsforslag og meldinger**. Meldingen om forfalt bestilling for GIR-220 står øverst, og både den og forslaget for GIR-220 er merket «ny».
5. På **MPS og lager**: trykk «Endre» på GIR-220, skriv -1 og trykk Enter. Under feltet står «Lagerbeholdningen kan ikke være negativ.», og ingenting lagres. Trykk Esc.
6. Trykk «Endre» på byggenr. 1 i «Hovedplan (MPS)», skriv 4 i leveringsuke, trykk Enter og «Kjør MRP». Flere produksjonsordrer meldes som forfalt, uten at appen krasjer.
7. Trykk «Tilbakestill til testdata …» nederst på **MPS og lager**. Alt er tilbake til utgangspunktet.

Alle stegene som prøves for hånd, står i [den manuelle testplanen](docs/testplan.md).

## Åpne CSV i Excel

«Last ned som CSV» på **Bestillingsforslag og meldinger** og **MRP-tabell** gir en fil med semikolon som skilletegn og UTF-8 med BOM, slik Excel med norske innstillinger venter.

- **Norske innstillinger:** dobbeltklikk på fila. Hver verdi står i sin egen kolonne.
- **Engelske innstillinger:** et dobbeltklikk legger hele raden i kolonne A, fordi Excel da venter komma. Åpne fila slik i stedet:
  1. Åpne en tom arbeidsbok i Excel.
  2. Velg **Data → From Text/CSV** (norsk: **Data → Fra tekst/CSV**) og velg fila.
  3. Sett **File Origin** (Filopprinnelse) til **65001: Unicode (UTF-8)**, så æ, ø og å blir riktige.
  4. Sett **Delimiter** (Skilletegn) til **Semicolon** (Semikolon).
  5. Trykk **Load** (Last inn).

## Tester og kvalitetssjekk

Backend, i `backend/`:

```sh
uv run python -m pytest
uv run python -m ruff check
uv run python -m ruff format --check
```

På en maskin uten sperren som er beskrevet under [Feilsøking](#feilsøking), gir `uv run pytest` det samme.

Frontend, i `frontend/` (etter `npm install`). I PowerShell på Windows: `npm.cmd` og `npx.cmd`, som i Oppstart.

```sh
npm run test
npx biome check
npm run build
```

`npm run test` typesjekker med `tsc -b` før Vitest kjører, så en typefeil i en test stopper testkjøringen. Tidssonen i testene er låst til `Europe/Oslo` i `vite.config.ts`.

Beregningstestene og testene for fasitparseren og seed leser den håndregnede fasiten i [testdata/testfartoy-v1/](testdata/testfartoy-v1/README.md) direkte.

Stegene som prøves for hånd i nettleseren, står i [den manuelle testplanen](docs/testplan.md). [Sporbarheten](docs/sporbarhet.md) viser hvilke tester og testplansteg som dekker hvert krav (FR-1–FR-19).

## Feilsøking

- **«Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.»** ved innlogging betyr at frontend ikke når backend på port 8000. Se i terminal 1:
  - Står det ingen server der, er backend ikke startet. Start den og prøv igjen.
  - Har backend stoppet med en feilmelding, for eksempel «Fant ikke fasitfila», «har et eldre skjema» eller «os error 5», må feilen rettes først (se punktene under).
  - Kjører backend fra en annen mappe, for eksempel en eldre klone, svarer den i stedet for denne. Stopp den og start backend fra denne mappa.
- **«Forespørselen kom fra en annen side.» (403)** ved innlogging, utlogging eller «Kjør MRP» betyr at kallet ikke kom fra appens egen side. Backend avviser skrivende kall fra andre sider, også fra en annen port på `localhost` (AD-8). Åpne appen på adressen `npm run dev` skriver (vanligvis http://localhost:5173), så kallene til `/api` går gjennom Vite-proxyen. `vite preview` på en annen port, som kaller port 8000 direkte, vil bli avvist.
- **http://localhost:8000 viser en eldre versjon av appen:** etter `npm run build` serverer backend også det bygde frontend fra `frontend/dist` på port 8000, slik nettversjonen gjør. Det er bygget fra da kommandoen ble kjørt, ikke koden du endrer. Bruk adressen `npm run dev` skriver (vanligvis http://localhost:5173), eller slett `frontend/dist`.
- **Port 5173 er opptatt:** Vite velger da en annen port og skriver adressen i terminalen. Bruk den adressen. Backend må likevel kjøre på port 8000, fordi frontend sender `/api` dit.
- **«running scripts is disabled on this system» fra `npm` i PowerShell:** Windows har kjørepolicyen `Restricted` som standard, og PowerShell velger da skriptet `npm.ps1`. Kjør denne kommandoen én gang, så virker `npm` i alle nye PowerShell-vinduer:

  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
  ```

  Vil du ikke endre policyen, skriver du `npm.cmd` i stedet for `npm`, for eksempel `npm.cmd install` og `npm.cmd run dev`.
- **Port 8000 er opptatt:** stopp prosessen som bruker porten, fordi frontend alltid sender `/api` til port 8000.
- **Tilbake til testdataene:** trykk «Tilbakestill til testdata …» nederst på «MPS og lager». Alle inndata settes tilbake til testfartøyet, og kjøringene slettes. Brukerne beholdes.
- **Ny databasefil:** trengs bare etter en oppdatering som endrer tabellene (punktet under), eller for å fjerne en gammel demobruker etter at `RBE_DEMO_USERNAME` er endret. Stopp backend, slett `backend/data/rbe.db` (eller fila `RBE_DATABASE_URL` peker på) og start backend igjen. Testfartøyet og demobrukeren legges da inn på nytt.
- **«Databasefila … har et eldre skjema»** ved oppstart betyr at fila er laget av en eldre versjon og mangler kolonner eller regler som tabellene har nå, for eksempel telleren for ikke-kjørte endringer fra story 4.6 eller CHECK-begrensningene fra 4.1. Meldingen sier hva som mangler. Slett fila som i punktet over. Backend lager ikke om tabeller som finnes, og sletter aldri fila selv. Lagrede endringer og kjøringer forsvinner.
- **«Filename too long» fra git, eller `ModuleNotFoundError` i testene, på Windows:** stien til repoet er for lang for grensen på 260 tegn i Windows. Klon på nytt i en kort mappe utenfor OneDrive, for eksempel `C:\dev`.
- **«os error 5» (tilgang nektet) på Windows:** noen maskiner nekter å kjøre de kjørbare filene uv lager (`Failed to spawn … os error 5`). Kommandoene over bruker `python -m …`, så de virker selv om `pytest.exe` og `fastapi.exe` er sperret. Gjelder sperren også selve Python i `backend/.venv`, lag `.venv` med Pythons egen `venv` før `uv sync`. I PowerShell, i `backend/`:

  ```powershell
  Remove-Item -Recurse -Force .venv -ErrorAction SilentlyContinue
  & (uv python find --no-project 3.14) -m venv .venv
  uv sync
  ```

  Kjør deretter kommandoene over som vanlig.

## Mappestruktur

```text
backend/              FastAPI-backend (Python 3.14, uv)
  src/rbe/mrp/        MRP-kjernen, uten database og web (AD-1)
  src/rbe/api/        API-rutene under /api
  src/rbe/db/         SQLite-tabeller og seed fra testdataene
  tests/              pytest, også fasittestene og skalatesten
  data/               rbe.db, lages ved første start (ikke i git)
frontend/             React og TypeScript med Vite
  src/pages/          de fire skjermbildene, innlogging og startside
testdata/
  testfartoy-v1/      testfartøyet og den håndregnede fasiten (scenario A–E)
  *.json              kontrakter mellom backend og frontend
docs/                 testplan, sporbarhet, AI-logg, refleksjonsnotater og media
_bmad-output/         planleggingen: brief, PRD, arkitektur, UX, epics og specer
.logs/                sesjonslogger fra arbeidet med KI
_bmad/                BMAD-oppsettet, med prosjektets overstyringer i _bmad/custom/
.claude/skills/       skills for Claude Code, blant annet sesjonslogg og gjennomgang
Dockerfile, render.yaml   nettversjonen på Render
```

## Avgrensning av v1

v1 dekker ett testfartøy med én demobruker. Dette er bevisst utenfor (PRD [§6](_bmad-output/planning-artifacts/prds/prd-Red%20Ball%20Express-2026-11-24/prd.md#6-ikke-mål) og [§7.2](_bmad-output/planning-artifacts/prds/prd-Red%20Ball%20Express-2026-11-24/prd.md#72-ute-av-v1)):

- Ingen redigering av BOM-strukturen. Varer og BOM-linjer kan ikke legges til eller fjernes, men mengde per, ledetid og partiregel kan justeres.
- Ingen alternativregler i BOM-en og ingen sikkerhetslager for importkomponenter (trinn 2).
- Ingen meldinger om å framskynde, utsette eller kansellere åpne ordre. MRP flytter aldri en ordre selv.
- Ingen prognoser, kapasitetsplanlegging, pegging, leverandørvalg eller innkjøpsmodul. Eksporten er en fil, ikke en ordre.
- Ingen flere brukere eller roller.
- Ingen KI i appen. KI er brukt i utviklingen, dokumentert i AI-loggen.

Kjente begrensninger som er vurdert og godtatt, og mulig videreutvikling, står i [sporbarheten](docs/sporbarhet.md#kjente-begrensninger-og-mulig-videreutvikling).

## Dokumentasjon

- [Product brief](_bmad-output/planning-artifacts/briefs/brief-Red%20Ball%20Express-2026-09-16/brief.md)
- [PRD](_bmad-output/planning-artifacts/prds/prd-Red%20Ball%20Express-2026-11-24/prd.md) (krav FR-n, NFR-n og SM-n)
- [Arkitektur](_bmad-output/planning-artifacts/architecture/architecture-Red%20Ball%20Express-2026-11-24/ARCHITECTURE-SPINE.md)
- UX: [DESIGN.md](_bmad-output/planning-artifacts/ux-designs/ux-Red%20Ball%20Express-2026-11-24/DESIGN.md) og [EXPERIENCE.md](_bmad-output/planning-artifacts/ux-designs/ux-Red%20Ball%20Express-2026-11-24/EXPERIENCE.md)
- [Epics og stories](_bmad-output/planning-artifacts/epics.md) og [sprintstatus](_bmad-output/implementation-artifacts/sprint-status.yaml)
- [Testfartøy med håndregnet MRP-fasit](testdata/testfartoy-v1/README.md)
- [Manuell testplan](docs/testplan.md)
- [Sporbarhet](docs/sporbarhet.md) fra krav til story og test, med kjente begrensninger
- [AI-logg](docs/ai-log.md) over KI-prompter og endringer
- [Refleksjonsnotater](docs/refleksjonsnotater.md) om erfaringene med KI, skrevet av Thobias
- [Sesjonslogger](.logs/thobias-navelsaker/) fra hver arbeidsøkt

## Medlemmer

- Thobias Navelsaker

## Bildekreditering

Havbildet på startsiden er tatt av [Oleksii Topolianskyi](https://unsplash.com/photos/body-of-water-during-daytime-px368LdsbpQ) og brukes under [Unsplash-lisensen](https://unsplash.com/license).
