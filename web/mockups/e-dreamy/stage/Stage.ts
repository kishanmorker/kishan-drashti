// The one WebGL2 stage canvas (spec 13). Renders ON DEMAND only: `frame()` draws when the packed uniforms changed
// beyond an epsilon, otherwise it does nothing and the canvas keeps its last picture. Premultiplied, mipmapped figure
// textures (no dark halos), highp, compile/link logs checked, context loss reported to the caller.
import { COMPOSITE_FS, FULL_VS, POINTS_FS, POINTS_VS } from './glsl'
import { NOISE_SIZE, noiseTile } from './noise'
import { antColors } from '../palettes'
import { hex3 } from '../worlds'

export interface FigureRef {
  key: string
  box: [number, number, number, number]
  /** lod left, lod right, split u, feather u */
  focus: [number, number, number, number]
  /** a, b, v0, side */
  cut: [number, number, number, number]
}

export interface PointsRef {
  /** instance data key (built by the caller, uploaded once per key) */
  key: string
  count: number
  mode: 0 | 1
  cMid: number
  progress: number
  alpha: number
  sway: number
  rise: number
  sizeK: number
  dots: [number, number, number][]
}

export interface Frame {
  view: [number, number]
  svh: number
  worldA: Float32Array
  worldB: Float32Array
  figA: FigureRef | null
  figB: FigureRef | null
  legs: [number, number]
  wrap: number
  ambient: number
  halo: [number, number, number, number]
  hands: [number, number, number, number]
  veil: {
    kind: number
    origin: [number, number]
    dir: [number, number]
    c: number
    core: number
    ramp: number
    billow: number
    opSky: number
    opFig: number
    lift: number
    lodMax: number
    swapC: number
    swapFine: number
    skyFeather: number
    skyC: number
    foldDir: [number, number]
    foldScale: number
    foldPhase: number
    foldAmp: number
    zari: number
    density: number
    silk: [number, number, number]
    light: [number, number, number]
    /** the - edge's hem (trailing / top / left): rgb, alpha */
    hem: [number, number, number, number]
    /** the + edge's hem (leading / bottom / right): rgb, alpha */
    hem2: [number, number, number, number]
    /** sheen position (band units -1..1), sheen strength, sparkle strength, exposure lift */
    sheen: [number, number, number, number]
    /** hem width (px), density at the core, density at the edges, sparkle cell (px) */
    weave: [number, number, number, number]
    /** the sparkle's colour */
    spark: [number, number, number]
    /** how much the silk hides the figure (0.12 sheer organza; the Lagna cloth more) */
    cover: number
    /** the antarpat only (kind 3; zeros elsewhere): woven border, sathiyo, sag of the held top edge (px), rim light */
    ant: [number, number, number, number]
    /** the antarpat only: the mist's one world blend (0 old, 1 new; -1 = follow the sky line), unused x3 */
    ant2: [number, number, number, number]
  }
  mist: [number, number, number, number]
  points: PointsRef | null
}

interface Tex {
  tex: WebGLTexture
  w: number
  h: number
}

const COMP_UNIFORMS = [
  'uRes', 'uView', 'uSvh', 'uNoise', 'uFigA', 'uFigB', 'uBoxA', 'uBoxB', 'uFocA', 'uFocB', 'uCutA', 'uCutB', 'uFig', 'uTex',
  'uHalo', 'uHands', 'uWA', 'uWB', 'uV0', 'uV1', 'uV2', 'uV3', 'uV4', 'uV5', 'uSilk', 'uSilkLight', 'uHem', 'uHem2', 'uV6', 'uV7', 'uSpark', 'uMist', 'uAnt', 'uAnt2', 'uAntK', 'uAntG',
] as const
const PT_UNIFORMS = ['uView', 'uSvh', 'uNoise', 'uV0', 'uV1', 'uMist', 'uPt', 'uPt2', 'uDot0', 'uDot1', 'uDot2', 'uFigA', 'uBoxA'] as const

export class Stage {
  readonly gl: WebGL2RenderingContext
  private comp: WebGLProgram
  private pts: WebGLProgram
  private uc: Record<string, WebGLUniformLocation | null> = {}
  private up: Record<string, WebGLUniformLocation | null> = {}
  private vaoFull: WebGLVertexArrayObject
  private vaoPts: WebGLVertexArrayObject
  private instBuf: WebGLBuffer
  private instKey = ''
  private noise: WebGLTexture
  private blank: WebGLTexture
  private tex = new Map<string, Tex>()
  private lastPack: Float32Array | null = null
  private pack = new Float32Array(512)
  dpr = 1.25
  cssW = 0
  cssH = 0
  lost = false
  onLost: (() => void) | null = null
  onRestored: (() => void) | null = null
  renderer = ''
  /** ms of the last render call (CPU side, for the governor) */
  lastMs = 0
  frames = 0

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    })
    if (!gl) throw new Error('webgl2 unavailable')
    this.gl = gl
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info')
      this.renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
    } catch {
      this.renderer = '?'
    }
    // KHR_parallel_shader_compile: the GPU process compiles while the main thread stays free (ready() waits)
    this.par = gl.getExtension('KHR_parallel_shader_compile')
    this.comp = this.program(FULL_VS, COMPOSITE_FS)
    this.pts = this.program(POINTS_VS, POINTS_FS)
    this.vaoFull = gl.createVertexArray()!
    // points: 4 corners (triangle strip) + per-instance aA, aB
    this.vaoPts = gl.createVertexArray()!
    gl.bindVertexArray(this.vaoPts)
    const corners = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, corners)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    this.instBuf = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf)
    gl.bufferData(gl.ARRAY_BUFFER, 8 * 4 * 4, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0)
    gl.vertexAttribDivisor(1, 1)
    gl.enableVertexAttribArray(2)
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16)
    gl.vertexAttribDivisor(2, 1)
    gl.bindVertexArray(null)
    // noise tile
    this.noise = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.noise)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
    // a 1x1 transparent texture for empty figure slots
    this.blank = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, this.blank)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    canvas.addEventListener('webglcontextlost', this.handleLost, false)
    canvas.addEventListener('webglcontextrestored', this.handleRestored, false)
  }

  private par: { COMPLETION_STATUS_KHR: number } | null = null
  private linked = false
  private shaders: [WebGLProgram, WebGLShader, WebGLShader][] = []

  /** Resolves once both programs have linked (polled per frame where the extension exists); throws on errors. */
  async ready(): Promise<void> {
    const gl = this.gl
    if (this.par) {
      const done = () => this.shaders.every(([p]) => gl.getProgramParameter(p, this.par!.COMPLETION_STATUS_KHR))
      for (let i = 0; i < 600 && !done(); i++) await new Promise((r) => requestAnimationFrame(r))
    }
    for (const [p, vs, fs] of this.shaders) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        const log = (gl.getShaderInfoLog(vs) || '') + (gl.getShaderInfoLog(fs) || '') + (gl.getProgramInfoLog(p) || '')
        throw new Error('stage program failed: ' + log.slice(0, 400))
      }
    }
    for (const n of COMP_UNIFORMS) this.uc[n] = gl.getUniformLocation(this.comp, n)
    for (const n of PT_UNIFORMS) this.up[n] = gl.getUniformLocation(this.pts, n)
    this.linked = true
  }

  private handleLost = (e: Event) => {
    e.preventDefault()
    this.lost = true
    this.onLost?.()
  }
  private handleRestored = () => {
    this.onRestored?.()
  }

  private program(vs: string, fs: string): WebGLProgram {
    const gl = this.gl
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const p = gl.createProgram()!
    const v = sh(gl.VERTEX_SHADER, vs)
    const f = sh(gl.FRAGMENT_SHADER, fs)
    gl.attachShader(p, v)
    gl.attachShader(p, f)
    gl.linkProgram(p)
    this.shaders.push([p, v, f])
    return p
  }

  resize(cssW: number, cssH: number, dpr: number) {
    this.cssW = cssW
    this.cssH = cssH
    this.dpr = dpr
    const w = Math.max(1, Math.round(cssW * dpr))
    const h = Math.max(1, Math.round(cssH * dpr))
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
    }
    this.lastPack = null
  }

  has(key: string) {
    return this.tex.has(key)
  }
  keys() {
    return [...this.tex.keys()]
  }

  /** Uploads a premultiplied bitmap (or an <img>, premultiplied on upload) with mipmaps. */
  upload(key: string, src: ImageBitmap | HTMLImageElement) {
    if (this.lost) return
    const gl = this.gl
    const old = this.tex.get(key)
    if (old) gl.deleteTexture(old.tex)
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(src instanceof ImageBitmap))
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const w = src instanceof ImageBitmap ? src.width : src.naturalWidth
    const h = src instanceof ImageBitmap ? src.height : src.naturalHeight
    this.tex.set(key, { tex: t, w, h })
    this.lastPack = null
  }

  drop(key: string) {
    const t = this.tex.get(key)
    if (!t) return
    this.gl.deleteTexture(t.tex)
    this.tex.delete(key)
  }

  /** Instance data for the points (8 floats per instance), uploaded once per key. */
  setPoints(key: string, data: Float32Array) {
    if (this.instKey === key || this.lost) return
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf)
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
    this.instKey = key
    this.lastPack = null
  }
  get pointsKey() {
    return this.instKey
  }

  private packFrame(f: Frame): Float32Array {
    const P = this.pack
    let i = 0
    const put = (...v: number[]) => {
      for (const x of v) P[i++] = x
    }
    put(f.view[0], f.view[1], f.svh, this.canvas.width, this.canvas.height)
    for (let k = 0; k < 48; k += 4) put(f.worldA[k], f.worldA[k + 1], f.worldA[k + 2], f.worldA[k + 3], f.worldB[k], f.worldB[k + 1], f.worldB[k + 2], f.worldB[k + 3])
    for (const fig of [f.figA, f.figB]) {
      if (fig) put(fig.key.length, ...fig.box, ...fig.focus, ...fig.cut, this.tex.has(fig.key) ? 1 : 0)
      else put(-1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    }
    put(...f.legs, f.wrap, f.ambient, ...f.halo, ...f.hands, ...f.mist)
    const v = f.veil
    put(v.kind, ...v.origin, ...v.dir, v.c, v.core, v.ramp, v.billow, v.opSky, v.opFig, v.lift, v.lodMax, v.swapC, v.swapFine, v.skyFeather, v.skyC)
    put(...v.foldDir, v.foldScale, v.foldPhase, v.foldAmp, v.zari, v.density, ...v.silk, ...v.light, ...v.hem, ...v.hem2, ...v.sheen, ...v.weave, ...v.spark, v.cover, ...v.ant, ...v.ant2)
    const p = f.points
    if (p) put(p.count, p.mode, p.cMid, p.progress, p.alpha, p.sway, p.rise, p.sizeK, p.key.length)
    else put(-1, 0, 0, 0, 0, 0, 0, 0, 0)
    return P.subarray(0, i)
  }

  /** Draws if anything changed beyond epsilon; returns true when a frame was drawn. */
  frame(f: Frame, force = false): boolean {
    if (this.lost || !this.linked || this.gl.isContextLost()) return false
    const packed = this.packFrame(f)
    const last = this.lastPack
    if (!force && last && last.length === packed.length) {
      let same = true
      for (let k = 0; k < packed.length; k++) {
        if (Math.abs(packed[k] - last[k]) > 1e-4) {
          same = false
          break
        }
      }
      // keys that changed but have the same length still differ in the texture they bind
      if (same && f.figA?.key === this.lastA && f.figB?.key === this.lastB) return false
    }
    this.lastPack = Float32Array.from(packed)
    this.lastA = f.figA?.key
    this.lastB = f.figB?.key
    const t0 = performance.now()
    this.draw(f)
    this.lastMs = performance.now() - t0
    this.frames++
    return true
  }
  private lastA: string | undefined
  private lastB: string | undefined

  private bindFig(unit: number, fig: FigureRef | null): { t: Tex | null } {
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE0 + unit)
    const t = fig ? (this.tex.get(fig.key) ?? null) : null
    gl.bindTexture(gl.TEXTURE_2D, t ? t.tex : this.blank)
    return { t }
  }

  private draw(f: Frame) {
    const gl = this.gl
    const W = this.canvas.width
    const H = this.canvas.height
    gl.viewport(0, 0, W, H)
    gl.disable(gl.BLEND)
    gl.useProgram(this.comp)
    const u = this.uc
    gl.uniform2f(u.uRes, W, H)
    gl.uniform2f(u.uView, f.view[0], f.view[1])
    gl.uniform1f(u.uSvh, f.svh)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.noise)
    gl.uniform1i(u.uNoise, 0)
    const a = this.bindFig(1, f.figA)
    gl.uniform1i(u.uFigA, 1)
    const b = this.bindFig(2, f.figB)
    gl.uniform1i(u.uFigB, 2)
    // base lod: texture texels per drawn device px along y
    const baseLod = (fig: FigureRef | null, t: Tex | null) => (fig && t ? Math.max(0, Math.log2(t.h / Math.max(1, fig.box[3] * this.dpr))) : 0)
    const boxOf = (fig: FigureRef | null, t: Tex | null) => (fig && t ? fig.box : [0, 0, 0, 0])
    gl.uniform4fv(u.uBoxA, boxOf(f.figA, a.t))
    gl.uniform4fv(u.uBoxB, boxOf(f.figB, b.t))
    gl.uniform4fv(u.uFocA, f.figA ? f.figA.focus : [0, 0, 0.5, 0.05])
    gl.uniform4fv(u.uFocB, f.figB ? f.figB.focus : [0, 0, 0.5, 0.05])
    gl.uniform4fv(u.uCutA, f.figA ? f.figA.cut : [0, 0, 0, 0])
    gl.uniform4fv(u.uCutB, f.figB ? f.figB.cut : [0, 0, 0, 0])
    gl.uniform4f(u.uFig, f.legs[0], f.legs[1], f.wrap, f.ambient)
    // inside a veil the couple is defocused under the silk: two fewer taps there (never below 3) lighten the heaviest
    // passes (organza, antarpat, lanterns) on a mid-range phone's GPU, where the defocus disc reads the same through the
    // weave (phone QA, 12 Dec)
    const taps = f.veil.kind > 0 ? Math.max(3, this.taps - 2) : this.taps
    gl.uniform4f(u.uTex, baseLod(f.figA, a.t), baseLod(f.figB, b.t), taps, f.veil.cover)
    gl.uniform4fv(u.uHalo, f.halo)
    gl.uniform4fv(u.uHands, f.hands)
    gl.uniform4fv(u.uWA, f.worldA)
    gl.uniform4fv(u.uWB, f.worldB)
    const v = f.veil
    gl.uniform4f(u.uV0, v.origin[0], v.origin[1], v.dir[0], v.dir[1])
    gl.uniform4f(u.uV1, v.c, v.core, v.ramp, v.billow)
    gl.uniform4f(u.uV2, v.opSky, v.opFig, v.lift, v.lodMax)
    gl.uniform4f(u.uV3, v.swapC, v.swapFine, v.skyFeather, v.skyC)
    gl.uniform4f(u.uV4, v.foldDir[0], v.foldDir[1], v.foldScale, v.foldPhase)
    gl.uniform4f(u.uV5, v.foldAmp, v.kind, v.zari, v.density)
    gl.uniform3fv(u.uSilk, v.silk)
    gl.uniform3fv(u.uSilkLight, v.light)
    gl.uniform4fv(u.uHem, v.hem)
    gl.uniform4fv(u.uHem2, v.hem2)
    gl.uniform4fv(u.uV6, v.sheen)
    gl.uniform4fv(u.uV7, v.weave)
    gl.uniform3fv(u.uSpark, v.spark)
    gl.uniform4fv(u.uMist, f.mist)
    gl.uniform4fv(u.uAnt, v.ant)
    gl.uniform4fv(u.uAnt2, v.ant2)
    const ac = antColors()
    gl.uniform3fv(u.uAntK, hex3(ac.kum))
    gl.uniform3fv(u.uAntG, hex3(ac.gold))
    gl.bindVertexArray(this.vaoFull)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    const p = f.points
    if (p && p.count > 0 && this.instKey === p.key) {
      gl.useProgram(this.pts)
      const q = this.up
      gl.uniform2f(q.uView, f.view[0], f.view[1])
      gl.uniform1f(q.uSvh, f.svh)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.noise)
      gl.uniform1i(q.uNoise, 0)
      gl.uniform4f(q.uV0, v.origin[0], v.origin[1], v.dir[0], v.dir[1])
      gl.uniform4f(q.uV1, v.c, v.core, v.ramp, v.billow)
      gl.uniform4fv(q.uMist, f.mist)
      gl.uniform4f(q.uPt, p.mode, p.cMid, p.progress, p.alpha)
      gl.uniform4f(q.uPt2, p.sway, p.rise, p.sizeK, v.kind === 1 ? 1 : 0)
      gl.uniform3fv(q.uDot0, p.dots[0])
      gl.uniform3fv(q.uDot1, p.dots[1])
      gl.uniform3fv(q.uDot2, p.dots[2])
      // the couple's alpha for the lanterns (unit 1 still holds figure A from the composite)
      gl.uniform1i(q.uFigA, 1)
      gl.uniform4fv(q.uBoxA, boxOf(f.figA, a.t))
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.bindVertexArray(this.vaoPts)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, p.count)
      gl.disable(gl.BLEND)
    }
    gl.bindVertexArray(null)
  }

  taps = 6

  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.handleLost)
    this.canvas.removeEventListener('webglcontextrestored', this.handleRestored)
    try {
      for (const t of this.tex.values()) this.gl.deleteTexture(t.tex)
      this.tex.clear()
      this.gl.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      /* already gone */
    }
  }
}
