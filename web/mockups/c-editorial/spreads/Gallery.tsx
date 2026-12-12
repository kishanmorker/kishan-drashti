// 12 Gallery (stage 2): a modern-minimal stage spread. A native photo strip that snaps with the finger's own momentum
// (scroll-snap, mandatory), every photo at its own aspect on one baseline, the next one peeking; inside each frame the
// photo drifts a little against the swipe (a subtle parallax, transform only, only while the strip moves). The folio is
// set in the page's own voice (a big Anek numeral over the total), with prev and next and the kanku progress line.
// Photos load lazily over their own dominant colour. A tap opens the full-screen viewer: swipe, prev and next, the
// caption in the page's language, a close button, Escape and a focus trap; the photo grows out of its frame.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { formatDigits } from '@/data/invitationData'
import { GALLERY, prefersReducedMotion } from '../../_shared/kit'
import { GALLERY_ALT, galleryPos, UI, type Lang } from '../data/copy'
import type { Layout } from '../engine/poses'
import { TAP } from '../engine/ease'
import { Block, cellEm, Chevron, Digits, tapBuzz } from '../ui/parts'

/** Dominant colour of each placeholder photo (measured once from the files): the frame shows it while loading. Any
 *  photo the owner adds without one gets the porcelain shade. */
const TINT: Record<string, string> = {
  g01: '#cdbdae',
  g02: '#dabeba',
  g03: '#d3c9bd',
  g04: '#9f493c',
  g05: '#e1dad0',
  g06: '#cab9ac',
  g07: '#d6c7b8',
  g08: '#c1b3a7',
}
const tint = (src: string) => TINT[src.match(/(g\d\d)\.\w+$/)?.[1] ?? ''] ?? '#e4e8e6'
const altOf = (i: number, lang: Lang) => (lang === 'en' ? GALLERY[i].alt : GALLERY_ALT[lang][i])

export function galleryGeom(L: Layout) {
  const slideW = Math.round(0.845 * L.W)
  const slideH = Math.round(slideW * 1.25)
  const top = L.narrow ? 136 : 146
  const ctl = top + slideH + 14
  return { slideW, slideH, top, ctl, line: ctl + 66 }
}

export function Gallery({ lang, L, on }: { lang: Lang; L: Layout; on: boolean }) {
  const strip = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)
  const [say, setSay] = useState('')
  const [view, setView] = useState<{ i: number; from: DOMRect | null } | null>(null)
  // The contact sheet (wow pass): the folio opens every photo at once, as a magazine's photo editor sees the roll.
  const [sheet, setSheet] = useState<DOMRect | null>(null)
  const folioBtn = useRef<HTMLButtonElement>(null)
  // The folio's digit rolls the way the photos went (up for the next photo, down for the previous one).
  const lastIdx = useRef(0)
  const dir = idx >= lastIdx.current ? 'up' : 'down'
  useEffect(() => {
    lastIdx.current = idx
  }, [idx])
  const g = galleryGeom(L)
  const step = g.slideW + 12
  const n = GALLERY.length
  const raf = useRef(0)
  const reduced = prefersReducedMotion()

  const nearest = useCallback(() => {
    const el = strip.current
    if (!el) return 0
    return Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / step)))
  }, [n, step])

  const settle = useCallback(
    (speak: boolean) => {
      const i = nearest()
      setIdx(i)
      if (speak) setSay(galleryPos(i + 1, n, lang))
    },
    [lang, n, nearest],
  )

  useEffect(() => {
    const el = strip.current
    if (!el) return
    const imgs = () => [...el.querySelectorAll<HTMLElement>('.gal-photo img')]
    const draw = () => {
      raf.current = 0
      const max = el.scrollWidth - el.clientWidth
      // How far through the strip: one photo's share at the start, the whole measure at the last photo.
      const p = (max > 0 ? el.scrollLeft / max : 0) * (1 - 1 / n) + 1 / n
      if (line.current) line.current.style.transform = `scaleX(${Math.min(1, p).toFixed(4)})`
      // The parallax: each photo drifts up to 22 px against its frame's offset from the snap point.
      if (!reduced) {
        const x = el.scrollLeft
        imgs().forEach((img, i) => {
          const off = Math.max(-1, Math.min(1, (i * step - x) / step))
          img.style.transform = `translateX(${(-off * 22).toFixed(1)}px) scale(1.09)`
        })
      }
      if (!('onscrollend' in window)) settle(false)
    }
    const onScroll = () => {
      if (!raf.current) raf.current = requestAnimationFrame(draw)
    }
    const onEnd = () => settle(true)
    el.addEventListener('scroll', onScroll, { passive: true })
    el.addEventListener('scrollend', onEnd)
    draw()
    return () => {
      el.removeEventListener('scroll', onScroll)
      el.removeEventListener('scrollend', onEnd)
      cancelAnimationFrame(raf.current)
    }
  }, [settle, n, step, reduced, on])

  const go = (i: number, smooth = !reduced) => {
    const el = strip.current
    if (!el) return
    const j = Math.max(0, Math.min(n - 1, i))
    // A roving tab stop: only the current photo is in the tab order, and keyboard focus follows the arrows.
    const within = el.contains(document.activeElement)
    el.scrollTo({ left: j * step, behavior: smooth ? 'smooth' : 'auto' })
    setIdx(j)
    setSay(galleryPos(j + 1, n, lang))
    if (within) requestAnimationFrame(() => el.querySelectorAll<HTMLElement>('.gal-photo')[j]?.focus({ preventScroll: true }))
  }
  const onKey = (e: KeyboardEvent) => {
    const k = e.key
    if (k === 'ArrowRight') go(idx + 1)
    else if (k === 'ArrowLeft') go(idx - 1)
    else if (k === 'Home') go(0)
    else if (k === 'End') go(n - 1)
    else return
    e.preventDefault()
  }
  const atStart = idx <= 0
  const atEnd = idx >= n - 1
  const open = (i: number, el: HTMLElement) => {
    tapBuzz()
    setView({ i, from: el.getBoundingClientRect() })
  }
  const closed = (i: number) => {
    setView(null)
    go(i, false)
    // Back to where the photo was opened from: the contact sheet (it refocuses its frame) or the strip.
    if (!sheet) requestAnimationFrame(() => strip.current?.querySelectorAll<HTMLElement>('.gal-photo')[i]?.focus({ preventScroll: true }))
  }
  const openSheet = () => {
    tapBuzz()
    setSheet(folioBtn.current?.getBoundingClientRect() ?? null)
  }
  const sheetClosed = () => {
    setSheet(null)
    requestAnimationFrame(() => folioBtn.current?.focus({ preventScroll: true }))
  }

  return (
    <section aria-labelledby="h-gallery" style={{ ['--slideW' as string]: `${g.slideW}px` }}>
      <div className="zone gal-title">
        <Block id="gal.title" as="h2" className="dm" id2="h-gallery" tabIndex={-1}>
          {UI.gallery[lang]}
        </Block>
      </div>
      {/* The block has a real box (the swap's line clips it), and the strip fills it. */}
      <Block id="gal.strip" className="strip-wrap" style={{ top: g.top, height: g.slideH }}>
        <div
          ref={strip}
          className="strip"
          role="region"
          aria-roledescription={UI.carousel[lang]}
          aria-label={UI.gallery[lang]}
          onKeyDown={onKey}
          style={{ top: 0, height: g.slideH }}
        >
          {GALLERY.map((ph, i) => {
            const r = ph.h / ph.w
            const w = r * g.slideW > g.slideH ? g.slideH / r : g.slideW
            const h = w * r
            return (
              <figure
                key={ph.src}
                className="slide"
                role="group"
                aria-roledescription={UI.slide[lang]}
                aria-label={galleryPos(i + 1, n, lang)}
                data-current={i === idx ? '' : undefined}
                style={{ width: g.slideW, height: g.slideH }}
              >
                <button
                  type="button"
                  className="gal-photo"
                  tabIndex={i === idx ? 0 : -1}
                  style={{ width: w, height: h, backgroundColor: tint(ph.src) }}
                  aria-label={`${UI.viewer[lang]}: ${altOf(i, lang)}`}
                  onClick={(e) => open(i, e.currentTarget)}
                >
                  {on ? (
                    <img
                      src={ph.src}
                      alt={altOf(i, lang)}
                      width={ph.w}
                      height={ph.h}
                      loading={i < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                      fetchPriority={i < 2 ? 'auto' : 'low'}
                      onLoad={(e) => e.currentTarget.setAttribute('data-in', '')}
                    />
                  ) : null}
                  {/* Remove one accessory (wow pass): the zoom badge printed on the photo went; the photo still opens
                      full screen on a tap (cursor zoom-in), and the folio's six-frame glyph is the gallery's one hint. */}
                </button>
              </figure>
            )
          })}
        </div>
      </Block>
      <Block id="gal.controls" className="gal-ctl" style={{ top: g.ctl, height: 132, ['--cell' as string]: `${cellEm(lang, 760)}em` }}>
        <button ref={folioBtn} type="button" className="folio press" aria-haspopup="dialog" aria-label={`${galleryPos(idx + 1, n, lang)}. ${UI.sheetOpen[lang]}`} onClick={openSheet}>
          <b className="fn" aria-hidden="true" data-dir={dir}>
            <Digits n={formatDigits(idx + 1, lang)} roll={!reduced} />
          </b>
          <span className="of slate" aria-hidden="true">
            / {formatDigits(n, lang)}
          </span>
          {/* the contact sheet's glyph: the roll as six frames */}
          <svg className="cs-glyph" width="18" height="14" viewBox="0 0 18 14" aria-hidden="true" focusable="false">
            {[0, 1, 2].flatMap((c) =>
              [0, 1].map((r) => <rect key={`${c}${r}`} x={0.75 + c * 6} y={0.75 + r * 7} width="4.5" height="5.5" rx="0.5" fill="none" stroke="currentColor" strokeWidth="1.5" />),
            )}
          </svg>
        </button>
        <span className="gal-btns">
          <button type="button" className="round" aria-label={UI.prev[lang]} aria-disabled={atStart} onClick={() => !atStart && (tapBuzz(), go(idx - 1))}>
            <Chevron dir="left" />
          </button>
          <button type="button" className="round" aria-label={UI.next[lang]} aria-disabled={atEnd} onClick={() => !atEnd && (tapBuzz(), go(idx + 1))}>
            <Chevron dir="right" />
          </button>
        </span>
        <div ref={line} className="gal-line" aria-hidden="true" />
        <p className="gal-cap" aria-hidden="true">
          {altOf(idx, lang)}
        </p>
      </Block>
      <p className="sr" role="status" aria-live="polite">
        {say}
      </p>
      {sheet ? <ContactSheet lang={lang} current={idx} from={sheet} M={L.M} m={L.m} covered={!!view} onPick={open} onClose={sheetClosed} /> : null}
      {view ? <Viewer lang={lang} start={view.i} from={view.from} onClose={closed} /> : null}
    </section>
  )
}

/** Rows of the contact sheet: every photo uncropped at its own aspect, rows justified to the measure (the greedy
 *  rule of a justified gallery), the last row never stretched past 1.1 of the target height. */
function sheetRows(M: number, gap: number) {
  const target = M * 0.42
  const rows: { items: number[]; h: number }[] = []
  let cur: number[] = []
  let sum = 0
  GALLERY.forEach((ph, i) => {
    cur.push(i)
    sum += ph.w / ph.h
    const h = (M - gap * (cur.length - 1)) / sum
    if (h <= target) {
      rows.push({ items: cur, h })
      cur = []
      sum = 0
    }
  })
  if (cur.length) rows.push({ items: cur, h: Math.min(target * 1.1, (M - gap * (cur.length - 1)) / sum) })
  return rows
}

/** The contact sheet: all the photos on one page of porcelain, each with its frame number, the current one marked
 *  with a kumkum line, as a photo editor marks the frame. It grows out of the folio; a tap opens a photo full screen
 *  (the viewer, on top), and closing the viewer comes back here. Escape, a close button and a focus trap. */
function ContactSheet({
  lang,
  current,
  from,
  M,
  m,
  covered,
  onPick,
  onClose,
}: {
  lang: Lang
  current: number
  from: DOMRect | null
  M: number
  m: number
  covered: boolean
  onPick: (i: number, el: HTMLElement) => void
  onClose: () => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const reduced = prefersReducedMotion()
  const n = GALLERY.length
  const gap = 8
  const rows = sheetRows(M, gap)
  const clipFrom = () => {
    if (!from) return 'inset(0 0 0 0)'
    const vw = document.documentElement.clientWidth
    const vh = innerHeight
    return `inset(${from.top.toFixed(0)}px ${(vw - from.right).toFixed(0)}px ${(vh - from.bottom).toFixed(0)}px ${from.left.toFixed(0)}px round 16px)`
  }
  const focusCurrent = () => root.current?.querySelectorAll<HTMLElement>('.cs-frame')[current]?.focus({ preventScroll: true })

  useLayoutEffect(() => {
    document.documentElement.classList.add('sheeting')
    focusCurrent()
    if (!reduced && root.current?.animate) root.current.animate([{ clipPath: clipFrom() }, { clipPath: 'inset(0 0 0 0 round 0px)' }], { duration: 320, easing: TAP })
    return () => document.documentElement.classList.remove('sheeting')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Back from the viewer: focus the frame that was just viewed.
  const wasCovered = useRef(covered)
  useEffect(() => {
    if (wasCovered.current && !covered) requestAnimationFrame(focusCurrent)
    wasCovered.current = covered
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [covered])

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    if (reduced || !root.current?.animate) return onClose()
    root.current.animate([{ clipPath: 'inset(0 0 0 0 round 0px)' }, { clipPath: clipFrom() }], { duration: 240, easing: TAP, fill: 'forwards' }).onfinish = onClose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, reduced])

  useEffect(() => {
    if (covered) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'Tab' && root.current) {
        const f = [...root.current.querySelectorAll<HTMLElement>('button')]
        const at = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && at <= 0) {
          e.preventDefault()
          f[f.length - 1]?.focus()
        } else if (!e.shiftKey && at === f.length - 1) {
          e.preventDefault()
          f[0]?.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [close, covered])

  return createPortal(
    <div className="csheet" ref={root} role="dialog" aria-modal="true" aria-label={UI.sheet[lang]} lang={lang} style={{ ['--m' as string]: `${m}px` }}>
      <div className="cs-in" style={{ width: M + 2 * m }}>
        <div className="cs-top">
          <h2 className="cs-title">{UI.sheet[lang]}</h2>
          <button type="button" className="v-close cs-close press" onClick={close}>
            {UI.close[lang]}
          </button>
        </div>
        <div className="cs-grid" style={{ width: M }}>
          {rows.map((r, ri) => (
            <div key={ri} className="cs-row" style={{ gap }}>
              {r.items.map((i) => {
                const ph = GALLERY[i]
                const w = (r.h * ph.w) / ph.h
                return (
                  <figure key={ph.src} className="cs-cell" style={{ width: w }} data-current={i === current ? '' : undefined}>
                    <button
                      type="button"
                      className="cs-frame"
                      aria-label={`${UI.viewer[lang]}: ${altOf(i, lang)}`}
                      aria-current={i === current ? 'true' : undefined}
                      style={{ width: w, height: r.h, backgroundColor: tint(ph.src) }}
                      onClick={(e) => onPick(i, e.currentTarget)}
                    >
                      <img src={ph.src} alt="" width={ph.w} height={ph.h} decoding="async" />
                    </button>
                    <figcaption className="cs-n" aria-hidden="true">
                      {formatDigits(i + 1, lang)}
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          ))}
        </div>
        <p className="sr">{galleryPos(current + 1, n, lang)}</p>
      </div>
    </div>,
    document.body,
  )
}

/** The full-screen viewer: a dialog on gali ink over the whole page (a portal, outside the pinned stage). */
function Viewer({ lang, start, from, onClose }: { lang: Lang; start: number; from: DOMRect | null; onClose: (i: number) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const [i, setI] = useState(start)
  const iRef = useRef(start)
  const closing = useRef(false)
  const n = GALLERY.length
  const reduced = prefersReducedMotion()
  const vw = typeof window !== 'undefined' ? document.documentElement.clientWidth : 400
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const boxW = Math.min(vw, 560)
  const boxH = vh - 196
  const size = (k: number) => {
    const r = GALLERY[k].h / GALLERY[k].w
    const w = Math.min(boxW, boxH / r)
    return { w, h: w * r }
  }

  useLayoutEffect(() => {
    const t = track.current
    if (t) t.scrollLeft = start * t.clientWidth
    document.documentElement.classList.add('viewing')
    closeBtn.current?.focus({ preventScroll: true })
    // The photo grows out of its frame in the strip; the ink comes up behind it.
    if (!reduced && from && root.current) {
      root.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'linear' })
      const img = t?.querySelectorAll<HTMLElement>('.v-img')[start]
      if (img) {
        const to = img.getBoundingClientRect()
        const sx = from.width / to.width
        const sy = from.height / to.height
        const dx = from.left - to.left
        const dy = from.top - to.top
        img.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` }, { transform: 'none' }], { duration: 340, easing: TAP })
      }
    }
    return () => document.documentElement.classList.remove('viewing')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    const done = () => onClose(iRef.current)
    if (reduced || !root.current) return done()
    root.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'linear', fill: 'forwards' }).onfinish = done
  }, [onClose, reduced])

  const go = useCallback(
    (k: number) => {
      const t = track.current
      if (!t) return
      const j = Math.max(0, Math.min(n - 1, k))
      t.scrollTo({ left: j * t.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
      iRef.current = j
      setI(j)
    },
    [n, reduced],
  )

  useEffect(() => {
    const t = track.current
    if (!t) return
    let raf = 0
    const sync = () => {
      raf = 0
      const k = Math.max(0, Math.min(n - 1, Math.round(t.scrollLeft / t.clientWidth)))
      if (k !== iRef.current) {
        iRef.current = k
        setI(k)
      }
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }
    t.addEventListener('scroll', on, { passive: true })
    return () => {
      t.removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [n])

  // Swipe a photo up or down to close: the photo follows the finger and the ink thins behind it (opacity of its own
  // layer); past 110 px it closes, short of that it settles back. Sideways swipes stay the track's own scroll.
  useEffect(() => {
    const t = track.current
    const bg = root.current?.querySelector<HTMLElement>('.v-bg')
    if (!t || !bg || reduced) return
    let id = -1
    let x0 = 0
    let y0 = 0
    let dy = 0
    let mode: 'none' | 'v' | 'h' = 'none'
    const img = () => t.querySelectorAll<HTMLElement>('.v-img')[iRef.current]
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch' || closing.current) return
      id = e.pointerId
      x0 = e.clientX
      y0 = e.clientY
      dy = 0
      mode = 'none'
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - x0
      dy = e.clientY - y0
      if (mode === 'none' && Math.hypot(dx, dy) > 10) mode = Math.abs(dy) > Math.abs(dx) ? 'v' : 'h'
      if (mode !== 'v') return
      const el = img()
      if (el) el.style.transform = `translateY(${dy.toFixed(1)}px) scale(${(1 - Math.min(0.1, Math.abs(dy) / 1800)).toFixed(4)})`
      bg.style.opacity = (1 - Math.min(0.75, Math.abs(dy) / 320)).toFixed(3)
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      if (mode === 'v') {
        if (Math.abs(dy) > 110) close()
        else {
          const el = img()
          if (el) {
            el.animate([{ transform: el.style.transform }, { transform: 'none' }], { duration: 220, easing: TAP })
            el.style.transform = ''
          }
          bg.animate([{ opacity: bg.style.opacity || '1' }, { opacity: 1 }], { duration: 220, easing: 'linear' })
          bg.style.opacity = ''
        }
      }
      mode = 'none'
    }
    t.addEventListener('pointerdown', down)
    t.addEventListener('pointermove', move)
    t.addEventListener('pointerup', up)
    t.addEventListener('pointercancel', up)
    return () => {
      t.removeEventListener('pointerdown', down)
      t.removeEventListener('pointermove', move)
      t.removeEventListener('pointerup', up)
      t.removeEventListener('pointercancel', up)
    }
  }, [close, reduced])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        go(iRef.current + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        go(iRef.current - 1)
      } else if (e.key === 'Tab' && root.current) {
        const f = [...root.current.querySelectorAll<HTMLElement>('button:not([aria-disabled="true"])')]
        const at = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && at <= 0) {
          e.preventDefault()
          f[f.length - 1]?.focus()
        } else if (!e.shiftKey && at === f.length - 1) {
          e.preventDefault()
          f[0]?.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [close, go])

  return createPortal(
    <div className="viewer" ref={root} role="dialog" aria-modal="true" aria-label={UI.viewerLabel[lang]} lang={lang}>
      <div className="v-bg" aria-hidden="true" />
      <div className="v-top">
        <span className="v-folio" aria-hidden="true">
          <b>{formatDigits(i + 1, lang)}</b> / {formatDigits(n, lang)}
        </span>
        <button ref={closeBtn} type="button" className="v-close press" onClick={close}>
          {UI.close[lang]}
        </button>
      </div>
      <div className="v-track" ref={track}>
        {GALLERY.map((ph, k) => {
          const s = size(k)
          return (
            <figure key={ph.src} className="v-slide" aria-hidden={k === i ? undefined : true}>
              <img className="v-img" src={ph.src} alt={altOf(k, lang)} width={ph.w} height={ph.h} decoding="async" loading={Math.abs(k - start) <= 1 ? 'eager' : 'lazy'} style={{ width: s.w, height: s.h, backgroundColor: tint(ph.src) }} />
            </figure>
          )
        })}
      </div>
      <div className="v-bottom">
        <p className="v-cap">{altOf(i, lang)}</p>
        <span className="v-nav">
          <button type="button" className="round" aria-label={UI.prev[lang]} aria-disabled={i <= 0} onClick={() => i > 0 && go(i - 1)}>
            <Chevron dir="left" />
          </button>
          <button type="button" className="round" aria-label={UI.next[lang]} aria-disabled={i >= n - 1} onClick={() => i < n - 1 && go(i + 1)}>
            <Chevron dir="right" />
          </button>
        </span>
      </div>
      <p className="sr" role="status" aria-live="polite">
        {galleryPos(i + 1, n, lang)}
      </p>
    </div>,
    document.body,
  )
}
