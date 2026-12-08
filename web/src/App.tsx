import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassCard } from '@/components/liquid-glass/glass-card'
import { LanguageSelect, type LangCode } from '@/components/LanguageSelect'

// Poppy Ruby → Crimson → Rich Gold → Warm Ivory radial wave palette for GlassActionButton sweep
const ROYAL_WAVE = ['#8a0826', '#d9143e', '#f2b854', '#fff6e0'] as const

const COPY: Record<
  LangCode,
  {
    blessing: string
    eyebrow1: string
    eyebrow3: string
    groom: string
    conjunction: string
    bride: string
    shlokaLine1: string
    shlokaLine2: string
    // Card 1 — 3-part Ceremonial Date Crest
    dayCaption: string
    weekday: string
    tithi: string
    dayNum: string
    monthYear: string
    venueCaption: string
    cityShort: string
    areaShort: string
    kuldeviFull: string
    // Card 3 — Nested Glass Pills
    datePill: string
    venuePill: string
    // Action Button
    actionIdle: string
    actionPending: string
    actionSuccess: string
    // First screen (Mangalacharan) after welcome
    firstEyebrow: string
    firstHeading: string
    firstDotDate: string
    scrollHint: string
    replayWelcome: string
    guestPrefix: string
  }
> = {
  gu: {
    blessing: '॥ શ્રી ગણેશાય નમઃ ॥',
    eyebrow1: 'શુભ લગ્ન કંકોત્રી',
    eyebrow3: 'શુભ લગ્ન આમંત્રણ',
    groom: 'આરવ',
    conjunction: 'સંગ',
    bride: 'પ્રિયા',
    shlokaLine1: 'વક્રતુંડ મહાકાય સૂર્યકોટિ સમપ્રભ ।',
    shlokaLine2: 'નિર્વિઘ્નં કુરુ મે દેવ સર્વકાર્યેષુ સર્વદા ॥',
    dayCaption: 'શુભ દિવસ',
    weekday: 'શુક્રવાર',
    tithi: 'મહા સુદ છઠ',
    dayNum: '૧૨',
    monthYear: 'ફેબ્રુઆરી ૨૦૨૭',
    venueCaption: 'શુભ સ્થળ',
    cityShort: 'સુરત',
    areaShort: 'પાલ · અડાજણ',
    kuldeviFull: 'શ્રી ખોડિયાર માતાજીની અસીમ કૃપાથી',
    datePill: '૧૨ ફેબ્રુઆરી ૨૦૨૭ · શુક્રવાર',
    venuePill: 'મંગલમ પેલેસ, સુરત',
    actionIdle: 'કંકોત્રી ખોલો',
    actionPending: 'ખુલી રહી છે',
    actionSuccess: 'પધારો',
    firstEyebrow: 'શુભારંભ',
    firstHeading: '॥ શ્રી ગણેશાય નમઃ ॥',
    firstDotDate: '૧૨ · ૦૨ · ૨૦૨૭',
    scrollHint: 'નીચે સ્ક્રોલ કરો',
    replayWelcome: 'સ્વાગત સ્ક્રીન',
    guestPrefix: 'પ્રિય',
  },
  en: {
    blessing: '॥ SHREE GANESHAYA NAMAH ॥',
    eyebrow1: 'ROYAL WEDDING KANKOTRI',
    eyebrow3: 'WEDDING INVITATION',
    groom: 'Aarav',
    conjunction: 'weds',
    bride: 'Priya',
    shlokaLine1: 'Vakratunda Mahakaya Suryakoti Samaprabha,',
    shlokaLine2: 'Nirvighnam Kuru Me Deva Sarvakaryeshu Sarvada.',
    dayCaption: 'AUSPICIOUS DAY',
    weekday: 'Friday',
    tithi: 'Maha Sud 6',
    dayNum: '12',
    monthYear: 'February 2027',
    venueCaption: 'VENUE',
    cityShort: 'Surat',
    areaShort: 'Pal · Adajan',
    kuldeviFull: 'With the infinite grace of Maa Khodiyar',
    datePill: '12 February 2027 · Friday',
    venuePill: 'Mangalam Palace, Surat',
    actionIdle: 'Open Invitation',
    actionPending: 'Opening',
    actionSuccess: 'Welcome',
    firstEyebrow: 'AUSPICIOUS BEGINNING',
    firstHeading: '॥ Shree Ganeshaya Namah ॥',
    firstDotDate: '12 · 02 · 2027',
    scrollHint: 'Scroll down',
    replayWelcome: 'Welcome screen',
    guestPrefix: 'Dear',
  },
  hi: {
    blessing: '॥ श्री गणेशाय नमः ॥',
    eyebrow1: 'शुभ विवाह पत्रिका',
    eyebrow3: 'शुभ विवाह निमंत्रण',
    groom: 'आरव',
    conjunction: 'संग',
    bride: 'प्रिया',
    shlokaLine1: 'वक्रतुंड महाकाय सूर्यकोटि समप्रभ ।',
    shlokaLine2: 'निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
    dayCaption: 'शुभ दिवस',
    weekday: 'शुक्रवार',
    tithi: 'माघ शुक्ल षष्ठी',
    dayNum: '१२',
    monthYear: 'फ़रवरी २०२७',
    venueCaption: 'शुभ स्थल',
    cityShort: 'सूरत',
    areaShort: 'पाल · अडाजण',
    kuldeviFull: 'श्री खोड़ियार माताजी की असीम कृपा से',
    datePill: '१२ फ़रवरी २०२७ · शुक्रवार',
    venuePill: 'मंगलम पैलेस, सूरत',
    actionIdle: 'निमंत्रण खोलें',
    actionPending: 'खुल रहा है',
    actionSuccess: 'स्वागत है',
    firstEyebrow: 'शुभारंभ',
    firstHeading: '॥ श्री गणेशाय नमः ॥',
    firstDotDate: '१२ · ०२ · २०२७',
    scrollHint: 'नीचे स्क्रॉल करें',
    replayWelcome: 'स्वागत स्क्रीन',
    guestPrefix: 'प्रिय',
  },
}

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
  // 'welcome' -> 'fadeout' (clean fade-out after wave) -> 'first' (clean fade-in of first screen)
  const [phase, setPhase] = useState<'welcome' | 'fadeout' | 'first'>('welcome')
  const [firstIn, setFirstIn] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const timersRef = useRef<number[]>([])
  const langTimerRef = useRef<number | null>(null)

  const guestName = useMemo(() => {
    const raw = new URLSearchParams(window.location.search).get('to')
    if (!raw) return ''
    return raw.replace(/[\u0000-\u001F\u007F<>{}[\]\\`|^]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40)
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
      timersRef.current.forEach((id) => window.clearTimeout(id))
      if (langTimerRef.current) window.clearTimeout(langTimerRef.current)
    }
  }, [])

  const handleOpenAction = useCallback(async () => {
    playSoftBell(muted)
    await wait(550)
    const t1 = window.setTimeout(() => {
      setPhase('fadeout')
    }, 1050)
    const t2 = window.setTimeout(() => {
      setPhase('first')
      requestAnimationFrame(() => setFirstIn(true))
    }, 1450)
    timersRef.current.push(t1, t2)
  }, [muted])

  const handleReplay = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    setFirstIn(false)
    setResetKey((k) => k + 1)
    setPhase('welcome')
  }, [])

  const showWelcome = phase !== 'first'
  const welcomeFadingOut = phase === 'fadeout'
  const firstVisible = phase === 'first' && firstIn

  return (
    <div className="relative flex min-h-dvh w-full items-stretch justify-center overflow-hidden bg-[#18070B]">
      {/* Mobile Invitation Column */}
      <div className="relative h-dvh w-full max-w-[430px] overflow-hidden bg-[#FAF1E2] shadow-[0_0_80px_rgba(0,0,0,0.65)]">
        {/* =================================================================
            FIRST SCREEN AFTER WELCOME: MANGALACHARAN (fades in smoothly)
           ================================================================= */}
        <section
          aria-hidden={!firstVisible}
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            firstVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <img
            src="./assets/optimized/ref_hero_arch.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
            style={{ filter: 'saturate(1.08)' }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 68% 42% at 54% 28%, rgba(255,251,245,0.72) 0%, rgba(255,248,240,0.28) 55%, transparent 100%)',
            }}
          />

          {phase === 'first' && (
            <div className="absolute inset-x-4 top-[max(14px,env(safe-area-inset-top))] z-30 flex items-center justify-between">
              <GlassButton
                size="sm"
                onClick={handleReplay}
                className="text-[#541420]"
                iconPosition="start"
                icon={
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                }
              >
                {t.replayWelcome}
              </GlassButton>

              <GlassButton
                size="sm"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                onClick={() => setMuted((m) => !m)}
                className="!size-10 !px-0 text-[#541420]"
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
          )}

          <div className="relative z-10 flex h-full flex-col items-center justify-between px-8 pt-[clamp(96px,13svh,126px)] pb-[max(26px,calc(env(safe-area-inset-bottom)+18px))] text-center">
            <div className="flex flex-col items-center pl-4">
              <p className="font-sans-gu text-[12px] font-semibold tracking-[0.14em] text-[#7A2430]">{t.firstEyebrow}</p>
              <h2 className="font-rasa mt-1 text-[26px] font-bold text-[#4A0C17]">{t.firstHeading}</h2>

              <div className="my-3.5 size-[98px] overflow-hidden rounded-full border-2 border-[#EBC97C] bg-white/70 p-1 shadow-[0_12px_26px_rgba(74,10,20,0.22)]">
                <img src="./assets/optimized/ganesh.webp" alt="" className="h-full w-full rounded-full object-cover" />
              </div>

              <p className="font-rasa text-[16.5px] leading-[1.62] font-semibold text-[#52131E]">
                {t.shlokaLine1}
                <br />
                {t.shlokaLine2}
              </p>

              <div className="my-2.5 flex w-32 items-center justify-center gap-2 text-[#B68438]">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#B68438]/60 to-transparent" />
                <span className="text-[10px]">✦</span>
                <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#B68438]/60 to-transparent" />
              </div>

              <p className="font-rasa text-[15.5px] font-semibold text-[#6A1A26]">{t.kuldeviFull}</p>
              <p className="font-kankotri mt-1 text-[17px] tracking-[0.10em] text-[#4A0C17]">{t.firstDotDate}</p>
            </div>

            {phase === 'first' && (
              <GlassButton
                material="tinted"
                size="md"
                className="bg-[#5A0E18]/90 text-[#FFF8EC]"
                icon={
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                }
              >
                {t.scrollHint}
              </GlassButton>
            )}
          </div>
        </section>

        {/* =================================================================
            WELCOME / SEAL SCREEN — OPTION 1: SAFFRON & ROSE DAWN LAKE
           ================================================================= */}
        {showWelcome && (
          <section
            aria-label="Wedding Invitation Welcome"
            className={`absolute inset-0 z-20 transition-opacity duration-400 ease-in-out ${
              welcomeFadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            {/* Minimal Saturated Saffron & Rose Dawn Lake Background */}
            <img
              src="./assets/welcome_saffron_dawn.webp"
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(24,8,10,0.16) 0%, transparent 30%, transparent 74%, rgba(36,10,16,0.20) 100%)',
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
            <div className="relative z-10 flex h-full flex-col items-center justify-between px-5 pt-[clamp(96px,14svh,122px)] pb-[max(28px,calc(env(safe-area-inset-bottom)+20px))] text-center">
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
                  tint={0.76}
                  dropletBounce
                  optics={{
                    tintColor: '#C80E36',
                    rim: 2.35,
                    rimWidth: 1.25,
                    reflection: 2.1,
                    fresnel: 2.3,
                    inner: 1.9,
                    caustic: 2.1,
                    refraction: 1.65,
                    dispersion: 0.75,
                    saturation: 1.85,
                    borderColor: '#FFF5E6',
                    borderAlpha: 0.52,
                    borderWidth: 1.15,
                  }}
                  className="bg-[#C80E36]/80 tracking-[0.02em] text-[#FFFFFF] data-[glass-tone=dark]:text-[#FFFFFF] data-[glass-tone=light]:text-[#FFFFFF]"
                  pendingLabel={t.actionPending}
                  successLabel={t.actionSuccess}
                  onAction={handleOpenAction}
                  sweep={{ from: 'center', colors: ROYAL_WAVE, tune: { gather: 650 } }}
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
