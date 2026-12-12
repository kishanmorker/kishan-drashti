// 2D painters: the procedural night plates (sky, haze, light shafts and light-borne kankotri patterns: bandhani dot
// clusters, an octagon-and-square jaali, a follow-spot cone), the seeded stars, the welcome canvas (the lamp-lit names
// and couple) and the first film frame (the DOM poster). Light and geometry only: no drawn illustrations.
import type { Geo } from '../geo'
import { handsAt, shotRect, titleBand } from '../geo'
import { C, rgba, SCENES, type SceneDef, type SceneId } from '../scenes'
import { rng } from './noise'
import { drawTitle, type TitleLayout } from './titles'

export const PLATE_SCALE = 0.5

function softWedge(
  ctx: CanvasRenderingContext2D,
  apex: [number, number],
  dir: [number, number],
  len: number,
  spread: number,
  color: string,
  alpha: number,
  blur: number,
) {
  const [ax, ay] = apex
  const l = Math.hypot(dir[0], dir[1])
  const dx = dir[0] / l
  const dy = dir[1] / l
  const px = -dy
  const py = dx
  const ex = ax + dx * len
  const ey = ay + dy * len
  ctx.save()
  ctx.filter = `blur(${blur}px)`
  const g = ctx.createLinearGradient(ax, ay, ex, ey)
  g.addColorStop(0, rgba(color, alpha))
  g.addColorStop(0.55, rgba(color, alpha * 0.7))
  g.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(ax + px * spread * 0.08, ay + py * spread * 0.08)
  ctx.lineTo(ex + px * spread, ey + py * spread)
  ctx.lineTo(ex - px * spread, ey - py * spread)
  ctx.lineTo(ax - px * spread * 0.08, ay - py * spread * 0.08)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function radial(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, a: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, ry / rx)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
  g.addColorStop(0, rgba(color, a))
  g.addColorStop(0.5, rgba(color, a * 0.45))
  g.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2)
  ctx.restore()
}

function layer(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, x: c.getContext('2d')! }
}

/** Paints a scene's plate at PLATE_SCALE of the canvas (CSS px coordinates inside). */
export function paintPlate(scene: SceneDef, g: Geo): HTMLCanvasElement {
  const s = PLATE_SCALE
  const W = Math.ceil(g.vw * s)
  const H = Math.ceil(g.H * s)
  const { c, x: ctx } = layer(W, H)
  ctx.scale(s, s)
  const vw = g.vw
  const Hc = g.H
  const sv = g.svh
  // sky
  const [a, b, cc, d] = scene.sky
  const grad = ctx.createLinearGradient(0, 0, 0, Hc)
  const at = (svh: number) => Math.min(1, (svh * sv) / Hc)
  if (scene.id === 'sangeet') {
    // the magenta stays below the hips (64svh), so the plum outfits separate from the sky
    grad.addColorStop(0, a)
    grad.addColorStop(at(40), b)
    grad.addColorStop(at(62), b)
    grad.addColorStop(at(69), cc)
    grad.addColorStop(at(78), d)
    grad.addColorStop(1, d)
  } else {
    grad.addColorStop(0, a)
    grad.addColorStop(at(40), b)
    grad.addColorStop(at(60), cc)
    grad.addColorStop(at(72), d)
    grad.addColorStop(1, d)
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, vw, Hc)
  // haze bands
  for (const hz of scene.haze) radial(ctx, vw * 0.5, hz.y * 100 * sv, vw * 0.9, 16 * sv, hz.color, hz.a)
  // the title card keeps the welcome's warm bloom behind the names (the key's light on the night), so the lit names
  // carry through the sweep
  if (scene.id === 'cover') radial(ctx, vw * 0.44, 27 * sv, vw * 0.62, 15 * sv, C.pittal, 0.17)

  const pat = scene.pattern
  if (pat === 'bandhani') {
    // a sun shaft from the upper left carrying bandhani clusters of light (four soft dots in a diamond, 22px grid)
    const apex: [number, number] = [-0.15 * vw, -8 * sv]
    const dir: [number, number] = [0.62 * vw, 52 * sv]
    softWedge(ctx, apex, dir, Math.hypot(0.9 * vw, 70 * sv), 0.42 * vw, '#FFD45C', 0.18, 14)
    const L = layer(Math.ceil(vw), Math.ceil(Hc))
    const dc = L.x
    dc.fillStyle = rgba('#F4B73A', 1)
    for (let y = 11; y < 66 * sv; y += 22)
      for (let x = 11 + ((y / 22) % 2) * 11; x < vw; x += 22) {
        for (const [ox, oy] of [
          [0, -3.6],
          [3.6, 0],
          [0, 3.6],
          [-3.6, 0],
        ]) {
          dc.beginPath()
          dc.arc(x + ox, y + oy, 1.5, 0, Math.PI * 2)
          dc.fill()
        }
      }
    // keep the dots only inside the shaft, fading along it
    const M = layer(Math.ceil(vw), Math.ceil(Hc))
    softWedge(M.x, apex, dir, Math.hypot(0.9 * vw, 70 * sv), 0.36 * vw, '#ffffff', 1, 18)
    dc.globalCompositeOperation = 'destination-in'
    dc.drawImage(M.c, 0, 0)
    ctx.save()
    ctx.globalAlpha = 0.2
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(L.c, 0, 0)
    ctx.restore()
  } else if (pat === 'jaali') {
    // morning window light from the upper right through an octagon-and-square lattice
    const apex: [number, number] = [1.12 * vw, -6 * sv]
    const dir: [number, number] = [-0.58 * vw, 50 * sv]
    softWedge(ctx, apex, dir, Math.hypot(0.85 * vw, 66 * sv), 0.36 * vw, '#F6B26B', 0.14, 14)
    const L = layer(Math.ceil(vw), Math.ceil(Hc))
    const jc = L.x
    jc.save()
    jc.translate(vw * 0.6, 6 * sv)
    jc.transform(1, 0.22, -0.3, 1, 0, 0)
    jc.fillStyle = '#F6B26B'
    const cell = 30
    const r = 11.5
    const k = r * Math.tan(Math.PI / 8)
    for (let y = -10; y < 22; y++)
      for (let x = -12; x < 12; x++) {
        const cx = x * cell
        const cy = y * cell
        jc.beginPath()
        for (let i = 0; i < 8; i++) {
          const ang = Math.PI / 8 + (i * Math.PI) / 4
          jc.lineTo(cx + Math.cos(ang) * r * 1.0824, cy + Math.sin(ang) * r * 1.0824)
        }
        jc.closePath()
        jc.fill()
        jc.fillRect(cx + cell / 2 - k * 0.5, cy + cell / 2 - k * 0.5, k, k)
      }
    jc.restore()
    const M = layer(Math.ceil(vw), Math.ceil(Hc))
    softWedge(M.x, apex, dir, Math.hypot(0.85 * vw, 66 * sv), 0.3 * vw, '#ffffff', 1, 20)
    jc.globalCompositeOperation = 'destination-in'
    jc.drawImage(M.c, 0, 0)
    ctx.save()
    ctx.globalAlpha = 0.16
    ctx.globalCompositeOperation = 'lighter'
    ctx.filter = 'blur(1px)'
    ctx.drawImage(L.c, 0, 0)
    ctx.restore()
  } else if (pat === 'abhla') {
    // two narrow beams, Pittal from the upper left and Gulabi from the upper right
    softWedge(ctx, [0.05 * vw, -4 * sv], [0.42 * vw, 60 * sv], 70 * sv, 0.07 * vw, C.pittal, 0.1, 6)
    softWedge(ctx, [0.95 * vw, -4 * sv], [-0.42 * vw, 60 * sv], 70 * sv, 0.07 * vw, '#E0559F', 0.1, 6)
    radial(ctx, vw * 0.5, 70 * sv, vw * 0.75, 12 * sv, '#E0559F', 0.12)
  } else if (pat === 'coneR' || pat === 'coneL') {
    const right = pat === 'coneR'
    const fx = (right ? 0.72 : 0.28) * vw
    const apex: [number, number] = [right ? 0.98 * vw : 0.02 * vw, -6 * sv]
    const dir: [number, number] = [fx - apex[0], 104 * sv]
    softWedge(ctx, apex, dir, Math.hypot(dir[0], dir[1]), 0.24 * vw, '#FFE7B0', 0.2, 16)
    radial(ctx, fx, 97 * sv, 0.3 * vw, 3.2 * sv, '#FFE7B0', 0.14)
  } else if (pat === 'havan') {
    radial(ctx, vw * 0.5, 74 * sv, vw * 0.8, 14 * sv, '#FF9A45', 0.07)
  } else if (pat === 'rose') {
    radial(ctx, vw * 0.22, 34 * sv, vw * 0.7, 26 * sv, '#FFD6C8', 0.05)
  }
  return c
}

export interface Star {
  x: number
  y: number
  size: number
  a: number
  color: [number, number, number]
  flare?: boolean
}

/** Seeded stars (and the Sangeet abhla glints) for a scene, in CSS px. */
export function starsFor(id: SceneId, g: Geo, band?: { x: number; y: number; w: number; h: number }): Star[] {
  const sc = SCENES[id]
  const out: Star[] = []
  const rand = rng(id.length * 977 + id.charCodeAt(0) * 31 + id.charCodeAt(1))
  const chandan: [number, number, number] = [0.957, 0.902, 0.8]
  if (id === 'sangeet' && band) {
    // abhla: a ring of 36 mirror glints around the title
    const cx = band.x + band.w / 2
    const cy = band.y + band.h / 2
    for (let i = 0; i < 36; i++) {
      const t = (i / 36) * Math.PI * 2 + rand() * 0.08
      const rx = band.w * 0.56 + rand() * 10
      const ry = band.h * 0.66 + rand() * 8
      out.push({ x: cx + Math.cos(t) * rx, y: cy + Math.sin(t) * ry, size: 2 + rand() * 2, a: 0.3 + rand() * 0.25, color: [1, 0.914, 0.76] })
    }
  }
  for (let i = 0; i < sc.stars; i++) {
    const y = Math.pow(rand(), 1.3) * 45 * g.svh + 4 * g.svh
    out.push({ x: rand() * g.vw, y, size: 1 + rand() * 1.1, a: 0.3 + rand() * 0.4, color: chandan, flare: id === 'lagna' })
  }
  if (id === 'lagna') {
    // the real wedding night (date in the owner's private notes, ~9 PM, Surat): Jupiter, Mars and Regulus in the east (upper right)
    out.push({ x: g.vw * 0.8, y: 11 * g.svh, size: 4, a: 1, color: [1, 0.953, 0.839], flare: true })
    out.push({ x: g.vw * 0.66, y: 17 * g.svh, size: 3, a: 0.95, color: [1, 0.541, 0.357], flare: true })
    out.push({ x: g.vw * 0.88, y: 24 * g.svh, size: 2.5, a: 0.9, color: [0.812, 0.878, 1], flare: true })
  }
  return out
}

/** The couple lit by the welcome's warm key: the art itself (never a silhouette), shaded toward the far side and the
 *  feet, lifted warm on the key side (upper left), with a thin brass rim where the key grazes the edge. */
function litCouple(img: CanvasImageSource, w: number, h: number, dpr: number): HTMLCanvasElement {
  const W = Math.ceil(w * dpr)
  const H = Math.ceil(h * dpr)
  const s = layer(W, H)
  const x = s.x
  x.drawImage(img, 0, 0, W, H)
  // night on the far side and toward the feet (multiply), warm key on the near side (screen); then back to the alpha
  x.globalCompositeOperation = 'multiply'
  const shade = x.createLinearGradient(W * 0.15, H * 0.1, W * 0.95, H * 1.0)
  shade.addColorStop(0, 'rgba(255, 255, 255, 1)')
  shade.addColorStop(0.55, 'rgba(226, 214, 236, 1)')
  shade.addColorStop(1, 'rgba(120, 104, 168, 1)')
  x.fillStyle = shade
  x.fillRect(0, 0, W, H)
  x.globalCompositeOperation = 'screen'
  const key = x.createRadialGradient(W * 0.22, H * 0.16, 0, W * 0.22, H * 0.16, H * 0.62)
  key.addColorStop(0, 'rgba(255, 196, 118, 0.3)')
  key.addColorStop(0.5, 'rgba(255, 186, 104, 0.1)')
  key.addColorStop(1, 'rgba(255, 186, 104, 0)')
  x.fillStyle = key
  x.fillRect(0, 0, W, H)
  x.globalCompositeOperation = 'destination-in'
  x.drawImage(img, 0, 0, W, H)
  // the brass rim: a Pittal copy of the alpha, 1.5px up and 1px left (toward the key), underneath
  const rim = layer(W, H)
  rim.x.drawImage(img, 0, 0, W, H)
  rim.x.globalCompositeOperation = 'source-in'
  rim.x.fillStyle = C.pittal
  rim.x.fillRect(0, 0, W, H)
  const out = layer(W + 4, H + 4)
  out.x.globalAlpha = 0.85
  out.x.drawImage(rim.c, 2 - 1 * dpr, 2 - 1.5 * dpr)
  out.x.globalAlpha = 1
  out.x.drawImage(s.c, 2, 2)
  return out.c
}

/** The welcome canvas: a lamp-lit teaser poster. Stars, the names lit ivory-to-brass by a warm key from the upper left
 *  (with a soft bloom behind them), the couple lit by the same key with a brass rim, and the floor rising under the
 *  date line. Transparent (the CSS sky shows through) and drawn once: the kept button's gather paints canvases. */
export function paintWelcome(cv: HTMLCanvasElement, g: Geo, couple: CanvasImageSource, names: TitleLayout, dprIn: number) {
  const dpr = Math.min(dprIn, 2)
  cv.width = Math.ceil(g.vw * dpr)
  cv.height = Math.ceil(g.H * dpr)
  const ctx = cv.getContext('2d')!
  ctx.clearRect(0, 0, cv.width, cv.height)
  for (const st of starsFor('cover', g)) {
    ctx.fillStyle = `rgba(244, 230, 204, ${st.a})`
    ctx.beginPath()
    ctx.arc(st.x * dpr, st.y * dpr, (st.size / 2) * dpr, 0, Math.PI * 2)
    ctx.fill()
  }
  const nr = names.rect
  // the key's bloom behind the names (light on the night, never a shape)
  ctx.save()
  ctx.translate((nr.x + nr.w * 0.36) * dpr, (nr.y + nr.h * 0.42) * dpr)
  ctx.scale(1, 0.7)
  const bloom = ctx.createRadialGradient(0, 0, 0, 0, 0, nr.w * 0.78 * dpr)
  bloom.addColorStop(0, 'rgba(242, 184, 84, 0.2)')
  bloom.addColorStop(0.5, 'rgba(242, 184, 84, 0.07)')
  bloom.addColorStop(1, 'rgba(242, 184, 84, 0)')
  ctx.fillStyle = bloom
  ctx.fillRect(-nr.w * dpr, -nr.w * dpr, nr.w * 2 * dpr, nr.w * 2 * dpr)
  ctx.restore()
  // the names: lit ivory where the key falls, warming to brass on the far side (light across the letters)
  const lit = ctx.createLinearGradient(nr.x * dpr, nr.y * dpr, (nr.x + nr.w) * dpr, (nr.y + nr.h) * dpr)
  lit.addColorStop(0, '#FFF6E2')
  lit.addColorStop(0.5, '#F6E4C2')
  lit.addColorStop(1, '#E2B872')
  ctx.save()
  ctx.shadowColor = 'rgba(242, 184, 84, 0.42)'
  ctx.shadowBlur = 26 * dpr
  drawTitle(ctx, names, { r: lit, g: C.pittal }, dpr, nr.x, nr.y)
  ctx.restore()
  drawTitle(ctx, names, { r: lit, g: C.pittal }, dpr, nr.x, nr.y)
  // the couple, lit, on their marks
  const r = shotRect('wide', g)
  ctx.drawImage(litCouple(couple, r.w, r.h, dpr), r.x * dpr - 2, r.y * dpr - 2)
  // the floor rises under the billing (the ticket button and the date line under it: .w-open / .w-foot), dense from the
  // ticket's middle, so the feet sink into the night and the ticket sits on the dark, not on the couple's clothes
  const ticketTop = g.H - g.safeBottom - 24 - 27 - 14 - 60
  const fogTop = ticketTop - 64
  const fog = ctx.createLinearGradient(0, fogTop * dpr, 0, (ticketTop + 30) * dpr)
  fog.addColorStop(0, rgba(C.raat, 0))
  fog.addColorStop(1, rgba(C.raat, 1))
  ctx.fillStyle = fog
  ctx.fillRect(0, fogTop * dpr, cv.width, cv.height)
  // the ticket's own lamp: a low brass pool on the night around it (light, never a shape), so the brass reads as lit
  ctx.save()
  ctx.translate((g.vw / 2) * dpr, (ticketTop + 30) * dpr)
  ctx.scale(1, 0.42)
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, g.vw * 0.62 * dpr)
  pool.addColorStop(0, 'rgba(242, 184, 84, 0.22)')
  pool.addColorStop(0.45, 'rgba(242, 184, 84, 0.08)')
  pool.addColorStop(1, 'rgba(242, 184, 84, 0)')
  ctx.fillStyle = pool
  ctx.fillRect(-g.vw * dpr, -g.vw * 1.5 * dpr, g.vw * 2 * dpr, g.vw * 3 * dpr)
  ctx.restore()
}

/** The first film frame (shown behind the wave, before the WebGL stage boots): plate, lit names, the couple, fog and
 *  vignette, exactly as the stage draws its first frame with relight, shadow and grain at 0. */
export function paintPoster(
  cv: HTMLCanvasElement,
  g: Geo,
  plate: HTMLCanvasElement,
  couple: CanvasImageSource,
  names: TitleLayout,
  dprIn: number,
  fogTop: number,
) {
  const dpr = Math.min(dprIn, 2)
  cv.width = Math.ceil(g.vw * dpr)
  cv.height = Math.ceil(g.H * dpr)
  const ctx = cv.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(plate, 0, 0, cv.width, cv.height)
  for (const st of starsFor('cover', g)) {
    ctx.fillStyle = `rgba(244, 230, 204, ${st.a})`
    ctx.beginPath()
    ctx.arc(st.x * dpr, st.y * dpr, (st.size / 2) * dpr, 0, Math.PI * 2)
    ctx.fill()
  }
  const lit = SCENES.cover.titleLit
  const grd = ctx.createLinearGradient(names.rect.x * dpr, names.rect.y * dpr, (names.rect.x + names.rect.w) * dpr, (names.rect.y + names.rect.h) * dpr)
  grd.addColorStop(0, lit)
  grd.addColorStop(1, C.chandan)
  drawTitle(ctx, names, { r: C.chandan, g: C.pittal }, dpr, names.rect.x, names.rect.y)
  const r = shotRect('wide', g)
  ctx.drawImage(couple, r.x * dpr, r.y * dpr, r.w * dpr, r.h * dpr)
  // fog toward the floor from fogTop over 80px (dense from 24px below the text block)
  const fog = ctx.createLinearGradient(0, fogTop * dpr, 0, (fogTop + 80) * dpr)
  fog.addColorStop(0, rgba(SCENES.cover.floor, 0))
  fog.addColorStop(1, rgba(SCENES.cover.floor, 1))
  ctx.fillStyle = fog
  ctx.fillRect(0, fogTop * dpr, cv.width, cv.height)
  // vignette 12%
  const vg = ctx.createRadialGradient(cv.width / 2, cv.height / 2, cv.height * 0.3, cv.width / 2, cv.height / 2, cv.height * 0.75)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(0,0,0,0.12)')
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, cv.width, cv.height)
}

export { handsAt, titleBand }
