// Chapter 11, the host families and the kids' tahuko (spec 4): the families set straight onto the house field, role
// titles in haldi, and the bal tahuko as a chokha sticker that wiggles when tapped.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { place, stackClear, type Placed } from '../type/fit'
import { Poster, popPoster, settlePoster } from '../type/Poster'
import { squash, stamp } from '../ui/bits'
import { PAL } from '../palette'
import { engine } from '../engine'
import { gsap } from 'gsap'
import type { Env } from '../env'

export function Hosts({ env }: { env: Env }) {
  const { W, H, t, fam } = env
  // The heading as a two-line poster (નિમંત્રક / પરિવાર), like every other page's giant type, when the families and
  // the tahuko still fit under it; otherwise one line (long English names on a small phone).
  const [two, setTwo] = useState(true)
  const sp = t.familyHeading.indexOf(' ')
  const stacked = two && sp > 0
  const P = useMemo((): { a: Placed; b: Placed | null; l1: string; l2: string } => {
    if (!stacked) return { a: place(t.familyHeading, fam, { w: W - 32, capH: 0.1 * H, left: 16, inkTop: 64 }), b: null, l1: '', l2: '' }
    const l1 = t.familyHeading.slice(0, sp)
    const l2 = t.familyHeading.slice(sp + 1)
    const a = place(l1, fam, { w: W - 32, capH: 0.13 * H, left: 16, inkTop: 64 })
    let b = place(l2, fam, { w: W - 32, capH: 0.13 * H, left: 16, inkTop: a.inkB + 0.012 * H })
    const extra = stackClear({ text: l1, p: a }, { text: l2, p: b }, fam, 2)
    if (extra) b = place(l2, fam, { w: W - 32, capH: 0.13 * H, left: 16, inkTop: b.inkT + extra })
    return { a, b, l1, l2 }
  }, [t.familyHeading, fam, W, H, stacked, sp, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const inkB = (P.b ?? P.a).inkB
  const root = useRef<HTMLElement>(null)
  const posterRef = useRef<HTMLSpanElement>(null)
  const poster2Ref = useRef<HTMLSpanElement>(null)
  const tahuko = useRef<HTMLDivElement>(null)
  const col = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const c = col.current
    if (c && two && c.offsetTop + c.scrollHeight > H - 20) setTwo(false)
  }, [two, H, W, env.lang, env.fonts])
  useEffect(() => setTwo(true), [W, H, env.lang])
  const slotsOn = new URLSearchParams(location.search).get('slots') === '1'

  useEffect(() => {
    engine.register('hosts', {
      root: root.current,
      arrive: () => {
        const tl = gsap.timeline()
        const p = popPoster(posterRef.current)
        if (p) tl.add(p, 0)
        const p2 = popPoster(poster2Ref.current)
        if (p2) tl.add(p2, 0.08)
        const s = stamp(tahuko.current, -3)
        if (s) tl.add(s, 0.2)
        return tl
      },
      settle: () => {
        settlePoster(posterRef.current)
        settlePoster(poster2Ref.current)
        if (tahuko.current) gsap.set(tahuko.current, { scale: 1, rotation: -3 })
      },
    })
  }, [])

  const group = (title: string, names: string[]) => (
    <div>
      <h3 className="t-h" style={{ color: 'var(--haldi)', marginBottom: 2 }}>
        {title}
      </h3>
      <ul>
        {names.map((n) => (
          <li key={n} className="t-b" style={{ color: 'var(--chokha)' }}>
            {n}
          </li>
        ))}
      </ul>
    </div>
  )

  return (
    <section ref={root} className="page" style={{ ['--poster' as string]: PAL.house.poster }} aria-labelledby="hosts-h">
      {slotsOn ? <span className="slot" data-slot="object.toran" style={{ left: 0, right: 0, top: 56, height: 84 }} /> : null}
      <h2 id="hosts-h" aria-label={t.familyHeading} style={{ margin: 0 }}>
        {P.b && P.l1 && P.l2 ? (
          <>
            <Poster ref={posterRef} text={P.l1} p={P.a} fam={fam} style={{ color: 'var(--haldi)' }} />
            <Poster ref={poster2Ref} text={P.l2} p={P.b} fam={fam} style={{ color: 'var(--haldi)' }} />
          </>
        ) : (
          <Poster ref={posterRef} text={t.familyHeading} p={P.a} fam={fam} style={{ color: 'var(--haldi)' }} />
        )}
      </h2>
      <div ref={col} className="col" style={{ left: 16, right: 16, top: inkB + 18, gap: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {group(t.nimantrakTitle, t.nimantrak)}
          {group(t.darshanabhilashiTitle, t.darshanabhilashi)}
          {group(t.mosalTitle, t.mosal)}
        </div>
        <div
          ref={tahuko}
          className="stk"
          role="figure"
          aria-label={t.tahukoTitle}
          onClick={() => squash(tahuko.current?.firstElementChild ?? null)}
          style={{ alignSelf: 'flex-start', marginTop: 12, maxWidth: W - 44, transform: 'rotate(-3deg)', ['--stk-bg' as string]: 'var(--chokha)', ['--stk-ink' as string]: 'var(--gali)', ['--stk-print' as string]: 'var(--haldi)', padding: '0.55em 0.8em 0.5em', cursor: 'pointer' }}
        >
          <div>
            <p className="t-s w7" style={{ color: 'var(--kanku)' }}>
              {t.tahukoTitle}
            </p>
            <p className="t-b w7" style={{ marginTop: 2 }}>
              {t.tahukoMessage}
            </p>
            <p className="t-s" style={{ marginTop: 2 }}>
              {t.tahukoNames}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
