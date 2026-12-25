import type { FurniFamily, FurniKind } from '@/furni/types'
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
  family?: FurniFamily
  id?: string
}

export type Wish =
  /** Noe skal stå ved vinduet. */
  | { k: 'vindu'; item: FurniMatch }
  /** To ting skal stå inntil hverandre. */
  | { k: 'inntil'; item: FurniMatch; by: FurniMatch }
  /** Noe skal stå i rommet, og det skal være fri gulvplass. */
  | { k: 'gulvplass'; item: FurniMatch; w: number; d: number }
  /** Noe skal stå langs en av langveggene: kolonne 0 er veggen mot naborommet til venstre. */
  | { k: 'langvegg'; item: FurniMatch; col: number }
  /** Så mange av en slags ting skal finnes i rommet. */
  | { k: 'antall'; item: FurniMatch; n: number }

/** Venter på at en annen historie har kommet så langt. */
export interface After {
  story: StoryId
  chapters: number
}

export interface StoryChapter {
  title: string
  /** Kapitlet kan ikke åpnes før en annen historie er kommet hit. */
  after?: After
  /** Det som skjer og blir sagt når kapitlet åpnes. */
  intro: string[]
  wish: Wish
  /** Ønsket i kort form, vist mens man innreder. */
  wishText: string
  /** Et praktisk hint for den som står fast. */
  hint: string
  /** Ting som pakkes ut og havner på lageret. */
  brings?: Record<string, number>
  /** En av de andre hovedpersonene kommer innom når rommet vises fram. */
  guest?: StoryId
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
  /** Når hovedpersonen flytter inn. Uten den er hen der fra start. */
  after?: After
  /** «hun» og «henne», eller «han» og «ham». */
  pronoun: [string, string]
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
    pronoun: ['hun', 'henne'],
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
  halvard: {
    id: 'halvard',
    name: 'Halvard',
    age: 88,
    room: 2,
    profile: 'multisyk',
    after: { story: 'astrid', chapters: 3 },
    pronoun: ['han', 'ham'],
    about: 'Siste fyrvokter på Skarvøya. Har bodd alene i tjue år og sier at han ikke merket det.',
    chapters: [
      {
        title: 'Mannen med sekken',
        intro: [
          'Halvard har med seg en skipssekk, en kiste og ingen pårørende. Drosjesjåføren bar kista. Halvard bar sjåføren over dørstokken, i overført betydning, med ti minutter om riktig løfteteknikk.',
          '«Jeg skal ikke være til bry», sier han. «Jeg trenger bare å finne kista i mørket. På et fyr står man opp tre ganger hver natt.»',
        ],
        brings: { 'halvard.kiste': 1 },
        wish: { k: 'inntil', item: { id: 'halvard.kiste' }, by: { kind: 'seng' } },
        wishText: 'Kista inntil senga',
        hint: 'Kista ligger på lageret. Sett den i en rute som rører ved senga.',
        reaction: [
          'Halvard lukker øynene, strekker ut hånda og finner lokket på første forsøk.',
          '«Om bord», sier han.',
          'Nattevakta melder at han sto opp klokka ett, tre og fem. Alt var i orden alle tre gangene.',
        ],
        memory: { title: 'Om bord', text: 'I kista ligger oljeklær, barberkost og en kjole han ikke sier noe om.' },
        reward: { budgetHours: 12, kaffekopper: 3 },
        waitMin: 1 * DAY,
      },
      {
        title: 'Ingen utsikt',
        intro: [
          '«Dette vinduet vender mot en parkeringsplass», sier Halvard. Han sier det som om det er en sykdom.',
          'Så åpner han en lang eske og løfter ut en kikkert av messing, blank som ny. «Man får observere det som er.»',
        ],
        brings: { 'halvard.kikkert': 1 },
        wish: { k: 'vindu', item: { id: 'halvard.kikkert' } },
        wishText: 'Kikkerten ved vinduet',
        hint: 'Vinduet på rom 2 er på den lave veggen foran. Sett kikkerten i ruta innenfor.',
        reaction: [
          '«Grønn Volvo, inn klokka ti over to», sier Halvard. «Kvinne, førti, har glemt noe. Der snur hun.»',
          'Han svinger kikkerten mot døra. Tvers over gangen står det en rød pelargonie i vinduskarmen.',
          'Han blir stående lenge. «Hvem er det som bor der?» spør han. Så barberer han seg.',
        ],
        memory: { title: 'Grønn Volvo, inn', text: 'Halvard fører logg over parkeringsplassen. Det har aldri vært bedre orden på den.' },
        reward: { fagpoengHours: 12, kaffekopper: 3 },
        waitMin: 12 * DAY,
      },
      {
        title: 'Kaffe for to',
        intro: [
          '«Jeg kom til Skarvøya da jeg var sytten», sier Halvard. «Hjelpegutt hos fyrvokteren. Han hadde ei datter på tretten som spyttet kirsebærsteiner etter meg.»',
          'Han retter på skjorta. «Hun het Astrid. Hun gikk forbi døra mi i går og sa god dag. Jeg tror ikke hun ser så godt lenger.»',
          '«Jeg har to stoler. Det har jeg alltid hatt. Den ene er nesten ny.»',
        ],
        brings: { 'halvard.stol': 2 },
        wish: { k: 'inntil', item: { id: 'halvard.stol' }, by: { id: 'halvard.stol' } },
        wishText: 'De to stolene ved siden av hverandre',
        hint: 'Begge stolene ligger på lageret. De skal stå i hver sin rute, side om side.',
        guest: 'astrid',
        reaction: [
          'Astrid kommer klokka tre, med strikketøyet. Hun ser på stolene, og så på Halvard. Lenge.',
          '«Du er blitt gammel», sier hun.',
          '«Jeg har hatt mye å gjøre», sier Halvard.',
          'De sitter der til kveldsmaten. I askebegeret ligger det en kirsebærstein.',
        ],
        memory: { title: 'Kirsebærsteiner', text: 'Halvard og Astrid hadde ikke sett hverandre på førti år. Nå drikker de kaffe hver dag klokka tre.' },
        reward: { budgetHours: 16, kaffekopper: 4 },
        waitMin: 4 * DAY,
      },
      {
        title: 'Loggboka',
        after: { story: 'astrid', chapters: 5 },
        intro: [
          'Halvard har pakket ut den siste kassa. Den er full av protokoller, én for hvert år.',
          '«Et fyr skriver ned alt», sier han og slår opp på en dato i 1961. «23.10: J. inn fjorden. Tre blink. Lampe tent hos A. Alt vel.»',
          'Han blar. Den samme linja står på neste side, og på den neste. «Hun vet ikke at noen så det. Jeg må ha et sted å lese dem fra. Med lys.»',
        ],
        brings: { 'halvard.pult': 1 },
        wish: { k: 'inntil', item: { id: 'halvard.pult' }, by: { kind: 'lampe' } },
        wishText: 'Skråpulten ved en lampe',
        hint: 'Sett pulten i ruta ved siden av en lampe.',
        guest: 'astrid',
        reaction: [
          'Halvard leser høyt i en time. Astrid sier ingenting. Hun har lagt fra seg strikketøyet.',
          'Den siste protokollen slutter midt på en side. «Fyret automatisert i dag. Lampe tent hos A. Alt vel.»',
          '«Fire tusen kvelder», sier Astrid til slutt. «Og jeg som trodde det bare var oss.»',
        ],
        memory: { title: 'Alt vel', text: 'Hver kveld i tjueni år skrev Halvard at lampa var tent. Det var ikke en del av jobben.' },
        reward: { fagpoengHours: 24, kaffekopper: 6 },
        waitMin: 30 * DAY,
      },
      {
        title: 'Tre blink',
        intro: [
          'Halvard ber deg lukke døra.',
          '«Skarvøya fyr blinker én gang hvert tiende sekund», sier han. «Det har det gjort siden 1874. Aldri tre.»',
          'Det tar litt tid før du skjønner hva han sier. «Barnebarnet mitt har båt», sier Halvard. «Jeg ringte. Han syntes det var en rar ting å be om.»',
          'Han løfter noe tungt ut av et ullteppe. «Dette er den gamle linsa. Den skulle vært levert inn.»',
        ],
        brings: { 'halvard.fyrlykt': 1 },
        wish: { k: 'vindu', item: { id: 'halvard.fyrlykt' } },
        wishText: 'Fyrlykta ved vinduet',
        hint: 'Kikkerten og fyrlykta får plass i hver sin rute ved vinduet.',
        reaction: [
          'Lykta er sterkere enn noen hadde trodd. Tre blink, og hele parkeringsplassen er hvit.',
          'Så går Halvard ut på gangen i tøfler. Han banker ikke på.',
          'I sprekken under døra til rom 1 blinker det tilbake. Tre ganger.',
          '«Alt vel», sier Halvard, og noterer klokkeslettet.',
        ],
        memory: { title: 'Aldri tre', text: 'Fyret blinker én gang hvert tiende sekund. Det er noen som blinker tre. Astrid vet hvem det er. Hun har ikke sagt noe.' },
        reward: { fagpoengHours: 24, budgetHours: 24, kaffekopper: 10 },
        gifts: { 'halvard.skute': 1 },
        waitMin: 0,
        atNight: true,
      },
    ],
  },
  grete: {
    id: 'grete',
    name: 'Grete',
    age: 80,
    room: 3,
    profile: 'rehab',
    after: { story: 'astrid', chapters: 5 },
    pronoun: ['hun', 'henne'],
    about: 'Har sydd brudekjoler i byen i femti år. Skrev «ingen søsken» i innkomstskjemaet.',
    chapters: [
      {
        title: 'Ingen søsken',
        intro: [
          'Grete kommer i egen kjole, med eget målebånd. Hun ser på gardinene og sier ingenting, på en måte som sier alt.',
          'Så hører hun noe. En knirk, gjennom veggen. Fram og tilbake.',
          '«Hvem bor der?» spør hun. Du sier det. Grete setter fra seg kofferten. «Da vil jeg ikke ha senga mot den veggen.»',
        ],
        wish: { k: 'langvegg', item: { kind: 'seng' }, col: 3 },
        wishText: 'Senga langs den andre veggen',
        hint: 'Senga skal bort fra veggen mot rom 1. Det er plass til den langs den høyre langveggen, nedenfor badet, når det som står der er flyttet.',
        reaction: [
          '«Takk», sier Grete. «Da hører jeg det ikke.»',
          'Hun bretter kjolen over stolryggen. Glatter den. Glatter den en gang til.',
          '«Strikker hun fortsatt?» spør hun ut i lufta.',
        ],
        memory: { title: 'Ingen søsken', text: 'Astrid har en lillesøster. Det hadde hun ikke nevnt.' },
        reward: { budgetHours: 12, kaffekopper: 3 },
        waitMin: 2 * DAY,
      },
      {
        title: 'Den uniformen din',
        intro: [
          '«Kom hit», sier Grete. Hun tar deg i skulderen og snur deg rundt. «Hvem har sydd dette? Det henger på deg som en presenning.»',
          'Fra kofferten kommer det opp en symaskin i deler, så et understell i støpejern. Du skjønner ikke hvordan det fikk plass. «Jeg må ha dagslys til mørk tråd.»',
        ],
        brings: { 'grete.symaskin': 1 },
        wish: { k: 'vindu', item: { id: 'grete.symaskin' } },
        wishText: 'Symaskinen ved vinduet',
        hint: 'Symaskinen er to ruter bred. Når senga er flyttet, er det plass under vinduet.',
        reaction: [
          'Maskinen går som en liten båt. Grete har knappenåler i munnen og snakker likevel.',
          '«Astrid kunne aldri sy rett fram. Mor sa at jeg hadde hendene og hun hadde hodet.» Hun tar ut nålene. «Det er ikke pent å si til to barn.»',
          'Uniformen sitter perfekt. Dagen etter står resten av avdelingen i kø.',
        ],
        memory: { title: 'Hendene og hodet', text: 'Grete har lagt opp alle uniformene på avdelingen. Hun tar betalt i sladder.' },
        reward: { fagpoengHours: 16, kaffekopper: 4 },
        waitMin: 20 * DAY,
      },
      {
        title: 'Det er så stille',
        intro: [
          'Klokka er over elleve. Grete sitter oppreist på sengekanten.',
          '«Mor lovte meg den gyngestolen», sier hun. «Astrid tok den med seg hjem dagen etter begravelsen. Jeg har ikke snakket med henne siden.» Hun ser på hendene sine. «Femti år.»',
          'Hun ser bort på veggen. «Jeg får ikke sove her. Det er så stille på denne siden.»',
        ],
        wish: { k: 'langvegg', item: { kind: 'seng' }, col: 0 },
        wishText: 'Senga tilbake mot veggen',
        hint: 'Sett senga langs den venstre langveggen igjen, den mot rom 1.',
        reaction: [
          'Det er helt stille. Så begynner det. Fram og tilbake.',
          '«Hører du?» hvisker Grete. «Den knirker på samme sted.»',
          'Hun legger seg med ansiktet mot veggen. Du slukker lyset.',
        ],
        memory: { title: 'På samme sted', text: 'Gjennom veggen kan man høre en gyngestol. Den ene søsteren sitter i den. Den andre ligger og hører på.' },
        reward: { budgetHours: 24, kaffekopper: 5 },
        waitMin: 50 * DAY,
        atNight: true,
      },
      {
        title: 'To på brygga',
        intro: [
          'Det ligger en lapp på vaktrommet, med Astrids håndskrift. «Spør henne om hun husker hva hun sa.»',
          'Grete leser den to ganger. «Jeg sa at jeg ikke ville ha det gamle skrotet», sier hun. «Jeg var sint for noe helt annet.»',
          'Hun finner fram et skjermbrett med familiebilder i alle felt. «Hvis det skulle komme noen», sier hun, «må det være plass til at de kan stå litt og se.»',
        ],
        brings: { 'grete.skjermbrett': 1 },
        wish: { k: 'gulvplass', item: { id: 'grete.skjermbrett' }, w: 2, d: 2 },
        wishText: 'Skjermbrettet framme, og plass til en som kommer',
        hint: 'Skjermbrettet er to ruter bredt. Hold i tillegg to ganger to ruter fri for møbler.',
        guest: 'astrid',
        reaction: [
          'Det banker på klokka fire. Astrid står i døra uten strikketøy.',
          'Ingen av dem sier noe. Astrid går bort til skjermbrettet og finner det med én gang: to jenter på ei brygge, 1954.',
          '«Du hadde på deg kjolen min», sier hun.',
          '«Den passet bedre på meg», sier Grete.',
          'Så må de le. Det tar lang tid før de klarer å slutte.',
        ],
        memory: { title: 'To på brygga', text: 'Astrid var tolv, Grete åtte. Kjolen var blå. De er fortsatt ikke enige om hvem som eide den.' },
        reward: { fagpoengHours: 24, kaffekopper: 6 },
        waitMin: 80 * DAY,
      },
      {
        title: 'Annenhver uke',
        intro: [
          'De sitter på sengekanten til Grete, begge to, da du kommer inn.',
          '«Vi har bestemt oss», sier Astrid. «Annenhver uke. Hun begynner, for hun har ventet lengst.»',
          '«Den som ikke har stolen, får velge plate på torsdag», sier Grete. «Det var mitt forslag.»',
          '«Det var mitt», sier Astrid.',
        ],
        wish: { k: 'inntil', item: { id: 'astrid.gyngestol' }, by: { kind: 'stol' } },
        wishText: 'Gyngestolen etter mor, ved siden av stolen til Grete',
        hint: 'Gyngestolen står hos Astrid. Gå til rom 1, legg den på lageret, og sett den ut igjen her ved siden av en annen stol.',
        guest: 'astrid',
        reaction: [
          'Grete setter seg. Hun vipper én gang, forsiktig, og venter.',
          'Knirken kommer.',
          '«Der er mor», sier Grete.',
          'Astrid tar den andre stolen. Gjennom vinduet blinker det ute på fjorden. Én gang. Det er bare fyret.',
        ],
        memory: { title: 'Annenhver uke', text: 'Gyngestolen har fått to hjem. Den knirker på samme sted i begge.' },
        reward: { fagpoengHours: 30, budgetHours: 30, kaffekopper: 12 },
        gifts: { 'grete.lappeteppe': 1 },
        waitMin: 0,
      },
    ],
  },
}

export const STORY_ORDER: StoryId[] = ['astrid', 'halvard', 'grete']
