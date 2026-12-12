// The controls: the language radiogroup (arrow keys move within it), the sound switch of the welcome, the bar with
// the picker chip and the mute toggle, and the share toast. Every target is at least 44x44.
import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react'
import { LANGS, SHORT, UI, type Lang } from '../data/copy'
import type { ChapterId } from '../chapters'
import { Chevron, Speaker, useEngine } from './parts'

export function LangSwitch({ lang, setLang, className }: { lang: Lang; setLang: (l: Lang) => void; className: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const onKey = (e: KeyboardEvent, i: number) => {
    let j = -1
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % LANGS.length
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + LANGS.length - 1) % LANGS.length
    if (j < 0) return
    e.preventDefault()
    setLang(LANGS[j].code)
    refs.current[j]?.focus()
  }
  return (
    <div role="radiogroup" aria-label={UI.language[lang]} className={className}>
      {LANGS.map((l, i) => (
        <button
          key={l.code}
          ref={(el) => {
            refs.current[i] = el
          }}
          type="button"
          role="radio"
          aria-checked={l.code === lang}
          aria-label={l.name}
          lang={l.code}
          data-flip=""
          tabIndex={l.code === lang ? 0 : -1}
          onClick={() => setLang(l.code)}
          onKeyDown={(e) => onKey(e, i)}
        >
          {l.short}
          {l.code === lang && <span className="lmark" aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

export function SoundSwitch({ lang, sound, setSound }: { lang: Lang; sound: boolean; setSound: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={sound} className="switch" onClick={() => setSound(!sound)}>
      <span>{UI.sound[lang]}</span>
      <span className="track" aria-hidden="true">
        <span className="knob" />
      </span>
    </button>
  )
}

const CER: ChapterId[] = ['pithi', 'sangeet', 'satak', 'lagna']

export function Bar({
  lang,
  setLang,
  sound,
  setSound,
  chapter,
  open,
  onPicker,
  chipRef,
}: {
  lang: Lang
  setLang: (l: Lang) => void
  sound: boolean
  setSound: (v: boolean) => void
  chapter: ChapterId
  open: boolean
  onPicker: () => void
  chipRef: Ref<HTMLButtonElement>
}) {
  const e = useEngine()
  const label = CER.includes(chapter) ? SHORT[chapter as 'pithi'][lang] : UI.picker[lang]
  return (
    <header className="bar" ref={e?.ref('bar')}>
      <div className="bar-in">
        <button
          ref={chipRef}
          type="button"
          className="chip chip-l picker-chip"
          data-flip=""
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={`${UI.pickerLabel[lang]}: ${label}`}
          onClick={onPicker}
        >
          <span className="chip-dot" aria-hidden="true" />
          <span>{label}</span>
          <Chevron />
        </button>
        <div className="right">
          <LangSwitch lang={lang} setLang={setLang} className="chip chip-r seg" />
          <button type="button" className="chip chip-r mute" data-flip="" aria-label={UI.sound[lang]} aria-pressed={sound} onClick={() => setSound(!sound)}>
            <Speaker on={sound} />
          </button>
        </div>
      </div>
    </header>
  )
}

/** The toast: a visible confirmation for share, copy and calendar (160 ms in, 2.4 s hold, 160 ms out). It shows
 *  `text` from its owner or any `notify()` from the page. */
export function Toast({ text }: { text: string }) {
  const [own, setOwn] = useState('')
  useEffect(() => {
    let t = 0
    const on = (e: Event) => {
      setOwn((e as CustomEvent<string>).detail)
      clearTimeout(t)
      t = window.setTimeout(() => setOwn(''), 2560)
    }
    addEventListener('c-toast', on)
    return () => {
      removeEventListener('c-toast', on)
      clearTimeout(t)
    }
  }, [])
  const show = own || text
  return (
    <div className="toast" role="status" aria-live="polite" data-on={show ? '1' : '0'}>
      {show}
    </div>
  )
}
