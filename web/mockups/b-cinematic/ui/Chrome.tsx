// Film chrome: the solid matte band (picker left, language centre-right, sound right) with the toran progress rail
// hanging from its lower edge, the Popover-API ceremony picker, and the toast. No glass after the welcome.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { tick, UI } from '../copy'
import { Chevron, Speaker, Toran } from './parts'

const LANGS: { v: LangCode; short: string }[] = [
  { v: 'gu', short: 'ગુ' },
  { v: 'en', short: 'En' },
  { v: 'hi', short: 'हि' },
]

/** A three-way radio group (44x44 segments; arrow keys move the choice). */
export function LangSwitch({ lang, onLang }: { lang: LangCode; onLang: (l: LangCode) => void }) {
  const ui = UI[lang]
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const k = (i + d + LANGS.length) % LANGS.length
    refs.current[k]?.focus()
    onLang(LANGS[k].v)
  }
  return (
    <div className="seg" role="radiogroup" aria-label={ui.language}>
      {LANGS.map((l, i) => (
        <button
          key={l.v}
          ref={(el) => {
            refs.current[i] = el
          }}
          type="button"
          role="radio"
          lang={l.v}
          aria-checked={lang === l.v}
          aria-label={ui.langNames[l.v]}
          tabIndex={lang === l.v ? 0 : -1}
          className="seg-btn"
          onClick={() => lang !== l.v && onLang(l.v)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {l.short}
        </button>
      ))}
    </div>
  )
}

export type PickId = 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'gallery' | 'closing'

export function TopBand({
  lang,
  onLang,
  sound,
  onSound,
  onPick,
}: {
  lang: LangCode
  onLang: (l: LangCode) => void
  sound: boolean
  onSound: (on: boolean) => void
  onPick: (id: PickId) => void
}) {
  const c = COPY[lang]
  const ui = UI[lang]
  const menu = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  const pushed = useRef(false)

  useEffect(() => {
    const m = menu.current
    if (!m) return
    const onToggle = (e: Event) => {
      const isOpen = (e as Event & { newState?: string }).newState === 'open'
      setOpen(isOpen)
      if (isOpen) {
        history.pushState({ picker: 1 }, '')
        pushed.current = true
      } else if (pushed.current) {
        pushed.current = false
        history.back()
      }
    }
    const onPop = () => {
      if (!pushed.current) return
      pushed.current = false
      try {
        m.hidePopover()
      } catch {
        // already closed
      }
    }
    m.addEventListener('toggle', onToggle)
    addEventListener('popstate', onPop)
    return () => {
      m.removeEventListener('toggle', onToggle)
      removeEventListener('popstate', onPop)
    }
  }, [])

  const items: { id: PickId; title: string; date?: string }[] = [
    ...c.events.map((e) => ({ id: e.id as PickId, title: ui.eventTitles[e.id], date: e.dateLabel })),
    { id: 'gallery', title: ui.gallery },
    { id: 'closing', title: ui.closingHeading },
  ]

  const toggle = () => {
    const m = menu.current
    if (!m) return
    try {
      if (open) m.hidePopover()
      else m.showPopover()
    } catch {
      // popover unsupported: nothing opens
    }
  }

  return (
    <header className="band" data-rail="">
      {/* a disclosure: the visible word is the button's name; the list follows it in DOM order so Tab walks into it */}
      <button type="button" className="picker-btn" aria-expanded={open} aria-controls="picker-menu" onClick={toggle}>
        <span>{ui.picker}</span>
        <Chevron />
      </button>
      <nav ref={menu} id="picker-menu" className="menu" popover="auto" aria-label={ui.pickerAria}>
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            className="menu-item"
            onClick={() => {
              try {
                menu.current?.hidePopover()
              } catch {
                // closed
              }
              tick()
              onPick(it.id)
            }}
          >
            <span className="t-m">{it.title}</span>
            {it.date && <span className="t-s c-d">{it.date}</span>}
          </button>
        ))}
      </nav>
      <span className="band-sp" />
      <LangSwitch lang={lang} onLang={onLang} />
      <button type="button" className="icon-btn" aria-pressed={sound} aria-label={ui.sound} onClick={() => onSound(!sound)}>
        <Speaker on={sound} />
      </button>
      <Toran id="rail-track" className="rail rail-track" />
      <Toran id="rail-fill" className="rail rail-fill" />
    </header>
  )
}

/** The toast: a matte strip rising from the bottom with what just happened (share, copy, calendar). It listens for
 *  `say()` from any action, holds 2.4 s and drops; role="status" so screen readers hear it too. */
export function Toast() {
  const [msg, setMsg] = useState('')
  const [n, setN] = useState(0)
  useEffect(() => {
    const on = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail)
      setN((k) => k + 1)
    }
    window.addEventListener('b-toast', on)
    return () => window.removeEventListener('b-toast', on)
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(''), 2400)
    return () => clearTimeout(t)
  }, [msg, n])
  return (
    <div className="toast t-m" role="status" data-on={msg ? '1' : '0'}>
      {msg}
    </div>
  )
}
