import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { BALANCE } from '@/data/balance'
import { SHOP_BY_ID } from '@/data/economy'
import * as actions from '@/engine/actions'
import type { ActionResult, ProfileInput, SaveSummary } from '@/engine/actions'
import * as home from '@/engine/home'
import * as care from '@/engine/care'
import type { CareOutcome, Gift } from '@/engine/care'
import * as wardrobe from '@/engine/wardrobe'
import { HOUSE_BY_ID } from '@/data/house'
import { migrateGameState } from '@/engine/migrate'
import { catchUp, createInitialState, STATE_VERSION } from '@/engine/simulation'
import { modifiersFor, slotsFor } from '@/engine/modifiers'
import { restBreachFor } from '@/engine/rest'
import { cue, type Cue } from '@/lib/feedback'
import { getAdProvider, getPurchaseProvider } from '@/services/monetization'
import type { PlayerLook,
  AdPlacement,
  BannerId,
  DilemmaResolution,
  GameState,
  HouseProjectId,
  Reward,
  OfflineReport,
  RoomDesign,
  Settings,
  ShiftId,
  SkillId,
  StaffId,
  StoryId,
  UpgradeId,
  WardTypeId,
} from '@/types'

export type ToastTone = 'info' | 'good' | 'bad'

export interface Toast {
  id: number
  text: string
  tone: ToastTone
}

interface AdRequest {
  placement: AdPlacement
  resolve: (watched: boolean) => void
}

interface GameStore {
  game: GameState
  offlineReport: OfflineReport | null
  toasts: Toast[]
  /**
   * Ro: spilleren innreder et rom eller hører på en historie. Motoren står
   * stille imens, og tiden hentes inn etterpå så ingenting går tapt.
   */
  calm: boolean
  /** Aktiv demo-reklame (vises som overlay). */
  ad: AdRequest | null

  tick: (nowMs: number) => void
  setCalm: (calm: boolean) => void
  dismissOfflineReport: () => void
  toast: (text: string, tone?: ToastTone) => void
  dismissToast: (id: number) => void
  resetGame: () => void

  updateProfile: (input: ProfileInput) => boolean
  updateSettings: (patch: Partial<Settings>) => void
  /** Gjeldende spill som lagringsfil (JSON). */
  exportSave: () => string
  importSave: (json: string) => SaveSummary | null
  restorePurchases: () => Promise<string[]>
  assign: (shift: ShiftId, slot: number, staffId: StaffId) => boolean
  assignFirstFree: (shift: ShiftId, staffId: StaffId) => boolean
  unassign: (shift: ShiftId, slot: number) => void
  suggestShift: (shift: ShiftId) => void
  saveTemplate: (name: string) => void
  applyTemplate: (id: string) => void
  deleteTemplate: (id: string) => void
  buyUpgrade: (id: UpgradeId) => boolean
  buildHouse: (id: HouseProjectId) => boolean
  buyFurni: (id: string) => boolean
  buySurface: (id: string) => boolean
  /** Lagrer innredningen av et rom. */
  furnishRoom: (bed: number, design: RoomDesign) => boolean
  startChapter: (id: StoryId) => boolean
  /** Viser fram rommet. Returnerer belønningen, eller null hvis ønsket ikke er oppfylt. */
  finishChapter: (id: StoryId) => Reward | null
  setLook: (look: PlayerLook) => boolean
  buyWardrobe: (key: string) => boolean
  setUniform: (id: string) => boolean
  /** Fullfører en liten stund med en beboer. */
  finishCare: (taskId: number) => CareOutcome | null
  /** Viser fram et rom en vanlig beboer hadde et ønske for. */
  finishRoomWish: () => { hearts: number; thanks: string; giftReady: boolean } | null
  /** Pynter håret til en beboer som nettopp er gredd. */
  styleHair: (residentId: number, extra: string) => boolean
  openGift: () => Gift | null
  adoptCat: (name: string, coat: number) => boolean
  dressCat: (collar: string) => boolean
  petCat: () => number
  feedCat: () => Reward | null
  resolveDilemma: (uid: number, optionId: string) => DilemmaResolution | null
  startCourse: (staffId: StaffId, skill: SkillId) => boolean
  skipCourse: (staffId: StaffId) => boolean
  recruit: (banner: BannerId, index: number) => StaffId | null
  refreshApplicants: (banner: BannerId) => Promise<boolean>
  dismissStaff: (staffId: StaffId) => boolean
  resolveGap: (gapId: number, choice: actions.GapChoice) => boolean
  grantStudyLeave: (staffId: StaffId) => boolean
  timeSkip: (itemId: string) => boolean
  purchase: (itemId: string) => Promise<boolean>
  claimPass: (level: number, track: 'free' | 'premium') => void
  claimInspection: (index: number) => void
  doubleLastShift: () => Promise<void>
  markShiftReportSeen: () => void
  claimShiftReport: () => boolean
  claimOnboardingReward: () => boolean
  dismissOnboarding: () => void
  /** Hopper over den rolige starten og viser alt på avdelingen. */
  skipCalmStart: () => void
  rotateWard: (choice: { wardType: WardTypeId; keepStaff: StaffId[]; wardName?: string }) => boolean
  /** Dagens Morgenkaffe. Returnerer belønningen, eller null hvis den alt er tatt. */
  checkInMorgenkaffe: () => Reward | null
  resolveAvvik: (count: number | 'alle') => boolean
  holdNextOfKinMeeting: () => boolean
  acknowledgeDiscoveries: () => void

  watchAd: (placement: AdPlacement) => Promise<boolean>
  finishAd: (watched: boolean) => void
}

let toastId = 0

/** localStorage kan være blokkert eller full – spillet skal kjøre uansett. */
const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Ingen lagring tilgjengelig: fortsett uten.
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key)
    } catch {
      // Se over.
    }
  },
}

// ---------------------------------------------------------------------------
// Debouncet lagring
// ---------------------------------------------------------------------------

type Persisted = { game: GameState }

/** Minste tid mellom to skrivinger til localStorage. */
const SAVE_INTERVAL_MS = 5000

let pendingSave: { name: string; value: { state: Persisted; version?: number } } | null = null
let saveTimer: ReturnType<typeof setTimeout> | null = null
let lastSavedAt = 0

/**
 * Skriver ventende lagring nå. Kalles etter viktige spillerhandlinger og når
 * fanen skjules eller lukkes, så ingenting går tapt mellom de faste skrivingene.
 */
export function flushSave(): void {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  if (!pendingSave) return
  const { name, value } = pendingSave
  pendingSave = null
  lastSavedAt = Date.now()
  safeStorage.setItem(name, JSON.stringify(value))
}

/**
 * Lagringsadapter som holder på siste tilstand og skriver høyst hvert femte
 * sekund. Serialiseringen (JSON.stringify av hele spillet) skjer bare når det
 * faktisk skrives – ikke ved hver tilstandsendring.
 */
const debouncedStorage: PersistStorage<Persisted> = {
  getItem: (name) => {
    const raw = safeStorage.getItem(name)
    if (!raw) return null
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    pendingSave = { name, value }
    if (saveTimer) return
    const wait = Math.max(0, SAVE_INTERVAL_MS - (Date.now() - lastSavedAt))
    saveTimer = setTimeout(flushSave, wait)
  },
  removeItem: (name) => {
    pendingSave = null
    safeStorage.removeItem(name)
  },
}

export const useGame = create<GameStore>()(
  persist(
    (set, get) => {
      /** Kjører en ren handling; lagrer ny tilstand eller viser feilmelding. */
      function run<T>(result: ActionResult<T>, sound: Cue = 'tap'): (ActionResult<T> & { ok: true }) | null {
        if (!result.ok) {
          get().toast(result.reason, 'bad')
          return null
        }
        const before = get().game
        set({ game: result.state })
        // Et nytt avdelingsnivå feires; ellers får handlingen sin egen lyd.
        cue(result.state.settings, result.state.tier > before.tier ? 'fanfare' : sound)
        // Spillerhandlinger lagres med en gang – ikke bare ved neste faste skriving.
        flushSave()
        return result
      }

      /** Sier fra med en gang når en endring i turnusen gir brudd på hviletiden (AML § 10-8). */
      function warnRest(staffId: StaffId, ok: boolean): boolean {
        if (!ok) return ok
        const game = get().game
        const s = game.staff[staffId]
        const kind = s ? restBreachFor(game, staffId, slotsFor(modifiersFor(game))) : null
        if (s && kind) {
          const name = s.name.split(' ')[0]
          get().toast(
            kind === 'kort'
              ? `AML § 10-8: ${name} står på aften og dag – bare 8 timer fri mellom vaktene.`
              : `AML § 10-8: ${name} går dobbeltvakt – 16 timer i strekk gjennom natta.`,
            'info',
          )
        }
        return ok
      }

      return {
        game: createInitialState(Date.now()),
        offlineReport: null,
        toasts: [],
        calm: false,
        ad: null,

        setCalm: (calm) => {
          if (calm === get().calm) return
          if (calm) {
            // Ta med alt fram til nå, så pausen begynner på rett sted.
            get().tick(Date.now())
            set({ calm: true })
            return
          }
          // Tiden mens man innredet hentes inn uten fraværsrapport.
          set({ calm: false, game: catchUp(get().game, Date.now()).state })
          flushSave()
        },

        tick: (nowMs) => {
          if (get().calm) return
          const game = get().game
          const { state, report } = catchUp(game, nowMs)
          // Mellom hele simuleringssteg er tilstanden uendret – da rører vi ingenting.
          if (state === game) return
          set(report ? { game: state, offlineReport: report } : { game: state })
          if (report) {
            flushSave()
            return
          }
          // Det som skjer mens man spiller, får sin egen lyd: takkekort, ny synergi og nytt nivå
          // feires, og en ny lapp på korktavla rasler i papiret.
          const celebrate =
            state.thanks.total > game.thanks.total || state.discoveries.synergies.length > game.discoveries.synergies.length || state.tier > game.tier
          if (celebrate) cue(state.settings, 'fanfare')
          else if (state.dilemmas.active.length > game.dilemmas.active.length) cue(state.settings, 'paper')
          // Et takkekort fortjener også litt oppmerksomhet på skjermen.
          if (state.thanks.total > game.thanks.total && state.thanks.cards[0]) {
            const from = state.thanks.cards[0].from
            get().toast(`Takkekort fra ${from.charAt(0).toLowerCase()}${from.slice(1)}`, 'info')
          }
        },
        dismissOfflineReport: () => set({ offlineReport: null }),

        toast: (text, tone = 'info') => {
          const id = ++toastId
          set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }))
          if (tone !== 'info') cue(get().game.settings, tone)
          setTimeout(() => get().dismissToast(id), 3200)
        },
        dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

        resetGame: () => {
          if (run(actions.resetGame(get().game, Date.now()))) set({ offlineReport: null })
        },

        updateProfile: (input) => run(actions.updateProfile(get().game, input)) !== null,
        updateSettings: (patch) => void run(actions.updateSettings(get().game, patch)),
        exportSave: () => actions.exportSave(get().game, Date.now()),
        importSave: (json) => {
          const r = run(actions.importSave(get().game, json, Date.now()))
          if (!r) return null
          set({ offlineReport: null })
          get().toast(`Lagringen for «${r.summary.wardName}» er lest inn.`, 'good')
          return r.summary
        },
        restorePurchases: async () => {
          const owned = await getPurchaseProvider().restore().catch(() => [] as string[])
          const r = run(actions.restorePurchases(get().game, owned, Date.now()))
          const restored = r?.restored ?? []
          get().toast(
            restored.length > 0 ? 'Medlemskapene dine er gjenopprettet.' : 'Fant ingen kjøp å gjenopprette.',
            restored.length > 0 ? 'good' : 'info',
          )
          return restored
        },

        assign: (shift, slot, staffId) => warnRest(staffId, run(actions.assignStaff(get().game, shift, slot, staffId), 'card') !== null),
        assignFirstFree: (shift, staffId) => warnRest(staffId, run(actions.assignToFirstFree(get().game, shift, staffId), 'card') !== null),
        unassign: (shift, slot) => void run(actions.unassignSlot(get().game, shift, slot)),
        suggestShift: (shift) => {
          if (run(actions.suggestShift(get().game, shift))) get().toast('Ledige plasser er fylt med best mulig dekning.', 'good')
        },
        saveTemplate: (name) => {
          if (run(actions.saveTemplate(get().game, name))) get().toast(`Malen «${name}» er lagret.`, 'good')
        },
        applyTemplate: (id) => {
          if (run(actions.applyTemplate(get().game, id))) get().toast('Turnusmalen er lagt inn.', 'good')
        },
        deleteTemplate: (id) => void run(actions.deleteTemplate(get().game, id)),

        buyUpgrade: (id) => run(actions.buyUpgrade(get().game, id), 'cup') !== null,
        buildHouse: (id) => {
          const r = run(actions.buildHouse(get().game, id), 'cup')
          if (r?.stageDone) get().toast(`${HOUSE_BY_ID[id].name}: «${r.stageDone}» er ferdig!`, 'good')
          return r !== null
        },
        buyFurni: (id) => run(home.buyFurni(get().game, id), 'cup') !== null,
        buySurface: (id) => run(home.buySurface(get().game, id), 'cup') !== null,
        furnishRoom: (bed, design) => run(home.furnishRoom(get().game, bed, design), 'stamp') !== null,
        startChapter: (id) => run(home.startChapter(get().game, id), 'paper') !== null,
        finishChapter: (id) => run(home.finishChapter(get().game, id), 'fanfare')?.reward ?? null,

        setLook: (look) => run(wardrobe.setLook(get().game, look), 'good') !== null,
        buyWardrobe: (key) => run(wardrobe.buyWardrobe(get().game, key), 'cup') !== null,
        setUniform: (id) => run(wardrobe.setUniform(get().game, id), 'stamp') !== null,
        finishCare: (taskId) => {
          const r = run(care.finishCare(get().game, taskId), 'good')
          return r && { hearts: r.hearts, memory: r.memory, giftReady: r.giftReady }
        },
        finishRoomWish: () => run(care.finishRoomWish(get().game), 'good'),
        styleHair: (id, extra) => run(care.styleHair(get().game, id, extra), 'tap') !== null,
        openGift: () => run(care.openGift(get().game), 'fanfare')?.gift ?? null,
        adoptCat: (name, coat) => run(care.adoptCat(get().game, name, coat), 'fanfare') !== null,
        dressCat: (collar) => run(wardrobe.dressCat(get().game, collar), 'stamp') !== null,
        petCat: () => run(care.petCat(get().game), 'good')?.hearts ?? 0,
        feedCat: () => run(care.feedCat(get().game), 'cup')?.reward ?? null,

        resolveDilemma: (uid, optionId) => run(actions.resolveDilemma(get().game, uid, optionId), 'stamp')?.resolution ?? null,

        startCourse: (staffId, skill) => run(actions.startCourse(get().game, staffId, skill)) !== null,
        skipCourse: (staffId) => run(actions.skipCourse(get().game, staffId)) !== null,

        recruit: (banner, index) => run(actions.recruit(get().game, banner, index), 'fanfare')?.staffId ?? null,
        refreshApplicants: async (banner) => {
          if (!(await get().watchAd('rekruttering_reroll'))) return false
          return run(actions.refreshApplicants(get().game, banner), 'paper') !== null
        },
        dismissStaff: (staffId) => run(actions.dismissStaff(get().game, staffId)) !== null,
        resolveGap: (gapId, choice) => run(actions.resolveGap(get().game, gapId, choice), choice.cover === 'under' ? 'tap' : 'card') !== null,
        grantStudyLeave: (staffId) => {
          const ok = run(actions.grantStudyLeave(get().game, staffId)) !== null
          if (ok) get().toast('Studiepermisjon innvilget. Den starter i morgen – husk turnusen.', 'good')
          return ok
        },

        timeSkip: (itemId) => {
          const r = run(actions.timeSkip(get().game, itemId))
          if (r) get().toast(`Ekstravakt fullført: +${Math.round(r.gained.fagpoeng)} Fagpoeng, +${Math.round(r.gained.budget)} kr.`, 'good')
          return r !== null
        },

        purchase: async (itemId) => {
          const item = SHOP_BY_ID[itemId]
          if (!item) return false
          const receipt = await getPurchaseProvider().purchase(item)
          if (!receipt) return false
          // TODO(server): send kvitteringen til Supabase Edge Function for validering før innvilgelse.
          const ok = run(actions.grantPurchase(get().game, itemId, Date.now()), 'cup') !== null
          if (ok) get().toast(`${item.name} er aktivert.`, 'good')
          return ok
        },

        claimPass: (level, track) => void run(actions.claimPassReward(get().game, level, track)),
        claimInspection: (index) => {
          if (run(actions.claimInspectionTier(get().game, index))) get().toast('Tilsynsbelønning hentet.', 'good')
        },

        doubleLastShift: async () => {
          const last = get().game.shift.last
          if (!last || last.doubled) return
          if (!(await get().watchAd('dobbel_vaktutbetaling'))) return
          if (run(actions.doubleLastShift(get().game))) get().toast('Vaktutbetalingen er doblet!', 'good')
        },
        markShiftReportSeen: () => void run(actions.markShiftReportSeen(get().game)),
        claimShiftReport: () => run(actions.claimShiftReport(get().game), 'stamp') !== null,
        claimOnboardingReward: () => {
          const r = run(actions.claimOnboardingReward(get().game), 'fanfare')
          if (r) get().toast(`Velkomstbonus: +${r.kaffekopper} Kaffekopper og +${r.budget} kr.`, 'info')
          return r !== null
        },
        dismissOnboarding: () => void run(actions.dismissOnboarding(get().game)),
        skipCalmStart: () => void run(actions.skipCalmStart(get().game)),

        checkInMorgenkaffe: () => run(actions.checkInMorgenkaffe(get().game, Date.now()), 'cup')?.reward ?? null,
        resolveAvvik: (count) => {
          const r = run(actions.resolveAvvik(get().game, count), 'stamp')
          if (r) get().toast(r.closed === 1 ? 'Avviket er behandlet og lukket.' : `${r.closed} avvik er behandlet og lukket.`, 'info')
          return r !== null
        },
        holdNextOfKinMeeting: () => {
          const r = run(actions.holdNextOfKinMeeting(get().game), 'good')
          if (r) get().toast(r.inspectionBonus > 0 ? `Pårørendesamtale holdt: +${BALANCE.meetingTrivsel} trivsel og tilsynspoeng.` : `Pårørendesamtale holdt: +${BALANCE.meetingTrivsel} trivsel.`, 'info')
          return r !== null
        },
        acknowledgeDiscoveries: () => {
          const game = get().game
          if (game.discoveries.unseen.length === 0) return
          const r = actions.acknowledgeDiscoveries(game)
          if (r.ok) {
            set({ game: r.state })
            flushSave()
          }
        },

        rotateWard: (choice) => {
          const ok = run(actions.rotateWard(get().game, choice)) !== null
          if (ok) get().toast('Avdelingen er overlevert. Lykke til med det nye oppdraget!', 'good')
          return ok
        },

        watchAd: (placement) => {
          const provider = getAdProvider()
          if (provider) return provider.show(placement)
          return new Promise<boolean>((resolve) => set({ ad: { placement, resolve } }))
        },
        finishAd: (watched) => {
          const ad = get().ad
          if (!ad) return
          set({ ad: null })
          ad.resolve(watched)
        },
      }
    },
    {
      name: 'vaktrommet-save',
      version: STATE_VERSION,
      storage: debouncedStorage,
      partialize: (s) => ({ game: s.game }),
      // Eldre lagringsformat løftes av merge() under – her sendes det bare videre.
      migrate: (persisted) => persisted as Persisted,
      // Hver innlasting går gjennom migrateGameState: nye felter får trygge
      // standardverdier, og spilleren beholder alt som er opparbeidet.
      merge: (persisted, current) => ({
        ...current,
        game: migrateGameState((persisted as Partial<Persisted> | undefined)?.game, Date.now()),
      }),
    },
  ),
)
