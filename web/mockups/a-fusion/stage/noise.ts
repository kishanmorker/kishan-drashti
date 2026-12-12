// The brush-noise texture, generated at runtime (no file): 256 x 256, one channel, tileable value noise in three
// octaves, histogram-stretched so the change front spans its full range. The shader rotates it 25 degrees and
// stretches it 2 x 9, so the front breaks into brush strokes rather than blobs.

function lattice(n: number, seed: number) {
  const g = new Float32Array(n * n)
  let s = seed >>> 0
  for (let i = 0; i < g.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    g[i] = s / 4294967296
  }
  return g
}

export function brushNoise(size = 256, seed = 7): Uint8Array {
  const octaves: [number, number][] = [
    [4, 0.52],
    [8, 0.3],
    [16, 0.18],
  ]
  const acc = new Float32Array(size * size)
  for (const [n, w] of octaves) {
    const g = lattice(n, seed + n * 31)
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
  // Histogram stretch (2nd to 98th percentile to 0..255).
  const sorted = Float32Array.from(acc).sort()
  const lo = sorted[Math.floor(sorted.length * 0.02)]
  const hi = sorted[Math.floor(sorted.length * 0.98)]
  const out = new Uint8Array(size * size)
  for (let i = 0; i < acc.length; i++) out[i] = Math.max(0, Math.min(255, Math.round(((acc[i] - lo) / (hi - lo)) * 255)))
  return out
}

/** Same lookup as the shader's texture(uNoise, uv) with REPEAT + bilinear filtering (for the spark spots). */
export function sampleNoise(tex: Uint8Array, size: number, u: number, v: number) {
  const x = (((u * size - 0.5) % size) + size) % size
  const y = (((v * size - 0.5) % size) + size) % size
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const x1 = (x0 + 1) % size
  const y1 = (y0 + 1) % size
  const a = tex[y0 * size + x0] + (tex[y0 * size + x1] - tex[y0 * size + x0]) * fx
  const b = tex[y1 * size + x0] + (tex[y1 * size + x1] - tex[y1 * size + x0]) * fx
  return (a + (b - a) * fy) / 255
}
