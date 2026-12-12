// The top bar (spec 11.3): the language control, the jump pill and the sound toggle, in the chip colours of the page;
// above it the toran rail, the only toran: one triangle per chapter, filled as each chapter lands.
import type { CSSProperties } from 'react'
import { CHAPTERS } from '../sequence'
import { C, PAL, rgba, type Pal } from '../palette'
import { UI, type Lang } from '../copy'
import { Key, SoundIcon } from './bits'
import { haptic, unlockAudio } from '../audio'

export function LangControl({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  const ui = UI[lang]
  return (
    <div className="seg" role="group" aria-label={ui.langLabel}>
      {(['gu', 'en', 'hi'] as Lang[]).map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === lang} aria-label={ui.langNames[l]} onClick={() => { haptic(8); setLang(l) }}>
          <span aria-hidden="true">{ui.langShort[l]}</span>
        </button>
      ))}
    </div>
  )
}

export function SoundToggle({ lang, muted, setMuted }: { lang: Lang; muted: boolean; setMuted: (m: boolean) => void }) {
  const ui = UI[lang]
  return (
    // the label names the action ("Turn sound off"), so the button carries no pressed state as well: a screen reader
    // used to hear "Turn sound off, toggle button, pressed"
    <button
      type="button"
      className="pill icon"
      aria-label={muted ? ui.soundOn : ui.soundOff}
      onClick={() => {
        haptic(8)
        // turning sound on is a user gesture: the arrival notes' context can start here if the open tap was muted
        if (muted) unlockAudio()
        setMuted(!muted)
      }}
    >
      <SoundIcon on={!muted} />
    </button>
  )
}

export const pillVars = (p: Pal): CSSProperties =>
  ({ '--chip-bg': p.chipBg, '--chip-ink': p.chipInk, '--chip-print': p.chipPrint }) as CSSProperties

export function TopBar({
  lang, setLang, muted, setMuted, pal, label, onJump, menuOpen, jumpRef, solid = false, extra,
}: {
  lang: Lang
  setLang: (l: Lang) => void
  muted: boolean
  setMuted: (m: boolean) => void
  pal: Pal
  label?: string
  onJump?: () => void
  menuOpen?: boolean
  jumpRef?: React.Ref<HTMLButtonElement>
  /** Past the pinned story the page scrolls under the bar: give it a solid house strip. */
  solid?: boolean
  /** Stage 3: the palette button, beside the language control. */
  extra?: React.ReactNode
}) {
  const ui = UI[lang]
  return (
    <header className={solid ? 'topbar solid' : 'topbar'} style={pillVars(pal)}>
      <div className="left">
        <LangControl lang={lang} setLang={setLang} />
        {extra}
      </div>
      <div className="right">
        {label && onJump ? (
          <button
            ref={jumpRef}
            type="button"
            className="pill jump"
            aria-haspopup="dialog"
            aria-expanded={!!menuOpen}
            aria-label={`${ui.jump}: ${label}`}
            onClick={onJump}
          >
            <Key field={pal.field} counter={pal.counter} ring={pal.chipInk} />
            <span className="lbl" aria-hidden="true">
              {label}
            </span>
          </button>
        ) : null}
        <SoundToggle lang={lang} muted={muted} setMuted={setMuted} />
      </div>
    </header>
  )
}

export function ToranRail({ W, passed, current = -1 }: { W: number; passed: number; current?: number }) {
  const n = CHAPTERS.length
  const w = W / n
  return (
    <svg className="toran" width={W} height={8} viewBox={`0 0 ${W} 8`} aria-hidden="true">
      {CHAPTERS.map((c, i) => {
        const on = i < passed
        return (
          <path
            key={c.id}
            d={`M${(i * w + 1).toFixed(1)} 0.5H${((i + 1) * w - 1).toFixed(1)}L${((i + 0.5) * w).toFixed(1)} 7.5Z`}
            fill={on ? PAL[c.pal].field : 'none'}
            stroke={on ? C.chokha : rgba(C.chokha, 0.45)}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        )
      })}
      {/* stage 3: "you are here", a chokha knot in the current chapter's flag (the scroll models' progress rail) */}
      {current >= 0 ? <circle className="knot" cx={((current + 0.5) * w).toFixed(1)} cy={3} r={1.7} fill={C.chokha} /> : null}
    </svg>
  )
}
