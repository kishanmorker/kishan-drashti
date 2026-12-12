// Giant poster-voice titles (Anek, wght 780): fitted per word from the five width instances (never animated),
// rasterised once per language into the stage (R = giant word, G = kicker / સંગ), and checked so the couple hides at
// most 15% of the glyphs. Gujarati is never split by code point (word splits use Intl.Segmenter).
import type { LangCode } from '@/components/LanguageSelect'
import { posterFamily, words } from '../copy'

export type Stretch = 'condensed' | 'semi-condensed' | 'normal' | 'semi-expanded' | 'expanded'
const STRETCHES: Stretch[] = ['expanded', 'semi-expanded', 'normal', 'semi-condensed', 'condensed']
export const STRETCH_PCT: Record<Stretch, number> = {
  condensed: 75,
  'semi-condensed': 87.5,
  normal: 100,
  'semi-expanded': 112.5,
  expanded: 125,
}
const WEIGHT = 780

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface TitleLine {
  text: string
  size: number
  stretch: Stretch
  /** Left edge of the ink box and the baseline, in CSS px relative to the raster rect. */
  x: number
  baseline: number
  ch: 'r' | 'g'
}

export interface TitleLayout {
  rect: Rect
  lines: TitleLine[]
  family: string
}

export type TitleSpec =
  | { kind: 'word'; text: string }
  | { kind: 'names'; a: string; conj: string; b: string }
  | { kind: 'card'; kicker: string; name: string; align: 'left' | 'right' }

let mctx: CanvasRenderingContext2D | null = null
function ctx2d(): CanvasRenderingContext2D {
  if (!mctx) mctx = document.createElement('canvas').getContext('2d')!
  return mctx
}

function setFont(ctx: CanvasRenderingContext2D, size: number, stretch: Stretch, family: string) {
  ctx.font = `${WEIGHT} ${size}px "${family}"`
  try {
    ;(ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = stretch
  } catch {
    // older engines: width 100 only
  }
}

interface Ink {
  w: number
  asc: number
  desc: number
  left: number
}

// The fit asks the same questions on every trial (five width instances at size 100, for each line or split): one
// shaping per text, font and size (the trials used to re-shape them all, hundreds of measureText calls per title).
const inks = new Map<string, Ink>()
if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', () => inks.clear())

function ink(text: string, size: number, stretch: Stretch, family: string): Ink {
  const key = `${family}|${stretch}|${size}|${text}`
  const have = inks.get(key)
  if (have) return have
  const ctx = ctx2d()
  setFont(ctx, size, stretch, family)
  const m = ctx.measureText(text)
  const r = { w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, asc: m.actualBoundingBoxAscent, desc: m.actualBoundingBoxDescent, left: m.actualBoundingBoxLeft }
  if (inks.size > 4000) inks.clear()
  inks.set(key, r)
  return r
}

/** Largest size (and its width instance) at which `lines` fit maxW wide and stack into maxH (gap = 0.07 size). */
function fitLines(lines: string[], maxW: number, maxH: number, family: string, scales: number[] = []): { size: number; stretch: Stretch } {
  let best = { size: 0, stretch: 'normal' as Stretch }
  for (const st of STRETCHES) {
    let w = 0
    let h = 0
    lines.forEach((t, i) => {
      const k = scales[i] ?? 1
      const m = ink(t, 100 * k, st, family)
      w = Math.max(w, m.w)
      h += m.asc + m.desc
    })
    h += (lines.length - 1) * 7
    const size = Math.min((maxW / w) * 100, (maxH / h) * 100)
    if (size > best.size * 1.01) best = { size, stretch: st }
  }
  return best
}

function stackLines(
  texts: string[],
  size: number,
  stretch: Stretch,
  family: string,
  rect: Rect,
  align: 'center' | 'left' | 'right',
  chs: ('r' | 'g')[],
  scales: number[],
  vAlign: 'center' | 'top' | 'bottom' = 'center',
): TitleLine[] {
  const inks = texts.map((t, i) => ink(t, size * (scales[i] ?? 1), stretch, family))
  const gap = 0.07 * size
  const total = inks.reduce((s, m) => s + m.asc + m.desc, 0) + gap * (texts.length - 1)
  let y = vAlign === 'top' ? 0 : vAlign === 'bottom' ? rect.h - total : (rect.h - total) / 2
  return texts.map((text, i) => {
    const m = inks[i]
    const x = align === 'center' ? (rect.w - m.w) / 2 : align === 'left' ? 0 : rect.w - m.w
    const line: TitleLine = { text, size: size * (scales[i] ?? 1), stretch, x: x + m.left, baseline: y + m.asc, ch: chs[i] ?? 'r' }
    y += m.asc + m.desc + gap
    return line
  })
}

/** Lays out one title in its band. `occluder(layout)` returns the share of glyph pixels hidden by the cast (0..1). */
export function layoutTitle(
  spec: TitleSpec,
  band: Rect,
  lang: LangCode,
  occluder?: (l: TitleLayout) => number,
  maxHidden = 0.15,
  worst?: (l: TitleLayout) => number,
): TitleLayout {
  const it = fitSteps(spec, band, lang, occluder, maxHidden, worst)
  let r = it.next()
  while (!r.done) r = it.next()
  return r.value
}

/** The same fit with `between` awaited before every trial (each trial rasterises the layout against the cast's
 *  alpha): one trial per task instead of a dozen in one (idle.ts). */
export async function layoutTitleSliced(
  spec: TitleSpec,
  band: Rect,
  lang: LangCode,
  occluder: (l: TitleLayout) => number,
  maxHidden: number,
  worst: (l: TitleLayout) => number,
  between: () => Promise<void>,
): Promise<TitleLayout> {
  const it = fitSteps(spec, band, lang, occluder, maxHidden, worst)
  let r = it.next()
  while (!r.done) {
    await between()
    r = it.next()
  }
  return r.value
}

function* fitSteps(
  spec: TitleSpec,
  band: Rect,
  lang: LangCode,
  occluder?: (l: TitleLayout) => number,
  maxHidden = 0.15,
  worst?: (l: TitleLayout) => number,
): Generator<void, TitleLayout, void> {
  const family = posterFamily(lang)
  const make = (shrink: number, raise: number): TitleLayout => {
    if (spec.kind === 'names') {
      const texts = [spec.a, spec.conj, spec.b]
      const scales = [1, 0.36, 1]
      const fit = fitLines(texts, band.w, band.h, family, scales)
      const size = fit.size * shrink
      const rect = { ...band, y: band.y - raise }
      return { rect, family, lines: stackLines(texts, size, fit.stretch, family, rect, 'center', ['r', 'g', 'r'], scales) }
    }
    if (spec.kind === 'card') {
      const fit = fitLines([spec.kicker, spec.name], band.w, band.h, family, [0.3, 1])
      const size = fit.size * shrink
      const rect = { ...band, y: band.y - raise }
      const lines = stackLines([spec.kicker, spec.name], size, fit.stretch, family, rect, spec.align, ['g', 'r'], [0.3, 1], 'bottom')
      // kicker sits at the name's top left (for her too: her name is right-aligned, the honorific starts where it starts)
      lines[0].x = lines[1].x - ink(spec.name, size, fit.stretch, family).left + ink(spec.kicker, size * 0.3, fit.stretch, family).left
      return { rect, family, lines }
    }
    // a word or a phrase: one line, or two balanced lines when one would be small
    const one = fitLines([spec.text], band.w, band.h, family)
    let texts = [spec.text]
    let fit = one
    const ws = words(spec.text, lang).map((w) => w)
    if (one.size < band.h * 0.55 && ws.length > 1) {
      // two lines: among the splits that fit nearly as large as the best, take the most balanced pair of widths
      const cands: { t: string[]; f: { size: number; stretch: Stretch }; d: number }[] = []
      for (let i = 1; i < ws.length; i++) {
        const a = ws.slice(0, i).join('').trim()
        const b = ws.slice(i).join('').trim()
        const f = fitLines([a, b], band.w, band.h, family)
        const wa = ink(a, 100, f.stretch, family).w
        const wb = ink(b, 100, f.stretch, family).w
        cands.push({ t: [a, b], f, d: Math.abs(wa - wb) / Math.max(wa, wb) })
      }
      const top = Math.max(...cands.map((x) => x.f.size))
      const pick = cands.filter((x) => x.f.size >= top * 0.9).sort((x, y) => x.d - y.d)[0]
      if (pick && pick.f.size > one.size * 1.04) {
        texts = pick.t
        fit = pick.f
      }
    }
    const size = fit.size * shrink
    const rect = { ...band, y: band.y - raise }
    // two lines hug the band top, so the second line stays clear of the heads
    return { rect, family, lines: stackLines(texts, size, fit.stretch, family, rect, 'center', texts.map(() => 'r'), [], texts.length > 1 ? 'top' : 'center') }
  }
  let layout = make(1, 0)
  if (!occluder) return layout
  yield
  // a second line sits nearer the heads: it may lose less (a whole glyph of a two-line title is too much)
  // a two-line title's second line sits nearest the heads: there no single letter may lose more than 12% of its ink
  // (a share of the whole title hides a conjunct like ધ્ય too easily)
  // (a card's name is the freeze-frame title: no letter of it may sink behind the head either, at 10%)
  const twoLines = spec.kind === 'word' && layout.lines.length > 1
  const perGlyph = twoLines ? 0.12 : spec.kind === 'card' ? 0.1 : 0
  const hidden = (l: TitleLayout) => (perGlyph && worst ? Math.max(occluder(l), worst(l) * (maxHidden / perGlyph)) : occluder(l))
  let shrink = 1
  for (let i = 0; i < (twoLines ? 10 : 6) && hidden(layout) > maxHidden; i++) {
    shrink *= 0.96
    layout = make(shrink, 0)
    yield
  }
  // still too hidden: raise toward the band top (at most 5% of the band, so nothing slides under the matte band)
  let raise = 0
  for (let i = 0; i < 2 && hidden(layout) > maxHidden; i++) {
    raise += band.h * 0.025
    layout = make(shrink, raise)
    yield
  }
  return layout
}

/** Draws a layout into a 2D context at the rect's origin. `rg`: word in red, kicker in green on black (for RG8). */
export function drawTitle(
  ctx: CanvasRenderingContext2D,
  l: TitleLayout,
  colors: { r: string | CanvasGradient; g: string | CanvasGradient },
  scale: number,
  ox = 0,
  oy = 0,
) {
  ctx.save()
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  for (const line of l.lines) {
    setFont(ctx, line.size * scale, line.stretch, l.family)
    ctx.fillStyle = line.ch === 'r' ? colors.r : colors.g
    ctx.fillText(line.text, (ox + line.x) * scale, (oy + line.baseline) * scale)
  }
  ctx.restore()
}

/** RG raster (opaque black background so coverage lives in the channels, not in alpha). */
export function rasterTitle(l: TitleLayout, dpr: number): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.ceil(l.rect.w * dpr))
  cv.height = Math.max(1, Math.ceil(l.rect.h * dpr))
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, cv.width, cv.height)
  ctx.globalCompositeOperation = 'lighter'
  drawTitle(ctx, l, { r: '#ff0000', g: '#00ff00' }, dpr)
  return cv
}

/** Share of glyph pixels (layout at 1/4 scale) that fall under the cast alpha (> 0.5). */
export function occlusionShare(l: TitleLayout, castMask: { data: Uint8ClampedArray; w: number; h: number; scale: number }): number {
  const s = castMask.scale
  const cv = document.createElement('canvas')
  const w = Math.max(1, Math.ceil(l.rect.w * s))
  const h = Math.max(1, Math.ceil(l.rect.h * s))
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  drawTitle(ctx, l, { r: '#fff', g: '#fff' }, s)
  const g = ctx.getImageData(0, 0, w, h).data
  let tot = 0
  let hid = 0
  const ox = Math.round(l.rect.x * s)
  const oy = Math.round(l.rect.y * s)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (g[(y * w + x) * 4 + 3] < 128) continue
      tot++
      const mx = ox + x
      const my = oy + y
      if (mx < 0 || my < 0 || mx >= castMask.w || my >= castMask.h) continue
      if (castMask.data[(my * castMask.w + mx) * 4 + 3] > 127) hid++
    }
  return tot ? hid / tot : 0
}

/** The worst hidden share among glyph-sized bins of each line (bins with little ink are ignored). */
export function occlusionWorst(l: TitleLayout, castMask: { data: Uint8ClampedArray; w: number; h: number; scale: number }): number {
  const s = castMask.scale
  const cv = document.createElement('canvas')
  const w = Math.max(1, Math.ceil(l.rect.w * s))
  const h = Math.max(1, Math.ceil(l.rect.h * s))
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  drawTitle(ctx, l, { r: '#fff', g: '#fff' }, s)
  const g = ctx.getImageData(0, 0, w, h).data
  const ox = Math.round(l.rect.x * s)
  const oy = Math.round(l.rect.y * s)
  let worst = 0
  for (const line of l.lines) {
    if (line.ch !== 'r') continue
    const y0 = Math.max(0, Math.floor((line.baseline - 0.85 * line.size) * s))
    const y1 = Math.min(h, Math.ceil((line.baseline + 0.3 * line.size) * s))
    const bw = Math.max(2, Math.round(0.45 * line.size * s))
    for (let bx = 0; bx < w; bx += bw) {
      let ink = 0
      let hid = 0
      for (let y = y0; y < y1; y++)
        for (let x = bx; x < Math.min(w, bx + bw); x++) {
          if (g[(y * w + x) * 4 + 3] < 128) continue
          ink++
          const mx = ox + x
          const my = oy + y
          if (mx < 0 || my < 0 || mx >= castMask.w || my >= castMask.h) continue
          if (castMask.data[(my * castMask.w + mx) * 4 + 3] > 127) hid++
        }
      if (ink > 0.12 * bw * (y1 - y0)) worst = Math.max(worst, hid / ink)
    }
  }
  return worst
}

/** Loads the poster voice for exactly these strings (both scripts when needed). */
export async function loadPosterFont(lang: LangCode, texts: string[]) {
  if (!document.fonts?.load) return
  const fam = posterFamily(lang)
  const all = texts.join(' ')
  try {
    await Promise.all([
      document.fonts.load(`${WEIGHT} 120px "${fam}"`, all),
      document.fonts.load(`400 18px "${fam}"`, all),
    ])
  } catch {
    // the system font stands in
  }
}
