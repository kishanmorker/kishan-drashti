// The one stage canvas: raw WebGL2, rendered on demand only (a frame is drawn when progress, pose, front or light
// changes; at rest nothing is drawn and the last frame is held). DPR tiers 1.0 / 1.25 / 1.5 with a frame-time
// step-down, premultiplied cutouts, context-loss handling. Section 6 of the spec.
import { COUPLE } from '../../_shared/kit'
import { ASPECT, CAL, D_MAX } from '../calib'
import type { Layout, SceneState, StageLike } from '../clock'
import { MAX_SHOT_H, type Look } from '../story'
import { C, WORLDS, hexRgb } from '../worlds'
import { COUPLE_FS, QUAD_VS, SPARK_FS, SPARK_VS, WORLD_FS, WORLD_VS } from './glsl'
import { brushNoise, sampleNoise } from './noise'

export type Tier = 0 | 1 | 2
const TIER_DPR = [1.0, 1.25, 1.5]

export function startTier(): Tier {
  const q = new URLSearchParams(location.search).get('tier')
  if (q === '0' || q === '1' || q === '2') return Number(q) as Tier
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 4) return 0
  if ((nav.deviceMemory ?? 8) <= 4) return 1
  return 2
}

const LOOK_URL: Record<Look, string> = {
  lagna: COUPLE.lagna,
  pithi: COUPLE.pithi,
  sangeet: COUPLE.sangeet,
  satak: COUPLE.satak,
  closing: COUPLE.closing,
}

/** Decode height of the couple textures (the tallest shot's box at the tier DPR, plus 5%, capped at the source). */
export function decodeHeight(svh: number, tier: Tier): number {
  return Math.min(1514, Math.round(MAX_SHOT_H * svh * TIER_DPR[tier] * 1.05))
}
const BITMAP_OPTS = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none', resizeQuality: 'high' } as const
const early = new Map<string, Promise<ImageBitmap | null>>()
/** Fetches and decodes a look off the main thread ahead of the stage (the welcome calls it for the hero), so the
 *  stage's boot after the sweep only uploads (real-phone QA, 12 Dec). Each early bitmap is handed over once. */
export function predecode(look: Look, svh: number, tier: Tier = startTier()) {
  if (typeof createImageBitmap !== 'function') return
  const h = decodeHeight(svh, tier)
  const key = `${look}|${h}`
  if (early.has(key)) return
  early.set(
    key,
    fetch(LOOK_URL[look])
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b, { ...BITMAP_OPTS, resizeHeight: h }))
      .catch(() => null),
  )
}

interface Tex {
  tex: WebGLTexture | null
  bitmap: ImageBitmap | HTMLImageElement | null
  probe: Uint8ClampedArray | null
  state: 'loading' | 'decoded' | 'ready' | 'failed'
  used: number
  waiters: (() => void)[]
}

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

const PW = 104
const PH = 128
/** The edge's warm light, and the two flecks' inks (a brighter kumkum than the card's, so it reads as powder). */
const GLOW: [number, number, number] = hexRgb('#FFD98A')
const FLECK_HALDI: [number, number, number] = hexRgb('#FFD45C')
const FLECK_KUMKUM: [number, number, number] = hexRgb('#D0213C')

export class Stage implements StageLike {
  private gl: WebGL2RenderingContext
  private couple!: Prog
  private world!: Prog
  private spark!: Prog
  private noise: WebGLTexture | null = null
  private noiseData = brushNoise()
  private texs = new Map<Look, Tex>()
  private sparkBuf: WebGLBuffer | null = null
  private sparkVao: WebGLVertexArrayObject | null = null
  private sparkPair = ''
  private sparkCount = 0
  private last = ''
  private lastScene: SceneState | null = null
  private lastL: Layout | null = null
  private targetH = 900
  private lostOnce = false
  lost = false
  tier: Tier
  dpr = 1
  private frames: number[] = []
  private lastDraw = 0
  private lastStep = 0
  private uploadQ: Look[] = []
  private idleId = 0
  onDraw: (() => void) | null = null
  onFail: (() => void) | null = null
  /** Programs link in the background (KHR_parallel_shader_compile): nothing is drawn until all three are in. */
  private progReady = false
  private progWaiters: (() => void)[] = []
  private progPoll = 0

  constructor(
    private canvas: HTMLCanvasElement,
    tier: Tier,
  ) {
    this.tier = tier
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    })
    if (!gl) throw new Error('no webgl2')
    this.gl = gl
    canvas.addEventListener('webglcontextlost', this.onLost, false)
    canvas.addEventListener('webglcontextrestored', this.onRestored, false)
    this.init()
  }

  /* ------------------------------------------------------------ setup */

  private init() {
    const gl = this.gl
    // Boot without a long task (real-phone QA, 12 Dec: the synchronous compile and link were one of three long tasks
    // after the open tap). The three programs compile and link in the GPU process in parallel; their status is read
    // only once KHR_parallel_shader_compile says they are complete, polled once a frame, never blocking.
    const pending = [
      this.startProgram(QUAD_VS, COUPLE_FS, ['uRect', 'uView', 'uVRange', 'uA', 'uB', 'uNoise', 'uP', 'uMorph', 'uHands', 'uAspect', 'uDMax', 'uBandPx', 'uGlowK', 'uBrass', 'uGlowC', 'uRim', 'uRimK', 'uRimLow', 'uTint', 'uTintK', 'uShadowC', 'uShadowK', 'uFeet']),
      this.startProgram(WORLD_VS, WORLD_FS, ['uDpr', 'uCanvasH', 'uHands', 'uFront', 'uPattern', 'uCell', 'uSeed', 'uQuant', 'uDMax', 'uField', 'uLine', 'uShade']),
      this.startProgram(SPARK_VS, SPARK_FS, ['uRect', 'uView', 'uHands', 'uE', 'uDpr', 'uLife', 'uHaldi', 'uKumkum']),
    ]
    this.progReady = false
    const ext = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
    const finish = () => {
      this.progPoll = 0
      if (gl.isContextLost()) return
      ;[this.couple, this.world, this.spark] = pending.map((x) => x.finish())
      this.progReady = true
      for (const w of this.progWaiters.splice(0)) w()
      if (this.lastScene && this.lastL) {
        this.last = ''
        this.render(this.lastScene, this.lastL)
      }
    }
    if (!ext) finish()
    else {
      const poll = () => {
        if (gl.isContextLost()) return
        if (pending.every((x) => gl.getProgramParameter(x.p, ext.COMPLETION_STATUS_KHR))) {
          try {
            finish()
          } catch {
            this.onFail?.()
          }
        } else this.progPoll = requestAnimationFrame(poll)
      }
      this.progPoll = requestAnimationFrame(poll)
    }
    // noise: R8, repeat, mipmapped
    this.noise = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.noise)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, this.noiseData)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    this.sparkBuf = gl.createBuffer()
    this.sparkVao = gl.createVertexArray()
    gl.bindVertexArray(this.sparkVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sparkBuf)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0)
    gl.bindVertexArray(null)
    this.sparkPair = ''
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    // textures decoded earlier are uploaded again after a restore
    for (const [look, t] of this.texs) {
      t.tex = null
      if (t.state === 'ready') t.state = 'decoded'
      if (t.state === 'decoded') this.uploadQ.push(look)
    }
  }

  /** Compiles and links without asking for status; `finish` reads it (and the uniforms) once linking is done. */
  private startProgram(vs: string, fs: string, names: string[]): { p: WebGLProgram; finish: () => Prog } {
    const gl = this.gl
    const mk = (type: number, src: string) => {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      return sh
    }
    const v = mk(gl.VERTEX_SHADER, vs)
    const f = mk(gl.FRAGMENT_SHADER, fs)
    const p = gl.createProgram()!
    gl.attachShader(p, v)
    gl.attachShader(p, f)
    gl.linkProgram(p)
    return {
      p,
      finish: () => {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
          throw new Error('program link failed: ' + gl.getProgramInfoLog(p) + ' ' + gl.getShaderInfoLog(v) + ' ' + gl.getShaderInfoLog(f))
        }
        const u: Prog['u'] = {}
        for (const n of names) u[n] = gl.getUniformLocation(p, n)
        return { p, u }
      },
    }
  }

  private onLost = (e: Event) => {
    e.preventDefault()
    this.lost = true
    if (this.lostOnce) {
      this.onFail?.()
      return
    }
    this.lostOnce = true
  }
  private onRestored = () => {
    this.lost = false
    try {
      this.init()
      this.flushUploads(true)
      this.last = ''
      if (this.lastScene && this.lastL) this.render(this.lastScene, this.lastL)
    } catch {
      this.onFail?.()
    }
  }

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
    if (this.idleId) cancelIdle(this.idleId)
    if (this.progPoll) cancelAnimationFrame(this.progPoll)
    for (const t of this.texs.values()) {
      if (t.bitmap && 'close' in t.bitmap) t.bitmap.close()
    }
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }

  /* ------------------------------------------------------------ textures */

  /** Decode height: the tallest shot's box height (the close two-shot) at the tier DPR, plus 5%, capped at the
   *  source height (beyond it the camera would only magnify). */
  setTargetHeight(svh: number) {
    this.targetH = decodeHeight(svh, this.tier)
  }

  need(looks: string[]) {
    const now = performance.now()
    for (const l of looks as Look[]) {
      let t = this.texs.get(l)
      if (!t) {
        t = { tex: null, bitmap: null, probe: null, state: 'loading', used: now, waiters: [] }
        this.texs.set(l, t)
        this.load(l, t)
      }
      t.used = now
    }
    this.evict(looks as Look[])
  }

  /** Resolves when every look is uploaded (QA and jumps). */
  whenReady(looks: Look[]): Promise<void> {
    this.need(looks)
    // Textures upload one per idle task (scheduleUpload), each waiter resolving as its own look lands; nothing here
    // flushes the whole queue in one task any more (real-phone QA, 12 Dec).
    return Promise.all([
      new Promise<void>((res) => (this.progReady ? res() : this.progWaiters.push(res))),
      ...looks.map(
        (l) =>
          new Promise<void>((res) => {
            const t = this.texs.get(l)!
            if (t.state === 'ready' || t.state === 'failed') res()
            else t.waiters.push(res)
          }),
      ),
    ]).then(() => undefined)
  }

  isReady(l: Look) {
    return this.texs.get(l)?.state === 'ready'
  }

  private async load(look: Look, t: Tex) {
    const url = LOOK_URL[look]
    try {
      const key = `${look}|${this.targetH}`
      const pre = early.get(key)
      early.delete(key)
      let bmp: ImageBitmap | HTMLImageElement | null = pre ? await pre : null
      if (!bmp) {
        const blob = await (await fetch(url)).blob()
        try {
          bmp = await createImageBitmap(blob, { ...BITMAP_OPTS, resizeHeight: this.targetH })
        } catch {
          const img = new Image()
          img.src = URL.createObjectURL(blob)
          await img.decode()
          bmp = img
        }
      }
      t.bitmap = bmp
      t.probe = this.probeOf(bmp)
      t.state = 'decoded'
      this.uploadQ.push(look)
      this.scheduleUpload()
    } catch {
      t.state = 'failed'
      for (const w of t.waiters.splice(0)) w()
    }
  }

  /** A 104 x 128 copy of a look (unpremultiplied RGBA) for the spark spots. */
  private probeOf(src: ImageBitmap | HTMLImageElement): Uint8ClampedArray | null {
    try {
      const c = document.createElement('canvas')
      c.width = PW
      c.height = PH
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return null
      ctx.drawImage(src, 0, 0, PW, PH)
      return ctx.getImageData(0, 0, PW, PH).data
    } catch {
      return null
    }
  }

  private scheduleUpload() {
    if (this.idleId) return
    this.idleId = requestIdle(() => {
      this.idleId = 0
      // Never mid-scroll: wait for a quiet moment unless a waiting frame needs the texture.
      if (performance.now() - this.lastDraw < 120 && !this.urgent()) {
        this.scheduleUpload()
        return
      }
      this.flushUploads(false)
    })
  }

  private urgent() {
    const s = this.lastScene
    if (!s) return true
    return this.uploadQ.some((l) => l === s.look.a || l === s.look.b)
  }

  private flushUploads(all: boolean) {
    if (this.lost) return
    const gl = this.gl
    let did = false
    while (this.uploadQ.length) {
      const look = this.uploadQ.shift()!
      const t = this.texs.get(look)
      if (!t || t.state !== 'decoded' || !t.bitmap) continue
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      const isImg = t.bitmap instanceof HTMLImageElement
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, isImg)
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t.bitmap)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      t.tex = tex
      t.state = 'ready'
      did = true
      for (const w of t.waiters.splice(0)) w()
      if (!all) break
    }
    if (this.uploadQ.length) this.scheduleUpload()
    if (did) {
      this.last = ''
      if (this.lastScene && this.lastL) this.render(this.lastScene, this.lastL)
    }
  }

  private evict(keep: Look[]) {
    // At most three couple textures resident (previous, current, next); the hero stays for the cover.
    const ready = [...this.texs.entries()].filter(([, t]) => t.state === 'ready' || t.state === 'decoded')
    if (ready.length <= 4) return
    ready.sort((a, b) => a[1].used - b[1].used)
    for (const [l, t] of ready) {
      if (ready.length <= 4) break
      if (keep.includes(l)) continue
      if (t.tex) this.gl.deleteTexture(t.tex)
      if (t.bitmap && 'close' in t.bitmap) t.bitmap.close()
      this.texs.delete(l)
      ready.splice(ready.findIndex((r) => r[0] === l), 1)
    }
  }

  /* ------------------------------------------------------------ sizing and the governor */

  private size(L: Layout) {
    const dpr = Math.min(devicePixelRatio || 1, TIER_DPR[this.tier])
    const w = Math.round(L.vw * dpr)
    const h = Math.round(L.lvh * dpr)
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
      this.last = ''
    }
    this.dpr = dpr
  }

  private govern(now: number) {
    const dt = now - this.lastDraw
    if (dt > 0 && dt < 80) {
      this.frames.push(dt)
      if (this.frames.length > 30) this.frames.shift()
      if (this.frames.length === 30 && this.tier > 0 && now - this.lastStep > 3000) {
        const avg = this.frames.reduce((a, b) => a + b, 0) / 30
        if (avg > 22) {
          this.tier = (this.tier - 1) as Tier
          this.lastStep = now
          this.frames = []
          this.last = ''
        }
      }
    }
    this.lastDraw = now
  }

  /* ------------------------------------------------------------ render */

  /** Picks the best ready texture for a look (falls back to any ready look so the couple never vanishes). */
  private texFor(l: Look): Tex | null {
    const t = this.texs.get(l)
    if (t?.state === 'ready') return t
    const hero = this.texs.get('lagna')
    if (hero?.state === 'ready') return hero
    for (const x of this.texs.values()) if (x.state === 'ready') return x
    return null
  }

  hasHero() {
    return this.texs.get('lagna')?.state === 'ready'
  }

  render(s: SceneState, L: Layout) {
    this.lastScene = s
    this.lastL = L
    if (this.lost || !this.progReady) return
    this.size(L)
    const { look, world, box } = s
    const visible = box.y < L.lvh && box.y + box.h * 1.04 > 0
    let p = look.p
    let A = this.texFor(look.a)
    let B = this.texFor(look.b)
    if (p <= 0) B = A
    if (p >= 1) A = B
    const morph = A && B && A !== B && p > 0 && p < 1 ? 1 : 0
    // Light: the world the couple stands in (rim, tint), ramped in after the cover's hand-off.
    const W = WORLDS[world.light]
    const coverRamp = s.i === 0 ? Math.min(1, Math.max(0, (s.l - 2) / 12)) : 1
    const lk = world.lightK * coverRamp
    const rimK = W.rim[1] * (CAL.rimK / 0.3) * lk
    const tintK = W.tint[1] * CAL.gradeK * lk
    const field = WORLDS[world.field].field
    const shadowK = CAL.shadow * s.shadowK
    const pass = world.pass
    const sig = [
      this.canvas.width,
      this.canvas.height,
      visible ? 1 : 0,
      box.x.toFixed(2),
      box.y.toFixed(2),
      box.h.toFixed(2),
      look.a,
      look.b,
      p.toFixed(4),
      A ? 1 : 0,
      B ? 1 : 0,
      world.light,
      rimK.toFixed(3),
      tintK.toFixed(3),
      field,
      shadowK.toFixed(3),
      pass ? `${pass.to}:${pass.front.toFixed(4)}` : '-',
    ].join('|')
    if (sig === this.last) return
    this.last = sig
    const now = performance.now()
    this.govern(now)
    this.size(L)
    const gl = this.gl
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    // World pass: the incoming field inside its pattern, transparent outside (the outgoing DOM world shows).
    if (pass) {
      const TW = WORLDS[pass.to]
      const u = this.world.u
      gl.useProgram(this.world.p)
      gl.uniform1f(u.uDpr, this.dpr)
      gl.uniform1f(u.uCanvasH, this.canvas.height)
      gl.uniform2f(u.uHands, s.hands.x, s.hands.y)
      gl.uniform1f(u.uFront, pass.front)
      gl.uniform1i(u.uPattern, TW.pattern)
      gl.uniform1f(u.uCell, TW.cell * (this.tier === 0 ? 1.25 : 1))
      gl.uniform1f(u.uSeed, TW.pattern * 0.173 + 0.31)
      gl.uniform1f(u.uQuant, pass.quant)
      const corners = [
        [0, 0],
        [L.vw, 0],
        [0, L.lvh],
        [L.vw, L.lvh],
      ]
      const dmax = Math.max(...corners.map(([x, y]) => Math.hypot(x - s.hands.x, y - s.hands.y)))
      gl.uniform1f(u.uDMax, dmax)
      gl.uniform3fv(u.uField, hexRgb(TW.field))
      gl.uniform3fv(u.uLine, hexRgb(TW.line))
      gl.uniform3fv(u.uShade, hexRgb(TW.shade))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    if (visible && A && B && A.tex && B.tex) {
      const u = this.couple.u
      gl.useProgram(this.couple.p)
      gl.uniform4f(u.uRect, box.x, box.y, box.w, box.h * 1.04)
      gl.uniform2f(u.uView, L.vw, L.lvh)
      gl.uniform2f(u.uVRange, 0, 1.04)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, A.tex)
      gl.uniform1i(u.uA, 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, B.tex)
      gl.uniform1i(u.uB, 1)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, this.noise)
      gl.uniform1i(u.uNoise, 2)
      gl.uniform1f(u.uP, p)
      gl.uniform1f(u.uMorph, morph)
      gl.uniform2f(u.uHands, CAL.hands[0], CAL.hands[1])
      gl.uniform1f(u.uAspect, ASPECT)
      gl.uniform1f(u.uDMax, D_MAX)
      gl.uniform1f(u.uBandPx, CAL.bandPx)
      gl.uniform1f(u.uGlowK, CAL.glowK)
      gl.uniform3fv(u.uBrass, hexRgb(C.pital))
      gl.uniform3fv(u.uGlowC, GLOW)
      gl.uniform3fv(u.uRim, hexRgb(W.rim[0]))
      gl.uniform1f(u.uRimK, rimK)
      gl.uniform1f(u.uRimLow, W.rimLow)
      gl.uniform3fv(u.uTint, hexRgb(W.tint[0]))
      gl.uniform1f(u.uTintK, tintK)
      const fc = hexRgb(field)
      gl.uniform3f(u.uShadowC, fc[0] * 0.55, fc[1] * 0.55, fc[2] * 0.55)
      gl.uniform1f(u.uShadowK, shadowK)
      gl.uniform1f(u.uFeet, CAL.feet)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      // Haldi and kumkum flecks thrown off the edge, a pure function of progress (tiers 1 and 2): premultiplied
      // over, so haldi (low alpha) reads as light and kumkum (high alpha) as powder.
      if (morph && this.tier >= 1) {
        this.sparks(look.a, look.b)
        if (this.sparkCount) {
          const su = this.spark.u
          gl.useProgram(this.spark.p)
          gl.uniform4f(su.uRect, box.x, box.y, box.w, box.h)
          gl.uniform2f(su.uView, L.vw, L.lvh)
          gl.uniform2f(su.uHands, s.hands.x, s.hands.y)
          gl.uniform1f(su.uE, p * 1.04 - 0.02)
          gl.uniform1f(su.uDpr, this.dpr)
          gl.uniform1f(su.uLife, 0.14)
          gl.uniform3fv(su.uHaldi, FLECK_HALDI)
          gl.uniform3fv(su.uKumkum, FLECK_KUMKUM)
          gl.bindVertexArray(this.sparkVao)
          gl.drawArrays(gl.POINTS, 0, this.sparkCount)
          gl.bindVertexArray(null)
        }
      }
    }
    this.onDraw?.()
  }

  /** 96 spots on cloth that changes between A and B (from the 104 x 128 probes), each with its change time and a
   *  seed (size, colour, how far and which way it is thrown). */
  private sparks(a: Look, b: Look) {
    const key = a + '>' + b
    if (key === this.sparkPair) return
    this.sparkPair = key
    this.sparkCount = 0
    const pa = this.texs.get(a)?.probe
    const pb = this.texs.get(b)?.probe
    if (!pa || !pb) return
    let seed = 1234567
    const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296)
    // the shader's cloth test (clothOf): a change of dye, not of grade, so no spark ever lands on a face or ivory
    const cand: number[] = []
    const chroma = (p: Uint8ClampedArray, o: number) => {
      const r = p[o] / 255
      const g = p[o + 1] / 255
      const b = p[o + 2] / 255
      const l = 0.299 * r + 0.587 * g + 0.114 * b
      const k = 1 / (l + 0.08)
      return [(r - l) * k, (g - l) * k, (b - l) * k, l]
    }
    // below the heads only (safa and veil included in the head band), so a fleck never crosses a face
    const head = Math.max(CAL.groomTop, CAL.brideTop) + 0.15
    for (let i = 0; i < PW * PH; i++) {
      const o = i * 4
      if (pa[o + 3] < 200 || pb[o + 3] < 200) continue
      if ((Math.floor(i / PW) + 0.5) / PH < head) continue
      const ca = chroma(pa, o)
      const cb = chroma(pb, o)
      const dye = Math.hypot(ca[0] - cb[0], ca[1] - cb[1], ca[2] - cb[2])
      if (dye > 0.3 || Math.abs(ca[3] - cb[3]) > 0.4) cand.push(i)
    }
    const out: number[] = []
    for (let n = 0; n < 96 && cand.length; n++) {
      const i = cand.splice(Math.floor(rnd() * cand.length), 1)[0]
      const u = ((i % PW) + 0.5) / PW
      const v = (Math.floor(i / PW) + 0.5) / PH
      const d = Math.hypot((u - CAL.hands[0]) * ASPECT, v - CAL.hands[1]) / D_MAX
      const ru = 0.906 * u + 0.423 * v
      const rv = -0.423 * u + 0.906 * v
      const t = Math.min(1, Math.max(0, 0.74 * d + 0.26 * sampleNoise(this.noiseData, 256, ru * 2, rv * 9)))
      out.push(u, v, t, rnd())
    }
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sparkBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW)
    this.sparkCount = out.length / 4
  }
}

/* idle callbacks with a fallback for Safari */
type IdleFn = (cb: () => void) => number
const ric: IdleFn = (cb) =>
  typeof requestIdleCallback === 'function' ? requestIdleCallback(cb, { timeout: 400 }) : (setTimeout(cb, 60) as unknown as number)
const cic = (id: number) => (typeof cancelIdleCallback === 'function' ? cancelIdleCallback(id) : clearTimeout(id))
function requestIdle(cb: () => void) {
  return ric(cb)
}
function cancelIdle(id: number) {
  cic(id)
}
