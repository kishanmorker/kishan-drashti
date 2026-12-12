// The one WebGL2 canvas of this mockup: a full-screen composite pass and a points pass, drawn ON DEMAND only (the clock
// calls draw() when scroll, a tween or live embers change something; at rest it draws nothing and the last frame
// stays on screen). Casts are premultiplied and mipmapped (no dark halos); only a few are resident at once.
import { COUPLE } from '../../_shared/kit'
import { INTRO } from '../../_shared/intro'
import { slice } from '../idle'
import type { CastKey } from '../scenes'
import { noise, NOISE_N } from './noise'
import { normalsFromAlpha } from './normal'
import { COMPOSITE_FS, FULLSCREEN_VS, POINTS_FS, POINTS_VS } from './shaders'
import type { Rect } from './titles'

export type V2 = [number, number]
export type V3 = [number, number, number]

export interface SlotState {
  plate: WebGLTexture
  title: WebGLTexture
  cast: WebGLTexture
  norm: WebGLTexture
  castRect: Rect
  titleRect: Rect
  castLod: number
  keyL: V3
  keyS: number
  keyCol: V3
  rimL: V3
  rimCol: V3
  titleLit: V3
  floor: V3
  look: [number, number, number, number]
  spot: [number, number, number, number]
  cut: V3
  relight: number
  shadowOff: V2
  /** a lamp carried past as a poster lands: x (CSS px), strength, unused, half-width (CSS px) */
  glide: [number, number, number, number]
  /** the agni flicker (Lagna) */
  flick: number
}

export interface DrawState {
  slots: [SlotState, SlotState]
  mode: 0 | 1 | 2
  ring: number
  ignite: number
  core: V3
  glow: V3
  outer: V3
  outerOn: number
  glowW: number
  coreW: number
  softW: number
  lineK: number
  cam: number
  anchor: V2
  hands: V2
  rmax: number
  fog: number
  fogTop: number
  settle: number
  grain: number
  seed: number
  flash: number
  diya: number
  diyaC: V2
  diyaR: V2
  defringe: number
  boost: number
  fade: number
  fogAll: number
  flare: number
  noiseScale: number
}

export interface CastRes {
  key: CastKey
  tex: WebGLTexture
  w: number
  h: number
  /** 64x80 RGBA thumbnail of the whole canvas (cloth-gate strength for embers) */
  thumb: Uint8ClampedArray
  bmp: ImageBitmap
  group: 'couple' | 'groom' | 'bride'
  lastUsed: number
}

export function castUrl(key: CastKey, lang: 'gu' | 'en' | 'hi' = 'gu'): string {
  if (key === 'groom') return INTRO[lang].groom.image
  if (key === 'bride') return INTRO[lang].bride.image
  return COUPLE[key]
}

/** Decoded cast bitmaps by URL, fetched and decoded off the main thread (createImageBitmap). The welcome warms the
 *  title card's cast while the guest reads it, so the stage's boot only uploads. */
const decoded = new Map<string, Promise<ImageBitmap>>()
export function decodeCast(url: string): Promise<ImageBitmap> {
  let p = decoded.get(url)
  if (!p) {
    p = fetch(url)
      .then((r) => r.blob())
      .then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply', resizeHeight: CAST_H, resizeQuality: 'high' }))
    decoded.set(url, p)
    p.catch(() => decoded.delete(url))
  }
  return p
}

// eight looks (hero, two solos, the date/Lagna, Pithi, Sangeet, Satak, closing); six resident means scrolling back
// over the last few changes never re-uploads (each is ~4.5 MB of texture with mips)
const MAX_CASTS = 6
export const THUMB = { w: 64, h: 80 }
export const CAST_H = 1024

export class Stage {
  readonly gl: WebGL2RenderingContext
  private comp!: WebGLProgram
  private pts!: WebGLProgram
  private uc: Record<string, WebGLUniformLocation | null> = {}
  private up: Record<string, WebGLUniformLocation | null> = {}
  private vbo!: WebGLBuffer
  private vao!: WebGLVertexArrayObject
  private emptyVao!: WebGLVertexArrayObject
  noiseTex!: WebGLTexture
  black!: WebGLTexture
  flatNormal!: WebGLTexture
  private casts = new Map<CastKey, CastRes>()
  private loading = new Map<CastKey, Promise<CastRes | null>>()
  private normals = new Map<string, WebGLTexture>()
  private plates = new Map<string, WebGLTexture>()
  private titles = new Map<string, WebGLTexture>()
  lost = false
  dpr = 1
  vw = 1
  H = 1
  maxPoints = 600

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: 'default',
      preserveDrawingBuffer: false,
      depth: false,
      stencil: false,
    })
    if (!gl) throw new Error('webgl2 unavailable')
    this.gl = gl
  }

  /** Compiles both programs without blocking: with KHR_parallel_shader_compile the driver compiles on its own threads
   *  and we poll COMPLETION_STATUS between frames (a sync status query would wait for the compile). */
  async init(): Promise<boolean> {
    const gl = this.gl
    const ext = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
    const comp = this.startProgram(FULLSCREEN_VS, COMPOSITE_FS)
    const pts = this.startProgram(POINTS_VS, POINTS_FS)
    if (ext) {
      const t0 = performance.now()
      const done = (p: WebGLProgram) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR) as boolean
      while (!(done(comp.p) && done(pts.p)) && !gl.isContextLost() && performance.now() - t0 < 10_000)
        await new Promise((r) => setTimeout(r, 16))
    }
    this.comp = this.finishProgram(comp, 'composite')
    this.pts = this.finishProgram(pts, 'points')
    await slice(true)
    const names = [
      'uView', 'uViewPx', 'uDpr', 'uCam', 'uAnchor', 'uHands', 'uRmax', 'uRing', 'uMode', 'uIgnite', 'uCore', 'uGlow', 'uOuter',
      'uOuterOn', 'uGlowW', 'uCoreW', 'uSoftW', 'uLineK', 'uNoise', 'uNoiseScale', 'uFog', 'uFogTop', 'uSettle', 'uGrain', 'uSeed',
      'uFlash', 'uDiya', 'uDiyaC', 'uDiyaR', 'uDefringe', 'uBoost', 'uFade', 'uFogAll', 'uTitleBase', 'uKick', 'uBrass', 'uSil',
      'uPlate0', 'uPlate1', 'uTitle0', 'uTitle1', 'uCast0', 'uCast1', 'uNorm0', 'uNorm1',
    ]
    for (const n of names) this.uc[n] = gl.getUniformLocation(this.comp, n)
    for (const n of ['uCastRect', 'uTitleRect', 'uKeyL', 'uKeyS', 'uKeyCol', 'uRimL', 'uRimCol', 'uTitleLit', 'uFloor', 'uLook', 'uSpot', 'uCut', 'uRelight', 'uShadowOff', 'uCastLod', 'uGlide', 'uFlick'])
      this.uc[n] = gl.getUniformLocation(this.comp, n + '[0]')
    for (const n of ['uView', 'uDpr', 'uCam', 'uAnchor', 'uHands', 'uRmax', 'uRing', 'uMode', 'uNoise', 'uNoiseScale', 'uCast0', 'uCast1', 'uFlare', 'uFade'])
      this.up[n] = gl.getUniformLocation(this.pts, n)
    for (const n of ['uCastRect', 'uLook']) this.up[n] = gl.getUniformLocation(this.pts, n + '[0]')

    // textures that always exist
    const { u8 } = noise()
    this.noiseTex = this.tex(NOISE_N, NOISE_N, gl.R8, gl.RED, u8, gl.REPEAT)
    this.black = this.tex(1, 1, gl.RGBA8, gl.RGBA, new Uint8Array([0, 0, 0, 0]), gl.CLAMP_TO_EDGE)
    this.flatNormal = this.tex(1, 1, gl.RG8, gl.RG, new Uint8Array([128, 128]), gl.CLAMP_TO_EDGE)

    this.emptyVao = gl.createVertexArray()!
    this.vao = gl.createVertexArray()!
    gl.bindVertexArray(this.vao)
    this.vbo = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo)
    gl.bufferData(gl.ARRAY_BUFFER, this.maxPoints * 8 * 4, gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0)
    gl.enableVertexAttribArray(1)
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16)
    gl.bindVertexArray(null)
    return true
  }

  /** Starts compiling and linking (no status query yet, so nothing waits on the driver). */
  private startProgram(vs: string, fs: string) {
    const gl = this.gl
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const v = sh(gl.VERTEX_SHADER, vs)
    const f = sh(gl.FRAGMENT_SHADER, fs)
    const p = gl.createProgram()!
    gl.attachShader(p, v)
    gl.attachShader(p, f)
    gl.linkProgram(p)
    return { p, v, f }
  }

  private finishProgram({ p, v, f }: { p: WebGLProgram; v: WebGLShader; f: WebGLShader }, label: string): WebGLProgram {
    const gl = this.gl
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      const log = (s: WebGLShader, k: string) => (gl.getShaderParameter(s, gl.COMPILE_STATUS) ? '' : `${k}: ${gl.getShaderInfoLog(s)} `)
      throw new Error(`${label} ${log(v, 'vs')}${log(f, 'fs')}link: ${gl.getProgramInfoLog(p)}`)
    }
    return p
  }

  private tex(w: number, h: number, ifmt: number, fmt: number, data: ArrayBufferView | null, wrap: number): WebGLTexture {
    const gl = this.gl
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, gl.UNSIGNED_BYTE, data)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    return t
  }

  private canvasTex(src: HTMLCanvasElement, ifmt: number, fmt: number, old?: WebGLTexture): WebGLTexture {
    const gl = this.gl
    const t = old ?? gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, fmt, gl.UNSIGNED_BYTE, src)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }

  resize(vw: number, H: number, dpr: number) {
    this.vw = vw
    this.H = H
    this.dpr = dpr
    const w = Math.max(1, Math.round(vw * dpr))
    const h = Math.max(1, Math.round(H * dpr))
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
    }
  }

  // ---- resources -------------------------------------------------------------------------------------------------

  plate(key: string, paint: () => HTMLCanvasElement): WebGLTexture {
    let t = this.plates.get(key)
    if (!t) {
      t = this.canvasTex(paint(), this.gl.RGBA8, this.gl.RGBA)
      this.plates.set(key, t)
    }
    return t
  }

  hasPlate(key: string) {
    return this.plates.has(key)
  }

  title(key: string, raster: () => HTMLCanvasElement | null): WebGLTexture {
    let t = this.titles.get(key)
    if (!t) {
      const r = raster()
      t = r ? this.canvasTex(r, this.gl.RG8, this.gl.RG) : this.black
      this.titles.set(key, t)
    }
    return t
  }

  /** The title texture if it is already made (never rasterises inside a frame). */
  peekTitle(key: string): WebGLTexture | null {
    return this.titles.get(key) ?? null
  }

  /** Any texture of the same title at another quality tier (keys end in |tier): shown while the new one is made. */
  titleLike(prefix: string): WebGLTexture | null {
    for (const [k, t] of this.titles) if (k.startsWith(prefix)) return t
    return null
  }

  /** Makes the title texture and drops that title's textures from other tiers. */
  makeTitle(key: string, prefix: string, raster: () => HTMLCanvasElement | null): WebGLTexture {
    const t = this.title(key, raster)
    for (const [k, old] of [...this.titles]) {
      if (k === key || !k.startsWith(prefix)) continue
      if (old !== this.black) this.gl.deleteTexture(old)
      this.titles.delete(k)
    }
    return t
  }

  dropTitles() {
    for (const t of this.titles.values()) if (t !== this.black) this.gl.deleteTexture(t)
    this.titles.clear()
  }

  dropPlates() {
    for (const t of this.plates.values()) this.gl.deleteTexture(t)
    this.plates.clear()
  }

  castNow(key: CastKey): CastRes | null {
    const c = this.casts.get(key)
    if (c) c.lastUsed = performance.now()
    return c ?? null
  }

  normalFor(group: string): WebGLTexture {
    return this.normals.get(group) ?? this.flatNormal
  }

  loadCast(key: CastKey, lang: 'gu' | 'en' | 'hi' = 'gu', urgent = false): Promise<CastRes | null> {
    const have = this.casts.get(key)
    if (have) return Promise.resolve(have)
    const pending = this.loading.get(key)
    if (pending) return pending
    const p = (async () => {
      try {
        const url = castUrl(key, lang)
        const bmp = await decodeCast(url)
        // the bitmap now belongs to this stage (evicting it closes it); a later load decodes afresh
        decoded.delete(url)
        // upload, then the normal map, each in a task of its own
        await slice(urgent)
        if (this.lost) return null
        return await this.upload(key, bmp, urgent)
      } catch (e) {
        console.warn('cast load failed', key, e)
        return null
      } finally {
        this.loading.delete(key)
      }
    })()
    this.loading.set(key, p)
    return p
  }

  private async upload(key: CastKey, bmp: ImageBitmap, urgent: boolean): Promise<CastRes | null> {
    const gl = this.gl
    // evict least recently used beyond the budget (never the ones used in the last second)
    if (this.casts.size >= MAX_CASTS) {
      const now = performance.now()
      const lru = [...this.casts.values()].filter((c) => now - c.lastUsed > 1000).sort((a, b) => a.lastUsed - b.lastUsed)[0]
      if (lru) {
        gl.deleteTexture(lru.tex)
        lru.bmp.close()
        this.casts.delete(lru.key)
      }
    }
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    const levels = Math.floor(Math.log2(Math.max(bmp.width, bmp.height))) + 1
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, bmp.width, bmp.height)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bmp)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const group: CastRes['group'] = key === 'groom' ? 'groom' : key === 'bride' ? 'bride' : 'couple'
    if (!this.normals.has(group)) {
      // the cast counts as ready only with its normals (the rest relight uses them: no pop when they arrive)
      await slice(urgent)
      if (this.lost) return null
      const nm = await normalsFromAlpha(bmp, bmp.width, bmp.height, () => slice(urgent))
      if (this.lost) return null
      if (!this.normals.has(group)) this.normals.set(group, this.tex(nm.w, nm.h, gl.RG8, gl.RG, nm.data, gl.CLAMP_TO_EDGE))
    }
    const tc = document.createElement('canvas')
    tc.width = THUMB.w
    tc.height = THUMB.h
    const tx = tc.getContext('2d', { willReadFrequently: true })!
    tx.drawImage(bmp, 0, 0, THUMB.w, THUMB.h)
    const thumb = tx.getImageData(0, 0, THUMB.w, THUMB.h).data
    const res: CastRes = { key, tex: t, w: bmp.width, h: bmp.height, thumb, bmp, group, lastUsed: performance.now() }
    this.casts.set(key, res)
    return res
  }

  // ---- drawing ---------------------------------------------------------------------------------------------------

  draw(s: DrawState, points: Float32Array, nPoints: number) {
    const gl = this.gl
    if (this.lost || gl.isContextLost()) return
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.disable(gl.BLEND)
    gl.useProgram(this.comp)
    gl.bindVertexArray(this.emptyVao)
    const u = this.uc
    const [A, B] = s.slots
    gl.uniform2f(u.uView, this.vw, this.H)
    gl.uniform2f(u.uViewPx, this.canvas.width, this.canvas.height)
    gl.uniform1f(u.uDpr, this.canvas.width / this.vw)
    gl.uniform1f(u.uCam, s.cam)
    gl.uniform2f(u.uAnchor, s.anchor[0], s.anchor[1])
    gl.uniform2f(u.uHands, s.hands[0], s.hands[1])
    gl.uniform1f(u.uRmax, s.rmax)
    gl.uniform1f(u.uRing, s.ring)
    gl.uniform1i(u.uMode, s.mode)
    gl.uniform1f(u.uIgnite, s.ignite)
    gl.uniform3fv(u.uCore, s.core)
    gl.uniform3fv(u.uGlow, s.glow)
    gl.uniform3fv(u.uOuter, s.outer)
    gl.uniform1f(u.uOuterOn, s.outerOn)
    gl.uniform1f(u.uGlowW, s.glowW)
    gl.uniform1f(u.uCoreW, s.coreW)
    gl.uniform1f(u.uSoftW, s.softW)
    gl.uniform1f(u.uLineK, s.lineK)
    gl.uniform1f(u.uNoiseScale, s.noiseScale)
    gl.uniform1f(u.uFog, s.fog)
    gl.uniform1f(u.uFogTop, s.fogTop)
    gl.uniform1f(u.uSettle, s.settle)
    gl.uniform1f(u.uGrain, s.grain)
    gl.uniform1f(u.uSeed, s.seed)
    gl.uniform1f(u.uFlash, s.flash)
    gl.uniform1f(u.uDiya, s.diya)
    gl.uniform2f(u.uDiyaC, s.diyaC[0], s.diyaC[1])
    gl.uniform2f(u.uDiyaR, s.diyaR[0], s.diyaR[1])
    gl.uniform1f(u.uDefringe, s.defringe)
    gl.uniform1f(u.uBoost, s.boost)
    gl.uniform1f(u.uFade, s.fade)
    gl.uniform1f(u.uFogAll, s.fogAll)
    gl.uniform3f(u.uTitleBase, 0.957, 0.902, 0.8)
    gl.uniform3f(u.uKick, 0.949, 0.722, 0.329)
    gl.uniform3f(u.uBrass, 0.949, 0.722, 0.329)
    gl.uniform3f(u.uSil, 0.055, 0.051, 0.149)
    const flat = (f: (x: SlotState) => number[]) => new Float32Array([...f(A), ...f(B)])
    gl.uniform4fv(u.uCastRect, flat((x) => [x.castRect.x, x.castRect.y, x.castRect.w, x.castRect.h]))
    gl.uniform4fv(u.uTitleRect, flat((x) => [x.titleRect.x, x.titleRect.y, x.titleRect.w, x.titleRect.h]))
    gl.uniform3fv(u.uKeyL, flat((x) => x.keyL))
    gl.uniform1fv(u.uKeyS, flat((x) => [x.keyS]))
    gl.uniform3fv(u.uKeyCol, flat((x) => x.keyCol))
    gl.uniform3fv(u.uRimL, flat((x) => x.rimL))
    gl.uniform3fv(u.uRimCol, flat((x) => x.rimCol))
    gl.uniform3fv(u.uTitleLit, flat((x) => x.titleLit))
    gl.uniform3fv(u.uFloor, flat((x) => x.floor))
    gl.uniform4fv(u.uLook, flat((x) => x.look))
    gl.uniform4fv(u.uSpot, flat((x) => x.spot))
    gl.uniform3fv(u.uCut, flat((x) => x.cut))
    gl.uniform1fv(u.uRelight, flat((x) => [x.relight]))
    gl.uniform2fv(u.uShadowOff, flat((x) => x.shadowOff))
    gl.uniform1fv(u.uCastLod, flat((x) => [x.castLod]))
    gl.uniform4fv(u.uGlide, flat((x) => x.glide))
    gl.uniform1fv(u.uFlick, flat((x) => [x.flick]))
    const bind = (unit: number, t: WebGLTexture, loc: WebGLUniformLocation | null) => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.uniform1i(loc, unit)
    }
    bind(0, this.noiseTex, u.uNoise)
    bind(1, A.plate, u.uPlate0)
    bind(2, B.plate, u.uPlate1)
    bind(3, A.title, u.uTitle0)
    bind(4, B.title, u.uTitle1)
    bind(5, A.cast, u.uCast0)
    bind(6, B.cast, u.uCast1)
    bind(7, A.norm, u.uNorm0)
    bind(8, B.norm, u.uNorm1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    if (nPoints > 0) {
      gl.useProgram(this.pts)
      gl.bindVertexArray(this.vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, points, 0, Math.min(nPoints, this.maxPoints) * 8)
      const p = this.up
      gl.uniform2f(p.uView, this.vw, this.H)
      gl.uniform1f(p.uDpr, this.canvas.width / this.vw)
      gl.uniform1f(p.uCam, s.cam)
      gl.uniform2f(p.uAnchor, s.anchor[0], s.anchor[1])
      gl.uniform2f(p.uHands, s.hands[0], s.hands[1])
      gl.uniform1f(p.uRmax, s.rmax)
      gl.uniform1f(p.uRing, s.ring)
      gl.uniform1i(p.uMode, s.mode)
      gl.uniform1f(p.uNoiseScale, s.noiseScale)
      gl.uniform1f(p.uFlare, s.flare)
      gl.uniform1f(p.uFade, s.fade)
      gl.uniform4fv(p.uCastRect, flat((x) => [x.castRect.x, x.castRect.y, x.castRect.w, x.castRect.h]))
      gl.uniform4fv(p.uLook, flat((x) => x.look))
      bind(0, this.noiseTex, p.uNoise)
      bind(5, A.cast, p.uCast0)
      bind(6, B.cast, p.uCast1)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.drawArrays(gl.POINTS, 0, Math.min(nPoints, this.maxPoints))
      gl.disable(gl.BLEND)
      gl.bindVertexArray(null)
    }
  }

  /** Frees everything (replay / unmount). */
  destroy() {
    const gl = this.gl
    for (const c of this.casts.values()) {
      gl.deleteTexture(c.tex)
      c.bmp.close()
    }
    this.casts.clear()
    this.dropTitles()
    this.dropPlates()
    for (const t of this.normals.values()) gl.deleteTexture(t)
    this.normals.clear()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
