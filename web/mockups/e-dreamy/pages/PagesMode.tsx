// Pages mode (spec 15): the reduced-motion, no-WebGL2 and landscape story, a calm paginated kankotri designed in its
// own right. Each beat is a full-height section painted with a static CSS version of its world (the same stops as the
// shader), its halo and its mist; the couple is a plain <img> in that beat's outfit. No veil, tilt, focus pull,
// parallax, snap or lantern motion: ceremonies change at section boundaries by plain scrolling.
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { COUPLE } from '../../_shared/kit'
import { INTRO } from '../../_shared/intro'
import { ANCHORS } from '../anchors'
import { blessingOf, eventOf, NEW, stripParens } from '../copy'
import { CEREMONIES, type CeremonyId } from '../story/beats'
import { cssSky, WORLDS, type World } from '../worlds'
import { DateMark, DetailFacts, FamilyBlock, HostsLists, Lamps, Shloka, ShubhDin, Title, dateLine } from '../ui/content'
import { Countdown } from '../ui/Countdown'
import { Deck } from '../ui/Deck'

const WORLD_OF: Record<CeremonyId, World> = { pithi: WORLDS.pithi, sangeet: WORLDS.sangeet, satak: WORLDS.satak, lagna: WORLDS.lagna }
const FIG_OF: Record<CeremonyId, string> = { pithi: COUPLE.pithi, sangeet: COUPLE.sangeet, satak: COUPLE.satak, lagna: COUPLE.lagna }

function useVp() {
  const [vp, setVp] = useState(() => ({ W: document.documentElement.clientWidth || innerWidth, H: innerHeight }))
  useEffect(() => {
    const f = () => setVp({ W: document.documentElement.clientWidth || innerWidth, H: innerHeight })
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [])
  return vp
}

function Page({ world, children, couple, alt, label, minH = '100svh', coupleTop = 0.22, cer = '' }: { world: World; children: ReactNode; couple?: string; alt?: string; label?: string; minH?: string; coupleTop?: number; cer?: string }) {
  const { W, H } = useVp()
  const Hb = 0.62 * H
  const Bw = (Hb * 1220) / 1514
  // the couple stands below the title block, never under it (QA: the two-line Sangeet title put its gloss on the
  // safa); measured after the fonts load and on resize
  const ref = useRef<HTMLElement>(null)
  const [skyB, setSkyB] = useState(0)
  useLayoutEffect(() => {
    if (!couple) return
    const m = () => {
      const sec = ref.current
      const sky = sec?.querySelector<HTMLElement>('.pg-sky')
      if (sec && sky) setSkyB(sky.getBoundingClientRect().bottom - sec.getBoundingClientRect().top)
    }
    m()
    document.fonts?.ready.then(m)
    addEventListener('resize', m)
    return () => removeEventListener('resize', m)
  }, [couple, W, H])
  const top = Math.max(coupleTop * H, skyB ? skyB + 12 : 0)
  const hx = W / 2
  const style = {
    minHeight: minH,
    background: cssSky(world, W, H, [hx, top + 0.34 * Hb, 0.34 * Hb, 0.42 * Hb]),
    '--mist-top': world.mistTop,
    '--mist-bot': world.mistBot,
  } as CSSProperties
  const night = world.ink === 'night'
  return (
    <section ref={ref} className={`pg${night ? ' night' : ''}`} style={style} aria-label={label} data-band={world.top} data-ink={night ? 'night' : 'day'} data-cer={cer}>
      {couple && <img className="pg-couple" src={couple} alt={alt ?? ''} loading="lazy" decoding="async" style={{ width: Bw, height: Hb, top, left: W / 2 - ANCHORS.hands[0] * Bw }} />}
      <div className="pg-content">{children}</div>
    </section>
  )
}

function IntroPage({ lang, who }: { lang: LangCode; who: 'groom' | 'bride' }) {
  const p = INTRO[lang][who]
  const L = INTRO[lang].labels
  const { W, H } = useVp()
  const a = ANCHORS[who]
  const k = (0.105 * H) / (a.faceH * 1514)
  const bw = 760 * k
  const bh = 1514 * k
  const cutX = who === 'groom' ? 0.337 * W : 0.663 * W
  const left = cutX - a.cutU * bw
  const top = 0.4 * H - a.face[1] * bh
  const feather = who === 'groom' ? `linear-gradient(90deg, transparent ${a.cutU * 100}%, #000 ${(a.cutU + 0.06) * 100}%)` : `linear-gradient(90deg, #000 ${(a.cutU - 0.06) * 100}%, transparent ${a.cutU * 100}%)`
  // a standing curtain of light, not a flat stripe (QA): a wide soft edge toward the person, soft vertical folds and
  // a brighter hem, all gradients (no drawing)
  const folds = 'repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0.5) 14px, rgba(255,255,255,0) 30px, rgba(240,226,236,0.28) 44px, rgba(255,255,255,0) 58px)'
  const edge = 42
  const curtain: CSSProperties =
    who === 'groom'
      ? { left: 0, width: cutX + edge, background: `${folds}, linear-gradient(90deg, rgba(255,246,224,0.9) 0%, rgba(255,248,241,0.94) calc(100% - ${edge + 8}px), rgba(255,252,246,1) calc(100% - ${edge}px), rgba(255,246,224,0) 100%)` }
      : { left: cutX - edge, right: 0, background: `${folds}, linear-gradient(90deg, rgba(255,246,224,0) 0%, rgba(255,252,246,1) ${edge}px, rgba(255,248,241,0.94) ${edge + 8}px, rgba(255,246,224,0.9) 100%)` }
  return (
    <section
      className="pg"
      style={{ minHeight: '100svh', background: cssSky(WORLDS.dawn, W, H, [left + a.face[0] * bw, 0.42 * H, 0.2 * bh, 0.26 * bh]), '--mist-top': WORLDS.dawn.mistTop, '--mist-bot': WORLDS.dawn.mistBot } as CSSProperties}
      aria-labelledby={`pg-h-${who}`}
      data-band={WORLDS.dawn.top}
      data-ink="day"
      data-cer=""
    >
      <img className="pg-couple" src={p.image} alt={NEW[lang].introAlt(p.prefix, p.name, p.profession)} loading="lazy" style={{ width: bw, height: bh, left, top, WebkitMaskImage: feather, maskImage: feather }} />
      <div className="pg-curtain" style={curtain} aria-hidden="true" />
      <div className="pg-content">
        <h3 id={`pg-h-${who}`} className="lead-lockup pg-sky">
          <span className="t-prefix">{p.prefix}</span>
          <span className="t-lead" style={{ '--fs': W < 380 ? '72px' : '84px' } as CSSProperties}>
            {p.name}
          </span>
        </h3>
        <div className="pg-foot pg-intro-foot">
        <div className="col">
          <p className="t-heading" style={{ fontWeight: 420 }}>
            {p.profession}
          </p>
          <p className="t-body" style={{ marginTop: 6 }}>
            <span className="ink-2">{L.hobbies}: </span>
            <span className="t-fact">
              {p.hobbies.map((h, i) => (
                <Fragment key={h}>
                  <span className="nowrap">{h}</span>
                  {i < p.hobbies.length - 1 ? ', ' : ''}
                </Fragment>
              ))}
            </span>
          </p>
          <p className="t-body" style={{ marginTop: 10 }}>
            {p.logline}
          </p>
          <p className="t-small ink-2" style={{ marginTop: 22 }}>
            {L.traits}
          </p>
          <ul className="traits" style={{ paddingTop: 8 }}>
            {p.traits.map((t) => (
              <li key={t} className="trait t-body">
                {t}
              </li>
            ))}
          </ul>
        </div>
        </div>
      </div>
    </section>
  )
}

/** The page under the top bar sets the bar's band colour, its ink (day or night) and its ceremony label. */
function useBarBand() {
  useEffect(() => {
    const html = document.documentElement
    let io: IntersectionObserver | null = null
    const setup = () => {
      io?.disconnect()
      // the line just under the pills
      const y = Math.round((document.querySelector('header[data-bar]')?.getBoundingClientRect().bottom ?? 56) + 6)
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue
            const el = e.target as HTMLElement
            html.style.setProperty('--pg-band', el.dataset.band || '#d6cff3')
            const ink = el.dataset.ink === 'night' ? 'night' : 'day'
            html.dataset.ink = ink
            const bar = document.querySelector<HTMLElement>('header[data-bar]')
            if (bar) {
              bar.dataset.ink = ink
              bar.dataset.cer = el.dataset.cer ?? ''
            }
          }
        },
        { rootMargin: `-${y}px 0px -${Math.max(0, innerHeight - y - 1)}px 0px` },
      )
      document.querySelectorAll('[data-band]').forEach((el) => io!.observe(el))
    }
    setup()
    addEventListener('resize', setup)
    return () => {
      io?.disconnect()
      removeEventListener('resize', setup)
      html.style.removeProperty('--pg-band')
    }
  }, [])
}

export function PagesMode({ lang, guest, footer }: { lang: LangCode; guest: string | null; footer: ReactNode }) {
  useBarBand()
  const c = COPY[lang]
  const n = NEW[lang]
  const intro = INTRO[lang]
  const shubh = lang === 'hi' ? 'शुभ' : lang === 'en' ? 'Shubh' : 'શુભ'
  const labh = lang === 'hi' ? 'लाभ' : lang === 'en' ? 'Labh' : 'લાભ'
  return (
    <main className="pages" id="story">
      <div className="pg-band" aria-hidden="true" />
      <Page world={WORLDS.dawn} couple={COUPLE.hero} alt={n.coupleAlt(c.coupleLine, eventOf(lang, 'lagna').title)} coupleTop={0.25}>
        <div className="pg-sky">
          <p className="t-body">{blessingOf(lang)}</p>
          {guest && (
            <p className="t-body" style={{ marginTop: 6 }}>
              {c.guestPrefix} {guest},
            </p>
          )}
          <h1 className="t-names" style={{ marginTop: 8 }}>
            {c.groom}
            <span className="t-conj">{c.conjunction}</span>
            {c.bride}
          </h1>
        </div>
        <div className="pg-foot">
          <p className="t-heading cover-date">{dateLine(lang)}</p>
        </div>
      </Page>
      <Page world={WORLDS.dawn} label={c.firstEyebrow}>
        <div className="pg-center col">
          <div className="mangal-row" aria-hidden="true">
            <span className="t-heading kumkum">{shubh}</span>
            <span className="first-light" style={{ opacity: 1 }} />
            <span className="t-heading kumkum">{labh}</span>
          </div>
          <Shloka lang={lang} lines={false} />
          <p className="t-body" style={{ marginTop: 20 }}>
            {c.kuldeviFull}
          </p>
        </div>
      </Page>
      <div className="pg-heading" data-band="#d6cff3" data-ink="day" data-cer="">
        <h2 className="t-title" style={{ '--fs': '48px' } as CSSProperties}>
          {intro.heading}
        </h2>
      </div>
      <IntroPage lang={lang} who="groom" />
      <IntroPage lang={lang} who="bride" />
      <Page world={WORLDS.dawn} couple={COUPLE.hero} alt={c.coupleLine} label={c.coupleHeading} coupleTop={0.12}>
        <div className="pg-foot pg-foot-high">
          <FamilyBlock lang={lang} who="groom" align="right" />
          <div style={{ height: 28 }} />
          <FamilyBlock lang={lang} who="bride" align="left" />
        </div>
      </Page>
      <Page world={WORLDS.dawn} label={n.galleryHeading} minH="auto">
        <div className="pg-gallery">
          <h2 className="t-heading" style={{ textAlign: 'center', marginBottom: 12 }}>
            {n.galleryHeading}
          </h2>
          <Deck lang={lang} mounted plain reduced />
        </div>
      </Page>
      <Page world={WORLDS.shubh} label={c.dateHeading}>
        <div className="pg-center">
          <ShubhDin lang={lang} countdown={<Countdown lang={lang} active />} lines={false} />
        </div>
      </Page>
      {CEREMONIES.map((id) => {
        const ev = eventOf(lang, id)
        const night = WORLD_OF[id].ink === 'night'
        return (
          <Page key={id} world={WORLD_OF[id]} couple={FIG_OF[id]} alt={n.coupleAlt(c.coupleLine, ev.title)} label={ev.title} coupleTop={0.2} cer={id}>
            <div className="pg-sky">
              <Title lang={lang} id={`h-${id}`} text={ev.title} sub={stripParens(ev.subtitle)} />
            </div>
            <div className="pg-foot pg-foot-high">
              {/* the date mark leads here too: the date and time are the facts a guest needs first */}
              <DateMark lang={lang} ev={ev} />
              <div style={{ marginTop: 18 }}>
                <DetailFacts lang={lang} ev={ev} night={night} lines={false} when={false} />
              </div>
              {id === 'lagna' && (
                <div style={{ marginTop: 26 }} className="sheet-lamps">
                  <Lamps lang={lang} ev={ev} />
                </div>
              )}
            </div>
          </Page>
        )
      })}
      <Page world={WORLDS.hosts} couple={COUPLE.lagna} alt={c.coupleLine} label={n.familyHeading} coupleTop={0.16}>
        <div className="pg-sky">
          <h2 className="t-heading">{n.familyHeading}</h2>
        </div>
        <div className="pg-foot pg-foot-high">
          <HostsLists lang={lang} lines={false} />
          <div className="col" style={{ marginTop: 32 }}>
            <p className="t-heading">{c.tahukoMessage}</p>
            <p className="t-small ink-2" style={{ marginTop: 8 }}>
              {c.tahukoNames}
            </p>
          </div>
        </div>
      </Page>
      <Page world={WORLDS.closing} couple={COUPLE.closing} alt={c.coupleLine} label={n.closingHeading} coupleTop={0.2}>
        <div className="pg-sky">
          <h2 className="t-close">{n.closingHeading}</h2>
        </div>
      </Page>
      <div className="pg-final" data-band="#fdf0ee" data-ink="day" data-cer="">
        {footer}
      </div>
    </main>
  )
}
