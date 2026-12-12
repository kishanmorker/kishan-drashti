// The gallery's full-screen viewer (a modal dialog, portalled into <body>): one photo at a time on a deep violet
// night, swiped left and right with momentum (a soft spring), dragged down to close, with a close button, Escape,
// a focus trap, the caption in the current language and "n / N" in that language's digits. It opens out of the
// deck's top card and returns into it (a FLIP on transform and opacity only). Only the current photo and its two
// neighbours are mounted. Also home to the small helpers the deck shares: the spring, the placeholder colours, the
// fit. Every rAF here runs only while a spring is moving.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { formatDigits } from '@/data/invitationData'
import { GALLERY } from '../../_shared/kit'
import { NEW } from '../copy'
import { GC } from './galleryCopy'
import { ChevronIcon, CloseIcon } from './icons'

export const N = GALLERY.length

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** A soft spring on one number (card or photo units): stiffness and damping per unit mass, semi-implicit Euler in
 *  four substeps. It requests frames only while it moves and stops itself at rest. */
export class Spring {
  x = 0
  v = 0
  target = 0
  k = 180
  c = 25
  private raf = 0
  private last = 0
  private readonly onFrame: (x: number) => void
  private readonly onRest?: (x: number) => void
  constructor(onFrame: (x: number) => void, onRest?: (x: number) => void) {
    this.onFrame = onFrame
    this.onRest = onRest
  }
  get moving() {
    return this.raf !== 0
  }
  /** Jump with no motion (reduced motion, a drag following the finger). */
  set(x: number) {
    this.stop()
    this.x = x
    this.v = 0
    this.target = x
    this.onFrame(x)
  }
  /** Spring to `target`, keeping the given velocity (momentum from a flick). */
  to(target: number, v = this.v) {
    this.target = target
    this.v = v
    if (!this.raf) {
      this.last = performance.now()
      this.raf = requestAnimationFrame(this.step)
    }
  }
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }
  private step = (t: number) => {
    const dt = Math.min(0.034, Math.max(0.001, (t - this.last) / 1000))
    this.last = t
    const h = dt / 4
    for (let i = 0; i < 4; i++) {
      const a = -this.k * (this.x - this.target) - this.c * this.v
      this.v += a * h
      this.x += this.v * h
    }
    if (Math.abs(this.x - this.target) < 0.0008 && Math.abs(this.v) < 0.012) {
      this.x = this.target
      this.v = 0
      this.raf = 0
      this.onFrame(this.x)
      this.onRest?.(this.x)
      return
    }
    this.onFrame(this.x)
    this.raf = requestAnimationFrame(this.step)
  }
}

/** Dominant colours of the placeholder photos (top, bottom), measured from the files; shown until a photo has
 *  loaded. A photo the owner adds later falls back to a pastel lilac-rose. */
const PLACEHOLDER: Record<string, [string, string]> = {
  'g01.webp': ['#C7AE9F', '#BCA090'],
  'g02.webp': ['#D1AEA7', '#C7A298'],
  'g03.webp': ['#B08F82', '#B4826F'],
  'g04.webp': ['#B57862', '#A46857'],
  'g05.webp': ['#DBC8BB', '#D6BBAD'],
  'g06.webp': ['#B39382', '#AB6F5B'],
  'g07.webp': ['#D3BFAF', '#CBB4A4'],
  'g08.webp': ['#AF9184', '#C0A799'],
}
export function placeholder(src: string): string {
  const [a, b] = PLACEHOLDER[src.split('/').pop() ?? ''] ?? ['#E7D9EE', '#F1DCE4']
  return `linear-gradient(180deg, ${a} 0%, ${b} 100%)`
}

/** Fit an image of w x h inside a box (contain). */
export function fit(w: number, h: number, bw: number, bh: number): { w: number; h: number } {
  const r = Math.min(bw / w, bh / h)
  return { w: Math.round(w * r), h: Math.round(h * r) }
}

/** Projects a release (position x, velocity v in units per second) to the next resting index, from the index the
 *  drag started on: a flick always moves at least one step in its direction (a hard flick two); a slow drag moves
 *  once it has travelled more than 28% of a step, and otherwise settles back. */
export function settleIndex(x: number, v: number, from: number, last: number, maxStep = 2): number {
  let t: number
  const moved = x - from
  if (Math.abs(v) > 0.9) {
    if (Math.abs(moved) < 0.02 || Math.sign(v) === Math.sign(moved)) {
      t = v > 0 ? Math.floor(x + 0.02) + 1 : Math.ceil(x - 0.02) - 1
      if (Math.abs(v) > 4.6) t += Math.sign(v)
    } else t = v > 0 ? Math.ceil(x - 0.02) : Math.floor(x + 0.02)
  } else if (Math.abs(moved) > 0.28) t = from + Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved)))
  else t = from
  t = Math.max(from - maxStep, Math.min(from + maxStep, t))
  return Math.max(0, Math.min(last, t))
}

/** Rubber band past either end: the excess follows the finger at a third, never more than a quarter step. */
export function rubber(x: number, last: number): number {
  const over = x < 0 ? x : x > last ? x - last : 0
  if (!over) return x
  return x - over + Math.sign(over) * Math.min(0.24, Math.abs(over) * 0.32)
}

export const vibrate = () => {
  try {
    navigator.vibrate?.(8)
  } catch {
    /* no haptics */
  }
}

const GAP = 24
/** The photo area: under the close button, above the caption and its buttons. */
function area(W: number, H: number): Rect {
  const top = 68
  const bottom = 132
  return { x: 12, y: top, w: W - 24, h: Math.max(200, H - top - bottom) }
}
function photoRect(i: number, W: number, H: number): Rect {
  const a = area(W, H)
  const g = GALLERY[i]
  const f = fit(g.w, g.h, a.w, a.h)
  return { x: a.x + (a.w - f.w) / 2, y: a.y + (a.h - f.h) / 2, w: f.w, h: f.h }
}
const flip = (from: Rect, to: Rect) => {
  const s = from.w / Math.max(1, to.w)
  const dx = from.x + from.w / 2 - (to.x + to.w / 2)
  const dy = from.y + from.h / 2 - (to.y + to.h / 2)
  return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${s.toFixed(4)})`
}

type Phase = 'enter' | 'open' | 'leave'

export function Viewer({
  lang,
  start,
  from,
  reduced,
  getRect,
  onIndex,
  onClose,
}: {
  lang: LangCode
  start: number
  /** the deck card's rect the photo grows out of (null: it simply fades in) */
  from: Rect | null
  reduced: boolean
  /** the deck card's rect for photo i, to return into on close */
  getRect: (i: number) => Rect | null
  /** the photo shown changed (the deck follows, hidden behind the viewer) */
  onIndex: (i: number) => void
  /** after the closing animation */
  onClose: (i: number) => void
}) {
  const n = NEW[lang]
  const gc = GC[lang]
  const [i, setI] = useState(start)
  const iRef = useRef(start)
  const [vp, setVp] = useState(() => ({ W: document.documentElement.clientWidth || innerWidth, H: innerHeight }))
  const [phase, setPhase] = useState<Phase>(reduced || !from ? 'open' : 'enter')
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set())
  const rootRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const slides = useRef(new Map<number, HTMLDivElement>())
  const photos = useRef(new Map<number, HTMLDivElement>())
  const bgRef = useRef<HTMLDivElement>(null)
  const leaving = useRef(false)

  // ---- the horizontal position (photo units), one spring ----
  const applyX = useCallback(
    (x: number) => {
      const step = vp.W + GAP
      slides.current.forEach((el, j) => {
        el.style.transform = `translate3d(${((j - x) * step).toFixed(1)}px, 0, 0)`
      })
    },
    [vp.W],
  )
  const applyRef = useRef(applyX)
  applyRef.current = applyX
  const spring = useRef<Spring | null>(null)
  if (!spring.current) {
    spring.current = new Spring((x) => applyRef.current(x))
    spring.current.x = start
    spring.current.target = start
  }
  const onIndexRef = useRef(onIndex)
  onIndexRef.current = onIndex
  /** the photo being shown (or travelled to): its caption shows at once, the deck follows behind the viewer */
  const show = (j: number) => {
    if (j === iRef.current) return
    iRef.current = j
    setI(j)
    onIndexRef.current(j)
  }
  useLayoutEffect(() => {
    applyX(spring.current!.x)
  }, [applyX, i])

  // ---- lock the page, focus the close button, keep the viewport size ----
  useEffect(() => {
    const h = document.documentElement
    h.dataset.viewer = '1'
    closeRef.current?.focus({ preventScroll: true })
    const onResize = () => setVp({ W: document.documentElement.clientWidth || innerWidth, H: innerHeight })
    addEventListener('resize', onResize)
    const sp = spring.current
    return () => {
      delete h.dataset.viewer
      // stage 3: story mode resumes its dwell when the viewer closes
      dispatchEvent(new Event('e-dreamy:viewer-closed'))
      removeEventListener('resize', onResize)
      sp?.stop()
    }
  }, [])

  // ---- open: grow out of the card (two frames so the start transform is painted first) ----
  useEffect(() => {
    if (phase !== 'enter') return
    let a = 0
    let b = 0
    a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setPhase('open'))
    })
    return () => {
      cancelAnimationFrame(a)
      cancelAnimationFrame(b)
    }
  }, [phase])

  // ---- close: return into the deck's card for the photo shown now ----
  const close = useCallback(() => {
    if (leaving.current) return
    leaving.current = true
    spring.current?.stop()
    const j = iRef.current
    onIndexRef.current(j)
    if (reduced) {
      onClose(j)
      return
    }
    const el = photos.current.get(j)
    const to = getRect(j)
    const R = photoRect(j, vp.W, vp.H)
    if (el) {
      el.style.transition = ''
      el.style.transform = to ? flip(to, R) : 'scale(0.96)'
      if (!to) el.style.opacity = '0'
    }
    setPhase('leave')
    window.setTimeout(() => onClose(j), 300)
  }, [getRect, onClose, reduced, vp.W, vp.H])

  const go = (j: number) => {
    const t = Math.max(0, Math.min(N - 1, j))
    if (t === iRef.current) return
    vibrate()
    show(t)
    if (reduced) spring.current!.set(t)
    else spring.current!.to(t)
  }

  // ---- keys: Escape, arrows, and the focus trap ----
  const onKey = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      return
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(iRef.current + 1)
      return
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(iRef.current - 1)
      return
    }
    if (e.key === 'Tab') {
      const f = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('button') ?? [])
      if (!f.length) return
      const k = f.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      const next = e.shiftKey ? (k <= 0 ? f.length - 1 : k - 1) : k < 0 || k >= f.length - 1 ? 0 : k + 1
      f[next].focus()
    }
  }

  // ---- gestures: horizontal swipes between photos, a downward drag closes ----
  const drag = useRef<{ id: number; x0: number; y0: number; p0: number; from: number; mode: '' | 'x' | 'y'; s: [number, number][]; ys: [number, number][] } | null>(null)
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (leaving.current || (e.pointerType === 'mouse' && e.button !== 0)) return
    if ((e.target as HTMLElement).closest('button')) return
    spring.current!.stop()
    const x = spring.current!.x
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: x, from: iRef.current, mode: '', s: [[e.timeStamp, x]], ys: [[e.timeStamp, 0]] }
  }
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const dx = e.clientX - d.x0
    const dy = e.clientY - d.y0
    if (!d.mode) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) d.mode = 'x'
      else if (dy > 10 && dy > Math.abs(dx)) d.mode = 'y'
      else return
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    if (d.mode === 'x') {
      const x = rubber(d.p0 - dx / (vp.W + GAP), N - 1)
      spring.current!.set(x)
      d.s.push([e.timeStamp, x])
      while (d.s.length > 2 && e.timeStamp - d.s[0][0] > 90) d.s.shift()
    } else {
      const el = photos.current.get(iRef.current)
      const y = Math.max(0, dy)
      if (el) {
        el.style.transition = 'none'
        el.style.transform = `translate3d(${(dx * 0.35).toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(1 - Math.min(0.14, y / 1400)).toFixed(4)})`
      }
      if (bgRef.current) {
        bgRef.current.style.transition = 'none'
        bgRef.current.style.opacity = (1 - Math.min(0.6, y / 420)).toFixed(3)
      }
      d.ys.push([e.timeStamp, y])
      while (d.ys.length > 2 && e.timeStamp - d.ys[0][0] > 90) d.ys.shift()
    }
  }
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    if (d.mode === 'x') {
      const a = d.s[0]
      const b = d.s[d.s.length - 1]
      const v = b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0
      const t = settleIndex(spring.current!.x, v, d.from, N - 1, 1)
      if (t !== d.from) vibrate()
      show(t)
      if (reduced) spring.current!.set(t)
      else spring.current!.to(t, v)
      return
    }
    if (d.mode === 'y') {
      const a = d.ys[0]
      const b = d.ys[d.ys.length - 1]
      const vy = b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0
      const el = photos.current.get(iRef.current)
      if (b[1] > 110 || vy > 0.7) {
        if (bgRef.current) {
          bgRef.current.style.transition = ''
          bgRef.current.style.opacity = ''
        }
        close()
        return
      }
      if (el) {
        el.style.transition = ''
        el.style.transform = ''
      }
      if (bgRef.current) {
        bgRef.current.style.transition = ''
        bgRef.current.style.opacity = ''
      }
      return
    }
    // a still tap on the dark around the photo closes; a tap on the photo does nothing
    if (!(e.target as HTMLElement).closest('.vw-photo')) close()
  }
  const onCancel = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    if (d.mode === 'x') spring.current!.to(iRef.current)
    const el = photos.current.get(iRef.current)
    if (el) {
      el.style.transition = ''
      el.style.transform = ''
    }
    if (bgRef.current) {
      bgRef.current.style.transition = ''
      bgRef.current.style.opacity = ''
    }
  }

  const count = `${formatDigits(i + 1, lang)} / ${formatDigits(N, lang)}`
  const near = [i - 1, i, i + 1].filter((j) => j >= 0 && j < N)
  return createPortal(
    <div
      ref={rootRef}
      className="vw"
      data-scenes-pass=""
      role="dialog"
      aria-modal="true"
      aria-label={gc.viewerLabel}
      data-ink="night"
      data-phase={phase}
      lang={lang}
      onKeyDown={onKey}
    >
      <div ref={bgRef} className="vw-bg" aria-hidden="true" />
      <div className="vw-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}>
        {near.map((j) => {
          const R = photoRect(j, vp.W, vp.H)
          const g = GALLERY[j]
          const enterFrom = phase === 'enter' && j === start && from ? flip(from, R) : undefined
          return (
            <div
              key={j}
              className="vw-slide"
              aria-hidden={j !== i}
              ref={(el) => {
                if (el) slides.current.set(j, el)
                else slides.current.delete(j)
              }}
            >
              <div
                className="vw-photo"
                ref={(el) => {
                  if (el) photos.current.set(j, el)
                  else photos.current.delete(j)
                }}
                style={{ left: R.x, top: R.y, width: R.w, height: R.h, background: placeholder(g.src), transform: enterFrom } as CSSProperties}
              >
                <img
                  src={g.src}
                  width={g.w}
                  height={g.h}
                  alt={n.galleryAlt[j] ?? g.alt}
                  decoding="async"
                  draggable={false}
                  data-loaded={loaded.has(j) ? '1' : '0'}
                  ref={(el) => {
                    if (el && el.complete && el.naturalWidth && !loaded.has(j)) setLoaded((s) => new Set(s).add(j))
                  }}
                  onLoad={() => setLoaded((s) => (s.has(j) ? s : new Set(s).add(j)))}
                />
              </div>
            </div>
          )
        })}
      </div>
      <div className="vw-ui">
        <button ref={closeRef} type="button" className="glass night vw-close" aria-label={gc.close} onClick={close}>
          <CloseIcon />
        </button>
        <div className="vw-foot">
          <button type="button" className="glass night vw-btn" aria-label={n.galleryPrev} aria-disabled={i === 0} onClick={() => go(iRef.current - 1)}>
            <ChevronIcon dir="left" />
          </button>
          <p className="vw-cap" aria-live="polite">
            <span>{n.galleryAlt[i] ?? GALLERY[i].alt}</span>
            <span className="vw-count">{count}</span>
          </p>
          <button type="button" className="glass night vw-btn" aria-label={n.galleryNext} aria-disabled={i === N - 1} onClick={() => go(iRef.current + 1)}>
            <ChevronIcon dir="right" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
