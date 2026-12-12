// 13 The closing poster (W8 top): પધારશોજી fitted and breathing in, the closing blessing in the serif voice, above the
// couple in the HERO pose and their reception outfit.
import { COPY } from '@/data/invitationData'
import { sentence, type Lang } from '../data/copy'
import type { Fit } from '../engine/fit'
import { Block, FitLines, fitStyle } from '../ui/parts'

export function Closing({ lang, fit }: { lang: Lang; fit?: Fit }) {
  const c = COPY[lang]
  return (
    <section className="zone close-zone" aria-labelledby="h-closing" data-close-zone>
      <Block id="close.title" as="h2" className="xl" title id2="h-closing" tabIndex={-1} style={fitStyle(fit)}>
        <FitLines fit={fit} text={sentence(c.closingHeading, lang)} />
      </Block>
      <Block id="close.blessing" as="p" className="b21">
        {c.closingBlessing}
      </Block>
    </section>
  )
}
