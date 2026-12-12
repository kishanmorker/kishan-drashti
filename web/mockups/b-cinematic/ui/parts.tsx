// Content blocks shared by the film's fixed frames and the stills: the same words, order and actions in both.
// Every line that wipes on is a `.ln` with its stagger index in --i. All text comes from COPY / INTRO / UI.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { buildIcsDownload, COPY, formatDigits, HASTMELAP_ISO, WHATSAPP_NUMBER, type EventItem } from '@/data/invitationData'
import { INTRO } from '../../_shared/intro'
import { dropBrackets, eventDay, splitPada, tick, UI, undot, words } from '../copy'

export type Who = 'groom' | 'bride'
export const css = (o: Record<string, string | number>) => o as CSSProperties

/** One super line (wipes on left to right with the frame). */
export function Ln({
  i = 0,
  as: Tag = 'p',
  className = '',
  children,
  ...rest
}: {
  i?: number
  as?: 'p' | 'span' | 'div' | 'li'
  className?: string
  children: ReactNode
  'aria-hidden'?: 'true'
  id?: string
}) {
  return (
    <Tag className={`ln ${className}`} style={css({ '--i': i })} {...rest}>
      {children}
    </Tag>
  )
}

// ---- icons (UI glyphs only) -----------------------------------------------------------------------------------------
export const Chevron = ({ dir = 'down' }: { dir?: 'down' | 'left' | 'right' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {dir === 'down' ? <path d="M6 9l6 6 6-6" /> : dir === 'left' ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
  </svg>
)

export const Speaker = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none" />
    {on ? (
      <>
        <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
        <path d="M18.2 6.5a7.8 7.8 0 0 1 0 11" />
      </>
    ) : (
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    )}
  </svg>
)

/** The toran: a 4px zig-zag of 8px teeth hanging from an edge (the doorway line on the welcome, the progress rail). */
export function Toran({ id, className = '' }: { id: string; className?: string }) {
  return (
    <svg className={`toran ${className}`} aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={id} width="8" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0H8L4 4Z" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="4" fill={`url(#${id})`} />
    </svg>
  )
}

/** The chaubundi: four brass dots in a diamond, the page's only ornament glyph. */
export const Chaubundi = ({ className = '' }: { className?: string }) => <span className={`chau ${className}`} aria-hidden="true" />

const SWATCH: Partial<Record<EventItem['id'], string[]>> = { pithi: ['#F4B73A', '#F28C28'], sangeet: ['#E0559F', '#D9D4F0'] }

export const fd = (v: string | number, lang: LangCode) => formatDigits(v, lang)

/** A visible confirmation: the page's toast strip shows it (Film and Stills each mount one Toast). */
export function say(msg: string) {
  window.dispatchEvent(new CustomEvent('b-toast', { detail: msg }))
}

// ---- Mangalacharan ------------------------------------------------------------------------------------------------
export function ShlokaPadas({ lang, lit = false }: { lang: LangCode; lit?: boolean }) {
  const c = COPY[lang]
  const padas = [...splitPada(c.shlokaLine1, lang), ...splitPada(c.shlokaLine2, lang)]
  const all = padas.map((p) => words(p, lang))
  const n = all.reduce((s, w) => s + w.length, 0)
  let i = 0
  return (
    <div className="padas" lang="sa" style={css({ '--n': n, ...(lit ? { '--p': 1 } : {}) })}>
      {all.map((ws, k) => (
        <span className="pada" key={k}>
          {ws.map((w, j) => (
            <span className="wd" key={j} style={css({ '--i': i++ })}>
              {w}
            </span>
          ))}
        </span>
      ))}
    </div>
  )
}

// ---- character cards ----------------------------------------------------------------------------------------------
export function CardColumnA({ who, lang, still = false }: { who: Who; lang: LangCode; still?: boolean }) {
  const c = COPY[lang]
  const p = INTRO[lang][who]
  const fam =
    who === 'groom'
      ? { label: c.groomParentsLabel, parents: c.groomParents, grand: c.groomGrandparents, place: c.groomPlace }
      : { label: c.brideParentsLabel, parents: c.brideParents, grand: c.brideGrandparents, place: c.bridePlace }
  return (
    <div className={`col col-${who}`} data-block={still ? undefined : ''}>
      <h3 className="sr">
        {p.prefix} {p.name}
      </h3>
      <Ln i={0} className="prof t-l w6 c-p">
        {p.profession}
      </Ln>
      <Ln i={1} className="logline t-m">
        {p.logline}
      </Ln>
      <div className="fam t-s">
        <Ln i={2} className="c-p">
          {fam.label}
        </Ln>
        <Ln i={3}>{fam.parents}</Ln>
        <Ln i={4} className="c-d">
          {undot(fam.grand)}
        </Ln>
        <Ln i={5} className="c-d">
          {undot(fam.place)}
        </Ln>
      </div>
    </div>
  )
}

export function CardColumnB({ who, lang }: { who: Who; lang: LangCode }) {
  const intro = INTRO[lang]
  const p = intro[who]
  return (
    <div className={`col col-${who} col-b`}>
      <Ln i={0} className="t-s c-p">
        {intro.labels.hobbies}
      </Ln>
      <ul className="hob">
        {p.hobbies.map((h, i) => (
          <Ln as="li" i={i + 1} key={h} className="hob-li">
            {h}
          </Ln>
        ))}
      </ul>
    </div>
  )
}

/** Traits as the card's closing subtitles: every trait at rest, in two balanced columns at the foot of the frame (in
 *  data order, down the first column, then the second). In stills they are one list. */
export function Traits({ who, lang, list = false }: { who: Who; lang: LangCode; list?: boolean }) {
  const intro = INTRO[lang]
  const traits = intro[who].traits
  if (list)
    return (
      <div className="subs">
        <p className="t-s c-p">{intro.labels.traits}</p>
        <ul className="t-l w5">
          {traits.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    )
  const half = Math.ceil(traits.length / 2)
  const cols = [traits.slice(0, half), traits.slice(half)]
  return (
    <div className="subs" data-block="">
      <Ln i={0} className="t-s c-p subs-h">
        {intro.labels.traits}
      </Ln>
      <div className="subs-cols">
        {cols.map((c, k) => (
          <ul key={k}>
            {c.map((t, j) => (
              <Ln as="li" i={1 + k + j * 2} key={t} className="sub-li">
                {t}
              </Ln>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}

// ---- the date and the countdown -----------------------------------------------------------------------------------
const NOW_OFFSET = (() => {
  try {
    const q = new URLSearchParams(location.search).get('now')
    const t = q ? Date.parse(q) : NaN
    return Number.isNaN(t) ? 0 : t - Date.now()
  } catch {
    return 0
  }
})()
const START = Date.parse(HASTMELAP_ISO)
const DAY0 = Date.parse('2027-02-12T00:00:00+05:30')
const DAY1 = DAY0 + 86_400_000

function Digit({ v, glyphs }: { v: number; glyphs: string[] }) {
  return (
    <span className="dg">
      <span className="strip" style={css({ '--d': v })}>
        {glyphs.map((g, i) => (
          <span key={i}>{g}</span>
        ))}
      </span>
    </span>
  )
}

/** Live while its frame is on screen (one DOM update a second, rolling digit strips); still otherwise. */
export function Countdown({ lang, live = true }: { lang: LangCode; live?: boolean }) {
  const c = COPY[lang]
  const ui = UI[lang]
  const ref = useRef<HTMLDivElement>(null)
  const [now, setNow] = useState(() => Date.now() + NOW_OFFSET)
  const [vis, setVis] = useState(false)
  useEffect(() => {
    if (!live) return
    const frame = ref.current?.closest<HTMLElement>('[data-frame]')
    if (!frame) return
    const read = () => setVis(frame.dataset.on === '1')
    read()
    const mo = new MutationObserver(read)
    mo.observe(frame, { attributes: true, attributeFilter: ['data-on'] })
    return () => mo.disconnect()
  }, [live])
  // days, hours and minutes only (no ticking seconds): one quiet roll a minute while the frame is on screen
  useEffect(() => {
    if (!vis) return
    let iv = 0
    setNow(Date.now() + NOW_OFFSET)
    const to = window.setTimeout(() => {
      setNow(Date.now() + NOW_OFFSET)
      iv = window.setInterval(() => setNow(Date.now() + NOW_OFFSET), 60_000)
    }, 60_000 - ((Date.now() + NOW_OFFSET) % 60_000) + 50)
    return () => {
      clearTimeout(to)
      clearInterval(iv)
    }
  }, [vis])
  if (now >= DAY1) return <p className="cd-msg t-m ln">{c.afterMessage}</p>
  if (now >= DAY0) return <p className="cd-msg t-m ln">{c.dayOfMessage}</p>
  const ms = Math.max(0, START - now)
  const d = Math.floor(ms / 86_400_000)
  const h = Math.floor(ms / 3_600_000) % 24
  const m = Math.floor(ms / 60_000) % 60
  const glyphs = formatDigits('0123456789', lang).split('')
  const cols: [number, string][] = [
    [d, ui.units.days],
    [h, ui.units.hours],
    [m, ui.units.mins],
  ]
  return (
    <div ref={ref} className="countdown ln" role="timer" aria-live="off" aria-label={ui.countdownAria} style={css({ '--i': 4 })}>
      <p className="sr">{fd(ui.countdownSummary(d, h, m), lang)}</p>
      {cols.map(([v, unit], k) => {
        const str = String(v).padStart(2, '0')
        return (
          <div className="cd-col" key={k} aria-hidden="true">
            <span className="cd-num">
              {str.split('').map((ch, j) => (
                <Digit key={str.length - j} v={Number(ch)} glyphs={glyphs} />
              ))}
            </span>
            <span className="t-s c-p">{unit}</span>
          </div>
        )
      })}
    </div>
  )
}

export function DateBilling({ lang, live = true }: { lang: LangCode; live?: boolean }) {
  const c = COPY[lang]
  const ui = UI[lang]
  return (
    <div className="billing bill-date" data-block="">
      <h2 className="t-m c-p ln" style={css({ '--i': 0 })} id="h-date" tabIndex={-1}>
        {ui.dateHeading}
      </h2>
      <Ln i={1} className="t-l w6">
        {c.dateBigLine}
      </Ln>
      <Ln i={2} className="t-s c-d">
        {undot(c.dateTithiFull)}
      </Ln>
      <Ln i={3} className="t-m">
        {undot(c.hastmelapNote)}
      </Ln>
      <Countdown lang={lang} live={live} />
    </div>
  )
}

// ---- ceremonies ---------------------------------------------------------------------------------------------------
export function calendarFor(ev: EventItem, title: string, lang: LangCode) {
  tick()
  buildIcsDownload(title, ev.startISO, ev.endISO, `${ev.venueName}, ${ev.address}`, dropBrackets(ev.subtitle))
  say(UI[lang].calendarDone)
}

/** The day numeral of an event (poster voice) with its weekday and month: the anchor of every billing block. */
function DayMark({ ev, lang, i }: { ev: EventItem; lang: LangCode; i: number }) {
  const d = eventDay(ev.startISO, lang)
  return (
    <div className="when ln" style={css({ '--i': i })}>
      <span className="day-num" aria-hidden="true">
        {d.day}
      </span>
      <span className="day-wm" aria-hidden="true">
        <span className="t-m c-p">{d.weekday}</span>
        <span className="t-s c-d">
          {d.month} {d.year}
        </span>
      </span>
      <span className="sr">{ev.dateLabel}</span>
    </div>
  )
}

export function CeremonyBilling({ ev, lang }: { ev: EventItem; lang: LangCode }) {
  const ui = UI[lang]
  const title = ui.eventTitles[ev.id]
  const sw = SWATCH[ev.id]
  return (
    <div className="billing bill-cer" data-block="">
      <h2 className="sr" id={`h-${ev.id}`} tabIndex={-1}>
        {title}
      </h2>
      <Ln i={0} className="sub t-m c-p">
        {dropBrackets(ev.subtitle)}
      </Ln>
      <DayMark ev={ev} lang={lang} i={1} />
      <Ln i={2} className="t-l w6 time">
        {ev.timeLabel}
      </Ln>
      <Ln i={3} className="venue t-m">
        {ev.venueName}
      </Ln>
      <Ln i={4} className="t-s c-d">
        {ev.address}
      </Ln>
      <Ln i={5} className="dress t-s">
        {sw && (
          <span className="swatches" aria-hidden="true">
            {sw.map((col) => (
              <span className="swatch" key={col} style={{ background: col }} />
            ))}
          </span>
        )}
        <span>
          {ev.dressCodeLabel}: {ev.dressCode}
        </span>
      </Ln>
      <div className="acts ln" style={css({ '--i': 6 })}>
        <a className="btn act" href={ev.mapUrl} target="_blank" rel="noopener noreferrer" onClick={tick}>
          <Pin />
          {ui.openMap}
        </a>
        <button type="button" className="btn act" onClick={() => calendarFor(ev, title, lang)}>
          <Cal />
          {ui.addToCalendar}
        </button>
      </div>
    </div>
  )
}

/** UI glyphs for the two event actions (a map pin and a calendar page: interface icons, not illustrations). */
const Pin = () => (
  <svg className="b-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.3" />
  </svg>
)
const Cal = () => (
  <svg className="b-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </svg>
)

export function Programme({ lang }: { lang: LangCode }) {
  const lagna = COPY[lang].events.find((e) => e.id === 'lagna')!
  const ui = UI[lang]
  return (
    <div className="programme" data-block="" data-lamps="">
      <h3 className="sr">{ui.programme}</h3>
      <ol>
        {(lagna.subTimings ?? []).map((r, i) => (
          <Ln as="li" i={i} key={r.label} className={`prog-row t-m ${i === 1 ? 'main' : ''}`}>
            <span className="lamp" aria-hidden="true" style={css({ '--i': i })} />
            <span className="tm">{r.time}</span>
            <span className="lb">{r.label}</span>
          </Ln>
        ))}
      </ol>
    </div>
  )
}

// ---- closing ------------------------------------------------------------------------------------------------------
export function share(lang: LangCode) {
  const c = COPY[lang]
  const ui = UI[lang]
  tick()
  const url = location.href.split('#')[0]
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> }
  if (nav.share) {
    nav.share({ title: c.shareTitle, text: c.shareText, url }).then(
      () => say(ui.sharedDone),
      (e: unknown) => {
        if ((e as { name?: string })?.name !== 'AbortError') copy()
      },
    )
    return
  }
  copy()
  function copy() {
    if (!navigator.clipboard?.writeText) return say(ui.shareFail)
    navigator.clipboard.writeText(url).then(
      () => say(ui.shared),
      () => say(ui.shareFail),
    )
  }
}

export const rsvpUrl = (lang: LangCode) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(COPY[lang].whatsappGreeting)}`

/** The reply is a small celebration: brass embers rise off the button (each 420-640 ms, all gone by 720 ms). They live
 *  in a fixed layer of their own (the billing's wipe clips its block) and are removed when done: nothing stays. */
function emberBurst(el: HTMLElement, tapX: number | null) {
  const r = el.getBoundingClientRect()
  const host = document.createElement('div')
  host.className = 'burst'
  host.setAttribute('aria-hidden', 'true')
  host.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`
  const n = 26
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i')
    // half rise from where the finger was (higher, hotter), half from along the button's top edge
    const near = tapX !== null && i % 2 === 0
    const x = near ? Math.min(r.width - 8, Math.max(8, tapX - r.left + (Math.random() - 0.5) * 80)) : 10 + Math.random() * (r.width - 20)
    const rise = 44 + Math.random() * (near ? 120 : 80)
    const s = near ? 0.8 + Math.random() * 0.8 : 0.55 + Math.random() * 0.6
    e.style.cssText =
      `--x:${x.toFixed(1)}px;--dx:${((Math.random() - 0.5) * 56).toFixed(1)}px;--dy:${(-rise).toFixed(1)}px;` +
      `--s:${s.toFixed(2)};--d:${Math.round(420 + Math.random() * 220)}ms;--w:${Math.round(Math.random() * 60)}ms`
    host.appendChild(e)
  }
  document.body.appendChild(host)
  window.setTimeout(() => host.remove(), 720)
}

/** WhatsApp reply: a burst of brass embers rises off the button, then (320 ms) WhatsApp opens in a new tab and the
 *  invitation stays. Reduced motion: no embers, WhatsApp opens at once. (The old brass ring on press was removed in the
 *  wow pass: the embers are the celebration, two effects on one tap were busy.) */
export function RsvpButton({ lang, reduced, className = '' }: { lang: LangCode; reduced: boolean; className?: string }) {
  const ui = UI[lang]
  const rsvp = useRef<HTMLAnchorElement>(null)
  return (
    <a
      ref={rsvp}
      className={`btn-rsvp act ${className}`}
      href={rsvpUrl(lang)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        tick()
        if (reduced) return
        e.preventDefault()
        const el = rsvp.current
        if (el) emberBurst(el, e.detail > 0 ? e.clientX : null)
        const href = rsvpUrl(lang)
        // (window.open with 'noopener' always returns null, which used to send this tab to WhatsApp as well:
        // open without it, then cut the opener; only a blocked popup falls back to this tab)
        setTimeout(() => {
          const w = window.open(href, '_blank')
          if (w) w.opener = null
          else location.href = href
        }, 320)
      }}
    >
      {ui.rsvp}
    </a>
  )
}
const ShareIc = () => (
  <svg className="b-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5.5" />
  </svg>
)

export function ClosingBilling({ lang, reduced }: { lang: LangCode; reduced: boolean }) {
  const c = COPY[lang]
  const ui = UI[lang]
  return (
    <div className="billing closing-b" data-block="">
      <h2 className="sr" id="h-closing" tabIndex={-1}>
        {ui.closingHeading}
      </h2>
      <Ln i={0} className="bless t-l w5">
        {c.closingBlessing}
      </Ln>
      <Ln i={1} className="t-m c-d">
        {c.closingInvitation}
      </Ln>
      <div className="rsvp-wrap ln ln-wide" style={css({ '--i': 2 })}>
        <RsvpButton lang={lang} reduced={reduced} />
      </div>
    </div>
  )
}

// ---- flow sections ------------------------------------------------------------------------------------------------
/** The recap as a programme by day: a day numeral in the poster voice, then that day's ceremonies with their actions. */
export function Recap({ lang }: { lang: LangCode }) {
  const c = COPY[lang]
  const ui = UI[lang]
  const days: { key: string; evs: EventItem[] }[] = []
  for (const ev of c.events) {
    const key = ev.startISO.slice(0, 10)
    const d = days.find((x) => x.key === key)
    if (d) d.evs.push(ev)
    else days.push({ key, evs: [ev] })
  }
  return (
    <section className="flow recap" data-beat="recap" data-flow="" aria-labelledby="h-recap">
      <h2 className="poster-voice" id="h-recap" tabIndex={-1}>
        {ui.eventsHeading}
      </h2>
      <ol className="rc-days">
        {days.map((day) => {
          const d = eventDay(day.evs[0].startISO, lang)
          return (
            <li className="rc-day" key={day.key}>
              <div className="rc-date" aria-hidden="true">
                <span className="rc-num">{d.day}</span>
                <span className="t-s c-p">{d.month}</span>
                <span className="t-s c-d">{d.weekday}</span>
              </div>
              <ol className="rc-evs">
                {day.evs.map((ev) => (
                  <li className="rc-ev" key={ev.id}>
                    <h3 className="t-l w6">{ui.eventTitles[ev.id]}</h3>
                    <p className="sr">{ev.dateLabel}</p>
                    <p className="t-s c-p">{ev.timeLabel}</p>
                    <p className="t-s c-d">{ev.venueName}</p>
                    <div className="acts">
                      <a className="btn" href={ev.mapUrl} target="_blank" rel="noopener noreferrer" onClick={tick}>
                        <Pin />
                        {ui.openMap}
                      </a>
                      <button type="button" className="btn" onClick={() => calendarFor(ev, ui.eventTitles[ev.id], lang)}>
                        <Cal />
                        {ui.addToCalendar}
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** End credits: the host families roll at the guest's own speed, the role as the small line, the names large. */
export function Credits({ lang }: { lang: LangCode }) {
  const c = COPY[lang]
  const ui = UI[lang]
  const blocks: [string, string[]][] = [
    [ui.nimantrakTitle, c.nimantrak],
    [ui.darshanTitle, c.darshanabhilashi],
    [ui.mosalTitle, c.mosal],
  ]
  return (
    <section className="flow credits" data-beat="credits" data-flow="" aria-labelledby="h-credits">
      <h2 className="poster-voice" id="h-credits" tabIndex={-1}>
        {ui.familyHeading}
      </h2>
      {blocks.map(([role, names]) => (
        <div className="cr-block" key={role}>
          <h3 className="t-s c-p">{role}</h3>
          <ul className="cr-names" aria-label={role}>
            {names.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      ))}
      <Chaubundi className="cr-end" />
    </section>
  )
}

/** The post-credits scene: the kids' tahuko, under the light come back up on the couple. */
export function PostCredits({ lang, frame = false }: { lang: LangCode; frame?: boolean }) {
  const c = COPY[lang]
  const ui = UI[lang]
  return (
    <div className="kids-in" data-block={frame ? '' : undefined}>
      <Ln i={0} as="div" className="t-s c-p">
        <h2 className="kids-h">{ui.tahukoTitle}</h2>
      </Ln>
      <Ln i={1} className="msg t-36">
        {c.tahukoMessage}
      </Ln>
      <Ln i={2} className="names t-m c-d">
        {c.tahukoNames}
      </Ln>
    </div>
  )
}

/** The final card: their names once more, the closing line and the date, then the reply, share and watch again. */
export function FinalCard({ lang, onReplay, reduced, frame = false }: { lang: LangCode; onReplay: () => void; reduced: boolean; frame?: boolean }) {
  const c = COPY[lang]
  const ui = UI[lang]
  return (
    <div className="final-in" data-block={frame ? '' : undefined}>
      <Ln i={0} className="final-names poster-voice" aria-hidden="true">
        {c.groom} <span className="c-p">{c.conjunction}</span> {c.bride}
      </Ln>
      <Ln i={1} as="div" className="final-line t-m">
        <h2 className="final-h" id="h-final" tabIndex={-1}>
          {ui.finalLine}
        </h2>
      </Ln>
      <Ln i={2} className="t-s c-d">
        {c.dateBigLine}, {c.cityShort}
      </Ln>
      <div className="final-acts ln ln-wide" style={css({ '--i': 3 })}>
        <RsvpButton lang={lang} reduced={reduced} />
        <button type="button" className="btn act" onClick={() => share(lang)}>
          <ShareIc />
          {ui.share}
        </button>
      </div>
      <div className="end-acts ln" style={css({ '--i': 4 })}>
        <button type="button" className="btn btn-quiet act" onClick={onReplay}>
          {ui.replay}
        </button>
        <p className="t-s c-d">{ui.aiCredit}</p>
      </div>
    </div>
  )
}

/** The stills' end: the post-credits scene and the final card as two still frames, each carrying the lit couple. */
export function End({ lang, onReplay, reduced, still }: { lang: LangCode; onReplay: () => void; reduced: boolean; still: string }) {
  // the couple sits high in each block (the post-credits one starts right under the credits), the words on the floor
  const bg = (fog: string, top: string): CSSProperties => ({
    backgroundImage: `${fog}, url("${still}"), linear-gradient(180deg, #1e1a46, #262252 40%, #3a2a55 60%, #120f2c 72%)`,
    backgroundSize: `100% 100%, auto 64svh, 100% 100%`,
    backgroundPosition: `0 0, center ${top}, 0 0`,
  })
  return (
    <footer className="flow end" data-beat="end" data-flow="">
      <div className="kids" style={bg('linear-gradient(180deg, rgba(18, 15, 44, 0) 42%, rgba(18, 15, 44, 0.9) 62%, #120f2c 70%)', '1svh')}>
        <PostCredits lang={lang} />
      </div>
      <div className="final" style={bg('linear-gradient(180deg, #120f2c 0, rgba(18, 15, 44, 0) 8%, rgba(18, 15, 44, 0) 34%, rgba(18, 15, 44, 0.92) 50%, #120f2c 58%)', '10svh')}>
        <FinalCard lang={lang} onReplay={onReplay} reduced={reduced} />
      </div>
    </footer>
  )
}
