import type { CareKind } from '@/types'

/**
 * Små stunder. De dukker opp av seg selv, haster aldri og kan ikke gjøres feil.
 * Lar man dem ligge, venter de. Hver av dem gir hjerter, og hjertene blir til
 * gaver fra beboerne – uten noe siste nivå.
 */
export interface CareDef {
  kind: CareKind
  /** Kort navn på stunden. */
  name: string
  /** Det beboeren sier eller gjør når du kommer. */
  asks: string[]
  /** Hva hendene skal gjøre. */
  how: string
  gesture: 'stryk' | 'hold' | 'dra' | 'trykk' | 'velg'
  /** Når på døgnet det passer. */
  when: 'dag' | 'kveld' | 'alltid'
  thanks: string[]
}

export const CARE: Record<CareKind, CareDef> = {
  haar: {
    kind: 'haar',
    name: 'Gre håret',
    asks: ['«Det er visst noen som kommer på besøk i dag.»', '«Jeg når ikke bak selv lenger.»', '«Se på denne sveisen. Den har vært i krig.»', '«Mor gredde det alltid hundre ganger før vi skulle legge oss.»'],
    how: 'Stryk børsten gjennom håret',
    gesture: 'stryk',
    when: 'dag',
    thanks: ['«Nå kjenner jeg meg selv igjen.»', '«Du har lette hender.»', '«Kan du ta litt til? Bare litt.»', '«Si meg, ser jeg ikke ti år yngre ut?»', 'Øynene er lukket hele veien.', '«Slik hadde jeg det da jeg møtte ham.»'],
  },
  te: {
    kind: 'te',
    name: 'Noe varmt å drikke',
    asks: ['«Jeg har frosset på hendene siden i går.»', '«Er det kaffe igjen, eller er det bare te?»', 'Koppen på bordet er tom, og kald.', '«Tre skjeer sukker. Ikke si det til noen.»'],
    how: 'Hold for å skjenke, og slipp når koppen er full',
    gesture: 'hold',
    when: 'alltid',
    thanks: ['«Sterk nok til at skjea står.»', '«Den koppen har fulgt meg i førti år.»', '«Sitt litt, da. Du rekker det.»', 'Begge hendene rundt koppen. Lenge.', '«Du husket sukkeret.»', '«Den første slurken er best.»'],
  },
  teppe: {
    kind: 'teppe',
    name: 'Bre på teppet',
    asks: ['«Føttene er som isklumper.»', 'Dyna har sklidd ned på gulvet igjen.', '«Kan du bre på meg? Slik man gjorde før.»', '«Det trekker fra vinduet i kveld.»'],
    how: 'Dra teppet oppover',
    gesture: 'dra',
    when: 'kveld',
    thanks: ['«Helt opp til haka. Sånn.»', '«Nå kan natta bare komme.»', '«God natt, vennen.»', 'Et lite smil, og så er lyset slukket.', '«Du kan la døra stå på gløtt.»', '«Jeg sover bedre når det er du som er her.»'],
  },
  negler: {
    kind: 'negler',
    name: 'Lakke neglene',
    asks: ['«Den rosa. Eller nei, den røde. Vi er vel ikke døde.»', '«Søsteren min lakket meg alltid før dansen.»', '«Tror du man kan ha slikt i min alder?»', '«Hold du flaska, så holder jeg stille.»'],
    how: 'Trykk på én negl om gangen',
    gesture: 'trykk',
    when: 'dag',
    thanks: ['Hånda holdes opp mot lyset fra vinduet.', '«Vent til de ser dette i kveld.»', '«Rødt kler meg. Det har det alltid gjort.»', '«Ikke en eneste på utsiden!»', '«Nå må jeg jo ha på meg perlene også.»', '«Jeg kommer til å peke på alt i hele dag.»'],
  },
  krem: {
    kind: 'krem',
    name: 'Smøre hendene',
    asks: ['«Huden er blitt som papir.»', '«Disse hendene har vasket mange klær.»', '«Det er lenge siden noen holdt dem.»', '«Den som lukter lavendel, om du har den.»'],
    how: 'Stryk rolig over hånda',
    gesture: 'stryk',
    when: 'alltid',
    thanks: ['«Du er varm på hendene.»', '«Ikke slipp helt ennå.»', '«Nå lukter jeg som en hage.»', '«Takk. Det var ikke bare kremen.»', '«Mor hadde slike hender som deg.»', 'Ingen av dere sier noe. Det trengs ikke.'],
  },
  prat: {
    kind: 'prat',
    name: 'En liten prat',
    asks: [],
    how: 'Velg hva du svarer',
    gesture: 'velg',
    when: 'alltid',
    thanks: [],
  },
}

export const CARE_ORDER: CareKind[] = ['haar', 'te', 'teppe', 'negler', 'krem', 'prat']

/** Prater. Begge svarene er gode; de gir bare hvert sitt svar tilbake. */
export const TALKS: { ask: string; options: [text: string, reply: string][] }[] = [
  { ask: '«Hva spiste du til middag i går? Og ikke si knekkebrød.»', options: [['Knekkebrød', '«Jeg visste det. Kom hit i morgen, så får du halve min.»'], ['Noe ordentlig', '«Bra. Da slipper jeg å mase.»']] },
  { ask: '«Er det torsdag i dag, eller føles det bare slik?»', options: [['Det føles slik for meg også', '«Da er vi to. Da er det torsdag.»'], ['Skal vi si det?', '«Ja. Torsdager har jeg alltid likt.»']] },
  { ask: '«Jeg var redd for hunder til jeg var førti. Så fikk jeg en.»', options: [['Hva het den?', '«Løytnant. Han var redd for katter.»'], ['Hva skjedde?', '«Han la seg på føttene mine. Det var det.»']] },
  { ask: '«Kan du kunsten å la være å gjøre noe?»', options: [['Nei', '«Sett deg. Se ut av vinduet. Første leksjon.»'], ['Jeg øver', '«Godt. Du er bedre enn i forrige uke.»']] },
  { ask: '«Jeg drømte at jeg syklet ned bakken hjemme. Uten hender!»', options: [['Hvordan gikk det?', '«Fort! Og helt fint.»'], ['Gjorde du det på ordentlig?', '«Hver dag. Mor visste det ikke.»']] },
  { ask: '«Hva er det fineste du har sett i dag?»', options: [['Lyset på fjorden', '«Jeg så det også. Det var der i to minutter.»'], ['Deg', '«Tullebukk.» Men ørene blir røde.']] },
  { ask: '«Den nye frisyren til naboen. Skal vi si noe, eller skal vi la være?»', options: [['Vi lar være', '«Klokt. Jeg klippet henne selv.»'], ['Vi sier at den er fin', '«Den er jo det. På en måte.»']] },
  { ask: '«Jeg har skrevet et brev. Jeg vet ikke om jeg skal sende det.»', options: [['Vil du lese det for meg?', 'Det tar tre minutter. Etterpå slikkes konvolutten igjen.'], ['Legg det i skuffen til i morgen', '«Det sa mor også. Hun hadde stort sett rett.»']] },
  { ask: '«Hvorfor går alle så fort her?»', options: [['Vi har mye å gjøre', '«Ja. Men du går saktere når du går inn hit. Det har jeg sett.»'], ['Jeg har ikke tenkt over det', '«Prøv å gå som en katt i ettermiddag.»']] },
  { ask: '«Hører du den lyden? Det er regn på taket. Best på loftet.»', options: [['Bodde du på et loft?', '«Fem søsken i to senger. Vi hørte alt.»'], ['Vi kan åpne vinduet litt', 'Dere hører på regnet til kaffen er kald.']] },
  { ask: '«Jeg vant en strikkekonkurranse i 1971. Ingen spør om det.»', options: [['Hva strikket du?', '«En vott. Bare én. Den var perfekt.»'], ['Gratulerer!', '«Takk! Det var på tide.»']] },
  { ask: '«Tror du de døde ser oss?»', options: [['Noen ganger tror jeg det', '«Jeg vinker for sikkerhets skyld.»'], ['Jeg vet ikke', '«Ikke jeg heller. Men jeg rydder litt før jeg legger meg.»']] },
  { ask: '«Vet du hva jeg savner? Å bære noe tungt.»', options: [['Hva slags?', '«Melkespann. Unger. Noe som trengte meg.»'], ['Du kan bære meg', 'Latteren høres helt ut i gangen.']] },
  { ask: '«De sier jeg gjentar meg selv. Har jeg fortalt om båten?»', options: [['Fortell en gang til', '«Den var blå. Eller, den ble blå.»'], ['Ja, og jeg liker den', '«Da tar vi den fra midten.»']] },
]

/** Det en beboer forteller når dere har blitt kjent. Ett minne om gangen. */
export const MEMORIES = [
  'Lærte seg å svømme etter å ha falt fra brygga. To ganger samme dag.',
  'Danset seg gjennom et par sko på én sommer.',
  'Var den første i bygda som kjørte motorsykkel.',
  'Har spart på hvert eneste julekort siden 1962.',
  'Kjente igjen alle kyrne på stemmen.',
  'Skrev dikt i smug, og brente dem. Angrer på det ene.',
  'Smuglet en kattunge hjem i en lue.',
  'Sto på ski til skolen og fikk skjenn for vått ullskjørt.',
  'Har aldri likt kaffe, og aldri sagt det til noen.',
  'Møtte sin store kjærlighet i køen på posten.',
  'Kan fortsatt hele katalogen fra skobutikken utenat.',
  'Malte huset gult mens resten av gata var hvit.',
  'Sendte en flaskepost i 1955. Fikk svar i 1983.',
  'Har plukket multer på et sted ingen får vite om.',
  'Sang i kor i førti år, alltid på bakerste rad.',
  'Vant en gris på basar, og lot den leve.',
  'Bygde en båt på kjøkkenet. Den kom ikke ut døra.',
  'Tok nattoget til Paris for å spise frokost.',
  'Har en søster som fortsatt skylder penger fra 1959.',
  'Lagde bryllupskake til halve bygda, og aldri til seg selv.',
  'Så nordlyset fra taket med ei venninne som ikke lever lenger.',
  'Kan plystre så hunder i tre gårder kommer.',
  'Reddet et lam i snøstorm. Lammet fikk navnet Bamse.',
  'Har alltid en femtilapp i salmeboka, i tilfelle.',
]
