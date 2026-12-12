// One clock. The page scrolls natively; a scroll event wakes one requestAnimationFrame loop that follows the scroll
// with a 0.085 s exponential lag (the feel of GSAP scrub: 0.25) and calls render(pos). The loop stops as soon as it
// has caught up, so nothing runs at rest. `jump()` renders the exact position at once (QA, page sweeps).
export interface Clock {
  readonly pos: number
  jump(): void
  wake(): void
  destroy(): void
}

export function createClock(read: () => number, render: (pos: number, active: boolean) => void, onFrame?: (dt: number) => void): Clock {
  let target = read()
  let cur = target
  let raf = 0
  let last = 0
  const tick = (t: number) => {
    raf = 0
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 1 / 60
    last = t
    target = read()
    const k = 1 - Math.exp(-dt / 0.085)
    cur += (target - cur) * k
    const done = Math.abs(target - cur) < 0.015
    if (done) cur = target
    render(cur, !done)
    onFrame?.(dt)
    if (!done) raf = requestAnimationFrame(tick)
    else last = 0
  }
  const wake = () => {
    if (!raf) {
      last = 0
      raf = requestAnimationFrame(tick)
    }
  }
  const onScroll = () => wake()
  addEventListener('scroll', onScroll, { passive: true })
  render(cur, false)
  return {
    get pos() {
      return cur
    },
    jump() {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      last = 0
      target = read()
      cur = target
      render(cur, false)
    },
    wake,
    destroy() {
      removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    },
  }
}
