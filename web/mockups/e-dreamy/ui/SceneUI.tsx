// Stage 3: the scroll models' own UI, in E's language (thin Anek, pearl glass, bandhani dots, threads of light).
//  - the hint on the first scene: "swipe up" with a chevron that nudges three times and then rests (story: "tap to
//    continue"); gone after the first move;
//  - the next arrow (every scene but the last, every model);
//  - the rail (rest and swipe): one bandhani dot per chapter on the right edge, the current one a lit kodi; a tap
//    opens the chapter list (a small sheet) to jump;
//  - story: one thread of light per chapter at the very top, filled by a CSS transition (never a loop), frozen while
//    held or paused, and a play/pause button beside the next arrow.
// Nothing here runs at rest: the hint's nudge is three CSS cycles, the story fill a single transition per scene.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { dwellProgress, useSceneState, type SceneController, type SceneState } from '../../_shared/scenes'
import { NEW } from '../copy'
import { CHAPTERS, chapterName, type EScene, type StoryChapter } from '../story/scenes'
import { CloseIcon } from './icons'

function ChevronDown() {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 9.5l5.5 5.5 5.5-5.5" />
    </svg>
  )
}
function ChevronUp() {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 14.5l5.5-5.5 5.5 5.5" />
    </svg>
  )
}
function PlayPause({ playing }: { playing: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {playing ? (
        <>
          <path d="M9 7v10" />
          <path d="M15 7v10" />
        </>
      ) : (
        <path d="M9 6.8v10.4l8-5.2z" />
      )}
    </svg>
  )
}

const chapterOf = (st: SceneState, i: number): StoryChapter => (st.scenes[i] as EScene | undefined)?.chapter ?? 'cover'

export const SceneUI = memo(function SceneUI({
  ctl,
  lang,
  listOpen,
  setListOpen,
}: {
  ctl: SceneController
  lang: LangCode
  listOpen: boolean
  setListOpen: (o: boolean) => void
}) {
  const st = useSceneState(ctl)
  const n = NEW[lang]
  const mode = ctl.mode
  const railRef = useRef<HTMLButtonElement>(null)
  if (!st) return null
  const last = st.index >= st.count - 1
  const cur = chapterOf(st, st.index)
  return (
    <div className="sc" data-mode={mode}>
      <Hint st={st} lang={lang} />
      {(mode === 'rest' || mode === 'swipe') && (
        <button
          ref={railRef}
          type="button"
          className="sc-rail"
          aria-haspopup="dialog"
          aria-expanded={listOpen}
          aria-label={`${n.chaptersOpen}. ${chapterName(lang, cur)}`}
          onClick={() => setListOpen(true)}
          data-scenes-notap=""
        >
          {CHAPTERS.map((ch) => (
            <i key={ch} data-on={ch === cur ? '1' : '0'} />
          ))}
        </button>
      )}
      {mode === 'story' && <StoryBars st={st} />}
      <div className="sc-dock">
        {mode === 'story' && (
          <button type="button" className="glass sc-btn" aria-label={st.playing ? n.pause : n.play} onClick={() => ctl.toggle()}>
            <PlayPause playing={st.playing} />
          </button>
        )}
        <button type="button" className="glass sc-btn sc-next" data-show={last ? '0' : '1'} aria-label={n.nextScene} tabIndex={last ? -1 : 0} aria-hidden={last ? true : undefined} onClick={() => ctl.next()}>
          <ChevronDown />
        </button>
      </div>
      {listOpen && (
        <ChapterList
          st={st}
          lang={lang}
          onPick={(i) => {
            setListOpen(false)
            ctl.go(i)
          }}
          onClose={() => {
            setListOpen(false)
            window.setTimeout(() => railRef.current?.focus({ preventScroll: true }), 30)
          }}
        />
      )}
    </div>
  )
})

/** The first scene's hint: three gentle nudges, then still; gone after the first move. */
function Hint({ st, lang }: { st: SceneState; lang: LangCode }) {
  const n = NEW[lang]
  const [ready, setReady] = useState(false)
  const [moved, setMoved] = useState(false)
  const story = st.mode === 'story'
  const coarse = useMemo(() => matchMedia('(pointer: coarse)').matches, [])
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 900)
    return () => clearTimeout(t)
  }, [])
  // free scrolling: any scroll counts as the first move
  useEffect(() => {
    if (moved || st.started) return
    const off = () => {
      if (scrollY > 4 && st.mode === 'free') setMoved(true)
    }
    addEventListener('scroll', off, { passive: true })
    return () => removeEventListener('scroll', off)
  }, [moved, st.started, st.mode])
  const show = ready && !moved && !st.started && st.index === 0
  if (moved || st.started) return null
  const text = story ? n.tapHint : coarse ? n.swipeHint : COPY_SCROLL[lang]
  return (
    <p className="sc-hint" data-show={show ? '1' : '0'} data-story={story ? '1' : '0'} aria-hidden="true">
      {!story && <span className="sc-chev">{coarse ? <ChevronUp /> : <ChevronDown />}</span>}
      {story && <span className="sc-tap" />}
      <span className="sc-hint-t">{text}</span>
    </p>
  )
}
const COPY_SCROLL: Record<LangCode, string> = { gu: 'નીચે સ્ક્રોલ કરો', en: 'Scroll down', hi: 'नीचे स्क्रॉल करें' }

/** Story: one thread per chapter; the current one fills across its scenes by a CSS transition (never a loop). */
function StoryBars({ st }: { st: SceneState }) {
  const fills = useRef<(HTMLElement | null)[]>([])
  const byChapter = useMemo(() => {
    const m = new Map<StoryChapter, number[]>()
    st.scenes.forEach((s, i) => {
      const ch = (s as EScene).chapter
      if (!m.has(ch)) m.set(ch, [])
      m.get(ch)!.push(i)
    })
    return m
  }, [st.scenes])
  const cur = chapterOf(st, st.index)
  const ci = CHAPTERS.indexOf(cur)
  useLayoutEffect(() => {
    const now = performance.now()
    CHAPTERS.forEach((ch, j) => {
      const el = fills.current[j]
      if (!el) return
      if (j !== ci) {
        el.style.transition = 'none'
        el.style.transform = `scaleX(${j < ci ? 1 : 0})`
        return
      }
      if (st.moving) {
        // between scenes: hold the thread where it is
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform)
        el.style.transition = 'none'
        el.style.transform = `scaleX(${m.a.toFixed(4)})`
        return
      }
      const list = byChapter.get(ch) ?? [st.index]
      const k = Math.max(0, list.indexOf(st.index))
      const len = list.length
      const p = dwellProgress(st, now)
      el.style.transition = 'none'
      el.style.transform = `scaleX(${((k + p) / len).toFixed(4)})`
      const left = st.dwellLeft - (now - st.dwellFrom)
      if (st.playing && !st.held && st.dwellLeft > 0 && left > 30) {
        void el.getBoundingClientRect()
        el.style.transition = `transform ${Math.round(left)}ms linear`
        el.style.transform = `scaleX(${((k + 1) / len).toFixed(4)})`
      }
    })
  })
  return (
    <div className="sc-bars" aria-hidden="true">
      {CHAPTERS.map((ch, j) => (
        <span key={ch} className="sc-bar">
          <i
            ref={(el) => {
              fills.current[j] = el
            }}
          />
        </span>
      ))}
    </div>
  )
}

/** The chapter list: a small pearl sheet of chapter names; the current one marked with a kumkum kodi. */
function ChapterList({ st, lang, onPick, onClose }: { st: SceneState; lang: LangCode; onPick: (i: number) => void; onClose: () => void }) {
  const n = NEW[lang]
  const ref = useRef<HTMLDivElement>(null)
  const cur = chapterOf(st, st.index)
  const first = useMemo(() => {
    const m = new Map<StoryChapter, number>()
    st.scenes.forEach((s, i) => {
      const ch = (s as EScene).chapter
      if (!m.has(ch)) m.set(ch, i)
    })
    return m
  }, [st.scenes])
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true })
  }, [])
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key === 'Tab') {
      const f = [...(ref.current?.querySelectorAll<HTMLElement>('button') ?? [])]
      if (!f.length) return
      const a = document.activeElement
      if (e.shiftKey && a === f[0]) {
        e.preventDefault()
        f[f.length - 1].focus()
      } else if (!e.shiftKey && a === f[f.length - 1]) {
        e.preventDefault()
        f[0].focus()
      }
    }
  }
  // (its own fixed layer above the top bar, like the palette sheet: the scene UI's layer sits under the bar)
  return createPortal(
    <div className="pal" data-scenes-pass="">
      <div className="sc-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} className="sc-list" role="dialog" aria-modal="true" aria-labelledby="sc-list-h" onKeyDown={onKey}>
        <div className="sc-list-head">
          <h2 id="sc-list-h" className="sc-list-h">
            {n.chaptersLabel}
          </h2>
          <button type="button" className="sc-close" aria-label={n.sheetClose} onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <ol className="sc-list-ol">
          {CHAPTERS.filter((ch) => first.has(ch)).map((ch) => (
            <li key={ch}>
              <button type="button" aria-current={ch === cur ? 'true' : undefined} onClick={() => onPick(first.get(ch)!)}>
                <i aria-hidden="true" />
                <span>{chapterName(lang, ch)}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>,
    document.body,
  )
}
