// The welcome's held veil (spec 3 and 6.5), baked ONCE into a plain 2D canvas so the kit's dom-snapshot can paint it
// into the sweep's pictures. Since stage 2 it is the same sheer organza the shader draws: a light sheet (about a third
// of the light over the couple, so they are recognisable at first sight: softly veiled, never erased), soft drape
// folds along the breeze, one broad sheen, fine sequins on a bandhani (kodi) lattice (never over the faces), and a
// crisp pearl hem on its trailing (lower-left) edge. The cover's copy is baked larger than the screen (to the
// left and below), so when it drifts off along the breeze only that hem crosses the couple, never a canvas edge.

export interface BakeOpts {
  W: number
  H: number
  dpr: number
  /** couple box in CSS px */
  box: { x: number; y: number; w: number; h: number }
  core: string
  /** kept for the owner's petal slot; the baked veil no longer draws the bandhani clusters (stage 2) */
  dots: [string, string, string]
  /** the sequins' colour */
  spark: string
  /** no dots above this y (the blessing, the names and the language links stay clean) */
  clearTop?: number
  /** extra canvas to the left and below the screen (CSS px), for the drift */
  padL?: number
  padB?: number
}

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** The canvas padding the drifting copy needs: the screen's projection on the breeze, to the left and below. */
export function driftPad(W: number, H: number): { padL: number; padB: number } {
  return { padL: Math.ceil(0.44 * H + 8), padB: Math.ceil(0.44 * W + 8) }
}

export function bakeVeil(canvas: HTMLCanvasElement, o: BakeOpts) {
  const { W, H, dpr } = o
  const padL = o.padL ?? 0
  const padB = o.padB ?? 0
  canvas.width = Math.round((W + padL) * dpr)
  canvas.height = Math.round((H + padB) * dpr)
  const g = canvas.getContext('2d')
  if (!g) return
  g.setTransform(dpr, 0, 0, dpr, padL * dpr, 0)
  g.clearRect(-padL, 0, W + padL, H + padB)
  // breeze frame: s along the breeze (0 at the screen's lower-left corner), q across it
  const sOf = (x: number, y: number) => 0.866 * x + 0.5 * (H - y)
  const sHem = -6
  // the cloth exists only on the near side of its hem
  g.save()
  {
    // a big polygon: the half-plane s >= sHem, clipped to the canvas
    const far = 4000
    const px = 0.866
    const py = -0.5
    const ox = sHem * px
    const oy = H + sHem * py
    g.beginPath()
    g.moveTo(ox - py * far, oy + px * far)
    g.lineTo(ox + py * far, oy - px * far)
    g.lineTo(ox + py * far + px * far, oy - px * far + py * far)
    g.lineTo(ox - py * far + px * far, oy + px * far + py * far)
    g.closePath()
    g.clip()
  }
  // 1. a sheer base and a little more light over the couple (about a third over their faces)
  g.fillStyle = rgba(o.core, 0.16)
  g.fillRect(-padL, 0, W + padL, H + padB)
  const cx = o.box.x + o.box.w * 0.5
  const cy = o.box.y + o.box.h * 0.42
  const R = o.box.h * 0.7
  const rad = g.createRadialGradient(cx, cy, 0, cx, cy, R)
  rad.addColorStop(0, rgba(o.core, 0.2))
  rad.addColorStop(0.55, rgba(o.core, 0.15))
  rad.addColorStop(0.85, rgba(o.core, 0.06))
  rad.addColorStop(1, rgba(o.core, 0))
  g.fillStyle = rad
  g.fillRect(-padL, 0, W + padL, H + padB)
  // 2. soft drape folds along the breeze (30 degrees, lower left to upper right), light crests and lilac troughs
  const r = rng(2027)
  const L = Math.hypot(W + padL, H + padB) * 1.4
  g.save()
  g.translate(W / 2, H / 2)
  g.rotate(-Math.PI / 6)
  for (let k = 0; k < 26; k++) {
    const q = (r() - 0.5) * L
    const wdt = 34 + r() * 96
    const a = 0.05 + r() * 0.09
    const lg = g.createLinearGradient(0, q - wdt / 2, 0, q + wdt / 2)
    lg.addColorStop(0, 'rgba(255,255,255,0)')
    lg.addColorStop(0.5, `rgba(255,255,255,${a.toFixed(3)})`)
    lg.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = lg
    g.fillRect(-L / 2, q - wdt / 2, L, wdt)
    if (k % 2 === 0) {
      const sh = g.createLinearGradient(0, q + wdt / 2, 0, q + wdt * 1.2)
      sh.addColorStop(0, 'rgba(120,100,170,0)')
      sh.addColorStop(0.5, 'rgba(120,100,170,0.055)')
      sh.addColorStop(1, 'rgba(120,100,170,0)')
      g.fillStyle = sh
      g.fillRect(-L / 2, q + wdt / 2, L, wdt * 0.7)
    }
  }
  // 3. one broad sheen across the lower half (away from the faces)
  {
    const qS = (cy + o.box.h * 0.34 - H / 2) * 0.866
    const wS = 150
    const sg = g.createLinearGradient(0, qS - wS / 2, 0, qS + wS / 2)
    sg.addColorStop(0, 'rgba(255,253,248,0)')
    sg.addColorStop(0.5, 'rgba(255,253,248,0.16)')
    sg.addColorStop(1, 'rgba(255,253,248,0)')
    g.fillStyle = sg
    g.fillRect(-L / 2, qS - wS / 2, L, wS)
  }
  g.restore()
  // 4. sequins: four fine dots round a centre (a kodi) on a lattice in the breeze frame
  const faceC = [o.box.x + o.box.w * 0.5, o.box.y + o.box.h * 0.2]
  const faceR = [o.box.w * 0.4, o.box.h * 0.17]
  {
    const cell = 15
    const rs = rng(77)
    const ang = -Math.PI / 6
    const ca = Math.cos(ang)
    const sa = Math.sin(ang)
    const span = Math.ceil(L / cell)
    for (let j = -span; j <= span; j++) {
      for (let i = -span; i <= span; i++) {
        const h = rs()
        const j1 = rs()
        const j2 = rs()
        if (h < 0.7) continue
        const lx = (i + 0.5 + (j1 - 0.5) * 0.45) * cell
        const ly = (j + 0.5 + (j2 - 0.5) * 0.45) * cell
        const x = W / 2 + lx * ca - ly * sa
        const y = H / 2 + lx * sa + ly * ca
        if (x < -padL - 4 || x > W + 4 || y < -4 || y > H + padB + 4) continue
        if (o.clearTop && y < o.clearTop) continue
        if (sOf(x, y) < sHem + 3) continue
        // the faces stay clear of sequins (they read as specks on a portrait)
        const fx = (x - faceC[0]) / faceR[0]
        const fy = (y - faceC[1]) / faceR[1]
        if (fx * fx + fy * fy < 1) continue
        const a = 0.42 + 0.4 * rs()
        const col = h > 0.93 ? '#FFFFFF' : h > 0.85 ? '#E8B54A' : o.spark
        g.fillStyle = rgba(col, a)
        if (h > 0.96) {
          g.beginPath()
          g.arc(x, y, 1.05, 0, Math.PI * 2)
          g.fill()
          continue
        }
        for (const [dx, dy] of [
          [2.3, 0],
          [-2.3, 0],
          [0, 2.3],
          [0, -2.3],
        ]) {
          g.beginPath()
          g.arc(x + dx * ca - dy * sa, y + dx * sa + dy * ca, 0.9, 0, Math.PI * 2)
          g.fill()
        }
      }
    }
  }
  g.restore()
  // 6. the hem: a crisp pearl line on the trailing edge, a breath of light inside it, a whisper of shade outside
  {
    const px = 0.866
    const py = -0.5
    const line = (off: number, width: number, style: string) => {
      const ox = (sHem + off) * px
      const oy = H + (sHem + off) * py
      const far = 4000
      g.strokeStyle = style
      g.lineWidth = width
      g.beginPath()
      g.moveTo(ox - py * far, oy + px * far)
      g.lineTo(ox + py * far, oy - px * far)
      g.stroke()
    }
    line(-2.2, 3, 'rgba(90,70,130,0.07)')
    line(5, 9, 'rgba(255,253,248,0.12)')
    line(0.8, 1.6, 'rgba(255,252,246,0.92)')
  }
}

/** The unveil translation: the screen's projection on the breeze plus 60 px, so the band fully leaves. */
export function unveilShift(W: number, H: number): [number, number] {
  const d = 0.866 * W + 0.5 * H + 60
  return [0.866 * d, -0.5 * d]
}
