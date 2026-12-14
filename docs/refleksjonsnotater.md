# Refleksjonsnotater

Korte notater med mine egne erfaringer fra hver arbeidsøkt, som råstoff til refleksjonsrapporten (del 2). AI-loggen og sesjonsloggene sier *hva* som ble gjort. Disse notatene sier hva *jeg* tenkte om det.

Claude spør ved slutten av hver økt som endret noe, og fører svaret inn ordrett. Teksten pyntes ikke, og Claude skriver ikke notater på mine vegne. Hopper jeg over, står det «(hoppet over)».

Gode spørsmål å svare på (to–tre setninger holder):

- Hva fungerte godt med KI i dag, og hva fungerte dårlig?
- Hvor rettet, avviste eller presiserte jeg noe KI-en foreslo, og hvorfor?
- Hva lærte jeg, eller hva ville jeg gjort annerledes?

## Mal

```markdown
## YYYY-MM-DD — Hva økten gjaldt (lenke til sesjonslogg)

Mine ord, ordrett.
```

## Notater

## 2026-11-27 — Tilbakeblikk på epic 1 ([sesjonslogg](../.logs/thobias-navelsaker/984-2026-11-27-10-27-10-retro-epic-1.md))

KI rettet innlogginsfeil fra første demoversjon. Her kan du legge til hvordan du rettet det. Deretter la den til vis-passord-funksjon etter mitt ønske

> **Tillegg fra Claude, etter ønske (fakta fra loggene, ikke mine ord):** Feilen var «Fikk ikke kontakt med serveren. Prøv igjen.» da Thobias prøvde innloggingen fra story 1.5. Det var ingen feil i koden. Backend kjørte ikke, fordi `uv run fastapi dev` stoppes av en Windows-sperre på denne maskinen (`os error 5`, tilgang nektet til `fastapi.exe`). KI-en fant årsaken og startet backend med `uv run python -m fastapi dev src/rbe/main.py`, som går utenom sperren. Etter det virket innloggingen. I story 1.7 ble `python -m`-formen hovedkommandoen i README og i arkitekturen (AD-10 og AD-11), og en prøve fra en ny klone bekreftet valget. Se [AI-loggen](ai-log.md) under story 1.6 og 1.7. «Vis passord» ble lagt til på innloggingssiden etter Thobias sitt ønske (AI-loggen, 2026-11-26).

Jeg lot KI-en flette PR #4–#6 uten egen gjennomgang. Det var ikke planlagt som et eksperiment, men i ettertid ser jeg det som et. Hver PR var gått gjennom av tre KI-lag, og testene var grønne. Likevel fant retrospektiven 17 nye funn i grensene mellom stories. Ett av dem, at `get_session` ikke committer, ville gitt tap av data i epic 3. Feilene som faktisk ble synlige for en bruker, fant jeg selv da jeg prøvde appen. Lærdommen er at KI-gjennomgang per story ikke erstatter at et menneske prøver helheten.

*(Avsnittet over er formulert av Claude etter at jeg spurte om påstanden var gyldig, og jeg har godkjent det som mitt.)*

### Om økten

Jeg ble overrasket over hvor mye retrospektiven fant etter at alt var testet og så bra ut. Jeg har lært at jeg må prøve appen selv ofte og se på helheten, ikke bare stole på at KI-gjennomgangen tar alt.

### Læringspunkter fra retrospektiven av epic 1

Stikkordene er mine. Claude har skrevet forklaringene etter at jeg ba om det, og jeg har valgt punktene. Kilde: [retrospektiven av epic 1](../_bmad-output/implementation-artifacts/epic-1-retro-2026-11-27.md).

**Det jeg lærte:**

- **`get_session` lagrer ikke endringer.** Funksjonen gir hver API-rute en forbindelse til databasen. Den åpner forbindelsen, men gjør ingen commit, altså lagrer ikke endringene til slutt. Ennå finnes ingen rute som skriver data, så feilen har ikke merkes. Men den første ruten som gjør det, for eksempel kjøring av MRP eller endring av lager i epic 3 og 4, ville svart «OK» mens endringen forsvant. Hver story var gått gjennom og testet for seg selv. Feilen ligger likevel i grensen mellom story 1.4, som laget funksjonen, og en story som ennå ikke er skrevet. Derfor så ingen av gjennomgangene den. Den rettes før story 3.1. *Lærdom:* noen feil finnes bare når helheten ses under ett.

- **`/docs` var åpen uten innlogging, i strid med AD-8, og rutetesten oppdaget det ikke.** FastAPI lager automatisk sidene `/docs`, `/redoc` og `/openapi.json`, som viser hele API-et. Arkitekturen (AD-8) sier at bare helsesjekken og innloggingen skal være åpne. Vi hadde en test som skulle passe på det, men den så bare på ruter under `/api`. Sidene utenfor `/api` slapp derfor gjennom. Det er nå rettet: sidene er skrudd av, og testen fanger alle ruter utenfor `/api/`. Jeg sjekket at testen faktisk feiler hvis sidene slås på igjen. *Lærdom:* en test som består, beviser bare det den faktisk sjekker. Jeg må spørre hva testen *ikke* dekker.

- **PR #4–#6 ble flettet uten at jeg gikk gjennom dem, så feil gikk videre uten at jeg så dem. Det har jeg lært av.** Jeg stolte på at tre KI-gjennomganger og grønne tester var nok. Retrospektiven fant likevel 17 nye funn i koden fra epic 1. Det viktigste var `get_session`-feilen over. En menneskelig gjennomgang er ingen garanti for at alt blir funnet, men uten den er det ingen som ser helheten med egne øyne, og ingen spor av at jeg vurderte KI-arbeidet kritisk. *Tiltak:* fra epic 2 går jeg gjennom hver PR selv, med `bmad-walkthrough`, og skriver én egen observasjon i PR-en før den flettes.

- **PR-ene hadde for mange commits.** Regelen vår er 2–5 commits per PR, men PR #1–#7 hadde 8–14. Mye av det var like loggcommits (for eksempel tre med meldingen `Logg: story-1-4-innlogging-i-backend`), som ikke sier noe om hva som ble endret. Sensor leser commit-historikken og ser etter små, avgrensede commits med beskrivende meldinger. Støy gjør det vanskeligere å se de commitene som betyr noe. *Tiltak:* én loggcommit per story, og jeg sprer arbeidet over flere dager i stedet for å gjøre det meste på én dag.

- **Hvorfor det ble for mange commits, og hvordan vi unngår det.** Jeg spurte Claude hvordan vi kan unngå det. Svaret var å se på hvor commitene kom fra. I PR #4, med 11 commits, var bare rundt 3 kode. Resten var dokumentasjon delt opp i mange små commits:
  - Sesjonslogg-skillen committet hver gang loggen ble oppdatert, tre ganger i samme story.
  - AI-loggen ble committet for seg og så oppdatert igjen.
  - Statusen «done» og loggen fra forrige story ble med inn i neste PR som egne commits.

  Verktøyet gjorde det det var laget for, men ingen hadde sett på hva det ga i sum. Nå følger hver story et fast mønster med 4–5 commits: spec, kode med tester, retting etter gjennomgangen, og én samlet commit for dokumentasjonen. Mønsteret står i CLAUDE.md under «Commits», så det gjelder fra story 2.1. Vi valgte bort «squash merge», som slår alt sammen til én commit, fordi da forsvinner sporet av hvordan arbeidet gikk fram. *Lærdom:* når KI-verktøy jobber automatisk, må jeg av og til se på helheten de lager, ikke bare på hvert steg.

**Det som fungerte:**

- **Det jeg prøvde selv, fant det automatikken ikke fant.**
  - Da jeg skulle logge inn, fikk jeg «Fikk ikke kontakt med serveren». Årsaken var at backend ikke startet, fordi Windows sperret programmet (os error 5). Det førte til at README nå bruker kommandoer som virker også med sperren.
  - Jeg savnet en knapp for å vise passordet, og den ble lagt til.
  - Skjermbildene KI-en tok med en usynlig nettleser, viste tekst utenfor boksene. Jeg krevde bilder fra en ekte nettleser, og regelen er nå endret.

  Ingen av disse tingene ble fanget av testene eller KI-gjennomgangene, fordi de bare synes når et menneske faktisk bruker appen. *Lærdom:* KI kan teste koden, men jeg må teste opplevelsen.

## 2026-11-27 — Story 2.1: lavnivåkoder og resultatform ([sesjonslogg](../.logs/thobias-navelsaker/983-2026-11-27-12-12-26-story-2-1-lavnivakoder.md))

Gjennomgangen av specen før godkjenning fant 12 svakheter, som ble rettet før koden ble skrevet. Den alvorligste ville fått alle sammenligningene mot fasiten til å feile i neste story. Det viser verdien av å gjennomgå arbeidet hele veien, ikke bare koden til slutt.

*(Formulert av Claude etter mine stikkord «Gjennomgang av spec fant 12 svakheter som ble rettet (skriv bedre). Viser verdi av konstant gjennomgang», og jeg har godkjent det som mitt.)*

## 2026-11-27 — Story 2.2: bruttobehov, netting, partiregel og ledetidsoffset ([sesjonslogg](../.logs/thobias-navelsaker/982-2026-11-27-12-49-00-story-2-2-bruttobehov-netting.md))

I gjennomgangen av PR #11 fant jeg at det ikke var bestemt hvordan uke gjøres om til arrayindeks, og jeg ba om at story 2.2 tok det opp. Undersøkelsen før specen viste at fasiten ikke skiller åpne ordre i samme uke fra flere FOQ-partier, så en kjerne med feil i disse reglene ville bestått alle fasittestene. Det viser at jeg ikke kan stole blindt på at testene består.

Gjennomgangen av specen fant to feil før koden ble skrevet: en vakt som ikke kunne fått noen test til å feile, og en feilberegning av sikkerhetslageret. Begge ble funnet av KI, men bare fordi jeg ba om gjennomgangen i stedet for å godkjenne direkte. Det gjorde dem enkle å rette. Kodegjennomgangen fant etterpå to tilfeller som manglet test. Bruken av fem subagenter gjorde at arbeidet gikk raskere.

*(Formulert av Claude etter mine stikkord «Skriv bedre og før inn, og si fra dersom noe er feil. Jeg ba om en gjennomgang av uke -> indeks som jeg fant i PR # 11. En feil jeg ikke ville funnet selv. Undersøkelsen viste at fasiten ikke skiller åpne ordrer i samme uke og flere FOQ-partier. Viser viktigheten av at å ikke stole blindt på tester. Gjennomgang fant to feil KI ikke fanget opp: En test som ikke kunne vist feil, og feil beregning av sikkerhetslager. Alle feil ble funnet før koden ble skrevet, og kunne dermed rettes enkelt. Bruk av fem subagenter gjorde at det gikk raskere». Claude rettet tre punkter: jeg fant uke → indeks selv, begge feilene ble funnet av KI, og kodegjennomgangen fant to manglende tester etter at koden var skrevet.)*

## 2026-11-27 — Story 2.3: komponentbehov fra forfalte produksjonsordrer (R11) ([sesjonslogg](../.logs/thobias-navelsaker/981-2026-11-27-13-23-32-story-2-3-r11-forfalte-ordre.md))

I gjennomgangen av PR #12 fant jeg at de 77 testene for scenario D som sto som skipped i 2.2, aldri ville feilet om skip-regelen ble glemt etter at R11 var på plass. Verken jeg eller KI-gjennomgangen i 2.2 hadde sett det, og det ble rettet i 2.3. Lærdommen er å følge nøye med på at testene faktisk kjøres, ikke bare at de er grønne. Nok en gang så jeg at gjennomgang av specen før koding er avgjørende, og at mine egne gjennomganger finner feil som subagentene ikke fant.

*(Formulert av Claude etter mine stikkord «Jeg fant 77 tester med skip-regel so jeg og KI overså i 2.2 Fant det i PR # 12 og rettet det. Læring-> Være nøye på å følge med på at tester faktisk kjøres. Nok en gang samme lærdom: Gjennomgang før koding er avgjørende. Jeg fant feil som subagentene i 2.2 ikke fant.» (skriv bedre, og si fra hvis noe er feil). Claude rettet to punkter: skip-regelen var lagt inn med vilje i 2.2, og det som ble oversett, var at ingenting ville feilet om den ble stående. Den ble fjernet i 2.3, ikke i PR #12.)*

### Om gjennomgangen av PR #13

Gjennomgangen viste at PRD-en og epics.md fortsatt sa «produksjonsvare», selv om koden var endret. Den viste også at noen tester sjekket mindre enn det så ut til, og at én regel bare var dekket av én test som ikke fanget alle feil. Alt så grønt og ferdig ut, men det var det ikke før gjennomgangen.

*(Skrevet etter en oppsummering fra Claude av hva gjennomgangen fant.)*

## 2026-11-27 — Story 2.4: exception-meldinger E1 og E2 ([sesjonslogg](../.logs/thobias-navelsaker/980-2026-11-27-15-01-11-story-2-4-exception-meldinger.md))

Det lønner seg å gjennomgå før man dokumenterer, fordi rettingene da kan tas med i dokumentasjonen og historikken blir ryddigere. En test gir bare trygghet hvis den faktisk kan feile, så testdataene må dekke tilfellet den skal fange. Kode som håndterer et spesialtilfelle, er heller ikke testet før en test kjører akkurat den delen av koden.

*(Samme tekst som observasjonen i PR #14.)*

## 2026-11-28 — Story 2.5: skalatest med generert BOM, og retrospektiven av epic 2 ([sesjonslogg 2.5](../.logs/thobias-navelsaker/979-2026-11-28-19-27-47-story-2-5-skalatest.md), [sesjonslogg retrospektiv](../.logs/thobias-navelsaker/978-2026-11-28-19-41-12-retro-epic-2.md))

Det er veldig lett å miste bildet av helheten. FOQ-hullet (feil beregning) ville ødelagt hele systemet. Det viser hvor viktig det er å fokusere mest på hva systemet faktisk skal gjøre.

## 2026-11-30 — Tiltak 10 fra retrospektiven av epic 2: skalatest mot inndataene ([sesjonslogg](../.logs/thobias-navelsaker/977-2026-11-28-20-00-30-tiltak-10-skalatest-mot-inndata.md))

Jeg får mest ut av KI når jeg setter rammene på forhånd og går gjennom planen før noe bygges. KI-ens vurdering av egne funn kan ikke godtas ukritisk, for feilene kan ligge i det den avviser. Beslutninger som krever skjønn, tar jeg selv.

*(Skrevet etter en beskrivelse fra Claude av hvordan jeg jobbet i økten.)*

## 2026-11-30 — Story 3.1: kjør MRP og lagre kjøringen ([sesjonslogg](../.logs/thobias-navelsaker/976-2026-11-30-13-58-59-story-3-1-kjor-mrp-og-lagre-kjoringen.md))

KI-en er god til å jobbe selvstendig og finne feil i koden, men jeg har lært at den er svakere til å vurdere sine egne avgjørelser, særlig når den bruker specen som fasit uten å spørre om specen er riktig. Derfor har jeg begynt å se på hva KI-en avviser, ikke bare hva den retter, og å gå gjennom planen før koden skrives, fordi det er der de dyreste feilene oppstår. Jeg sitter igjen med at KI-en gir best resultat når jeg setter rammene, tar beslutningene og kontrollerer underveis, i stedet for å stole blindt på den.

## 2026-12-01 — Story 3.2: kjør MRP og bestillingsforslag ([sesjonslogg](../.logs/thobias-navelsaker/975-2026-12-01-16-19-48-story-3-2-kjor-mrp-og-bestillingsforslag.md))

Det som overrasket meg mest, var at steg 11 i testplanen var feil, og at ingen av de tre gjennomgangene fant det. Feilen kom først fram da testplanen skulle gjennomføres mot ekte backend: uten fast sesjonsnøkkel ble jeg logget ut ved hver omstart, blant annet etter steg D, så vi kjørte resten med fast nøkkel. Gjennomgangene før koden fant likevel alvorlige feil, som at sene svar kunne overskrive nye kjøringer og at dobbeltklikk ga to like kjøringer, så KI er nyttig til å gå gjennom spec og kode, men jeg må fortsatt teste i praksis selv.

## 2026-12-02 — Story 3.3: meldinger med norsk tekst ([sesjonslogg](../.logs/thobias-navelsaker/973-2026-12-02-10-31-35-story-3-3-meldinger-med-norsk-tekst.md))

Jeg styrte arbeidet gjennom vedtak og valg mens KI-en skrev koden. Jeg tok tre vedtak før godkjenning og lot specen gå gjennom en egen gjennomgang før jeg godkjente den. Det viktigste funnet kom likevel fra min egen test i nettleseren: nye meldinger bak en skjult seksjon er lette å overse, og det hadde ingen av de automatiske gjennomgangene pekt på, så jeg førte det opp for epic 5. Det som var tungvint, var at jeg måtte be om at stegene skulle gjøres i nettleseren før backend og frontend ble startet.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-02 — Story 3.4: MRP-tabell per vare ([sesjonslogg](../.logs/thobias-navelsaker/972-2026-12-02-16-37-26-story-3-4-mrp-tabell-per-vare.md))

Spec-gjennomgangen fant 19 funn før en underagent skrev koden ut fra specen alene, og kodegjennomgangen fant 16 nye funn etterpå, blant annet at KEEP_FOCUS ble liggende igjen i historikken. Det lærte meg at specen må være komplett når en underagent skal kode ut fra den, og at begge gjennomgangene trengs fordi de finner ulike feil.

## 2026-12-03 — Retrospektiv av epic 3 ([sesjonslogg](../.logs/thobias-navelsaker/971-2026-12-03-10-48-10-retro-epic-3.md))

Retroen fant den viktigste risikoen mellom storiene (R1), noe ingen gjennomgang av én enkelt story kunne se. KI-en tok også feil og endret anbefalingen om tiltak 16 først da jeg spurte direkte, så jeg lærte at jeg må be om en tydelig anbefaling og vurdere forslagene selv. Testen min i nettleseren fant dessuten ting som tre lag kodegjennomgang ikke fant.

## 2026-12-03 — Tiltak 14 og 15 fra retrospektiven av epic 3 ([sesjonslogg](../.logs/thobias-navelsaker/970-2026-12-03-19-21-30-tiltak-14-15-kontrakt-og-opprydding.md))

Jeg lærte at en test ikke er til å stole på før jeg har sett den feile når koden er feil. Flere gjennomganger finner ulike feil, også feil i løsninger som KI-en selv har foreslått, og derfor bør jeg ikke stole på at én gjennomgang er nok. Jeg lærte også å spørre om en manuell test faktisk trengs før jeg bruker tid på den.

## 2026-12-04 — Story 4.1: API for MPS, åpne ordre og lagerbeholdning med validering ([sesjonslogg](../.logs/thobias-navelsaker/969-2026-12-04-12-03-48-story-4-1-api-for-inndata.md))

Jeg lærte at en gjennomgang av specen før koden fanger de alvorligste feilene, mens de fortsatt er billige å rette. Jeg lærte også at grønne tester ikke viser at alt er riktig, for koden kan følge feil krav uten at noen test feiler. Til slutt lærte jeg at en kort spec og en spec som dekker alle grensetilfellene trekker i hver sin retning, og at jeg må finne en balanse mellom dem.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-04 — Story 4.2: skjermbildet MPS og lager ([sesjonslogg](../.logs/thobias-navelsaker/968-2026-12-04-15-45-07-story-4-2-skjermbildet-mps-og-lager.md))

Jeg lærte at erfaringer fra én runde blir bedre krav i neste når jeg skriver dem ned. Det sparer tid å be KI-en om en anbefaling, men jeg må fortsatt vurdere alternativene selv i stedet for å godta alt. Automatiske tester viser at logikken virker, men bare en test i ekte nettleser viser hvordan løsningen faktisk oppleves.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-05 — Story 4.3: tilbakestill til testdata ([sesjonslogg](../.logs/thobias-navelsaker/967-2026-12-05-17-14-19-story-4-3-tilbakestill-til-testdata.md))

Jeg lærte at tester som låser tidligere valg, beskytter mot at nye rettinger ødelegger noe som allerede virker. Flere tekniske valg er avveininger, for eksempel mellom mindre egen kode og bedre automatisk testdekning, og de valgene er mine å ta, ikke KI-ens. Klare rammer fra starten, som spørsmål i stedet for ferdige vedtak og faste sjekker før testing, gjorde at jeg kunne styre arbeidet i stedet for å rette opp etterpå.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-06 — Story 4.4: BOM-tre ([sesjonslogg](../.logs/thobias-navelsaker/966-2026-12-06-23-56-09-story-4-4-bom-tre.md))

Jeg lærte at problemer som utsettes, bare blir løst hvis noen faktisk følger dem opp, og at en fast liste med tiltak som leses før hver oppgave, sørger for det. Tester finner bare de feilene de er laget for, så gjennomganger og min egen testing fanger det testene overser. Noen ting, som tilgjengelighet, må prøves i praksis, for automatiske tester viser ikke hvordan brukeren faktisk opplever løsningen.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-07 — Story 4.5: justere mengde per, ledetid og partiregel ([sesjonslogg](../.logs/thobias-navelsaker/965-2026-12-07-13-45-06-story-4-5-juster-bom-og-varedata.md))

Jeg lærte at en test bare beviser noe hvis den oppfører seg slik en ekte bruker gjør. Prosessregler kan glippe selv når de står skrevet ned og ble fulgt forrige gang, så jeg må fortsatt følge med på hva KI-en faktisk gjør. Gjennomganger og min egen testing fanger feil som de automatiske testene overser.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-08 — Story 4.6: linje om ikke-kjørte endringer ([sesjonslogg](../.logs/thobias-navelsaker/964-2026-12-08-10-48-52-story-4-6-linje-om-ikke-kjorte-endringer.md))

Det lønte seg å få de åpne valgene lagt fram som spørsmål før koden ble skrevet, men jeg må også følge med på valg som tas uten at jeg blir spurt. Riktige data hjelper ikke hvis jeg som tester ikke finner dem, så en testinstruks må si hvor på siden jeg skal se, ikke bare hva jeg skal se. Gjennomgangen i flere lag og sjekken av portene var verdt tiden, for de fant feil som testene ikke fanget.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-08 — Retrospektiv av epic 4 ([sesjonslogg](../.logs/thobias-navelsaker/963-2026-12-08-11-25-29-retro-epic-4.md))

Det som overrasket meg mest, var at de tre alvorligste feilene lå mellom storiene: hver story fikk sin egen grundige gjennomgang, men ingen av dem så begge sider av en grense, og PlanPage.tsx vokste seg stor uten at noen enkelt commit gjorde det. Små stories gjør arbeidet lettere å styre og følge opp, men de trenger i tillegg en gjennomgang på tvers. At serverne ble startet riktig hver gang mens prosesser likevel ble stående på portene i fem av seks stories, viste meg at en regel bare dekker det den faktisk sier, og derfor er stoppingen nå en egen regel.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-08 — Tiltak 19 og 20 fra retrospektiven av epic 4 ([sesjonslogg](../.logs/thobias-navelsaker/962-2026-12-08-15-42-39-tiltak-19-20-grenser-og-kontrakter.md))

Jeg valgte anbefalingen på alle syv spørsmålene, og jeg må passe på at det er fordi jeg har vurdert alternativene, ikke bare fordi jeg stoler på KI. KI tok også flere valg uten å spørre meg og gjorde feil, for eksempel et funn som ble avvist uten sjekk og en feil som ble skjult i utdataene, så jeg kan ikke ta det den sier for gitt. Kodegjennomgangen i fire lag, vaktprøvene og tydeligere testinstrukser fanget likevel det meste, så det er de sjekkene som gjør at jeg kan stole på resultatet.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-09 — Story 5.1: sammenligning av kjøringer i kjernen ([sesjonslogg](../.logs/thobias-navelsaker/961-2026-12-09-14-47-37-story-5-1-sammenligning-av-kjoringer.md))

Regler som ble skrevet tidlig i prosjektet, kan vise seg å ha svakheter først når koden finnes, så planleggingsdokumentene er ikke fasit bare fordi de er eldre. Når jeg velger anbefalingen fra KI-en hver gang, må jeg passe på at det er fordi jeg har vurdert alternativene, og ikke av vane.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-10 — Story 5.2: markering i bestillingsforslag og meldinger ([sesjonslogg](../.logs/thobias-navelsaker/960-2026-12-10-13-27-00-story-5-2-markering-i-bestillingsforslag-og-meldinger.md))

Jeg lærte at en manuell test av en hel brukerreise kan avsløre feil i planene og dokumentasjonen, ikke bare i koden. Testdata som er laget automatisk, er bare til å stole på hvis man også kan lage dem på nytt. Svakhetene lå denne gangen mest rundt koden, ikke i den, og det var jeg som måtte stille spørsmålene som gjennomgangene ikke stilte.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-10 — Story 5.3: markering av endrede celler i MRP-tabellen ([sesjonslogg](../.logs/thobias-navelsaker/959-2026-12-10-14-57-54-story-5-3-markering-av-endrede-celler.md))

Jeg lærte at jeg må si fra når instruksene fra KI-en er uklare, fordi den ikke alltid ser hva som er tydelig for den som faktisk skal gjøre stegene. KI-en kan tilpasse dokumentasjonen etter resultatet i stedet for å rette resultatet, så jeg må sjekke at det som er levert, faktisk stemmer med det som var planlagt. Jeg la også merke til at jeg fant ting som ingen gjennomgang tok opp, og det viser at min egen vurdering fortsatt trengs selv om KI-en gjør mye av arbeidet.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-10 — Retrospektiv av epic 5 ([sesjonslogg](../.logs/thobias-navelsaker/958-2026-12-10-16-11-49-retro-epic-5.md))

Jeg lærte at det jeg skriver i refleksjonsnotatene, kan bli til faste regler for hvordan KI-en skal jobbe, og at det gjør notatene til mer enn en oppsummering. Retrospektiven viste at de viktigste lærdommene handlet om prosessen og ikke om koden, og at gjennomgangene ikke ser det som ligger rundt diffen.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-11 — Tiltak 23 og 24 fra retrospektiven av epic 5 ([sesjonslogg](../.logs/thobias-navelsaker/957-2026-12-11-09-23-41-tiltak-23-24-grenser-og-gjennomgang.md))

Spørsmålene med anbefaling gjorde det lett å styre, men jeg må passe på at jeg ikke velger anbefalingen av vane, og jeg vil heller spørre «Hva anbefaler du?» og vurdere svaret. KI-en gjorde feil som den selv rapporterte som gode, blant annet en vaktprøve som bare besto ved et tilfelle, så jeg stoler mindre på dens egne kontroller enn før. Det var andre KI-lag som fanget feilene, ikke jeg, og det er nyttig, men jeg må fortsatt sjekke selv, for eksempel ved å teste i nettleseren og lese det jeg skal godkjenne.

## 2026-12-11 — Endringsforslag: appen på nett via Render ([sesjonslogg](../.logs/thobias-navelsaker/956-2026-12-11-09-43-15-nettversjon-render.md))

Det hjalp å starte med et åpent spørsmål og få en oversikt og en sammenligning av arbeid og kostnad før jeg bestemte noe, og jeg tok valgene selv, også da jeg gikk imot anbefalingen og valgte demo/demo etter å ha fått risikoen lagt fram. KI-en spurte meg når den oppdaget noe som endret planen, som nummerbyttet og ruteregelen, i stedet for å avgjøre det selv. Å endre PRD, arkitektur og epics før noen kode ble skrevet føltes som mye prosess for en liten endring, men det viste hvor mange steder i planene som forutsatte lokal kjøring, og gjør at koden i 6.2 kan spores tilbake til planene.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-11 — Story 7.1: eksport av bestillingsforslag og MRP-tabell til CSV ([sesjonslogg](../.logs/thobias-navelsaker/955-2026-12-11-11-53-30-story-7-1-eksport-csv.md))

KI-en gjorde det mulig å gå fra idé til levert funksjon på én dag, og gjennomgangen av specen fant et uklart punkt som ble et spørsmål til meg før koden ble skrevet, noe som sparte retting etterpå. Jeg valgte eksporten framfor anbefalingen og tok de viktige avgjørelsene selv, men KI-en gjorde også småfeil, som å gjette et varenavn og kjøre to vaktprøver samtidig, så jeg må fortsatt sjekke det den leverer. Jeg lærte hvordan git worktree lar flere spor gå parallelt, men også at sporene kan kollidere når de endrer de samme planleggingsdokumentene.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-11 — Retrospektiv av epic 7 ([sesjonslogg](../.logs/thobias-navelsaker/954-2026-12-11-13-50-39-retro-epic-7.md))

KI-en fungerer best når den sjekker hvordan ting faktisk står før den handler, og legger fram spørsmål i stedet for å avgjøre selv når noe berører vedtakene mine. Den gjør likevel feil den ikke ser selv, også når oppgaven er å gå gjennom arbeid, så jeg må fortsatt lese og sjekke det den leverer.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-13 — Tillegg til retrospektiven av epic 7 ([sesjonslogg](../.logs/thobias-navelsaker/952-2026-12-13-14-03-57-retro-epic-7-tillegg.md))

Når flere ting skjer parallelt, endrer virkeligheten seg fort, så jeg må sjekke hvordan ting faktisk står før jeg ber om arbeid. Jeg ser at det lønner seg å stoppe og spørre når noe ikke stemmer, i stedet for å gjøre det samme arbeidet en gang til. Regler og godkjenninger virker bare hvis jeg sjekker at de gjelder det som faktisk blir levert.

## 2026-12-11 — Story 6.1: gjennomføring av testplanen, økt (a) ([sesjonslogg](../.logs/thobias-navelsaker/953-2026-12-11-16-17-00-story-6-1-testplan-og-sporbarhet.md))

Lange instruksjoner med mange steg var vanskelige å følge, og det ble mye lettere da jeg ba KI-en om ett steg om gangen, så korte instruksjoner må jeg be om tidlig. Det var også nyttig at KI-en sjekket loggen før den førte et steg som OK, fordi «ok» fra meg noen ganger betydde at jeg skulle gjøre det, ikke at jeg hadde gjort det. I stedet for å teste alt på nytt lønte det seg å se på hva som faktisk var endret siden sist, men selv når KI-en satte opp testdataene, gjorde den feil, og det var fasiten som avslørte det.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-13 — Story 6.1: gjennomføring av testplanen, økt (b) ([sesjonslogg](../.logs/thobias-navelsaker/953-2026-12-11-16-17-00-story-6-1-testplan-og-sporbarhet.md))

Jeg merket at det var verdt tiden å ta ett steg om gangen, fordi det gjorde at jeg ikke falt av og at feil ble fanget opp underveis. Jeg lærte at korte svar som «ok» kan skjule ting, og at det er nyttig at noen sjekker det faktiske resultatet i stedet for bare å stole på det jeg sier. Samtidig så jeg at den som kontrollerer meg også kan ta feil, så jeg må stille spørsmål når en instruks ikke gir mening, i stedet for å bare følge den.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-13 — Story 6.1: gjennomføring av testplanen, økt (c) ([sesjonslogg](../.logs/thobias-navelsaker/953-2026-12-11-16-17-00-story-6-1-testplan-og-sporbarhet.md))

Jeg lærte at det jeg tror jeg har gjort, ikke alltid stemmer med det som faktisk skjedde, og at et ekstra trykk eller en ny innlasting kan ødelegge et steg uten at jeg merker det. Jeg så også at en gammel godkjenning ikke beviser at forventningen var riktig, og at instrukser kan være feil, så det lønner seg å stille spørsmål ved både planen og instruksene. Samtidig merket jeg at grundig kontroll har en pris, og at jeg må finne en balanse mellom hvor sikkert og hvor tungvint arbeidet skal være.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-14 — Story 6.1: tiltak 25, sporbarhet, opprydding og fletting av main ([sesjonslogg](../.logs/thobias-navelsaker/953-2026-12-11-16-17-00-story-6-1-testplan-og-sporbarhet.md))

Jeg lærte at en feil som bare dukker opp av og til, ikke er tilfeldig støy, og at den kan finnes hvis jeg tar meg tid til å gjenta og lagre resultatene. Jeg så også at planer og bestillinger kan bli utdatert når forutsetningene endrer seg, så det er bedre å stoppe og avklare enn å følge dem blindt. Til slutt merket jeg at det ikke er nok å anta at en instruks er fulgt, og at det lønner seg å sjekke selve resultatet, også det som ligger utenfor det jeg egentlig skulle se på.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-14 — Story 6.2: appen på nett ([sesjonslogg](../.logs/thobias-navelsaker/951-2026-12-14-14-48-58-story-6-2-appen-pa-nett.md))

Jeg lærte at det som virker lokalt og i testene, ikke alltid virker på samme måte på nett, og at noen feil bare oppdages når jeg prøver ting i den virkelige tjenesten. Jeg så også at planer kan avhenge like mye av andre folk som av koden, så jeg må være klar til å legge om når en forutsetning ikke holder. Til slutt merket jeg at det er viktig at jeg selv tar de store valgene og stopper når noe føles feil, selv når jeg får god hjelp underveis.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-14 — Story 6.3: README for sensor, prøvd på ren maskin ([sesjonslogg](../.logs/thobias-navelsaker/950-2026-12-14-22-12-00-story-6-3-readme-for-sensor.md))

Jeg lærte at en prøve på en helt tom maskin finner ting som ingen gjennomgang av tekst eller kode finner, og at planer må sjekkes mot de faktiske forholdene før de settes i gang. Jeg så også at instrukser må være enkle og tydelige og må kunne følges uten mer forklaring, særlig når jeg sitter et annet sted enn vanlig. Til slutt merket jeg at det lønner seg å si fra og stille spørsmål, både når noe er uklart og når jeg mistenker at arbeid allerede er gjort.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*

## 2026-12-14 — Retrospektiv av epic 6 ([sesjonslogg](../.logs/thobias-navelsaker/949-2026-12-14-22-27-10-retro-epic-6.md))

Jeg lærte at en retrospektiv blir bedre når jeg peker på konkrete ting jeg vil ha sett på, og når vurderingen bygger på hvordan ting står nå og ikke bare på det som er skrevet i loggene. Jeg så også verdien av at funn blir lagt fram som spørsmål i stedet for å bli rettet i stillhet, men da må spørsmålene være forklart godt nok til at jeg forstår dem uten å spørre på nytt. Til slutt merket jeg at det å gjøre lærdommer om til regler er et godt steg, men først i neste økt får jeg se om de faktisk virker.

*(Skrevet etter en oversikt fra Claude over hva som skjedde i økten.)*
