// Motion tokens (MOTION.md): every scroll-linked value is a pure function of position through one of these.
export type Ease = (t: number) => number

function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t
  const sy = (t: number) => ((ay * t + by) * t + cy) * t
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 6; i++) {
      const e = sx(t) - x
      const d = dx(t)
      if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break
      t -= e / d
    }
    if (t < 0 || t > 1) {
      let lo = 0
      let hi = 1
      t = x
      for (let i = 0; i < 24; i++) {
        if (sx(t) < x) lo = t
        else hi = t
        t = (lo + hi) / 2
      }
    }
    return sy(t)
  }
}

export const E = {
  lin: ((t: number) => t) as Ease,
  /** taps, toasts, popups */
  out: bezier(0.22, 1, 0.36, 1),
  /** pose changes (scroll-linked) */
  camera: bezier(0.65, 0, 0.35, 1),
  /** a title's axes landing: quick start, long settle */
  ink: bezier(0.2, 0.7, 0.1, 1),
  /** world front: quick out of the hands, settling into the corners (stage 2: the camera's push-in fills the
   *  screen with the couple, so the bloom must show around them early) */
  front: bezier(0.22, 0.55, 0.45, 1),
  /** intro shutter */
  shutter: bezier(0.7, 0, 0.3, 1),
  /** the outfit change */
  smoother: ((t: number) => t * t * t * (t * (t * 6 - 15) + 10)) as Ease,
} as const
export type EaseName = keyof typeof E

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Progress of `x` through [a, b], clamped. */
export const prog = (x: number, a: number, b: number) => clamp01((x - a) / (b - a))
