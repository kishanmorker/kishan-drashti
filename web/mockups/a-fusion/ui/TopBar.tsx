// Three tinted pills that follow the current field: language (a segmented radiogroup), the chapter picker (after
// opening; its four toran leaves fill as each ceremony is reached) and the sound toggle.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { NEW, recapHeading } from '../copy'
import { CHAPTERS, type ChId } from '../story'
import { tick } from './feedback'

const LANGS: { id: LangCode; label: string }[] = [
  { id: 'gu', label: 'ગુ' },
  { id: 'en', label: 'En' },
  { id: 'hi', label: 'हि' },
]

export type JumpTarget = 'welcome' | 'groom' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'gallery' | 'closing' | 'recap'

/** The pill's short chapter name (the menu and the headings keep the full names). */
export function chapterLabel(lang: LangCode, id: ChId): string {
  const n = NEW[lang]
  switch (id) {
    case 'pithi':
    case 'sangeet':
    case 'satak':
    case 'lagna':
      return n.pill[id] ?? n.short[id]
    case 'hosts':
    case 'gallery':
    case 'closing':
    case 'recap':
      return n.short[id]
    default:
      return n.ceremonies
  }
}

export function TopBar({
  lang,
  setLang,
  muted,
  setMuted,
  open,
  chapter,
  onJump,
}: {
  lang: LangCode
  setLang: (l: LangCode) => void
  muted: boolean
  setMuted: (m: boolean) => void
  open: boolean
  chapter: number
  onJump: (t: JumpTarget) => void
}) {
  const n = NEW[lang]
  const segRefs = useRef<(HTMLButtonElement | null)[]>([])
  const onSegKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const j = (i + d + LANGS.length) % LANGS.length
    setLang(LANGS[j].id)
    segRefs.current[j]?.focus()
  }
  return (
    <header className="bar">
      <div className="pill seg" role="radiogroup" aria-label={n.language}>
        {LANGS.map((l, i) => (
          <button
            key={l.id}
            ref={(el) => {
              segRefs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={l.id === lang}
            aria-label={n.langNames[l.id]}
            lang={l.id}
            tabIndex={l.id === lang ? 0 : -1}
            className="seg-btn"
            onClick={() => setLang(l.id)}
            onKeyDown={(e) => onSegKey(e, i)}
          >
            {l.label}
          </button>
        ))}
      </div>
      {open && <Picker lang={lang} chapter={chapter} onJump={onJump} />}
      <button
        type="button"
        className="pill snd"
        aria-pressed={!muted}
        aria-label={muted ? n.unmute : n.mute}
        onClick={() => setMuted(!muted)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none" />
          {muted ? (
            <path d="M16 9.5l5 5M21 9.5l-5 5" />
          ) : (
            <>
              <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
              <path d="M18.2 6.5a7.8 7.8 0 0 1 0 11" />
            </>
          )}
        </svg>
      </button>
    </header>
  )
}

function Picker({ lang, chapter, onJump }: { lang: LangCode; chapter: number; onJump: (t: JumpTarget) => void }) {
  const [openMenu, setOpenMenu] = useState(false)
  const pillRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const n = NEW[lang]
  const c = COPY[lang]
  const id = CHAPTERS[chapter]?.id ?? 'cover'
  const reached = ['pithi', 'sangeet', 'satak', 'lagna'].map((x) => CHAPTERS.findIndex((ch) => ch.id === x) <= chapter)
  useEffect(() => {
    if (!openMenu) return
    const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')
    first?.focus()
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !pillRef.current?.contains(e.target as Node)) setOpenMenu(false)
    }
    addEventListener('pointerdown', onDown, true)
    return () => removeEventListener('pointerdown', onDown, true)
  }, [openMenu])
  const close = (refocus = true) => {
    setOpenMenu(false)
    if (refocus) pillRef.current?.focus()
  }
  const onMenuKey = (e: KeyboardEvent) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
    const i = items.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(i + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(i - 1 + items.length) % items.length]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1]?.focus()
    } else if (e.key === 'Tab') close(false)
  }
  const ev = Object.fromEntries(c.events.map((e) => [e.id, e]))
  const items: { t: JumpTarget; label: string; date?: string }[] = [
    { t: 'welcome', label: n.welcome },
    { t: 'groom', label: n.meet },
    ...(['pithi', 'sangeet', 'satak', 'lagna'] as const).map((k) => ({ t: k as JumpTarget, label: n.short[k], date: ev[k]?.dateLabel.replace(/,.*$/, '') })),
    { t: 'gallery', label: n.gallery },
    { t: 'closing', label: c.closingHeading },
    { t: 'recap', label: recapHeading(lang) },
  ]
  return (
    <>
      <button
        ref={pillRef}
        type="button"
        className="pill pick"
        aria-haspopup="menu"
        aria-expanded={openMenu}
        aria-label={`${n.goTo}: ${chapterLabel(lang, id)}`}
        onClick={() => setOpenMenu((o) => !o)}
      >
        <span className="pick-toran" aria-hidden="true">
          {reached.map((r, i) => (
            <span key={i} className={`leaf${r ? ' leaf-on' : ''}`} />
          ))}
        </span>
        <span className="pick-label">{chapterLabel(lang, id)}</span>
      </button>
      {openMenu && (
        <div ref={menuRef} className="menu" role="menu" aria-label={n.goTo} onKeyDown={onMenuKey}>
          {items.map((it) => (
            <button
              key={it.t}
              type="button"
              role="menuitem"
              className="menu-item"
              onClick={() => {
                tick()
                setOpenMenu(false)
                onJump(it.t)
              }}
            >
              <span>{it.label}</span>
              {it.date && <span className="menu-date">{it.date}</span>}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
