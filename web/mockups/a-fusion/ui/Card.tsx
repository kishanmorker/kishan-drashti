// The inside of the card (kumkum field, haldi ink, panetar body): the cover, the Mangalacharan, the couple and
// their families, and the shubh din with its countdown. The couple stands below every reading block (CLOSE).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, HASTMELAP_ISO, formatDigits } from '@/data/invitationData'
import { NEW, blessingOf, dots } from '../copy'
import { clock, type Kf } from '../clock'
import { CHAPTERS, IDX, type ChId } from '../story'
import { fitSize } from '../type/fit'
import { wordList } from '../type/segment'
import { coverGeo, dabSideTop } from './geometry'
import { qs, useReader, useTrack } from './hooks'
import { Away, Rise } from './Rise'
import { Slot } from './Ceremony'
import { SLOTS } from '../slots'

function Snaps({ id }: { id: (typeof CHAPTERS)[number]['id'] }) {
  return (
    <>
      {CHAPTERS[IDX[id]].rests.map((r) => (
        <div key={r} className="snap" style={{ top: `${r}svh` }} aria-hidden="true" />
      ))}
    </>
  )
}

/* ---------------------------------------------------------------- cover: the welcome printed in reverse */

export function Cover({ lang, vw, svh, fontsIn, guest }: { lang: LangCode; vw: number; svh: number; fontsIn: number; guest: string | null }) {
  const c = COPY[lang]
  const geo = useMemo(() => coverGeo(vw, svh, lang, fontsIn), [vw, svh, lang, fontsIn])
  const line1 = useTrack<HTMLSpanElement>('cover', [
    { at: 10, y: 0, w: 780, d: 118, o: 1 },
    { at: 30, y: -38, w: 380, d: 112, o: 1, e: 'camera' },
    { at: 35, y: -48, w: 300, d: 110, o: 0, e: 'out' },
  ])
  const line2 = useTrack<HTMLSpanElement>('cover', [
    { at: 35, y: 0, w: 780, d: 118, o: 1 },
    { at: 55, y: -38, w: 380, d: 112, o: 1, e: 'camera' },
    { at: 60, y: -48, w: 300, d: 110, o: 0, e: 'out' },
  ])
  const top = useTrack<HTMLDivElement>('cover', [
    { at: 10, o: 1, y: 0 },
    { at: 35, o: 0, y: -48, e: 'camera' },
  ])
  const date = useTrack<HTMLParagraphElement>('cover', [
    { at: 30, o: 1, y: 0 },
    { at: 52, o: 0, y: -40, e: 'camera' },
  ])
  const hint = useTrack<HTMLParagraphElement>('cover', [
    { at: 0, o: 1 },
    { at: 3, o: 0 },
  ])
  // the dabs leave at 1.6x scroll speed and are gone before they could cross the couple
  const dabs = useTrack<HTMLDivElement>('cover', (L): Kf[] => [
    { at: 10, y: 0, o: 1 },
    { at: 22, y: -1.6 * 12 * L.svh, o: 1 },
    { at: 34, y: -1.6 * 24 * L.svh, o: 0 },
  ], { hide: true })
  return (
    <section ref={(el) => clock.section('cover', el)} className="ch w-card" style={{ height: `${CHAPTERS[0].len}svh` }} aria-labelledby="h-cover" data-ch="cover">
      <Snaps id="cover" />
      <p className="sr-only">{c.coupleLine}</p>
      <div className="layer z-edge cover" aria-hidden="true">
        <div ref={dabs} style={{ position: 'absolute', inset: 0 }}>
          <div className="dab dab-tl" />
          <div className="dab dab-side" style={{ top: dabSideTop(geo) }} />
        </div>
      </div>
      <div className="layer z-title cover">
        <div ref={top} style={{ position: 'absolute', inset: 0 }}>
          <p className="lk-blessing">{blessingOf(lang)}</p>
          {guest && (
            <p className="lk-guest" style={{ color: 'var(--panetar)' }}>
              {c.guestPrefix} {guest},
            </p>
          )}
        </div>
        <h1 id="h-cover" tabIndex={-1} className="lk-names" aria-label={c.coupleLine}>
          <span ref={line1} className="lk-name v-display" aria-hidden="true" data-ink={c.groom} style={{ top: geo.groomTop, right: vw - geo.colR, fontSize: geo.size }}>
            {c.groom}
          </span>
          <span ref={line2} className="lk-name v-display" aria-hidden="true" data-ink={c.bride} style={{ top: geo.brideTop, left: geo.colL, fontSize: geo.size }}>
            {c.bride}
          </span>
        </h1>
      </div>
      <div className="layer z-edge cover">
        <p ref={date} className="lk-date" style={{ top: geo.dateTop, color: 'var(--panetar)' }}>
          {c.dayNum} {c.monthYear}, {c.cityShort}
        </p>
        <p ref={hint} className="cover-hint" style={{ top: geo.dateTop + 34 }}>
          {c.scrollHint}
        </p>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- Mangalacharan */

function padas(line: string, lang: LangCode): [string, string] {
  const ws = wordList(line, lang)
  if (ws.length < 2) return [line, '']
  let best = 1
  let diff = Infinity
  for (let k = 1; k < ws.length; k++) {
    const a = ws.slice(0, k).join(' ').length
    const b = ws.slice(k).join(' ').length
    if (Math.abs(a - b) < diff) {
      diff = Math.abs(a - b)
      best = k
    }
  }
  return [ws.slice(0, best).join(' '), ws.slice(best).join(' ')]
}

export function Mangal({ lang }: { lang: LangCode }) {
  const c = COPY[lang]
  const reader = useReader('mangal')
  const lines = [...padas(c.shlokaLine1, lang), ...padas(c.shlokaLine2, lang)]
  // the groom's intro shutter opens over this frame (its layer is above the stage): the text stays until it is
  // covered, then parks under the frame
  const out = 86
  return (
    <section ref={(el) => clock.section('mangal', el)} className="ch w-card" style={{ height: `${CHAPTERS[1].len}svh` }} aria-labelledby="h-mangal" data-ch="mangal">
      <Snaps id="mangal" />
      <div className="layer z-read">
        <div ref={reader} className="read center" style={{ top: 'calc(9.5svh + var(--safe-t))', color: 'var(--panetar)' }}>
          <Rise ch="mangal" at={0} out={out + 12} className="mangal-mark">
            <MangalMark />
          </Rise>
          <h2 id="h-mangal" tabIndex={-1} className="v-body" style={{ fontWeight: 620 }}>
            <Rise ch="mangal" at={2} out={out + 10} dist={34}>
              {blessingOf(lang)}
            </Rise>
          </h2>
          <p className="v-head mangal-shloka" lang={lang === 'en' ? 'sa-Latn' : lang === 'hi' ? 'sa' : 'gu'}>
            {lines.map((l, i) => (
              <Rise key={i} ch="mangal" at={8 + i * 4} out={out + (3 - i) * 2} dist={44}>
                {l}
              </Rise>
            ))}
          </p>
          <p className="v-body mangal-kuldevi">
            <Rise ch="mangal" at={26} out={out} dist={34}>
              {c.kuldeviFull}
            </Rise>
          </p>
        </div>
      </div>
    </section>
  )
}

/** The Mangalacharan's mark: the owner's Ganesh idol (new style) when the slot is filled, else a small
 *  geometric સાથિયો in haldi ink, as at the top of a printed kankotri. */
export function MangalMark() {
  if (SLOTS['slot.cover.ganesh'] || qs.get('slots') === '1')
    return <Slot id="slot.cover.ganesh" style={{ position: 'relative', display: 'block', margin: '0 auto', width: '15svh', height: '15svh' }} />
  return <Sathiyo />
}

/** સાથિયો: two crossed bars whose arms turn clockwise, with a dot in each quarter (lines and dots only). */
export function Sathiyo({ size = 40 }: { size?: number }) {
  return (
    <svg className="sathiyo" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square">
      <path d="M20 6V34M6 20H34M20 6H31M34 20V31M20 34H9M6 20V9" />
      <g fill="currentColor" stroke="none">
        <circle cx="12.6" cy="12.6" r="2.3" />
        <circle cx="27.4" cy="12.6" r="2.3" />
        <circle cx="27.4" cy="27.4" r="2.3" />
        <circle cx="12.6" cy="27.4" r="2.3" />
      </g>
    </svg>
  )
}

/* ---------------------------------------------------------------- couple and families: two houses */

/** A line that rises out of its mask in the story, or simply stands in the reduced-motion document. */
function Line({ still, ch, at, dist, className = '', children }: { still?: boolean; ch: ChId; at: number; dist?: number; className?: string; children: ReactNode }) {
  if (still)
    return (
      <span className={`mask ${className}`}>
        <span className="rise">{children}</span>
      </span>
    )
  return (
    <Rise ch={ch} at={at} dist={dist} className={className}>
      {children}
    </Rise>
  )
}

/** One house (varpaksh above the groom, kanyapaksh above the bride): the side, the name in the ceremony voice,
 *  then the parents, grandparents and village, each a step quieter. Mirrored: each house hugs its outer margin. */
function House({ which, lang, at, nameSize, still }: { which: 'groom' | 'bride'; lang: LangCode; at: number; nameSize: number; still?: boolean }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const g = which === 'groom'
  const rows: { t: string; cls: string }[] = [
    { t: g ? c.groomPrefix : c.bridePrefix, cls: 'house-prefix' },
    { t: g ? c.groomFull : c.brideFull, cls: 'house-name v-display' },
    { t: g ? c.groomParentsLabel : c.brideParentsLabel, cls: 'house-rel' },
    { t: g ? c.groomParents : c.brideParents, cls: 'house-parents' },
    { t: g ? c.groomGrandparents : c.brideGrandparents, cls: 'house-gp' },
    ...dots(g ? c.groomPlace : c.bridePlace).map((t) => ({ t, cls: 'house-place' })),
  ]
  return (
    <div className={`house house-${which}`} style={{ ['--name' as string]: `${nameSize}px` }}>
      <h3 className="house-side">
        <Line still={still} ch="families" at={at} dist={24}>
          {g ? n.varpaksh : n.kanyapaksh}
        </Line>
      </h3>
      {rows.map((r, i) => (
        <Line key={i} still={still} ch="families" at={at + 2 + i * 2} dist={30} className={r.cls}>
          {r.t}
        </Line>
      ))}
    </div>
  )
}

/** The fine toran that links the two houses: a thread with small hanging leaves and a knot over the couple's
 *  joined hands. Drawn outward from the knot. */
function HouseToran({ still }: { still?: boolean }) {
  const ref = useTrack<HTMLDivElement>('families', [
    { at: 18, ct: 0, cr: 50, cb: 0, cl: 50 },
    { at: 32, ct: 0, cr: 0, cb: 0, cl: 0, e: 'out' },
  ])
  return (
    <div ref={still ? undefined : ref} className="house-toran" aria-hidden="true" style={still ? undefined : { clipPath: 'inset(0 50% 0 50%)' }}>
      <span className="house-thread" />
      <span className="house-leaves">
        {Array.from({ length: 13 }, (_, i) => (
          <span key={i} className={i === 6 ? 'house-knot' : 'house-leaf'} />
        ))}
      </span>
    </div>
  )
}

function useHouseName(lang: LangCode, vw: number, fontsIn: number) {
  const c = COPY[lang]
  const col = Math.min(vw, 480)
  const m = col <= 380 ? 20 : 24
  const houseW = Math.floor((col - 2 * m - 18) / 2)
  return useMemo(() => {
    void fontsIn
    return Math.round(Math.min(fitSize(c.groomFull, houseW * 0.92, 30, 56), fitSize(c.brideFull, houseW * 0.92, 30, 56)))
  }, [c.groomFull, c.brideFull, houseW, fontsIn])
}

/** The two houses as they stand in the reduced-motion document. */
export function HousesStill({ lang, vw, fontsIn }: { lang: LangCode; vw: number; fontsIn: number }) {
  const nameSize = useHouseName(lang, vw, fontsIn)
  return (
    <div className="houses houses-still">
      <HouseToran still />
      <House which="bride" lang={lang} at={0} nameSize={nameSize} still />
      <House which="groom" lang={lang} at={0} nameSize={nameSize} still />
    </div>
  )
}

export function Families({ lang, vw, fontsIn }: { lang: LangCode; vw: number; fontsIn: number }) {
  const c = COPY[lang]
  const houses = useReader('famA')
  const lineReader = useReader('famC')
  const nameSize = useHouseName(lang, vw, fontsIn)
  return (
    <section ref={(el) => clock.section('families', el)} className="ch w-card" style={{ height: `${CHAPTERS[IDX.families].len}svh` }} aria-labelledby="h-families" data-ch="families">
      <Snaps id="families" />
      <h2 id="h-families" tabIndex={-1} className="sr-only">
        {c.coupleHeading}
      </h2>
      <p className="sr-only">{c.coupleLine}</p>
      <div className="layer z-read" style={{ color: 'var(--panetar)' }}>
        <Away ch="families" from={58} to={78} dist={46}>
          <div ref={houses} className="read houses" style={{ top: 'calc(9svh + var(--safe-t))' }}>
            <HouseToran />
            {/* the bride's house stands over the bride (left), the groom's over the groom (right); the groom's
                family prints first, as the host, already under the bride's closing shutter */}
            <House which="bride" lang={lang} at={10} nameSize={nameSize} />
            <House which="groom" lang={lang} at={-6} nameSize={nameSize} />
          </div>
        </Away>
        <Away ch="families" from={104} to={122} dist={40}>
          <div ref={lineReader} className="read center" style={{ top: 'calc(11svh + var(--safe-t))' }}>
            <Rise ch="families" at={72} dist={60} className="v-head fam-closing">
              {c.coupleClosingLine}
            </Rise>
          </div>
        </Away>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- shubh din and the countdown */

/** The day as the hero: the date number set huge beside its weekday, month and year, the tithi and the
 *  hastmelap hour in two columns under a fine rule, and the countdown as four columns. Left-aligned, like the
 *  dated corner of a kankotri. The couple stands small at its foot (the far shot). */
export function ShubhDin({ lang }: { lang: LangCode; vw: number; fontsIn: number }) {
  const reader = useReader('shubh')
  return (
    <section ref={(el) => clock.section('shubhdin', el)} className="ch w-card" style={{ height: `${CHAPTERS[IDX.shubhdin].len}svh` }} aria-labelledby="h-shubh" data-ch="shubhdin">
      <Snaps id="shubhdin" />
      <div className="layer z-read">
        <Away ch="shubhdin" from={82} to={104} dist={56}>
          <div ref={reader} className="read shubh" style={{ top: 'calc(9.5svh + var(--safe-t))', color: 'var(--panetar)' }}>
            <ShubhBody lang={lang} />
          </div>
        </Away>
      </div>
    </section>
  )
}

/** The shubh din's content: the heading, the date lockup, the tithi and hastmelap columns and the countdown. */
export function ShubhBody({ lang, still }: { lang: LangCode; still?: boolean }) {
  const c = COPY[lang]
  const tithi = dots(c.dateTithiFull)
  const hast = dots(c.hastmelapNote)
  const my = c.monthYear.trim()
  const cut = my.lastIndexOf(' ')
  const month = cut > 0 ? my.slice(0, cut) : my
  const year = cut > 0 ? my.slice(cut + 1) : ''
  const rule = useTrack<HTMLDivElement>('shubhdin', [
    { at: 12, ct: 0, cr: 100, cb: 0, cl: 0 },
    { at: 22, ct: 0, cr: 0, cb: 0, cl: 0, e: 'out' },
  ])
  return (
    <>
      <h2 id="h-shubh" tabIndex={-1} className="shubh-h">
        <Line still={still} ch="shubhdin" at={2} dist={30}>
          {c.dateHeading}
        </Line>
      </h2>
      <p className="sr-only">{c.dateBigLine}</p>
      <div className="shubh-lock" aria-hidden="true">
        <Line still={still} ch="shubhdin" at={4} dist={80} className="shubh-day v-display">
          {c.dayNum}
        </Line>
        <span className="shubh-dmy">
          <Line still={still} ch="shubhdin" at={6} dist={30}>
            {c.weekday}
          </Line>
          <Line still={still} ch="shubhdin" at={8} dist={30}>
            {month}
          </Line>
          {year && (
            <Line still={still} ch="shubhdin" at={10} dist={30}>
              {year}
            </Line>
          )}
        </span>
      </div>
      <div ref={still ? undefined : rule} className="shubh-rule" aria-hidden="true" style={still ? undefined : { clipPath: 'inset(0 100% 0 0)' }} />
      <div className="shubh-cols">
        <div>
          {tithi.map((t, i) => (
            <Line key={i} still={still} ch="shubhdin" at={13 + i * 2} dist={30} className="v-small">
              {t}
            </Line>
          ))}
        </div>
        <div className="shubh-hast">
          {hast.map((t, i) => (
            <Line key={i} still={still} ch="shubhdin" at={14 + i * 2} dist={30} className={i === 0 ? 'v-body v-strong' : 'v-small'}>
              {t}
            </Line>
          ))}
        </div>
      </div>
      <Line still={still} ch="shubhdin" at={18} dist={40} className="shubh-count">
        <Countdown lang={lang} reduced={still} />
      </Line>
    </>
  )
}

const TARGET = new Date(HASTMELAP_ISO).getTime()

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 }
}

export function Countdown({ lang, reduced = false }: { lang: LangCode; reduced?: boolean }) {
  const c = COPY[lang]
  const [now, setNow] = useState(() => Date.now())
  const [live, setLive] = useState(() => clock.i === IDX.shubhdin)
  useEffect(() => clock.onChapter((i) => setLive(i === IDX.shubhdin)), [])
  useEffect(() => {
    if (!live && !reduced) return
    let t = 0
    const tick = () => {
      setNow(Date.now())
      const step = reduced ? 60000 : 1000
      t = window.setTimeout(tick, step - (Date.now() % step) + 5)
    }
    tick()
    return () => clearTimeout(t)
  }, [live, reduced])
  const left = TARGET - now
  const dayEnd = TARGET + 6 * 3600 * 1000
  if (left <= 0) return <span className="v-body">{now < dayEnd ? c.dayOfMessage : c.afterMessage}</span>
  const p = parts(left)
  const u = c.countdownUnits
  const units: [number, string, number][] = reduced
    ? [
        [p.d, u.days, 2],
        [p.h, u.hours, 2],
        [p.m, u.mins, 2],
      ]
    : [
        [p.d, u.days, 2],
        [p.h, u.hours, 2],
        [p.m, u.mins, 2],
        [p.s, u.secs, 2],
      ]
  const label = NEW[lang].countdownLabel(formatDigits(p.d, lang), formatDigits(p.h, lang), formatDigits(p.m, lang))
  return (
    <span className="count" role="timer" aria-live="off" aria-label={label}>
      {units.map(([v, name, w], i) => (
        <span className="count-unit" key={i} aria-hidden="true">
          <Digits value={v} width={w} lang={lang} still={reduced} />
          <span className="v-small">{name}</span>
        </span>
      ))}
    </span>
  )
}

function Digits({ value, width, lang, still }: { value: number; width: number; lang: LangCode; still: boolean }) {
  const s = String(value).padStart(width, '0')
  return (
    <span className="v-head v-num count-digits" style={{ fontWeight: 700 }}>
      {s.split('').map((ch, i) => (
        <Roll key={s.length - i} digit={Number(ch)} lang={lang} still={still} />
      ))}
    </span>
  )
}

const GLYPHS = '0123456789'.split('')

function Roll({ digit, lang, still }: { digit: number; lang: LangCode; still: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  if (still) return <span>{formatDigits(digit, lang)}</span>
  return (
    <span className="roll">
      <span ref={ref} className="roll-col" style={{ transform: `translateY(${-digit * 1.3}em)` }}>
        {GLYPHS.map((g) => (
          <span key={g}>{formatDigits(g, lang)}</span>
        ))}
      </span>
    </span>
  )
}
