// Kinetic ceremony titles, printed huge behind the couple's heads (the safa tucks into the last line by ~15%).
// One key word lands on the font axes (wght 200 -> 780, wdth 75 -> 118, ease-ink) while a second ink plate, a
// little out of register, settles exactly under it (the page's two-ink print; wow pass); the other words rise
// through line masks. Then the title docks at the top for the reading frame (translate + scale) and leaves.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { CAL } from '../calib'
import type { Kf } from '../clock'
import type { ChId } from '../story'
import { fitLines } from '../type/fit'
import { keyIndex, wordList } from '../type/segment'
import { useTrack } from './hooks'

export interface TitleTiming {
  /** key word lands over [enter0, enter1]; the other words rise over [enter0, rise1] */
  enter: [number, number]
  rise1: number
  /** docks for the reading frame */
  dock: [number, number]
  /** leaves (null: stays) */
  leave: [number, number] | null
}

export interface TitleFit {
  lines: string[]
  size: number
  lineH: number
  top: number
  height: number
  dockTop: number
  dockScale: number
  /** bottom of the docked title (px) */
  dockBottom: number
}

export function titleFit(text: string, lang: LangCode, vw: number, svh: number, fontsIn: number, maxSize = 160, shrink = 1): TitleFit {
  void fontsIn
  const col = Math.min(vw, 480)
  const m = col <= 380 ? 20 : 24
  // FULL shot: box 62svh tall, feet at 90svh; the last line's baseline sits 0.1em under the safa's top.
  const safaTop = (90 - 0.983 * 62 + CAL.groomTop * 62) * svh
  const base = lang === 'en' ? 0.74 : 0.8
  const k = lang === 'en' ? 0.94 : 1.04
  // the title's top must stay under the top bar (72 px): caps the size for each line count
  const cap = (n: number) => (safaTop - 72) / (base - 0.1 + (n - 1) * k)
  const fit = fitLines(text, lang, (col - 2 * m) * shrink, 52, maxSize, 96, 2, cap)
  const { lines } = fit
  const size = fit.size
  const lineH = k * size
  const top = safaTop + 0.1 * size - base * size - (lines.length - 1) * lineH
  const height = lines.length * lineH
  const dockTop = 72
  const dockScale = Math.min(1, (lines.length > 1 ? 44 : 58) / lineH)
  return { lines, size, lineH, top, height, dockTop, dockScale, dockBottom: dockTop + height * dockScale }
}

/** titleFit plus a check of the rendered lines (key word at its final axes): if any line is wider than the
 *  column (a metric taken while a face was still loading), the title shrinks until it fits. */
export function useTitleFit(text: string, lang: LangCode, vw: number, svh: number, fontsIn: number, maxSize = 160) {
  const [shrink, setShrink] = useState(1)
  useEffect(() => setShrink(1), [text, lang, vw, svh, fontsIn])
  const fit = useMemo(() => titleFit(text, lang, vw, svh, fontsIn, maxSize, shrink), [text, lang, vw, svh, fontsIn, maxSize, shrink])
  const verify = useCallback(
    (h2: HTMLElement) => {
      const col = Math.min(vw, 480)
      const avail = col - 2 * (col <= 380 ? 20 : 24)
      const key = h2.querySelector<HTMLElement>('.title-key')
      const prev = key?.style.fontVariationSettings ?? ''
      if (key) key.style.fontVariationSettings = `'wght' 780, 'wdth' 118`
      let widest = 0
      for (const line of h2.querySelectorAll<HTMLElement>('.title-line')) {
        let w = 0
        for (const part of line.children) w += (part as HTMLElement).offsetWidth
        widest = Math.max(widest, w)
      }
      if (key) key.style.fontVariationSettings = prev
      if (widest > avail * 1.005) setShrink((s) => Math.max(0.5, s * (avail / widest) * 0.99))
    },
    [vw],
  )
  return { fit, verify }
}

export function Title({
  ch,
  text,
  lang,
  fit,
  color,
  plate,
  timing,
  id,
  verify,
}: {
  ch: ChId
  text: string
  lang: LangCode
  fit: TitleFit
  color: string
  /** the second ink, which lands out of register and settles under the key word */
  plate: string
  timing: TitleTiming
  id?: string
  verify?: (h2: HTMLElement) => void
}) {
  const { lines, size, lineH, top, height, dockTop, dockScale } = fit
  const own = useRef<HTMLHeadingElement | null>(null)
  useLayoutEffect(() => {
    if (own.current && verify) verify(own.current)
  })
  const allWords = lines.map((l) => wordList(l, lang))
  const keyI = keyIndex(allWords.flat(), lang)
  const [e0, e1] = timing.enter

  const titleRef = useTrack<HTMLHeadingElement>(ch, (): Kf[] => {
    const ks: Kf[] = [
      { at: e0 - 0.01, o: 0, y: 0, s: 1 },
      { at: e0, o: 1, y: 0, s: 1 },
      { at: timing.dock[0], o: 1, y: 0, s: 1 },
      { at: timing.dock[1], o: 1, y: dockTop - top, s: dockScale, e: 'camera' },
    ]
    if (timing.leave) {
      ks.push({ at: timing.leave[0], o: 1, y: dockTop - top, s: dockScale })
      ks.push({ at: timing.leave[1], o: 0, y: dockTop - top - 36, s: dockScale, e: 'out' })
    }
    return ks
  })

  let wi = 0
  return (
    <h2
      ref={(el) => {
        own.current = el
        return titleRef(el)
      }}
      id={id}
      tabIndex={-1}
      className="title v-display fx"
      aria-label={text}
      style={{ top, height, fontSize: size, color, lineHeight: `${lineH}px`, ['--plate' as string]: plate }}
    >
      {lines.map((line, li) => (
        <span className="title-line" key={li} aria-hidden="true">
          {allWords[li].map((w, k) => {
            const idx = wi++
            return (
              <span key={k}>
                {k > 0 ? ' ' : ''}
                {idx === keyI ? (
                  <KeyWord ch={ch} text={w} enter={timing.enter} size={size} />
                ) : (
                  <RiseWord ch={ch} text={w} from={e0 + li * 3} to={Math.min(timing.rise1 + li * 3, e1)} dist={lineH * 1.05} />
                )}
              </span>
            )
          })}
        </span>
      ))}
    </h2>
  )
}

function KeyWord({ ch, text, enter, size }: { ch: ChId; text: string; enter: [number, number]; size: number }) {
  const ref = useTrack<HTMLSpanElement>(ch, [
    { at: enter[0], w: 200, d: 75, o: 0 },
    { at: enter[0] + 3, w: 330, d: 86, o: 1, e: 'out' },
    { at: enter[1], w: 780, d: 118, o: 1, e: 'ink' },
  ])
  // the second plate: it inherits the key word's axes, starts 5% of an em out of register and settles under the
  // first ink by three quarters of the landing, then hides (nothing is painted twice at rest)
  const reg = enter[0] + (enter[1] - enter[0]) * 0.75
  const plate = useTrack<HTMLSpanElement>(ch, (): Kf[] => [
    { at: enter[0], x: -0.055 * size, y: 0.045 * size, o: 1 },
    { at: reg, x: 0, y: 0, o: 1, e: 'out' },
    { at: enter[1], x: 0, y: 0, o: 0 },
  ], { hide: true })
  return (
    <span ref={ref} className="title-key">
      <span ref={plate} className="title-plate" aria-hidden="true">
        {text}
      </span>
      {text}
    </span>
  )
}

function RiseWord({ ch, text, from, to, dist }: { ch: ChId; text: string; from: number; to: number; dist: number }) {
  const ref = useTrack<HTMLSpanElement>(ch, (): Kf[] => [
    { at: from, y: dist * 1.3, o: 0 },
    { at: from + 0.01, y: dist * 1.3, o: 1 },
    { at: to, y: 0, o: 1, e: 'out' },
  ])
  return (
    <span ref={ref} className="title-word">
      {text}
    </span>
  )
}
