import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassCard } from '@/components/liquid-glass/glass-card'
import { InvitationPages, prefetchScrollBlur } from '@/components/InvitationPages'
import { LanguageSelect, type LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'

// Poppy Ruby → Crimson → Rich Gold → Warm Ivory radial wave palette for GlassActionButton sweep
const ROYAL_WAVE = ['#8a0826', '#d9143e', '#f2b854', '#fff6e0'] as const

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function playSoftBell(muted: boolean) {
  if (muted) return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    ;[523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.08)
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08)
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.08 + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 1.15)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.08)
      osc.stop(now + idx * 0.08 + 1.2)
    })
    setTimeout(() => ctx.close().catch(() => {}), 1800)
  } catch {
    // Audio optional
  }
}

export default function App() {
  const [lang, setLang] = useState<LangCode>('gu')
  const [displayLang, setDisplayLang] = useState<LangCode>('gu')
  const [langFading, setLangFading] = useState(false)
  const [muted, setMuted] = useState(false)
  // 'welcome' -> 'first' switched synchronously inside GlassActionButton's sweep.change (View Transition + WebGL2 wave)
  const [phase, setPhase] = useState<'welcome' | 'first'>('welcome')
  const [resetKey, setResetKey] = useState(0)
  const langTimerRef = useRef<number | null>(null)

  const guestName = useMemo(() => {
    const raw = new URLSearchParams(window.location.search).get('to')
    if (!raw) return ''
    return raw.replace(/[\u0000-\u001F\u007F<>{}[\]\\`|^]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40)
  }, [])

  // Silently prefetch Three.js + GSAP + Lenis progressive blur chunk during browser idle so Welcome paints fast
  // and opening the Kankotri is completely instant on mobile devices.
  useEffect(() => {
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => prefetchScrollBlur(), { timeout: 1400 })
      return () => win.cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(() => prefetchScrollBlur(), 650)
    return () => window.clearTimeout(id)
  }, [])

  const handleLangChange = useCallback(
    (next: LangCode) => {
      if (next === lang) return
      setLang(next)
      if (langTimerRef.current) window.clearTimeout(langTimerRef.current)
      setLangFading(true)
      langTimerRef.current = window.setTimeout(() => {
        setDisplayLang(next)
        requestAnimationFrame(() => setLangFading(false))
      }, 200)
    },
    [lang],
  )

  const t = COPY[displayLang]
  const langTransitionClass = `transition-[opacity,filter,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
    langFading ? 'opacity-0 blur-[3px] translate-y-[2px]' : 'opacity-100 blur-0 translate-y-0'
  }`

  useEffect(() => {
    document.documentElement.lang = displayLang
  }, [displayLang])

  useEffect(() => {
    return () => {
      if (langTimerRef.current) window.clearTimeout(langTimerRef.current)
    }
  }, [])

  const handleOpenAction = useCallback(async () => {
    prefetchScrollBlur()
    playSoftBell(muted)
    await wait(450)
  }, [muted])

  const handleSweepReveal = useCallback(() => {
    setPhase('first')
  }, [])

  const handleReplay = useCallback(() => {
    setResetKey((k) => k + 1)
    setPhase('welcome')
  }, [])

  const showWelcome = phase === 'welcome'
  const firstVisible = phase === 'first'

  return (
    <div className="fixed inset-0 flex w-full items-stretch justify-center overflow-hidden bg-[#18070B]">
      {/* Mobile Invitation Column */}
      <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-[#FAF1E2] shadow-[0_0_80px_rgba(0,0,0,0.65)]">
        {/* =================================================================
            SCROLLABLE INVITATION PAGES (Mangalacharan -> Couple -> Date -> 4 Events -> Family -> Closing)
            with Scroll-Driven Progressive Blur (Three.js + GSAP + Lenis) at top & bottom
           ================================================================= */}
        <InvitationPages
          visible={firstVisible}
          lang={lang}
          displayLang={displayLang}
          langTransitionClass={langTransitionClass}
          muted={muted}
          onLangChange={handleLangChange}
          onToggleMute={() => setMuted((m) => !m)}
          onReplayWelcome={handleReplay}
        />

        {/* =================================================================
            WELCOME / SEAL SCREEN — OPTION A: UDAIPUR SUNSET ARCH & LAKE PALACE
           ================================================================= */}
        {showWelcome && (
          <section
            aria-label="Wedding Invitation Welcome"
            className="absolute inset-0 z-20"
          >
            {/* Detailed Saturated Udaipur Sunset Arch & Lake Palace Background */}
            <img
              src="./assets/welcome_udaipur_lake.webp"
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(36,12,8,0.12) 0%, transparent 28%, transparent 74%, rgba(36,10,14,0.22) 100%)',
              }}
            />

            {/* Top Bar: Top-Left LiquidGlass Language Selector (with World Icon) + Top-Right LiquidGlass Sound Orb */}
            <div className="absolute inset-x-4 top-[max(14px,env(safe-area-inset-top))] z-30 flex items-center justify-between gap-2">
              <LanguageSelect value={lang} onValueChange={handleLangChange} />

              <GlassButton
                size="md"
                tint={0.58}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                aria-pressed={!muted}
                onClick={() => setMuted((m) => !m)}
                className="!size-10 !px-0 text-[#4A0D18] data-[glass-tone=dark]:text-[#FFF9F0] data-[glass-tone=light]:text-[#4A0D18]"
              >
                {muted ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="size-[18px]">
                    <path d="M11 5 6 9H2v6h4l5 4V5Z" />
                    <path d="m22 9-6 6M16 9l6 6" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="size-[18px]">
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
                )}
              </GlassButton>
            </div>

            {/* Editorial Vertical Composition */}
            <div className="relative z-10 flex h-full flex-col items-center justify-between px-5 pt-[clamp(86px,13%,118px)] pb-[max(34px,calc(env(safe-area-inset-bottom)+24px))] text-center">
              {/* Top Invocation + Ganesh Crystal Lens + Shrikhand Kankotri Couple Heading */}
              <div className="flex w-full flex-col items-center">
                {guestName && (
                  <p className={`animate-fade-rise font-rasa mb-1.5 rounded-full border border-[#B68438]/35 bg-white/75 px-3.5 py-0.5 text-[14px] font-semibold text-[#6E1A28] backdrop-blur-sm ${langTransitionClass}`}>
                    {t.guestPrefix} {guestName},
                  </p>
                )}

                <p className={`animate-fade-rise font-rasa text-[15.5px] font-bold tracking-[0.10em] text-[#7A2418] ${langTransitionClass}`}>
                  {t.blessing}
                </p>

                <GlassCard
                  tint={0.56}
                  blur={5}
                  className="animate-fade-rise my-[clamp(10px,1.7svh,15px)] flex size-[clamp(76px,10.2svh,86px)] items-center justify-center !rounded-full p-[5px]"
                  style={{ animationDelay: '70ms' }}
                >
                  <img
                    src="./assets/optimized/ganesh.webp"
                    alt="Shree Ganesh"
                    className="h-full w-full rounded-full object-cover shadow-[0_6px_16px_rgba(64,12,20,0.28)]"
                  />
                </GlassCard>

                <p
                  className={`animate-fade-rise font-sans-gu text-[11.5px] font-semibold tracking-[0.20em] text-[#8A2E1A] ${langTransitionClass}`}
                  style={{ animationDelay: '130ms' }}
                >
                  {t.eyebrow1}
                </p>

                {/* Iconic Gujarati Kankotri Calligraphy (Shrikhand) */}
                <h1
                  className={`animate-fade-rise font-kankotri mt-1 text-[clamp(34px,9.4vw,40px)] leading-[1.24] text-[#520A1A] ${langTransitionClass}`}
                  style={{
                    animationDelay: '180ms',
                    textShadow: '0 2px 14px rgba(255,244,226,0.78)',
                  }}
                >
                  {t.groom}{' '}
                  <span className="font-rasa mx-0.5 align-middle text-[0.64em] font-semibold text-[#A85418]">
                    {t.conjunction}
                  </span>{' '}
                  {t.bride}
                </h1>
              </div>

              {/* Frosted Crystal LiquidGlass Card — 3-Part Ceremonial Date & Venue Crest */}
              <GlassCard
                tint={0.60}
                blur={12}
                optics={{ borderColor: '#FFFFFF', borderAlpha: 0.55, borderWidth: 1 }}
                className="animate-fade-rise my-2 w-full px-4 py-[clamp(16px,2.2svh,20px)] text-center"
                style={{ animationDelay: '250ms' }}
              >
                <div className={langTransitionClass}>
                  <p className="font-rasa text-[clamp(15.5px,4.1vw,17px)] leading-[1.56] font-semibold text-[#4F0E1B]">
                    {t.shlokaLine1}
                    <br />
                    {t.shlokaLine2}
                  </p>

                  <div className="mx-auto my-2.5 flex w-36 items-center justify-center gap-2.5 text-[#B87222]">
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#B87222]/65 to-transparent" />
                    <span className="text-[11px]">❈</span>
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#B87222]/65 to-transparent" />
                  </div>

                  {/* 3-Part Ceremonial Kankotri Date & Venue Crest */}
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 px-1 pt-0.5 pb-2">
                    <div className="border-r border-[#B87222]/35 pr-2.5 text-right">
                      <p className="font-sans-gu text-[10.5px] font-semibold text-[#8A4216]">{t.dayCaption}</p>
                      <p className="font-rasa text-[16.5px] leading-tight font-bold text-[#4A0D18]">{t.weekday}</p>
                      <p className="font-sans-gu mt-0.5 text-[10.5px] text-[#7A3424]">{t.tithi}</p>
                    </div>

                    <div className="px-1 text-center">
                      <p className="font-kankotri text-[34px] leading-none text-[#C00E34]">{t.dayNum}</p>
                      <p className="font-sans-gu mt-1 text-[11.5px] font-bold text-[#54101E]">{t.monthYear}</p>
                    </div>

                    <div className="border-l border-[#B87222]/35 pl-2.5 text-left">
                      <p className="font-sans-gu text-[10.5px] font-semibold text-[#8A4216]">{t.venueCaption}</p>
                      <p className="font-rasa text-[16.5px] leading-tight font-bold text-[#4A0D18]">{t.cityShort}</p>
                      <p className="font-sans-gu mt-0.5 text-[10.5px] text-[#7A3424]">{t.areaShort}</p>
                    </div>
                  </div>

                  <div className="mt-1.5 border-t border-[#B87222]/22 pt-2 font-sans-gu text-[11.5px] font-semibold text-[#7A3018]">
                    ✦ &nbsp;{t.kuldeviFull}&nbsp; ✦
                  </div>
                </div>
              </GlassCard>

              {/* Bottom Action Button: Poppy Saturated Ruby XL LiquidGlass Action Button + Paired Liquid Choreography */}
              <div className="animate-fade-rise flex flex-col items-center pb-0.5" style={{ animationDelay: '330ms' }}>
                <GlassActionButton
                  resetKey={resetKey}
                  size="xl"
                  material="clear"
                  tint={0.62}
                  dropletBounce
                  optics={{
                    tintColor: '#C80E36',
                    rim: 1.35,
                    rimWidth: 0.62,
                    reflection: 1.45,
                    fresnel: 1.1,
                    inner: 1.0,
                    caustic: 1.05,
                    refraction: 1.35,
                    dispersion: 0.26,
                    saturation: 1.65,
                    clearBlur: 0.15,
                    clearBlurEdge: 1.0,
                    borderColor: '#FFF8EC',
                    borderAlpha: 0.72,
                    borderWidth: 0.95,
                  }}
                  className="bg-[#C80E36]/80 tracking-[0.02em] text-[#FFFFFF] data-[glass-tone=dark]:text-[#FFFFFF] data-[glass-tone=light]:text-[#FFFFFF]"
                  pendingLabel={t.actionPending}
                  successLabel={t.actionSuccess}
                  onAction={handleOpenAction}
                  sweep={{
                    from: 'center',
                    colors: ROYAL_WAVE,
                    tune: { gather: 600, hold: 0.85, strike: 1.15 },
                    change: handleSweepReveal,
                  }}
                >
                  <span className={`inline-block ${langTransitionClass}`}>{t.actionIdle}</span>
                </GlassActionButton>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
