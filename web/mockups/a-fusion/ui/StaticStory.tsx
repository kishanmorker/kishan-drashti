// Reduced motion: a designed document, not a broken one. No canvas, no fixed stage, no snap, reveals, parallax,
// kinetic axes, shutter or push-in. Each chapter is a full-width section in its world's two inks, joined to the
// next at a toran zig-zag edge; the couple appears as a still image per look.
import { useEffect, useMemo, type CSSProperties, type ReactNode } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { buildIcsDownload, COPY, type EventItem } from '@/data/invitationData'
import { INTRO } from '../../_shared/intro'
import { COUPLE } from '../../_shared/kit'
import { CAL, SOLO_ASPECT } from '../calib'
import { NEW, blessingOf, dash, dots } from '../copy'
import { WORLDS, type WorldId } from '../worlds'
import { fitLines, fitSize } from '../type/fit'
import { HousesStill, MangalMark, ShubhBody } from './Card'
import { ClosingActions } from './Closing'
import { Gallery } from './Gallery'
import { Hosts, Recap } from './Paper'

function Sec({ world, children, id, label, style }: { world: WorldId; children: ReactNode; id: string; label?: string; style?: CSSProperties }) {
  const W = WORLDS[world]
  return (
    <section className={`doc-sec w-${world}`} style={{ backgroundColor: W.field, color: W.text, ...style }} aria-labelledby={label} data-doc={id}>
      <div className="zig zig-up" aria-hidden="true" style={{ ['--zc' as string]: W.field, top: -13, bottom: 'auto' }} />
      <div className="doc-inner">{children}</div>
    </section>
  )
}

export function StaticStory({ lang, vw, svh, fontsIn, guest, onTop, onReplay, onJump }: { lang: LangCode; vw: number; svh: number; fontsIn: number; guest: string | null; onTop: () => void; onReplay: () => void; onJump: (id: 'pithi' | 'sangeet' | 'satak' | 'lagna') => void }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const I = INTRO[lang]
  // Display type is nowrap: every size here is fitted to the column (QA 12 Dec). A vw-based clamp let "With
  // Blessings" run past a 426 px screen, the mobile layout viewport grew to fit it, which grew the vw size again,
  // and the whole English (599 px) and Hindi (541 px) document was laid out wider than the phone.
  const col = Math.min(vw, 480)
  const inner = col - 2 * (col <= 380 ? 20 : 24)
  const sizes = useMemo(() => {
    void fontsIn
    const names = Math.round(Math.min(fitSize(c.groom, inner * 0.96, 44, 110), fitSize(c.bride, inner * 0.96, 44, 110)))
    // the intro's text column: the row less the picture (42%, bleeding one margin to the edge) and the 16 px gap
    const introCol = inner * 0.58 + (col <= 380 ? 20 : 24) - 16 - 4
    const intro = Math.round(Math.min(fitSize(I.groom.name, introCol, 36, 64), fitSize(I.bride.name, introCol, 36, 64)))
    const closing = fitLines(c.closingHeading, lang, inner, 44, 110, 84, 2)
    return { names, intro, closing }
  }, [c.groom, c.bride, c.closingHeading, I.groom.name, I.bride.name, lang, inner, col, fontsIn])
  const look: Record<string, string> = { pithi: COUPLE.pithi, sangeet: COUPLE.sangeet, satak: COUPLE.satak, lagna: COUPLE.lagna }
  // the whole document scrolls under the top bar: keep the blur veil on (it is light, not motion)
  useEffect(() => {
    document.documentElement.setAttribute('data-flow', '')
    return () => document.documentElement.removeAttribute('data-flow')
  }, [])
  return (
    <main className="doc" id="main" style={{ paddingTop: 0 }}>
      <div className="bar-veil" aria-hidden="true" />
      <Sec world="card" id="cover" label="h-cover" style={{ paddingTop: 110 }}>
        <p className="center v-body" style={{ color: 'var(--haldi)' }}>
          {blessingOf(lang)}
        </p>
        {guest && (
          <p className="center v-body">
            {c.guestPrefix} {guest},
          </p>
        )}
        <h1 id="h-cover" className="v-display center" style={{ color: 'var(--haldi)', fontSize: sizes.names, marginTop: 24 }}>
          {c.groom}
          <br />
          {c.bride}
        </h1>
        <img className="doc-couple" src={COUPLE.hero} alt={c.coupleLine} width={1220} height={1514} style={{ marginTop: -24 }} />
        <p className="center v-small" style={{ marginTop: 12 }}>
          {c.dayNum} {c.monthYear}, {c.cityShort}
        </p>
      </Sec>
      <Sec world="card" id="mangal" label="h-mangal">
        <div className="center" style={{ color: 'var(--panetar)' }}>
          <div className="mangal-mark">
            <MangalMark />
          </div>
          <h2 id="h-mangal" className="v-body v-strong">
            {blessingOf(lang)}
          </h2>
          <p className="v-head" style={{ color: 'var(--haldi)', marginTop: 16 }}>
            {c.shlokaLine1}
            <br />
            {c.shlokaLine2}
          </p>
          <p className="v-body" style={{ marginTop: 16 }}>
            {c.kuldeviFull}
          </p>
        </div>
      </Sec>
      {(['groom', 'bride'] as const).map((who) => {
        const P = I[who]
        return (
          <Sec key={who} world="paper" id={who} label={who === 'groom' ? 'h-intro' : undefined}>
            {who === 'groom' && (
              <h2 id="h-intro" className="v-head center" style={{ fontWeight: 760, marginBottom: 24 }}>
                {I.heading}
              </h2>
            )}
            <div style={{ display: 'flex', gap: 16, flexDirection: who === 'groom' ? 'row' : 'row-reverse', alignItems: 'flex-start' }}>
              {/* the picture bleeds to the screen edge on its cut side, so the cut column sits on the edge itself */}
              <div style={{ flex: '0 0 42%', overflow: 'hidden', height: '62svh', position: 'relative', [who === 'groom' ? 'marginLeft' : 'marginRight']: 'calc(-1 * var(--m))' }}>
                <img
                  src={P.image}
                  alt={`${P.prefix} ${P.name}`}
                  width={760}
                  height={1514}
                  className="doc-person"
                  style={{ position: 'absolute', top: 0, [who === 'groom' ? 'left' : 'right']: `calc(-${(who === 'groom' ? CAL.cut.groom : 1 - CAL.cut.bride) * 62 * SOLO_ASPECT}svh)` }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <p className="intro-prefix">{P.prefix}</p>
                <p className="v-display" style={{ fontSize: sizes.intro }}>
                  {P.name}
                </p>
                <p className="intro-prof" style={{ marginTop: 12 }}>
                  {P.profession}
                </p>
              </div>
            </div>
            <p className="v-body" style={{ marginTop: 20 }}>
              {P.logline}
            </p>
            <ul className="intro-hobbies" aria-label={I.labels.hobbies} style={{ marginTop: 16 }}>
              {P.hobbies.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <ul aria-label={I.labels.traits} style={{ marginTop: 16 }}>
              {P.traits.map((t) => (
                <li key={t} className="v-body">
                  {t}
                </li>
              ))}
            </ul>
          </Sec>
        )
      })}
      <Sec world="card" id="families" label="h-families">
        <h2 id="h-families" className="sr-only">
          {c.coupleHeading}
        </h2>
        <div style={{ color: 'var(--panetar)', position: 'relative' }}>
          <HousesStill lang={lang} vw={vw} fontsIn={fontsIn} />
        </div>
        <img className="doc-couple" src={COUPLE.hero} alt={c.coupleLine} width={1220} height={1514} loading="lazy" style={{ marginTop: 28 }} />
        <p className="v-head center fam-closing" style={{ marginTop: 20 }}>
          {c.coupleClosingLine}
        </p>
      </Sec>
      <Sec world="card" id="shubhdin" label="h-shubh">
        <div className="shubh" style={{ color: 'var(--panetar)' }}>
          <ShubhBody lang={lang} still />
        </div>
      </Sec>
      {c.events.map((ev) => (
        <DocCeremony key={ev.id} ev={ev} lang={lang} img={look[ev.id]} vw={vw} fontsIn={fontsIn} />
      ))}
      <Hosts lang={lang} />
      <Gallery lang={lang} vw={vw} svh={svh} />
      <Sec world="paper" id="closing" label="h-closing">
        <h2 id="h-closing" className="v-display center" style={{ color: 'var(--kumkum)', fontSize: sizes.closing.size }} aria-label={c.closingHeading}>
          {sizes.closing.lines.map((l, i) => (
            <span key={i} style={{ display: 'block' }} aria-hidden="true">
              {l}
            </span>
          ))}
        </h2>
        <img className="doc-couple" src={COUPLE.closing} alt={n.outfit(c.closingHeading)} width={1220} height={1514} />
        <p className="v-head center" style={{ marginTop: 20 }}>
          {c.closingBlessing}
        </p>
        <p className="v-body center">{c.closingInvitation}</p>
        <ClosingActions lang={lang} />
      </Sec>
      <Recap lang={lang} onTop={onTop} onReplay={onReplay} onJump={onJump} />
    </main>
  )
}

function DocCeremony({ ev, lang, img, vw, fontsIn }: { ev: EventItem; lang: LangCode; img: string; vw: number; fontsIn: number }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const W = WORLDS[ev.id as WorldId]
  const col = Math.min(vw, 480)
  const fit = useMemo(() => {
    void fontsIn
    return fitLines(ev.title, lang, col - 2 * (col <= 380 ? 20 : 24), 44, 112, 84, 2)
  }, [ev.title, lang, col, fontsIn])
  return (
    <Sec world={ev.id as WorldId} id={ev.id} label={`h-${ev.id}`}>
      <h2 id={`h-${ev.id}`} className="v-display doc-title" style={{ color: W.ink, fontSize: fit.size }} aria-label={ev.title}>
        {fit.lines.map((l, i) => (
          <span key={i} style={{ display: 'block' }} aria-hidden="true">
            {l}
          </span>
        ))}
      </h2>
      <img className="doc-couple" src={img} alt={n.outfit(ev.title)} width={1220} height={1514} loading="lazy" style={{ marginTop: -18 }} />
      <div className="facts" style={{ marginTop: 20 }}>
        <p className="v-small">{ev.subtitle}</p>
        <p className="v-body v-strong">{ev.dateLabel}</p>
        <p className="v-body v-strong">{ev.timeLabel}</p>
        {dash(ev.venueName).map((v, i) => (
          <p key={i} className={i === 0 ? 'v-body v-strong' : 'v-body'}>
            {v}
          </p>
        ))}
        <p className="v-small">{ev.address}</p>
        <p className="v-small">
          {ev.dressCodeLabel}: {ev.dressCode}
        </p>
        {ev.subTimings && (
          <ol className="timings v-body">
            {ev.subTimings.map((t, i) => (
              <li key={i} style={{ display: 'contents' }}>
                <span className="v-strong">{t.time}</span>
                <span>{t.label}</span>
              </li>
            ))}
          </ol>
        )}
        <div className="btn-row" style={{ marginTop: 16 }}>
          <a className="btn btn-primary" href={ev.mapUrl} target="_blank" rel="noopener">
            {c.openMap}
            <span className="sr-only"> ({n.newTab})</span>
          </a>
          <button type="button" className="btn btn-secondary" onClick={() => buildIcsDownload(ev.title, ev.startISO, ev.endISO, `${ev.venueName}, ${ev.address}`, ev.subtitle)}>
            {c.addToCalendar}
          </button>
        </div>
      </div>
    </Sec>
  )
}
