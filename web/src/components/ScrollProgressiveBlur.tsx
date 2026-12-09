import { useEffect, useRef, type RefObject } from 'react'
import Lenis from 'lenis'

// Scroll-Driven Progressive Blur (compact 64px top & bottom progressive optical lenses)
// Hardware-profiled on vivo V2420 to stay locked at 80–90 FPS:
// - Background & real WebGL2 LiquidGlass cards stay in normal DOM flow -> 100% locked together
// - Fixed-size 64px top/bottom 3-band progressive blur lenses (no scaleY reallocation, no full-screen overlay)
// - Monotonic edge reveal over 0..100px + subtle optical depth boost on fast flicks (> 1150 px/s)

const BLUR_BANDS_DESKTOP = [
  { blur: '1.5px', start: 0, mid: 34, end: 68 },
  { blur: '4.5px', start: 28, mid: 60, end: 88 },
  { blur: '10px', start: 56, mid: 84, end: 100 },
] as const

const BLUR_BANDS_MOBILE = [
  { blur: '2.5px', start: 0, mid: 42, end: 80 },
  { blur: '8.5px', start: 38, mid: 76, end: 100 },
] as const

const IS_COARSE_MOBILE =
  typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
const BLUR_BANDS = IS_COARSE_MOBILE ? BLUR_BANDS_MOBILE : BLUR_BANDS_DESKTOP

const FAST_SCROLL_THRESHOLD = 1150

export interface ScrollProgressiveBlurHandle {
  scrollTo: (target: number | HTMLElement | string) => void
}

interface ScrollProgressiveBlurProps {
  active: boolean
  scrollRef: RefObject<HTMLDivElement | null>
  contentRef: RefObject<HTMLDivElement | null>
  onReadyHandle?: (handle: ScrollProgressiveBlurHandle | null) => void
  onScrollProgress?: (progress: number) => void
}

export function ScrollProgressiveBlur({
  active,
  scrollRef,
  contentRef,
  onReadyHandle,
  onScrollProgress,
}: ScrollProgressiveBlurProps) {
  const topOverlayRef = useRef<HTMLDivElement | null>(null)
  const bottomOverlayRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!active) {
      onReadyHandle?.(null)
      return
    }

    const scrollEl = scrollRef.current
    const contentEl = contentRef.current
    if (!scrollEl || !contentEl) return

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches

    const lenis =
      isFinePointer && !reducedMotion
        ? new Lenis({
            wrapper: scrollEl,
            content: contentEl,
            duration: 1.0,
            smoothWheel: true,
          })
        : null

    onReadyHandle?.({
      scrollTo: (target) => {
        if (lenis) {
          lenis.scrollTo(target, { duration: 0.95 })
          return
        }
        if (typeof target === 'number') {
          scrollEl.scrollTo({ top: target, behavior: reducedMotion ? 'auto' : 'smooth' })
        } else {
          const el = typeof target === 'string' ? scrollEl.querySelector<HTMLElement>(target) : target
          el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
        }
      },
    })

    let rafId = 0
    let lastTime = performance.now()
    let lastScrollTop = scrollEl.scrollTop
    let lastProgress = -1
    let fastBoost = 0
    let running = false

    let cachedMaxScroll = Math.max(1, scrollEl.scrollHeight - scrollEl.clientHeight)
    const onResize = () => {
      cachedMaxScroll = Math.max(1, scrollEl.scrollHeight - scrollEl.clientHeight)
    }
    window.addEventListener('resize', onResize, { passive: true })

    const applyEdgeOverlays = (scrollTop: number, boost: number) => {
      const maxScroll = cachedMaxScroll
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll))
      if (Math.abs(progress - lastProgress) > 0.002) {
        lastProgress = progress
        onScrollProgress?.(progress)
      }

      // Subtle crisp edge blur (0.72 at normal scroll) smoothly deepening to 1.0 only on fast flicks
      const intensity = 0.72 + boost * 0.28
      const topStrength = Math.min(1, Math.max(0, scrollTop / 100)) * intensity
      const remaining = Math.max(0, maxScroll - scrollTop)
      const bottomStrength = Math.min(1, Math.max(0, remaining / 100)) * intensity

      if (topOverlayRef.current) {
        topOverlayRef.current.style.opacity = reducedMotion ? '0' : topStrength.toFixed(3)
      }
      if (bottomOverlayRef.current) {
        bottomOverlayRef.current.style.opacity = reducedMotion ? '0' : bottomStrength.toFixed(3)
      }
    }

    const step = (now: number) => {
      rafId = 0
      if (lenis) lenis.raf(now)

      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000))
      lastTime = now

      const scrollTop = scrollEl.scrollTop
      const deltaPx = Math.abs(scrollTop - lastScrollTop)
      lastScrollTop = scrollTop

      if (deltaPx > 0.5) {
        ;(window as unknown as { __ivScrollUntil?: number }).__ivScrollUntil = now + 200
      }

      if (!reducedMotion) {
        const speedPxPerSec = deltaPx / dt
        const excess = Math.max(0, speedPxPerSec - FAST_SCROLL_THRESHOLD)
        const targetBoost = excess > 0 ? Math.min(1, excess / 1800) : 0
        const rate = targetBoost > fastBoost ? 10 : 6
        fastBoost += (targetBoost - fastBoost) * (1 - Math.exp(-rate * dt))
        if (fastBoost < 0.006 && targetBoost === 0) fastBoost = 0
      }

      applyEdgeOverlays(scrollTop, fastBoost)

      const lenisActive = lenis ? Math.abs(lenis.velocity || 0) > 0.05 : false
      if (deltaPx > 0.2 || fastBoost > 0.006 || lenisActive) {
        rafId = requestAnimationFrame(step)
      } else {
        running = false
      }
    }

    const wake = () => {
      if (running) return
      running = true
      lastTime = performance.now()
      rafId = requestAnimationFrame(step)
    }

    const onScroll = () => {
      ;(window as unknown as { __ivScrollUntil?: number }).__ivScrollUntil = performance.now() + 200
      wake()
    }

    scrollEl.addEventListener('scroll', onScroll, { passive: true })
    if (lenis) lenis.on('scroll', wake)

    applyEdgeOverlays(scrollEl.scrollTop, 0)

    return () => {
      onReadyHandle?.(null)
      if (rafId) cancelAnimationFrame(rafId)
      scrollEl.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      lenis?.destroy()
    }
  }, [active, scrollRef, contentRef, onReadyHandle, onScrollProgress])

  if (!active) return null

  return (
    <>
      {/* Compact Top Scroll-Driven Progressive Blur Lens (fixed 64px GPU layer) */}
      <div
        ref={topOverlayRef}
        aria-hidden
        data-glass-skip=""
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[64px] will-change-[opacity]"
        style={{ opacity: 0 }}
      >
        {BLUR_BANDS.map((b, i) => {
          const mask =
            i === BLUR_BANDS.length - 1
              ? `linear-gradient(to top, transparent ${b.start}%, #000 100%)`
              : `linear-gradient(to top, transparent ${b.start}%, #000 ${b.mid}%, #000 ${b.end}%, transparent 100%)`
          return (
            <div
              key={i}
              className="absolute inset-0"
              style={{
                backdropFilter: `blur(${b.blur})`,
                WebkitBackdropFilter: `blur(${b.blur})`,
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            />
          )
        })}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, rgba(24,7,11,0.16) 0%, transparent 100%)',
          }}
        />
      </div>

      {/* Compact Bottom Scroll-Driven Progressive Blur Lens (fixed 64px GPU layer) */}
      <div
        ref={bottomOverlayRef}
        aria-hidden
        data-glass-skip=""
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[64px] will-change-[opacity]"
        style={{ opacity: 0.72 }}
      >
        {BLUR_BANDS.map((b, i) => {
          const mask =
            i === BLUR_BANDS.length - 1
              ? `linear-gradient(to bottom, transparent ${b.start}%, #000 100%)`
              : `linear-gradient(to bottom, transparent ${b.start}%, #000 ${b.mid}%, #000 ${b.end}%, transparent 100%)`
          return (
            <div
              key={i}
              className="absolute inset-0"
              style={{
                backdropFilter: `blur(${b.blur})`,
                WebkitBackdropFilter: `blur(${b.blur})`,
                maskImage: mask,
                WebkitMaskImage: mask,
              }}
            />
          )
        })}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to top, rgba(24,7,11,0.18) 0%, transparent 100%)',
          }}
        />
      </div>
    </>
  )
}
