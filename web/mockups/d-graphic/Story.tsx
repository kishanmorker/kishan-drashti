// The opened invitation. Story mode: one sticky stage over a tall spacer (1720 svh), every chapter page layered in it
// and driven by the engine; the stage canvas boots after the kept sweep has finished and its two contexts are released.
// Plain mode (reduced motion, ?plain=1): the same chapters as a normal document of full-screen sections.
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { COUPLE, COUPLE_SIZE, asset, registerQa } from '../_shared/kit'
import { CHAPTERS, byId, type ChId } from './sequence'
import { PAL, PALETTES, paletteId, type PalKey } from './palette'
import { engine, type UiState } from './engine'
import { Stage, predecode } from './stage/Stage'
import { preTier, startingTier, tierDpr, type Tier } from './stage/tier'
import { afterSweep, liveContexts, releaseSweepContexts } from './stage/contexts'
import { idle, setNear } from './sticker'
import { ANCHORS } from './anchors'
import { TopBar, ToranRail } from './ui/TopBar'
import { JumpMenu, Toast, type SceneRow } from './ui/JumpMenu'
import { PERF, PerfHud } from './ui/PerfHud'
import { Cover as CoverC } from './chapters/Cover'
import { Mangal as MangalC } from './chapters/Mangal'
import { Intro as IntroC } from './chapters/Intro'
import { Countdown as CountdownC } from './chapters/Countdown'
import { Ceremony as CeremonyC } from './chapters/Ceremony'
import { Gallery as GalleryC } from './chapters/Gallery'
import { Hosts as HostsC } from './chapters/Hosts'
import { Closing as ClosingC } from './chapters/Closing'
import { Footer, Recap, addToCalendar, openMap } from './chapters/Recap'
import { haptic, startAudio } from './audio'
import { params, type Env } from './env'
import type { Lang } from './copy'
import { svhPx } from './geo'
import { createSceneController, useSceneState, type Scene, type SceneController } from '../_shared/scenes'
import { PINNED, FLOW, SPACING, dwellFor, type DScene, type SceneId } from './scenes'
import { POSTER, type EvId } from './copy'
import { Dock, PaletteButton, PaletteMenu, StoryBars, swatches, useAtRest } from './ui/SceneUi'
import { SCENE_UI } from './ui/sceneCopy'

// Chapters re-render only when their own props change (language, size, tier), not on every chapter change.
const Cover = memo(CoverC)
const Mangal = memo(MangalC)
const Intro = memo(IntroC)
const Countdown = memo(CountdownC)
const Ceremony = memo(CeremonyC)
const Gallery = memo(GalleryC)
const Hosts = memo(HostsC)
const Closing = memo(ClosingC)

function lvhPx(): number {
  const d = document.createElement('div')
  d.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100lvh;visibility:hidden;pointer-events:none'
  document.body.appendChild(d)
  const h = d.getBoundingClientRect().height || innerHeight
  d.remove()
  return h
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))

export function Story({
  env, active, plain, setLang, setMuted, onReplay,
}: {
  env: Env
  active: boolean
  plain: boolean
  setLang: (l: Lang) => void
  setMuted: (m: boolean) => void
  onReplay: () => void
}) {
  const pin = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLDivElement>(null)
  const slab = useRef<HTMLDivElement>(null)
  const bandTop = useRef<HTMLDivElement>(null)
  const bandBottom = useRef<HTMLDivElement>(null)
  const chipsRow = useRef<HTMLDivElement>(null)
  const chipMap = useRef<HTMLButtonElement>(null)
  const chipCal = useRef<HTMLButtonElement>(null)
  const canvasHost = useRef<HTMLDivElement>(null)
  const jumpBtn = useRef<HTMLButtonElement>(null)
  const [ui, setUi] = useState<UiState>({ shown: 0, bar: 0, passed: 1, recap: false, flow: false })
  const [menu, setMenu] = useState(false)
  const [palMenu, setPalMenu] = useState(false)
  const palBtn = useRef<HTMLButtonElement>(null)
  // stage 3: the scroll model. rest / swipe / story use the compact layout (one screen between scenes); free is today's
  const mode = env.scenes
  const compact = !plain && mode !== 'free'
  const [toast, setToast] = useState('')
  const [tier, setTier] = useState<Tier>(2)
  const toastTimer = useRef(0)
  // Chapters mount one per idle slot (the first two at once), so no single task blocks the welcome's open tap. They keep
  // mounting one per slot after the open too (stage 2 QA: a tap before they were all in mounted the rest in one task,
  // in the middle of the kept sweep); the cover and the Mangalacharan are always in.
  const [mountedN, setMountedN] = useState(2)
  useEffect(() => {
    if (mountedN >= CHAPTERS.length) return
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (n: number) => void }
    let id = 0
    if (w.requestIdleCallback) id = w.requestIdleCallback(() => setMountedN((n) => n + 1), { timeout: active ? 250 : 400 })
    else id = window.setTimeout(() => setMountedN((n) => n + 1), 40)
    return () => {
      if (w.cancelIdleCallback) w.cancelIdleCallback(id)
      else clearTimeout(id)
    }
  }, [mountedN, active])
  const showToast = useCallback((s: string) => {
    setToast(s)
    clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 2400)
  }, [])
  useEffect(() => {
    const on = (e: Event) => showToast((e as CustomEvent<string>).detail)
    window.addEventListener('d:toast', on)
    return () => window.removeEventListener('d:toast', on)
  }, [showToast])

  // engine wiring (story mode)
  useLayoutEffect(() => {
    if (plain) return
    engine.field = field.current
    engine.slab = slab.current
    engine.bandTop = bandTop.current
    engine.bandBottom = bandBottom.current
    engine.chipsRow = chipsRow.current
    engine.chips = [chipMap.current, chipCal.current].filter(Boolean) as HTMLElement[]
    engine.sticker = env.sticker
    engine.keyline = ANCHORS.keyline
  }, [plain, env.sticker])

  useEffect(() => {
    const off = engine.subscribe(setUi)
    return () => {
      off()
    }
  }, [])

  // language switch: text swaps in place, posters re-fit, the current poster re-pops; the scroll position is kept
  const firstLang = useRef(true)
  useEffect(() => {
    engine.lang = env.lang
    if (plain) return
    engine.refreshChips()
    if (firstLang.current) {
      firstLang.current = false
      return
    }
    requestAnimationFrame(() => engine.repop())
  }, [env.lang, plain])

  useLayoutEffect(() => {
    if (plain) return
    engine.compact = compact ? { pos: PINNED.map((s) => s.pos), leave: PINNED.map((s) => s.leave) } : null
    engine.exact = compact
    engine.spacing = SPACING[mode]
    // swipe and story: the moves whose own beats carry the easing play linear in the controller's time (see engine.tempo)
    engine.tempo = compact && mode !== 'rest' ? PINNED.slice(1).map((s) => s.id !== 'hosts') : null
    engine.layoutScenes()
  }, [compact, plain, mode])

  useLayoutEffect(() => {
    if (plain) return
    engine.resize(env.W, env.H, svhPx() / 100)
  }, [env.W, env.H, plain])

  // a palette switch: the chips, the field, the bar and the stage take the new dyes at once (the scroll is kept)
  const firstPal = useRef(true)
  useEffect(() => {
    if (firstPal.current) {
      firstPal.current = false
      return
    }
    if (plain) return
    engine.refreshChips()
  }, [env.palette, plain])

  // start the scroll story when the invitation opens
  useEffect(() => {
    if (plain) {
      setNear(CHAPTERS.map((c) => c.id))
      return
    }
    if (!active || !pin.current) return
    engine.start(pin.current)
    // D's own proximity snap is today's free mode only; the scroll models snap (rest) or step (swipe, story) themselves
    const coarse = matchMedia('(pointer: coarse)').matches
    if (coarse && params.get('snap') !== '0' && !compact) document.documentElement.classList.add('snap')
    return () => {
      engine.stop()
      document.documentElement.classList.remove('snap')
    }
  }, [active, plain]) // eslint-disable-line react-hooks/exhaustive-deps

  // the cover's couple is decoded (off the main thread, at the stage's texture size) while the welcome is read, so the
  // stage's first texture after the sweep is an upload only
  useEffect(() => {
    if (plain) return
    idle(() => predecode(COUPLE.hero, Math.round((1100 * COUPLE_SIZE.w) / COUPLE_SIZE.h), 1100), 1500)
  }, [plain])

  // the stage: boot after the sweep has settled and released its contexts
  useEffect(() => {
    if (plain || !active) return
    let off = false
    let stage: Stage | null = null
    let audioT = 0
    void afterSweep().then(() => {
      if (off) return
      releaseSweepContexts()
      // D's arrival-note context, once the print run has started and the stage is up (it is not made in the open tap)
      audioT = window.setTimeout(() => idle(startAudio, 1000), 1800)
      idle(() => {
        if (off) return
        const pre = preTier()
        if (pre) {
          engine.attachStage(null, 0)
          setTier(0)
          return
        }
        const host = canvasHost.current
        if (!host) return
        const canvas = document.createElement('canvas')
        canvas.className = 'stage-canvas'
        canvas.setAttribute('aria-hidden', 'true')
        host.appendChild(canvas)
        const st = new Stage(canvas, 1.5)
        stage = st
        const fail = () => {
          canvas.remove()
          stage = null
          engine.attachStage(null, 0)
          setTier(0)
        }
        // the shaders compile in the GPU process while the cover is read (KHR_parallel_shader_compile); the stage is
        // attached once they are linked, and until then the page is the DOM print (QA: a synchronous compile and link
        // was one 409 ms task on the vivo right after the sweep)
        if (!st.begin()) return fail()
        const t0 = performance.now()
        const wait = () => {
          if (off || st.disposed) return
          if (!st.poll() && performance.now() - t0 < 8000) {
            window.setTimeout(wait, 50)
            return
          }
          idle(() => {
            if (off || st.disposed) return
            if (!st.finish()) return fail()
            performance.measure('d:stage linked', { start: t0 })
            const ti = startingTier(st.gl!)
            st.texH = ti.tier === 2 ? 1100 : 1000
            st.resize(env.W, Math.max(lvhPx(), env.H), tierDpr(ti.tier))
            st.onLost = () => {
              engine.attachStage(null, 0)
            }
            st.onRestored = () => {
              if (stage) engine.attachStage(stage, ti.tier)
            }
            engine.attachStage(st, ti.tier)
            setTier(ti.tier)
            ;(window as unknown as { __dInfo: unknown }).__dInfo = { tier: ti.tier, renderer: ti.renderer, reason: ti.reason, contexts: () => liveContexts(), resident: () => stage?.resident() }
          }, 300)
        }
        window.setTimeout(wait, 50)
      }, 300)
    })
    return () => {
      off = true
      clearTimeout(audioT)
      stage?.lose()
      stage?.canvas.remove()
      engine.attachStage(null, 0)
    }
  }, [active, plain]) // eslint-disable-line react-hooks/exhaustive-deps

  // The end of the page: at the last scroll position the recap heading is either whole under the bar or scrolled away
  // under it, never a sliver (finish pass: at 360x740 the bottom half of `માંગલિક પ્રસંગો` peeked out under the bar).
  useLayoutEffect(() => {
    if (plain || !active || mountedN < CHAPTERS.length) return
    const foot = document.querySelector<HTMLElement>('.story .footer')
    const recap = document.querySelector<HTMLElement>('.story .recap')
    const head = document.querySelector<HTMLElement>('#recap-h')
    const bar = document.querySelector<HTMLElement>('.topbar')
    if (!foot || !recap || !head || !bar) return
    const fit = () => {
      foot.style.removeProperty('--end-pad')
      foot.style.minHeight = ''
      // compact layout: the recap and the footer fill the screen to the end of the page (the pinned closing used to
      // peek out under a shorter footer); followed with a ResizeObserver, since the recap settles after late fonts
      if (compact) {
        const room = lvhPx() - recap.offsetHeight
        if (room > foot.offsetHeight) foot.style.minHeight = `${Math.ceil(room)}px`
      }
      const excess = recap.offsetHeight + foot.offsetHeight - innerHeight
      if (excess <= 0) return
      const top = head.offsetTop - excess
      const bottom = top + head.offsetHeight
      const barB = bar.offsetHeight + 4
      if (top < barB && bottom > barB) foot.style.setProperty('--end-pad', `${Math.ceil(bottom - barB + 8)}px`)
    }
    fit()
    if (!compact || typeof ResizeObserver === 'undefined') return
    let h = recap.offsetHeight
    const ro = new ResizeObserver(() => {
      if (recap.offsetHeight === h) return
      h = recap.offsetHeight
      fit()
    })
    ro.observe(recap)
    return () => ro.disconnect()
  }, [plain, active, mountedN, env.W, env.H, env.lang, env.fonts, compact])

  // QA contract: jump to progress p of the whole document, instantly. Extras: every rest and print midpoint as a
  // document progress (__qaRests), and a jump to a chapter's rest by id (__qaJump).
  useEffect(() => {
    if (!active || plain) return
    const w = window as unknown as { __qaRests: unknown; __qaJump: (id: ChId) => void }
    const max = () => document.documentElement.scrollHeight - innerHeight
    const toP = (pos: number) => engine.scrollOf(pos) / max()
    w.__qaRests = CHAPTERS.flatMap((c) => [
      { id: c.id, at: 'rest', p: toP(c.rest) },
      ...(c.inLen ? [0.3, 0.5, 0.7].map((k) => ({ id: c.id, at: `in ${k}`, p: toP(c.start + k * c.inLen) })) : []),
    ])
    w.__qaJump = (id: ChId) => engine.jumpTo(byId(id).rest)
  }, [active, plain, env.W, env.H])

  useEffect(() => {
    if (!active) return
    registerQa(async (p) => {
      document.documentElement.classList.add('qa')
      const max = document.documentElement.scrollHeight - innerHeight
      const y = p * max
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
      // no scrub smoothing for a QA jump: the story position follows the scroll at once
      if (!plain) engine.syncNow()
      await nextFrame()
      await nextFrame()
    })
  }, [active, plain])

  // ---- stage 3: the scene controller (rest / swipe / story, and free for the arrow and the hint) -------------------------
  const envRef = useRef(env)
  envRef.current = env
  const buildScenes = useCallback((): Scene[] => {
    const e = envRef.current
    const pinYs = compact ? engine.sceneYs() : PINNED.map((s) => Math.round(engine.scrollOf(s.pos)))
    const out: Scene[] = PINNED.map((s, k) => ({
      id: s.id,
      chapter: s.chapter,
      label: sceneLabel(s.id, e),
      y: pinYs[k],
      duration: s.duration,
      dwell: dwellFor(s.id, charsOf(s.id)),
    }))
    // after the pinned story: the recap sheet over the closing, and the end only when the recap is taller than a screen
    const recap = document.querySelector<HTMLElement>('.story .recap')
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    const rTop = recap ? Math.round(recap.getBoundingClientRect().top + window.scrollY) : Math.round(engine.storyEndY() + lvhPx())
    const rY = Math.min(rTop, maxY)
    const [fr, fe] = FLOW
    out.push({ id: fr.id, chapter: fr.chapter, label: sceneLabel('recap', e), y: rY, duration: fr.duration, dwell: dwellFor('recap', charsOf('recap')) })
    if (recap && maxY - rY > 4) out.push({ id: fe.id, chapter: fe.chapter, label: sceneLabel('end', e), y: maxY, duration: fe.duration, dwell: 6000 })
    return out
  }, [compact])
  const [ctl, setCtl] = useState<SceneController | null>(null)
  useEffect(() => {
    if (plain || !active) return
    const c = createSceneController({
      mode,
      scenes: buildScenes,
      // no stepping while a sheet, the photo viewer or a menu is open (they also carry data-scenes-pass)
      enabled: () => !document.querySelector('.menu, .sheet, .g-viewer'),
      passSelector: '[data-scenes-pass]',
      // a jump of several scenes (the scene list) plays D's curtain in the target's dye, the jump under full cover
      onJump: (i, doJump) => {
        const s = c.getState().scenes[i]
        void engine.curtainRun(scenePal(s?.id as SceneId), doJump)
      },
    })
    document.documentElement.dataset.dock = mode === 'story' ? 'story' : 'on'
    if (compact) document.documentElement.dataset.compact = ''
    ;(window as unknown as { __dScenes: () => readonly Scene[] }).__dScenes = () => c.getState().scenes
    setCtl(c)
    return () => {
      c.destroy()
      delete document.documentElement.dataset.dock
      delete document.documentElement.dataset.compact
      setCtl(null)
    }
  }, [active, plain, mode, buildScenes, compact])
  const st = useSceneState(ctl)
  // scenes move when chapters mount, the page is resized, or a language or font changes their text. Only a real change
  // refreshes the controller: in rest mode a refresh rebuilds the snap markers, and a late font arriving mid-fling (the
  // hosts' glyphs) once let a flick skip a scene in QA
  const sceneSig = useRef('')
  useEffect(() => {
    if (!ctl) return
    const sig = JSON.stringify(buildScenes().map((s) => [s.id, s.y, s.label, s.dwell]))
    if (sig === sceneSig.current) return
    sceneSig.current = sig
    ctl.refresh()
  }, [ctl, buildScenes, mountedN, env.W, env.H, env.lang, env.fonts])
  // the dock waits for the kept sweep to settle (it used to stamp in while the wave was still crossing the cover)
  const [swept, setSwept] = useState(false)
  useEffect(() => {
    if (!active) {
      setSwept(false)
      return
    }
    let off = false
    void afterSweep(0).then(() => {
      if (!off) setSwept(true)
    })
    return () => {
      off = true
    }
  }, [active])
  const atRest = useAtRest(st)
  const sc = st && atRest >= 0 ? st.scenes[atRest] : null
  const dScene = sc ? [...PINNED, ...FLOW].find((s) => s.id === sc.id) ?? null : null
  const dockShow = !!(ctl && st && dScene && !st.moving && !menu && !palMenu && active && swept)
  // story mode on a narrow phone: the chips' short labels leave the corner to the play / pause and next pair (upright,
  // the pair used to stand on the groom's feet)
  const shortChips = mode === 'story' && env.small

  const shown = CHAPTERS[Math.max(0, ui.shown)] ?? CHAPTERS[0]
  // the bar wears the chapter the print front has reached (it flips mid-print, so its pills never sink into a field
  // of their own colour, such as the Pithi's indigo pills on the Sangeet's indigo)
  const barCh = CHAPTERS[Math.max(0, ui.bar)] ?? shown
  const pal = ui.recap ? PAL.house : PAL[barCh.pal]
  const label = ui.recap ? env.ui.pills.recap : env.ui.pills[barCh.pill]

  const jump = (id: ChId) => {
    setMenu(false)
    haptic(8)
    const c = byId(id)
    void engine.curtainTo(c.rest, c.pal)
    requestAnimationFrame(() => jumpBtn.current?.focus())
  }
  const toTop = () => {
    if (ctl && compact) {
      ctl.go(0)
      return
    }
    void engine.curtainTo(0, 'house')
  }
  const sceneRows: SceneRow[] | undefined =
    ctl && st && compact
      ? st.scenes.map((s, i) => {
          const id = s.id as SceneId
          const c = CHAPTERS.find((x) => x.id === id)
          return {
            key: s.id,
            label: s.label,
            pal: scenePal(id),
            ev: c?.ev,
            current: i === st.index,
            pick: () => {
              setMenu(false)
              haptic(8)
              ctl.go(i)
              requestAnimationFrame(() => jumpBtn.current?.focus())
            },
          }
        })
      : undefined

  const chipClick = (kind: 'map' | 'cal') => (e: React.MouseEvent<HTMLButtonElement>) => {
    const ev = e.currentTarget.dataset.ev as 'pithi' | 'sangeet' | 'satak' | 'lagna' | undefined
    if (!ev) return
    haptic(8)
    if (kind === 'map') openMap(env, ev)
    else addToCalendar(env, ev)
  }

  const list = [
    <Cover key="cover" env={env} active={active} />,
    <Mangal key="mangal" env={env} />,
    <Intro key="groom" env={env} who="groom" />,
    <Intro key="bride" env={env} who="bride" />,
    <Countdown key="countdown" env={env} />,
    <Ceremony key="pithi" env={env} id="pithi" tier={tier} />,
    <Ceremony key="sangeet" env={env} id="sangeet" tier={tier} />,
    <Ceremony key="satak" env={env} id="satak" tier={tier} />,
    <Ceremony key="lagna" env={env} id="lagna" tier={tier} />,
    <Gallery key="gallery" env={env} />,
    <Hosts key="hosts" env={env} />,
    <Closing key="closing" env={env} toast={showToast} />,
  ]
  const chapters = <>{list.slice(0, mountedN)}</>
  const grain = <div className="grain" aria-hidden="true" style={{ ['--grain' as string]: `url(${asset('d-graphic/grain.png')})` }} />

  if (plain) {
    return (
      <div className="plain" aria-hidden={!active} inert={!active}>
        <TopBar
          lang={env.lang}
          setLang={setLang}
          muted={env.muted}
          setMuted={setMuted}
          pal={PAL.house}
          extra={<PaletteButton lang={env.lang} open={palMenu} onOpen={() => setPalMenu(true)} btnRef={palBtn} />}
        />
        {palMenu ? <PaletteMenu lang={env.lang} onClose={() => { setPalMenu(false); palBtn.current?.focus() }} /> : null}
        <main>
          {chapters}
          {mountedN >= CHAPTERS.length ? <Recap env={env} /> : null}
        </main>
        <Footer env={env} onTop={() => window.scrollTo({ top: 0, behavior: 'auto' })} onReplay={onReplay} />
        {toast ? <Toast text={toast} /> : null}
        {grain}
      </div>
    )
  }

  return (
    <div className="story" aria-hidden={!active} inert={!active}>
      <a className="chip skip" href="?plain=1" style={{ ['--chip-bg' as string]: 'var(--chokha)', ['--chip-ink' as string]: 'var(--mor)', ['--chip-print' as string]: 'var(--haldi)', textDecoration: 'none' }}>
        {env.ui.skip}
      </a>
      {active && st && mode === 'story' ? (
        <StoryBars st={st} ink={pal.poster} />
      ) : active ? (
        <ToranRail W={env.W} passed={ui.recap ? CHAPTERS.length : ui.passed} current={ctl && !ui.recap ? ui.shown : -1} />
      ) : null}
      <TopBar
        lang={env.lang}
        setLang={setLang}
        muted={env.muted}
        setMuted={setMuted}
        pal={pal}
        label={label}
        onJump={() => setMenu(true)}
        menuOpen={menu}
        jumpRef={jumpBtn}
        solid={ui.flow}
        extra={env.small ? null : <PaletteButton lang={env.lang} open={palMenu} onOpen={() => { haptic(8); setPalMenu(true) }} btnRef={palBtn} />}
      />
      <main>
        {/* once the recap sheet covers the closing, the pinned pages leave the tab order (stage 2 QA: Tab landed on the
            closing's RSVP and share buttons under the sheet, with no visible focus) */}
        <div
          ref={pin}
          className="pin"
          inert={ui.recap}
          // compact layout: one screen per scene, plus the stage's own screen and the recap's; 12 px more keep the recap's
          // zig-zag edge (11 px tall) below the closing's last pixel row at the closing's rest
          style={compact ? { height: `calc(${(PINNED.length - 1) * SPACING[mode]} * 100svh + 200lvh + 12px)` } : undefined}
        >
          {compact
            ? null
            : CHAPTERS.map((c) => <span key={c.id} className="snap-mark" aria-hidden="true" style={{ top: `${c.rest}svh` }} />)}
          <div className="stage">
            <div ref={field} className="field" />
            {chapters}
            <div ref={bandTop} className="band-top" aria-hidden="true" />
            <div ref={bandBottom} className="band-bottom" aria-hidden="true" />
            <div ref={canvasHost} style={{ display: 'contents' }} />
            <div ref={slab} className="slab" aria-hidden="true" />
            <div ref={chipsRow} className="chips-row">
              <button ref={chipMap} type="button" className="chip" data-kind="map" onClick={chipClick('map')}>
                {shortChips ? SCENE_UI[env.lang].mapShort : env.ui.openMap}
              </button>
              <button ref={chipCal} type="button" className="chip" data-kind="cal" onClick={chipClick('cal')}>
                {shortChips ? SCENE_UI[env.lang].calShort : env.ui.calendar}
              </button>
            </div>
          </div>
        </div>
        {mountedN >= CHAPTERS.length ? <Recap env={env} /> : null}
      </main>
      <Footer env={env} onTop={toTop} onReplay={onReplay} />
      {menu ? (
        <JumpMenu
          env={env}
          current={shown.id}
          onPick={jump}
          onClose={() => { setMenu(false); jumpBtn.current?.focus() }}
          scenes={sceneRows}
          title={sceneRows ? SCENE_UI[env.lang].scenes : undefined}
          colours={
            env.small
              ? {
                  label: SCENE_UI[env.lang].colours,
                  name: PALETTES.find((x) => x.id === paletteId())?.name[env.lang] ?? '',
                  swatches: swatches(paletteId()).filter((_, i) => i === 0 || i === 1 || i === 2 || i === 5),
                  open: () => {
                    setMenu(false)
                    setPalMenu(true)
                  },
                }
              : undefined
          }
        />
      ) : null}
      {palMenu ? <PaletteMenu lang={env.lang} onClose={() => { setPalMenu(false); (env.small ? jumpBtn : palBtn).current?.focus() }} /> : null}
      {ctl && st && dScene ? (
        <Dock
          ctl={ctl}
          st={st}
          lang={env.lang}
          pal={pal}
          place={dockPlace(dScene, env, mode === 'story')}
          show={dockShow}
          upright={mode === 'story' && dScene.id === 'cover'}
        />
      ) : null}
      {toast ? <Toast text={toast} /> : null}
      {PERF && active ? <PerfHud /> : null}
      {active ? grain : null}
    </div>
  )
}

/** The page colours a scene wears (the curtain and the scene list's key). */
function scenePal(id: SceneId | undefined): PalKey {
  if (!id || id === 'title' || id === 'recap' || id === 'end') return 'house'
  return CHAPTERS.find((c) => c.id === id)?.pal ?? 'house'
}

/** A scene's name in the current language (the scene list and screen readers). */
function sceneLabel(id: SceneId, env: Env): string {
  const { ui, t, lang } = env
  switch (id) {
    case 'title':
      return ui.pills.intro
    case 'groom':
      return t.groom
    case 'bride':
      return t.bride
    case 'pithi':
    case 'sangeet':
    case 'satak':
    case 'lagna':
      return POSTER[id as EvId][lang].poster
    case 'recap':
    case 'end':
      return ui.pills.recap
    default:
      return ui.pills[CHAPTERS.find((c) => c.id === id)?.pill ?? 'cover']
  }
}

/** Visible characters of a scene's page (for the story dwell). */
function charsOf(id: SceneId): number {
  const root = id === 'recap' || id === 'end' ? document.querySelector('.story .recap') : id === 'title' ? null : engine.ctl[id as ChId]?.root
  return (root?.textContent ?? '').replace(/\s+/g, ' ').trim().length
}

/** Where the dock sits on a scene: bottom-right unless something is there (stage 3). */
function dockPlace(s: DScene, env: Env, twin: boolean): React.CSSProperties {
  const w = twin ? 96 : 44
  const gH = engine.ctl.groom?.bandH ?? 96
  const bH = engine.ctl.bride?.bandH ?? 120
  switch (s.id) {
    case 'title':
      // inside the closed letterbox band, which is empty under the title card
      return { right: 16, bottom: Math.max(8, (gH - 44) / 2) }
    case 'groom':
      // above the credits band, under his column
      return { right: 16, bottom: gH + 14 }
    case 'bride':
      // above the credits band, under her column (she stands on the right)
      return { left: 16, bottom: bH + 14 }
    case 'gallery': {
      // between the giant counter and the photo buttons
      const r = document.querySelector('.g-rail .round')?.getBoundingClientRect()
      const bottom = r ? Math.max(8, env.H - r.bottom) : 18
      return { left: '50%', marginLeft: -w / 2, bottom }
    }
    default:
      return { right: 16, bottom: 14 }
  }
}
