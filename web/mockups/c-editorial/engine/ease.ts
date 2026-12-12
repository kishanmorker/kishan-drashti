// The eases of MOTION.md, as plain functions of 0..1 (no GSAP at runtime: one clock, idle at rest).
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Progress of x through [a, b], clamped to 0..1. */
export const prog = (x: number, a: number, b: number) => (b <= a ? (x >= b ? 1 : 0) : clamp01((x - a) / (b - a)))

/** set: power2.out */
export const set = (t: number) => 1 - (1 - t) * (1 - t)
/** cover: power2.in */
export const cover = (t: number) => t * t
/** glide / iris: power2.inOut */
export const glide = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
/** crease: easeInOutCubic */
export const crease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
/** breath: power2.out */
export const breath = set

/** The tap ease of every timed UI answer. */
export const TAP = 'cubic-bezier(.22,1,.36,1)'
export const POWER2_IN = 'cubic-bezier(.55,.085,.68,.53)'
export const POWER2_OUT = 'cubic-bezier(.25,.46,.45,.94)'
