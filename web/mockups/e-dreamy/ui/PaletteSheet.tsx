// Stage 3: the palette chooser (owner, 12 Dec: "colour palette chooser options ... make it a bit colourful"). A small
// pearl sheet of palettes, each with its name and a chip of its sky through the hours (dawn, haldi morning, the
// Sangeet night, the Satak morning, godhuli, the Lagna night). Choosing one repaints the invitation at once (live,
// no reload) and is remembered; the sheet stays open so the guest can compare, and closes with ×, Escape or the
// scrim. A radiogroup: arrow keys move and choose, focus is kept inside.
import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { NEW } from '../copy'
import { PALETTES, PALETTE_IDS, type PaletteId } from '../palettes'
import { CloseIcon } from './icons'

export function chipOf(id: PaletteId): CSSProperties {
  const c = PALETTES[id].chip
  return { background: `linear-gradient(100deg, ${c.map((x, i) => `${x} ${Math.round((i / (c.length - 1)) * 100)}%`).join(', ')})` }
}

export function PaletteSheet({ lang, palette, onPick, onClose }: { lang: LangCode; palette: PaletteId; onPick: (id: PaletteId) => void; onClose: () => void }) {
  const n = NEW[lang]
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
  }, [])
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    const opts = [...(ref.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])]
    const i = opts.indexOf(document.activeElement as HTMLElement)
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (d && i >= 0) {
      e.preventDefault()
      const j = (i + d + opts.length) % opts.length
      opts[j].focus()
      onPick(PALETTE_IDS[j])
      return
    }
    if (e.key === 'Tab') {
      const f = [ref.current?.querySelector<HTMLElement>('.sc-close'), ref.current?.querySelector<HTMLElement>('[aria-checked="true"]')].filter(Boolean) as HTMLElement[]
      e.preventDefault()
      const k = f.indexOf(document.activeElement as HTMLElement)
      f[(k + 1) % f.length]?.focus()
    }
  }
  return (
    <div className="pal" data-scenes-pass="">
      <div className="sc-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="sc-list pal-sheet" role="dialog" aria-modal="true" aria-labelledby="pal-h" onKeyDown={onKey}>
        <div className="sc-list-head">
          <h2 id="pal-h" className="sc-list-h">
            {n.paletteHeading}
          </h2>
          <button type="button" className="sc-close" aria-label={n.sheetClose} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="pal-grid" role="radiogroup" aria-labelledby="pal-h">
          {PALETTE_IDS.map((id) => (
            <button key={id} type="button" role="radio" aria-checked={id === palette} tabIndex={id === palette ? 0 : -1} className="pal-opt" onClick={() => onPick(id)}>
              <span className="pal-chip" style={chipOf(id)} aria-hidden="true" />
              <span className="pal-name">{PALETTES[id].name[lang]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
