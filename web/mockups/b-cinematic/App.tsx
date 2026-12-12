// B · Cinematic, "Agni-rekha": a lamp-lit night film in Gujarati. Phase (welcome / film), mode (film / stills),
// language, sound and the guest line live here, with the reveal and replay handlers and the QA hooks.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { prefersReducedMotion, registerQa } from '../_shared/kit'
import { evaluate, type BeatId } from './beats'
import type { FilmEngine } from './clock'
import { releaseSweep, sweepGone } from './contexts'
import { UI } from './copy'
import { slice } from './idle'
import { initialSound, rememberSound, suspendAudio, unlockAudio } from './sound'
import { Film } from './ui/Film'
import { Stills } from './ui/Stills'
import { Welcome } from './ui/Welcome'

type Mode = 'film' | 'stills'

function initialLang(): LangCode {
  const q = new URLSearchParams(location.search).get('lang')
  return q === 'en' || q === 'hi' ? q : 'gu'
}

function initialMode(): Mode {
  const q = new URLSearchParams(location.search)
  if (q.get('stills') === '1') return 'stills'
  if (prefersReducedMotion()) return 'stills'
  if (typeof WebGL2RenderingContext === 'undefined') return 'stills'
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  if (rem > 18 || innerWidth < 340) return 'stills'
  return 'film'
}

const DEEP: Record<string, 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'gallery' | 'closing'> = {
  '#pithi': 'pithi',
  '#sangeet': 'sangeet',
  '#satak': 'satak',
  '#lagna': 'lagna',
  '#gallery': 'gallery',
  '#rsvp': 'closing',
}

export function App() {
  const [lang, setLangState] = useState<LangCode>(initialLang)
  const [sound, setSoundState] = useState<boolean>(initialSound)
  const [phase, setPhase] = useState<'welcome' | 'film'>('welcome')
  const [mode, setMode] = useState<Mode>(initialMode)
  const [resetKey, setResetKey] = useState(0)
  const [poster, setPoster] = useState<HTMLCanvasElement | null>(null)
  const engineRef = useRef<FilmEngine | null>(null)
  const soundRef = useRef(sound)
  soundRef.current = sound
  const reduced = useMemo(() => prefersReducedMotion(), [])
  const guest = useMemo(() => {
    const raw = new URLSearchParams(location.search).get('to')
    if (!raw) return ''
    // eslint-disable-next-line no-control-regex
    return raw.replace(/[\u0000-\u001F\u007F<>{}[\]\\`|^]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40)
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = UI[lang].docTitle
  }, [lang])

  useEffect(() => {
    document.documentElement.classList.toggle('snap', phase === 'film')
  }, [phase])

  useEffect(() => {
    const on = () => suspendAudio(document.hidden)
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [])

  // QA: jump to progress p instantly; in the film, wait for the stage (first presented frame) and that beat's looks
  useEffect(() => {
    registerQa(async (p) => {
      const eng = engineRef.current
      if (eng) {
        await eng.whenBooted(5000)
        await eng.qaTo(p)
        return
      }
      document.documentElement.classList.add('qa-nosnap')
      const max = document.documentElement.scrollHeight - innerHeight
      scrollTo({ top: p * max, behavior: 'instant' as ScrollBehavior })
    })
    ;(window as unknown as { __qaBeat: (id: BeatId, local: number) => Promise<void> }).__qaBeat = async (id, local) => {
      const eng = engineRef.current
      if (!eng) return
      await eng.whenBooted(5000)
      await eng.qaAt(id, local)
    }
  }, [])

  const onSound = useCallback((on: boolean) => {
    setSoundState(on)
    rememberSound(on)
    if (on) unlockAudio()
  }, [])

  const onLang = useCallback(
    (l: LangCode) => {
      const film = document.querySelector<HTMLElement>('.film')
      if (phase !== 'film' || !film || reduced) {
        setLangState(l)
        return
      }
      // the DOM frames dip 160 ms; the stage re-rasterises its titles for the new script
      film.classList.add('dip')
      setTimeout(() => {
        flushSync(() => setLangState(l))
        requestAnimationFrame(() => film.classList.remove('dip'))
      }, 160)
    },
    [phase, reduced],
  )

  const goStills = useCallback((why: string) => {
    const eng = engineRef.current
    const beat = eng?.track ? evaluate(scrollY, eng.track).beat : null
    console.info('stills:', why)
    setMode('stills')
    if (beat)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => document.getElementById(`st-${beat}`)?.scrollIntoView({ block: 'start' })),
      )
  }, [])

  const onReveal = useCallback(() => {
    const vt = (document as Document & { activeViewTransition?: { finished: Promise<unknown> } }).activeViewTransition
    flushSync(() => setPhase('film'))
    if (mode !== 'film') return
    // the stage boots only after the sweep has let its WebGL contexts go
    const boot = () => {
      const eng = engineRef.current
      if (!eng) return
      void eng.boot().then((ok) => {
        if (!ok) return goStills('no webgl2')
        const id = DEEP[location.hash]
        if (id) eng.jumpTo(eng.restOf(id), document.getElementById(`h-${id}`))
        // the sound's AudioContext costs a long task to make: an idle period after the boot, never the open tap
        if (soundRef.current) void slice(false).then(unlockAudio)
      })
    }
    // hand the sweep's WebGL contexts back as their canvases leave (at most two live: the button's idle glass, our stage)
    const settle = () => {
      void releaseSweep()
      // our context is made only once the sweep's last canvas has gone (its tail still draws for a few seconds), so
      // no more than two are ever live; the pre-painted poster is the same frame meanwhile. A scroll or a deep link
      // boots at once.
      let started = false
      const go = () => {
        if (started) return
        started = true
        removeEventListener('scroll', go)
        boot()
      }
      if (DEEP[location.hash]) setTimeout(go, 300)
      else {
        addEventListener('scroll', go, { passive: true })
        void sweepGone(3200).then(() => setTimeout(go, 60))
      }
    }
    if (vt?.finished) vt.finished.catch(() => {}).then(settle)
    else setTimeout(settle, 2900)
  }, [mode, goStills])

  const onReplay = useCallback(() => {
    engineRef.current?.destroy()
    engineRef.current = null
    document.documentElement.classList.remove('snap')
    scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    setPhase('welcome')
    setResetKey((k) => k + 1)
  }, [])

  if (phase === 'welcome')
    return (
      <Welcome
        lang={lang}
        onLang={onLang}
        sound={sound}
        onSound={onSound}
        guest={guest}
        resetKey={resetKey}
        onReveal={onReveal}
        onPoster={setPoster}
      />
    )
  if (mode === 'stills') return <Stills lang={lang} onLang={onLang} sound={sound} onSound={onSound} onReplay={onReplay} />
  return (
    <Film
      lang={lang}
      onLang={onLang}
      sound={sound}
      onSound={onSound}
      poster={poster}
      reduced={reduced}
      engineRef={engineRef}
      onReplay={onReplay}
      onStills={goStills}
    />
  )
}
