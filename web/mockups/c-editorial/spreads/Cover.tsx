// 1 Cover (W2): the blessing, the wedding day, and the names at one fitted size, આરવ flush left and પ્રિયા flush
// right with the conjunction at the left of the second line. The names ink in from hairline once, after the reveal.
import { useLayoutEffect, useRef } from 'react'
import { COPY } from '@/data/invitationData'
import { blessing, type Lang } from '../data/copy'
import type { Fit } from '../engine/fit'
import { TAP } from '../engine/ease'
import { Block } from '../ui/parts'

export function Cover({ lang, fit, inkIn }: { lang: Lang; fit?: Fit; inkIn: boolean }) {
  const c = COPY[lang]
  const n1 = useRef<HTMLSpanElement>(null)
  const n2 = useRef<HTMLSpanElement>(null)
  const done = useRef(!inkIn)
  const size = fit?.size ?? 88
  const wd = fit?.wdth ?? 100

  // The page's one choreographed entrance, like opening a magazine: as the kept sweep lets go, the couple settles
  // into place (scale 1.06 to 1 about their feet), the names ink in from hairline (line 1, then line 2), the blessing
  // and the date are set left to right, and the bar arrives last. Every animation is built paused at its first frame
  // during the reveal's own commit, so the sweep's picture of the page is that first frame (no double exposure).
  useLayoutEffect(() => {
    if (done.current) return
    const els = [n1.current, n2.current]
    const rest = { fontWeight: '760', fontStretch: `${wd}%` }
    // Hairline at normal width: the kept sweep draws its picture of this page with canvas text, which has no width
    // axis, so a condensed hairline showed under the band as a second, wider ghost of the names (QA).
    const hair = { fontWeight: '120', fontStretch: '100%' }
    els.forEach((el) => el && Object.assign(el.style, hair))
    if (!fit) return
    done.current = true
    const stage = n1.current?.closest('.stage')
    const anims: Animation[] = []
    const add = (el: Element | null | undefined, kf: Keyframe[], opt: KeyframeAnimationOptions) => {
      if (!(el instanceof HTMLElement) || !el.animate) return
      const a = el.animate(kf, { fill: 'backwards', easing: TAP, ...opt })
      a.pause()
      anims.push(a)
    }
    const from = 'inset(-0.3em 100% -0.3em -0.3em)'
    const to = 'inset(-0.3em -0.3em -0.3em -0.3em)'
    add(stage?.querySelector('.centry'), [{ transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 1300 })
    add(stage?.querySelector('[data-b="cover.blessing"]'), [{ clipPath: from }, { clipPath: to }], { duration: 620, delay: 260 })
    add(stage?.querySelector('[data-b="cover.date"]'), [{ clipPath: from }, { clipPath: to }], { duration: 620, delay: 380 })
    add(document.querySelector('.bar-in'), [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 820, easing: 'linear' })
    const go = (delay: number) => {
      const inks = els.map((el, i) => el?.animate([hair, rest], { duration: 900, delay: delay + 140 + i * 120, easing: TAP, fill: 'forwards' }))
      window.setTimeout(() => anims.forEach((a) => a.play()), delay)
      window.setTimeout(() => {
        els.forEach((el) => {
          if (!el) return
          el.style.fontWeight = ''
          el.style.fontStretch = ''
        })
        inks.forEach((a) => a?.cancel())
      }, delay + 1400)
    }
    // The kept sweep keeps a picture of this page, taken while the names are still hairline, over the live page until
    // its band has left the screen. Inking in underneath it showed both at once, a hairline ghost over the bold names
    // (QA), so the entrance waits for the sweep to let go (html[data-sweep] removed), at most 4 s.
    const root = document.documentElement
    if (!root.hasAttribute('data-sweep')) return void go(600)
    let cap = 0
    const mo = new MutationObserver(() => {
      if (root.hasAttribute('data-sweep')) return
      mo.disconnect()
      clearTimeout(cap)
      go(80)
    })
    mo.observe(root, { attributes: true, attributeFilter: ['data-sweep'] })
    cap = window.setTimeout(() => {
      mo.disconnect()
      go(0)
    }, 4000)
  }, [fit, wd])

  return (
    <div className="zone cover-zone">
      <Block id="cover.blessing" as="p" className="b21 w5 kum center">
        {blessing(lang)}
      </Block>
      <Block id="cover.date" as="p" className="s15 slate center">
        {c.dateBigLine}, {c.cityShort}
      </Block>
      <Block id="cover.names" as="h1" className="xl names" id2="h-cover" tabIndex={-1} aria-label={c.coupleLine} style={{ fontSize: `${size}px`, ['--rest-wd' as string]: wd }}>
        <span className="ln" aria-hidden="true">
          <span ref={n1}>{c.groom}</span>
        </span>
        <span className="ln r" aria-hidden="true">
          <span className="sang">{c.conjunction}</span>
          <span ref={n2}>{c.bride}</span>
        </span>
      </Block>
    </div>
  )
}
