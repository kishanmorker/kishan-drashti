// The one WebGL2 canvas (spec 6.6): raw WebGL2, one program, one full-screen triangle, render on demand only (it draws
// when its inputs change and never loops at rest). Couples are uploaded premultiplied with mipmaps; their keyline
// masks are R8. Only the textures the next prints need are resident.
import { FRAG, VERT } from './shaders'
import { C, rgb } from '../palette'

export interface Side {
  key: string
  /** Couple box in CSS px: left, top, width, height. */
  box: { left: number; top: number; w: number; h: number }
  ctr: string
  deep: string
  /** The two faces: centre x, y and radii x, y in CSS px (they are never printed, see shaders.ts). */
  faces?: [number, number, number, number][]
}

export interface PrintParams {
  p: number
  mode: 0 | 1
  pitch: number
  oldField: string
  newField: string
  a?: Side | null
  b?: Side | null
  sticker: boolean
  keyline?: number
  /** The reveal line (front units) below which the new page shows through, or undefined for none. */
  revL?: number
  /** The wet dye: how far the new field is deepened toward wetCol while it prints in (0 = flat). */
  wet?: number
  wetCol?: string
  /** A riding sticker (wow pass): A lifted off and carried away (side 1) or B riding in to its place (side 2). */
  ride?: Ride | null
}

/** A sticker moved as one rigid piece: about its centre (cx, cy) rotated by rot (rad) and scaled, then moved by
 *  (dx, dy); its print is offset by (px, py). CSS px. */
export interface Ride {
  side: 1 | 2
  cx: number
  cy: number
  rot: number
  scale: number
  dx: number
  dy: number
  px: number
  py: number
}

interface Tex {
  tex: WebGLTexture
  mask: WebGLTexture
  w: number
  h: number
  boxH: number
}

const U = [
  'uA', 'uB', 'uKA', 'uKB', 'uBoxA', 'uBoxB', 'uRes', 'uBuf', 'uPrint', 'uP', 'uPitch', 'uBand', 'uTilt', 'uJit', 'uMargin',
  'uAA', 'uSticker', 'uLodA', 'uLodB', 'uPixA', 'uPixB', 'uOldField', 'uNewField', 'uCtrA', 'uCtrB', 'uDeepA', 'uDeepB',
  'uKey', 'uHasA', 'uHasB', 'uMode', 'uRevL', 'uRev', 'uFA0', 'uFA1', 'uFB0', 'uFB1', 'uWet', 'uWetCol',
  'uRide', 'uRideT', 'uRideD', 'uRideP',
] as const

/** The front's constants (spec 6.3), shared by the shader uniforms and the DOM (chips, top bar, the reveal clip). */
export const BAND = 0.42
export const TILT = Math.tan((6 * Math.PI) / 180)
export const JIT = 0.025
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)

/** Resolves in the next idle slot (or soon): one slice of texture work per slot. */
function idleSlot(timeout = 250): Promise<void> {
  return new Promise((res) => {
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(() => res(), { timeout })
    else setTimeout(res, 16)
  })
}

// Couples decoded ahead (the welcome decodes the cover's couple while the guest reads it): url@WxH -> bitmap. Each is
// handed out once (the texture upload closes it); a later request decodes again.
const decoded = new Map<string, Promise<ImageBitmap>>()
async function decodeBitmap(url: string, w: number, h: number): Promise<ImageBitmap> {
  const blob = await (await fetch(url)).blob()
  return createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' })
}
/** Starts decoding a couple off the main thread at the texture size the stage will ask for. */
export function predecode(url: string, w: number, h: number) {
  const key = `${new URL(url, location.href).href}@${w}x${h}`
  if (decoded.has(key) || typeof createImageBitmap === 'undefined') return
  const p = decodeBitmap(url, w, h)
  p.catch(() => decoded.delete(key))
  decoded.set(key, p)
}
function bitmapFor(url: string, w: number, h: number): Promise<ImageBitmap> {
  const href = new URL(url, location.href).href
  const key = `${href}@${w}x${h}`
  const p = decoded.get(key)
  if (p) {
    decoded.delete(key)
    return p
  }
  // decoded ahead at another size (the stage started on a lower tier): free it
  for (const [k, q] of decoded) {
    if (!k.startsWith(href + '@')) continue
    decoded.delete(k)
    void q.then((b) => b.close()).catch(() => {})
  }
  return decodeBitmap(url, w, h)
}

export class Stage {
  readonly canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext | null = null
  private prog: WebGLProgram | null = null
  private u: Record<string, WebGLUniformLocation | null> = {}
  private dummy: WebGLTexture | null = null
  private tex = new Map<string, Tex>()
  private pending = new Map<string, Promise<boolean>>()
  dpr = 1
  W = 1
  H = 1
  ok = false
  lost = false
  shown = false
  disposed = false
  /** Frame intervals while printing (for the tier governor). */
  private lastDraw = 0
  intervals: number[] = []
  onLost?: () => void
  onRestored?: () => void
  texH = 1000

  constructor(canvas: HTMLCanvasElement, dpr: number) {
    this.canvas = canvas
    this.dpr = dpr
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.lost = true
      this.ok = false
      this.tex.clear()
      this.pending.clear()
      this.hide()
      if (!this.disposed) this.onLost?.()
    })
    canvas.addEventListener('webglcontextrestored', () => {
      this.lost = false
      this.init()
      this.onRestored?.()
    })
  }

  private vs: WebGLShader | null = null
  private fs: WebGLShader | null = null
  private par: { COMPLETION_STATUS_KHR: number } | null = null

  /** Synchronous boot (context restore): compile, link and set up at once. */
  init(): boolean {
    if (!this.begin()) return false
    return this.finish()
  }

  /** First half of the boot: the context, and the shaders handed to the driver to compile and link. With
   *  KHR_parallel_shader_compile nothing waits here: the GPU process compiles while the page goes on, and `poll()` says
   *  when the program is ready (on the vivo a synchronous compile and link was one 300-400 ms task after the sweep). */
  begin(): boolean {
    const gl = this.canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, depth: false, stencil: false, powerPreference: 'default' })
    if (!gl) return (this.ok = false)
    this.gl = gl
    this.par = gl.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    this.vs = sh(gl.VERTEX_SHADER, VERT)
    this.fs = sh(gl.FRAGMENT_SHADER, FRAG)
    const prog = gl.createProgram()!
    gl.attachShader(prog, this.vs)
    gl.attachShader(prog, this.fs)
    gl.bindAttribLocation(prog, 0, 'aPos')
    gl.linkProgram(prog)
    this.prog = prog
    return true
  }

  /** True once the program has been compiled and linked (always true without the extension: finish() then waits). */
  poll(): boolean {
    const gl = this.gl
    if (!gl || !this.prog || !this.par || gl.isContextLost()) return true
    return !!gl.getProgramParameter(this.prog, this.par.COMPLETION_STATUS_KHR)
  }

  /** Second half: link status (logs checked), the triangle, uniforms and the dummy texture. */
  finish(): boolean {
    const gl = this.gl
    const prog = this.prog
    if (!gl || !prog) return (this.ok = false)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS) && !gl.isContextLost()) {
      for (const s of [this.vs, this.fs]) {
        if (s && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('[d] shader compile failed', gl.getShaderInfoLog(s))
      }
      console.error('[d] program link failed', gl.getProgramInfoLog(prog))
      this.prog = null
      return (this.ok = false)
    }
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    for (const n of U) this.u[n] = gl.getUniformLocation(prog, n)
    gl.uniform1i(this.u.uA, 0)
    gl.uniform1i(this.u.uB, 1)
    gl.uniform1i(this.u.uKA, 2)
    gl.uniform1i(this.u.uKB, 3)
    this.dummy = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, this.dummy)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    gl.disable(gl.BLEND)
    gl.disable(gl.DEPTH_TEST)
    this.ok = true
    this.resize(this.W, this.H, this.dpr)
    return true
  }

  resize(W: number, H: number, dpr = this.dpr) {
    this.W = W
    this.H = H
    this.dpr = dpr
    const bw = Math.max(1, Math.round(W * dpr))
    const bh = Math.max(1, Math.round(H * dpr))
    if (this.canvas.width !== bw) this.canvas.width = bw
    if (this.canvas.height !== bh) this.canvas.height = bh
    this.canvas.style.width = W + 'px'
    this.canvas.style.height = H + 'px'
  }

  has(key: string) {
    return this.tex.has(key)
  }

  // ---- the front, in the same units as the shader (y down, CSS px of this canvas) ------------------------------------
  private margin(pitch: number) {
    return 0.5 * TILT * (this.W / this.H) + 0.03 + pitch / this.H
  }
  /** The front's position f at print progress p. */
  front(p: number, pitch: number) {
    const m = this.margin(pitch)
    return 1 + m + BAND - p * (1 + 2 * m + BAND)
  }
  /** Local print time of the lattice cell at (x, y), without its jitter. */
  tAt(p: number, x: number, y: number, pitch: number) {
    const g = y / this.H + TILT * (x / this.W - 0.5) * (this.W / this.H)
    return clamp01((g + BAND - this.front(p, pitch)) / BAND)
  }
  /** The reveal line: every cell wholly below it is fully dyed whatever its jitter (t >= 0.62). */
  revealLine(p: number, pitch: number) {
    return this.front(p, pitch) - 0.38 * BAND + JIT + (0.8 * pitch) / this.H
  }
  /** The reveal line in CSS px: its y at the left and right edges. */
  revealY(p: number, pitch: number): [number, number] {
    const yl = this.H * this.revealLine(p, pitch)
    return [yl + (TILT * this.W) / 2, yl - (TILT * this.W) / 2]
  }

  /** Decodes and uploads a couple (and bakes its keyline mask for a box boxH CSS px tall). The work is spread out: the
   *  decode runs off the main thread (often already done on the welcome, see `predecode`), the colour texture and its
   *  mipmaps go up in one idle slot and the keyline mask is baked and uploaded in the next (QA: on the vivo the stage
   *  boot after the open tap was a run of 250-400 ms tasks). */
  prepare(key: string, img: HTMLImageElement, boxH: number, keyline: number): Promise<boolean> {
    if (this.tex.has(key)) return Promise.resolve(true)
    const p = this.pending.get(key)
    if (p) return p
    const job = (async () => {
      let src: CanvasImageSource = img
      try {
        if (!img.complete || !img.naturalWidth) await img.decode()
        const th = Math.min(this.texH, img.naturalHeight)
        const tw = Math.round((th * img.naturalWidth) / img.naturalHeight)
        try {
          // decoded and resized from the (cached) file off the main thread: from an <img> element Chrome did this work
          // on the main thread, a 25-30 ms task per couple (100+ ms at 4x CPU) while the guest was scrolling (QA)
          src = await bitmapFor(img.currentSrc || img.src, tw, th)
        } catch {
          try {
            src = await createImageBitmap(img, { resizeWidth: tw, resizeHeight: th, resizeQuality: 'high' })
          } catch {
            /* draw the image directly */
          }
        }
        await idleSlot()
        let gl = this.gl
        if (!gl || !this.ok || this.lost) return false
        // slice 1: the colour texture and its mipmaps
        const t0 = performance.now()
        const cv = document.createElement('canvas')
        cv.width = tw
        cv.height = th
        const c2 = cv.getContext('2d')!
        c2.imageSmoothingQuality = 'high'
        c2.drawImage(src, 0, 0, tw, th)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
        const t = gl.createTexture()!
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.generateMipmap(gl.TEXTURE_2D)
        performance.measure('d:tex ' + key, { start: t0 })
        // slice 2: the keyline mask, the alpha dilated by the keyline width, at half the texture's size (an R8 mask read
        // with linear filtering; 16 stamps on the ring and 8 at half radius leave scallops under 0.2 px)
        await idleSlot()
        gl = this.gl
        if (!gl || !this.ok || this.lost) {
          if (gl && !gl.isContextLost()) gl.deleteTexture(t)
          return false
        }
        const t1 = performance.now()
        const mw = Math.ceil(tw / 2)
        const mh = Math.ceil(th / 2)
        const mk = document.createElement('canvas')
        mk.width = mw
        mk.height = mh
        const m2 = mk.getContext('2d')!
        const r = (keyline * mh) / Math.max(1, boxH)
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2
          m2.drawImage(cv, Math.cos(a) * r, Math.sin(a) * r, mw, mh)
          if (i % 2 === 0) m2.drawImage(cv, Math.cos(a + 0.2) * r * 0.5, Math.sin(a + 0.2) * r * 0.5, mw, mh)
        }
        m2.drawImage(cv, 0, 0, mw, mh)
        m2.globalCompositeOperation = 'source-in'
        m2.fillStyle = '#fff'
        m2.fillRect(0, 0, tw, th)
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
        const k = gl.createTexture()!
        gl.bindTexture(gl.TEXTURE_2D, k)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, mk)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        cv.width = cv.height = mk.width = mk.height = 1
        this.tex.set(key, { tex: t, mask: k, w: tw, h: th, boxH })
        performance.measure('d:mask ' + key, { start: t1 })
        return true
      } catch (e) {
        console.error('[d] texture failed', key, e)
        return false
      } finally {
        if (src !== img && 'close' in src) (src as ImageBitmap).close()
        this.pending.delete(key)
      }
    })()
    this.pending.set(key, job)
    return job
  }

  /** Keeps only these textures resident. */
  keep(keys: Set<string>) {
    const gl = this.gl
    if (!gl) return
    for (const [k, t] of this.tex) {
      if (keys.has(k)) continue
      gl.deleteTexture(t.tex)
      gl.deleteTexture(t.mask)
      this.tex.delete(k)
    }
  }

  resident() {
    return [...this.tex.keys()]
  }

  /** Draws one frame (a pure function of the params). */
  draw(P: PrintParams) {
    const gl = this.gl
    if (!gl || !this.ok || this.lost || !this.prog) return false
    const now = performance.now()
    if (this.lastDraw && now - this.lastDraw < 120) {
      this.intervals.push(now - this.lastDraw)
      if (this.intervals.length > 30) this.intervals.shift()
    }
    this.lastDraw = now
    const u = this.u
    gl.viewport(0, 0, this.canvas.width, this.canvas.height)
    gl.useProgram(this.prog)
    const A = P.a ? this.tex.get(P.a.key) : undefined
    const B = P.b ? this.tex.get(P.b.key) : undefined
    const bind = (unit: number, t: WebGLTexture | null | undefined) => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_2D, t ?? this.dummy)
    }
    bind(0, A?.tex)
    bind(1, B?.tex)
    bind(2, A?.mask)
    bind(3, B?.mask)
    gl.uniform2f(u.uRes, this.W, this.H)
    gl.uniform2f(u.uBuf, this.canvas.width, this.canvas.height)
    gl.uniform2f(u.uPrint, 6, 6)
    gl.uniform1f(u.uP, P.p)
    gl.uniform1f(u.uPitch, P.pitch)
    gl.uniform1f(u.uBand, BAND)
    gl.uniform1f(u.uTilt, TILT)
    gl.uniform1f(u.uJit, JIT)
    gl.uniform1f(u.uMargin, this.margin(P.pitch))
    gl.uniform1i(u.uRev, P.revL === undefined ? 0 : 1)
    gl.uniform1f(u.uRevL, P.revL ?? 0)
    gl.uniform1f(u.uAA, 0.75 / this.dpr)
    gl.uniform1f(u.uSticker, P.sticker ? 1 : 0)
    const side = (s: Side | null | undefined, t: Tex | undefined, box: string, lod: string, pix: string, ctr: string, deep: string, has: string, f0: string, f1: string) => {
      const fa = s?.faces?.[0] ?? [-9999, -9999, 1, 1]
      const fb = s?.faces?.[1] ?? [-9999, -9999, 1, 1]
      gl.uniform4f(u[f0], fa[0], fa[1], fa[2], fa[3])
      gl.uniform4f(u[f1], fb[0], fb[1], fb[2], fb[3])
      if (s && t) {
        gl.uniform4f(u[box], s.box.left, s.box.top, s.box.w, s.box.h)
        const texPerCss = t.h / s.box.h
        gl.uniform1f(u[lod], Math.max(0, Math.log2(P.pitch * texPerCss)))
        gl.uniform1f(u[pix], Math.max(0, Math.log2(texPerCss / this.dpr)))
        gl.uniform3fv(u[ctr], rgb(s.ctr))
        gl.uniform3fv(u[deep], rgb(s.deep))
        gl.uniform1i(u[has], 1)
      } else {
        gl.uniform4f(u[box], -9999, -9999, 1, 1)
        gl.uniform1i(u[has], 0)
        gl.uniform3fv(u[ctr], rgb(s?.ctr ?? '#000000'))
        gl.uniform3fv(u[deep], rgb('#000000'))
      }
    }
    side(P.a, A, 'uBoxA', 'uLodA', 'uPixA', 'uCtrA', 'uDeepA', 'uHasA', 'uFA0', 'uFA1')
    side(P.b, B, 'uBoxB', 'uLodB', 'uPixB', 'uCtrB', 'uDeepB', 'uHasB', 'uFB0', 'uFB1')
    gl.uniform1f(u.uWet, P.wet ?? 0)
    gl.uniform3fv(u.uWetCol, rgb(P.wetCol ?? P.newField))
    gl.uniform3fv(u.uOldField, rgb(P.oldField))
    gl.uniform3fv(u.uNewField, rgb(P.newField))
    gl.uniform3fv(u.uKey, rgb(C.chokha))
    gl.uniform1i(u.uMode, P.mode)
    const r = P.ride
    gl.uniform1i(u.uRide, r && (r.side === 1 ? A : B) ? r.side : 0)
    gl.uniform4f(u.uRideT, r?.cx ?? 0, r?.cy ?? 0, r?.rot ?? 0, r?.scale ?? 1)
    gl.uniform2f(u.uRideD, r?.dx ?? 0, r?.dy ?? 0)
    gl.uniform2f(u.uRideP, r?.px ?? 6, r?.py ?? 6)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    this.show()
    return true
  }

  /** Average frame interval over the last frames of continuous printing. */
  avgInterval() {
    if (this.intervals.length < 20) return 0
    return this.intervals.reduce((a, b) => a + b, 0) / this.intervals.length
  }

  show() {
    if (this.shown) return
    this.shown = true
    this.canvas.style.visibility = 'visible'
  }

  hide() {
    if (!this.shown) return
    this.shown = false
    this.canvas.style.visibility = 'hidden'
    this.lastDraw = 0
  }

  /** Hands the context back (replay, unmount). */
  lose() {
    this.disposed = true
    this.hide()
    const gl = this.gl
    if (!gl) return
    this.keep(new Set())
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    this.ok = false
    this.gl = null
  }
}
