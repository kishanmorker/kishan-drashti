// One clock for the film: scroll (passive) -> one requestAnimationFrame -> state from beats.ts -> stage uniforms + a
// handful of DOM writes (bars, rail, frame states). It reschedules only while embers live or a timed tween runs
// (cuts, jump cuts, the light settling, the freeze flash); otherwise the stage draws ZERO frames and the last frame
// stays on screen. Timed tweens are run here on plain numbers, so nothing else ticks while the page is idle.
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { INTRO } from '../_shared/intro'
import { slice } from './idle'
import { at, BEATS, clamp01, easeOutQuad, evaluate, frameRanges, frameRest, lerp, type BeatId, type FrameKey, type Look, type StageEval, type Track } from './beats'
import { UI } from './copy'
import { chestAt, handsAt, measureGeo, shotRect, slitHeight, titleBand, type Band, type Geo } from './geo'
import { hex, keyVector, SCENES, type CastKey, type SceneId } from './scenes'
import { SET } from './sets'
import { bell } from './sound'
import { Embers } from './stage/embers'
import { paintPlate, starsFor, type Star } from './stage/plates'
import { CAST_H, Stage, THUMB, type CastRes, type DrawState, type SlotState, type V3 } from './stage/Stage'
import { EMBER_CAP, Governor, startTier, TIER_DPR, type Tier } from './stage/tier'
import { layoutTitle, layoutTitleSliced, loadPosterFont, occlusionShare, occlusionWorst, rasterTitle, type Rect, type TitleLayout, type TitleSpec } from './stage/titles'

const ARRIVAL = (t: number) => 1 - Math.pow(1 - t, 3) // close to cubic-bezier(0.22, 1, 0.36, 1)
const SHUT = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) // (0.65, 0, 0.35, 1)

interface Tween {
  start: number
  dur: number
  fn: (k: number, now: number) => void
  done?: () => void
}

interface Glide {
  scene: SceneId
  x: number
  k: number
  t: Tween | null
  at: number
}

interface TitleInfo {
  layout: TitleLayout
  mask: { data: Uint8ClampedArray; w: number; h: number; scale: number }
}

const bandOf = (id: SceneId): Band => (id === 'cover' ? 'wide' : id === 'cardGroom' ? 'cardGroom' : id === 'cardBride' ? 'cardBride' : 'medium')

/** The cover names (આરવ / સંગ / પ્રિયા) fitted to the wide-shot band, with the couple hiding at most 15% of the glyphs.
 *  Shared by the welcome canvas, the pre-painted first film frame and the stage's title card. */
export async function coverNamesLayout(lang: LangCode, geo: Geo, couple: CanvasImageSource): Promise<TitleLayout> {
  const c = COPY[lang]
  await loadPosterFont(lang, [c.groom, c.conjunction, c.bride])
  const band = titleBand('wide', geo)
  const s = 0.25
  const cv = document.createElement('canvas')
  cv.width = Math.ceil(geo.vw * s)
  cv.height = Math.ceil(geo.H * s)
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  const r = shotRect('wide', geo)
  ctx.drawImage(couple, r.x * s, r.y * s, r.w * s, r.h * s)
  const mask = { data: ctx.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height, scale: s }
  return layoutTitle({ kind: 'names', a: c.groom, conj: c.conjunction, b: c.bride }, band, lang, (l) => occlusionShare(l, mask))
}

export interface EngineHooks {
  sound: () => boolean
  onStills: (reason: string) => void
  onLost: () => void
}

export class FilmEngine {
  geo: Geo
  track!: Track
  lang: LangCode
  stage: Stage | null = null
  tier: Tier = startTier()
  private gov = new Governor()
  private raf = 0
  private tweens = new Set<Tween>()
  private embers = new Embers()
  private frameEls = new Map<FrameKey, HTMLElement>()
  private frameOn = new Map<FrameKey, boolean>()
  private ranges!: Record<FrameKey, [number, number]>
  private frameTop = new Map<FrameKey, number>()
  private titleInfo = new Map<string, TitleInfo>()
  private titleBusy = new Map<string, Promise<void>>()
  private starCache = new Map<string, Star[]>()
  private points = new Float32Array(600 * 8)
  private settle = 0
  private flash = 0
  private cutBars = 0
  private jumpBars = 0
  private shownCard: SceneId | null = null
  private cutSwapAt = 0
  private lastCut = -1e9
  private pairKey = ''
  private lastDraw = 0
  private lastY = -1
  private disposed = false
  private ro: ResizeObserver | null = null
  private kidsEl: HTMLElement | null = null
  private bars: { top: HTMLElement; bot: HTMLElement } | null = null
  private barH = 0
  private jumping = false
  private waiting = false
  private prefetchKey = ''
  private remaking = new Set<string>()
  private retryT = 0
  private railEl: HTMLElement | null = null
  private shlokaEl: HTMLElement | null = null
  private lampsEl: HTMLElement | null = null
  private tcEls = new Map<string, HTMLElement>()
  private readyTimers = new Map<FrameKey, number>()
  private qaMode = false
  private booted = false
  /** a lamp carried past the couple as a poster lands (timed, then gone: nothing at rest) */
  private glide: Glide | null = null
  /** the agni flicker when the Lagna poster lands (timed, then rests) */
  private flick = 0
  private flickT: Tween | null = null
  private flickAt = -1e9
  private burnThread = new URLSearchParams(location.search).get('burn') === 'thread'
  private showAnchors = new URLSearchParams(location.search).get('qa') === 'anchors'

  constructor(
    readonly root: HTMLElement,
    readonly canvas: HTMLCanvasElement,
    lang: LangCode,
    readonly hooks: EngineHooks,
  ) {
    this.lang = lang
    this.geo = measureGeo()
    this.refreshDom()
    this.measure()
    addEventListener('scroll', this.onScroll, { passive: true })
    addEventListener('resize', this.onResize)
    document.addEventListener('visibilitychange', this.onVis)
    root.addEventListener('focusin', this.onFocus)
    addEventListener('touchstart', this.onTouch, { passive: true })
    addEventListener('touchend', this.onTouchEnd, { passive: true })
    this.ro = new ResizeObserver(() => {
      this.measure()
      this.invalidate()
    })
    root.querySelectorAll<HTMLElement>('[data-flow]').forEach((el) => this.ro!.observe(el))
    this.invalidate()
  }

  // ---- DOM and layout ------------------------------------------------------------------------------------------------

  /** Re-queries the frame elements (after React renders, e.g. a language change). */
  refreshDom() {
    this.frameEls.clear()
    this.root.querySelectorAll<HTMLElement>('[data-frame]').forEach((el) => {
      const k = el.dataset.frame as FrameKey
      this.frameEls.set(k, el)
      if (!this.frameOn.has(k) && el.dataset.on === '1') {
        this.frameOn.set(k, true)
        el.dataset.ready = '1'
      }
      el.dataset.on = this.frameOn.get(k) ? '1' : '0'
    })
    this.tcEls.clear()
    this.root.querySelectorAll<HTMLElement>('[data-tc]').forEach((el) => this.tcEls.set(el.dataset.tc!, el))
    const top = this.root.querySelector<HTMLElement>('[data-bar="top"]')
    const bot = this.root.querySelector<HTMLElement>('[data-bar="bot"]')
    this.bars = top && bot ? { top, bot } : null
    this.railEl = this.root.querySelector<HTMLElement>('[data-rail]')
    this.shlokaEl = this.root.querySelector<HTMLElement>('[data-shloka]')
    this.lampsEl = this.root.querySelector<HTMLElement>('[data-lamps]')
    this.kidsEl = this.root.querySelector<HTMLElement>('[data-kids]')
  }

  measure() {
    const g = this.geo
    const tops = {} as Record<BeatId, number>
    const heights = {} as Record<BeatId, number>
    for (const b of BEATS) {
      const el = this.root.querySelector<HTMLElement>(`[data-beat="${b.id}"]`)
      if (!el) {
        tops[b.id] = 0
        heights[b.id] = 0
        continue
      }
      const r = el.getBoundingClientRect()
      tops[b.id] = r.top + scrollY
      heights[b.id] = r.height
    }
    const kidsY = this.kidsEl ? this.kidsEl.getBoundingClientRect().top + scrollY : tops.end
    this.track = { geo: g, sv: g.svh, tops, heights, kidsY, ih: innerHeight }
    this.barH = this.bars?.top.offsetHeight || innerHeight + 40
    this.ranges = frameRanges(this.track)
    this.frameTop.clear()
    for (const [k, el] of this.frameEls) {
      const block = el.querySelector<HTMLElement>('[data-block]') ?? el
      const r = block.getBoundingClientRect()
      if (r.height > 0) this.frameTop.set(k, r.top)
    }
  }

  private onResize = () => {
    const g = measureGeo()
    const widthChanged = Math.abs(g.vw - this.geo.vw) > 1 || Math.abs(g.svh - this.geo.svh) > 0.5
    this.geo = g
    if (widthChanged) {
      this.titleInfo.clear()
      this.titleBusy.clear()
      this.starCache.clear()
      this.stage?.dropTitles()
      this.stage?.dropPlates()
      if (this.stage) this.stage.resize(g.vw, g.H, TIER_DPR[this.tier])
      this.pairKey = ''
    }
    this.measure()
    this.invalidate()
  }

  private onScroll = () => {
    this.lastInput = performance.now()
    this.invalidate()
  }

  private lastInput = 0
  private onTouch = () => {
    this.gov.touching = true
  }
  private onTouchEnd = () => {
    this.gov.touching = false
  }

  private onVis = () => {
    if (document.hidden && this.raf) {
      cancelAnimationFrame(this.raf)
      this.raf = 0
    } else if (!document.hidden) this.invalidate()
  }

  /** Focus entering a frame that is not on screen (Tab, a screen reader) jump-cuts to that frame's rest. */
  private onFocus = (e: FocusEvent) => {
    if (this.jumping) return
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-frame]')
    if (!el) return
    const k = el.dataset.frame as FrameKey
    if (this.frameOn.get(k)) return
    this.jumpTo(frameRest(this.track, k))
  }

  invalidate = () => {
    if (this.raf || this.disposed || document.hidden) return
    this.raf = requestAnimationFrame(this.frame)
  }

  setLang(lang: LangCode) {
    if (lang === this.lang) return
    const y = scrollY
    const beat = this.track ? evaluate(y, this.track) : null
    this.lang = lang
    this.titleInfo.clear()
    this.titleBusy.clear()
    this.stage?.dropTitles()
    this.pairKey = ''
    // keep the position by beat and local progress (flow sections may change height)
    requestAnimationFrame(() => {
      this.refreshDom()
      this.measure()
      if (beat) {
        const b = BEATS.find((x) => x.id === beat.beat)!
        const ny = b.kind === 'stage' ? at(this.track, beat.beat, beat.local) : this.track.tops[beat.beat] + (y - this.track.tops[beat.beat])
        if (Math.abs(ny - scrollY) > 2) scrollTo({ top: ny, behavior: 'instant' as ScrollBehavior })
      }
      this.invalidate()
    })
  }

  // ---- the stage -----------------------------------------------------------------------------------------------------

  /** Boots the WebGL stage (after the welcome sweep has released its contexts). Returns false -> stills. */
  async boot(): Promise<boolean> {
    if (this.stage || this.disposed) return !!this.stage
    let stage: Stage
    try {
      stage = new Stage(this.canvas)
      // shaders compile on the driver's threads (polled between frames), then each upload takes a task of its own
      await stage.init()
    } catch (e) {
      console.warn('stage unavailable', e)
      return false
    }
    if (this.disposed) return false
    this.stage = stage
    this.canvas.addEventListener('webglcontextlost', this.onLost, false)
    stage.resize(this.geo.vw, this.geo.H, TIER_DPR[this.tier])
    this.embers.cap = EMBER_CAP[this.tier]
    const ev = evaluate(scrollY, this.track)
    await this.prepareFor(ev)
    if (this.disposed) return false
    this.booted = true
    this.settle = 0
    this.drawNow(performance.now())
    // the canvas swaps in on its first presented frame; the light then settles over 800 ms
    requestAnimationFrame(() => {
      this.canvas.dataset.live = '1'
      this.root.dataset.stage = 'live'
      // ...and when it has, the first poster is freshly lit too: the lamp passes over the names and the two of them
      // (only if the guest is still on the title card)
      this.tween(800, (k) => (this.settle = ARRIVAL(k)), () => {
        if (scrollY < 10 * this.track.sv) this.lampPass('cover')
      })
    })
    this.prefetchAround(ev)
    return true
  }

  private onLost = (e: Event) => {
    e.preventDefault()
    if (this.stage) this.stage.lost = true
    this.hooks.onLost()
  }

  private tween(dur: number, fn: Tween['fn'], done?: () => void) {
    const t: Tween = { start: performance.now(), dur, fn, done }
    this.tweens.add(t)
    this.invalidate()
    return t
  }

  private castOf(id: SceneId): CastKey {
    return SCENES[id].cast
  }

  private titleSpec(id: SceneId): TitleSpec | null {
    const c = COPY[this.lang]
    const ui = UI[this.lang]
    switch (id) {
      case 'cover':
        return { kind: 'names', a: c.groom, conj: c.conjunction, b: c.bride }
      case 'cardGroom':
        return { kind: 'card', kicker: INTRO[this.lang].groom.prefix, name: INTRO[this.lang].groom.name, align: 'left' }
      case 'cardBride':
        return { kind: 'card', kicker: INTRO[this.lang].bride.prefix, name: INTRO[this.lang].bride.name, align: 'right' }
      case 'date':
        return { kind: 'word', text: c.dayNum }
      case 'pithi':
      case 'sangeet':
      case 'satak':
      case 'lagna':
        return { kind: 'word', text: ui.eventTitles[id] }
      case 'closing':
        return { kind: 'word', text: ui.closingHeading }
      default:
        return null
    }
  }

  private geoKey() {
    return `${Math.round(this.geo.vw)}x${Math.round(this.geo.svh * 100)}x${this.geo.H | 0}`
  }

  private titleKey(id: SceneId) {
    return `${id}|${this.lang}|${this.geoKey()}|${this.tier}`
  }

  /** Cast alpha at 1/4 screen scale, for the occlusion check. */
  private castMask(cast: CastRes, id: SceneId) {
    const s = 0.25
    const g = this.geo
    const cv = document.createElement('canvas')
    cv.width = Math.ceil(g.vw * s)
    cv.height = Math.ceil(g.H * s)
    const ctx = cv.getContext('2d', { willReadFrequently: true })!
    const r = shotRect(SCENES[id].shot, g)
    ctx.drawImage(cast.bmp, r.x * s, r.y * s, r.w * s, r.h * s)
    return { data: ctx.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height, scale: s }
  }

  private async ensureTitle(id: SceneId, cast: CastRes, urgent = false) {
    const key = this.titlePrefix(id)
    if (this.titleInfo.has(key)) return
    const busy = this.titleBusy.get(key)
    if (busy) return busy
    const p = (async () => {
      const spec = this.titleSpec(id)
      if (!spec) return
      const texts = spec.kind === 'names' ? [spec.a, spec.conj, spec.b] : spec.kind === 'card' ? [spec.kicker, spec.name] : [spec.text]
      await loadPosterFont(this.lang, texts)
      // the fit (several trial layouts against the cast's alpha) is the heaviest step: a task of its own
      await slice(urgent)
      if (key !== this.titlePrefix(id) || !this.stage) return
      const band = titleBand(bandOf(id), this.geo)
      const mask = this.castMask(cast, id)
      // a person's name must stay readable through the push-in: the head may cover at most 5% of it
      const layout = await layoutTitleSliced(
        spec,
        band,
        this.lang,
        (l) => occlusionShare(l, mask),
        spec.kind === 'card' ? 0.05 : 0.15,
        (l) => occlusionWorst(l, mask),
        () => slice(urgent),
      )
      if (key !== this.titlePrefix(id) || !this.stage) return
      // low-res glyph mask in screen space (ember strength)
      const s = 0.25
      const cv = document.createElement('canvas')
      cv.width = Math.ceil(this.geo.vw * s)
      cv.height = Math.ceil(this.geo.H * s)
      const ctx = cv.getContext('2d', { willReadFrequently: true })!
      const { drawTitle } = await import('./stage/titles')
      drawTitle(ctx, layout, { r: '#fff', g: '#fff' }, s, layout.rect.x, layout.rect.y)
      this.titleInfo.set(key, { layout, mask: { data: ctx.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height, scale: s } })
    })()
    this.titleBusy.set(key, p)
    await p
    this.titleBusy.delete(key)
  }

  /** The cover names layout for the welcome canvas and the poster (same fit as the title card). */
  coverNames(couple: CanvasImageSource): Promise<TitleLayout> {
    return coverNamesLayout(this.lang, this.geo, couple)
  }

  private ready(id: SceneId): boolean {
    if (!this.stage) return false
    if (!this.stage.castNow(this.castOf(id))) return false
    if (this.titleSpec(id) && !this.titleInfo.has(this.titlePrefix(id))) return false
    return true
  }

  /** Everything a look needs, made ahead and one step per task (urgent: the next frame waits for it; otherwise idle
   *  periods): the cast (decoded off-thread, uploaded, normals), the title fit, the title texture and the night plate.
   *  A frame then only draws (slot() makes a missing texture itself only as a last resort). */
  async prepare(id: SceneId, urgent = false): Promise<void> {
    const st = this.stage
    if (!st) return
    const cast = await st.loadCast(this.castOf(id), this.lang, urgent)
    if (!cast || this.stage !== st) return
    if (this.titleSpec(id)) {
      await this.ensureTitle(id, cast, urgent)
      const key = this.titleKey(id)
      const ti = this.titleInfo.get(this.titlePrefix(id))
      if (ti && !st.peekTitle(key)) {
        await slice(urgent)
        if (this.stage === st && !st.lost && this.titleInfo.get(this.titlePrefix(id)) === ti && key === this.titleKey(id) && !st.peekTitle(key))
          st.makeTitle(key, this.titlePrefix(id), () => rasterTitle(ti.layout, TIER_DPR[this.tier]))
      }
    }
    if (!st.hasPlate(this.plateKey(id))) {
      await slice(urgent)
      if (this.stage === st && !st.lost) this.plateTex(id)
    }
  }

  private titlePrefix(id: SceneId) {
    return `${id}|${this.lang}|${this.geoKey()}|`
  }

  private plateKey(id: SceneId) {
    return `${id}|${this.geoKey()}`
  }

  private scenesOf(ev: StageEval): SceneId[] {
    const s = [ev.A.scene]
    if (ev.B) s.push(ev.B.scene)
    return s
  }

  private async prepareFor(ev: StageEval, urgent = true) {
    await Promise.all(this.scenesOf(ev).map((s) => this.prepare(s, urgent)))
  }

  /** Prefetches the looks around the current beat (the next look is ready before its change starts). */
  private prefetchAround(ev: StageEval) {
    const order: SceneId[] = ['cover', 'cardGroom', 'cardBride', 'date', 'pithi', 'sangeet', 'satak', 'lagna', 'dark', 'closing']
    const cur = ev.B?.scene ?? ev.A.scene
    // once per look (and language, size, tier), not on every scrolled frame
    const k = `${cur}|${this.lang}|${this.geoKey()}|${this.tier}`
    if (k === this.prefetchKey) return
    this.prefetchKey = k
    const i = order.indexOf(cur)
    const want = [cur, order[i + 1], order[i + 2], order[i - 1]].filter(Boolean) as SceneId[]
    // each step of each look takes an idle period of its own (idle.ts), nearest look first
    for (const s of want) void this.prepare(s, false).then(() => this.invalidate())
  }

  // ---- slots ---------------------------------------------------------------------------------------------------------

  private plateTex(id: SceneId) {
    const st = this.stage!
    return st.plate(this.plateKey(id), () => paintPlate(SCENES[id], this.geo))
  }

  /** The look's title texture: made ahead by prepare(); after a tier step the old tier's texture shows until the new
   *  one is made in an idle period (a raster inside a frame was a long task mid-scroll). */
  private titleTex(id: SceneId, ti: { layout: TitleLayout }): WebGLTexture {
    const st = this.stage!
    const key = this.titleKey(id)
    const have = st.peekTitle(key)
    if (have) return have
    const old = st.titleLike(this.titlePrefix(id))
    if (old) {
      if (!this.remaking.has(key)) {
        this.remaking.add(key)
        void this.prepare(id, false).finally(() => {
          this.remaking.delete(key)
          this.invalidate()
        })
      }
      return old
    }
    return st.makeTitle(key, this.titlePrefix(id), () => rasterTitle(ti.layout, TIER_DPR[this.tier]))
  }

  private slot(lk: Look, cam: number): SlotState {
    const st = this.stage!
    const sc = SCENES[lk.scene]
    const g = this.geo
    const cast = st.castNow(sc.cast)
    const ti = this.titleInfo.get(this.titlePrefix(lk.scene))
    const rect = shotRect(sc.shot, g)
    const az = lerp(sc.key.az0, sc.key.az1, lk.key)
    const L = keyVector(az, sc.key.elev)
    const l2 = Math.hypot(L[0], L[1]) || 1
    const dpr = this.stage!.canvas.width / g.vw
    const solo = sc.shot === 'cardGroom' || sc.shot === 'cardBride'
    const cut = sc.shot === 'cardGroom' ? SET.groomCut : sc.shot === 'cardBride' ? SET.brideCut : null
    const side = sc.shot === 'cardGroom' ? 1 : -1
    const rim = sc.rim ? keyVector(sc.rim.az, 0) : null
    return {
      plate: this.plateTex(lk.scene),
      title: ti ? this.titleTex(lk.scene, ti) : st.black,
      cast: cast ? cast.tex : st.black,
      norm: st.normalFor(sc.shot === 'cardGroom' ? 'groom' : sc.shot === 'cardBride' ? 'bride' : 'couple'),
      castRect: rect,
      titleRect: ti ? ti.layout.rect : { x: 0, y: 0, w: 1, h: 1 },
      castLod: Math.max(0, Math.log2((cast?.h ?? CAST_H) / (rect.h * dpr * cam))),
      keyL: L,
      keyS: sc.key.strength,
      keyCol: hex(sc.key.color),
      rimL: rim ? [rim[0], rim[1], sc.rim!.strength] : [0, 0, 0],
      rimCol: sc.rim ? hex(sc.rim.color) : [0, 0, 0],
      titleLit: hex(sc.titleLit),
      floor: hex(sc.floor),
      look: [lk.lights, cast ? lk.cast : 0, ti ? lk.title : 0, sc.plateK * lk.plate],
      // the follow-spot pool sits well toward the key, so the cut side (his right arm, her left) is already in shadow
      // before the cut fade begins: the edge reads as the spot's curved falloff, never as a straight mask line
      spot: solo ? [rect.x + rect.w * (0.5 + 0.22 * side), rect.y + rect.h * 0.38, rect.w * 0.36, rect.h * 0.58] : [0, 0, 0, 0],
      cut: cut ? [cut[0], cut[1], 1] : [0, 1, 0],
      relight: SET.relight,
      shadowOff: [(-L[0] / l2) * 18, (-L[1] / l2) * 18],
      glide: this.glide && this.glide.scene === lk.scene && this.glide.k > 0 ? [this.glide.x, this.glide.k, 0, g.vw * 0.22] : [0, 0, 0, 0],
      flick: lk.scene === 'lagna' ? this.flick : 0,
    }
  }

  private stars(id: SceneId): Star[] {
    const k = `${id}|${this.geoKey()}|${this.lang}`
    let s = this.starCache.get(k)
    if (!s) {
      const ti = this.titleInfo.get(this.titlePrefix(id))
      s = starsFor(id, this.geo, ti?.layout.rect ?? titleBand('medium', this.geo))
      this.starCache.set(k, s)
    }
    return s
  }

  // ---- the frame -----------------------------------------------------------------------------------------------------

  private frame = (now: number) => {
    this.raf = 0
    if (this.disposed) return
    this.drawNow(now)
  }

  private runTweens(now: number) {
    for (const t of [...this.tweens]) {
      const k = clamp01((now - t.start) / t.dur)
      t.fn(k, now)
      if (k >= 1) {
        this.tweens.delete(t)
        t.done?.()
      }
    }
  }

  /** Card-to-card cut (Aarav to Priya): bars shut 120 ms, black 60 ms while the scene swaps, open 220 ms. ±2svh
   *  hysteresis; at most one black hold per 600 ms. */
  private cardFor(ev: StageEval, y: number): SceneId | null {
    if (ev.A.scene !== 'cardGroom' && ev.A.scene !== 'cardBride') {
      this.shownCard = null
      return null
    }
    const want = ev.A.scene
    if (!this.shownCard) {
      this.shownCard = want
      return want
    }
    if (want === this.shownCard) return want
    const edge = this.track.tops.priya
    const sv = this.track.sv
    const past = want === 'cardBride' ? y > edge + 2 * sv * 0 : y < edge - 2 * sv * 0
    if (!past) return this.shownCard
    const now = performance.now()
    if (this.cutSwapAt) return this.shownCard
    if (now - this.lastCut < 600) {
      this.shownCard = want
      return want
    }
    this.lastCut = now
    this.cutSwapAt = now + 120
    const target = want
    this.tween(120, (k) => (this.cutBars = 2 * SHUT(k)), () => {
      this.shownCard = target
      this.cutSwapAt = 0
      setTimeout(() => this.tween(220, (k) => (this.cutBars = 2 * (1 - ARRIVAL(k)))), 60)
      this.invalidate()
    })
    return this.shownCard
  }

  drawNow(now: number) {
    if (!this.track) return
    this.runTweens(now)
    const y = scrollY
    const ev = evaluate(y, this.track)
    // the cut between the two cards
    const card = this.cardFor(ev, y)
    if (card && card !== ev.A.scene) ev.A = { ...ev.A, scene: card }
    this.writeDom(ev, y, now)

    let more = this.tweens.size > 0 || this.cutSwapAt > 0
    if (this.stage && this.booted && !this.stage.lost) {
      const scenes = this.scenesOf(ev)
      const allReady = scenes.every((s) => this.ready(s))
      if (!allReady) {
        // keep the last frame; draw again once the look is in. If preparing settles and the look is still not ready
        // (a failed fetch, a lost race), retry on a slow timer: the clock never spins frames while waiting.
        if (!this.waiting) {
          this.waiting = true
          void this.prepareFor(ev).then(() => {
            this.waiting = false
            const now2 = evaluate(scrollY, this.track)
            if (this.scenesOf(now2).every((s) => this.ready(s))) this.invalidate()
            else {
              clearTimeout(this.retryT)
              this.retryT = window.setTimeout(this.invalidate, 400)
            }
          })
        }
      } else {
        this.drawStage(ev, now)
        more = more || this.embers.count > 0
        const dt = now - this.lastDraw
        if (this.lastDraw && dt < 100) {
          const step = this.gov.push(dt, now)
          if (step) this.stepTier(step)
        } else this.gov.reset()
        this.lastDraw = now
      }
      if (Math.abs(y - this.lastY) > 2 && (ev.B === null || ev.ring <= 0)) this.prefetchAround(ev)
    }
    this.lastY = y
    if (more) this.invalidate()
  }

  private stepTier(step: 'down' | 'up') {
    const next = (step === 'down' ? Math.max(0, this.tier - 1) : Math.min(2, this.tier + 1)) as Tier
    if (next === this.tier || !this.stage) return
    this.tier = next
    this.embers.cap = Math.round(EMBER_CAP[next] * (step === 'down' ? 0.6 : 1))
    this.stage.resize(this.geo.vw, this.geo.H, TIER_DPR[next])
    // titles re-raster at the new DPR in idle periods (their key includes the tier); the old ones show meanwhile
    this.prefetchKey = ''
  }

  private drawStage(ev: StageEval, now: number) {
    const st = this.stage!
    const g = this.geo
    const hm = handsAt('medium', g)
    const anchor: [number, number] =
      ev.anchor === 'wide' ? handsAt('wide', g) : ev.anchor === 'medium' ? hm : chestAt(ev.anchor, g)
    const A = this.slot(ev.A, ev.cam)
    const B = ev.B ? this.slot(ev.B, ev.cam) : A
    const ringOn = !!ev.B
    const hands = ev.B ? hm : anchor
    const rmax = Math.max(
      Math.hypot(hands[0], hands[1]),
      Math.hypot(g.vw - hands[0], hands[1]),
      Math.hypot(hands[0], g.H - hands[1]),
      Math.hypot(g.vw - hands[0], g.H - hands[1]),
    )
    const into = ev.burnInto ? SCENES[ev.burnInto].burn : undefined
    const thread = !!into?.thread || this.burnThread
    const core = thread ? '#FFE9B0' : into?.core ?? '#FFE9B0'
    const glow = thread ? '#FFD27A' : into?.glow ?? '#FFD27A'
    const outer = thread ? null : into?.outer ?? null
    const noiseScale = g.H * 0.5

    // embers: when the pair changes, recompute strengths; then spawn where the ring passed
    const pair = ringOn ? `${ev.A.scene}>${ev.B!.scene}|${this.geoKey()}` : ''
    if (pair !== this.pairKey) {
      this.pairKey = pair
      if (ringOn) {
        this.embers.layout(g.vw, g.H, hm, rmax, noiseScale)
        this.embers.setColors({ core, glow, outer, thread, share: into?.embers ?? 1 })
        this.embers.setStrength(this.strengthFn(ev.A, ev.B!))
        this.embers.resetRing(ev.ring)
      }
    }
    if (ringOn) this.embers.advance(ev.ring, now)

    // points: stars of A and B, then embers
    let n = 0
    const P = this.points
    const push = (s: Star, kind: number) => {
      if (n >= 560) return
      const o = n * 8
      P[o] = s.x
      P[o + 1] = s.y
      P[o + 2] = s.size
      P[o + 3] = kind
      P[o + 4] = s.color[0]
      P[o + 5] = s.color[1]
      P[o + 6] = s.color[2]
      P[o + 7] = s.a
      n++
    }
    for (const s of this.stars(ev.A.scene)) push(s, 0)
    if (ev.B) for (const s of this.stars(ev.B.scene)) push(s, 1)
    if (this.showAnchors) {
      for (const p of [hm, handsAt('wide', g)]) push({ x: p[0], y: p[1], size: 6, a: 1, color: [0, 1, 0.4] }, 2)
    }
    n += this.embers.fill(P, n, now, 600 - n)

    const fogTop = this.fogTopFor(ev)
    const ds: DrawState = {
      slots: [A, B],
      mode: ringOn ? 2 : 0,
      ring: ev.ring,
      ignite: ev.ignite,
      core: hex(core),
      glow: hex(glow),
      outer: hex(outer ?? glow),
      outerOn: outer ? 1 : 0,
      glowW: thread ? 8 : 14,
      coreW: 2,
      softW: 0.06,
      lineK: thread ? 0.85 : 1,
      cam: ev.cam,
      anchor,
      hands,
      rmax,
      fog: ev.fog,
      fogTop,
      settle: this.settle,
      grain: (this.tier === 0 ? 0.7 : 1) * this.settle,
      seed: (now % 1000) * 0.137,
      flash: this.flash,
      diya: ev.diya,
      diyaC: [g.vw / 2, 27 * g.svh],
      diyaR: [g.vw * 0.62, 24 * g.svh],
      defringe: SET.defringe,
      boost: 1,
      fade: 1,
      fogAll: ev.fogAll,
      flare: ev.B?.scene === 'lagna' ? 1 : 0,
      noiseScale,
    }
    st.draw(ds, P, n)
  }

  private fogTopFor(ev: StageEval): number {
    const g = this.geo
    if (ev.fogFrame) {
      const t = this.frameTop.get(ev.fogFrame)
      const f = ev.fogBlend ? this.frameTop.get(ev.fogBlend.from) : undefined
      if (t !== undefined) return (f !== undefined ? lerp(t, f, ev.fogBlend!.k) : t) - 56
    }
    return g.H * 0.78
  }

  /** Ember strength at a screen point: title glyphs 1, 0.12 x the cloth gate on the couple, 0.45 on open sky. */
  private strengthFn(a: Look, b: Look) {
    const st = this.stage!
    const ta = this.titleInfo.get(this.titlePrefix(a.scene))?.mask
    const tb = this.titleInfo.get(this.titlePrefix(b.scene))?.mask
    const ca = a.cast > 0 ? st.castNow(SCENES[a.scene].cast) : null
    const cb = b.cast > 0 ? st.castNow(SCENES[b.scene].cast) : null
    const rect = shotRect(SCENES[b.scene].shot, this.geo)
    const tmask = (m: TitleInfo['mask'] | undefined, x: number, y: number) => {
      if (!m) return 0
      const mx = Math.floor(x * m.scale)
      const my = Math.floor(y * m.scale)
      if (mx < 0 || my < 0 || mx >= m.w || my >= m.h) return 0
      return m.data[(my * m.w + mx) * 4 + 3] / 255
    }
    return (x: number, y: number) => {
      const u = (x - rect.x) / rect.w
      const v = (y - rect.y) / rect.h
      let alpha = 0
      let gate = 0
      if (u > 0 && v > 0 && u < 1 && v < 1) {
        const tx = Math.floor(u * THUMB.w)
        const ty = Math.floor(v * THUMB.h)
        const i = (ty * THUMB.w + tx) * 4
        const pa = ca ? ca.thumb : null
        const pb = cb ? cb.thumb : null
        const aa = pa ? pa[i + 3] / 255 : 0
        const ab = pb ? pb[i + 3] / 255 : 0
        alpha = Math.max(aa, ab)
        if (pa && pb) {
          const d = Math.hypot(pa[i] - pb[i], pa[i + 1] - pb[i + 1], pa[i + 2] - pb[i + 2]) / 255
          gate = clamp01((d - 0.1) / 0.12)
        }
      }
      const tv = Math.max(tmask(ta, x, y), tmask(tb, x, y)) * (1 - alpha)
      if (tv > 0.5) return 1
      // embers rise from the sky and the letters, almost never from the clothes (no burning-cloth image)
      if (alpha > 0.5) return 0.12 * gate
      return 0.45
    }
  }

  // ---- DOM -----------------------------------------------------------------------------------------------------------

  private writeDom(ev: StageEval, y: number, now: number) {
    const g = this.geo
    const ih = innerHeight
    // bars: open, slit on the hands, or shut at mid-screen; a cut or a jump closes them on top of the scroll state
    if (this.bars) {
      const hy = handsAt('medium', g)[1]
      const slit = slitHeight(g)
      let top = 0
      let bot = ih
      if (ev.bars > 0) {
        if (ev.barsAt === 'mid') {
          const k = ev.bars / 2
          top = lerp(0, ih / 2, k)
          bot = lerp(ih, ih / 2, k)
        } else if (ev.bars <= 1) {
          top = lerp(0, hy - slit / 2, ev.bars)
          bot = lerp(ih, hy + slit / 2, ev.bars)
        } else {
          top = lerp(hy - slit / 2, hy, ev.bars - 1)
          bot = lerp(hy + slit / 2, hy, ev.bars - 1)
        }
      }
      const cut = Math.max(this.cutBars, this.jumpBars)
      if (cut > 0) {
        const k = cut / 2
        top = Math.max(top, lerp(0, ih / 2, k))
        bot = Math.min(bot, lerp(ih, ih / 2, k))
      }
      const H = this.barH || ih + 40
      this.bars.top.style.transform = `translate3d(0, ${(top - H).toFixed(1)}px, 0)`
      this.bars.bot.style.transform = `translate3d(0, ${bot.toFixed(1)}px, 0)`
    }
    if (this.railEl) this.railEl.style.setProperty('--rail', ev.rail.toFixed(4))
    if (this.shlokaEl) this.shlokaEl.style.setProperty('--p', ev.shlokaP.toFixed(3))
    if (this.lampsEl) this.lampsEl.style.setProperty('--lamps', ev.lamps.toFixed(3))

    // frames on/off at thresholds, with ±2svh hysteresis
    const hyst = 2 * this.track.sv
    for (const [k, el] of this.frameEls) {
      const r = this.ranges[k]
      if (!r) continue
      const was = this.frameOn.get(k) ?? false
      let on = was ? y >= r[0] - hyst && y < r[1] + hyst : y >= r[0] && y < r[1]
      // the cut: Aarav's notes leave with the bars, Priya's arrive after
      if ((k === 'aaravB' || k === 'aaravT') && this.shownCard === 'cardBride') on = false
      if (on !== was) {
        this.frameOn.set(k, on)
        el.dataset.on = on ? '1' : '0'
        el.dataset.ready = '0'
        clearTimeout(this.readyTimers.get(k))
        if (on) {
          this.readyTimers.set(k, window.setTimeout(() => (el.dataset.ready = '1'), 320))
          this.onFrameOn(k, now)
        }
      }
    }
    for (const [id, el] of this.tcEls) {
      const on = this.frameOn.get(`tc-${id}` as FrameKey) ?? false
      if ((el.dataset.on === '1') !== on) el.dataset.on = on ? '1' : '0'
    }
  }

  private onFrameOn(k: FrameKey, now: number) {
    if (k === 'aaravA' || k === 'priyaA') {
      // the freeze: exposure +8%, settling back over 240 ms
      this.tween(240, (t) => (this.flash = 1 - easeOutQuad(t)))
    }
    // a poster lands (arriving from above or by a jump, not when scrolling back into it from below): the lamp passes
    const arriving = scrollY < this.ranges[k][0] + 10 * this.track.sv
    if (arriving && (k === 'date' || k === 'pithi' || k === 'sangeet' || k === 'satak' || k === 'closing')) this.lampPass(k)
    if (arriving && k === 'lagnaA') this.agni(now)
    const sound = this.hooks.sound()
    if (k === 'shlokaB') bell(sound, 440, 0.045)
    if (k === 'pithi' || k === 'sangeet' || k === 'satak' || k === 'lagnaA' || k === 'closing') bell(sound, 660, 0.05)
    void now
  }

  private calm() {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  /** The key light glides across the couple as a poster lands: a warm band carried from the key's side (left) to the
   *  far side in 1.15 s, then gone (the rest frame is the plain look; nothing runs at rest). */
  private lampPass(scene: SceneId) {
    if (this.calm()) return
    const now = performance.now()
    if (this.glide && this.glide.scene === scene && now - this.glide.at < 1500) return
    if (this.glide?.t) this.tweens.delete(this.glide.t)
    const g = this.geo
    const gl: Glide = { scene, x: -0.3 * g.vw, k: 0, t: null, at: now }
    this.glide = gl
    gl.t = this.tween(1150, (k) => {
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
      gl.x = lerp(-0.3 * this.geo.vw, 1.3 * this.geo.vw, e)
      gl.k = Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.25)
    }, () => {
      gl.k = 0
      if (this.glide === gl) this.glide = null
    })
  }

  /** The Lagna is the film's climax: when its poster lands, the agni below them flickers warm light over the couple
   *  for 1.7 s (an attack, a dance of three detuned flickers, a long release), then rests on the plain look. */
  private agni(now: number) {
    if (this.calm() || now - this.flickAt < 6000) return
    this.flickAt = now
    if (this.flickT) this.tweens.delete(this.flickT)
    const t0 = now
    this.flickT = this.tween(1700, (k, t) => {
      const s = (t - t0) / 1000
      const env = Math.min(1, k / 0.05) * (1 - clamp01((k - 0.3) / 0.7) ** 0.8)
      const n = 0.5 * Math.sin(2 * Math.PI * 7.3 * s + 1.3) + 0.3 * Math.sin(2 * Math.PI * 12.9 * s + 0.4) + 0.2 * Math.sin(2 * Math.PI * 19.7 * s + 2.1)
      this.flick = env * (0.5 + 0.5 * n) * 0.52
    }, () => {
      this.flick = 0
      this.flickT = null
    })
  }

  // ---- jumps and QA --------------------------------------------------------------------------------------------------

  /** A jump cut: bars shut (180 ms), instant scroll, the stage set to that rest (up to 600 ms for the look), bars open. */
  jumpTo(y: number, focusEl?: HTMLElement | null) {
    const go = async () => {
      this.jumping = true
      scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
      const ev = evaluate(y, this.track)
      this.shownCard = null
      await Promise.race([this.prepareFor(ev), new Promise((r) => setTimeout(r, 600))])
      this.drawNow(performance.now())
      this.tween(300, (k) => (this.jumpBars = 2 * (1 - ARRIVAL(k))))
      focusEl?.focus({ preventScroll: true })
      this.jumping = false
    }
    if (!this.booted) {
      void go()
      return
    }
    this.tween(180, (k) => (this.jumpBars = 2 * SHUT(k)), () => void go())
  }

  /** Scroll target of a picker item / deep link. */
  restOf(id: 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'gallery' | 'closing'): number {
    return at(this.track, id, id === 'gallery' ? 12 : 85)
  }

  async qaTo(p: number) {
    if (!this.qaMode) {
      this.qaMode = true
      document.documentElement.classList.add('qa-nosnap')
    }
    const max = document.documentElement.scrollHeight - innerHeight
    scrollTo({ top: p * max, behavior: 'instant' as ScrollBehavior })
    this.measure()
    const ev = evaluate(scrollY, this.track)
    this.shownCard = null
    if (this.stage) await Promise.race([this.prepareFor(ev), new Promise((r) => setTimeout(r, 5000))])
    this.drawNow(performance.now())
  }

  /** QA: jump to a beat's local position (svh) exactly, with that beat's looks resident. */
  async qaAt(id: BeatId, local: number) {
    this.measure()
    const max = document.documentElement.scrollHeight - innerHeight
    await this.qaTo(Math.min(1, at(this.track, id, local) / Math.max(1, max)))
  }

  /** Waits for the stage's first presented frame (QA after the sweep). */
  async whenBooted(ms = 5000) {
    const t0 = performance.now()
    while (!this.booted && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 50))
  }

  destroy() {
    this.disposed = true
    if (this.raf) cancelAnimationFrame(this.raf)
    removeEventListener('scroll', this.onScroll)
    removeEventListener('resize', this.onResize)
    document.removeEventListener('visibilitychange', this.onVis)
    this.root.removeEventListener('focusin', this.onFocus)
    removeEventListener('touchstart', this.onTouch)
    removeEventListener('touchend', this.onTouchEnd)
    this.ro?.disconnect()
    for (const t of this.readyTimers.values()) clearTimeout(t)
    clearTimeout(this.retryT)
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.stage?.destroy()
    this.stage = null
  }
}

export type { Rect, V3 }
