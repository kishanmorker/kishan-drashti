// The welcome: one quiet card in two inks, built only from parts the kept gather and wave can photograph (text,
// one <img>, flat colours, radial gradients). The kept OpenButton is the only control besides the top bar.
import { useEffect, useMemo, useState } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { OpenButton, type OpenButtonTheme } from '../../_shared/OpenButton'
import { COUPLE } from '../../_shared/kit'
import { blessingOf } from '../copy'
import { fontEpoch, fontsReady, onFontEpoch } from '../type/fit'
import { predecode } from '../stage/Stage'
import { coverGeo, dabSideTop } from './geometry'
import { useViewport } from './hooks'

/** The kept open button in A's two inks (12 Dec, owner): the closing's hero pill printed on the welcome. A kumkum
 *  pill with a haldi label (the page's own primary button, `.btn-primary`), a brass (pital) rim like a kankotri's
 *  foil edge. The tint is a touch redder than the names' kumkum, so the kept press light (which brightens the glass
 *  about 3.5x) flashes fresh kanku red, not pink. The wave runs from the welcome's haldi into the cover's kumkum:
 *  a pale haldi line at the front, kesar right behind it, kanku red, then kumkum, the colour of the card it uncovers.
 *  Label on the glass, measured: 7.9:1 at rest. */
export const OPEN_THEME: OpenButtonTheme = {
  tint: '#6C0C12',
  fill: 1,
  tintAmount: 0.95,
  text: '#F6D365',
  rim: '#F3C15A',
  rimAlpha: 0.62,
  wave: ['#6A0C1F', '#C42A1E', '#EE8A22', '#FFE7A0'],
  font: 'var(--f)',
  tracking: 0.01,
  weight: 650,
}
/** Width from which the welcome's button is the hero size (60 px); below it, A's standard 48 px. */
const HERO_W = 400

/** Images decoded ahead during the welcome (kept referenced until the page goes). */
const warmed: HTMLImageElement[] = []

/** 0 until the display voice is in (or 1.5 s passed); then the font epoch, which moves whenever a face loads, so
 *  every fitted line re-fits once the real font arrives. */
export function useNamesFont(lang: LangCode): number {
  const [inFor, setIn] = useState<LangCode | null>(null)
  const [ep, setEp] = useState(fontEpoch)
  useEffect(() => {
    const off = onFontEpoch(setEp)
    setEp(fontEpoch())
    return off
  }, [])
  useEffect(() => {
    let live = true
    const c = COPY[lang]
    fontsReady(lang, `${c.groom}${c.bride}${c.blessing}`).then(() => {
      if (live) setIn(lang)
    })
    return () => {
      live = false
    }
  }, [lang])
  return inFor === lang ? ep : 0
}

export function Welcome({
  lang,
  muted,
  guest,
  resetKey,
  onOpen,
  onReady,
}: {
  lang: LangCode
  muted: boolean
  guest: string | null
  resetKey: number
  onOpen: () => void
  onReady: () => void
}) {
  const { vw, svh } = useViewport()
  const fontsIn = useNamesFont(lang)
  const [seen, setSeen] = useState(false)
  const geo = useMemo(() => coverGeo(vw, svh, lang, fontsIn), [vw, svh, lang, fontsIn])
  const c = COPY[lang]
  useEffect(() => {
    if (fontsIn && !seen) {
      setSeen(true)
      onReady()
      // while the guest reads the welcome: decode the stage's first texture off the main thread, and the cover's
      // <img> at full size, so neither the reveal nor the stage's boot decodes on the main thread (QA, 12 Dec)
      const warm = () => {
        predecode('lagna', svh)
        const im = new Image()
        im.src = COUPLE.hero
        im.decode().catch(() => {})
        warmed.push(im)
      }
      if (typeof requestIdleCallback === 'function') requestIdleCallback(warm, { timeout: 1500 })
      else setTimeout(warm, 300)
    }
  }, [fontsIn, seen, onReady])
  const { box } = geo
  // The button is the last line of the card's centre column, on the couple's axis: blessing, names, couple, date,
  // then the button, 14 px under the date (12 px at the small size). It never sits closer than 18 px to the
  // screen's bottom edge (plus the safe area).
  const hero = vw >= HERO_W
  const btnH = hero ? 60 : 48
  const openTop = Math.round(geo.dateTop + 23 + (hero ? 14 : 12))
  return (
    <div className={`welcome ${seen ? 'names-in' : 'names-wait'}`}>
      <div className="dab dab-tl" aria-hidden="true" />
      <div className="dab dab-side" aria-hidden="true" style={{ top: dabSideTop(geo) }} />
      <p className="lk-blessing">{blessingOf(lang)}</p>
      {guest && (
        <p className="lk-guest">
          {c.guestPrefix} {guest},
        </p>
      )}
      <h1 className="lk-names" aria-label={c.coupleLine}>
        <span
          className="lk-name v-display"
          aria-hidden="true"
          style={{ top: geo.groomTop, right: vw - geo.colR, fontSize: geo.size }}
        >
          {c.groom}
        </span>
        <span className="lk-name v-display" aria-hidden="true" style={{ top: geo.brideTop, left: geo.colL, fontSize: geo.size }}>
          {c.bride}
        </span>
      </h1>
      <img
        className="lk-couple"
        src={COUPLE.hero}
        alt=""
        width={1220}
        height={1514}
        decoding="sync"
        fetchPriority="high"
        style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
      />
      <p className="lk-date" style={{ top: geo.dateTop }}>
        {c.dayNum} {c.monthYear}, {c.cityShort}
      </p>
      <div className="lk-open" style={{ top: `min(${openTop}px, calc(100% - ${btnH + 18}px - var(--safe-b)))` }}>
        <OpenButton
          label={c.actionIdle}
          pendingLabel={c.actionPending}
          successLabel={c.actionSuccess}
          onReveal={onOpen}
          resetKey={resetKey}
          muted={muted}
          theme={{ ...OPEN_THEME, size: hero ? 'xl' : 'lg' }}
        />
      </div>
    </div>
  )
}
