// The renderer: one pure function of the scroll position (global svh) that writes transform, opacity, clip-path,
// filter (prism faces only) and font axes (one title at a time) to registered elements. Writes are cached per
// element, so a rest writes nothing. Driven by clock.ts; idle at rest.
//
// Stage 2: text is shown page by page. A page gives way to the next only through a swap with a designed edge (the
// kanku line, a turn, or a cover sheet sliding over), and every masked block is clipped exactly at that edge: the
// outgoing page stays whole on one side of the line, the incoming page is already whole on the other.
import { COUPLE, playSoftBell, prefersReducedMotion } from '../../_shared/kit'
import {
  ALL_BLOCKS,
  BELLS,
  BREATHS,
  chapterAt,
  COUPLE_HIDDEN,
  DOT,
  GLIDES,
  lookAt,
  pageAt,
  pageOf,
  paperAt,
  SHEETS,
  STORY,
  swapAt,
  TURNS,
  type ChapterId,
  type Paper,
  type Swap,
} from '../chapters'
import type { Look } from '../data/copy'
import { headBoxes } from '../data/anchors'
import { breath, clamp01, glide, lerp, prog, set } from './ease'
import type { Fit } from './fit'
import type { Layout, Pose } from './poses'
import type { Tier } from './tier'
import { buzz } from './haptic'
import { creases, facesFor, linesAt, SHADE } from './turn'

export const LOOKS: Look[] = ['lagna', 'pithi', 'sangeet', 'satak', 'closing']
export const lookUrl = (l: Look) => COUPLE[l]
const HEADS = headBoxes()

export interface Rect {
  x: number
  w: number
}
export interface Measured {
  /** Window coords of the Mangalacharan dot and the bar chip's dot. */
  mangalaDot: { x: number; y: number }
  barDot: { x: number; y: number }
  /** Window x of the centre of each bar control ([data-flip], DOM order): each one takes the paper under it. */
  flips: number[]
  /** Window x and width of every masked block at rest (transforms ignored, so blocks on a sheet are measured home). */
  blocks: Record<string, Rect>
  /** The cover sheets' cover-line columns (window coords at rest): the column swap's line sweeps across them. */
  cols: Record<'groom' | 'bride', { x0: number; x1: number; y0: number; y1: number }>
}

export interface EngineHooks {
  chapter?: (c: ChapterId) => void
  gallery?: () => void
  countdown?: (on: boolean) => void
}

type Styles = Record<string, string>
/** What part of a block shows: all, nothing, right of x, left of x, between a and b, or outside a..b (window px). */
type Vis = { k: 'all' } | { k: 'none' } | { k: 'right'; x: number } | { k: 'left'; x: number } | { k: 'between'; a: number; b: number } | { k: 'outside'; a: number; b: number }
const ALL: Vis = { k: 'all' }
const NONE: Vis = { k: 'none' }
/** The paper-level sheet edge (styles .edge): highlight width on the sheet's side, shadow width on the page's side. */
const EDGE_HI = 12
const EDGE_SH = 56

export class Engine {
  L: Layout | null = null
  M: Measured | null = null
  fits = new Map<string, Fit>()
  tier: Tier = 0
  sound = true
  hooks: EngineHooks = {}
  private els = new Map<string, HTMLElement>()
  private refs = new Map<string, (el: HTMLElement | null) => void>()
  private cache = new WeakMap<HTMLElement, Styles>()
  private turn = -2
  private chapter: ChapterId | null = null
  private prev = -1
  private rang = { meet: false, closing: false }
  private galleryOn = false
  private countOn = false
  private decoded = new Set<Look>()
  busy = false

  ref = (key: string) => {
    let r = this.refs.get(key)
    if (!r) {
      r = (el: HTMLElement | null) => {
        if (el) this.els.set(key, el)
        else this.els.delete(key)
      }
      this.refs.set(key, r)
    }
    return r
  }
  el(key: string) {
    return this.els.get(key)
  }

  private w(el: HTMLElement | undefined, prop: string, v: string) {
    if (!el) return
    let c = this.cache.get(el)
    if (!c) this.cache.set(el, (c = {}))
    if (c[prop] === v) return
    c[prop] = v
    if (v === '') el.style.removeProperty(prop)
    else el.style.setProperty(prop, v)
  }
  private attr(el: HTMLElement | undefined, name: string, v: string) {
    if (!el) return
    if (el.getAttribute(name) !== v) el.setAttribute(name, v)
  }

  /** Forget cached writes (after a re-layout or a React re-render) and set the turn up again. */
  invalidate() {
    this.cache = new WeakMap()
    this.turn = -2
    this.flipCache = []
  }

  render(pos: number, moving = false) {
    const L = this.L
    if (!L) return
    const p = Math.max(0, Math.min(STORY, pos))
    this.busy = moving
    const sw = swapAt(p)
    this.masks(p, sw, L)
    this.breaths(p)
    const t = this.turnAt(p)
    this.couple(p, t, sw, L)
    this.paper(p, t, sw, L)
    this.sheets(p, L)
    if (this.M) this.dot(p)
    this.effects(p)
    this.prev = p
  }

  // ── the swap's edge(s) in window px ─────────────────────────────────────────────────────────────────────────
  /** The single line of a 'line', 'col' or sheet swap at this position (window px), or null. */
  lineOf(sw: Swap, pos: number, L: Layout): number | null {
    const f = prog(pos, sw.a, sw.b)
    if (sw.kind === 'line') return lerp(-2, L.vw + 2, glide(f))
    if (sw.kind === 'col') {
      const c = this.M?.cols[sw.sheet!]
      if (!c) return null
      return lerp(c.x0 - 10, c.x1 + 10, glide(f))
    }
    if (sw.kind === 'sheetIn') return lerp(L.vw, 0, glide(f))
    if (sw.kind === 'sheetOut') return lerp(L.vw, 0, glide(f))
    return null
  }

  /** Visibility of the swap's outgoing and incoming pages. */
  private swapVis(sw: Swap, pos: number, L: Layout): { from: Vis; to: Vis } {
    if (sw.kind === 'sheetIn' || sw.kind === 'sheetOut') return { from: ALL, to: ALL }
    if (sw.kind === 'turn') {
      const t = TURNS[sw.turn!]
      const f = (pos - t.a) / (t.b - t.a)
      const { xl, xr } = linesAt(t, f, L)
      if (xr === Infinity) return { from: { k: 'right', x: xl }, to: { k: 'left', x: xl } }
      return { from: { k: 'between', a: xl, b: xr }, to: { k: 'outside', a: xl, b: xr } }
    }
    const x = this.lineOf(sw, pos, L) ?? 0
    return { from: { k: 'right', x }, to: { k: 'left', x } }
  }

  // ── text masks: every block is old or new, cut exactly at the swap's edge ───────────────────────────────────
  private masks(pos: number, sw: Swap | null, L: Layout) {
    const cur = pageAt(pos)
    const vis = sw ? this.swapVis(sw, pos, L) : null
    const R = this.M?.blocks ?? {}
    for (const id of ALL_BLOCKS) {
      const el = this.els.get('m:' + id)
      if (!el) continue
      const pg = pageOf(id)
      let v: Vis = NONE
      if (sw && vis) v = pg === sw.from ? vis.from : pg === sw.to ? vis.to : NONE
      else v = pg === cur ? ALL : NONE
      const r = R[id]
      const clip = r ? clipOf(v, r) : v.k === 'all' ? 'none' : v.k === 'none' ? 'inset(50%)' : 'none'
      this.w(el, 'clip-path', clip)
      this.w(el, 'pointer-events', clip === 'none' ? '' : 'none')
    }
  }

  // ── one title breathes at a time: hairline to its fitted rest ────────────────────────────────────────────────
  private breaths(pos: number) {
    for (const b of BREATHS) {
      const el = this.els.get('t:' + b.id)
      const fit = this.fits.get(b.id)
      if (!el || !fit) continue
      let p = breath(prog(pos, b.range[0], b.range[1]))
      if (this.tier >= 2) p = 1
      else if (this.tier === 1) p = Math.round(p * 5) / 5
      this.w(el, 'font-weight', (120 + 640 * p).toFixed(0))
      this.w(el, 'font-stretch', `${(75 + (fit.wdth - 75) * p).toFixed(1)}%`)
    }
  }

  private turnAt(pos: number) {
    for (let i = 0; i < TURNS.length; i++) if (pos > TURNS[i].a && pos < TURNS[i].b) return i
    return -1
  }

  private poseAt(pos: number, L: Layout): Pose {
    const mix = (a: Pose, b: Pose, k: number): Pose => ({ s: lerp(a.s, b.s, k), tx: lerp(a.tx, b.tx, k), ty: lerp(a.ty, b.ty, k) })
    if (pos >= GLIDES.heroFrom) return L.hero
    if (pos <= GLIDES.toStand[0]) return L.hero
    if (pos < GLIDES.toStand[1]) return mix(L.hero, L.stand, glide(prog(pos, ...GLIDES.toStand)))
    return L.stand
  }

  // ── the couple: pose, window, base look, the prisms and the face lock ────────────────────────────────────────
  private couple(pos: number, ti: number, sw: Swap | null, L: Layout) {
    const pose = this.poseAt(pos, L)
    const poseEl = this.els.get('pose')
    this.w(poseEl, 'transform', `translate(${pose.tx.toFixed(2)}px,${pose.ty.toFixed(2)}px) scale(${pose.s.toFixed(5)})`)
    // A layer only while it glides (raster scale is re-chosen at rest, so the figure is crisp in both poses).
    const gliding = pos > GLIDES.toStand[0] - 2 && pos < GLIDES.toStand[1] + 2
    this.w(poseEl, 'will-change', gliding ? 'transform' : '')

    // Hidden behind the cover sheets and during the gallery; carried by the line when the gallery comes and goes
    // (window and counter-window, translateX only).
    const hidden = COUPLE_HIDDEN.some(([a, b]) => pos >= a && pos <= b)
    const cwin = this.els.get('cwin')
    // (clip, not visibility: the base look writes visibility: visible on its own image, which would override it)
    this.w(cwin, 'clip-path', hidden ? 'inset(50%)' : 'none')
    let dx = 0
    if (sw?.couple) {
      const x = (this.lineOf(sw, pos, L) ?? 0) - L.off
      dx = sw.couple === 'cover' ? Math.max(0, x) : Math.min(0, x - L.W - 2)
    }
    this.w(cwin, 'transform', dx ? `translateX(${dx.toFixed(1)}px)` : 'none')
    this.w(this.els.get('ccounter'), 'transform', dx ? `translateX(${(-dx).toFixed(1)}px)` : 'none')
    this.w(cwin, 'will-change', sw?.couple ? 'transform' : '')
    this.w(this.els.get('ccounter'), 'will-change', sw?.couple ? 'transform' : '')

    if (ti !== this.turn) this.setupTurn(ti, L)
    const base = (look: Look | null) => {
      for (const l of LOOKS) this.w(this.els.get('img:' + l), 'visibility', l === look ? 'visible' : 'hidden')
    }
    if (ti < 0) {
      base(lookAt(pos))
      return
    }
    const t = TURNS[ti]
    const f = (pos - t.a) / (t.b - t.a)
    const { xl, xr } = linesAt(t, f, L)
    const toC = (x: number) => (x - L.off - L.stand.tx) / L.stand.s
    const xlC = toC(xl)
    const xrC = xr === Infinity ? Infinity : toC(xr)
    // The face lock: each head is shown whole, in the old look until the line reaches the middle of the face, then in
    // the new one; only the clothes turn (QA: a prism through a face showed two squeezed halves of it mid-turn).
    for (const who of ['bride', 'groom'] as const) {
      const h = HEADS[who]
      const cx = (h.fx0 + h.fx1) / 2
      const isNew = t.mode === 1 && who === 'groom' ? xrC <= cx : xlC >= cx
      const el = this.els.get('lock:' + who)
      this.w(el, 'background-image', `url("${lookUrl(isNew ? t.to : t.from)}")`)
    }
    if (this.tier >= 2) {
      // T2: a hard wipe, the new look revealed behind the line in one piece.
      base(t.from)
      const wipe = this.els.get('wipe')
      const a = Math.max(0, xlC).toFixed(1)
      const b = xrC === Infinity ? '1220' : Math.min(1220, xrC).toFixed(1)
      this.w(wipe, 'clip-path', `polygon(0 0,${a}px 0,${a}px 100%,${b}px 100%,${b}px 0,1220px 0,1220px 100%,0 100%)`)
      return
    }
    base(null)
    const cs = creases(t.mode, xlC, xrC, L)
    const faces = this.faceEls
    for (let i = 0; i < cs.length; i++) {
      // A face within 2.5% of edge-on would be a sub-pixel sliver of the whole slice (a grey seam): snap it.
      const c = cs[i] < 0.025 ? 0 : cs[i] > 0.975 ? 1 : cs[i]
      const fn = faces[2 * i]
      const fo = faces[2 * i + 1]
      this.w(fn, 'transform', `scaleX(${c.toFixed(4)})`)
      this.w(fo, 'transform', `scaleX(${(1 - c).toFixed(4)})`)
      if (this.tier === 0) {
        this.w(fn, 'filter', c >= 1 ? 'none' : `brightness(${(1 - SHADE + SHADE * c).toFixed(3)})`)
        this.w(fo, 'filter', c <= 0 ? 'none' : `brightness(${(1 - SHADE * c).toFixed(3)})`)
      } else {
        this.w(fn, 'filter', 'none')
        this.w(fo, 'filter', 'none')
      }
    }
  }

  private faceEls: HTMLElement[] = []
  private setupTurn(ti: number, L: Layout) {
    this.turn = ti
    const prisms = this.els.get('prisms')
    const wipe = this.els.get('wipe')
    const locks = [this.els.get('lock:bride'), this.els.get('lock:groom')]
    const faces: HTMLElement[] = []
    for (let i = 0; i < 16; i++) {
      const f = this.els.get('face:' + i)
      if (f) faces.push(f)
    }
    if (ti < 0 || !prisms) {
      if (prisms) prisms.style.display = 'none'
      if (wipe) wipe.style.display = 'none'
      for (const l of locks) if (l) l.style.display = 'none'
      for (const f of faces) f.style.willChange = ''
      return
    }
    const t = TURNS[ti]
    this.ensureLook(t.from)
    this.ensureLook(t.to)
    for (const l of locks) if (l) l.style.display = 'block'
    if (this.tier >= 2) {
      prisms.style.display = 'none'
      if (wipe) {
        wipe.style.display = 'block'
        ;(wipe as HTMLImageElement).src = lookUrl(t.to)
      }
      return
    }
    if (wipe) wipe.style.display = 'none'
    prisms.style.display = 'block'
    // The heads are the face lock's: the prisms turn everything else (two holes, even-odd).
    const hb = HEADS.bride
    const hg = HEADS.groom
    const r = (b: { x0: number; y0: number; x1: number; y1: number }) =>
      `${b.x0.toFixed(0)}px ${b.y0.toFixed(0)}px, ${b.x1.toFixed(0)}px ${b.y0.toFixed(0)}px, ${b.x1.toFixed(0)}px ${b.y1.toFixed(0)}px, ${b.x0.toFixed(0)}px ${b.y1.toFixed(0)}px, ${b.x0.toFixed(0)}px ${b.y0.toFixed(0)}px`
    prisms.style.clipPath = `polygon(evenodd, 0 0, 1220px 0, 1220px 1514px, 0 1514px, 0 0, ${r(hb)}, 0 0, ${r(hg)}, 0 0)`
    const specs = facesFor(t.mode, L)
    this.faceEls = []
    faces.forEach((f, i) => {
      const s = specs[i]
      if (!s) {
        f.style.display = 'none'
        return
      }
      f.style.display = 'block'
      f.style.left = `${s.left}px`
      f.style.width = `${s.width}px`
      f.style.transformOrigin = s.origin === 'left' ? '0 0' : '100% 0'
      f.style.backgroundImage = `url("${lookUrl(s.look === 'new' ? t.to : t.from)}")`
      f.style.backgroundPosition = `${-s.left}px 0`
      f.style.willChange = 'transform, filter'
      this.cache.delete(f)
      this.faceEls.push(f)
    })
  }

  // ── paper, panels, the Lagna sky, the kanku lines and the knot, and the bar chips' paper ─────────────────────
  private paper(pos: number, ti: number, sw: Swap | null, L: Layout) {
    const base = this.els.get('paper')
    const sky = this.els.get('sky')
    const pl = this.els.get('panelL')
    const pli = this.els.get('panelLi')
    const pr = this.els.get('panelR')
    const pri = this.els.get('panelRi')
    const ll = this.els.get('lineL')
    const lr = this.els.get('lineR')
    const lc = this.els.get('lineC')
    const knot = this.els.get('knot')
    const el = this.els.get('edgeL')
    const er = this.els.get('edgeR')
    const vw = L.vw
    // A sheet's edge fades in over its first 40 px on the page, so its shadow never pops in at the screen's edge.
    const inL = (x: number) => clamp01((x + 2) / 40)
    const inR = (x: number) => clamp01((vw + 2 - x) / 40)
    let under: (x: number) => Paper
    // The short line of a column swap (cover lines to the fact box, on a cover sheet).
    if (sw?.kind === 'col' && this.M) {
      const c = this.M.cols[sw.sheet!]
      const x = this.lineOf(sw, pos, L) ?? 0
      this.w(lc, 'height', `${Math.round(c.y1 - c.y0 + 24)}px`)
      this.w(lc, 'transform', `translate(${(x - 1).toFixed(1)}px,${(c.y0 - 12).toFixed(1)}px)`)
      this.w(lc, 'opacity', '1')
    } else this.w(lc, 'opacity', '0')
    if (ti < 0) {
      const p = paperAt(pos)
      this.attr(base, 'data-paper', p)
      this.w(sky, 'visibility', p === 'ink' ? 'visible' : 'hidden')
      this.w(pl, 'transform', `translateX(${-vw - 20}px)`)
      this.w(pli, 'transform', `translateX(${vw + 20}px)`)
      this.w(pr, 'transform', `translateX(${vw + 20}px)`)
      this.w(pri, 'transform', `translateX(${-vw - 20}px)`)
      this.w(lr, 'opacity', '0')
      this.w(knot, 'opacity', '0')
      // A text swap's line, or the edge of a cover sheet while it slides.
      const x = sw && sw.kind !== 'col' ? this.lineOf(sw, pos, L) : null
      if (x !== null) {
        this.w(ll, 'transform', `translateX(${(x - 1).toFixed(1)}px)`)
        this.w(ll, 'opacity', '1')
      } else this.w(ll, 'opacity', '0')
      // The sheet on top: the incoming page of a text swap slides in from the left; a cover slides in from the right
      // over everything (its shadow falls on the page beneath, the couple included) and leaves to the left.
      this.attr(ll, 'data-side', sw?.kind === 'sheetIn' ? 'r' : 'l')
      this.attr(ll, 'data-cast', sw?.kind === 'sheetIn' ? 'l' : sw?.kind === 'sheetOut' ? 'r' : 'none')
      if (sw?.kind === 'line' && x !== null) {
        this.w(el, 'transform', `translateX(${(x - EDGE_HI).toFixed(1)}px)`)
        this.w(el, 'opacity', inL(x).toFixed(3))
        this.attr(el, 'data-in', p)
      } else this.w(el, 'opacity', '0')
      this.w(er, 'opacity', '0')
      under = () => p
    } else {
      const t = TURNS[ti]
      const f = (pos - t.a) / (t.b - t.a)
      const { xl, xr } = linesAt(t, f, L)
      this.attr(base, 'data-paper', t.paperFrom)
      this.w(sky, 'visibility', t.paperFrom === 'ink' ? 'visible' : 'hidden')
      this.attr(pl, 'data-paper', t.paperTo)
      this.attr(pr, 'data-paper', t.paperTo)
      const lit = t.paperFrom === 'ink' || t.paperTo === 'ink'
      this.attr(ll, 'data-lit', lit ? '1' : '0')
      this.attr(lr, 'data-lit', lit ? '1' : '0')
      // left panel: right edge on the left line; its sky counter-moves so the dots stay still. Once the line has
      // left the screen (it runs on past the right edge until the last prism has turned) the panel stays over the
      // whole page: following the line it slid on and uncovered a strip of the old paper at the left edge (QA 12 Dec,
      // the last 5% of the Sangeet, Satak and closing turns).
      const pxl = Math.min(xl, vw)
      this.w(pl, 'transform', `translateX(${(pxl - vw).toFixed(1)}px)`)
      this.w(pli, 'transform', `translateX(${(vw - pxl).toFixed(1)}px)`)
      if (xr === Infinity) {
        this.w(pr, 'transform', `translateX(${vw + 20}px)`)
        this.w(pri, 'transform', `translateX(${-vw - 20}px)`)
      } else {
        this.w(pr, 'transform', `translateX(${xr.toFixed(1)}px)`)
        this.w(pri, 'transform', `translateX(${(-xr).toFixed(1)}px)`)
      }
      let lineO = f > 0.0 && f < 1 ? 1 : 0
      let knotO = 0
      let knotS = 0.4
      if (t.mode === 1) {
        if (f >= 0.8 && f < 0.86) {
          const k = set(prog(f, 0.8, 0.83))
          knotO = k
          knotS = 0.4 + 0.6 * k
        } else if (f >= 0.86) {
          const k = 1 - prog(f, 0.86, 0.95)
          lineO = k
          knotO = k
          knotS = 1
        }
      }
      this.w(ll, 'transform', `translateX(${(xl - 1).toFixed(1)}px)`)
      this.w(ll, 'opacity', lineO.toFixed(3))
      this.attr(ll, 'data-side', 'l')
      this.attr(ll, 'data-cast', 'none')
      // The new paper's edge on the old page: highlight on the sheet, its shadow on the page it slides over.
      this.w(el, 'transform', `translateX(${(xl - EDGE_HI).toFixed(1)}px)`)
      this.w(el, 'opacity', (lineO * inL(xl)).toFixed(3))
      this.attr(el, 'data-in', t.paperTo)
      if (xr === Infinity) {
        this.w(lr, 'opacity', '0')
        this.w(er, 'opacity', '0')
      } else {
        this.w(lr, 'transform', `translateX(${(xr - 1).toFixed(1)}px)`)
        this.w(lr, 'opacity', (f >= 0.8 ? 0 : lineO).toFixed(3))
        this.w(er, 'transform', `translateX(${(xr - EDGE_SH).toFixed(1)}px)`)
        this.w(er, 'opacity', ((f >= 0.8 ? 0 : lineO) * inR(xr)).toFixed(3))
        this.attr(er, 'data-in', t.paperTo)
      }
      if (knot) {
        this.w(knot, 'transform', `translate(${(L.off + L.hands.x - 5).toFixed(1)}px,${(L.hands.y - 5).toFixed(1)}px) scale(${knotS.toFixed(3)})`)
        this.w(knot, 'opacity', knotO.toFixed(3))
      }
      under = (x: number): Paper => {
        if (t.mode === 0) return x < xl ? t.paperTo : t.paperFrom
        return x < xl || x > xr ? t.paperTo : t.paperFrom
      }
    }
    if (ti < 0) this.attr(ll, 'data-lit', paperAt(pos) === 'ink' ? '1' : '0')
    // The bar has no surface of its own on the stage (only paper is ever under it), so each control flips its ink
    // as the line passes its own centre: no chip-shaped patch of the wrong paper during a turn (QA).
    const flips = this.flipEls()
    const xs = this.M?.flips ?? []
    for (let i = 0; i < flips.length; i++) this.attr(flips[i], 'data-p', under(xs[i] ?? 0))
  }

  private flipCache: HTMLElement[] = []
  private flipEls(): HTMLElement[] {
    const bar = this.els.get('bar')
    if (!bar) return []
    if (!this.flipCache.length || !this.flipCache[0].isConnected) this.flipCache = [...bar.querySelectorAll<HTMLElement>('[data-flip]')]
    return this.flipCache
  }

  // ── the cover sheets: a magazine cover slides over the page like a page being turned ─────────────────────────
  /** The bride's sheet x (window px): its left edge. */
  private sheetX(pos: number, L: Layout) {
    const SB = SHEETS.bride
    if (pos < SB.in[1]) return lerp(L.vw, 0, glide(prog(pos, ...SB.in)))
    if (pos <= SB.out[0]) return 0
    return lerp(0, -L.vw, glide(prog(pos, ...SB.out)))
  }
  private sheets(pos: number, L: Layout) {
    const vw = L.vw
    const SG = SHEETS.groom
    const SB = SHEETS.bride
    const g = this.els.get('sheet:groom')
    const b = this.els.get('sheet:bride')
    // Off the page a cover waits beside it (translated, never visibility: hidden), so it stays in the accessibility
    // tree in story order like every masked block.
    const gOn = pos > SG.in[0] && pos < SG.gone
    const gx = pos < SG.in[1] ? lerp(vw, 0, glide(prog(pos, ...SG.in))) : 0
    this.w(g, 'transform', gOn && gx > 0.05 ? `translateX(${gx.toFixed(1)}px)` : gOn ? 'none' : `translateX(${vw + 20}px)`)
    this.w(g, 'will-change', pos > SG.in[0] - 2 && pos < SG.in[1] + 2 ? 'transform' : '')
    const bOn = pos > SB.in[0] && pos < SB.out[1]
    const bx = this.sheetX(pos, L)
    this.w(b, 'transform', bOn && Math.abs(bx) > 0.05 ? `translateX(${bx.toFixed(1)}px)` : bOn ? 'none' : `translateX(${vw + 20}px)`)
    const bMove = (pos > SB.in[0] - 2 && pos < SB.in[1] + 2) || (pos > SB.out[0] - 2 && pos < SB.out[1] + 2)
    this.w(b, 'will-change', bMove ? 'transform' : '')
  }

  // ── the chandlo dot: set at the Mangalacharan, then it flies to the bar and becomes its "you are here" dot ─────
  private dot(pos: number) {
    const el = this.els.get('dot')
    const M = this.M!
    if (!el) return
    const md = M.mangalaDot
    const bar = M.barDot
    let at = md
    let s = 1
    let vis = true
    if (pos < DOT.appear[0]) vis = false
    else if (pos < DOT.appear[1]) s = set(prog(pos, ...DOT.appear))
    else if (pos < DOT.toBar[0]) at = md
    else if (pos < DOT.toBar[1]) {
      const k = glide(prog(pos, ...DOT.toBar))
      at = { x: lerp(md.x, bar.x, k), y: lerp(md.y, bar.y, k) }
      s = lerp(1, 0.75, k)
    } else vis = false
    if (!vis || s <= 0.001) {
      this.w(el, 'opacity', '0')
      return
    }
    this.w(el, 'opacity', '1')
    this.w(el, 'transform', `translate(${(at.x - 4).toFixed(1)}px,${(at.y - 4).toFixed(1)}px) scale(${s.toFixed(3)})`)
  }

  // ── side effects: chapter, bells, decoding ahead, gallery mount, countdown ticking ─────────────────────────
  private effects(pos: number) {
    const ch = chapterAt(pos)
    if (ch !== this.chapter) {
      this.chapter = ch
      this.hooks.chapter?.(ch)
    }
    const fwd = this.prev >= 0 && pos > this.prev
    if (fwd && !this.rang.meet && this.prev < BELLS.meet && pos >= BELLS.meet) {
      this.rang.meet = true
      if (!sessionStorage.getItem('c-bell-meet')) {
        sessionStorage.setItem('c-bell-meet', '1')
        playSoftBell(!this.sound)
        if (this.sound && !prefersReducedMotion()) buzz()
      }
    }
    if (fwd && !this.rang.closing && this.prev < BELLS.closing && pos >= BELLS.closing) {
      this.rang.closing = true
      if (!sessionStorage.getItem('c-bell-close')) {
        sessionStorage.setItem('c-bell-close', '1')
        playSoftBell(!this.sound)
      }
    }
    // Looks: the one on screen and the next one are loaded; the next is decoded during the rest.
    const cur = lookAt(pos)
    this.ensureLook(cur)
    const next = TURNS.find((t) => t.a >= pos - 1)
    if (next && next.a - pos < 160) {
      this.ensureLook(next.to)
      if (!this.busy) this.decodeLook(next.to)
    }
    if (!this.galleryOn && pos > 1420 - 150) {
      this.galleryOn = true
      this.hooks.gallery?.()
    }
    const cOn = pos > 540 && pos < 700
    if (cOn !== this.countOn) {
      this.countOn = cOn
      this.hooks.countdown?.(cOn)
    }
  }

  ensureLook(l: Look) {
    const img = this.els.get('img:' + l) as HTMLImageElement | undefined
    if (img && !img.getAttribute('src')) img.src = lookUrl(l)
  }
  private decodeLook(l: Look) {
    if (this.decoded.has(l)) return
    const img = this.els.get('img:' + l) as HTMLImageElement | undefined
    if (!img) return
    this.decoded.add(l)
    const go = () => img.decode?.().catch(() => this.decoded.delete(l))
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback
    if (ric) ric(go)
    else setTimeout(go, 50)
  }

  /** Every look image the QA should wait for at this position. */
  visibleLooks(pos: number): HTMLImageElement[] {
    const out: HTMLImageElement[] = []
    const ti = this.turnAt(pos)
    const looks = ti >= 0 ? [TURNS[ti].from, TURNS[ti].to] : [lookAt(pos)]
    for (const l of looks) {
      this.ensureLook(l)
      const img = this.els.get('img:' + l) as HTMLImageElement | undefined
      if (img) out.push(img)
    }
    return out
  }
}

/** A block's clip for a visibility, in its own coordinates (r: its window x and width). Padded 0.3 em on every side
 *  that is not the swap's edge, so no matra or reph is ever cut except by the line itself. */
function clipOf(v: Vis, r: Rect): string {
  const P = '-0.3em'
  const px = (n: number) => `${n.toFixed(1)}px`
  const inset = (l: number | null, rt: number | null) => `inset(${P} ${rt === null ? P : `calc(100% - ${px(rt)})`} ${P} ${l === null ? P : px(l)})`
  switch (v.k) {
    case 'all':
      return 'none'
    case 'none':
      return 'inset(50%)'
    case 'right': {
      const x = v.x - r.x
      return x <= 0 ? 'none' : x >= r.w ? 'inset(50%)' : inset(x, null)
    }
    case 'left': {
      const x = v.x - r.x
      return x >= r.w ? 'none' : x <= 0 ? 'inset(50%)' : inset(null, x)
    }
    case 'between': {
      const a = v.a - r.x
      const b = v.b - r.x
      if (b <= 0 || a >= r.w || b <= a) return 'inset(50%)'
      if (a <= 0 && b >= r.w) return 'none'
      return inset(a <= 0 ? null : a, b >= r.w ? null : b)
    }
    case 'outside': {
      const a = v.a - r.x
      const b = v.b - r.x
      if (a >= r.w || b <= 0 || b <= a) return 'none'
      if (a <= 0 && b >= r.w) return 'inset(50%)'
      if (a <= 0) return inset(b, null)
      if (b >= r.w) return inset(null, a)
      const o = '-1em'
      const e = 'calc(100% + 1em)'
      return `polygon(evenodd, ${o} ${o}, ${px(a)} ${o}, ${px(a)} ${e}, ${o} ${e}, ${o} ${o}, ${px(b)} ${o}, ${e} ${o}, ${e} ${e}, ${px(b)} ${e}, ${px(b)} ${o})`
    }
  }
}

export const clampPos = (p: number) => Math.max(0, Math.min(STORY, p))
export { clamp01 }
