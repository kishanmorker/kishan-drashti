// Starting quality tier and the frame-time governor (spec section 14).
// Tier 0/1/2 = stage DPR 1.0 / 1.25 / 1.5 (never the phone's native ~1.69), embers 50 / 90 / 120.

export type Tier = 0 | 1 | 2
export const TIER_DPR: Record<Tier, number> = { 0: 1, 1: 1.25, 2: 1.5 }
export const EMBER_CAP: Record<Tier, number> = { 0: 50, 1: 90, 2: 120 }

export function startTier(): Tier {
  const q = new URLSearchParams(location.search).get('tier')
  if (q === '0' || q === '1' || q === '2') return Number(q) as Tier
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  const mem = nav.deviceMemory ?? 4
  const cores = nav.hardwareConcurrency ?? 4
  let t: Tier = mem >= 8 && cores >= 8 ? 2 : mem >= 4 ? 1 : 0
  if (nav.connection?.saveData && t > 1) t = 1
  return t
}

/** Rolling 30-frame mean of frame intervals while the stage draws continuously. Above 22 ms: step down (never in the
 *  middle of a gesture). Below 12 ms for 3 s: step up once. */
export class Governor {
  private dts: number[] = []
  private goodSince = 0
  private steppedUp = false
  touching = false

  push(dt: number, now: number): 'down' | 'up' | null {
    if (dt <= 0 || dt > 250) {
      this.dts.length = 0
      return null
    }
    this.dts.push(dt)
    if (this.dts.length > 30) this.dts.shift()
    if (this.dts.length < 30) return null
    const mean = this.dts.reduce((a, b) => a + b, 0) / this.dts.length
    if (mean > 22 && !this.touching) {
      this.dts.length = 0
      this.goodSince = 0
      return 'down'
    }
    if (mean < 12) {
      if (!this.goodSince) this.goodSince = now
      else if (now - this.goodSince > 3000 && !this.steppedUp) {
        this.steppedUp = true
        this.goodSince = 0
        return 'up'
      }
    } else this.goodSince = 0
    return null
  }

  reset() {
    this.dts.length = 0
  }
}
