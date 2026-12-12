// 11 Hosts and the kids' tahuko: rest A names the inviting family by role, rest B is the children's line in their own
// words, quotes hung into the margin.
import { COPY } from '@/data/invitationData'
import { dropLeadDash, sentence, type Lang } from '../data/copy'
import type { Fit } from '../engine/fit'
import { Block, FitLines, fitStyle } from '../ui/parts'

function Role({ title, names }: { title: string; names: string[] }) {
  return (
    <>
      <p className="s15 slate role">{title}</p>
      <ul className="b17 w5">
        {names.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </>
  )
}

export function HostsA({ lang, fit }: { lang: Lang; fit?: Fit }) {
  const c = COPY[lang]
  return (
    <section aria-labelledby="h-hosts">
      <div className="zone band hosts" data-hosts-band>
        <Block id="hostsA.title" as="h2" className="xl" title id2="h-hosts" tabIndex={-1} style={fitStyle(fit, 56)}>
          <FitLines fit={fit} text={sentence(c.familyHeading, lang)} />
        </Block>
        <Block id="hostsA.nim">
          <Role title={c.nimantrakTitle} names={c.nimantrak} />
        </Block>
        <Block id="hostsA.dar">
          <Role title={c.darshanabhilashiTitle} names={c.darshanabhilashi} />
        </Block>
        <Block id="hostsA.mos" className="mos-band">
          <Role title={c.mosalTitle} names={c.mosal} />
        </Block>
      </div>
      <div className="zone col hosts">
        <Block id="hostsA.moscol" className="mos-col">
          <Role title={c.mosalTitle} names={c.mosal} />
        </Block>
      </div>
    </section>
  )
}

export function HostsB({ lang }: { lang: Lang }) {
  const c = COPY[lang]
  return (
    <div className="zone band tahuko">
      <Block id="hostsB.quote" as="p" className="dm q" aria-label={`${c.tahukoTitle}: ${c.tahukoMessage}`}>
        {c.tahukoMessage}
      </Block>
      <Block id="hostsB.names" as="p" className="b17s slate">
        {dropLeadDash(c.tahukoNames)}
      </Block>
    </div>
  )
}
