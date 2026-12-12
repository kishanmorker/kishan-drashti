// The welcome (W1): a still, quiet doorway, the invitation drawn in hairline and waiting to be inked in. A geometric
// toran rule with one kanku dot, the blessing, giant hairline શુભ and લાભ as the doorposts either side of the names,
// and the kept OpenButton as the door at the foot of the page, set as the cover's call to action: a card of gali ink
// with a painted kumkum edge, whose press sends the kanku line out as a ring. No scrolling until it opens.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COPY } from '@/data/invitationData'
import { OpenButton, type OpenButtonTheme } from '../_shared/OpenButton'
import { COUPLE, markQaReady } from '../_shared/kit'
import { actions, blessing, dateRange, DOORPOSTS, UI, type Lang } from './data/copy'
import { fitAll, type Fit } from './engine/fit'
import { markPress } from './engine/contexts'
import { buzz } from './engine/haptic'
import { ensureFonts, fontsReady } from './engine/pass'
import { readViewport } from './engine/poses'
import { LangSwitch, SoundSwitch } from './ui/Controls'
import { NO_PREP } from './engine/prep'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The door, in C's own print: a card of ink with a crisp, painted kumkum edge (the kanku line's own card, as on every
 *  turn of the story) and a porcelain label set like C's controls (Anek 620, no tracking on Gujarati and Hindi).
 *  Ink and not kumkum for the body: the kept glass lights its tint up under the press (luminance to the 0.22nd power)
 *  and keeps it lit while the page leans in; a kumkum body went neon pink there (label 3.4:1), ink stays dark (label
 *  about 14:1 at rest and 9:1 while it opens). The ink is the page's gali ink with most of its blue taken out
 *  (#1D1F2B, not #1B1F36): the press lights it to a slate grey, where the full indigo flashed periwinkle. The press
 *  then sends the kanku line out of the card as a ring: ink at the back of the wave, kumkum on it, kumkum-lit ahead
 *  (paler colours vanish on porcelain, because the wave whitens its crest). */
const DOOR_THEME: OpenButtonTheme = {
  tint: '#1D1F2B',
  fill: 1,
  tintAmount: 0.96,
  text: '#F2F4F3',
  rim: '#C80E36',
  rimAlpha: 1,
  radius: 2,
  size: 'xl',
  weight: 620,
  tracking: 0,
  wave: ['#1B1F36', '#C80E36', '#C80E36', '#F2667A'],
}
const DOOR_THEME_EN: OpenButtonTheme = { ...DOOR_THEME, tracking: 0.01 }

/** Rows on the 815-tall grid (scaled to the screen's height): the doorposts now frame the names (શુભ above them on
 *  the left, લાભ below them on the right), and the door is the cover's call to action at the foot of the page, in
 *  the thumb's reach (74-81% of the height), with the language and sound under it. The type blocks are 40-50 px
 *  apart, the call to action a section break (about 70 px) below them. */
const Y_NAMES = 290
const Y_LABH = 420
const Y_DOOR = 600
const Y_CTL = 684

function decodeImg(src: string) {
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  return img.decode ? img.decode().catch(() => undefined) : new Promise((r) => (img.onload = img.onerror = r))
}

/** The kept sweep reads every image of the new page once through a 1x1 canvas before it draws it (its CORS check),
 *  and that read decodes the whole couple picture on the main thread, inside the reveal (phone QA: part of a long task).
 *  The same read here, in idle time on the welcome, leaves that decode in the browser's cache for the reveal. */
function warmCanvasDecode(src: string) {
  const img = new Image()
  img.src = src
  const go = () => {
    try {
      const c = document.createElement('canvas')
      c.width = c.height = 1
      const ctx = c.getContext('2d', { willReadFrequently: true })
      ctx?.drawImage(img, 0, 0, 1, 1)
      ctx?.getImageData(0, 0, 1, 1)
    } catch {
      /* only a warm-up */
    }
  }
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  img.decode().then(() => (ric ? ric(go, { timeout: 2000 }) : setTimeout(go, 200)), () => undefined)
}

/** ?to=<name>: the guest's name as plain text, at most 40 characters. */
function guestName(): string | null {
  try {
    const v = new URLSearchParams(location.search).get('to')
    if (!v) return null
    const t = v.replace(/[<>{}[\]\\`"]/g, '').replace(/\s+/g, ' ').trim()
    return t ? [...t].slice(0, 40).join('') : null
  } catch {
    return null
  }
}

function Toran({ M }: { M: number }) {
  const n = 13
  const tw = M / n
  const pts: string[] = []
  for (let i = 0; i <= n; i++) {
    pts.push(`${(i * tw).toFixed(2)},0`)
    if (i < n) pts.push(`${(i * tw + tw / 2).toFixed(2)},12`)
  }
  return (
    <svg className="toran" width={M} height={24} viewBox={`0 -1 ${M} 25`} aria-hidden="true" focusable="false">
      <polyline points={pts.join(' ')} fill="none" stroke="#1B1F36" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={M / 2} cy={20} r={2.5} fill="#C80E36" />
    </svg>
  )
}

/** The blessing with its two ॥ set apart by margins, not spaces: the ॥ comes from a fallback face, and the kept
 *  sweep's picture of the page (canvas text) spaced it wider than the page does, so the line shifted on the press. */
function Blessing({ text }: { text: string }) {
  const m = /^॥\s*(.*?)\s*॥$/.exec(text)
  if (!m) return <>{text}</>
  return (
    <>
      <span aria-hidden="true">॥</span>
      {m[1]}
      <span aria-hidden="true">॥</span>
    </>
  )
}

/** A doorpost, drawn into a canvas of its own. The kept sweep paints the welcome into a picture for its press (the
 *  bend leans that picture, not the page), and canvas text has no width axis: as DOM text the condensed hairline
 *  painted 60% wider there, and લાભ ran off the screen for the second the page leaned in. Drawn here with the
 *  canvas's own font-stretch (condensed is wdth 75, the fit's width), the page and its picture are the same pixels.
 *  The baseline is where a line box of line-height 1 at `top` puts it; `pad` leaves room for marks above and below. */
function Door({ text, size, M, top, right }: { text: string; size: number; M: number; top: number; right?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [faces, setFaces] = useState(0)
  const pad = Math.ceil(size * 0.25)
  const h = size + 2 * pad
  // Canvas text is not redrawn by the browser when a face arrives (DOM text is): draw again on every font load.
  useEffect(() => {
    const again = () => setFaces((n) => n + 1)
    document.fonts.addEventListener('loadingdone', again)
    return () => document.fonts.removeEventListener('loadingdone', again)
  }, [])
  useLayoutEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const dpr = Math.min(3, window.devicePixelRatio || 1)
    cv.width = Math.round(M * dpr)
    cv.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.font = `120 ${size}px ${getComputedStyle(cv).fontFamily}`
    ctx.fontStretch = 'condensed'
    ctx.fillStyle = '#1B1F36'
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = right ? 'right' : 'left'
    const mt = ctx.measureText(text)
    const asc = mt.fontBoundingBoxAscent
    const desc = mt.fontBoundingBoxDescent
    ctx.fillText(text, right ? M : 0, pad + (size - (asc + desc)) / 2 + asc)
  }, [text, size, M, h, pad, right, faces])
  return <canvas ref={ref} className="w-abs door" aria-hidden="true" style={{ top: top - pad, height: h }} />
}

export function Welcome({
  lang,
  setLang,
  sound,
  setSound,
  onReveal,
  resetKey,
  onReady,
}: {
  lang: Lang
  setLang: (l: Lang) => void
  sound: boolean
  setSound: (v: boolean) => void
  onReveal: () => void
  resetKey: number
  /** The welcome is set (fonts in, the couple decoded): the story behind it may be prepared now. */
  onReady?: () => void
}) {
  const c = COPY[lang]
  const [fontsOk, setFontsOk] = useState(false)
  const [ready, setReady] = useState(false)
  const [doors, setDoors] = useState<[Fit, Fit] | null>(null)
  const vp = useMemo(readViewport, [])
  const W = vp.vw / vp.hs > 0.75 ? Math.min(480, vp.vw) : vp.vw
  const H = vp.hs
  const narrow = W < 400
  const m = narrow ? 16 : 20
  const M = W - 2 * m
  const y = (v: number) => Math.round((v * H) / 815)
  const doorMax = narrow ? 132 : 150
  const guest = useMemo(guestName, [])

  // Gating: the type waits for both families (at most 1.5 s); the door waits for Anek 760 and the decoded hero
  // couple (or 3 s), so the sweep never reveals fallback type or an empty couple.
  useEffect(() => {
    let alive = true
    Promise.race([
      Promise.all([
        document.fonts.load('120 150px "Anek Gujarati"', 'શુભ લાભ'),
        document.fonts.load('400 18px "Noto Serif Gujarati"', 'પ્રિય સ્વજન'),
        lang === 'hi' ? ensureFonts('hi') : null,
      ]),
      sleep(1500),
    ]).then(() => alive && setFontsOk(true))
    Promise.race([Promise.all([document.fonts.load('760 100px "Anek Gujarati"', 'આરવ પ્રિયા'), decodeImg(COUPLE.hero)]), sleep(3000)]).then(() => {
      if (!alive) return
      setReady(true)
      markQaReady()
      onReady?.()
      if (!NO_PREP) warmCanvasDecode(COUPLE.hero)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Doorposts: hairline, condensed; Latin words are fitted to at most 0.55 of the measure.
  useEffect(() => {
    if (!fontsOk) return
    let alive = true
    ensureFonts(lang).then(() => {
      if (!alive) return
      const [a, b] = DOORPOSTS[lang]
      const Mx = lang === 'en' ? 0.55 * M : M
      const f = fitAll(
        [
          { key: 'a', text: a, M: Mx, Hc: 1000, maxSize: doorMax, wdths: [75], weight: 120, breakable: false, minSize: 60 },
          { key: 'b', text: b, M: Mx, Hc: 1000, maxSize: doorMax, wdths: [75], weight: 120, breakable: false, minSize: 60 },
        ],
        lang,
        fontsReady(lang),
      )
      setDoors([f.get('a')!, f.get('b')!])
    })
    return () => {
      alive = false
    }
  }, [fontsOk, lang, M, doorMax])

  const doorSize = Math.min(doors?.[0].size ?? doorMax, doors?.[1].size ?? doorMax)
  const a = actions(lang)
  return (
    <div className={`welcome ${narrow ? 'narrow' : ''}`} data-fonts={fontsOk ? '1' : '0'} data-qa="welcome">
      <div className="wcol" style={{ ['--W' as string]: `${W}px`, ['--m' as string]: `${m}px`, ['--M' as string]: `${M}px` }}>
        <div className="w-abs" style={{ top: y(24) }}>
          <Toran M={M} />
        </div>
        <p className="w-abs wtext b21 w5 kum center wbless" style={{ top: y(60) }}>
          <Blessing text={blessing(lang)} />
        </p>
        {fontsOk && <Door text={DOORPOSTS[lang][0]} size={doorSize} M={M} top={y(98)} />}
        <div className="w-abs wtext wmid" style={{ top: y(Y_NAMES) }}>
          <p className="b17s slate">{guest ? `${c.guestPrefix} ${guest},` : UI.guestLine[lang]}</p>
          <h1 className="wnames">{c.coupleLine}</h1>
          <p className="s15 slate">{dateRange(lang)}</p>
        </div>
        {fontsOk && <Door text={DOORPOSTS[lang][1]} size={doorSize} M={M} top={y(Y_LABH)} right />}
        <div className="w-abs wbtn" style={{ top: y(Y_DOOR) }} inert={!ready} onPointerDownCapture={markPress}
          onClickCapture={() => sound && buzz()}
          onKeyDownCapture={(e) => (e.key === 'Enter' || e.key === ' ') && markPress()}>
          <OpenButton label={a.open} pendingLabel={a.pending} successLabel={a.success} onReveal={onReveal} resetKey={resetKey} muted={!sound} theme={lang === 'en' ? DOOR_THEME_EN : DOOR_THEME} />
        </div>
        <div className="w-abs wctl" style={{ top: y(Y_CTL) }}>
          <LangSwitch lang={lang} setLang={setLang} className="wseg" />
          <SoundSwitch lang={lang} sound={sound} setSound={setSound} />
        </div>
      </div>
    </div>
  )
}
