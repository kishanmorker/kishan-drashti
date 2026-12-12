// The kanku turn (spec 6.3 and 6.4): seven prisms centred on the joined hands turn like a trivision sign as the
// kanku line crosses them. Every pixel is the old look, the new look or a foreshortened slice of one of them, so a
// turn never ghosts. Pure maths here; the engine writes the results.
import { clamp01, crease } from './ease'
import type { Layout } from './poses'
import type { Turn } from '../chapters'

export const SPAN = 1.4
export const SHADE = 0.22

/** Line positions in window px for a turn at fraction f. `xr` is +Infinity for a single line. */
export function linesAt(t: Turn, f: number, L: Layout): { xl: number; xr: number } {
  const s = L.stand
  const boxL = L.off + L.box.x0
  const gridL = L.off + s.tx + L.grid.x0 * s.s
  const gridR = L.off + s.tx + L.grid.x1 * s.s
  const handsX = L.off + L.hands.x
  const wS = L.grid.w * s.s
  const lin = (a: number, b: number, x: number) => a + (b - a) * clamp01(x)
  if (t.mode === 0) {
    const start = -2
    const end = Math.max(gridR + 0.4 * wS, L.vw + 2)
    let x: number
    if (f < 0.04) x = start
    else if (f < 0.3) x = lin(start, boxL, (f - 0.04) / 0.26)
    else if (f < 0.96) x = lin(boxL, end, (f - 0.3) / 0.66)
    else x = end
    return { xl: x, xr: Infinity }
  }
  const x0 = Math.min(0, gridL) - 2
  const xr0 = Math.max(L.vw, gridR) + 2
  let xl: number
  if (f < 0.05) xl = x0
  else if (f < 0.3) xl = lin(x0, boxL, (f - 0.05) / 0.25)
  else if (f < 0.8) xl = lin(boxL, handsX, (f - 0.3) / 0.5)
  else xl = handsX
  const xr = f < 0.05 ? xr0 : f < 0.8 ? lin(xr0, handsX, (f - 0.05) / 0.75) : handsX
  return { xl, xr }
}

export interface FaceSpec {
  /** Canvas px rect of the face. */
  left: number
  width: number
  origin: 'left' | 'right'
  look: 'old' | 'new'
}

/** The faces of a turn: two per prism (new, old), four for the hands prism of the Lagna special. */
export function facesFor(mode: 0 | 1, L: Layout): FaceSpec[] {
  const { x0, w } = L.grid
  const out: FaceSpec[] = []
  for (let i = 0; i < 7; i++) {
    const Li = x0 + i * w
    if (mode === 1 && i === 3) {
      const mid = Li + w / 2
      out.push({ left: Li - 1, width: mid - Li + 1, origin: 'left', look: 'new' })
      out.push({ left: Li - 1, width: mid - Li + 1, origin: 'right', look: 'old' })
      out.push({ left: mid, width: w / 2 + 1, origin: 'right', look: 'new' })
      out.push({ left: mid, width: w / 2 + 1, origin: 'left', look: 'old' })
      continue
    }
    const mirrored = mode === 1 && i > 3
    out.push({ left: Li - 1, width: w + 2, origin: mirrored ? 'right' : 'left', look: 'new' })
    out.push({ left: Li - 1, width: w + 2, origin: mirrored ? 'left' : 'right', look: 'old' })
  }
  return out
}

/** Crease progress c of each face pair (same order as facesFor, one value per pair). */
export function creases(mode: 0 | 1, xlC: number, xrC: number, L: Layout): number[] {
  const { x0, w } = L.grid
  const out: number[] = []
  for (let i = 0; i < 7; i++) {
    const Li = x0 + i * w
    const Ri = Li + w
    if (mode === 0) {
      out.push(crease(clamp01((xlC - Li) / (SPAN * w))))
    } else if (i < 3) {
      out.push(crease(clamp01((xlC - Li) / (SPAN * w))))
    } else if (i > 3) {
      out.push(crease(clamp01((Ri - xrC) / (SPAN * w))))
    } else {
      out.push(crease(clamp01((xlC - Li) / (0.5 * w))))
      out.push(crease(clamp01((Ri - xrC) / (0.5 * w))))
    }
  }
  return out
}
