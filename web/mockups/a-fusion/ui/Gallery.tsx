// The gallery: a native snap strip with momentum (each photo in its own frame, neighbours peeking), an index in
// the ceremony voice, the caption in the page's language, a subtle inner parallax while swiping (scroll-driven, on
// the compositor) and a full-screen viewer (swipe, close, Escape, focus trap). Photos mount within 1.5 screens and
// fade in over their own dominant colour.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { formatDigits } from '@/data/invitationData'
import { GALLERY, prefersReducedMotion } from '../../_shared/kit'
import { NEW, captionOf } from '../copy'
import { clock } from '../clock'
import { tick } from './feedback'

/** Average colour of each placeholder photo (measured with PIL): the frame shows it until the photo arrives. */
const TONE: Record<string, string> = {
  g01: '#c1a797',
  g02: '#cca8a0',
  g03: '#b28879',
  g04: '#ac705c',
  g05: '#d8c1b4',
  g06: '#af816f',
  g07: '#cfbaaa',
  g08: '#b79c8f',
}
const toneOf = (src: string) => TONE[/\/(g\d\d)\.\w+$/.exec(src)?.[1] ?? ''] ?? '#d9b98a'

function Photo({ src, alt, w, h, eager }: { src: string; alt: string; w: number; h: number; eager?: boolean }) {
  const [ok, setOk] = useState(false)
  const ref = useRef<HTMLImageElement>(null)
  useLayoutEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth) setOk(true)
  }, [])
  return (
    <img
      ref={ref}
      className={`gal-img${ok ? ' gal-img-in' : ''}`}
      src={src}
      alt={alt}
      width={w}
      height={h}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setOk(true)}
    />
  )
}

export function Gallery({ lang, vw, svh }: { lang: LangCode; vw: number; svh: number }) {
  const n = NEW[lang]
  const strip = useRef<HTMLDivElement>(null)
  const secRef = useRef<HTMLElement | null>(null)
  const btns = useRef<(HTMLButtonElement | null)[]>([])
  const [mounted, setMounted] = useState(false)
  const [idx, setIdx] = useState(0)
  const [say, setSay] = useState('')
  const [viewer, setViewer] = useState<number | null>(null)
  const total = GALLERY.length
  const reduced = useMemo(() => prefersReducedMotion(), [])
  const caps = useMemo(() => GALLERY.map((g) => captionOf(g.src, g.alt, lang)), [lang])
  // photos mount only when the section is within 1.5 screens
  useEffect(() => {
    const el = secRef.current
    if (!el) return
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setMounted(true)
          io.disconnect()
        }
      },
      { rootMargin: '150% 0px 150% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  // frames: portraits share one height; a landscape takes the wider frame at its own height
  const col = Math.min(vw, 480)
  const portraitW = Math.round(Math.min(col * 0.76, svh * 56 * 0.8))
  const sizes = GALLERY.map((g) => {
    const a = g.w / g.h
    if (a <= 1) {
      const fw = Math.round(Math.min(portraitW, portraitW / (0.8 / a)))
      return { w: fw, h: Math.round(fw / a) }
    }
    const fw = Math.round(Math.min(col * 0.86, vw * 0.86))
    return { w: fw, h: Math.round(fw / a) }
  })
  const stripH = Math.max(...sizes.map((z) => z.h))
  // the strip is the phone's width (a wider band on desktop, still centred); its end padding lets the first and
  // the last photo come to the centre
  const stripW = Math.min(vw, 760)
  const padL = Math.max(12, Math.round((stripW - sizes[0].w) / 2))
  const padR = Math.max(12, Math.round((stripW - sizes[sizes.length - 1].w) / 2))
  const nearest = useCallback(() => {
    const s = strip.current
    if (!s) return 0
    const mid = s.scrollLeft + s.clientWidth / 2
    let best = 0
    let bd = Infinity
    const kids = s.children
    for (let i = 0; i < kids.length; i++) {
      const k = kids[i] as HTMLElement
      const c = k.offsetLeft + k.offsetWidth / 2
      if (Math.abs(c - mid) < bd) {
        bd = Math.abs(c - mid)
        best = i
      }
    }
    return best
  }, [])
  useEffect(() => {
    const s = strip.current
    if (!s) return
    let raf = 0
    // only while the strip moves: one read per frame, then nothing at rest
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        setIdx(nearest())
      })
    }
    const onEnd = () => {
      const i = nearest()
      setIdx(i)
      setSay(n.photoOf(formatDigits(i + 1, lang), formatDigits(total, lang)))
    }
    s.addEventListener('scroll', onScroll, { passive: true })
    s.addEventListener('scrollend', onEnd)
    return () => {
      s.removeEventListener('scroll', onScroll)
      s.removeEventListener('scrollend', onEnd)
      cancelAnimationFrame(raf)
    }
  }, [nearest, n, lang, total])
  const go = (i: number, focus = false) => {
    const s = strip.current
    if (!s) return
    const j = Math.max(0, Math.min(total - 1, i))
    const k = s.children[j] as HTMLElement
    if (!k) return
    s.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - s.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' })
    setIdx(j)
    setSay(n.photoOf(formatDigits(j + 1, lang), formatDigits(total, lang)))
    if (focus) btns.current[j]?.focus({ preventScroll: true })
  }
  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowRight: idx + 1, ArrowLeft: idx - 1, Home: 0, End: total - 1 }
    if (e.key in map) {
      e.preventDefault()
      go(map[e.key], true)
    }
  }
  const open = (i: number) => {
    tick()
    setViewer(i)
  }
  return (
    <section
      ref={(el) => {
        secRef.current = el
        clock.section('gallery', el)
      }}
      className="ch flow gallery w-paper"
      aria-labelledby="h-gallery"
      data-ch="gallery"
    >
      <div className="snap" style={{ top: 0 }} aria-hidden="true" />
      <div className="paper-col">
        <h2 id="h-gallery" tabIndex={-1} className="paper-h v-display">
          {n.gallery}
        </h2>
      </div>
      <div ref={strip} className="gal-strip" role="region" aria-roledescription={n.carousel} aria-label={n.gallery} onKeyDown={onKey} style={{ height: stripH, width: stripW, paddingLeft: padL, paddingRight: padR }}>
        {GALLERY.map((g, i) => (
          <figure
            key={g.src}
            className="gal-slide"
            role="group"
            aria-roledescription={n.slide}
            aria-label={n.photoOf(formatDigits(i + 1, lang), formatDigits(total, lang))}
            style={{ width: sizes[i].w, height: stripH }}
          >
            <button
              ref={(el) => {
                btns.current[i] = el
              }}
              type="button"
              className="gal-frame"
              tabIndex={i === idx ? 0 : -1}
              aria-label={n.openPhoto(caps[i])}
              onClick={() => open(i)}
              style={{ width: sizes[i].w, height: sizes[i].h, backgroundColor: toneOf(g.src) }}
            >
              {mounted && <Photo src={g.src} alt={caps[i]} w={sizes[i].w} h={sizes[i].h} />}
            </button>
          </figure>
        ))}
      </div>
      <div className="paper-col gal-foot">
        <p className="gal-count" aria-hidden="true">
          <span className="gal-now v-display">{formatDigits(idx + 1, lang)}</span>
          <span className="gal-total">/ {formatDigits(total, lang)}</span>
        </p>
        <p className="gal-cap">{caps[idx]}</p>
        <div className="gal-ctrl">
          <button type="button" className="gal-btn" aria-label={n.prevPhoto} aria-disabled={idx <= 0} onClick={() => idx > 0 && go(idx - 1)}>
            <Chevron dir={-1} />
          </button>
          <button type="button" className="gal-btn" aria-label={n.nextPhoto} aria-disabled={idx >= total - 1} onClick={() => idx < total - 1 && go(idx + 1)}>
            <Chevron dir={1} />
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
      {viewer !== null && (
        <Viewer
          lang={lang}
          start={viewer}
          caps={caps}
          onClose={(last) => {
            setViewer(null)
            go(last)
            requestAnimationFrame(() => btns.current[last]?.focus({ preventScroll: true }))
          }}
        />
      )}
    </section>
  )
}

function Chevron({ dir }: { dir: 1 | -1 }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir > 0 ? 'M8 4l6 6-6 6' : 'M12 4l-6 6 6 6'} />
    </svg>
  )
}

/* ---------------------------------------------------------------- the full-screen viewer */

function Viewer({ lang, start, caps, onClose }: { lang: LangCode; start: number; caps: string[]; onClose: (last: number) => void }) {
  const n = NEW[lang]
  const total = GALLERY.length
  const [i, setI] = useState(start)
  const dlg = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const iRef = useRef(start)
  iRef.current = i
  const reduced = useMemo(() => prefersReducedMotion(), [])
  // open at the tapped photo, lock the page under the dialog, focus the close button
  useLayoutEffect(() => {
    const t = track.current
    if (t) t.scrollLeft = start * t.clientWidth
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    closeBtn.current?.focus({ preventScroll: true })
    return () => {
      html.style.overflow = prev
    }
  }, [start])
  useEffect(() => {
    const t = track.current
    if (!t) return
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        setI(Math.max(0, Math.min(total - 1, Math.round(t.scrollLeft / t.clientWidth))))
      })
    }
    t.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      t.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [total])
  const go = (j: number) => {
    const t = track.current
    if (!t) return
    const k = Math.max(0, Math.min(total - 1, j))
    t.scrollTo({ left: k * t.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
    setI(k)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose(iRef.current)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(iRef.current + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(iRef.current - 1)
    } else if (e.key === 'Tab') {
      // focus stays inside the dialog
      const f = [...(dlg.current?.querySelectorAll<HTMLElement>('button:not([aria-disabled="true"])') ?? [])]
      if (!f.length) return
      const a = f.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      f[(a + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus()
    }
  }
  // portalled to <body>: above the top bar and every paper chapter's stacking context
  return createPortal(
    <div ref={dlg} className="viewer" role="dialog" aria-modal="true" aria-label={n.viewer} onKeyDown={onKey}>
      <div ref={track} className="viewer-track">
        {GALLERY.map((g, k) => {
          // contained in the screen above the caption
          const kk = Math.min(innerWidth / g.w, (innerHeight * 0.74) / g.h)
          return (
          <div key={g.src} className="viewer-slide" aria-hidden={k !== i}>
            {Math.abs(k - i) <= 1 && (
              <span className="viewer-ph" style={{ backgroundColor: toneOf(g.src), width: Math.round(g.w * kk), height: Math.round(g.h * kk) }}>
                <Photo src={g.src} alt={caps[k]} w={g.w} h={g.h} eager />
              </span>
            )}
          </div>
          )
        })}
      </div>
      <div className="viewer-foot">
        <p className="viewer-cap" aria-live="polite">
          <span className="viewer-count">
            {formatDigits(i + 1, lang)} / {formatDigits(total, lang)}
          </span>
          {caps[i]}
        </p>
        <div className="viewer-nav">
          <button type="button" className="viewer-btn" aria-label={n.prevPhoto} aria-disabled={i <= 0} onClick={() => i > 0 && go(i - 1)}>
            <Chevron dir={-1} />
          </button>
          <button type="button" className="viewer-btn" aria-label={n.nextPhoto} aria-disabled={i >= total - 1} onClick={() => i < total - 1 && go(i + 1)}>
            <Chevron dir={1} />
          </button>
        </div>
      </div>
      <button ref={closeBtn} type="button" className="viewer-btn viewer-close" aria-label={n.closeViewer} onClick={() => onClose(iRef.current)}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </div>,
    document.body,
  )
}
