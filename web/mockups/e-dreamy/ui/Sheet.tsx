// The ceremony sheet: tabs for the four ceremonies with every fact, the Lagna's lamps, the chips and a quiet jump
// into the invitation. Closes from its button, a tap above it, a drag down on its handle, Escape or the Android
// back button. Focus is trapped inside and returned to the opener; the page behind is inert.
import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { fitTitle } from '../lib/fit'
import type { LangCode } from '@/components/LanguageSelect'
import type { CeremonyId } from '../story/beats'
import { eventOf, NEW, stripParens } from '../copy'
import { DetailFacts, Lamps, Title } from './content'
import { CloseIcon } from './icons'

const IDS: CeremonyId[] = ['pithi', 'sangeet', 'satak', 'lagna']

export const Sheet = memo(function Sheet({
  lang,
  open,
  tab,
  setTab,
  onClose,
  onJump,
  night,
  reduced,
}: {
  lang: LangCode
  open: boolean
  tab: CeremonyId
  setTab: (t: CeremonyId) => void
  onClose: () => void
  onJump: (t: CeremonyId) => void
  night: boolean
  reduced: boolean
}) {
  const n = NEW[lang]
  const ref = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])
  const [drag, setDrag] = useState(0)
  const dragStart = useRef<{ y: number; t: number } | null>(null)

  // inert page, focus in, Escape, Android back
  useEffect(() => {
    if (!open) return
    const others = document.querySelectorAll<HTMLElement>('main.track, header.bar, footer.final, .skip')
    others.forEach((el) => el.setAttribute('inert', ''))
    const t = window.setTimeout(() => ref.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(), reduced ? 0 : 60)
    history.pushState({ sheet: 1 }, '')
    const onPop = () => onClose()
    addEventListener('popstate', onPop)
    return () => {
      clearTimeout(t)
      others.forEach((el) => el.removeAttribute('inert'))
      removeEventListener('popstate', onPop)
      if (history.state && (history.state as { sheet?: number }).sheet) history.back()
    }
  }, [open, onClose, reduced])

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !ref.current) return
    const f = [...ref.current.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]')].filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null)
    if (!f.length) return
    const first = f[0]
    const last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
  const onTabKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const j = (i + d + IDS.length) % IDS.length
    setTab(IDS[j])
    tabsRef.current[j]?.focus()
  }

  const down = (e: PointerEvent) => {
    dragStart.current = { y: e.clientY, t: performance.now() }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!dragStart.current) return
    setDrag(Math.max(0, e.clientY - dragStart.current.y))
  }
  const up = (e: PointerEvent) => {
    const s = dragStart.current
    dragStart.current = null
    if (!s) return
    const dy = e.clientY - s.y
    const v = dy / Math.max(1, performance.now() - s.t)
    setDrag(0)
    if (dy > 80 || v > 0.6) onClose()
  }

  // the title of the open tab is fitted like the page's titles, at the sheet's smaller size
  useLayoutEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[data-fit="title"]')
    if (!el) return
    const W = document.documentElement.clientWidth || innerWidth
    fitTitle(el, W < 380 ? 40 : 44, 30, Math.min(W - 64, 420), W < 380 ? 34 : 38)
  }, [tab, lang, open])

  const ev = eventOf(lang, tab)
  const isNight = night || tab === 'sangeet' || tab === 'lagna'
  return (
    <>
      <div className="sheet-scrim" data-scenes-pass="" data-open={open ? '1' : '0'} style={{ pointerEvents: open ? 'auto' : 'none' }} onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        className={`sheet${isNight ? ' night' : ''}`}
        data-ink={isNight ? 'night' : 'day'}
        data-open={open ? '1' : '0'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-h"
        data-qa="sheet"
        data-scenes-pass=""
        style={{
          transform: open && drag ? `translateY(${drag}px)` : undefined,
          transition: drag ? 'none' : undefined,
          ...(isNight ? ({ '--ink': '#FFF8F1', '--ink-2': '#D8D0F2' } as CSSProperties) : {}),
        }}
        onKeyDown={onKey}
      >
        <div className="sheet-handle" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden="true">
          <i />
        </div>
        <h2 id="sheet-h" className="sr-only">
          {n.sheetHeading}
        </h2>
        <button type="button" className="textbtn sheet-close" aria-label={n.sheetClose} onClick={onClose}>
          <CloseIcon />
        </button>
        <div className="sheet-tabs" role="tablist" aria-label={n.sheetHeading}>
          {IDS.map((id, i) => (
            <button
              key={id}
              ref={(el) => {
                tabsRef.current[i] = el
              }}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={id === tab}
              aria-controls={`panel-${id}`}
              tabIndex={id === tab ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {n.short[id]}
            </button>
          ))}
        </div>
        <div className="sheet-body" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <Title lang={lang} text={ev.title} sub={stripParens(ev.subtitle)} as="h3" className="sheet-title" />
          </div>
          <DetailFacts lang={lang} ev={ev} night={isNight} lines={false} />
          {tab === 'lagna' && (
            <div style={{ marginTop: 22 }} className="sheet-lamps">
              <Lamps lang={lang} ev={ev} />
            </div>
          )}
          <div className="col" style={{ marginTop: 14 }}>
            <button type="button" className="textbtn" style={{ marginLeft: -12 }} onClick={() => onJump(tab)}>
              {n.jumpToCeremony}
            </button>
          </div>
        </div>
      </div>
    </>
  )
})
