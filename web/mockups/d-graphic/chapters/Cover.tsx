// Chapter 1, the cover (spec 4 W2): the same names and blessing as the welcome, in the same pixels; the Lagna couple
// stands where the chandlo was, heads tucking at most 15% into the bride's line; the small chandlo sits behind the hem.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { COUPLE, COUPLE_SIZE } from '../../_shared/kit'
import { Names, useNamesLayout } from './Names'
import { Cutout } from '../ui/Couple'
import { heroBox } from '../geo'
import { PAL } from '../palette'
import { ANCHORS } from '../anchors'
import { engine } from '../engine'
import { misreg } from '../type/Poster'
import { afterSweep } from '../stage/contexts'
import type { Env } from '../env'
import { Chevron } from '../ui/bits'
import { SCENE_UI } from '../ui/sceneCopy'

export function Cover({ env, active }: { env: Env; active: boolean }) {
  const { W, H, t } = env
  const L = useNamesLayout(env)
  const box = useMemo(() => heroBox(W, H, L.b.inkB, L.b.inkB - L.b.inkT), [W, H, L])
  const root = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const groom = useRef<HTMLSpanElement>(null)
  const bride = useRef<HTMLSpanElement>(null)
  const hint = useRef<HTMLDivElement>(null)
  const [hintOn, setHintOn] = useState(false)
  const tapHint = env.scenes === 'story'
  // (QA, remove one accessory: the small chandlo that used to sit behind the bride's hem is gone. Half hidden by the
  // saree it showed a cut-off date; on the cover the chandlo has simply become the couple.)

  useEffect(() => {
    engine.register('cover', {
      root: root.current,
      couple: wrap.current,
      coupleBox: box,
      coupleImg: wrap.current?.querySelector('img') ?? null,
      hold: (l) => {
        // the names drift toward each other (inward from the edges they are set flush to), never off screen
        const k = Math.min(1, Math.max(0, l / 60)) * 0.02 * W
        if (groom.current) groom.current.style.transform = k ? `translate3d(${(-k).toFixed(2)}px,0,0)` : ''
        if (bride.current) bride.current.style.transform = k ? `translate3d(${k.toFixed(2)}px,0,0)` : ''
      },
    })
  }, [box, W])

  // The print run starting (finish pass): once the kept sweep has settled, the cover's two plates come into register
  // (the names' second plate slides home, groom then bride), the couple sticker is pressed onto the page, the jump
  // pill stamps and the toran's flags drop into the rail. Once, about a second, transforms only; then all is still.
  const entered = useRef(false)
  useEffect(() => {
    if (!active || env.mode !== 'story' || entered.current) return
    entered.current = true
    let off = false
    void afterSweep(40).then(() => {
      if (off || matchMedia('(prefers-reduced-motion: reduce)').matches || window.scrollY > 4) return
      misreg(groom.current, 0, 11, 7)
      misreg(bride.current, 0.1, -10, 7)
      const tl = gsap.timeline()
      const w = wrap.current
      if (w) {
        tl.fromTo(w, { scaleX: 1.05, scaleY: 0.93, transformOrigin: '50% 100%' }, { scaleX: 1, scaleY: 1, duration: 0.62, ease: 'elastic.out(1, 0.5)', clearProps: 'transform,transformOrigin' }, 0.2)
      }
      const pill = document.querySelector('.topbar .jump')
      if (pill) tl.fromTo(pill, { scale: 0.6, rotation: -6 }, { scale: 1, rotation: 0, duration: 0.38, ease: 'back.out(2.2)', clearProps: 'transform' }, 0.34)
      const flags = document.querySelectorAll('.toran path')
      if (flags.length) tl.fromTo(flags, { y: -9 }, { y: 0, duration: 0.32, ease: 'back.out(2)', stagger: 0.03, clearProps: 'transform' }, 0.42)
    })
    return () => {
      off = true
    }
  }, [active, env.mode])

  // The first-scene hint (stage 3): once the print run's entrance has played (about a second after the sweep), "swipe
  // up" with a chevron that nudges three times and then rests ("tap to continue" in story mode); it leaves on the first
  // move. It used to wait 4 s, which on a phone was long enough to try the wrong gesture first.
  useEffect(() => {
    if (!active || env.mode !== 'story') return
    let gone = false
    let tm = 0
    void afterSweep(40).then(() => {
      tm = window.setTimeout(() => {
        if (!gone && window.scrollY < 4) setHintOn(true)
      }, 1100)
    })
    const prev = engine.onScrollStart
    engine.onScrollStart = () => {
      gone = true
      clearTimeout(tm)
      const el = hint.current
      if (el) gsap.to(el, { y: 80, duration: 0.16, ease: 'power2.in', onComplete: () => setHintOn(false) })
      prev?.()
    }
    return () => {
      clearTimeout(tm)
      engine.onScrollStart = prev
    }
  }, [active, env.mode])
  // The hint's width comes from the room left of the hem, measured from the cutout's own alpha (any art, any style):
  // at 360 wide the hem reaches x 78-88 and the one-line sticker used to sit on it. Narrow room wraps it to more lines.
  useLayoutEffect(() => {
    const el = hint.current?.firstElementChild as HTMLElement | null
    const img = wrap.current?.querySelector('img')
    if (!hintOn || !el || !img || !img.naturalWidth) return
    const k = 4
    const w = Math.ceil(box.w / k)
    const h = Math.ceil(box.h / k)
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    const g = cv.getContext('2d', { willReadFrequently: true })
    if (!g) return
    g.drawImage(img, 0, 0, w, h)
    const y0 = Math.max(0, Math.floor((H - 100 - box.top) / k))
    const y1 = Math.min(h, Math.ceil((H - box.top) / k))
    if (y1 <= y0) return
    const d = g.getImageData(0, y0, w, y1 - y0).data
    let minX = w
    for (let y = 0; y < y1 - y0; y++)
      for (let x = 0; x < minX; x++)
        if (d[(y * w + x) * 4 + 3] > 60) {
          minX = x
          break
        }
    // 8 px margin, 8 px gap, 9 px of keyline and print on the sticker's right, the hem's own keyline
    const room = box.left + minX * k - ANCHORS.keyline - 8 - 8 - 9
    el.style.maxWidth = `${Math.max(44, Math.min(108, Math.floor(room)))}px`
  }, [hintOn, box, H])
  useEffect(() => {
    if (hintOn && hint.current) gsap.fromTo(hint.current, { scale: 0.6, rotation: -6 }, { scale: 1, rotation: 0, transformOrigin: '20% 80%', duration: 0.38, ease: 'back.out(2.2)' })
  }, [hintOn])

  return (
    <section ref={root} className="page" style={{ ['--poster' as string]: PAL.house.poster }} aria-label={t.coupleLine}>
      <Names env={env} L={L} groomRef={groom} brideRef={bride} />
      <Cutout
        chapter="cover"
        src={COUPLE.hero}
        box={box}
        natural={COUPLE_SIZE}
        print={PAL.house.counter}
        alt={t.coupleLine}
        keyline={ANCHORS.keyline}
        sticker={env.sticker}
        wrapRef={wrap}
        tap
        eager
      />
      {hintOn ? (
        // in the free corner beside the bride's hem (it used to sit on the couple's feet); set a little narrower on the
        // width axis, because the photoreal hem flares to x 104 and the sticker's print used to run onto its keyline
        <div ref={hint} className="abs" style={{ left: 8, bottom: 14, pointerEvents: 'none' }}>
          <span className={`stk t-s w7 hint-stk${tapHint ? ' tap' : ''}`} style={{ display: 'block', maxWidth: 108, textWrap: 'balance', lineHeight: 1.2, fontStretch: '85%', padding: '0.3em 0.45em 0.2em', ['--stk-bg' as string]: 'var(--chokha)', ['--stk-ink' as string]: 'var(--mor)', ['--stk-print' as string]: 'var(--haldi)', transform: 'rotate(-4deg)' }}>
            <span>{tapHint ? SCENE_UI[env.lang].tapHint : SCENE_UI[env.lang].swipeHint}</span>
            <Chevron dir={tapHint ? 'right' : 'up'} size={18} />
          </span>
        </div>
      ) : null}
    </section>
  )
}
