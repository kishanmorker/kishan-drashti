// The paper chapters scroll natively over the stage on haldi paper: the host families (with the kids' tahuko),
// the gallery filmstrip, and the recap of all ceremonies with the end of the card.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, formatDigits, type EventItem } from '@/data/invitationData'
import { prefersReducedMotion } from '../../_shared/kit'
import { NEW, dash, recapHeading } from '../copy'
import { clock } from '../clock'
import { CHAPTERS, IDX } from '../story'
import { WORLDS, type WorldId } from '../worlds'
import { addToCalendar, tick } from './feedback'

/* ---------------------------------------------------------------- host families and the kids' tahuko */

export function Hosts({ lang }: { lang: LangCode }) {
  const c = COPY[lang]
  const stampRef = useRef<HTMLDivElement>(null)
  const [press, setPress] = useState<'wait' | 'on' | 'done'>(() => (prefersReducedMotion() ? 'done' : 'wait'))
  useEffect(() => {
    const el = stampRef.current
    if (!el || press !== 'wait') return
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setPress('on')
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -18% 0px', threshold: 0.6 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [press])
  const groups: { title: string; names: string[]; lead: boolean }[] = [
    { title: c.nimantrakTitle, names: c.nimantrak, lead: true },
    { title: c.darshanabhilashiTitle, names: c.darshanabhilashi, lead: false },
    { title: c.mosalTitle, names: c.mosal, lead: false },
  ]
  return (
    <section ref={(el) => clock.section('hosts', el)} className="ch flow hosts w-paper" aria-labelledby="h-hosts" data-ch="hosts">
      <div className="zig zig-up zig-edge" aria-hidden="true" style={{ ['--zc' as string]: 'var(--haldi)', top: -15, bottom: 'auto' }} />
      <div className="paper-col">
        <h2 id="h-hosts" tabIndex={-1} className="paper-h v-display">
          {c.familyHeading}
        </h2>
        {/* the inside of a kankotri: kumkum card, haldi ink; the inviting hosts lead, the others follow quieter */}
        <div className="panel">
          <span className="panel-corner panel-tl" aria-hidden="true" />
          <span className="panel-corner panel-tr" aria-hidden="true" />
          <span className="panel-corner panel-bl" aria-hidden="true" />
          <span className="panel-corner panel-br" aria-hidden="true" />
          {groups.map((g, i) => (
            <div className={`panel-group${g.lead ? ' panel-lead' : ''}`} key={g.title}>
              {i > 0 && <span className="panel-dots" aria-hidden="true" />}
              <h3 className="panel-title">{g.title}</h3>
              <ul>
                {g.names.map((nm) => (
                  <li key={nm}>{nm}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {/* the children's tahuko: a rubber stamp of type, pressed onto the paper once as it comes into view */}
        <div ref={stampRef} className={`stamp stamp-${press}`} role="group" aria-labelledby="h-tahuko">
          <h3 id="h-tahuko" className="stamp-tab">
            {c.tahukoTitle}
          </h3>
          <p className="stamp-line v-display" lang={lang}>
            {c.tahukoMessage}
          </p>
          <p className="stamp-names">{c.tahukoNames}</p>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- recap: an index of the four ceremonies */

const LOCALE: Record<LangCode, string> = { gu: 'gu-IN', en: 'en-IN', hi: 'hi-IN' }

/** Day number, month and weekday of an event in its own time zone (IST), in the page's language. */
function dayParts(iso: string, lang: LangCode) {
  const d = new Date(iso)
  const f = (o: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(LOCALE[lang], { timeZone: 'Asia/Kolkata', ...o }).format(d)
    } catch {
      return new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o }).format(d)
    }
  }
  return { day: formatDigits(Number(f({ day: 'numeric', numberingSystem: 'latn' } as Intl.DateTimeFormatOptions).replace(/\D/g, '')), lang), month: f({ month: 'long' }), weekday: f({ weekday: 'long' }) }
}

export function Recap({ lang, onTop, onReplay, onJump }: { lang: LangCode; onTop: () => void; onReplay: () => void; onJump: (id: EventItem['id']) => void }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const heading = recapHeading(lang)
  return (
    <section ref={(el) => clock.section('recap', el)} className="ch flow recap w-paper" aria-labelledby="h-recap" data-ch="recap">
      <div className="zig zig-up zig-edge" aria-hidden="true" style={{ ['--zc' as string]: 'var(--haldi)', top: -15, bottom: 'auto' }} />
      <div className="paper-col">
        <h2 id="h-recap" tabIndex={-1} className="paper-h v-display">
          {heading}
        </h2>
        <ol className="idx">
          {c.events.map((ev) => (
            <IndexItem key={ev.id} ev={ev} lang={lang} onJump={onJump} />
          ))}
        </ol>
      </div>
      <div className="end">
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={onTop}>
            {c.backToTop}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onReplay}>
            {n.replay}
          </button>
        </div>
        <p className="credit">{n.credit}</p>
      </div>
    </section>
  )
}

function IndexItem({ ev, lang, onJump }: { ev: EventItem; lang: LangCode; onJump: (id: EventItem['id']) => void }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const W = WORLDS[ev.id as WorldId]
  const venue = dash(ev.venueName)
  const d = useMemo(() => dayParts(ev.startISO, lang), [ev.startISO, lang])
  return (
    <li className={`idx-item w-${ev.id}`} style={{ backgroundColor: W.field, color: W.text, ['--idx-ink' as string]: W.ink }} aria-labelledby={`idx-${ev.id}`}>
      <h3 id={`idx-${ev.id}`} className="sr-only">
        {ev.title}
      </h3>
      {/* the date is the hero; a tap on it (or the title) goes back to the ceremony itself */}
      <button
        type="button"
        className="idx-jump"
        aria-label={`${n.goToCeremony(ev.title)}, ${ev.dateLabel}, ${ev.timeLabel}`}
        onClick={() => {
          tick()
          onJump(ev.id)
        }}
      >
        <span className="idx-date" aria-hidden="true">
          <span className="idx-day v-display">{d.day}</span>
          <span className="idx-dm">
            <span>{d.month}</span>
            <span>{d.weekday}</span>
          </span>
        </span>
        <span className="idx-title" aria-hidden="true">
          {ev.title}
        </span>
        <span className="idx-sub" aria-hidden="true">
          {ev.subtitle}
        </span>
      </button>
      <div className="idx-body">
        <p className="v-body v-strong">{ev.timeLabel}</p>
        <p className="v-body">{venue[0]}</p>
        <p className="v-small">{ev.address}</p>
        {ev.subTimings && (
          <ol className="idx-times v-small">
            {ev.subTimings.map((t, i) => (
              <li key={i}>
                <span className="v-strong">{t.time}</span> {t.label}
              </li>
            ))}
          </ol>
        )}
        <div className="btn-row idx-actions">
          <a className="btn btn-primary" href={ev.mapUrl} target="_blank" rel="noopener" onClick={tick}>
            {c.openMap}
            <span className="sr-only"> ({n.newTab})</span>
          </a>
          {/* the same action keeps the same name everywhere */}
          <button type="button" className="btn btn-secondary" onClick={() => addToCalendar(ev, n.calendarDone)}>
            {c.addToCalendar}
          </button>
        </div>
      </div>
    </li>
  )
}

export const PAPER_IDS = ['hosts', 'gallery', 'recap'].map((id) => CHAPTERS[IDX[id as 'hosts']].id)
