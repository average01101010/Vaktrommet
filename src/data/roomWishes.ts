import type { Wish } from './stories'

/**
 * Små ønsker fra alle de andre beboerne. De tar aldri slutt: når ett er
 * oppfylt, har noen andre kommet på noe. Ingen av dem krever kaffekopper.
 */
export interface RoomWish {
  id: string
  /** Det beboeren sier. */
  ask: string
  wish: Wish
  wishText: string
  hint: string
  thanks: string
}

export const ROOM_WISHES: RoomWish[] = [
  { id: 'utkikk', ask: '«Kunne stolen stått ved vinduet? Da ser jeg hvem som kommer.»', wish: { k: 'vindu', item: { kind: 'stol' } }, wishText: 'En stol ved vinduet', hint: 'Løft stolen og sett den i en av rutene ved vinduet.', thanks: '«Se der. Nå vet jeg hvem som kommer for sent på jobb.»' },
  { id: 'leselys', ask: '«Jeg leser best med lyset over skulderen.»', wish: { k: 'inntil', item: { kind: 'stol' }, by: { kind: 'lampe' } }, wishText: 'En stol rett ved en lampe', hint: 'Stolen og lampa skal stå i ruter som rører hverandre.', thanks: '«Endelig ser jeg hvem som er morderen.»' },
  { id: 'sengelampe', ask: '«Jeg liker å lese litt før jeg sovner. Femten sider, minst.»', wish: { k: 'inntil', item: { kind: 'seng' }, by: { kind: 'lampe' } }, wishText: 'En lampe ved senga', hint: 'Sett lampa i en rute som rører ved senga.', thanks: '«Det ble litt mer enn femten. Det ble hele boka.»' },
  { id: 'sol', ask: '«Planta strekker seg mot døra. Den tror visst at det er der sola er.»', wish: { k: 'vindu', item: { kind: 'plante' } }, wishText: 'En plante ved vinduet', hint: 'Sett planta i en av rutene ved vinduet.', thanks: '«Den har rettet seg opp alt. Det skulle ryggen min også ha gjort.»' },
  { id: 'hagestol', ask: '«Hjemme satt jeg alltid ved siden av hortensiaen.»', wish: { k: 'inntil', item: { kind: 'stol' }, by: { kind: 'plante' } }, wishText: 'En stol ved siden av en plante', hint: 'Stolen og planta skal stå i ruter som rører hverandre.', thanks: '«Nå har jeg noen å prate med som ikke avbryter.»' },
  { id: 'besok', ask: '«Søsteren min kommer på søndag. Vi er begge for gamle til å stå.»', wish: { k: 'antall', item: { kind: 'stol' }, n: 2 }, wishText: 'To steder å sitte', hint: 'Det skal stå to stoler i rommet.', thanks: '«Hun ble i fire timer. Vi rakk nesten halve slekta.»' },
  { id: 'vokser', ask: '«Det er noe eget med et rom der noe vokser.»', wish: { k: 'antall', item: { kind: 'plante' }, n: 2 }, wishText: 'To planter', hint: 'Det skal stå to planter i rommet.', thanks: '«Jeg har gitt dem navn. Du får gjette hvem som er deg.»' },
  { id: 'skritt', ask: '«Fysioterapeuten sier at jeg må gå mer. Hvor da?»', wish: { k: 'gulvplass', item: { kind: 'seng' }, w: 2, d: 3 }, wishText: 'Fritt gulv å gå på', hint: 'Hold to ganger tre ruter fri for møbler. Tepper er ikke i veien.', thanks: '«Ni runder i dag. Jeg har skrevet det på en lapp til fysioterapeuten.»' },
  { id: 'armlengde', ask: '«Brillene, vannet og telefonen. Alt må være en armlengde unna.»', wish: { k: 'inntil', item: { kind: 'seng' }, by: { kind: 'nattbord' } }, wishText: 'Et nattbord ved senga', hint: 'Sett nattbordet i en rute som rører ved senga.', thanks: '«Jeg fant brillene uten brillene.»' },
  { id: 'kaffekopp', ask: '«Jeg mangler et sted å sette fra meg koppen.»', wish: { k: 'inntil', item: { kind: 'stol' }, by: { kind: 'nattbord' } }, wishText: 'Et lite bord ved stolen', hint: 'Bordet og stolen skal stå i ruter som rører hverandre.', thanks: '«Nå mangler jeg bare kaffen.»' },
  { id: 'kabal', ask: '«Kabalen går opp oftere i dagslys. Jeg har ført statistikk.»', wish: { k: 'vindu', item: { kind: 'nattbord' } }, wishText: 'Et bord ved vinduet', hint: 'Sett et nattbord i en av rutene ved vinduet.', thanks: '«Tre av fire. Hva sa jeg?»' },
  { id: 'bilder', ask: '«Bildene av barnebarna står i mørket. De er finere enn det.»', wish: { k: 'inntil', item: { kind: 'kommode' }, by: { kind: 'lampe' } }, wishText: 'En kommode med lampe ved siden av', hint: 'Kommoden og lampa skal stå i ruter som rører hverandre. Skapet til kommunen teller som kommode.', thanks: '«Der er de. Hun til venstre har nesa mi, stakkars.»' },
  { id: 'morgenlys', ask: '«Jeg våkner tidlig. Da er det fint å ha noe å se på.»', wish: { k: 'vindu', item: { kind: 'seng' } }, wishText: 'Senga ved vinduet', hint: 'Sett senga slik at den rører rutene ved vinduet.', thanks: '«Klokka fem gikk det en rev over plenen. Bare jeg så den.»' },
  { id: 'host', ask: '«Om høsten blir det mørkt før middag.»', wish: { k: 'antall', item: { kind: 'lampe' }, n: 2 }, wishText: 'To lamper', hint: 'Det skal stå to lamper i rommet.', thanks: '«Nå er det høst bare ute.»' },
  { id: 'fotter', ask: '«Ett teppe å gå på, og ett å se på. Slik var det hjemme.»', wish: { k: 'antall', item: { kind: 'teppe' }, n: 2 }, wishText: 'To tepper', hint: 'Tepper kan ligge under møblene. Det skal være to av dem.', thanks: '«Jeg går bare på det ene. Du får gjette hvilket.»' },
  { id: 'duker', ask: '«Førti år med duker. De må jo ligge et sted.»', wish: { k: 'antall', item: { kind: 'kommode' }, n: 2 }, wishText: 'To møbler å legge ting i', hint: 'Kommoder og skap teller. Det skal være to.', thanks: '«Alle fikk plass. Unntatt den tante Borghild sydde.»' },
  { id: 'stille', ask: '«Det er så stille her etter klokka åtte.»', wish: { k: 'antall', item: { kind: 'musikk' }, n: 1 }, wishText: 'Noe som spiller', hint: 'En radio holder. Den finnes under Tekstil og grønt.', thanks: '«Ønskekonserten! Jeg trodde de hadde sluttet med den.»' },
  { id: 'unyttig', ask: '«Det må være én ting i et rom som ikke er til nytte.»', wish: { k: 'antall', item: { kind: 'pynt' }, n: 1 }, wishText: 'Noe som bare er fint', hint: 'Pynt finnes i nesten alle stilene, og i gavene fra beboerne.', thanks: '«Den gjør ingenting. Den er perfekt.»' },
  { id: 'mahogni', ask: '«Stua hjemme var rosa og mahogni. Folk lo av den. Jeg savner den.»', wish: { k: 'antall', item: { family: 'bestemor' }, n: 3 }, wishText: 'Tre ting fra Bestemors stue', hint: 'Alt i stilen Bestemors stue teller.', thanks: '«Nå mangler det bare at noen ler.»' },
  { id: 'avbetaling', ask: '«Vi kjøpte alt på avbetaling i 1964. Teak, hver eneste pinne.»', wish: { k: 'antall', item: { family: 'teak' }, n: 3 }, wishText: 'Tre ting i teak', hint: 'Alt i stilen Teak fra 60-tallet teller.', thanks: '«Det var på den tida ting varte. Avbetalingen, for eksempel.»' },
  { id: 'hytta', ask: '«Hytta hadde furu fra gulv til tak. Det luktet sol av den.»', wish: { k: 'antall', item: { family: 'furu' }, n: 3 }, wishText: 'Tre ting fra Furuhytta', hint: 'Alt i stilen Furuhytta teller.', thanks: '«Lukt på den. Kjenner du sola?»' },
  { id: 'veranda', ask: '«Vi hadde glassveranda. Der satt vi fra april til det frøs.»', wish: { k: 'antall', item: { family: 'hage' }, n: 2 }, wishText: 'To ting fra Hagestua', hint: 'Alt i stilen Hagestua teller.', thanks: '«Nå er det april.»' },
  { id: 'tilsjos', ask: '«Jeg var kokk til sjøs i tjue år. Senga står for stille.»', wish: { k: 'antall', item: { family: 'sjo' }, n: 2 }, wishText: 'To ting fra Sjøbua', hint: 'Alt i stilen Sjøbua teller.', thanks: '«Hvis jeg myser, gynger det.»' },
]

export const ROOM_WISH_BY_ID: Record<string, RoomWish> = Object.fromEntries(ROOM_WISHES.map((w) => [w.id, w]))
