// The words of the invitation as small components, shared by the story's frames, the ceremony sheet and the
// reduced-motion pages. Every string comes from COPY / INTRO (and the new strings in copy.ts).
import { Fragment, type CSSProperties, type ReactNode } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { buildIcsDownload, COPY, formatDigits, type EventItem } from '@/data/invitationData'
import { INTRO } from '../../_shared/intro'
import { NEW, splitDash, splitDot, splitTiming, stripParens } from '../copy'
import { halves } from '../lib/segment'
import { confirmToast, haptic } from '../lib/sound'

export const I = (i: number) => ({ '--i': i }) as CSSProperties

/** Balanced halves of a title (split at the word boundary nearest the middle). The fit pass decides whether the
 *  title sets on one line or on two balanced lines (data-lines), by measuring it. */
export function titleLines(text: string, lang: LangCode): string[] {
  const plain = text.replace(/\s+/g, ' ').trim()
  if (!plain.includes(' ')) return [plain]
  const [a, b] = halves(plain, lang)
  return b ? [a, b] : [a]
}

/** A ceremony's title and, under it, its own subtitle in the same language (stage 2: the Latin gloss under the
 *  Gujarati title, and the Gujarati under the English one, read as one language leaking into the other). */
export function Title({ lang, text, sub, id, as = 'h2', className = '' }: { lang: LangCode; text: string; sub?: string; id?: string; as?: 'h2' | 'h3'; className?: string }) {
  const H = as
  return (
    <>
      <H id={id} tabIndex={id ? -1 : undefined} className={`t-title ln ${className}`} data-fit="title" data-lines="1">
        {titleLines(text, lang).map((l, i) => (
          <span key={i}>{l} </span>
        ))}
      </H>
      {sub && (
        <p className="t-sub ln" style={{ marginTop: 6 }}>
          {sub}
        </p>
      )}
    </>
  )
}

export function DressCode({ ev, swatch }: { ev: EventItem; swatch?: boolean }) {
  return (
    <p className="t-body">
      {swatch && (
        <span className="swatch" aria-hidden="true">
          <i style={{ background: '#F6CF6A' }} />
          <i style={{ background: '#F5A04A' }} />
          <i style={{ background: '#F6CF6A' }} />
        </span>
      )}
      <span className="ink-2">{ev.dressCodeLabel}: </span>
      {ev.dressCode}
    </p>
  )
}

export function Chips({ lang, ev, night = false }: { lang: LangCode; ev: EventItem; night?: boolean }) {
  const n = NEW[lang]
  const c = COPY[lang]
  return (
    <div className="chips">
      <a className={`glass chip hit${night ? ' night' : ''}`} href={ev.mapUrl} target="_blank" rel="noopener" onClick={haptic}>
        {n.openMap}
        <span className="sr-only"> ({n.newTabHint})</span>
      </a>
      <button
        type="button"
        className={`glass chip hit${night ? ' night' : ''}`}
        onClick={(e) => {
          haptic()
          buildIcsDownload(ev.title, ev.startISO, ev.endISO, `${ev.venueName}, ${ev.address}`, `${c.coupleLine}, ${stripParens(ev.subtitle)}`)
          confirmToast(n.calendarDone, e.currentTarget.closest('.chips'))
        }}
      >
        {n.addToCalendar}
      </button>
    </div>
  )
}

/** The parts of a ceremony's date, from its own startISO (Asia/Kolkata), in the page's language and digits. */
export function dateParts(lang: LangCode, iso: string) {
  const loc = lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN'
  const d = new Date(iso)
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${loc}-u-nu-latn`, { timeZone: 'Asia/Kolkata', ...o }).format(d)
  return {
    day: formatDigits(part({ day: 'numeric' }), lang),
    weekday: part({ weekday: 'long' }),
    month: part({ month: 'long' }),
    year: formatDigits(part({ year: 'numeric' }), lang),
  }
}

/** The clock inside a time label ("સવારે ૧૦:૦૦ કલાકે": the clock and the words either side of it). */
export function timeParts(label: string): { before: string; clock: string; after: string } {
  const m = label.match(/[0-9૦-૯०-९]{1,2}[:.][0-9૦-૯०-९]{2}/)
  if (!m || m.index == null) return { before: '', clock: label, after: '' }
  return { before: label.slice(0, m.index).trim(), clock: m[0], after: label.slice(m.index + m[0].length).trim() }
}

/** The date mark: the ceremony's day as a big light numeral with its weekday and month beside it, and the time
 *  set large beneath (the two facts a guest needs first). Screen readers get the data's own labels. */
export function DateMark({ lang, ev }: { lang: LangCode; ev: EventItem }) {
  const d = dateParts(lang, ev.startISO)
  const t = timeParts(ev.timeLabel)
  return (
    <div className="datemark">
      <p className="dm-row ln" style={I(0)} aria-hidden="true">
        <span className="dm-day">{d.day}</span>
        <span className="dm-side">
          <span className="dm-wd">{d.weekday}</span>
          <span className="dm-my">
            {d.month} {d.year}
          </span>
        </span>
      </p>
      <p className="dm-time ln" style={I(1.5)} aria-hidden="true">
        {t.before && <span className="dm-part">{t.before}</span>}
        <span className="dm-clock">{t.clock}</span>
        {t.after && <span className="dm-part">{t.after}</span>}
      </p>
      <p className="sr-only">
        {ev.dateLabel}, {ev.timeLabel}
      </p>
    </div>
  )
}

/** The ceremony's details: subtitle, date, time, venue on two lines, address, dress code, chips. */
export function DetailFacts({ lang, ev, night, lines = true, when = true }: { lang: LangCode; ev: EventItem; night?: boolean; lines?: boolean; when?: boolean }) {
  const venue = splitDash(ev.venueName)
  const ln = lines ? 'ln' : ''
  return (
    <div className="col facts">
      {when && (
        <>
          <p className={`t-when ${ln}`} style={I(1)}>
            {ev.dateLabel}
          </p>
          <p className={`t-when ${ln}`} style={I(2)}>
            {ev.timeLabel}
          </p>
        </>
      )}
      <div className={ln} style={{ ...I(3), marginTop: 8 }}>
        <p className="t-body t-fact">{venue[0]}</p>
        {venue[1] && <p className="t-body">{venue[1]}</p>}
        <p className="t-small ink-2">{ev.address}</p>
      </div>
      <div className={ln} style={{ ...I(4), marginTop: 8 }}>
        <DressCode ev={ev} swatch={ev.id === 'pithi'} />
      </div>
      <div className={ln} style={I(5)}>
        <Chips lang={lang} ev={ev} night={night} />
      </div>
    </div>
  )
}

/** The Lagna evening: four lamps, each with its time and label (the hastmelap is the brightest). */
export function Lamps({ lang, ev }: { lang: LangCode; ev: EventItem }) {
  const t = ev.subTimings ?? []
  return (
    <ul className="lamps col-wide" aria-label={NEW[lang].lampsLabel}>
      {t.map((s, i) => {
        const { clock, part } = splitTiming(s.time, lang)
        const main = i === 1
        return (
          <li key={i} className={`lamp ln${main ? ' is-main' : ''}`} style={I(i * 2)}>
            <span className="lamp-light" aria-hidden="true" />
            <span className="t-body t-fact">{clock}</span>
            {part && <span className="t-small ink-2">{part}</span>}
            <span className="t-small">{s.label}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** One family, set under its person: the name as a light display line, the relation, the parents as the fact,
 *  then the grandparents and the places in the second ink. Aligned to the side the person stands on. */
export function FamilyBlock({ lang, who, align }: { lang: LangCode; who: 'groom' | 'bride'; align: 'left' | 'right' }) {
  const c = COPY[lang]
  const g = who === 'groom'
  return (
    <div className={`col fam fam-${align}`}>
      <p className="fam-name ln" style={I(0)}>
        <span className="fam-prefix">{g ? c.groomPrefix : c.bridePrefix}</span>
        {g ? c.groomFull : c.brideFull}
      </p>
      <p className="t-small ink-2 ln" style={{ ...I(1), marginTop: 6 }}>
        {g ? c.groomParentsLabel : c.brideParentsLabel}
      </p>
      <p className="t-body t-fact ln" style={I(2)}>
        {g ? c.groomParents : c.brideParents}
      </p>
      <p className="t-small ink-2 ln" style={{ ...I(3), marginTop: 10 }}>
        {g ? c.groomGrandparents : c.brideGrandparents}
      </p>
      {splitDot(g ? c.groomPlace : c.bridePlace).map((t, k) => (
        <p key={t} className="t-small ink-2 ln" style={I(4 + k * 0.5)}>
          {t}
        </p>
      ))}
      {!g && lang !== 'gu' && (
        <p className="t-body ln" style={{ ...I(5), marginTop: 14 }}>
          {c.coupleClosingLine}
        </p>
      )}
    </div>
  )
}

/** Rest A of an intro, set like the opening credits of a film: the profession as a light display line, the logline
 *  as the story, one diya point, then the hobbies (each kept whole on its line). Same grammar as the trait credits. */
export function IntroCredits({ lang, who }: { lang: LangCode; who: 'groom' | 'bride' }) {
  const p = INTRO[lang][who]
  const L = INTRO[lang].labels
  return (
    <div className="col credits">
      <p className="cr-role ln" style={I(0)}>
        {p.profession}
      </p>
      <p className="cr-line ln" style={I(1)}>
        {p.logline}
      </p>
      <span className="trait-light ln" style={I(2)} aria-hidden="true" />
      <p className="t-small ink-2 ln" style={I(2.5)}>
        {L.hobbies}
      </p>
      {/* each hobby stays whole on its line (QA: "બાથરૂમ / સિંગિંગ" broke across two lines) */}
      <p className="t-body t-fact ln" style={I(3)}>
        {p.hobbies.map((h, i) => (
          <Fragment key={h}>
            <span className="nowrap">{h}</span>
            {i < p.hobbies.length - 1 ? ', ' : ''}
          </Fragment>
        ))}
      </p>
    </div>
  )
}

export function traitGroups(traits: string[]): string[][] {
  const out: string[][] = []
  for (let i = 0; i < traits.length; i += 2) out.push(traits.slice(i, i + 2))
  return out
}

/** Two character notes at a time, set like closing credits: centred lines at the heading size with one small diya
 *  light between them (QA: 18 px bullet rows left most of the mist empty and read like a form, not a film). */
export function TraitGroup({ items }: { items: string[] }) {
  return (
    <div className="col traits" aria-hidden="true">
      {items.map((t, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="trait-light ln" style={I(i)} />}
          <p className="trait t-heading ln" style={I(i)}>
            {t}
          </p>
        </Fragment>
      ))}
    </div>
  )
}

export function HostsLists({ lang, lines = true }: { lang: LangCode; lines?: boolean }) {
  const c = COPY[lang]
  const ln = lines ? 'ln' : ''
  const block = (title: string, names: string[], i: number) => (
    <div className={ln} style={{ ...I(i), marginTop: i ? 14 : 0 }}>
      <p className="t-small ink-2">{title}</p>
      {names.map((n) => (
        <p key={n} className="t-body t-fact">
          {n}
        </p>
      ))}
    </div>
  )
  return (
    <div className="col">
      {block(c.nimantrakTitle, c.nimantrak, 0)}
      {block(c.darshanabhilashiTitle, c.darshanabhilashi, 1)}
      {block(c.mosalTitle, c.mosal, 2)}
    </div>
  )
}

export function Shloka({ lang, lines = true }: { lang: LangCode; lines?: boolean }) {
  const c = COPY[lang]
  const hl = [...halves(c.shlokaLine1, lang), ...halves(c.shlokaLine2, lang)].filter(Boolean)
  const ln = lines ? 'ln' : ''
  return (
    <div className="shloka">
      {hl.map((h, i) => (
        <p key={i} className={`t-heading ${ln}`} style={{ ...I(i * 1.33), fontWeight: 380 }}>
          {h}
        </p>
      ))}
    </div>
  )
}

/** The date lines of the shubh din (the countdown is passed in). */
export function ShubhDin({ lang, countdown, lines = true }: { lang: LangCode; countdown: ReactNode; lines?: boolean }) {
  const c = COPY[lang]
  const tithi = splitDot(c.dateTithiFull)
  const note = splitDot(c.hastmelapNote)
  const ln = lines ? 'ln' : ''
  return (
    <div className="col">
      <h2 id="h-shubh" className={`t-heading ${ln}`} style={I(0)}>
        {NEW[lang].dateHeading}
      </h2>
      <p className={`t-numeral ${ln}`} style={I(1)} aria-hidden="true">
        {c.dayNum}
      </p>
      <p className={`t-heading ${ln}`} style={{ ...I(2), marginTop: -6 }}>
        <span className="sr-only">{c.dayNum} </span>
        {c.monthYear}
      </p>
      <p className={`t-body ${ln}`} style={I(3)}>
        {c.weekday}
      </p>
      {tithi.map((t, i) => (
        <p key={t} className={`t-small ink-2 ${ln}`} style={I(4 + i * 0.5)}>
          {t}
        </p>
      ))}
      <div className={ln} style={I(6)}>
        {countdown}
      </div>
      {note.map((t, i) => (
        <p key={t} className={`t-body t-fact ${ln}`} style={I(7 + i * 0.5)}>
          {t}
        </p>
      ))}
    </div>
  )
}

export const dateLine = (lang: LangCode) => {
  const c = COPY[lang]
  return lang === 'en' ? `${c.dayNum} ${c.monthYear}, ${c.cityShort}` : `${c.dayNum} ${c.monthYear}, ${c.cityShort}`
}

export const digits = formatDigits
