import type { FurniKind } from '@/furni/types'
import type { ResidentProfileId, Reward, StoryId } from '@/types'

/**
 * Hovedpersonene. De bor fast i huset, har ønsker for rommet sitt og en
 * historie som åpner seg litt etter litt.
 *
 * To regler gjelder alle kapitler:
 *  - Ønsket kan alltid oppfylles med ting som er gratis eller følger med i
 *    esken. Ingen skal trenge å betale for å gjøre et menneske glad.
 *  - Ønsket handler om plassering og hva tingene betyr, ikke om hva de koster.
 */
export interface FurniMatch {
  kind?: FurniKind
  id?: string
}

export type Wish =
  /** Noe skal stå ved vinduet. */
  | { k: 'vindu'; item: FurniMatch }
  /** To ting skal stå inntil hverandre. */
  | { k: 'inntil'; item: FurniMatch; by: FurniMatch }
  /** Noe skal stå i rommet, og det skal være fri gulvplass. */
  | { k: 'gulvplass'; item: FurniMatch; w: number; d: number }

export interface StoryChapter {
  title: string
  /** Det som skjer og blir sagt når kapitlet åpnes. */
  intro: string[]
  wish: Wish
  /** Ønsket i kort form, vist mens man innreder. */
  wishText: string
  /** Et praktisk hint for den som står fast. */
  hint: string
  /** Ting som pakkes ut og havner på lageret. */
  brings?: Record<string, number>
  /** Det som skjer når rommet vises fram. */
  reaction: string[]
  /** Det som skrives i minneboka. */
  memory: { title: string; text: string }
  reward: Reward
  gifts?: Record<string, number>
  /** Spillminutter til neste kapittel er klart. */
  waitMin: number
  /** Reaksjonen utspiller seg om natta. */
  atNight?: boolean
}

export interface StoryDef {
  id: StoryId
  name: string
  age: number
  room: number
  profile: ResidentProfileId
  /** Én linje om personen, vist på rommet. */
  about: string
  chapters: StoryChapter[]
}

const HOUR = 60
const DAY = 24 * HOUR

export const STORIES: Record<StoryId, StoryDef> = {
  astrid: {
    id: 'astrid',
    name: 'Astrid',
    age: 84,
    room: 1,
    profile: 'rehab',
    about: 'Vokste opp på Skarvøya, der faren passet fyret. Brakk lårhalsen i høst og kan ikke bo alene lenger.',
    chapters: [
      {
        title: 'Tre esker',
        intro: [
          'Astrid står i døra med kåpa på. Datteren har satt fra seg tre esker og er alt på vei ut til bilen.',
          '«Så det er her», sier hun, og ser seg rundt. «Det er pent og rent.»',
          'Hun går bort til vinduet, langsomt, med hånda langs veggen. «Jeg har sagt god morgen til fjorden hver dag i åttifire år. Tror du jeg kunne ligge slik at jeg ser den?»',
        ],
        wish: { k: 'vindu', item: { kind: 'seng' } },
        wishText: 'Senga ved vinduet',
        hint: 'Løft senga og sett den innerst i rommet, under vinduet.',
        reaction: [
          'Astrid setter seg på sengekanten og sier ingenting på en god stund.',
          '«Der er den», sier hun til slutt. «God morgen, du.»',
          'Kåpa henger hun på knaggen. Det gjorde hun ikke i sted.',
        ],
        memory: { title: 'God morgen, du', text: 'Astrid har hilst på fjorden hver morgen siden hun var liten. Nå ser hun den fra senga.' },
        reward: { budget: 6000, kaffekopper: 5 },
        waitMin: 6 * HOUR,
      },
      {
        title: 'Stolen etter mor',
        intro: [
          'Den største esken må åpnes med kniv. Inni ligger en gyngestol i deler, surret inn i avispapir fra 1998.',
          '«Mor satt i den da hun ventet på far. Jeg satt i den da jeg ventet på Johannes.» Hun stryker over armlenet. «Jeg strikker best i den. Men jeg må ha lys, ellers mister jeg masker.»',
        ],
        brings: { 'astrid.gyngestol': 1 },
        wish: { k: 'inntil', item: { id: 'astrid.gyngestol' }, by: { kind: 'lampe' } },
        wishText: 'Gyngestolen rett ved en lampe',
        hint: 'Gyngestolen ligger på lageret. Sett den i ruta ved siden av en lampe. Kommunens leselampe er billigst.',
        reaction: [
          'Stolen knirker på det samme stedet som før. Strikkepinnene er i gang før du har rukket døra.',
          '«Hører du den?» sier hun uten å se opp. «Den knirken skal være der.»',
        ],
        memory: { title: 'Den knirken skal være der', text: 'Gyngestolen har stått hos tre generasjoner. Den knirker på samme sted som den alltid har gjort.' },
        reward: { budgetHours: 10, kaffekopper: 4 },
        waitMin: 3 * DAY,
      },
      {
        title: 'Avleggeren',
        intro: [
          '«Den har jeg hatt siden 1969», sier Astrid om pelargonien i esken. Så retter hun seg. «Eller, ikke akkurat den. Avleggeren av avleggeren.»',
          'Et par blader har knekt på turen. Hun plukker dem av og legger dem i lomma. «Den må ha sol. Ellers furter den i ukevis.»',
        ],
        brings: { 'astrid.pelargonia': 1 },
        wish: { k: 'vindu', item: { id: 'astrid.pelargonia' } },
        wishText: 'Pelargonien ved vinduet',
        hint: 'Det er plass til både senga og pelargonien ved vinduet.',
        reaction: [
          'Hun snur potta en kvart omdreining. Tenker seg om, og snur den en til.',
          '«Sånn. Nå ser vi begge ut.»',
          'Dagen etter står det et glass på nattbordet med en stilk i. «Den er til deg», sier Astrid. «Sett den hos noen som trenger den.»',
        ],
        memory: { title: 'Avleggeren av avleggeren', text: 'Pelargonien er fra 1969, på en måte. Du fikk en avlegger, til noen som trenger den.' },
        reward: { fagpoengHours: 10, kaffekopper: 4 },
        gifts: { 'astrid.pelargonia': 1 },
        waitMin: 20 * DAY,
      },
      {
        title: 'Torsdager',
        intro: [
          'I den siste esken ligger en liten grammofon med lokk, og én eneste plate.',
          '«Johannes og jeg danset på torsdager», sier Astrid. «På kjøkkenet, når ungene hadde lagt seg. Han var helt forferdelig.»',
          'Hun ser på gulvet. «Det er torsdag i dag. Du har vel ikke et sted med litt plass?»',
        ],
        brings: { 'astrid.platespiller': 1 },
        wish: { k: 'gulvplass', item: { id: 'astrid.platespiller' }, w: 2, d: 2 },
        wishText: 'Grammofonen på plass, og fritt gulv til å danse på',
        hint: 'Hold to ganger to ruter fri for møbler. Tepper er ikke i veien.',
        reaction: [
          'Plata knitrer lenge før musikken begynner. Astrid tar tre skritt fram og ett til siden. Så rekker hun deg hånda.',
          '«En, to, tre», teller hun. «Se der. Du er bedre enn Johannes.»',
          'Hun må sette seg etterpå. Hun smiler fortsatt når du går hjem.',
        ],
        memory: { title: 'Bedre enn Johannes', text: 'Torsdager er dansedager. Hoften holdt i nesten en hel plate.' },
        reward: { budgetHours: 20, kaffekopper: 6 },
        waitMin: 80 * DAY,
      },
      {
        title: 'Lykta',
        intro: [
          'Nattevakta sier at Astrid ikke får sove. Du setter deg på sengekanten.',
          '«Når Johannes kom inn fjorden i mørket, blinket han med lykta», sier hun. «Tre ganger. Da tente jeg lampa i vinduet, så han visste at jeg hadde sett ham.»',
          'Hun ser på deg. «Jeg vet godt at han er død. Jeg er ikke dum. Men jeg liker å ha en lampe der.»',
        ],
        wish: { k: 'vindu', item: { kind: 'lampe' } },
        wishText: 'En lampe ved vinduet',
        hint: 'Lampa kan stå i ruta foran vinduet, ved siden av senga.',
        reaction: [
          'Astrid tenner lampa og slukker den igjen. Tre ganger.',
          'Langt ute på fjorden blinker det. Det er nok bare fyret.',
          '«Nok det», sier Astrid. Hun sover før du har lukket døra.',
        ],
        memory: { title: 'Tre ganger', text: 'Lampa står i vinduet. Om natta blinker det ute på fjorden. Det er nok bare fyret.' },
        reward: { fagpoengHours: 24, budgetHours: 24, kaffekopper: 10 },
        gifts: { 'astrid.teppe': 1 },
        waitMin: 0,
        atNight: true,
      },
    ],
  },
}

export const STORY_ORDER: StoryId[] = ['astrid']
