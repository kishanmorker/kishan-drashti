// The jump menu (spec 11.4): a sheet that wipes down from under the top bar. Each row has its chaubandi key, its title
// and, for ceremonies, its date and time; choosing one plays the jump curtain in the target's field colour.
import { useEffect, useRef } from 'react'
import { JUMP_ROWS, byId, type ChId } from '../sequence'
import { C, PAL, type PalKey } from '../palette'
import { POSTER, splitDate, type EvId } from '../copy'
import { Key } from './bits'
import type { Env } from '../env'

/** A row of the scene list (the scroll models list every scene, not only the seven chapter rows). */
export interface SceneRow {
  key: string
  label: string
  pal: PalKey
  ev?: EvId
  current: boolean
  pick: () => void
}

export function JumpMenu({
  env, current, onPick, onClose, scenes, title, colours,
}: {
  env: Env
  current: ChId
  onPick: (id: ChId) => void
  onClose: () => void
  /** Stage 3 (rest / swipe / story): the scene list instead of the chapter rows. */
  scenes?: SceneRow[]
  title?: string
  /** Narrow phones (stage 3): the palette entry lives here, since the bar has no room for a fourth control. */
  colours?: { label: string; name: string; swatches: string[]; open: () => void }
}) {
  const { ui, t, lang } = env
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && env.mode === 'story') el.animate([{ clipPath: 'inset(0 0 100% 0 round 20px)' }, { clipPath: 'inset(0 0 0 0 round 20px)' }], { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' })
    const btns = () => Array.from(el?.querySelectorAll<HTMLButtonElement>('button[data-row]') ?? [])
    const cur = btns().find((b) => b.getAttribute('aria-current') === 'true') ?? btns()[0]
    cur?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      const list = btns()
      const i = list.indexOf(document.activeElement as HTMLButtonElement)
      const n = (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length
      list[n]?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" data-scenes-pass="" />
      <div ref={ref} className="menu" role="dialog" aria-modal="true" aria-labelledby="menu-h" data-scenes-pass="">
        <h2 id="menu-h" className="t-s w7" style={{ color: 'var(--mor)' }}>
          {title ?? ui.menuTitle}
        </h2>
        {colours ? (
          <button type="button" data-row="colours" className="pal-entry" aria-haspopup="dialog" onClick={colours.open}>
            <span className="pal-key" aria-hidden="true">
              {colours.swatches.map((c, i) => (
                <i key={i} style={{ background: c }} />
              ))}
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              <span className="t-h" style={{ color: 'var(--gali)' }}>
                {colours.label}
              </span>
              <span className="t-s" style={{ color: 'var(--gali)' }}>
                {colours.name}
              </span>
            </span>
          </button>
        ) : null}
        {scenes
          ? scenes.map((r) => {
              const pal = PAL[r.pal]
              const ev = r.ev ? t.events.find((e) => e.id === r.ev) : null
              const meta = ev ? splitDate(ev.dateLabel, t.weekday) : null
              return (
                <button key={r.key} type="button" data-row={r.key} aria-current={r.current} onClick={r.pick}>
                  <Key field={pal.field} counter={pal.counter} ring={C.gali} />
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                    <span className="t-h" style={{ color: 'var(--gali)' }}>
                      {r.label}
                    </span>
                    {ev && meta ? (
                      <span className="t-s" style={{ color: 'var(--gali)' }}>
                        {meta.date}, {ev.timeLabel}
                      </span>
                    ) : null}
                  </span>
                </button>
              )
            })
          : JUMP_ROWS.map((id) => {
          const ch = byId(id)
          const pal = PAL[ch.pal]
          const ev = ch.ev ? t.events.find((e) => e.id === ch.ev) : null
          const title = ch.ev ? POSTER[ch.ev as EvId][lang].poster : ui.pills[ch.pill]
          const meta = ev ? splitDate(ev.dateLabel, t.weekday) : null
          return (
            <button key={id} type="button" data-row={id} aria-current={id === current} onClick={() => onPick(id)}>
              <Key field={pal.field} counter={pal.counter} ring={C.gali} />
              <span style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                <span className="t-h" style={{ color: 'var(--gali)' }}>
                  {title}
                </span>
                {ev && meta ? (
                  <span className="t-s" style={{ color: 'var(--gali)' }}>
                    {meta.date}, {ev.timeLabel}
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/** Any part of the page can confirm an action (calendar file, share, copy): Story shows it as the toast. */
export function toast(text: string) {
  window.dispatchEvent(new CustomEvent('d:toast', { detail: text }))
}

export function Toast({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.animate([{ transform: 'translate(-50%, -14px) scale(0.92)' }, { transform: 'translate(-50%, 0) scale(1)' }], { duration: 200, easing: 'cubic-bezier(.34,1.56,.64,1)' })
  }, [text])
  return (
    <div ref={ref} className="toast" role="status">
      {text}
    </div>
  )
}
