// Answers to a person's own actions: a short haptic tick on primary taps (where the phone supports it) and one
// toast line for every confirmation (share, copy, calendar). The toast is a polite live region, 2.4 s on screen.
import { useEffect, useState } from 'react'
import { buildIcsDownload, type EventItem } from '@/data/invitationData'
import { prefersReducedMotion } from '../../_shared/kit'

/** 8 ms tick on a primary tap; silently nothing where vibration is unsupported or blocked. */
export function tick() {
  try {
    // only after the guest's own first tap (Chrome refuses, with a console intervention, before that)
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
    if (ua && !ua.hasBeenActive) return
    navigator.vibrate?.(8)
  } catch {
    /* unsupported */
  }
}

type Listener = (msg: string | null, key: number) => void
const listeners = new Set<Listener>()
let seq = 0
let timer = 0

export function toast(msg: string) {
  seq++
  for (const f of listeners) f(msg, seq)
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    for (const f of listeners) f(null, seq)
  }, 2400)
}

/** The one toast line (mounted once by the app). */
export function Toaster() {
  const [state, setState] = useState<{ msg: string | null; key: number }>({ msg: null, key: 0 })
  useEffect(() => {
    const f: Listener = (msg, key) => setState({ msg, key })
    listeners.add(f)
    return () => {
      listeners.delete(f)
    }
  }, [])
  return (
    <div className="toast-slot" role="status" aria-live="polite">
      {state.msg && (
        <p key={state.key} className="toast">
          {state.msg}
        </p>
      )}
    </div>
  )
}

/** Add-to-calendar with its visible confirmation. */
export function addToCalendar(ev: EventItem, done: string) {
  tick()
  buildIcsDownload(ev.title, ev.startISO, ev.endISO, `${ev.venueName}, ${ev.address}`, ev.subtitle)
  toast(done)
}

/** The RSVP's small celebration (wow pass): kumkum dots and bandhani knots (haldi in a kumkum ring) thrown off the
 *  pill's edge, transform and opacity only, gone within 700 ms; nothing under reduced motion. The link itself opens
 *  at once: the burst never delays the guest's action. */
export function burst(from: HTMLElement) {
  if (prefersReducedMotion() || typeof from.animate !== 'function') return
  const r = from.getBoundingClientRect()
  const host = document.createElement('div')
  host.className = 'burst'
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`
  document.body.appendChild(host)
  const n = 20
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.3
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    const size = 7 + Math.random() * 6
    // start on the pill's edge, fly out along the same angle, slow down and settle a little (powder, not sparks)
    const x = r.width / 2 + cos * (r.width / 2 - r.height * 0.25) - size / 2
    const y = r.height / 2 + sin * r.height * 0.42 - size / 2
    const d = 24 + Math.random() * 34
    const dot = document.createElement('span')
    dot.className = i % 3 === 1 ? 'burst-dot burst-knot' : 'burst-dot'
    dot.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px`
    host.appendChild(dot)
    dot.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(0.3)', opacity: 0 },
        { transform: `translate3d(${(cos * d * 0.6).toFixed(1)}px, ${(sin * d * 0.6).toFixed(1)}px, 0) scale(1)`, opacity: 1, offset: 0.28 },
        { transform: `translate3d(${(cos * d).toFixed(1)}px, ${(sin * d + 7).toFixed(1)}px, 0) scale(0.7)`, opacity: 0 },
      ],
      { duration: 500 + Math.random() * 120, delay: Math.random() * 50, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'both' },
    )
  }
  window.setTimeout(() => host.remove(), 720)
}
