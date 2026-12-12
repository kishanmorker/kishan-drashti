// ?perf=1: a small HUD for measuring on the phone (spec 14): frame times while the clock runs (p50, p95, p99),
// long animation frames, the tier, and live WebGL contexts. Off by default; it ticks once a second only when shown.
import { useEffect, useState } from 'react'
import { liveContexts } from '../engine/contexts'
import type { Tier } from '../engine/tier'

const samples: number[] = []
export const PERF = (() => {
  try {
    return new URLSearchParams(location.search).get('perf') === '1'
  } catch {
    return false
  }
})()
/** Called by the clock for every frame it renders while something moves. */
export function sampleFrame(dt: number) {
  if (!PERF) return
  samples.push(dt * 1000)
  if (samples.length > 600) samples.shift()
}

export function PerfHud({ tier }: { tier: Tier }) {
  const [, setN] = useState(0)
  const [loaf, setLoaf] = useState(0)
  useEffect(() => {
    if (!PERF) return
    const t = setInterval(() => setN((n) => n + 1), 1000)
    let obs: PerformanceObserver | null = null
    try {
      obs = new PerformanceObserver((l) => setLoaf((v) => v + l.getEntries().filter((e) => e.duration > 50).length))
      const types = PerformanceObserver.supportedEntryTypes ?? []
      obs.observe({ type: types.includes('long-animation-frame') ? 'long-animation-frame' : 'longtask', buffered: false })
    } catch {
      obs = null
    }
    return () => {
      clearInterval(t)
      obs?.disconnect()
    }
  }, [])
  if (!PERF) return null
  const s = [...samples].sort((a, b) => a - b)
  const q = (k: number) => (s.length ? s[Math.min(s.length - 1, Math.floor(k * s.length))].toFixed(1) : '-')
  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 99, font: '500 12px/1.4 system-ui', background: 'rgb(27 31 54 / .86)', color: '#F2F4F3', padding: '6px 8px', borderRadius: 8, pointerEvents: 'none' }}
    >
      frame p50 {q(0.5)}, p95 {q(0.95)}, p99 {q(0.99)} ms; LoAF {loaf}; tier T{tier}; GL contexts {liveContexts()}
    </div>
  )
}
