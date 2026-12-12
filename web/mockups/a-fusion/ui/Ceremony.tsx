// One ceremony chapter on the fixed stage: its light (z1), its kinetic title behind the couple (z2), its reading
// frame (z3) and its residue accents at the screen edges (z5). The couple and the world reveal are the stage's.
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, type EventItem } from '@/data/invitationData'
import { asset } from '../../_shared/kit'
import { NEW, dash } from '../copy'
import { SLOTS } from '../slots'
import { clock, type Kf } from '../clock'
import { CHAPTERS, IDX, type CeremonyId, type CloseKey } from '../story'
import { C } from '../worlds'
import { useReader, useTrack, qs } from './hooks'
import { addToCalendar, tick } from './feedback'
import { Away, Rise } from './Rise'
import { Title, useTitleFit, type TitleTiming } from './Title'

interface Beat {
  title: TitleTiming
  /** facts rise from, gap between lines, retract from */
  facts: [number, number, number]
  /** residue accents enter */
  acc: [number, number]
  light: [number, number]
  rest: number
}

const BEATS: Record<CeremonyId, Beat> = {
  // the docked title and the facts stay through the reading rest and leave with the camera as the next world
  // opens (150-166): the screen is never a bare field between two ceremonies
  pithi: { title: { enter: [32, 64], rise1: 54, dock: [86, 104], leave: [154, 168] }, facts: [92, 2, 154], acc: [34, 58], light: [32, 50], rest: 124 },
  sangeet: { title: { enter: [32, 64], rise1: 54, dock: [86, 104], leave: [154, 168] }, facts: [92, 3, 154], acc: [34, 58], light: [32, 50], rest: 124 },
  satak: { title: { enter: [32, 64], rise1: 54, dock: [86, 104], leave: [154, 168] }, facts: [92, 3, 154], acc: [34, 58], light: [32, 50], rest: 124 },
  lagna: { title: { enter: [42, 76], rise1: 66, dock: [100, 118], leave: null }, facts: [106, 3, 150], acc: [44, 68], light: [42, 60], rest: 140 },
}

const INK: Record<CeremonyId, string> = { pithi: C.turmeric, sangeet: C.gulabi, satak: C.sindoor, lagna: C.panetar }
/** The second ink of each title (it lands out of register and settles under the key word): kesar under turmeric,
 *  peach under gulabi, cream under sindoor, brass under the Lagna's ivory. */
const PLATE: Record<CeremonyId, string> = { pithi: C.kesar, sangeet: '#FFD9A0', satak: '#FCE7C8', lagna: C.pital }

export function Ceremony({ id, lang, vw, svh, fontsIn, ev }: { id: CeremonyId; lang: LangCode; vw: number; svh: number; fontsIn: number; ev: EventItem }) {
  const ch = CHAPTERS[IDX[id]]
  const b = BEATS[id]
  const { fit, verify } = useTitleFit(ev.title, lang, vw, svh, fontsIn)
  const n = NEW[lang]
  return (
    <section ref={(el) => clock.section(id, el)} className={`ch w-${id}`} style={{ height: `${ch.len}svh` }} aria-labelledby={`h-${id}`} data-ch={id}>
      {ch.rests.map((r) => (
        <div key={r} className="snap" style={{ top: `${r}svh` }} aria-hidden="true" />
      ))}
      <p className="sr-only">{n.outfit(ev.title)}</p>
      <div className="layer z-light" aria-hidden="true">
        <Light id={id} beat={b} />
        {id === 'pithi' && <Jaali beat={b} />}
      </div>
      <div className="layer z-title">
        <Lift id={id}>
          <Title ch={id} id={`h-${id}`} text={ev.title} lang={lang} fit={fit} color={INK[id]} plate={PLATE[id]} timing={b.title} verify={verify} />
        </Lift>
      </div>
      <div className="layer z-read">
        <Lift id={id}>
          <Facts id={id} ev={ev} lang={lang} top={fit.dockBottom + 12} beat={b} />
        </Lift>
      </div>
      <div className="layer z-edge" aria-hidden="true">
        <Accents id={id} beat={b} lang={lang} />
      </div>
    </section>
  )
}

/** The Lagna's frame scrolls away one-to-one with the hosts' paper rising under it (220-320), like the page itself;
 *  the other ceremonies' layers pass through unchanged. */
function Lift({ id, children }: { id: CeremonyId; children: ReactNode }) {
  const ref = useTrack<HTMLDivElement>(id, (L): Kf[] =>
    id === 'lagna'
      ? [
          { at: 220, y: 0, o: 1 },
          { at: 320, y: -100 * L.svh, o: 1, e: 'lin' },
          { at: 320.01, y: -100 * L.svh, o: 0 },
        ]
      : [{ at: 0, y: 0, o: 1 }],
  )
  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0 }}>
      {children}
    </div>
  )
}

/* ---------------------------------------------------------------- reading frame */

function Facts({ id, ev, lang, top, beat }: { id: CeremonyId; ev: EventItem; lang: LangCode; top: number; beat: Beat }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const reader = useReader((id === 'lagna' ? 'lagna1' : id) as CloseKey)
  const [f0, gap, out] = beat.facts
  const venue = dash(ev.venueName)
  // hierarchy: the date in the world's ink is the frame's anchor, then the hour, the place, the address and the
  // dress code, each a step quieter; the two actions close the column
  const lines: { node: ReactNode; cls: string; dist?: number; pad?: number }[] = [
    { node: ev.subtitle, cls: 'v-small fact-sub' },
    { node: ev.dateLabel, cls: 'fact-date' },
    { node: ev.timeLabel, cls: 'v-body v-strong' },
    ...venue.map((v, i) => ({ node: v, cls: i === 0 ? 'v-body v-strong fact-venue' : 'v-body' })),
    { node: ev.address, cls: 'v-small' },
    {
      node: (
        <>
          <span className="fact-dress-k">{ev.dressCodeLabel}</span> {ev.dressCode}
        </>
      ),
      cls: 'v-small fact-dress',
    },
    {
      node: (
        <span className="btn-row">
          <a className="btn btn-primary" href={ev.mapUrl} target="_blank" rel="noopener" onClick={tick}>
            {c.openMap}
            <span className="sr-only"> ({n.newTab})</span>
          </a>
          <button type="button" className="btn btn-secondary" onClick={() => addToCalendar(ev, n.calendarDone)}>
            {c.addToCalendar}
          </button>
        </span>
      ),
      cls: 'fact-actions',
      dist: 64,
      pad: 6,
    },
  ]
  const count = lines.length
  // the Lagna's facts retract in place for its timings frame; the other ceremonies' leave with the camera
  const lagna = id === 'lagna'
  const onFocus = () => {
    // a focused control inside a ceremony brings its reading frame on screen
    const y = clock.yOf(id, beat.rest)
    if (Math.abs(scrollY - y) > 4) {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
      clock.frameNow()
    }
  }
  const block = (
    <div ref={reader} className="read" style={{ top }} onFocus={onFocus}>
      <div className="facts">
        {lines.map((l, i) => (
          <Rise key={i} ch={id} at={f0 + i * gap} dur={8} out={lagna ? out + (count - 1 - i) * 2 : null} dist={l.dist ?? 34} className={`${l.cls}${i === count - 1 ? ' fact-last' : ''}`} pad={l.pad}>
            {l.node}
          </Rise>
        ))}
      </div>
    </div>
  )
  return (
    <>
      {lagna ? (
        block
      ) : (
        <Away ch={id} from={out} to={out + 18} dist={44}>
          {block}
        </Away>
      )}
      {lagna && ev.subTimings && <Timings ev={ev} top={top} />}
    </>
  )
}

function Timings({ ev, top }: { ev: EventItem; top: number }) {
  const reader = useReader('lagna2')
  const rows = ev.subTimings ?? []
  return (
    <div ref={reader} className="read" style={{ top: top + 4 }}>
      <ol className="facts timings-list">
        {rows.map((r, i) => (
          <li key={i} className="timing-row">
            {/* the evening's timings stay and scroll away with the Lagna frame as the hosts' paper rises */}
            <Rise ch="lagna" at={166 + i * 4} dur={8} out={null} dist={52} className="timing-mask">
              <span className="timing-time v-head">{r.time}</span>
              <span className="timing-label v-body v-strong">{r.label}</span>
            </Rise>
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ---------------------------------------------------------------- light (z1) */

function useLight(id: CeremonyId, beat: Beat) {
  // comes up after the swap; switched off at the next ceremony's swap (hidden under its world by then)
  const i = IDX[id]
  const len = CHAPTERS[i].len
  const next = CHAPTERS[i + 1]
  const off = len + (next?.arrive?.swap ?? 0)
  return useTrack<HTMLDivElement>(
    id,
    [
      { at: beat.light[0], o: 0 },
      { at: beat.light[1], o: 1, e: 'out' },
      { at: off - 0.01, o: 1 },
      { at: off, o: 0 },
    ],
    { hide: true },
  )
}

const SUN = [
  [72, 15],
  [86, 24],
  [64, 31],
  [80, 40],
  [92, 49],
  [70, 55],
  [88, 63],
]

function Light({ id, beat }: { id: CeremonyId; beat: Beat }) {
  const ref = useLight(id, beat)
  const torn = useMemo(() => tornPath(30, 11), [])
  if (id === 'pithi')
    return (
      <div ref={ref} className="light fx">
        <div className="light" style={{ background: 'linear-gradient(200deg, rgb(249 216 106 / 0.2), transparent 55%)' }} />
        {SUN.map(([x, y], k) => (
          <span key={k} className="sunpatch" style={{ left: `${x}%`, top: `${y}svh`, transform: `scale(${0.7 + (k % 3) * 0.2})` }} />
        ))}
      </div>
    )
  if (id === 'sangeet')
    return <div ref={ref} className="light fx" style={{ background: 'radial-gradient(ellipse 70% 45% at 50% 100%, rgb(58 53 144 / 0.85), transparent)' }} />
  if (id === 'satak')
    return (
      <div ref={ref} className="light fx">
        <div className="light" style={{ background: 'linear-gradient(100deg, rgb(255 194 122 / 0.45), transparent 50%)' }} />
        <div className="acc torn" style={{ clipPath: torn }} />
      </div>
    )
  // the Lagna night is lit by agni alone (the three planet glows were removed in QA: they read as lens flare and
  // crowded the title)
  return (
    <div ref={ref} className="light fx">
      <div className="light" style={{ background: 'radial-gradient(ellipse 55% 30% at 50% 96%, rgb(245 164 60 / 0.45), transparent 75%)' }} />
    </div>
  )
}

/** A jagged top edge as a clip-path polygon (30 points, seeded). */
function tornPath(points: number, seed: number) {
  let s = seed
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const pts: string[] = ['0% 100%']
  for (let i = 0; i <= points; i++) pts.push(`${((i / points) * 100).toFixed(2)}% ${(10 + r() * 26).toFixed(1)}%`)
  pts.push('100% 100%')
  return `polygon(${pts.join(',')})`
}

/* ---------------------------------------------------------------- residue accents (z5, nearest layer) */

/** શુભ / લાભ stay at the couple's shoulder height, as written beside a doorway, whatever the camera does. */
function Shoulders({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(
    () =>
      clock.onScene((sc) => {
        const el = ref.current
        if (!el || sc.i !== IDX.lagna) return
        const y = sc.box.y + 0.25 * sc.box.h - 20
        const tf = `translate3d(0, ${y.toFixed(1)}px, 0)`
        if (el.dataset.tf !== tf) {
          el.dataset.tf = tf
          el.style.transform = tf
        }
      }),
    [],
  )
  return (
    <div ref={ref} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0 }}>
      {children}
    </div>
  )
}

function useAccent(id: CeremonyId, beat: Beat, delay = 0, posterOnly = false) {
  const i = IDX[id]
  const len = CHAPTERS[i].len
  return useTrack<HTMLDivElement>(
    id,
    (L): Kf[] =>
      posterOnly
        ? [
            // poster accents (શુભ / લાભ) leave as the camera moves in for the reading frame
            { at: beat.acc[0] + delay, o: 0, y: 3 * L.svh },
            { at: beat.acc[1] + delay, o: 1, y: 0, e: 'out' },
            { at: beat.title.dock[0], o: 1, y: 0 },
            { at: beat.title.dock[0] + 8, o: 0, y: -2 * L.svh, e: 'out' },
          ]
        : [
            { at: beat.acc[0] + delay, o: 0, y: 3 * L.svh },
            { at: beat.acc[1] + delay, o: 1, y: 0, e: 'out' },
            { at: len, o: 1, y: 0 },
            { at: len + 12, o: 0, y: -1.6 * 12 * L.svh },
          ],
    { hide: true },
  )
}

/** The Pithi's jaali fragment at the right edge. It moves with the residue accents but lies behind the title and
 *  the couple (light layer), so its lattice never scratches across પીઠી. */
function Jaali({ beat }: { beat: Beat }) {
  const ref = useAccent('pithi', beat)
  return <div ref={ref} className="acc jaali fx" />
}

/** An owner-art slot: the owner's image when slots.ts names one, an outlined box with ?slots=1, else nothing. */
export function Slot({ id, style }: { id: string; style: CSSProperties }) {
  const file = SLOTS[id]
  if (file)
    return <img className="acc slot-img" src={asset(`a-fusion/slots/${file}`)} alt="" aria-hidden="true" loading="lazy" decoding="async" style={{ ...style, height: 'auto', objectFit: 'contain' }} />
  if (qs.get('slots') !== '1') return null
  return (
    <div className="slot-box" style={style}>
      {id}
    </div>
  )
}

function Accents({ id, beat, lang }: { id: CeremonyId; beat: Beat; lang: LangCode }) {
  const a1 = useAccent(id, beat)
  const a2 = useAccent(id, beat, 4, id === 'lagna')
  const sl = useAccent(id, beat, 2)
  const fill = { position: 'absolute', inset: 0 } as const
  // owner-art slots ride with the chapter's residue accents (enter after the swap, leave at 1.6x)
  const slots = (
    <div ref={sl} className="fx" style={fill}>
      {id === 'pithi' && <Slot id="slot.pithi.edge" style={{ left: '-7vw', top: 'calc(100svh - 6svh - 30vw)', width: '30vw', height: '30vw' }} />}
      {id === 'sangeet' && <Slot id="slot.sangeet.edge" style={{ right: '-10vw', top: 'calc(100svh - 4svh - 34vw)', width: '34vw', height: '34vw' }} />}
      {id === 'satak' && (
        <>
          <Slot id="slot.satak.edge" style={{ left: '2vw', top: 'calc(100svh - 4svh - 34vw)', width: '28vw', height: '34vw' }} />
          <Slot id="slot.satak.ganesh" style={{ right: '2vw', top: 'calc(100svh - 4svh - 28vw)', width: '24vw', height: '28vw' }} />
        </>
      )}
      {id === 'lagna' && (
        <>
          <Slot id="slot.lagna.toran" style={{ left: 0, top: 0, width: '100vw', height: '14svh' }} />
          <Slot id="slot.lagna.edge" style={{ right: '-8vw', top: '30svh', width: '30vw', height: '40svh' }} />
        </>
      )}
    </div>
  )
  if (id === 'pithi') return slots
  if (id === 'sangeet')
    return (
      <>
        <div ref={a1} className="fx" style={fill}>
          <span className="acc bandhani-halo" style={{ left: -60, ['--mx' as string]: '20%' }} />
          <span className="acc bandhani" style={{ left: -18, ['--mx' as string]: '0%' }} />
        </div>
        <div ref={a2} className="fx" style={fill}>
          <span className="acc bandhani-halo" style={{ right: -60, ['--mx' as string]: '80%' }} />
          <span className="acc bandhani" style={{ right: -18, top: '30svh', ['--mx' as string]: '100%' }} />
        </div>
        {slots}
      </>
    )
  if (id === 'satak') return slots
  // lagna: panetar toran across the top, શુભ / લાભ at shoulder height, faint zari corners
  const shubh = lang === 'hi' ? ['शुभ', 'लाभ'] : ['શુભ', 'લાભ']
  return (
    <>
      <div ref={a1} className="fx" style={fill}>
        {!SLOTS['slot.lagna.toran'] && <div className="zig toran-top" style={{ top: 0 }} />}
        <span className="acc zari" style={{ left: 0, top: 0, maskImage: 'linear-gradient(135deg, #000, transparent 70%)', WebkitMaskImage: 'linear-gradient(135deg, #000, transparent 70%)' }} />
        <span className="acc zari" style={{ right: 0, top: 'calc(100svh - 150px)', maskImage: 'linear-gradient(315deg, #000, transparent 70%)', WebkitMaskImage: 'linear-gradient(315deg, #000, transparent 70%)' }} />
      </div>
      <div ref={a2} className="fx" style={fill}>
        <Shoulders>
          <span className="acc shubh" lang={lang === 'hi' ? 'hi' : 'gu'} style={{ left: 'max(20px, calc(50% - 200px))', top: 0 }}>
            {shubh[0]}
          </span>
          <span className="acc shubh" lang={lang === 'hi' ? 'hi' : 'gu'} style={{ right: 'max(20px, calc(50% - 200px))', top: 0 }}>
            {shubh[1]}
          </span>
        </Shoulders>
      </div>
      {slots}
    </>
  )
}
