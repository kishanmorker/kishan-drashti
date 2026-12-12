// The one piece the owner asked to KEEP from the current app: the welcome "open invitation" button whose press
// gathers the page, then sweeps a glowing liquid wave across the screen (WebGL2 + View Transition) and reveals
// the invitation. Same component and the same press, bend and wave as web/src/App.tsx.
// Since 12 Dec 2026 the owner wants its colours, shape and place to follow each site's theme: pass `theme`
// (all optional; without it the button is the original ruby pill with the royal wave).
import type { CSSProperties, ReactNode } from 'react'
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'
import { playSoftBell } from './kit'

/** Poppy ruby -> crimson -> rich gold -> warm ivory: the current app's sweep palette. */
export const ROYAL_WAVE = ['#8a0826', '#d9143e', '#f2b854', '#fff6e0'] as const

/** A site's look for the button. Colours are CSS colours (hex). */
export interface OpenButtonTheme {
  /** The glass tint and the button's fill colour (default ruby #C80E36). */
  tint?: string
  /** Fill opacity behind the glass, 0..1 (default 0.8). */
  fill?: number
  /** How strongly the glass is tinted, 0..1 (default 0.62). */
  tintAmount?: number
  /** Label (and arrow) colour (default #FFFFFF). Keep ≥ 4.5:1 against the fill. */
  text?: string
  /** Rim line colour and alpha (default warm ivory #FFF8EC at 0.72). */
  rim?: string
  rimAlpha?: number
  /** Corner radius in px for a squarer body (default: a pill). The arrow stays a round droplet. */
  radius?: number
  /** 'xl' (60 px tall, default) or 'lg' (48 px). */
  size?: 'lg' | 'xl'
  /** The sweep's four colours, from the back of the wave to its front: deep, vivid, light, pale. */
  wave?: readonly string[]
  /** Label font family (default: the page's). */
  font?: string
  /** Label letter-spacing in em (default 0.02). */
  tracking?: number
  /** Label weight (default 600). */
  weight?: number
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const hexA = (hex: string, alpha: number) => {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6)
  const n = parseInt(full, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

// The host's own CSS feeds the glass (fill, label colour, corner radius): set through custom properties on a
// wrapper, so no Tailwind class has to be generated per theme.
const THEME_CSS = `
.ob-themed [data-glass-host]{background-color:var(--ob-fill)!important;color:var(--ob-text)!important;letter-spacing:var(--ob-tracking)!important;font-weight:var(--ob-weight)!important}
.ob-themed[data-ob-font] [data-glass-host]{font-family:var(--ob-font)!important}
.ob-themed[data-ob-radius] [data-glass-host]{border-radius:var(--ob-radius)!important}
`

export function OpenButton({
  label = 'કંકોત્રી ખોલો',
  pendingLabel = 'ખુલી રહી છે…',
  successLabel = 'સ્વાગત છે',
  onReveal,
  resetKey,
  muted = false,
  colors,
  theme,
  className = '',
}: {
  label?: ReactNode
  pendingLabel?: ReactNode
  successLabel?: ReactNode
  /** Called inside the sweep at the moment the wave covers the screen: switch your page from welcome to the invitation here. */
  onReveal: () => void
  /** Change it to bring the button back to its idle state (e.g. after "replay welcome"). */
  resetKey?: unknown
  muted?: boolean
  /** Sweep colours (older prop; `theme.wave` does the same). */
  colors?: readonly string[]
  /** The site's look for the button (colours, shape, size, wave). */
  theme?: OpenButtonTheme
  /** Classes for the wrapper (placement). */
  className?: string
}) {
  const t = theme ?? {}
  const tint = t.tint ?? '#C80E36'
  const wave = t.wave ?? colors ?? ROYAL_WAVE
  const vars = {
    '--ob-fill': hexA(tint, t.fill ?? 0.8),
    '--ob-text': t.text ?? '#FFFFFF',
    '--ob-tracking': `${t.tracking ?? 0.02}em`,
    '--ob-weight': String(t.weight ?? 600),
    ...(t.font ? { '--ob-font': t.font } : {}),
    ...(t.radius !== undefined ? { '--ob-radius': `${t.radius}px` } : {}),
  } as CSSProperties
  return (
    <span
      className={`ob-themed inline-flex ${className}`}
      style={vars}
      data-ob-font={t.font ? '' : undefined}
      data-ob-radius={t.radius !== undefined ? '' : undefined}
    >
      <style href="ob-theme" precedence="default">
        {THEME_CSS}
      </style>
      <GlassActionButton
        data-qa="open"
        resetKey={resetKey}
        size={t.size ?? 'xl'}
        material="clear"
        tint={t.tintAmount ?? 0.62}
        dropletBounce
        optics={{
          tintColor: tint,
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
          borderColor: t.rim ?? '#FFF8EC',
          borderAlpha: t.rimAlpha ?? 0.72,
          borderWidth: 0.95,
        }}
        className="bg-[#C80E36]/80 tracking-[0.02em] text-[#FFFFFF] data-[glass-tone=dark]:text-[#FFFFFF] data-[glass-tone=light]:text-[#FFFFFF]"
        pendingLabel={pendingLabel}
        successLabel={successLabel}
        onAction={async () => {
          playSoftBell(muted)
          await wait(450)
        }}
        sweep={{ from: 'center', colors: wave as unknown as string[], tune: { gather: 600, hold: 0.85, strike: 1.15 }, change: onReveal }}
      >
        <span className="inline-block">{label}</span>
      </GlassActionButton>
    </span>
  )
}
