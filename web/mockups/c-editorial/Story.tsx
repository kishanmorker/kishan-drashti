// The story after the reveal: one pinned stage (CSS sticky, 100lvh, laid out in svh) over a 1640 svh spacer with
// snap markers at each rest, then the back matter in normal flow. Every chapter's text is in the DOM in story order;
// the engine (engine/engine.ts) renders a pure function of the scroll position on demand.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COPY } from '@/data/invitationData'
import { registerQa } from '../_shared/kit'
import { blockAtRest, CHAPTERS, paperAt, restAt, restOfBlock, RESTS, STORY, TURNS, type ChapterId } from './chapters'
import { UI, type Lang } from './data/copy'
import { createClock, type Clock } from './engine/clock'
import { Engine, type Measured } from './engine/engine'
import type { Fit } from './engine/fit'
import { ensureFonts, fitRule, fitTitles, fontsReady, measure } from './engine/pass'
import { computeLayout, layoutVars, readViewport, type Layout } from './engine/poses'
import { pageSweep } from './engine/sweep'
import { createGovernor, type Tier } from './engine/tier'
import { Footer, Recap, Rsvp } from './back/Back'
import { Ceremony } from './spreads/Ceremony'
import { Closing } from './spreads/Closing'
import { Countdown } from './spreads/Countdown'
import { Cover } from './spreads/Cover'
import { Family } from './spreads/Families'
import { Gallery } from './spreads/Gallery'
import { HostsA, HostsB } from './spreads/Hosts'
import { Mangala } from './spreads/Mangala'
import { CoverSheet, TitleCard, tightenCovers } from './spreads/Intro'
import { Couple } from './stage/Couple'
import { Lines } from './stage/Lines'
import { Paper } from './stage/Paper'
import { makeGrain } from './stage/grain'
import { Bar, Toast } from './ui/Controls'
import { EngineCtx, tapBuzz } from './ui/parts'
import { Picker } from './ui/Picker'
import { PerfHud, sampleFrame } from './ui/PerfHud'

export interface StoryProps {
  lang: Lang
  setLang: (l: Lang) => void
  sound: boolean
  setSound: (v: boolean) => void
  onReplay: () => void
  tier: Tier
  inkIn: boolean
}

export function Story({ lang, setLang, sound, setSound, onReplay, tier: tier0, inkIn }: StoryProps) {
  const engine = useMemo(() => new Engine(), [])
  const [vp, setVp] = useState(readViewport)
  const [layout, setLayout] = useState<Layout>(() => computeLayout(vp))
  const [fits, setFits] = useState<Map<string, Fit>>(() => new Map())
  const [M, setM] = useState<Measured | null>(null)
  // Fonts already resolved by the welcome: the whole layout pass then runs inside the reveal's own commit, so the
  // sweep uncovers the final page (fitted titles, every block masked) and never a frame of unset text.
  const [fontVer, setFontVer] = useState(() => (fontsReady(lang) ? 1 : 0))
  const passLang = useRef<Lang | null>(null)
  const [chapter, setChapter] = useState<ChapterId>('cover')
  const [galleryOn, setGalleryOn] = useState(false)
  const [countOn, setCountOn] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [tier, setTier] = useState<Tier>(tier0)
  const [mosCol, setMosCol] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const sweepEl = useRef<HTMLDivElement>(null)
  const chipRef = useRef<HTMLButtonElement>(null)
  const clock = useRef<Clock | null>(null)
  const sheetTop = useRef<HTMLDivElement>(null)
  const c = COPY[lang]

  engine.hooks = { chapter: setChapter, gallery: () => setGalleryOn(true), countdown: setCountOn }

  // Fonts first (Devanagari on the first switch to हि), then the layout pass. If the faces arrive after the 2.5 s
  // cap, the pass runs again when they do, so no title stays fitted to a fallback face.
  useEffect(() => {
    let alive = true
    ensureFonts(lang).then(() => alive && passLang.current !== lang && setFontVer((v) => v + 1))
    const late = () => alive && passLang.current !== lang && fontsReady(lang) && setFontVer((v) => v + 1)
    document.fonts.addEventListener?.('loadingdone', late)
    return () => {
      alive = false
      document.fonts.removeEventListener?.('loadingdone', late)
    }
  }, [lang])

  useLayoutEffect(() => {
    const st = stage.current
    // Prepared hidden behind the welcome, fontVer may date from before the faces arrived: ask again at the reveal,
    // so the pass runs inside the reveal's own commit and the sweep's picture is the fitted page.
    if ((!fontVer && !fontsReady(lang)) || !st) return
    passLang.current = fontsReady(lang) ? lang : null
    const L = fitRule(st, vp)
    setFits(fitTitles(st, L, lang))
    setLayout(L)
  }, [fontVer, lang, vp])

  const measured = useRef(false)
  useLayoutEffect(() => {
    const st = stage.current
    if (!st || !fits.size) return
    const run = () => {
      // With the titles fitted: if the hosts band overflows, the maternal family moves into the column.
      st.dataset.moscol = '0'
      const band = st.querySelector<HTMLElement>('[data-hosts-band]')
      const over = !!band && band.scrollHeight > band.clientHeight + 1
      st.dataset.moscol = over ? '1' : '0'
      setMosCol(over)
      tightenCovers(st)
      setM(measure(st, layout))
    }
    if (measured.current) return run()
    // The first pass runs inside the reveal (the kept sweep's commit), which only has to show the cover: the
    // measures the engine needs from the Mangalacharan on (blocks, covers, the dot, the bar's flip points) are taken
    // in a task of their own as the kept sweep lets go (html[data-sweep] removed), before the cover's entrance starts
    // and while the page is still locked; never mid-wave. Phone QA: the reveal was one long task. The engine sets
    // the cover without them.
    measured.current = true
    const root = document.documentElement
    let done = false
    const once = () => {
      if (done) return
      done = true
      mo.disconnect()
      clearTimeout(cap)
      run()
    }
    const mo = new MutationObserver(() => !root.hasAttribute('data-sweep') && once())
    mo.observe(root, { attributes: true, attributeFilter: ['data-sweep'] })
    // No sweep (a browser without View Transitions): shortly after; and in any case before the page unlocks (1.3 s).
    const cap = window.setTimeout(once, root.hasAttribute('data-sweep') ? 1150 : 120)
    return () => {
      done = true
      mo.disconnect()
      clearTimeout(cap)
    }
  }, [layout, fits, lang])

  // Keep the engine in step with React after every render (cheap: it writes only what changed).
  // Geometry changed (layout, fits, measures, tier or language): forget the cached writes and set every style again.
  // Other renders (the chapter label, the picker, the toast) only pass the sound setting along.
  const geo = useRef<unknown[]>([])
  useLayoutEffect(() => {
    engine.sound = sound
    const next = [layout, fits, M, tier, lang]
    if (next.every((v, i) => v === geo.current[i])) return
    geo.current = next
    engine.L = layout
    engine.fits = fits
    engine.M = M
    engine.tier = tier
    engine.invalidate()
    engine.render(clock.current ? clock.current.pos : Math.max(0, Math.min(STORY, scrollY / layout.svh)))
  })

  // One clock, idle at rest.
  useEffect(() => {
    const read = () => (engine.L ? Math.max(0, Math.min(STORY, scrollY / engine.L.svh)) : 0)
    const gov = createGovernor(
      () => engine.tier,
      (t) => setTier(t),
    )
    clock.current = createClock(
      read,
      (pos, moving) => {
        engine.render(pos, moving)
        if (!moving) gov.rest(performance.now())
      },
      (dt) => {
        gov.frame(dt, engine.busy)
        sampleFrame(dt)
      },
    )
    return () => clock.current?.destroy()
  }, [engine])

  // The viewport (debounced; the Android URL bar does not change svh or lvh, so it does not re-lay the page).
  useEffect(() => {
    let t = 0
    const on = () => {
      clearTimeout(t)
      t = window.setTimeout(() => {
        const v = readViewport()
        setVp((p) => (Math.abs(p.vw - v.vw) < 1 && Math.abs(p.hs - v.hs) < 1 && Math.abs(p.hl - v.hl) < 1 ? p : v))
      }, 180)
    }
    addEventListener('resize', on)
    // The story is prepared hidden behind the welcome (App, Activity): check once that the screen it was laid out
    // for is still the screen it is shown on (no re-layout when it is, the usual case).
    on()
    return () => removeEventListener('resize', on)
  }, [])

  // Over the back matter the bar becomes a solid band of paper (on the stage only paper is ever under it). Checked on
  // scroll (one rAF per scroll burst, nothing at rest): an IntersectionObserver missed instant jumps (the picker's
  // jump to the programme, back to top), which skip over the sheet's edge without ever intersecting it.
  useEffect(() => {
    const el = sheetTop.current
    const bar = document.querySelector<HTMLElement>('.bar')
    if (!el || !bar) return
    let raf = 0
    const check = () => {
      raf = 0
      const v = el.getBoundingClientRect().top < 60 ? '1' : '0'
      if (bar.dataset.band !== v) bar.dataset.band = v
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    addEventListener('scroll', on, { passive: true })
    check()
    return () => {
      removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [])

  // The porcelain grain under the ink, made once when the idle time allows.
  useEffect(makeGrain, [])

  // Proximity snap at the rests on touch (CSS: html.snap under pointer: coarse).
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('snap')
    return () => root.classList.remove('snap')
  }, [])

  // QA contract (tools/mockups/shoot.py) and a beat jumper for turn stills.
  useEffect(() => {
    const jumpTo = async (y: number) => {
      document.documentElement.classList.remove('snap')
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
      clock.current?.jump()
      const imgs = engine.visibleLooks(clock.current?.pos ?? 0)
      await Promise.all(imgs.map((i) => (i.complete ? i.decode?.().catch(() => undefined) : new Promise((r) => (i.onload = i.onerror = r)))))
      clock.current?.jump()
      await new Promise((r) => requestAnimationFrame(() => r(null)))
    }
    registerQa((p) => jumpTo(p * (document.documentElement.scrollHeight - innerHeight)))
    const w = window as unknown as { __qaBeat: (id: string, f: number) => Promise<void>; __qaPos: (pos: number) => Promise<void> }
    w.__qaBeat = (id, f) => {
      const ch = CHAPTERS.find((x) => x.id === id)
      const tm = id.match(/^turn(\d)$/)
      // A chapter id with a fraction is a point in that chapter; without one it is the chapter's rest.
      const pos = tm ? TURNS[Number(tm[1]) - 1].a + f * (TURNS[Number(tm[1]) - 1].b - TURNS[Number(tm[1]) - 1].a) : ch && f !== undefined ? ch.start + f * ch.len : restAt(id)
      return jumpTo(pos * (engine.L?.svh ?? innerHeight / 100))
    }
    w.__qaPos = (pos) => jumpTo(pos * (engine.L?.svh ?? innerHeight / 100))
  }, [engine])

  // Keyboard focus is always on screen: a focused block scrolls its rest into place.
  const onFocus = useCallback(
    (e: React.FocusEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-b]')
      if (!b || !engine.L) return
      const id = b.dataset.b!
      const pos = clock.current?.pos ?? 0
      if (blockAtRest(id, pos)) return
      window.scrollTo({ top: restOfBlock(id) * engine.L.svh, behavior: 'instant' as ScrollBehavior })
      clock.current?.jump()
    },
    [engine],
  )

  const goTo = useCallback(
    (target: string) => {
      const L = engine.L
      if (!L) return
      let y = 0
      let paper = paperAt(0)
      let focus = 'h-cover'
      if (target === 'recap') {
        const el = document.getElementById('h-recap')
        y = el ? el.getBoundingClientRect().top + scrollY - 72 : STORY * L.svh
        paper = 'porcelain'
        focus = 'h-recap'
      } else {
        const r = RESTS.find((x) => x.qa === target)
        const at = r?.at ?? 0
        y = at * L.svh
        paper = paperAt(at)
        focus = `h-${target}`
      }
      pageSweep(
        sweepEl.current,
        paper,
        () => {
          window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
          clock.current?.jump()
        },
        () => document.getElementById(focus)?.focus({ preventScroll: true }),
      )
    },
    [engine],
  )

  const share = useCallback(async () => {
    tapBuzz()
    const url = location.href.split('#')[0]
    const say = (t: string) => {
      setToast(t)
      setTimeout(() => setToast(''), 2560)
    }
    // The share sheet first; a guest who closes it gets nothing (AbortError). Anywhere the sheet cannot open, the
    // link is copied instead, and the toast says so.
    if (navigator.share) {
      try {
        await navigator.share({ title: c.shareTitle, text: c.shareText, url })
        say(UI.shared[lang])
        return
      } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      /* the toast still confirms the intent */
    }
    say(c.sharedToast)
  }, [c, lang])

  const ev = (id: string) => c.events.find((e) => e.id === id)!
  return (
    <EngineCtx.Provider value={engine}>
      <Bar
        lang={lang}
        setLang={setLang}
        sound={sound}
        setSound={setSound}
        chapter={chapter}
        open={pickerOpen}
        onPicker={() => setPickerOpen(true)}
        chipRef={chipRef}
      />
      <main>
        <div className="story" style={{ height: `calc(${STORY}svh + 200lvh)` }}>
          <div
            ref={stage}
            className={`stage ${layout.narrow ? 'narrow' : ''}`}
            style={layoutVars(layout)}
            data-pillsrow={layout.pillsRow ? '1' : '0'}
            data-moscol={mosCol ? '1' : '0'}
            onFocus={onFocus}
          >
            <Paper L={layout} dots={tier < 2} />
            <div className="frame">
              <Cover lang={lang} fit={fits.get('cover.names')} inkIn={inkIn} />
              <Mangala lang={lang} />
              <TitleCard lang={lang} fit={fits.get('intro.title')} />
              {/* The covers sit in story order (reading and tab order), above everything in the frame. */}
              <CoverSheet who="groom" lang={lang} fit={fits.get('groom.name')} L={layout} />
              <CoverSheet who="bride" lang={lang} fit={fits.get('bride.name')} L={layout} />
              <Family lang={lang} side="A" fit={fits.get('famA.title')} />
              <Family lang={lang} side="B" fit={fits.get('famB.title')} />
              <Countdown lang={lang} active={countOn} fit={fits.get('count.title')} />
              {(['pithi', 'sangeet', 'satak', 'lagna'] as const).map((id) => (
                <Ceremony key={id} lang={lang} ev={ev(id)} fit={fits.get(`${id}.title`)} />
              ))}
              <HostsA lang={lang} fit={fits.get('hostsA.title')} />
              <HostsB lang={lang} />
              <Gallery lang={lang} L={layout} on={galleryOn} />
              <Closing lang={lang} fit={fits.get('close.title')} />
              <Couple lang={lang} />
            </div>
            <Lines />
          </div>
          {RESTS.map((r) => (
            <div key={r.qa} className="snapm" data-qa={r.qa} aria-hidden="true" style={{ top: `${r.at}svh` }} />
          ))}
        </div>
        {/* The back matter is a sheet of paper that rises over the pinned closing poster on a kanku line, so the
            poster's crop edge never scrolls into the page (QA: the couple showed a hard cut at the thighs). It holds
            the programme, then the back cover (monogram, RSVP, share), which with the footer fills the last screen. */}
        <div className="backsheet">
          <div ref={sheetTop} className="sheet-top" aria-hidden="true" />
          <div className={`back ${layout.narrow ? 'narrow' : ''}`} style={{ ['--m' as string]: `${layout.m}px` }}>
            <Recap lang={lang} onGo={goTo} />
            <Rsvp lang={lang} onShare={share} />
          </div>
        </div>
      </main>
      <Footer lang={lang} onTop={() => goTo('cover')} onReplay={onReplay} />
      <Picker lang={lang} open={pickerOpen} chapter={chapter} onClose={() => setPickerOpen(false)} onPick={goTo} chipRef={chipRef} />
      <Toast text={toast} />
      <div className="sweep" ref={sweepEl} aria-hidden="true" data-paper="porcelain" />
      <PerfHud tier={tier} />
    </EngineCtx.Provider>
  )
}
