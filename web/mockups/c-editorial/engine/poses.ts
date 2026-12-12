// The two poses (HERO, STAND) and the zones around the couple (spec 2.3), computed from the per-style anchors
// and the viewport. Nothing else ever moves the couple.
import { ANCHORS, prismGrid, type StyleAnchors } from '../data/anchors'

/** Canvas px to stage px: X = tx + s * x, Y = ty + s * y. */
export interface Pose {
  s: number
  tx: number
  ty: number
}

export interface Layout {
  /** Stage column width and the small-viewport height (px). */
  W: number
  H: number
  /** Window width and the column's left offset in it (desktop and landscape centre a 480 px column). */
  vw: number
  off: number
  /** px per svh. */
  svh: number
  /** Side margin and measure. */
  m: number
  M: number
  narrow: boolean
  hero: Pose
  stand: Pose
  /** STAND box on screen. */
  box: { x0: number; x1: number; y0: number; y1: number }
  hands: { x: number; y: number }
  band: { y0: number; y1: number }
  col: { x0: number; x1: number; y0: number; y1: number }
  /** The pills move to a bottom row when the column is too narrow or too short for them. */
  pillsRow: boolean
  /** Prism grid in canvas px. */
  grid: { x0: number; w: number; x1: number }
  /** Hero safa line (cover and closing). */
  heroSafa: number
}

function probe(unit: 'svh' | 'lvh'): number {
  const p = document.createElement('div')
  p.style.cssText = `position:fixed;top:0;left:0;width:1px;height:100${unit};visibility:hidden;pointer-events:none`
  document.body.appendChild(p)
  const h = p.getBoundingClientRect().height || innerHeight
  p.remove()
  return h
}
export interface Viewport {
  vw: number
  hs: number
  hl: number
}
/** Window width, 100svh and 100lvh in px. */
export function readViewport(): Viewport {
  return { vw: document.documentElement.clientWidth || innerWidth, hs: probe('svh'), hl: probe('lvh') }
}

export function heroPose(W: number, H: number, a: StyleAnchors = ANCHORS): Pose {
  const bw = a.box.x1 - a.box.x0
  const bh = a.box.y1 - a.box.y0
  const s = Math.min((0.9 * W) / bw, (0.95 * H) / bh)
  const left = (W - bw * s) / 2
  const top = 0.45 * H
  return { s, tx: left - a.box.x0 * s, ty: top - a.box.y0 * s }
}

/** STAND: box right edge at 1.012 W, feet 3% below the screen; k < 1 shrinks it for the fit rule. The feet hang
 *  from the large viewport (Hl, the URL bar retracted), so a light page never shows floating feet on Android. */
export function standPose(W: number, H: number, k = 1, Hl = H, a: StyleAnchors = ANCHORS): Pose {
  const bw = a.box.x1 - a.box.x0
  const bh = a.box.y1 - a.box.y0
  const s = Math.min((0.56 * H) / bh, (0.5 * W) / bw) * k
  return { s, tx: 1.012 * W - a.box.x1 * s, ty: Hl + 0.03 * H - a.box.y1 * s }
}

/** The smallest STAND scale factor the fit rule may use: the figure stays at least 0.46 H tall. */
export function standFloor(W: number, H: number, a: StyleAnchors = ANCHORS) {
  const bh = a.box.y1 - a.box.y0
  const bw = a.box.x1 - a.box.x0
  const s0 = Math.min((0.56 * H) / bh, (0.5 * W) / bw)
  return Math.min(1, (0.46 * H) / bh / s0)
}

export function computeLayout(vp: Viewport, standK = 1, pillsRow = false): Layout {
  const { vw, hs: H, hl: Hl } = vp
  const landscape = vw / H > 0.75
  const W = landscape ? Math.min(480, vw) : vw
  const off = Math.round((vw - W) / 2)
  const narrow = W < 400
  const m = narrow ? 16 : 20
  const a = ANCHORS
  const hero = heroPose(W, H)
  const stand = standPose(W, H, standK, Math.max(H, Hl))
  const box = {
    x0: stand.tx + a.box.x0 * stand.s,
    x1: stand.tx + a.box.x1 * stand.s,
    y0: stand.ty + a.box.y0 * stand.s,
    y1: stand.ty + a.box.y1 * stand.s,
  }
  const hands = { x: stand.tx + a.hands.x * stand.s, y: stand.ty + a.hands.y * stand.s }
  const bandTop = narrow ? 70 : 72
  return {
    W,
    H,
    vw,
    off,
    svh: H / 100,
    m,
    M: W - 2 * m,
    narrow,
    hero,
    stand,
    box,
    hands,
    band: { y0: bandTop, y1: box.y0 - 16 },
    // With the pills in a bottom row (y = H - 60), the column ends 12 px above it.
    col: { x0: m, x1: box.x0 - 14, y0: box.y0 + 28, y1: pillsRow ? H - 72 : H - 16 },
    pillsRow,
    grid: prismGrid(a),
    heroSafa: hero.ty + a.box.y0 * hero.s,
  }
}

/** CSS custom properties for the zones (px), set on the stage root. */
export function layoutVars(L: Layout): Record<string, string> {
  const px = (v: number) => `${Math.round(v * 10) / 10}px`
  return {
    '--W': px(L.W),
    '--H': px(L.H),
    '--off': px(L.off),
    '--m': px(L.m),
    '--M': px(L.M),
    '--band-top': px(L.band.y0),
    '--band-h': px(L.band.y1 - L.band.y0),
    '--col-left': px(L.col.x0),
    '--col-w': px(L.col.x1 - L.col.x0),
    '--col-top': px(L.col.y0),
    '--col-h': px(L.col.y1 - L.col.y0),
    '--hero-safa': px(L.heroSafa),
  }
}
