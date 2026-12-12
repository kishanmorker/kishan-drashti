// Sound: never autoplays. One AudioContext, made in an idle period after the stage boots (the page has been tapped by
// then; never inside the open tap, a long task) or by the sound switch, and resumed by the next tap where needed. A soft
// synthesised brass bell when a ceremony settles (three inharmonic partials, at least 8 s apart) and a temple bell
// after the shloka. Paused when the tab is hidden. Off by default on Save-Data; remembered in localStorage.

const KEY = 'kankotri-sound'
let ctx: AudioContext | null = null
let lastBell = -1e9
let armed = false

export function initialSound(): boolean {
  try {
    const v = localStorage.getItem(KEY)
    if (v === '0') return false
    if (v === '1') return true
  } catch {
    // private mode
  }
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
  return !nav.connection?.saveData
}

export function rememberSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0')
  } catch {
    // ignore
  }
}

/** Makes (or resumes) the one AudioContext. Called after the reveal in an idle period (Chrome lets a page that has
 *  been tapped start audio at any time; making a context costs a long task, so not inside the open tap, where the
 *  kept button already makes its own for the bell) and from the sound switch. Where a context still starts
 *  suspended (iOS outside a gesture), the guest's next tap or key resumes it. */
export function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    if (!ctx) ctx = new AC()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    if (ctx.state !== 'running' && !armed) {
      armed = true
      const again = () => {
        if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {})
        else {
          armed = false
          removeEventListener('pointerup', again, true)
          removeEventListener('keydown', again, true)
        }
      }
      addEventListener('pointerup', again, true)
      addEventListener('keydown', again, true)
    }
  } catch {
    ctx = null
  }
}

export function suspendAudio(hidden: boolean) {
  if (!ctx) return
  if (hidden) void ctx.suspend()
  else void ctx.resume()
}

/** A soft brass bell: f, 2.76f, 5.4f with exponential decay (1.8 s). */
export function bell(enabled: boolean, f = 660, gain = 0.05) {
  if (!enabled || !ctx || ctx.state !== 'running') return
  const now = ctx.currentTime
  if (now - lastBell < 8) return
  lastBell = now
  const out = ctx.createGain()
  out.gain.value = gain
  out.connect(ctx.destination)
  ;[
    [1, 1],
    [2.76, 0.45],
    [5.4, 0.22],
  ].forEach(([m, a]) => {
    const o = ctx!.createOscillator()
    const g = ctx!.createGain()
    o.type = 'sine'
    o.frequency.value = f * m
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(a, now + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8 / Math.sqrt(m))
    o.connect(g)
    g.connect(out)
    o.start(now)
    o.stop(now + 2)
  })
}

/** The film-advance detent: a soft mechanical tick (20 ms of band-passed noise) as a photo passes the gate. */
export function detentClick(enabled: boolean) {
  if (!enabled || !ctx || ctx.state !== 'running') return
  const c = ctx
  const n = Math.floor(c.sampleRate * 0.02)
  const buf = c.createBuffer(1, n, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3)
  const src = c.createBufferSource()
  src.buffer = buf
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 1900
  bp.Q.value = 1.4
  const g = c.createGain()
  g.gain.value = 0.045
  src.connect(bp)
  bp.connect(g)
  g.connect(c.destination)
  src.start()
}
