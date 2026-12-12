// The story: one fixed stage (field, light, canvas, edge accents) under a tall scroll track of chapter sections.
// The canvas takes over from the cover's <img> invisibly, once the kept sweep's own contexts are gone.
import { startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { COUPLE } from '../../_shared/kit'
import { clock } from '../clock'
import { prog } from '../ease'
import { DomStage } from '../stage/Fallback'
import { Stage, startTier } from '../stage/Stage'
import { afterSweep, releaseSweepContexts } from '../stage/contexts'
import { CEREMONIES, CHAPTERS, IDX } from '../story'
import { Ceremony } from './Ceremony'
import { Cover, Families, Mangal, ShubhDin } from './Card'
import { Closing } from './Closing'
import { qs } from './hooks'
import { Intro } from './Intro'
import { Gallery } from './Gallery'
import { Hosts, Recap } from './Paper'

export const stageRef: { gl: Stage | null } = { gl: null }

/** Chapters mounted at the reveal: the cover and the Mangalacharan, which is all the kept sweep photographs and all
 *  the first scroll reaches. The rest mount one per idle task once the sweep is over (real-phone QA, 12 Dec: the
 *  whole story mounting inside the sweep's reveal made it a 413 ms task on the vivo). */
const FIRST = 2
const mountRef: { all: (() => void) | null; done: boolean } = { all: null, done: false }
/** Mounts every chapter now (a jump, the QA hooks): synchronous, so the clock can measure right after. */
export function mountAllChapters() {
  if (!mountRef.done) mountRef.all?.()
}
const idle = (cb: () => void) =>
  typeof requestIdleCallback === 'function' ? requestIdleCallback(cb, { timeout: 250 }) : (setTimeout(cb, 40) as unknown as number)
const unIdle = (id: number) => (typeof cancelIdleCallback === 'function' ? cancelIdleCallback(id) : clearTimeout(id))

export function Story({
  lang,
  vw,
  svh,
  fontsIn,
  guest,
  onTop,
  onReplay,
  onJump,
}: {
  lang: LangCode
  vw: number
  svh: number
  fontsIn: number
  guest: string | null
  onTop: () => void
  onReplay: () => void
  onJump: (id: 'pithi' | 'sangeet' | 'satak' | 'lagna') => void
}) {
  const field = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const imgA = useRef<HTMLImageElement>(null)
  const imgB = useRef<HTMLImageElement>(null)
  const incoming = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const c = COPY[lang]
  const [mounted, setMounted] = useState(FIRST)
  const [swept, setSwept] = useState(false)
  mountRef.done = mounted >= CHAPTERS.length
  useLayoutEffect(() => {
    mountRef.all = () => flushSync(() => setMounted(CHAPTERS.length))
    return () => {
      mountRef.all = null
      mountRef.done = false
    }
  }, [])
  useEffect(() => {
    let live = true
    afterSweep(0).then(() => live && setSwept(true))
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    if (!swept || mounted >= CHAPTERS.length) return
    // a transition: React renders the chapter in 5 ms slices, so only its commit is one task
    const id = idle(() => startTransition(() => setMounted((m) => Math.min(CHAPTERS.length, m + 1))))
    return () => unIdle(id)
  }, [swept, mounted])

  useLayoutEffect(() => {
    clock.field(field.current)
    const dom = new DomStage(box.current!, imgA.current!, imgB.current!, incoming.current!)
    clock.stage = dom
    clock.start()
    return () => {
      clock.stop()
      clock.stage = null
      stageRef.gl?.dispose()
      stageRef.gl = null
    }
  }, [])

  // The canvas: never during the sweep (the kept gather and wave make their own contexts). Created in an idle
  // callback after whichever comes first: 3 s after the reveal, or the first scroll or pointerdown.
  useEffect(() => {
    if (qs.get('nogl') === '1') return
    let done = false
    let timer = 0
    const create = () => {
      if (done) return
      done = true
      clearTimeout(timer)
      const go = async () => {
        // never while the kept sweep is on screen: wait for it, then hand its contexts back first
        await afterSweep()
        releaseSweepContexts()
        if (!canvas.current || !box.current) return
        let st: Stage
        try {
          st = new Stage(canvas.current, startTier())
        } catch {
          return
        }
        stageRef.gl = st
        st.setTargetHeight(clock.L.svh)
        st.onFail = () => {
          // second context loss: back to the two-image fallback
          if (box.current) box.current.style.visibility = ''
          if (canvas.current) canvas.current.style.visibility = 'hidden'
          clock.stage = new DomStage(box.current!, imgA.current!, imgB.current!, incoming.current!)
          stageRef.gl = null
          clock.invalidate()
        }
        st.whenReady(['lagna']).then(() => {
          if (stageRef.gl !== st) return
          // Hand-off: the <img> is hidden in the same frame the canvas first draws the couple.
          st.onDraw = () => {
            st.onDraw = null
            if (box.current) box.current.style.visibility = 'hidden'
            if (incoming.current) incoming.current.style.visibility = 'hidden'
          }
          clock.stage = st
          clock.invalidate()
          clock.frameNow()
        })
      }
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => void go(), { timeout: 600 })
      else setTimeout(() => void go(), 30)
    }
    timer = window.setTimeout(create, 3000)
    addEventListener('scroll', create, { once: true, passive: true })
    addEventListener('pointerdown', create, { once: true, passive: true })
    return () => {
      clearTimeout(timer)
      removeEventListener('scroll', create)
      removeEventListener('pointerdown', create)
    }
  }, [])

  // The diya: light only, at the joined hands, in the card chapters (the lamp lit where everything starts).
  useEffect(
    () =>
      clock.onScene((s) => {
        const g = glow.current
        if (!g) return
        let k = 0
        if (s.i === IDX.cover) k = 0.22 + 0.23 * prog(s.l, 10, 60)
        else if (s.i === IDX.mangal) k = 0.45 + 0.1 * prog(s.l, 0, 30)
        else if (s.i === IDX.families) k = 0.3 * prog(s.l, 0, 20)
        else if (s.i === IDX.shubhdin) k = 0.3
        else if (s.i === IDX.pithi) k = 0.3 * (1 - prog(s.l, 0, 10))
        const tf = `translate3d(${s.hands.x.toFixed(1)}px, ${s.hands.y.toFixed(1)}px, 0)`
        if (g.dataset.tf !== tf) {
          g.dataset.tf = tf
          g.style.transform = tf
        }
        const op = k.toFixed(3)
        if (g.dataset.op !== op) {
          g.dataset.op = op
          g.style.opacity = op
          g.style.visibility = k <= 0 ? 'hidden' : ''
        }
      }),
    [],
  )

  useLayoutEffect(() => {
    clock.invalidate()
  }, [lang, fontsIn, vw, svh])

  // The entrance, once, under the kept wave (12 Dec): this mounts inside the sweep's change, so the wave uncovers a
  // finished cover (names, blessing, date, dabs) while the camera eases back from the press's lean and each name's
  // kesar plate settles into register as the wave crosses it (MOTION.md). CSS animations only; any scroll ends it.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.entrance = 'on'
    const end = () => {
      clearTimeout(t)
      removeEventListener('scroll', end)
      delete root.dataset.entrance
    }
    const t = window.setTimeout(end, 3000)
    addEventListener('scroll', end, { passive: true })
    return end
  }, [])

  return (
    <main className="story" id="main">
      <div ref={field} className="layer z-field field" aria-hidden="true" />
      <div className="layer z-light" aria-hidden="true">
        <div ref={incoming} className="light incoming" />
        <div ref={glow} className="glow" style={{ opacity: 0.22 }} />
      </div>
      <div className="layer z-light grain" aria-hidden="true" />
      <div className="bar-veil" aria-hidden="true" />
      <div className="layer z-stage" aria-hidden="true">
        <canvas ref={canvas} className="stage-canvas" style={{ width: '100%', height: '100%' }} />
        <div ref={box} className="couple-dom">
          <img ref={imgA} src={COUPLE.hero} alt="" data-look="lagna" decoding="async" />
          <img ref={imgB} alt="" style={{ visibility: 'hidden' }} decoding="async" />
        </div>
      </div>
      <Cover lang={lang} vw={vw} svh={svh} fontsIn={fontsIn} guest={guest} />
      <Mangal lang={lang} />
      {mounted > IDX.groom && <Intro who="groom" lang={lang} vw={vw} svh={svh} fontsIn={fontsIn} />}
      {mounted > IDX.bride && <Intro who="bride" lang={lang} vw={vw} svh={svh} fontsIn={fontsIn} />}
      {mounted > IDX.families && <Families lang={lang} vw={vw} fontsIn={fontsIn} />}
      {mounted > IDX.shubhdin && <ShubhDin lang={lang} vw={vw} fontsIn={fontsIn} />}
      {CEREMONIES.map((id) => {
        if (mounted <= IDX[id]) return null
        const ev = c.events.find((e) => e.id === id)!
        return <Ceremony key={id} id={id} lang={lang} vw={vw} svh={svh} fontsIn={fontsIn} ev={ev} />
      })}
      {mounted > IDX.hosts && <Hosts lang={lang} />}
      {mounted > IDX.gallery && <Gallery lang={lang} vw={vw} svh={svh} />}
      {mounted > IDX.closing && <Closing lang={lang} vw={vw} svh={svh} fontsIn={fontsIn} />}
      {mounted > IDX.recap && <Recap lang={lang} onTop={onTop} onReplay={onReplay} onJump={onJump} />}
    </main>
  )
}
