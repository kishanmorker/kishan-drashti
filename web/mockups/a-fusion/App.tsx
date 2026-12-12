// A · Fusion: phase (welcome | open), language, sound and the replay key. The welcome is the kept OpenButton's;
// the story is one fixed stage under a scroll track; reduced motion gets a designed document instead.
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { COUPLE, markQaReady, playSoftBell, prefersReducedMotion, preload, registerQa } from '../_shared/kit'
import { clock } from './clock'
import { NEW } from './copy'
import { IDX, lookAt, type ChId } from './story'
import { fontsReady } from './type/fit'
import { qs, useViewport } from './ui/hooks'
import { StaticStory } from './ui/StaticStory'
import { Story, mountAllChapters, stageRef } from './ui/Story'
import { Toaster, tick } from './ui/feedback'
import { TopBar, type JumpTarget } from './ui/TopBar'
import { Welcome, useNamesFont } from './ui/Welcome'

const KEY = 'fusion.v1.'
const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(KEY + k)
    } catch {
      return null
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(KEY + k, v)
    } catch {
      /* private mode */
    }
  },
}

function initialLang(): LangCode {
  const q = qs.get('lang')
  if (q === 'gu' || q === 'en' || q === 'hi') return q
  const s = store.get('lang')
  return s === 'en' || s === 'hi' ? s : 'gu'
}
function initialMuted(): boolean {
  const s = store.get('muted')
  if (s === '1' || s === '0') return s === '1'
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
  return !!nav.connection?.saveData
}

const raf2 = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))

const JUMPS: Record<Exclude<JumpTarget, 'welcome'>, [ChId, number]> = {
  groom: ['groom', 38],
  pithi: ['pithi', 82],
  sangeet: ['sangeet', 82],
  satak: ['satak', 82],
  lagna: ['lagna', 92],
  gallery: ['gallery', 0],
  closing: ['closing', 68],
  recap: ['recap', 0],
}

export function App() {
  const [phase, setPhase] = useState<'welcome' | 'open'>(qs.get('open') === '1' ? 'open' : 'welcome')
  const [lang, setLangState] = useState<LangCode>(initialLang)
  const [muted, setMutedState] = useState(initialMuted)
  const [resetKey, setResetKey] = useState(0)
  const [chapter, setChapter] = useState(0)
  const reduced = useMemo(() => prefersReducedMotion(), [])
  const guest = useMemo(() => {
    const t = qs.get('to')
    return t ? t.slice(0, 40) : null
  }, [])
  const { vw, svh } = useViewport()
  const fontsIn = useNamesFont(lang)

  useLayoutEffect(() => {
    document.title = NEW[lang].docTitle
    document.documentElement.lang = lang
    document.documentElement.dataset.phase = phase
    if (qs.get('snap') === '0') document.documentElement.dataset.snap = '0'
  }, [lang, phase])

  useEffect(() => {
    clock.muted = muted
    clock.onBell = () => playSoftBell(clock.muted)
  }, [muted])
  // one light haptic tick as each outfit change completes (Android; silently nothing elsewhere)
  useEffect(() => {
    clock.onSettle = tick
    return () => {
      clock.onSettle = null
    }
  }, [])
  useEffect(() => clock.onChapter(setChapter), [])

  const setMuted = (m: boolean) => {
    setMutedState(m)
    store.set('muted', m ? '1' : '0')
  }
  const setLang = (l: LangCode) => {
    if (l === lang) return
    store.set('lang', l)
    const c = COPY[l]
    fontsReady(l, `${c.groom}${c.bride}${c.blessing}${c.events.map((e) => e.title).join('')}`, 1200).then(() => {
      const swap = () => flushSync(() => setLangState(l))
      const vt = (document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }).startViewTransition
      if (phase === 'open' && !reduced && vt) {
        document.documentElement.dataset.langSwap = ''
        const t = vt.call(document, () => {
          swap()
          clock.frameNow()
        })
        t.finished.finally(() => delete document.documentElement.dataset.langSwap)
      } else swap()
    })
  }

  const open = useCallback(() => {
    setPhase('open')
    window.scrollTo(0, 0)
  }, [])
  // "Watch the welcome again": a fresh page, so the kept button's gather and wave (whose contexts were handed
  // back after the first reveal) are made again exactly as on the first visit.
  const replay = useCallback(() => {
    setResetKey((k) => k + 1)
    window.scrollTo(0, 0)
    const u = new URL(location.href)
    u.searchParams.delete('open')
    location.replace(u.toString())
  }, [])

  const focusHeading = (id: ChId, delay: number) => {
    window.setTimeout(() => {
      const h = document.getElementById(`h-${id === 'groom' ? 'intro' : id === 'shubhdin' ? 'shubh' : id}`) as HTMLElement | null
      h?.focus({ preventScroll: true })
    }, delay)
  }

  const jump = (t: JumpTarget | 'top') => {
    if (t === 'welcome') return replay()
    const [id, local] = t === 'top' ? (['cover', 0] as [ChId, number]) : JUMPS[t]
    // chapters mount progressively after the reveal: a jump mounts the rest first, so the clock measures them
    if (!reduced) {
      mountAllChapters()
      clock.frameNow()
    }
    const y = clock.yOf(id, local)
    const near = Math.abs(IDX[id] - clock.i) <= 1
    const vt = (document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }).startViewTransition
    if (reduced) {
      document.getElementById(`h-${id}`)?.scrollIntoView({ block: 'start' })
      focusHeading(id, 30)
      return
    }
    if (near) {
      window.scrollTo({ top: y, behavior: 'smooth' })
      focusHeading(id, 900)
      return
    }
    if (vt) {
      document.documentElement.dataset.jump = ''
      const tr = vt.call(document, () => {
        window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
        clock.frameNow()
      })
      tr.finished.finally(() => delete document.documentElement.dataset.jump)
    } else {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
    }
    focusHeading(id, 360)
  }

  // QA contract (tools/mockups/shoot.py): jump instantly to progress p, run the clock, wait for textures.
  useEffect(() => {
    const settle = async () => {
      clock.frameNow()
      const s = clock.current()
      const gl = stageRef.gl
      if (gl && s) {
        const nx = lookAt(Math.min(s.i + 1, 13), 0)
        await Promise.race([gl.whenReady([s.look.a, s.look.b, nx.a]), new Promise((r) => setTimeout(r, 4000))])
        clock.invalidate()
        clock.frameNow()
      }
      await raf2()
    }
    registerQa(async (p) => {
      mountAllChapters()
      clock.frameNow()
      const max = document.documentElement.scrollHeight - innerHeight
      window.scrollTo({ top: p * max, behavior: 'instant' as ScrollBehavior })
      await settle()
    })
    // dev helper: jump to a chapter's local position (svh), e.g. __fusionGo('pithi', 40)
    ;(window as unknown as { __fusionGo: (id: ChId, l: number) => Promise<number> }).__fusionGo = async (id, l) => {
      document.documentElement.dataset.snap = '0'
      mountAllChapters()
      clock.frameNow()
      window.scrollTo({ top: clock.yOf(id, l), behavior: 'instant' as ScrollBehavior })
      await settle()
      return scrollY
    }
  }, [])

  const onReady = useCallback(() => {
    preload([COUPLE.hero]).then(() => markQaReady())
  }, [])

  return (
    <>
      <TopBar lang={lang} setLang={setLang} muted={muted} setMuted={setMuted} open={phase === 'open'} chapter={chapter} onJump={jump} />
      <Toaster />
      {phase === 'welcome' ? (
        <Welcome lang={lang} muted={muted} guest={guest} resetKey={resetKey} onOpen={open} onReady={onReady} />
      ) : reduced ? (
        <StaticStory lang={lang} vw={vw} svh={svh} fontsIn={fontsIn} guest={guest} onTop={() => window.scrollTo(0, 0)} onReplay={replay} onJump={(id) => jump(id)} />
      ) : (
        <Story
          lang={lang}
          vw={vw}
          svh={svh}
          fontsIn={fontsIn}
          guest={guest}
          onTop={() => jump('top')}
          onReplay={replay}
          onJump={(id) => jump(id)}
        />
      )}
    </>
  )
}
