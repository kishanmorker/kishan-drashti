// E · Dreamy ("Antarpat"): phase (welcome, cover, story), language, sound, the sheet, Pages mode and the replay key.
// The welcome and the veiled cover are plain DOM (the kept OpenButton's sweep paints them); after the wave the silk
// drifts off along the breeze and the WebGL stage takes over on an identical frame, once the sweep's contexts are
// handed back. Reduced motion, no WebGL2 and landscape phones get Pages mode.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { markQaReady, prefersReducedMotion, registerQa } from '../_shared/kit'
import { createSceneController, type SceneController } from '../_shared/scenes'
import { touchGlow } from './ui/delight'
import { setLive } from './ui/live'
import { NEW } from './copy'
import { fitAll, loadFonts } from './lib/fit'
import { flags, guestName, initialLang, initialSound, store } from './lib/qs'
import { haptic, setSoundEnabled, unlockAudio } from './lib/sound'
import { PagesMode } from './pages/PagesMode'
import { EDGE_SLOTS } from './slots'
import { afterSweep, liveContexts, releaseSweepContexts } from './stage/contexts'
import { Stage } from './stage/Stage'
import { prewarmNoise } from './stage/noise'
import { idle, want } from './stage/textures'
import { startTier, TIER } from './stage/tiers'
import { CH, ORDER, TRACK, g, type CeremonyId, type ChId } from './story/beats'
import { Clock } from './story/clock'
import { SCENE_MODE, buildScenes, evenLayout, layoutFinal, mapEven, mapScroll, sceneOfP, type EScene } from './story/scenes'
import { solve } from './story/layout'
import { Final } from './ui/Final'
import { PaletteSheet } from './ui/PaletteSheet'
import { applyPalette, currentPalette, rememberPalette, type PaletteId } from './palettes'
import { SceneUI } from './ui/SceneUI'
import { Sheet } from './ui/Sheet'
import { Story } from './ui/Story'
import { TopBar } from './ui/TopBar'
import { Backdrop, WelcomeControls } from './ui/Welcome'
import { timeOfDayCheck } from './worlds'

export const clock = new Clock(startTier())

type Phase = 'welcome' | 'cover' | 'story'

const raf2 = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
const landscapePhone = () => matchMedia('(pointer: coarse)').matches && innerWidth > innerHeight && innerHeight < 520
const ARRIVE: Record<CeremonyId, number> = { pithi: g('pithi', 77), sangeet: g('sangeet', 77), satak: g('satak', 77), lagna: g('lagna', 117) }

export function App() {
  const reduced = useMemo(() => prefersReducedMotion(), [])
  const [pages, setPages] = useState(() => reduced || flags.pages || typeof WebGL2RenderingContext === 'undefined' || landscapePhone())
  const pagesRef = useRef(pages)
  pagesRef.current = pages
  const [phase, setPhase] = useState<Phase>(flags.open ? 'story' : 'welcome')
  const [lang, setLangState] = useState<LangCode>(initialLang)
  const [sound, setSoundState] = useState(initialSound)
  const [welcomeKey, setWelcomeKey] = useState(0)
  const [unveil, setUnveil] = useState(false)
  const [barShow, setBarShow] = useState(false)
  const [stageOn, setStageOn] = useState(false)
  const [backdrop, setBackdrop] = useState(true)
  const [sheet, setSheet] = useState<{ open: boolean; tab: CeremonyId }>({ open: false, tab: 'pithi' })
  const [toast, setToast] = useState<{ msg: string; lift: number }>({ msg: '', lift: 0 })
  // stage 3: the scroll model's controller (created once the story is revealed; none in Pages mode)
  const [ctl, setCtl] = useState<SceneController | null>(null)
  const ctlRef = useRef<SceneController | null>(null)
  const scenesRef = useRef<EScene[]>([])
  const [listOpen, setListOpen] = useState(false)
  // stage 3: the palette (applied before the first render in main.tsx; switched live from the top bar)
  const [palette, setPaletteState] = useState<PaletteId>(currentPalette)
  const [palOpen, setPalOpen] = useState(false)
  const palOpener = useRef<HTMLElement | null>(null)
  const blockRef = useRef({ sheet: false, list: false, pal: false })
  const [fontsKey, setFontsKey] = useState('')
  const [chapter, setChapter] = useState<ChId>('cover')
  // the chapters beyond the cover mount after the first paint (idle), so the welcome paints at once
  const [full, setFull] = useState(flags.open)
  const [ink, setInk] = useState<'day' | 'night'>('day')
  const guest = useMemo(() => guestName(), [])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<Stage | null>(null)
  const booting = useRef<Promise<void> | null>(null)
  const introDone = useRef(false)
  const opener = useRef<HTMLElement | null>(null)
  const toastT = useRef(0)
  const langRef = useRef(lang)
  langRef.current = lang

  // ---- the welcome owns the keyboard: the story and the final block stay inert until the invitation is opened
  // (QA: Tab went from the skip link into the hidden recap rows, RSVP and share, scrolling the page under the welcome)
  // (phone QA, 12 Dec: they stay inert through the cover too, until the story starts: lifting inert restyles the whole
  // story, and at the reveal the kept sweep's snapshot forced that restyle inside its turn)
  useLayoutEffect(() => {
    const els = [document.getElementById('story'), document.querySelector('footer[data-final]')]
    const hold = phase === 'welcome' || (phase === 'cover' && !pages)
    for (const el of els) {
      if (!el) continue
      if (hold) el.setAttribute('inert', '')
      else el.removeAttribute('inert')
    }
  }, [phase, full, pages])

  // ---- document attributes ----
  useLayoutEffect(() => {
    const h = document.documentElement
    h.dataset.phase = phase
    h.lang = lang
    // the tab's title follows the language too (stage 2: no Gujarati left in English mode, or the reverse)
    document.title = COPY[lang].shareTitle
    // stage 3: E's own proximity snapping only in free scrolling; the scroll models snap on the engine's markers
    h.dataset.snap = flags.snap && !pages && SCENE_MODE === 'free' ? '1' : '0'
    if (!pages && SCENE_MODE !== 'free') h.dataset.sm = 'paged'
    else delete h.dataset.sm
    if (guest) h.dataset.guest = '1'
    h.dataset.pages = pages ? '1' : '0'
    if (!h.dataset.ink) h.dataset.ink = 'day'
  }, [phase, lang, guest, pages])

  // ---- fonts, fitted titles, QA ready ----
  useEffect(() => {
    let alive = true
    loadFonts(lang).then(() => {
      if (!alive) return
      document.documentElement.dataset.fonts = '1'
      fitAll()
      setFontsKey(`${lang}:${Date.now()}`)
      if (clock.geo) clock.measure()
      else solve()
    })
    return () => {
      alive = false
    }
  }, [lang])
  useEffect(() => {
    if (!fontsKey) return
    const t = window.setTimeout(() => markQaReady(), 450)
    return () => clearTimeout(t)
  }, [fontsKey])

  useEffect(() => {
    setSoundEnabled(sound)
  }, [sound])
  useEffect(() => {
    clock.reduced = reduced
  }, [reduced])
  // wow pass: a soft glow under a finger on the sky (only while touching; never in Pages mode or reduced motion)
  useEffect(() => {
    if (phase !== 'story' || pages || reduced) return
    return touchGlow()
  }, [phase, pages, reduced])

  // the welcome's quiet time does the stage's CPU work ahead, so the open tap and the stage boot stay short (phone QA,
  // 12 Dec: 422 ms and 177 ms tasks on the vivo): the noise tile in idle slices, the hero couple's decode off the main
  // thread (createImageBitmap), and the first solo's decode
  useEffect(() => {
    if (pages) return
    prewarmNoise()
    idle(() => {
      want('lagna', clock.tier, true)
      idle(() => want('groom', clock.tier, true), 1500)
    }, 1500)
  }, [pages])

  useEffect(() => {
    if (full) return
    let alive = true
    idle(() => alive && setFull(true), 700)
    return () => {
      alive = false
    }
  }, [full])
  useEffect(() => {
    if (!full || !document.documentElement.dataset.fonts) return
    fitAll()
    if (clock.geo) clock.measure()
    else solve()
  }, [full])

  // the time-of-day check (QA reads it): a changed time in the data cannot silently put ink on the wrong sky
  useEffect(() => {
    const r = timeOfDayCheck()
    ;(window as unknown as { __dreamyTimeCheck: unknown }).__dreamyTimeCheck = r
    for (const x of r) if (!x.ok) console.warn(`[e-dreamy] ${x.id}: its hour (${x.hour.toFixed(2)}) is ${x.expected}, its world is ${x.world}`)
  }, [])

  // ---- clock listeners ----
  useEffect(() => {
    const offF = clock.onFrame((id, on) => {
      if (id === 'shubh') setLive('countdownOn', on)
    })
    const offC = clock.onChapter((c) => {
      if (ORDER.indexOf(c) >= ORDER.indexOf('families')) setLive('galleryMounted', true)
      if (flags.slots) setChapter(c)
      setInk(document.documentElement.dataset.ink === 'night' ? 'night' : 'day')
    })
    return () => {
      offF()
      offC()
    }
  }, [])

  // ---- stage 3: the scroll models (shared engine), created when the story is revealed ----
  const stopScenes = useCallback(() => {
    ctlRef.current?.destroy()
    ctlRef.current = null
    clock.follow = 'scrub'
    clock.mapScroll = null
    clock.onMeasured = null
    clock.keepAlive = null
    clock.footerShift = 0
    const track = document.getElementById('story')
    if (track) track.style.height = `${TRACK + 100}svh`
    setCtl(null)
    setListOpen(false)
  }, [])
  const startScenes = useCallback(() => {
    if (pagesRef.current || ctlRef.current || !clock.geo) return
    const mode = SCENE_MODE
    const paged = mode !== 'free'
    const c = createSceneController({
      mode,
      scenes: () => {
        const geo = clock.geo
        if (!geo) return scenesRef.current
        layoutFinal(paged, geo.svh)
        const s = buildScenes(langRef.current, geo.svh, paged, mode === 'rest')
        if (mode === 'rest') clock.measureFooter(evenLayout()?.shift ?? 0)
        scenesRef.current = s
        return s
      },
      enabled: () => !blockRef.current.sheet && !blockRef.current.list && !blockRef.current.pal && !document.documentElement.dataset.viewer,
      // a jump of several scenes (the chapter list, the ceremonies sheet, back to top) plays E's own 700 ms veil pass
      onJump: (i, doJump) => {
        const s = scenesRef.current[i]
        if (s) clock.jump(s.P, true, s.y)
        doJump()
      },
    })
    if (mode === 'swipe' || mode === 'story') {
      // when each transition began (the mapping refines the eased scroll inside a whole pixel with the clock time)
      const mv = { on: false, t0: 0, idx: -1 }
      c.subscribe(() => {
        const s = c.getState()
        if (s.moving && !mv.on) {
          mv.t0 = performance.now()
          mv.idx = s.index
          clock.wake()
        }
        mv.on = s.moving
      })
      clock.follow = 'exact'
      clock.mapScroll = (y) => {
        const s = c.getState()
        return mapScroll(y, scenesRef.current, s.index, clock.geo ? clock.geo.svh : 1, s.moving && mv.idx === s.index ? performance.now() - mv.t0 : -1)
      }
      clock.keepAlive = () => c.getState().moving
    }
    if (mode === 'rest') clock.mapScroll = (y) => mapEven(y, clock.geo ? clock.geo.svh : 1)
    clock.onMeasured = () => c.refresh()
    ctlRef.current = c
    setCtl(c)
    ;(window as unknown as { __dreamyScenes: unknown }).__dreamyScenes = { scenes: () => scenesRef.current, ctl: c }
  }, [])
  useEffect(() => () => stopScenes(), [stopScenes])
  // story mode: a sheet, the list or the viewer paused the dwell; closing it resumes the story
  const resumeStory = useCallback(() => {
    const c = ctlRef.current
    if (c && c.mode === 'story' && c.getState().playing) c.play()
  }, [])
  useEffect(() => {
    blockRef.current.sheet = sheet.open
    if (!sheet.open) resumeStory()
  }, [sheet.open, resumeStory])
  useEffect(() => {
    blockRef.current.list = listOpen
    if (!listOpen) resumeStory()
  }, [listOpen, resumeStory])
  useEffect(() => {
    blockRef.current.pal = palOpen
    if (!palOpen) resumeStory()
  }, [palOpen, resumeStory])
  const onPaletteOpen = useCallback((el: HTMLElement) => {
    haptic()
    palOpener.current = el
    setPalOpen(true)
  }, [])
  const closePalette = useCallback(() => {
    setPalOpen(false)
    const o = palOpener.current
    window.setTimeout(() => o?.focus({ preventScroll: true }), 30)
  }, [])
  const pickPalette = useCallback((id: PaletteId) => {
    if (id === currentPalette()) return
    applyPalette(id)
    rememberPalette(id)
    setPaletteState(id)
    // the stage redraws at once with the new worlds (and the shader's antarpat colours)
    clock.invalidate()
  }, [])
  useEffect(() => {
    addEventListener('e-dreamy:viewer-closed', resumeStory)
    return () => removeEventListener('e-dreamy:viewer-closed', resumeStory)
  }, [resumeStory])

  // ---- the stage ----
  const toPages = useCallback(() => {
    if (pagesRef.current) return
    stopScenes()
    const P = clock.P
    clock.stop()
    stageRef.current?.dispose()
    stageRef.current = null
    clock.setStage(null)
    setStageOn(false)
    setBackdrop(false)
    setPages(true)
    flushSync(() => setPhase('story'))
    // the matching beat in the paginated story
    const ch = ORDER.slice()
      .reverse()
      .find((id) => P >= CH[id].start)
    const idx = ch ? ORDER.indexOf(ch) : 0
    requestAnimationFrame(() => {
      const secs = document.querySelectorAll<HTMLElement>('.pages > section')
      secs[Math.min(secs.length - 1, Math.max(0, idx))]?.scrollIntoView({ block: 'start' })
    })
  }, [stopScenes])

  const bootStage = useCallback(
    (immediate = false): Promise<void> => {
      if (pagesRef.current) return Promise.resolve()
      if (stageRef.current) return Promise.resolve()
      if (booting.current) return booting.current
      booting.current = (async () => {
        if (!immediate) await afterSweep(250)
        // hand the sweep's two contexts back first, and let the page settle before the stage appears
        await releaseSweepContexts()
        await raf2()
        if (!immediate) await new Promise<void>((r) => setTimeout(r, 160))
        if (!immediate) await new Promise<void>((r) => idle(() => r(), 400))
        const canvas = canvasRef.current
        if (!canvas) return
        try {
          const st = new Stage(canvas)
          await st.ready()
          st.onLost = () => toPages()
          stageRef.current = st
          clock.setStage(st)
        } catch (e) {
          console.warn('[e-dreamy] stage unavailable, Pages mode:', (e as Error).message)
          toPages()
          return
        }
        await clock.whenReady(3000)
        clock.step()
        await raf2()
        setStageOn(true)
        window.setTimeout(() => setBackdrop(false), 320)
        // the page's own audio context (chimes, the Lagna bell) once the stage is up: the open tap already gave the
        // page its user activation, and creating it inside the tap cost 48 ms on a 4x-slowed CPU (phone QA)
        idle(() => unlockAudio(), 1200)
      })()
      return booting.current
    },
    [toPages],
  )

  /** Everything after the unveil, idempotent (QA may call it early). */
  const finishIntro = useCallback(() => {
    if (introDone.current) return
    introDone.current = true
    setUnveil(true)
    setBarShow(true)
    flushSync(() => setPhase('story'))
    if (pagesRef.current) return
    // the clock's first measure in a task of its own, after the frame that restyles the story (lifting inert): one
    // task of 53-58 ms on a 4x-slowed CPU becomes two short ones (phone QA, 12 Dec)
    requestAnimationFrame(() =>
      window.setTimeout(() => {
        const track = document.getElementById('story')
        if (track) clock.start(track)
        startScenes()
        bootStage(false)
      }, 0),
    )
    // (stage 3: the old scroll hint after 6 s is replaced by the scroll models' own hint, ui/SceneUI.tsx)
  }, [bootStage, startScenes])

  // ?open=1: development only, straight into the story
  useEffect(() => {
    if (flags.open) {
      const t = window.setTimeout(() => finishIntro(), 60)
      return () => clearTimeout(t)
    }
  }, [finishIntro])

  // ---- the reveal: called by the kit inside its view transition (must be synchronous) ----
  const onReveal = useCallback(() => {
    if (pagesRef.current) {
      flushSync(() => {
        setFull(true)
        setPhase('story')
      })
      introDone.current = true
      window.scrollTo(0, 0)
      return
    }
    flushSync(() => {
      setFull(true)
      setPhase('cover')
    })
    let started = false
    const begin = () => {
      if (started || introDone.current) return
      started = true
      setUnveil(true)
      window.setTimeout(() => finishIntro(), 1400)
    }
    window.setTimeout(begin, 1200)
    afterSweep(0).then(begin)
  }, [finishIntro])

  // ---- QA contract ----
  useEffect(() => {
    registerQa(async (p) => {
      if (!introDone.current) finishIntro()
      if (pagesRef.current) {
        const max = document.documentElement.scrollHeight - innerHeight
        window.scrollTo({ top: p * max, behavior: 'instant' as ScrollBehavior })
        await raf2()
        return
      }
      await bootStage(true)
      const max = document.documentElement.scrollHeight - innerHeight
      window.scrollTo({ top: p * max, behavior: 'instant' as ScrollBehavior })
      await clock.settle()
      await raf2()
    })
    ;(window as unknown as { __dreamy: unknown }).__dreamy = { clock, liveContexts, g, CH }
  }, [bootStage, finishIntro])

  // ---- keyboard: focusing a control in an off-screen beat scrolls to its rest ----
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      if (pagesRef.current || !clock.geo) return
      const c = ctlRef.current
      const t = e.target as HTMLElement
      // stage 3: in the scroll models a control in the final block brings its own page (never a half page)
      if (c && c.mode !== 'free' && t.closest('footer[data-final]')) {
        const top = t.getBoundingClientRect().top + scrollY
        const sc = scenesRef.current
        let i = 0
        sc.forEach((s, k) => {
          if (s.y <= top - 60) i = k
        })
        if (i !== c.getState().index) c.go(i)
        return
      }
      const f = t.closest<HTMLElement>('[data-frame]')
      if (!f || f.dataset.on === '1') return
      if (c) c.go(sceneOfP(scenesRef.current, clock.restOf(f.dataset.frame!)))
      else clock.jump(clock.restOf(f.dataset.frame!))
    }
    document.addEventListener('focusin', onFocus)
    return () => document.removeEventListener('focusin', onFocus)
  }, [])

  // ---- language and sound ----
  // the last tap wins: a language whose fonts load slowly (Hindi fetches its stylesheet) can no longer land after a
  // newer choice (QA, 12 Dec: En then हि quickly could end in English with the radio on En)
  const langShown = useRef(lang)
  langShown.current = lang
  const langWanted = useRef(lang)
  const setLang = useCallback((l: LangCode) => {
    if (l === langWanted.current) return
    langWanted.current = l
    store.set('lang', l)
    if (l === langShown.current) return
    loadFonts(l).then(() => {
      if (langWanted.current !== l) return
      flushSync(() => setLangState(l))
      document.documentElement.lang = l
      fitAll()
      if (clock.geo) clock.measure()
    })
  }, [])
  const setSound = useCallback((s: boolean) => {
    setSoundState(s)
    store.set('sound', s ? '1' : '0')
  }, [])

  // ---- the sheet ----
  function currentCeremony(): CeremonyId {
    const P = clock.P
    const ids: CeremonyId[] = ['pithi', 'sangeet', 'satak', 'lagna']
    for (const id of ids) if (P < CH[id].end) return id
    return 'lagna'
  }
  const openSheet = useCallback((tab: CeremonyId | null, from: HTMLElement | null) => {
    haptic()
    opener.current = from
    setSheet({ open: true, tab: tab ?? currentCeremony() })
  }, [])
  const onCeremonies = useCallback((el: HTMLElement) => openSheet(null, el), [openSheet])
  const setSheetTab = useCallback((t: CeremonyId) => setSheet((s) => ({ ...s, tab: t })), [])
  const closeSheet = useCallback(() => {
    setSheet((s) => (s.open ? { ...s, open: false } : s))
    const o = opener.current
    window.setTimeout(() => o?.focus({ preventScroll: true }), 30)
  }, [])
  const jumpTo = useCallback((P: number) => {
    if (pagesRef.current) return
    const c = ctlRef.current
    if (c) c.go(sceneOfP(scenesRef.current, P))
    else clock.jump(P)
  }, [])
  const onJump = useCallback(
    (t: CeremonyId) => {
      setSheet((s) => ({ ...s, open: false }))
      const h = document.getElementById(`h-${t}`)
      if (pagesRef.current) (h?.closest('section') ?? h)?.scrollIntoView()
      else jumpTo(ARRIVE[t])
      // focus lands on the ceremony's own heading once the pass is over (QA: it was lost to the page)
      window.setTimeout(() => h?.focus({ preventScroll: true }), pagesRef.current || reduced ? 30 : 760)
    },
    [jumpTo, reduced],
  )

  // ---- share, replay; every action confirms itself in the toast ----
  // the toast rises above the control that asked for it when its usual place would cover that control (QA, 12 Dec: it
  // covered the calendar chips just tapped, and in the sheet the "See it in the invitation" button)
  const showToast = useCallback((msg: string, from?: Element | null) => {
    const r = from?.getBoundingClientRect()
    const usualTop = innerHeight - 28 - 52
    const lift = r && r.top > 0 && r.bottom > usualTop ? Math.max(0, innerHeight - r.top + 10 - 28) : 0
    setToast({ msg, lift })
    clearTimeout(toastT.current)
    toastT.current = window.setTimeout(() => setToast((t) => ({ ...t, msg: '' })), 2400)
  }, [])
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as { msg: string; from?: Element | null } | string
      if (typeof d === 'string') showToast(d)
      else showToast(String(d?.msg ?? ''), d?.from)
    }
    addEventListener('e-dreamy:toast', on)
    return () => removeEventListener('e-dreamy:toast', on)
  }, [showToast])
  const langNow = useRef(lang)
  langNow.current = lang
  const share = useCallback(async (from?: HTMLElement) => {
    haptic()
    const lang = langNow.current
    const c = COPY[lang]
    const u = new URL(location.href)
    u.searchParams.delete('to')
    const url = u.toString()
    try {
      if (navigator.share) {
        await navigator.share({ title: c.shareTitle, text: c.shareText, url })
        showToast(NEW[lang].shareDone, from)
        return
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(url)
      showToast(c.sharedToast, from)
    } catch {
      showToast(NEW[lang].shareFailed, from)
    }
  }, [showToast])
  const replay = useCallback(() => {
    stopScenes()
    if (!pagesRef.current && clock.geo) clock.jump(0, false)
    clock.stop()
    stageRef.current?.dispose()
    stageRef.current = null
    booting.current = null
    clock.setStage(null)
    introDone.current = false
    setSheet((s) => ({ ...s, open: false }))
    setStageOn(false)
    setBackdrop(true)
    setUnveil(false)
    setBarShow(false)
    window.scrollTo(0, 0)
    setWelcomeKey((k) => k + 1)
    setPhase('welcome')
  }, [stopScenes])
  const onRecap = useCallback((id: CeremonyId, el: HTMLElement) => openSheet(id, el), [openSheet])
  const onTop = useCallback(() => {
    if (pagesRef.current) window.scrollTo(0, 0)
    else if (ctlRef.current) ctlRef.current.go(0)
    else jumpTo(0)
  }, [jumpTo])

  const c = COPY[lang]
  const n = NEW[lang]
  const footer = <Final lang={lang} onOpen={onRecap} onTop={onTop} onReplay={replay} onShare={share} />
  const showPages = pages && phase === 'story'
  return (
    <>
      {phase !== 'welcome' && (
        <a className="skip" href="#recap">
          {n.skipLink}
        </a>
      )}
      {backdrop && !showPages && <Backdrop key={palette} phase={phase} unveil={unveil} fontsKey={fontsKey} />}
      {!pages && <canvas key={welcomeKey} ref={canvasRef} className="stage" data-show={stageOn ? '1' : '0'} aria-hidden="true" />}
      {/* Pages mode keeps the bar too (QA: reduced-motion guests had no language switch or ceremonies menu) */}
      {phase !== 'welcome' && (
        <TopBar lang={lang} setLang={setLang} sound={sound} setSound={setSound} show={barShow || showPages} onCeremonies={onCeremonies} palette={palette} onPalette={onPaletteOpen} />
      )}
      {showPages ? (
        <PagesMode lang={lang} guest={guest} footer={footer} />
      ) : (
        <>
          <Story lang={lang} guest={guest} reduced={reduced} full={full} />
          {full && footer}
          <div className="topfade" data-topfade="" aria-hidden="true" />
        </>
      )}
      {phase === 'welcome' && <WelcomeControls lang={lang} setLang={setLang} sound={sound} setSound={setSound} onReveal={onReveal} welcomeKey={welcomeKey} palette={palette} onPalette={onPaletteOpen} />}
      {(full || sheet.open) && (
      <Sheet
        lang={lang}
        open={sheet.open}
        tab={sheet.tab}
        setTab={setSheetTab}
        onClose={closeSheet}
        onJump={onJump}
        night={ink === 'night'}
        reduced={reduced}
      />
      )}
      <div className="toast" role="status" aria-live="polite" data-show={toast.msg ? '1' : '0'} style={toast.lift ? { bottom: `calc(env(safe-area-inset-bottom, 0px) + ${28 + Math.round(toast.lift)}px)` } : undefined}>
        {toast.msg}
      </div>
      {palOpen && <PaletteSheet lang={lang} palette={palette} onPick={pickPalette} onClose={closePalette} />}
      {ctl && phase === 'story' && !showPages && <SceneUI ctl={ctl} lang={lang} listOpen={listOpen} setListOpen={setListOpen} />}
      {flags.slots &&
        EDGE_SLOTS.map((s) => (
          <div key={s.id} className="slot outline" data-on={s.chapter === chapter || (s.chapter === 'mangal' && chapter === 'mangal') ? '1' : '0'} style={s.box ?? undefined} aria-hidden="true">
            {s.id}
          </div>
        ))}
      {flags.perf && <PerfHud stage={stageRef} />}
    </>
  )
}

function PerfHud({ stage }: { stage: React.RefObject<Stage | null> }) {
  const [txt, setTxt] = useState('')
  useEffect(() => {
    let last = performance.now()
    const times: number[] = []
    let raf = 0
    const loop = (t: number) => {
      times.push(t - last)
      if (times.length > 120) times.shift()
      last = t
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const iv = window.setInterval(() => {
      const s = [...times].sort((a, b) => a - b)
      const q = (k: number) => (s.length ? s[Math.min(s.length - 1, Math.floor(s.length * k))].toFixed(1) : '-')
      const st = stage.current
      setTxt(`rAF p50 ${q(0.5)} p95 ${q(0.95)} p99 ${q(0.99)} | >20ms ${s.filter((x) => x > 20).length} | tier ${clock.tier} dpr ${TIER.dpr[clock.tier]} | frames ${st?.frames ?? 0} | ctx ${liveContexts()} | ${st?.renderer ?? '-'}`)
    }, 500)
    return () => {
      cancelAnimationFrame(raf)
      clearInterval(iv)
    }
  }, [stage])
  return (
    <div style={{ position: 'fixed', left: 6, bottom: 6, zIndex: 99, font: '11px/1.3 system-ui', background: 'rgba(0,0,0,.6)', color: '#fff', padding: '4px 6px', borderRadius: 6, maxWidth: '96vw' }}>{txt}</div>
  )
}
