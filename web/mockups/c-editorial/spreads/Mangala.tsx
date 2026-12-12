// 2 Mangalacharan: the kumkum chandlo (or the owner's Ganesh, SLOT_GANESH), the shloka in the serif voice and the
// kuldevi line in kumkum. The dot is the stage's own element; this spread reserves its place.
import { COPY } from '@/data/invitationData'
import type { Lang } from '../data/copy'
import { SHOW_SLOTS, SLOTS, slotStyle } from '../slots'
import { Block } from '../ui/parts'

export function Mangala({ lang }: { lang: Lang }) {
  const c = COPY[lang]
  return (
    <section className="zone band mangala" aria-labelledby="h-mangala" style={{ justifyContent: 'center' }}>
      <h2 className="sr" id="h-mangala" tabIndex={-1}>
        {c.firstEyebrow}
      </h2>
      {SLOTS.ganesh ? (
        <img src={SLOTS.ganesh} alt="" width={72} height={72} style={{ width: 72, height: 72 }} />
      ) : SHOW_SLOTS ? (
        <div aria-hidden="true" style={slotStyle(72, 72)}>SLOT_GANESH</div>
      ) : null}
      <div className="dot-slot" data-dot-slot aria-hidden="true" />
      <Block id="mangala.shloka" as="p" className="b21 shloka">
        <span>{c.shlokaLine1}</span>
        <span>{c.shlokaLine2}</span>
      </Block>
      <Block id="mangala.kuldevi" as="p" className="b17 w6 kum">
        {c.kuldeviFull}
      </Block>
    </section>
  )
}
