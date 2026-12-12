// C · Editorial ("Patrika"): phase (welcome or open), language, sound, tier and the welcome key. The welcome is a
// fixed layer with the kept OpenButton; its sweep reveals the story (or, under reduced motion, tier 3 and small or
// zoomed screens, the linear magazine).
import { Activity, useCallback, useEffect, useMemo, useState } from 'react'
import { COPY } from '@/data/invitationData'
import { sentence, type Lang } from './data/copy'
import { releaseAfterSweep } from './engine/contexts'
import { NO_PREP } from './engine/prep'
import { startingTier } from './engine/tier'
import { Linear } from './Linear'
import { Story } from './Story'
import { Welcome } from './Welcome'

function initialLang(): Lang {
  try {
    const q = new URLSearchParams(location.search).get('lang')
    if (q === 'gu' || q === 'en' || q === 'hi') return q
    const s = localStorage.getItem('c-lang')
    if (s === 'gu' || s === 'en' || s === 'hi') return s
  } catch {
    /* ignore */
  }
  return 'gu'
}
function initialSound(): boolean {
  try {
    const s = localStorage.getItem('c-sound')
    if (s === '0' || s === '1') return s === '1'
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
    return !nav.connection?.saveData
  } catch {
    return true
  }
}

export function App() {
  const [phase, setPhase] = useState<'welcome' | 'open'>('welcome')
  const [lang, setLangState] = useState<Lang>(initialLang)
  const [sound, setSoundState] = useState(initialSound)
  const [welcomeKey, setWelcomeKey] = useState(0)
  // The story is prepared behind the welcome: once the welcome is set, React renders it hidden (Activity: display
  // none, no effects) in idle slices, so the reveal inside the kept sweep only has to show it and lay it out.
  // Phone QA (12 Dec): mounting the whole story inside the sweep's flushSync was most of a ~300 ms long task.
  const [prep, setPrep] = useState(false)
  const tier = useMemo(startingTier, [])
  const linear = useMemo(() => tier === 3 || innerWidth < 320 || innerHeight < 560 || (visualViewport?.scale ?? 1) >= 2, [tier])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try {
      localStorage.setItem('c-lang', l)
    } catch {
      /* ignore */
    }
  }, [])
  const setSound = useCallback((v: boolean) => {
    setSoundState(v)
    try {
      localStorage.setItem('c-sound', v ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = `${COPY[lang].coupleLine}, ${sentence(COPY[lang].eyebrow1, lang)}`
  }, [lang])

  // The document does not scroll until the reveal has finished.
  useEffect(() => {
    const root = document.documentElement
    if (phase === 'welcome') {
      root.classList.add('locked')
      window.scrollTo(0, 0)
      return
    }
    const t = setTimeout(() => root.classList.remove('locked'), 1300)
    return () => clearTimeout(t)
  }, [phase])

  const reveal = useCallback(() => {
    window.scrollTo(0, 0)
    setPhase('open')
    releaseAfterSweep()
  }, [])
  const replay = useCallback(() => {
    setWelcomeKey((k) => k + 1)
    setPrep(false)
    setPhase('welcome')
  }, [])
  const onReady = useCallback(() => {
    if (NO_PREP) return
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    if (ric) ric(() => setPrep(true), { timeout: 1200 })
    else setTimeout(() => setPrep(true), 300)
  }, [])

  return (
    <>
      {phase === 'open' || prep ? (
        <Activity key={`story-${welcomeKey}`} mode={phase === 'open' ? 'visible' : 'hidden'}>
          {linear ? (
            <Linear lang={lang} setLang={setLang} sound={sound} setSound={setSound} onReplay={replay} />
          ) : (
            <Story lang={lang} setLang={setLang} sound={sound} setSound={setSound} onReplay={replay} tier={tier} inkIn />
          )}
        </Activity>
      ) : null}
      {phase === 'welcome' ? (
        <Welcome key={welcomeKey} lang={lang} setLang={setLang} sound={sound} setSound={setSound} onReveal={reveal} resetKey={welcomeKey} onReady={onReady} />
      ) : null}
    </>
  )
}
