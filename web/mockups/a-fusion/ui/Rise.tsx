// A line that rises out of a thin mask (the page's one choreographed entrance) and retracts in reverse.
import type { ReactNode } from 'react'
import type { Kf } from '../clock'
import type { ChId } from '../story'
import { useTrack } from './hooks'

export function Rise({
  ch,
  at,
  dur = 8,
  out,
  outDur = 6,
  dist = 40,
  className = '',
  pad = 0,
  children,
}: {
  ch: ChId
  /** rise starts (local svh) */
  at: number
  dur?: number
  /** retract starts (local svh), or null to stay */
  out?: number | null
  outDur?: number
  /** unused (kept for call sites): lines rise by 112% of their own height, so wrapped lines hide fully */
  dist?: number
  className?: string
  /** extra room in the mask (px) for focus rings */
  pad?: number
  children: ReactNode
}) {
  void dist
  // Parked lines sit 150% below their mask (clear of tall matras) and fully transparent, so nothing ever peeks
  // out of a mask; the opacity switch happens while the line is still hidden by the clip.
  const ref = useTrack<HTMLSpanElement>(ch, (): Kf[] => {
    const ks: Kf[] = [
      { at: at - 0.02, yp: 150, o: 0 },
      { at, yp: 150, o: 1 },
      { at: at + dur, yp: 0, o: 1, e: 'out' },
    ]
    if (out != null) {
      ks.push({ at: out, yp: 0, o: 1 })
      ks.push({ at: out + outDur, yp: 150, o: 1, e: 'camera' })
      ks.push({ at: out + outDur + 0.02, yp: 150, o: 0 })
    }
    return ks
  }, { inert: true })
  return (
    <span
      className={`mask ${className}`}
      // the pad is room for focus rings inside the clip; a class may still set its own top gap through --mt
      style={pad ? { padding: pad, marginInline: -pad, marginBottom: -pad, marginTop: `calc(var(--mt, 0px) - ${pad}px)` } : undefined}
    >
      <span ref={ref} className="rise" style={{ transform: 'translate3d(0, 150%, 0)', opacity: 0 }}>
        {children}
      </span>
    </span>
  )
}

/** A block that leaves by scrolling up and away (faster than the page: the camera is pushing in under it). */
export function Away({ ch, from, to, dist, children }: { ch: ChId; from: number; to: number; dist: number; children: ReactNode }) {
  // fades as it goes (mostly gone by half way), so nothing crosses the top bar's pills at strength
  const ref = useTrack<HTMLDivElement>(ch, (L): Kf[] => [
    { at: from, y: 0, o: 1 },
    { at: from + (to - from) * 0.5, y: -dist * L.svh * 0.5, o: 0.2, e: 'lin' },
    { at: to, y: -dist * L.svh, o: 0, e: 'lin' },
  ])
  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0 }}>
      {children}
    </div>
  )
}

