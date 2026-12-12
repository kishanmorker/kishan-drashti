// The picker: a top sheet on porcelain shade that grows from the chip (320 ms in, 240 ms out, tap ease), with a row
// per ceremony (a slice of its outfit, title, weekday and time) and the recap. Focus is trapped while open; Escape,
// the scrim or the close button closes it and focus returns to the chip.
import { useEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { COPY } from '@/data/invitationData'
import { ANCHORS } from '../data/anchors'
import { actions, SHORT, UI, weekdayOf, type Lang, type Look } from '../data/copy'
import { lookUrl } from '../engine/engine'
import { prefersReducedMotion } from '../../_shared/kit'
import { TAP } from '../engine/ease'
import { tapBuzz } from './parts'
import type { ChapterId } from '../chapters'

/** A slice of an outfit: the fabric around the joined hands (canvas x hands ± 102, from y 400), scaled to w x h. */
export function swatchStyle(look: Look, w: number, h: number): CSSProperties {
  const a = ANCHORS
  const k = w / 204
  return {
    width: w,
    height: h,
    backgroundImage: `url("${lookUrl(look)}")`,
    backgroundSize: `${1220 * k}px ${1514 * k}px`,
    backgroundPosition: `${-(a.hands.x - 102) * k}px ${-400 * k}px`,
  }
}

const LOOK_OF: Record<string, Look> = { pithi: 'pithi', sangeet: 'sangeet', satak: 'satak', lagna: 'lagna' }

export function Picker({
  lang,
  open,
  chapter,
  onClose,
  onPick,
  chipRef,
}: {
  lang: Lang
  open: boolean
  chapter: ChapterId
  onClose: () => void
  onPick: (target: string) => void
  chipRef: RefObject<HTMLButtonElement | null>
}) {
  const sheet = useRef<HTMLDivElement>(null)
  const closing = useRef(false)
  const c = COPY[lang]

  useEffect(() => {
    if (!open) return
    closing.current = false
    const el = sheet.current
    const chip = chipRef.current?.getBoundingClientRect()
    if (el && chip && !prefersReducedMotion()) {
      const r = el.getBoundingClientRect()
      const from = `inset(${chip.top - r.top}px ${r.right - chip.right}px ${r.bottom - chip.bottom}px ${chip.left - r.left}px round 22px)`
      el.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0 round 0 0 20px 20px)' }], { duration: 320, easing: TAP })
    }
    el?.querySelector<HTMLElement>('[data-first]')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll<HTMLElement>('button')]
        const i = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && i <= 0) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && i === f.length - 1) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const close = (then?: () => void) => {
    if (closing.current) return
    closing.current = true
    const el = sheet.current
    const chip = chipRef.current?.getBoundingClientRect()
    const done = () => {
      onClose()
      if (then) then()
      else chipRef.current?.focus()
    }
    if (el && chip && !prefersReducedMotion()) {
      const r = el.getBoundingClientRect()
      const to = `inset(${chip.top - r.top}px ${r.right - chip.right}px ${r.bottom - chip.bottom}px ${chip.left - r.left}px round 22px)`
      el.animate([{ clipPath: 'inset(0 0 0 0 round 0 0 20px 20px)' }, { clipPath: to }], { duration: 240, easing: TAP, fill: 'forwards' }).onfinish = done
    } else done()
  }

  if (!open) return null
  return (
    <>
      <div className="scrim" onClick={() => close()} aria-hidden="true" />
      <div className="sheet" ref={sheet} role="dialog" aria-modal="true" aria-label={UI.pickerLabel[lang]}>
        <div className="sheet-head">
          <span className="s15 slate">{UI.pickerLabel[lang]}</span>
          <button type="button" className="sheet-close" onClick={() => close()}>
            {UI.close[lang]}
          </button>
        </div>
        <ol>
          {c.events.map((ev, i) => (
            <li key={ev.id}>
              <button type="button" className="row" data-first={i === 0 ? '' : undefined} onClick={() => (tapBuzz(), close(() => onPick(ev.id)))} aria-current={chapter === ev.id ? 'step' : undefined}>
                <span className="swatch" aria-hidden="true" style={swatchStyle(LOOK_OF[ev.id], 20, 40)} />
                <span className="t">
                  <span className="b17 w6">{SHORT[ev.id][lang]}</span>
                  <span className="s15 slate">
                    {weekdayOf(ev.startISO, lang)}, {ev.timeLabel}
                  </span>
                </span>
                {chapter === ev.id ? <span className="here" aria-hidden="true" /> : null}
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="row" onClick={() => (tapBuzz(), close(() => onPick('recap')))}>
              <span className="swatch" aria-hidden="true" style={{ background: 'var(--color-porcelain)' }} />
              <span className="t">
                <span className="b17 w6">{actions(lang).recap}</span>
              </span>
            </button>
          </li>
        </ol>
      </div>
    </>
  )
}
