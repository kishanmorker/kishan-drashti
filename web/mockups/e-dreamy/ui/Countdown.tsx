// The countdown to the hastmelap: four digit groups with their units, odometer strips of the ten native digits per
// place (translateY), updated at 1 Hz on a timeout aligned to the second, ONLY while its beat is near the screen.
// Screen readers get one static sentence, updated once a minute (not a per-second live region).
import { useEffect, useMemo, useState } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, formatDigits, HASTMELAP_ISO } from '@/data/invitationData'
import { NEW } from '../copy'
import { useLive } from './live'

const TARGET = new Date(HASTMELAP_ISO).getTime()

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

function Odo({ value, width, lang }: { value: number; width: number; lang: LangCode }) {
  const str = String(value).padStart(width, '0')
  const glyphs = useMemo(() => Array.from({ length: 10 }, (_, i) => formatDigits(i, lang)), [lang])
  return (
    <span className="odo t-digits" aria-hidden="true">
      {str.split('').map((ch, i) => {
        const d = Number(ch)
        return (
          <span key={i} className="odo-digit">
            <span className="odo-strip" style={{ transform: `translateY(${-d * 1.12}em)` }}>
              {glyphs.map((gl, k) => (
                <span key={k}>{gl}</span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

/** `active` given: Pages mode (always on). Omitted: the story, where the clock says whether its beat is near the
 *  screen (read here, so the tick and its on/off never re-render the story). */
export function Countdown({ lang, active: forced }: { lang: LangCode; active?: boolean }) {
  const live = useLive('countdownOn')
  const active = forced ?? live
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    let t = 0
    const tick = () => {
      setNow(Date.now())
      t = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5)
    }
    tick()
    return () => clearTimeout(t)
  }, [active])
  const c = COPY[lang]
  const n = NEW[lang]
  const left = TARGET - now
  const day0 = new Date(TARGET)
  const today = new Date(now)
  const sameDay = day0.getFullYear() === today.getFullYear() && day0.getMonth() === today.getMonth() && day0.getDate() === today.getDate()
  if (left <= 0 || sameDay) {
    return <p className="t-body t-fact">{left <= 0 && !sameDay ? c.afterMessage : c.dayOfMessage}</p>
  }
  const p = parts(left)
  const units = c.countdownUnits
  const minute = Math.floor(now / 60000)
  return (
    <div>
      <div className="count" aria-hidden="true">
        {(
          [
            [p.d, Math.max(2, String(p.d).length), units.days],
            [p.h, 2, units.hours],
            [p.m, 2, units.mins],
            [p.s, 2, units.secs],
          ] as const
        ).map(([v, w, u], i) => (
          <div key={i} className="count-cell">
            <Odo value={v} width={w} lang={lang} />
            <span className="t-small ink-2">{u}</span>
          </div>
        ))}
      </div>
      <p className="sr-only" data-minute={minute}>
        {n.countdownSummary(formatDigits(p.d, lang))}
      </p>
    </div>
  )
}
