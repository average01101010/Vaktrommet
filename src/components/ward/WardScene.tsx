import { useEffect, useRef } from 'react'
import { SHIFT_ORDER } from '@/data/balance'
import { liveMinute, MIN_PER_DAY, MIN_PER_SHIFT, minuteOfDay } from '@/engine/time'
import { sound } from '@/services/sound'
import type { UpgradeLevels, WardTypeId } from '@/types'
import { Crew, residentCountFor, Residents, type AgentInput, type CrewContext } from './scene/agents'
import { drawScene, type LightLayer } from './scene/draw'
import { makeView, type View } from './scene/iso'
import { doorCountFor, doorLayout, type DoorSlot, type SceneNote } from './scene/layout'
import { SceneEvents } from './scene/sceneEvents'

export interface WardSceneProps {
  /** Motorens spillminutt og tidspunktet for siste steg – scenen interpolerer selv. */
  minute: number
  lastTickAt: number
  upgrades: UpgradeLevels
  wardType: WardTypeId
  /** Antall senger – styrer hvor mange pasientdører og beboere som vises. */
  beds: number
  trivsel: number
  /** Dekning (0–1) og snittstress på vakta som går: bestemmer tempoet i rommet og hva som skjer der. */
  coverage: number
  avgStress: number
  /** Et takkekort fra pårørende virker akkurat nå. */
  thanksActive: boolean
  /** Arbeidstøyet på avdelingen. */
  uniform: string
  /** Aktive Post-it-lapper. */
  notes: SceneNote[]
  /** De som er på jobb akkurat nå. */
  crew: AgentInput[]
  className?: string
}

/** De siste og første minuttene av en vakt brukes til rapport rundt bordet. */
const RAPPORT_MINUTES = 20

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

/**
 * 2.5D isometrisk visning av vaktrommet og korridoren, tegnet på et lettvekts
 * 2D-canvas. Ingen spillmotor – bare former, faste stier og litt sprett.
 *
 * Scenen er en ren avspeiling av spilltilstanden: døgnrytme og vaktskifte
 * styrer hvor pleierne er, dekning og stress styrer tempoet, og senger,
 * oppgraderinger og avdelingstype styrer hva som står i rommet. Beboerne og
 * mikro-hendelsene (scene/sceneEvents.ts) er pynt oppå dette: de leser
 * situasjonen, men endrer aldri spilltilstanden.
 */
export function WardScene(props: WardSceneProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const lightCanvas = document.createElement('canvas')
    const layer: LightLayer = { canvas: lightCanvas, ctx: lightCanvas.getContext('2d')! }
    const crew = new Crew()
    const residents = new Residents()
    const events = new SceneEvents()
    // Til utprøving i nettleserkonsollen: __vaktrommetScene.events.force('potteplante')
    if (import.meta.env.DEV) Object.assign(window, { __vaktrommetScene: { crew, residents, events } })
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let view: View = makeView(1, 1)
    let dpr = 1
    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      dpr = Math.min(2.5, window.devicePixelRatio || 1)
      const w = Math.max(1, Math.round(rect.width))
      const h = Math.max(1, Math.round(rect.height))
      for (const c of [canvas, lightCanvas]) {
        c.width = Math.round(w * dpr)
        c.height = Math.round(h * dpr)
      }
      view = makeView(w, h)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    let raf = 0
    let last = performance.now()
    let time = 0
    let crewKey = ''
    let first = true
    let firstResidents = true
    let ringingBefore = 0
    let visible = true
    let doors: DoorSlot[] = []

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (!visible) return
      time += dt

      const p = latest.current
      // Motoren går i faste steg; lys, klokke og koreografi glir jevnt mellom dem.
      const shownMinute = liveMinute(p, Date.now())
      const intoShift = ((shownMinute % MIN_PER_SHIFT) + MIN_PER_SHIFT) % MIN_PER_SHIFT
      const shift = SHIFT_ORDER[Math.floor((((shownMinute % MIN_PER_DAY) + MIN_PER_DAY) % MIN_PER_DAY) / MIN_PER_SHIFT)] ?? 'dag'
      const night = shift === 'natt'
      const tralle = (p.upgrades.medisintralle ?? 0) >= 1

      const context: CrewContext = {
        // Rapport: de siste minuttene av vakta og de første av den neste (overlapp).
        rapport: MIN_PER_SHIFT - intoShift <= RAPPORT_MINUTES || intoShift < RAPPORT_MINUTES,
        night,
        // Tempoet i rommet: underdekning og stress gir hastverk; en ubemannet vakt er maks press.
        urgency: p.crew.length === 0 ? 1 : clamp01(Math.max((0.85 - p.coverage) / 0.45, (p.avgStress - 35) / 40)),
        stille: (p.upgrades.stillerapport ?? 0) >= 1,
        residentInChair: residents.seated('sete'),
      }

      const doorCount = doorCountFor(p.beds)
      if (doors.length !== doorCount) doors = doorLayout(doorCount)
      const graphBefore = crew.graph
      crew.setLayout(doors, tralle, p.wardType)
      if (crew.graph !== graphBefore) {
        // Nytt veinett (flere dører eller ny avdelingstype): det som pågikk, avbrytes.
        events.reset()
        residents.setGraph(crew.graph)
      }

      const key = p.crew.map((c) => c.id).join(',')
      if (key !== crewKey || first) {
        crew.sync(p.crew, context, first)
        crewKey = key
        first = false
      } else {
        // Hold stress/energi oppdatert uten å røre stiene.
        for (const a of crew.agents) {
          const c = p.crew.find((x) => x.id === a.id)
          if (c) {
            a.stress = c.stress
            a.energy = c.energy
          }
        }
      }
      const step = reduced ? dt * 0.6 : dt
      crew.update(step, context, time)
      // Ringesnor: en myk klokke når en ny varsellampe tennes over en pasientdør.
      const ringing = crew.ringing()
      if (ringing > ringingBefore) sound.play('chime')
      ringingBefore = ringing
      residents.update(
        step,
        {
          count: residentCountFor(p.beds, p.wardType, night, Math.floor(shownMinute / MIN_PER_DAY)),
          mood: p.trivsel >= 60 ? 'hjerte' : p.trivsel < 35 ? 'stress' : 'kaffe',
        },
        time,
        firstResidents,
      )
      firstResidents = false
      events.update(step, {
        crew,
        residents,
        doors,
        time,
        ctx: { ward: p.wardType, shift, coverage: p.crew.length === 0 ? 0 : p.coverage, trivsel: p.trivsel, urgency: context.urgency, rapport: context.rapport, tralle },
      })

      drawScene(
        ctx,
        view,
        {
          minuteOfDay: minuteOfDay(shownMinute),
          time: reduced ? time * 0.4 : time,
          upgrades: p.upgrades,
          wardType: p.wardType,
        uniform: p.uniform,
          doors,
          alarms: doors.map((d) => crew.alarmState(d.index)),
          notes: p.notes,
          trivsel: p.trivsel,
          thanksActive: p.thanksActive,
          crew,
          residents: residents.agents,
          events: events.view(),
        },
        layer,
        dpr,
      )
    }
    raf = requestAnimationFrame(frame)

    const onVisibility = () => {
      visible = document.visibilityState === 'visible'
      last = performance.now()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div ref={wrapRef} className={props.className}>
      <canvas ref={canvasRef} className="block h-full w-full" role="img" aria-label="Vaktrommet og korridoren sett ovenfra" />
    </div>
  )
}
