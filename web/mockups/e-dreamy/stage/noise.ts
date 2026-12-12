// One 256x256 RGBA noise tile, generated at boot from our own seeded hash (no file), tileable on every channel:
//   R  low-frequency value noise (veil billow, mist undulation, sky warp)
//   G  mid-frequency value noise (silk folds; the shader stretches it 8:1 along the fold direction)
//   B  fine value noise (the ragged swap line inside the veil core)
//   A  white noise (dither, the defocus disc's rotation)

function lattice(n: number, seed: number) {
  const g = new Float32Array(n * n)
  let s = seed >>> 0
  for (let i = 0; i < g.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    g[i] = s / 4294967296
  }
  return g
}

function valueNoise(size: number, octaves: [number, number][], seed: number): Float32Array {
  const acc = new Float32Array(size * size)
  for (const [n, w] of octaves) {
    const g = lattice(n, seed + n * 131)
    const cell = size / n
    for (let y = 0; y < size; y++) {
      const gy = y / cell
      const y0 = Math.floor(gy) % n
      const y1 = (y0 + 1) % n
      let fy = gy - Math.floor(gy)
      fy = fy * fy * (3 - 2 * fy)
      for (let x = 0; x < size; x++) {
        const gx = x / cell
        const x0 = Math.floor(gx) % n
        const x1 = (x0 + 1) % n
        let fx = gx - Math.floor(gx)
        fx = fx * fx * (3 - 2 * fx)
        const a = g[y0 * n + x0] + (g[y0 * n + x1] - g[y0 * n + x0]) * fx
        const b = g[y1 * n + x0] + (g[y1 * n + x1] - g[y1 * n + x0]) * fx
        acc[y * size + x] += (a + (b - a) * fy) * w
      }
    }
  }
  // stretch the 2nd..98th percentile to the full range
  const sorted = Float32Array.from(acc).sort()
  const lo = sorted[Math.floor(sorted.length * 0.02)]
  const hi = sorted[Math.floor(sorted.length * 0.98)]
  for (let i = 0; i < acc.length; i++) acc[i] = Math.max(0, Math.min(1, (acc[i] - lo) / (hi - lo)))
  return acc
}

export const NOISE_SIZE = 256

const CHANNELS: [number, number][][] = [
  [
    [2, 0.6],
    [4, 0.4],
  ],
  [
    [8, 0.55],
    [16, 0.3],
    [32, 0.15],
  ],
  [
    [32, 0.6],
    [64, 0.4],
  ],
]
const SEEDS = [11, 23, 37]
const parts: (Float32Array | undefined)[] = []
const part = (i: number) => (parts[i] ??= valueNoise(NOISE_SIZE, CHANNELS[i], SEEDS[i]))

/** Builds the tile one channel per idle slice during the welcome (QA, 12 Dec: built at the stage boot it was 43 ms
 *  of the boot task on a 4x-slowed CPU). */
export function prewarmNoise() {
  if (cached) return
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  const later = (fn: () => void) => (ric ? ric(fn, { timeout: 4000 }) : setTimeout(fn, 200))
  const next = (i: number) =>
    later(() => {
      if (cached) return
      if (i < 3) {
        part(i)
        next(i + 1)
      } else noiseTile()
    })
  next(0)
}

let cached: Uint8Array | null = null
export function noiseTile(): Uint8Array {
  if (cached) return cached
  const n = NOISE_SIZE
  const r = part(0)
  const g = part(1)
  const b = part(2)
  const out = new Uint8Array(n * n * 4)
  let s = 0x9e3779b9
  for (let i = 0; i < n * n; i++) {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    out[i * 4] = Math.round(r[i] * 255)
    out[i * 4 + 1] = Math.round(g[i] * 255)
    out[i * 4 + 2] = Math.round(b[i] * 255)
    out[i * 4 + 3] = (s >>> 0) & 255
  }
  cached = out
  return out
}

/** CPU lookup of a channel with REPEAT + bilinear filtering (the same as the shader's texture()). */
export function sampleNoise(ch: 0 | 1 | 2 | 3, u: number, v: number): number {
  const t = noiseTile()
  const n = NOISE_SIZE
  const x = (((u * n - 0.5) % n) + n) % n
  const y = (((v * n - 0.5) % n) + n) % n
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const x1 = (x0 + 1) % n
  const y1 = (y0 + 1) % n
  const at = (xx: number, yy: number) => t[(yy * n + xx) * 4 + ch] / 255
  const a = at(x0, y0) + (at(x1, y0) - at(x0, y0)) * fx
  const b = at(x0, y1) + (at(x1, y1) - at(x0, y1)) * fx
  return a + (b - a) * fy
}
