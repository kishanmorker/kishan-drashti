// The single source of the sequence (spec 4): per chapter its id, length and in-window (svh), how it enters, its
// palette, its couple and its pill label. The owner can reorder or retime chapters here.
import type { PalKey } from './palette'
import type { EvId } from './copy'

export type ChId =
  | 'cover' | 'mangal' | 'groom' | 'bride' | 'countdown'
  | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'gallery' | 'hosts' | 'closing'

/** How a chapter takes over from the one before it. */
export type Enter =
  | 'none' // the first chapter
  | 'printOut' // couple to nothing (the bandhani print with no B)
  | 'printIn' // nothing to couple
  | 'print' // couple to couple
  | 'title' // the groom's title card (rise), then the letterbox and the slide-in
  | 'panX' // camera pan to the right (groom to bride)
  | 'panBack' // camera pan back (bride to the countdown)
  | 'pushY' // vertical push (gallery to hosts)

export type CoupleKey = 'hero' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing'
export type Pose = 'hero' | 'ceremony' | 'closing'

export interface ChapterDef {
  id: ChId
  len: number
  inLen: number
  enter: Enter
  pal: PalKey
  couple?: CoupleKey
  pose?: Pose
  /** Lattice pitch for the print into this chapter (CSS px; 0 = auto). */
  pitch?: number
  pill: string
  ev?: EvId
  /** Chips row: the event whose venue and calendar it offers. */
  chips?: EvId
  /** Arrival note (Hz), played once per landing. */
  note?: number[]
}

export const STORY: ChapterDef[] = [
  { id: 'cover', len: 60, inLen: 0, enter: 'none', pal: 'house', couple: 'hero', pose: 'hero', pill: 'cover' },
  { id: 'mangal', len: 130, inLen: 70, enter: 'printOut', pal: 'house', pill: 'mangal' },
  { id: 'groom', len: 160, inLen: 90, enter: 'title', pal: 'house', pill: 'intro' },
  { id: 'bride', len: 120, inLen: 45, enter: 'panX', pal: 'house', pill: 'intro' },
  { id: 'countdown', len: 110, inLen: 50, enter: 'panBack', pal: 'house', pill: 'countdown', chips: 'lagna' },
  { id: 'pithi', len: 160, inLen: 90, enter: 'printIn', pal: 'pithi', couple: 'pithi', pose: 'ceremony', pill: 'pithi', ev: 'pithi', chips: 'pithi', note: [523.25] },
  { id: 'sangeet', len: 160, inLen: 90, enter: 'print', pal: 'sangeet', couple: 'sangeet', pose: 'ceremony', pill: 'sangeet', ev: 'sangeet', chips: 'sangeet', note: [587.33] },
  { id: 'satak', len: 160, inLen: 90, enter: 'print', pal: 'satak', couple: 'satak', pose: 'ceremony', pill: 'satak', ev: 'satak', chips: 'satak', note: [659.25] },
  { id: 'lagna', len: 210, inLen: 110, enter: 'print', pal: 'lagna', couple: 'lagna', pose: 'ceremony', pitch: 16, pill: 'lagna', ev: 'lagna', chips: 'lagna', note: [783.99, 1046.5] },
  { id: 'gallery', len: 160, inLen: 80, enter: 'printOut', pal: 'house', pill: 'gallery' },
  { id: 'hosts', len: 130, inLen: 45, enter: 'pushY', pal: 'house', pill: 'hosts' },
  { id: 'closing', len: 160, inLen: 90, enter: 'printIn', pal: 'closing', couple: 'closing', pose: 'closing', pill: 'closing', note: [523.25, 659.25, 783.99] },
]

export interface Chapter extends ChapterDef {
  i: number
  start: number
  rest: number
  end: number
}

export const CHAPTERS: Chapter[] = (() => {
  let s = 0
  return STORY.map((c, i) => {
    const ch = { ...c, i, start: s, rest: s + c.inLen, end: s + c.len }
    s += c.len
    return ch
  })
})()

export const STORY_LEN = CHAPTERS[CHAPTERS.length - 1].end // 1720 svh
export const byId = (id: ChId) => CHAPTERS.find((c) => c.id === id)!

/** Rows of the jump menu. */
export const JUMP_ROWS: ChId[] = ['cover', 'pithi', 'sangeet', 'satak', 'lagna', 'gallery', 'closing']
