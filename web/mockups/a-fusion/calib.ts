// Per-style anchors and tuning for the owner's couple art (measured from today's files with PIL, 11 Dec 2026).
// Everything the stage, the welcome lockup and the intros need to know about a couple image lives here, so a new
// set (or a new style) only needs a new row. u = x / 1220, v = y / 1514 on the shared couple canvas.
import { COUPLE_SIZE, COUPLE_STYLE } from '../_shared/kit'

export interface StyleCalib {
  /** Joined hands: the origin of every change and the page's centre line. */
  hands: [number, number]
  /** Top of the groom's safa and of the bride's head (v). */
  groomTop: number
  brideTop: number
  /** Feet line (v). */
  feet: number
  /** Painted bounding box (u). */
  bbox: [number, number]
  /** Horizontal extent of the safa (u), rows v 0.03-0.10: the welcome names must stay clear of it. */
  safa: [number, number]
  /** Horizontal extent of the bride's head (u). */
  brideHead: [number, number]
  /** Rim light strength, contact shadow opacity, brass band half-width (device px), brass glow, light grade. */
  rimK: number
  shadow: number
  bandPx: number
  glowK: number
  gradeK: number
  /** Solo cutouts (760x1514): column (u) beyond which the partner remnant / cut edge lives, and the face centre. */
  cut: { groom: number; bride: number }
  face: { groom: [number, number]; bride: [number, number] }
  /** Solo cutouts: horizontal extent (u) of the head (safa or veil), rows v 0-0.13, so the intro's name lockup
   *  can be sized to stay beside it. */
  head: { groom: [number, number]; bride: [number, number] }
}

const ROWS: Record<1 | 2 | 3, StyleCalib> = {
  1: {
    hands: [0.525, 0.456],
    groomTop: 0.025,
    brideTop: 0.114,
    feet: 0.983,
    bbox: [0.206, 0.793],
    safa: [0.537, 0.704],
    brideHead: [0.33, 0.49],
    rimK: 0.3,
    shadow: 0.32,
    bandPx: 2.0,
    glowK: 0.9,
    gradeK: 1.0,
    cut: { groom: 0.33, bride: 0.73 },
    face: { groom: [0.46, 0.15], bride: [0.56, 0.125] },
    head: { groom: [0.333, 0.605], bride: [0.416, 0.707] },
  },
  2: {
    hands: [0.505, 0.456],
    groomTop: 0.025,
    brideTop: 0.116,
    feet: 0.983,
    bbox: [0.209, 0.79],
    safa: [0.532, 0.695],
    brideHead: [0.34, 0.49],
    rimK: 0.15,
    shadow: 0.22,
    bandPx: 3.0,
    glowK: 0.7,
    gradeK: 0.6,
    cut: { groom: 0.33, bride: 0.73 },
    face: { groom: [0.46, 0.15], bride: [0.57, 0.125] },
    head: { groom: [0.329, 0.599], bride: [0.432, 0.722] },
  },
  3: {
    hands: [0.497, 0.558],
    groomTop: 0.025,
    brideTop: 0.112,
    feet: 0.983,
    bbox: [0.198, 0.8],
    safa: [0.558, 0.711],
    brideHead: [0.3, 0.48],
    rimK: 0.22,
    shadow: 0.3,
    bandPx: 1.5,
    glowK: 0.75,
    gradeK: 0.8,
    cut: { groom: 0.33, bride: 0.71 },
    face: { groom: [0.49, 0.14], bride: [0.52, 0.115] },
    head: { groom: [0.374, 0.621], bride: [0.384, 0.654] },
  },
}

export const CAL: StyleCalib = ROWS[COUPLE_STYLE]

/** Width / height of the couple canvas (0.806). */
export const ASPECT = COUPLE_SIZE.w / COUPLE_SIZE.h
/** Solo cutouts share the couple's height on a 760 px wide canvas. */
export const SOLO_ASPECT = 760 / 1514

/** Farthest painted corner from the hands, in box heights (aspect corrected): normalises the change front. */
export const D_MAX = (() => {
  const [hu, hv] = CAL.hands
  let m = 0
  for (const u of CAL.bbox) for (const v of [CAL.groomTop, CAL.feet]) m = Math.max(m, Math.hypot((u - hu) * ASPECT, v - hv))
  return m
})()
