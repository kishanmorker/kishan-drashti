// One clock for the whole story. It reads scrollY once per frame, resolves (chapter, local svh) from a layout
// cache, and makes one batched write: tracked DOM elements (transform, opacity, clip-path, font axes), the stage
// (canvas uniforms), the field colour, the picker state (only on chapter change) and the bells. It sleeps as soon
// as the scroll stops: no requestAnimationFrame runs at rest.
import { E, lerp, type EaseName } from './ease'
import { CAL, ASPECT } from './calib'
import { CHAPTERS, IDX, lookAt, poseAt, shadowK, worldAt, type ChId, type CloseKey, type CloseTops, type LookState, type Pose, type WorldState } from './story'
import { WORLDS, type WorldId } from './worlds'

export interface Layout {
  vw: number
  vh: number
  /** px per 1svh (the small viewport: URL bar shown) */
  svh: number
  /** px of 100lvh */
  lvh: number
  /** document offsets (px) of each chapter section, and their heights */
  tops: number[]
  hs: number[]
  /** centre line (px) and the story column (px) */
  cx: number
  col: number
  /** side margin (px) */
  m: number
  /** bottom edge (px) of each reading block that solves a shot */
  close: CloseTops
}

export type Kf = {
  at: number
  x?: number
  y?: number
  /** translateY in % of the element's own height (masked line rises) */
  yp?: number
  s?: number
  o?: number
  ct?: number
  cr?: number
  cb?: number
  cl?: number
  w?: number
  d?: number
  e?: EaseName
}
export type KfSource = Kf[] | ((L: Layout) => Kf[])
export interface TrackOpts {
  /** visibility: hidden while fully transparent (decorative layers only) */
  hide?: boolean
  /** pointer-events: none while fully transparent (interactive content stays in the a11y tree) */
  inert?: boolean
}

const PROPS = ['x', 'y', 'yp', 's', 'o', 'ct', 'cr', 'cb', 'cl', 'w', 'd'] as const
type Prop = (typeof PROPS)[number]
const DEF: Record<Prop, number> = { x: 0, y: 0, yp: 0, s: 1, o: 1, ct: 0, cr: 0, cb: 0, cl: 0, w: 400, d: 100 }

interface Track {
  el: HTMLElement
  ch: number
  src: KfSource
  opts: TrackOpts
  kfs: Kf[]
  used: Prop[]
  last: { tf: string; op: string; cp: string; fv: string; vis: string; pe: string }
}

export interface SceneState {
  i: number
  l: number
  pose: Pose
  look: LookState
  world: WorldState
  shadowK: number
  /** couple box in CSS px */
  box: { x: number; y: number; w: number; h: number }
  hands: { x: number; y: number }
}

export interface StageLike {
  render(s: SceneState, L: Layout): void
  need(looks: string[]): void
}

type SceneListener = (s: SceneState, L: Layout) => void

function normalise(kfs: Kf[]): { kfs: Kf[]; used: Prop[] } {
  const used = PROPS.filter((p) => kfs.some((k) => k[p] !== undefined))
  const out = kfs.map((k) => ({ ...k })).sort((a, b) => a.at - b.at)
  for (const p of used) {
    let first: number | undefined
    for (const k of out) if (k[p] !== undefined) { first = k[p]; break }
    let prev = first ?? DEF[p]
    for (const k of out) {
      if (k[p] === undefined) k[p] = prev
      else prev = k[p] as number
    }
  }
  return { kfs: out, used }
}

const r2 = (v: number) => Math.round(v * 100) / 100
const r4 = (v: number) => Math.round(v * 10000) / 10000

class Clock {
  L: Layout = { vw: 0, vh: 0, svh: 8, lvh: 800, tops: [], hs: [], cx: 0, col: 0, m: 24, close: {} }
  private tracks: Set<Track>[] = CHAPTERS.map(() => new Set())
  private sections: (HTMLElement | null)[] = CHAPTERS.map(() => null)
  private readers = new Map<CloseKey, HTMLElement>()
  private probe: HTMLElement | null = null
  private probeL: HTMLElement | null = null
  private raf = 0
  private lastY = -1
  private active = new Set<number>()
  private dirty = true
  private started = false
  private scene: SceneState | null = null
  private listeners = new Set<SceneListener>()
  private chapterListeners = new Set<(i: number) => void>()
  private rung = new Set<number>()
  stage: StageLike | null = null
  /** index of the chapter under the top of the screen */
  i = 0
  muted = true
  onBell: (() => void) | null = null
  /** An outfit change has just completed (either way) inside one continuous scroll: one light haptic tick. */
  onSettle: (() => void) | null = null
  private lastLook: { i: number; p: number } | null = null
  private fieldWorld: WorldId | null = null
  private fieldEl: HTMLElement | null = null
  private ro: ResizeObserver | null = null
  private lastW = 0
  private flowSet = false
  private flowOn = false

  /* ------------------------------------------------ registration */

  section(id: ChId, el: HTMLElement | null) {
    this.sections[IDX[id]] = el
    this.dirty = true
    this.kick()
  }
  track(id: ChId, el: HTMLElement, src: KfSource, opts: TrackOpts = {}) {
    const t: Track = { el, ch: IDX[id], src, opts, kfs: [], used: [], last: { tf: '', op: '', cp: '', fv: '', vis: '', pe: '' } }
    this.resolve(t)
    this.tracks[t.ch].add(t)
    if (this.started) this.apply(t, this.localOf(t.ch, this.lastY < 0 ? scrollY : this.lastY))
    return () => {
      this.tracks[t.ch].delete(t)
    }
  }
  reader(key: CloseKey, el: HTMLElement | null) {
    if (el) this.readers.set(key, el)
    else this.readers.delete(key)
    this.dirty = true
    this.kick()
  }
  field(el: HTMLElement | null) {
    this.fieldEl = el
    this.fieldWorld = null
  }
  onScene(fn: SceneListener) {
    this.listeners.add(fn)
    if (this.scene) fn(this.scene, this.L)
    return () => {
      this.listeners.delete(fn)
    }
  }
  onChapter(fn: (i: number) => void) {
    this.chapterListeners.add(fn)
    return () => {
      this.chapterListeners.delete(fn)
    }
  }

  /* ------------------------------------------------ lifecycle */

  start() {
    if (this.started) return
    this.started = true
    this.probe = document.createElement('div')
    this.probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none'
    document.body.appendChild(this.probe)
    this.probeL = document.createElement('div')
    this.probeL.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100lvh;visibility:hidden;pointer-events:none'
    document.body.appendChild(this.probeL)
    addEventListener('scroll', this.kick, { passive: true })
    addEventListener('resize', this.onResize, { passive: true })
    this.ro = new ResizeObserver(() => {
      this.dirty = true
      this.kick()
    })
    const main = this.sections[0]?.parentElement
    if (main) this.ro.observe(main)
    this.dirty = true
    this.frameNow()
  }
  stop() {
    this.started = false
    removeEventListener('scroll', this.kick)
    removeEventListener('resize', this.onResize)
    this.ro?.disconnect()
    this.probe?.remove()
    this.probeL?.remove()
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.lastY = -1
    this.active.clear()
    this.scene = null
    this.lastLook = null
    this.fieldWorld = null
    this.flowSet = false
    this.flowOn = false
    document.documentElement.removeAttribute('data-flow')
  }
  invalidate() {
    this.dirty = true
    this.kick()
  }
  private onResize = () => {
    // URL-bar height changes are ignored (sections are in svh); only a width change re-measures.
    if (innerWidth !== this.lastW) this.dirty = true
    this.kick()
  }
  kick = () => {
    if (!this.started || this.raf) return
    this.raf = requestAnimationFrame(this.frame)
  }
  private frame = () => {
    this.raf = 0
    this.frameNow()
  }

  /** Runs one frame synchronously (QA, jumps, first paint). */
  frameNow() {
    if (!this.started) return
    if (this.dirty) this.refresh()
    const y = scrollY
    const moved = y !== this.lastY
    const prevY = this.lastY
    this.lastY = y
    const L = this.L
    const i = this.chapterAt(y)
    // Tracks: the chapter on screen and its neighbours; chapters that just left get one last (clamped) write.
    const next = new Set([i - 1, i, i + 1].filter((c) => c >= 0 && c < CHAPTERS.length))
    for (const c of this.active) if (!next.has(c)) this.applyChapter(c, y)
    for (const c of next) this.applyChapter(c, y)
    this.active = next
    // Stage chapter: a paper (flow) chapter that is scrolling away uncovers the next stage chapter below it.
    let si = i
    if (CHAPTERS[i].flow && i + 1 < CHAPTERS.length && !CHAPTERS[i + 1].flow && y + L.vh > L.tops[i + 1]) si = i + 1
    const sl = this.localOf(si, y)
    const pose = poseAt(si, sl, { bottoms: L.close, svh: L.svh, closingRise: this.closingRise() })
    const h = pose.h * L.svh
    const w = h * ASPECT
    const box = { x: L.cx + (pose.dx * L.vw) / 100 - CAL.hands[0] * w, y: pose.top * L.svh, w, h }
    const world = worldAt(si, sl)
    const scene: SceneState = {
      i: si,
      l: sl,
      pose,
      look: lookAt(si, sl),
      world,
      shadowK: shadowK(pose),
      box,
      hands: { x: box.x + CAL.hands[0] * w, y: box.y + CAL.hands[1] * h },
    }
    this.scene = scene
    this.setField(world.field)
    this.stage?.render(scene, L)
    for (const fn of this.listeners) fn(scene, L)
    // Prefetch: the looks of this chapter and the next.
    const nx = CHAPTERS[Math.min(CHAPTERS.length - 1, si + 1)]
    this.stage?.need([scene.look.a, scene.look.b, nx.look, nx.change?.from ?? nx.look])
    // Bells: once per ceremony per visit, at the poster rest, scrolling forward only.
    const bell = CHAPTERS[si].bell
    if (bell !== undefined && moved && prevY >= 0 && y > prevY && !this.rung.has(si)) {
      const pl = this.localOf(si, prevY)
      if (pl < bell && sl >= bell) {
        this.rung.add(si)
        this.onBell?.()
      }
    }
    // Haptics: one tick when a change completes (p reaches 1 scrolling down, or 0 scrolling back), only inside the
    // same chapter, so a picker jump across several ceremonies never buzzes; never while still.
    const lk = scene.look
    const prevL = this.lastLook
    if (moved && prevL && prevL.i === si && CHAPTERS[si].change && ((prevL.p < 1 && lk.p >= 1) || (prevL.p > 0 && lk.p <= 0))) this.onSettle?.()
    this.lastLook = { i: si, p: lk.p }
    // paper chapters scroll under the top bar (and so does the closing once the recap lifts it away): a soft blur
    // veil keeps their text from crowding the pills
    const flowing = !!CHAPTERS[i].flow || (i === IDX.closing && this.localOf(i, y) > this.closingRise())
    if (flowing !== this.flowOn || !this.flowSet) {
      this.flowOn = flowing
      document.documentElement.toggleAttribute('data-flow', flowing)
    }
    if (i !== this.i || !this.flowSet) {
      this.i = i
      this.flowSet = true
      for (const fn of this.chapterListeners) fn(i)
    }
  }

  current() {
    return this.scene
  }

  /* ------------------------------------------------ layout */

  private refresh() {
    this.dirty = false
    const L = this.L
    L.vw = document.documentElement.clientWidth || innerWidth
    L.vh = innerHeight
    this.lastW = innerWidth
    const svh = this.probe ? this.probe.offsetHeight / 100 : innerHeight / 100
    L.svh = svh || innerHeight / 100
    L.lvh = Math.max(innerHeight, this.probeL?.offsetHeight ?? innerHeight)
    L.cx = L.vw / 2
    L.col = Math.min(L.vw, 480)
    L.m = L.col <= 380 ? 20 : 24
    let acc = 0
    L.tops = []
    L.hs = []
    for (let c = 0; c < CHAPTERS.length; c++) {
      const el = this.sections[c]
      const top = el ? el.offsetTop : acc
      const hh = el ? el.offsetHeight : CHAPTERS[c].len * L.svh
      L.tops.push(top)
      L.hs.push(hh)
      acc = top + hh
    }
    const close: CloseTops = {}
    for (const [k, el] of this.readers) {
      let top = 0
      let n: HTMLElement | null = el
      while (n && getComputedStyle(n).position !== 'fixed') {
        top += n.offsetTop
        n = n.offsetParent as HTMLElement | null
      }
      if (n) top += n.offsetTop
      // the bottom of the block (px): each shot solves its own top from it (story.solveClose)
      close[k] = top + el.offsetHeight
    }
    L.close = close
    for (const set of this.tracks) for (const t of set) this.resolve(t)
    // Every chapter once, so far ones rest at their clamped state.
    const y = scrollY
    for (let c = 0; c < CHAPTERS.length; c++) this.applyChapter(c, y)
  }

  /** Local svh of the closing at which the recap's paper enters at the bottom of the screen. */
  closingRise() {
    const L = this.L
    const a = L.tops[IDX.closing]
    const b = L.tops[IDX.recap]
    return a === undefined || b === undefined ? 160 : (b - a - L.vh) / L.svh
  }

  chapterAt(y: number) {
    const t = this.L.tops
    let i = 0
    for (let c = 0; c < t.length; c++) if (y >= t[c] - 0.5) i = c
    return i
  }
  localOf(c: number, y: number) {
    return (y - (this.L.tops[c] ?? 0)) / this.L.svh
  }
  /** Scroll offset (px) of a chapter's local position. */
  yOf(id: ChId, local: number) {
    const c = IDX[id]
    return Math.round((this.L.tops[c] ?? 0) + local * this.L.svh)
  }

  /* ------------------------------------------------ tracks */

  private resolve(t: Track) {
    const kfs = typeof t.src === 'function' ? t.src(this.L) : t.src
    const n = normalise(kfs)
    t.kfs = n.kfs
    t.used = n.used
  }
  private applyChapter(c: number, y: number) {
    const l = this.localOf(c, y)
    for (const t of this.tracks[c]) this.apply(t, l)
  }
  private apply(t: Track, l: number) {
    const k = t.kfs
    if (!k.length) return
    const v: Partial<Record<Prop, number>> = {}
    if (l <= k[0].at) for (const p of t.used) v[p] = k[0][p] as number
    else if (l >= k[k.length - 1].at) for (const p of t.used) v[p] = k[k.length - 1][p] as number
    else {
      let j = 1
      while (j < k.length && k[j].at < l) j++
      const a = k[j - 1]
      const b = k[j]
      const e = E[b.e ?? 'lin'](Math.max(0, Math.min(1, (l - a.at) / (b.at - a.at || 1))))
      for (const p of t.used) v[p] = lerp(a[p] as number, b[p] as number, e)
    }
    const el = t.el
    const st = el.style
    const L = t.last
    if (v.x !== undefined || v.y !== undefined || v.yp !== undefined || v.s !== undefined) {
      const ty = v.yp ? (v.y ? `calc(${r2(v.y)}px + ${r2(v.yp)}%)` : `${r2(v.yp)}%`) : `${r2(v.y ?? 0)}px`
      const tf = `translate3d(${r2(v.x ?? 0)}px,${ty},0)${v.s !== undefined && v.s !== 1 ? ` scale(${r4(v.s)})` : ''}`
      if (tf !== L.tf) st.transform = L.tf = tf
    }
    if (v.o !== undefined) {
      const o = Math.max(0, Math.min(1, v.o))
      const op = String(Math.round(o * 1000) / 1000)
      if (op !== L.op) st.opacity = L.op = op
      if (t.opts.hide) {
        const vis = o <= 0.001 ? 'hidden' : ''
        if (vis !== L.vis) st.visibility = L.vis = vis
      }
      if (t.opts.inert) {
        const pe = o <= 0.05 ? 'none' : ''
        if (pe !== L.pe) st.pointerEvents = L.pe = pe
      }
    }
    if (v.ct !== undefined) {
      const cp = `inset(${r2(v.ct)}% ${r2(v.cr ?? 0)}% ${r2(v.cb ?? 0)}% ${r2(v.cl ?? 0)}%)`
      if (cp !== L.cp) st.clipPath = L.cp = cp
    }
    if (v.w !== undefined || v.d !== undefined) {
      const fv = `'wght' ${Math.round(v.w ?? 400)}, 'wdth' ${Math.round(v.d ?? 100)}`
      if (fv !== L.fv) st.fontVariationSettings = L.fv = fv
    }
  }

  /* ------------------------------------------------ field */

  private setField(w: WorldId) {
    if (w === this.fieldWorld) return
    this.fieldWorld = w
    const W = WORLDS[w]
    if (this.fieldEl) this.fieldEl.style.backgroundColor = W.field
    const r = document.documentElement.style
    r.setProperty('--field', W.field)
    r.setProperty('--ink', W.ink)
    r.setProperty('--text', W.text)
    r.setProperty('--focus', W.focus)
    r.setProperty('--pill', W.pill)
    r.setProperty('--pill-bg', W.pillBg)
    document.documentElement.dataset.world = w
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', W.field)
  }
}

export const clock = new Clock()
