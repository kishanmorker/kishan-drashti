// Per-style anchors (spec 6.1). Couple values are fractions of the 1220x1514 canvas (u across, v down); solo values
// are fractions of the 760x1514 solo canvas. The design reads only these numbers, so a new couple set (any style,
// same pose across ceremonies) only needs its anchors re-measured; nothing else changes.
import { COUPLE_STYLE } from '../_shared/kit'

export interface SoloAnchors {
  face: [number, number]
  faceH: number
  cutU: number
  cutFromV: number
  farU: number
  /** Photoreal groom: fade alpha across u0 -> u1 for v >= v0 (his sliver of her saree dissolves into the light). */
  cutFade: [number, number, number] | null
}

export interface StyleAnchors {
  bboxU: [number, number]
  safaV: number
  feetV: number
  hands: [number, number]
  brideFace: [number, number]
  groomFace: [number, number]
  splitU: number
  wrap: number
  groom: SoloAnchors
  bride: SoloAnchors
}

const A: Record<1 | 2 | 3, StyleAnchors> = {
  1: {
    bboxU: [0.207, 0.793],
    safaV: 0.026,
    feetV: 0.983,
    hands: [0.52, 0.45],
    brideFace: [0.4, 0.21],
    groomFace: [0.61, 0.17],
    splitU: 0.5,
    wrap: 0.25,
    groom: { face: [0.46, 0.17], faceH: 0.095, cutU: 0.251, cutFromV: 0.25, farU: 0.747, cutFade: null },
    bride: { face: [0.62, 0.11], faceH: 0.1, cutU: 0.758, cutFromV: 0.2, farU: 0.238, cutFade: null },
  },
  2: {
    bboxU: [0.21, 0.79],
    safaV: 0.026,
    feetV: 0.983,
    hands: [0.54, 0.44],
    brideFace: [0.4, 0.19],
    groomFace: [0.57, 0.15],
    splitU: 0.49,
    wrap: 0.15,
    groom: { face: [0.46, 0.16], faceH: 0.095, cutU: 0.251, cutFromV: 0.25, farU: 0.747, cutFade: null },
    bride: { face: [0.64, 0.115], faceH: 0.1, cutU: 0.758, cutFromV: 0.2, farU: 0.241, cutFade: null },
  },
  3: {
    bboxU: [0.199, 0.8],
    safaV: 0.026,
    feetV: 0.983,
    hands: [0.49, 0.56],
    brideFace: [0.39, 0.19],
    groomFace: [0.59, 0.13],
    splitU: 0.48,
    wrap: 0.25,
    groom: { face: [0.46, 0.15], faceH: 0.1, cutU: 0.236, cutFromV: 0.33, farU: 0.763, cutFade: [0.33, 0.26, 0.3] },
    bride: { face: [0.585, 0.11], faceH: 0.1, cutU: 0.758, cutFromV: 0.3, farU: 0.241, cutFade: null },
  },
}

export const ANCHORS: StyleAnchors = A[COUPLE_STYLE]
export const STYLE = COUPLE_STYLE
