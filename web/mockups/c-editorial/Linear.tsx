// The linear magazine (reduced motion, tier 3, and screens below 320x560 or at 200% zoom): the same spreads, zones,
// type and papers, stacked in normal flow, each with its own static couple in its pose and outfit. No pinning, no
// scrub, no transition at all (not even a cross-fade); the cover names are simply there; the intros are static.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { COPY } from '@/data/invitationData'
import { registerQa } from '../_shared/kit'
import { chapterAt, type ChapterId, type Paper as PaperT } from './chapters'
import { coupleAlt, UI, type Lang, type Look } from './data/copy'
import { Footer, Recap, Rsvp } from './back/Back'
import { lookUrl } from './engine/engine'
import type { Fit } from './engine/fit'
import { ensureFonts, fitRule, fitTitles, fontsReady } from './engine/pass'
import { computeLayout, layoutVars, readViewport, type Layout, type Pose } from './engine/poses'
import { Ceremony } from './spreads/Ceremony'
import { Closing } from './spreads/Closing'
import { Countdown } from './spreads/Countdown'
import { Cover } from './spreads/Cover'
import { Family } from './spreads/Families'
import { Gallery } from './spreads/Gallery'
import { HostsA, HostsB } from './spreads/Hosts'
import { Mangala } from './spreads/Mangala'
import { CoverSheet, TitleCard, tightenCovers, Traits } from './spreads/Intro'
import { Sky } from './stage/Paper'
import { makeGrain } from './stage/grain'
import { Bar, Toast } from './ui/Controls'
import { Picker } from './ui/Picker'
import { tapBuzz } from './ui/parts'

function StaticCouple({ pose, look, lang }: { pose: Pose; look: Look; lang: Lang }) {
  return (
    <div className="lin-couple">
      <div className="pose" style={{ transform: `translate(${pose.tx}px,${pose.ty}px) scale(${pose.s})` }}>
        <img src={lookUrl(look)} alt={coupleAlt(look, lang)} width={1220} height={1514} loading="lazy" decoding="async" />
      </div>
    </div>
  )
}

function Sec({ id, paper, children, tall, chapter }: { id: string; paper: PaperT; children: ReactNode; tall?: boolean; chapter: ChapterId }) {
  return (
    <section className={`lin-sec ${tall ? 'tall' : ''} ${paper === 'ink' ? 'on-ink' : ''}`} data-paper={paper} data-qa={id} data-chapter={chapter}>
      {children}
    </section>
  )
}

export function Linear({ lang, setLang, sound, setSound, onReplay }: { lang: Lang; setLang: (l: Lang) => void; sound: boolean; setSound: (v: boolean) => void; onReplay: () => void }) {
  const [vp] = useState(readViewport)
  const [L, setL] = useState<Layout>(() => computeLayout(vp))
  const [fits, setFits] = useState<Map<string, Fit>>(() => new Map())
  const [fontVer, setFontVer] = useState(0)
  const [chapter, setChapter] = useState<ChapterId>('cover')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [countOn, setCountOn] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const chipRef = useRef<HTMLButtonElement>(null)
  const c = COPY[lang]

  const passOk = useRef(false)
  // The porcelain grain under the ink (static, made once).
  useEffect(makeGrain, [])

  useEffect(() => {
    let alive = true
    ensureFonts(lang).then(() => alive && setFontVer((v) => v + 1))
    const late = () => alive && !passOk.current && fontsReady(lang) && setFontVer((v) => v + 1)
    document.fonts.addEventListener?.('loadingdone', late)
    return () => {
      alive = false
      document.fonts.removeEventListener?.('loadingdone', late)
    }
  }, [lang])
  useLayoutEffect(() => {
    const r = root.current
    if ((!fontVer && !fontsReady(lang)) || !r) return
    passOk.current = fontsReady(lang)
    const Lx = fitRule(r, vp)
    setFits(fitTitles(r, Lx, lang))
    setL(Lx)
  }, [fontVer, lang, vp])
  useLayoutEffect(() => {
    if (root.current && fits.size) tightenCovers(root.current)
  }, [fits, L, lang])

  useEffect(() => {
    registerQa((p) => {
      window.scrollTo({ top: p * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' as ScrollBehavior })
    })
    let raf = 0
    const on = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const secs = [...document.querySelectorAll<HTMLElement>('.lin-sec')]
        let ch: ChapterId = 'cover'
        let paper = 'porcelain'
        for (const s of secs) {
          const r = s.getBoundingClientRect()
          if (r.top < innerHeight / 2) ch = (s.dataset.chapter as ChapterId) ?? ch
          if (r.top <= 30 && r.bottom > 30) paper = s.dataset.paper ?? paper
        }
        setChapter(ch)
        // Content scrolls under the bar here: a solid band of the paper under it, its controls inked to match.
        const bar = document.querySelector<HTMLElement>('.bar')
        if (bar) {
          bar.dataset.band = '1'
          bar.dataset.bp = paper
          bar.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
            if (el.dataset.p !== paper) el.dataset.p = paper
          })
        }
        const cd = document.querySelector('[data-qa="countdown"]')?.getBoundingClientRect()
        setCountOn(!!cd && cd.bottom > 0 && cd.top < innerHeight)
      })
    }
    addEventListener('scroll', on, { passive: true })
    on()
    return () => removeEventListener('scroll', on)
  }, [])

  const goTo = useCallback((target: string) => {
    const el = target === 'recap' ? document.querySelector('[data-qa="recap"]') : document.querySelector(`[data-qa="${target}"]`)
    el?.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' })
    document.getElementById(target === 'recap' ? 'h-recap' : `h-${target}`)?.focus({ preventScroll: true })
  }, [])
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
  const stand = (look: Look) => <StaticCouple pose={L.stand} look={look} lang={lang} />
  void chapterAt
  return (
    <>
      <Bar lang={lang} setLang={setLang} sound={sound} setSound={setSound} chapter={chapter} open={pickerOpen} onPicker={() => setPickerOpen(true)} chipRef={chipRef} />
      <main>
        <div ref={root} className={`linear ${L.narrow ? 'narrow' : ''}`} style={layoutVars(L)} data-pillsrow={L.pillsRow ? '1' : '0'}>
          <Sec id="cover" paper="porcelain" chapter="cover">
            <StaticCouple pose={L.hero} look="lagna" lang={lang} />
            <div className="frame">
              <Cover lang={lang} fit={fits.get('cover.names')} inkIn={false} />
            </div>
          </Sec>
          <Sec id="mangala" paper="porcelain" chapter="mangala">
            {stand('lagna')}
            <div className="frame">
              <Mangala lang={lang} />
            </div>
          </Sec>
          <Sec id="meet" paper="porcelain" chapter="mangala">
            {stand('lagna')}
            <div className="frame">
              <TitleCard lang={lang} fit={fits.get('intro.title')} />
            </div>
          </Sec>
          {(['groom', 'bride'] as const).map((who) => (
            <div key={who}>
              <Sec id={`${who}-a`} paper={who === 'groom' ? 'porcelain' : 'moon'} chapter={who}>
                <CoverSheet who={who} lang={lang} fit={fits.get(`${who}.name`)} L={L} linear />
              </Sec>
              <section className="lin-traits" data-paper={who === 'groom' ? 'porcelain' : 'moon'} data-qa={`${who}-b`}>
                <Traits who={who} lang={lang} />
              </section>
            </div>
          ))}
          <Sec id="families-a" paper="porcelain" chapter="families">
            {stand('lagna')}
            <div className="frame">
              <Family lang={lang} side="A" fit={fits.get('famA.title')} />
            </div>
          </Sec>
          <Sec id="families-b" paper="porcelain" chapter="families">
            {stand('lagna')}
            <div className="frame">
              <Family lang={lang} side="B" fit={fits.get('famB.title')} />
            </div>
          </Sec>
          <Sec id="countdown" paper="porcelain" chapter="countdown">
            {stand('lagna')}
            <div className="frame">
              <Countdown lang={lang} active={countOn} fit={fits.get('count.title')} />
            </div>
          </Sec>
          {(['pithi', 'sangeet', 'satak', 'lagna'] as const).map((id) => (
            <Sec key={id} id={id} paper={id === 'sangeet' ? 'moon' : id === 'lagna' ? 'ink' : 'porcelain'} chapter={id}>
              {id === 'lagna' ? <Sky L={{ ...L, off: 0 }} dots /> : null}
              {stand(id === 'lagna' ? 'lagna' : id)}
              <div className="frame">
                <Ceremony lang={lang} ev={ev(id)} fit={fits.get(`${id}.title`)} />
              </div>
            </Sec>
          ))}
          <Sec id="hosts-a" paper="porcelain" chapter="hosts">
            {stand('closing')}
            <div className="frame">
              <HostsA lang={lang} fit={fits.get('hostsA.title')} />
            </div>
          </Sec>
          <Sec id="hosts-b" paper="porcelain" chapter="hosts">
            {stand('closing')}
            <div className="frame">
              <HostsB lang={lang} />
            </div>
          </Sec>
          <Sec id="gallery" paper="porcelain" chapter="gallery">
            <div className="frame">
              <Gallery lang={lang} L={L} on />
            </div>
          </Sec>
          <Sec id="closing" paper="porcelain" chapter="closing">
            <StaticCouple pose={L.hero} look="closing" lang={lang} />
            <div className="frame">
              <Closing lang={lang} fit={fits.get('close.title')} />
            </div>
          </Sec>
        </div>
        <div className={`back ${L.narrow ? 'narrow' : ''}`} style={{ ['--m' as string]: `${L.m}px` }}>
          <Recap lang={lang} onGo={goTo} />
          <Rsvp lang={lang} onShare={share} />
        </div>
      </main>
      <Footer lang={lang} onTop={() => goTo('cover')} onReplay={onReplay} />
      <Picker lang={lang} open={pickerOpen} chapter={chapter} onClose={() => setPickerOpen(false)} onPick={goTo} chipRef={chipRef} />
      <Toast text={toast} />
    </>
  )
}
