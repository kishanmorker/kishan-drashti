// Chapter 2, the Mangalacharan (spec 4): the only centred page. A large kanku chandlo with શ્રી in haldi poster type
// (the owner's Ganesh idol drops into the same slot later), શુભ and લાભ as stickers in their doorway places, the shlok
// and the kuldevi line under it.
import { useEffect, useMemo, useRef } from 'react'
import { gsap } from 'gsap'
import { place } from '../type/fit'
import { Poster, popPoster, settlePoster } from '../type/Poster'
import { stamp } from '../ui/bits'
import { PAL } from '../palette'
import { engine } from '../engine'
import type { Env } from '../env'

export function Mangal({ env }: { env: Env }) {
  const { W, t, fam, ui, small } = env
  const D = (small ? 0.7 : 0.74) * W
  // the mark in the page's script: Gujarati શ્રી, and the Devanagari श्री on the Hindi and English pages (stage 2 QA: the
  // Gujarati mark was the one Gujarati word left on them)
  const mark = env.lang === 'gu' ? 'શ્રી' : 'श्री'
  const markFam = env.lang === 'gu' ? 'gu' : 'hi'
  const shri = useMemo(() => place(mark, markFam, { w: 0.56 * D, capH: 0.5 * D, left: 0, inkTop: 0 }), [D, env.fonts, mark, markFam]) // eslint-disable-line react-hooks/exhaustive-deps
  const root = useRef<HTMLElement>(null)
  const disc = useRef<HTMLDivElement>(null)
  const shriRef = useRef<HTMLSpanElement>(null)
  const shubh = useRef<HTMLSpanElement>(null)
  const labh = useRef<HTMLSpanElement>(null)
  // centre the ink of શ્રી in the disc
  const sx = (D - (shri.inkR - shri.inkL)) / 2
  const sy = (D - (shri.inkB - shri.inkT)) / 2 - 0.02 * D
  const shriP = { ...shri, x: shri.x + sx, y: shri.y + sy }

  useEffect(() => {
    engine.register('mangal', {
      root: root.current,
      hold: (l) => {
        const k = Math.min(1, Math.max(0, (l - 70) / 60))
        if (disc.current) disc.current.style.transform = k ? `translate3d(0,${(-12 * k).toFixed(2)}px,0)` : ''
      },
      arrive: () => {
        // the chandlo and its શ્રી are printed in behind the front (QA: the શ્રી used to wait for the rest, so the end of
        // the print showed an empty red disc); at the rest શુભ and લાભ stamp in their doorway places
        const tl = gsap.timeline()
        const a = stamp(shubh.current, -7)
        const b = stamp(labh.current, 6)
        if (a) tl.add(a, 0)
        if (b) tl.add(b, 0.08)
        return tl
      },
      repop: () => {
        const tl = gsap.timeline()
        const p = popPoster(shriRef.current, 0)
        if (p) tl.add(p, 0)
        return tl
      },
      settle: () => {
        settlePoster(shriRef.current)
        gsap.set([shubh.current, labh.current].filter(Boolean), { clearProps: 'scale' })
      },
    })
  }, [])

  // The mark is aria-hidden: it is a sign, not text (the heading carries the words).
  return (
    <section ref={root} className="page" style={{ ['--poster' as string]: PAL.house.poster, textAlign: 'center' }} aria-labelledby="mangal-h">
      <h2 id="mangal-h" className="sr-only">
        {t.firstEyebrow}
      </h2>
      <div className="abs" style={{ left: 16, right: 16, top: 64, bottom: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div ref={disc} style={{ position: 'relative', width: D, height: D, flex: 'none' }}>
          <div className="disc flat" lang={env.lang === 'en' ? 'hi' : undefined} style={{ left: 0, top: 0, width: D, height: D, ["--ghost" as string]: "var(--chokha)" }}>
            <span className="slot" data-slot="object.ganesh" style={{ left: D * 0.19, top: D * 0.19, width: D * 0.62, height: D * 0.62 }} />
            <Poster ref={shriRef} text={mark} p={shriP} fam={markFam} style={{ color: 'var(--disc-ink)' }} />
          </div>
          <span
            ref={shubh}
            aria-hidden="true"
            data-arrive=""
            className="stk t-h abs"
            style={{ left: -10, top: D * 0.7, transform: 'rotate(-7deg)', ['--stk-bg' as string]: 'var(--haldi)', ['--stk-ink' as string]: 'var(--gali)', ['--stk-print' as string]: 'var(--kanku)' }}
          >
            {ui.shubh}
          </span>
          <span
            ref={labh}
            aria-hidden="true"
            data-arrive=""
            className="stk t-h abs"
            style={{ right: -10, top: D * 0.7, transform: 'rotate(6deg)', ['--stk-bg' as string]: 'var(--haldi)', ['--stk-ink' as string]: 'var(--gali)', ['--stk-print' as string]: 'var(--kanku)' }}
          >
            {ui.labh}
          </span>
        </div>
        <div style={{ marginTop: 44, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <p className="t-h" style={{ fontWeight: 650, color: 'var(--chokha)', textWrap: 'balance' }}>
            {t.shlokaLine1}
          </p>
          <p className="t-h" style={{ fontWeight: 650, color: 'var(--chokha)', textWrap: 'balance' }}>
            {t.shlokaLine2}
          </p>
          <p className="t-b w7" style={{ color: 'var(--haldi)', marginTop: 14, textWrap: 'balance' }}>
            {t.kuldeviFull}
          </p>
        </div>
      </div>
    </section>
  )
}
