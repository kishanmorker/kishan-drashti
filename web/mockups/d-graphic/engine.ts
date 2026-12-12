// The story engine (spec 13): native document scrolling over a tall spacer is read as a position `pos` (svh) from 0
// to 1720, smoothed like a 0.5 s scrub, and render(pos) is a pure function of it: which chapter pages are visible and
// where (transforms only), the scrubbed hold beats, the bandhani print on the stage canvas, the letterbox bands and the
// chips. React state changes only when the shown chapter changes; per-frame work never goes through React.
// The scrub loop runs only while pos is catching up with the scroll, so nothing runs while the page is idle (GSAP's
// ScrollTrigger keeps a permanent requestAnimationFrame loop alive, so it is not used here; GSAP drives only the
// time-based arrival beats, and its ticker sleeps when they end).
import { gsap } from 'gsap'
import { CHAPTERS, STORY_LEN, byId, type ChId, type Chapter } from './sequence'
import { PAL, type PalKey } from './palette'
import { Stage, BAND, TILT, type PrintParams, type Ride, type Side } from './stage/Stage'
import { tierDpr, type Tier } from './stage/tier'
import type { CBox } from './geo'
import { setNear, idle } from './sticker'
import { playNotes } from './audio'
import { misreg } from './type/Poster'
import { T, UI, type Lang } from './copy'
import { ANCHORS, type Box } from './anchors'

/** A face anchor (image px) as the ellipse the shader keeps whole: centre and radii in CSS px of the couple's box. */
function faceEllipse(f: Box, box: CBox): [number, number, number, number] {
  const w = f.x1 - f.x0
  const h = f.y1 - f.y0
  return [box.left + ((f.x0 + f.x1) / 2) * box.s, box.top + ((f.y0 + f.y1) / 2 + 0.02 * h) * box.s, 0.66 * w * box.s, 0.8 * h * box.s]
}

export interface Ctl {
  root?: HTMLElement | null
  /** A layer that moves with the page but sits above the letterbox bands (intro credits). */
  over?: HTMLElement | null
  couple?: HTMLElement | null
  coupleImg?: HTMLImageElement | null
  coupleBox?: CBox | null
  hold?: (l: number) => void
  arrive?: () => gsap.core.Animation | null | void
  /** The language switch's answer (the poster re-pops); pages without it re-run their arrival. */
  repop?: () => gsap.core.Animation | null | void
  settle?: () => void
  /** Height of the intro credits band this page needs. */
  bandH?: number
  /** While this page is printed in: the reveal line's y at the screen's left edge (its lowest point); null at the end. */
  reveal?: (y: number | null) => void
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const easeIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)

/** A line of text, a button or a text sticker of a page being printed in: shown whole or not at all. */
interface Unit {
  el: HTMLElement
  top: number
  x0: number
  x1: number
  on: boolean
}
/** The outermost text blocks, buttons and stickers of a page, and its posters (a poster lands whole, like a stamp,
 *  once the dye has cleared above its ink top; landing letter by letter read the word backwards, since the front
 *  rises to the right first). Photos and discs are not units: they are revealed under the zig-zag edge like the
 *  field. Measured once when the print starts; the page does not move while it is printed in. */
function textUnits(root: HTMLElement): Unit[] {
  const all = Array.from(root.querySelectorAll<HTMLElement>('p, li, h3, a, button, .stk, [data-unit]')).filter(
    (el) => !el.closest('[data-arrive], .sr-only, .poster') && el.getClientRects().length > 0,
  )
  const blocks = all
    .filter((el) => !all.some((o) => o !== el && o.contains(el)))
    .map((el) => {
      const r = el.getBoundingClientRect()
      // matras (ि, ે, ँ) rise above a tight line box: the unit waits until the dye has cleared above them too (finish
      // pass: the top of a Hindi line's first ि was cut by the dye for a few frames and read as a danda)
      const fs = parseFloat(getComputedStyle(el).fontSize) || 16
      return { el, top: r.top - 0.3 * fs, x0: r.left, x1: r.right, on: true }
    })
  const posters = Array.from(root.querySelectorAll<HTMLElement>('.poster'))
    .filter((el) => !el.closest('[data-arrive]'))
    .map((el) => {
      const r = el.getBoundingClientRect()
      return { el, top: r.top + parseFloat(el.dataset.inkDy ?? '0'), x0: Math.max(0, r.left), x1: r.right, on: true }
    })
  return blocks.concat(posters)
}

/** shown: the chapter on screen; bar: the chapter whose colours and name the top bar wears (it changes as the print
 *  front passes the bar, not at the end of the print); passed: toran triangles; recap/flow: past the pinned story. */
export interface UiState {
  shown: number
  bar: number
  passed: number
  recap: boolean
  flow: boolean
}
type Listener = (s: UiState) => void

export class Engine {
  ctl: Partial<Record<ChId, Ctl>> = {}
  W = 426
  H = 815
  pos = 0
  private lastPos = -1
  private visible = new Set<ChId>()
  private hiddenCouple: HTMLElement | null = null
  stage: Stage | null = null
  tier: Tier = 2
  domMode = true
  sticker = true
  lang: Lang = 'gu'
  field: HTMLElement | null = null
  slab: HTMLElement | null = null
  bandTop: HTMLElement | null = null
  bandBottom: HTMLElement | null = null
  chips: HTMLElement[] = []
  chipsRow: HTMLElement | null = null
  pin: HTMLElement | null = null
  private proxy = { pos: 0 }
  private target = 0
  private raf = 0
  private lastT = 0
  private shown = -1
  private bar = -1
  private passed = -1
  private recap = false
  private flow = false
  /** The chapter printed in behind the front (its page is clipped to the reveal line), if any. */
  private revealed: ChId | null = null
  private listeners = new Set<Listener>()
  private arrivals = new Map<ChId, gsap.core.Animation>()
  private curtain = false
  private chipState: string[] = []
  private noteTimer = 0
  private pendingTier: Tier | null = null
  /** CSS px per svh unit (1% of the small viewport height). */
  svh = 8.15
  active = false
  onScrollStart?: () => void
  private scrolled = false
  /** Scene stepping (?mode=rest|swipe|story, stage 3): the compact layout. Pinned scene k rests at story position
   *  pos[k] and sits exactly one screen (100 svh) after the one before it; the move to scene k+1 runs from leave[k]
   *  (the hold is frozen at its rest state and skipped) to pos[k+1]. Null in free mode (today's layout). */
  compact: { pos: number[]; leave: number[] } | null = null
  /** Scroll px (from the pin's top) of each pinned scene in the compact layout. */
  private ys: number[] = []
  /** Screens of scroll between two scenes in the compact layout (rest mode: 1.4, see scenes.ts SPACING). */
  spacing = 1
  /** The position follows the scroll exactly (no scrub smoothing): the scene controller's own clock is the tempo. */
  exact = false
  /** Swipe and story (stage 3): per move, true where D's own beats carry the easing (prints, pans, the title card).
   *  The controller eases every step with a cubic in-out; on top of D's own eases that squeezed a print's visible pass
   *  into the middle 40% of the step. Undoing the controller's curve there makes the print a steady pull of the
   *  squeegee at the step's tempo (its start and end are off screen), and the pans single-eased. */
  tempo: boolean[] | null = null

  // ---- setup -------------------------------------------------------------------------------------------------------
  register(id: ChId, c: Ctl) {
    this.ctl[id] = c
    // a chapter that mounts late (progressive mounting) is shown and textured on the next frame
    this.visible.delete(id)
    if (this.active) {
      this.prepareTextures()
      this.render(this.proxy.pos, true)
    }
  }

  subscribe(f: Listener) {
    this.listeners.add(f)
    return () => this.listeners.delete(f)
  }

  start(pin: HTMLElement) {
    this.pin = pin
    this.active = true
    this.layoutScenes()
    this.target = this.posFromScroll()
    this.proxy.pos = this.target
    window.addEventListener('scroll', this.onScroll, { passive: true })
    // a replay starts again from the top: the recap state and the arrivals are re-read from the scroll position
    if (this.recap || this.flow) {
      this.recap = false
      this.flow = false
      this.emit()
    }
    this.lastPos = -1
    this.render(this.proxy.pos, true)
  }

  stop() {
    this.active = false
    window.removeEventListener('scroll', this.onScroll)
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.stage?.hide()
  }

  private posFromScroll() {
    const top = this.pin?.offsetTop ?? 0
    if (!this.compact || !this.ys.length) return Math.max(0, Math.min(STORY_LEN, (window.scrollY - top) / this.svh))
    // compact layout: a scene exactly at its y rests at pos[k]; between two scenes the move runs leave[k] -> pos[k+1]
    const { pos, leave } = this.compact
    const ys = this.ys
    const n = ys.length
    const y = window.scrollY - top
    if (y <= ys[0] + 0.5) return pos[0]
    if (y >= ys[n - 1] - 0.5) return pos[n - 1]
    let k = 0
    while (k < n - 2 && y >= ys[k + 1] - 0.5) k++
    if (Math.abs(y - ys[k]) <= 0.5) return pos[k]
    let f = Math.max(0, Math.min(1, (y - ys[k]) / (ys[k + 1] - ys[k])))
    if (this.tempo?.[k]) f = f < 0.5 ? Math.cbrt(f / 4) : 1 - Math.cbrt(2 * (1 - f)) / 2
    return leave[k] + (pos[k + 1] - leave[k]) * f
  }

  /** The compact layout's scene positions in scroll px (whole pixels, so snapping and stepping land exactly). */
  layoutScenes() {
    if (!this.compact) return
    const hs = 100 * this.svh * this.spacing
    this.ys = this.compact.pos.map((_, k) => Math.round(k * hs))
  }

  /** Scroll px (document) of the pinned scenes; free mode: the chapter rests of today's layout. */
  sceneYs(): number[] {
    const top = this.pin?.offsetTop ?? 0
    return this.ys.map((y) => top + y)
  }

  /** The document scroll position of a story position (inverse of posFromScroll). */
  scrollOf(p: number): number {
    const top = this.pin?.offsetTop ?? 0
    if (!this.compact || !this.ys.length) return top + p * this.svh
    const { pos, leave } = this.compact
    const ys = this.ys
    for (let k = 0; k < pos.length; k++) if (Math.abs(p - pos[k]) < 0.01) return top + ys[k]
    for (let k = 0; k < pos.length - 1; k++)
      if (p >= leave[k] && p <= pos[k + 1]) return top + ys[k] + ((ys[k + 1] - ys[k]) * (p - leave[k])) / Math.max(0.001, pos[k + 1] - leave[k])
    for (let k = 0; k < pos.length; k++) if (p > pos[k] && p < leave[k]) return top + ys[k]
    return top + (p >= pos[pos.length - 1] ? ys[ys.length - 1] : 0)
  }

  /** Where the pinned story ends (the recap sheet starts rising over the closing). */
  storyEndY(): number {
    const top = this.pin?.offsetTop ?? 0
    return this.compact && this.ys.length ? top + this.ys[this.ys.length - 1] : top + STORY_LEN * this.svh
  }

  /** The scrub: pos follows the scroll with a 0.1 s time constant (about 0.5 s to catch up), then the loop stops. */
  private tick = (now: number) => {
    const dt = this.lastT ? Math.min(0.1, (now - this.lastT) / 1000) : 1 / 60
    this.lastT = now
    const d = this.target - this.proxy.pos
    if (Math.abs(d) < 0.02) {
      this.proxy.pos = this.target
      this.raf = 0
      this.lastT = 0
    } else {
      this.proxy.pos += d * (1 - Math.exp(-dt / 0.1))
      this.raf = requestAnimationFrame(this.tick)
    }
    this.render(this.proxy.pos)
  }

  private onScroll = () => {
    if (!this.active) return
    if (!this.scrolled && window.scrollY > 4) {
      this.scrolled = true
      this.onScrollStart?.()
    }
    this.target = this.posFromScroll()
    if (this.exact) {
      // the scene controller scrolls the page on its own clock (or the browser glides to a snap): follow it exactly, or
      // the scrub's lag would stretch every move and double its tempo
      if (this.raf) cancelAnimationFrame(this.raf)
      this.raf = 0
      this.lastT = 0
      this.proxy.pos = this.target
      this.render(this.proxy.pos)
    } else if (!this.raf && this.target !== this.proxy.pos) this.raf = requestAnimationFrame(this.tick)
    // past the story the recap sheet rises over the pinned closing: the bar takes the recap's name once the sheet covers
    // half the screen, and its solid strip once the sheet's edge reaches it
    const pinEnd = this.storyEndY()
    const recap = window.scrollY > pinEnd + innerHeight * 0.5
    const flow = window.scrollY > pinEnd + innerHeight - 76
    if (recap !== this.recap || flow !== this.flow) {
      this.recap = recap
      this.flow = flow
      this.emit()
    }
  }

  resize(W: number, H: number, svh: number) {
    this.W = W
    this.H = H
    this.svh = svh
    this.layoutScenes()
    this.stage?.resize(W, Math.max(H, window.innerHeight), this.stage.dpr)
    this.chipCentres = []
    this.remeasureUnits()
    if (this.active) {
      this.target = this.posFromScroll()
      this.proxy.pos = this.target
      this.render(this.proxy.pos, true)
    }
  }

  attachStage(stage: Stage | null, tier: Tier) {
    this.stage = stage
    this.tier = tier
    this.domMode = !stage
    this.prepareTextures()
    this.render(this.proxy.pos, true)
  }

  /** Instant jump (QA, the curtain): no scrub smoothing. */
  jumpTo(pos: number) {
    window.scrollTo({ top: this.scrollOf(pos), behavior: 'instant' as ScrollBehavior })
    this.syncNow()
  }

  /** Sets pos to the current scroll position at once (no scrub). */
  syncNow() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.lastT = 0
    this.target = this.posFromScroll()
    this.proxy.pos = this.target
    this.onScroll()
    this.render(this.proxy.pos, true)
  }

  /** The jump curtain: the target's dye closes in (220 ms), the page jumps under full cover, then it opens (230 ms). */
  async curtainTo(pos: number, pal: PalKey) {
    return this.curtainRun(pal, () => this.jumpTo(pos))
  }

  /** The curtain around any jump (the scene controller's multi-scene jumps pass their own). */
  async curtainRun(pal: PalKey, jump: () => void) {
    const st = this.stage
    if (!st || !st.ok || this.curtain || !this.useStage) {
      jump()
      this.syncNow()
      return
    }
    this.curtain = true
    const field = PAL[pal].field
    const base: PrintParams = { p: 0, mode: 1, pitch: this.pitch(), oldField: field, newField: field, sticker: this.sticker }
    const o = { p: 0 }
    await new Promise<void>((res) => gsap.to(o, { p: 1, duration: 0.22, ease: 'power2.in', onUpdate: () => st.draw({ ...base, p: o.p }), onComplete: () => res() }))
    jump()
    this.syncNow()
    st.draw({ ...base, p: 1 })
    await new Promise<void>((res) => gsap.to(o, { p: 0, duration: 0.23, ease: 'power2.out', onUpdate: () => st.draw({ ...base, p: o.p }), onComplete: () => res() }))
    this.curtain = false
    st.hide()
    this.render(this.proxy.pos, true)
  }

  pitch(ch?: Chapter) {
    return ch?.pitch ?? Math.min(14, Math.max(10, this.W / 35.5))
  }

  // ---- render --------------------------------------------------------------------------------------------------------
  private index(pos: number) {
    for (let i = CHAPTERS.length - 1; i >= 0; i--) if (pos >= CHAPTERS[i].start) return i
    return 0
  }

  private get useStage() {
    return !this.domMode && !!this.stage?.ok
  }

  render(pos: number, force = false) {
    if (!force && pos === this.lastPos) return
    // scroll positions are whole pixels: a rest reached by snapping is the rest
    for (const c of CHAPTERS) if (Math.abs(pos - c.rest) < 0.06) pos = c.rest
    const W = this.W
    const H = this.H
    const k = this.index(pos)
    const ch = CHAPTERS[k]
    const prev = CHAPTERS[k - 1]
    const l = pos - ch.start
    const inP = ch.inLen ? clamp01(l / ch.inLen) : 1
    const vis = new Map<ChId, [number, number]>()
    let shown = k
    let print: { from: Chapter; to: Chapter; p: number } | null = null

    switch (ch.enter) {
      case 'none':
        vis.set(ch.id, [0, 0])
        break
      case 'printOut':
      case 'printIn':
      case 'print':
        if (inP >= 1) vis.set(ch.id, [0, 0])
        else {
          if (inP > 0) print = { from: prev, to: ch, p: inP }
          const swap = !this.useStage && inP >= 0.5
          vis.set(swap ? ch.id : prev.id, [0, 0])
          shown = swap ? k : k - 1
          // the stage prints the new page in behind its front: lay it out now, clipped to the reveal line
          if (inP > 0 && this.useStage && !this.curtain) vis.set(ch.id, [0, 0])
        }
        break
      case 'title': {
        if (l < 30) vis.set('mangal', [0, -easeIO(l / 30) * H])
        vis.set(ch.id, [0, 0])
        if (l < 15) shown = k - 1
        break
      }
      case 'panX': {
        const e = easeIO(inP)
        if (inP < 1) vis.set(prev.id, [-e * W, 0])
        vis.set(ch.id, [(1 - e) * W, 0])
        break
      }
      case 'panBack': {
        const e = easeIO(inP)
        if (inP < 1) vis.set(prev.id, [e * W, 0])
        vis.set(ch.id, [-(1 - e) * W, 0])
        if (inP < 0.5) shown = k - 1
        break
      }
      case 'pushY': {
        if (inP < 1) vis.set(prev.id, [0, -inP * H])
        vis.set(ch.id, [0, (1 - inP) * H])
        if (inP < 0.5) shown = k - 1
        break
      }
    }

    // pages: visibility and transforms
    for (const id of this.visible) {
      if (!vis.has(id)) {
        const c = this.ctl[id]
        if (c?.root) {
          c.root.style.visibility = 'hidden'
          c.root.inert = true
        }
        if (c?.over) c.over.style.visibility = 'hidden'
      }
    }
    for (const [id, [x, y]] of vis) {
      const c = this.ctl[id]
      if (!c?.root) continue
      if (!this.visible.has(id)) {
        c.root.style.visibility = 'visible'
        c.root.inert = false
        if (c.over) c.over.style.visibility = 'visible'
      }
      const tr = x || y ? `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)` : ''
      if (c.root.style.transform !== tr) c.root.style.transform = tr
      // compact layout: the hold beats (drifts, push-ins) stay at their rest state, so the skipped hold is seamless
      const lc = this.compact ? (id === ch.id ? Math.min(l, ch.inLen) : byId(id).inLen) : id === ch.id ? l : byId(id).len
      c.hold?.(lc)
    }
    this.visible = new Set(vis.keys())

    // letterbox bands (intros)
    this.bands(ch, l, inP, vis)

    // the print, and the new page printed in behind its front
    const ride = this.rideFrame(print)
    const revL = this.revealFrame(print, ride)
    this.printFrame(print, vis, revL, ride)

    // chips
    this.chipsFrame(print, shown, vis)

    // the top bar takes the new chapter's colours and name as the front passes it
    let bar = shown
    if (print && this.useStage && this.stage && !this.curtain && this.stage.tAt(print.p, this.W / 2, 34, this.pitch(print.to)) >= 0.5) bar = k

    // field colour follows the shown page
    if (this.field) {
      const f = PAL[CHAPTERS[shown].pal].field
      if (this.field.dataset.f !== f) {
        this.field.dataset.f = f
        this.field.style.backgroundColor = f
      }
    }

    // arrivals (time-based beats at each rest)
    if (this.lastPos >= 0) {
      for (const c of CHAPTERS) {
        if (!c.inLen) continue
        if (this.lastPos < c.rest && pos >= c.rest && c.i === k) this.arrive(c)
        else if (pos < c.rest && this.lastPos >= c.rest) this.settle(c.id)
      }
    }

    const passed = CHAPTERS.filter((c) => pos >= c.rest - 0.01).length
    if (shown !== this.shown || passed !== this.passed || bar !== this.bar) {
      const changed = shown !== this.shown
      this.shown = shown
      this.bar = bar
      this.passed = passed
      if (changed) this.onShownChange()
      this.emit()
    }
    this.lastPos = pos
  }

  private emit() {
    const s: UiState = { shown: this.shown, bar: this.bar < 0 ? this.shown : this.bar, passed: this.passed, recap: this.recap, flow: this.flow }
    this.listeners.forEach((f) => f(s))
  }

  /** The new page under the canvas, clipped to the reveal line: it is printed in behind the front, so every frame of a
   *  print is a whole page. Large shapes (the chandlo, photos) appear under the zig-zag edge as the dye finishes over
   *  them; text, buttons and text stickers appear a whole line at a time and posters a whole word at a time (QA: the
   *  reveal line used to slice through lines and letters and leave stray glyph fragments). The couple is printed by
   *  the canvas, and the arrival stickers ([data-arrive]) wait for the rest. Returns the reveal line, or undefined. */
  private revealFrame(print: { from: Chapter; to: Chapter; p: number } | null, ride: Ride | null): number | undefined {
    const st = this.stage
    const want = print && this.useStage && st && !this.curtain ? print.to.id : null
    if (this.revealed && this.revealed !== want) {
      this.ctl[this.revealed]?.reveal?.(null)
      const r = this.ctl[this.revealed]?.root
      if (r) {
        r.classList.remove('printing')
        r.style.clipPath = ''
        r.style.removeProperty('--reveal-bg')
      }
      for (const u of this.units) if (!u.on) u.el.style.visibility = ''
      this.units = []
      this.revealed = null
    }
    if (!want || !print || !st) return undefined
    const root = this.ctl[want]?.root
    if (!root) return undefined
    const pitch = this.pitch(print.to)
    const [y0, y1] = st.revealY(print.p, pitch)
    if (this.revealed !== want) {
      root.classList.add('printing')
      root.style.setProperty('--reveal-bg', PAL[print.to.pal].field)
      this.revealed = want
      this.units = textUnits(root)
    }
    const big = st.H + 200
    root.style.clipPath = `polygon(0px ${y0.toFixed(1)}px, ${st.W}px ${y1.toFixed(1)}px, ${st.W}px ${big}px, 0px ${big}px)`
    this.ctl[want]?.reveal?.(y0)
    // a unit shows once every canvas cell over it is clear. The shader clears a cell whose centre is 0.8 lattice steps
    // under the line, so a cell's top reaches 0.09 steps under it; 0.25 steps and 2 px is enough. It is measured at the
    // unit's left end: the line rises to the right, so the left end is its lowest point over the unit.
    const m = 0.25 * pitch + 2
    // (wow pass) a sticker riding in passes over the lines under its place (the closing's blessing and buttons): they
    // wait until its feet have cleared them, so the sticker's silhouette never slices a line or a button
    const box = ride?.side === 2 ? this.ctl[want]?.coupleBox : null
    for (const u of this.units) {
      const under = !!box && !!ride && u.top >= box.figB - 2 && u.x1 > box.figL && u.x0 < box.figR && box.figB + ride.dy + 8 > u.top
      const on = !under && u.top >= y0 + (y1 - y0) * (u.x0 / st.W) + m
      if (on !== u.on) {
        u.on = on
        u.el.style.visibility = on ? '' : 'hidden'
      }
    }
    return st.revealLine(print.p, pitch)
  }
  private units: Unit[] = []

  private onShownChange() {
    const k = this.shown
    const ids = [k - 1, k, k + 1, k + 2].filter((i) => i >= 0 && i < CHAPTERS.length).map((i) => CHAPTERS[i].id)
    setNear(ids)
    this.prepareTextures()
    // the governor's step applies only here, at a chapter change
    if (this.pendingTier !== null && this.stage) {
      this.tier = this.pendingTier
      this.pendingTier = null
      if (this.tier === 0) {
        this.stage.hide()
        this.domMode = true
      } else this.stage.resize(this.W, Math.max(this.H, innerHeight), tierDpr(this.tier))
    }
  }

  private side(c: Chapter, pal: PalKey): Side | null {
    const box = this.ctl[c.id]?.coupleBox
    if (!c.couple || !box) return null
    const p = PAL[pal]
    return {
      key: `${c.couple}:${c.pose}`,
      box: { left: box.left, top: box.top, w: box.w, h: box.h },
      ctr: p.counter,
      deep: p.deep,
      faces: [faceEllipse(ANCHORS.faceBride, box), faceEllipse(ANCHORS.faceGroom, box)],
    }
  }

  /** The riding sticker of a print with only one couple (see rideOut and rideIn), or null. */
  private rideFrame(print: { from: Chapter; to: Chapter; p: number } | null): Ride | null {
    if (!print || !this.useStage || !this.stage || this.curtain) return null
    const { from, to, p } = print
    const a = this.side(from, from.pal)
    const b = this.side(to, to.pal)
    if (a && !b && this.stage.has(a.key)) return this.rideOut(from, to, p)
    if (b && !a && this.stage.has(b.key)) return this.rideIn(to, p)
    return null
  }

  private printFrame(print: { from: Chapter; to: Chapter; p: number } | null, vis: Map<ChId, [number, number]>, revL: number | undefined, ride: Ride | null) {
    // the DOM couple of the page being printed over is hidden while the canvas reproduces it
    let hide: HTMLElement | null = null
    if (print && this.useStage && this.stage && !this.curtain) {
      const { from, to, p } = print
      const a = this.side(from, from.pal)
      const b = this.side(to, to.pal)
      const aReady = a && this.stage.has(a.key)
      const bReady = b && this.stage.has(b.key)
      this.stage.draw({
        p,
        mode: 0,
        pitch: this.pitch(to),
        oldField: PAL[from.pal].field,
        newField: PAL[to.pal].field,
        a: aReady ? a : null,
        b: bReady ? b : null,
        sticker: this.sticker,
        revL,
        // the wet dye: deep on a same-colour print (mor on mor), lighter where the field changes colour anyway
        wet: PAL[from.pal].field === PAL[to.pal].field ? 0.5 : 0.28,
        wetCol: PAL[to.pal].deep,
        ride,
      })
      if (aReady) hide = this.ctl[from.id]?.couple ?? null
      this.slabFrame(null)
      this.govern()
    } else if (!this.curtain) {
      this.stage?.hide()
      this.slabFrame(print && !this.useStage ? print : null)
    }
    if (hide !== this.hiddenCouple) {
      if (this.hiddenCouple) this.hiddenCouple.style.visibility = ''
      if (hide) hide.style.visibility = 'hidden'
      this.hiddenCouple = hide
    }
    void vis
  }

  /** A print with no new couple (wow pass): the couple's sticker is lifted off the page as the dye comes and carried
   *  away over the top edge ahead of it, whole (it used to be tied into knots around two whole faces, which then
   *  floated alone on the dot field). It lifts while the dye's leading line (t = 0.3, where the dye starts to close in)
   *  is within 14% H of its feet (scale, a tilt to the side the front leads with, a deeper print), then rides on ahead
   *  of the line, a little faster than it, so it never touches the dye. A pure function of p, like the print. */
  private rideOut(from: Chapter, to: Chapter, p: number): Ride | null {
    const box = this.ctl[from.id]?.coupleBox
    const st = this.stage
    if (!box || !st) return null
    const H = st.H
    const lead = H * (st.front(p, this.pitch(to)) - 0.7 * BAND) - TILT * (box.figR - st.W / 2)
    const gap = lead - (box.figB + 30)
    const l = clamp01(1 - gap / (0.14 * H))
    const e = l * l * (3 - 2 * l)
    const push = Math.max(0, -gap)
    const fly = push / H
    return {
      side: 1, cx: (box.figL + box.figR) / 2, cy: (box.figT + box.figB) / 2,
      rot: -(0.045 * e + 0.1 * fly), scale: 1 + 0.045 * e,
      dx: 0.12 * push, dy: -1.2 * push, px: 6 + 7 * e, py: 6 + 12 * e,
    }
  }

  /** A print with no old couple (wow pass): the new sticker rides in from below, just behind the reveal line (so it is
   *  always on its own, printed page), and is pressed into its place, where the DOM couple takes over at the rest. It
   *  used to be untied from knots bottom-up, so for a while it was a headless body, then two whole faces on dots. */
  private rideIn(to: Chapter, p: number): Ride | null {
    const box = this.ctl[to.id]?.coupleBox
    const st = this.stage
    if (!box || !st) return null
    const [yl, yr] = st.revealY(p, this.pitch(to))
    // the line is lowest at the figure's left edge: the whole figure stays under it
    const line = yl + (yr - yl) * (box.figL / st.W)
    const push = Math.max(0, line + 26 - box.figT)
    const k = clamp01(push / (0.16 * st.H))
    const e = k * k * (3 - 2 * k)
    return {
      side: 2, cx: (box.figL + box.figR) / 2, cy: (box.figT + box.figB) / 2,
      rot: 0.035 * e, scale: 1 + 0.035 * e, dx: 0, dy: push, px: 6 + 6 * e, py: 6 + 10 * e,
    }
  }

  /** DOM mode: a scalloped dye slab rises with the scroll; the chapter swaps under it at p = 0.5. */
  private slabFrame(print: { from: Chapter; to: Chapter; p: number } | null) {
    const s = this.slab
    if (!s) return
    if (!print) {
      if (s.style.visibility !== 'hidden') s.style.visibility = 'hidden'
      return
    }
    const H = this.H + 24
    const y = print.p < 0.5 ? H * (1 - print.p * 2) : -H * (print.p - 0.5) * 2
    s.style.visibility = 'visible'
    s.style.backgroundColor = PAL[print.to.pal].field
    s.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`
  }

  private govern() {
    const st = this.stage
    if (!st || this.tier === 0) return
    const avg = st.avgInterval()
    if (avg > 22) {
      this.pendingTier = (this.tier - 1) as Tier
      st.intervals.length = 0
    }
  }

  private bands(ch: Chapter, l: number, inP: number, vis: Map<ChId, [number, number]>) {
    const top = this.bandTop
    const bot = this.bandBottom
    if (!top || !bot) return
    const gH = this.ctl.groom?.bandH ?? 96
    const bH = this.ctl.bride?.bandH ?? 120
    const maxH = Math.max(gH, bH)
    let close = 0
    let h = gH
    if (ch.id === 'groom') {
      // the letterbox closes as the title card rises (finish pass: it used to close over 50-90, so the title card stood
      // alone on an open teal screen); the title is then a framed film title, not a lone word
      close = l >= 30 ? 1 : easeIO(l / 30)
      h = gH
    } else if (ch.id === 'bride') {
      close = 1
      h = gH + (bH - gH) * easeIO(inP)
    } else if (ch.id === 'countdown' && inP < 1) {
      close = 1 - easeIO(inP)
      h = bH
    }
    const show = close > 0
    top.style.visibility = bot.style.visibility = show ? 'visible' : 'hidden'
    if (show) {
      top.style.transform = `translate3d(0,${(-(1 - close) * 72).toFixed(1)}px,0)`
      const by = maxH - h + (1 - close) * (h + 8)
      bot.style.transform = `translate3d(0,${by.toFixed(1)}px,0)`
    }
    // the credits ride with the band (y) and with their page (x)
    for (const id of ['groom', 'bride'] as const) {
      const c = this.ctl[id]
      if (!c?.over) continue
      const v = vis.get(id)
      if (!v) continue
      const ownH = c.bandH ?? h
      const y = (1 - close) * (ownH + 8)
      c.over.style.transform = `translate3d(${v[0].toFixed(2)}px,${y.toFixed(1)}px,0)`
      // the credits show only in a closed band (finish pass: riding in with it, their lines were cut by the screen's
      // bottom edge for the whole close)
      const cv = close >= 0.999 && (ch.id !== 'groom' || id !== 'groom' || l >= 80) ? 'visible' : 'hidden'
      if (c.over.style.visibility !== cv) c.over.style.visibility = cv
    }
  }

  private chipsFrame(print: { from: Chapter; to: Chapter; p: number } | null, shown: number, vis: Map<ChId, [number, number]>) {
    const row = this.chipsRow
    if (!row) return
    const cur = CHAPTERS[shown]
    // the row slides with the countdown page during the pan
    const cd = vis.get('countdown')
    const x = cd && cur.id === 'countdown' ? cd[0] : 0
    const tr = x ? `translate3d(${x.toFixed(2)}px,0,0)` : ''
    if (row.style.transform !== tr) row.style.transform = tr
    if (print && !this.chipCentres.length) this.measureChips()
    this.chips.forEach((el, i) => {
      let c: Chapter = cur
      if (print && this.useStage && this.stage) {
        const [cx, cy] = this.chipCentres[i] ?? [80, this.H - 38]
        c = this.stage.tAt(print.p, cx, cy, this.pitch(print.to)) >= 0.46 ? print.to : print.from
      } else if (print) {
        // DOM mode: the chip flips when the slab's scalloped top edge passes its centre
        const cy = this.chipCentres[i]?.[1] ?? this.H - 38
        const slabTop = print.p < 0.5 ? (this.H + 24) * (1 - print.p * 2) - 12 : -Infinity
        c = cy > slabTop ? print.to : print.from
      }
      const key = c.chips ? `${c.chips}|${c.pal}|${this.lang}` : ''
      if (this.chipState[i] === key) return
      this.chipState[i] = key
      if (!c.chips) {
        el.style.visibility = 'hidden'
        return
      }
      const p = PAL[c.pal]
      el.style.visibility = 'visible'
      el.style.setProperty('--chip-bg', p.chipBg)
      el.style.setProperty('--chip-ink', p.chipInk)
      el.style.setProperty('--chip-print', p.chipPrint)
      el.dataset.ev = c.chips
      const ev = T(this.lang).events.find((e) => e.id === c.chips)!
      const ui = UI[this.lang]
      el.setAttribute('aria-label', el.dataset.kind === 'map' ? ui.mapLabel(ev.title) : ui.calLabel(ev.title))
    })
  }

  private chipCentres: [number, number][] = []
  /** Chip centres relative to the screen at rest (read once; they only move with the countdown pan). */
  measureChips() {
    const row = this.chipsRow
    if (!row) return
    const rr = row.getBoundingClientRect()
    const tx = new DOMMatrixReadOnly(getComputedStyle(row).transform === 'none' ? undefined : getComputedStyle(row).transform).m41
    this.chipCentres = this.chips.map((el) => {
      const r = el.getBoundingClientRect()
      return [r.left - tx + r.width / 2, r.top + r.height / 2] as [number, number]
    })
    void rr
  }

  refreshChips() {
    this.chipState = []
    this.chipCentres = []
    this.remeasureUnits()
    this.render(this.proxy.pos, true)
  }

  /** A page printed in at a language switch or resize: its lines moved, so they are measured again. */
  private remeasureUnits() {
    const root = this.revealed ? this.ctl[this.revealed]?.root : null
    if (!root) return
    for (const u of this.units) if (!u.on) u.el.style.visibility = ''
    this.units = textUnits(root)
  }

  // ---- arrivals ------------------------------------------------------------------------------------------------------
  private arrive(c: Chapter) {
    const ctl = this.ctl[c.id]
    this.arrivals.get(c.id)?.progress(1).kill()
    const a = ctl?.arrive?.()
    if (a) this.arrivals.set(c.id, a)
    // printed pages (and the groom, whose name stamps in with the scroll) land their posters a little off register
    // and slide the second plate home: the print run's first sheets (popped posters skip it)
    if (ctl?.root && (c.enter === 'print' || c.enter === 'printIn' || c.enter === 'printOut' || c.id === 'groom')) {
      ctl.root.querySelectorAll('.poster').forEach((el, i) => misreg(el, 0.04 + i * 0.09))
    }
    if (c.note) {
      clearTimeout(this.noteTimer)
      this.noteTimer = window.setTimeout(() => {
        if (CHAPTERS[this.index(this.proxy.pos)].id === c.id) playNotes(c.note!, c.id === 'lagna' ? 0.12 : 0.08)
      }, 250)
    }
  }

  private settle(id: ChId) {
    const a = this.arrivals.get(id)
    if (a) {
      a.progress(1).kill()
      this.arrivals.delete(id)
    }
    this.ctl[id]?.settle?.()
  }

  /** Re-pops the current chapter's poster (language change). */
  repop() {
    const c = CHAPTERS[this.shown] ?? CHAPTERS[0]
    const ctl = this.ctl[c.id]
    this.arrivals.get(c.id)?.progress(1).kill()
    const a = (ctl?.repop ?? ctl?.arrive)?.()
    if (a) this.arrivals.set(c.id, a)
  }

  // ---- textures --------------------------------------------------------------------------------------------------------
  private prepareTextures() {
    const st = this.stage
    if (!st || !st.ok || this.domMode) return
    const k = Math.max(0, this.shown)
    const need: { c: Chapter }[] = []
    // resident: the couples of the print into this chapter and of the next one (at most four textures)
    for (const i of [k, k + 1]) {
      const to = CHAPTERS[i]
      const from = CHAPTERS[i - 1]
      if (!to || !from) continue
      if (to.enter === 'print' || to.enter === 'printOut' || to.enter === 'printIn') {
        if (from.couple) need.push({ c: from })
        if (to.couple) need.push({ c: to })
      }
    }
    const keys = new Set(need.map(({ c }) => `${c.couple}:${c.pose}`))
    st.keep(keys)
    for (const { c } of need) {
      const key = `${c.couple}:${c.pose}`
      if (st.has(key)) continue
      const ctl = this.ctl[c.id]
      const img = ctl?.coupleImg
      const box = ctl?.coupleBox
      if (!img || !box) continue
      idle(() => {
        void st.prepare(key, img, box.h, this.keylineFor()).then((ok) => {
          if (ok) this.render(this.proxy.pos, true)
        })
      }, 400)
    }
  }

  keyline = 3.5
  private keylineFor() {
    return this.sticker ? this.keyline : 0
  }

  isVisible(id: ChId) {
    return this.active && this.visible.has(id)
  }

  get shownIndex() {
    return this.shown
  }
  get position() {
    return this.proxy.pos
  }
}

export const engine = new Engine()
;(window as unknown as { __dEngine: Engine }).__dEngine = engine
