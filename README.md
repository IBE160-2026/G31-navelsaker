# G31 — Red Ball Express

Red Ball Express er en MRP-app (materialbehovsplanlegging) for skipsbygging. Målet er at den skal bryte ned stykklista (BOM) for et testfartøy på flere nivåer, regne ut nettobehov uke for uke ut fra hovedplanen (MPS), lager og åpne ordre, og foreslå bestillinger med riktig ledetid. Beregningen skal testes mot en håndregnet fasit.

Gruppeprosjekt i **IBE160 Programmering med KI** ved Høgskolen i Molde, høsten 2026 (15 studiepoeng). Repoet inneholder appen og dokumentasjon av utvikling, testing og kvalitetssikring med KI.

![Startsiden etter innlogging](docs/media/2026-11-26-startside.png)

Video: [innlogging, startside og meny](docs/media/2026-11-26-innlogging-og-meny.mp4) og [UJ-1: framskynd byggenr. 2 og se hva som endret seg](docs/media/2026-12-10-uj1-framskynd-byggenr2.mp4).

## Status

Dette virker nå, etter epic 1–5 og story 7.1: innlogging og utlogging, menylinjen og startsiden med tidspunktet for siste MRP-kjøring. Startsiden har også en linje når inndata er endret etter kjøringen. Under **MPS og lager** kan MPS-linjer, åpne ordre og lagerbeholdning endres, og alt kan tilbakestilles til testdataene. **BOM-tre** viser testfartøyets fire nivåer, og der kan mengde per, ledetid og partiregel justeres. «Kjør MRP» regner ut planen og lagrer kjøringen. **Bestillingsforslag og meldinger** viser forslagene og meldingene om forfalte bestillinger og for lang ledetid. Siden markerer også hva som er nytt, borte, forverret, forbedret eller løst siden forrige kjøring. **MRP-tabell** viser tabellen uke for uke for hver vare, med cellene som er endret siden forrige kjøring uthevet. Bestillingsforslagene og MRP-tabellen for en vare kan lastes ned som CSV og åpnes i Excel med norske innstillinger (semikolon som skilletegn; med engelske innstillinger havner alt i kolonne A). Appen kan også prøves på nett, se under. Det som gjenstår, står i [sprintstatus](_bmad-output/implementation-artifacts/sprint-status.yaml).

## Prøv på nett

Appen ligger på **<https://redballexpress.no>**, uten installasjon. Logg inn med brukernavn `demo` og passord `demo`.

![Innloggingssiden på https://redballexpress.no](docs/media/2026-12-14-innlogging-pa-nett.png)

- **Første besøk kan ta opptil et minutt.** Tjenesten kan sovne når ingen bruker den, og startes når noen åpner siden.
- **Dataene nullstilles** til testdataene (scenario A) hver gang tjenesten starter på nytt, for eksempel ved en ny versjon. Kjøringer og endringer blir ikke tatt vare på.
- **Alle som har adressen, kan logge inn og endre dataene**, også mens du prøver appen. Ser noe rart ut, trykker du «Tilbakestill til testdata …» nederst på **MPS og lager**.
- Nettversjonen bygges fra `main` (`Dockerfile` og `render.yaml`). Testene og [testplanen](docs/testplan.md) kjøres lokalt, som beskrevet under.

## Forutsetninger

- [Git](https://git-scm.com/downloads)
- [uv](https://docs.astral.sh/uv/getting-started/installation/) (henter selv Python 3.14 første gang)
- [Node.js 26 LTS](https://nodejs.org/en/download) (med npm)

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

## Tester og kvalitetssjekk

Backend, i `backend/`:

```sh
uv run python -m pytest
uv run python -m ruff check
uv run python -m ruff format --check
```

På en maskin uten sperren som er beskrevet under [Feilsøking](#feilsøking), gir `uv run pytest` det samme.

Frontend, i `frontend/` (etter `npm install`):

```sh
npm run test
npx biome check
npm run build
```

`npm run test` typesjekker med `tsc -b` før Vitest kjører, så en typefeil i en test stopper testkjøringen. Tidssonen i testene er låst til `Europe/Oslo` i `vite.config.ts`.

Beregningstestene og testene for fasitparseren og seed leser den håndregnede fasiten i [testdata/testfartoy-v1/](testdata/testfartoy-v1/README.md) direkte.

Stegene som prøves for hånd i nettleseren, står i [den manuelle testplanen](docs/testplan.md).

## Feilsøking

- **«Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.»** ved innlogging betyr at frontend ikke når backend på port 8000. Se i terminal 1:
  - Står det ingen server der, er backend ikke startet. Start den og prøv igjen.
  - Har backend stoppet med en feilmelding, for eksempel «Fant ikke fasitfila», «har et eldre skjema» eller «os error 5», må feilen rettes først (se punktene under).
  - Kjører backend fra en annen mappe, for eksempel en eldre klone, svarer den i stedet for denne. Stopp den og start backend fra denne mappa.
- **«Forespørselen kom fra en annen side.» (403)** ved innlogging, utlogging eller «Kjør MRP» betyr at kallet ikke kom fra appens egen side. Backend avviser skrivende kall fra andre sider, også fra en annen port på `localhost` (AD-8). Åpne appen på adressen `npm run dev` skriver (vanligvis http://localhost:5173), så kallene til `/api` går gjennom Vite-proxyen. `vite preview` på en annen port, som kaller port 8000 direkte, vil bli avvist.
- **http://localhost:8000 viser en eldre versjon av appen:** etter `npm run build` serverer backend også det bygde frontend fra `frontend/dist` på port 8000, slik nettversjonen gjør. Det er bygget fra da kommandoen ble kjørt, ikke koden du endrer. Bruk adressen `npm run dev` skriver (vanligvis http://localhost:5173), eller slett `frontend/dist`.
- **Port 5173 er opptatt:** Vite velger da en annen port og skriver adressen i terminalen. Bruk den adressen. Backend må likevel kjøre på port 8000, fordi frontend sender `/api` dit.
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

## Medlemmer

- Thobias Navelsaker

## Bildekreditering

Havbildet på startsiden er tatt av [Oleksii Topolianskyi](https://unsplash.com/photos/body-of-water-during-daytime-px368LdsbpQ) og brukes under [Unsplash-lisensen](https://unsplash.com/license).
