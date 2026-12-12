// D · Graphic ("Bandhani print"): phase (loading, welcome, story), language, sound and the welcome key. The welcome is
// a fixed layer with the kept OpenButton; the story is mounted under it after the load moment, so the sweep's reveal
// only flips the phase. Reduced motion and ?plain=1 open into the plain document instead of the pinned story.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { COUPLE, markQaReady, preload, prefersReducedMotion } from '../_shared/kit'
import { INTRO } from '../_shared/intro'
import { T, UI, type Lang } from './copy'
import { famOf } from './type/fit'
import { loadFonts, loadHindi, useFontsVersion } from './type/Poster'
import { segmentSelfTest } from './type/segment'
import { EnvCtx, guestName, params, type Env } from './env'
import { svhPx } from './geo'
import { setMuted as setAudioMuted, warmAudio } from './audio'
import { Welcome } from './chapters/Welcome'
import { Story } from './Story'
import { usePaletteId } from './palette'
import { sceneMode } from './scenes'

function initialLang(): Lang {
  const q = params.get('lang')
  if (q === 'gu' || q === 'en' || q === 'hi') return q
  try {
    const s = localStorage.getItem('d.lang')
    if (s === 'gu' || s === 'en' || s === 'hi') return s
  } catch {
    /* private mode */
  }
  return 'gu'
}
function initialMuted(): boolean {
  try {
    return localStorage.getItem('d.muted') === '1'
  } catch {
    return false
  }
}

const SAMPLE = 'આરવ સંગ પ્રિયા પીઠી સંગીત સંધ્યા સાતક શુભ લગ્ન તસવીરો મળો વર-કન્યાને પધારશોજી નિમંત્રક પરિવાર ૧૨૩૪૫૬૭૮૯૦ ફેબ્રુઆરી શ્રી'

export function App() {
  const plain = useMemo(() => prefersReducedMotion() || params.get('plain') === '1', [])
  const [phase, setPhase] = useState<'loading' | 'welcome' | 'story'>('loading')
  const [lang, setLangS] = useState<Lang>(initialLang)
  const [muted, setMutedS] = useState(initialMuted)
  const [welcomeKey, setWelcomeKey] = useState(0)
  const [storyMounted, setStoryMounted] = useState(false)
  const [vp, setVp] = useState(() => ({ W: document.documentElement.clientWidth || innerWidth, H: svhPx() }))
  const fonts = useFontsVersion()
  const scenes = useMemo(() => sceneMode(plain), [plain])
  const palette = usePaletteId()
  const guest = useMemo(guestName, [])

  // review switches: ?slots=1 outlines the owner-image slots
  useEffect(() => {
    document.documentElement.classList.toggle('slots', params.get('slots') === '1')
  }, [])

  // fonts with real sample text (cap 1.2 s) and the hero couple, then the welcome
  useEffect(() => {
    if (!segmentSelfTest()) console.info('[d] grapheme segmenter splits conjuncts; merging at the virama')
    const want: Promise<unknown>[] = [loadFonts(SAMPLE + INTRO.gu.groom.profession), preload([COUPLE.hero])]
    if (lang === 'hi') want.push(loadHindi())
    void Promise.all(want).then(() => {
      setPhase('welcome')
      requestAnimationFrame(() => requestAnimationFrame(() => markQaReady()))
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // the story mounts under the welcome once the load moment is over
  useEffect(() => {
    if (phase !== 'welcome' || storyMounted) return
    const t = setTimeout(() => setStoryMounted(true), 1400)
    return () => clearTimeout(t)
  }, [phase, storyMounted])

  // the audio stack is warmed in a quiet moment on the welcome, so the kept bell starts fast in the open tap
  const warmed = useRef(false)
  useEffect(() => {
    if (phase !== 'welcome' || warmed.current || muted) return
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
    const go = () => {
      if (warmed.current) return
      warmed.current = true
      warmAudio()
    }
    const t = setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 1500 }) : go()), 2200)
    return () => clearTimeout(t)
  }, [phase, muted])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = lang === 'en' ? 'Aarav & Priya, wedding invitation' : `${T(lang).coupleLine}, ${T(lang).eyebrow1}`
    try {
      localStorage.setItem('d.lang', lang)
    } catch {
      /* ignore */
    }
    if (lang === 'hi') void loadHindi()
  }, [lang])

  useEffect(() => {
    setAudioMuted(muted)
    try {
      localStorage.setItem('d.muted', muted ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [muted])

  // scrolling is locked until the invitation opens
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('locked', phase !== 'story')
    if (phase !== 'story') window.scrollTo(0, 0)
  }, [phase])

  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const W = document.documentElement.clientWidth || innerWidth
        const H = svhPx()
        setVp((v) => (Math.abs(v.W - W) < 1 && Math.abs(v.H - H) < 1 ? v : { W, H }))
      })
    }
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  const env = useMemo<Env>(
    () => ({
      W: vp.W,
      H: vp.H,
      lang,
      fam: famOf(lang),
      t: T(lang),
      ui: UI[lang],
      mode: plain ? 'plain' : 'story',
      muted,
      fonts,
      small: vp.W < 400,
      sticker: params.get('sticker') !== '0',
      guest,
      palette,
      scenes,
    }),
    [vp, lang, plain, muted, fonts, guest, palette, scenes],
  )

  const setLang = useCallback((l: Lang) => setLangS(l), [])
  const setMuted = useCallback((m: boolean) => setMutedS(m), [])
  const reveal = useCallback(() => {
    flushSync(() => {
      setStoryMounted(true)
      setPhase('story')
    })
  }, [])
  const replay = useCallback(() => {
    window.scrollTo(0, 0)
    setWelcomeKey((k) => k + 1)
    setPhase('welcome')
  }, [])

  return (
    <EnvCtx.Provider value={env}>
      {storyMounted ? <Story env={env} active={phase === 'story'} plain={plain} setLang={setLang} setMuted={setMuted} onReplay={replay} /> : null}
      {phase === 'welcome' ? <Welcome key={welcomeKey} env={env} onReveal={reveal} resetKey={welcomeKey} setLang={setLang} setMuted={setMuted} /> : null}
    </EnvCtx.Provider>
  )
}
