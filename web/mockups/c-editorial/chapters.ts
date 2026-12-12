// The beat table of MOTION.md as data. Every number is global svh of scroll from the top of the story
// (1 svh = 1% of the small viewport height). The engine renders a pure function of this table and the scroll position,
// so scrolling back plays everything backwards exactly.
//
// Stage 2 (12 Dec): the story is a sequence of PAGES. A page changes to the next only through a SWAP, and every swap
// has a designed edge: the kanku line (the outgoing page stays whole to the right of the line, the incoming page is
// already whole to the left of it), a turn (the same, while the couple turns prism by prism), or a cover sheet that
// slides over the page like a magazine page being turned. So no scroll position shows an empty page.
import type { Look } from './data/copy'

export type ChapterId =
  | 'cover'
  | 'mangala'
  | 'groom'
  | 'bride'
  | 'families'
  | 'countdown'
  | 'pithi'
  | 'sangeet'
  | 'satak'
  | 'lagna'
  | 'hosts'
  | 'gallery'
  | 'closing'

export const CHAPTERS: { id: ChapterId; start: number; len: number }[] = [
  { id: 'cover', start: 0, len: 52 },
  { id: 'mangala', start: 52, len: 106 },
  { id: 'groom', start: 158, len: 124 },
  { id: 'bride', start: 282, len: 122 },
  { id: 'families', start: 404, len: 160 },
  { id: 'countdown', start: 564, len: 66 },
  { id: 'pithi', start: 630, len: 150 },
  { id: 'sangeet', start: 780, len: 150 },
  { id: 'satak', start: 930, len: 150 },
  { id: 'lagna', start: 1080, len: 180 },
  { id: 'hosts', start: 1260, len: 160 },
  { id: 'gallery', start: 1420, len: 108 },
  { id: 'closing', start: 1528, len: 112 },
]
/** Length of the pinned story; then the back matter rises over the pinned poster and scrolls in normal flow. */
export const STORY = 1640

export function chapterAt(pos: number): ChapterId {
  let id: ChapterId = 'cover'
  for (const c of CHAPTERS) if (pos >= c.start - 0.001) id = c.id
  return id
}

// ── pages: every masked block belongs to exactly one page ───────────────────────────────────────────────────────
export type PageId =
  | 'cover'
  | 'mangala'
  | 'meet'
  | 'groomA'
  | 'groomB'
  | 'brideA'
  | 'brideB'
  | 'famA'
  | 'famB'
  | 'count'
  | 'pithi'
  | 'sangeet'
  | 'satak'
  | 'lagna'
  | 'hostsA'
  | 'hostsB'
  | 'gallery'
  | 'closing'

const cer = (id: string) => [`${id}.title`, `${id}.sub`, `${id}.human`, `${id}.col`, `${id}.pills`, `${id}.pillsrow`]
export const PAGES: Record<PageId, string[]> = {
  cover: ['cover.blessing', 'cover.date', 'cover.names'],
  mangala: ['mangala.shloka', 'mangala.kuldevi'],
  meet: ['intro.title', 'intro.dek'],
  groomA: ['groom.prof', 'groom.hob', 'groom.quote'],
  groomB: ['groom.traits'],
  brideA: ['bride.prof', 'bride.hob', 'bride.quote'],
  brideB: ['bride.traits'],
  famA: ['famA.title', 'famA.name', 'famA.parents', 'famA.grand', 'famA.place'],
  famB: ['famB.title', 'famB.name', 'famB.parents', 'famB.grand', 'famB.place'],
  count: ['count.title', 'count.date', 'count.sentence', 'count.col'],
  pithi: cer('pithi'),
  sangeet: cer('sangeet'),
  satak: cer('satak'),
  lagna: [...cer('lagna'), 'lagna.times'],
  hostsA: ['hostsA.title', 'hostsA.nim', 'hostsA.dar', 'hostsA.mos', 'hostsA.moscol'],
  hostsB: ['hostsB.quote', 'hostsB.names'],
  gallery: ['gal.title', 'gal.strip', 'gal.controls'],
  closing: ['close.title', 'close.blessing'],
}
const PAGE_OF = new Map<string, PageId>()
for (const [p, ids] of Object.entries(PAGES)) for (const id of ids) PAGE_OF.set(id, p as PageId)
export const pageOf = (block: string) => PAGE_OF.get(block)
export const ALL_BLOCKS = [...PAGE_OF.keys()]

// ── the couple's turns (the costume changes) ───────────────────────────────────────────────────────────────────
export type Paper = 'porcelain' | 'moon' | 'ink'
export interface Turn {
  a: number
  b: number
  from: Look
  to: Look
  paperFrom: Paper
  paperTo: Paper
  /** 0 = one line left to right; 1 = the Lagna special, two lines outside in. */
  mode: 0 | 1
}
export const TURNS: Turn[] = [
  { a: 630, b: 700, from: 'lagna', to: 'pithi', paperFrom: 'porcelain', paperTo: 'porcelain', mode: 0 },
  { a: 780, b: 850, from: 'pithi', to: 'sangeet', paperFrom: 'porcelain', paperTo: 'moon', mode: 0 },
  { a: 930, b: 1000, from: 'sangeet', to: 'satak', paperFrom: 'moon', paperTo: 'porcelain', mode: 0 },
  { a: 1080, b: 1165, from: 'satak', to: 'lagna', paperFrom: 'porcelain', paperTo: 'ink', mode: 1 },
  { a: 1260, b: 1330, from: 'lagna', to: 'closing', paperFrom: 'ink', paperTo: 'porcelain', mode: 0 },
]

// ── swaps: how each page gives way to the next ─────────────────────────────────────────────────────────────────
export type SwapKind = 'line' | 'turn' | 'sheetIn' | 'sheetOut' | 'col'
export interface Swap {
  a: number
  b: number
  from: PageId
  to: PageId
  kind: SwapKind
  /** kind 'turn': index into TURNS. */
  turn?: number
  /** kind 'sheetIn' / 'sheetOut' / 'col': which cover. */
  sheet?: 'groom' | 'bride'
  /** The couple's window rides on the line: covered (the gallery arrives) or set (the closing poster arrives). */
  couple?: 'cover' | 'set'
}
export const SWAPS: Swap[] = [
  { a: 28, b: 52, from: 'cover', to: 'mangala', kind: 'line' },
  { a: 106, b: 128, from: 'mangala', to: 'meet', kind: 'line' },
  { a: 158, b: 182, from: 'meet', to: 'groomA', kind: 'sheetIn', sheet: 'groom' },
  { a: 228, b: 246, from: 'groomA', to: 'groomB', kind: 'col', sheet: 'groom' },
  { a: 282, b: 306, from: 'groomB', to: 'brideA', kind: 'sheetIn', sheet: 'bride' },
  { a: 350, b: 368, from: 'brideA', to: 'brideB', kind: 'col', sheet: 'bride' },
  { a: 404, b: 428, from: 'brideB', to: 'famA', kind: 'sheetOut', sheet: 'bride' },
  { a: 488, b: 508, from: 'famA', to: 'famB', kind: 'line' },
  { a: 544, b: 564, from: 'famB', to: 'count', kind: 'line' },
  { a: 630, b: 700, from: 'count', to: 'pithi', kind: 'turn', turn: 0 },
  { a: 780, b: 850, from: 'pithi', to: 'sangeet', kind: 'turn', turn: 1 },
  { a: 930, b: 1000, from: 'sangeet', to: 'satak', kind: 'turn', turn: 2 },
  { a: 1080, b: 1165, from: 'satak', to: 'lagna', kind: 'turn', turn: 3 },
  { a: 1260, b: 1330, from: 'lagna', to: 'hostsA', kind: 'turn', turn: 4 },
  { a: 1378, b: 1398, from: 'hostsA', to: 'hostsB', kind: 'line' },
  { a: 1420, b: 1444, from: 'hostsB', to: 'gallery', kind: 'line', couple: 'cover' },
  { a: 1528, b: 1552, from: 'gallery', to: 'closing', kind: 'line', couple: 'set' },
]
export function swapAt(pos: number): Swap | null {
  for (const s of SWAPS) if (pos > s.a && pos < s.b) return s
  return null
}
/** The page at rest at a position (outside swaps), or the incoming page once a swap has ended. */
export function pageAt(pos: number): PageId {
  let p: PageId = 'cover'
  for (const s of SWAPS) if (pos >= s.b) p = s.to
  return p
}

// ── snap rests (S in MOTION.md); the data-qa names are the QA contract ─────────────────────────────────────────
export const RESTS: { qa: string; at: number; chapter: ChapterId; page: PageId }[] = [
  { qa: 'cover', at: 0, chapter: 'cover', page: 'cover' },
  { qa: 'mangala', at: 78, chapter: 'mangala', page: 'mangala' },
  { qa: 'meet', at: 142, chapter: 'mangala', page: 'meet' },
  { qa: 'groom-a', at: 202, chapter: 'groom', page: 'groomA' },
  { qa: 'groom-b', at: 262, chapter: 'groom', page: 'groomB' },
  { qa: 'bride-a', at: 324, chapter: 'bride', page: 'brideA' },
  { qa: 'bride-b', at: 384, chapter: 'bride', page: 'brideB' },
  { qa: 'families-a', at: 455, chapter: 'families', page: 'famA' },
  { qa: 'families-b', at: 524, chapter: 'families', page: 'famB' },
  { qa: 'countdown', at: 584, chapter: 'countdown', page: 'count' },
  { qa: 'pithi', at: 732, chapter: 'pithi', page: 'pithi' },
  { qa: 'sangeet', at: 882, chapter: 'sangeet', page: 'sangeet' },
  { qa: 'satak', at: 1032, chapter: 'satak', page: 'satak' },
  { qa: 'lagna', at: 1204, chapter: 'lagna', page: 'lagna' },
  { qa: 'hosts-a', at: 1352, chapter: 'hosts', page: 'hostsA' },
  { qa: 'hosts-b', at: 1408, chapter: 'hosts', page: 'hostsB' },
  { qa: 'gallery', at: 1462, chapter: 'gallery', page: 'gallery' },
  { qa: 'closing', at: 1600, chapter: 'closing', page: 'closing' },
]
export const restAt = (qa: string) => RESTS.find((r) => r.qa === qa)?.at ?? 0

/** The rest each block belongs to (focus scrolls there). */
export function restOfBlock(id: string): number {
  const p = pageOf(id)
  return RESTS.find((r) => r.page === p)?.at ?? 0
}
/** True when a block is fully visible (set and not covered) at a position. */
export function blockAtRest(id: string, pos: number): boolean {
  return !swapAt(pos) && pageOf(id) === pageAt(pos)
}

// ── title breaths: hairline (wght 120, wdth 75) to the fitted rest, one word at a time ───────────────────────────
// A ceremony's word is revealed by the line as a hairline and inks in while the line crosses the couple.
export const BREATHS: { id: string; range: [number, number] }[] = [
  { id: 'intro.title', range: [114, 136] },
  { id: 'groom.name', range: [180, 198] },
  { id: 'bride.name', range: [304, 320] },
  { id: 'famA.title', range: [418, 440] },
  { id: 'famB.title', range: [496, 516] },
  { id: 'count.title', range: [552, 572] },
  { id: 'pithi.title', range: [651, 697] },
  { id: 'sangeet.title', range: [801, 847] },
  { id: 'satak.title', range: [951, 997] },
  { id: 'lagna.title', range: [1105, 1157] },
  { id: 'hostsA.title', range: [1281, 1327] },
  { id: 'close.title', range: [1544, 1580] },
]

/** HERO to STAND after the cover; the closing poster is set in HERO by its line (the couple is hidden in between). */
export const GLIDES = { toStand: [34, 70] as [number, number], heroFrom: 1444 }
/** The couple is hidden behind the cover sheets and during the gallery. */
export const COUPLE_HIDDEN: [number, number][] = [
  [182, 404],
  [1444, 1528],
]

// ── the cover sheets (the intros), the chandlo dot ─────────────────────────────────────────────────────────────
export const SHEETS = {
  groom: { in: [158, 182] as [number, number], gone: 306 },
  bride: { in: [282, 306] as [number, number], out: [404, 428] as [number, number] },
}
export const DOT = {
  appear: [50, 57] as [number, number],
  toBar: [100, 118] as [number, number],
}

/** The bells: the Lagna meeting (f 0.80 of the special) and the closing rest. */
export const BELLS = { meet: 1080 + 0.8 * 85, closing: 1596 }

/** Where each look is needed (for decoding ahead): the look on screen at a given position. */
export function lookAt(pos: number): Look {
  let look: Look = 'lagna'
  for (const t of TURNS) if (pos >= t.b) look = t.to
  return look
}
export function paperAt(pos: number): Paper {
  let p: Paper = 'porcelain'
  for (const t of TURNS) if (pos >= t.b) p = t.paperTo
  return p
}
