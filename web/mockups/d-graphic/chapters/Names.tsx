// The names, shared pixel for pixel by the welcome and the cover (spec 3): the blessing, the optional guest line, and
// આરવ / સંગ / પ્રિયા as haldi posters bleeding off opposite edges.
import { useMemo, type Ref } from 'react'
import { baselineFrac, inkTopIn, measure, overhang, place, stackClear, type Placed } from '../type/fit'
import { Poster } from '../type/Poster'
import type { Env } from '../env'

export interface NamesLayout {
  g: Placed
  b: Placed
  conjTop: number
  conjFs: number
  blessingTop: number
  guestTop: number
}

export function namesLayout(env: Env): NamesLayout {
  const { W, H, t, fam } = env
  const gTop = (env.guest ? 0.165 : 0.135) * H
  const gW = 0.8 * W
  const g = place(t.groom, fam, { w: gW, right: W + overhang(t.groom, 'right') * gW, inkTop: gTop })
  const bW = 0.86 * W
  const bl = -overhang(t.bride, 'left') * bW
  let b = place(t.bride, fam, { w: bW, left: bl, inkTop: g.inkB - 0.02 * H })
  const extra = stackClear({ text: t.groom, p: g }, { text: t.bride, p: b }, fam, 2)
  if (extra) b = place(t.bride, fam, { w: bW, left: bl, inkTop: b.inkT + extra })
  const conjFs = env.small ? 21 : 24
  // the conjunction's baseline sits 8 px above the groom line's ink bottom, and never on the bride line's matras
  const conjW = measure(t.conjunction, fam, 700, 'semi-expanded').adv * (conjFs / 100)
  const brideTop = inkTopIn({ text: t.bride, p: b }, fam, 16, 16 + conjW + 4)
  const conjBase = Math.min(g.inkB - 8, brideTop - 6)
  const conjTop = conjBase - baselineFrac(fam, 700, '110%') * conjFs
  return { g, b, conjTop, conjFs, blessingTop: 70, guestTop: 96 }
}

const cache = new Map<string, NamesLayout>()
/** Shared by the welcome and the cover, so both lay the names out once and in the same pixels. */
export function useNamesLayout(env: Env) {
  return useMemo(() => {
    const key = `${env.W}|${env.H}|${env.lang}|${env.fonts}|${env.guest}|${env.small}`
    let L = cache.get(key)
    if (!L) {
      L = namesLayout(env)
      cache.set(key, L)
    }
    return L
  }, [env.W, env.H, env.lang, env.fonts, env.guest]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function Names({
  env, L, groomRef, brideRef, headingLevel = 1, lineRefs,
}: {
  env: Env
  L: NamesLayout
  groomRef?: Ref<HTMLSpanElement>
  brideRef?: Ref<HTMLSpanElement>
  headingLevel?: 1 | 2
  lineRefs?: { blessing?: Ref<HTMLParagraphElement> }
}) {
  const { t, fam, lang } = env
  const blessing = lang === 'en' ? t.firstHeading : t.blessing
  const Tag = headingLevel === 1 ? 'h1' : 'h2'
  return (
    <>
      <p ref={lineRefs?.blessing} className="abs t-b" style={{ left: 16, top: L.blessingTop, fontWeight: 650, color: 'var(--chokha)' }}>
        {blessing}
      </p>
      {env.guest ? (
        <p className="abs t-h" style={{ left: 16, top: L.guestTop, color: 'var(--chokha)' }}>
          {t.guestPrefix} {env.guest},
        </p>
      ) : null}
      <Tag aria-label={t.coupleLine} style={{ margin: 0 }}>
        <Poster ref={groomRef} text={t.groom} p={L.g} fam={fam} anchor="right" W={env.W} style={{ color: 'var(--haldi)' }} whole />
        <span
          aria-hidden="true"
          className="abs"
          style={{ left: 16, top: L.conjTop, fontSize: L.conjFs, lineHeight: 1, fontWeight: 700, fontStretch: '110%', color: 'var(--chokha)', whiteSpace: 'nowrap' }}
        >
          {t.conjunction}
        </span>
        <Poster ref={brideRef} text={t.bride} p={L.b} fam={fam} style={{ color: 'var(--haldi)' }} whole />
      </Tag>
    </>
  )
}
