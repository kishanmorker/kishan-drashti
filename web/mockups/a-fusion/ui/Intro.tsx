// A film introducing its two leads, printed in this card's two inks: a kumkum letterbox, a haldi frame that opens
// like a shutter from the centre line, a slow push-in that freezes as the name lands, and a credits column with the
// profession, the logline, the hobbies and a roll of character notes. The cut side of each solo image (where the
// partner stood) always sits beyond the screen edge, behind a 12 px feather.
import { useCallback, useMemo, useRef } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { INTRO } from '../../_shared/intro'
import { CAL, SOLO_ASPECT } from '../calib'
import { clock, type Kf } from '../clock'
import { CHAPTERS, IDX } from '../story'
import { fitSize, widthAt } from '../type/fit'
import { useTrack } from './hooks'

type Who = 'groom' | 'bride'

export function Intro({ who, lang, vw, svh, fontsIn }: { who: Who; lang: LangCode; vw: number; svh: number; fontsIn: number }) {
  const ch = CHAPTERS[IDX[who]]
  const P = INTRO[lang][who]
  const heading = INTRO[lang].heading
  const labels = INTRO[lang].labels
  const left = who === 'groom'
  // The person: 108svh tall, top at 14svh, cropped by the screen edge like a film still: the cut column sits
  // exactly on the edge, so the partner's remnant and the cut hand are always beyond it (and the push-in, centred
  // on the face, only pushes them further out). A 3% feather at the edge is a safety margin, not a visible fade.
  const imgH = 108 * svh
  const imgW = imgH * SOLO_ASPECT
  const cut = CAL.cut[who]
  const face = CAL.face[who]
  const imgX = left ? -cut * imgW : vw - cut * imgW
  const col = Math.min(vw, 480)
  const m = col <= 380 ? 20 : 24
  const colL = (vw - col) / 2 + m
  const colR = (vw + col) / 2 - m
  // credits beside the person: from the body's far edge (+18 px) to the margin
  const bodyEdge = left ? imgX + 0.74 * imgW + 18 : imgX + 0.24 * imgW - 18
  const credX = left ? Math.max(bodyEdge, vw * 0.5) : colL
  const credW = Math.round(left ? colR - credX : Math.min(bodyEdge, vw * 0.5) - colL)
  // The name lockup stands beside the head, never over it: its width is capped by the space between the column
  // edge and the head (safa or veil, after the 1.05 push-in), less the prefix.
  const head = CAL.head[who]
  const headEdge = left ? imgX + (face[0] + (head[1] - face[0]) * 1.05) * imgW : imgX + (face[0] - (face[0] - head[0]) * 1.05) * imgW
  const room = left ? colR - (headEdge + 14) : headEdge - 14 - colL
  const nameSize = useMemo(() => {
    void fontsIn
    const prefixW = widthAt(P.prefix, 28, 700, 100) + 6
    return fitSize(P.name, Math.min((colR - colL) * 0.5, room - prefixW), 40, 130)
  }, [P.name, P.prefix, colR, colL, room, fontsIn])
  const f0 = ((left ? cut - 0.015 : cut - 0.015) * 100).toFixed(2)
  const f1 = ((left ? cut + 0.015 : cut + 0.015) * 100).toFixed(2)
  const feather = left ? `linear-gradient(90deg, transparent ${f0}%, #000 ${f1}%)` : `linear-gradient(90deg, #000 ${f0}%, transparent ${f1}%)`

  // shutter: opens from the centre line to the letterbox (9svh bands), closes to the centre line
  const frame = useTrack<HTMLDivElement>(who, (L): Kf[] => {
    const t = ((9 * L.svh) / L.lvh) * 100
    const b = ((L.lvh - 91 * L.svh) / L.lvh) * 100
    const mid = ((50 * L.svh) / L.lvh) * 100
    const midB = 100 - mid
    return [
      { at: 0, ct: mid, cb: midB, cl: 0, cr: 0 },
      { at: 14, ct: t, cb: b, e: 'shutter' },
      { at: 90, ct: t, cb: b },
      { at: 100, ct: mid, cb: midB, e: 'shutter' },
    ]
  })
  const band = useTrack<HTMLDivElement>(who, [
    { at: 6, o: 0 },
    { at: 14, o: 1 },
    { at: 90, o: 1 },
    { at: 96, o: 0 },
  ])
  const push = useTrack<HTMLImageElement>(who, [
    { at: 0, s: 1 },
    { at: 28, s: 1.05, e: 'out' },
  ])
  const name = useTrack<HTMLSpanElement>(who, [
    { at: 10, w: 200, d: 75, x: left ? 24 : -24, o: 0 },
    { at: 13, w: 380, d: 90, x: left ? 14 : -14, o: 1, e: 'out' },
    { at: 28, w: 780, d: 118, x: 0, o: 1, e: 'ink' },
  ])
  const prefix = useTrack<HTMLSpanElement>(who, [
    { at: 12, o: 0 },
    { at: 20, o: 1, e: 'out' },
  ])
  const wipe = (a: number, b: number) =>
    [
      left ? { at: a, ct: 0, cr: 100, cb: 0, cl: 0 } : { at: a, ct: 0, cr: 100, cb: 0, cl: 0 },
      { at: b, ct: 0, cr: 0, cb: 0, cl: 0, e: 'out' },
    ] as Kf[]
  const prof = useTrack<HTMLParagraphElement>(who, wipe(24, 34))
  // logline in, then out upward before the hobbies arrive in the same slot: the column never holds both. It holds
  // whole from 46 to 53 around its own rest (49): it used to be whole for 1 svh only, at no rest (QA, 12 Dec).
  const logline = useTrack<HTMLParagraphElement>(who, [...wipe(40, 46), { at: 53, ct: 0, cr: 0, cb: 0, cl: 0 }, { at: 57, ct: 0, cr: 0, cb: 100, cl: 0, e: 'camera' }])
  const traitsWin = useTrack<HTMLDivElement>(who, [
    { at: 66, o: 0 },
    { at: 71, o: 1, e: 'out' },
  ])
  const rollEl = useRef<HTMLUListElement | null>(null)
  const roll = useTrack<HTMLUListElement>(who, (L): Kf[] => {
    const el = rollEl.current
    const win = el?.parentElement
    const items = el ? ([...el.children] as HTMLElement[]) : []
    // Whole traits only, at both rests (QA 12 Dec: a fixed 15svh window cut the third trait in half at rest 73).
    // The window ends at the bottom of the last trait that fits in 19svh (above the letterbox at 91); the roll
    // (74-86) stops with the first trait of the last page at the window's top, and that last page has its own
    // rest (88). The window is never shorter than the tallest trait, so every trait can stand whole.
    const max = 19 * L.svh
    let fitH = max
    let dist = 0
    if (el && items.length) {
      // fractional offsets inside the list (offsetTop/offsetHeight round, and a 0.6 px overhang reads as a cut line)
      const top0 = el.getBoundingClientRect().top - el.offsetTop
      const box = items.map((it) => {
        const r = it.getBoundingClientRect()
        return { top: r.top - top0, bottom: r.bottom - top0 }
      })
      let b = 0
      for (const x of box) {
        if (x.bottom <= max + 0.5) b = x.bottom
        else break
      }
      fitH = b || max
      const tallest = Math.max(...box.map((x) => x.bottom - x.top))
      if (tallest > fitH + 0.5) fitH = Math.min(max, tallest)
      const end = box[box.length - 1].bottom
      dist = box.find((x) => end - x.top <= fitH + 0.5)?.top ?? Math.max(0, end - fitH)
    }
    if (win) win.style.height = `${Math.ceil(fitH)}px`
    return [
      { at: 74, y: 0 },
      { at: 86, y: -dist },
    ]
  })
  const rollRef = useCallback(
    (el: HTMLUListElement | null) => {
      rollEl.current = el
      return roll(el)
    },
    [roll],
  )

  return (
    <section ref={(el) => clock.section(who, el)} className="ch" style={{ height: `${ch.len}svh` }} aria-labelledby={left ? 'h-intro' : undefined} aria-label={left ? undefined : `${labels.bride}: ${P.prefix} ${P.name}`} data-ch={who}>
      {ch.rests.map((r) => (
        <div key={r} className="snap" style={{ top: `${r}svh` }} aria-hidden="true" />
      ))}
      <div className="layer z-read z-intro">
        <div ref={frame} className="intro-frame">
          <div
            className="intro-light"
            aria-hidden="true"
            style={{
              background: `radial-gradient(ellipse ${Math.round(imgW * 0.9)}px ${Math.round(imgH * 0.42)}px at ${Math.round(imgX + face[0] * imgW)}px ${Math.round(14 * svh + face[1] * imgH)}px, rgb(255 246 214 / 0.55), rgb(255 240 184 / 0) 70%)`,
            }}
          />
          <img
            ref={push}
            className="intro-person"
            src={P.image}
            alt={`${P.prefix} ${P.name}`}
            width={760}
            height={1514}
            loading="lazy"
            decoding="async"
            style={{
              left: imgX,
              top: 14 * svh,
              width: imgW,
              height: imgH,
              transformOrigin: `${face[0] * 100}% ${face[1] * 100}%`,
              maskImage: feather,
              WebkitMaskImage: feather,
            }}
          />
          {/* the name sits clear of the frame's top edge: tall marks above it (the ઇ-matra of પ્રિ) rise about 0.2em
              over the line box */}
          <p className="intro-name" style={{ ...(left ? { right: vw - colR } : { left: colL }), top: `calc(9svh + 12px + ${Math.round(0.2 * nameSize)}px)` }} lang={lang}>
            <span ref={prefix} className="intro-prefix fx">
              {P.prefix}
            </span>
            <span ref={name} className="v-display fx" style={{ fontSize: nameSize }}>
              {P.name}
            </span>
          </p>
          <div className="intro-credits" style={{ left: credX, width: credW, top: '27svh' }}>
            <p ref={prof} className="intro-prof" style={{ clipPath: 'inset(0 100% 0 0)' }}>
              {P.profession}
            </p>
          </div>
          <div className="intro-credits" style={{ left: credX, width: credW, top: '38svh', height: '30svh' }}>
            <p ref={logline} className="v-body intro-logline" style={{ clipPath: 'inset(0 100% 0 0)', position: 'absolute', inset: 0 }}>
              {P.logline}
            </p>
            <ul className="intro-hobbies" aria-label={labels.hobbies} style={{ position: 'absolute', inset: 0 }}>
              {P.hobbies.map((h, i) => (
                <Hobby key={i} who={who} at={57 + i * 2.2} text={h} />
              ))}
            </ul>
          </div>
          <div ref={traitsWin} className="intro-credits intro-traits-win fx" style={{ left: credX, width: credW, top: '71svh', height: '19svh' }}>
            <ul
              ref={rollRef}
              className="intro-traits"
              aria-label={labels.traits}
            >
              {P.traits.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
        {left && (
          <div ref={band} className="intro-band fx" style={{ top: '91svh', bottom: 'auto' }}>
            <h2 id="h-intro" tabIndex={-1} className="intro-h2">
              {heading}
            </h2>
          </div>
        )}
      </div>
    </section>
  )
}

function Hobby({ who, at, text }: { who: Who; at: number; text: string }) {
  const ref = useTrack<HTMLLIElement>(who, [
    { at, ct: 0, cr: 100, cb: 0, cl: 0 },
    { at: at + 6, ct: 0, cr: 0, cb: 0, cl: 0, e: 'out' },
  ])
  return (
    <li ref={ref} style={{ clipPath: 'inset(0 100% 0 0)' }}>
      {text}
    </li>
  )
}
