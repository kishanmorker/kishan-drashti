// Small shared pieces: a masked block (registered with the engine), a fitted display title, digit cells, pills
// and the stroke icons. Text is always real HTML; a covered block stays in the DOM and in the accessibility tree.
import { createContext, createElement, useCallback, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Engine } from '../engine/engine'
import type { Fit } from '../engine/fit'
import type { Lang } from '../data/copy'

export const EngineCtx = createContext<Engine | null>(null)
export const useEngine = () => useContext(EngineCtx)

type Tag = 'div' | 'p' | 'h1' | 'h2' | 'h3' | 'ul' | 'dl' | 'section' | 'span'

/** A block the engine sets and covers with its left-to-right mask (spec 12). */
export function Block({
  id,
  as = 'div',
  className = '',
  style,
  children,
  title,
  ...rest
}: {
  id: string
  as?: Tag
  className?: string
  style?: CSSProperties
  children?: ReactNode
  /** Also the breathing title element (font axes written by the engine). */
  title?: boolean
  'aria-label'?: string
  'aria-labelledby'?: string
  id2?: string
  tabIndex?: number
}) {
  const e = useEngine()
  const { id2, ...aria } = rest
  const ref = useCallback(
    (el: HTMLElement | null) => {
      if (!e) return
      e.ref('m:' + id)(el)
      if (title) e.ref('t:' + id)(el)
    },
    [e, id, title],
  )
  return createElement(as, { ref, 'data-b': id, id: id2, className: `blk ${className}`, style, ...aria }, children)
}

/** A fitted display title: explicit line breaks between words, the size and width axis from the fit engine. */
export function FitLines({ fit, text }: { fit?: Fit; text: string }) {
  const lines = fit?.lines ?? [text]
  return (
    <>
      {lines.map((l, i) => (
        <span className="ln" key={i}>
          {/* a space between lines, so the heading's text (and its accessible name) keeps its words apart */}
          {i > 0 ? ' ' : null}
          {l}
        </span>
      ))}
    </>
  )
}
export function fitStyle(fit: Fit | undefined, fallback = 64): CSSProperties {
  return { fontSize: `${fit?.size ?? fallback}px`, ['--rest-wd' as string]: fit?.wdth ?? 100 }
}

const DIGIT = /[0-9૦-૯०-९]/
/** Numbers that change or stack sit in a fixed box as wide as k widest digits (the faces' digits are proportional),
 *  so nothing around them reflows; inside the box the digits keep their natural spacing and lean toward a colon
 *  beside them (૭:૩૦ stays tight). */
export function Num({ v, className }: { v: string; className?: string }) {
  const runs = v.match(/[0-9૦-૯०-९]+|[^0-9૦-૯०-९]+/g) ?? []
  return (
    <span className={className}>
      {runs.map((run, i) => {
        if (!DIGIT.test(run)) return <span key={i}>{run}</span>
        const lean = runs[i + 1]?.startsWith(':') ? 'right' : runs[i - 1]?.endsWith(':') ? 'left' : 'center'
        return <Digits key={i} n={run} lean={lean} />
      })}
    </span>
  )
}
export function Digits({ n, roll = false, lean = 'center', cells }: { n: string; roll?: boolean; lean?: 'center' | 'left' | 'right'; cells?: number }) {
  const ds = [...n]
  const k = cells ?? ds.length
  // Only a digit that changed since the last render rolls in (its key changes, so it mounts with the class).
  const prev = useRef<string | null>(null)
  const before = prev.current
  useEffect(() => {
    prev.current = n
  })
  return (
    <span className="cells" style={{ width: `calc(var(--cell) * ${k})`, textAlign: lean }}>
      {roll
        ? ds.map((d, j) => {
            const changed = before !== null && before.length === ds.length && before[j] !== d
            return (
              <span key={`${j}-${d}`} className={changed ? 'rolled' : undefined}>
                {d}
              </span>
            )
          })
        : n}
    </span>
  )
}

const cellCache = new Map<string, number>()
/** Widest digit of a script, in em, for one weight of Anek (measured once per setting). */
export function cellEm(lang: Lang, weight: number): number {
  const k = `${lang}|${weight}`
  const hit = cellCache.get(k)
  if (hit) return hit
  const digits = lang === 'gu' ? '૦૧૨૩૪૫૬૭૮૯' : lang === 'hi' ? '०१२३४५६७८९' : '0123456789'
  const c = document.createElement('canvas').getContext('2d')
  if (!c) return 0.6
  c.font = `${weight} 100px "Anek Gujarati", "Anek Devanagari", sans-serif`
  let w = 0
  for (const d of digits) w = Math.max(w, c.measureText(d).width)
  const em = Math.max(0.45, w / 100 + 0.02)
  if (document.fonts.check(`${weight} 100px "Anek Gujarati"`)) cellCache.set(k, em)
  return em
}

/** One 8 ms tick on a primary tap, where the device supports it (Android Chrome), after a real gesture only. */
export function tapBuzz() {
  try {
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
    if (ua && !ua.hasBeenActive) return
    navigator.vibrate?.(8)
  } catch {
    /* optional */
  }
}

/** A visible confirmation (the toast) from anywhere on the page. */
export function notify(text: string) {
  window.dispatchEvent(new CustomEvent('c-toast', { detail: text }))
}

export function Pill({ href, onClick, children, label, solid = false }: { href?: string; onClick?: () => void; children: ReactNode; label?: string; solid?: boolean }) {
  const cls = `pill press ${solid ? 'solid' : ''}`
  if (href)
    return (
      <a className={cls} href={href} target="_blank" rel="noopener" aria-label={label} onClick={tapBuzz}>
        {children}
      </a>
    )
  return (
    <button
      type="button"
      className={cls}
      onClick={() => {
        tapBuzz()
        onClick?.()
      }}
      aria-label={label}
    >
      {children}
    </button>
  )
}

export const Chevron = ({ dir = 'down' }: { dir?: 'down' | 'left' | 'right' }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
    <path
      d={dir === 'down' ? 'M3 5.2 7 9l4-3.8' : dir === 'left' ? 'M8.8 3 5 7l3.8 4' : 'M5.2 3 9 7l-3.8 4'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

export const Speaker = ({ on }: { on: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <path d="M3.5 7.6h2.8L10 4.5v11l-3.7-3.1H3.5z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    {on ? (
      <path d="M12.8 7.3a3.6 3.6 0 0 1 0 5.4M14.9 5.3a6.4 6.4 0 0 1 0 9.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    ) : (
      <path d="m12.6 8 4 4m0-4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    )}
  </svg>
)
