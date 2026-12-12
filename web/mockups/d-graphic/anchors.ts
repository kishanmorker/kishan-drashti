// Per-style anchors (spec 6.1), in canvas px of the 1220x1514 couple images and the 760x1514 solo images. Alpha boxes
// were measured from the files (PIL getbbox on alpha). The layout reads only these numbers, so the owner's new images
// drop in by updating this table (or by matching the same canvas, pose and scale).
import { COUPLE_STYLE } from '../_shared/kit'

export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Anchors {
  /** Couple alpha box (the union of every outfit's box). */
  couple: Box
  /** Bride and groom face boxes (used for the push-in and QA). */
  faceBride: Box
  faceGroom: Box
  groom: { box: Box; /** keep x >= crop */ crop: number; face: { x: number; y: number } }
  bride: { box: Box; /** keep x <= crop */ crop: number; face: { x: number; y: number } }
  /** Keyline width in CSS px for this style's stickers. */
  keyline: number
}

const A: Record<1 | 2 | 3, Anchors> = {
  1: {
    couple: { x0: 251, y0: 38, x1: 969, y1: 1491 },
    faceBride: { x0: 425, y0: 225, x1: 565, y1: 365 },
    faceGroom: { x0: 675, y0: 190, x1: 815, y1: 325 },
    groom: { box: { x0: 191, y0: 38, x1: 569, y1: 1491 }, crop: 258, face: { x: 345, y: 265 } },
    bride: { box: { x0: 180, y0: 38, x1: 580, y1: 1491 }, crop: 532, face: { x: 440, y: 180 } },
    keyline: 3.5,
  },
  2: {
    couple: { x0: 255, y0: 38, x1: 965, y1: 1491 },
    faceBride: { x0: 405, y0: 220, x1: 555, y1: 370 },
    faceGroom: { x0: 680, y0: 170, x1: 820, y1: 320 },
    groom: { box: { x0: 191, y0: 38, x1: 569, y1: 1491 }, crop: 258, face: { x: 350, y: 250 } },
    bride: { box: { x0: 182, y0: 38, x1: 577, y1: 1491 }, crop: 532, face: { x: 430, y: 200 } },
    keyline: 3.5,
  },
  3: {
    couple: { x0: 242, y0: 38, x1: 977, y1: 1491 },
    faceBride: { x0: 435, y0: 205, x1: 560, y1: 350 },
    faceGroom: { x0: 700, y0: 150, x1: 830, y1: 280 },
    groom: { box: { x0: 179, y0: 38, x1: 581, y1: 1491 }, crop: 312, face: { x: 365, y: 225 } },
    bride: { box: { x0: 182, y0: 38, x1: 577, y1: 1491 }, crop: 532, face: { x: 450, y: 220 } },
    keyline: 3,
  },
}

export const ANCHORS: Anchors = A[COUPLE_STYLE]
/** Figure width over the box height (spec f). */
export const FIG_RATIO = (ANCHORS.couple.x1 - ANCHORS.couple.x0) / 1514
