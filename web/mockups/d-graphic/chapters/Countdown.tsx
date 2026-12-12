// Chapter 5, Shubh din and the countdown (spec 4 W6): the date as a poster, the tithi, the days in a kanku chandlo,
// the hours, minutes and seconds beside it, and the hastmelap time. The seconds are the page's only idle motion: one
// update per second, only while this page is on screen and the tab is visible.
import { useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { HASTMELAP_ISO } from '@/data/invitationData'
import { place, overhang } from '../type/fit'
import { Poster, popPoster, settlePoster } from '../type/Poster'
import { Digits } from '../type/Digits'
import { stamp } from '../ui/bits'
import { ChipPair } from '../ui/ChipPair'
import { PAL } from '../palette'
import { engine } from '../engine'
import { lines } from '../copy'
import type { Env } from '../env'

/** The calendar day in India (UTC+5:30), without the cost of a time-zone formatter every second. */
const dayKey = (d: Date) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)

function remaining(now: number) {
  const target = new Date(HASTMELAP_ISO).getTime()
  const ms = Math.max(0, target - now)
  const s = Math.floor(ms / 1000)
  const state = dayKey(new Date(now)) === dayKey(new Date(target)) ? 'day' : now > target ? 'after' : 'before'
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60, state }
}

export function Countdown({ env }: { env: Env }) {
  const { W, H, t, fam, lang, ui, small } = env
  const plain = env.mode === 'plain'
  const [now, setNow] = useState(() => Date.now())
  const r = remaining(now)
  const root = useRef<HTMLElement>(null)
  const dateRef = useRef<HTMLSpanElement>(null)
  const dateWrap = useRef<HTMLDivElement>(null)
  const disc = useRef<HTMLDivElement>(null)
  const ticking = useRef(false)
  const startRef = useRef<() => void>(() => {})

  const year = t.monthYear.split(' ').pop() ?? ''
  const month = t.monthYear.replace(/\s*\S+$/, '')
  const dateText = `${t.dayNum} ${month}`
  const headTop = 70
  const hFs = small ? 21 : 24
  const dateP = useMemo(() => {
    const m = place(dateText, fam, { w: 0.99 * W, capH: 0.15 * H, left: 0, inkTop: 0 })
    const w = m.inkR - m.inkL
    return place(dateText, fam, { w: 0.99 * W, capH: 0.15 * H, left: -overhang(dateText, 'left') * w + (w < 0.95 * W ? 16 : 0), inkTop: headTop + hFs * 1.15 + 10 })
  }, [dateText, fam, W, H, hFs, env.fonts]) // eslint-disable-line react-hooks/exhaustive-deps
  const inkR = useRef(0)
  inkR.current = dateP.inkR
  const D = Math.min(0.56 * W, 0.3 * H)
  const daysP = useMemo(() => place(String(r.d).replace(/\d/g, '8'), fam, { capH: 0.34 * D, w: 0.62 * D, left: 0, inkTop: 0 }), [D, fam, env.fonts, r.d >= 100]) // eslint-disable-line react-hooks/exhaustive-deps
  const [tithiA, tithiB] = lines(t.dateTithiFull)
  const [hmLabel, hmTime] = lines(t.hastmelapNote)

  // one update per second, aligned to the second, only while visible
  useEffect(() => {
    let tm = 0
    const tick = () => {
      const visible = plain ? isInView(root.current) : engine.isVisible('countdown')
      if (!visible || document.hidden) {
        ticking.current = false
        return
      }
      setNow(Date.now())
      tm = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 8)
    }
    const start = () => {
      if (ticking.current) return
      ticking.current = true
      tm = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 8)
    }
    startRef.current = start
    const vis = () => {
      if (!document.hidden) start()
    }
    document.addEventListener('visibilitychange', vis)
    let io: IntersectionObserver | null = null
    if (plain && root.current) {
      io = new IntersectionObserver((e) => e[0]?.isIntersecting && start())
      io.observe(root.current)
    }
    return () => {
      clearTimeout(tm)
      ticking.current = false
      document.removeEventListener('visibilitychange', vis)
      io?.disconnect()
    }
  }, [plain])

  useEffect(() => {
    engine.register('countdown', {
      root: root.current,
      hold: (l) => {
        startRef.current()
        // the date drifts inward only, within the room left at the far edge (a full-width date holds still)
        const k = Math.min(1, Math.max(0, (l - 50) / 60))
        const dx = Math.min(0.02 * W, Math.max(0, W - 4 - inkR.current)) * k
        if (dateWrap.current) dateWrap.current.style.transform = dx ? `translate3d(${dx.toFixed(2)}px,0,0)` : ''
      },
      arrive: () => {
        const tl = gsap.timeline()
        const p = popPoster(dateRef.current)
        if (p) tl.add(p, 0)
        const s = stamp(disc.current, -6)
        if (s) tl.add(s, 0.12)
        return tl
      },
      settle: () => {
        settlePoster(dateRef.current)
        if (disc.current) gsap.set(disc.current, { scale: 1, rotation: -6 })
      },
    })
  }, [W])

  // vertical plan: the tithi block, then the disc centred in the space above the hastmelap block
  const tithiTop = dateP.inkB + 8
  const tithiBottom = tithiTop + hFs * 1.15 + 6 + 2 * 15 * 1.38
  const hmTop = H - 60 - 14 - 2 * (small ? 17 : 18) * 1.42
  const discTop = Math.max(tithiBottom + 18, tithiBottom + (hmTop - tithiBottom - D) / 2)
  const unit = (n: number, u: string, pad = 2) => (
    <p className="t-h" style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
      <span style={{ color: 'var(--haldi)' }}>
        <Digits value={n} lang={lang} fam={fam} weight={700} pad={pad} roll={!plain} />
      </span>
      <span style={{ color: 'var(--chokha)' }}>{u}</span>
    </p>
  )

  return (
    <section ref={root} className="page" style={{ ['--poster' as string]: PAL.house.poster }} aria-labelledby="cd-h">
      <h2 id="cd-h" className="abs t-h" style={{ left: 16, top: headTop, color: 'var(--chokha)' }}>
        {t.dateHeading}
      </h2>
      <div ref={dateWrap} className="abs" style={{ inset: 0 }}>
        <p aria-label={`${t.dateBigLine}`} style={{ margin: 0 }}>
          <Poster ref={dateRef} text={dateText} p={dateP} fam={fam} style={{ color: 'var(--haldi)' }} />
        </p>
      </div>
      <div className="abs" style={{ left: 16, top: tithiTop, color: 'var(--chokha)' }}>
        <p className="t-h" aria-hidden="true">
          {t.weekday}, {year}
        </p>
        <p className="t-s" style={{ marginTop: 6 }}>
          {tithiA}
        </p>
        <p className="t-s">{tithiB}</p>
      </div>
      {r.state === 'before' ? (
        <div role="timer" aria-live="off" aria-label={ui.countdownSpoken(r.d)} className="abs" style={{ left: 18, right: 16, top: discTop, display: 'flex', alignItems: 'center', gap: 20 }}>
          <div ref={disc} className="disc" style={{ position: 'relative', width: D, height: D, flex: 'none', transform: 'rotate(-6deg)' }}>
            <span style={{ fontSize: daysP.fs, fontWeight: 800, fontStretch: '125%', color: 'var(--disc-ink)', lineHeight: 0.9, marginTop: 6 }}>
              <Digits value={r.d} lang={lang} fam={fam} weight={800} roll={!plain} fixed={false} />
            </span>
            <span className="t-h" style={{ color: 'var(--disc-text)', marginTop: 2 }}>
              {t.countdownUnits.days}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {unit(r.h, t.countdownUnits.hours)}
            {unit(r.m, t.countdownUnits.mins)}
            {unit(r.s, t.countdownUnits.secs)}
          </div>
        </div>
      ) : (
        <p className="abs t-h" style={{ left: 16, right: 16, top: discTop, color: 'var(--chokha)' }}>
          {r.state === 'day' ? t.dayOfMessage : t.afterMessage}
        </p>
      )}
      <div className="abs" style={{ left: 16, top: hmTop }}>
        <p className="t-b w7" style={{ color: 'var(--haldi)' }}>
          {hmLabel}
        </p>
        <p className="t-b" style={{ color: 'var(--chokha)' }}>
          {hmTime}
        </p>
      </div>
      {plain ? <ChipPair env={env} ev="lagna" /> : null}
    </section>
  )
}

function isInView(el: Element | null) {
  if (!el) return false
  const r = el.getBoundingClientRect()
  return r.bottom > 0 && r.top < innerHeight
}
