# Plan: Møblering, katalog og etasjer

Skrevet 6. desember 2026. Planen gjelder omleggingen av Vaktrommet fra en ferdig innredet avdeling til en avdeling spilleren møblerer selv, med en katalog av møbler som kan selges.

## Målet

Spilleren skal eie avdelingen sin: plassere møbler fritt på et rutenett i alle rom, velge maling, gulv og belysning, og bygge huset oppover etasje for etasje uten noe sluttpunkt. Møblene skal kunne lages i stort antall til lav kostnad, og de kosmetiske tingene skal kunne bli en viktig inntektskilde.

## Det som er bestemt

- **Rutenett.** Møbler dekker hele ruter og snus i 90 grader.
- **Alle rom kan møbleres fritt**, med påkrevde ting per romtype (seng i beboerrom, medisinskap i medisinrom).
- **Egne fasonger, ikke bare farger.** Hver stilfamilie har egne former. Omfarging er et tillegg, ikke hovedinnholdet.
- **Vår egen stil.** 2.5D i samme uttrykk som vaktrommet, med tydelige silhuetter og mange småting. Ingen navn i bildet.
- **Ingen slutt.** Hver overlevering gir en ny etasje. Avdelingstypene går på omgang.
- **Riggen skal tåle 10 000 møbler** fra første dag. Lanseringen trenger rundt 200–250.

## Prinsipper

1. **Pynt gir aldri spillfordel.** Det som kjøpes for penger påvirker ikke bemanning, trivsel eller tilsyn.
2. **Et møbel er for alltid.** Når noen eier det, kan det ikke fjernes eller endres slik at det går i stykker. Hver oppskrift har fast ID og et format vi støtter videre.
3. **Møbler er data.** En oppskrift beskriver form, fotavtrykk og punkter. Nye møbler skal kunne legges ut uten ny utgivelse av spillet.
4. **Det usikre testes først.** Butikk og betaling bygges ikke før vi vet at møbleringen er morsom.
5. **Ingen lykkehjul, bytting eller chat.**

## Fasene

### Fase 0 – Prøverom

**Status 7. desember 2026:** bygd og tilgjengelig under «Prøverom» på avdelingsfanen. Venter på utprøving på mobil før vi avgjør veien videre.

Ett beboerrom på rutenett. Formålet er å teste det som er usikkert før resten bygges.

- Rutenett i rommet (om lag 4 × 6 ruter) med plassering, snuing, flytting og fjerning med finger og mus.
- Oppskriftsformat for møbler: deler, fotavtrykk i ruter, og punkter for sitte, ligge og lys.
- Tre nye byggeklosser: sylinder, skrå/avsmalnende boks og uttrukket profil.
- Motoren snur møbler i fire retninger selv.
- 15–20 møbler i tre stilfamilier (seng, stol, nattbord, lampe, kommode i hver).
- En beboer som finner veien rundt møblene, setter seg og legger seg.
- Løsning for innsyn når høye møbler står foran.
- Kontaktark som spillet lager selv: hvert møbel i fire retninger, dag og natt, med figur.
- Rommets innredning lagres.

**Ferdig når:** du har møblert rommet på mobil og vi har målt hvor lang tid et møbel tar å lage. Her avgjør vi om vi går videre som planlagt.

### Fase 1 – Hele avdelingen på rutenett

- Alle rom og korridoren på rutenett.
- Påkrevde ting per romtype, og en tydelig beskjed når et rom ikke virker (mangler seng, sperret dør).
- Alle figurer finner vei på rutenettet. Faste gangruter fjernes.
- Dagens innredning blir standardsettet alle starter med.
- Maling, tapet og gulv per rom, bygd på mønstergeneratorer.
- Lagring og migrering av eksisterende spill (ny `STATE_VERSION`).
- Ytelsen holdes: mellomlager per rom, slik at bare rommet som endres tegnes på nytt.

**Ferdig når:** en hel avdeling kan møbleres om, lagres og lastes, og døgnrytmen, måltidene og ringesnorene virker som før.

### Fase 2 – Katalog og innhold

- Katalog som datafiler med ID, stilfamilie, romtyper, kilde og pris.
- Møbler lastes ved behov, ikke som del av selve spillet.
- Automatisk kontroll av hvert møbel: fotavtrykk, punkter, fire retninger, dag og natt, miniatyr.
- Delebibliotek (bein, rygger, armlener) og stilregler.
- Lanseringskatalog: fire–fem stilfamilier med rundt 25 møbler hver, pluss småting og veggting.
- Lag på lag: tepper, småting oppå møbler, veggting.
- Ting som gjør noe når du trykker på dem.
- Butikk i spillet med søk, filtre og serier, betalt med kaffekopper.
- Lager for møbler du eier, men ikke har satt ut.
- Uniformer, kopper og navneskilt til de ansatte.

**Ferdig når:** to spillere som starter likt ender med avdelinger som ser tydelig forskjellige ut.

### Fase 3 – Utbygging og etasjer

- Start med en liten avdeling. Nye rom bygges på tomter og låser opp funksjoner.
- Flaskehalsen (rom, bemanning, måltider) vises samlet.
- Overlevering gir ny etasje. Gamle etasjer driftes av seg selv, gir en liten fast inntekt og kan besøkes.
- Huset vises utenfra og vokser.
- Bare etasjen du ser på simuleres med figurer.

### Fase 4 – Det som gir grunn til å komme tilbake

- Årshjulet: jul, påske, 17. mai og sankthans med pynt som kommer tilbake hvert år.
- Samlinger som gir et merke når de er komplette.
- Minnehylla: beboernes personlige gjenstander, koblet til dilemmaene.
- Fotomodus og besøk hos kolleger, uten chat.
- Småhendelsene fra vaktrommet flyttes ut på avdelingen.

### Fase 5 – Konto og betaling

- Konto, slik at det du eier følger deg mellom enheter og overlever et nytt spill.
- Eierskap lagres på tjener, ikke i spillfilen.
- Kjøp av pakker med synlig pris, og en klubb med månedlig serie.
- Angrerett, merverdiavgift og vilkår for digitalt innhold.

Denne fasen krever valg og avtaler jeg ikke kan gjøre alene: betalingsleverandør, om spillet skal i App Store og Google Play, og priser.

### Fase 6 – Drift

Fast takt med nye serier, for eksempel én i uka, og sesongpakker i forkant av høytidene.

## Rekkefølgen og hvorfor

Fase 0 kommer først fordi den er liten og tester alt som kan velte planen. Fase 1 og 2 gir selve produktet. Fase 3 og 4 gir plass til flere møbler og grunn til å komme tilbake, og dermed etterspørsel. Betaling kommer sist, men alt den trenger – faste ID-er, eierskap og katalogformat – ligger i fase 0 til 2.

## Åpne valg

| Valg | Når det må tas | Min anbefaling |
|---|---|---|
| Skal nærbildet av vaktrommet beholdes? | Før fase 1 | Pensjoner det og flytt hendelsene ut på avdelingen. Et vaktrom du møblerer selv kan ikke ha et fast nærbilde. |
| Hvilke stilfamilier først? | I fase 0 | Furuhytte, teak fra 60-tallet og bestemors stue. De har mest ulik silhuett. |
| Hva er gratis og hva koster? | Før fase 2 | Standardsettet og årshjulet er gratis. Nye serier koster kaffekopper eller penger. |
| Web, appbutikk eller begge? | Før fase 5 | Web først. Appbutikkene tar 15–30 % og krever egne kjøpsløsninger. |
| Enkeltkjøp, pakker eller klubb? | Før fase 5 | Klubb og pakker. Småkjøp spises av gebyrer. |

## Risiko

- **Plassering med finger på små skjermer.** Testes i fase 0.
- **Rom som slutter å virke.** Løses med påkrevde ting og en tydelig beskjed, ikke ved å nekte spilleren å flytte.
- **Innsyn.** Høye møbler foran kan skjule rommet bak. Testes i fase 0.
- **Ensartethet.** Mange møbler som ser like ut oppleves som ett. Motgrepet er stilfamilier med egne former og kuratering.
- **Antall betalende.** Produksjonskostnaden er lav, så inntekten avhenger av hvor mange som spiller. Riggen bør tåle flere språk senere.
- **Løftet om at møbler varer.** Oppskriftsformatet må være gjennomtenkt før katalogen vokser.

## Utenfor planen

Bytting og markedsplass, chat og åpne rom, lykkehjul og lootbokser, og fri plassering uten rutenett.
