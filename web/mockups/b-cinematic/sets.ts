// Per-style records for the couple set (spec section 6.1). When the owner's own set arrives, add one record:
// the stage reads only alpha, pixel differences and these anchors, so any transparent full-body set with one pose works.
import { COUPLE_STYLE } from '../_shared/kit'

export interface StyleSet {
  /** The joined hands, in uv of the couple canvas (every ring and the kept wave start here). */
  hands: [number, number]
  /** Fade across the cut side of the solo cutouts (solo uv x: alpha 1 at `from`, 0 at `to`); null for real solo renders. */
  groomCut: [number, number] | null
  brideCut: [number, number] | null
  /** Strength of the rest relight (0..1). */
  relight: number
  /** Watercolour washes: darken low-alpha edges so no pale halo shows on the night. */
  defringe: number
  /** False if the owner's outfit edits do not line up: the cast then swaps behind closed bars, never inside the ring. */
  alignedSet: boolean
}

export const SETS: Record<1 | 2 | 3, StyleSet> = {
  1: { hands: [0.515, 0.465], groomCut: [0.34, 0.27], brideCut: [0.68, 0.745], relight: 0.5, defringe: 0, alignedSet: true },
  2: { hands: [0.535, 0.455], groomCut: [0.34, 0.27], brideCut: [0.68, 0.745], relight: 0.35, defringe: 0.4, alignedSet: true },
  3: { hands: [0.5, 0.56], groomCut: [0.37, 0.3], brideCut: [0.68, 0.745], relight: 0.45, defringe: 0, alignedSet: true },
}

export const SET: StyleSet = SETS[COUPLE_STYLE]
