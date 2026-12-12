// Poster fit (spec 2.2): measure the INK of a word (not its advance) with a 2D canvas at wdth 125 / wght 800, then
// scale it to a target ink width, cap its ink height and place its ink exactly. Kerning is off in both the canvas and
// the DOM, so the cluster-split poster has the same advances as the measured run.
import type { Lang } from '../copy'

export type Fam = 'gu' | 'hi'
export const famOf = (l: Lang): Fam => (l === 'hi' ? 'hi' : 'gu')
export const FONT: Record<Fam, string> = {
  gu: '"Anek Gujarati", "Anek Devanagari", system-ui, sans-serif',
  hi: '"Anek Devanagari", "Anek Gujarati", system-ui, sans-serif',
}

export interface Ink {
  /** actualBoundingBoxLeft/Right/Ascent/Descent and the advance, at 100 px. */
  l: number
  r: number
  a: number
  d: number
  adv: number
}

let ctx: CanvasRenderingContext2D | null = null
const inkCache = new Map<string, Ink>()

export function measure(text: string, fam: Fam, weight = 800, stretch: 'expanded' | 'semi-expanded' | 'normal' = 'expanded'): Ink {
  const key = `${fam}|${weight}|${stretch}|${text}`
  const hit = inkCache.get(key)
  if (hit) return hit
  if (!ctx) ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = `${weight} 100px ${FONT[fam]}`
  ctx.fontStretch = stretch
  ctx.fontKerning = 'none'
  const m = ctx.measureText(text)
  const ink: Ink = { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, adv: m.width }
  inkCache.set(key, ink)
  return ink
}

const baseCache = new Map<string, number>()
/** Baseline position from the top of a line box (line-height 1), as a fraction of the font size. */
export function baselineFrac(fam: Fam, weight = 800, stretch = '125%'): number {
  const key = `${fam}|${weight}|${stretch}`
  const hit = baseCache.get(key)
  if (hit !== undefined) return hit
  const probe = document.createElement('div')
  probe.style.cssText = `position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font:${weight} 100px/1 ${FONT[fam]};font-stretch:${stretch};font-kerning:none`
  probe.innerHTML = '<span>અક</span><i style="display:inline-block;width:0;height:0;vertical-align:baseline"></i>'
  document.body.appendChild(probe)
  const v = (probe.lastElementChild as HTMLElement).offsetTop / 100
  probe.remove()
  baseCache.set(key, v)
  return v
}

/** Drop caches (after the fonts change). */
export function resetFit() {
  inkCache.clear()
  baseCache.clear()
}

export interface Placed {
  fs: number
  /** Element left (text origin) and top (line box top), CSS px. */
  x: number
  y: number
  inkL: number
  inkR: number
  inkT: number
  inkB: number
  adv: number
}

export interface PlaceOpts {
  /** Target ink width (the font size follows from it), or a fixed font size. */
  w?: number
  fs?: number
  /** Cap on the ink height. */
  capH?: number
  /** Ink left edge, or ink right edge. */
  left?: number
  right?: number
  inkTop: number
  weight?: number
}

export function place(text: string, fam: Fam, o: PlaceOpts): Placed {
  const m = measure(text, fam, o.weight ?? 800)
  const inkW100 = Math.max(1, m.l + m.r)
  const inkH100 = Math.max(1, m.a + m.d)
  let fs = o.fs ?? (100 * (o.w ?? 300)) / inkW100
  if (o.capH) fs = Math.min(fs, (100 * o.capH) / inkH100)
  const k = fs / 100
  const inkW = inkW100 * k
  let inkL: number
  if (o.right !== undefined) inkL = o.right - inkW
  else inkL = o.left ?? 0
  const x = inkL + m.l * k
  const base = baselineFrac(fam, o.weight ?? 800)
  const y = o.inkTop + m.a * k - base * fs
  return { fs, x, y, inkL, inkR: inkL + inkW, inkT: o.inkTop, inkB: o.inkTop + inkH100 * k, adv: m.adv * k }
}

/** Stacked-line collision check (spec 2.2): how far the lower line must move down so its ink clears the upper's by
 *  `gap` px. Rasterised once per line into column profiles (the upper line's lowest ink per column, the lower line's
 *  highest), so interlocking lines are allowed wherever the glyphs themselves do not touch. */
export function stackClear(upper: { text: string; p: Placed }, lower: { text: string; p: Placed }, fam: Fam, gap = 2): number {
  const x0 = Math.floor(Math.min(upper.p.inkL, lower.p.inkL)) - 6
  const x1 = Math.ceil(Math.max(upper.p.inkR, lower.p.inkR)) + 6
  const w = Math.max(1, x1 - x0)
  const cv = document.createElement('canvas')
  const g = cv.getContext('2d', { willReadFrequently: true })!
  const profile = (t: { text: string; p: Placed }, edge: 'bottom' | 'top') => {
    const y0 = Math.floor(t.p.inkT) - 4
    const h = Math.max(1, Math.ceil(t.p.inkB - t.p.inkT) + 8)
    cv.width = w
    cv.height = h
    g.font = `800 ${t.p.fs}px ${FONT[fam]}`
    g.fontStretch = 'expanded'
    g.fontKerning = 'none'
    g.textBaseline = 'alphabetic'
    g.fillStyle = '#000'
    g.fillText(t.text, t.p.x - x0, t.p.y + baselineFrac(fam) * t.p.fs - y0)
    const d = g.getImageData(0, 0, w, h).data
    const out = new Float64Array(w).fill(NaN)
    for (let x = 0; x < w; x++) {
      if (edge === 'bottom') {
        for (let y = h - 1; y >= 0; y--) if (d[(y * w + x) * 4 + 3] > 60) { out[x] = y0 + y; break }
      } else {
        for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 60) { out[x] = y0 + y; break }
      }
    }
    return out
  }
  const ub = profile(upper, 'bottom')
  const lt = profile(lower, 'top')
  let need = 0
  for (let x = 0; x < w; x++) {
    if (Number.isNaN(lt[x])) continue
    for (let dx = -gap; dx <= gap; dx++) {
      const u = ub[x + dx]
      if (u === undefined || Number.isNaN(u)) continue
      need = Math.max(need, u + gap + 1 - lt[x])
    }
  }
  return Math.ceil(need)
}

/** The highest ink of a placed line within the columns xa..xb (CSS px), or Infinity if it has no ink there. */
export function inkTopIn(t: { text: string; p: Placed }, fam: Fam, xa: number, xb: number): number {
  const x0 = Math.floor(xa)
  const w = Math.max(1, Math.ceil(xb) - x0)
  const y0 = Math.floor(t.p.inkT) - 4
  const h = Math.max(1, Math.ceil(t.p.inkB - t.p.inkT) + 8)
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const g = cv.getContext('2d', { willReadFrequently: true })!
  g.font = `800 ${t.p.fs}px ${FONT[fam]}`
  g.fontStretch = 'expanded'
  g.fontKerning = 'none'
  g.textBaseline = 'alphabetic'
  g.fillText(t.text, t.p.x - x0, t.p.y + baselineFrac(fam) * t.p.fs - y0)
  const d = g.getImageData(0, 0, w, h).data
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) return y0 + y
  return Infinity
}

/** Overhang allowed past a screen edge. The spec allowed 3% of the ink, but on a narrow first letter that is a whole
 *  stroke: સ without its left loop reads ચ (સાતક as ચાતક), પ loses its stem, વ its right bar. QA set it to zero: posters
 *  are set flush to the edge (the ink touches it, so they still read as a bleed) and never lose a stroke. */
export function overhang(_text: string, _edge: 'left' | 'right'): number {
  return 0
}
