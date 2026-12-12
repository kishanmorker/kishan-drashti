// The welcome (W1) and the veiled cover (spec 3). Plain DOM only, so the kit's dom-snapshot paints it faithfully into
// the sweep's two pictures: one sky div (gradients), the couple <img>, the baked 2D veil canvases, a glow div and the
// mist div. No masks, filters, shadows or pseudo-element visuals here. After the wave the cover's silk drifts off
// along the breeze (1.4 s, transform only), then the WebGL stage takes over on an identical frame.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { OpenButton } from '../../_shared/OpenButton'
import { COUPLE } from '../../_shared/kit'
import { ANCHORS } from '../anchors'
import { NEW } from '../copy'
import { haptic } from '../lib/sound'
import { coupleBox, viewport, type Box } from '../story/layout'
import { bakeVeil, driftPad, unveilShift } from '../stage/veilBake'
import { idle, want } from '../stage/textures'
import { SILK, WORLDS, cssMist, cssSky } from '../worlds'
import { PALETTES, buttonPool, buttonTheme, type PaletteId } from '../palettes'
import { BellIcon } from './icons'
import { LangSegments } from './TopBar'

interface BdGeo {
  W: number
  H: number
  LH: number
  svh: number
  box: Box
  hands: [number, number]
  /** the names' bottom: no bandhani dots above it (QA: they landed between આરવ and સંગ) */
  namesB: number
}

function measure(): BdGeo {
  const vp = viewport()
  const svh = vp.H / 100
  const Hb = 68 * svh
  const Bw = (Hb * 1220) / 1514
  const h1 = document.querySelector<HTMLElement>('[data-frame="names"] h1')
  const nb = h1 ? h1.getBoundingClientRect().bottom : 13.25 * svh + 58
  const namesB = nb > 0 ? nb : 13.25 * svh + 58
  const box = coupleBox({ W: vp.W, Hb, Bw }, namesB + 16)
  return { W: vp.W, H: vp.H, LH: vp.LH, svh, box, hands: [box[0] + ANCHORS.hands[0] * box[2], box[1] + ANCHORS.hands[1] * box[3]], namesB }
}

export function Backdrop({ phase, unveil, fontsKey }: { phase: 'welcome' | 'cover' | 'story'; unveil: boolean; fontsKey: string }) {
  const [geo, setGeo] = useState<BdGeo | null>(null)
  const [baked, setBaked] = useState(false)
  const welcomeRef = useRef<HTMLCanvasElement>(null)
  const coverRef = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const run = () => setGeo(measure())
    run()
    addEventListener('resize', run)
    return () => removeEventListener('resize', run)
  }, [fontsKey])

  // bake the two veils once the hero is decoded (idle time), then decode the stage's textures
  useEffect(() => {
    if (!geo) return
    let cancelled = false
    idle(() => {
      if (cancelled) return
      const dpr = Math.min(1.5, devicePixelRatio || 1)
      const box = { x: geo.box[0], y: geo.box[1], w: geo.box[2], h: geo.box[3] }
      const spark = SILK.welcome.spark
      if (welcomeRef.current) bakeVeil(welcomeRef.current, { W: geo.W, H: geo.LH, dpr, box, core: SILK.welcome.silk, dots: SILK.welcome.dots, spark, clearTop: geo.namesB + 8 })
      // the drifting copy is baked larger than the screen (left and below) at a slightly lower density of pixels
      if (coverRef.current) bakeVeil(coverRef.current, { W: geo.W, H: geo.LH, dpr: Math.min(dpr, 1.25), box, core: '#FFF6E0', dots: SILK.welcome.dots, spark, clearTop: geo.namesB + 8, ...driftPad(geo.W, geo.LH) })
      setBaked(true)
      idle(() => {
        want('lagna', 1)
        want('groom', 1)
        want('bride', 1)
      }, 1200)
    }, 300)
    return () => {
      cancelled = true
    }
  }, [geo])

  if (!geo) return <div className="bd" aria-hidden="true" />
  const w = WORLDS.dawn
  const [bx, by, bw, bh] = geo.box
  const halo: [number, number, number, number] = [geo.hands[0], by + 0.34 * bh, 0.34 * bh, 0.42 * bh]
  const mistLine = 76 * geo.svh
  const edge = 9 * geo.svh
  const glowR = 0.22 * bh * 1.6
  const [dx, dy] = unveilShift(geo.W, geo.H)
  const pad = driftPad(geo.W, geo.LH)
  const veilStyle = (show: boolean, drift: boolean): CSSProperties =>
    ({
      opacity: baked ? 1 : 0,
      display: show ? 'block' : 'none',
      ...(drift ? { left: -pad.padL, width: geo.W + pad.padL, height: geo.LH + pad.padB } : null),
      '--dx': `${dx.toFixed(0)}px`,
      '--dy': `${dy.toFixed(0)}px`,
    }) as CSSProperties
  return (
    <div className="bd" aria-hidden="true">
      <div className="bd-sky" style={{ background: cssSky(w, geo.W, geo.H, halo) }} />
      <div className="bd-grain" />
      <img className="bd-couple" data-unveil={unveil ? '1' : '0'} src={COUPLE.hero} alt="" style={{ left: bx, top: by, width: bw, height: bh, transformOrigin: `${(geo.hands[0] - bx).toFixed(0)}px ${(geo.hands[1] - by).toFixed(0)}px` }} />
      {!baked && (
        <div
          className="bd-veil"
          style={{ background: `radial-gradient(${Math.round(bh * 1.2)}px ${Math.round(bh * 1.25)}px at ${Math.round(geo.hands[0])}px ${Math.round(by + bh * 0.42)}px, rgba(255,248,241,0.82) 0%, rgba(255,248,241,0.55) 55%, rgba(255,248,241,0.4) 100%)` }}
        />
      )}
      <canvas ref={welcomeRef} className="bd-veil" style={veilStyle(phase === 'welcome', false)} />
      <canvas ref={coverRef} className="bd-veil bd-drift" data-unveil={unveil ? '1' : '0'} style={veilStyle(phase !== 'welcome', true)} />
      <div
        className="bd-glow"
        style={{
          left: geo.hands[0] - glowR,
          top: geo.hands[1] - glowR,
          width: glowR * 2,
          height: glowR * 2,
          opacity: unveil || phase === 'story' ? 0.3 : 0.45,
          background: 'radial-gradient(closest-side, rgba(255,246,214,0.95) 0%, rgba(247,217,138,0.75) 22%, rgba(247,217,138,0.28) 55%, rgba(247,217,138,0) 100%)',
        }}
      />
      <div className="bd-mist" style={{ top: mistLine - edge, background: cssMist(w, mistLine, edge) }} />
    </div>
  )
}

export function WelcomeControls({
  lang,
  setLang,
  sound,
  setSound,
  onReveal,
  welcomeKey,
  palette,
  onPalette,
}: {
  lang: LangCode
  setLang: (l: LangCode) => void
  sound: boolean
  setSound: (s: boolean) => void
  onReveal: () => void
  welcomeKey: number
  palette: PaletteId
  onPalette: (el: HTMLElement) => void
}) {
  const c = COPY[lang]
  const n = NEW[lang]
  // one tap does everything: tilt permission (iOS), one haptic tick; then the kept sequence. The page's own audio
  // context is created after the sweep (App), not here: the kit's bell already makes one inside this tap, and a second
  // one cost 48 ms of the open tap on a 4x-slowed CPU (phone QA, 12 Dec)
  const onTapCapture = () => {
    try {
      const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
      DOE?.requestPermission?.().catch(() => {})
    } catch {
      /* no tilt */
    }
    haptic()
  }
  return (
    <>
      <LangSegments lang={lang} setLang={setLang} className="w-lang" />
      {/* stage 3: the palette chooser on the welcome too (plain DOM: the sweep paints this page) */}
      <button type="button" className="w-pal" data-qa="palette-welcome" aria-haspopup="dialog" aria-label={`${n.paletteLabel}: ${PALETTES[palette].name[lang]}`} onClick={(e) => onPalette(e.currentTarget)}>
        <span className="kodi" aria-hidden="true">
          {[1, 2, 4, 5].map((k) => (
            <i key={k} style={{ background: PALETTES[palette].chip[k] }} />
          ))}
        </span>
      </button>
      {/* a pool of pearl light under the button (its clear glass shows what lies behind it, and its label is dark ink) */}
      <div className="w-pool" aria-hidden="true" style={{ background: `radial-gradient(closest-side, ${buttonPool()} 0%, ${buttonPool()}cc 50%, ${buttonPool()}00 100%)` }} />
      <div className="w-open" onClickCapture={onTapCapture}>
        {/* the kept button (its press, bend and wave unchanged), dressed in E's palette (owner, 12 Dec) */}
        <OpenButton key={palette} label={n.openInvitation} pendingLabel={c.actionPending} successLabel={c.actionSuccess} onReveal={onReveal} resetKey={welcomeKey} muted={!sound} theme={buttonTheme()} />
      </div>
      <div className="w-sound">
        <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)}>
          <BellIcon off={!sound} />
          {sound ? n.soundOn : n.soundOff}
        </button>
      </div>
    </>
  )
}
