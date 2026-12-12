// The score: chapters, lengths (svh), rests, camera poses, outfit changes and world reveals, written as data.
// It is the single source for the clock, the snap markers and the stage. Section 12 of the spec, with the
// changes listed in MOTION.md (in-flow paper chapters get one extra screen in front of them to rise natively).
import { E, lerp, prog, type Ease, type EaseName } from './ease'
import type { WorldId } from './worlds'

export type ChId =
  | 'cover'
  | 'mangal'
  | 'groom'
  | 'bride'
  | 'families'
  | 'shubhdin'
  | 'pithi'
  | 'sangeet'
  | 'satak'
  | 'lagna'
  | 'hosts'
  | 'gallery'
  | 'closing'
  | 'recap'

export type Look = 'lagna' | 'pithi' | 'sangeet' | 'satak' | 'closing'
export type CeremonyId = 'pithi' | 'sangeet' | 'satak' | 'lagna'

export interface Chapter {
  id: ChId
  /** Length in svh; for flow chapters this is a minimum (content decides). */
  len: number
  /** In normal flow, painted over the stage (paper chapters). */
  flow?: boolean
  /** Composed rests (snap points), local svh. */
  rests: number[]
  /** Field world once the chapter has settled. */
  world: WorldId
  /** Arrival: the incoming world opens from the hands over `front`, and the DOM field swaps at `swap`. */
  arrive?: { from: WorldId; front: [number, number]; swap: number; ease: EaseName; quant: number }
  /** Look at rest, and the outfit change into it. */
  look: Look
  change?: { from: Look; at: [number, number] }
  /** Soft bell at the poster rest (forward only, once per visit). */
  bell?: number
}

export const CHAPTERS: Chapter[] = [
  { id: 'cover', len: 90, rests: [0], world: 'card', look: 'lagna' },
  { id: 'mangal', len: 80, rests: [45], world: 'card', look: 'lagna' },
  { id: 'groom', len: 100, rests: [38, 49, 73, 88], world: 'card', look: 'lagna' },
  { id: 'bride', len: 100, rests: [38, 49, 73, 88], world: 'card', look: 'lagna' },
  { id: 'families', len: 120, rests: [44, 96], world: 'card', look: 'lagna' },
  { id: 'shubhdin', len: 90, rests: [45], world: 'card', look: 'lagna' },
  {
    id: 'pithi',
    len: 160,
    rests: [82, 124],
    world: 'pithi',
    arrive: { from: 'card', front: [2, 32], swap: 32, ease: 'lin', quant: 0 },
    look: 'pithi',
    change: { from: 'lagna', at: [22, 66] },
    bell: 78,
  },
  {
    id: 'sangeet',
    len: 160,
    rests: [82, 124],
    world: 'sangeet',
    arrive: { from: 'pithi', front: [2, 32], swap: 32, ease: 'lin', quant: 8 },
    look: 'sangeet',
    change: { from: 'pithi', at: [22, 66] },
    bell: 78,
  },
  {
    id: 'satak',
    len: 160,
    rests: [82, 124],
    world: 'satak',
    arrive: { from: 'sangeet', front: [2, 32], swap: 32, ease: 'lin', quant: 0 },
    look: 'satak',
    change: { from: 'sangeet', at: [22, 66] },
    bell: 78,
  },
  {
    id: 'lagna',
    // 220 as specified, plus one screen at the end in which the hosts' paper rises natively over the night.
    len: 320,
    rests: [92, 140, 192],
    world: 'lagna',
    arrive: { from: 'satak', front: [4, 42], swap: 42, ease: 'lin', quant: 0 },
    look: 'lagna',
    change: { from: 'satak', at: [24, 80] },
    bell: 88,
  },
  { id: 'hosts', len: 140, flow: true, rests: [], world: 'paper', look: 'lagna' },
  { id: 'gallery', len: 100, flow: true, rests: [0], world: 'paper', look: 'lagna' },
  {
    id: 'closing',
    // poster, reading frame and final frame, plus one screen at the end in which the recap paper rises natively
    len: 260,
    rests: [68, 112, 148],
    world: 'paper',
    look: 'closing',
    change: { from: 'lagna', at: [14, 52] },
    bell: 62,
  },
  { id: 'recap', len: 130, flow: true, rests: [], world: 'paper', look: 'closing' },
]

export const IDX = Object.fromEntries(CHAPTERS.map((c, i) => [c.id, i])) as Record<ChId, number>
export const CEREMONIES: CeremonyId[] = ['pithi', 'sangeet', 'satak', 'lagna']

/* ---------------------------------------------------------------- camera */

export interface Pose {
  /** Box height (svh), box top (svh), horizontal shift (vw). */
  h: number
  top: number
  dx: number
}
/** Reading blocks whose bottom edge solves the shot below them, keyed by frame. */
export type CloseKey =
  | 'mangal'
  | 'famA'
  | 'famB'
  | 'famC'
  | 'shubh'
  | 'pithi'
  | 'sangeet'
  | 'satak'
  | 'lagna1'
  | 'lagna2'
  | 'closing'
export type CloseTops = Partial<Record<CloseKey, number>>

/** What the camera needs from the layout: the bottom (px) of each reading block, px per svh, and where the
 *  recap's paper starts rising over the closing (local svh of the closing). */
export interface Cam {
  bottoms: CloseTops
  svh: number
  closingRise?: number
}

type Shot = [h: number, top: number]
/** Each chapter has its own camera (12 Dec, stage 2): the couple is never the same picture twice in a row.
 *  COVER: full length, small, centred (the welcome lockup). MANGAL: a big, low two-shot under the shloka, the diya
 *  at the bottom edge. HOUSES: a medium shot under the two family houses, panning from the groom to the bride.
 *  BIG: a close two-shot (faces large) under the families' blessing line. FAR: a long shot, the couple small at the
 *  foot of the shubh din's date. DIVE: the push-in that carries every arrival (the screen is never a bare field).
 *  FULL: the poster. CLOSE: the reading frames. FINAL: the closing's last frame (title, couple, two actions). */
const COVER: Shot = [50, 82 - 0.983 * 50]
const FULL: Shot = [62, 90 - 0.983 * 62]
const OFF: Shot = [66, 102]
const DIVE: Shot = [86, 25]
const FINAL: Shot = [55, 78.5 - 0.983 * 55]
const CLOSE_H = 66

/** Box top for a CLOSE frame whose reading block ends at `bottomPx`: the safa clears it by 16 px. */
export function solveClose(bottomPx: number, svh: number, h = CLOSE_H) {
  const t = (bottomPx + 16) / svh - 0.026 * h
  return Math.min(98, Math.max(18, t))
}

type Key = [at: number, h: number, top: number, ease?: Ease]
type DxKey = [at: number, dx: number, ease?: Ease]

function chan<T extends { 0: number }>(keys: T[], l: number, pick: (k: T) => number, easeOf: (k: T) => Ease | undefined): number {
  if (l <= keys[0][0]) return pick(keys[0])
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]
    if (l <= k[0]) {
      const p = keys[i - 1]
      const t = (l - p[0]) / (k[0] - p[0] || 1)
      return lerp(pick(p), pick(k), (easeOf(k) ?? E.camera)(t))
    }
  }
  return pick(keys[keys.length - 1])
}

/** Camera keys per chapter (local svh). */
function poseKeys(id: ChId, cam: Cam): { hk: Key[]; dk: DxKey[] } {
  const under = (k: CloseKey, h: number): Shot => {
    const b = cam.bottoms[k]
    return [h, b === undefined ? 54 : solveClose(b, cam.svh, h)]
  }
  const close = (k: CloseKey) => under(k, CLOSE_H)
  const at = (l: number, p: Shot, e?: Ease): Key => [l, p[0], p[1], e]
  const still: DxKey[] = [[0, 0]]
  const mangal = under('mangal', 100)
  const houses = under('famA', 70)
  const big = under('famC', 112)
  // the far shot stands the couple on the bottom edge; a tall date block (English at 360) lowers them further
  const farH = 40
  const far: Shot = [farH, Math.max(96 - 0.983 * farH, under('shubh', farH)[1])]
  switch (id) {
    case 'cover':
      return { hk: [at(0, COVER), at(56, COVER), at(90, mangal)], dk: still }
    case 'mangal':
      return { hk: [at(0, mangal), at(80, mangal)], dk: still }
    case 'groom':
      // the intro's shutter opens over the Mangalacharan's frame; the couple sinks away behind it
      return { hk: [at(0, mangal), at(14, OFF, E.camera)], dk: still }
    case 'bride':
      // the couple starts rising behind the bride's closing shutter (the intros' layer is above the stage)
      return { hk: [at(0, OFF), at(92, OFF), at(100, [houses[0], houses[1] + 22], E.out)], dk: [[0, -8]] }
    case 'families':
      // rises looking at the groom while the varpaksh house prints, pans to the bride for the kanyapaksh, settles
      // centred under both houses; then pushes in to the close two-shot under the blessing line
      return {
        hk: [at(0, [houses[0], houses[1] + 22]), at(12, houses, E.out), at(58, houses), at(82, big), at(120, big)],
        dk: [[0, -8], [12, -8], [26, 8, E.camera], [38, 0, E.camera]],
      }
    case 'shubhdin':
      // pulls far back: the date is the hero, the couple stands small at its foot
      return { hk: [at(0, big), at(20, far), at(90, far)], dk: still }
    case 'pithi':
      return { hk: [at(0, far), at(22, DIVE, E.out), at(44, FULL), at(86, FULL), at(104, close('pithi'))], dk: [[0, 0], [22, -4], [44, 0]] }
    case 'sangeet':
      return { hk: [at(0, close('pithi')), at(22, DIVE, E.out), at(44, FULL), at(86, FULL), at(104, close('sangeet'))], dk: [[0, 0], [22, 4], [44, 0]] }
    case 'satak':
      return { hk: [at(0, close('sangeet')), at(22, DIVE, E.out), at(44, FULL), at(86, FULL), at(104, close('satak'))], dk: [[0, 0], [22, -4], [44, 0]] }
    case 'lagna':
      // as the hosts' paper rises (220-320), the whole Lagna frame scrolls away with it one-to-one, so the paper's
      // edge never shows the couple's heads over a wall
      return {
        hk: [at(0, close('satak')), at(24, DIVE, E.out), at(48, FULL), at(100, FULL), at(118, close('lagna1')), at(150, close('lagna1')), at(166, close('lagna2')), at(220, close('lagna2')), at(320, [CLOSE_H, close('lagna2')[1] - 100], E.lin)],
        dk: still,
      }
    case 'hosts':
    case 'gallery':
      return { hk: [at(0, OFF)], dk: still }
    case 'closing': {
      // the couple rises as the gallery leaves, at about scroll speed, so the paper never stands empty; the poster,
      // the reading frame, then the final frame (title, couple, RSVP, share). When the recap's paper rises, the whole
      // closing scrolls away with it one-to-one, so the paper's edge never slices a face or a line of text.
      const r = cam.closingRise ?? 170
      const away: Shot = [FINAL[0], FINAL[1] - 120]
      return {
        hk: [at(-70, OFF, E.lin), at(30, FULL, E.out), at(72, FULL), at(90, close('closing')), at(118, close('closing')), at(136, FINAL), at(r, FINAL), at(r + 120, away, E.lin)],
        dk: still,
      }
    }
    case 'recap':
      // the paper covers the stage from here on
      return { hk: [at(0, OFF)], dk: still }
  }
}

export function poseAt(i: number, l: number, cam: Cam): Pose {
  const id = CHAPTERS[i].id
  const { hk, dk } = poseKeys(id, cam)
  return {
    h: chan(hk, l, (k) => k[1], (k) => k[3]),
    top: chan(hk, l, (k) => k[2], (k) => k[3]),
    dx: chan(dk, l, (k) => k[1], (k) => k[2]),
  }
}

/** The tallest shot (svh): textures are decoded for it. */
export const MAX_SHOT_H = 112

/* ---------------------------------------------------------------- outfits and worlds */

export interface LookState {
  a: Look
  b: Look
  p: number
}

export function lookAt(i: number, l: number): LookState {
  const c = CHAPTERS[i]
  if (!c.change) return { a: c.look, b: c.look, p: 1 }
  const t = prog(l, c.change.at[0], c.change.at[1])
  return { a: c.change.from, b: c.look, p: E.smoother(t) }
}

export interface WorldState {
  /** DOM field world. */
  field: WorldId
  /** World whose light (rim, tint) the couple wears, and how far it has come up. */
  light: WorldId
  lightK: number
  /** The canvas world pass during an arrival (null when not drawn). */
  pass: null | { to: WorldId; front: number; quant: number }
}

export function worldAt(i: number, l: number): WorldState {
  const c = CHAPTERS[i]
  const a = c.arrive
  if (!a) {
    // Flow chapters: the paper covers the stage once its top reaches the top of the screen.
    if (c.flow) return { field: l >= 0 ? c.world : CHAPTERS[i - 1].world, light: c.world, lightK: 1, pass: null }
    return { field: c.world, light: c.world, lightK: 1, pass: null }
  }
  if (l < a.swap) {
    const f = prog(l, a.front[0], a.front[1])
    const front = (E[a.ease] as Ease)(f)
    return { field: a.from, light: a.from, lightK: 1 - prog(l, 0, 12), pass: front > 0 ? { to: c.world, front, quant: a.quant } : null }
  }
  return { field: c.world, light: c.world, lightK: prog(l, a.swap, a.swap + 18), pass: null }
}

/** Visible contact shadow only while the feet are on screen (COVER and FULL shots). */
export function shadowK(p: Pose) {
  const feet = p.top + 0.983 * p.h
  return 1 - prog(feet, 92, 100)
}
