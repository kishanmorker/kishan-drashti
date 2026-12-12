// Stage geometry (spec section 2.3): one locked-off camera, positions in svh / % of width, measured once per resize.
import { COUPLE_SIZE } from '../_shared/kit'
import { SET } from './sets'
import type { Shot } from './scenes'
import type { Rect } from './stage/titles'

export interface Geo {
  vw: number
  /** px per 1svh / 1lvh */
  svh: number
  lvh: number
  /** canvas height (100lvh) */
  H: number
  compact: boolean
  safeTop: number
  safeBottom: number
}

let probe: HTMLDivElement | null = null
/** The widest the film gets: phones are full width, wider screens get a centred column. */
export const COL_MAX = 480

export function measureGeo(): Geo {
  if (!probe) {
    probe = document.createElement('div')
    probe.style.cssText =
      'position:fixed;left:0;top:0;width:1px;height:100svh;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);box-sizing:content-box'
    document.body.appendChild(probe)
  }
  const cs = getComputedStyle(probe)
  const svhPx = parseFloat(cs.height) || innerHeight
  probe.style.height = '100lvh'
  const lvhPx = parseFloat(getComputedStyle(probe).height) || innerHeight
  probe.style.height = '100svh'
  // desktop and tablets get a centred phone-width column (black pillars either side, like a screen in a dark room);
  // every fixed layer reads its place from --colw / --colx
  const full = document.documentElement.clientWidth || innerWidth
  const vw = Math.min(full, COL_MAX)
  document.documentElement.style.setProperty('--colw', `${vw}px`)
  document.documentElement.style.setProperty('--colx', `${Math.max(0, (full - vw) / 2)}px`)
  return {
    vw,
    svh: svhPx / 100,
    lvh: lvhPx / 100,
    H: Math.max(lvhPx, innerHeight),
    compact: vw < 380 || svhPx < 760,
    safeTop: parseFloat(cs.paddingTop) || 0,
    safeBottom: parseFloat(cs.paddingBottom) || 0,
  }
}

const SOLO = { w: 760, h: 1514 }

/** Screen rect (CSS px, unscaled camera) of the cast for a shot. */
export function shotRect(shot: Shot, g: Geo): Rect {
  if (shot === 'wide' || shot === 'medium') {
    const h = (shot === 'wide' ? 52 : 64) * g.svh
    const top = (shot === 'wide' ? 41 : 23) * g.svh
    const w = (h * COUPLE_SIZE.w) / COUPLE_SIZE.h
    return { x: (g.vw - w) / 2, y: top, w, h }
  }
  const h = (g.compact ? 76 : 82) * g.svh
  const top = (g.compact ? 18 : 16) * g.svh
  const w = (h * SOLO.w) / SOLO.h
  const c = shot === 'cardGroom' ? (g.compact ? 0.74 : 0.72) : g.compact ? 0.26 : 0.28
  return { x: c * g.vw - w / 2, y: top, w, h }
}

/** The joined hands on screen for a couple shot (the ring's origin and the kept button's centre). */
export function handsAt(shot: 'wide' | 'medium', g: Geo): [number, number] {
  const r = shotRect(shot, g)
  return [r.x + SET.hands[0] * r.w, r.y + SET.hands[1] * r.h]
}

/** Camera anchor for a card: the figure's chest (solo uv 0.5, 0.3). */
export function chestAt(shot: 'cardGroom' | 'cardBride', g: Geo): [number, number] {
  const r = shotRect(shot, g)
  return [r.x + 0.5 * r.w, r.y + 0.3 * r.h]
}

export type Band = 'medium' | 'wide' | 'cardGroom' | 'cardBride'

/** Title bands (section 2.3): medium shot and cards 8-29svh, wide shot 14.7-42svh. */
export function titleBand(b: Band, g: Geo): Rect {
  const m = g.compact ? 20 : 24
  if (b === 'wide') {
    const w = g.vw * 0.8
    return { x: (g.vw - w) / 2, y: 14.7 * g.svh, w, h: (42 - 14.7) * g.svh }
  }
  if (b === 'medium') {
    const w = g.vw * 0.92
    return { x: (g.vw - w) / 2, y: 8 * g.svh, w, h: 21 * g.svh }
  }
  const w = g.vw * 0.72 - m
  return { x: b === 'cardGroom' ? m : g.vw - m - w, y: 8 * g.svh, w, h: 21 * g.svh }
}

export const slitHeight = (g: Geo) => g.vw / 2.39
