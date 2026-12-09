import { lazy, memo, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassCard } from '@/components/liquid-glass/glass-card'
import { sampleScrollHostTheme, type GlassOptics } from '@/components/liquid-glass/glass-layer'
import { LanguageSelect, type LangCode } from '@/components/LanguageSelect'
import type { ScrollProgressiveBlurHandle } from '@/components/ScrollProgressiveBlur'
import {
  buildIcsDownload,
  COPY,
  formatDigits,
  HASTMELAP_ISO,
  WHATSAPP_NUMBER,
  type EventItem,
  type InvitationCopy,
} from '@/data/invitationData'

const loadScrollProgressiveBlur = () =>
  import('@/components/ScrollProgressiveBlur').then((m) => ({ default: m.ScrollProgressiveBlur }))

const SCENE_ASSETS = [
  './assets/optimized/screen_mangal_M1.webp',
  './assets/optimized/screen_couple_CP2.webp',
  './assets/optimized/screen_date_DT2.webp',
  './assets/optimized/ceremony_haldi.webp',
  './assets/optimized/ceremony_sangeet.webp',
  './assets/optimized/ceremony_satak.webp',
  './assets/optimized/ceremony_lagna_conceptA.webp',
  './assets/optimized/screen_family_FM2.webp',
  './assets/optimized/screen_closing_CL1.webp',
] as const

let prefetched = false
export const prefetchScrollBlur = () => {
  void loadScrollProgressiveBlur()
  if (prefetched || typeof Image === 'undefined') return
  prefetched = true
  // Silently pre-decode all scene backgrounds during Welcome idle so the first scroll stays ~60 FPS
  for (const src of SCENE_ASSETS) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
    img.decode?.().catch(() => {})
  }
}

const LazyScrollProgressiveBlur = lazy(loadScrollProgressiveBlur)

interface InvitationPagesProps {
  visible: boolean
  lang: LangCode
  displayLang: LangCode
  langTransitionClass: string
  muted: boolean
  onLangChange: (next: LangCode) => void
  onToggleMute: () => void
  onReplayWelcome: () => void
}

// Authentic crystal liquidglass.onemorethink.dev optics (explicit light > 0 so GlassCard renders real bevel rim, fresnel, caustics & dispersion)
const CARD_LIGHT_OPTICS: GlassOptics = {
  bendMode: 'edge',
  light: 1.18,
  tintColor: '#FFFDF8',
  borderColor: '#FFFFFF',
  borderAlpha: 0.72,
  borderWidth: 1.1,
  rim: 1.75,
  fresnel: 1.65,
  reflection: 1.55,
  caustic: 1.5,
  refraction: 1.45,
  dispersion: 0.48,
  saturation: 1.5,
}

const CARD_DARK_OPTICS: GlassOptics = {
  bendMode: 'edge',
  light: 1.22,
  tintColor: '#0E132B',
  borderColor: '#FFE8BA',
  borderAlpha: 0.46,
  borderWidth: 1.1,
  rim: 1.95,
  fresnel: 1.85,
  reflection: 1.65,
  caustic: 1.65,
  refraction: 1.5,
  dispersion: 0.56,
  saturation: 1.55,
}

const PILL_LIGHT_OPTICS: GlassOptics = {
  bendMode: 'edge',
  light: 1.2,
  tintColor: '#FFFDF8',
  borderColor: '#FFFFFF',
  borderAlpha: 0.82,
  borderWidth: 1,
  rim: 1.7,
  fresnel: 1.6,
  reflection: 1.5,
  caustic: 1.45,
  refraction: 1.45,
  dispersion: 0.48,
  saturation: 1.55,
}

const PILL_DARK_OPTICS: GlassOptics = {
  bendMode: 'edge',
  light: 1.24,
  tintColor: '#0E142D',
  borderColor: '#FFE8BA',
  borderAlpha: 0.48,
  borderWidth: 1,
  rim: 1.95,
  fresnel: 1.85,
  reflection: 1.65,
  caustic: 1.6,
  refraction: 1.5,
  dispersion: 0.55,
  saturation: 1.6,
}

const SAFFRON_BTN_OPTICS: GlassOptics = {
  tintColor: '#A62218',
  rim: 2.1,
  reflection: 1.95,
  fresnel: 2.0,
  caustic: 1.9,
  refraction: 1.6,
  dispersion: 0.62,
  saturation: 1.7,
  borderColor: '#FFF0DC',
  borderAlpha: 0.55,
  borderWidth: 1.05,
}

const RUBY_BTN_OPTICS: GlassOptics = {
  tintColor: '#C20E36',
  rim: 2.15,
  reflection: 2.0,
  fresnel: 2.05,
  caustic: 1.95,
  refraction: 1.65,
  dispersion: 0.66,
  saturation: 1.75,
  borderColor: '#FFF2DC',
  borderAlpha: 0.54,
  borderWidth: 1.05,
}

const EMERALD_BTN_OPTICS: GlassOptics = {
  tintColor: '#127E3E',
  rim: 2.05,
  reflection: 1.9,
  fresnel: 1.95,
  caustic: 1.8,
  refraction: 1.55,
  dispersion: 0.58,
  saturation: 1.6,
  borderColor: '#E6FFF0',
  borderAlpha: 0.5,
  borderWidth: 1.05,
}

const EQ_BARS = [
  { h: 7, dur: '0.95s', delay: '0s' },
  { h: 12, dur: '0.78s', delay: '0.18s' },
  { h: 8, dur: '1.08s', delay: '0.32s' },
  { h: 14, dur: '0.84s', delay: '0.10s' },
  { h: 9, dur: '0.98s', delay: '0.26s' },
] as const

// Isolated countdown component so the 1s tick never re-renders the rest of the 9-page invitation
const CountdownWidget = memo(function CountdownWidget({
  displayLang,
  units,
  dayOfMessage,
  afterMessage,
}: {
  displayLang: LangCode
  units: InvitationCopy['countdownUnits']
  dayOfMessage: string
  afterMessage: string
}) {
  const compute = useCallback(() => {
    const diff = new Date(HASTMELAP_ISO).getTime() - Date.now()
    if (diff <= 0) {
      return { state: diff < -43200000 ? ('after' as const) : ('today' as const), days: 0, hours: 0, mins: 0, secs: 0 }
    }
    const totalSec = Math.floor(diff / 1000)
    return {
      state: 'upcoming' as const,
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      mins: Math.floor((totalSec % 3600) / 60),
      secs: totalSec % 60,
    }
  }, [])

  const [cd, setCd] = useState(compute)
  useEffect(() => {
    const id = window.setInterval(() => setCd(compute()), 1000)
    return () => window.clearInterval(id)
  }, [compute])

  if (cd.state !== 'upcoming') {
    return (
      <p className="font-rasa mt-4 rounded-2xl bg-white/70 px-4 py-3 text-[16px] font-bold text-[#520A1A]">
        {cd.state === 'today' ? dayOfMessage : afterMessage}
      </p>
    )
  }

  return (
    <div className="mt-4 w-full max-w-[344px]">
      <GlassCard
        tint={0.36}
        blur={3.5}
        backdrop="section"
        optics={CARD_LIGHT_OPTICS}
        className="w-full !rounded-[24px] !border-white/85 !bg-white/62 px-2 py-3 text-center text-[#520A1A] data-[glass-tone=dark]:text-[#520A1A] data-[glass-tone=light]:text-[#520A1A]"
      >
        <div className="grid grid-cols-4 items-center">
          {[
            { val: cd.days, label: units.days },
            { val: String(cd.hours).padStart(2, '0'), label: units.hours },
            { val: String(cd.mins).padStart(2, '0'), label: units.mins },
            { val: String(cd.secs).padStart(2, '0'), label: units.secs },
          ].map((box, idx) => (
            <div key={idx} className={`px-1 py-0.5 ${idx < 3 ? 'border-r border-[#B86B14]/25' : ''}`}>
              <p className="font-kankotri text-[24px] leading-none text-[#C00E34]">
                {formatDigits(box.val, displayLang)}
              </p>
              <p className="font-sans-gu mt-1.5 text-[10.5px] font-bold text-[#6E261C]">{box.label}</p>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  )
})

function Flourish({ dark = false }: { dark?: boolean }) {
  const color = dark ? '#F8D48C' : '#B86B14'
  return (
    <div className="mx-auto my-2 flex w-40 items-center justify-center gap-2.5" style={{ color }}>
      <span
        className="h-px flex-1 opacity-65"
        style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
      />
      <span className="text-[12px]">✳</span>
      <span
        className="h-px flex-1 opacity-65"
        style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
      />
    </div>
  )
}

function PinIcon({ className = 'size-[15px] shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

function CalendarIcon({ className = 'size-[15px] shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  )
}

function ClockIcon({ className = 'size-[15px] shrink-0' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

// Open Cardless Ceremonial Section for Haldi (Pithi), Sangeet / DJ Night, and Satak
function CardlessCeremonySection({
  ev,
  eyebrow,
  coupleLine,
  openMapLabel,
  addToCalendarLabel,
  langTransitionClass,
}: {
  ev: EventItem
  eyebrow: string
  coupleLine: string
  openMapLabel: string
  addToCalendarLabel: string
  langTransitionClass: string
}) {
  const dark = !!ev.dark
  const isSangeet = ev.id === 'sangeet'
  const halo = dark ? 'halo-dark' : 'halo-light'
  const accent = dark ? '#F8D48C' : '#B86B14'

  const handleSaveCalendar = () =>
    buildIcsDownload(
      `${ev.title} ${ev.subtitle}`.trim(),
      ev.startISO,
      ev.endISO,
      `${ev.venueName}, ${ev.address}`,
      `${ev.dressCodeLabel}: ${ev.dressCode}`,
    )

  return (
    <section
      id={`ev-${ev.id}`}
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-start px-5 pb-12 text-center [contain:layout_style_paint]"
      style={{
        paddingTop: isSangeet ? 'clamp(176px, 24svh, 224px)' : 'clamp(142px, 18.5svh, 174px)',
      }}
    >
      <img
        src={ev.bgImage}
        alt=""
        decoding="async"
        data-glass-bg=""
        data-glass-bg-pos="bottom"
        data-glass-theme={dark ? 'dark' : 'light'}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom select-none"
      />

      <div data-reveal="" className={`reveal-card relative z-10 flex w-full max-w-[356px] flex-col items-center ${langTransitionClass}`}>
        <p
          className={`font-sans-gu text-[12px] font-bold tracking-[0.16em] uppercase ${halo}`}
          style={{ color: dark ? '#F8D48C' : ev.id === 'satak' ? '#8E261A' : '#8E3810' }}
        >
          {eyebrow}
        </p>

        <h2
          className={`font-kankotri mt-1 leading-[1.16] ${halo} ${
            isSangeet ? 'text-[clamp(25px,6.8vw,29px)] text-[#FFFDF8]' : 'text-[clamp(38px,10.5vw,44px)] text-[#5A0E16]'
          }`}
        >
          {ev.title}
        </h2>

        <p
          className={`font-rasa mt-0.5 font-bold ${halo} ${
            isSangeet ? 'text-[16.5px] text-[#F8D48C]' : 'text-[18px] text-[#8C3412]'
          }`}
        >
          {ev.subtitle}
        </p>

        {isSangeet && (
          <div aria-hidden className="mt-2 inline-flex h-[14px] items-end gap-[4px]">
            {EQ_BARS.map((b, i) => (
              <span
                key={i}
                className="eq-bar w-[3.2px] rounded-full"
                style={
                  {
                    height: b.h,
                    background: 'linear-gradient(180deg, #FFE4A0, #F2A84B)',
                    boxShadow: '0 0 8px rgba(248,200,110,0.65)',
                    '--eq-dur': b.dur,
                    '--eq-delay': b.delay,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        <Flourish dark={dark} />

        {isSangeet && (
          <p className={`font-rasa mb-1 text-[20px] font-bold text-[#FDE09E] ${halo}`}>{coupleLine}</p>
        )}

        {/* Date & Time */}
        {isSangeet ? (
          <div className={`mt-1 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 font-semibold text-[#FFFDF8] ${halo}`}>
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="size-[14px] shrink-0 text-[#F8D48C]" />
              <span className="font-rasa text-[16.5px]">{ev.dateLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-[14px] shrink-0 text-[#F8D48C]" />
              <span className="font-sans-gu text-[13px]">{ev.timeLabel}</span>
            </span>
          </div>
        ) : (
          <>
            <div className={`mt-1 inline-flex items-center justify-center gap-1.5 font-bold text-[#4E0E18] ${halo}`}>
              <CalendarIcon className="size-[15px] shrink-0 text-[#B86B14]" />
              <span className="font-rasa text-[18px]">{ev.dateLabel}</span>
            </div>
            <div className={`mt-1 inline-flex items-center justify-center gap-1.5 font-semibold text-[#5E1818] ${halo}`}>
              <ClockIcon className="size-[14px] shrink-0 text-[#B86B14]" />
              <span className="font-sans-gu text-[14.5px]">{ev.timeLabel}</span>
            </div>
          </>
        )}

        {/* Venue & Address */}
        <div
          className={`mt-2.5 inline-flex items-center justify-center gap-1.5 font-bold ${halo} ${
            dark ? 'text-[#FFFDF8]' : 'text-[#4E0E18]'
          }`}
        >
          <PinIcon className="size-[15px] shrink-0" />
          <span className="font-rasa text-[17.5px] leading-snug" style={{ color: dark ? '#FFFDF8' : '#4E0E18' }}>
            {ev.venueName}
          </span>
        </div>
        <p
          className={`font-sans-gu mt-0.5 text-[12.5px] font-medium ${halo} ${
            dark ? 'text-[#FFFBF0]/90' : 'text-[#6E2816]'
          }`}
        >
          {ev.address}
        </p>

        {/* Real WebGL2 LiquidGlass Dress-Code Pill */}
        <div className="mt-3.5">
          <GlassCard
            tint={dark ? 0.28 : 0.34}
            blur={3}
            backdrop="section"
            optics={dark ? PILL_DARK_OPTICS : PILL_LIGHT_OPTICS}
            className={`inline-flex items-center justify-center gap-1.5 !rounded-full px-4 py-1.5 font-sans-gu text-[12px] font-semibold ${
              dark
                ? '!border-[#FFE8BA]/40 !bg-[#0E142D]/52 text-[#FFFDF8] data-[glass-tone=dark]:text-[#FFFDF8] data-[glass-tone=light]:text-[#FFFDF8]'
                : '!border-white/85 !bg-white/70 text-[#4E0E18] data-[glass-tone=dark]:text-[#4E0E18] data-[glass-tone=light]:text-[#4E0E18]'
            }`}
          >
            <span style={{ color: accent }}>☆</span>
            <span>
              {ev.dressCodeLabel} : {ev.dressCode}
            </span>
          </GlassCard>
        </div>

        {/* Dual Side-by-Side Real WebGL2 LiquidGlass Action Pills */}
        <div className="mt-3 grid w-full max-w-[344px] grid-cols-2 gap-2.5">
          <GlassButton
            size="md"
            material="clear"
            tint={0.52}
            backdrop="section"
            optics={dark ? RUBY_BTN_OPTICS : SAFFRON_BTN_OPTICS}
            onClick={() => window.open(ev.mapUrl, '_blank', 'noopener,noreferrer')}
            className={`h-[43px] w-full justify-center px-3 text-[13px] font-bold text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-white ${
              dark ? '!bg-[#B80E32]/88' : '!bg-[#9E2218]/88'
            }`}
            iconPosition="start"
            icon={<PinIcon className="size-[14px]" />}
          >
            {openMapLabel} ›
          </GlassButton>

          <GlassButton
            size="md"
            material="clear"
            tint={dark ? 0.26 : 0.3}
            backdrop="section"
            optics={dark ? PILL_DARK_OPTICS : PILL_LIGHT_OPTICS}
            onClick={handleSaveCalendar}
            className={`h-[43px] w-full justify-center px-2.5 text-[12.5px] font-bold ${
              dark
                ? '!border-[#FFE8BA]/40 !bg-[#0E142D]/55 text-[#FFFDF8] data-[glass-tone=dark]:text-[#FFFDF8] data-[glass-tone=light]:text-[#FFFDF8]'
                : '!border-white/85 !bg-white/72 text-[#54101B] data-[glass-tone=dark]:text-[#54101B] data-[glass-tone=light]:text-[#54101B]'
            }`}
            iconPosition="start"
            icon={<CalendarIcon className="size-[14px]" />}
          >
            {addToCalendarLabel}
          </GlassButton>
        </div>
      </div>
    </section>
  )
}

// Concept A — Editorial Floating Glass over Illustrated Mandap & Couple (Shubh Lagna)
function ShubhLagnaConceptASection({
  ev,
  eyebrow,
  coupleLine,
  openMapLabel,
  calendarShortLabel,
  langTransitionClass,
}: {
  ev: EventItem
  eyebrow: string
  coupleLine: string
  openMapLabel: string
  calendarShortLabel: string
  langTransitionClass: string
}) {
  const [showDressCode, setShowDressCode] = useState(false)

  const handleSaveCalendar = () =>
    buildIcsDownload(
      `${ev.title} ${ev.subtitle}`.trim(),
      ev.startISO,
      ev.endISO,
      `${ev.venueName}`,
      `${ev.dressCodeLabel}: ${ev.dressCode}`,
    )

  return (
    <section
      id="ev-lagna"
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-start px-4 pb-10 text-center [contain:layout_style_paint]"
      style={{ paddingTop: 'clamp(74px, 9.2svh, 96px)' }}
    >
      {/* Pre-baked single-layer Concept A illustrated Mandap + Couple scene */}
      <img
        src={ev.bgImage}
        alt=""
        decoding="async"
        data-glass-bg=""
        data-glass-bg-pos="bottom"
        data-glass-theme="dark"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom select-none"
      />

      <div data-reveal="" className={`reveal-card relative z-10 flex w-full max-w-[366px] flex-col items-center ${langTransitionClass}`}>
        <p className="font-sans-gu halo-dark text-[11px] font-semibold tracking-[0.14em] text-[#F4D092] uppercase">
          {eyebrow}
        </p>

        <h2 className="font-kankotri halo-dark mt-1 text-[clamp(30px,8vw,34px)] leading-tight text-[#FFFDF8]">
          {ev.title}
        </h2>

        <p className="font-rasa halo-dark mt-0.5 text-[15.5px] font-semibold text-[#F6D59B]">
          {coupleLine} &nbsp;·&nbsp; {ev.dateLabel}
        </p>

        <p className="font-sans-gu halo-dark mt-0.5 text-[12px] text-[#FFF8EE]/85">{ev.venueName}</p>

        {/* Concept A: Sleek Real WebGL2 Crystal GlassCard for the 4 Muhurat Timings */}
        {ev.subTimings && (
          <div className="mt-3.5 w-full">
            <GlassCard
              tint={0.34}
              blur={3.5}
              backdrop="section"
              optics={CARD_DARK_OPTICS}
              className="w-full !rounded-[24px] !border-[#FFE8BA]/40 !bg-[#0B1024]/52 px-2 py-3 text-center text-[#FFFDF8] data-[glass-tone=dark]:text-[#FFFDF8] data-[glass-tone=light]:text-[#FFFDF8]"
            >
              <div className="grid grid-cols-4 items-center">
                {ev.subTimings.map((st, idx) => (
                  <div
                    key={idx}
                    className={`px-1 py-0.5 ${idx < ev.subTimings!.length - 1 ? 'border-r border-white/18' : ''}`}
                  >
                    <p className="font-sans-gu text-[10.5px] leading-tight font-semibold text-[#F4D092]">{st.label}</p>
                    <p className="font-sans-gu mt-1 text-[12px] leading-tight font-semibold text-white">{st.time}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        )}

        {/* Concept A: 100% Real WebGL2 LiquidGlass Action Row (Venue + Calendar + Star Orb) cleanly above Mandap dome */}
        <div className="mt-3 flex items-center justify-center gap-2">
          <GlassButton
            size="md"
            material="clear"
            tint={0.54}
            backdrop="section"
            optics={RUBY_BTN_OPTICS}
            onClick={() => window.open(ev.mapUrl, '_blank', 'noopener,noreferrer')}
            className="h-[42px] !bg-[#9E1634]/88 px-4 text-[13px] font-bold text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-white"
            iconPosition="start"
            icon={<PinIcon className="size-[14px]" />}
          >
            {openMapLabel}
          </GlassButton>

          <GlassButton
            size="md"
            material="clear"
            tint={0.28}
            backdrop="section"
            optics={PILL_DARK_OPTICS}
            onClick={handleSaveCalendar}
            className="h-[42px] !border-[#FFE8BA]/40 !bg-[#0C1228]/55 px-4 text-[13px] font-semibold text-[#FFFBF2] data-[glass-tone=dark]:text-[#FFFBF2] data-[glass-tone=light]:text-[#FFFBF2]"
            iconPosition="start"
            icon={<CalendarIcon className="size-[14px]" />}
          >
            {calendarShortLabel}
          </GlassButton>

          <GlassButton
            size="md"
            material="clear"
            tint={0.28}
            backdrop="section"
            optics={PILL_DARK_OPTICS}
            aria-label={`${ev.dressCodeLabel}: ${ev.dressCode}`}
            aria-expanded={showDressCode}
            onClick={() => setShowDressCode((prev) => !prev)}
            className="!size-[42px] !px-0 !border-[#FFE8BA]/40 !bg-[#0C1228]/55 text-[#F8DDB0] data-[glass-tone=dark]:text-[#F8DDB0] data-[glass-tone=light]:text-[#F8DDB0]"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className="size-[17px]">
              <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z" />
            </svg>
          </GlassButton>
        </div>

        {/* Optional expandable dress-code pill when star orb is tapped */}
        {showDressCode && (
          <div className="animate-fade-rise mt-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFE8BA]/38 bg-[#0C1228]/78 px-3.5 py-1 font-sans-gu text-[11.5px] font-semibold text-[#F8DDB0] backdrop-blur-md">
              <span>☆</span>
              <span>
                {ev.dressCodeLabel} : {ev.dressCode}
              </span>
            </span>
          </div>
        )}
      </div>
    </section>
  )
}

export function InvitationPages({
  visible,
  lang,
  displayLang,
  langTransitionClass,
  muted,
  onLangChange,
  onToggleMute,
  onReplayWelcome,
}: InvitationPagesProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const blurHandleRef = useRef<ScrollProgressiveBlurHandle | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)
  const topBarRef = useRef<HTMLDivElement | null>(null)
  const [copiedToast, setCopiedToast] = useState(false)

  const t = COPY[displayLang]

  // Reset scroll to top & observe chapters for living scroll-reveal entrance transitions
  useEffect(() => {
    const scroller = scrollRef.current
    const content = contentRef.current
    if (!visible || !scroller || !content) return

    scroller.scrollTop = 0
    const cards = Array.from(content.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!('IntersectionObserver' in window)) {
      cards.forEach((c) => c.setAttribute('data-inview', 'true'))
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.setAttribute('data-inview', 'true')
          } else if (en.boundingClientRect.top > scroller.clientHeight * 0.92) {
            en.target.removeAttribute('data-inview')
          }
        }
      },
      { root: scroller, threshold: 0.12 },
    )
    cards.forEach((c) => io.observe(c))

    // Lightweight adaptive light/dark tone for the frosted top bar (< 0.05 ms, zero React re-renders)
    let lastToneAt = 0
    let toneSettleTimer = 0
    const syncTopBarTone = () => {
      const bar = topBarRef.current
      if (!bar) return
      const theme = sampleScrollHostTheme(scroller, 36)
      if (theme && bar.dataset.topTone !== theme) {
        bar.dataset.topTone = theme
      }
    }
    const onScrollTone = () => {
      const now = performance.now()
      clearTimeout(toneSettleTimer)
      toneSettleTimer = window.setTimeout(syncTopBarTone, 110)
      if (now - lastToneAt >= 90) {
        lastToneAt = now
        syncTopBarTone()
      }
    }
    syncTopBarTone()
    scroller.addEventListener('scroll', onScrollTone, { passive: true })

    return () => {
      io.disconnect()
      clearTimeout(toneSettleTimer)
      scroller.removeEventListener('scroll', onScrollTone)
    }
  }, [visible])

  const handleReadyBlur = useCallback((h: ScrollProgressiveBlurHandle | null) => {
    blurHandleRef.current = h
  }, [])

  const handleScrollProgress = useCallback((p: number) => {
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`
    }
  }, [])

  const scrollToTarget = useCallback((target: string | number) => {
    if (blurHandleRef.current) {
      blurHandleRef.current.scrollTo(target)
      return
    }
    const scroller = scrollRef.current
    if (!scroller) return
    if (typeof target === 'number') {
      scroller.scrollTo({ top: target, behavior: 'smooth' })
    } else {
      const el = scroller.querySelector<HTMLElement>(target)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
  }, [])

  const handleShare = useCallback(async () => {
    const shareUrl = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: t.shareTitle, text: t.shareText, url: shareUrl })
        return
      }
    } catch {
      // User cancelled or share unavailable — fall back to clipboard
    }
    try {
      await navigator.clipboard.writeText(`${t.shareText}\n${shareUrl}`)
      setCopiedToast(true)
      setTimeout(() => setCopiedToast(false), 2400)
    } catch {
      // Clipboard blocked
    }
  }, [t.shareText, t.shareTitle])

  const whatsappHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t.whatsappGreeting)}`

  return (
    <div
      aria-hidden={!visible}
      className={`absolute inset-0 overflow-hidden bg-[#FAF1E2] ${
        visible ? 'z-20 opacity-100' : 'pointer-events-none z-0 opacity-0'
      }`}
    >
      {/* Compact 64px Top & Bottom Scroll-Driven Progressive Blur Lenses */}
      {visible && (
        <Suspense fallback={null}>
          <LazyScrollProgressiveBlur
            active={visible}
            scrollRef={scrollRef}
            contentRef={contentRef}
            onReadyHandle={handleReadyBlur}
            onScrollProgress={handleScrollProgress}
          />
        </Suspense>
      )}

      {/* Thin Golden Scroll Progress Indicator at top edge */}
      {visible && (
        <div
          aria-hidden
          data-glass-skip=""
          className="pointer-events-none absolute inset-x-0 top-0 z-40 h-[2.5px] bg-black/10"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#C80E36] via-[#F2B854] to-[#FFF2C8]"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      )}

      {/* Floating Top Bar — Pure Lightweight Adaptive Frosted Glass on Scrollable Pages (zero WebGL overhead) */}
      {visible && (
        <div
          ref={topBarRef}
          data-top-tone="light"
          data-glass-skip=""
          className="absolute inset-x-3.5 top-[max(12px,env(safe-area-inset-top))] z-30 flex items-center justify-between gap-2 will-change-transform [transform:translateZ(0)]"
        >
          <button
            type="button"
            onClick={onReplayWelcome}
            className="frosted-top-pill inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold outline-none select-none focus-visible:ring-2 focus-visible:ring-[#FFF4DC]/60"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[15px] shrink-0">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>{t.replayWelcome}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <LanguageSelect variant="frosted" value={lang} onValueChange={onLangChange} />

            <button
              type="button"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              onClick={onToggleMute}
              className="frosted-top-pill inline-flex size-10 cursor-pointer items-center justify-center rounded-full outline-none select-none focus-visible:ring-2 focus-visible:ring-[#FFF4DC]/60"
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
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Invitation Pages Container */}
      <div
        ref={scrollRef}
        data-glass-scroll-host=""
        className="no-scrollbar relative z-10 h-full w-full overflow-x-hidden overflow-y-auto overscroll-y-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div ref={contentRef} className="relative w-full">
          {/* PAGE 1: MANGALACHARAN (M1 — Banyan Sanctum & Brass Deepstambh) */}
          <section
            id="ch-mangalacharan"
            className="relative flex min-h-[100svh] w-full flex-col items-center justify-start px-6 pb-12 text-center [contain:layout_style_paint]"
            style={{ paddingTop: 'clamp(92px, 12.2svh, 120px)' }}
          >
            <img
              src="./assets/optimized/screen_mangal_M1.webp"
              alt=""
              data-glass-bg=""
              data-glass-bg-pos="bottom"
              data-glass-theme="light"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom select-none"
            />

            <div className={`relative z-10 flex w-full max-w-[344px] flex-col items-center ${langTransitionClass}`}>
              <p className="font-sans-gu halo-light text-[12px] font-bold tracking-[0.18em] text-[#8A2C16] uppercase">
                {t.firstEyebrow}
              </p>
              <h2 className="font-rasa halo-light mt-1 text-[clamp(24px,6.4vw,27px)] font-bold text-[#4E0C17]">
                {t.firstHeading}
              </h2>

              <div className="animate-halo-breathe my-3 size-[clamp(80px,11svh,94px)] overflow-hidden rounded-full border-2 border-[#E8C170] bg-white/82 p-1">
                <img src="./assets/optimized/ganesh.webp" alt="Shree Ganesh" className="h-full w-full rounded-full object-cover" />
              </div>

              <p className="font-rasa halo-light text-[clamp(15.5px,4.1vw,17px)] leading-[1.6] font-semibold text-[#52131E]">
                {t.shlokaLine1}
                <br />
                {t.shlokaLine2}
              </p>

              <Flourish />

              <p className="font-rasa halo-light text-[15.5px] font-bold text-[#6A1A26]">{t.kuldeviFull}</p>
              <p className="font-kankotri halo-light mt-1 text-[17.5px] tracking-[0.10em] text-[#4A0C17]">{t.firstDotDate}</p>

              {visible && (
                <div className="mt-6">
                  <GlassButton
                    size="md"
                    material="clear"
                    tint={0.52}
                    backdrop="section"
                    optics={RUBY_BTN_OPTICS}
                    onClick={() => scrollToTarget('#ch-couple')}
                    className="!bg-[#A81032]/88 text-[#FFF9F0] data-[glass-tone=dark]:text-[#FFF9F0] data-[glass-tone=light]:text-[#FFF9F0]"
                    icon={
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="animate-bounce">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    }
                  >
                    <span className={langTransitionClass}>{t.scrollHint}</span>
                  </GlassButton>
                </div>
              )}
            </div>
          </section>

          {/* PAGES 2–9: MOUNTED ONCE INVITATION OPENS */}
          {visible && (
            <>
              {/* PAGE 2: COUPLE & FAMILIES (CP2 — Banarasi Silk Canopy & Twin Royal Swans) */}
              <section
                id="ch-couple"
                className="relative flex min-h-[100svh] w-full flex-col items-center justify-start px-5 pb-12 text-center [contain:layout_style_paint]"
                style={{ paddingTop: 'clamp(92px, 12svh, 114px)' }}
              >
                <img
                  src="./assets/optimized/screen_couple_CP2.webp"
                  alt=""
                  decoding="async"
                  data-glass-bg=""
                  data-glass-bg-pos="bottom"
                  data-glass-theme="dark"
                  className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom select-none"
                />

                <div data-reveal="" className={`reveal-card relative z-10 flex w-full max-w-[340px] flex-col items-center ${langTransitionClass}`}>
                  <p className="font-sans-gu halo-light text-[11.5px] font-bold tracking-[0.20em] text-[#8E261A] uppercase">
                    {t.coupleEyebrow}
                  </p>
                  <h2 className="font-rasa halo-light mt-0.5 text-[24px] font-bold text-[#4E0D18]">{t.coupleHeading}</h2>

                  <Flourish />

                  {/* Groom Crest — Real WebGL2 LiquidGlass */}
                  <GlassCard
                    tint={0.4}
                    blur={3.5}
                    backdrop="section"
                    optics={CARD_LIGHT_OPTICS}
                    className="mt-1 w-full !rounded-[24px] !border-white/85 !bg-white/70 px-4 py-3 text-center text-[#4A0D18] data-[glass-tone=dark]:text-[#4A0D18] data-[glass-tone=light]:text-[#4A0D18]"
                  >
                    <p className="font-kankotri text-[28px] leading-tight text-[#540A1A]">
                      <span className="font-rasa mr-1.5 text-[17px] font-bold text-[#A85418]">{t.groomPrefix}</span>
                      {t.groomFull}
                    </p>
                    <p className="font-sans-gu mt-0.5 text-[10.5px] font-bold tracking-[0.14em] text-[#8E4418] uppercase">
                      {t.groomParentsLabel}
                    </p>
                    <p className="font-rasa mt-0.5 text-[15.5px] font-bold text-[#4A0D18]">{t.groomParents}</p>
                    <p className="font-sans-gu mt-0.5 text-[11px] text-[#703020]">{t.groomGrandparents}</p>
                    <p className="font-sans-gu mt-0.5 text-[11px] font-semibold text-[#8A3A1A]">{t.groomPlace}</p>
                  </GlassCard>

                  <div className="my-2 flex items-center justify-center gap-2.5">
                    <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#B87222]/65" />
                    <span className="font-rasa rounded-full border border-white/80 bg-white/70 px-3.5 py-0.5 text-[14.5px] font-bold text-[#9E3814] shadow-sm backdrop-blur-md">
                      {t.conjunction}
                    </span>
                    <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#B87222]/65" />
                  </div>

                  {/* Bride Crest — Real WebGL2 LiquidGlass */}
                  <GlassCard
                    tint={0.4}
                    blur={3.5}
                    backdrop="section"
                    optics={CARD_LIGHT_OPTICS}
                    className="w-full !rounded-[24px] !border-white/85 !bg-white/70 px-4 py-3 text-center text-[#4A0D18] data-[glass-tone=dark]:text-[#4A0D18] data-[glass-tone=light]:text-[#4A0D18]"
                  >
                    <p className="font-kankotri text-[28px] leading-tight text-[#540A1A]">
                      <span className="font-rasa mr-1.5 text-[17px] font-bold text-[#A85418]">{t.bridePrefix}</span>
                      {t.brideFull}
                    </p>
                    <p className="font-sans-gu mt-0.5 text-[10.5px] font-bold tracking-[0.14em] text-[#8E4418] uppercase">
                      {t.brideParentsLabel}
                    </p>
                    <p className="font-rasa mt-0.5 text-[15.5px] font-bold text-[#4A0D18]">{t.brideParents}</p>
                    <p className="font-sans-gu mt-0.5 text-[11px] text-[#703020]">{t.brideGrandparents}</p>
                    <p className="font-sans-gu mt-0.5 text-[11px] font-semibold text-[#8A3A1A]">{t.bridePlace}</p>
                  </GlassCard>

                  <p className="font-rasa halo-light mt-3 max-w-[320px] text-[14px] leading-snug font-bold text-[#621824]">
                    {t.coupleClosingLine}
                  </p>
                </div>
              </section>

              {/* PAGE 3: SHUBH DIN & LIVE HASTMELAP COUNTDOWN (DT2 — Royal Shehnai & Sunrise Ramparts) */}
              <section
                id="ch-date"
                className="relative flex min-h-[100svh] w-full flex-col items-center justify-start px-5 pb-12 text-center [contain:layout_style_paint]"
                style={{ paddingTop: 'clamp(108px, 14svh, 136px)' }}
              >
                <img
                  src="./assets/optimized/screen_date_DT2.webp"
                  alt=""
                  decoding="async"
                  data-glass-bg=""
                  data-glass-bg-pos="bottom"
                  data-glass-theme="light"
                  className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom select-none"
                />

                <div data-reveal="" className={`reveal-card relative z-10 flex w-full max-w-[344px] flex-col items-center ${langTransitionClass}`}>
                  <p className="font-sans-gu halo-light text-[12px] font-bold tracking-[0.20em] text-[#8E3016] uppercase">
                    {t.dateEyebrow}
                  </p>
                  <h2 className="font-kankotri halo-light mt-1 text-[clamp(32px,8.8vw,36px)] leading-tight text-[#540A1A]">
                    {t.dateHeading}
                  </h2>
                  <p className="font-rasa halo-light mt-1 text-[16px] font-bold text-[#7A3018]">{t.dateTithiFull}</p>

                  <Flourish />

                  <p className="font-rasa halo-light text-[22.5px] font-bold text-[#4E0C18]">{t.dateBigLine}</p>
                  <p className="font-sans-gu halo-light mt-1 text-[14px] font-bold text-[#A82418]">{t.hastmelapNote}</p>

                  <CountdownWidget
                    displayLang={displayLang}
                    units={t.countdownUnits}
                    dayOfMessage={t.dayOfMessage}
                    afterMessage={t.afterMessage}
                  />

                  <div className="mt-5 flex justify-center">
                    <GlassButton
                      size="md"
                      material="clear"
                      tint={0.52}
                      backdrop="section"
                      optics={RUBY_BTN_OPTICS}
                      onClick={() =>
                        buildIcsDownload(
                          t.shareTitle,
                          '2027-02-12T17:30:00+05:30',
                          '2027-02-12T22:30:00+05:30',
                          'Mangalam Palace & Party Plot, Pal - Adajan, Surat',
                          t.shareText,
                        )
                      }
                      className="!bg-[#C80E36]/88 text-[#FFFFFF] data-[glass-tone=dark]:text-[#FFFFFF] data-[glass-tone=light]:text-[#FFFFFF]"
                      iconPosition="start"
                      icon={<CalendarIcon />}
                    >
                      {t.addToCalendar}
                    </GlassButton>
                  </div>
                </div>
              </section>

              {/* PAGES 4–7: HALDI, SANGEET DJ NIGHT, SATAK (CARDLESS CEREMONIAL) + SHUBH LAGNA (CONCEPT A) */}
              {t.events.map((ev) =>
                ev.id === 'lagna' ? (
                  <ShubhLagnaConceptASection
                    key={ev.id}
                    ev={ev}
                    eyebrow={t.lagnaEyebrow}
                    coupleLine={t.coupleLine}
                    openMapLabel={t.openMap}
                    calendarShortLabel={t.calendarShort}
                    langTransitionClass={langTransitionClass}
                  />
                ) : (
                  <CardlessCeremonySection
                    key={ev.id}
                    ev={ev}
                    eyebrow={ev.id === 'sangeet' ? t.sangeetEyebrow : t.eventsEyebrow}
                    coupleLine={t.coupleLine}
                    openMapLabel={t.openMap}
                    addToCalendarLabel={t.addToCalendar}
                    langTransitionClass={langTransitionClass}
                  />
                ),
              )}

              {/* PAGE 8: HOST FAMILIES, MOSAL & BAL TAHUKO (FM2 — Ashoka Garden & Bandhani Mosal) */}
              <section
                id="ch-family"
                className="relative flex min-h-[100svh] w-full flex-col items-center justify-start px-5 pb-12 text-center [contain:layout_style_paint]"
                style={{ paddingTop: 'clamp(84px, 10.6svh, 106px)' }}
              >
                <img
                  src="./assets/optimized/screen_family_FM2.webp"
                  alt=""
                  decoding="async"
                  data-glass-bg=""
                  data-glass-bg-pos="bottom"
                  data-glass-theme="light"
                  className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom select-none"
                />

                <div data-reveal="" className={`reveal-card relative z-10 flex w-full max-w-[344px] flex-col items-center ${langTransitionClass}`}>
                  <p className="font-sans-gu halo-light text-[11.5px] font-bold tracking-[0.20em] text-[#8E3416] uppercase">
                    {t.familyEyebrow}
                  </p>
                  <h2 className="font-kankotri halo-light mt-0.5 text-[30px] leading-tight text-[#540A1A]">
                    {t.familyHeading}
                  </h2>

                  <Flourish />

                  <div className="halo-light w-full px-1">
                    <p className="font-sans-gu text-[11px] font-bold tracking-[0.14em] text-[#A84214] uppercase">
                      {t.nimantrakTitle}
                    </p>
                    {t.nimantrak.map((line, i) => (
                      <p key={i} className="font-rasa mt-0.5 text-[16px] font-bold text-[#4A0D18]">
                        {line}
                      </p>
                    ))}
                  </div>

                  <span className="my-2 h-px w-24 bg-gradient-to-r from-transparent via-[#B86B14]/50 to-transparent" />

                  <div className="halo-light w-full px-1">
                    <p className="font-sans-gu text-[11px] font-bold tracking-[0.14em] text-[#A84214] uppercase">
                      {t.darshanabhilashiTitle}
                    </p>
                    {t.darshanabhilashi.map((line, i) => (
                      <p key={i} className="font-rasa mt-0.5 text-[15.5px] font-bold text-[#4A0D18]">
                        {line}
                      </p>
                    ))}
                  </div>

                  <span className="my-2 h-px w-24 bg-gradient-to-r from-transparent via-[#B86B14]/50 to-transparent" />

                  <div className="halo-light w-full px-1">
                    <p className="font-sans-gu text-[11px] font-bold tracking-[0.14em] text-[#A84214] uppercase">
                      {t.mosalTitle}
                    </p>
                    {t.mosal.map((line, i) => (
                      <p key={i} className="font-rasa mt-0.5 text-[15.5px] font-bold text-[#4A0D18]">
                        {line}
                      </p>
                    ))}
                  </div>

                  {/* Bal Tahuko — Compact Real WebGL2 LiquidGlass Pill-Card */}
                  <div className="mt-3 w-full max-w-[336px]">
                    <GlassCard
                      tint={0.38}
                      blur={3.5}
                      backdrop="section"
                      optics={CARD_LIGHT_OPTICS}
                      className="w-full !rounded-[22px] !border-white/85 !bg-white/72 px-4 py-2.5 text-center text-[#520A1A] data-[glass-tone=dark]:text-[#520A1A] data-[glass-tone=light]:text-[#520A1A]"
                    >
                      <p className="font-sans-gu text-[11px] font-bold tracking-[0.16em] text-[#B81434] uppercase">
                        ✦ {t.tahukoTitle} ✦
                      </p>
                      <p className="font-rasa mt-0.5 text-[16px] font-bold text-[#520A1A]">{t.tahukoMessage}</p>
                      <p className="font-sans-gu mt-0.5 text-[11.5px] font-semibold text-[#8A3618]">{t.tahukoNames}</p>
                    </GlassCard>
                  </div>
                </div>
              </section>

              {/* PAGE 9: CLOSING, ASHIRVAD, WHATSAPP RSVP & SHARE (CL1 — Moonlit Valley Sky-Lantern Release) */}
              <section
                id="ch-closing"
                className="relative flex min-h-[100svh] w-full flex-col items-center justify-start px-5 pb-[max(72px,calc(env(safe-area-inset-bottom)+56px))] text-center [contain:layout_style_paint]"
                style={{ paddingTop: 'clamp(108px, 14svh, 136px)' }}
              >
                <img
                  src="./assets/optimized/screen_closing_CL1.webp"
                  alt=""
                  decoding="async"
                  data-glass-bg=""
                  data-glass-bg-pos="bottom"
                  data-glass-theme="dark"
                  className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-bottom select-none"
                />

                <div data-reveal="" className={`reveal-card relative z-10 flex w-full max-w-[332px] flex-col items-center ${langTransitionClass}`}>
                  <p className="font-sans-gu halo-dark text-[12px] font-semibold tracking-[0.20em] text-[#F8D48C] uppercase">
                    {t.closingEyebrow}
                  </p>
                  <h2 className="font-kankotri halo-dark mt-1 text-[clamp(36px,9.5vw,42px)] leading-tight text-[#FFFDF8]">
                    {t.closingHeading}
                  </h2>

                  <p className="font-kankotri halo-dark mt-0.5 text-[24px] text-[#FDE09E]">
                    {t.groom}{' '}
                    <span className="font-rasa mx-0.5 text-[18px] font-semibold text-[#F8C87A]">{t.conjunction}</span>{' '}
                    {t.bride}
                  </p>

                  <Flourish dark />

                  <p className="font-rasa halo-dark max-w-[318px] text-[17.5px] leading-snug font-bold text-[#FFFDF8]">
                    {t.closingBlessing}
                  </p>
                  <p className="font-sans-gu halo-dark mt-1.5 max-w-[312px] text-[13px] leading-relaxed text-[#FFF8EE]/88">
                    {t.closingInvitation}
                  </p>

                  <div className="mt-5 flex w-full max-w-[308px] flex-col items-center gap-2.5">
                    <GlassButton
                      size="lg"
                      material="clear"
                      tint={0.52}
                      backdrop="section"
                      optics={EMERALD_BTN_OPTICS}
                      onClick={() => window.open(whatsappHref, '_blank', 'noopener,noreferrer')}
                      className="h-[44px] w-full justify-center !bg-[#15803D]/88 text-[#FFFFFF] data-[glass-tone=dark]:text-[#FFFFFF] data-[glass-tone=light]:text-[#FFFFFF]"
                      iconPosition="start"
                      icon={
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                        </svg>
                      }
                    >
                      {t.rsvpWhatsapp}
                    </GlassButton>

                    <GlassButton
                      size="lg"
                      material="clear"
                      tint={0.52}
                      backdrop="section"
                      optics={RUBY_BTN_OPTICS}
                      onClick={handleShare}
                      className="h-[44px] w-full justify-center !bg-[#C80E36]/88 text-[#FFFFFF] data-[glass-tone=dark]:text-[#FFFFFF] data-[glass-tone=light]:text-[#FFFFFF]"
                      iconPosition="start"
                      icon={
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="18" cy="5" r="3" />
                          <circle cx="6" cy="12" r="3" />
                          <circle cx="18" cy="19" r="3" />
                          <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
                        </svg>
                      }
                    >
                      {copiedToast ? t.sharedToast : t.shareInvite}
                    </GlassButton>

                    <GlassButton
                      size="md"
                      material="clear"
                      tint={0.28}
                      backdrop="section"
                      optics={PILL_DARK_OPTICS}
                      onClick={() => scrollToTarget(0)}
                      className="h-[40px] w-full justify-center !bg-[#0E142D]/55 text-[#FFFDF8] data-[glass-tone=dark]:text-[#FFFDF8] data-[glass-tone=light]:text-[#FFFDF8]"
                      iconPosition="start"
                      icon={
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m18 15-6-6-6 6" />
                        </svg>
                      }
                    >
                      {t.backToTop}
                    </GlassButton>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
