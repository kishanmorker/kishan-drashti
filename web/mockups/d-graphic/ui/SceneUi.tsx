// Stage 3 controls for the scroll models, in D's own print language: the next arrow (a round chip with its hard print,
// stamped in when a scene lands, hidden while a move plays), the story play / pause twin, the story bars (the toran
// rail turned into WhatsApp-style progress strips, one per chapter, filled by a CSS transition, never a JS loop) and
// the palette menu (the owner's colour options).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { dwellProgress, type SceneController, type SceneState } from '../../_shared/scenes'
import { PALETTES, PAL, applyPalette, paletteId, type PaletteId, type Pal } from '../palette'
import { pillVars } from './TopBar'
import { Chevron } from './bits'
import { haptic } from '../audio'
import type { Lang } from '../copy'
import { SCENE_UI } from './sceneCopy'

/** The scene the page is resting on exactly (scrollY within 1.5 px of its y), or -1 while moving or between rests. */
export function useAtRest(st: SceneState | null): number {
  const [at, setAt] = useState(-1)
  const ys = st?.scenes.map((s) => Math.round(s.y)).join(',') ?? ''
  useEffect(() => {
    if (!ys) return
    const list = ys.split(',').map(Number)
    let raf = 0
    const read = () => {
      raf = 0
      const y = window.scrollY
      setAt(list.findIndex((v) => Math.abs(v - y) < 1.5))
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', on, { passive: true })
    return () => {
      window.removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [ys])
  return at
}

function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      {playing ? (
        <>
          <rect x="6" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
          <rect x="13.8" y="5" width="4.2" height="14" rx="1.4" fill="currentColor" />
        </>
      ) : (
        <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l10.4-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z" fill="currentColor" />
      )}
    </svg>
  )
}

/** The next arrow (and, in story mode, the play / pause twin), placed per scene, in the page's chip colours. */
export function Dock({
  ctl, st, lang, pal, place, show, upright = false,
}: {
  ctl: SceneController
  st: SceneState
  lang: Lang
  pal: Pal
  place: CSSProperties
  show: boolean
  /** Story mode on the cover: the pair stands upright in the corner beside the groom's hem (side by side it grazed it). */
  upright?: boolean
}) {
  const ui = SCENE_UI[lang]
  const last = st.index >= st.count - 1
  const story = st.mode === 'story'
  if (!show || (last && !story)) return null
  const vars = pillVars(pal)
  return (
    <div key={st.index} className="dock" style={{ ...vars, ...place }} data-scenes-notap="">
      {story ? (
        <div className={upright ? 'seg dock-seg upright' : 'seg dock-seg'}>
          <button
            type="button"
            aria-label={st.playing ? ui.pause : ui.play}
            onClick={() => {
              haptic(8)
              ctl.toggle()
            }}
          >
            <PlayIcon playing={st.playing} />
          </button>
          {!last ? (
            <button type="button" aria-label={ui.next} onClick={() => ctl.next()}>
              <Chevron dir="down" />
            </button>
          ) : null}
        </div>
      ) : (
        <button type="button" className="pill icon dock-next" aria-label={ui.next} onClick={() => ctl.next()}>
          <Chevron dir="down" />
        </button>
      )}
    </div>
  )
}

/** One bar's fill: a CSS transition on transform from the dwell's progress to the end of the scene, frozen when held,
 *  paused or moving (no JS loop: the compositor runs it). */
function Fill({ from, to, ms, run }: { from: number; to: number; ms: number; run: boolean }) {
  const el = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const e = el.current
    if (!e) return
    e.style.transition = 'none'
    e.style.transform = `scaleX(${from.toFixed(4)})`
    if (!run || ms <= 0) return
    void e.offsetWidth
    e.style.transition = `transform ${Math.round(ms)}ms linear`
    e.style.transform = `scaleX(${to.toFixed(4)})`
  }, [from, to, ms, run])
  return <span ref={el} className="fill" />
}

/** Story mode: progress strips at the very top, one per chapter, each filled across that chapter's scenes. */
export function StoryBars({ st, ink }: { st: SceneState; ink: string }) {
  const groups: { chapter: string; first: number; n: number }[] = []
  st.scenes.forEach((s, i) => {
    const g = groups[groups.length - 1]
    if (g && g.chapter === s.chapter) g.n++
    else groups.push({ chapter: s.chapter, first: i, n: 1 })
  })
  const now = performance.now()
  const prog = dwellProgress(st, now)
  const running = st.playing && !st.held && !st.moving && st.index < st.count - 1
  const left = running ? Math.max(0, st.dwellLeft - (now - st.dwellFrom)) : 0
  return (
    <div className="story-bars" aria-hidden="true" style={{ ['--bar' as string]: ink }}>
      {groups.map((g) => {
        const done = st.index >= g.first + g.n
        const cur = st.index >= g.first && !done
        const base = cur ? (st.index - g.first) / g.n : done ? 1 : 0
        const from = cur ? base + (st.moving ? 0 : prog) / g.n : base
        const to = cur ? (st.index - g.first + 1) / g.n : base
        return (
          <span key={g.chapter} className="bar">
            <Fill from={from} to={to} ms={left} run={cur && running} />
          </span>
        )
      })}
    </div>
  )
}

/** The swatches of a palette: house field, house ink, and the four ceremony dyes. */
export function swatches(id: PaletteId): string[] {
  const p = PALETTES.find((x) => x.id === id) ?? PALETTES[0]
  return [p.PAL.house.field, p.PAL.house.poster, p.PAL.pithi.field, p.PAL.sangeet.field, p.PAL.satak.field, p.PAL.lagna.field]
}

/** The palette button in the top bar: a round chip whose key is the current palette's four main dyes. */
export function PaletteButton({ lang, open, onOpen, btnRef }: { lang: Lang; open: boolean; onOpen: () => void; btnRef?: React.Ref<HTMLButtonElement> }) {
  const sw = swatches(paletteId())
  return (
    <button ref={btnRef} type="button" className="pill icon pal-btn" aria-haspopup="dialog" aria-expanded={open} aria-label={SCENE_UI[lang].coloursTitle} onClick={onOpen}>
      <span className="pal-key" aria-hidden="true">
        <i style={{ background: sw[0] }} />
        <i style={{ background: sw[1] }} />
        <i style={{ background: sw[2] }} />
        <i style={{ background: sw[5] }} />
      </span>
    </button>
  )
}

/** The palette menu: a radio group of the six palettes, each with its name and its dyes; a choice applies at once. */
export function PaletteMenu({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const ui = SCENE_UI[lang]
  const cur = paletteId()
  useEffect(() => {
    const el = ref.current
    if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      el.animate([{ clipPath: 'inset(0 0 100% 0 round 20px)' }, { clipPath: 'inset(0 0 0 0 round 20px)' }], { duration: 180, easing: 'cubic-bezier(.22,1,.36,1)' })
    const rows = () => Array.from(el?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? [])
    ;(rows().find((b) => b.getAttribute('aria-checked') === 'true') ?? rows()[0])?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      e.preventDefault()
      const list = rows()
      const i = list.indexOf(document.activeElement as HTMLButtonElement)
      const n = (i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length
      list[n]?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (id: PaletteId) => {
    haptic(8)
    applyPalette(id, true)
    onClose()
  }
  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" data-scenes-pass="" />
      <div ref={ref} className="menu pal-menu" role="dialog" aria-modal="true" aria-labelledby="pal-h" data-scenes-pass="">
        <h2 id="pal-h" className="t-s w7" style={{ color: 'var(--mor)' }}>
          {ui.coloursTitle}
        </h2>
        <div role="radiogroup" aria-labelledby="pal-h">
          {PALETTES.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={p.id === cur} tabIndex={p.id === cur ? 0 : -1} onClick={() => pick(p.id)}>
              <span className="pal-row" aria-hidden="true">
                {swatches(p.id).map((c, i) => (
                  <i key={i} style={{ background: c }} />
                ))}
              </span>
              <span className="t-h" style={{ color: 'var(--gali)' }} lang={lang}>
                {p.name[lang]}
              </span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

/** The house palette's ink for the story bars on the page in front (the giant type's colour reads on every field). */
export function barInk(pal: Pal): string {
  return pal.poster || PAL.house.poster
}
