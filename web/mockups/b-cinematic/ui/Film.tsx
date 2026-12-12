// The film: one fixed WebGL stage drawn on demand by one clock (clock.ts), HTML text in fixed frames above it, native
// document scroll through a track of sections whose heights come from the beat table, and normal-flow sections
// (gallery, recap, credits, end) over the dark stage. DOM order is reading order; hidden frames stay readable.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { INTRO } from '../../_shared/intro'
import { asset } from '../../_shared/kit'
import { ownerSlots } from '../assets'
import { BEATS, type BeatId } from '../beats'
import { FilmEngine } from '../clock'
import { UI } from '../copy'
import { TopBand, Toast, type PickId } from './Chrome'
import { Gallery } from './Gallery'
import { CardColumnA, CardColumnB, CeremonyBilling, Chaubundi, ClosingBilling, Credits, DateBilling, FinalCard, Ln, PostCredits, Programme, Recap, ShlokaPadas, Traits } from './parts'

const H = (id: BeatId) => {
  const b = BEATS.find((x) => x.id === id)!
  return { height: `${b.len + b.tail}svh` }
}
const Snap = ({ at }: { at: number }) => <span className="snapm" style={{ top: `calc(${at}svh + var(--band))` }} aria-hidden="true" />

export function Film({
  lang,
  onLang,
  sound,
  onSound,
  poster,
  reduced,
  engineRef,
  onReplay,
  onStills,
}: {
  lang: LangCode
  onLang: (l: LangCode) => void
  sound: boolean
  onSound: (on: boolean) => void
  poster: HTMLCanvasElement | null
  reduced: boolean
  engineRef: MutableRefObject<FilmEngine | null>
  onReplay: () => void
  onStills: (why: string) => void
}) {
  const c = COPY[lang]
  const ui = UI[lang]
  const intro = INTRO[lang]
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const posterCv = useRef<HTMLCanvasElement>(null)
  const soundRef = useRef(sound)
  soundRef.current = sound
  const stillsRef = useRef(onStills)
  stillsRef.current = onStills
  const [ganesh, setGanesh] = useState(false)

  // the first film frame: the pre-painted poster, drawn synchronously at mount (inside the reveal)
  useLayoutEffect(() => {
    const p = posterCv.current
    if (!p || !poster) return
    p.width = poster.width
    p.height = poster.height
    p.getContext('2d')?.drawImage(poster, 0, 0)
  }, [poster])

  useLayoutEffect(() => {
    const eng = new FilmEngine(root.current!, canvas.current!, lang, {
      sound: () => soundRef.current,
      onStills: (why) => stillsRef.current(why),
      onLost: () => stillsRef.current('context lost'),
    })
    engineRef.current = eng
    if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __film: FilmEngine }).__film = eng
    return () => {
      eng.destroy()
      if (engineRef.current === eng) engineRef.current = null
    }
    // the engine lives as long as the film; language changes go through setLang
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    engineRef.current?.setLang(lang)
  }, [lang, engineRef])

  // the welcome (and the focused button) unmounts with the reveal: start keyboard and screen-reader focus at the title
  useEffect(() => {
    const a = document.activeElement
    if (!a || a === document.body) document.getElementById('h-film')?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    let dead = false
    void ownerSlots().then((s) => !dead && setGanesh(s.has('accent_ganesh.webp')))
    return () => {
      dead = true
    }
  }, [])

  const onPick = useCallback(
    (id: PickId) => {
      const eng = engineRef.current
      if (!eng) return
      eng.jumpTo(eng.restOf(id), document.getElementById(`h-${id}`))
    },
    [engineRef],
  )

  const ev = (id: 'pithi' | 'sangeet' | 'satak' | 'lagna') => c.events.find((e) => e.id === id)!

  return (
    <div className="film" ref={root} data-stage="poster">
      <TopBand lang={lang} onLang={onLang} sound={sound} onSound={onSound} onPick={onPick} />
      <canvas ref={canvas} className="stage" aria-hidden="true" />
      <canvas ref={posterCv} className="poster-cv" aria-hidden="true" />

      <main className="track" id="film">
        <section className="beat" data-beat="cover" style={H('cover')}>
          <Snap at={0} />
          <div className="frame" data-frame="cover" data-on="1">
            <Ln i={0} className="deity t-l">
              {c.firstHeading}
            </Ln>
            <h1 className="sr" id="h-film" tabIndex={-1}>
              {c.coupleLine}
            </h1>
            <p className="sr">{ui.coupleAlt}</p>
            <p className="foot t-m ln" data-block="" style={{ ['--i' as string]: 1 }}>
              {c.dateBigLine}, {c.cityShort}
            </p>
          </div>
        </section>

        <section className="beat" data-beat="mangal" style={H('mangal')}>
          <Snap at={52} />
          <div className="frame" data-frame="shloka" style={ganesh ? { ['--accent-h' as string]: '17svh' } : undefined}>
            <h2 className="sr">{c.firstEyebrow}</h2>
            {ganesh && <img className="accent-ganesh" src={asset('accent_ganesh.webp')} alt="" />}
            <div className="shloka ln" data-shloka="">
              <ShlokaPadas lang={lang} />
            </div>
          </div>
          <div className="frame" data-frame="shlokaB" style={ganesh ? { ['--accent-h' as string]: '17svh' } : undefined}>
            <Ln i={0} className="shubh t-m" aria-hidden="true">
              {ui.shubh}
            </Ln>
            <Ln i={0} className="labh t-m" aria-hidden="true">
              {ui.labh}
            </Ln>
            <div className="mangal-b">
              <Chaubundi />
              <Ln i={1} className="t-m c-p">
                {c.kuldeviFull}
              </Ln>
            </div>
          </div>
        </section>

        <section className="beat" data-beat="aarav" style={H('aarav')}>
          <Snap at={30} />
          <Snap at={58} />
          <div className="frame intertitle" data-frame="intertitle">
            <h2 className="t-36 ln" id="h-intro">
              {intro.heading}
            </h2>
          </div>
          <div className="frame" data-frame="aaravA">
            <CardColumnA who="groom" lang={lang} />
          </div>
          <div className="frame" data-frame="aaravB">
            <CardColumnB who="groom" lang={lang} />
          </div>
          <div className="frame" data-frame="aaravT">
            <Traits who="groom" lang={lang} />
          </div>
        </section>

        <section className="beat" data-beat="priya" style={H('priya')}>
          <Snap at={8} />
          <Snap at={38} />
          <div className="frame" data-frame="priyaA">
            <CardColumnA who="bride" lang={lang} />
          </div>
          <div className="frame" data-frame="priyaB">
            <CardColumnB who="bride" lang={lang} />
          </div>
          <div className="frame" data-frame="priyaT">
            <Traits who="bride" lang={lang} />
          </div>
        </section>

        <section className="beat" data-beat="date" style={H('date')}>
          <Snap at={28} />
          <div className="frame" data-frame="date">
            <DateBilling lang={lang} />
          </div>
        </section>

        {(['pithi', 'sangeet', 'satak'] as const).map((id) => (
          <section className="beat" data-beat={id} style={H(id)} key={id}>
            <Snap at={85} />
            <div className="frame" data-frame={id}>
              <CeremonyBilling ev={ev(id)} lang={lang} />
            </div>
          </section>
        ))}

        <section className="beat" data-beat="lagna" style={H('lagna')}>
          <Snap at={85} />
          <Snap at={134} />
          <div className="frame" data-frame="lagnaA">
            <CeremonyBilling ev={ev('lagna')} lang={lang} />
          </div>
          <div className="frame" data-frame="lagnaB">
            <Programme lang={lang} />
          </div>
        </section>

        <section className="beat" data-beat="gallery" style={H('gallery')}>
          <Snap at={12} />
          <div className="frame frame-gal" data-frame="gallery">
            <Gallery lang={lang} reduced={reduced} sound={sound} />
          </div>
        </section>

        <section className="beat" data-beat="closing" style={H('closing')}>
          <Snap at={85} />
          <div className="frame" data-frame="closing">
            <ClosingBilling lang={lang} reduced={reduced} />
          </div>
        </section>

        <Recap lang={lang} />
        <Credits lang={lang} />
        <section className="beat" data-beat="end" style={H('end')} aria-labelledby="h-final">
          <Snap at={8} />
          <Snap at={40} />
          <div className="frame frame-kids" data-frame="kids">
            <PostCredits lang={lang} frame />
          </div>
          <div className="frame frame-final" data-frame="final">
            <FinalCard lang={lang} onReplay={onReplay} reduced={reduced} frame />
          </div>
        </section>
      </main>

      <div className="bars" aria-hidden="true">
        <div className="bar bar-top" data-bar="top" />
        <div className="bar bar-bot" data-bar="bot">
          {c.events.map((e) => (
            <div className="tc" data-frame={`tc-${e.id}`} key={e.id}>
              <p className="t-l ln">{e.dateLabel}</p>
              <p className="t-m c-p ln" style={{ ['--i' as string]: 1 }}>
                {e.timeLabel}
              </p>
            </div>
          ))}
        </div>
      </div>
      <Toast />
    </div>
  )
}
