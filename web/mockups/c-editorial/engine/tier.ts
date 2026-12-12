// The starting quality tier (spec 14) and a frame-time governor that steps down during turns, the iris and breaths.
//   T0 prisms with brightness() shading, title breath
//   T1 prisms without the filter, breath stepped in 6 stops
//   T2 a hard wipe behind the line (every pixel old or new), titles at rest axes, no sky dots
//   T3 reduced motion: the linear magazine, no transitions at all
import { prefersReducedMotion } from '../../_shared/kit'

export type Tier = 0 | 1 | 2 | 3

export function startingTier(): Tier {
  try {
    const q = new URLSearchParams(location.search).get('tier')
    if (q && /^[0-3]$/.test(q)) return Number(q) as Tier
  } catch {
    /* ignore */
  }
  if (prefersReducedMotion()) return 3
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const mem = nav.deviceMemory ?? 4
  const cores = nav.hardwareConcurrency ?? 4
  if (nav.connection?.saveData || mem < 2) return 2
  if (mem >= 4 && cores >= 6) return 0
  return 1
}

/** Rolling 30-frame average while something moves; above 22 ms step down (never below T2), under 12 ms for 3 s at a
 *  rest step back up, at most once a minute. */
export function createGovernor(get: () => Tier, setTier: (t: Tier) => void) {
  const win: number[] = []
  let goodFor = 0
  let lastUp = 0
  return {
    frame(dt: number, busy: boolean) {
      if (!busy) return
      win.push(dt * 1000)
      if (win.length > 30) win.shift()
      if (win.length < 30) return
      const avg = win.reduce((a, b) => a + b, 0) / win.length
      const t = get()
      if (avg > 22 && t < 2) {
        setTier((t + 1) as Tier)
        win.length = 0
        goodFor = 0
      } else if (avg < 12) {
        goodFor += dt
      } else goodFor = 0
    },
    rest(now: number) {
      const t = get()
      if (goodFor > 3 && t > 0 && t < 3 && now - lastUp > 60000) {
        lastUp = now
        goodFor = 0
        setTier((t - 1) as Tier)
      }
    },
  }
}
