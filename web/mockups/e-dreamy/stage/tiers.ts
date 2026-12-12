// Quality tiers (spec 14): chosen at boot, stepped down by a frame-time governor at rests only.
import { flags, net } from '../lib/qs'

export type Tier = 0 | 1 | 2

export const TIER = {
  dpr: [1.0, 1.25, 1.5] as const,
  coupleH: [768, 896, 1024] as const,
  soloH: [900, 1100, 1280] as const,
  taps: [4, 6, 8] as const,
  points: [120, 220, 320] as const,
  lanterns: [30, 60, 90] as const,
}

export function startTier(): Tier {
  if (flags.tier != null) return flags.tier
  const n = net()
  if (n.saveData || n.effectiveType === '2g' || n.effectiveType === 'slow-2g') return 0
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
  const cores = navigator.hardwareConcurrency ?? 4
  if (mem >= 4 && cores >= 6 && !matchMedia('(pointer: coarse)').matches) return 2
  // phones (the owner's vivo included) start at T1; T2 is earned by the governor
  return 1
}

/** Rolling 30-frame average while rendering: steps down after 20 frames above 22 ms, up below 12 ms after 3 s. */
export class Governor {
  private times: number[] = []
  private slow = 0
  private lastChange = performance.now()
  /** after a step-down the tier never climbs back above it (QA: on a 90 Hz phone 11 ms frame intervals read as
   *  "fast", so T1 -> T2 -> T1 could repeat, each change a canvas resize) */
  private ceiling: Tier = 2
  want: Tier
  constructor(public tier: Tier) {
    this.want = tier
  }
  sample(ms: number) {
    if (ms <= 0 || ms > 250) return
    this.times.push(ms)
    if (this.times.length > 30) this.times.shift()
    if (ms > 22) this.slow++
    const avg = this.times.reduce((a, b) => a + b, 0) / this.times.length
    const now = performance.now()
    if (this.slow >= 20 && this.want > 0) {
      this.want = (this.want - 1) as Tier
      this.ceiling = this.want
      this.slow = 0
      this.times = []
      this.lastChange = now
    } else if (this.times.length >= 30 && avg < 12 && this.want < this.ceiling && now - this.lastChange > 3000 && flags.tier == null) {
      this.want = (this.want + 1) as Tier
      this.times = []
      this.lastChange = now
    }
  }
}
