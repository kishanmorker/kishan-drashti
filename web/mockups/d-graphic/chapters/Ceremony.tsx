// Chapters 6-9, the ceremonies (spec 4 W3): one layout for all four, so the outfit change reads in place. The dye
// field, the ceremony's name as a giant poster bleeding off the left edge, the subtitle as a sticker, the facts set
// straight onto the field, the couple as a die-cut sticker standing right, and the chips in the thumb zone.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { COUPLE, COUPLE_SIZE } from '../../_shared/kit'
import { overhang, place } from '../type/fit'
import { Poster, popPoster, settlePoster } from '../type/Poster'
import { Cutout } from '../ui/Couple'
import { stamp } from '../ui/bits'
import { ChipPair } from '../ui/ChipPair'
import { ceremonyBox } from '../geo'
import { ANCHORS } from '../anchors'
import { PAL, palVars } from '../palette'
import { engine } from '../engine'
import { POSTER, bindPin, splitDate, type EvId } from '../copy'
import type { ChId } from '../sequence'
import type { Env } from '../env'

// The hold drift: the poster moves inward (away from the edge it is set flush to) by up to 3% of W, never past the far
// edge, so no letter is ever cut. The Lagna holds still (the climax).
const DRIFT: Record<EvId, number> = { pithi: 0.03, sangeet: 0.03, satak: 0.03, lagna: 0 }
const slotsOn = new URLSearchParams(location.search).get('slots') === '1'
const SLOT: Record<EvId, string> = { pithi: 'object.haldiBowl', sangeet: 'object.dhol', satak: 'object.kalash', lagna: 'object.shehnai' }

export function Ceremony({ env, id, tier }: { env: Env; id: EvId; tier: number }) {
  const { W, H, t, fam, lang, ui, small } = env
  const ev = t.events.find((e) => e.id === id)!
  const pal = PAL[id]
  const words = POSTER[id][lang]
  const [fit, setFit] = useState(0)
  const box = useMemo(() => ceremonyBox(W, H, fit >= 5 ? 0.06 : 0), [W, H, fit])
  const hFs = fit >= 3 || small ? 21 : 24
  const preTop = 64
  const posterTop = words.pre ? preTop + hFs * 1.15 + 6 : 64
  const cap = (fit >= 1 || small ? 0.22 : 0.27) * H - posterTop
  const P = useMemo(() => {
    const m = place(words.poster, fam, { w: W - 12, capH: cap, left: 0, inkTop: posterTop })
    const w = m.inkR - m.inkL
    const o = overhang(words.poster, 'left')
    return place(words.poster, fam, { w: (W - 12) / (1 - o), capH: cap, left: -o * w, inkTop: posterTop })
  }, [words.poster, fam, W, cap, posterTop, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const inkR = useRef(0)
  inkR.current = P.inkR
  const postTop = P.inkB + 6
  const stickerTop = (words.post ? postTop + hFs * 1.15 + 4 : P.inkB) + 10
  // the sticker may run over the figure's top only if it ends above the safa
  const safaL = box.left + (ANCHORS.faceGroom.x0 - 40) * box.s
  const stickerMax = W - 14 - 14

  const root = useRef<HTMLElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const posterRef = useRef<HTMLSpanElement>(null)
  const posterWrap = useRef<HTMLDivElement>(null)
  const sticker = useRef<HTMLParagraphElement>(null)
  const col = useRef<HTMLDivElement>(null)
  const dots = useRef<HTMLSpanElement[]>([])
  const [stickerW, setStickerW] = useState(stickerMax)
  const [stkH, setStkH] = useState(40)

  // the sticker's width: full when it clears the figure's top, else it stops before the safa
  useLayoutEffect(() => {
    const el = sticker.current
    if (!el) return
    // a wrapped sticker is shrunk to its widest (balanced) line: text-wrap balance leaves the box at its full width,
    // so "Baraat, Hastmelap / & Mangal Phera" sat in a sticker with an empty right third (QA)
    el.style.width = ''
    const range = document.createRange()
    range.selectNodeContents(el)
    const lines = Array.from(range.getClientRects())
    if (lines.length > 1) {
      const cs = getComputedStyle(el)
      const widest = Math.max(...lines.map((r) => r.width))
      el.style.width = `${Math.ceil(widest + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 2}px`
    }
    const h = el.offsetHeight
    if (Math.abs(h - stkH) > 0.5) setStkH(h)
    const bottom = stickerTop + h + 8
    const want = bottom > box.figT - 4 ? Math.max(170, safaL - 14 - 14) : stickerMax
    if (Math.abs(want - stickerW) > 1) setStickerW(want)
  }, [lang, W, H, fit, env.fonts, stickerTop, stkH, stickerW, box, safaL, stickerMax])

  // column fit (spec 2.3): step down until the facts end above H - 72
  useLayoutEffect(() => {
    const el = col.current
    if (!el || env.mode !== 'story') return
    const bottom = el.offsetTop + el.scrollHeight
    if (bottom > H - 72 && fit < 5) setFit((f) => f + 1)
  }, [lang, W, H, fit, env.fonts, stkH, box])
  useEffect(() => setFit(0), [lang, W, H])

  const { weekday, date } = splitDate(ev.dateLabel, t.weekday)

  useEffect(() => {
    const chId = id as ChId
    engine.register(chId, {
      root: root.current,
      couple: wrap.current,
      coupleImg: wrap.current?.querySelector('img') ?? null,
      coupleBox: box,
      hold: (l) => {
        const k = Math.min(1, Math.max(0, (l - (id === 'lagna' ? 110 : 90)) / 70))
        const dx = Math.min(DRIFT[id] * W, Math.max(0, W - 4 - inkR.current)) * k
        if (posterWrap.current) posterWrap.current.style.transform = dx ? `translate3d(${dx.toFixed(2)}px,0,0)` : ''
      },
      // The poster and the facts are printed in with the dye (QA: they used to wait for the rest, so the last fifth of
      // every print was a page without its name). The rest stamps the subtitle sticker; at the Lagna the poster, printed
      // at a narrower cut on tier 2, swells to its full width and the timeline dots fill.
      arrive: () => {
        const tl = gsap.timeline()
        const s = stamp(sticker.current, -3)
        if (s) tl.add(s, 0)
        if (id === 'lagna') {
          if (tier >= 2 && posterRef.current) {
            const el = posterRef.current
            const o = { w: 112, g: 700 }
            el.style.fontVariationSettings = `'wdth' 112, 'wght' 700`
            tl.to(o, {
              w: 125, g: 800, duration: 0.6, ease: 'power2.out',
              onUpdate: () => { el.style.fontVariationSettings = `'wdth' ${o.w.toFixed(1)}, 'wght' ${o.g.toFixed(0)}` },
              onComplete: () => { el.style.fontVariationSettings = '' },
            }, 0.2)
          }
          const ds = dots.current.filter(Boolean)
          if (ds.length) tl.add(gsap.fromTo(ds, { scale: 0 }, { scale: 1, duration: 0.26, ease: 'back.out(2.2)', stagger: 0.12 }), 0.3)
        }
        return tl
      },
      // a language switch re-pops the poster in its new script
      repop: () => popPoster(posterRef.current),
      settle: () => {
        settlePoster(posterRef.current)
        if (posterRef.current) posterRef.current.style.fontVariationSettings = ''
        if (sticker.current) gsap.set(sticker.current, { scale: 1, rotation: -3 })
        const ds = dots.current.filter(Boolean)
        if (ds.length) gsap.set(ds, { scale: 1 })
      },
    })
  }, [id, box, W, tier])

  const swatches = id === 'pithi' ? ['#FFC20E', '#F68B1F'] : null // the dress code's own yellow and saffron
  const colW = Math.max(150, box.figL - 12 - 16)
  const heading = ev.title

  return (
    <section
      ref={root}
      className="page"
      style={{ ...palVars(pal), ['--gap' as string]: fit >= 4 ? '6px' : '10px', ['--fs-b' as string]: fit >= 2 ? '17px' : undefined, ['--fs-h' as string]: hFs + 'px' } as React.CSSProperties}
      aria-labelledby={`ev-${id}`}
    >
      <h2 id={`ev-${id}`} aria-label={heading} style={{ margin: 0 }}>
        {words.pre ? (
          <span aria-hidden="true" data-unit="" className="abs t-h" style={{ left: 16, top: preTop, color: 'var(--text)' }}>
            {words.pre}
          </span>
        ) : null}
        <div ref={posterWrap} className="abs" style={{ inset: 0 }} aria-hidden="true">
          <Poster ref={posterRef} text={words.poster} p={P} fam={fam} className={id === 'lagna' && tier >= 2 ? 'swell-pre' : ''} />
        </div>
        {words.post ? (
          <span aria-hidden="true" data-unit="" className="abs t-h" style={{ left: 16, top: postTop, color: 'var(--text)' }}>
            {words.post}
          </span>
        ) : null}
      </h2>
      <p
        ref={sticker}
        data-arrive=""
        className="abs stk t-h"
        style={{ left: 14, top: stickerTop, maxWidth: stickerW, transform: 'rotate(-3deg)', textWrap: 'balance', fontSize: id === 'satak' || id === 'lagna' ? 'calc(var(--fs-h) - 2px)' : undefined }}
      >
        {ev.subtitle}
      </p>
      <Cutout
        chapter={id}
        src={COUPLE[id]}
        box={box}
        natural={COUPLE_SIZE}
        print={pal.counter}
        alt={ui.coupleAlt(ev.title)}
        keyline={ANCHORS.keyline}
        sticker={env.sticker}
        wrapRef={wrap}
        tap
      />
      <div ref={col} className="col" style={{ left: 16, width: colW, top: stickerTop + stkH + 16, color: 'var(--text)' }}>
        <div>
          <p className="t-h">{weekday}</p>
          <p className="t-b">{date}</p>
        </div>
        {ev.subTimings ? (
          <ul style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {ev.subTimings.map((s, i) => (
              <li key={s.label} className="t-b dot-line">
                <i data-arrive="" ref={(el) => { if (el) dots.current[i] = el as unknown as HTMLSpanElement }} />
                {/* time over label, the same for every row (a narrow column used to wrap some rows and not others) */}
                <span style={{ lineHeight: 1.25 }}>
                  <span className="w7" style={{ display: 'block', whiteSpace: 'nowrap' }}>{s.time}</span>
                  <span style={{ display: 'block' }}>{s.label}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="t-h">{ev.timeLabel}</p>
        )}
        <div>
          <p className="t-b w7">{ev.venueName}</p>
          <p className="t-s" style={{ marginTop: 2 }}>
            {bindPin(ev.address)}
          </p>
        </div>
        <p className="t-s w6">
          {swatches ? (
            <span className="swatch" aria-hidden="true">
              {swatches.map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
            </span>
          ) : null}
          {ev.dressCode}
        </p>
        {slotsOn ? <span className="slot" data-slot={SLOT[id]} style={{ position: 'relative', width: id === 'lagna' ? 64 : 72, height: id === 'lagna' ? 64 : 72, display: 'block' }} /> : null}
      </div>
      {env.mode === 'plain' ? <ChipPair env={env} ev={id} /> : null}
    </section>
  )
}
