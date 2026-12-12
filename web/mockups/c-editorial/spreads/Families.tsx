// 5 Couple and families (stage 2: a designed spread, not a document). Two rests, the groom's family then the bride's,
// each set like a magazine profile across both zones:
//   band   - the family's name as the spread's one huge word (પટેલ પરિવાર), fitted and breathing in;
//            then the person (ચિ. આરવ) and, under the relation in slate, the parents in a larger semibold;
//   column - beside the couple, the lineage: the grandparents under their relation, then the native place and the
//            present home as a two-column fact row.
import { COPY } from '@/data/invitationData'
import { familyWord, keep, lineageParts, placeParts, type Lang } from '../data/copy'
import type { Fit } from '../engine/fit'
import { Block, FitLines, fitStyle } from '../ui/parts'

export function familyTitle(lang: Lang, side: 'A' | 'B') {
  const c = COPY[lang]
  const g = side === 'A'
  return familyWord(g ? c.groomParents : c.brideParents, lang) ?? `${g ? c.groomPrefix : c.bridePrefix} ${g ? c.groomFull : c.brideFull}`
}

export function Family({ lang, side, fit }: { lang: Lang; side: 'A' | 'B'; fit?: Fit }) {
  const c = COPY[lang]
  const g = side === 'A'
  const k = g ? 'famA' : 'famB'
  const lin = lineageParts(g ? c.groomGrandparents : c.brideGrandparents)
  const place = placeParts(g ? c.groomPlace : c.bridePlace)
  const title = familyTitle(lang, side)
  return (
    <section aria-labelledby={`h-${k}`}>
      {g ? (
        <h2 className="sr" id="h-families" tabIndex={-1}>
          {c.coupleHeading}
        </h2>
      ) : null}
      <div className="zone band fam">
        <Block id={`${k}.title`} as="h3" className="xl" title id2={`h-${k}`} style={fitStyle(fit, 72)}>
          <FitLines fit={fit} text={title} />
        </Block>
        <Block id={`${k}.name`} as="p" className="fam-who">
          <span className="pre">{g ? c.groomPrefix : c.bridePrefix}</span> {g ? c.groomFull : c.brideFull}
        </Block>
        <Block id={`${k}.parents`} as="p" className="fam-par">
          <span className="s15 slate lbl">{g ? c.groomParentsLabel : c.brideParentsLabel}</span>
          <span className="v">{keep(g ? c.groomParents : c.brideParents)}</span>
        </Block>
      </div>
      <div className="zone col fam-col">
        <Block id={`${k}.grand`} as="p" className="fam-lin">
          {lin.label ? <span className="s15 slate lbl">{lin.label}</span> : null}
          <span className="v">{lin.value}</span>
        </Block>
        <Block id={`${k}.place`} as="dl" className="fam-place">
          {place.map((p, i) => (
            <div key={i}>
              {p.label ? <dt className="s15 slate">{p.label}</dt> : null}
              <dd>{p.value}</dd>
            </div>
          ))}
        </Block>
      </div>
    </section>
  )
}
