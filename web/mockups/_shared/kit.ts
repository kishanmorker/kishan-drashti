// Shared helpers for the Dec 2026 redesign mockups (web/mockups/<id>/). Content comes from @/data/invitationData
// (placeholder couple Aarav & Priya, February 2027 dates); images from web/public/mockup-assets (see manifest.json).

/** URL of an image in web/public/mockup-assets that works in dev (/mockups/x/) and under a sub-path (GitHub Pages). */
export function asset(file: string): string {
  const path = typeof location !== 'undefined' ? location.pathname : '/'
  const i = path.indexOf('/mockups/')
  const root = i >= 0 ? path.slice(0, i + 1) : '/'
  return `${root}mockup-assets/${file}`
}

/** The owner's couple art (11 Dec 2026, Nano Banana 3, transparent PNGs), in three styles:
 *  1 = polished semi-realistic illustration (default: the owner's pick for now), 2 = soft watercolour,
 *  3 = photoreal (the look the owner wants in the end, later made from their own photos).
 *  Add ?style=2 or ?style=3 to any mockup URL to switch the whole page. */
export const COUPLE_STYLE: 1 | 2 | 3 = (() => {
  try {
    const v = new URLSearchParams(location.search).get('style')
    return v === '2' ? 2 : v === '3' ? 3 : 1
  } catch {
    return 1
  }
})()
const S = `couple_s${COUPLE_STYLE}`

/** One couple image per moment of the story, all on the same 1220x1514 canvas (couple centred, feet near the bottom),
 *  so every ceremony and style lines up for the morph. Only `lagna`/`hero` are the owner's real image; pithi, sangeet,
 *  satak and closing are PLACEHOLDERS with only the clothes recoloured (same pose and faces) until the owner makes
 *  the real outfit edits (review/redesign-2026-12-11/prompt_pack.md). */
export const COUPLE = {
  hero: asset(`${S}_lagna.webp`),
  pithi: asset(`${S}_haldi.webp`),
  sangeet: asset(`${S}_sangeet.webp`),
  satak: asset(`${S}_satak.webp`),
  lagna: asset(`${S}_lagna.webp`),
  closing: asset(`${S}_closing.webp`),
  /** Soft depth map of the couple silhouette (white = near), same canvas size as every couple image. */
  depth: asset(`${S}_depth.webp`),
} as const

/** Canvas size of every couple image (same 0.806 aspect as the earlier 813x1009 stand-ins). */
export const COUPLE_SIZE = { w: 1220, h: 1514 } as const

/** Placeholder photos for the gallery carousel, made from the owner's three couple styles (studio-style backdrops,
 *  full length and close-ups). The owner will replace them with real photos, so the carousel must handle any mix
 *  of portrait and landscape images. */
export const GALLERY: readonly { src: string; w: number; h: number; alt: string }[] = [
  { src: asset('gallery/g01.webp'), w: 960, h: 1200, alt: 'Aarav and Priya in their wedding clothes, full length' },
  { src: asset('gallery/g02.webp'), w: 960, h: 1200, alt: 'Aarav and Priya holding hands, full length' },
  { src: asset('gallery/g03.webp'), w: 960, h: 1200, alt: 'Priya and Aarav smiling, close up' },
  { src: asset('gallery/g04.webp'), w: 960, h: 1200, alt: 'Their joined hands and bangles' },
  { src: asset('gallery/g05.webp'), w: 960, h: 1200, alt: 'Aarav and Priya, watercolour portrait' },
  { src: asset('gallery/g06.webp'), w: 960, h: 1200, alt: "Priya's veil and jewellery" },
  { src: asset('gallery/g07.webp'), w: 1200, h: 800, alt: 'Aarav and Priya standing together' },
  { src: asset('gallery/g08.webp'), w: 1200, h: 800, alt: 'Aarav in his safa, smiling' },
]

export const prefersReducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** QA contract used by tools/mockups/shoot.py: jump to scroll progress p (0..1) instantly, and say when ready. */
export function registerQa(scrollTo: (p: number) => void | Promise<void>) {
  ;(window as unknown as { __qaScrollTo: typeof scrollTo }).__qaScrollTo = scrollTo
}
export function markQaReady() {
  ;(window as unknown as { __qaReady: boolean }).__qaReady = true
}

/** Load images up front (decoded) so the first scroll does not stutter. */
export function preload(urls: string[]): Promise<void> {
  return Promise.all(
    urls.map(
      (u) =>
        new Promise<void>((res) => {
          const img = new Image()
          img.decoding = 'async'
          img.onload = () => (img.decode ? img.decode().catch(() => {}).then(() => res()) : res())
          img.onerror = () => res()
          img.src = u
        }),
    ),
  ).then(() => undefined)
}

/** The current app's soft three-note bell, played when the invitation opens (optional, muted-aware). */
export function playSoftBell(muted: boolean) {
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
    // audio is optional
  }
}
