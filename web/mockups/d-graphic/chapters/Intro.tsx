// Chapters 3-4, the introductions (spec 4.1): a film introducing its two leads in D's vocabulary. A title card, the
// letterbox, the name frozen in huge type, the profession as a sticker, the logline, the hobbies, a deck of character
// notes and the family "credits" in the bottom band. The solo is cropped before its keyline is baked and placed so the
// crop line sits beyond the outer screen edge: the cut never shows.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { gsap } from 'gsap'
import { INTRO } from '../../_shared/intro'
import { formatDigits } from '@/data/invitationData'
import { baselineFrac, overhang, place } from '../type/fit'
import { Poster, popPoster, settlePoster } from '../type/Poster'
import { Cutout } from '../ui/Couple'
import { Chevron, squash, stamp } from '../ui/bits'
import { soloPlace, SOLO_W, IMG_H } from '../geo'
import { ANCHORS } from '../anchors'
import { PAL } from '../palette'
import { engine, easeIO } from '../engine'
import { lines } from '../copy'
import { haptic } from '../audio'
import type { Env } from '../env'

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const easeOut3 = (x: number) => 1 - Math.pow(1 - x, 3)
/** back.out(1.6), as a pure function of progress (the scroll-linked entrance of the groom's name and column). */
const backOut = (x: number) => {
  const c1 = 1.6
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2)
}

function TraitDeck({ env, traits, side, label }: { env: Env; traits: string[]; side: 'left' | 'right'; label: string }) {
  const [i, setI] = useState(0)
  const stk = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const n = traits.length
  const reduced = env.mode === 'plain'
  const next = () => {
    haptic(8)
    const el = stk.current
    if (!el || reduced) {
      setI((j) => (j + 1) % n)
      return
    }
    if (busy.current) return
    busy.current = true
    const dir = side === 'right' ? 1 : -1
    gsap.to(el, {
      x: dir * env.W * 0.9, rotation: -2 + 8 * dir, duration: 0.18, ease: 'power2.in',
      onComplete: () => {
        flushSync(() => setI((j) => (j + 1) % n))
        gsap.fromTo(el, { x: 0, scale: 0.7, rotation: -6 }, {
          scale: 1, rotation: -2, duration: 0.26, ease: 'back.out(2.2)',
          onComplete: () => { busy.current = false },
        })
      },
    })
  }
  useEffect(() => setI(0), [env.lang])
  if (reduced) {
    return (
      <ul aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
        {traits.map((t) => (
          <li key={t} className="stk t-s w7" style={{ ['--stk-bg' as string]: 'var(--chokha)', ['--stk-ink' as string]: 'var(--gali)', ['--stk-print' as string]: 'var(--haldi)', transform: 'rotate(-2deg)' }}>
            {t}
          </li>
        ))}
      </ul>
    )
  }
  return (
    <>
      <ul className="sr-only" aria-label={label}>
        {traits.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="deck">
        {side === 'left' ? null : null}
        <div ref={stk} className="stk" onClick={next} aria-live="polite" style={{ cursor: 'pointer' }}>
          <span style={{ display: 'block', textWrap: 'balance' }}>{traits[i]}</span>
          <span className="count" aria-hidden="true">
            {formatDigits(`${i + 1} / ${n}`, env.lang)}
          </span>
        </div>
        <button type="button" className="round" aria-label={env.ui.nextTrait} onClick={next}>
          <Chevron dir="right" />
        </button>
      </div>
    </>
  )
}

export function Intro({ env, who }: { env: Env; who: 'groom' | 'bride' }) {
  const { W, H, fam, t, lang, small } = env
  const P = INTRO[lang][who]
  const labels = INTRO[lang].labels
  const groom = who === 'groom'
  const [fit, setFit] = useState(0)

  // the name lockup
  const nameTop = 96
  const nameP = useMemo(() => {
    const capH = (fit >= 1 ? 0.12 : 0.15) * H
    if (groom) {
      const m = place(P.name, fam, { w: 0.8 * W, capH, left: 0, inkTop: nameTop })
      const w = m.inkR - m.inkL
      return place(P.name, fam, { w: 0.8 * W, capH, right: W + overhang(P.name, 'right') * w, inkTop: nameTop })
    }
    const m = place(P.name, fam, { w: 0.8 * W, capH, left: 0, inkTop: nameTop })
    const w = m.inkR - m.inkL
    return place(P.name, fam, { w: 0.8 * W, capH, left: -overhang(P.name, 'left') * w, inkTop: nameTop })
  }, [P.name, fam, W, H, groom, fit, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const preFs = small ? 21 : 24
  const preTop = nameTop - 6 - baselineFrac(fam, 700, '110%') * preFs
  const preLeft = groom ? nameP.inkL + 4 : 16

  const solo = useMemo(() => soloPlace(who, W, H, nameP.inkT, nameP.inkB - nameP.inkT), [who, W, H, nameP])
  const colLeft = groom ? solo.inner + 24 : 16
  const colRight = groom ? W - 16 : solo.inner - 24
  const colTop = nameP.inkB + 14

  // title card (groom only)
  const heading = INTRO[lang].heading
  const sp = heading.indexOf(' ')
  const h1 = sp > 0 ? heading.slice(0, sp) : heading
  const h2 = sp > 0 ? heading.slice(sp + 1) : ''
  const titleP = useMemo(() => {
    if (!groom) return null
    // (wow pass) set high, under the top band, so the two leads can stand beneath it; the plain document (reduced
    // motion) has no poster, so there the title keeps its place in the middle of its page
    const a = place(h1, fam, { w: 0.52 * W, left: 14, inkTop: env.mode === 'plain' ? 0.3 * H : Math.max(84, 0.105 * H) })
    const b = h2 ? place(h2, fam, { w: 0.93 * W, left: 14, inkTop: a.inkB + 0.02 * H }) : null
    return { a, b }
  }, [groom, h1, h2, fam, W, H, env.fonts, env.mode]) // eslint-disable-line react-hooks/exhaustive-deps

  // The title card as a poster (wow pass): under the giant title the two leads stand at the screen edges, facing each
  // other across the field, as their solo stickers; they slide in from the edges their images are cut at, so the cut
  // never shows. Then the bride slides back out to the right (her own page pans in from there) and the groom rises and
  // settles into his introduction. Each sticker is scaled about its crop point, which therefore never leaves its edge.
  const brideSolo = useMemo(() => (groom ? soloPlace('bride', W, H, 0, 0) : null), [groom, W, H])
  const pose = useMemo(() => {
    if (!groom || !titleP || !brideSolo) return null
    const S = 1.1
    const head = (titleP.b ?? titleP.a).inkB + 0.05 * H
    const gA = ANCHORS.groom
    const bA = ANCHORS.bride
    // his name lands the moment the title's last line has cleared its ink top (the title exits up by 0.7 H over 48-60,
    // easeIO): never over the exiting line, never after an empty beat, in every language and size
    const need = Math.min(1, Math.max(0, ((titleP.b ?? titleP.a).inkB - Math.min(preTop, nameP.inkT) + 4) / (0.7 * H)))
    const x = need < 0.5 ? Math.sqrt(need / 2) : 1 - Math.sqrt(2 * (1 - need)) / 2
    return {
      land: 48 + 12 * x,
      S,
      // the groom's safa top at `head`, the bride's head a little lower (the safa is taller than her veil)
      gty: head - (solo.top + S * gA.box.y0 * solo.s),
      bty: head + 0.04 * H - (brideSolo.top + S * bA.box.y0 * brideSolo.s),
      gOut: (gA.box.x1 - gA.crop) * solo.s * S + 40,
      bOut: (bA.crop - bA.box.x0) * brideSolo.s * S + 40,
      bCrop: bA.crop * brideSolo.s,
    }
  }, [groom, titleP, brideSolo, solo, nameP, preTop, H])

  const root = useRef<HTMLElement>(null)
  const over = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLDivElement>(null)
  const line2 = useRef<HTMLSpanElement>(null)
  const person = useRef<HTMLDivElement>(null)
  const soloWrap = useRef<HTMLDivElement>(null)
  const brideWrap = useRef<HTMLDivElement>(null)
  const nameWrap = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const prefix = useRef<HTMLSpanElement>(null)
  const col = useRef<HTMLDivElement>(null)
  const prof = useRef<HTMLParagraphElement>(null)
  const credits = useRef<HTMLDivElement>(null)
  const [bandH, setBandH] = useState(groom ? 96 : 130)

  // credits band height from its content; column fit against it
  useLayoutEffect(() => {
    const c = credits.current
    if (c) {
      const h = Math.ceil(c.getBoundingClientRect().height)
      if (Math.abs(h - bandH) > 1) setBandH(h)
    }
    const cl = col.current
    if (cl) {
      const bottom = cl.offsetTop + cl.scrollHeight
      if (bottom > H - bandH - 12 && fit < 4) setFit((f) => f + 1)
    }
  }, [lang, W, H, fit, bandH, env.fonts, small])
  useEffect(() => setFit(0), [lang, W, H])

  useEffect(() => {
    const id = who
    engine.register(id, {
      root: root.current,
      over: over.current,
      bandH,
      hold: (l) => {
        const rest = groom ? 90 : 45
        // title card (groom): rise in, hold, exit up
        if (groom && title.current) {
          let ty = 0
          let lag = 0
          if (l < 30) {
            const e = easeIO(clamp01(l / 30))
            ty = (1 - e) * H
            lag = (1 - e) * 0.06 * H
          } else if (l > 48) ty = -easeIO(clamp01((l - 48) / 12)) * 0.7 * H
          // (QA) the title clears the top in 20 svh, before the name slides in: when both moved over 50-90, the
          // exiting વર-કન્યાને crossed the arriving આરવ and the two haldi words ran into each other
          title.current.style.transform = ty ? `translate3d(0,${ty.toFixed(1)}px,0)` : ''
          title.current.style.visibility = l >= 60 ? 'hidden' : ''
          if (line2.current) line2.current.style.transform = lag ? `translate3d(0,${lag.toFixed(1)}px,0)` : ''
        }
        // The groom's entrance (60-90): he slides in from the edge his image is cut at; his name rises into its masks
        // cluster by cluster and the column prints in a block at a time, all in place (finish pass: the name and the
        // column used to slide in from +60% W, so the logline and the hobbies ran off the right edge mid-slide).
        // (wow pass) he is already on screen, in the poster; over 48-78 he rises into his introduction while the title
        // exits (48-60); his name lands as the title's last line clears its ink top (pose.land, about 52-53) and the
        // column prints in 5, 9 and 13 svh later
        const k = clamp01((l - rest) / ((groom ? 160 : 120) - rest))
        // the name drifts inward, toward the person (the push-in's counter-move), never off its flush edge
        const nx = (groom ? -1 : 1) * 0.02 * W * k
        if (groom && pose) {
          // (wow pass) the poster: both leads slide in from their cut edges (16-38) and face each other under the title;
          // over 48-78 the bride slides back out and the groom rises from the poster into his introduction
          if (person.current) person.current.style.visibility = l < 14 ? 'hidden' : ''
          const ein = easeOut3(clamp01((l - 16) / 22))
          const u = easeOut3(clamp01((l - 48) / 30))
          const S = pose.S + (1 - pose.S) * u
          // scaled by S about his crop point C = (crop, 0), written about the transform origin (his face)
          const cx = ANCHORS.groom.crop * solo.s
          const a = (cx - solo.ox) * (1 - S) - pose.gOut * (1 - ein)
          const b = -solo.oy * (1 - S) + pose.gty * (1 - u)
          if (soloWrap.current)
            soloWrap.current.style.transform = u < 1 ? `translate3d(${a.toFixed(1)}px,${b.toFixed(1)}px,0) scale(${S.toFixed(4)})` : `scale(${(1 + 0.04 * k).toFixed(4)})`
          const bw = brideWrap.current
          if (bw) {
            const bout = clamp01((l - 48) / 12)
            const bx = pose.bOut * (1 - ein + bout * bout)
            const bv = l >= 14 && l < 60 ? '' : 'hidden'
            if (bw.style.visibility !== bv) bw.style.visibility = bv
            bw.style.transform = `translate3d(${bx.toFixed(1)}px,${pose.bty.toFixed(1)}px,0) scale(${pose.S})`
          }
        } else if (soloWrap.current) soloWrap.current.style.transform = `scale(${(1 + 0.04 * k).toFixed(4)})`
        if (groom) {
          // the name lands whole and settles like a stamp (a cluster rising through its mask, frozen mid-scroll, read
          // as glyph fragments); the prefix lands with it
          const land = pose?.land ?? 53
          const q = clamp01((l - land) / 7)
          const on = l >= land
          if (nameWrap.current) {
            nameWrap.current.style.visibility = on ? '' : 'hidden'
            const sc = 1 + 0.07 * (1 - backOut(q))
            nameWrap.current.style.transformOrigin = `${W}px 120px`
            nameWrap.current.style.transform = sc !== 1 || nx ? `translate3d(${nx.toFixed(1)}px,0,0) scale(${sc.toFixed(4)})` : ''
          }
          const blocks = col.current ? (Array.from(col.current.children) as HTMLElement[]) : []
          blocks.forEach((b, i) => {
            // the profession sticker stamps at the rest (arrive); the logline, hobbies and traits print in before it
            if (i === 0) {
              b.style.visibility = l < rest ? 'hidden' : ''
              return
            }
            const th = land + 5 + 4 * (i - 1)
            const qb = clamp01((l - th) / 5)
            b.style.visibility = l < th ? 'hidden' : ''
            const sc = 0.92 + 0.08 * backOut(qb)
            b.style.transform = qb < 1 && l >= th ? `scale(${sc.toFixed(3)})` : ''
          })
        } else if (nameWrap.current) nameWrap.current.style.transform = nx ? `translate3d(${nx.toFixed(1)}px,0,0)` : ''
      },
      arrive: () => {
        const tl = gsap.timeline()
        if (!groom) {
          const p = popPoster(nameRef.current)
          if (p) tl.add(p, 0)
        }
        const s = stamp(prof.current, -3)
        if (s) tl.add(s, groom ? 0.05 : 0.2)
        return tl
      },
      repop: () => popPoster(nameRef.current),
      settle: () => {
        settlePoster(nameRef.current)
        if (prof.current) gsap.set(prof.current, { scale: 1, rotation: -3 })
      },
    })
  }, [who, groom, W, H, bandH, pose, solo])

  useEffect(() => {
    const st = document.querySelector<HTMLElement>('.stage')
    if (!st) return
    const other = groom ? engine.ctl.bride?.bandH : engine.ctl.groom?.bandH
    st.style.setProperty('--band-max', `${Math.max(bandH, other ?? 0)}px`)
  }, [bandH, groom])

  const hob = small || fit >= 3
  const fitStyle = {
    ['--fs-b' as string]: fit >= 2 ? '17px' : undefined,
    ['--fs-h' as string]: fit >= 3 ? '21px' : undefined,
    ['--gap' as string]: fit >= 4 ? '8px' : '14px',
  }
  const placeLines = lines(groom ? t.groomPlace : t.bridePlace)

  const plainMode = env.mode === 'plain'
  const titleHeading =
    groom && titleP ? (
      <h2 aria-label={heading} style={{ margin: 0 }}>
        <Poster text={h1} p={titleP.a} fam={fam} style={{ color: 'var(--haldi)' }} />
        {titleP.b ? <Poster ref={line2} text={h2} p={titleP.b} fam={fam} style={{ color: 'var(--haldi)' }} /> : null}
      </h2>
    ) : null
  const creditsBlock = (
    <div ref={credits} style={{ padding: '12px 16px 14px', color: 'var(--chokha)' }}>
      <p className={small ? 't-s' : 't-b'}>
        <span className="w7" style={{ color: 'var(--haldi)' }}>
          {groom ? t.groomParentsLabel : t.brideParentsLabel}
        </span>{' '}
        {groom ? t.groomParents : t.brideParents}
      </p>
      <p className="t-s">{groom ? t.groomGrandparents : t.brideGrandparents}</p>
      {placeLines.map((x) => (
        <p key={x} className="t-s">
          {x}
        </p>
      ))}
      {!groom ? (
        <p className="t-s w6" style={{ color: 'var(--haldi)', marginTop: 4 }}>
          {t.coupleClosingLine}
        </p>
      ) : null}
    </div>
  )

  return (
    <>
      {plainMode && titleHeading ? (
        <section className="page" style={{ ['--poster' as string]: PAL.house.poster }}>
          {titleHeading}
        </section>
      ) : null}
      <section
        ref={root}
        className="page"
        style={{ ['--poster' as string]: PAL.house.poster, ...fitStyle }}
        aria-labelledby={`${who}-name`}
      >
        {!plainMode && titleHeading ? (
          <div ref={title} className="abs" style={{ left: 0, top: 0, width: '100%', height: '100%' }}>
            {titleHeading}
          </div>
        ) : null}
        {!plainMode && groom && brideSolo && pose ? (
          <div className="abs" aria-hidden="true" style={{ inset: 0 }}>
            <Cutout
              chapter="groom"
              src={INTRO[lang].bride.image}
              box={{ left: brideSolo.left, top: brideSolo.top, w: brideSolo.w, h: brideSolo.h }}
              natural={{ w: SOLO_W, h: IMG_H }}
              print={PAL.house.counter}
              alt=""
              crop={{ keep: 'left', x: ANCHORS.bride.crop }}
              keyline={ANCHORS.keyline}
              sticker={env.sticker}
              wrapRef={brideWrap}
              style={{ transformOrigin: `${pose.bCrop}px 0px`, visibility: 'hidden' }}
            />
          </div>
        ) : null}
        <div ref={person} className="abs" style={{ inset: 0 }}>
          <Cutout
            chapter={who}
            src={P.image}
            box={{ left: solo.left, top: solo.top, w: solo.w, h: solo.h }}
            natural={{ w: SOLO_W, h: IMG_H }}
            print={PAL.house.counter}
            alt={`${P.prefix} ${P.name}`}
            crop={groom ? { keep: 'right', x: ANCHORS.groom.crop } : { keep: 'left', x: ANCHORS.bride.crop }}
            keyline={ANCHORS.keyline}
            sticker={env.sticker}
            wrapRef={soloWrap}
            style={{ transformOrigin: `${solo.ox}px ${solo.oy}px`, zIndex: 2 }}
          />
          <div ref={nameWrap} className="abs" style={{ inset: 0, zIndex: 1 }}>
            <h3 id={`${who}-name`} aria-label={`${P.prefix} ${P.name}`} style={{ margin: 0 }}>
              <span ref={prefix} aria-hidden="true" className="abs" style={{ left: preLeft, top: preTop, fontSize: preFs, lineHeight: 1, fontWeight: 700, fontStretch: '110%', color: 'var(--chokha)', whiteSpace: 'nowrap' }}>
                {P.prefix}
              </span>
              <Poster ref={nameRef} text={P.name} p={nameP} fam={fam} style={{ color: 'var(--haldi)' }} />
            </h3>
          </div>
          <div ref={col} className="col" style={{ left: colLeft, width: Math.max(150, colRight - colLeft), top: colTop, zIndex: 3, gap: 'var(--gap)' }}>
            <p ref={prof} className="stk t-h" style={{ alignSelf: 'flex-start', transform: 'rotate(-3deg)', ['--stk-bg' as string]: 'var(--haldi)', ['--stk-ink' as string]: 'var(--gali)', ['--stk-print' as string]: 'var(--kanku)', marginBottom: 4 }}>
              {P.profession}
            </p>
            <p className={fit >= 4 ? 't-s' : 't-b'} style={{ color: 'var(--chokha)' }}>
              {P.logline}
            </p>
            <div>
              <p className="t-s w7" style={{ color: 'var(--haldi)' }} aria-hidden="true">
                {labels.hobbies}
              </p>
              {hob ? (
                <p className="t-b w7" style={{ color: 'var(--chokha)' }} aria-label={labels.hobbies}>
                  {P.hobbies.join(', ')}
                </p>
              ) : (
                <ul aria-label={labels.hobbies}>
                  {P.hobbies.map((h) => (
                    <li key={h} className="t-h" style={{ color: 'var(--chokha)' }}>
                      {h}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <p className="t-s w7" style={{ color: 'var(--haldi)' }} aria-hidden="true">
                {labels.traits}
              </p>
              <TraitDeck env={env} traits={P.traits} side={groom ? 'right' : 'left'} label={labels.traits} />
            </div>
          </div>
        </div>
        {plainMode ? (
          <div className="abs" style={{ left: 0, right: 0, bottom: 0, zIndex: 4, background: 'var(--mor-night)' }}>
            {creditsBlock}
          </div>
        ) : null}
      </section>
      {!plainMode ? (
        <div ref={over} className="page-over" style={{ top: `calc(100svh - ${bandH}px)`, height: bandH, ...fitStyle }}>
          {creditsBlock}
        </div>
      ) : null}
    </>
  )
}
