// Embers lifting from the agni-rekha (and slow gold specks for the thread variant). Candidates sit on a 40x72 screen
// grid, each with its ring distance computed on the CPU from the same noise the shader reads, and a strength: 1 on
// title glyphs, the cloth gate on the couple, 0.45 on open sky. When the ring passes one (either way) it may spawn.
// Embers always rise, also on scroll-back. No GPU readback.
import { ringDistance } from './noise'
import { hex } from '../scenes'

interface Ember {
  x: number
  y: number
  born: number
  life: number
  rise: number
  curl: number
  size: number
  thread: boolean
}

export interface BurnColors {
  core: string
  glow: string
  outer: string | null
  thread: boolean
  share: number
}

const GX = 40
const GY = 72

export class Embers {
  private alive: Ember[] = []
  private cx = new Float32Array(GX * GY)
  private cy = new Float32Array(GX * GY)
  private cd = new Float32Array(GX * GY)
  private strength = new Float32Array(GX * GY)
  private prevRing = -1
  private key = ''
  private seed = 1
  private spawnedThread = 0
  cap = 120
  colors: BurnColors = { core: '#FFF1C2', glow: '#FFC24A', outer: '#FF7A2F', thread: false, share: 1 }
  private rgb = { core: [1, 1, 1], glow: [1, 1, 1], angaar: hex('#FF7A2F'), outer: [1, 1, 1] as number[] }

  private rand() {
    this.seed = (this.seed * 16807) % 2147483647
    return this.seed / 2147483647
  }

  /** Recomputes candidate positions and ring distances (on resize, or when the ring's origin moves). */
  layout(vw: number, H: number, hands: [number, number], rmax: number, noiseScale: number) {
    const k = `${vw}|${H}|${hands[0].toFixed(1)}|${hands[1].toFixed(1)}|${rmax.toFixed(1)}`
    if (k === this.key) return
    this.key = k
    for (let j = 0; j < GY; j++)
      for (let i = 0; i < GX; i++) {
        const n = j * GX + i
        const x = ((i + 0.5) / GX) * vw
        const y = ((j + 0.5) / GY) * H
        this.cx[n] = x
        this.cy[n] = y
        this.cd[n] = ringDistance(x, y, hands[0], hands[1], rmax, noiseScale)
      }
  }

  /** Strength per candidate for the current change: title glyphs 1, cloth gate on the couple, 0.45 on the sky. */
  setStrength(fn: (x: number, y: number) => number) {
    for (let n = 0; n < GX * GY; n++) this.strength[n] = fn(this.cx[n], this.cy[n])
  }

  setColors(c: BurnColors) {
    this.colors = c
    this.rgb.core = hex(c.core)
    this.rgb.glow = hex(c.glow)
    this.rgb.outer = c.outer ? hex(c.outer) : hex(c.glow)
  }

  resetRing(ring: number) {
    this.prevRing = ring
    this.spawnedThread = 0
  }

  /** Spawns where the ring has passed since the last call. */
  advance(ring: number, now: number) {
    if (this.prevRing < 0) {
      this.prevRing = ring
      return
    }
    const a = Math.min(this.prevRing, ring)
    const b = Math.max(this.prevRing, ring)
    this.prevRing = ring
    if (b - a < 1e-5) return
    const thread = this.colors.thread
    const rate = thread ? 0.05 : 0.16 * this.colors.share
    let budget = 8
    for (let n = 0; n < GX * GY && budget > 0; n++) {
      const d = this.cd[n]
      if (d <= a || d > b) continue
      const s = this.strength[n]
      if (s <= 0 || this.rand() > s * rate) continue
      if (this.alive.length >= this.cap) break
      if (thread && this.spawnedThread >= 30) break
      budget--
      if (thread) this.spawnedThread++
      const cell = 6
      this.alive.push({
        x: this.cx[n] + (this.rand() - 0.5) * cell * 2,
        y: this.cy[n] + (this.rand() - 0.5) * cell,
        born: now,
        life: thread ? 1600 + this.rand() * 800 : 700 + this.rand() * 500,
        rise: thread ? 20 + this.rand() * 40 : 40 + this.rand() * 100,
        curl: (this.rand() - 0.5) * 2,
        size: thread ? 1.6 + this.rand() * 1.4 : 1.5 + this.rand() * 2,
        thread,
      })
    }
  }

  get count() {
    return this.alive.length
  }

  clear() {
    this.alive.length = 0
  }

  /** Writes alive embers into the points buffer (x, y, size, kind=2 | r, g, b, a); returns how many. */
  fill(buf: Float32Array, offset: number, now: number, max: number): number {
    let w = 0
    const keep: Ember[] = []
    for (const e of this.alive) {
      const t = (now - e.born) / e.life
      if (t >= 1) continue
      keep.push(e)
      if (w >= max) continue
      const k = 1 - Math.pow(1 - t, 3)
      const x = e.x + Math.sin(t * Math.PI) * e.curl * 10
      const y = e.y - e.rise * k
      let r: number, g: number, b: number
      const C = this.rgb
      if (e.thread) {
        ;[r, g, b] = mix3(C.core, C.glow, Math.min(1, t * 1.6))
      } else if (t < 0.2) {
        ;[r, g, b] = mix3(C.core, C.glow, t / 0.2)
      } else if (t < 0.55) {
        ;[r, g, b] = mix3(C.glow, C.angaar, (t - 0.2) / 0.35)
      } else {
        ;[r, g, b] = mix3(C.angaar, C.outer, (t - 0.55) / 0.45)
      }
      const fadeIn = Math.min(1, t / 0.08)
      const a = fadeIn * Math.pow(1 - t, e.thread ? 1.2 : 1.6) * (e.thread ? 0.75 : 0.95)
      const o = (offset + w) * 8
      buf[o] = x
      buf[o + 1] = y
      buf[o + 2] = e.size
      buf[o + 3] = 2
      buf[o + 4] = r
      buf[o + 5] = g
      buf[o + 6] = b
      buf[o + 7] = a
      w++
    }
    this.alive = keep
    return w
  }
}

function mix3(a: number[], b: number[], t: number): [number, number, number] {
  const k = Math.max(0, Math.min(1, t))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}
