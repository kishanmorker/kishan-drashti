// Chapters 13-14 in normal flow after the stage unpins (spec 4): the gharchola recap (the four ceremonies as tiles of
// their dyes on a haldi gutter plate, each opening a detail sheet) and the footer.
import { useEffect, useMemo, useRef, useState } from 'react'
import { buildIcsDownload } from '@/data/invitationData'
import { place } from '../type/fit'
import { Poster } from '../type/Poster'
import { Key } from '../ui/bits'
import { PAL, palVars } from '../palette'
import { POSTER, bindPin, splitDate, type EvId } from '../copy'
import { waUrl } from './Closing'
import { toast } from '../ui/JumpMenu'
import { haptic } from '../audio'
import { dyeBurst } from '../ui/burst'
import type { Env } from '../env'

const IDS: EvId[] = ['pithi', 'sangeet', 'satak', 'lagna']

export function addToCalendar(env: Env, id: EvId) {
  const e = env.t.events.find((x) => x.id === id)!
  buildIcsDownload(e.title, e.startISO, e.endISO, `${e.venueName}, ${e.address}`, `${e.dressCodeLabel}: ${e.dressCode}`)
  toast(env.ui.calToast(e.title))
}

export function openMap(env: Env, id: EvId) {
  const e = env.t.events.find((x) => x.id === id)!
  window.open(e.mapUrl, '_blank', 'noopener')
}

function Sheet({ env, id, from, onClose }: { env: Env; id: EvId; from: HTMLElement | null; onClose: () => void }) {
  const { t, ui, fam, W } = env
  const e = t.events.find((x) => x.id === id)!
  const pal = PAL[id]
  const ref = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)
  const words = POSTER[id][env.lang]
  const P = useMemo(() => place(words.poster, fam, { w: Math.min(W - 32, 380), capH: 70, left: 0, inkTop: 6 }), [words.poster, fam, W, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const { weekday, date } = splitDate(e.dateLabel, t.weekday)
  const plain = env.mode === 'plain'

  const close = () => {
    if (closing.current) return
    closing.current = true
    const el = ref.current
    const r = from?.getBoundingClientRect()
    if (el && r && !plain) {
      const a = el.animate(
        [{ clipPath: 'inset(0 0 0 0 round 0px)' }, { clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 0px)` }],
        { duration: 200, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' },
      )
      a.onfinish = onClose
    } else onClose()
  }

  useEffect(() => {
    const el = ref.current
    const r = from?.getBoundingClientRect()
    if (el && r && !plain) {
      el.animate(
        [{ clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 0px)` }, { clipPath: 'inset(0 0 0 0 round 0px)' }],
        { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' },
      )
    }
    closeBtn.current?.focus()
    history.pushState({ dSheet: id }, '')
    const onPop = () => close()
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault()
        history.back()
      } else if (ev.key === 'Tab' && el) {
        const f = el.querySelectorAll<HTMLElement>('button, a[href]')
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault()
          last.focus()
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('popstate', onPop)
    document.addEventListener('keydown', onKey)
    // swipe down to close
    let y0 = -1
    const ts = (ev: TouchEvent) => {
      y0 = el && el.scrollTop <= 0 ? ev.touches[0].clientY : -1
    }
    const te = (ev: TouchEvent) => {
      if (y0 >= 0 && ev.changedTouches[0].clientY - y0 > 90) history.back()
      y0 = -1
    }
    el?.addEventListener('touchstart', ts, { passive: true })
    el?.addEventListener('touchend', te)
    return () => {
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('keydown', onKey)
      el?.removeEventListener('touchstart', ts)
      el?.removeEventListener('touchend', te)
      from?.focus()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={ref} className="sheet" data-scenes-pass="" role="dialog" aria-modal="true" aria-labelledby={`sheet-${id}`} style={palVars(pal) as React.CSSProperties}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button ref={closeBtn} type="button" className="chip" onClick={() => { haptic(8); history.back() }}>
          {ui.close}
        </button>
      </div>
      <h2 id={`sheet-${id}`} aria-label={e.title} style={{ position: 'relative', height: P.inkB + 18, margin: '18px 0 0' }}>
        <Poster text={words.poster} p={P} fam={fam} />
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 520 }}>
        <p className="stk t-h" style={{ alignSelf: 'flex-start', transform: 'rotate(-3deg)', marginLeft: -2 }}>
          {e.subtitle}
        </p>
        <div>
          <p className="t-h">{weekday}</p>
          <p className="t-b">{date}</p>
        </div>
        {e.subTimings ? (
          <ul>
            {e.subTimings.map((s) => (
              <li key={s.label} className="t-b dot-line">
                <i />
                <span>
                  <span className="w7">{s.time}</span> {s.label}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="t-h">{e.timeLabel}</p>
        )}
        <div>
          <p className="t-b w7">{e.venueName}</p>
          <p className="t-s">{bindPin(e.address)}</p>
        </div>
        {/* the dress code names itself (spec 10): no "પહેરવેશ:" label in front of "... પહેરવેશ" */}
        <p className="t-s w6">{e.dressCode}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
          <button type="button" className="chip" onClick={() => { haptic(8); openMap(env, id) }} aria-label={ui.mapLabel(e.title)}>
            {ui.openMap}
          </button>
          <button type="button" className="chip" onClick={() => { haptic(8); addToCalendar(env, id) }} aria-label={ui.calLabel(e.title)}>
            {ui.calendar}
          </button>
          <a className="chip" href={waUrl(env)} target="_blank" rel="noopener noreferrer" onClick={(e) => { haptic(8); dyeBurst(e, env.mode === 'plain') }} style={{ textDecoration: 'none' }}>
            {ui.rsvp}
          </a>
        </div>
      </div>
    </div>
  )
}

export function Recap({ env }: { env: Env }) {
  const { W, t, fam, lang, ui } = env
  const [open, setOpen] = useState<{ id: EvId; from: HTMLElement } | null>(null)
  const P = useMemo(() => place(t.eventsEyebrow, fam, { w: W - 32, capH: 64, left: 16, inkTop: 0 }), [t.eventsEyebrow, fam, W, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const tileW = (W - 32 - 18) / 2
  return (
    <section className="recap" aria-labelledby="recap-h">
      <h2 id="recap-h" aria-label={t.eventsEyebrow} style={{ position: 'relative', height: P.inkB - P.inkT + 22, margin: 0, ['--poster' as string]: 'var(--haldi)' }}>
        <Poster text={t.eventsEyebrow} p={P} fam={fam} />
      </h2>
      <div className="plate">
        {IDS.map((id) => {
          const e = t.events.find((x) => x.id === id)!
          const pal = PAL[id]
          const word = POSTER[id][lang].poster
          const tp = place(word, fam, { w: tileW - 24 - 26, capH: 34, left: 0, inkTop: 0 })
          const { weekday, date } = splitDate(e.dateLabel, t.weekday)
          return (
            <div key={id} className="tile" style={palVars(pal) as React.CSSProperties}>
              <Key field={pal.field} counter={pal.counter} ring={pal.text} />
              <p className="ttl" style={{ fontSize: tp.fs }} aria-hidden="true">
                {word}
              </p>
              <h3 className="sr-only">{e.title}</h3>
              <p className="t-s w7">{weekday}</p>
              <p className="t-s">{date}</p>
              <p className="t-s">{e.timeLabel}</p>
              <button
                type="button"
                className="chip"
                aria-label={ui.detailsLabel(e.title)}
                onClick={(ev) => {
                  haptic(8)
                  setOpen({ id, from: ev.currentTarget })
                }}
              >
                {ui.details}
              </button>
            </div>
          )
        })}
      </div>
      {open ? <Sheet env={env} id={open.id} from={open.from} onClose={() => setOpen(null)} /> : null}
    </section>
  )
}

export function Footer({ env, onTop, onReplay }: { env: Env; onTop: () => void; onReplay: () => void }) {
  const { ui } = env
  return (
    <footer className="footer" style={{ ['--chip-bg' as string]: 'var(--chokha)', ['--chip-ink' as string]: 'var(--mor)', ['--chip-print' as string]: 'var(--haldi)' }}>
      <div className="row">
        <button type="button" className="chip" onClick={() => { haptic(8); onTop() }}>
          {ui.backToTop}
        </button>
        <button type="button" className="chip" onClick={() => { haptic(8); onReplay() }}>
          {ui.replay}
        </button>
      </div>
      <p className="t-s" style={{ color: 'var(--chokha)' }}>
        {ui.credit}
      </p>
    </footer>
  )
}
