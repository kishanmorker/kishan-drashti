// Scene stepping for phones: the three scroll models the owner asked to compare (12 Dec 2026, pilot on
// D Graphic and E Dreamy). A site lists its "scenes" (the composed rests of its story, as scroll positions);
// this controller decides how a guest moves between them. Pick the model with ?mode= in the URL:
//
//   free  - the site's original free scroll (no change).
//   rest  - "Always land on a rest": native scrolling, but every flick ends on a scene. Mandatory snapping with
//           snap-stop: always, so even a hard flick moves one scene and never stops mid-transition.
//   swipe - "One swipe = one scene": native scrolling is off. A vertical swipe steps exactly one scene and the
//           transition then plays on its own clock (the page is scrolled programmatically, eased), whatever the
//           finger did. While the finger is down the scene follows it a little; release past a small distance
//           (or flick) to commit, otherwise it springs back.
//   story - "Story mode", like WhatsApp Status: tap the right side (or swipe up) for the next scene, the left
//           side for the previous one; scenes auto-advance after a dwell time; hold to pause.
//
// prefers-reduced-motion always gets 'free' (each site's calm, readable document).
//
// Shared improvements handled here: pull-to-refresh is off (overscroll-behavior), a hard flick never skips a
// scene, a second swipe during a transition speeds it up and queues one more step, a light haptic tick when a
// scene lands (Android), and on desktop the wheel and arrow keys step one scene at a time (swipe/story).
// Sites build their own UI (progress rail, next arrow, swipe hint, story bars) from useSceneState().
import { useSyncExternalStore } from 'react'

export type SceneMode = 'free' | 'rest' | 'swipe' | 'story'

export interface Scene {
  /** Stable id, e.g. 'pithi' or 'pithi-details'. */
  id: string
  /** Chapter the scene belongs to (for grouping progress and names), e.g. 'pithi'. */
  chapter: string
  /** Name for the scene list and screen readers, in the current language. */
  label: string
  /** Scroll position of this rest in px (recomputed by the site on resize). */
  y: number
  /** ms of the transition arriving here from the previous scene (also used leaving back to it). Default 1000. */
  duration?: number
  /** Story mode: ms to stay on this scene before auto-advancing. Default 6500. */
  dwell?: number
}

export interface SceneState {
  mode: SceneMode
  index: number
  count: number
  scenes: readonly Scene[]
  /** A transition is running. */
  moving: boolean
  /** The guest has moved at least once (hide the swipe hint after this). */
  started: boolean
  /** Story mode: auto-advance is on. */
  playing: boolean
  /** Story mode: the dwell timer is paused (held finger, open sheet, hidden tab). */
  held: boolean
  /** Story mode: performance.now() when the current dwell (re)started, and the ms left from that moment. */
  dwellFrom: number
  dwellLeft: number
  /** Story mode: total dwell of the current scene (for drawing progress = 1 - left/total). */
  dwellTotal: number
}

export interface SceneControllerOptions {
  mode: SceneMode
  /** The scene list (sorted by y), called on start, on refresh() and on resize. */
  scenes: () => Scene[]
  /** Return false while stepping must not happen (a sheet or the gallery viewer is open). */
  enabled?: () => boolean
  /** Touches starting inside these elements are left completely alone (sheets with their own scrolling). */
  passSelector?: string
  /** A jump of more than one scene (picker, rail). Default: an instant cut. Sites may wrap doJump in their own
   *  transition (e.g. a View Transition or a wipe). */
  onJump?: (target: number, doJump: () => void) => void
  /** Called whenever a scene is reached (after the transition). */
  onLand?: (index: number, scene: Scene) => void
  /** Light haptic tick when a scene lands. Default true. */
  haptics?: boolean
}

export interface SceneController {
  readonly mode: SceneMode
  getState: () => SceneState
  subscribe: (listener: () => void) => () => void
  /** Go to scene i (one step: animated; several: onJump). */
  go: (i: number) => void
  next: () => void
  prev: () => void
  /** Re-read the scene list (after layout changes) and keep the current scene in place. */
  refresh: () => void
  /** Story mode controls (no-ops in other modes). */
  play: () => void
  pause: () => void
  toggle: () => void
  destroy: () => void
}

const MODES: readonly SceneMode[] = ['free', 'rest', 'swipe', 'story']

/** The model from ?mode= (free | rest | swipe | story). Reduced motion always gets 'free'. */
export function readSceneMode(fallback: SceneMode = 'swipe'): SceneMode {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'free'
    const v = new URLSearchParams(location.search).get('mode') as SceneMode | null
    if (v && MODES.includes(v)) return v
  } catch {
    // fall through
  }
  return fallback
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Interactive targets: a tap on these is theirs (story mode does not step), but a swipe still steps. */
const INTERACTIVE =
  'a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[role="tab"],[role="slider"],[contenteditable="true"],[data-scenes-notap]'
/** Inner areas that scroll vertically themselves: native scrolling inside them until they reach their end. */
const INNER_SCROLL = '[data-scenes-scroll]'

const DEFAULT_DURATION = 1000
const DEFAULT_DWELL = 6500
const PREVIEW_MAX = 0.3 // share of a transition the finger can preview before release
const COMMIT_DIST = 0.12 // of the viewport height
const COMMIT_SPEED = 0.45 // px per ms (a flick)
const HOLD_MS = 280
const TAP_MS = 350
const TAP_SLOP = 10

export function createSceneController(opts: SceneControllerOptions): SceneController {
  const mode = opts.mode
  const enabled = () => (opts.enabled ? opts.enabled() : true)
  const passSel = opts.passSelector ?? '[data-scenes-pass]'
  const root = document.documentElement
  const listeners = new Set<() => void>()
  let scenes: Scene[] = []
  let state: SceneState = {
    mode,
    index: 0,
    count: 0,
    scenes: [],
    moving: false,
    started: false,
    playing: mode === 'story',
    held: false,
    dwellFrom: 0,
    dwellLeft: 0,
    dwellTotal: 0,
  }
  const set = (patch: Partial<SceneState>) => {
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  }
  const cleanups: (() => void)[] = []
  const log: string[] = []
  const note = (m: string) => {
    log.push(`${Math.round(performance.now())} ${m} y=${Math.round(window.scrollY)}`)
    if (log.length > 60) log.shift()
  }
  const on = (target: EventTarget, type: string, fn: (e: never) => void, o?: AddEventListenerOptions) => {
    const h = fn as unknown as EventListener
    target.addEventListener(type, h, o)
    cleanups.push(() => target.removeEventListener(type, h, o))
  }

  let engineScrolling = false
  const setY = (y: number) => {
    engineScrolling = true
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
    engineScrolling = false
  }
  const nearest = (y: number) => {
    let best = 0
    let d = Infinity
    scenes.forEach((s, i) => {
      const dd = Math.abs(s.y - y)
      if (dd < d) {
        d = dd
        best = i
      }
    })
    return best
  }
  const haptic = () => {
    if (opts.haptics === false) return
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation
    if (ua && !ua.hasBeenActive) return
    try {
      navigator.vibrate?.(8)
    } catch {
      // optional
    }
  }

  // ---------------------------------------------------------------- page setup per mode
  root.style.overscrollBehaviorY = 'none' // no pull-to-refresh in any mode
  let markerBox: HTMLDivElement | null = null
  const placeMarkers = () => {
    if (mode !== 'rest') return
    if (!markerBox) {
      markerBox = document.createElement('div')
      markerBox.setAttribute('aria-hidden', 'true')
      markerBox.dataset.sceneMarkers = ''
      markerBox.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:0;pointer-events:none;'
      document.body.appendChild(markerBox)
    }
    // Reuse the markers: new elements mid-fling (the address bar hiding fires a resize) can make Chrome lose
    // its snap-stop target and skip a scene. Only move what moved; add or remove only when the count changes.
    const want = scenes.map((s) => `${Math.round(s.y)}px`)
    const kids = markerBox.children
    while (kids.length > want.length) markerBox.lastElementChild?.remove()
    while (kids.length < want.length) {
      const m = document.createElement('div')
      m.style.cssText = 'position:absolute;left:0;width:1px;height:1px;scroll-snap-align:start;scroll-snap-stop:always;'
      markerBox.appendChild(m)
    }
    want.forEach((top, i) => {
      const m = kids[i] as HTMLDivElement
      if (m.style.top !== top) m.style.top = top
    })
  }
  if (mode === 'rest') root.style.scrollSnapType = 'y mandatory'
  // The engine owns the scroll position: Chrome's scroll anchoring would otherwise nudge a landed scene when
  // something above it finishes loading or resizes (measured on the vivo: 6-32 px after a landing).
  if (mode !== 'free') root.style.overflowAnchor = 'none'
  if (mode === 'swipe' || mode === 'story') {
    root.style.scrollSnapType = 'none'
    root.style.touchAction = 'pinch-zoom' // one-finger panning is ours; pinch-zoom stays for accessibility
    document.body.style.touchAction = 'pinch-zoom'
    root.dataset.sceneMode = mode
  }
  root.dataset.sceneMode = mode

  const refresh = () => {
    note('refresh')
    scenes = opts.scenes().slice().sort((a, b) => a.y - b.y)
    const index = anim ? state.index : nearest(window.scrollY)
    set({ scenes, count: scenes.length, index: clamp(index, 0, Math.max(0, scenes.length - 1)) })
    placeMarkers()
    if ((mode === 'swipe' || mode === 'story') && !anim && scenes[state.index]) setY(scenes[state.index].y)
  }

  // ---------------------------------------------------------------- programmatic transitions (swipe/story)
  let anim: { speedUp: () => void; cancel: () => void } | null = null
  let queuedDir = 0
  // `to` is read on every frame: if the site re-measures its scenes mid-transition (refresh()), the glide
  // follows the scene to its new place instead of landing where it used to be.
  const animate = (from: number, to: () => number, ms: number, ease: (t: number) => number, done: () => void) => {
    anim?.cancel()
    let elapsed = 0
    let last = performance.now()
    let speed = 1
    let raf = 0
    const dur = Math.max(1, ms)
    const step = (now: number) => {
      elapsed += (now - last) * speed
      last = now
      const t = clamp(elapsed / dur, 0, 1)
      setY(from + (to() - from) * ease(t))
      if (t < 1) raf = requestAnimationFrame(step)
      else {
        anim = null
        done()
      }
    }
    anim = {
      speedUp: () => {
        speed = Math.max(speed, 3)
      },
      cancel: () => {
        cancelAnimationFrame(raf)
        anim = null
      },
    }
    raf = requestAnimationFrame(step)
  }

  const land = (i: number) => {
    note(`land ${i} queued=${queuedDir}`)
    // pin exactly onto the scene as it is now (a refresh may have moved it during the glide)
    if ((mode === 'swipe' || mode === 'story') && scenes[i]) setY(scenes[i].y)
    const moved = i !== state.index
    set({ index: i, moving: false, started: state.started || moved })
    if (moved) haptic()
    opts.onLand?.(i, scenes[i])
    if (mode === 'story') restartDwell()
    if (queuedDir) {
      const d = queuedDir
      queuedDir = 0
      step(d)
    }
  }

  const go = (target: number, how: 'drag' | 'step' = 'step') => {
    note(`go ${state.index}->${target} ${how}${anim ? ' (anim)' : ''}`)
    if (!scenes.length) return
    const i = clamp(target, 0, scenes.length - 1)
    if (mode === 'free' || mode === 'rest') {
      const doJump = () => window.scrollTo({ top: scenes[i].y, behavior: Math.abs(i - state.index) > 1 ? ('instant' as ScrollBehavior) : 'smooth' })
      if (Math.abs(i - state.index) > 1 && opts.onJump) opts.onJump(i, doJump)
      else doJump()
      return
    }
    if (anim) {
      // a second swipe during a transition: finish this one quickly and take one more step
      anim.speedUp()
      queuedDir = Math.sign(i - state.index) || queuedDir
      return
    }
    if (Math.abs(i - state.index) > 1) {
      const doJump = () => {
        setY(scenes[i].y)
        land(i)
      }
      if (opts.onJump) opts.onJump(i, doJump)
      else doJump()
      return
    }
    const cur = scenes[state.index]
    const dest = scenes[i]
    if (i === state.index) {
      // spring back from a preview
      set({ moving: true })
      animate(window.scrollY, () => scenes[i]?.y ?? cur.y, 240, easeOut, () => land(i))
      return
    }
    const forward = i > state.index
    const full = (forward ? dest.duration : cur.duration) ?? DEFAULT_DURATION
    const span = dest.y - cur.y || 1
    const shown = clamp((window.scrollY - cur.y) / span, 0, 1) // what the finger already previewed
    set({ moving: true, started: true })
    pauseDwell()
    animate(window.scrollY, () => scenes[i]?.y ?? dest.y, full * (1 - shown * 0.7), how === 'drag' ? easeOut : easeInOut, () => land(i))
  }
  const step = (dir: number) => go(state.index + dir)

  // ---------------------------------------------------------------- touch: swipes, taps and holds (swipe/story)
  type Gesture = {
    x0: number
    y0: number
    t0: number
    lastY: number
    lastT: number
    vy: number
    kind: 'pending' | 'v' | 'h' | 'native' | 'pass' | 'queued'
    interactive: boolean
    inner: Element | null
    held: boolean
  }
  let g: Gesture | null = null
  let holdTimer = 0
  const cancelHold = () => {
    if (holdTimer) clearTimeout(holdTimer)
    holdTimer = 0
  }

  const preview = (dy: number) => {
    const dir = dy < 0 ? 1 : -1
    const cur = scenes[state.index]
    const nxt = scenes[state.index + dir]
    if (!cur) return
    if (!nxt) {
      // first or last scene: a little rubber band
      setY(cur.y + clamp(-dy * 0.12, -36, 36))
      return
    }
    const frac = Math.min(PREVIEW_MAX, Math.abs(dy) / (innerHeight * 0.9))
    setY(cur.y + (nxt.y - cur.y) * frac)
  }

  const onTouchStart = (e: TouchEvent) => {
    cancelHold()
    if (e.touches.length > 1) {
      g = null
      return
    }
    const t = e.touches[0]
    const el = e.target as Element | null
    if (!enabled() || el?.closest?.(passSel)) {
      g = { x0: t.clientX, y0: t.clientY, t0: performance.now(), lastY: t.clientY, lastT: performance.now(), vy: 0, kind: 'pass', interactive: true, inner: null, held: false }
      return
    }
    g = {
      x0: t.clientX,
      y0: t.clientY,
      t0: performance.now(),
      lastY: t.clientY,
      lastT: performance.now(),
      vy: 0,
      kind: 'pending',
      interactive: !!el?.closest?.(INTERACTIVE),
      inner: el?.closest?.(INNER_SCROLL) ?? null,
      held: false,
    }
    if (mode === 'story' && !g.interactive) {
      holdTimer = window.setTimeout(() => {
        if (g && g.kind === 'pending') {
          g.held = true
          pauseDwell(true)
        }
      }, HOLD_MS)
    }
  }

  const onTouchMove = (e: TouchEvent) => {
    if (!g || g.kind === 'pass' || g.kind === 'h' || g.kind === 'native') return
    // a vertical swipe is the engine's: no browser scrolling or momentum may come of it
    if (g.kind === 'queued') {
      if (e.cancelable) e.preventDefault()
      return
    }
    const t = e.touches[0]
    const now = performance.now()
    const dx = t.clientX - g.x0
    const dy = t.clientY - g.y0
    if (g.kind === 'pending') {
      if (Math.abs(dy) > TAP_SLOP && Math.abs(dy) > Math.abs(dx) * 1.2) {
        cancelHold()
        if (g.held) {
          g.held = false
          resumeDwell()
        }
        // an inner scroller that can still move in this direction keeps the gesture
        if (g.inner) {
          const s = g.inner
          const canDown = s.scrollTop + s.clientHeight < s.scrollHeight - 1
          const canUp = s.scrollTop > 0
          if ((dy < 0 && canDown) || (dy > 0 && canUp)) {
            g.kind = 'native'
            return
          }
        }
        if (anim) {
          // swiping again during a transition: speed it up and queue one step
          note('swipe-during-anim: speed up + queue')
          anim.speedUp()
          queuedDir = dy < 0 ? 1 : -1
          g.kind = 'queued'
          if (e.cancelable) e.preventDefault()
          return
        }
        g.kind = 'v'
      } else if (Math.abs(dx) > TAP_SLOP) {
        cancelHold()
        g.kind = 'h' // horizontal: carousels scroll natively
        return
      } else return
    }
    const dt = Math.max(1, now - g.lastT)
    g.vy = 0.8 * ((t.clientY - g.lastY) / dt) + 0.2 * g.vy
    g.lastY = t.clientY
    g.lastT = now
    if (e.cancelable) e.preventDefault()
    preview(dy)
  }

  const onTouchEnd = (e: TouchEvent) => {
    cancelHold()
    const cur = g
    g = null
    if (!cur) return
    if (cur.held) {
      resumeDwell()
      if (e.cancelable) e.preventDefault() // a hold is not a tap
      return
    }
    if (cur.kind === 'v') {
      const dy = cur.lastY - cur.y0
      const flick = Math.abs(cur.vy) > COMMIT_SPEED && Math.abs(dy) > 24 && Math.sign(cur.vy) === Math.sign(dy)
      const far = Math.abs(dy) > innerHeight * COMMIT_DIST
      const dir = dy < 0 ? 1 : -1
      if ((far || flick) && scenes[state.index + dir]) go(state.index + dir, 'drag')
      else go(state.index) // spring back
      return
    }
    if (mode === 'story' && cur.kind === 'pending' && !cur.interactive) {
      const t = e.changedTouches[0]
      const quick = performance.now() - cur.t0 < TAP_MS
      const still = Math.abs(t.clientX - cur.x0) < TAP_SLOP && Math.abs(t.clientY - cur.y0) < TAP_SLOP
      if (quick && still && enabled()) {
        if (e.cancelable) e.preventDefault() // the tap is ours: no click on the page behind
        step(t.clientX < innerWidth * 0.3 ? -1 : 1)
      }
    }
  }

  // ---------------------------------------------------------------- story mode: dwell timer
  let dwellTimer = 0
  const clearDwell = () => {
    if (dwellTimer) clearTimeout(dwellTimer)
    dwellTimer = 0
  }
  const armDwell = (ms: number) => {
    clearDwell()
    if (mode !== 'story' || !state.playing) return
    set({ dwellFrom: performance.now(), dwellLeft: ms, held: false })
    dwellTimer = window.setTimeout(() => {
      dwellTimer = 0
      if (!enabled() || document.hidden) {
        pauseDwell(true)
        return
      }
      if (state.index < scenes.length - 1) step(1)
      else set({ playing: false })
    }, ms)
  }
  function restartDwell() {
    if (mode !== 'story') return
    const total = scenes[state.index]?.dwell ?? DEFAULT_DWELL
    set({ dwellTotal: total, dwellLeft: total }) // a new scene always starts with its full dwell
    if (state.index >= scenes.length - 1) {
      set({ playing: false, dwellLeft: 0 })
      return
    }
    if (g?.held) {
      // landed while a finger is holding the screen: wait for the release
      clearDwell()
      set({ dwellLeft: total, held: true })
      return
    }
    armDwell(total)
  }
  function pauseDwell(held = false) {
    if (mode !== 'story') return
    if (dwellTimer) {
      const left = Math.max(0, state.dwellLeft - (performance.now() - state.dwellFrom))
      clearDwell()
      set({ dwellLeft: left, held })
    } else if (held) set({ held })
  }
  function resumeDwell() {
    if (mode !== 'story' || !state.playing || anim) return
    armDwell(state.dwellLeft > 0 ? state.dwellLeft : state.dwellTotal)
  }

  // ---------------------------------------------------------------- desktop: wheel and keys (swipe/story)
  let wheelAcc = 0
  let wheelLock = 0
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || !enabled()) return
    if ((e.target as Element | null)?.closest?.(`${passSel},${INNER_SCROLL}`)) return
    e.preventDefault()
    const now = performance.now()
    if (now < wheelLock) return
    wheelAcc += e.deltaY
    if (Math.abs(wheelAcc) > 50) {
      step(wheelAcc > 0 ? 1 : -1)
      wheelAcc = 0
      wheelLock = now + 650
    }
  }
  const onKey = (e: KeyboardEvent) => {
    if (!enabled() || e.altKey || e.ctrlKey || e.metaKey) return
    const tag = (e.target as HTMLElement | null)?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
    const k = e.key
    let dir = 0
    if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) dir = 1
    else if (k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) dir = -1
    else if (k === 'Home') return void (e.preventDefault(), go(0))
    else if (k === 'End') return void (e.preventDefault(), go(scenes.length - 1))
    if (!dir) return
    // let buttons keep Space for themselves
    if (k === ' ' && (e.target as Element | null)?.closest?.(INTERACTIVE)) return
    e.preventDefault()
    step(dir)
  }

  // ---------------------------------------------------------------- keep in sync with outside scrolling
  // (focus moving into view, the site's own jumps, QA hooks, rest-mode snapping)
  let scrollIdle = 0
  let focusAt = 0
  const settle = () => {
    scrollIdle = 0
    if (anim || g?.kind === 'v') return
    // swipe/story: the engine owns the scroll. A move it did not make (the browser finishing a second flick's
    // momentum, layout settling, the address bar) is pinned back onto the current scene, unless it is a real
    // jump: a keyboard focus move just before it, or more than about two thirds of a screen (QA hooks, links).
    const cur = scenes[state.index]
    if ((mode === 'swipe' || mode === 'story') && cur) {
      const drift = Math.abs(window.scrollY - cur.y)
      if (drift <= 1) return
      if (performance.now() - focusAt > 600 && drift < innerHeight * 0.66) {
        note(`repin ${state.index} drift=${Math.round(drift)}`)
        setY(cur.y)
        return
      }
    }
    const i = nearest(window.scrollY)
    if (i !== state.index) {
      note(`settle-sync ${state.index}->${i}`)
      set({ index: i, started: true })
      haptic()
      opts.onLand?.(i, scenes[i])
      if (mode === 'story') restartDwell()
    }
  }
  const onScroll = () => {
    if (anim || g?.kind === 'v') return
    if (scrollIdle) clearTimeout(scrollIdle)
    scrollIdle = window.setTimeout(settle, 140)
  }
  const onVisibility = () => {
    if (mode !== 'story') return
    if (document.hidden) pauseDwell()
    else resumeDwell()
  }
  let resizeTimer = 0
  const onResize = () => {
    if (resizeTimer) clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(refresh, 120)
  }

  on(window, 'scroll', onScroll, { passive: true })
  on(document, 'focusin', () => {
    focusAt = performance.now()
  })
  on(window, 'resize', onResize)
  if (mode === 'swipe' || mode === 'story') {
    on(window, 'touchstart', onTouchStart, { passive: true })
    on(window, 'touchmove', onTouchMove, { passive: false })
    on(window, 'touchend', onTouchEnd, { passive: false })
    on(window, 'touchcancel', () => {
      cancelHold()
      if (g?.kind === 'v') go(state.index)
      if (g?.held) resumeDwell()
      g = null
    })
    on(window, 'wheel', onWheel, { passive: false })
    on(window, 'keydown', onKey)
    on(document, 'visibilitychange', onVisibility)
  }

  refresh()
  if (mode === 'story') restartDwell()
  ;(window as unknown as { __scenes: unknown }).__scenes = {
    get mode() {
      return mode
    },
    get index() {
      return state.index
    },
    get count() {
      return scenes.length
    },
    get ys() {
      return scenes.map((s) => Math.round(s.y))
    },
    get moving() {
      return state.moving
    },
    get playing() {
      return state.playing
    },
    go: (i: number) => go(i),
    log,
    get engineScrolling() {
      return engineScrolling
    },
    play: () => api.play(),
    pause: () => api.pause(),
  }

  const api: SceneController = {
    mode,
    getState: () => state,
    subscribe: (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    go: (i) => go(i),
    next: () => step(1),
    prev: () => step(-1),
    refresh,
    play: () => {
      if (mode !== 'story') return
      set({ playing: true })
      if (state.index >= scenes.length - 1) go(0)
      else resumeDwell()
    },
    pause: () => {
      if (mode !== 'story') return
      pauseDwell()
      set({ playing: false })
    },
    toggle: () => (state.playing ? api.pause() : api.play()),
    destroy: () => {
      anim?.cancel()
      clearDwell()
      cancelHold()
      cleanups.forEach((c) => c())
      markerBox?.remove()
      root.style.scrollSnapType = ''
      root.style.overflowAnchor = ''
      root.style.touchAction = ''
      document.body.style.touchAction = ''
      delete root.dataset.sceneMode
      listeners.clear()
    },
  }
  return api
}

const nullSubscribe = () => () => {}
const nullState = () => null
/** React: the controller's live state for drawing the rail, the next arrow, the hint and the story bars. */
export function useSceneState(c: SceneController | null): SceneState | null {
  return useSyncExternalStore(c ? c.subscribe : nullSubscribe, c ? c.getState : nullState)
}

/** Story mode: progress (0..1) of the current dwell at time `now` (for a bar drawn without a running loop, use a
 *  CSS transition from this value to 1 over dwellLeft ms while playing and not held). */
export function dwellProgress(s: SceneState, now = performance.now()): number {
  if (s.mode !== 'story' || !s.dwellTotal) return 0
  const left = s.held || !s.playing ? s.dwellLeft : Math.max(0, s.dwellLeft - (now - s.dwellFrom))
  return clamp(1 - left / s.dwellTotal, 0, 1)
}
