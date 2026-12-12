// Normals for the rest relight, computed once on the CPU from a cast's own alpha (a soft dome: distance from the
// silhouette edge, square-rooted and blurred, then Sobel). Works for any transparent cutout, so the owner's real set
// needs no depth map. Stored as RG8 (n.xy * 0.5 + 0.5).

export interface NormalMap {
  w: number
  h: number
  data: Uint8Array
}

/** Three steps (distance transform, blur, Sobel); `between` (idle.ts) is awaited between them, so each is a task of
 *  its own (together they were one 50 ms task at 4x CPU in the stage's boot). */
export async function normalsFromAlpha(
  src: CanvasImageSource,
  srcW: number,
  srcH: number,
  between: () => Promise<void> = async () => {},
  w = 160,
): Promise<NormalMap> {
  const h = Math.max(8, Math.round((w * srcH) / srcW))
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(src, 0, 0, w, h)
  const px = ctx.getImageData(0, 0, w, h).data
  const N = w * h
  const INF = 1e6
  const d = new Float32Array(N)
  for (let i = 0; i < N; i++) d[i] = px[i * 4 + 3] > 127 ? INF : 0
  // chamfer distance transform (3-4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (d[i] === 0) continue
      let v = d[i]
      if (x > 0) v = Math.min(v, d[i - 1] + 1)
      if (y > 0) v = Math.min(v, d[i - w] + 1)
      if (x > 0 && y > 0) v = Math.min(v, d[i - w - 1] + 1.4)
      if (x < w - 1 && y > 0) v = Math.min(v, d[i - w + 1] + 1.4)
      d[i] = v
    }
  await between()
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x
      if (d[i] === 0) continue
      let v = d[i]
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1)
      if (y < h - 1) v = Math.min(v, d[i + w] + 1)
      if (x < w - 1 && y < h - 1) v = Math.min(v, d[i + w + 1] + 1.4)
      if (x > 0 && y < h - 1) v = Math.min(v, d[i + w - 1] + 1.4)
      d[i] = v
    }
  await between()
  let mx = 1
  for (let i = 0; i < N; i++) if (d[i] < INF) mx = Math.max(mx, d[i])
  for (let i = 0; i < N; i++) d[i] = d[i] >= INF ? 1 : Math.sqrt(d[i] / mx)
  // two passes of a 5x5 box blur
  const tmp = new Float32Array(N)
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0
        let c = 0
        for (let k = -2; k <= 2; k++) {
          const xx = x + k
          if (xx < 0 || xx >= w) continue
          s += d[y * w + xx]
          c++
        }
        tmp[y * w + x] = s / c
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0
        let c = 0
        for (let k = -2; k <= 2; k++) {
          const yy = y + k
          if (yy < 0 || yy >= h) continue
          s += tmp[yy * w + x]
          c++
        }
        d[y * w + x] = s / c
      }
  }
  await between()
  const out = new Uint8Array(N * 2)
  const scale = w / 10
  const at = (x: number, y: number) => d[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)) / 8
      const gy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)) / 8
      let nx = -gx * scale
      let ny = -gy * scale
      const l = Math.hypot(nx, ny, 1)
      nx /= l
      ny /= l
      const i = (y * w + x) * 2
      out[i] = Math.round((nx * 0.5 + 0.5) * 255)
      out[i + 1] = Math.round((ny * 0.5 + 0.5) * 255)
    }
  return { w, h, data: out }
}
