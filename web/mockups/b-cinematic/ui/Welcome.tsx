// The welcome: a lamp-lit teaser poster. Kohl night, the names lit ivory-to-brass by a warm key, the couple lit by the
// same key with a brass rim, and at the foot, where a film poster carries its billing, the kept OpenButton as a lit
// brass ticket just above the release-date line (the couple's feet sink into the night under it; their faces and
// joined hands stay clear). Its wave rises from there like footlights: kumkum, ember, brass, lamp-white. Built
// only from what the button's gather can paint (backgrounds, gradients, text, images, canvases): condensed words live
// in the canvas.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { OpenButton, type OpenButtonTheme } from '../../_shared/OpenButton'
import { markQaReady } from '../../_shared/kit'
import { loadHero } from '../assets'
import { coverNamesLayout } from '../clock'
import { UI } from '../copy'
import { measureGeo, type Geo } from '../geo'
import { SCENES } from '../scenes'
import { markPress } from '../contexts'
import { paintPlate, paintPoster, paintWelcome } from '../stage/plates'
import { castUrl, decodeCast } from '../stage/Stage'
import { LangSwitch } from './Chrome'
import { Toran } from './parts'

/** B's look for the kept button (the shared `theme` prop; its press, bend and wave are the kept ones): a brass ticket
 *  lit by the key (kohl label, lamp-white rim, a 6px title-card corner like the film's own reply button) and a wave of
 *  B's lamp light (kumkum at the back of the wake, then ember, brass and a warm lamp-white front: an indigo back
 *  vanished into the night and left only a thin line). The label in the poster voice comes from `.w-open`'s
 *  font-stretch. Label on the rendered brass: 5.96-6.12:1 measured (stage-2 log). */
const TICKET: OpenButtonTheme = {
  tint: '#F2B854',
  fill: 0.94,
  tintAmount: 0.75,
  text: '#15163A',
  rim: '#FFF1D2',
  rimAlpha: 0.85,
  radius: 6,
  size: 'xl',
  wave: ['#A3162F', '#E8612A', '#F6B44C', '#FFE6B5'],
  tracking: 0.03,
  weight: 680,
}

export function Welcome({
  lang,
  onLang,
  sound,
  onSound,
  guest,
  resetKey,
  onReveal,
  onPoster,
}: {
  lang: LangCode
  onLang: (l: LangCode) => void
  sound: boolean
  onSound: (on: boolean) => void
  guest: string
  resetKey: number
  onReveal: () => void | Promise<void>
  onPoster: (cv: HTMLCanvasElement) => void
}) {
  const c = COPY[lang]
  const ui = UI[lang]
  const cv = useRef<HTMLCanvasElement>(null)
  const [geo, setGeo] = useState<Geo>(() => measureGeo())

  useLayoutEffect(() => {
    let t = 0
    const on = () => {
      clearTimeout(t)
      t = window.setTimeout(() => setGeo(measureGeo()), 120)
    }
    addEventListener('resize', on)
    return () => {
      removeEventListener('resize', on)
      clearTimeout(t)
    }
  }, [])

  // paint the welcome canvas (and pre-paint the first film frame for the reveal) once fonts and the hero are in
  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        const img = await loadHero()
        if (document.fonts?.ready) await document.fonts.ready
        const names = await coverNamesLayout(lang, geo, img)
        if (dead || !cv.current) return
        paintWelcome(cv.current, geo, img, names, devicePixelRatio || 1)
        markQaReady()
        const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback
        const paint = () => {
          if (dead) return
          const poster = document.createElement('canvas')
          const fogTop = innerHeight - 24 - geo.safeBottom - 27 - 56
          paintPoster(poster, geo, paintPlate(SCENES.cover, geo), img, names, devicePixelRatio || 1, fogTop)
          onPoster(poster)
          // the title card's cast, decoded off the main thread while the guest reads the welcome: the stage's boot
          // then only uploads it
          void decodeCast(castUrl(SCENES.cover.cast)).catch(() => {})
        }
        if (idle) idle(paint, { timeout: 900 })
        else setTimeout(paint, 60)
      } catch (e) {
        console.warn('welcome paint failed', e)
        markQaReady()
      }
    })()
    return () => {
      dead = true
    }
  }, [lang, geo, onPoster])

  return (
    <main
      className="welcome"
      onClickCapture={(e) => {
        if (!(e.target as HTMLElement).closest('[data-qa="open"]')) return
        markPress()
        const nav = navigator as Navigator & { userActivation?: { isActive: boolean } }
        if (nav.userActivation?.isActive !== false) nav.vibrate?.(12)
      }}
    >
      <canvas ref={cv} className="w-canvas" aria-hidden="true" />
      <div className="w-top">
        <LangSwitch lang={lang} onLang={onLang} />
        <button type="button" role="switch" aria-checked={sound} className="w-sound press" onClick={() => onSound(!sound)}>
          <span>{ui.sound}</span>
          <span className="w-knob" aria-hidden="true">
            <span />
          </span>
        </button>
      </div>
      <Toran id="w-toran" className="w-toran" />
      <p className="w-deity t-l">{c.firstHeading}</p>
      {guest && (
        <p className="w-guest t-m">
          {c.guestPrefix} {guest},
        </p>
      )}
      <h1 className="sr">{c.coupleLine}</h1>
      <p className="sr">{ui.coupleAlt}</p>
      <div className="w-open">
        <OpenButton label={ui.open} pendingLabel={ui.opening} successLabel={ui.welcome} onReveal={onReveal} resetKey={resetKey} muted={!sound} theme={TICKET} />
      </div>
      <p className="w-foot t-m">
        {c.dateBigLine}, {c.cityShort}
      </p>
    </main>
  )
}
