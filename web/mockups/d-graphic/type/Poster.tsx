// A poster word: wide black Anek set at its measured ink, split into grapheme clusters inside padded masks so the
// clusters can pop without clipping matras. The accessible name lives on the heading around it.
import { useMemo, useSyncExternalStore, type CSSProperties, type Ref } from 'react'
import { gsap } from 'gsap'
import { clusters } from './segment'
import { FONT, resetFit, type Fam, type Placed } from './fit'

export function Poster({
  text, p, fam, className = '', style, ref, anchor = 'left', W = 0, whole = false,
}: {
  text: string
  p: Placed | null
  fam: Fam
  className?: string
  style?: CSSProperties
  ref?: Ref<HTMLSpanElement>
  /** 'right' keeps the right edge fixed (the welcome stretch grows leftward). */
  anchor?: 'left' | 'right'
  W?: number
  /** One run of text, not split into clusters (stage 3: the welcome names, so the open sweep's painted copy of the
   *  welcome sets them whole; split, the copy showed gaps between clusters). Such a poster cannot pop. */
  whole?: boolean
}) {
  const cl = useMemo(() => clusters(text), [text])
  if (!p) return null
  const pos: CSSProperties = anchor === 'right' ? { right: W - (p.x + p.adv), top: p.y } : { left: p.x, top: p.y }
  return (
    <span ref={ref} aria-hidden="true" className={`poster ${className}`} data-text={text} data-ink-dy={(p.inkT - p.y).toFixed(1)} style={{ fontSize: p.fs, fontFamily: FONT[fam], ...pos, ...style }}>
      {whole ? text : cl.map((c, i) =>
        c.trim() ? (
          <span className="cl" key={i}>
            <span className="cli">{c}</span>
          </span>
        ) : (
          <span key={i}>{c}</span>
        ),
      )}
    </span>
  )
}

/** The `pop` token: clusters rise from below their masks, 40 ms apart (at most 12 steps). */
export function popPoster(el: Element | null | undefined, delay = 0, from = 1.25) {
  if (!el) return null
  const fs = parseFloat((el as HTMLElement).style.fontSize) || 80
  const items = el.querySelectorAll('.cli')
  if (!items.length) return null
  return gsap.fromTo(
    items,
    { y: from * fs },
    { y: 0, duration: 0.52, ease: 'back.out(1.6)', delay, stagger: (i: number) => Math.min(i, 11) * 0.04, overwrite: true },
  )
}

/** The misregistration settle (finish pass): the poster's second plate (its ::before, the same word in the page's
 *  ghost ink) lands a few px off register and slides home, like the first sheets of a print run. CSS animation on
 *  transform only; it ends hidden, so nothing remains at rest. */
export function misreg(el: Element | null | undefined, delay = 0, dx = 7, dy = 5) {
  if (!el || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return
  const h = el as HTMLElement
  h.classList.remove('misreg')
  void h.offsetWidth
  h.style.setProperty('--mx', `${dx}px`)
  h.style.setProperty('--my', `${dy}px`)
  h.style.setProperty('--md', `${delay}s`)
  h.classList.add('misreg')
}

/** Sets a popped poster to its end state at once. */
export function settlePoster(el: Element | null | undefined) {
  if (!el) return
  const items = el.querySelectorAll('.cli')
  gsap.killTweensOf(items)
  gsap.set(items, { clearProps: 'transform' })
}

// Fonts: posters re-fit once when a late font arrives (no animation). Only faces that can change a poster or a
// measured line count (digits, basic Latin, Devanagari, Gujarati), and never in the middle of the kept sweep: stage 2
// QA found the open tap loading Anek Gujarati's latin-ext subset, whose `loadingdone` re-fitted and re-rendered every
// chapter (a 100 ms task at 4x CPU) while the wave was running.
let fontsVersion = 0
const subs = new Set<() => void>()
const MEASURED: [number, number][] = [[0x30, 0x39], [0x41, 0x5a], [0x61, 0x7a], [0x900, 0x97f], [0xa80, 0xaff]]
function touchesMeasured(range: string): boolean {
  if (!range) return true
  return range.split(',').some((part) => {
    const m = part.trim().replace(/^U\+/i, '')
    let a: number
    let b: number
    if (m.includes('?')) {
      a = parseInt(m.replace(/\?/g, '0'), 16)
      b = parseInt(m.replace(/\?/g, 'F'), 16)
    } else if (m.includes('-')) {
      const [x, y] = m.split('-')
      a = parseInt(x, 16)
      b = parseInt(y, 16)
    } else {
      a = b = parseInt(m, 16)
    }
    if (!Number.isFinite(a) || !Number.isFinite(b)) return true
    return MEASURED.some(([lo, hi]) => a <= hi && b >= lo)
  })
}
let bumpQueued = false
function bump() {
  bumpQueued = false
  resetFit()
  fontsVersion++
  subs.forEach((f) => f())
}
if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.addEventListener('loadingdone', (e) => {
    const faces = (e as FontFaceSetLoadEvent).fontfaces ?? []
    if (faces.length && !faces.some((f) => touchesMeasured(f.unicodeRange))) return
    if (bumpQueued) return
    if (!document.documentElement.hasAttribute('data-sweep')) return bump()
    bumpQueued = true
    const mo = new MutationObserver(() => {
      if (document.documentElement.hasAttribute('data-sweep')) return
      mo.disconnect()
      setTimeout(bump, 120)
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-sweep'] })
  })
}
export function useFontsVersion() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => fontsVersion,
  )
}

/** Waits for the poster faces with real sample text (cap 1.2 s). */
export function loadFonts(sample: string, cap = 1200): Promise<boolean> {
  if (!document.fonts) return Promise.resolve(false)
  const want = [
    document.fonts.load(`800 100px "Anek Gujarati"`, sample),
    document.fonts.load(`500 18px "Anek Gujarati"`, sample),
    document.fonts.load(`700 24px "Anek Gujarati"`, sample),
  ]
  return Promise.race([
    Promise.all(want).then(() => true),
    new Promise<boolean>((r) => setTimeout(() => r(false), cap)),
  ]).catch(() => false)
}

export function loadHindi(): Promise<unknown> {
  if (!document.fonts) return Promise.resolve()
  const s = 'आरव प्रिया शुभ विवाह संगीत संध्या'
  return Promise.all([
    document.fonts.load(`800 100px "Anek Devanagari"`, s),
    document.fonts.load(`500 18px "Anek Devanagari"`, s),
  ]).catch(() => undefined)
}
