// The stills: the film as a sequence of designed still frames, one per beat, in normal flow. The single fallback for
// reduced motion, no WebGL2, a lost context, very large text and ?stills=1. Same words, order and actions as the film;
// no rings, bars, push-ins, embers or wipes, and nothing cross-fades.
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { INTRO } from '../../_shared/intro'
import { COUPLE } from '../../_shared/kit'
import { UI, words } from '../copy'
import { C, rgba, SCENES, skyCss, type SceneId } from '../scenes'
import { SET } from '../sets'
import { TopBand, Toast, type PickId } from './Chrome'
import { Gallery } from './Gallery'
import {
  CardColumnA,
  CardColumnB,
  CeremonyBilling,
  Chaubundi,
  ClosingBilling,
  Credits,
  DateBilling,
  End,
  Programme,
  Recap,
  ShlokaPadas,
  Traits,
  type Who,
} from './parts'

/** A giant word in the DOM poster voice, fitted once to its band (width 92%, height 21svh). */
function FitTitle({
  lines,
  color = C.chandan,
  kicker,
  mid,
  align = 'center',
  fill = false,
}: {
  lines: string[]
  color?: string
  kicker?: string
  mid?: string
  align?: 'center' | 'left' | 'right'
  /** Fit to the parent box (the cover's names band) instead of the ceremony title band. */
  fill?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(96)
  const key = lines.join('|')
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      const prev = el.style.fontSize
      el.style.fontSize = '100px'
      const spans = [...el.querySelectorAll<HTMLElement>('[data-fit]')]
      const w = Math.max(1, ...spans.map((s) => s.getBoundingClientRect().width))
      const h = Math.max(1, spans.reduce((a, s) => a + s.getBoundingClientRect().height, 0))
      const box = el.getBoundingClientRect()
      el.style.fontSize = prev
      setSize(Math.min((100 * box.width) / w, (100 * box.height * 0.92) / h, 220))
    }
    fit()
    void document.fonts?.ready.then(fit)
  }, [key])
  return (
    <div
      ref={ref}
      className="st-title"
      aria-hidden="true"
      style={{
        fontSize: `${size}px`,
        color,
        alignItems: align === 'center' ? 'center' : align === 'left' ? 'flex-start' : 'flex-end',
        ...(fill ? { top: 0, left: 0, right: 0, height: '100%' } : null),
      }}
    >
      {kicker && (
        <span className="c-p" style={{ fontSize: '0.3em', lineHeight: 1.1 }}>
          {kicker}
        </span>
      )}
      {lines.map((l, i) => (
        <span key={l} style={{ display: 'contents' }}>
          {mid && i === 1 && (
            <span className="c-p" data-fit="" style={{ fontSize: '0.36em', lineHeight: 1.1, width: 'max-content' }}>
              {mid}
            </span>
          )}
          <span data-fit="" style={{ width: 'max-content', fontStretch: '87.5%', paddingTop: mid && i === 1 ? '0.14em' : undefined }}>
            {l}
          </span>
        </span>
      ))}
    </div>
  )
}

/** Two balanced lines for long titles (split at a word boundary, never inside a conjunct). */
function balance(text: string, lang: LangCode): string[] {
  const ws = words(text, lang)
  if (ws.length < 3) return [text]
  let best = [text]
  let bestD = Infinity
  for (let i = 1; i < ws.length; i++) {
    const a = ws.slice(0, i).join('').trim()
    const b = ws.slice(i).join('').trim()
    const d = Math.abs(a.length - b.length)
    if (d < bestD) {
      bestD = d
      best = [a, b]
    }
  }
  return best
}

const sky = (id: SceneId, extra = ''): CSSProperties => ({ background: `${extra ? extra + ', ' : ''}${skyCss(SCENES[id])}` })
const fog = (floor: string, from = '56svh'): CSSProperties => ({
  top: from,
  background: `linear-gradient(180deg, ${rgba(floor, 0)} 0, ${rgba(floor, 0.92)} 9svh, ${floor} 14svh)`,
})

function CoupleImg({ src, shot, alt, dim = false }: { src: string; shot: 'wide' | 'medium'; alt: string; dim?: boolean }) {
  const h = shot === 'wide' ? 52 : 64
  const top = shot === 'wide' ? 41 : 23
  return (
    <img
      className="st-img"
      src={src}
      alt={dim ? '' : alt}
      // in shadow (the Mangalacharan): a solid dark figure with a thin brass rim from the diya above, never a dim ghost
      style={{ top: `${top}svh`, height: `${h}svh`, filter: dim ? 'brightness(0.075) saturate(0.35) drop-shadow(0 -1.5px 0.4px rgba(242, 184, 84, 0.8))' : undefined }}
      decoding="async"
      loading="lazy"
    />
  )
}

/** Gujarati / Devanagari vowel signs and nasal marks that rise above the letters. */
const TALL_MATRA = /[\u0a81\u0a82\u0abf\u0ac0\u0ac5\u0ac7\u0ac8\u0ac9\u0acb\u0acc\u0901\u0902\u093f\u0940\u0945\u0947\u0948\u0949\u094b\u094c]/

function StillCard({ who, lang, heading }: { who: Who; lang: LangCode; heading?: string }) {
  const p = INTRO[lang][who]
  const groom = who === 'groom'
  const cx = groom ? 72 : 28
  const cut = groom ? SET.groomCut : SET.brideCut
  const mask = cut
    ? groom
      ? `linear-gradient(to right, transparent ${cut[1] * 100}%, #000 ${cut[0] * 100}%)`
      : `linear-gradient(to right, #000 ${cut[0] * 100}%, transparent ${cut[1] * 100}%)`
    : undefined
  // the film's follow-spot as a mask: the cut side sinks into the dark before the cut fade, as on the stage
  const spot = `radial-gradient(36% 58% at ${groom ? 72 : 28}% 38%, #000 55%, rgba(0, 0, 0, 0.28) 100%)`
  const masks = mask ? `${mask}, ${spot}` : spot
  const id: SceneId = groom ? 'cardGroom' : 'cardBride'
  return (
    <section className={`st st-card ${who}`} style={sky(id, `radial-gradient(34% 44% at ${cx}% 46%, rgba(255, 231, 176, 0.17), rgba(255, 231, 176, 0) 72%)`)}>
      <img
        className="st-img"
        src={p.image}
        alt={`${p.prefix} ${p.name}`}
        loading="lazy"
        decoding="async"
        style={{
          left: `calc(var(--colw) * ${cx / 100} - 82svh * ${760 / 1514} / 2)`,
          maskImage: masks,
          WebkitMaskImage: masks,
          maskComposite: 'intersect',
          WebkitMaskComposite: 'source-in',
        }}
      />
      <div className="st-fog" style={fog(C.raat, '74svh')} />
      {heading && (
        <h2 className="t-24 st-intro" id="h-intro">
          {heading}
        </h2>
      )}
      <div className="st-name" aria-hidden="true" style={{ height: '21svh', justifyContent: 'flex-end' }}>
        <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          {/* the gap leaves room for a matra that rises above the letters (the િ of પ્રિયા) under the kicker */}
          <span className="c-p" style={{ fontSize: 22, marginBottom: `calc(min(var(--colw) * 0.26, 17svh) * ${TALL_MATRA.test(p.name) ? 0.34 : 0.12})` }}>
            {p.prefix}
          </span>
          <span style={{ fontSize: 'min(var(--colw) * 0.26, 17svh)', fontStretch: '87.5%' }}>{p.name}</span>
        </span>
      </div>
      <CardColumnA who={who} lang={lang} still />
      <CardColumnB who={who} lang={lang} />
      <Traits who={who} lang={lang} list />
    </section>
  )
}

export function Stills({
  lang,
  onLang,
  sound,
  onSound,
  onReplay,
}: {
  lang: LangCode
  onLang: (l: LangCode) => void
  sound: boolean
  onSound: (on: boolean) => void
  onReplay: () => void
}) {
  const c = COPY[lang]
  const ui = UI[lang]
  const intro = INTRO[lang]
  const ev = (id: 'pithi' | 'sangeet' | 'satak' | 'lagna') => c.events.find((e) => e.id === id)!
  const onPick = (id: PickId) => {
    const el = document.getElementById(`st-${id}`)
    el?.scrollIntoView({ block: 'start' })
    document.getElementById(`h-${id}`)?.focus({ preventScroll: true })
  }
  const ceremony = (id: 'pithi' | 'sangeet' | 'satak', look: string) => (
    <section className="st st-bottom" id={`st-${id}`} key={id} style={sky(id)}>
      <FitTitle lines={balance(ui.eventTitles[id], lang)} color={SCENES[id].titleLit} />
      <CoupleImg src={look} shot="medium" alt={ui.coupleAlt} />
      <div className="st-fog" style={fog(SCENES[id].floor)} />
      <div className="st-copy">
        <CeremonyBilling ev={ev(id)} lang={lang} />
      </div>
    </section>
  )
  return (
    <div className="stills">
      <TopBand lang={lang} onLang={onLang} sound={sound} onSound={onSound} onPick={onPick} />
      <main>
        <section className="st" style={sky('cover', 'radial-gradient(40% 30% at 30% 22%, rgba(242, 184, 84, 0.12), rgba(242, 184, 84, 0))')}>
          <p className="deity t-l">{c.firstHeading}</p>
          <h1 className="sr">{c.coupleLine}</h1>
          <div style={{ position: 'absolute', top: '14.7svh', left: 'calc(var(--colw) * 0.1)', right: 'calc(var(--colw) * 0.1)', height: '27.3svh' }}>
            <FitTitle lines={[c.groom, c.bride]} mid={c.conjunction} fill />
          </div>
          <CoupleImg src={COUPLE.hero} shot="wide" alt={ui.coupleAlt} />
          <div className="st-fog" style={fog(C.raat, '78svh')} />
          <p className="foot t-m">
            {c.dateBigLine}, {c.cityShort}
          </p>
        </section>

        <section
          className="st st-mangal"
          style={{ background: 'radial-gradient(62% 24% at 50% 27%, rgba(242, 184, 84, 0.22), rgba(242, 184, 84, 0)), linear-gradient(180deg, #0f1030, #15163a 40%, #1b1838 60%, #0e0c24 72%)' }}
        >
          <h2 className="sr">{c.firstEyebrow}</h2>
          <div className="shloka">
            <ShlokaPadas lang={lang} lit />
          </div>
          <p className="shubh t-m" aria-hidden="true">
            {ui.shubh}
          </p>
          <p className="labh t-m" aria-hidden="true">
            {ui.labh}
          </p>
          <div className="mangal-b">
            <Chaubundi />
            <p className="t-m c-p">{c.kuldeviFull}</p>
          </div>
          <CoupleImg src={COUPLE.hero} shot="wide" alt={ui.coupleAlt} dim />
        </section>

        <StillCard who="groom" lang={lang} heading={intro.heading} />
        <StillCard who="bride" lang={lang} />

        <section className="st st-bottom" style={sky('date')}>
          <FitTitle lines={[c.dayNum]} color={SCENES.date.titleLit} />
          <CoupleImg src={COUPLE.lagna} shot="medium" alt={ui.coupleAlt} />
          <div className="st-fog" style={fog(C.raat, '54svh')} />
          <div className="st-copy">
            <DateBilling lang={lang} live={false} />
          </div>
        </section>

        {ceremony('pithi', COUPLE.pithi)}
        {ceremony('sangeet', COUPLE.sangeet)}
        {ceremony('satak', COUPLE.satak)}

        <section className="st st-bottom" id="st-lagna" style={sky('lagna')}>
          <FitTitle lines={balance(ui.eventTitles.lagna, lang)} color={SCENES.lagna.titleLit} />
          <CoupleImg src={COUPLE.lagna} shot="medium" alt={ui.coupleAlt} />
          <div className="st-fog" style={fog(SCENES.lagna.floor, '54svh')} />
          <div className="st-copy">
            <CeremonyBilling ev={ev('lagna')} lang={lang} />
            <div style={{ ['--lamps' as string]: 1, marginTop: 28 }}>
              <Programme lang={lang} />
            </div>
          </div>
        </section>

        <section className="flow st-gallery" id="st-gallery" data-beat="gallery" aria-labelledby="h-gallery">
          <Gallery lang={lang} reduced sound={sound} />
        </section>

        <section className="st st-bottom" id="st-closing" style={sky('closing')}>
          <FitTitle lines={[ui.closingHeading]} color={C.pittal} />
          <CoupleImg src={COUPLE.closing} shot="medium" alt={ui.coupleAlt} />
          <div className="st-fog" style={fog(C.raat, '54svh')} />
          <div className="st-copy">
            <ClosingBilling lang={lang} reduced />
          </div>
        </section>

        <Recap lang={lang} />
        <Credits lang={lang} />
      </main>
      <End lang={lang} onReplay={onReplay} reduced still={COUPLE.closing} />
      <Toast />
    </div>
  )
}
