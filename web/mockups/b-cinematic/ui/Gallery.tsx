// ઝલક: the screening room, after the Lagna (memories before the end). One lit film frame at a time in a black gate
// (landscapes letterboxed, never cropped), a soft projector spill on the kohl wall, and frame lines between the photos
// as they advance. Native horizontal scroll with mandatory snap (a vertical drag still scrolls the page), buttons and
// keys. A tap opens the full-screen viewer: a native modal <dialog> (focus trap, Escape, close button, swipe, keys),
// captions in the page's language. Nothing is requested before the guest is near; each frame shows the photo's own
// dominant colour until it arrives.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { GALLERY } from '../../_shared/kit'
import { detentTick, tick, UI } from '../copy'
import { detentClick } from '../sound'
import { Chevron, fd } from './parts'

/** Dominant colour of each placeholder photo (median cut of a 24x30 thumbnail), shown until the photo arrives. */
const DOMINANT: Record<string, string> = {
  'g01.webp': '#cdbdae',
  'g02.webp': '#dabeba',
  'g03.webp': '#d3c9bd',
  'g04.webp': '#9f493c',
  'g05.webp': '#e1dad0',
  'g06.webp': '#cab9ac',
  'g07.webp': '#d6c7b8',
  'g08.webp': '#c1b3a7',
}
const fileOf = (src: string) => src.split('/').pop() ?? src
/** The aspect (width / height) of the picture area inside the gate (22:25 less its 8px black surround): 4:5 portraits
 *  pillarbox a little, landscapes letterbox. */
const GATE = 0.87

/** Caption (and alt text) of photo i in the page's language; an unknown owner photo falls back to the kit's English. */
export function caption(i: number, lang: LangCode): { text: string; lang?: string } {
  const g = GALLERY[i]
  const t = UI[lang].captions[fileOf(g.src)]
  return t ? { text: t } : { text: g.alt, lang: lang === 'en' ? undefined : 'en' }
}

function Photo({ i, armed, eager, lang, gate = GATE }: { i: number; armed: boolean; eager: boolean; lang: LangCode; gate?: number }) {
  const g = GALLERY[i]
  const [loaded, setLoaded] = useState(false)
  const wide = g.w / g.h > gate
  const cap = caption(i, lang)
  return (
    <span
      className="ph"
      data-loaded={loaded ? '1' : '0'}
      style={{
        aspectRatio: `${g.w} / ${g.h}`,
        background: DOMINANT[fileOf(g.src)] ?? '#bfae9f',
        ...(wide ? { width: '100%', height: 'auto' } : { height: '100%', width: 'auto' }),
      }}
    >
      <img
        src={armed ? g.src : undefined}
        width={g.w}
        height={g.h}
        alt={cap.text}
        lang={cap.lang}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
      />
    </span>
  )
}

export function Gallery({ lang, reduced, sound = false }: { lang: LangCode; reduced: boolean; sound?: boolean }) {
  const ui = UI[lang]
  const N = GALLERY.length
  const root = useRef<HTMLDivElement>(null)
  const reel = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  const [idx, setIdx] = useState(0)
  const [said, setSaid] = useState(0)
  const [armed, setArmed] = useState(false)
  const [near, setNear] = useState(false)
  const [view, setView] = useState<number | null>(null)
  const soundRef = useRef(sound)
  soundRef.current = sound
  // a programmatic jump (the viewer closing on another photo) moves the gate without the detent
  const quiet = useRef(false)

  // arm (set src) two screens ahead; the first three go eager one screen ahead. Observed on the chapter's own section
  // (in normal flow), never on the fixed frame, which is always "on screen" for the browser.
  useEffect(() => {
    const sec = root.current?.closest('section')
    if (!sec) return
    const far = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setArmed(true), { rootMargin: '200% 0px' })
    const close = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '100% 0px' })
    far.observe(sec)
    close.observe(sec)
    return () => {
      far.disconnect()
      close.disconnect()
    }
  }, [])

  const step = () => reel.current?.clientWidth || 1

  // the active frame (rAF-throttled; scroll events fire only while the reel moves)
  useEffect(() => {
    const r = reel.current
    if (!r) return
    let raf = 0
    let last = Math.round(r.scrollLeft / step())
    const read = () => {
      raf = 0
      const k = Math.max(0, Math.min(N - 1, Math.round(r.scrollLeft / step())))
      // the film-advance detent: as each photo passes the gate, a light haptic tick (and a soft click with sound on)
      if (k !== last) {
        last = k
        if (!quiet.current) {
          detentTick()
          detentClick(soundRef.current)
        }
      }
      quiet.current = false
      setIdx(k)
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    r.addEventListener('scroll', on, { passive: true })
    read()
    return () => {
      r.removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [N])

  // the polite announcement, debounced 300 ms
  useEffect(() => {
    const t = setTimeout(() => setSaid(idx), 300)
    return () => clearTimeout(t)
  }, [idx])

  const go = useCallback(
    (i: number, instant = false) => {
      const r = reel.current
      if (!r) return
      const k = Math.max(0, Math.min(N - 1, i))
      if (instant) {
        quiet.current = true
        requestAnimationFrame(() => requestAnimationFrame(() => (quiet.current = false)))
      }
      r.scrollTo({ left: k * step(), behavior: reduced || instant ? 'auto' : 'smooth' })
    },
    [N, reduced],
  )

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== reel.current) return
    const map: Record<string, number> = { ArrowLeft: idx - 1, ArrowRight: idx + 1, Home: 0, End: N - 1 }
    if (e.key in map) {
      e.preventDefault()
      go(map[e.key])
    }
  }

  const open = (i: number, el: HTMLButtonElement) => {
    tick()
    opener.current = el
    setView(i)
  }

  const cap = caption(idx, lang)
  return (
    <div className="gal" ref={root} data-block="">
      <h2 className="gal-h poster-voice" id="h-gallery" tabIndex={-1}>
        {ui.gallery}
      </h2>
      <div className="gate-wrap">
        <div className="gate">
          <div
            ref={reel}
            className="gate-reel act"
            tabIndex={0}
            role="region"
            aria-roledescription={ui.galleryRole}
            aria-label={ui.gallery}
            onKeyDown={onKey}
          >
            {GALLERY.map((g, i) => (
              <button
                type="button"
                className="gate-frame"
                key={g.src}
                aria-label={`${ui.galleryOpen}: ${caption(i, lang).text}`}
                onClick={(e) => open(i, e.currentTarget)}
                tabIndex={i === idx ? 0 : -1}
              >
                <Photo i={i} armed={armed} eager={near && i < 3} lang={lang} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="gal-foot">
        <button
          type="button"
          className="icon-btn act"
          aria-label={ui.galleryPrev}
          aria-disabled={idx <= 0}
          onClick={() => idx > 0 && go(idx - 1)}
        >
          <Chevron dir="left" />
        </button>
        <div className="gal-cap" aria-hidden="true">
          <p className="t-m" lang={cap.lang}>
            {cap.text}
          </p>
          <p className="t-s c-p">
            {fd(idx + 1, lang)} / {fd(N, lang)}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn act"
          aria-label={ui.galleryNext}
          aria-disabled={idx >= N - 1}
          onClick={() => idx < N - 1 && go(idx + 1)}
        >
          <Chevron dir="right" />
        </button>
      </div>
      <p className="sr" aria-live="polite">
        {fd(ui.galleryPos(said + 1, N), lang)}
      </p>
      {view !== null &&
        createPortal(
          <Viewer
            lang={lang}
            start={view}
            reduced={reduced}
            onClose={(last) => {
              setView(null)
              go(last, true)
              requestAnimationFrame(() => {
                const btn = reel.current?.querySelectorAll<HTMLButtonElement>('.gate-frame')[last]
                ;(btn ?? opener.current)?.focus({ preventScroll: true })
              })
            }}
          />,
          document.body,
        )}
    </div>
  )
}

/** The full-screen viewer: a modal dialog over everything (the page behind is inert), one photo per screen. */
function Viewer({ lang, start, reduced, onClose }: { lang: LangCode; start: number; reduced: boolean; onClose: (last: number) => void }) {
  const ui = UI[lang]
  const N = GALLERY.length
  const dlg = useRef<HTMLDialogElement>(null)
  const reel = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(start)
  const iRef = useRef(start)
  iRef.current = i

  useEffect(() => {
    const d = dlg.current
    const r = reel.current
    if (!d || !r) return
    if (!d.open) d.showModal()
    r.scrollLeft = start * r.clientWidth
    d.querySelector<HTMLButtonElement>('.vw-close')?.focus()
    document.documentElement.classList.add('viewing')
    const onDone = () => onClose(iRef.current)
    d.addEventListener('close', onDone)
    let raf = 0
    const read = () => {
      raf = 0
      setI(Math.max(0, Math.min(N - 1, Math.round(r.scrollLeft / (r.clientWidth || 1)))))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    r.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      d.removeEventListener('close', onDone)
      r.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
      document.documentElement.classList.remove('viewing')
    }
    // opened once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const go = (k: number) => {
    const r = reel.current
    if (!r) return
    const n = Math.max(0, Math.min(N - 1, k))
    tick()
    r.scrollTo({ left: n * r.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
  }

  const cap = caption(i, lang)
  return (
    <dialog
      ref={dlg}
      className="viewer"
      aria-label={ui.viewerName}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          go(i + (e.key === 'ArrowRight' ? 1 : -1))
        } else if (e.key === 'Tab') {
          // keep Tab inside the viewer: close, previous, next, round again
          const f = [...(dlg.current?.querySelectorAll<HTMLButtonElement>('button:not([aria-disabled="true"])') ?? [])]
          if (!f.length) return
          const at = f.indexOf(document.activeElement as HTMLButtonElement)
          e.preventDefault()
          f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus()
        }
      }}
    >
      <div ref={reel} className="vw-reel" tabIndex={-1}>
        {GALLERY.map((g, k) => (
          <figure className="vw-slide" key={g.src} aria-hidden={k !== i}>
            <Photo i={k} armed eager={Math.abs(k - start) < 2} lang={lang} gate={innerWidth / Math.max(1, innerHeight - 150)} />
          </figure>
        ))}
      </div>
      <div className="vw-cap">
        <p className="t-m" lang={cap.lang}>
          {cap.text}
        </p>
        <p className="t-s c-p">
          {fd(i + 1, lang)} / {fd(N, lang)}
        </p>
      </div>
      <button type="button" className="icon-btn vw-close" aria-label={ui.viewerClose} onClick={() => dlg.current?.close()}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <button type="button" className="icon-btn vw-prev" aria-label={ui.galleryPrev} aria-disabled={i <= 0} onClick={() => i > 0 && go(i - 1)}>
        <Chevron dir="left" />
      </button>
      <button type="button" className="icon-btn vw-next" aria-label={ui.galleryNext} aria-disabled={i >= N - 1} onClick={() => i < N - 1 && go(i + 1)}>
        <Chevron dir="right" />
      </button>
      <span className="sr" aria-live="polite">
        {fd(ui.galleryPos(i + 1, N), lang)}
      </span>
    </dialog>
  )
}

