// WebGL context bookkeeping. The kept OpenButton makes its own contexts (its glass, then the sweep's wave canvases);
// once the sweep has left the page we hand the sweep's contexts back (WEBGL_lose_context), so after the reveal only
// the button's idle glass and our stage are live (the brief's limit of two). The kept sweep makes fresh contexts on
// the next press, so "watch from the start" still plays it.
type Rec = { ctx: WebGLRenderingContext | WebGL2RenderingContext; canvas: HTMLCanvasElement | OffscreenCanvas; t: number }
const recs: Rec[] = []
let installed = false
let pressAt = Infinity

/** Call before anything renders: records every WebGL context the page makes. */
export function installContextRecorder() {
  if (installed || typeof HTMLCanvasElement === 'undefined') return
  installed = true
  const wrap = (proto: { getContext: (...a: unknown[]) => unknown }) => {
    const orig = proto.getContext
    proto.getContext = function (this: HTMLCanvasElement | OffscreenCanvas, ...args: unknown[]) {
      const ctx = orig.apply(this, args) as Rec['ctx'] | null
      const kind = String(args[0])
      if (ctx && (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') && !recs.some((r) => r.ctx === ctx))
        recs.push({ ctx, canvas: this, t: performance.now() })
      return ctx
    }
  }
  wrap(HTMLCanvasElement.prototype as unknown as { getContext: (...a: unknown[]) => unknown })
  if (typeof OffscreenCanvas !== 'undefined') wrap(OffscreenCanvas.prototype as unknown as { getContext: (...a: unknown[]) => unknown })
}

/** The press on the kept button: every context made from here on belongs to its sweep. */
export function markPress() {
  pressAt = performance.now()
}

const shown = (c: HTMLCanvasElement | OffscreenCanvas) => {
  if (!(c instanceof HTMLCanvasElement) || !c.isConnected) return false
  const b = c.getBoundingClientRect()
  const cs = getComputedStyle(c)
  return b.width > 0 && b.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'
}

/** After the sweep: hand back the sweep's contexts (those made between the press and this call, so never our stage's)
 *  as soon as each canvas has left the screen. Resolves after the first pass; a canvas still showing is checked
 *  again every 500 ms (released after 8 s at the latest). */
export function releaseSweep(): Promise<void> {
  if (pressAt === Infinity) return Promise.resolve()
  const since = pressAt
  const until = performance.now()
  let tries = 0
  const tick = () => {
    let waiting = 0
    for (const r of recs) {
      if (r.t < since || r.t > until || r.ctx.isContextLost()) continue
      if (shown(r.canvas) && tries < 16) {
        waiting++
        continue
      }
      try {
        r.ctx.getExtension('WEBGL_lose_context')?.loseContext()
      } catch {
        // already gone
      }
    }
    if (waiting) {
      tries++
      setTimeout(tick, 500)
    }
  }
  tick()
  return Promise.resolve()
}

/** Resolves once every context the sweep made (after the press) has gone, or after maxMs: our stage's context is made
 *  only then, so at most two are ever live after the press settles (the button's idle glass and ours). */
export function sweepGone(maxMs: number): Promise<void> {
  if (pressAt === Infinity) return Promise.resolve()
  const since = pressAt
  const t0 = performance.now()
  return new Promise((res) => {
    const poll = () => {
      const live = recs.some((r) => r.t >= since && !r.ctx.isContextLost())
      if (!live || performance.now() - t0 >= maxMs) res()
      else setTimeout(poll, 150)
    }
    poll()
  })
}

/** QA: how many recorded contexts are still live. */
export const liveContexts = () => recs.filter((r) => !r.ctx.isContextLost()).length

/** QA: every recorded context (made when, lost or live, on the page or not) and the press time. */
export const contextReport = () => ({
  press: pressAt === Infinity ? null : Math.round(pressAt),
  live: liveContexts(),
  all: recs.map((r) => ({
    t: Math.round(r.t),
    lost: r.ctx.isContextLost(),
    connected: r.canvas instanceof HTMLCanvasElement ? r.canvas.isConnected : 'offscreen',
  })),
})
