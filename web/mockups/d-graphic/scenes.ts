// Scene stepping for phones (stage 3, 12 Dec 2026): the composed rests of D's story as "scenes" for the shared
// controller (`_shared/scenes.ts`). ?mode=free keeps today's free scroll; ?mode=rest | swipe (default) | story use a
// compact layout in which every scene is exactly one screen (100 svh) after the one before it, so a finger flick of
// about a screen lands on the next scene (rest mode) and a programmatic step plays one whole print (swipe, story).
//
// Each pinned scene has `pos`, the story position (svh, as in sequence.ts) where it rests, and `leave`, where the move
// to the next scene starts. Between `pos` and `leave` the page does not change in these modes (the hold drifts and
// push-ins are frozen at their rest state), so the step skips straight to the print, pan or push and plays it whole
// at the scene's own tempo instead of spending its first half on a 3% drift.
import { readSceneMode, type SceneMode } from '../_shared/scenes'
import { byId, type ChId } from './sequence'

export type SceneId = ChId | 'title' | 'recap' | 'end'
/** Where the next arrow (and the story play button) sits on a scene: the bottom-right corner unless something is there. */
export type DockSide = 'r' | 'l' | 'c'

export interface DScene {
  id: SceneId
  /** Progress group: the intro's three scenes share one toran flag / story bar. */
  chapter: string
  /** Story position (svh) of the rest; -1 for the scenes after the pinned story (recap, end). */
  pos: number
  /** Story position where the move to the next scene starts (the frozen hold is skipped). */
  leave: number
  /** ms of the move arriving here (D: couple-to-couple print about 1.1 s, title-card moves 0.8-0.95 s). */
  duration: number
  dock: DockSide
}

const ch = (id: ChId, duration: number, dock: DockSide = 'r', chapter: string = id): DScene => {
  const c = byId(id)
  return { id, chapter, pos: c.rest, leave: c.end, duration, dock }
}

/** The pinned scenes, in order. The title card rests in the middle of its letterboxed hold (groom 38-48). */
export const PINNED: DScene[] = [
  ch('cover', 0),
  ch('mangal', 1150), // print out: the sticker rides away ahead of the mor dye
  { id: 'title', chapter: 'intro', pos: byId('groom').start + 38, leave: byId('groom').start + 48, duration: 900, dock: 'r' },
  ch('groom', 950, 'r', 'intro'), // the bride slides out, he rises into his page, the name lands, the column prints
  ch('bride', 850, 'l', 'intro'), // camera pan
  ch('countdown', 850), // camera pan back
  ch('pithi', 1150), // print in: the Pithi sticker rides in behind the dye
  ch('sangeet', 1100),
  ch('satak', 1100),
  ch('lagna', 1300), // the climax print on the 16 px lattice
  ch('gallery', 1100, 'c'), // print out
  ch('hosts', 750), // vertical push
  ch('closing', 1150), // print in
]

/** After the pinned story: the recap sheet laid over the closing, and (only when it is taller than one screen) the end. */
export const FLOW: DScene[] = [
  { id: 'recap', chapter: 'recap', pos: -1, leave: -1, duration: 850, dock: 'r' },
  { id: 'end', chapter: 'recap', pos: -1, leave: -1, duration: 520, dock: 'r' },
]

/** Screens of scroll between two scenes. Rest mode leaves the scrolling to the browser, and Chrome lands a touch fling
 *  on the snap point nearest its predicted end (snap-stop is not reliable there): at one screen apart a hard flick
 *  (about 1.6 screens of momentum) skipped a scene in QA. At 1.4 a normal flick (about one screen) still rounds to the
 *  next scene, a hard one rounds to one scene, and a small drag rounds back. Swipe and story scroll by themselves. */
export const SPACING: Record<SceneMode, number> = { free: 1, rest: 1.4, swipe: 1, story: 1 }

/** The model: ?mode= (default swipe); reduced motion and ?plain=1 always get the plain free document. */
export function sceneMode(plain: boolean): SceneMode {
  return plain ? 'free' : readSceneMode('swipe')
}

/** Story dwell: 4.5 s plus 45 ms per visible character, at most 12 s; the cover and the title card are shorter. */
export function dwellFor(id: SceneId, chars: number): number {
  if (id === 'title') return 3800
  if (id === 'cover') return 6500 // the sweep and the print run's entrance play over its first two seconds
  if (id === 'gallery') return 8000
  return Math.min(12000, Math.round(4500 + 45 * chars))
}
