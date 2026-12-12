// WebGL context bookkeeping. C draws nothing in WebGL of its own; the only contexts on the page are the kept
// button's (the shared glass engine, then the sweep's wave, band and lean). After the reveal the sweep's contexts are
// handed back (WEBGL_lose_context), so at most the idle glass engine stays live. The kept sweep re-creates its
// contexts on the next sweep when one was lost (glass-sweep.ts), so "See the welcome again" still plays it.
type Rec = { ctx: WebGLRenderingContext | WebGL2RenderingContext; canvas: HTMLCanvasElement | OffscreenCanvas; t: number }
const recs: Rec[] = []
let installed = false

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

/** Contexts not lost yet. */
export function liveContexts(): number {
  return recs.filter((r) => !r.ctx.isContextLost()).length
}

/** Hand back every context made at or after `since` (the press) whose canvas is no longer on screen. */
export function releaseSince(since: number) {
  for (const r of recs) {
    if (r.t < since || r.ctx.isContextLost()) continue
    const c = r.canvas
    const shown = c instanceof HTMLCanvasElement && c.isConnected && c.getBoundingClientRect().width > 0 && getComputedStyle(c).visibility !== 'hidden' && getComputedStyle(c).display !== 'none'
    if (shown) continue
    try {
      r.ctx.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      /* ignore */
    }
  }
}

export function contextReport() {
  return recs.map((r) => ({
    press: Math.round(pressAt),
    t: Math.round(r.t),
    lost: r.ctx.isContextLost(),
    kind: r.ctx instanceof WebGL2RenderingContext ? 'webgl2' : 'webgl',
    connected: r.canvas instanceof HTMLCanvasElement ? r.canvas.isConnected : 'offscreen',
  }))
}

let pressAt = Infinity
/** The tap on the kept button: every context made from here on belongs to its sweep. */
export function markPress() {
  pressAt = performance.now()
}
/** After the reveal: once the sweep's canvases have left the page, hand their contexts back (polls for up to 8 s). */
export function releaseAfterSweep() {
  if (pressAt === Infinity) return
  const since = pressAt
  let tries = 0
  const tick = () => {
    const mine = recs.filter((r) => r.t >= since && !r.ctx.isContextLost())
    const onScreen = mine.some((r) => r.canvas instanceof HTMLCanvasElement && r.canvas.isConnected)
    if (!onScreen || tries > 16) {
      releaseSince(since)
      return
    }
    tries++
    setTimeout(tick, 500)
  }
  setTimeout(tick, 1200)
}
