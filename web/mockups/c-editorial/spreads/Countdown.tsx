// 6 Shubh din and the countdown, written as a sentence. Changed digits roll in their fixed cells once a second, only
// while this spread is on screen; screen readers get the same sentence once a minute.
import { useEffect, useState } from 'react'
import { COPY, HASTMELAP_ISO } from '@/data/invitationData'
import { countParts, countSentence, countState, sentence, splitDot, type Lang } from '../data/copy'
import { SHOW_SLOTS, SLOTS, slotStyle } from '../slots'
import type { Fit } from '../engine/fit'
import { Block, cellEm, Digits, FitLines, fitStyle } from '../ui/parts'

export function Countdown({ lang, active, fit }: { lang: Lang; active: boolean; fit?: Fit }) {
  const c = COPY[lang]
  const [now, setNow] = useState(() => Date.now())
  const [ticking, setTicking] = useState(false)
  useEffect(() => {
    if (!active) {
      setTicking(false)
      setNow(Date.now())
      return
    }
    let t = 0
    const tick = () => {
      setNow(Date.now())
      t = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5)
    }
    t = window.setTimeout(() => {
      setTicking(true)
      tick()
    }, 1000 - (Date.now() % 1000) + 5)
    return () => clearTimeout(t)
  }, [active])
  const st = countState(HASTMELAP_ISO, now)
  const minute = Math.floor(now / 60000)
  const [tithi1, tithi2] = splitDot(c.dateTithiFull)
  const [hm1, hm2] = splitDot(c.hastmelapNote)
  return (
    <>
      <section className="zone band count-band" aria-labelledby="h-count">
        <Block id="count.title" as="h2" className="xl" title id2="h-count" tabIndex={-1} style={fitStyle(fit, 56)}>
          <FitLines fit={fit} text={sentence(c.dateHeading, lang)} />
        </Block>
        <Block id="count.date" as="p" className="b17 w6" style={{ fontSize: 21, lineHeight: 1.45 }}>
          {c.dateBigLine}
        </Block>
        <Block id="count.sentence" as="p" className="ds">
          {st.kind === 'before' ? (
            <>
              <span aria-hidden="true" className={ticking ? 'ticking' : undefined} style={{ ['--cell' as string]: `${cellEm(lang, 660)}em` }}>
                {countParts(st.r, lang).map((p, i) =>
                  typeof p === 'string' ? (
                    <span key={i}>{p}</span>
                  ) : (
                    <b key={i}>
                      <Digits n={p.n} roll />
                    </b>
                  ),
                )}
              </span>
              <span className="sr" aria-live="off" key={minute}>
                {countSentence(st.r, lang)}
              </span>
            </>
          ) : st.kind === 'day' ? (
            c.dayOfMessage
          ) : (
            c.afterMessage
          )}
        </Block>
      </section>
      <div className="zone col col-stack">
        <Block id="count.col" className="col-stack">
          <div className="grp">
            <p className="b17 slate">{tithi1}</p>
            {tithi2 ? <p className="b17 slate">{tithi2}</p> : null}
          </div>
          <div className="grp">
            <p className="b17 w6">{hm1}</p>
            {hm2 ? <p className="b17 w6">{hm2}</p> : null}
          </div>
          {SLOTS.hands ? (
            <img src={SLOTS.hands} alt="" width={150} height={188} style={{ width: 150, height: 188, objectFit: 'cover' }} />
          ) : SHOW_SLOTS ? (
            <div aria-hidden="true" style={slotStyle(150, 188)}>SLOT_HANDS</div>
          ) : null}
        </Block>
      </div>
    </>
  )
}
