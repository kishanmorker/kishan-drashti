// A faint print grain shared by every field (procedural: light and dark speckles, no image file). Made once at
// start-up as two 128 px tiles: one for the dark dyes (kumkum, raat, neel, asopalav) and a lighter one for the
// light fields (haldi paper, kesar), where dark specks read much stronger. The stage layer and the paper sections
// tile them, so separately coloured worlds read as one printed card. Static: composited once, never repainted.
function tile(darkK: number): string {
  try {
    const n = 128
    const c = document.createElement('canvas')
    c.width = n
    c.height = n
    const ctx = c.getContext('2d')
    if (!ctx) return ''
    const img = ctx.createImageData(n, n)
    let s = 9137
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < n * n; i++) {
      const v = r()
      const o = i * 4
      if (v < 0.16) {
        // dark speckle (raat)
        img.data[o] = 58
        img.data[o + 1] = 6
        img.data[o + 2] = 17
        img.data[o + 3] = Math.round((10 + r() * 22) * darkK)
      } else if (v > 0.86) {
        // light speckle (panetar)
        img.data[o] = 255
        img.data[o + 1] = 244
        img.data[o + 2] = 229
        img.data[o + 3] = Math.round(8 + r() * 20)
      }
    }
    ctx.putImageData(img, 0, 0)
    return c.toDataURL('image/png')
  } catch {
    return ''
  }
}

export function installGrain() {
  const dark = tile(1)
  const light = tile(0.5)
  const r = document.documentElement.style
  if (dark) r.setProperty('--grain', `url("${dark}")`)
  if (light) r.setProperty('--grain-light', `url("${light}")`)
}
