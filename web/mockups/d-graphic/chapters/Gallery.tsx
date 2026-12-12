// Chapter 10, the gallery (spec 5; stage 2): after the Lagna, on the house field. A native snap filmstrip of die-cut
// photo stickers (chokha keyline, a dye printed 6 px down-right), every photo standing on one bottom line whatever its
// aspect, the current photo's number as a giant haldi numeral in the thumb zone with previous and next beside it, and a
// full-screen viewer opened from the tapped frame. Photos are never printed by the canvas or keylined by the baker:
// their frames are plain CSS, revealed under the print's zig-zag edge like the field.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import { formatDigits } from '@/data/invitationData'
import { GALLERY } from '../../_shared/kit'
import { place } from '../type/fit'
import { Poster, popPoster, settlePoster } from '../type/Poster'
import { Chevron } from '../ui/bits'
import { PAL } from '../palette'
import { engine } from '../engine'
import { useNear } from '../sticker'
import { haptic } from '../audio'
import { GALLERY_COPY } from './galleryCopy'
import type { Env } from '../env'
import './gallery.css'

/** Each photo's dominant colour (PIL median cut to 5 colours on a 48x60 thumbnail, the largest cluster), shown in its
 *  frame until the photo has loaded. New photos without an entry get a neutral warm grey. */
const DOMINANT: Record<string, string> = {
  'g01.webp': '#CEBEAF',
  'g02.webp': '#DABFBC',
  'g03.webp': '#832D27',
  'g04.webp': '#E3D2B7',
  'g05.webp': '#E1DAD0',
  'g06.webp': '#AB7154',
  'g07.webp': '#D0C0B1',
  'g08.webp': '#B6A395',
}
const domOf = (src: string) => DOMINANT[src.slice(src.lastIndexOf('/') + 1)] ?? '#C5B2A1'
/** The print under each sticker: the three warm dyes of the story in turn. */
const PRINTS = ['var(--haldi)', 'var(--rani)', 'var(--genda)']
const printOf = (k: number) => PRINTS[k % PRINTS.length]

const insetOf = (r: DOMRect, round = 10) =>
  `inset(${r.top.toFixed(1)}px ${(innerWidth - r.right).toFixed(1)}px ${(innerHeight - r.bottom).toFixed(1)}px ${r.left.toFixed(1)}px round ${round}px)`
const FULL = 'inset(0px 0px 0px 0px round 0px)'

/** The index counter: the current photo as a giant haldi numeral with the count small beside it, set like a poster
 *  (the numeral's own width: a fixed slot left a gap after a narrow 1). Hidden from screen readers: the status line
 *  speaks the position. */
function Counter({ env, i, n, fs, numRef }: { env: Env; i: number; n: number; fs: number; numRef?: React.Ref<HTMLSpanElement> }) {
  const { lang } = env
  return (
    <p className="g-count" aria-hidden="true" style={{ ['--g-fs' as string]: `${fs}px` }}>
      <span ref={numRef} className="g-num">
        {formatDigits(i + 1, lang)}
      </span>
      <span className="g-of">/ {formatDigits(n, lang)}</span>
    </p>
  )
}

/** The counter's numeral stamps when the photo changes (the `stamp` token), never at rest. */
function useStamp(el: React.RefObject<HTMLSpanElement | null>, key: number, plain: boolean) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (plain || !el.current) return
    gsap.fromTo(el.current, { scale: 0.6, rotation: -8 }, { scale: 1, rotation: 0, duration: 0.38, ease: 'back.out(2.2)', overwrite: 'auto', clearProps: 'transform' })
  }, [key, plain, el])
}

function RoundBtn({ label, dir, disabled, onClick }: { label: string; dir: 'left' | 'right'; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="round"
      style={{ ['--rb' as string]: 'var(--chokha)', ['--ri' as string]: 'var(--mor)', ['--rp' as string]: 'var(--haldi)' }}
      aria-label={label}
      aria-disabled={disabled}
      onClick={onClick}
    >
      <Chevron dir={dir} />
    </button>
  )
}

// ---- the full-screen viewer ------------------------------------------------------------------------------------------
function Viewer({
  env, start, alts, from, rectOf, onDone,
}: {
  env: Env
  start: number
  alts: string[]
  from: DOMRect | null
  /** The strip's frame for photo k, scrolled into its snap place (the viewer closes into it). */
  rectOf: (k: number) => DOMRect | null
  onDone: (k: number) => void
}) {
  const { ui } = env
  const plain = env.mode === 'plain'
  const n = GALLERY.length
  const [k, setK] = useState(start)
  const kRef = useRef(start)
  const vwRef = useRef(document.documentElement.clientWidth || innerWidth)
  const [vw, setVw] = useState(vwRef.current)
  const [area, setArea] = useState({ w: vwRef.current, h: Math.max(240, innerHeight - 190) })
  const [seen, setSeen] = useState<Set<number>>(() => new Set([start - 1, start, start + 1]))
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const numRef = useRef<HTMLSpanElement>(null)
  const done = useRef(false)
  const drag = useRef<{ id: number; x0: number; y0: number; dx: number; on: boolean; base: number } | null>(null)
  useStamp(numRef, k, plain)

  const currentX = () => {
    const el = track.current
    if (!el) return 0
    const tr = getComputedStyle(el).transform
    return tr && tr !== 'none' ? new DOMMatrixReadOnly(tr).m41 : 0
  }
  const slideTo = (to: number) => {
    const el = track.current
    if (!el) return
    const x1 = -to * vwRef.current
    const x0 = currentX()
    el.getAnimations().forEach((a) => a.cancel())
    el.style.transform = `translate3d(${x1}px,0,0)`
    if (!plain && Math.abs(x0 - x1) > 0.5) {
      el.animate([{ transform: `translate3d(${x0}px,0,0)` }, { transform: `translate3d(${x1}px,0,0)` }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' })
    }
  }
  const go = (t: number) => {
    const to = Math.max(0, Math.min(n - 1, t))
    if (to !== kRef.current) {
      haptic(8)
      kRef.current = to
      setK(to)
      setSeen((s) => new Set([...s, to - 1, to, to + 1]))
    }
    slideTo(to)
  }
  const finish = () => {
    if (done.current) return
    done.current = true
    const at = kRef.current
    const r = rectOf(at)
    const el = root.current
    if (el && r && !plain) {
      const a = el.animate([{ clipPath: FULL }, { clipPath: insetOf(r) }], { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
      a.onfinish = () => onDone(at)
    } else onDone(at)
  }
  const close = () => {
    if (done.current) return
    haptic(8)
    // Back closes the viewer too: it pushed one history entry when it opened
    history.back()
    window.setTimeout(finish, 400)
  }
  const fns = useRef({ go, close, finish })
  fns.current = { go, close, finish }

  // the stage's size (once, and on resize): every photo is fitted into it
  useLayoutEffect(() => {
    const m = () => {
      const s = stage.current
      if (!s) return
      vwRef.current = document.documentElement.clientWidth || innerWidth
      setVw(vwRef.current)
      setArea({ w: s.clientWidth, h: s.clientHeight })
    }
    m()
    addEventListener('resize', m)
    return () => removeEventListener('resize', m)
  }, [])

  // open: a clip-path from the tapped frame to the full screen
  useLayoutEffect(() => {
    const el = root.current
    if (!el || plain || !from) return
    el.animate([{ clipPath: insetOf(from) }, { clipPath: FULL }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = root.current
    closeBtn.current?.focus({ preventScroll: true })
    history.pushState({ dPhoto: true }, '')
    const onPop = () => fns.current.finish()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        fns.current.close()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        fns.current.go(kRef.current + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        fns.current.go(kRef.current - 1)
      } else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key) || (e.key === ' ' && !(e.target as Element).closest?.('button'))) {
        // the page under the viewer does not scroll
        e.preventDefault()
      } else if (e.key === 'Tab') {
        // focus stays inside the viewer
        const f = Array.from(root.current?.querySelectorAll<HTMLElement>('button') ?? [])
        if (!f.length) return
        const i = f.indexOf(document.activeElement as HTMLElement)
        const nx = e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : i < 0 || i >= f.length - 1 ? 0 : i + 1
        e.preventDefault()
        f[nx].focus()
      }
    }
    const onWheel = (e: WheelEvent) => e.preventDefault()
    window.addEventListener('popstate', onPop)
    document.addEventListener('keydown', onKey)
    el?.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('keydown', onKey)
      el?.removeEventListener('wheel', onWheel)
    }
  }, [])

  // swipe: the photo follows the finger, then moves on (past 48 px) or springs back; rubber band at the ends
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const el = track.current
    if (!el) return
    const x = currentX()
    el.getAnimations().forEach((a) => a.cancel())
    el.style.transform = `translate3d(${x}px,0,0)`
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, on: false, base: x }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const el = track.current
    if (!d || d.id !== e.pointerId || !el) return
    let dx = e.clientX - d.x0
    if (!d.on && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - d.y0)) d.on = true
    if (!d.on) return
    const at = kRef.current
    if ((at === 0 && dx > 0) || (at === n - 1 && dx < 0)) dx *= 0.35
    d.dx = dx
    el.style.transform = `translate3d(${(d.base + dx).toFixed(1)}px,0,0)`
  }
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    const at = kRef.current
    if (d.on && d.dx < -48 && at < n - 1) go(at + 1)
    else if (d.on && d.dx > 48 && at > 0) go(at - 1)
    else slideTo(at)
  }

  const fs = Math.round(Math.min(0.075 * innerHeight, 0.15 * vw))
  return (
    <div ref={root} className="g-viewer" data-scenes-pass="" role="dialog" aria-modal="true" aria-label={ui.photos}>
      <div className="g-head">
        <Counter env={env} i={k} n={n} fs={fs} numRef={numRef} />
        <button ref={closeBtn} type="button" className="chip" onClick={close}>
          {ui.close}
        </button>
      </div>
      <div ref={stage} className="g-stage" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div ref={track} className="g-track" style={{ width: n * vw, transform: `translate3d(${-k * vw}px,0,0)` }}>
          {GALLERY.map((g, j) => {
            // fitted inside the stage, with room for the keyline and the print
            const s = Math.min((area.w - 32 - 12) / g.w, (area.h - 16 - 12) / g.h)
            const w = Math.max(1, Math.round(g.w * s))
            const h = Math.max(1, Math.round(g.h * s))
            const style = { width: w, height: h, ['--g-dom' as string]: domOf(g.src), ['--g-print' as string]: printOf(j) }
            return (
              <div key={g.src} className="g-cell" style={{ left: j * vw, width: vw }} aria-hidden={j !== k}>
                {seen.has(j) ? (
                  <img className="g-photo" src={g.src} alt={alts[j]} width={g.w} height={g.h} decoding="async" draggable={false} style={style} />
                ) : (
                  <span className="g-photo" style={style} />
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className="g-foot">
        <p className="t-b g-cap" aria-hidden="true">
          {alts[k]}
        </p>
        <div className="g-btns">
          <RoundBtn label={ui.prevPhoto} dir="left" disabled={k === 0} onClick={() => go(k - 1)} />
          <RoundBtn label={ui.nextPhoto} dir="right" disabled={k === n - 1} onClick={() => go(k + 1)} />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {`${ui.photoStatus(k + 1, n)}. ${alts[k]}`}
      </p>
    </div>
  )
}

// ---- the chapter ---------------------------------------------------------------------------------------------------
export function Gallery({ env }: { env: Env }) {
  const { W, H, fam, ui, lang } = env
  const plain = env.mode === 'plain'
  const near = useNear('gallery') || plain
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (near) setMounted(true)
  }, [near])
  const P = useMemo(() => place(ui.photos, fam, { w: 0.86 * W, capH: 0.13 * H, left: 16, inkTop: 64 }), [ui.photos, fam, W, H, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const n = GALLERY.length
  const sw = Math.round(0.84 * W)
  // the gap clears the previous frame's print (6 px + 3 px spread) past the 16 px snap line, so no sliver of it shows
  const GAP = 26
  // room above the frames for the focus ring (3 px at a 12 px offset; stage 2 QA: with 6 px the strip clipped its top)
  const PAD_T = 16
  const PAD_B = 14
  // the counter in the thumb zone: a giant numeral, its line box about 0.86 of its size
  const fs = Math.round(Math.min(0.11 * H, 0.2 * W))
  const railBottom = 14
  const railTop = H - railBottom - Math.round(0.86 * fs)
  const bandTop = P.inkB + 18
  const bandBottom = railTop - 22
  const bh = Math.max(120, bandBottom - bandTop - PAD_T - PAD_B)
  const sizes = useMemo(
    () =>
      GALLERY.map((g) => {
        const ar = g.w / g.h
        let w = sw
        let h = sw / ar
        if (h > bh) {
          h = bh
          w = bh * ar
        }
        return { w: Math.round(w), h: Math.round(h) }
      }),
    [sw, bh],
  )
  const maxH = Math.max(...sizes.map((s) => s.h))
  // the tallest photos sit centred in the band; every photo stands on the same bottom line
  const stripH = maxH + PAD_T + PAD_B
  const stripTop = Math.round(bandTop + Math.max(0, (bandBottom - bandTop - stripH) / 2))

  const [i, setI] = useState(0)
  // the spoken status keeps only the index; its text is built at render, so a language switch re-words it (QA: it kept
  // the previous language, `Photo 1 of 8` on the Hindi page)
  const [statusK, setStatusK] = useState(-1)
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set())
  const [view, setView] = useState<{ k: number; from: DOMRect | null } | null>(null)
  const strip = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  /** The top of the tallest frame's keyline (the line the strip rides under while it is printed in). */
  const ride = useRef(0)
  ride.current = stripTop + PAD_T - 4
  const root = useRef<HTMLElement>(null)
  const posterRef = useRef<HTMLSpanElement>(null)
  const numRef = useRef<HTMLSpanElement>(null)
  const frames = useRef<(HTMLDivElement | null)[]>([])
  const alts = lang === 'en' ? GALLERY.map((g) => g.alt) : env.ui.galleryAlt.length ? env.ui.galleryAlt : GALLERY.map((g) => g.alt)
  useStamp(numRef, i, plain)

  const announce = useCallback((k: number) => setStatusK(k), [])
  const indexNow = () => {
    const el = strip.current
    if (!el) return 0
    return Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / (sw + GAP))))
  }
  useEffect(() => {
    const el = strip.current
    if (!el) return
    let raf = 0
    const settle = () => {
      const k = indexNow()
      setI((prev) => {
        if (prev !== k) announce(k)
        return k
      })
    }
    const onScroll = () => {
      if ('onscrollend' in window) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(settle)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('scrollend', settle)
    return () => {
      el.removeEventListener('scroll', onScroll)
      el.removeEventListener('scrollend', settle)
      cancelAnimationFrame(raf)
    }
  }, [sw, announce]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (k: number, focus = false) => {
    const el = strip.current
    if (!el) return
    const to = Math.max(0, Math.min(n - 1, k))
    if (focus) frames.current[to]?.focus({ preventScroll: true })
    if (to === indexNow()) return
    el.scrollTo({ left: to * (sw + GAP), behavior: plain ? 'auto' : 'smooth' })
    haptic(8)
    announce(to)
  }

  const open = (k: number) => {
    haptic(8)
    const r = frames.current[k]?.getBoundingClientRect() ?? null
    setView({ k, from: r })
  }
  const rectOf = (k: number) => {
    const el = strip.current
    if (el && indexNow() !== k) el.scrollTo({ left: k * (sw + GAP), behavior: 'instant' as ScrollBehavior })
    return frames.current[k]?.getBoundingClientRect() ?? null
  }
  const closed = (k: number) => {
    setView(null)
    setI(k)
    announce(k)
    requestAnimationFrame(() => frames.current[k]?.focus({ preventScroll: true }))
  }

  useEffect(() => {
    // the heading is printed in with the strip as the mor dye finishes (it used to pop only at the rest, after the
    // strip had been on screen without it); a language switch re-pops it
    engine.register('gallery', {
      root: root.current,
      repop: () => popPoster(posterRef.current),
      settle: () => settlePoster(posterRef.current),
      // (wow pass) the photo stickers ride in whole behind the dye, with the counter under them, instead of being
      // revealed under its edge: revealed bottom-up, the first photo was a headless couple for half the print, and as
      // a unit that waited for the dye its frame showed only a flat placeholder colour. Their tops stay a lattice cell
      // under the reveal line (its lowest point, the left edge), so no part of a photo is ever cut by the dye.
      reveal: (y) => {
        const dy = y === null ? 0 : Math.max(0, y + 20 - ride.current)
        const tr = dy ? `translate3d(0,${dy.toFixed(1)}px,0)` : ''
        for (const el of [strip.current, rail.current]) if (el && el.style.transform !== tr) el.style.transform = tr
      },
    })
  }, [])

  const markLoaded = (k: number) => setLoaded((s) => (s.has(k) ? s : new Set(s).add(k)))
  /** A photo is shown once it is decoded (wow pass): the strip mounts two chapters ahead (at the Satak), so the first
   *  photos are decoded long before the Lagna-to-gallery print reveals them, and are there whole under its edge. */
  const decoded = (k: number, el: HTMLImageElement) => {
    if (loaded.has(k)) return
    el.decode().then(
      () => markLoaded(k),
      () => markLoaded(k),
    )
  }

  return (
    <section ref={root} className="page" style={{ ['--poster' as string]: PAL.house.poster }} aria-labelledby="gal-h">
      <h2 id="gal-h" aria-label={ui.photos} style={{ margin: 0 }}>
        <Poster ref={posterRef} text={ui.photos} p={P} fam={fam} style={{ color: 'var(--haldi)' }} />
      </h2>
      <div
        ref={strip}
        className="g-strip"
        role="region"
        aria-roledescription={GALLERY_COPY[lang].carousel}
        aria-label={ui.photos}
        style={{ top: stripTop, height: stripH, gap: GAP }}
        onKeyDown={(e) => {
          const k = indexNow()
          if (e.key === 'ArrowRight') go(k + 1, true)
          else if (e.key === 'ArrowLeft') go(k - 1, true)
          else if (e.key === 'Home') go(0, true)
          else if (e.key === 'End') go(n - 1, true)
          else return
          e.preventDefault()
        }}
      >
        {GALLERY.map((g, k) => {
          const { w, h } = sizes[k]
          return (
            <div key={g.src} className="g-slide" role="group" aria-label={ui.photoStatus(k + 1, n)} style={{ width: sw, height: maxH }}>
              {/* a role=button div, not a <button>: the print reveals photos under its zig-zag edge as shapes, and the
                  engine turns every <button> of a page into a unit that appears whole only once the dye is past it */}
              <div
                ref={(el) => {
                  frames.current[k] = el
                }}
                className="g-frame"
                role="button"
                tabIndex={k === i ? 0 : -1}
                aria-haspopup="dialog"
                aria-label={alts[k]}
                style={{ width: w, height: h, ['--g-dom' as string]: domOf(g.src), ['--g-print' as string]: printOf(k) }}
                onClick={() => open(k)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    open(k)
                  }
                }}
              >
                {mounted ? (
                  <img
                    ref={(el) => {
                      if (el && el.complete && el.naturalWidth) decoded(k, el)
                    }}
                    className={loaded.has(k) ? 'on' : undefined}
                    // (wow pass) the photo is printed in with its frame under the zig-zag edge, like the field: as a
                    // unit that waited for the dye to clear above it, the frame showed only its flat placeholder colour
                    // for most of the print
                    src={g.src}
                    alt={alts[k]}
                    width={g.w}
                    height={g.h}
                    loading={k < 2 ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={k < 2 ? 'auto' : 'low'}
                    draggable={false}
                    onLoad={(e) => decoded(k, e.currentTarget)}
                  />
                ) : null}
              </div>
            </div>
          )
        })}
        {/* room after the last photo, so it too can snap to the 16 px line */}
        <span aria-hidden="true" style={{ flex: 'none', width: Math.max(0, W - 32 - sw - GAP), height: 1 }} />
      </div>
      <div ref={rail} className="g-rail" style={{ bottom: railBottom }}>
        <Counter env={env} i={i} n={n} fs={fs} numRef={numRef} />
        <RoundBtn label={ui.prevPhoto} dir="left" disabled={i === 0} onClick={() => go(i - 1)} />
        <RoundBtn label={ui.nextPhoto} dir="right" disabled={i === n - 1} onClick={() => go(i + 1)} />
      </div>
      <p className="sr-only" role="status">
        {statusK >= 0 ? ui.photoStatus(statusK + 1, n) : ''}
      </p>
      {view
        ? createPortal(<Viewer env={env} start={view.k} alts={alts} from={view.from} rectOf={rectOf} onDone={closed} />, document.body)
        : null}
    </section>
  )
}
