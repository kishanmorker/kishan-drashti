// ?perf=1: a small review HUD (tier, canvas DPR, renderer, live WebGL contexts, resident textures, the last print's
// average frame interval). Off by default; it polls once a second only when asked for.
import { useEffect, useState } from 'react'
import { engine } from '../engine'
import { liveContexts } from '../stage/contexts'

export const PERF = typeof location !== 'undefined' && new URLSearchParams(location.search).get('perf') === '1'

export function PerfHud() {
  const [, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [])
  const st = engine.stage
  const info = (window as unknown as { __dInfo?: { renderer?: string } }).__dInfo
  const avg = st?.intervals.length ? st.intervals.reduce((a, b) => a + b, 0) / st.intervals.length : 0
  return (
    <div style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 300, background: 'rgba(0,38,43,.88)', color: '#FFF8EC', font: '600 11px/1.35 system-ui, sans-serif', padding: '6px 8px', borderRadius: 8, pointerEvents: 'none', maxWidth: 240 }}>
      <div>tier {engine.tier}, dpr {st ? st.dpr.toFixed(2) : 'dom'}, contexts {liveContexts()}</div>
      <div>print frame {avg ? avg.toFixed(1) + ' ms' : '-'}, pos {engine.position.toFixed(0)} svh</div>
      <div>tex {st ? st.resident().join(', ') : '-'}</div>
      <div style={{ opacity: 0.8 }}>{(info?.renderer ?? '').slice(0, 60)}</div>
    </div>
  )
}
