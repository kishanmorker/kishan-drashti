// Small shared pieces: the chaubandi key (four bandhani dots at 45°), icons, tap squash.
import { gsap } from 'gsap'

/** Chaubandi key: two field dots (ringed) and two counter dots, rotated 45°. */
export function Key({ field, counter, ring }: { field: string; counter: string; ring: string }) {
  const f = { background: field, boxShadow: `0 0 0 1.5px ${ring}` }
  const c = { background: counter }
  return (
    <span className="key" aria-hidden="true">
      <i style={f} />
      <i style={c} />
      <i style={c} />
      <i style={f} />
    </span>
  )
}

export function Chevron({ dir, size = 20 }: { dir: 'left' | 'right' | 'down' | 'up'; size?: number }) {
  const d = dir === 'left' ? 'M15 5l-7 7 7 7' : dir === 'right' ? 'M9 5l7 7-7 7' : dir === 'up' ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none" />
      {on ? (
        <>
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
          <path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
        </>
      ) : (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      )}
    </svg>
  )
}

export function ShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 13v6h14v-6" />
    </svg>
  )
}

/** The `squash` token: a 180 ms squash-and-settle on tap. */
export function squash(el: Element | null) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsap.fromTo(el, { scaleX: 1.06, scaleY: 0.94 }, { scaleX: 1, scaleY: 1, duration: 0.18, ease: 'back.out(3)', overwrite: 'auto' })
}

/** The `stamp` token: scale 0.6 to 1 with a rotation settle. */
export function stamp(el: Element | null | undefined, rot: number, delay = 0, from = 0.6, spin = -8) {
  if (!el) return null
  return gsap.fromTo(el, { scale: from, rotation: rot + spin }, { scale: 1, rotation: rot, duration: 0.38, ease: 'back.out(2.2)', delay, overwrite: 'auto' })
}
