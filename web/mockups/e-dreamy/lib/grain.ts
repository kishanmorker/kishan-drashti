// A 128 px grain tile made at boot (procedural light and violet specks, no image file), laid over the DOM skies at
// 3% so the pastel gradients never band. The WebGL stage has its own blue-noise dither.
export function installGrain() {
  try {
    const n = 128
    const c = document.createElement('canvas')
    c.width = n
    c.height = n
    const g = c.getContext('2d')
    if (!g) return
    const img = g.createImageData(n, n)
    let s = 40503
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < n * n; i++) {
      const v = r()
      const o = i * 4
      if (v < 0.5) {
        img.data[o] = 42
        img.data[o + 1] = 30
        img.data[o + 2] = 60
      } else {
        img.data[o] = 255
        img.data[o + 1] = 250
        img.data[o + 2] = 244
      }
      img.data[o + 3] = Math.round(40 + r() * 160)
    }
    g.putImageData(img, 0, 0)
    document.documentElement.style.setProperty('--grain', `url("${c.toDataURL('image/png')}")`)
  } catch {
    /* no grain */
  }
}
