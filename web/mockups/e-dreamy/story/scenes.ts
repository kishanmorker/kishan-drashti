// Stage 3 (12 Dec): the phone scroll models (shared engine `_shared/scenes.ts`) wired to E's story.
//
// Scenes are E's composed rests (RESTS in beats.ts), plus the held antarpat (Lagna local 57: the cloth over the
// couple, the night fallen above it, the title in), the closing and the final block's page(s).
//
// In `swipe` and `story` the engine scrolls the page itself, eased (cubic in-out), on each scene's own clock. E's
// clock then follows that scroll EXACTLY (no soft scrub, or the tempo would double), but not linearly: inside one
// transition the scroll fraction u is mapped back to linear time (the engine's ease, inverted) and then through a
// designed timeline for that pair of scenes. The timeline gives every scrubbed range of the story its designed
// tempo (a veil about 1.4 s, the Lagna antarpat lowered over 2.2 s, mist hand-overs about 1 s), passes the stretches
// where nothing moves almost at once, and holds just long enough after a text threshold for its fade. Without it a
// veil (itself eased by sine in P) would be double-eased by the engine and cross the screen in about 0.2 s.
// At both ends of a transition the mapping is exact (u 0 and 1 give the two rests), so landing is never a jump.
// `free` and `rest` keep the native scroll and E's soft scrub; nothing here changes their picture.
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { readSceneMode, type Scene, type SceneController, type SceneMode } from '../../_shared/scenes'
import { NEW } from '../copy'
import { CH, FRAMES, ORDER, RESTS, TRACK, g, type ChId } from './beats'

export type StoryChapter = ChId | 'programme'

/** The scroll model: ?mode=free|rest|swipe|story (default swipe; reduced motion always free, and E's reduced motion
 *  is Pages mode, which keeps its calm document and has no controller). */
export const SCENE_MODE: SceneMode = readSceneMode('swipe')

export interface EScene extends Scene {
  chapter: StoryChapter
  /** the story position (svh) of this rest */
  P: number
}

/** Chapters in story order (the rail's ticks and the story bars' segments). */
export const CHAPTERS: StoryChapter[] = [...ORDER, 'programme']

export function chapterName(lang: LangCode, ch: StoryChapter): string {
  const c = COPY[lang]
  const n = NEW[lang]
  switch (ch) {
    case 'cover':
      return n.chapterCover
    case 'mangal':
      return n.chapterMangal
    case 'groom':
      return c.groom
    case 'bride':
      return c.bride
    case 'families':
      return c.coupleHeading
    case 'gallery':
      return n.galleryHeading
    case 'shubh':
      return n.dateHeading
    case 'pithi':
    case 'sangeet':
    case 'satak':
    case 'lagna':
      return n.short[ch]
    case 'hosts':
      return n.familyHeading
    case 'closing':
      return n.closingHeading
    case 'programme':
      return n.sheetHeading
  }
}

// ---------------------------------------------------------------- the designed tempo of the story
// Scrubbed ranges (global svh) and the time each should take when played on its own clock.
const SCRUB: [number, number, number][] = (() => {
  const s: [number, number, number][] = [
    // the cover dissolves into the mist, the first light blooms, its rays descend, the shloka line by line
    [g('mangal', 0), g('mangal', 34), 1500],
    [g('mangal', 63), g('mangal', 70), 260],
    // the mist rises, the curtain drifts in, the heading, the focus pull, the name lands
    [g('groom', 0), g('groom', 42), 1350],
    // the curtain crosses: his name wiped, hers uncovered, her focus settles
    [g('bride', 0), g('bride', 70), 1500],
    // the mist hands the solo back as the couple, the names card, his family
    [g('families', 0), g('families', 32), 1300],
    [g('families', 70), g('families', 95), 900],
    [g('gallery', 0), g('gallery', 32), 1000],
    [g('shubh', 0), g('shubh', 30), 900],
    // the Lagna: the antarpat comes down, is held while the sun sets above it, then is lowered (2.2 s)
    [g('lagna', 0), g('lagna', 40), 1300],
    [g('lagna', 40), g('lagna', 57), 1150],
    [g('lagna', 60), g('lagna', 110), 2200],
    [g('lagna', 125), g('lagna', 150), 900],
    [g('lagna', 165), g('lagna', 173), 500],
    [g('hosts', 0), g('hosts', 20), 800],
    [g('hosts', 35), g('hosts', 41), 400],
    // the lantern organza rises into the next dawn
    [g('closing', 0), g('closing', 80), 1700],
  ]
  for (const c of ['pithi', 'sangeet', 'satak'] as const) {
    // one breeze veil: the outfit, the sky and the mist change under its leading hem (1.4 s)
    s.push([g(c, 0), g(c, 70), 1400])
    // the date mark leaves, the mist rises to the details
    s.push([g(c, 85), g(c, 110), 900])
  }
  return s
})()

/** Text thresholds (frames switching on or off): after crossing one, keep moving for its fade before the next. */
const THRESH: number[] = [...new Set(FRAMES.flatMap((f) => [f.on, f.off]).filter((v) => v > 0 && v < TRACK))].sort((a, b) => a - b)
const HOLD = 300
const DEAD = 3 // ms per svh where nothing visible moves
const MIN_MS = 650

interface Timeline {
  /** cumulative time share (0..1) at each breakpoint, in travel order */
  t: number[]
  /** story position at each breakpoint */
  p: number[]
  /** designed total in ms */
  ms: number
}

const tempoAt = (x: number) => {
  let best = 0
  for (const [a, b, ms] of SCRUB) if (x > a && x < b) best = Math.max(best, ms / (b - a))
  return best
}

/** The designed timeline from story position a to b (either direction), over [a, b] inside the track. */
function timeline(a: number, b: number): Timeline {
  const dir = b >= a ? 1 : -1
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const cuts = new Set<number>([a, b])
  for (const [x, y] of SCRUB) {
    if (x > lo && x < hi) cuts.add(x)
    if (y > lo && y < hi) cuts.add(y)
  }
  const th = new Set(THRESH.filter((x) => x > lo && x < hi))
  th.forEach((x) => cuts.add(x))
  const pts = [...cuts].sort((m, n) => (m - n) * dir)
  const n = pts.length - 1
  const len = Array.from({ length: n }, (_, k) => Math.abs(pts[k + 1] - pts[k]))
  const tempo = Array.from({ length: n }, (_, k) => tempoAt((pts[k] + pts[k + 1]) / 2))
  // something visible still happens after piece k (a scrubbed range ahead, or a threshold inside the transition)
  const moreAfter = (k: number) => tempo.slice(k + 1).some((x) => x > 0) || pts.slice(k + 1, n).some((x) => th.has(x))
  const cost: number[] = []
  let hold = 0
  let firstEvent = -1
  for (let k = 0; k < n; k++) {
    if (th.has(pts[k])) {
      hold = HOLD
      if (firstEvent < 0) firstEvent = k
    }
    let c: number
    if (tempo[k] > 0) {
      if (firstEvent < 0) firstEvent = k
      c = tempo[k] * len[k]
    } else c = Math.max(DEAD * len[k], moreAfter(k) ? hold : 0) // a hold only matters if more follows
    cost.push(c)
    hold = Math.max(0, hold - c)
  }
  let total = cost.reduce((s, c) => s + c, 0)
  if (total < MIN_MS) {
    // a short step (a trait pair, a list): the change happens at once and the rest of the time settles after it
    const extra = MIN_MS - total
    const from = Math.max(0, firstEvent)
    let lenAfter = 0
    for (let k = from; k < n; k++) if (tempo[k] === 0) lenAfter += len[k]
    if (lenAfter > 0) {
      for (let k = from; k < n; k++) if (tempo[k] === 0) cost[k] += (extra * len[k]) / lenAfter
    } else cost[n - 1] += extra
    total = MIN_MS
  }
  const t = [0]
  let acc = 0
  for (const c of cost) {
    acc += c
    t.push(acc / total)
  }
  return { t, p: pts, ms: total }
}

function evalTl(tl: Timeline, tau: number): number {
  const { t, p } = tl
  if (tau <= 0) return p[0]
  if (tau >= 1) return p[p.length - 1]
  let k = 1
  while (k < t.length - 1 && t[k] < tau) k++
  const t0 = t[k - 1]
  const t1 = t[k]
  const f = t1 > t0 ? (tau - t0) / (t1 - t0) : 1
  return p[k - 1] + (p[k] - p[k - 1]) * f
}

/** The engine's ease (cubic in-out), inverted: the scroll fraction back to linear time. */
function unease(u: number): number {
  if (u <= 0) return 0
  if (u >= 1) return 1
  return u < 0.5 ? Math.cbrt(u / 4) : 1 - Math.cbrt(2 * (1 - u)) / 2
}

// ---------------------------------------------------------------- the scene list

const visibleText = (el: Element | null): number => {
  if (!el) return 0
  let n = 0
  const walk = (node: Node) => {
    if (node.nodeType === 3) n += (node.textContent ?? '').replace(/\s+/g, ' ').trim().length
    else if (node instanceof Element && !node.classList.contains('sr-only')) node.childNodes.forEach(walk)
  }
  walk(el)
  return n
}
const dwellFor = (chars: number, short = false) => (short ? 4200 : Math.min(12000, Math.round(4500 + 45 * chars)))

/** Story positions of the track's scenes. */
function trackRests(): { P: number; ch: ChId }[] {
  const out: { P: number; ch: ChId }[] = []
  for (const ch of ORDER) {
    const rs = [...RESTS[ch]]
    // the held antarpat: a finished frame in the scene models (a swipe lowers it as one unhurried moment)
    if (ch === 'lagna') rs.unshift(57)
    for (const r of rs) out.push({ P: g(ch, r), ch })
  }
  return out
}

/** The rest model's even layout: one screen of scroll per scene (the story's own rests are 12 to 127 svh apart, and a
 *  finger's drag alone passed the 12 svh trait rests before the fling could stop on them). The story position is a
 *  piecewise-linear function of the scroll between the scenes; the last stretch into the final block stays 1:1, so
 *  the block and the mist line keep moving together. `shift`: how far the final block moved (px). */
export interface EvenLayout {
  anchors: [number, number][]
  shift: number
  yT: number
}
let even: EvenLayout | null = null
export const evenLayout = () => even

function layoutEven(svh: number): EvenLayout {
  const rests = trackRests()
  const S = 100 * svh
  const anchors: [number, number][] = rests.map((r, k) => [Math.round(k * S), r.P])
  const last = anchors[anchors.length - 1]
  // the closing rest sits 44 svh into the final block (TRACK + 44): one screen after the last track scene
  const yT = last[0] + Math.round(S - 44 * svh)
  anchors.push([yT, TRACK])
  const shift = yT - Math.round(TRACK * svh)
  const track = document.getElementById('story')
  const h = `${Math.round((TRACK + 100) * svh + shift)}px`
  if (track && track.style.height !== h) track.style.height = h
  return { anchors, shift, yT }
}

/** The rest model's story position for a scroll position (even layout). */
export function mapEven(y: number, svh: number): number {
  const L = even
  if (!L) return y / svh
  const a = L.anchors
  if (y <= a[0][0]) return a[0][1]
  for (let k = 1; k < a.length; k++) {
    if (y <= a[k][0]) {
      const [y0, p0] = a[k - 1]
      const [y1, p1] = a[k]
      return p0 + ((p1 - p0) * (y - y0)) / Math.max(1, y1 - y0)
    }
  }
  return TRACK + (y - L.yT) / svh
}

/** Builds the scene list at the current layout (svh in px). `paged`: the final block is laid out in screen pages;
 *  `evenly`: the rest model's one-screen-per-scene layout. */
export function buildScenes(lang: LangCode, svh: number, paged: boolean, evenly = false): EScene[] {
  const out: EScene[] = []
  even = evenly ? layoutEven(svh) : null
  const shift = even ? even.shift : 0
  const frames = FRAMES.map((f) => ({ f, el: document.querySelector(`[data-frame="${f.id}"]`) }))
  for (const [k, r] of trackRests().entries()) {
    let chars = 0
    for (const { f, el } of frames) if (r.P >= f.on && r.P < f.off) chars += visibleText(el)
    const y = even ? even.anchors[k][0] : Math.round(r.P * svh)
    out.push({ id: `${r.ch}-${Math.round(r.P - CH[r.ch].start)}`, chapter: r.ch, label: chapterName(lang, r.ch), y, P: r.P, dwell: dwellFor(chars, r.ch === 'cover' || (r.ch === 'lagna' && r.P === g('lagna', 57))) })
  }
  // the closing and the final block's pages
  const footer = document.querySelector<HTMLElement>('footer[data-final]')
  if (footer) {
    const H = 100 * svh
    const docTop = (el: Element) => el.getBoundingClientRect().top + scrollY
    const maxY = Math.max(0, document.documentElement.scrollHeight - innerHeight)
    const fTop = docTop(footer)
    const yClose = Math.round(fTop - 56 * svh)
    const bless = footer.querySelector('.fin-bless')
    out.push({ id: 'closing', chapter: 'closing', label: chapterName(lang, 'closing'), y: Math.min(maxY, yClose), P: (Math.min(maxY, yClose) - shift) / svh, dwell: dwellFor(visibleText(bless) + 10) })
    const pages = paged ? [...footer.querySelectorAll<HTMLElement>(footer.dataset.fin === '2' ? '[data-fin-page="a"], [data-fin-page="b"]' : '[data-fin-page="all"]')] : []
    if (pages.length) {
      pages.forEach((pg, k) => {
        const y = Math.min(maxY, Math.round(docTop(pg)))
        out.push({ id: `programme-${k}`, chapter: 'programme', label: chapterName(lang, 'programme'), y, P: (y - shift) / svh, dwell: dwellFor(visibleText(pg)) })
      })
    } else {
      // free mode: the programme under the bar, then the end of the page
      const ag = footer.querySelector('.agenda')
      const y1 = ag ? Math.min(maxY, Math.round(docTop(ag) - 84)) : maxY
      out.push({ id: 'programme-0', chapter: 'programme', label: chapterName(lang, 'programme'), y: y1, P: y1 / svh, dwell: dwellFor(visibleText(ag)) })
      if (maxY - y1 > 0.25 * H) out.push({ id: 'programme-1', chapter: 'programme', label: chapterName(lang, 'programme'), y: maxY, P: maxY / svh, dwell: 6000 })
    }
  }
  // durations: the designed time of each arrival (the engine also uses it leaving back)
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1]
    const b = out[i]
    b.duration = Math.round(segment(a, b).ms)
  }
  // drop duplicates (a tiny screen can clamp two pages to the same scroll position)
  return out.filter((s, i) => i === 0 || s.y > out[i - 1].y)
}

/** The scroll models lay the final block out in screen pages: the programme and the reply on one page when they fit
 *  under the bar, on two otherwise (360x740 in Hindi, for example). Measured, never guessed. */
export function layoutFinal(paged: boolean, svh: number) {
  const footer = document.querySelector<HTMLElement>('footer[data-final]')
  if (!footer) return
  if (!paged) {
    delete footer.dataset.fin
    return
  }
  const span = (el: Element | null) => {
    if (!el || !el.firstElementChild) return 0
    const a = el.firstElementChild.getBoundingClientRect()
    const b = el.lastElementChild!.getBoundingClientRect()
    return b.bottom - a.top
  }
  const ag = footer.querySelector('.agenda')
  const rp = footer.querySelector('.fin-reply')
  const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--title-top')) || 74
  // (the page's own padding: the bar above, the safe area and 24 px below; it is the last page, with no next arrow)
  const need = span(ag) + span(rp) + 28 + (top + 4) + 28
  const want = need > 100 * svh ? '2' : '1'
  if (footer.dataset.fin !== want) footer.dataset.fin = want
}

// ---------------------------------------------------------------- segments and the scroll mapping

interface Segment {
  ms: number
  /** P at scroll fraction u (0..1 from `from` toward `to`); tau: the linear time if known more finely than u */
  at: (u: number, tau?: number) => number
}
const segCache = new Map<string, Segment>()

/** A transition between two neighbouring scenes, from `a` toward `b`. Inside the track it is timed by `timeline`;
 *  where the final block is on screen (P above TRACK) the story position must equal the scroll (the block is in
 *  the page's flow and the mist line follows it), so that part follows the scroll as it is. */
function segment(a: EScene, b: EScene): Segment {
  const key = `${a.P.toFixed(3)}>${b.P.toFixed(3)}|${a.y}|${b.y}`
  const hit = segCache.get(key)
  if (hit) return hit
  let seg: Segment
  const lo = Math.min(a.P, b.P)
  const hi = Math.max(a.P, b.P)
  if (lo >= TRACK - 1e-6) {
    // inside the final block: the page as it scrolls (about 1 ms per px, within 700-1100 ms)
    const ms = Math.max(700, Math.min(1100, Math.abs(b.y - a.y) * 1.1))
    seg = { ms, at: (u) => a.P + (b.P - a.P) * u }
  } else if (hi <= TRACK + 1e-6) {
    const tl = timeline(a.P, b.P)
    seg = { ms: tl.ms, at: (u, tau) => evalTl(tl, tau ?? unease(u)) }
  } else if (a.P < b.P) {
    // into the final block (the lantern veil, then the block rising): timed up to TRACK, then as scrolled
    const uT = (TRACK - a.P) / (b.P - a.P)
    const tauT = Math.max(0.2, unease(uT))
    const tl = timeline(a.P, TRACK)
    seg = { ms: tl.ms / tauT, at: (u, tau) => (u >= uT ? a.P + (b.P - a.P) * u : evalTl(tl, (tau ?? unease(u)) / tauT)) }
  } else {
    // from the final block back into the track: as scrolled while the block is on screen, then timed
    const uT = (TRACK - a.P) / (b.P - a.P)
    const tauT = Math.min(0.8, unease(uT))
    const tl = timeline(TRACK, b.P)
    seg = { ms: tl.ms / (1 - tauT), at: (u, tau) => (u <= uT ? a.P + (b.P - a.P) * u : evalTl(tl, ((tau ?? unease(u)) - tauT) / (1 - tauT))) }
  }
  if (segCache.size > 400) segCache.clear()
  segCache.set(key, seg)
  return seg
}

/** The story position for a scroll position while the engine moves between scenes (swipe and story).
 *  `elapsed`: ms since the engine's transition began (-1 if none). The scroll is whole pixels, and where the engine's
 *  ease is flat (its first and last few percent) one pixel spans up to 8% of the time; the clock time refines the
 *  position inside the current pixel only, so a wrong guess (a flick's ease-out, a sped-up second swipe) can never
 *  move the picture away from the real scroll. */
export function mapScroll(y: number, scenes: readonly EScene[], index: number, svh: number, elapsed = -1): number {
  const cur = scenes[index]
  if (!cur) return y / svh
  // (still on the rest's own pixel: the direction is not known yet, so the picture waits for the first pixel)
  const j = y > cur.y + 0.25 ? index + 1 : y < cur.y - 0.25 ? index - 1 : -1
  const nb = scenes[j]
  if (!nb) return j < 0 ? cur.P : cur.P + (y - cur.y) / svh // at rest, or the rubber band at either end
  const span = nb.y - cur.y
  const u = (y - cur.y) / span
  if (u < 0 || u > 1) return y / svh // an outside scroll (QA, focus): as scrolled until the engine re-syncs
  const seg = segment(cur, nb)
  let tau: number | undefined
  if (elapsed >= 0) {
    const D = (j > index ? nb.duration : cur.duration) ?? 1000
    const a = unease(Math.max(0, Math.min(1, (y - 0.5 - cur.y) / span)))
    const b = unease(Math.max(0, Math.min(1, (y + 0.5 - cur.y) / span)))
    tau = Math.max(Math.min(a, b), Math.min(Math.max(a, b), elapsed / D))
  }
  if (u > 1 - 1e-4 && tau == null) return nb.P
  return seg.at(u, tau)
}

export function sceneOfP(scenes: readonly EScene[], P: number): number {
  let best = 0
  let d = Infinity
  scenes.forEach((s, i) => {
    const dd = Math.abs(s.P - P)
    if (dd < d) {
      d = dd
      best = i
    }
  })
  return best
}

export type { SceneController, SceneMode }
