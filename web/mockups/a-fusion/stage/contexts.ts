// At most two live WebGL contexts after the welcome: the kept glass engine and this page's stage. The kept sweep
// makes two more (the gather's field and the wave); once the sweep has finished they are handed back to the GPU
// here, without touching the kept component (its own handlers drop the canvases when the context goes).
type Rec = { canvas: HTMLCanvasElement | OffscreenCanvas; gl: WebGLRenderingContext | WebGL2RenderingContext }
const recs: Rec[] = []
let installed = false

export function installContextRecorder() {
  if (installed || typeof HTMLCanvasElement === 'undefined') return
  installed = true
  const og = HTMLCanvasElement.prototype.getContext
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ;(HTMLCanvasElement.prototype as any).getContext = function (this: HTMLCanvasElement, type: string, opts?: unknown) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ctx = (og as any).call(this, type, opts)
    if (ctx && (type === 'webgl2' || type === 'webgl') && !recs.some((r) => r.gl === ctx)) recs.push({ canvas: this, gl: ctx })
    return ctx
  }
}

/** True while the kept sweep is on screen (it marks the root during its view transition). */
export const sweeping = () => document.documentElement.hasAttribute('data-sweep')

/** Resolves once the sweep has finished (or at once if none is running), then a short grace period. */
export function afterSweep(grace = 250): Promise<void> {
  return new Promise((resolve) => {
    const done = () => setTimeout(resolve, grace)
    if (!sweeping()) return done()
    const mo = new MutationObserver(() => {
      if (!sweeping()) {
        mo.disconnect()
        done()
      }
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-sweep'] })
  })
}

/** Hands the sweep's gather and wave contexts back (the glass engine and the stage stay). */
export function releaseSweepContexts(): number {
  let n = 0
  for (const r of recs) {
    const c = r.canvas as HTMLCanvasElement
    const sweepCanvas = typeof c.hasAttribute === 'function' && (c.hasAttribute('data-glass-gather') || c.hasAttribute('data-sweep-band'))
    if (!sweepCanvas || r.gl.isContextLost()) continue
    r.gl.getExtension('WEBGL_lose_context')?.loseContext()
    n++
  }
  return n
}

export function liveContexts(): number {
  return recs.filter((r) => !r.gl.isContextLost()).length
}
