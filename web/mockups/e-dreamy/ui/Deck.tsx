// The gallery, "a deck of light" (spec 5): one photo stands on the mist; the next two wait behind it, smaller,
// raised and hazed into the mist, with a soft lilac shadow. The top card follows the finger (a slight lift and a
// turn of at most 4 degrees) and a soft spring settles the deck: a flick carries its momentum to the next photo (a
// hard flick two), a slow drag settles on the nearest. Vertical swipes stay with the page (touch-action: pan-y; a
// horizontal drag is claimed only once its intent is clear). A tap on the top card opens the full-screen viewer, a
// tap on a card behind brings it forward. Buttons, arrow keys, Home and End work; a polite status speaks the place.
// Photos mount only near the current one (lazy) over their dominant colours, and fade in on load. Every transform is
// written straight to the cards (React renders only when the current photo changes); the spring's frames stop at rest.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { formatDigits } from '@/data/invitationData'
import { GALLERY } from '../../_shared/kit'
import { NEW } from '../copy'
import { GC } from './galleryCopy'
import { useLive } from './live'
import { ChevronIcon } from './icons'
import { N, Spring, Viewer, fit, placeholder, rubber, settleIndex, vibrate, type Rect } from './Viewer'
import './gallery.css'

/** how far the cards behind are raised (px per step) on top of what their smaller scale lowers them */
const RAISE = 14
const LAST = N - 1

function ExpandIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6" />
    </svg>
  )
}

export function Deck({ lang, mounted: forced, plain = false, reduced = false }: { lang: LangCode; mounted?: boolean; plain?: boolean; reduced?: boolean }) {
  // the story mounts the photos once the guest reaches the families (a live flag, so the story never re-renders)
  const live = useLive('galleryMounted')
  const mounted = forced ?? live
  const n = NEW[lang]
  const gc = GC[lang]
  const [box, setBox] = useState({ w: 360, h: 450 })
  const boxRef = useRef(box)
  boxRef.current = box
  const [active, setActive] = useState(0)
  const activeRef = useRef(0)
  // lazy: a photo mounts once the deck has come within two cards of it, and stays
  const [near, setNear] = useState(() => new Set([0, 1, 2]))
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set())
  const [status, setStatus] = useState('')
  const [viewer, setViewer] = useState<{ i: number; from: Rect | null } | null>(null)
  const [viewing, setViewing] = useState(-1)
  const cards = useRef<(HTMLButtonElement | null)[]>([])
  const hazes = useRef<(HTMLElement | null)[]>([])
  const stage = useRef<HTMLDivElement>(null)
  const statusT = useRef(0)
  const moved = useRef(false)

  useLayoutEffect(() => {
    const measure = () => {
      const w = Math.min(360, (document.documentElement.clientWidth || innerWidth) - 48)
      setBox({ w, h: Math.round(w * 1.25) })
    }
    measure()
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [])

  const say = useCallback(
    (i: number) => {
      clearTimeout(statusT.current)
      statusT.current = window.setTimeout(() => setStatus(n.galleryStatus(formatDigits(i + 1, lang), formatDigits(N, lang))), 300)
    },
    [lang, n],
  )

  /** Lays the deck out at position x (card units; 0 = the first photo on top). Transforms and opacity only. */
  const apply = useCallback((x: number) => {
    const { w: bw } = boxRef.current
    const travel = bw + 56
    const xc = Math.max(0, Math.min(LAST, x))
    const over = x - xc
    for (let i = 0; i < N; i++) {
      const el = cards.current[i]
      if (!el) continue
      const hz = hazes.current[i]
      let d = i - xc
      let tf = ''
      let op = 1
      let haze = 0
      let vis = true
      if (d < -1.02 || d > 2.85) {
        vis = false
        op = 0
      } else if (d <= 0) {
        // the top card, or the one leaving (left) / coming back (from the left), with a soft lift and turn
        if (d > -0.0001) d = 0
        const arc = Math.sin(Math.PI * Math.min(1, -d))
        let tx = d * travel
        let rot = 4 * d
        if (i === Math.round(xc) && over) {
          tx -= over * travel
          rot -= over * 4
        }
        tf = `translate3d(${tx.toFixed(1)}px, ${(-10 * arc).toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${(1 + 0.02 * arc).toFixed(4)})`
        op = d < -0.7 ? Math.max(0, (d + 1.02) / 0.32) : 1
      } else {
        // the cards behind: smaller (about their bottom edge), raised so a full-height card peeks RAISE px per step
        // above the one in front, and hazed into the mist
        const k = Math.min(d, 2)
        const sc = 1 - 0.06 * k
        const lift = boxRef.current.h * (1 - sc) + RAISE * k
        tf = `translate3d(0, ${(-lift).toFixed(1)}px, 0) scale(${sc.toFixed(4)})`
        op = d > 2 ? Math.max(0, 1 - (d - 2) / 0.85) : 1
        haze = Math.min(0.55, 0.28 * k)
      }
      el.style.transform = tf
      el.style.opacity = op.toFixed(3)
      el.style.visibility = vis ? '' : 'hidden'
      if (hz) hz.style.opacity = haze.toFixed(3)
    }
    const r = Math.round(xc)
    if (r !== activeRef.current) {
      activeRef.current = r
      setActive(r)
      setNear((s) => {
        if (s.has(r - 1) && s.has(r + 1) && s.has(r + 2)) return s
        const t = new Set(s)
        for (let j = r - 1; j <= r + 2; j++) if (j >= 0 && j < N) t.add(j)
        return t
      })
    }
  }, [])

  const spring = useRef<Spring | null>(null)
  if (!spring.current) spring.current = new Spring((x) => apply(x))
  useLayoutEffect(() => {
    apply(spring.current!.x)
  }, [apply, box, near])
  useEffect(() => {
    const sp = spring.current
    return () => sp?.stop()
  }, [])

  const go = (i: number, haptic = false) => {
    const j = Math.max(0, Math.min(LAST, i))
    if (haptic && j !== Math.round(spring.current!.target)) vibrate()
    if (reduced) spring.current!.set(j)
    else spring.current!.to(j)
    say(j)
  }

  // ---- the drag (pointer events; vertical moves are left to the page) ----
  const drag = useRef<{ id: number; x0: number; y0: number; p0: number; from: number; claimed: boolean; s: [number, number][]; caught: boolean } | null>(null)
  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const sp = spring.current!
    const caught = sp.moving
    sp.stop()
    moved.current = caught
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: sp.x, from: Math.round(sp.target), claimed: false, s: [[e.timeStamp, sp.x]], caught }
  }
  const release = (v: number, d: { from: number }) => {
    const sp = spring.current!
    const t = settleIndex(sp.x, v, d.from, LAST)
    if (t !== d.from) {
      vibrate()
      say(t)
    }
    if (reduced) sp.set(t)
    else sp.to(t, v)
  }
  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const dx = e.clientX - d.x0
    const dy = e.clientY - d.y0
    if (!d.claimed) {
      if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        d.claimed = true
        moved.current = true
        // continue from where the finger is now, so the card never jumps by the claim threshold
        d.x0 = e.clientX
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* the pointer may be gone */
        }
        if (stage.current) stage.current.dataset.drag = '1'
      } else {
        if (Math.abs(dy) > 10) {
          // the page scrolls: settle anything we caught mid-flight
          drag.current = null
          if (d.caught) spring.current!.to(Math.round(spring.current!.x))
        }
        return
      }
    }
    const x = rubber(d.p0 - (e.clientX - d.x0) / (boxRef.current.w + 56), LAST)
    spring.current!.set(x)
    d.s.push([e.timeStamp, x])
    while (d.s.length > 2 && e.timeStamp - d.s[0][0] > 90) d.s.shift()
  }
  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    if (stage.current) delete stage.current.dataset.drag
    if (!d.claimed) {
      if (d.caught) spring.current!.to(Math.round(spring.current!.x))
      return
    }
    const a = d.s[0]
    const b = d.s[d.s.length - 1]
    const v = b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0
    release(v, d)
  }
  const onCancel = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    if (stage.current) delete stage.current.dataset.drag
    if (d.claimed || d.caught) release(0, d)
  }

  // ---- taps: the top card opens the viewer, a card behind comes forward ----
  const onCard = (i: number) => {
    if (moved.current) {
      moved.current = false
      return
    }
    if (i !== activeRef.current) {
      go(i, true)
      return
    }
    vibrate()
    const el = cards.current[i]
    const r = el?.getBoundingClientRect()
    setViewing(i)
    setViewer({ i, from: r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null })
  }
  const rectOf = useCallback((i: number): Rect | null => {
    const el = cards.current[i]
    if (!el) return null
    const r = el.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight || r.width < 4) return null
    return { x: r.left, y: r.top, w: r.width, h: r.height }
  }, [])
  const onViewerIndex = useCallback(
    (i: number) => {
      // the deck follows the viewer behind its opaque night, so it closes back into the right card
      spring.current!.set(i)
      setViewing(i)
      say(i)
    },
    [say],
  )
  const onViewerClose = useCallback((i: number) => {
    // show the card again before focusing it (a hidden element cannot take focus), then let React catch up
    const el = cards.current[i]
    if (el) el.dataset.hidden = '0'
    setViewer(null)
    setViewing(-1)
    el?.focus({ preventScroll: true })
  }, [])
  // keyboard: when the arrows move the deck while a card has focus, focus moves to the new top card (reduced motion
  // hides the old card at once, which drops its focus before this runs, hence the flag set by the key handler)
  const focusTop = useRef(false)
  useEffect(() => {
    const ae = document.activeElement
    const onCard = ae instanceof HTMLButtonElement && ae.classList.contains('dk-card') && cards.current.indexOf(ae) !== active
    if (focusTop.current || onCard) {
      focusTop.current = false
      cards.current[active]?.focus({ preventScroll: true })
    }
  }, [active])

  const onKey = (e: KeyboardEvent) => {
    if (viewer) return
    const k = e.key
    const t = Math.round(spring.current!.target)
    const j = k === 'ArrowRight' ? t + 1 : k === 'ArrowLeft' ? t - 1 : k === 'Home' ? 0 : k === 'End' ? LAST : null
    if (j == null) return
    e.preventDefault()
    const to = Math.max(0, Math.min(LAST, j))
    const ae = document.activeElement
    focusTop.current = to !== activeRef.current && ae instanceof HTMLElement && ae.classList.contains('dk-card')
    go(to)
  }

  const alts = n.galleryAlt
  const top = plain ? 2 * RAISE + 6 : 2 * RAISE + 8
  return (
    <div className="dk" onKeyDown={onKey}>
      <div
        ref={stage}
        className="dk-stage hit"
        role="region"
        aria-roledescription={n.galleryRegion}
        aria-label={n.galleryHeading}
        style={{ width: box.w, height: box.h + top }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
      >
        {GALLERY.map((g, i) => {
          const f = fit(g.w, g.h, box.w, box.h)
          const isTop = i === active
          const label = `${alts[i] ?? g.alt}, ${formatDigits(i + 1, lang)} / ${formatDigits(N, lang)}`
          return (
            <button
              key={g.src}
              type="button"
              ref={(el) => {
                cards.current[i] = el
              }}
              className="dk-card"
              data-top={isTop ? '1' : '0'}
              data-hidden={viewing === i ? '1' : '0'}
              aria-hidden={isTop ? undefined : true}
              tabIndex={isTop ? 0 : -1}
              aria-label={label}
              aria-describedby={isTop ? 'dk-open-hint' : undefined}
              style={{ zIndex: N - i, width: f.w, height: f.h, marginLeft: -f.w / 2, background: placeholder(g.src) } as CSSProperties}
              onClick={() => onCard(i)}
            >
              <span className="dk-face">
                {mounted && near.has(i) && (
                  <img
                    className="dk-img"
                    src={g.src}
                    width={g.w}
                    height={g.h}
                    alt=""
                    loading={i < 3 ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={i === 0 ? 'high' : 'low'}
                    draggable={false}
                    data-loaded={loaded.has(i) ? '1' : '0'}
                    ref={(el) => {
                      if (el && el.complete && el.naturalWidth && !loaded.has(i)) setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)))
                    }}
                    onLoad={() => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i)))}
                  />
                )}
                <span
                  className="dk-haze"
                  aria-hidden="true"
                  ref={(el) => {
                    hazes.current[i] = el
                  }}
                />
                <span className="dk-expand" aria-hidden="true">
                  <ExpandIcon />
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <span id="dk-open-hint" hidden>
        {gc.openHint}
      </span>
      <div className="dk-controls" style={{ width: box.w }}>
        <button type="button" className="glass dk-btn hit" aria-label={n.galleryPrev} aria-disabled={active === 0} onClick={() => active > 0 && go(active - 1, true)}>
          <ChevronIcon dir="left" />
        </button>
        <div className="dk-rail" aria-hidden="true">
          {GALLERY.map((_, i) => (
            <i key={i} data-on={i === active ? '1' : '0'} />
          ))}
        </div>
        <button type="button" className="glass dk-btn hit" aria-label={n.galleryNext} aria-disabled={active === LAST} onClick={() => active < LAST && go(active + 1, true)}>
          <ChevronIcon dir="right" />
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
      {viewer && (
        <Viewer lang={lang} start={viewer.i} from={viewer.from} reduced={reduced} getRect={rectOf} onIndex={onViewerIndex} onClose={onViewerClose} />
      )}
    </div>
  )
}
