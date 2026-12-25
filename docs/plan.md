# Plan for Vaktrommet

Sist endret 25. desember 2026. Erstatter møbleringsplanen fra 6. desember.

## Hva spillet er

**Et koselig, endeløst spill om å ta vare på mennesker og gjøre et hus til sitt eget.** Omsorg og innredning er hovedsaken. Turnus, fag og drift er rammen som gjør spillet ekte og skiller det fra andre koselige spill.

Vi regner med at flest kvinner kommer til å spille, mange av dem i helse og omsorg. Det betyr ikke at spillet skal se ut som et «jentespill». Det betyr at eierskap, stell, stil og mennesker man blir glad i, veier tyngre enn konkurranse.

## Det som er bestemt

- **Omsorg først.** Beboernes historier og rommene deres er det man møter når man åpner spillet.
- **Endeløst.** Det finnes ingen siste oppgradering og ingen siste etasje.
- **2.5D med ekte detaljer** i alle rom. Ingen navn i bildet. Møbler skal ha ulike fasonger, ikke bare ulike farger.
- **Rutenett.** Møbler dekker hele ruter og snus i 90 grader.
- **Møbler er data** med fast ID. Det noen eier, varer.
- **Økonomien bygges inn fra første dag**, og testes av en robot som spiller lenge.

## Den endeløse økonomien

### Hva som var galt

En simulert, flittig spiller hadde kjøpt alt etter 33 timers drift. Etter 40 dager satt spilleren med 642 millioner kroner og ingenting å bruke dem på. I spill som blir for dyre, møter man en vegg. Her møtte man et tomrom. Begge deler gjør at folk slutter.

### Reglene

1. **Tre mål innen rekkevidde til enhver tid:** ett om minutter, ett om timer, ett om dager.
2. **Priser måles i egen inntjening**, ikke i kroner. Neste husprosjekt skal koste timer, aldri uker.
3. **Varige bonuser legges sammen, de ganges ikke.** Da vokser inntekten jevnt, og prisene kan følge etter uten å løpe fra.
4. **Noe nullstilles aldri.** Huset, møblene og historiene følger spilleren.
5. **Alt overskudd har et sted å gå.** Penger som hoper seg opp er et varseltegn.

### Lagene

| Lag | Varer | Tar slutt? |
|---|---|---|
| Avdelingens oppgraderinger | Én avdeling | Ja, med vilje. Det er gøy å bli ferdig. |
| Overlevering og renommé | For alltid | Nei |
| **Husets fellesprosjekter** | For alltid | Nei, ingen øverste nivå |
| Møbler, maling og tapet | For alltid | Nei, katalogen vokser og nye rom må innredes |
| Beboernes historier | For alltid | Nei, nye hovedpersoner flytter inn |

### Tallene

Ventetid på neste nivå av et husprosjekt, for en spiller som overleverer jevnlig:

| Etter | Nivå | Ventetid |
|---|---|---|
| 1 dag | 11 | 2 timer |
| 1 uke | 33 | 4 timer |
| 1 måned | 85 | 6 timer |
| 1 år | 602 | 9 timer |

Testene i `src/engine/economy.test.ts` feiler hvis ventetiden passerer 14 timer i løpet av tre år, hvis det blir for lett, eller hvis en simulert spiller går mer enn tre timer uten å kunne kjøpe noe varig.

## Hvorfor noen skal ville bruke penger – også etter et år

| Kjøp | Hvorfor det alltid er verdt noe | Status |
|---|---|---|
| **Ekstravakt** (tid) | Gir timer av egen inntjening. Fire timer er like mye verdt dag 3 som dag 300, og omtrent ett husprosjekt. | Finnes, betales med kaffekopper |
| **Møbelserier** | Nye serier jevnlig, og nye rom å innrede for hver etasje. | 80 møbler finnes, 18 av dem koster kaffekopper |
| **Klubben** (måned) | Egen serie hver måned, lengre drift når man er borte, lagrede turnuser. | Finnes som «Avdelingsleder Pluss», mangler serien |
| **Tilsynspasset** (sesong) | Ny sti hver måned. Belønningene følger egen inntjening. | Finnes |
| **Byggelag** | Flere husprosjekter samtidig. | Planlagt |
| **Fortellinger** | Nye hovedpersoner med egne møbler og kapitler. | Tre hovedpersoner finnes. Historiene er gratis |
| **Klær og uniformer** | Man ser seg selv og de ansatte hele tiden. | Finnes |

Spilleren skal ha lyst til å bruke penger fordi det gir noe fint eller sparer tid, ikke fordi spillet er ubehagelig uten. Det er også det som holder lengst: den som angrer på et kjøp, kjøper ikke igjen.

### Grenser vi setter selv

- **Ønskene til beboerne kan alltid oppfylles med gratis ting.**
- **Topplista kan ikke kjøpes.** Poeng fra ekstravakter og pass teller ikke lenger med. Det som gjenstår, er at kjøpt tid kan gi oppgraderinger tidligere, og de gir høyere drift. Det må avklares før betaling åpnes.
- **Pris i kroner vises ved siden av kaffekopper.** Forbrukermyndighetene i EU og Norge krever at prisen på det man kjøper med spillvaluta også vises i ekte penger.
- **Ingen tilfeldige kjøp for penger.** Se neste punkt.

### Fagutlysning er endret

Fagutlysning var tilfeldig rekruttering betalt med kaffekopper. Fra juni 2026 gir betalte, tilfeldige belønninger 16-årsgrense hos PEGI, og tidsbegrensede tilbud gir 12-årsgrense. Nå viser den tre søkere, og spilleren velger én. Man ser hva man betaler for.

## Fasene

### Fase 1 – Én beboer helt ferdig (bygget, skal prøves på folk)

- Astrid flytter inn på et ekte rom på avdelingen, med esker, ønsker og en historie i fem kapitler.
- Alle beboerrom ligger på rutenettet og kan innredes. Endringene vises på avdelingskartet.
- Maling, tapet og gulv per rom.
- Møbler kjøpes for driftsmidler. Noen særstykker koster kaffekopper.
- Klokka plager deg ikke mens du innreder. Tiden får du igjen etterpå.
- Husets fellesprosjekter.

**Ferdig når:** fem til åtte personer i målgruppen har spilt det, og vi har sett om de smiler når Astrid ser rommet sitt.

### Fase 2 – Deg selv og hverdagen (bygget, skal prøves på folk)

- Egen figur med hår og klær, som går rundt på avdelingen. Uniformer til de ansatte.
- Stell med hendene, gaver fra beboerne og en avdelingskatt.
- Halvard og Grete, med historier som griper inn i Astrids.
- 23 romønsker fra de andre beboerne, uten slutt.
- Hagen vokser rundt huset og følger årstidene.
- Roligere start, og bilder av rommet før og etter.

**Gjenstår:** eget kontor å innrede, og en rolig innstilling der turnus og avvik går mer av seg selv.

### Fase 3 – Hele huset

- Fellesrommene på rutenettet. Nærbildet av vaktrommet pensjoneres, og småhendelsene flyttes ut på avdelingen.
- Etasjer: en overlevert avdeling blir stående med beboerne og innredningen sin, og kan besøkes.
- Byggelag, og huset sett utenfra.

### Fase 4 – Klar for lansering

- Konto, og eierskap lagret på tjener.
- Betaling med pris i kroner, angrerett og vilkår.
- Siste avklaring om topplista: skal kjøpt tid kunne gi oppgraderinger tidligere?
- Lanseringskatalog på 200–250 møbler, og butikk med søk og serier.
- Årshjulet: jul, påske, 17. mai og sankthans.

Betaling kommer sist, men skal være klar **før** spillet lanseres bredt. Avtale med betalingsleverandør, priser og vilkår må dere ta.

### Fase 5 – Drift

En ny serie i fast takt, og en ny hovedperson omtrent hver måned.

## Åpne valg

| Valg | Når | Min anbefaling |
|---|---|---|
| Skal ekstravakter telle for topplista på noen måte? | Før fase 4 | Nei. Egen liste for dem som ikke har kjøpt tid, eller en grense per uke |
| Web, appbutikk eller begge? | Før fase 4 | Web først |
| Hva koster klubben? | Før fase 4 | Prøv 59 kr i måneden, som i dag |
| Øvre grense for kjøp per måned? | Før fase 4 | Ja, satt høyt og synlig. Det bygger tillit. |

## Risiko

- **Følelsene bærer ikke.** Hvis folk ikke bryr seg om Astrid, hjelper det ikke med flere møbler. Derfor testes det først.
- **Beboerne er for flyktige.** Vanlige beboere blir bare i to til fire timer ekte tid. Hovedpersoner bor fast.
- **Antall betalende.** Å lage innhold er billig. Inntekten avhenger av hvor mange som spiller og blir.
- **Plassering med finger på små skjermer** er bare prøvd med simulert berøring.

## Utenfor planen

Bytting og markedsplass, chat og åpne rom, lykkehjul og lootbokser, og fri plassering uten rutenett.
