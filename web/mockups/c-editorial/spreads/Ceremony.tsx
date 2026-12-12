// 7-10 One ceremony per spread (W3): the fitted word fills the top band, then the subtitle and one human line; the
// schedule sits small and exact in the column beside the couple. The Lagna is the ink spread, with its four
// sub-timings in a 2x2 grid and a kumkum-lit dot on the Hastmelap.
import { buildIcsDownload, COPY, type EventItem } from '@/data/invitationData'
import { actions, dropBrackets, HUMAN, keep, splitDash, UI, type Lang } from '../data/copy'
import type { Fit } from '../engine/fit'
import { SHOW_SLOTS, SLOTS, slotStyle } from '../slots'
import { Block, FitLines, fitStyle, notify, Pill } from '../ui/parts'

function Pills({ lang, ev }: { lang: Lang; ev: EventItem }) {
  const c = COPY[lang]
  const a = actions(lang)
  const desc = ev.id === 'lagna' ? `${dropBrackets(ev.subtitle)}. ${c.hastmelapNote.replace(' · ', ' ')}` : dropBrackets(ev.subtitle)
  return (
    <>
      <Pill href={ev.mapUrl}>{UI.map[lang]}</Pill>
      <Pill
        onClick={() => {
          buildIcsDownload(ev.title, ev.startISO, ev.endISO, `${ev.venueName}, ${ev.address}`, desc)
          notify(UI.calendarSaved[lang])
        }}
      >
        {a.calendar}
      </Pill>
    </>
  )
}

export function Ceremony({ lang, ev, fit }: { lang: Lang; ev: EventItem; fit?: Fit }) {
  const id = ev.id
  const dark = id === 'lagna'
  const venue = splitDash(ev.venueName)
  const spot = SLOTS.spot[id]
  return (
    <section className={dark ? 'on-ink' : undefined} aria-labelledby={`h-${id}`} data-cer={id}>
      <div className="zone band cer-band" data-band={id}>
        <Block id={`${id}.title`} as="h2" className="xl" title id2={`h-${id}`} tabIndex={-1} style={fitStyle(fit)}>
          <FitLines fit={fit} text={ev.title} />
        </Block>
        <Block id={`${id}.sub`} as="p" className="b17 w5 slate sub">
          {dropBrackets(ev.subtitle)}
        </Block>
        <Block id={`${id}.human`} as="p" className="b21 human">
          {HUMAN[id][lang]}
        </Block>
        {ev.subTimings ? (
          <Block id="lagna.times" as="dl" className="times b17">
            {ev.subTimings.map((s, i) => (
              <div key={s.label}>
                <dt className="s15 slate">
                  {s.label}
                  {i === 1 ? <span className="mark" aria-hidden="true" /> : null}
                </dt>
                {/* Set as text, flush with its label: fixed digit cells indented the times and doubled the spaces
                    (QA); these numbers never change, so they need no cells. */}
                <dd className="w6">{s.time}</dd>
              </div>
            ))}
          </Block>
        ) : null}
      </div>
      <div className="zone col col-stack" data-fitcol={id}>
        <Block id={`${id}.col`} className="col-stack">
          <div className="grp">
            <p className="b17 w6">{ev.dateLabel}</p>
            <p className="b17 w6">{ev.timeLabel}</p>
          </div>
          <div className="grp">
            {venue.map((v) => (
              <p className="b17 w6" key={v}>
                {keep(v)}
              </p>
            ))}
            <p className="s15 slate" style={{ marginTop: 2 }}>
              {keep(ev.address)}
            </p>
          </div>
          <p className="s15">{ev.dressCode}</p>
          {spot ? (
            <img src={spot} alt="" width={88} height={88} style={{ width: 88, height: 88, objectFit: 'contain' }} />
          ) : SHOW_SLOTS ? (
            <div aria-hidden="true" style={slotStyle(88, 88)}>{`SLOT_SPOT_${id.toUpperCase()}`}</div>
          ) : null}
        </Block>
        <Block id={`${id}.pills`} className="pills">
          <Pills lang={lang} ev={ev} />
        </Block>
      </div>
      <Block id={`${id}.pillsrow`} className={`zone pills pills-row ${dark ? 'on-ink' : ''}`}>
        <Pills lang={lang} ev={ev} />
      </Block>
    </section>
  )
}
