// Two small delights for the phone (wow pass, 12 Dec), both answering the guest's own touch and both gone at rest:
//  - burst(): a short burst of pearl light and bandhani dots (kodi: four dots round a centre) from the RSVP button,
//    under 700 ms, transform and opacity only (Web Animations), the nodes removed when it ends;
//  - touchGlow(): while a finger touches the sky, a soft glow of light rests under it and follows it; it fades when
//    the finger lifts. Nothing is drawn or listened to under reduced motion, and nothing runs while no finger is down.
// Procedural light only: dots and glows, never a drawn shape.

const PEARL = '#FFF8F1'
const KUMKUM = '#C80E36'
const HALDI = '#F7D98A'
const ROSE = '#F2B3C6'

let reducedQ: MediaQueryList | null = null
const reduced = () => {
  if (!reducedQ && typeof matchMedia === 'function') reducedQ = matchMedia('(prefers-reduced-motion: reduce)')
  return !!reducedQ?.matches
}

/** A burst of pearl light and bandhani dots from an element's centre (the RSVP). */
export function burst(from: HTMLElement) {
  if (reduced() || typeof from.animate !== 'function') return
  const r = from.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'burst'
  layer.setAttribute('aria-hidden', 'true')
  layer.style.left = `${r.left + r.width / 2}px`
  layer.style.top = `${r.top + r.height / 2}px`
  document.body.appendChild(layer)
  const N = 26
  let last: Animation | null = null
  for (let i = 0; i < N; i++) {
    const d = document.createElement('i')
    const kind = i % 3 // 0 pearl light, 1 kodi (bandhani), 2 a single dot
    const col = kind === 1 ? (i % 2 ? KUMKUM : HALDI) : kind === 2 ? (i % 4 === 2 ? ROSE : HALDI) : PEARL
    d.className = kind === 0 ? 'b-glow' : kind === 1 ? 'b-kodi' : 'b-dot'
    d.style.setProperty('--c', col)
    layer.appendChild(d)
    // an even ring with a little scatter, wider than tall (the button is wide), lifting slightly as it spreads
    const a = (i / N) * Math.PI * 2 + (Math.sin(i * 12.9898) * 0.5 + 0.5) * 0.35
    const dist = 58 + ((i * 37) % 23) * 3
    const dx = Math.cos(a) * dist * 1.8
    const dy = Math.sin(a) * dist * 0.95 - 18
    const rot = (i % 2 ? 1 : -1) * (40 + ((i * 53) % 50))
    const dur = 600 + ((i * 29) % 90)
    last = d.animate(
      [
        { transform: 'translate(-50%, -50%) translate(0, 0) scale(0.4) rotate(0deg)', opacity: 0 },
        { transform: `translate(-50%, -50%) translate(${(dx * 0.5).toFixed(1)}px, ${(dy * 0.5).toFixed(1)}px) scale(1.1) rotate(${rot * 0.45}deg)`, opacity: 1, offset: 0.25 },
        { transform: `translate(-50%, -50%) translate(${(dx * 0.85).toFixed(1)}px, ${(dy * 0.85 + 4).toFixed(1)}px) scale(0.95) rotate(${rot * 0.8}deg)`, opacity: 0.9, offset: 0.65 },
        { transform: `translate(-50%, -50%) translate(${dx.toFixed(1)}px, ${(dy + 12).toFixed(1)}px) scale(0.6) rotate(${rot}deg)`, opacity: 0 },
      ],
      { duration: dur, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' },
    )
  }
  const done = () => layer.remove()
  if (last) last.finished.then(done, done)
  // a safety net (a hidden page may never finish the animations): never leave the layer behind
  window.setTimeout(done, 1500)
}

/** The glow under a finger on the sky. Returns a cleanup. */
export function touchGlow(): () => void {
  if (reduced() || !('ontouchstart' in window)) return () => {}
  const el = document.createElement('div')
  el.className = 'touch-glow'
  el.setAttribute('aria-hidden', 'true')
  document.body.appendChild(el)
  let id = -1
  let x = 0
  let y = 0
  let raf = 0
  const write = () => {
    raf = 0
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
  }
  const sky = (t: EventTarget | null) => {
    const e = t as Element | null
    if (!e || !e.closest) return true
    // controls, the gallery deck, the viewer, the sheet and the bar keep their own feedback
    return !e.closest('a, button, input, select, textarea, [role="button"], [role="tab"], [role="radio"], [role="dialog"], [data-deck], .vw, .sheet, .sheet-scrim, header')
  }
  const onStart = (ev: TouchEvent) => {
    if (id !== -1 || ev.touches.length !== 1 || document.documentElement.dataset.phase !== 'story') return
    if (!sky(ev.target)) return
    const t = ev.touches[0]
    id = t.identifier
    x = t.clientX
    y = t.clientY
    write()
    el.dataset.on = '1'
  }
  const onMove = (ev: TouchEvent) => {
    if (id === -1) return
    for (let i = 0; i < ev.changedTouches.length; i++) {
      const t = ev.changedTouches[i]
      if (t.identifier !== id) continue
      x = t.clientX
      y = t.clientY
      if (!raf) raf = requestAnimationFrame(write)
    }
  }
  const onEnd = (ev: TouchEvent) => {
    if (id === -1) return
    for (let i = 0; i < ev.changedTouches.length; i++) {
      if (ev.changedTouches[i].identifier !== id) continue
      id = -1
      el.dataset.on = '0'
    }
  }
  const opt = { passive: true, capture: true } as const
  window.addEventListener('touchstart', onStart, opt)
  window.addEventListener('touchmove', onMove, opt)
  window.addEventListener('touchend', onEnd, opt)
  window.addEventListener('touchcancel', onEnd, opt)
  return () => {
    window.removeEventListener('touchstart', onStart, opt)
    window.removeEventListener('touchmove', onMove, opt)
    window.removeEventListener('touchend', onEnd, opt)
    window.removeEventListener('touchcancel', onEnd, opt)
    if (raf) cancelAnimationFrame(raf)
    el.remove()
  }
}
