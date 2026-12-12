// 256px tileable fbm (value noise, 4 octaves), kept as a CPU array (embers read it to know when the ring reaches
// them) and uploaded once as an R8 texture (the ring shader reads the same values). No GPU readback anywhere.

export const NOISE_N = 256

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const rng = mulberry32

let cached: { f: Float32Array; u8: Uint8Array } | null = null

export function noise(): { f: Float32Array; u8: Uint8Array } {
  if (cached) return cached
  const N = NOISE_N
  const rand = mulberry32(20270212)
  const out = new Float32Array(N * N)
  const octaves = [4, 8, 16, 32]
  let amp = 1
  let norm = 0
  for (const cells of octaves) {
    const lat = new Float32Array(cells * cells)
    for (let i = 0; i < lat.length; i++) lat[i] = rand()
    const step = N / cells
    for (let y = 0; y < N; y++) {
      const gy = y / step
      const y0 = Math.floor(gy)
      const fy = gy - y0
      const sy = fy * fy * (3 - 2 * fy)
      const r0 = (y0 % cells) * cells
      const r1 = ((y0 + 1) % cells) * cells
      for (let x = 0; x < N; x++) {
        const gx = x / step
        const x0 = Math.floor(gx)
        const fx = gx - x0
        const sx = fx * fx * (3 - 2 * fx)
        const c0 = x0 % cells
        const c1 = (x0 + 1) % cells
        const a = lat[r0 + c0] + (lat[r0 + c1] - lat[r0 + c0]) * sx
        const b = lat[r1 + c0] + (lat[r1 + c1] - lat[r1 + c0]) * sx
        out[y * N + x] += (a + (b - a) * sy) * amp
      }
    }
    norm += amp
    amp *= 0.5
  }
  // stretch to 0..1 around the mean so the ring is ragged both ways
  let mn = Infinity
  let mx = -Infinity
  for (let i = 0; i < out.length; i++) {
    out[i] /= norm
    mn = Math.min(mn, out[i])
    mx = Math.max(mx, out[i])
  }
  const u8 = new Uint8Array(N * N)
  for (let i = 0; i < out.length; i++) {
    const v = (out[i] - mn) / (mx - mn)
    out[i] = Math.round(v * 255) / 255
    u8[i] = Math.round(v * 255)
  }
  cached = { f: out, u8 }
  return cached
}

/** Bilinear, wrapping sample of the noise at texture uv (same as the GPU's LINEAR + REPEAT read). */
export function sampleNoise(f: Float32Array, u: number, v: number): number {
  const N = NOISE_N
  const x = u * N - 0.5
  const y = v * N - 0.5
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const w = (i: number) => ((i % N) + N) % N
  const a = f[w(y0) * N + w(x0)]
  const b = f[w(y0) * N + w(x0 + 1)]
  const c = f[w(y0 + 1) * N + w(x0)]
  const d = f[w(y0 + 1) * N + w(x0 + 1)]
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
}

/** The ring distance of a screen point, exactly as composite.frag computes it. */
export function ringDistance(px: number, py: number, hx: number, hy: number, rmax: number, noiseScale: number): number {
  const f = noise().f
  const r = Math.hypot(px - hx, py - hy) / rmax
  const u = px / noiseScale
  const v = py / noiseScale
  const n = 0.1 * (sampleNoise(f, u, v) - 0.5) + 0.025 * (sampleNoise(f, u * 5.3 + 0.37, v * 5.3 + 0.37) - 0.5)
  const s = Math.min(1, Math.max(0, r / 0.1))
  return r + s * s * (3 - 2 * s) * n
}
