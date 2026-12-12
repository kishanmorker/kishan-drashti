// At most two live WebGL contexts after the welcome: the kept glass engine (idle) and the stage. The kept sweep makes
// two more (the gather's field and the wave); once the sweep has finished they are handed back to the GPU here,
// without touching the kept component (its own context-lost handlers drop the canvases and rebuild on the next sweep).
type Rec = { canvas: HTMLCanvasElement; gl: WebGLRenderingContext | WebGL2RenderingContext }
const recs: Rec[] = []
let installed = false

export function installContextRecorder() {
  if (installed || typeof HTMLCanvasElement === 'undefined') return
  installed = true
  const og = HTMLCanvasElement.prototype.getContext
  const patched = function (this: HTMLCanvasElement, type: string, opts?: unknown) {
    const ctx = (og as (this: HTMLCanvasElement, t: string, o?: unknown) => RenderingContext | null).call(this, type, opts)
    if (ctx && (type === 'webgl2' || type === 'webgl') && !recs.some((r) => r.gl === ctx)) {
      recs.push({ canvas: this, gl: ctx as WebGL2RenderingContext })
    }
    return ctx
  }
  ;(HTMLCanvasElement.prototype as unknown as { getContext: typeof patched }).getContext = patched
}

export const sweeping = () => document.documentElement.hasAttribute('data-sweep')

/** Resolves once the kept sweep has finished (MutationObserver on html[data-sweep]; fallback 4 s). */
export function afterSweep(grace = 200, fallback = 4000): Promise<void> {
  return new Promise((resolve) => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      mo.disconnect()
      clearTimeout(t)
      setTimeout(resolve, grace)
    }
    const mo = new MutationObserver(() => {
      if (!sweeping()) finish()
    })
    const t = setTimeout(finish, fallback)
    // The sweep marks the root a moment after the tap; wait for it to appear and then go.
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-sweep'] })
    setTimeout(() => {
      if (!sweeping()) finish()
    }, 1500)
  })
}

/** Hands the sweep's gather and wave contexts back (the glass engine and the stage stay). */
export function releaseSweepContexts(): number {
  let n = 0
  for (const r of recs) {
    const c = r.canvas
    const sweepCanvas = c.hasAttribute('data-glass-gather') || c.hasAttribute('data-sweep-band')
    if (!sweepCanvas || r.gl.isContextLost()) continue
    r.gl.getExtension('WEBGL_lose_context')?.loseContext()
    n++
  }
  return n
}

export function liveContexts(): number {
  return recs.filter((r) => !r.gl.isContextLost()).length
}
