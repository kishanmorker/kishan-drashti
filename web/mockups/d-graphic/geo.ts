// Geometry: where the couple and the solos stand (spec 2.3, 4.1, 6.2). Every number reads the per-style anchors, so any
// transparent full-body cutout on the shared canvas lands in the same place.
import { ANCHORS, FIG_RATIO } from './anchors'

export const IMG_W = 1220
export const IMG_H = 1514
export const SOLO_W = 760

export interface CBox {
  left: number
  top: number
  w: number
  h: number
  /** Image px to CSS px. */
  s: number
  figL: number
  figR: number
  figT: number
  figB: number
}

function box(s: number, left: number, top: number): CBox {
  const a = ANCHORS.couple
  return { left, top, w: IMG_W * s, h: IMG_H * s, s, figL: left + a.x0 * s, figR: left + a.x1 * s, figT: top + a.y0 * s, figB: top + a.y1 * s }
}

/** Ceremony pose: the figure right-aligned to W - 12, feet at H - 76 (shrink: column-fit step 5). */
export function ceremonyBox(W: number, H: number, shrink = 0): CBox {
  const h = Math.min(0.6 * H, (W - 190) / FIG_RATIO) * (1 - shrink)
  const s = h / IMG_H
  const a = ANCHORS.couple
  return box(s, W - 12 - a.x1 * s, H - 76 - a.y1 * s)
}

/** Cover: centred, feet at H - 18, heads tucking at most 15% into the bride line's ink. */
export function heroBox(W: number, H: number, brideInkB: number, brideInkH: number): CBox {
  const a = ANCHORS.couple
  const feet = H - 18
  const maxFig = feet - (brideInkB - 0.15 * brideInkH)
  let s = Math.min(maxFig / (a.y1 - a.y0), (0.66 * H) / IMG_H)
  s = Math.max(s, (0.4 * H) / IMG_H)
  const cx = W / 2 - ((a.x0 + a.x1) / 2) * s
  return box(s, cx, feet - a.y1 * s)
}

/** Closing: centred, 50% of H (46% under 780 tall), feet at 0.66 H (0.64 H). */
export function closingBox(W: number, H: number): CBox {
  const small = H < 780
  const s = ((small ? 0.46 : 0.5) * H) / IMG_H
  const a = ANCHORS.couple
  const feet = (small ? 0.64 : 0.66) * H
  return box(s, W / 2 - ((a.x0 + a.x1) / 2) * s, feet - a.y1 * s)
}

export interface SoloPlace {
  s: number
  left: number
  top: number
  w: number
  h: number
  /** The person's visible inner edge (the column starts 24 px beyond it). */
  inner: number
  /** Push-in origin (the face), CSS px relative to the image box. */
  ox: number
  oy: number
}

/** Introductions: the crop line sits 2 px beyond the outer screen edge; the safa top at 62% of the name's ink. */
export function soloPlace(who: 'groom' | 'bride', W: number, H: number, nameInkTop: number, nameInkH: number): SoloPlace {
  const A = who === 'groom' ? ANCHORS.groom : ANCHORS.bride
  const cmin = W < 400 ? 172 : Math.max(196, 0.5 * W)
  const wv = who === 'groom' ? A.box.x1 - A.crop + 40 : A.crop - A.box.x0 + 40
  const s = Math.min((1.16 * H) / IMG_H, (W - 16 - cmin - 24) / wv)
  const left = who === 'groom' ? -2 - A.crop * s : W + 2 - A.crop * s
  const top = nameInkTop + 0.62 * nameInkH - A.box.y0 * s
  const inner = who === 'groom' ? left + A.box.x1 * s : left + A.box.x0 * s
  return { s, left, top, w: SOLO_W * s, h: IMG_H * s, inner, ox: A.face.x * s, oy: A.face.y * s }
}

/** Small viewport height in CSS px (the svh unit), measured once per resize. */
export function svhPx(): number {
  const d = document.createElement('div')
  d.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100svh;visibility:hidden;pointer-events:none'
  document.body.appendChild(d)
  const h = d.getBoundingClientRect().height || innerHeight
  d.remove()
  return h
}
