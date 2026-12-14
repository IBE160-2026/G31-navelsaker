# Manuell testplan

Stegene prøves i en ekte nettleser på <http://localhost:5173>, med backend og frontend startet som i [README](../README.md#oppstart), og innlogget som `demo`/`demo` der ikke annet står. Hver story legger til stegene for sitt skjermbilde (SM-2), og stegene gjennomføres under Thobias sin gjennomgang, før PR-en flettes. Resultatet føres i kolonnen «Resultat» med dato og commit for koden som ble prøvd, for eksempel «OK 2026-12-12 `abc1234`», eller hva som avvek. Et avvik rettes i koden og prøves på nytt.

**Før innleveringen (story 6.1):** seksjonene som var prøvd 1.–8. desember, «Tastatur og farger», UJ-1 og stegene som berøres av ruten `/mrp`, er prøvd på nytt på den endelige koden. Seksjonene «Endringer siden forrige kjøring», «Endrede celler» (utenom steg 9–12), «Eksport til CSV» og «Tiltak 23» ble prøvd 10.–11. desember, på kode som bare skiller seg fra den endelige i ruten for `/mrp`, og beholder resultatene sine.

Det som også testes automatisk, står i kolonnen «Forventet» med testen i parentes. Det manuelle steget viser at det samme virker i nettleseren mot ekte backend.

**Før du starter:** stopp backend, slett `backend/data/rbe.db` og start backend igjen. Da er databasen seedet med scenario A og har ingen kjøringer. Kjøringer lagret før story 3.2 mangler type, ledetid og partiregel, så fila må slettes uansett etter at 3.2 er flettet.

**Sesjonsnøkkel:** uten `RBE_SESSION_SECRET` lager backend en ny nøkkel ved hver start, og du blir logget ut hver gang backend startes på nytt. Steg som starter backend på nytt og forventer at du fortsatt er innlogget (steg 11 under), trenger en fast nøkkel i `backend/.env` (se [.env.example](../backend/.env.example)). Steg 5 under «Innlogging» bruker det motsatte med vilje.

## Automatiske tester

SM-1. Kjøres før de manuelle stegene, på samme commit. Kommandoene står i [README](../README.md).

| Kommando | Forventet | Resultat |
| --- | --- | --- |
| `uv run python -m pytest` i `backend/` | Alle testene består, også fasittestene for scenario A–E (`tests/mrp/test_fixture_scenarios.py`, kjernen mot `testdata/testfartoy-v1/expected.json`) og skalatesten (`tests/mrp/test_scale.py`, NFR-3). Ingen hoppet over (`tests/test_no_skip.py`). | 1080 passed, 0 skipped, av dem 458 i `test_fixture_scenarios.py` og 6 i `test_scale.py`. 2026-12-14 `02e10f6`, etter flettingen av `main` med 6.2 |
| `uv run python -m ruff check` og `uv run python -m ruff format --check` i `backend/` | Ingen feil. | OK 2026-12-14 `02e10f6` |
| `npm run test` i `frontend/` | Typesjekk med `tsc -b`, så Vitest. Alle testene består. Tidssonen er låst til `Europe/Oslo` i `vite.config.ts`, så `TZ=UTC npm run test` (Git Bash) gir det samme. | 31 testfiler, 409 tester. Også med `TZ=UTC`. 2026-12-14 `02e10f6`. På `249dc78` feilet to tester i `BomPage.test.tsx` i 4 av 30 kjøringer, fordi de sjekket fokus før effekten som flytter det, hadde kjørt (I-99). Rettet i testene i `447531b`, og 30 av 30 kjøringer består. |
| `npx biome check` og `npm run build` i `frontend/` | Bygget og Biome uten feil. | OK 2026-12-14 `02e10f6` |

## Bestillingsforslag og meldinger (`/forslag`), scenario A

Story 3.2. FR-9, FR-16, NFR-6.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `/forslag` rett etter at databasen er slettet. | FR-16 | «Henter …» et kort øyeblikk, så «Ingen MRP-kjøring ennå. Trykk Kjør MRP for å beregne.» Knappen «Kjør MRP» står ved H1, og fanen heter «Bestillingsforslag og meldinger – Red Ball Express». (`ProposalsPage.test.tsx`: «ingen kjøring») | OK 2026-12-11 `fecd289` |
| 2. Åpne utviklerverktøyene, fanen Nettverk. Trykk «Kjør MRP». | FR-9 | Knappen viser «Kjører …» til svaret kommer. Kallet står som `localhost:5173/api/mrp-runs` med status 201, altså gjennom Vite-proxyen og ikke rett til port 8000. | OK 2026-12-11 `fecd289` |
| 3. Se på siden etter kjøringen. | FR-16 | «MRP er kjørt kl. HH:MM.» i et nøytralt kort, «Siste kjøring: i dag kl. HH:MM» under H1, og «Bestillingsforslag (19)». Brukeren blir på siden. (`ProposalsPage.test.tsx`: «kjør på A») | OK 2026-12-11 `fecd289` |
| 4. Les de første og siste radene i tabellen. | FR-16 | Første rad MOT-210, Innkjøp, 1, rød merkelapp «u−8 forfalt», mottak u12. Så VIN-920 «u0 forfalt», mottak u6, og PLT-900, 25, u3, u6. Siste rad RBE-000, Produksjon, 1, u14, u16. Sortert på frigivelsesuke, så varenummer, så mottaksuke. Forfalte er merket med tekst, ikke bare farge. | OK 2026-12-11 `fecd289` |
| 5. Last siden på nytt (F5). | FR-9, FR-16 | Samme 19 forslag og samme tidspunkt, hentet fra siste lagrede kjøring. | OK 2026-12-11 `fecd289` |
| 6. Dobbeltklikk raskt på «Kjør MRP» med Nettverk-fanen åpen. | FR-9 | Ett `POST /api/mrp-runs`, ikke to. (`ProposalsPage.test.tsx`: «dobbeltklikk») | OK 2026-12-11 `fecd289` |
| 7. Bruk bare tastaturet: Tab fra toppen av siden til «Kjør MRP», trykk Enter, og Tab videre gjennom tabellen. | NFR-6 | Knappen og hver varelenke får synlig fokusramme. Fokus blir stående på knappen mens den viser «Kjører …» og etterpå. | OK 2026-12-11 `fecd289` |
| 8. Trykk på en varelenke, for eksempel PLT-900. | FR-15, FR-16 | Adressen blir `/mrp/PLT-900`, MRP-tabellen for PLT-900 vises, og fokus går til H1 «MRP-tabell». (`MrpPage.test.tsx`: «lenke i forslagstabellen») | OK 2026-12-11 `fecd289` |
| 9. Stopp backend (Ctrl+C) og trykk «Kjør MRP». | FR-9 | Rød feillinje: «Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.» Knappen kan trykkes igjen, fokus står på den, og forrige tabell står. (`ProposalsPage.test.tsx`: «kjøring feiler (502)») | OK 2026-12-11 `fecd289` |
| 10. Med backend fortsatt stoppet: last `/forslag` på nytt. | FR-16 | Innloggingssiden med «Fikk ikke kontakt med serveren …», fordi `me` ikke får svar. Start backend og logg inn: tilbake på `/forslag`. | OK 2026-12-11 `fecd289` |
| 11. Med fast `RBE_SESSION_SECRET` (se over): stopp backend, gå til startsiden med menyen og så til «Bestillingsforslag og meldinger». | FR-16 | Feillinjen med knappen «Prøv igjen». Start backend og trykk «Prøv igjen»: tabellen vises uten ny innlogging. Uten fast nøkkel sendes du i stedet til innlogging med meldingen om utløpt sesjon, og så tilbake til `/forslag`. (`ProposalsPage.test.tsx`: «latest feiler») | OK 2026-12-11 `fecd289` |

Ikke prøvd manuelt, bare automatisk: at et sent svar fra `latest` ikke overskriver kjøringen fra 201-svaret («trykk under henting»), og «Ingen bestillingsforslag fra siste kjøring.» («ingen forslag»), som scenario A ikke kan gi.

### Meldinger, scenario A og C

Story 3.3. FR-13, FR-14, FR-16, NFR-6. Start med scenario A og minst én kjøring, som etter stegene over.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `/forslag` med en kjøring på scenario A. | FR-13, FR-14 | «Meldinger (3)» står over «Bestillingsforslag (19)», og seksjonen er åpen. Tre kort i rad: rød «Forfalt» for Hovedmotor (import) (MOT-210), 9 uker siden, tidligst uke 21. Rød «Forfalt» for Vinduspakke styrehus (VIN-920), 1 uke siden, tidligst uke 7. Rav «Obs» for MOT-210, ledetid 20 uker, horisont 16 uker. Kortene har farget kant til venstre, og merkelappen står i tekst. (`ProposalsPage.test.tsx`: «scenario A») | OK 2026-12-11 `fecd289` |
| 2. Trykk «Skjul», så «Vis». | FR-13, FR-14 | Kortene forsvinner og kommer tilbake. Overskriften «Meldinger (3)» står hele tiden, og fokus blir på knappen. Last siden på nytt: seksjonen er åpen igjen. (`ProposalsPage.test.tsx`: «skjul og vis») | OK 2026-12-11 `fecd289` |
| 3. Bruk bare tastaturet: Tab fra «Kjør MRP» og videre. | NFR-6 | «Skjul meldinger» (skjermleserens navn, synlig tekst «Skjul») og hver varelenke i kortene får synlig fokusramme, før lenkene i forslagstabellen. | OK 2026-12-11 `fecd289` |
| 4. Trykk på varelenken i et kort, for eksempel VIN-920. | FR-15, FR-16 | Adressen blir `/mrp/VIN-920`, og MRP-tabellen for VIN-920 vises. (`MrpPage.test.tsx`: «lenke i et meldingskort») | OK 2026-12-11 `fecd289` |
| 5. Scenario C: la backend kjøre, og kjør fra prosjektroten:<br>`uv run --no-project python -c "import sqlite3; c=sqlite3.connect('backend/data/rbe.db'); n=c.execute('UPDATE items SET on_hand=0 WHERE id=?', ('GIR-220',)).rowcount; c.commit(); print(n)"` | – | Utskriften er `1`. | OK 2026-12-11 `fecd289` |
| 6. Trykk «Skjul», så «Kjør MRP» på `/forslag`. | FR-13, FR-14 | Seksjonen forblir skjult med «Meldinger (4)». Trykk «Vis»: Gir og propellanlegg (GIR-220), «Forfalt», 1 uke siden, tidligst uke 9, står først. Så MOT-210 og VIN-920 (Forfalt) og MOT-210 (Obs). (`ProposalsPage.test.tsx`: «scenario C», «ny kjøring lykkes») | OK 2026-12-11 `fecd289` |
| 7. Tilbake til A: kjør fra prosjektroten<br>`uv run --no-project python -c "import sqlite3; c=sqlite3.connect('backend/data/rbe.db'); n=c.execute('UPDATE items SET on_hand=1 WHERE id=?', ('GIR-220',)).rowcount; c.commit(); print(n)"`<br>og trykk «Kjør MRP». | FR-13, FR-14 | Utskriften er `1`, og siden viser «Meldinger (3)» som i steg 1. | OK 2026-12-11 `fecd289` |

Ikke prøvd manuelt, bare automatisk: «Ingen meldinger fra siste kjøring.» uten «Skjul»/«Vis» («ingen meldinger»), som scenario A–E ikke kan gi, og avvik i data som vare som mangler og ukjent meldingstype (`messages.test.ts`).

### Endringer siden forrige kjøring, scenario B, C og E

Story 5.2. FR-17, UX-DR8, UX-DR19, NFR-6, tiltak 16 og 21. Start med ny databasefil (se «Før du starter»). Markeringene står så lenge kjøringen er siste, også etter et nytt besøk på siden (vedtak 5).

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `/forslag` og trykk «Kjør MRP» ved H1 øverst til høyre. | FR-17 | Første kjøring: «Meldinger (3)» uten merkelapper etter «Forfalt»/«Obs» i kortene, ingen «ny» i første kolonne av tabellen under «Bestillingsforslag (19)», ingen knapp «Vis … borte» under overskriften og ingen «Løst: …» under meldingskortene. (`ProposalsPage.test.tsx`: «første kjøring», `test_fr17_first_run_has_empty_changes`) | OK 2026-12-10 |
| 2. Scenario B: gå til `/plan`, trykk «Endre» på byggenr. 2 i tabellen «Hovedplan (MPS)» øverst, skriv 14 i leveringsuke og trykk Enter. Gå til `/forslag` og trykk «Kjør MRP» ved H1. | FR-17, UX-DR19 | Overskriften over kortene er «Meldinger (3: 1 forverret)». Første kort er Hovedmotor (import) (MOT-210) i rødt med «Forfalt» og «▲ Forverret: 9 → 11 uker» i rødt. VIN-920 og E1 for MOT-210 er umerket. (`ProposalsPage.test.tsx`: «B etter A») | OK 2026-12-10 |
| 3. Rull ned til «Bestillingsforslag (19)». | FR-17, UX-DR8 | 11 rader har «ny» med tynn kant i første kolonne, alle for byggenr. 2 (for eksempel GIR-220 med frigivelse u2). Forslagene for byggenr. 1 er umerket. Rett under overskriften står knappen «Vis 11 forslag som er borte siden forrige kjøring». | OK 2026-12-10 |
| 4. Trykk «Vis 11 forslag som er borte siden forrige kjøring». | FR-17, UX-DR8 | Knappen blir «Skjul 11 forslag …». 11 rader til står i samme tabell, sortert sammen med de andre på frigivelsesuke, dempet og gjennomstreket med «borte» i første kolonne. Overskriften er fortsatt «Bestillingsforslag (19)». Ta skjermbildet `docs/media/2026-12-10-endringer-forslag.png` her (hele siden, ekte nettleser i full skjerm). | OK 2026-12-10 |
| 5. Gå til `/mrp` med menyen, og tilbake til `/forslag`. | FR-17 | Markeringene står som i steg 2–3, og knappen er «Vis 11 forslag …» igjen (nullstilt ved nytt besøk). | OK 2026-12-10 |
| 6. Trykk «Skjul» ved «Meldinger» øverst. Trykk «Kjør MRP» ved H1 uten å endre noe. | FR-17 | Seksjonen står skjult, og overskriften er «Meldinger (3)»: to like kjøringer har ingen endringer, så merkelappene og knappen «Vis … borte» er borte. Trykk «Vis». | OK 2026-12-10 |
| 7. A etter B: på `/plan`, sett byggenr. 2 tilbake til 16 i «Hovedplan (MPS)». Trykk «Kjør MRP» ved H1 på `/forslag`. | FR-17, UX-DR19 | «Meldinger (3: 1 forbedret)». MOT-210 står sist, etter det rav «Obs»-kortet, med hele kortet grønt: «Forfalt» og «▼ Forbedret: 11 → 9 uker». 11 forslag med «ny» og «Vis 11 forslag …». (`ProposalsPage.test.tsx`: «A etter B») | OK 2026-12-10 |
| 8. Scenario C: på `/plan`, sett GIR-220 til 0 i «Lagerbeholdning» nederst, trykk «Kjør MRP» ved H1 på `/forslag`. | FR-17 | «Meldinger (4: 1 ny)»: GIR-220 «Forfalt» med «ny». Bare forslaget for GIR-220 har «ny», og det er ingen knapp «Vis … borte». | OK 2026-12-10 |
| 9. A etter C: sett GIR-220 tilbake til 1 på `/plan`, og kjør på `/forslag`. | FR-17, UX-DR19 | «Meldinger (3: 1 løst)». Under kortene står i grønt «Løst: Gir og propellanlegg (GIR-220) skulle vært bestilt for 1 uke siden. …». «Vis 1 forslag som er borte …», ingen «ny». | OK 2026-12-10 |
| 10. Scenario E: på `/bom`, klikk SEK-110 under SKR-100, skriv 5 i mengde per og lagre. Kjør på `/forslag`. | FR-17 | «Meldinger (3)» uten merkelapper. 6 forslag med «ny» (SEK-110, PLT-900 og PRF-910) og «Vis 4 forslag som er borte …». | OK 2026-12-10 |
| 11. Ny ledetid: «Tilbakestill til testdata …» nederst på `/plan` og kjør på `/forslag`. På `/bom`: klikk MOT-210, skriv 22 i ledetid og lagre. Kjør på `/forslag`. | FR-17, UX-DR19 | «Meldinger (3: 1 forverret, 1 endret)». Rav «Obs» for MOT-210 med «Endret: ledetid 20 → 22 uker» uten farge. «Forfalt» for MOT-210 med «▲ Forverret: 9 → 11 uker». Forslagene for MOT-210 og barna har «ny», og de gamle ligger bak «Vis … borte». | OK 2026-12-10 |
| 12. Bruk bare tastaturet: Tab fra «Kjør MRP» til «Skjul meldinger» og «Vis … borte». Med skjermleser: les knappen. | NFR-6 | Begge knappene får synlig fokusramme, og skjermleseren leser «utvidet»/«skjult» (`aria-expanded`). Fargene har alltid tekst («▲ Forverret», «▼ Forbedret», «Løst»). | OK 2026-12-10 |
| 13. Sidebytte under kjøring: åpne Nettverk i utviklerverktøyene og velg «Slow 3G». Trykk «Kjør MRP» på `/forslag` og gå straks til `/mrp` med menyen. | Tiltak 16 | «Kjører …» står på knappen ved H1 på `/mrp` til svaret kommer, og et nytt trykk gir ikke et nytt kall i Nettverk. «MRP er kjørt kl. …» vises under H1 på `/mrp`. Velg en annen vare i varelista til venstre: bekreftelsen forsvinner (vedtak 1). (`RunProvider.test.tsx`: «sidebytte under kjøring») | OK 2026-12-10 |
| 14. Tilbakestilling under kjøring: fortsatt «Slow 3G». Trykk «Kjør MRP» på `/forslag` og gå straks til `/plan`. Rull til boksen «Testdata» nederst. | Tiltak 16 | «Tilbakestill til testdata …» er grå til svaret kommer, så kan den trykkes. Slå av «Slow 3G». (`RunProvider.test.tsx`: «tilbakestilling under kjøring») | OK 2026-12-10 |
| 15. Endre en verdi på `/plan`, gå til `/forslag` og trykk «Kjør MRP». | Tiltak 21 | «Inndata er endret etter siste kjøring.» under «Siste kjøring» ved H1 forsvinner med en gang svaret kommer, uten å blinke. (`RunProvider.test.tsx`: «tiltak 21») | OK 2026-12-10 |
| 16. Kjøring fra tom `/mrp`: «Tilbakestill til testdata …» på `/plan`, åpne `/mrp` og trykk «Kjør MRP» ved H1. | Tiltak 16 | Adressen blir `/mrp/RBE-000`, og «MRP er kjørt kl. …» står under H1. (`MrpPage.test.tsx`: «rett etter «Kjør MRP» fra tom tilstand») | OK 2026-12-10 |

Ikke prøvd manuelt, bare automatisk: like duplikater og et ekstra felt i en melding (`messages.test.ts`), «Endret» for E2 med samme antall uker, tom tilstand med «Løst: …» under og tom forslagstabell med knappen under (`ProposalsPage.test.tsx`), og at et eldre svar på antallet forkastes (`RunProvider.test.tsx`).

## MRP-tabell (`/mrp`), scenario A og D

Story 3.4. FR-15, NFR-6, UX-DR9, UX-DR10, UX-DR22. Start med scenario A og minst én kjøring, som etter stegene over.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `/mrp/PLT-900`. | FR-15 | H1 «MRP-tabell» med siste kjøring og «Kjør MRP». Varelista til venstre med «Nivå 0» til «Nivå 3», PLT-900 markert. Overskriften «PLT-900 Stålplate 8 mm, 2000x6000» og «Innkjøp · Ledetid 3 uker · FOQ 25 · Lavnivåkode 3». Seks rader lik fasiten, «Før u1» med dempet bakgrunn og 20 bare i beregnet lager, ingen merknad under tabellen. Fanen heter «MRP-tabell: PLT-900 – Red Ball Express». (`MrpPage.test.tsx`: «PLT-900») | OK 2026-12-11 `fecd289` |
| 2. Velg MOT-210 i lista. | FR-15 | «Før u1» i planlagt frigivelse er «1 (u−8)». Beregnet lager viser «0» i uke 1–6, og nettobehov er tomt der. Nuller er tomme i de andre radene. (`MrpPage.test.tsx`: «MOT-210») | OK 2026-12-11 `fecd289` |
| 3. Velg RBE-000. | FR-15 | «Produksjon · Ledetid 2 uker · L4L · Lavnivåkode 0», ingen merknad. (`MrpPage.test.tsx`: «RBE-000») | OK 2026-12-11 `fecd289` |
| 4. Skriv «PLATE» i søkefeltet, så «prf», så «xyz». Velg PLT-900 og søk «mot». | FR-15 | Bare PLT-900 under «Nivå 3». Så bare PRF-910. Så «Ingen varer passer søket.» Med «mot» står tabellen for PLT-900, og bare MOT-210 synes i lista. (`MrpPage.test.tsx`: «søk», «søk som skjuler valgt vare») | OK 2026-12-11 `fecd289` |
| 5. Tøm søket. Bruk bare tastaturet: Tab fra «Kjør MRP» til søkefeltet, til lista og til rulleområdet. Gå til STY-310 med pil ned og trykk pil ned én gang til. | NFR-6, FR-15 | Søkefeltet, valgt vare (ett Tab-stopp for hele lista) og rulleområdet rundt tabellen får synlig fokusramme. Pil ned fra STY-310 velger PLT-900 under «Nivå 3»: adressen og fanens tittel følger, fokus står på PLT-900 og hopper ikke til H1. Tilbake-knappen i nettleseren hopper ikke gjennom hver vare du gikk forbi med pilene. (`MrpPage.test.tsx`: «piltaster») | OK 2026-12-11 `fecd289` |
| 6. Gjør vinduet 1024 px bredt (utviklerverktøyene, enhetsmodus). | FR-15, UX-DR10 | Tabellen ruller sideveis inne i rulleområdet (også med piltast høyre når rulleområdet har fokus), og siden får ikke vannrett rullefelt. Varelista står til venstre. | OK 2026-12-11 `fecd289` |
| 7. Åpne `/mrp/XYZ`. | FR-15 | Varelista og «Fant ikke varen XYZ.» i stedet for tabellen. Fanen heter «MRP-tabell – Red Ball Express». (`MrpPage.test.tsx`: «ukjent vare») | OK 2026-12-11 `fecd289` |
| 8. Åpne `/mrp` i adressefeltet og last siden (F5). Trykk Tab én gang. | NFR-6 | Adressen blir `/mrp/RBE-000`. «Hopp til innhold» er første Tab-stopp, og fokus er ikke flyttet til H1. (`MrpPage.test.tsx`: «første lasting») | OK 2026-12-11 `fecd289` |
| 9. Scenario D: la backend kjøre, og kjør fra prosjektroten:<br>`uv run --no-project python -c "import sqlite3; c=sqlite3.connect('backend/data/rbe.db'); n=c.execute('UPDATE mps_lines SET week=4 WHERE hull_no=1').rowcount; c.commit(); print(n)"` | – | Utskriften er `1`. | OK 2026-12-11 `fecd289` |
| 10. Trykk «Kjør MRP» på `/mrp/PLT-900`. | FR-15, FR-12 | Du blir på PLT-900. Bruttobehov 30 i uke 1, «Før u1» i planlagt frigivelse «25 (u−2)», og under tabellen «Bruttobehovet i uke 1 omfatter 30 fra forfalte forslag hos DEK-300 (8), SEK-110 (18) og STY-310 (4).» (`MrpPage.test.tsx`: «scenario D», «ny kjøring») | OK 2026-12-11 `fecd289` |
| 11. Trykk på lenken DEK-300 i merknaden. Åpne så PRF-910 og MOT-210. | FR-15 | Tabellen for DEK-300 vises. PRF-910: «… 30 fra forfalte forslag hos SEK-110 (30).» MOT-210: «… 1 fra forfalte forslag hos MAS-200 (1).» | OK 2026-12-11 `fecd289` |
| 12. Tilbake til A: kjør fra prosjektroten<br>`uv run --no-project python -c "import sqlite3; c=sqlite3.connect('backend/data/rbe.db'); n=c.execute('UPDATE mps_lines SET week=12 WHERE hull_no=1').rowcount; c.commit(); print(n)"`<br>og trykk «Kjør MRP». | FR-15 | Utskriften er `1`, og PLT-900 er som i steg 1, uten merknad. | OK 2026-12-11 `fecd289` |

Ikke prøvd manuelt, bare automatisk: eldre kjøring uten type, ledetid, partiregel og `past_due_requirements` («eldre kjøring»), «Henter …», tom tilstand og feillinja uten vareliste, og at forrige tabell står når «Kjør MRP» feiler («feiler»). Feillinja og «Prøv igjen» er den samme komponenten som på `/forslag` (steg 9–11 der).

## Endrede celler (`/mrp`), scenario B, C og E

Story 5.3. FR-17, UX-DR11, NFR-6. Start med ny databasefil (se «Før du starter»). En endret celle har tallet i halvfet med prikket understrek og ingen farge. Radene i tabellen står i rekkefølgen bruttobehov, åpne ordre, beregnet lager, nettobehov, planlagt mottak og planlagt frigivelse.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `/mrp/PLT-900` og trykk «Kjør MRP» ved H1 øverst til høyre. | FR-17 | Første kjøring: ingen celler i tabellen er uthevet, og det er ingen avkrysningsboks over tabellen. (`MrpPage.test.tsx`: «første kjøring») | OK 2026-12-10 |
| 2. Scenario B: på `/plan`, trykk «Endre» på byggenr. 2 i tabellen «Hovedplan (MPS)» øverst, skriv 14 i leveringsuke og trykk Enter. Gå til `/mrp/PLT-900` med menyen og trykk «Kjør MRP» ved H1. | FR-17, UX-DR11 | 16 celler i tabellen er uthevet. I raden «Bruttobehov» (øverst) er uke 7 «24», uke 8 «12», uke 9 «0», uke 10 «8» og uke 12 «0» uthevet. «0» vises i de uthevede cellene selv om null ellers er tom. Over tabellen, under linja «Innkjøp · Ledetid 3 uker …», står avkrysningsboksen «Vis verdier fra forrige kjøring», ikke krysset av. (`MrpPage.test.tsx`: «B etter A») | OK 2026-12-10 |
| 3. Hold musa over uke 7 i raden «Bruttobehov». | UX-DR11 | Verktøytipset «Forrige kjøring: 0». Over en celle som ikke er uthevet, kommer ikke noe verktøytips. | OK 2026-12-10 |
| 4. Kryss av «Vis verdier fra forrige kjøring» over tabellen, med musa. Ta den av og på igjen med Tab og mellomrom. | UX-DR11, NFR-6 | Uke 7 i «Bruttobehov» viser «24 ← 0» og uke 9 «0 ← 24», med «← …» i grått. Cellene som ikke er uthevet, er uendret. Boksen får synlig fokusramme med Tab. Ta skjermbildet `docs/media/2026-12-14-endrede-celler.png` her med boksen på (hele siden, ekte nettleser i full skjerm). (`MrpPage.test.tsx`: «avkrysningsboksen på») | OK 2026-12-10 |
| 5. Med skjermleser (Skjermleser i Windows, Ctrl+Win+Enter): gå til uke 7 i «Bruttobehov» med tabellnavigering. | NFR-6 | Skjermleseren leser navnet «24, endret fra 0» én gang, også med boksen på. Noen skjermlesere leser i tillegg verktøytipset «Forrige kjøring: 0» som beskrivelse. Slå av skjermleseren. | OK 2026-12-10 |
| 6. Med boksen på: trykk «Kjør MRP» ved H1 uten å endre noe. Velg så RBE-000 i varelista til venstre. | FR-17, vedtak 2 og 3 | To like kjøringer har ingen endringer: ingen celler er uthevet, og boksen er borte. | OK 2026-12-10 |
| 7. Scenario C: på `/plan`, sett byggenr. 2 tilbake til 16 og kjør på `/mrp`. Sett så GIR-220 til 0 i «Lagerbeholdning» nederst på `/plan`. Åpne `/mrp/GIR-220` og trykk «Kjør MRP». | FR-17 | 11 celler er uthevet: «Før u1» i «Beregnet lager» viser «0» (verktøytips «Forrige kjøring: 1») og i «Planlagt frigivelse» «1 (u0)» (verktøytips «Forrige kjøring: 0»), «Beregnet lager» uke 1–7, og uke 8 i «Nettobehov» og «Planlagt mottak». Velg PLT-900 og MOT-210 i varelista: ingen celler er uthevet, og ingen boks. (`MrpPage.test.tsx`: «C etter A») | OK 2026-12-10 |
| 8. A etter C: sett GIR-220 tilbake til 1 på `/plan`, og kjør på `/mrp/GIR-220`. | FR-17, vedtak 1 | «Før u1» i «Planlagt frigivelse» (nederste rad) viser «0» uthevet, med verktøytipset «Forrige kjøring: 1». (`MrpPage.test.tsx`: «A etter C») | OK 2026-12-10 |
| 9. Scenario E: på `/bom`, klikk SEK-110 under SKR-100, skriv 5 i mengde per og lagre. Kjør på `/mrp/PLT-900`. | FR-17 | PLT-900 har 24 uthevede celler. Velg PRF-910 (12) og SEK-110 (8) i varelista. Alle andre varer, for eksempel VIN-920 og RBE-000, har ingen uthevede celler. Varelista selv markerer ingenting (vedtak 4). (`MrpPage.test.tsx`: «E etter A») | OK 2026-12-11 `fecd289` |
| 10. På PLT-900: kryss av boksen. Velg VIN-920, så SEK-110 i varelista. | Vedtak 2 og 3 | VIN-920 har ingen uthevede celler og ingen boks. SEK-110 viser forrige verdier («… ← …»), og boksen er fortsatt krysset av. (`MrpPage.test.tsx`: «varebytte med boksen på») | OK 2026-12-11 `fecd289` |
| 11. Med boksen krysset av på SEK-110: klikk «MRP-tabell» i menyen øverst. Trykk så Tilbake i nettleseren. | Vedtak 6 i story 6.1 | Adressen blir `/mrp/RBE-000`, og fokus går til H1 «MRP-tabell». RBE-000 har ingen uthevede celler og ingen boks. Etter Tilbake er adressen `/mrp/SEK-110`, og boksen er fortsatt krysset av: menyklikket forlater ikke `/mrp`. (`App.test.tsx`: «menyklikk fra en vare», «Tilbake etter menyklikket». Testen bruker B etter A, der RBE-000 er endret, så der står boksen på RBE-000.) | OK 2026-12-11 `fecd289` |
| 12. Gå til `/forslag` med menyen, og tilbake til «MRP-tabell». Velg PLT-900. | Vedtak 2 | Boksen er ikke krysset av lenger. (`MrpPage.test.tsx`: «vedtak 2») | OK 2026-12-11 `fecd289` |
| 13. «Tilbakestill til testdata …» nederst på `/plan`, så «Kjør MRP» på `/mrp/PLT-900`. | FR-17 | Første kjøring etter tilbakestilling: ingen uthevede celler og ingen boks. | OK 2026-12-10 |

## Eksport til CSV (`/forslag`, `/mrp`), scenario A

Story 7.1. FR-19, NFR-6. Start med ny databasefil (se «Før du starter»). Filene åpnes i Excel med norske innstillinger, med dobbeltklikk i nettleserens liste over nedlastinger.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `/forslag` med menyen. | FR-19 | «Ingen MRP-kjøring ennå.» og ingen knapp «Last ned som CSV». (`ProposalsPage.test.tsx`: «ingen kjøring: ingen knapp») | OK 2026-12-11 |
| 2. Trykk «Kjør MRP» ved H1 øverst til høyre. Se på overskriften «Bestillingsforslag (19)» under meldingene. | FR-19 | Sekundærknappen «Last ned som CSV» (hvit med kant) står til høyre på samme linje som overskriften. | OK 2026-12-11 |
| 3. Trykk «Last ned som CSV». | FR-19 | Nettleseren laster ned `bestillingsforslag-ÅÅÅÅ-MM-DD-TTMM.csv`, med dato og klokkeslett lik «Siste kjøring» under H1. (`ProposalsPage.test.tsx`: «A: knappen står ved overskriften») | OK 2026-12-11 |
| 4. Åpne fila i Excel. | FR-19 | Kolonne A–G har overskriftene Vare, Navn, Type, Antall, Frigivelsesuke, Mottaksuke og Forfalt, og 19 rader under. Rad 2: MOT-210, Hovedmotor (import), Innkjøp, 1, -8, 12, Ja. Rad 3: VIN-920 med 0 i frigivelsesuke og Ja. Siste rad: RBE-000, Testfartøy RBE Service 15 (komplett fartøy), Produksjon. Æ, ø og å står riktig, og hver verdi står i sin egen kolonne. (`csv.test.ts`) | OK 2026-12-11, skjermbilde `docs/media/2026-12-11-eksport-i-excel.png` |
| 5. I Excel: skriv `=SUMMER(D2:D20)` i en tom celle, og se på kolonne E. | FR-19 | Summen er 106. Tallene i kolonne E (også -8 og 0) er høyrejustert, altså tall og ikke tekst. | OK 2026-12-11 |
| 6. Tilbake i nettleseren: bruk bare tastaturet. Tab fra «Kjør MRP» til «Last ned som CSV» og trykk Enter. | NFR-6 | Knappen får synlig fokusramme, og fila lastes ned en gang til. | OK 2026-12-11 |
| 7. Trykk på varelenken PLT-900 i forslagstabellen. Se på overskriftslinja over tabellen. | FR-19 | «Last ned som CSV» står til høyre for «PLT-900 Stålplate 8 mm, 2000x6000» og linja «Innkjøp · Ledetid 3 uker …». | OK 2026-12-11 |
| 8. Trykk «Last ned som CSV» og åpne fila i Excel. | FR-19 | Filnavnet er `mrp-tabell-PLT-900-ÅÅÅÅ-MM-DD-TTMM.csv`. Kolonne A–R: Rad, Før u1, Uke 1 … Uke 16. Seks rader i rekkefølgen Bruttobehov, Åpne ordre, Beregnet lager, Nettobehov, Planlagt mottak og Planlagt frigivelse. Beregnet lager: 20 i «Før u1», så 20, 20, 20, 20, 2, 23, 23, 15, 16, 12, 12, 4, 4, 4, 4, 4. Planlagt frigivelse: 0 i «Før u1», 25 i uke 3 og uke 6, ellers 0. Bruttobehov: 18 i uke 5, 4 i uke 6, 8 i uke 8, 24 i uke 9, 4 i uke 10, 8 i uke 12, ellers 0. «Før u1» er tom i de fire andre radene. (`csv.test.ts`: «PLT-900») | OK 2026-12-11 |
| 9. Velg MOT-210 i varelista til venstre, last ned og åpne i Excel. | FR-19 | «Før u1» i raden Planlagt frigivelse er 1, uten «(u−8)». (`csv.test.ts`: «MOT-210») | OK 2026-12-11 |
| 10. Åpne `/mrp/XYZ` i adressefeltet. | FR-19 | «Fant ikke varen XYZ.» og ingen knapp «Last ned som CSV». (`MrpPage.test.tsx`: «ukjent vare») | OK 2026-12-11 |
| 11. Scenario B: på `/plan`, trykk «Endre» på byggenr. 2 i «Hovedplan (MPS)» øverst, skriv 14 i leveringsuke og trykk Enter. På `/forslag`: trykk «Kjør MRP», så «Vis 11 forslag som er borte siden forrige kjøring» under overskriften, så «Last ned som CSV». Åpne fila. | FR-19 | Fila har 19 rader, uten de 11 borte forslagene og uten kolonne for «ny» eller «borte» (vedtak 3). (`ProposalsPage.test.tsx`: «B etter A») | OK 2026-12-11 |
| 12. «Tilbakestill til testdata …» nederst på `/plan`. | – | Testdataene er tilbake for neste seksjon. | OK 2026-12-11 |

Ikke prøvd manuelt, bare automatisk: at knappen mangler når kjøringen har null forslag men borte forslag (`ProposalsPage.test.tsx`), at felt med `;` og `"` står i anførselstegn (`csv.test.ts`: «tegn i navn»), og at nedlastingen frigir `blob:`-adressen etter klikket (`download.test.ts`).

## UJ-1 fra start til slutt

Story 5.3. UJ-1, FR-5, FR-9, FR-16, FR-17. Hele kjerneflyten: planleggeren framskynder byggenr. 2 og ser konsekvensen. Start med ny databasefil (se «Før du starter»). Dette er også flyten i videoen `docs/media/2026-12-10-uj1-framskynd-byggenr2.mp4`.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Logg inn som `demo`/`demo`. På startsiden, velg døren «Bestillingsforslag og meldinger» og trykk «Kjør MRP» ved H1 øverst til høyre. | FR-9 | «MRP er kjørt kl. …» under H1. «Meldinger (3)» og «Bestillingsforslag (19)» uten merkelapper (scenario A). | OK 2026-12-13 `fecd289` |
| 2. Klikk «MPS og lager» i menyen. I tabellen «Hovedplan (MPS)» øverst: trykk «Endre» på byggenr. 2, skriv 14 i leveringsuke og trykk Enter. | FR-5 | Grønn «✓ Lagret.» under hovedplanen, raden viser u14, og boksen «Du har 1 endring som ikke er tatt med i MRP ennå.» står under sidetittelen. | OK 2026-12-13 `fecd289` |
| 3. Trykk «Kjør MRP» ved H1 øverst til høyre på `/plan`. | FR-9 | Boksen forsvinner, og «MRP er kjørt kl. …» vises under sidetittelen. | OK 2026-12-13 `fecd289` |
| 4. Klikk «Bestillingsforslag og meldinger» i menyen. | FR-17 | Øverst: «Meldinger (3: 1 forverret)», og første kort er MOT-210 i rødt med «▲ Forverret: 9 → 11 uker». Rull ned til «Bestillingsforslag (19)»: 11 rader har «ny» i første kolonne, og under overskriften står «Vis 11 forslag som er borte siden forrige kjøring». | OK 2026-12-13 `fecd289` |
| 5. I tabellen «Bestillingsforslag (19)»: klikk på varenavnet «PLT-900 Stålplate 8 mm, 2000x6000» i en av radene. | FR-16, FR-17 | Adressen blir `/mrp/PLT-900`. 16 celler er uthevet, blant dem uke 7 «24» i raden «Bruttobehov» øverst: behovet fra seksjonene og styrehuset havner nå i samme uke. Hold musa over cellen: «Forrige kjøring: 0». | OK 2026-12-13 `fecd289` |
| 6. Kryss av «Vis verdier fra forrige kjøring» over tabellen. | FR-17 | Uke 7 i «Bruttobehov» viser «24 ← 0» og uke 9 «0 ← 24». | OK 2026-12-13 `fecd289` |

## MPS og lager (`/plan`), scenario B og C

Story 4.2. FR-5, FR-6, FR-7, FR-8, NFR-6, UX-DR14, UX-DR15, UX-DR17. Trinnene i UJ-1 (steg 2–3) og UJ-2 (steg 3 og 5) som gjelder denne siden. Start med ny databasefil (se «Før du starter») og minst én kjøring på scenario A.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Velg døren «MPS og lager» på startsiden. | FR-5–FR-7 | Adressen blir `/plan`, og fanen heter «MPS og lager – Red Ball Express». «Kjør MRP» står ved H1. Under hverandre: «Hovedplan (MPS) · RBE-000 …» med byggenr. 1 i u12 og byggenr. 2 i u16, «Åpne ordre» med PRF-910 i u4 (20) og MOT-210 i u7 (1), og «Lagerbeholdning · ved start av uke 1» med elleve varer. Ingen faner. (`PlanPage.test.tsx`: «viser hovedplan») | OK 2026-12-13 `fecd289` |
| 2. UJ-1: trykk «Endre» på byggenr. 2, skriv 14 i leveringsuke og trykk Enter. | FR-5, FR-8 | Fokus står i leveringsuke når raden åpnes. Etter Enter: grønn «✓ Lagret.» under hovedplanen, raden viser u14, og fokus står på «Endre» i raden. Bekreftelsen forsvinner etter 5 sekunder. (`PlanPage.test.tsx`: «Enter lagrer byggenr. 2») | OK 2026-12-13 `fecd289` |
| 3. Trykk «Kjør MRP», og gå til «Bestillingsforslag og meldinger». | FR-5, FR-9 | Scenario B: siste rad er RBE-000, Produksjon, 1, frigivelse u12 og mottak u14 (i A u14 og u16). Resultatet er det samme som `expected.json` for B (`test_fr5_scenario_b_through_api`). | OK 2026-12-13 `fecd289` |
| 4. Tilbake på `/plan`: «Endre» på byggenr. 2, skriv 16 og trykk Enter. | FR-5 | «✓ Lagret.», og raden viser u16 igjen. | OK 2026-12-13 `fecd289` |
| 5. UJ-2: «Endre» på GIR-220 i lagerbeholdningen, skriv 0 og trykk Enter. Trykk «Kjør MRP» og åpne «Bestillingsforslag og meldinger». | FR-6, FR-9 | «✓ Lagret.» under lagerbeholdningen. Scenario C: «Meldinger (4)», med GIR-220 «Forfalt» først (som steg 6 under «Meldinger»). (`test_fr6_scenario_c_through_api`) | OK 2026-12-13 `fecd289` |
| 6. UJ-2: «Endre» på GIR-220, skriv -1 (med bindestrek) og trykk Enter. | FR-8 | «Lagerbeholdningen kan ikke være negativ.» under feltet, feltet har rød kant og fokus, og raden er fortsatt i redigering med -1. Med skjermleser leses meldingen sammen med feltet. Trykk Esc: raden viser 0, og ingenting er lagret. Sett GIR-220 tilbake til 1. (`PlanPage.test.tsx`: «lager −1») | OK 2026-12-13 `fecd289` |
| 7. «Endre» på byggenr. 1, skriv 0 i leveringsuke og «1,5» i antall, og trykk Enter. | FR-8 | «Uke må være mellom 1 og 16.» under leveringsuke og «Må være et heltall.» under antall, og fokus i leveringsuke. Trykk «Avbryt»: u12 og 1 står uendret. | OK 2026-12-13 `fecd289` |
| 8. «+ Legg til byggenummer»: byggenummeret er 3. Skriv 2 i byggenummer, 10 i leveringsuke og trykk Enter. | FR-5, FR-8 | «Byggenr. 2 finnes allerede.» under byggenummeret. Skriv 3 og trykk Enter: «✓ Lagret.», ny rad «Byggenr. 3 · u10». | OK 2026-12-13 `fecd289` |
| 9. «Slett» på byggenr. 3. | FR-5 | Raden viser «Slette byggenr. 3? Ja / Nei» med fokus på «Nei». Trykk «Nei»: fokus til «Slett». Trykk «Slett» og «Ja»: raden er borte, grønn «✓ Slettet.», og fokus står på «+ Legg til byggenummer». | OK 2026-12-13 `fecd289` |
| 10. «Endre» på PRF-910 i åpne ordre, skriv 25 i antall og trykk Enter. Kjør så fra prosjektroten:<br>`uv run --no-project python -c "import sqlite3; c=sqlite3.connect('backend/data/rbe.db'); print(c.execute('SELECT quantity, note FROM scheduled_receipts WHERE item=?', ('PRF-910',)).fetchone())"` | FR-7 | «✓ Lagret.», raden viser 25, og utskriften er `(25, 'Åpen innkjøpsordre')`: notatet er ikke tømt. Sett antallet tilbake til 20. (`PlanPage.test.tsx`: «PUT for en åpen ordre sender notatet») | OK 2026-12-13 `fecd289` |
| 11. «+ Legg til åpen ordre»: velg VIN-920, skriv 5 i mottak og 2 i antall, og trykk Enter. Slett ordren etterpå. | FR-7 | «✓ Lagret.» og raden VIN-920 i u5. Etter sletting «✓ Slettet.». | OK 2026-12-13 `fecd289` |
| 12. Mens en rad er i redigering: prøv å trykke «Endre» på en annen rad og «+ Legg til åpen ordre». | UX-DR14 | Knappene er grå og kan ikke trykkes. | OK 2026-12-13 `fecd289` |
| 13. Bruk bare tastaturet gjennom hele siden. | NFR-6 | Alle knapper og felt får synlig fokusramme. Enter lagrer og Esc avbryter i alle tre tabellene. | OK 2026-12-13 `fecd289` |
| 14. Slett begge byggenumrene og begge de åpne ordrene. Trykk «Kjør MRP». | FR-5, FR-7 | «Ingen byggenummer i planen. MRP gir da ingen behov.» og «Ingen åpne ordre.», hver med «+ Legg til …». Kjøringen går uten feil. Få scenario A tilbake med «Tilbakestill til testdata …» (seksjonen under). | OK 2026-12-13 `fecd289` |

Ikke prøvd manuelt, bare automatisk: 404, 500 og nettverksfeil ved lagring og sletting gir feillinje i raden med verdiene beholdt, og henting som feiler gir «Prøv igjen» (`PlanPage.test.tsx`).

## Tilbakestill til testdata (`/plan`), UJ-2

Story 4.3. FR-3, NFR-5, NFR-6, UX-DR17, UX-DR18. Siste trinn i UJ-2. Start med ny databasefil (se «Før du starter»).

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. På `/plan`: sett GIR-220 til 0 i lagerbeholdningen og byggenr. 1 til uke 4, og trykk «Kjør MRP». | FR-6, FR-5 | «MRP er kjørt kl. …» og «Siste kjøring: i dag kl. …» ved H1. | OK 2026-12-13 `fecd289` |
| 2. Nederst på siden: boksen «Testdata». Trykk «Endre» på en rad. | UX-DR14 | Boksen har forklaringen «Setter alle inndata tilbake til testfartøyet i fasiten og sletter tidligere MRP-kjøringer.». Mens raden redigeres, er «Tilbakestill til testdata …» grå. Trykk Esc. (`PlanPage.test.tsx`: «bare én rad om gangen») | OK 2026-12-13 `fecd289` |
| 3. Trykk «Tilbakestill til testdata …». | UX-DR18 | Dialogen «Tilbakestille til testdata?» med teksten «Alle endringer i hovedplan, lager, åpne ordre, mengde per og varedata går tapt, og tidligere MRP-kjøringer slettes. Dette kan ikke angres.». Siden bak er mørklagt, fokus står på «Avbryt», og «Tilbakestill» er rød. | OK 2026-12-13 `fecd289` |
| 4. Trykk Tab og Shift+Tab flere ganger. Prøv å klikke på en knapp på siden bak. | UX-DR18, NFR-6 | Fokus går bare mellom «Avbryt» og «Tilbakestill» (og eventuelt nettleserens adresselinje), aldri til siden bak. Siden bak reagerer ikke på klikk. Bare prøvd her, ikke automatisk (vedtak 1). | OK 2026-12-13 `fecd289` |
| 5. Trykk Esc. Åpne dialogen igjen og trykk «Avbryt». | UX-DR18 | Begge gangene lukkes dialogen, fokus står på «Tilbakestill til testdata …», og tabellene viser fortsatt GIR-220 0 og byggenr. 1 u4. | OK 2026-12-13 `fecd289` |
| 6. Åpne dialogen og trykk «Tilbakestill». | FR-3, UX-DR17 | Dialogen lukkes, og fokus står på «Tilbakestill til testdata …». Grønn «✓ Testdata er lastet inn på nytt.» under boksen, borte etter 5 sekunder. Tabellene viser A: byggenr. 1 u12, byggenr. 2 u16, PRF-910 u4 (20), MOT-210 u7 (1) og GIR-220 1. «Siste kjøring» og «MRP er kjørt kl. …» er borte. (`test_fr3_reset_restores_seeded_input_and_deletes_runs`) | OK 2026-12-13 `fecd289` |
| 7. Åpne «Bestillingsforslag og meldinger» og «MRP-tabell». | FR-3 | Begge viser «Ingen MRP-kjøring ennå.». | OK 2026-12-13 `fecd289` |
| 8. Trykk «Kjør MRP». | FR-3 | Resultatet er scenario A: «Meldinger (3)» og de samme forslagene som i steg 1 i seksjonen «Bestillingsforslag og meldinger» øverst i testplanen. (`test_fr3_scenario_a_run_after_reset`) | OK 2026-12-13 `fecd289` |
| 9. Last siden på nytt (F5). | FR-1 | Du er fortsatt logget inn: tilbakestillingen beholder demobrukeren og sesjonen. | OK 2026-12-13 `fecd289` |

Ikke prøvd manuelt, bare automatisk: at en feil midt i tilbakestillingen etterlater databasen uendret (`test_nfr5_failure_after_delete_rolls_back_everything`), at en manglende eller ugyldig fasitfil gir 500 med meldingen og ingen sletting, og at feilen står under knappen med fokus på knappen (`ResetPanel.test.tsx`).

## BOM-tre (`/bom`), UJ-2

Story 4.4. FR-4, AD-7, UX-DR12, NFR-6. Første trinn i UJ-2: sensor åpner BOM-treet og ser de fire nivåene. Start med ny databasefil (se «Før du starter»).

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. På startsiden: trykk døren «BOM-tre». | FR-4 | H1 «BOM-tre» med «11 varer · 12 BOM-linjer» under. Hele treet er utfoldet i fire nivåer, med RBE-000 øverst («Produksjon · LT 2 · LLC 0», uten «× …»). Ingen «Kjør MRP» på siden. (`BomPage.test.tsx`: «13 noder») | OK 2026-12-13 `fecd289` |
| 2. Se etter PLT-900. | FR-4, AD-7 | PLT-900 står tre steder: under DEK-300 (× 8), STY-310 (× 4) og SEK-110 (× 6), alle med «Innkjøp · LT 3 · LLC 3». Barna står sortert på varenummer, så DEK-300 kommer før MAS-200 og SKR-100, og PLT-900 før STY-310 under DEK-300 (vedtak 3). (`test_fr4_scenario_a_gives_all_lines_and_llc_from_fasit`) | OK 2026-12-13 `fecd289` |
| 3. Trykk Tab fra menyen til treet, og så Tab én gang til. | UX-DR12, NFR-6 | Første Tab gir fokusramme på RBE-000. Neste Tab forlater treet: treet er ett Tab-stopp. Shift+Tab går tilbake til RBE-000. | OK 2026-12-13 `fecd289` |
| 4. Trykk ↓ noen ganger, så ↑, End og Home. | UX-DR12 | Fokus og markering (lys bakgrunn og strek til venstre) flytter seg én synlig node om gangen. End går til PRF-910 nederst, og Home til RBE-000. ↑ på RBE-000 gjør ingenting. | OK 2026-12-13 `fecd289` |
| 5. Gå til MAS-200 og trykk ←, så →, → og ←. | UX-DR12 | ← folder inn MAS-200 (▸), og GIR-220 og MOT-210 forsvinner. → folder ut igjen (▾), neste → går til GIR-220, og ← går tilbake til MAS-200. | OK 2026-12-13 `fecd289` |
| 6. Klikk på pila ▾ ved SKR-100, så på pila ▸ igjen. | UX-DR12 | Klikket på pila folder inn SKR-100 og gjør SKR-100 valgt med fokus, uten å åpne redigeringspanelet. Neste klikk folder ut igjen. (Steget het før «Enter åpner ingenting», som 4.5 har endret, se under.) | OK 2026-12-13 `fecd289` |
| 7. Slå på Skjermleser i Windows (Ctrl+Win+Enter) og gå gjennom noen noder med piltastene. | NFR-6 | Treet leses som «Produktstruktur, tre». Hver node leses med sin egen linje (for eksempel «PLT-900 Stålplate 8 mm, 2000x6000 × 6 Innkjøp · LT 3 · LLC 3»), om den er utvidet eller skjult, og at den er valgt, uten at barna leses opp sammen med den. | OK 2026-12-13 `fecd289` |

Ikke prøvd manuelt, bare automatisk: at treet viser LLC når MPS-linjene er utenfor horisonten og en kjøring avvises (tiltak 12, `test_fr4_llc_is_shown_when_planning_is_invalid`), og at henting som feiler gir feillinje med «Prøv igjen» (`BomPage.test.tsx`).

## Redigeringspanel (`/bom`), scenario E og SM-C2

Story 4.5. FR-18, FR-8, AD-7, UX-DR13, UX-DR15, SM-C2, NFR-6. Andre trinn i UJ-2: sensor endrer strukturen og ser hva det gjør med planen. Start med ny databasefil (se «Før du starter»).

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. På `/bom`: klikk på PLT-900 under SEK-110. | UX-DR13 | Panelet til høyre: «PLT-900 Stålplate 8 mm, 2000x6000», «Valgt under SEK-110 Skrogseksjon (blokk)». «Denne BOM-linjen» med «Mengde per SEK-110» 6, og «Varedata (gjelder alle 3 steder varen brukes)» med ledetid 3, FOQ og kvantum 25. Fokus står i mengde per, og PLT-900 er markert i treet. Lenken «Vis MRP-tabell» nederst. | OK 2026-12-13 `fecd289` |
| 2. Velg «L4L (nøyaktig behov)» i partiregel, så FOQ igjen. Trykk Esc. | FR-18, UX-DR13 | Kvantum forsvinner ved L4L og kommer tilbake med 25 ved FOQ (tiltak 19e; i 4.5 kom det tilbake tomt). Esc lukker panelet uten å lagre, og fokus går tilbake til PLT-900 i treet. | OK 2026-12-13 `fecd289` |
| 3. Gå til RBE-000 med piltastene og trykk Enter. Klikk så på GIR-220. | UX-DR13 | Piltastene flytter bare markeringen. Enter åpner panelet for RBE-000 med bare «Varedata», uten «Valgt under» og «Denne BOM-linjen». Klikket bytter panelet til GIR-220 «Valgt under MAS-200 …», uten teksten om stedene (vedtak 7 og 8). | OK 2026-12-13 `fecd289` |
| 4. På GIR-220: skriv −1 i ledetid og 0 i mengde per, og trykk Enter. | FR-8, UX-DR15 | «Mengde per må være minst 1.» og «Ledetid kan ikke være negativ.» under feltene, med rød kant. Fokus går til mengde per. Ingen «✓ Lagret.», og treet viser fortsatt «× 1» og «LT 8». (`test_fr8_invalid_edit_gives_422_and_unchanged_db`) | OK 2026-12-13 `fecd289` |
| 5. Velg FOQ uten kvantum og trykk «Lagre». Trykk så «Avbryt». | FR-8, UX-DR15 | «Kvantum må fylles ut ved FOQ.» under kvantum. «Avbryt» lukker uten å lagre, og GIR-220 har fortsatt L4L. | OK 2026-12-13 `fecd289` |
| 6. Scenario E: klikk på SEK-110 under SKR-100, skriv 5 i mengde per og trykk «Lagre». | FR-18 | Grønn «✓ Lagret.» i panelet, som blir stående med fokus på «Lagre». SEK-110 viser «× 5» i treet (vedtak 6). | OK 2026-12-13 `fecd289` |
| 7. Trykk «Kjør MRP» på `/forslag`, og åpne MRP-tabellen for SEK-110. | FR-18, FR-9 | «Meldinger (3)» som i scenario A. SEK-110 har planlagte frigivelser 4 i uke 5 og 5 i uke 9 (fasit §11). (`test_fr18_scenario_e_through_api`) | OK 2026-12-13 `fecd289` |
| 8. SM-C2: trykk «Tilbakestill til testdata …» på `/plan`. På `/bom`: åpne GIR-220, skriv 17 i ledetid og lagre. Kjør MRP på `/forslag`. | SM-C2 | «Meldinger (5)»: Forfalt for GIR-220 (6 uker siden, tidligst uke 18), MOT-210 og VIN-920, og Obs for GIR-220 (ledetid 17 uker, horisont 16 uker) og MOT-210. E1 følger ledetiden, ikke MOT-210. (`test_sm_c2_lead_time_17_gives_e1_for_gir_220`) | OK 2026-12-13 `fecd289` |
| 9. Med Skjermleser: åpne et panel og gå gjennom feltene med Tab. | NFR-6 | Feltene leses med gruppen («Denne BOM-linjen», «Varedata …») og etiketten. Ved en feil leses meldingen sammen med feltet. «✓ Lagret.» leses opp uten at fokus flyttes dit. | OK 2026-12-13 `fecd289` |

Ikke prøvd manuelt, bare automatisk: 404 for en BOM-linje som ikke finnes, at L4L med kvantum avvises, 403 fra en annen side, og serverfeil i panelet (`test_bom_edit.py`, `BomPage.test.tsx`).

## Ikke-kjørte endringer (`/plan`, `/bom`, `/forslag`), UJ-1

Story 4.6. UX-DR16, AD-6, AD-5. Trinnet i UJ-1 mellom endringen og kjøringen: planleggeren ser at resultatet er utdatert. Start med ny databasefil (se «Før du starter»).

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Klikk «MPS og lager» i menyen, og så «BOM-tre». | UX-DR16 | Rett under sidetittelen, over tabellene og treet, er det ingen boks med stiplet kant på noen av sidene. (`test_ad6_seeded_database_has_no_pending_changes`) | OK 2026-12-13 `fecd289` |
| 2. Klikk «Bestillingsforslag og meldinger» og trykk «Kjør MRP» øverst til høyre. Klikk «MPS og lager», trykk «Endre» på raden «Byggenr. 2» i tabellen «Hovedplan (MPS)», skriv 14 i leveringsuke og trykk Enter. | UX-DR16, AD-6 | Rett under sidetittelen «MPS og lager», over tabellen «Hovedplan (MPS)», kommer en hvit boks med stiplet kant og uten farge: «Du har 1 endring som ikke er tatt med i MRP ennå.», med en liten «Kjør MRP» til høyre i boksen. Den kommer uten at siden lastes på nytt. | OK 2026-12-13 `fecd289` |
| 3. På «MPS og lager», i tabellen «Lagerbeholdning» lenger ned: trykk «Endre» på GIR-220, la tallet 1 stå og trykk Enter. | AD-6 | Boksen under sidetittelen sier «Du har 2 endringer …» i flertall. En lagring med samme verdi telles også (vedtak 2). (`test_ad6_unchanged_save_is_counted`) | OK 2026-12-13 `fecd289` |
| 4. Samme rad: trykk «Endre» på GIR-220, skriv −1 og trykk Enter. Trykk Esc. | AD-6, FR-8 | Rød feilmelding under feltet i raden. Boksen under sidetittelen sier fortsatt «2 endringer». En avvist endring telles ikke. (`test_ad6_rejected_change_leaves_revision`) | OK 2026-12-13 `fecd289` |
| 5. Klikk «Bestillingsforslag og meldinger», og så «MRP-tabell». | UX-DR16 | På begge sidene står «Inndata er endret etter siste kjøring.» i grått under «Siste kjøring: …», rett under sidetittelen. Resultatet er fortsatt kjøringen fra steg 2. Ingen boks med antall på disse sidene. | OK 2026-12-13 `fecd289` |
| 6. Klikk «BOM-tre». | UX-DR16 | Rett under sidetittelen, over treet, står samme boks som på «MPS og lager»: «Du har 2 endringer …». | OK 2026-12-13 `fecd289` |
| 7. På «BOM-tre»: trykk den lille «Kjør MRP» inne i boksen. Klikk så «Bestillingsforslag og meldinger», rull forbi seksjonen «Meldinger (3)» og ned til tabellen «Bestillingsforslag (19)». | UX-DR16, FR-9 | På «BOM-tre»: knappen viser «Kjører …», så forsvinner boksen og «MRP er kjørt kl. HH:MM.» vises under sidetittelen. På «Bestillingsforslag og meldinger»: den grå linjen «Inndata er endret …» under sidetittelen er borte. Den siste raden helt nederst i tabellen «Bestillingsforslag (19)» er RBE-000, Produksjon, 1, frigivelse u12, mottak u14 (scenario B; i A var den u14 og u16). | OK 2026-12-13 `fecd289` |
| 8. Klikk «BOM-tre», klikk SEK-110 under SKR-100 i treet, skriv 5 i «Mengde per SKR-100» i panelet til høyre og trykk «Lagre». Klikk «MPS og lager» og trykk den store «Kjør MRP» øverst til høyre og med én gang den lille i boksen. | UX-DR16 | På «BOM-tre»: «✓ Lagret.» i panelet, og boksen «Du har 1 endring …» under sidetittelen. På «MPS og lager»: begge knappene viser «Kjører …», det blir én kjøring, «MRP er kjørt kl. …» vises under sidetittelen (vedtak 3), og boksen forsvinner. | OK 2026-12-13 `fecd289` |
| 9. På «MPS og lager»: endre byggenr. 2 til 15 og trykk Enter, så boksen kommer. Trykk «Tilbakestill til testdata …» nederst på siden, og «Tilbakestill» i dialogen. | AD-6, FR-3 | Boksen under sidetittelen forsvinner etter tilbakestillingen. (`test_fr3_reset_sets_revision_to_zero`) | OK 2026-12-13 `fecd289` |
| 10. Lag en databasefil fra før 4.6. Commit resultatene du har ført i testplanen først, ellers stopper `git switch` eller tar endringene med. Stopp backend, slett `backend/data/rbe.db`, kjør `git switch --detach 5758173` (main før 4.6), start backend én gang og stopp den. Kjør `git switch -` for å komme tilbake, og start backend. | AD-5 | Backend starter ikke. Terminal 1 viser «Databasefila … har et eldre skjema. Den mangler kolonnen mrp_run.input_revision, …» og «Slett fila og start backend på nytt.» Fila er ikke slettet. Slett den og start backend igjen. (`test_schema_check.py`) | Ikke prøvd av Thobias. Prøvd av Claude 2026-12-08 mot en ekte `rbe.db` fra 7. desember: backend stoppet med meldingen, og fila var urørt |

Ikke prøvd manuelt, bare automatisk: at hver skrivende rute øker telleren med nøyaktig 1, 403 fra en annen side og 401, at en kjøring som feiler ikke endrer antallet, at `TABLES_TO_CLEAR` har alle tabellene, og at linjen ikke vises når hentingen av antallet feiler (`test_pending_changes.py`, `PlanPage.test.tsx`, `BomPage.test.tsx`).

## Tiltak 19 fra retrospektiven av epic 4 (`/bom`, `/plan`)

Tiltak 19a, 19b, 19d og 19e. FR-18, FR-3, FR-9, UX-DR16, UX-DR17. Start med ny databasefil (se «Før du starter»). Stegene følger etter hverandre.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Klikk «BOM-tre» i menyen. I treet: klikk PLT-900 under SEK-110 (under SKR-100). I panelet til høyre: skriv 5 i «Ledetid (uker)» og trykk «Lagre». | FR-18 | Grønn «✓ Lagret.» under knappene i panelet. Alle tre PLT-900 i treet viser «LT 5». Boksen «Du har 1 endring …» kommer rett under sidetittelen «BOM-tre». | OK 2026-12-13 `fecd289` |
| 2. I treet: klikk PLT-900 under STY-310 (under DEK-300). I panelet: skriv 5 i «Mengde per STY-310» og trykk «Lagre». | FR-18, R3 | Panelet viser «Ledetid (uker)» 5 både før og etter lagringen. I treet viser PLT-900 under STY-310 «× 5», og alle tre PLT-900 viser fortsatt «LT 5». Boksen under sidetittelen sier «Du har 2 endringer …». Valgfritt: i utviklerverktøyene (F12), fanen Nettverk, er kroppen i siste `PATCH` bare `{"qty_per":5}` (vedtak 1). | OK 2026-12-13 `fecd289`. Kroppen i `PATCH` ble ikke sjekket (valgfri) |
| 3. Trykk «Lagre» i panelet en gang til, uten å endre noe. | FR-18 | Grå «Ingen endringer å lagre.» under knappene i panelet, ikke grønn. Boksen under sidetittelen sier fortsatt «2 endringer» (vedtak 2). | OK 2026-12-13 `fecd289` |
| 4. I panelet: velg «L4L (nøyaktig behov)» i «Partiregel», og så «FOQ (fast kvantum)» igjen. Trykk Esc. | FR-18, R7 | «Kvantum» forsvinner ved L4L og kommer tilbake med 25 ved FOQ. Esc lukker panelet uten å lagre. | OK 2026-12-13 `fecd289` |
| 5. Trykk Tab til den lille «Kjør MRP» inne i boksen under sidetittelen har fokus, og trykk Enter. Trykk så Tab én gang. | UX-DR16, R2 | Knappen viser «Kjører …», så forsvinner boksen, og «MRP er kjørt kl. HH:MM.» står under sidetittelen. Fokusrammen står rundt sidetittelen «BOM-tre», ikke ingen steder. Etter Tab står fokus i treet, ikke på «Hopp til innhold» øverst på siden. | OK 2026-12-13 `fecd289` |
| 6. Klikk «MPS og lager». Trykk «Endre» på raden «Byggenr. 2» i tabellen «Hovedplan (MPS)», skriv 14 i leveringsuke og trykk Enter. Trykk Tab til den lille «Kjør MRP» inne i boksen under sidetittelen har fokus, og trykk Enter. | UX-DR16, R2 | Boksen forsvinner, og «MRP er kjørt kl. HH:MM.» står under sidetittelen. Fokusrammen står rundt den store «Kjør MRP» øverst til høyre. | OK 2026-12-13 `fecd289` |
| 7. Åpne utviklerverktøyene (F12), fanen Nettverk, og velg en treg forbindelse i nedtrekket for begrensning (for eksempel «Slow 4G»). Gjør vinduet så lite (Ctrl og −) at både «Kjør MRP» øverst og «Tilbakestill til testdata …» nederst synes. Trykk «Kjør MRP» og se på knappen nederst mens kjøringen pågår. Slå av begrensningen etterpå. | FR-3, FR-9, R1 | Mens «Kjør MRP» viser «Kjører …», er «Tilbakestill til testdata …» grå og kan ikke trykkes. Når kjøringen er ferdig, kan den trykkes igjen (vedtak 3). | OK 2026-12-13 `fecd289` |
| 8. Trykk «Tilbakestill til testdata …» nederst, og «Tilbakestill» i dialogen. Trykk så den store «Kjør MRP» øverst to ganger raskt. | FR-3, FR-9 | Etter tilbakestillingen er «MRP er kjørt kl. …» fra steg 7 borte, og «✓ Testdata er lastet inn på nytt.» står nederst. De to trykkene gir én kjøring: «Siste kjøring: i dag kl. HH:MM» under sidetittelen, og bare ett nytt `POST /api/mrp-runs` i fanen Nettverk. | OK 2026-12-13 `fecd289`. «Forventet» rettet fra «Siste kjøring: nå», som appen aldri har vist (Thobias, 2026-12-13) |

Ikke prøvd manuelt, bare automatisk: at svar i feil rekkefølge forkastes på `/bom` og `/plan` (R4, `BomPage.test.tsx`, `PlanPage.test.tsx`), at et panel fra et gammelt tre ikke sender de gamle varedataene når hentingen etter lagringen har feilet, og 422 med to feltfeil på rotnoden (R12).

## Tiltak 23 fra retrospektiven av epic 5 (`/forslag`, `/plan`, `/mrp`)

R1, R2, R3 og R6. FR-9, FR-16, FR-17, UX-DR19. Start med ny databasefil (se «Før du starter»). Steg 5 stopper og starter backend, så backend må ha en fast `RBE_SESSION_SECRET` (se «Sesjonsnøkkel»). Stegene følger etter hverandre.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Klikk «Bestillingsforslag og meldinger» i menyen øverst, og trykk «Kjør MRP» ved H1 øverst til høyre. | FR-9 | «Meldinger (3)» og «MRP er kjørt kl. HH:MM.» under sidetittelen. | OK 2026-12-11 |
| 2. Klikk «Bestillingsforslag og meldinger» i menyen øverst igjen, altså lenken til siden du står på. | FR-9, R6 | «MRP er kjørt kl. HH:MM.» står fortsatt under sidetittelen. (`RunProvider.test.tsx`: «tiltak 23 R6: står ved klikk på lenken …») | OK 2026-12-11 |
| 3. Klikk «MPS og lager» i menyen. Trykk «Endre» på raden «Byggenr. 2» i tabellen «Hovedplan (MPS)», skriv 14 i leveringsuke og trykk Enter. Klikk «Bestillingsforslag og meldinger» i menyen og trykk «Kjør MRP» ved H1. Trykk «Vis 11 forslag som er borte siden forrige kjøring» under overskriften «Bestillingsforslag (19)», og se på de to radene for MOT-210 i kolonnen «Frigivelse». | FR-16, UX-DR19, R2 | Raden med «ny» har rød pille «u−10 forfalt». Raden med «borte» har «u−8 forfalt» som grå, gjennomstreket tekst, uten rød pille (vedtak 2). (`ProposalsPage.test.tsx`: «ny ledetid: …») | OK 2026-12-11 |
| 4. Klikk «MPS og lager» i menyen. Trykk «Tilbakestill til testdata …» nederst og «Tilbakestill» i dialogen. Trykk «Kjør MRP» ved H1. Trykk «Endre» på «Byggenr. 1» i «Hovedplan (MPS)», skriv 4 i leveringsuke og trykk Enter. Trykk «Kjør MRP» ved H1 igjen. Klikk «Bestillingsforslag og meldinger» i menyen. | FR-17, R3 | Overskriften over meldingskortene er «Meldinger (10: 7 nye, 2 forverret)» (vedtak 3). (`messages.test.ts`: «overskriften: …») | OK 2026-12-11 |
| 5. Si fra i chatten, så stopper Claude backend. Klikk så «MRP-tabell» i menyen. | FR-9, FR-16, R1 | Bare den røde linjen «Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.» med «Prøv igjen» under sidetittelen. Ingen tabell, ingen vareliste, ingen «Siste kjøring: …» og ingen markerte celler fra kjøringen i steg 4 (vedtak 1). (`RunProvider.test.tsx`: «Tiltak 23 R1 …») | OK 2026-12-11 |
| 6. Si fra i chatten, så starter Claude backend igjen. Trykk «Prøv igjen» i den røde linjen. | FR-9, R1 | Den røde linjen forsvinner. Tabellen for RBE-000 vises med uthevede celler, og «Siste kjøring: …» står under sidetittelen. | OK 2026-12-11 |

Ikke prøvd manuelt, bare automatisk: at forrige kjøring står mens hentingen pågår (`useLatestRun.test.tsx`), at cellene på `/mrp` følger en ny kjøring, også når den startes på `/forslag` (R4, `MrpPage.test.tsx`), og videresendingen fra `/mrp/` med skråstrek (R6), som bare kan nås ved å skrive adressen, og da lastes appen på nytt.

## Innlogging (`/logg-inn`)

Story 1.5. FR-1, NFR-6. Punktet fra 1.5 i [utsatt arbeid](../_bmad-output/implementation-artifacts/deferred-work.md).

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Logg ut. Logg inn med brukernavn `demo` og feil passord. | FR-1 | «Feil brukernavn eller passord.» Meldingen sier ikke hvilket felt som var feil, og fokus går til brukernavnet. | OK 2026-12-13 `fecd289` |
| 2. Stopp backend og prøv å logge inn. | FR-1 | «Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.» Brukernavn og passord står fortsatt i feltene. Start backend igjen. | OK 2026-12-13 `fecd289` |
| 3. Logg ut og åpne `/forslag` direkte i adressefeltet. | FR-1 | Sendt til `/logg-inn`, uten melding om utløpt sesjon. | OK 2026-12-13 `fecd289` |
| 4. Uinnlogget: åpne `/mrp/PLT-900?uke=3#tabell` og logg inn. | FR-1 | Tilbake på `/mrp/PLT-900?uke=3#tabell`, med `?` og `#`. (`RequireAuth.test.tsx`: «dyp lenke») | OK 2026-12-13 `fecd289` |
| 5. Logg inn og åpne `/forslag`. Stopp backend og start den igjen uten `RBE_SESSION_SECRET` (som i README, uten `backend/.env`). Trykk «Kjør MRP». | FR-1, FR-9 | Sendt til `/logg-inn` med «Du er logget ut. Logg inn igjen for å fortsette.», og ingen feillinje. Etter innlogging tilbake på `/forslag`. Legg `backend/.env` tilbake (hvis du flyttet den) og start backend på nytt etterpå. (`ProposalsPage.test.tsx`: «401 på POST») | OK 2026-12-13 `fecd289` |

## Startside og meny (`/`)

Story 1.6 og 3.2. FR-1, FR-16, NFR-6. Punktet fra 1.6 i [utsatt arbeid](../_bmad-output/implementation-artifacts/deferred-work.md).

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `/` før første kjøring (databasen slettet). | FR-16 | Statuslinjen «Ingen MRP-kjøring ennå.», uten farge. Ingen «Kjør MRP» på startsiden eller i menyen. (`HomePage.test.tsx`) | OK 2026-12-13 `fecd289` |
| 2. Kjør MRP på `/forslag` og gå tilbake til `/`. | FR-16 | «Siste MRP-kjøring: i dag kl. HH:MM. Resultatet ligger under Bestillingsforslag og meldinger.» Lenken går til `/forslag`. Ingen antall og ingen farge. | OK 2026-12-13 `fecd289` |
| 3. Trykk på hver av de fire dørene og hvert menypunkt. | NFR-6 | Riktig side åpnes (`/forslag`, `/mrp/RBE-000`, `/bom`, `/plan`), fanens tittel følger siden, og fokus går til sidens H1. `/mrp` blir `/mrp/RBE-000` uten nytt historikkpunkt: Tilbake går til siden før. (`PageTitle.test.tsx`, `MrpPage.test.tsx`) | OK 2026-12-13 `fecd289` |
| 4. Last en side på nytt og trykk Tab én gang. | NFR-6 | «Hopp til innhold» er første Tab-stopp. Fokus flyttes ikke til H1 ved første lasting. (`PageTitle.test.tsx`) | OK 2026-12-13 `fecd289` |
| 5. Logg ut fra menyen. | FR-1 | Sendt til `/logg-inn`, uten melding. | OK 2026-12-13 `fecd289` |
| 6. Logg inn igjen. | FR-1 | Til startsiden `/`, ikke til siden du logget ut fra. (`RequireAuth.test.tsx`: «etter egen utlogging») | OK 2026-12-13 `fecd289` |
| 7. Logg inn, stopp backend og trykk «Logg ut». | FR-1 | Feillinjen «Fikk ikke kontakt med serveren …», og du er fortsatt innlogget. Start backend og logg ut: det virker. (`AuthProvider.test.tsx` dekker 401 på utlogging, ikke nettverksfeil) | OK 2026-12-13 `fecd289` |

## Tastatur og farger (NFR-6)

Story 6.1. NFR-6, UX-DR19, UX-DR21. Én gjennomgang av alle sidene med bare tastaturet, og av hva hver farge betyr. Fargen skal aldri være eneste bærer av betydningen: det står alltid tekst eller symbol ved. Start med ny databasefil (se «Før du starter») og logg ut.

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Innlogging (`/logg-inn`): bruk bare tastaturet. Tab gjennom brukernavn, passord og «Logg inn». Skriv `demo`/`demo` og trykk Enter i passordfeltet. | NFR-6 | Hvert felt og knappen får synlig fokusramme, i den rekkefølgen. Enter logger inn. | OK 2026-12-13 `fecd289` |
| 2. Startsiden (`/`): trykk Tab fra toppen. Gå gjennom «Hopp til innhold», menyen, «Logg ut» og de fire dørene. Trykk Enter på døren «BOM-tre», og Tilbake i nettleseren. | NFR-6 | «Hopp til innhold» er første Tab-stopp. Hver lenke, knapp og dør får synlig fokusramme. Enter åpner `/bom`, og fokus går til H1 «BOM-tre». Tilbake gir startsiden. | OK 2026-12-13 `fecd289` |
| 3. Bestillingsforslag og meldinger (`/forslag`): Tab fra menyen til «Kjør MRP» ved H1 og trykk Enter. Tab så videre nedover hele siden, og trykk mellomrom på «Skjul» ved «Meldinger». | NFR-6 | Enter kjører MRP, og fokus blir stående på knappen. «Kjør MRP», «Skjul», varelenkene i kortene, «Last ned som CSV» og varelenkene i tabellen får synlig fokusramme, i den rekkefølgen. Mellomrom skjuler meldingene, og fokus blir stående på knappen. | OK 2026-12-13 `fecd289` |
| 4. MRP-tabell (`/mrp`): trykk Tab fra menyen. Gå gjennom «Kjør MRP» ved H1, søkefeltet og varelista til venstre, «Last ned som CSV» og rulleområdet rundt tabellen. Gå tilbake til varelista med Skift+Tab, velg en vare med pil ned og trykk Enter. | NFR-6 | Hvert stopp får synlig fokusramme. Varelista er ett Tab-stopp, og pilene flytter valget. Med rulleområdet i fokus ruller piltast høyre tabellen. Etter Enter viser adressen og tabellen den valgte varen. | OK 2026-12-13 `fecd289` |
| 5. BOM-tre (`/bom`): Tab til treet, gå til PLT-900 med piltastene og trykk Enter. Tab gjennom feltene i panelet til høyre, og trykk Esc. | NFR-6 | Treet er ett Tab-stopp med synlig fokusramme. Enter åpner panelet med fokus i første felt, hvert felt og hver knapp får synlig fokusramme, og Esc lukker panelet med fokus tilbake i treet. | OK 2026-12-13 `fecd289` |
| 6. MPS og lager (`/plan`): Tab til «Endre» på byggenr. 1 i «Hovedplan (MPS)» og trykk Enter. Trykk Esc. Tab videre til «Tilbakestill til testdata …» nederst og trykk mellomrom. Trykk Esc. | NFR-6 | Hver knapp og hvert felt får synlig fokusramme. Enter åpner raden med fokus i leveringsuke, og Esc avbryter. Mellomrom åpner dialogen med fokus på «Avbryt», og Esc lukker den. | OK 2026-12-13 `fecd289` |
| 7. Rødt: på `/forslag`, se på kortene for MOT-210 og VIN-920 under «Meldinger (3)» og på «u−8 forfalt» i tabellen. På `/plan`: «Endre» på GIR-220 i «Lagerbeholdning», skriv -1, trykk Enter og så Esc. | NFR-6, UX-DR19 | Rødt betyr forfalt (E2) og feil. Kortene har rød kant og merkelappen «Forfalt» i tekst, og pillen i tabellen sier «forfalt». Feltet for GIR-220 får rød kant med «Lagerbeholdningen kan ikke være negativ.» i tekst under. | OK 2026-12-13 `fecd289` |
| 8. Gult (rav): se på kortet for MOT-210 med «Obs» under «Meldinger (3)». | NFR-6, UX-DR19 | Rav betyr ledetid over horisonten (E1). Kortet har rav kant og merkelappen «Obs» i tekst. | OK 2026-12-13 `fecd289` |
| 9. Grønt: på `/plan`, trykk «Endre» på byggenr. 2 i «Hovedplan (MPS)» øverst, skriv 14 og trykk Enter. Trykk «Kjør MRP» ved H1 på `/forslag`. Sett byggenr. 2 tilbake til 16 på `/plan`, og kjør igjen på `/forslag`. Se på meldingskortene under «Meldinger». Sett så GIR-220 til 0 i «Lagerbeholdning» nederst på `/plan`, kjør på `/forslag`, sett den tilbake til 1 og kjør igjen. | NFR-6, UX-DR19 | Grønt betyr bedre eller lagret, alltid med tekst: «✓ Lagret.» under hovedplanen, «▼ Forbedret: 11 → 9 uker» på MOT-210 og «Løst: Gir og propellanlegg (GIR-220) …» under kortene. | OK 2026-12-13 `fecd289`. Kjøringen etter byggenr. 2 til 16 ble slått sammen med kjøringen for GIR-220 0, så «▼ Forbedret: 11 → 9 uker» kom i den (Thobias godtok, 2026-12-13) |
| 10. Endringsmerkelapper: på `/plan`, sett byggenr. 2 i «Hovedplan (MPS)» til 14, og trykk «Kjør MRP» ved H1 på `/forslag`. Se på kortene under «Meldinger» og på tabellen «Bestillingsforslag» under dem. | NFR-6, UX-DR8 | «▲ Forverret: 9 → 11 uker» i rødt på MOT-210, «ny» med tynn kant i første kolonne av tabellen, og «borte» gjennomstreket bak «Vis 11 forslag …». Alle merkelappene står i tekst. | OK 2026-12-13 `fecd289` |
| 11. Markerte celler: åpne `/mrp/PLT-900` med menyen. Se på tabellen, for eksempel uke 7 i raden «Bruttobehov» øverst. | NFR-6, UX-DR11 | Endringen fra steg 10 gir de samme 16 uthevede cellene som steg 2 i «Endrede celler». Uthevede celler har tallet i halvfet med prikket understrek og ingen farge, så de er synlige uten fargesyn. | OK 2026-12-13 `fecd289` |
| 12. Skjermleser i Windows (Ctrl+Win+Enter): på `/forslag`, gå til kortet for MOT-210 med «▲ Forverret: 9 → 11 uker» med piltastene. Skriv ned det skjermleseren leser. Slå av skjermleseren. | NFR-6, R7 (epic 5) | Det skjermleseren leser, føres ordrett i resultatet. Steget er godkjent hvis både retningen (forverret) og begge tallene (9 og 11) kommer fram. Mangler noe, er det R7, som er godtatt som kjent begrensning. | OK 2026-12-13 `fecd289`, godkjent av Thobias («Det funker») etter to forsøk. Ordrett kopiert med Caps Lock+Ctrl+X, inn i kortet: «Meldinger (3: 1 forverret) region, kobling, Hovedmotor (import) (MOT-210)». Linja med «Forverret: 9 → 11 uker» ble ikke kopiert |

## Nettversjon på Render (6.2)

Story 6.2. NFR-8, FR-1, FR-2, AD-8, AD-12. Nettversjonen bygges fra `Dockerfile` og [render.yaml](../render.yaml) i repoets rot. Oppsettet gjøres én gang av Thobias. Tjenesten opprettes fra `main` i originalrepoet via den offentlige URL-en, uten GitHub-appen (vedtak 3 i specen, endret 2026-12-13 og 2026-12-14), og stegene prøves i en ekte nettleser på <https://redballexpress.no>. Utrullingen er ikke automatisk: etter hver fletting til `main` trykker Thobias **Manual Deploy → Deploy latest commit** øverst til høyre på tjenestens side.

### Oppsett

| Steg | Hvor | Handling | Resultat |
| --- | --- | --- | --- |
| A. Konto | render.com, **Get Started** øverst til høyre | Logg inn med **GitHub** og godta tilgangen. Fyll ut skjemaet. Det trengs ikke kort. | Gjort 2026-12-13 |
| B. GitHub | Dashboard, **New → Blueprint**, så **Configure account** under lista over repoer | På GitHub: velg **IBE160-2026**, **Only select repositories** og **G31-navelsaker**. Knappen heter **Request**, fordi bare eieren av organisasjonen kan installere. Eieren godkjenner under **Organization → Settings → GitHub Apps**. Etterpå står G31-navelsaker i lista i Render. | Forespurt 2026-12-13. Ikke godkjent 2026-12-14, så C bruker den offentlige URL-en (vedtak 3) |
| C. Tjenesten | Dashboard, **New → Blueprint**, feltet for offentlig repo-URL på siden «Create a new Blueprint Instance» | Lim inn `https://github.com/IBE160-2026/G31-navelsaker` og gå videre. Navn `redballexpress`. Under branch: `main`. **Blueprint Path** `render.yaml`. Lista over endringer viser én webtjeneste, Free, Frankfurt, og domenet `redballexpress.no`. Trykk **Deploy Blueprint** og vent til tjenesten står som **Live**. Les av adressen øverst på tjenestens side (`https://redballexpress.onrender.com`, eller med et suffiks hvis navnet var tatt). | Gjort 2026-12-14 fra `f8fce3e`. Blueprinten heter «RedBallExpress». Adressen er `https://redballexpress.onrender.com`, uten suffiks |
| D. Miljøvariabler | Tjenesten, **Environment** i venstremenyen | `RBE_SESSION_SECRET` har en verdi som Render har laget (ikke kopier den noe sted). `RBE_HTTPS_ONLY` er `true`. `RBE_FIXTURE_PATH` er `/app/testdata/testfartoy-v1/input.json`. `RBE_DATABASE_URL` er `sqlite:////app/backend/data/rbe.db`. Det finnes ingen andre `RBE_`-variabler. | OK 2026-12-14: de fire variablene, ingen andre `RBE_`-variabler |
| E. Domenet | domene.no (der domenet er kjøpt), innlogget, **Kundeområde → Domenenavn**, klikk datoen eller statusen i raden (navnet åpner parkeringssiden), så **Administrer → DNS** i venstremenyen. Siden heter «Edit Zone - redballexpress.no». Poster legges til med **Add Record** og **Confirm** | Slett alle `A`- og `AAAA`-poster for `redballexpress.no` og `www`. Legg til `A` for `redballexpress.no` med verdien `216.24.57.1`, og `CNAME` for `www` med verdien fra C (`redballexpress.onrender.com`). Gå så til tjenesten i Render, **Settings → Custom Domains**, og trykk **Verify** ved begge domenene. Det kan ta en stund før DNS er oppdatert. Når de står som verifisert, har Render laget sertifikatene. | Gjort 2026-12-14. Begge domenene står som **Verified** og **Certificate Issued** |

### Steg

| Steg | FR | Forventet | Resultat |
| --- | --- | --- | --- |
| 1. Åpne `https://redballexpress.no/api/health` i adressefeltet. Har tjenesten sovet, kan det ta opptil et minutt. | NFR-8 | `{"status":"ok"}`. Hengelåsen i adressefeltet viser et gyldig sertifikat. | OK 2026-12-14 (`f8fce3e`) |
| 2. Åpne `https://redballexpress.no` og logg inn med `demo`/`demo`. | FR-1 | Innloggingssiden, så startsiden med menylinjen. (`test_frontend_static.py`) Skjermbildet `docs/media/2026-12-14-innlogging-pa-nett.png` er innloggingssiden på `https://redballexpress.no`, tatt i et privat vindu i Edge. | OK 2026-12-14 (`f8fce3e`) |
| 3. Trykk F12, fanen **Application** (i Edge et ikon som ligner et vindu, med navnet når musa holdes over), **Cookies** i venstremenyen og `https://redballexpress.no`. Se på raden `rbe_session`. | FR-1 | Kryss i kolonnene **HttpOnly** og **Secure**, og **SameSite** er `Lax`. (`test_auth.py`: `test_ad12_https_only_gives_secure_cookie`) | OK 2026-12-14 (`f8fce3e`) |
| 4. Velg **Bestillingsforslag og meldinger** i menyen og trykk «Kjør MRP» ved overskriften. | FR-9 | «Bestillingsforslag (19)», med MOT-210 øverst, som lokalt i steg 3–4 under «Bestillingsforslag og meldinger». | OK 2026-12-14 (`f8fce3e`) |
| 5. Skriv `https://redballexpress.no/mrp/MOT-210` i adressefeltet og trykk F5. | FR-15 | MRP-tabellen for MOT-210, ikke en feilside. Ingen ny innlogging. (`test_frontend_static.py`: dyp lenke) | OK 2026-12-14 (`f8fce3e`) |
| 6. Åpne `https://redballexpress.no/api/finnes-ikke`. | NFR-8 | `{"detail":"Not Found"}`, ikke appen. (`test_frontend_static.py`: funn 1 fra PR #39) | OK 2026-12-14 (`f8fce3e`) |
| 7. Velg **MPS og lager** i menyen, trykk «Tilbakestill til testdata …» nederst på siden, og «Tilbakestill» i dialogen. | FR-3 | Grønn «✓ Testdata er lastet inn på nytt.» under boksen, og «Siste kjøring» er borte. | OK 2026-12-14 (`f8fce3e`) |
| 8. Skriv `http://redballexpress.no` (med http, uten www) i adressefeltet. | NFR-8 | Adressen blir `https://redballexpress.no`. | OK 2026-12-14 (`f8fce3e`) |
| 9. Skriv `http://www.redballexpress.no` (med http og www) i adressefeltet. | NFR-8 | Adressen blir `https://redballexpress.no`. | OK 2026-12-14 (`f8fce3e`) |
| 10. Åpne `https://redballexpress.onrender.com` (adressen fra C). | NFR-8 | Samme app. | OK 2026-12-14 (`f8fce3e`) |
| 11. Velg **MPS og lager** i menyen. Trykk «Endre» på GIR-220 i tabellen «Lagerbeholdning», skriv 0 og trykk Enter. | NFR-8 | GIR-220 viser 0. | OK 2026-12-14 (`f8fce3e`) |
| 12. I Render: tjenesten **redballexpress**, **Manual Deploy** øverst til høyre, **Restart service**. Vent til tjenesten står som **Live**. Åpne så `https://redballexpress.no/plan` og logg inn hvis du blir bedt om det. | NFR-8 | GIR-220 har 1 i «Lagerbeholdning» igjen, fordi filsystemet er tomt etter omstarten og dataene er nullstilt til scenario A. | OK 2026-12-14 (`f8fce3e`) |

**Funn 2026-12-14, første forsøk på steg 11–12:** Steg 11 og 12 ventet først 20 minutter uten trafikk, slik at tjenesten skulle sovne. GIR-220 ble satt til 0 kl. 14:09. Etter ventetiden lastet `/plan` på 2 sekunder, og GIR-220 viste fortsatt 0, så tjenesten hadde ikke sovet. Loggen i Render viste `GET /` flere ganger i minuttet fra adresser utenfor Render, mest sannsynlig roboter som skanner nye domener etter at sertifikatet ble laget. Slik trafikk holder tjenesten våken, og vi styrer den ikke. Thobias valgte derfor å teste nullstillingen med en omstart i stedet for dvale, og README lover ikke lenger at tjenesten sovner.

## Ren maskin (SM-3)

Story 6.3. SM-3, NFR-1, NFR-2. README følges ordrett på en annen Windows-PC enn den appen er utviklet på, uten prosjektet installert (vedtak 1 i specen, endret 2026-12-14 fordi Windows-sandkasse krevde administratortilgang). Reglene øverst i testplanen gjelder ikke her: det finnes ingen database eller innlogging før prøven. Git, uv og Node installeres før klokka starter (vedtak 2). Bruk bare kommandoene under «Oppstart» og «Tester og kvalitetssjekk» i README. Trengs et råd fra «Feilsøking», for eksempel ved «os error 5» eller kjørepolicyen i PowerShell, føres det som en hindring. Hindringer rettes i README, og stegene som berøres, prøves på nytt.

**Prøvd:** 2026-12-14 av Thobias, på en annen PC med Windows 11 Home (merket ikke oppgitt). Klonet commit `a9e2a4e`.

### Forberedelse (uten klokke)

| Steg | Forventet | Resultat |
| --- | --- | --- |
| F1. Åpne PowerShell (Start → skriv «PowerShell» → Enter). Kjør `cd ~` og `dir`. | Det finnes ingen mappe `G31-navelsaker`. Finnes den, slett den før du går videre. | Ingen mappe. Ingenting av Git, uv eller Node var installert. |
| F2. Samme PowerShell: `git --version`. | Et versjonsnummer. Får du «not recognized», åpner du <https://git-scm.com/downloads> i nettleseren, laster ned Git for Windows (64-bit) og installerer med standardvalgene. | Installert. |
| F3. Samme PowerShell: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 \| iex"` | `everything's installed!`. Har PC-en uv fra før, er det greit. | Installert. |
| F4. Nettleseren: åpne <https://nodejs.org/en/download>, velg versjon 26 (LTS), last ned **Windows Installer (.msi)** og installer med standardvalgene. | Installasjonen fullføres. Har PC-en Node 26 fra før, hopper du over steget. | Installert. |
| F5. Lukk PowerShell og åpne en ny (den gamle har ikke den nye PATH). Kjør `git --version`, `uv --version`, `node --version` og `npm.cmd --version`. | Fire versjonsnumre, og Node begynner på `v26`. Skriv dem i resultatet. | git 2.56.1, uv 0.13.15, node v26.15.0, npm 11.21.3. |

### Steg (med klokke)

Start stoppeklokka rett før steg 1. Skriv tiden på klokka i kolonnen «Tid» når forventet resultat vises. Klonen legges i hjemmemappa (`C:\Users\<navn>`), som har en kort sti. Ligger hjemmemappa i OneDrive, føres det som hindring.

| Steg | Forventet | Tid | Resultat |
| --- | --- | --- | --- |
| 1. PowerShell fra F5: kjør de to kommandoene under «Oppstart» i README, men med `-b story/6-3-readme-for-sensor` etter `git clone` (vedtak 4). Etter flettingen klones `main` uten `-b`, som i README. | `cd G31-navelsaker` virker, uten feil fra git. | 2:08 | OK. |
| 2. Samme PowerShell (terminal 1): kjør kommandoene under «Terminal 1 — backend». | `Application startup complete` i terminal 1. Ingen feil utenom advarselen om tilfeldig sesjonsnøkkel. | ca. 4:25 | OK. |
| 3. Åpne en ny PowerShell (terminal 2), `cd G31-navelsaker` og `cd frontend`, og kjør `npm.cmd install`. | `added … packages` og ledeteksten tilbake. | 8:40 | Hindring 1: `npm install` stoppet med «running scripts is disabled». `npm.cmd install` virket. |
| 4. Terminal 2: `npm.cmd run dev`. | `Local: http://localhost:5173/` | 9:15 | OK med `npm.cmd run dev`. |
| 5. Nettleseren: åpne <http://localhost:5173> og logg inn med `demo`/`demo`. | Startsiden med menylinjen. | 10:25 | OK. |
| 6. Åpne en ny PowerShell (terminal 3), `cd G31-navelsaker\backend`, og kjør `uv run python -m pytest`. | Siste linje sier `passed`, uten `failed`. Skriv antallet i resultatet. | 13:10 | 1080 passed. |
| 7. Terminal 3: `cd ..\frontend` og `npm.cmd run test`. | `Tests … passed`, uten `failed`. Skriv antallet i resultatet. | 14:30 | 31 testfiler, 409 tester passed (med `npm.cmd run test`). |
| 8. Se på tiden etter steg 7. | Under 15 minutter. | – | 14:30, under 15 minutter. Mest tid i steg 3 (ca. 4 min med hindringen) og steg 6 (pytest 60 s). |

### Hindringer

Står ingenting i tabellen etter prøven, skrives «(ingen)» i første rad.

| Hindring | Steg | Rettet i README | Prøvd på nytt |
| --- | --- | --- | --- |
| 1. `npm install` i PowerShell stoppet med «running scripts is disabled on this system». Windows 11 Home har kjørepolicyen `Restricted` som standard. README hadde tipset først etter `npm run dev`, mens feilen kom ved `npm install`. | 3, også 4 og 7 | Ja: linje rett over npm-kommandoene i «Oppstart» om å skrive `npm.cmd` i PowerShell på Windows, og samme merknad i «Tester og kvalitetssjekk». | Ja, 2026-12-14 etter `git pull` (`931b9a0`), med bare README: `npm.cmd install` virket. `npm.cmd run dev` ble først glemt (Thobias: «Jeg gjorde nok bare feil»), deretter `Local: http://localhost:5173/` og innlogging OK. |
