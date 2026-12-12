// Sound plays only after a tap and only while the guest has it on: the kit's bell on opening (through the kept
// button), a soft glass chime at each veil's midpoint, and the bell once at the Lagna reveal. One AudioContext of our
// own, created at idle after the open; suspended while the page is hidden. Haptics: at most a few 12 ms ticks per visit.

let ctx: AudioContext | null = null
let enabled = false
let ticks = 0

export function setSoundEnabled(on: boolean) {
  enabled = on
  if (!on && ctx && ctx.state === 'running') ctx.suspend().catch(() => {})
}

/** The browser's first AudioContext is slow to make (its audio output starts up): make a silent one while the hero
 *  loads and close it at once, so the kept button's bell, which makes its own inside the open tap, finds the device
 *  ready (QA, 12 Dec: 55-59 ms of the press task at 4x CPU was that first context). No sound plays. */
export function warmAudioDevice() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const c = new AC()
    c.close().catch(() => {})
  } catch {
    /* audio is optional */
  }
}

/** Called at idle after the open (the open tap gave the page its user activation): creates and resumes the context.
 *  Where a browser still holds it suspended, the guest's next touch resumes it (an activating gesture). */
export function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    if (!ctx) ctx = new AC()
    if (ctx.state === 'suspended' && enabled) ctx.resume().catch(() => {})
    if (ctx.state === 'suspended') {
      const wake = () => {
        removeEventListener('touchend', wake, true)
        removeEventListener('pointerup', wake, true)
        removeEventListener('keydown', wake, true)
        if (ctx && ctx.state === 'suspended' && enabled && !document.hidden) ctx.resume().catch(() => {})
      }
      addEventListener('touchend', wake, { capture: true, passive: true })
      addEventListener('pointerup', wake, { capture: true, passive: true })
      addEventListener('keydown', wake, { capture: true, passive: true })
    }
  } catch {
    ctx = null
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.hidden) ctx.suspend().catch(() => {})
    else if (enabled) ctx.resume().catch(() => {})
  })
}

/** Two sine partials (C6 and G6), gain 0.05, 1.2 s exponential decay. */
export function chime() {
  if (!enabled || !ctx || document.hidden) return
  try {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    const now = ctx.currentTime
    for (const [f, g] of [
      [1046.5, 0.05],
      [1568, 0.03],
    ] as const) {
      const o = ctx.createOscillator()
      const a = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(f, now)
      a.gain.setValueAtTime(0.0001, now)
      a.gain.exponentialRampToValueAtTime(g, now + 0.02)
      a.gain.exponentialRampToValueAtTime(0.0001, now + 1.2)
      o.connect(a)
      a.connect(ctx.destination)
      o.start(now)
      o.stop(now + 1.25)
    }
  } catch {
    /* audio is optional */
  }
}

/** The kit's three-note bell (the opening sound: same notes, timing and gains), once at the Lagna reveal, played on
 *  the page's one context (QA, 12 Dec: the kit's playSoftBell makes a new AudioContext per call, which landed in the
 *  middle of the antarpat reveal while the guest scrolled). */
export function bell() {
  if (!enabled || !ctx || document.hidden) return
  try {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    const now = ctx.currentTime
    ;[523.25, 659.25, 783.99].forEach((freq, idx) => {
      const t = now + idx * 0.08
      const o = ctx!.createOscillator()
      const a = ctx!.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(freq, t)
      a.gain.setValueAtTime(0.0001, t)
      a.gain.exponentialRampToValueAtTime(0.06, t + 0.04)
      a.gain.exponentialRampToValueAtTime(0.0001, t + 1.15)
      o.connect(a)
      a.connect(ctx!.destination)
      o.start(t)
      o.stop(t + 1.2)
    })
  } catch {
    /* audio is optional */
  }
}

/** One short haptic tick (Android); capped per visit. */
export function tick(force = false) {
  if (!force && ticks >= 3) return
  ticks++
  try {
    navigator.vibrate?.(12)
  } catch {
    /* no haptics */
  }
}

/** One short haptic tick (8 ms) on a primary tap, where the device supports it. */
export function haptic() {
  try {
    navigator.vibrate?.(8)
  } catch {
    /* no haptics */
  }
}

/** A visible confirmation from anywhere (the calendar chips live in three places); App shows it as the toast, just
 *  above `from` (the control that asked for it) so it never covers it. */
export function confirmToast(msg: string, from?: Element | null) {
  window.dispatchEvent(new CustomEvent('e-dreamy:toast', { detail: { msg, from } }))
}
