// The invisible track: one <section> per chapter (its real heading and text, in story order) with the snap markers.
// Each section's text frames are position: fixed children that the clock shows and hides; titles are wiped and
// uncovered by the veil's edges through CSS masks. Screen readers get every word, in order, at all times.
import { memo } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { INTRO } from '../../_shared/intro'
import { blessingOf, eventOf, NEW, stripParens } from '../copy'
import { CH, CEREMONIES, ORDER, RESTS, TRACK, g, type CeremonyId } from '../story/beats'
import { SCENE_MODE } from '../story/scenes'
import { DateMark, DetailFacts, FamilyBlock, HostsLists, I, IntroCredits, Lamps, Shloka, ShubhDin, Title, TraitGroup, dateLine, traitGroups } from './content'
import { Countdown } from './Countdown'
import { Deck } from './Deck'

const NIGHT: Record<CeremonyId, boolean> = { pithi: false, sangeet: true, satak: false, lagna: true }

function Intro({ lang, who }: { lang: LangCode; who: 'groom' | 'bride' }) {
  const intro = INTRO[lang]
  const p = intro[who]
  const groups = traitGroups(p.traits)
  const cap = who === 'groom' ? 'groom' : 'bride'
  return (
    <>
      <div className="frame f-sky masked" data-frame={`${cap}Name`}>
        <div className="mk">
          <h3 id={`h-${who}`} className="lead-lockup ln">
            <span className="t-prefix">{p.prefix}</span>
            <span className="t-lead" data-fit="lead">
              {p.name}
            </span>
          </h3>
        </div>
      </div>
      <p className="sr-only">{NEW[lang].introAlt(p.prefix, p.name, p.profession)}</p>
      <div className="frame" data-frame={`${cap}A`} data-mist="intro">
        <IntroCredits lang={lang} who={who} />
      </div>
      <div className="frame" data-frame={`${cap}TraitsHead`} data-mist="intro">
        <p className="t-small ink-2 ln col" aria-hidden="true">
          {intro.labels.traits}
        </p>
      </div>
      {groups.map((grp, k) => (
        <div key={k} className="frame" data-frame={`${cap}T${k}`} data-mist="intro">
          <TraitGroup items={grp} />
        </div>
      ))}
      <ul className="sr-only" aria-label={intro.labels.traits}>
        {p.traits.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </>
  )
}

function Ceremony({ lang, id }: { lang: LangCode; id: CeremonyId }) {
  const ev = eventOf(lang, id)
  const n = NEW[lang]
  const c = COPY[lang]
  const night = NIGHT[id]
  const ink = night ? 'night' : 'day'
  return (
    <>
      <div className={`frame f-sky${id === 'lagna' ? '' : ' masked'}`} data-frame={`${id}Title`} data-ink={ink}>
        <div className="mk">
          <Title lang={lang} id={`h-${id}`} text={ev.title} sub={stripParens(ev.subtitle)} />
        </div>
      </div>
      <p className="sr-only">{n.coupleAlt(c.coupleLine, ev.title)}</p>
      {/* the Lagna has its arrival facts too (QA: its first rest left the bottom quarter empty, unlike the others) */}
      <div className="frame" data-frame={`${id}Arrive`} data-mist="arrive" data-ink={ink}>
        <DateMark lang={lang} ev={ev} />
      </div>
      <div className="frame" data-frame={`${id}Details`} data-mist={`${id}Details`} data-ink={ink}>
        <DetailFacts lang={lang} ev={ev} night={night} />
      </div>
      {id === 'lagna' && (
        <div className="frame" data-frame="lamps" data-mist="lamps" data-ink="night">
          <Lamps lang={lang} ev={ev} />
        </div>
      )}
    </>
  )
}

/** Memoised: the story re-renders only for a language change or its first full mount, never while scrolling (QA,
 *  12 Dec: every App state change re-rendered all of it, 40-58 ms on a 4x-slowed CPU at the chapter boundaries). */
export const Story = memo(function Story({ lang, guest, reduced, full }: { lang: LangCode; guest: string | null; reduced: boolean; full: boolean }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const intro = INTRO[lang]
  const sec = (len: number) => ({ height: `${len}svh` })
  const shubh = lang === 'hi' ? 'शुभ' : lang === 'en' ? 'Shubh' : 'શુભ'
  const labh = lang === 'hi' ? 'लाभ' : lang === 'en' ? 'Labh' : 'લાભ'
  const lagnaTitle = eventOf(lang, 'lagna').title
  return (
    <main className="track" id="story" style={{ height: `${TRACK + 100}svh` }}>
      {/* E's own snap rests only in free scrolling (stage 3: the scroll models snap on the engine's markers) */}
      {full && SCENE_MODE === 'free' && ORDER.flatMap((id) => RESTS[id].map((r) => <i key={`${id}-${r}`} className="snap" data-snap={g(id, r)} aria-hidden="true" />))}
      {full && SCENE_MODE === 'free' && <i className="snap" data-snap-final="" aria-hidden="true" />}

      {/* 1 cover */}
      <section data-ch="cover" style={sec(CH.cover.len)} aria-labelledby="h-cover">
        <div className="frame f-cover f-bless" data-frame="bless" data-on="1">
          <p className="t-body ln">{blessingOf(lang)}</p>
        </div>
        <div className="frame f-cover f-names" data-frame="names" data-on="1">
          {guest && (
            <p className="t-body ln" style={{ position: 'absolute', left: 0, right: 0, top: -34 }}>
              {c.guestPrefix} {guest},
            </p>
          )}
          <h1 id="h-cover" className="t-names ln">
            <span className="names">
              {c.groom}
              <span className="t-conj">{c.conjunction}</span>
              {c.bride}
            </span>
          </h1>
        </div>
        <div className="frame" data-frame="coverMist" data-mist="cover" data-on="1">
          <p className="t-heading cover-date ln" style={I(1)}>
            {dateLine(lang)}
          </p>
        </div>
        <p className="sr-only">{n.coupleAlt(c.coupleLine, lagnaTitle)}</p>
      </section>

      {full && (
        <>
      {/* 2 Mangalacharan */}
      <section data-ch="mangal" style={sec(CH.mangal.len)} aria-labelledby="h-mangal">
        <h2 id="h-mangal" className="sr-only">
          {c.firstEyebrow}
        </h2>
        <div className="frame mangal" data-frame="mangal" data-mist="mangal">
          {/* wow pass: the first light's rays descend through the shloka to a pool of light on the mist */}
          <span className="rays" data-rays="" aria-hidden="true" />
          <div className="mangal-row" aria-hidden="true">
            <span className="t-heading kumkum ln" style={I(5)}>
              {shubh}
            </span>
            <span className="first-light" data-first-light="" />
            <span className="t-heading kumkum ln" style={I(5)}>
              {labh}
            </span>
          </div>
          <div className="col">
            <Shloka lang={lang} />
          </div>
          <p className="t-body ln kuldevi col" style={I(8)}>
            {c.kuldeviFull}
          </p>
        </div>
      </section>

      {/* 3-4 the groom and the bride */}
      <section data-ch="groom" style={sec(CH.groom.len)} aria-labelledby="h-intro">
        <div className="frame f-sky" data-frame="introHeading">
          <h2 id="h-intro" className="t-title ln" data-fit="title">
            <span>{intro.heading}</span>
          </h2>
        </div>
        <Intro lang={lang} who="groom" />
      </section>
      <section data-ch="bride" style={sec(CH.bride.len)} aria-labelledby="h-bride">
        <Intro lang={lang} who="bride" />
      </section>

      {/* 5 couple and families */}
      <section data-ch="families" style={sec(CH.families.len)} aria-labelledby="h-families">
        {/* the chapter's title stands in the sky like a ceremony's; while the mist hands the solo back as the couple,
            two lights and the couple's names rest under it (QA stage 2: that frame read as empty fog) */}
        <div className="frame f-sky" data-frame="familiesHead">
          <h2 id="h-families" className="t-title ln" data-fit="title">
            <span>{c.coupleHeading}</span>
          </h2>
        </div>
        <div className="frame f-card" data-frame="familiesCard" aria-hidden="true">
          <p className="card-name ln">
            <span className="fam-prefix">{c.groomPrefix}</span>
            {c.groom}
          </p>
          <span className="card-lights ln" style={I(1)}>
            <i />
            <i />
          </span>
          <p className="card-name ln" style={I(2)}>
            <span className="fam-prefix">{c.bridePrefix}</span>
            {c.bride}
          </p>
        </div>
        <div className="frame" data-frame="groomFamily" data-mist="families">
          <FamilyBlock lang={lang} who="groom" align="right" />
        </div>
        <div className="frame" data-frame="brideFamily" data-mist="families">
          <FamilyBlock lang={lang} who="bride" align="left" />
        </div>
      </section>

      {/* 6 gallery */}
      <section data-ch="gallery" style={sec(CH.gallery.len)} aria-labelledby="h-gallery">
        <div className="frame" data-frame="galleryHead" data-mist="gallery">
          <h2 id="h-gallery" className="t-heading ln">
            {n.galleryHeading}
          </h2>
        </div>
        <div className="frame" data-frame="gallery" data-mist="galleryDeck" data-qa="deck" data-scenes-notap="">
          <div className="deck" data-deck="">
            <Deck lang={lang} reduced={reduced} />
          </div>
        </div>
      </section>

      {/* 7 shubh din and the countdown */}
      <section data-ch="shubh" style={sec(CH.shubh.len)} aria-labelledby="h-shubh">
        <div className="frame" data-frame="shubh" data-mist="shubh">
          <ShubhDin lang={lang} countdown={<Countdown lang={lang} />} />
        </div>
      </section>

      {/* 8-11 the ceremonies */}
      {CEREMONIES.map((id) => (
        <section key={id} data-ch={id} style={sec(CH[id].len)} aria-labelledby={`h-${id}`}>
          <Ceremony lang={lang} id={id} />
        </section>
      ))}

      {/* 12 hosts and the kids' line */}
      <section data-ch="hosts" style={sec(CH.hosts.len)} aria-labelledby="h-hosts">
        <div className="frame" data-frame="hosts" data-mist="hosts" data-ink="night">
          {/* the hosts' chapter has a title like every other chapter of people and ceremonies (stage 2) */}
          <h2 id="h-hosts" className="t-title ln f-sky-fixed" data-fit="title">
            <span>{n.familyHeading}</span>
          </h2>
          <HostsLists lang={lang} />
        </div>
        <h2 className="sr-only">{c.tahukoTitle}</h2>
        <div className="frame" data-frame="kids" data-mist="kids" data-ink="night">
          <div className="col">
            <p className="t-heading ln">{c.tahukoMessage}</p>
            <p className="t-small ink-2 ln" style={{ ...I(1), marginTop: 8 }}>
              {c.tahukoNames}
            </p>
          </div>
        </div>
      </section>

      {/* 13 closing (the final block follows in normal flow) */}
      <section data-ch="closing" style={sec(CH.closing.len)} aria-labelledby="h-closing">
        <div className="frame f-sky masked" data-frame="closeTitle">
          <div className="mk">
            <h2 id="h-closing" className="t-close ln" data-fit="close">
              {n.closingHeading}
            </h2>
          </div>
        </div>
      </section>
        </>
      )}
    </main>
  )
})
