// Sound: the kept bell plays inside OpenButton. D's own AudioContext is made after the open sweep (armed by the tap)
// and plays one soft arrival note per ceremony landing (same envelope as playSoftBell). Nothing plays before the tap;
// mute is remembered.
let ctx: AudioContext | null = null
let muted = false

export function setMuted(m: boolean) {
  muted = m
}

/** Called from the capture-phase click on the open button: creates or resumes the context. It must run on the click
 *  (or a mouse pointerdown), not on a touch pointerdown: a touch only counts as a user activation from touchend on, so
 *  a context made earlier starts suspended and Chrome logs a warning. */
export function unlockAudio() {
  try {
    const A = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!A) return
    if (!ctx) ctx = new A()
    if (ctx.state === 'suspended') void ctx.resume()
    sleepSoon(1500)
  } catch {
    ctx = null
  }
}

/** Warms the browser's audio stack on the welcome, in an idle slot: a context made and closed at once, silent (it is
 *  never started). The first AudioContext of a page pays for the audio hardware query; made here, it is off the open
 *  tap, where the kept bell's own context then starts in a fraction of the time (stage 2 QA, after a tip from C's QA:
 *  the bell's context was most of the tap's 175-230 ms task at 4x CPU). Nothing while muted: the bell does not play. */
export function warmAudio() {
  if (muted) return
  try {
    const A = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!A) return
    const c = new A()
    void c.close().catch(() => {})
  } catch {
    /* audio is optional */
  }
}

let armed = false
let gestureHook = false
/** The open tap (capture phase): D's own context is made after the sweep (`startAudio`), not in the tap. QA: on the vivo
 *  the tap carried two audio-device startups (the kept bell's context and D's), part of a 312 ms task. */
export function armAudio() {
  armed = true
}
/** After the sweep, in a quiet moment: D's context for the arrival notes (the page has the open tap's sticky user
 *  activation, so Chrome starts it running). Where a browser still holds it suspended (iOS asks for a gesture), the
 *  guest's next touch resumes it; the notes only come at ceremony rests, after scrolling. */
export function startAudio() {
  if (!armed || muted || ctx) return
  unlockAudio()
  const c = ctx as AudioContext | null
  if (!c || c.state === 'running' || gestureHook) return
  gestureHook = true
  const wake = () => {
    for (const ev of ['touchend', 'click', 'keydown'] as const) document.removeEventListener(ev, wake, true)
    gestureHook = false
    if (ctx && ctx.state === 'suspended' && !muted) void ctx.resume().then(() => sleepSoon(1500)).catch(() => {})
  }
  for (const ev of ['touchend', 'click', 'keydown'] as const) document.addEventListener(ev, wake, { capture: true, passive: true })
}

let rest = 0
/** The context sleeps between notes (QA: it ran, rendering silence on the audio thread, for the whole visit). */
function sleepSoon(ms: number) {
  clearTimeout(rest)
  rest = window.setTimeout(() => {
    if (ctx && ctx.state === 'running') void ctx.suspend().catch(() => {})
  }, ms)
}

export function playNotes(freqs: number[], gap = 0.08) {
  if (muted || !ctx || document.hidden) return
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    sleepSoon(1400 + freqs.length * gap * 1000)
    const now = ctx.currentTime + 0.02
    freqs.forEach((f, i) => {
      const o = ctx!.createOscillator()
      const g = ctx!.createGain()
      const t0 = now + i * gap
      o.type = 'sine'
      o.frequency.setValueAtTime(f, t0)
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.15)
      o.connect(g)
      g.connect(ctx!.destination)
      o.start(t0)
      o.stop(t0 + 1.2)
    })
  } catch {
    /* audio is optional */
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    // a hidden tab sleeps at once; a visible one wakes only for the next note (playNotes resumes it)
    if (document.hidden) void ctx.suspend().catch(() => {})
  })
}

export const haptic = (ms: number) => {
  try {
    if (/Android/i.test(navigator.userAgent)) navigator.vibrate?.(ms)
  } catch {
    /* optional */
  }
}
