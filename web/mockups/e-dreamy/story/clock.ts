// The one clock (spec 13). A passive native scroll listener reports the position; one requestAnimationFrame follows
// it with a soft scrub (the slow, floaty follow of ScrollTrigger's scrub 0.8), runs stateAt(P), toggles the text
// frames at thresholds, writes the title masks and a few transforms, and asks the stage to draw only if something
// changed. When the scroll has settled and no timed pulse is running, the loop stops: zero frames at rest.
// (GSAP ScrollTrigger is not used: its _rafBugFix keeps an empty requestAnimationFrame loop alive forever, which
// would keep the phone awake at rest.) React never renders on scroll.
import { bell, chime, tick } from '../lib/sound'
import { buildPoints } from '../stage/points'
import type { Stage } from '../stage/Stage'
import { idle, isDecoded, release, take, want, type FigKey } from '../stage/textures'
import { Governor, TIER, type Tier } from '../stage/tiers'
import { CH, FRAMES, RESTS, TRACK, VEIL_MASKS, ceremonyAt, chapterAt, g, type ChId, type FrameSpec } from './beats'
import { solve, type Geo } from './layout'
import { jumpFrame, maskEdges, sine, stateAt, type StoryState } from './state'

interface FrameRec extends FrameSpec {
  el: HTMLElement
  isOn: boolean
  mask: '' | 'in' | 'out'
  s0: number
  rect: { l: number; t: number; w: number; h: number }
  /** the visible text's own box (for the intro names) */
  text: { l: number; w: number }
}

type Listener = (id: string, on: boolean) => void

const TAU = 0.2

export class Clock {
  geo: Geo | null = null
  stage: Stage | null = null
  P = 0
  target = 0
  private raf = 0
  private last = 0
  private frames = new Map<string, FrameRec>()
  private listeners = new Set<Listener>()
  private chapterListeners = new Set<(c: ChId) => void>()
  private chapter: ChId = 'cover'
  private st: StoryState | null = null
  private header: HTMLElement | null = null
  private lastInk = ''
  private lastCer = ''
  private firstLightEl: HTMLElement | null = null
  private raysEl: HTMLElement | null = null
  private mangalEl: HTMLElement | null = null
  private lastMg = ''
  private deckEl: HTMLElement | null = null
  private footer: HTMLElement | null = null
  private topFade: HTMLElement | null = null
  private footerDocTop = Infinity
  /** Stage 3 (rest model's even layout): how far the final block sits below its story position, in px */
  footerShift = 0
  private exposure = 0
  private pulseT0 = -1
  private veilP = new Map<string, number>()
  private lagnaBell = false
  private prevP = 0
  private gov: Governor
  tier: Tier
  private lastTick = 0
  private running = false
  private touching = false
  private lru: FigKey[] = []
  private jumpT0 = -1
  private jumpFrom: StoryState | null = null
  /** reduced motion: jumps are instant, with no pass, and there is no tilt */
  reduced = false
  // gentle depth tilt (spec 6.3): degrees, target (t) and sprung value
  private tilt = { x: 0, y: 0, tx: 0, ty: 0, base: null as null | { b: number; g: number } }
  qa = false
  /** Stage 3: 'exact' in the swipe and story models (the engine scrolls on its own clock; a soft scrub on top of it
   *  would double every tempo), 'scrub' for free scrolling and the rest model (native momentum, softened). */
  follow: 'scrub' | 'exact' = 'scrub'
  /** Stage 3: the story position for a scroll position (swipe and story: the designed timeline of the transition
   *  in progress, `story/scenes.ts`); null: scroll / svh. */
  mapScroll: ((y: number) => number) | null = null
  /** Stage 3: after every measure (fonts, language, resize): the scene list is rebuilt */
  onMeasured: (() => void) | null = null
  /** Stage 3: keep the loop running while this is true (the engine's transition: the mapping refines inside a pixel) */
  keepAlive: (() => boolean) | null = null
  onDraw: ((ms: number) => void) | null = null
  pagesFallback: (() => void) | null = null

  constructor(tier: Tier) {
    this.tier = tier
    this.gov = new Governor(tier)
  }

  // ---- lifecycle ----------------------------------------------------------------------------------------------

  start(track: HTMLElement) {
    if (this.running) return
    this.running = true
    void track
    addEventListener('scroll', this.onScroll, { passive: true })
    addEventListener('resize', this.onResize)
    addEventListener('orientationchange', this.onResize)
    document.addEventListener('visibilitychange', this.onVis)
    addEventListener('touchstart', this.onTouch, { passive: true })
    addEventListener('touchend', this.onTouchEnd, { passive: true })
    addEventListener('touchcancel', this.onTouchEnd, { passive: true })
    if (!this.reduced) {
      addEventListener('deviceorientation', this.onOrient, { passive: true })
      if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', this.onPointer, { passive: true })
    }
    this.measure()
    this.setTarget(scrollY)
    this.P = this.target
    this.wake()
  }

  stop() {
    this.running = false
    removeEventListener('scroll', this.onScroll)
    removeEventListener('resize', this.onResize)
    removeEventListener('orientationchange', this.onResize)
    document.removeEventListener('visibilitychange', this.onVis)
    removeEventListener('touchstart', this.onTouch)
    removeEventListener('touchend', this.onTouchEnd)
    removeEventListener('touchcancel', this.onTouchEnd)
    removeEventListener('deviceorientation', this.onOrient)
    removeEventListener('pointermove', this.onPointer)
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  setStage(stage: Stage | null) {
    this.stage = stage
    if (stage && this.geo) {
      stage.resize(this.geo.W, this.geo.LH, Math.min(TIER.dpr[this.tier], devicePixelRatio || 1))
      stage.taps = TIER.taps[this.tier]
    }
    this.invalidate()
  }

  onFrame(fn: Listener) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
  onChapter(fn: (c: ChId) => void) {
    this.chapterListeners.add(fn)
    fn(this.chapter)
    return () => this.chapterListeners.delete(fn)
  }
  isOn(id: string) {
    return this.frames.get(id)?.isOn ?? false
  }

  // ---- layout -------------------------------------------------------------------------------------------------

  /** Measures the DOM and solves every placement (after fonts, on resize, on a language change). */
  measure() {
    this.geo = solve()
    const geo = this.geo
    this.header = document.querySelector('header[data-bar]')
    this.firstLightEl = document.querySelector('[data-first-light]')
    this.raysEl = document.querySelector('[data-rays]')
    this.mangalEl = document.querySelector('[data-frame="mangal"]')
    this.lastMg = ''
    this.deckEl = document.querySelector('[data-deck]')
    this.footer = document.querySelector('footer[data-final]')
    this.topFade = document.querySelector('[data-topfade]')
    this.footerDocTop = this.footer ? this.footer.getBoundingClientRect().top + scrollY : Infinity
    document.documentElement.style.setProperty('--first-light-y', `${Math.round(geo.firstLightY)}px`)
    const prev = this.frames
    this.frames = new Map()
    for (const spec of FRAMES) {
      const el = document.querySelector<HTMLElement>(`[data-frame="${spec.id}"]`)
      if (!el) continue
      const was = prev.get(spec.id)
      const mk = el.querySelector<HTMLElement>(':scope > .mk') ?? el
      const r = mk.getBoundingClientRect()
      const rect = { l: r.left, t: r.top, w: r.width, h: r.height }
      const tb = (el.querySelector('.lead-lockup') ?? el.firstElementChild ?? el).getBoundingClientRect()
      this.frames.set(spec.id, { ...spec, el, isOn: was?.isOn ?? el.dataset.on === '1', mask: '', s0: 0, rect, text: { l: tb.left, w: tb.width } })
    }
    // snap markers: the rests, plus the final block's resting place
    const markers = document.querySelectorAll<HTMLElement>('i.snap[data-snap]')
    markers.forEach((m) => {
      const v = Number(m.dataset.snap)
      if (Number.isFinite(v)) m.style.top = `${(v * geo.H) / 100}px`
    })
    const fin = document.querySelector<HTMLElement>('[data-snap-final]')
    if (fin && this.footer) {
      // the closing rest: the blessing sits just under the mist line at 56svh
      fin.style.top = `${Math.max(0, this.footerDocTop - 56 * geo.svh)}px`
    }
    if (this.stage) {
      this.stage.resize(geo.W, geo.LH, Math.min(TIER.dpr[this.tier], devicePixelRatio || 1))
      this.stage.taps = TIER.taps[this.tier]
    }
    this.setTarget(scrollY)
    this.invalidate()
    this.onMeasured?.()
  }

  /** Stage 3: re-read the final block's place (the rest model's layout moved it). */
  measureFooter(shift: number) {
    this.footerShift = shift
    this.footerDocTop = this.footer ? this.footer.getBoundingClientRect().top + scrollY : Infinity
    this.setTarget(scrollY)
    this.invalidate()
  }

  private onScroll = () => this.setTarget(scrollY)

  // ---- tilt: a 0.6 degree dead zone and a low-pass, so a hand's tremor never wakes the GPU; clamped to 3 degrees
  private setTilt(x: number, y: number) {
    const cx = Math.max(-3, Math.min(3, x))
    const cy = Math.max(-3, Math.min(3, y))
    if (Math.abs(cx - this.tilt.tx) < 0.6 && Math.abs(cy - this.tilt.ty) < 0.6) return
    this.tilt.tx = cx
    this.tilt.ty = cy
    this.wake()
  }
  private onOrient = (e: DeviceOrientationEvent) => {
    if (e.beta == null || e.gamma == null || document.hidden) return
    if (!this.tilt.base) {
      this.tilt.base = { b: e.beta, g: e.gamma }
      return
    }
    this.setTilt(e.gamma - this.tilt.base.g, e.beta - this.tilt.base.b)
  }
  private onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    this.setTilt((e.clientX / innerWidth - 0.5) * 6, (e.clientY / innerHeight - 0.5) * 6)
  }

  private onResize = () => {
    this.tilt.base = null
    clearTimeout(this.resizeT)
    this.resizeT = window.setTimeout(() => this.measure(), 120)
  }
  private resizeT = 0

  private onVis = () => {
    if (document.hidden) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
    } else this.invalidate()
  }
  private onTouch = () => {
    this.touching = true
  }
  private onTouchEnd = () => {
    this.touching = false
  }

  // ---- the loop -----------------------------------------------------------------------------------------------

  setTarget(y: number) {
    if (!this.geo) return
    this.target = this.mapScroll ? this.mapScroll(y) : y / this.geo.svh
    this.wake()
  }

  /** Wake the loop and redraw once (scroll, texture arrival, pulse, resize). */
  invalidate() {
    this.force = true
    this.wake()
  }
  private force = false

  wake() {
    if (!this.running || this.raf || document.hidden) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    this.raf = 0
    if (!this.geo) return
    const dt = Math.min(0.1, Math.max(0.001, (now - this.last) / 1000))
    this.last = now
    // exact: read the scroll in this frame (the engine's own frame callback has already moved it), no smoothing
    if (this.follow === 'exact') this.target = this.mapScroll ? this.mapScroll(scrollY) : scrollY / this.geo.svh
    const d = this.target - this.P
    if (Math.abs(d) < 0.01 || this.qa || this.follow === 'exact') this.P = this.target
    else this.P += d * (1 - Math.exp(-dt / TAU))
    // the tilt spring (critically damped feel: an exponential follow)
    const tl = this.tilt
    const kT = 1 - Math.exp(-dt / 0.16)
    tl.x += (tl.tx - tl.x) * kT
    tl.y += (tl.ty - tl.y) * kT
    const tilting = Math.abs(tl.tx - tl.x) > 0.01 || Math.abs(tl.ty - tl.y) > 0.01
    if (!tilting) {
      tl.x = tl.tx
      tl.y = tl.ty
    }
    const pulsing = this.updatePulse(now) || this.jumpT0 >= 0 || tilting
    this.step()
    // governor: frame-to-frame time while the stage is drawing
    if (this.lastTick && this.stage) this.gov.sample(now - this.lastTick)
    this.lastTick = now
    if (Math.abs(this.target - this.P) > 0.005 || pulsing || (this.keepAlive?.() ?? false)) this.raf = requestAnimationFrame(this.tick)
    else {
      this.lastTick = 0
      this.atRest()
    }
  }

  /** Runs the whole pipeline once at the current P (no smoothing). */
  step() {
    if (!this.geo) return
    const geo = this.geo
    const footerTop = this.footerDocTop - this.footerShift - this.P * geo.svh
    const st = stateAt(this.P, geo, { exposure: this.exposure, footerTop })
    // a jump plays one 700 ms veil pass from where the guest was, ignoring the scroll-derived picture until it ends
    if (this.jumpT0 >= 0 && this.jumpFrom) {
      const t = (performance.now() - this.jumpT0) / 700
      // the words wait for the silk: they come back as it leaves (never dark ink on the old night, or the reverse)
      if (t >= 0.78 && document.documentElement.dataset.jump) delete document.documentElement.dataset.jump
      if (t >= 1) {
        this.jumpT0 = -1
        this.jumpFrom = null
      } else {
        const j = jumpFrame(this.jumpFrom.frame, st.frame, sine(t), geo)
        st.frame = j.frame
        st.pointsBuild = j.build
        st.need = [...new Set([...st.need, ...(this.jumpFrom.need ?? [])])]
      }
    }
    // tilt moves layers, never pixels: sky light 0.7 px, the couple 2 px, the veil and its bokeh 4.5 px per degree
    const ox = this.reduced ? 0 : this.tilt.x
    const oy = this.reduced ? 0 : this.tilt.y
    if (ox || oy) {
      const f = st.frame
      const mv = (b: [number, number, number, number], k: number): [number, number, number, number] => [b[0] + ox * k, b[1] + oy * k, b[2], b[3]]
      if (f.figA) f.figA = { ...f.figA, box: mv(f.figA.box, 2) }
      if (f.figB) f.figB = { ...f.figB, box: mv(f.figB.box, 2) }
      f.halo = mv(f.halo, 0.7)
      f.hands = mv(f.hands, 2)
      f.veil = { ...f.veil, origin: [f.veil.origin[0] + ox * 4.5, f.veil.origin[1] + oy * 4.5] }
    }
    this.st = st
    this.applyPoints(st)
    this.applyDom(st)
    this.sounds(st)
    this.textures(st)
    if (this.stage) {
      const drawn = this.stage.frame(st.frame, this.force)
      this.force = false
      if (drawn) this.onDraw?.(this.stage.lastMs)
    }
    this.prevP = this.P
  }

  /** At rest: tier changes and the uploads of the next chapter's figures happen here, never during a veil. */
  private atRest() {
    if (this.gov.want !== this.tier && !this.touching) {
      this.tier = this.gov.want
      if (this.stage && this.geo) {
        this.stage.resize(this.geo.W, this.geo.LH, Math.min(TIER.dpr[this.tier], devicePixelRatio || 1))
        this.stage.taps = TIER.taps[this.tier]
        this.stage.frame(this.st!.frame, true)
      }
    }
    if (this.st && !this.st.veil) this.prefetch(this.st.next, true)
  }

  // ---- pulses -------------------------------------------------------------------------------------------------

  /** The freeze pulse: the curtain's light lifts 8% for 60 ms and settles over 180 ms. */
  private updatePulse(now: number): boolean {
    if (this.pulseT0 < 0) {
      this.exposure = 0
      return false
    }
    const t = now - this.pulseT0
    if (t >= 240) {
      this.pulseT0 = -1
      this.exposure = 0
      return true
    }
    this.exposure = t < 60 ? 0.08 * (t / 60) : 0.08 * (1 - (t - 60) / 180)
    return true
  }

  private sounds(st: StoryState) {
    const P = this.P
    const prev = this.prevP
    if (this.qa) return
    // the name lands: one exposure pulse per pass
    const crossed = (x: number) => (prev < x && P >= x) || (prev > x && P <= x)
    if (crossed(g('groom', 40)) || crossed(g('bride', 70))) this.pulseT0 = performance.now()
    // a soft chime at each veil's midpoint, once per pass and direction
    if (st.veil && (st.veil.kind === 'breeze' || st.veil.kind === 'lantern' || (st.veil.kind === 'curtain' && st.veil.ch === 'bride'))) {
      const key = st.veil.ch
      const lastP = this.veilP.get(key) ?? st.veil.p
      if ((lastP < 0.5 && st.veil.p >= 0.5) || (lastP > 0.5 && st.veil.p <= 0.5)) chime()
      this.veilP.set(key, st.veil.p)
    }
    // the Lagna reveal: the hem passes the joined hands, scrolling forward, once per session
    if (!this.lagnaBell && st.lagnaHem > 0 && st.lagnaHem >= st.handsY && P > prev) {
      this.lagnaBell = true
      bell()
      tick()
    }
  }

  // ---- DOM ----------------------------------------------------------------------------------------------------

  private applyDom(st: StoryState) {
    const P = this.P
    const geo = this.geo!
    for (const f of this.frames.values()) {
      let want: boolean
      if (f.id === 'closeTitle') want = P >= f.on && st.mistY > 30 * geo.svh
      else want = f.isOn ? P >= f.on - 0.5 && P < f.off + 0.5 : P >= f.on + 0.5 && P < f.off - 0.5
      if (f.id === 'bless' || f.id === 'names' || f.id === 'coverMist') want = f.isOn ? P < f.off + 0.5 : P < f.off - 0.5
      if (want !== f.isOn) {
        f.isOn = want
        f.el.dataset.on = want ? '1' : '0'
        for (const l of this.listeners) l(f.id, want)
      }
    }
    // title masks follow the active veil's edges
    this.applyMasks(st)
    // the Mangalacharan's first light blooms once (scrubbed)
    if (this.firstLightEl) setStyle(this.firstLightEl, st.firstLight, `scale(${(0.55 + 0.45 * st.firstLight).toFixed(3)})`)
    // wow pass: its light descends through the shloka to the mist (scaleY from the light, scrubbed), and each line of
    // the shloka appears as the light reaches it (--mg: the chapter's local position, read by the CSS)
    const lm = P - CH.mangal.start
    if (this.raysEl) {
      const k = 1 - Math.pow(1 - Math.min(1, Math.max(0, (lm - 12) / 22)), 3)
      const o = Math.min(1, Math.max(0, (lm - 11) / 8)) * (1 - Math.min(1, Math.max(0, (lm - 63) / 7)))
      setStyle(this.raysEl, o, `scaleY(${(0.3 + 0.7 * k).toFixed(3)})`)
    }
    if (this.mangalEl && lm > -4 && lm < CH.mangal.len + 4) {
      const v = Math.min(60, Math.max(0, lm)).toFixed(1)
      if (v !== this.lastMg) {
        this.lastMg = v
        this.mangalEl.style.setProperty('--mg', v)
      }
    }
    if (this.deckEl) setStyle(this.deckEl, st.deck.o, `translate3d(0, ${st.deck.y.toFixed(1)}px, 0)`)
    if (this.topFade) {
      const on = this.footerDocTop - this.footerShift - P * geo.svh < 110 ? '1' : '0'
      if (this.topFade.dataset.on !== on) this.topFade.dataset.on = on
    }
    // top bar: ink and the current ceremony's short name
    if (this.header) {
      if (st.ink !== this.lastInk) {
        this.lastInk = st.ink
        this.header.dataset.ink = st.ink
        document.documentElement.dataset.ink = st.ink
      }
      const cer = ceremonyAt(P) ?? ''
      if (cer !== this.lastCer) {
        this.lastCer = cer
        this.header.dataset.cer = cer
      }
    }
    const c = chapterAt(P)
    if (c !== this.chapter) {
      this.chapter = c
      for (const l of this.chapterListeners) l(c)
    }
  }

  private applyMasks(st: StoryState) {
    const active = new Map<string, { mode: 'in' | 'out'; edge: number; angle: number }>()
    const v = st.veil
    if (v) {
      const m = VEIL_MASKS[v.ch]
      if (m) {
        const e = maskEdges(v)
        const nameEdge = (id: string, a: number, b: number) => {
          const t = this.frames.get(id)?.text ?? { l: 0, w: this.geo!.W }
          return t.l - 24 + (t.w + 48) * Math.min(1, Math.max(0, (v.p - a) / (b - a)))
        }
        if (m.inId) active.set(m.inId, { mode: 'in', edge: m.edge === 'names' ? nameEdge(m.inId, 0.58, 0.92) : e.trail, angle: m.angle })
        if (m.outId) active.set(m.outId, { mode: 'out', edge: m.edge === 'names' ? nameEdge(m.outId, 0.08, 0.42) : e.lead, angle: m.angle })
      }
    }
    // a masked title before its veil arrives stays hidden; after the veil it is whole
    const P = this.P
    for (const f of this.frames.values()) {
      if (!f.masked) continue
      const a = active.get(f.id)
      if (a) {
        const geo = this.geo!
        const r = f.rect
        // the edge's projection on the element's gradient line, from its starting corner
        let s0: number
        if (a.angle === 60) s0 = 0.866 * r.l + 0.5 * (geo.LH - (r.t + r.h))
        else if (a.angle === 90) s0 = r.l
        else if (a.angle === 180) s0 = r.t
        else s0 = geo.H - (r.t + r.h)
        const mk = a.edge - s0
        f.el.style.setProperty('--mk', `${mk.toFixed(1)}px`)
        if (f.mask !== a.mode) {
          f.mask = a.mode
          f.el.dataset.mask = a.mode
          f.el.style.setProperty('--ang', `${a.angle}deg`)
        }
      } else if (f.mask) {
        f.mask = ''
        delete f.el.dataset.mask
      }
      // before its own veil has started, an incoming title is hidden outright
      const pending = f.id === 'pithiTitle' ? P < g('pithi', 1) : f.id === 'sangeetTitle' ? P < g('sangeet', 1) : f.id === 'satakTitle' ? P < g('satak', 1) : f.id === 'brideName' ? P < g('bride', 1) : f.id === 'closeTitle' ? P < g('closing', 1) : false
      const hide = pending && !a ? '1' : ''
      if ((f.el.dataset.pending ?? '') !== hide) {
        if (hide) f.el.dataset.pending = '1'
        else delete f.el.dataset.pending
      }
    }
  }

  // ---- points and textures ------------------------------------------------------------------------------------

  private applyPoints(st: StoryState) {
    const p = st.frame.points
    if (!p || !st.pointsBuild || !this.geo) return
    const b = buildPoints(st.pointsBuild.kind, st.pointsBuild.world, this.geo.W, this.geo.LH, this.tier, st.pointsBuild.silk.special, st.pointsBuild.silk.nearSpeed)
    p.key = b.key
    p.count = b.count
    // the final block keeps a dozen lanterns rising with scroll
    if (st.pointsBuild.kind === 'lantern' && this.P > CH.closing.end) p.count = Math.min(b.count, 14)
    if (this.stage && this.stage.pointsKey !== b.key) this.stage.setPoints(b.key, b.data)
  }

  private textures(st: StoryState) {
    if (!this.stage) return
    // what this frame needs is uploaded at once
    for (const k of st.need) this.ensure(k, false)
    this.touchLru(st.need)
    // the next chapter's figures: decoded early (off the main thread) and uploaded in a frame with no veil on screen,
    // one per frame, so a guest who never rests does not pay for the upload inside the next veil (phone QA, 12 Dec:
    // uploads landed at the veils' first frames)
    if (!st.veil) {
      for (const k of st.next) {
        if (this.stage.has(k)) continue
        if (isDecoded(k)) this.ensure(k, true)
        else want(k, this.tier, true)
        break
      }
    }
  }

  private ensure(k: FigKey, low: boolean) {
    const stage = this.stage
    if (!stage || stage.has(k)) return
    const bmp = take(k)
    if (bmp) {
      stage.upload(k, bmp)
      release(bmp)
      this.evict()
      return
    }
    want(k, this.tier, low).then(() => {
      if (this.stage && !this.stage.has(k)) this.invalidate()
    })
  }

  private prefetch(keys: FigKey[], upload: boolean) {
    for (const k of keys) {
      if (this.stage?.has(k)) continue
      idle(() => {
        want(k, this.tier, true).then(() => {
          if (upload && this.stage && !this.st?.veil) this.ensure(k, true)
        })
      })
    }
  }

  private touchLru(keys: FigKey[]) {
    for (const k of keys) {
      const i = this.lru.indexOf(k)
      if (i >= 0) this.lru.splice(i, 1)
      this.lru.push(k)
    }
  }

  /** At most five figures resident (current, next, previous and the two solos during the intros). */
  private evict() {
    const stage = this.stage
    if (!stage) return
    const keep = new Set<string>([...(this.st?.need ?? []), ...(this.st?.next ?? [])])
    const resident = stage.keys()
    if (resident.length <= 5) return
    for (const k of resident) {
      if (stage.keys().length <= 5) break
      if (keep.has(k)) continue
      if (this.lru.indexOf(k as FigKey) > this.lru.length - 3) continue
      stage.drop(k)
    }
  }

  /** Waits until every figure this position needs is on the GPU (QA), at most `ms`. */
  async whenReady(ms = 4000): Promise<void> {
    const t0 = performance.now()
    while (performance.now() - t0 < ms) {
      const st = this.st
      if (!this.stage || !st) return
      const missing = st.need.filter((k) => !this.stage!.has(k))
      if (!missing.length) return
      await Promise.all(missing.map((k) => want(k, this.tier, false)))
      for (const k of missing) this.ensure(k, false)
      this.step()
    }
  }

  // ---- jumps and QA -------------------------------------------------------------------------------------------

  /** Scroll instantly to a global position (svh) and settle the clock there; the stage plays one timed veil pass. */
  jump(P: number, pass = true, scrollTo?: number) {
    if (!this.geo) return
    if (pass && !this.reduced && this.stage && this.st && Math.abs(P - this.P) > 20) {
      this.jumpFrom = { ...this.st, frame: { ...this.st.frame } }
      this.jumpT0 = performance.now()
      document.documentElement.dataset.jump = '1'
    }
    const y = scrollTo ?? Math.max(0, P * this.geo.svh)
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
    this.target = scrollTo != null ? P : y / this.geo.svh
    this.P = this.target
    this.prevP = this.P
    this.step()
    this.wake()
  }

  /** QA: settle exactly at the current scroll position, upload what it needs, draw. */
  async settle() {
    if (!this.geo) return
    this.qa = true
    this.jumpT0 = -1
    this.jumpFrom = null
    delete document.documentElement.dataset.jump
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    this.target = this.mapScroll ? this.mapScroll(scrollY) : scrollY / this.geo.svh
    this.P = this.target
    this.prevP = this.P
    this.step()
    await this.whenReady()
    this.step()
    this.stage?.frame(this.st!.frame, true)
    this.qa = false
  }

  restOf(id: string): number {
    const f = FRAMES.find((x) => x.id === id)
    if (!f) return 0
    for (const ch of Object.keys(RESTS) as ChId[]) {
      for (const r of RESTS[ch]) {
        const R = g(ch, r)
        if (R >= f.on && R < f.off) return R
      }
    }
    return Math.max(0, Math.min(TRACK, f.on + 2))
  }

  current() {
    return this.st
  }
}

function setStyle(el: HTMLElement, o: number, tf: string) {
  const os = o.toFixed(3)
  if (el.style.opacity !== os) el.style.opacity = os
  if (el.style.transform !== tf) el.style.transform = tf
}
