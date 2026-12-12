// Three tinted glass pills (no backdrop-filter): the language radiogroup, the ceremonies pill (the current ceremony's
// short name inside a ceremony) and the sound pill. The clock sets data-ink (day / night) and data-cer on the header,
// so scrolling never renders React.
import { memo, useRef, type KeyboardEvent } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { NEW } from '../copy'
import { PALETTES, type PaletteId } from '../palettes'
import { BellIcon } from './icons'

export const LANGS: { id: LangCode; label: string }[] = [
  { id: 'gu', label: 'ગુ' },
  { id: 'en', label: 'En' },
  { id: 'hi', label: 'हि' },
]

export function LangSegments({ lang, setLang, className = '' }: { lang: LangCode; setLang: (l: LangCode) => void; className?: string }) {
  const n = NEW[lang]
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const j = (i + d + LANGS.length) % LANGS.length
    setLang(LANGS[j].id)
    refs.current[j]?.focus()
  }
  return (
    <div className={className} role="radiogroup" aria-label={n.languageGroup} data-qa="lang">
      {LANGS.map((l, i) => (
        <button
          key={l.id}
          ref={(el) => {
            refs.current[i] = el
          }}
          type="button"
          role="radio"
          aria-checked={l.id === lang}
          aria-label={n.langNames[l.id]}
          lang={l.id}
          tabIndex={l.id === lang ? 0 : -1}
          onClick={() => setLang(l.id)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}

export const TopBar = memo(function TopBar({
  lang,
  setLang,
  sound,
  setSound,
  show,
  onCeremonies,
  palette,
  onPalette,
}: {
  lang: LangCode
  setLang: (l: LangCode) => void
  sound: boolean
  setSound: (s: boolean) => void
  show: boolean
  onCeremonies: (opener: HTMLElement) => void
  palette: PaletteId
  onPalette: (opener: HTMLElement) => void
}) {
  const n = NEW[lang]
  return (
    <header className="bar" data-bar="" data-show={show ? '1' : '0'} data-ink="day" data-glass-pinned-top="">
      <LangSegments lang={lang} setLang={setLang} className="glass seg" />
      {/* the accessible name starts with the visible label (WCAG 2.5.3): the shown ceremony name, then the hint */}
      <button type="button" className="glass" data-qa="ceremonies" aria-haspopup="dialog" onClick={(e) => onCeremonies(e.currentTarget)}>
        <span className="cer-label" data-cer="">
          {n.ceremoniesPill}
        </span>
        {(['pithi', 'sangeet', 'satak', 'lagna'] as const).map((id) => (
          <span key={id} className="cer-label" data-cer={id}>
            {n.short[id]}
          </span>
        ))}
        <span className="sr-only">, {n.ceremoniesPillAria}</span>
      </button>
      {/* stage 3: the palette chooser; a kodi of the palette's own colours (four dots round a centre), 44 px */}
      <button
        type="button"
        className="glass pal-pill"
        data-qa="palette"
        aria-haspopup="dialog"
        aria-label={`${n.paletteLabel}: ${PALETTES[palette].name[lang]}`}
        onClick={(e) => onPalette(e.currentTarget)}
      >
        <span className="kodi" aria-hidden="true">
          {[1, 2, 4, 5].map((k) => (
            <i key={k} style={{ background: PALETTES[palette].chip[k] }} />
          ))}
        </span>
      </button>
      <button type="button" className="glass sound-pill" data-qa="sound" aria-pressed={sound} aria-label={n.soundLabel} onClick={() => setSound(!sound)}>
        <BellIcon off={!sound} />
      </button>
    </header>
  )
})
