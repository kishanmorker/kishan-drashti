// Chapter 12, the closing (spec 4 W8): પધારશોજી in chokha behind the heads, the closing couple, and the one ticker, a
// haldi band crossing in front of the couple's knees, so the finale sandwiches the couple between type. The ticker
// moves only with scroll. The blessing, then the RSVP on WhatsApp and the share button.
import { useEffect, useMemo, useRef } from 'react'
import { gsap } from 'gsap'
import { COUPLE, COUPLE_SIZE } from '../../_shared/kit'
import { COPY, WHATSAPP_NUMBER } from '@/data/invitationData'
import { place } from '../type/fit'
import { Poster, popPoster, settlePoster } from '../type/Poster'
import { Cutout } from '../ui/Couple'
import { ShareIcon } from '../ui/bits'
import { closingBox } from '../geo'
import { ANCHORS } from '../anchors'
import { PAL, palVars } from '../palette'
import { engine } from '../engine'
import { haptic } from '../audio'
import { dyeBurst } from '../ui/burst'
import { params, type Env } from '../env'

// QA, "remove one accessory": the trilingual ticker band across the couple's knees repeated the poster in a marquee
// (the cliché the spec itself listed) and covered the couple like a tape. The finale is the poster, the couple and
// the two actions; ?ticker=1 brings the band back for comparison.
const TICKER = params.get('ticker') === '1'

export function shareInvite(env: Env, toast: (s: string) => void) {
  const url = new URL(location.href)
  url.searchParams.delete('to')
  const data = { title: env.t.shareTitle, text: env.t.shareText, url: url.toString() }
  const done = () => toast(env.t.sharedToast)
  const legacy = () => {
    // no async clipboard (an insecure origin or an old browser): a selected textarea and the copy command
    const ta = document.createElement('textarea')
    ta.value = data.url
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    ta.remove()
    if (ok) done()
  }
  const copy = () => {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(data.url).then(done, legacy)
    else legacy()
  }
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> }
  if (nav.share) {
    // the share sheet is the first confirmation; a finished share is confirmed on the page too. A cancel says nothing;
    // a share that cannot run (no share target, a desktop without one) copies the link instead.
    nav.share(data).then(
      () => toast(env.ui.sharedDone),
      (e: unknown) => {
        if (!(e instanceof DOMException && e.name === 'AbortError')) copy()
      },
    )
    return
  }
  copy()
}

export const waUrl = (env: Env) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(env.t.whatsappGreeting)}`

export function Closing({ env, toast }: { env: Env; toast: (s: string) => void }) {
  const { W, H, t, fam, ui } = env
  const box = useMemo(() => closingBox(W, H), [W, H])
  const figH = box.figB - box.figT
  const P = useMemo(() => {
    const m = place(t.closingHeading, fam, { w: 0.94 * W, capH: 0.13 * H, left: 0, inkTop: 0 })
    const inkH = m.inkB - m.inkT
    const inkW = m.inkR - m.inkL
    // the heads cover at most the bottom 15% of the line's ink
    return place(t.closingHeading, fam, { w: 0.94 * W, capH: 0.13 * H, left: (W - inkW) / 2, inkTop: box.figT - 0.85 * inkH })
  }, [t.closingHeading, fam, W, H, box, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const root = useRef<HTMLElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const posterRef = useRef<HTMLSpanElement>(null)
  const run = useRef<HTMLDivElement>(null)
  const tape = useRef<HTMLDivElement>(null)
  const tickY = box.figT + 0.72 * figH - 22

  useEffect(() => {
    engine.register('closing', {
      root: root.current,
      couple: wrap.current,
      coupleImg: wrap.current?.querySelector('img') ?? null,
      coupleBox: box,
      hold: (l) => {
        const k = Math.min(1, Math.max(0, (l - 90) / 70))
        if (run.current) run.current.style.transform = `translate3d(${(-0.6 * W * k).toFixed(1)}px,0,0)`
      },
      // The poster is printed in with the blessing and the buttons. The ticker (?ticker=1) crosses in front of the
      // couple, so it waits for the rest (the canvas prints the couple over it) and is laid across like a tape.
      arrive: () => {
        const tl = gsap.timeline()
        if (tape.current) tl.add(gsap.fromTo(tape.current, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.42, ease: 'power3.out', clearProps: 'clipPath' }), 0.05)
        return tl
      },
      repop: () => popPoster(posterRef.current),
      settle: () => {
        settlePoster(posterRef.current)
        if (tape.current) gsap.set(tape.current, { clearProps: 'clipPath' })
      },
    })
  }, [box, W])

  const ab = <span className="ab" aria-hidden="true" />
  const item = (k: number) => (
    <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 16 }}>
      <span lang="gu">{COPY.gu.closingHeading}</span>
      {ab}
      <span lang="en">With blessings</span>
      {ab}
      <span lang="hi" style={{ fontFamily: '"Anek Devanagari", var(--font)' }}>
        {COPY.hi.closingHeading}
      </span>
      {ab}
    </span>
  )

  return (
    <section ref={root} className="page" style={palVars(PAL.closing) as React.CSSProperties} aria-labelledby="close-h">
      <h2 id="close-h" aria-label={t.closingHeading} style={{ margin: 0 }}>
        <Poster ref={posterRef} text={t.closingHeading} p={P} fam={fam} style={{ color: 'var(--chokha)' }} />
      </h2>
      <Cutout
        chapter="closing"
        src={COUPLE.closing}
        box={box}
        natural={COUPLE_SIZE}
        print={PAL.closing.counter}
        alt={t.coupleLine}
        keyline={ANCHORS.keyline}
        sticker={env.sticker}
        wrapRef={wrap}
        tap
      />
      {TICKER ? (
        <div ref={tape} className="ticker" aria-hidden="true" data-arrive="" style={{ left: -30, width: W + 60, top: tickY, transform: 'rotate(-5deg)', zIndex: 3 }}>
          <div ref={run} className="run" style={{ paddingLeft: 12 }}>
            {[0, 1, 2, 3].map(item)}
          </div>
        </div>
      ) : null}
      <div className="abs" style={{ left: 16, right: 16, top: box.figB + 14, color: 'var(--chokha)', zIndex: 4 }}>
        <p className="t-b">{t.closingBlessing}</p>
        <p className="t-s" style={{ marginTop: 6 }}>
          {t.closingInvitation}
        </p>
      </div>
      <div className="abs closing-actions" style={{ left: 16, right: 16, bottom: 14, display: 'flex', flexDirection: 'column', gap: 12, zIndex: 5 }}>
        <a
          className="chip big"
          href={waUrl(env)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            haptic(8)
            dyeBurst(e, env.mode === 'plain')
          }}
          style={{ ['--chip-bg' as string]: 'var(--haldi)', ['--chip-ink' as string]: 'var(--gali)', ['--chip-print' as string]: 'var(--chokha)', textDecoration: 'none' }}
        >
          {ui.rsvp}
        </a>
        <button type="button" className="chip outline" onClick={() => { haptic(8); shareInvite(env, toast) }}>
          <ShareIcon />
          {ui.share}
        </button>
      </div>
    </section>
  )
}
