// Porcelain grain (wow pass, 12 Dec): a barely visible paper tooth under the ink, so the pages read as printed rather
// than lit. One 256 px tile of seeded noise (ink and white specks, most of them near zero), made once after the reveal
// on a canvas and shared as the root's --grain; the paper, the turn panels, the covers, the back sheet, the page and the
// sweep paint it under their content (styles.css). Static: no animation, nothing at rest.
let made = false

export function makeGrain() {
  if (made || typeof document === 'undefined') return
  made = true
  const go = () => {
    const n = 256
    const cv = document.createElement('canvas')
    cv.width = cv.height = n
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const img = ctx.createImageData(n, n)
    const d = img.data
    let seed = 20270212
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < n * n; i++) {
      const v = rnd()
      const k = Math.abs(v - 0.5) * 2
      const o = i * 4
      const c = v < 0.5 ? [27, 31, 54] : [255, 255, 255]
      d[o] = c[0]
      d[o + 1] = c[1]
      d[o + 2] = c[2]
      d[o + 3] = Math.round(k * k * k * 255 * 0.06)
    }
    ctx.putImageData(img, 0, 0)
    cv.toBlob((b) => {
      if (b) document.documentElement.style.setProperty('--grain', `url("${URL.createObjectURL(b)}")`)
    }, 'image/png')
  }
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (ric) ric(go, { timeout: 1500 })
  else setTimeout(go, 300)
}
