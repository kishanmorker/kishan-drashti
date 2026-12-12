// Quality tiers (spec 14): tier 2 = canvas DPR 1.5 and the Lagna swell; tier 1 = DPR 1.25; tier 0 = DOM mode (no
// canvas). The governor steps down one tier when prints average over 22 ms a frame, at the next rest only.
export type Tier = 0 | 1 | 2

/** Before any context exists: forced tier, Save-Data. Returns null when the stage may boot. */
export function preTier(): { tier: Tier; reason: string } | null {
  const q = new URLSearchParams(location.search).get('tier')
  if (q === '0') return { tier: 0, reason: '?tier=0' }
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (nav.connection?.saveData) return { tier: 0, reason: 'save-data' }
  return null
}

/** With the stage's own context: the starting tier from the renderer and the device. */
export function startingTier(gl: WebGL2RenderingContext): { tier: Tier; renderer: string; reason: string } {
  const q = new URLSearchParams(location.search).get('tier')
  let renderer = ''
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
  } catch {
    /* unknown */
  }
  if (q === '1' || q === '2') return { tier: +q as Tier, renderer, reason: '?tier=' }
  const r = renderer.toLowerCase()
  const nav = navigator as Navigator & { deviceMemory?: number }
  // A software renderer starts on the low tier (not DOM mode): the governor steps down if it cannot keep up.
  if (/swiftshader|llvmpipe|software/.test(r)) return { tier: 1, renderer, reason: 'software renderer' }
  const old = /adreno[^\d]*([1-5]\d\d)\b/.test(r) || /mali-(g(3\d|5[0-2])|t\d)/.test(r) || /powervr/.test(r)
  if ((nav.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 6 || old) return { tier: 1, renderer, reason: 'modest device' }
  return { tier: 2, renderer, reason: 'default' }
}

export const tierDpr = (t: Tier) => Math.min(t === 2 ? 1.5 : 1.25, window.devicePixelRatio || 1)
