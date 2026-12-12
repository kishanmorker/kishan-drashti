// The single beat table (spec section 4) and the pure function from scroll position to stage state: scrolling back
// replays everything exactly. Stage beats have their length in svh; flow sections (gallery, recap, credits, end) are
// measured. A stage beat followed by a flow section gets a 100svh tail, so its last state holds while the flow rises.
import type { Geo } from './geo'
import type { SceneId } from './scenes'

export type BeatId = 'cover' | 'mangal' | 'aarav' | 'priya' | 'gallery' | 'date' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing' | 'recap' | 'credits' | 'end'

export interface BeatDef {
  id: BeatId
  kind: 'stage' | 'flow'
  /** scroll length in svh (stage beats) */
  len: number
  /** extra svh while the next flow section rises */
  tail: number
  /** rests (snap points) in local svh */
  rests: number[]
}

export const BEATS: BeatDef[] = [
  { id: 'cover', kind: 'stage', len: 40, tail: 0, rests: [0] },
  { id: 'mangal', kind: 'stage', len: 75, tail: 0, rests: [52] },
  { id: 'aarav', kind: 'stage', len: 90, tail: 0, rests: [30, 58] },
  { id: 'priya', kind: 'stage', len: 72, tail: 0, rests: [8, 38] },
  // first light: a gold-thread ring from her hand (where his will be) turns Priya's card into the two of them, lit
  { id: 'date', kind: 'stage', len: 70, tail: 0, rests: [28] },
  { id: 'pithi', kind: 'stage', len: 130, tail: 0, rests: [85] },
  { id: 'sangeet', kind: 'stage', len: 130, tail: 0, rests: [85] },
  { id: 'satak', kind: 'stage', len: 130, tail: 0, rests: [85] },
  { id: 'lagna', kind: 'stage', len: 160, tail: 0, rests: [85, 134] },
  // memories before the end: the lights go down on the Lagna and the screening room lights its screen
  { id: 'gallery', kind: 'stage', len: 64, tail: 0, rests: [12] },
  { id: 'closing', kind: 'stage', len: 120, tail: 76, rests: [85] },
  { id: 'recap', kind: 'flow', len: 0, tail: 0, rests: [] },
  { id: 'credits', kind: 'flow', len: 0, tail: 0, rests: [] },
  // post-credits (the kids' tahuko) and the final card: fixed frames over the lit couple. The page ends at local 50
  // (about 40 when the URL bar is hidden and 100lvh is near 110svh), always inside the final card's range (from 30)
  { id: 'end', kind: 'stage', len: 150, tail: 0, rests: [8, 40] },
]

export const CEREMONY_CHAIN: { id: BeatId & SceneId; prev: SceneId; camFrom: number }[] = [
  { id: 'pithi', prev: 'date', camFrom: 1.03 },
  { id: 'sangeet', prev: 'pithi', camFrom: 1.04 },
  { id: 'satak', prev: 'sangeet', camFrom: 1.04 },
  { id: 'lagna', prev: 'satak', camFrom: 1.04 },
  { id: 'closing', prev: 'lagna', camFrom: 1.06 },
]

export type FrameKey =
  | 'cover'
  | 'shloka'
  | 'shlokaB'
  | 'intertitle'
  | 'aaravA'
  | 'aaravB'
  | 'aaravT'
  | 'priyaA'
  | 'priyaB'
  | 'priyaT'
  | 'date'
  | 'pithi'
  | 'sangeet'
  | 'satak'
  | 'lagnaA'
  | 'lagnaB'
  | 'closing'
  | 'gallery'
  | 'kids'
  | 'final'
  | 'tc-pithi'
  | 'tc-sangeet'
  | 'tc-satak'
  | 'tc-lagna'

export interface Track {
  geo: Geo
  /** px of one svh */
  sv: number
  tops: Record<BeatId, number>
  heights: Record<BeatId, number>
  /** absolute y of the kids' block top (post-credits light) */
  kidsY: number
  /** viewport height used for flow sections entering */
  ih: number
}

export const RING_END = 1.08

// ---- easing ----------------------------------------------------------------------------------------------------------
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t)
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
export const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2
export const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

// ---- state -----------------------------------------------------------------------------------------------------------
export interface Look {
  scene: SceneId
  lights: number
  cast: number
  title: number
  /** key travel 0..1 (az0 -> az1) */
  key: number
  /** plate multiplier */
  plate: number
}

export interface StageEval {
  beat: BeatId
  local: number
  A: Look
  B: Look | null
  /** normalised ring radius (B inside) */
  ring: number
  ignite: number
  cam: number
  anchor: 'wide' | 'medium' | 'cardGroom' | 'cardBride'
  fog: number
  fogAll: number
  /** which frame's top sets the fog line */
  fogFrame: FrameKey | null
  /** the fog line glides from another frame's level (k = 1: all of `from`) */
  fogBlend?: { from: FrameKey; k: number }
  diya: number
  /** 0 open, 1 slit on the hands, 2 shut at mid-screen */
  bars: number
  barsAt: 'hands' | 'mid'
  rail: number
  shlokaP: number
  lamps: number
  /** the ring's variant: the scene the ring turns into */
  burnInto: SceneId | null
}

const look = (scene: SceneId, o: Partial<Look> = {}): Look => ({ scene, lights: 1, cast: 1, title: 1, key: 0, plate: 1, ...o })
/** The dark between ideas (before and after the gallery): kohl night at 55%, never black (Parda is only the bars). */
/** Where Priya's card camera creep ends (the first light eases back from it). */
export const PRIYA_CAM_END = 1.068

const DARK = (): Look => look('dark', { lights: 0.05, cast: 0, title: 0, plate: 0.55 })

export function beatAt(y: number, t: Track): BeatId {
  let id: BeatId = 'cover'
  for (const b of BEATS) if (y >= t.tops[b.id] - 0.5) id = b.id
  return id
}

export const at = (t: Track, id: BeatId, local: number) => t.tops[id] + local * t.sv

/** Absolute on/off ranges of the fixed text frames (y in px). */
export function frameRanges(t: Track): Record<FrameKey, [number, number]> {
  const A = (id: BeatId, l: number) => at(t, id, l)
  const r: Partial<Record<FrameKey, [number, number]>> = {
    cover: [-1e9, A('mangal', 2)],
    shloka: [A('mangal', 20), A('aarav', 1)],
    shlokaB: [A('mangal', 50), A('aarav', 1)],
    intertitle: [A('aarav', 8), A('aarav', 15)],
    aaravA: [A('aarav', 29), A('aarav', 56)],
    aaravB: [A('aarav', 57), A('priya', 0)],
    aaravT: [A('aarav', 57), A('priya', 0)],
    priyaA: [A('priya', 7), A('priya', 36)],
    priyaB: [A('priya', 37), A('priya', 66)],
    priyaT: [A('priya', 37), A('priya', 66)],
    date: [A('date', 26), A('pithi', 0.85)],
    pithi: [A('pithi', 81.6), A('sangeet', 0.85)],
    sangeet: [A('sangeet', 81.6), A('satak', 0.85)],
    satak: [A('satak', 81.6), A('lagna', 0.85)],
    lagnaA: [A('lagna', 81.6), A('lagna', 118)],
    lagnaB: [A('lagna', 132), A('gallery', 1)],
    gallery: [A('gallery', 9), A('closing', 4.5)],
    closing: [A('closing', 80), A('closing', 106)],
    kids: [A('end', -100), A('end', 26)],
    final: [A('end', 30), 1e12],
  }
  for (const id of ['pithi', 'sangeet', 'satak', 'lagna'] as const) r[`tc-${id}`] = [A(id, 0.18 * 85), A(id, 0.44 * 85)]
  return r as Record<FrameKey, [number, number]>
}

/** Where each frame rests (jump-cut target when focus enters it, picker targets). */
export function frameRest(t: Track, k: FrameKey): number {
  const A = (id: BeatId, l: number) => at(t, id, l)
  switch (k) {
    case 'cover':
      return 0
    case 'shloka':
    case 'shlokaB':
      return A('mangal', 52)
    case 'intertitle':
      return A('aarav', 11)
    case 'aaravA':
      return A('aarav', 30)
    case 'aaravB':
    case 'aaravT':
      return A('aarav', 58)
    case 'priyaA':
      return A('priya', 8)
    case 'priyaB':
    case 'priyaT':
      return A('priya', 38)
    case 'date':
      return A('date', 28)
    case 'gallery':
      return A('gallery', 12)
    case 'kids':
      return A('end', 8)
    case 'final':
      return A('end', 40)
    case 'lagnaA':
      return A('lagna', 85)
    case 'lagnaB':
      return A('lagna', 134)
    case 'pithi':
    case 'sangeet':
    case 'satak':
    case 'closing':
      return A(k, 85)
    default:
      return A(k.slice(3) as BeatId, 85)
  }
}

export function railAt(y: number, t: Track) {
  return clamp01((y - t.tops.cover) / Math.max(1, at(t, 'lagna', 85) - t.tops.cover))
}

export function evaluate(y: number, t: Track): StageEval {
  const beat = beatAt(y, t)
  const l = (y - t.tops[beat]) / t.sv
  const out: StageEval = {
    beat,
    local: l,
    A: look('cover'),
    B: null,
    ring: 0,
    ignite: 0,
    cam: 1,
    anchor: 'medium',
    fog: 1,
    fogAll: 0,
    fogFrame: null,
    diya: 0,
    bars: 0,
    barsAt: 'hands',
    rail: railAt(y, t),
    shlokaP: 0,
    lamps: 0,
    burnInto: null,
  }
  switch (beat) {
    case 'cover': {
      const k = clamp01(l / 40)
      out.A = look('cover', { key: k })
      out.cam = 1 + 0.02 * k
      out.anchor = 'wide'
      out.fogFrame = 'cover'
      break
    }
    case 'mangal': {
      const k = easeInOutSine(clamp01(l / 20))
      out.A = look('cover', { key: 1, lights: lerp(1, 0.08, k), title: 1 - k, plate: lerp(1, 0.72, k) })
      out.diya = easeOutQuad(clamp01((l - 18) / 10))
      out.cam = 1.02
      out.anchor = 'wide'
      out.shlokaP = clamp01((l - 28) / 22)
      out.fogFrame = 'cover'
      break
    }
    case 'aarav': {
      if (l < 12) {
        out.A = look('cover', { key: 1, lights: 0.08, title: 0, plate: 0.72 })
        out.diya = 1
        out.cam = 1.02
        out.anchor = 'wide'
        out.shlokaP = 1
      } else {
        out.A = look('cardGroom', { title: l >= 29 ? 1 : 0 })
        out.anchor = 'cardGroom'
        out.cam = l < 22 ? 1 : l < 30 ? lerp(1, 1.05, easeOutQuad((l - 22) / 8)) : lerp(1.05, 1.07, clamp01((l - 30) / 60))
      }
      out.barsAt = 'mid'
      out.bars = l < 8 ? 2 * easeInOutCubic(clamp01(l / 8)) : l < 16 ? 2 : l < 22 ? 2 * (1 - easeInOutCubic((l - 16) / 6)) : 0
      out.fogFrame = 'aaravT'
      break
    }
    case 'priya': {
      out.anchor = 'cardBride'
      out.fogFrame = 'priyaT'
      // after her notes leave (66), the light goes down on her (66-71, she sinks to a rim-lit silhouette, her name dims)
      // and the dark figure leaves the empty spot (70-72), so the first light never shows her twice (her card and the
      // couple are not one pose)
      const kd = easeInOutSine(clamp01((l - 66) / 4))
      out.A = look('cardBride', { title: l >= 7 ? 1 : 0, lights: lerp(1, 0.1, kd), cast: 1 - clamp01((l - 70.5) / 1.5) })
      out.cam = l < 8 ? lerp(1, 1.05, easeOutQuad(clamp01(l / 8))) : lerp(1.05, PRIYA_CAM_END, clamp01((l - 8) / 64))
      break
    }
    case 'date': {
      // first light: a gold-thread ring opens from her hand (the couple's hands in the next shot) and turns Priya's card
      // into the two of them on the day; the camera eases from her card's creep back to 1 while the ring crosses
      out.fogFrame = 'date'
      if (l < 26) {
        // the light blooms fast from the hands, then slows to the corners (no lone spark on the dark)
        const k = easeOutCubic(clamp01(l / 24))
        out.anchor = 'cardBride'
        out.A = look('cardBride', { title: 1, lights: 0.1, cast: 0 })
        out.B = look('date')
        out.ring = k * RING_END
        out.burnInto = 'date'
        out.ignite = l < 4 ? Math.sin((l / 4) * Math.PI) * 0.7 : 0
        out.cam = lerp(PRIYA_CAM_END, 1, k)
        out.fog = l < 20 ? 0.35 : lerp(0.35, 1, easeOutQuad((l - 20) / 6))
      } else {
        const k = clamp01((l - 28) / 42)
        out.anchor = 'medium'
        out.A = look('date', { key: k })
        out.cam = 1 + 0.03 * k
      }
      break
    }
    case 'gallery': {
      // fade through dark (a new idea: memories): the Lagna's lights go down, then the screening room is kohl night
      const k = easeInOutSine(clamp01(l / 12))
      out.anchor = 'medium'
      // the giant title goes first (gone by 7), so nothing of it shows behind ઝલક when the screen lights at 9
      const kt = easeInOutSine(clamp01(l / 7))
      // the light goes down on them first (solid figures in shadow, never see-through); only then, dark on dark and
      // behind the lit screen, does the silhouette leave
      const kl = easeInOutSine(clamp01(l / 8))
      const kc = clamp01((l - 8.5) / 2.5)
      out.A = k < 1 ? look('lagna', { key: 1, lights: lerp(1, 0.05, kl), title: 1 - kt, cast: 1 - kc, plate: lerp(1, 0.55, k) }) : DARK()
      out.cam = 1.06 - 0.06 * k
      break
    }
    case 'pithi':
    case 'sangeet':
    case 'satak':
    case 'lagna':
    case 'closing': {
      const link = CEREMONY_CHAIN.find((c) => c.id === beat)!
      const X = beat as SceneId
      const u = l / 85
      out.anchor = 'medium'
      out.fogFrame = beat === 'lagna' ? (l < 118 ? 'lagnaA' : 'lagnaB') : (beat as FrameKey)
      const prev = beat === 'closing' ? DARK() : look(link.prev, { key: 1 })
      if (u < 1 && beat === 'closing') {
        // after the screening room: light comes up from their hands (the gold thread), no slit on the dark
        // the light blooms fast from their hands, then slows to fill the corners (the screen leaves at u 0.05, so the
        // ring is already open when it does: no lone spark on the dark)
        const k = easeOutCubic(clamp01(u / 0.88))
        out.burnInto = X
        out.A = prev
        out.cam = 1
        if (u < 0.88) {
          out.B = look(X)
          out.ring = k * RING_END
          out.fog = 0.35
        } else if (u >= 0.88) {
          out.A = look(X)
          out.fog = lerp(0.35, 1, easeOutQuad(clamp01((u - 0.88) / 0.1)))
        }
        out.ignite = u < 0.08 ? Math.sin((u / 0.08) * Math.PI) * 0.7 : 0
      } else if (u < 1) {
        out.burnInto = X
        out.A = prev
        out.cam = link.camFrom
        // the hand-over: the floor that carried the last billing sinks as soon as the billing has gone (it leaves @0.01,
        // or 2svh later through the hysteresis), so the whole couple stands in shot for a breath before the bars close
        // in: never an empty floor where the words were, never words over a sinking floor
        if (u < 0.21) {
          out.fog = lerp(1, 0.35, easeOutQuad(clamp01((u - 0.034) / 0.046)))
          // its line starts at the old billing's level and glides to the new one's while the bars close (no jump)
          if (link.prev === 'date' || link.prev === 'pithi' || link.prev === 'sangeet' || link.prev === 'satak')
            out.fogBlend = { from: link.prev, k: 1 - easeInOutCubic(clamp01((u - 0.07) / 0.14)) }
        }
        if (u >= 0.07 && u < 0.21) {
          const k = easeInOutCubic((u - 0.07) / 0.14)
          out.bars = k
          out.cam = lerp(link.camFrom, 1.08, k)
        } else if (u >= 0.21 && u < 0.32) {
          const k = easeOutQuad((u - 0.21) / 0.11)
          out.bars = 1
          out.cam = 1.08
          out.fog = 0.35
          out.ignite = k
          out.ring = 0.05 * k
          out.B = look(X)
        } else if (u >= 0.32 && u < 0.44) {
          const k = easeOutCubic((u - 0.32) / 0.12)
          out.bars = 1 - k
          out.cam = 1.08
          out.fog = 0.35
          out.ignite = 1 - 0.75 * k
          out.ring = 0.05 + 0.2 * k
          out.B = look(X)
        } else if (u >= 0.44 && u < 0.92) {
          const k = easeInOutSine((u - 0.44) / 0.48)
          out.cam = lerp(1.08, 1, k)
          out.fog = 0.35
          out.ignite = 0.25 * (1 - clamp01(k * 4))
          out.ring = 0.25 + (RING_END - 0.25) * k
          out.B = look(X)
        } else if (u >= 0.92) {
          out.A = look(X)
          out.cam = 1
          out.fog = lerp(0.35, 1, easeOutQuad((u - 0.92) / 0.08))
        }
      } else {
        const k = clamp01((l - 85) / 45)
        out.A = look(X, { key: k })
        out.cam = 1 + 0.04 * k
        if (beat === 'lagna') {
          out.A.key = clamp01((l - 85) / 90)
          out.cam = l < 118 ? 1 : lerp(1, 1.06, easeInOutQuad(clamp01((l - 118) / 14)))
          out.lamps = clamp01((l - 118) / 12)
        }
        // the closing stays lit while the recap rises over it on its own fog (no dim, empty frame between them)
        if (beat === 'closing') out.cam = 1 + 0.02 * k
      }
      break
    }
    case 'recap':
    case 'credits': {
      // the recap and the credits roll on their own night floor; behind them the closing look waits, lit for the
      // post-credits scene, so the credits' trailing edge uncovers the couple in warm light
      out.A = look('closing', { key: 1, lights: beat === 'recap' ? 1 : 0.8, title: beat === 'recap' ? 1 : 0 })
      out.fogAll = beat === 'recap' ? 0 : 0.15
      out.cam = 1.02
      out.fogFrame = beat === 'credits' ? 'kids' : null
      break
    }
    case 'end': {
      out.A = look('closing', { key: 1, lights: 0.8, title: 0 })
      out.fogAll = 0.15
      out.cam = 1.02
      out.fogFrame = l < 28 ? 'kids' : 'final'
      break
    }
  }
  return out
}
