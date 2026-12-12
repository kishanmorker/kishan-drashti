// Instance data for the points draw (8 floats each): the bokeh of every veil sits on a diagonal bandhani lattice of
// about 40 px cells, each cell a cluster of 1, 4 or 7 dots (ekdali, chaubandi, satbandi), 3-6 px and crisp (the near
// ring bokeh were removed in QA; the shader keeps their branch). Lanterns are glows, never drawn shapes.
import { TIER, type Tier } from './tiers'

export type PointsKind = 'breeze' | 'curtain' | 'cloth' | 'lantern'

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
}

export interface LatticeOpts {
  /** s range (band-local, px) */
  sHalf: number
  /** q range (px) */
  q0: number
  q1: number
  cap: number
  nearShare: number
  nearSpeed: number
  special: number
  glint: boolean
  seed: number
}

/** Cluster offsets in px for ekdali, chaubandi and satbandi. */
const CLUSTERS: [number, number][][] = [
  [[0, 0]],
  [
    [-3.6, -3.6],
    [3.6, -3.6],
    [-3.6, 3.6],
    [3.6, 3.6],
  ],
  [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3) * 5.2, Math.sin((i * Math.PI) / 3) * 5.2] as [number, number])],
]

export function lattice(o: LatticeOpts): Float32Array {
  const r = rng(o.seed)
  const out: number[][] = []
  const cell = 40
  const rowH = 34.6
  // "Remove one accessory" (QA): the near ring bokeh read as generic soap-bubble bokeh over the silk, a photo-filter
  // cliché next to the culturally specific bandhani clusters, so they are gone; the far lattice keeps its density.
  const farCap = o.cap - Math.round(o.cap * o.nearShare)
  const nearN = 0
  const far: number[][] = []
  for (let j = Math.floor(o.q0 / rowH) - 1; j <= Math.ceil(o.q1 / rowH) + 1; j++) {
    for (let i = Math.floor(-o.sHalf / cell) - 1; i <= Math.ceil(o.sHalf / cell) + 1; i++) {
      const h = r()
      if (h < 0.46) continue
      const type = h < 0.8 ? 0 : h < 0.93 ? 1 : 2
      const cs = i * cell + (j & 1 ? cell / 2 : 0)
      const cq = j * rowH
      const pri = r()
      const colour = r() < o.special ? 2 : r() < 0.5 ? 0 : 1
      for (const [dx, dy] of CLUSTERS[type]) {
        const size = type === 0 ? 3.5 + r() * 2.5 : 3 + r() * 1.2
        const glint = o.glint && r() < 1 / 12
        far.push([cs + dx, cq + dy, glint ? 6 : size, 1, r(), glint ? 2 : 0, glint ? 2 : colour, pri])
      }
    }
  }
  // keep the clusters with the highest priority (a cluster's dots share it, so clusters stay whole)
  far.sort((a, b) => b[7] - a[7])
  for (const d of far.slice(0, farCap)) out.push([d[0], d[1], d[2], d[3], d[4], d[5], d[6], 0])
  for (let k = 0; k < nearN; k++) {
    out.push([(r() * 2 - 1) * o.sHalf * 0.8, o.q0 + r() * (o.q1 - o.q0), 10 + r() * 12, 1.2 + (o.nearSpeed - 1.2) * r(), r(), 1, r() < 0.5 ? 0 : 1, 0])
  }
  return Float32Array.from(out.flat())
}

export function lanterns(n: number, H: number, seed = 91): Float32Array {
  const r = rng(seed)
  const out: number[] = []
  for (let k = 0; k < n; k++) {
    // birth offset below the screen, x across, size 18-36 px, speed 1.0-1.6x
    const x = 0.04 + r() * 0.92
    out.push(r() * H * 0.9, x, 18 + r() * 18, 1 + r() * 0.6, r(), 3, 0, 0)
  }
  return Float32Array.from(out)
}

export interface PointsBuild {
  key: string
  data: Float32Array
  count: number
}

/** Builds (and caches) the instance data for a veil kind at this viewport and tier. */
const cache = new Map<string, PointsBuild>()
export function buildPoints(kind: PointsKind, world: string, W: number, H: number, tier: Tier, special: number, nearSpeed: number): PointsBuild {
  const key = `${kind}:${world}:${Math.round(W)}x${Math.round(H)}:t${tier}`
  const hit = cache.get(key)
  if (hit) return hit
  const cap = TIER.points[tier]
  let data: Float32Array
  if (kind === 'breeze') {
    const L = 0.866 * W + 0.5 * H
    data = lattice({ sHalf: 0.34 * L, q0: -0.866 * H - 20, q1: 0.5 * W + 20, cap, nearShare: 0.12, nearSpeed, special, glint: world === 'sangeet', seed: world.length * 977 + 13 })
  } else if (kind === 'curtain') {
    data = lattice({ sHalf: 170, q0: -10, q1: H + 10, cap: Math.round(cap * 0.4), nearShare: 0.1, nearSpeed: 1.2, special, glint: false, seed: 4242 })
  } else if (kind === 'cloth') {
    data = lattice({ sHalf: 0.32 * H, q0: -W - 10, q1: 10, cap, nearShare: 0.1, nearSpeed, special, glint: false, seed: 777 })
  } else {
    data = lanterns(TIER.lanterns[tier], H)
  }
  const b: PointsBuild = { key, data, count: data.length / 8 }
  cache.set(key, b)
  return b
}
