// Per-style anchors (spec section 6.1), in canvas px of the 1220x1514 couple images and the 760x1514 solo images.
// Boxes and cut lines were measured from the alpha; faces and hands by eye on a 20 px grid (about ±10 px).
// The solos are NOT plain crops: the bride's solo is the couple image scaled by about 1.11, so her solo face is
// measured on the solo itself. Every pose, prism grid, head box (face lock) and cover crop is computed from these numbers,
// so ?style=1|2|3 and the owner's future images drop in by editing this table only.
import { COUPLE_STYLE } from '../../_shared/kit'

export type Box = { x0: number; x1: number; y0: number; y1: number }
/** A cut left by splitting the couple: everything on `side` of x, from y downwards, is cut (soft alpha or partner). */
export type Cut = { side: 'L' | 'R'; x: number; y: number }
export interface Solo {
  /** Left and right of the alpha (solo px). */
  ax: [number, number]
  face: Box
  /** Top of the head, safa or veil included. */
  top: number
  cuts: Cut[]
}
export interface StyleAnchors {
  box: Box
  hands: { x: number; y: number }
  brideFace: Box
  groomFace: Box
  /** Top of the bride's head (veil) on the couple canvas. */
  brideTop: number
  solo: { groom: Solo; bride: Solo }
}

export const SOLO_SIZE = { w: 760, h: 1514 } as const

const A: Record<1 | 2 | 3, StyleAnchors> = {
  1: {
    box: { x0: 251, x1: 968, y0: 38, y1: 1490 },
    hands: { x: 655, y: 710 },
    brideFace: { x0: 425, x1: 565, y0: 225, y1: 365 },
    groomFace: { x0: 675, x1: 815, y0: 190, y1: 325 },
    brideTop: 174,
    solo: {
      groom: { ax: [191, 569], face: { x0: 275, x1: 415, y0: 190, y1: 330 }, top: 38, cuts: [{ side: 'L', x: 214, y: 420 }] },
      bride: { ax: [180, 580], face: { x0: 414, x1: 521, y0: 98, y1: 267 }, top: 38, cuts: [{ side: 'R', x: 550, y: 290 }] },
    },
  },
  2: {
    box: { x0: 255, x1: 964, y0: 38, y1: 1490 },
    hands: { x: 680, y: 690 },
    brideFace: { x0: 405, x1: 555, y0: 220, y1: 370 },
    groomFace: { x0: 680, x1: 820, y0: 170, y1: 320 },
    brideTop: 177,
    solo: {
      groom: { ax: [191, 569], face: { x0: 282, x1: 410, y0: 170, y1: 320 }, top: 38, cuts: [{ side: 'L', x: 214, y: 390 }] },
      bride: { ax: [182, 577], face: { x0: 430, x1: 530, y0: 112, y1: 262 }, top: 38, cuts: [{ side: 'R', x: 550, y: 265 }] },
    },
  },
  3: {
    box: { x0: 242, x1: 976, y0: 38, y1: 1490 },
    hands: { x: 600, y: 830 },
    brideFace: { x0: 435, x1: 560, y0: 205, y1: 350 },
    groomFace: { x0: 700, x1: 830, y0: 150, y1: 280 },
    brideTop: 169,
    solo: {
      groom: {
        ax: [179, 581],
        face: { x0: 302, x1: 425, y0: 150, y1: 297 },
        top: 38,
        // The photoreal groom also keeps a sliver of the bride's saree low on his left.
        cuts: [
          { side: 'L', x: 202, y: 500 },
          { side: 'L', x: 300, y: 1200 },
        ],
      },
      bride: { ax: [182, 577], face: { x0: 377, x1: 484, y0: 88, y1: 242 }, top: 38, cuts: [{ side: 'R', x: 551, y: 430 }] },
    },
  },
}

export const ANCHORS: StyleAnchors = A[COUPLE_STYLE]

/** Prism grid (section 6.3): seven prisms centred on the joined hands, in canvas px. */
export function prismGrid(a: StyleAnchors = ANCHORS) {
  const half = Math.max(a.hands.x - a.box.x0, a.box.x1 - a.hands.x)
  const w = (2 * half) / 7
  const x0 = a.hands.x - 3.5 * w
  return { w, x0, x1: x0 + 7 * w }
}

/** Head boxes on the couple canvas (face lock, stage 2): each head whole, from the top of the safa or veil to the
 *  neck, split between the two faces so they never overlap. `fx0..fx1` is the face itself (its middle is where the
 *  head switches look). */
export function headBoxes(a: StyleAnchors = ANCHORS) {
  const bf = a.brideFace
  const gf = a.groomFace
  const bw = bf.x1 - bf.x0
  const bh = bf.y1 - bf.y0
  const gw = gf.x1 - gf.x0
  const gh = gf.y1 - gf.y0
  const mid = (bf.x1 + gf.x0) / 2
  return {
    bride: { x0: bf.x0 - 0.5 * bw, x1: Math.min(bf.x1 + 0.5 * bw, mid), y0: a.brideTop - 14, y1: bf.y1 + 0.32 * bh, fx0: bf.x0, fx1: bf.x1 },
    groom: { x0: Math.max(gf.x0 - 0.55 * gw, mid), x1: gf.x1 + 0.55 * gw, y0: a.box.y0 - 4, y1: gf.y1 + 0.32 * gh, fx0: gf.x0, fx1: gf.x1 },
  }
}
