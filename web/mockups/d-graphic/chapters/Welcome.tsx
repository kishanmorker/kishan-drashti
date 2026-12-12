// The closed card (spec 3): a flat mor field, the names, the kanku chandlo with the date, and the kept OpenButton.
// The one page-load moment: the two names stretch along the width axis, then the chandlo stamps in.
import { useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { OpenButton } from '../../_shared/OpenButton'
import { prefersReducedMotion } from '../../_shared/kit'
import { Names, useNamesLayout } from './Names'
import { TopBar } from '../ui/TopBar'
import { PaletteButton, PaletteMenu } from '../ui/SceneUi'
import { PAL, openTheme } from '../palette'
import { place } from '../type/fit'
import { armAudio, haptic } from '../audio'
import type { Env } from '../env'
import type { Lang } from '../copy'

export function DateDisc({ env, D, style, discRef }: { env: Env; D: number; style: React.CSSProperties; discRef?: React.Ref<HTMLDivElement> }) {
  const { t, fam } = env
  const num = place(t.dayNum, fam, { w: 0.46 * D, capH: 0.3 * D, inkTop: 0 })
  // (stage 3) the chokha ring is a border and the print its own circle behind the face: the open sweep paints a copy
  // of the welcome for its bend, and that copy has no box-shadows (the ring and the print used to vanish in the bend)
  return (
    <div ref={discRef} className="disc-wrap" style={{ position: 'absolute', width: D, height: D, ...style }}>
      <span className="disc-print" aria-hidden="true" />
      <div className="disc solid">
        <span style={{ fontSize: num.fs, lineHeight: 0.86, fontWeight: 800, fontStretch: '125%', color: 'var(--disc-ink)', fontKerning: 'none', marginTop: 8 }}>
          {t.dayNum}
        </span>
        <span className="t-b w7" style={{ marginTop: 6 }}>{t.monthYear}</span>
        <span className="t-s" style={{ marginTop: 0 }}>
          {t.weekday}, {t.cityShort}
        </span>
      </div>
    </div>
  )
}

export function Welcome({
  env, onReveal, resetKey, setLang, setMuted,
}: {
  env: Env
  onReveal: () => void
  resetKey: number
  setLang: (l: Lang) => void
  setMuted: (m: boolean) => void
}) {
  const { W, H, t } = env
  const L = useNamesLayout(env)
  const groom = useRef<HTMLSpanElement>(null)
  const bride = useRef<HTMLSpanElement>(null)
  const disc = useRef<HTMLDivElement>(null)
  const played = useRef(false)
  const D = 0.46 * W
  // the chandlo sits in the middle of the space between the names and the kept button (it used to hang just under
  // the names and leave a dead band above the button); never closer than 0.03 H to the names
  const btnTop = H - 44 - 64
  const discTop = L.b.inkB + Math.max(0.03 * H, (btnTop - L.b.inkB - D) / 2)

  useLayoutEffect(() => {
    if (played.current || prefersReducedMotion()) return
    played.current = true
    const els = [groom.current, bride.current].filter(Boolean) as HTMLElement[]
    const tl = gsap.timeline()
    els.forEach((el, i) => {
      const o = { w: 75, g: 600 }
      el.style.fontVariationSettings = `'wdth' 75, 'wght' 600`
      tl.to(o, {
        w: 125, g: 800, duration: 0.7, ease: 'power3.out',
        onUpdate: () => { el.style.fontVariationSettings = `'wdth' ${o.w.toFixed(1)}, 'wght' ${o.g.toFixed(0)}` },
        onComplete: () => { el.style.fontVariationSettings = '' },
      }, i * 0.08)
    })
    if (disc.current) tl.fromTo(disc.current, { scale: 0.6, rotation: -14 }, { scale: 1, rotation: -6, duration: 0.38, ease: 'back.out(2.2)' }, 0.62)
    return () => {
      tl.progress(1).kill()
      els.forEach((el) => (el.style.fontVariationSettings = ''))
    }
  }, [])

  const [palMenu, setPalMenu] = useState(false)
  const palBtn = useRef<HTMLButtonElement>(null)
  return (
    <div
      className="welcome"
      style={{ ['--poster' as string]: PAL.house.poster }}
      onClickCapture={(e) => {
        // the click comes after touchend, so the tap is already a user activation (audio may start, vibrate may run)
        if ((e.target as Element).closest?.('[data-qa="open"]')) {
          // D's own context is made after the sweep, not in this tap (stage 2 QA: the tap was a 312 ms task on the vivo,
          // with two audio-device startups in it); none at all while muted
          armAudio()
          haptic(10)
        }
      }}
    >
      <TopBar
        lang={env.lang}
        setLang={setLang}
        muted={env.muted}
        setMuted={setMuted}
        pal={PAL.house}
        extra={<PaletteButton lang={env.lang} open={palMenu} onOpen={() => { haptic(8); setPalMenu(true) }} btnRef={palBtn} />}
      />
      {palMenu ? <PaletteMenu lang={env.lang} onClose={() => { setPalMenu(false); palBtn.current?.focus() }} /> : null}
      <main>
        <Names env={env} L={L} groomRef={groom} brideRef={bride} />
        <DateDisc env={env} D={D} discRef={disc} style={{ left: (W - D) / 2, top: discTop, transform: 'rotate(-6deg)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(44px + env(safe-area-inset-bottom, 0px))', display: 'flex', justifyContent: 'center' }}>
          <OpenButton
            label={env.ui.open}
            pendingLabel={t.actionPending}
            successLabel={t.actionSuccess}
            muted={env.muted}
            resetKey={resetKey}
            onReveal={onReveal}
            theme={openTheme(env.palette)}
          />
        </div>
      </main>
    </div>
  )
}
