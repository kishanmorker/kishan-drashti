// The beats table (spec 4): chapters with their scroll lengths (svh), rests (snap points) and the text frames each
// shows. Trait groups are computed from INTRO, so the owner's real traits re-time the intros by themselves.
// Global positions count from the cover (0 svh); "local" positions from a chapter's start. Doubles as MOTION.md.
import { INTRO } from '../../_shared/intro'

export type ChId = 'cover' | 'mangal' | 'groom' | 'bride' | 'families' | 'gallery' | 'shubh' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'hosts' | 'closing'

export const GROOM_GROUPS = Math.ceil(INTRO.gu.groom.traits.length / 2)
export const BRIDE_GROUPS = Math.ceil(INTRO.gu.bride.traits.length / 2)

export const ORDER: ChId[] = ['cover', 'mangal', 'groom', 'bride', 'families', 'gallery', 'shubh', 'pithi', 'sangeet', 'satak', 'lagna', 'hosts', 'closing']

const LEN: Record<ChId, number> = {
  cover: 15,
  mangal: 70,
  groom: 62 + 12 * GROOM_GROUPS + 5,
  bride: 87 + 12 * BRIDE_GROUPS + 7,
  families: 115,
  gallery: 70,
  shubh: 55,
  pithi: 130,
  sangeet: 130,
  satak: 130,
  lagna: 200,
  hosts: 70,
  // the lantern veil; then the final block follows in normal flow
  closing: 80,
}

export const CH = (() => {
  const out = {} as Record<ChId, { start: number; len: number; end: number }>
  let s = 0
  for (const id of ORDER) {
    out[id] = { start: s, len: LEN[id], end: s + LEN[id] }
    s += LEN[id]
  }
  return out
})()

/** The pinned track's scroll length in svh (the final block follows it in normal flow). */
export const TRACK = CH.closing.end

/** Global position of a chapter-local position. */
export const g = (id: ChId, local: number) => CH[id].start + local

export function chapterAt(P: number): ChId {
  for (let i = ORDER.length - 1; i >= 0; i--) if (P >= CH[ORDER[i]].start) return ORDER[i]
  return 'cover'
}

/** Snap rests (local), spec 4. The closing's rest is solved at runtime (the final block's position). */
export const RESTS: Record<ChId, number[]> = {
  cover: [0],
  mangal: [60],
  groom: [52, ...Array.from({ length: GROOM_GROUPS }, (_, k) => 68 + 12 * k)],
  bride: [77, ...Array.from({ length: BRIDE_GROUPS }, (_, k) => 93 + 12 * k)],
  families: [62, 105],
  gallery: [50],
  shubh: [42],
  pithi: [77, 120],
  sangeet: [77, 120],
  satak: [77, 120],
  // (wow pass: a rest on the held antarpat at 57 was tried and removed: proximity snapping pulled a guest who
  // stopped mid-reveal back up under the cloth, undoing the moment they had just scrolled)
  lagna: [117, 157, 187],
  hosts: [27, 57],
  closing: [],
}

export type CeremonyId = 'pithi' | 'sangeet' | 'satak' | 'lagna'
export const CEREMONIES: CeremonyId[] = ['pithi', 'sangeet', 'satak', 'lagna']

/** Text frames: shown while on <= P < off (with 0.5 svh hysteresis in the clock). */
export interface FrameSpec {
  id: string
  on: number
  off: number
  /** masked titles have no opacity transition: the veil's edges reveal and wipe them */
  masked?: boolean
}

const BIG = 1e6

export const FRAMES: FrameSpec[] = [
  { id: 'bless', on: -1, off: g('groom', 0) },
  // the names and the date stay while the cover dissolves into the mist (stage 2: the frame between the cover and
  // the shloka read as a blurred couple over an empty mist)
  { id: 'names', on: -1, off: g('mangal', 14) },
  { id: 'coverMist', on: -1, off: g('mangal', 6) },
  { id: 'mangal', on: g('mangal', 12), off: g('groom', 0) },
  // the heading arrives as soon as the mist has taken the couple, so the hand-over is never a blank screen (QA)
  { id: 'introHeading', on: g('groom', 4), off: g('groom', 34) },
  { id: 'groomName', on: g('groom', 40), off: g('bride', 70), masked: true },
  { id: 'groomA', on: g('groom', 42), off: g('groom', 60) },
  ...Array.from({ length: GROOM_GROUPS }, (_, k) => ({ id: `groomT${k}`, on: g('groom', 62 + 12 * k), off: k === GROOM_GROUPS - 1 ? g('bride', 5) : g('groom', 74 + 12 * k) })),
  { id: 'groomTraitsHead', on: g('groom', 62), off: g('bride', 5) },
  { id: 'brideName', on: g('bride', 0), off: g('families', 0), masked: true },
  { id: 'brideA', on: g('bride', 62), off: g('bride', 85) },
  ...Array.from({ length: BRIDE_GROUPS }, (_, k) => ({ id: `brideT${k}`, on: g('bride', 87 + 12 * k), off: k === BRIDE_GROUPS - 1 ? g('families', 0) : g('bride', 99 + 12 * k) })),
  { id: 'brideTraitsHead', on: g('bride', 87), off: g('families', 0) },
  // the families' own heading stands in the sky band while the mist hands the solo back as the couple (QA: blank)
  // a composed pause, not a blank one: while the mist hands the solo back as the couple, the chapter's title card
  // stands in the middle of the pearl (QA stage 2: the frame read as empty fog with heads peeking out)
  { id: 'familiesHead', on: g('families', 2), off: g('gallery', 0) },
  // the card rests on the pearl below the couple as they emerge, and leaves before the mist line reaches it
  { id: 'familiesCard', on: g('families', 3), off: g('families', 23.5) },
  { id: 'groomFamily', on: g('families', 22.5), off: g('families', 72) },
  { id: 'brideFamily', on: g('families', 92), off: g('gallery', 0) },
  { id: 'gallery', on: g('gallery', 18), off: g('shubh', 15) },
  { id: 'galleryHead', on: g('gallery', 22), off: g('shubh', 2) },
  { id: 'shubh', on: g('shubh', 16), off: g('pithi', 0) },
  // an outgoing title is gone (wiped by the leading edge by local ~44) before its veil ends at 70; leaving it 'on'
  // past 70 showed it whole again over the new title for a moment (QA), so it switches off at 66
  { id: 'pithiTitle', on: g('pithi', 0), off: g('sangeet', 66), masked: true },
  { id: 'pithiArrive', on: g('pithi', 60), off: g('pithi', 85) },
  { id: 'pithiDetails', on: g('pithi', 104), off: g('sangeet', 0) },
  { id: 'sangeetTitle', on: g('sangeet', 0), off: g('satak', 66), masked: true },
  { id: 'sangeetArrive', on: g('sangeet', 60), off: g('sangeet', 85) },
  { id: 'sangeetDetails', on: g('sangeet', 104), off: g('satak', 0) },
  { id: 'satakTitle', on: g('satak', 0), off: g('lagna', 42), masked: true },
  { id: 'satakArrive', on: g('satak', 60), off: g('satak', 85) },
  { id: 'satakDetails', on: g('satak', 104), off: g('lagna', 0) },
  { id: 'lagnaTitle', on: g('lagna', 52), off: g('hosts', 0) },
  { id: 'lagnaArrive', on: g('lagna', 98), off: g('lagna', 125) },
  { id: 'lagnaDetails', on: g('lagna', 144), off: g('lagna', 165) },
  // after the mist has settled at the lamps' lower line (165-173)
  { id: 'lamps', on: g('lagna', 172), off: g('hosts', 0) },
  { id: 'hosts', on: g('hosts', 18), off: g('hosts', 35) },
  { id: 'kids', on: g('hosts', 42), off: g('closing', 0) },
  { id: 'closeTitle', on: g('closing', 0), off: BIG, masked: true },
]

/** Which titles a chapter's veil reveals (in) and wipes (out); `names`: wiped and uncovered in turn with the pass. */
export const VEIL_MASKS: Partial<Record<ChId, { inId?: string; outId?: string; edge: 'edges' | 'names'; angle: number; until: number }>> = {
  // the curtain carries his name away (first part of the pass) and brings hers (last part): never both at once
  bride: { inId: 'brideName', outId: 'groomName', edge: 'names', angle: 90, until: 70 },
  pithi: { inId: 'pithiTitle', edge: 'edges', angle: 60, until: 70 },
  sangeet: { inId: 'sangeetTitle', outId: 'pithiTitle', edge: 'edges', angle: 60, until: 70 },
  satak: { inId: 'satakTitle', outId: 'sangeetTitle', edge: 'edges', angle: 60, until: 70 },
  lagna: { outId: 'satakTitle', edge: 'edges', angle: 180, until: 42 },
  closing: { inId: 'closeTitle', edge: 'edges', angle: 0, until: 80 },
}

/** The ceremony shown by the top bar's pill (null: the general label). */
export function ceremonyAt(P: number): CeremonyId | null {
  if (P >= g('pithi', 35) && P < g('sangeet', 35)) return 'pithi'
  if (P >= g('sangeet', 35) && P < g('satak', 35)) return 'sangeet'
  if (P >= g('satak', 35) && P < g('lagna', 50)) return 'satak'
  if (P >= g('lagna', 50) && P < g('hosts', 0)) return 'lagna'
  return null
}
