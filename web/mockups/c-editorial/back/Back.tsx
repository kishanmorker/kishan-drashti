// The back matter, in normal flow after the stage unpins: the programme (the all-ceremonies recap), then the back
// cover (the couple's monogram, the closing invitation, the RSVP and share), then the colophon footer.
import { useEffect, useRef } from 'react'
import { COPY, WHATSAPP_NUMBER, type EventItem } from '@/data/invitationData'
import { buildIcsDownload } from '@/data/invitationData'
import { formatDigits } from '@/data/invitationData'
import { prefersReducedMotion } from '../../_shared/kit'
import { actions, dayOf, dropBrackets, keep, monthOf, recapGo, splitDash, UI, weekdayOf, type Lang } from '../data/copy'
import { breath, prog } from '../engine/ease'
import { notify, Pill, tapBuzz } from '../ui/parts'

const VIRAMA = /[\u094D\u0ACD]$/
/** A name's initial as a monogram writes it: the whole first akshara, conjunct and vowel sign included, split with
 *  Intl.Segmenter (પ્રિયા gives પ્રિ, आरव gives आ); Latin gives the capital. The vowel sign stays because Gujarati and
 *  Hindi abbreviations keep it (ચિ., સૌ., કાં. on this very card): without it પ્ર reads "pra", not Priya (QA 12 Dec). */
export function initial(name: string, lang: Lang): string {
  if (lang === 'en') return name.trim().charAt(0).toUpperCase()
  const segs = [...new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(name.trim())].map((x) => x.segment)
  let out = segs[0] ?? ''
  // engines older than Unicode 15.1 end a cluster at the virama: join the conjunct back (with its vowel sign)
  for (let i = 1; i < segs.length && VIRAMA.test(out); i++) out += segs[i]
  return out
}

/** The back cover (wow pass, 12 Dec): the magazine closes the way it opened. The couple's initials are set as the front
 *  cover sets their names (the groom's flush left, the conjunction and the bride's flush right on the second line), and
 *  ink in from hairline as the page rises into view (scrubbed by the scroll like every title's breath; idle at rest);
 *  then the wedding day, the closing invitation, and the RSVP as the page's one kumkum element, with share beside it. */
export function Rsvp({ lang, onShare }: { lang: Lang; onShare: () => void }) {
  const c = COPY[lang]
  const mono = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = mono.current
    if (!el) return
    const marks = [...el.querySelectorAll<HTMLElement>('.mi')]
    const ink = (p: number) =>
      marks.forEach((m, i) => {
        // the bride's initial follows the groom's by a beat, like the names on the front cover
        const k = breath(Math.max(0, Math.min(1, p * 1.25 - i * 0.25)))
        m.style.fontWeight = (120 + 640 * k).toFixed(0)
        m.style.fontStretch = `${(75 + 25 * k).toFixed(1)}%`
      })
    if (prefersReducedMotion()) return ink(1)
    let raf = 0
    let near = false
    const draw = () => {
      raf = 0
      const top = el.getBoundingClientRect().top
      ink(prog(innerHeight - top, 0.08 * innerHeight, 0.62 * innerHeight))
    }
    const on = () => {
      if (near && !raf) raf = requestAnimationFrame(draw)
    }
    // Only while the back cover is near the screen does the scroll write anything.
    const io = new IntersectionObserver(
      (es) => {
        near = es.some((e) => e.isIntersecting)
        if (near) on()
      },
      { rootMargin: '25% 0px' },
    )
    io.observe(el)
    addEventListener('scroll', on, { passive: true })
    draw()
    return () => {
      io.disconnect()
      removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [lang])
  const conj = lang === 'en' ? '&' : c.conjunction
  return (
    <section className="rsvp bcover" data-qa="rsvp" aria-label={UI.rsvp[lang]}>
      <div className="mono" ref={mono} aria-hidden="true">
        <span className="mi">{initial(c.groom, lang)}</span>
        <span className="mrow">
          <span className="sang">{conj}</span>
          <span className="mi">{initial(c.bride, lang)}</span>
        </span>
      </div>
      <p className="sr">{c.coupleLine}</p>
      <p className="s15 slate bc-date">
        {c.dateBigLine}, {c.cityShort}
      </p>
      <div className="bc-body">
        <p className="lead">{c.closingInvitation}</p>
        <a className="fill press" href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(c.whatsappGreeting)}`} target="_blank" rel="noopener" onClick={tapBuzz}>
          {UI.rsvp[lang]}
        </a>
        <button type="button" className="pill share press" onClick={onShare}>
          {actions(lang).share}
        </button>
      </div>
    </section>
  )
}

/** The events grouped by their day (IST): the programme lists days, each with its ceremonies. */
function days(lang: Lang) {
  const c = COPY[lang]
  const key = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600e3).toISOString().slice(0, 10)
  const out: { key: string; iso: string; events: EventItem[] }[] = []
  for (const ev of c.events) {
    const k = key(ev.startISO)
    const d = out.find((x) => x.key === k)
    if (d) d.events.push(ev)
    else out.push({ key: k, iso: ev.startISO, events: [ev] })
  }
  return out
}

/** The all-ceremonies recap as a magazine's programme page (stage 2, replacing the card stack): each day opens with
 *  its date set big, then its ceremonies in a calm column (time, name, what it is, where), each with a map and a
 *  calendar button. The wedding day is set on the ink of the Lagna night, the page's one focal point. */
export function Recap({ lang, onGo }: { lang: Lang; onGo: (id: string) => void }) {
  const a = actions(lang)
  return (
    <section className="prog" data-qa="recap" aria-labelledby="h-recap">
      <h2 className="dm" id="h-recap" tabIndex={-1}>
        {a.recap}
      </h2>
      <ol className="prog-days">
        {days(lang).map((d) => {
          const lagna = d.events.some((e) => e.id === 'lagna')
          return (
            <li key={d.key} className={`prog-day ${lagna ? 'on-ink' : ''}`} data-paper={lagna ? 'ink' : undefined}>
              <p className="prog-date">
                <span className="d">{formatDigits(dayOf(d.iso), lang)}</span>{' '}
                <span className="m">{monthOf(d.iso, lang)}</span>{' '}
                <span className="w slate">{weekdayOf(d.iso, lang)}</span>
              </p>
              <ol className="prog-evs">
                {d.events.map((ev) => {
                  const desc = ev.id === 'lagna' ? `${dropBrackets(ev.subtitle)}. ${COPY[lang].hastmelapNote.replace(' · ', ' ')}` : dropBrackets(ev.subtitle)
                  return (
                    <li key={ev.id} className="prog-ev">
                      <p className="s15 slate t">{ev.timeLabel}</p>
                      <h3 className="prog-h">
                        <button type="button" className="prog-title press" onClick={() => onGo(ev.id)} aria-label={recapGo(ev.title, lang)}>
                          {ev.title}
                        </button>
                      </h3>
                      <p className="b17 w5 slate sub">{dropBrackets(ev.subtitle)}</p>
                      <p className="b17 w6 ven">
                        {splitDash(ev.venueName).map((v) => (
                          <span key={v} style={{ display: 'block' }}>
                            {keep(v)}
                          </span>
                        ))}
                      </p>
                      {ev.subTimings ? (
                        <dl className="prog-times">
                          {ev.subTimings.map((st) => (
                            <div key={st.label}>
                              <dt className="s15 slate">{st.label}</dt>
                              <dd className="w6">{st.time}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                      <div className="acts">
                        <Pill href={ev.mapUrl} solid>
                          {UI.map[lang]}
                        </Pill>
                        <Pill
                          solid
                          onClick={() => {
                            buildIcsDownload(ev.title, ev.startISO, ev.endISO, `${ev.venueName}, ${ev.address}`, desc)
                            notify(UI.calendarSaved[lang])
                          }}
                        >
                          {a.calendar}
                        </Pill>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** The colophon at the foot of the back cover: back to top and the welcome again on one row, then the credit. */
export function Footer({ lang, onTop, onReplay }: { lang: Lang; onTop: () => void; onReplay: () => void }) {
  const a = actions(lang)
  return (
    <footer className="foot">
      <div className="foot-row">
        <button type="button" className="lnk press" onClick={onTop}>
          {a.top}
        </button>
        <button type="button" className="lnk press" onClick={onReplay}>
          {UI.replay[lang]}
        </button>
      </div>
      <p className="s15 slate credit">{UI.credit[lang]}</p>
    </footer>
  )
}
