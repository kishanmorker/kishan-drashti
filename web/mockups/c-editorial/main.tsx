// C · Editorial ("Patrika") mockup entry.
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { contextReport, installContextRecorder, liveContexts } from './engine/contexts'
import { NO_PREP } from './engine/prep'
import './styles.css'

/** The kept button rings its bell when it is pressed, and a browser's first AudioContext costs 150-250 ms of main
 *  thread (the audio device is looked up); every later one costs about 1 ms. So one silent context is made and closed
 *  here, while the page loads, and the press no longer pays for it (phone QA: the open tap was a long task). Only when
 *  the bell will ring (sound on, no Save-Data); a context made before a gesture stays suspended and plays nothing. */
function warmAudio() {
  try {
    if (NO_PREP) return
    const s = localStorage.getItem('c-sound')
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (s === '0' || (s === null && nav.connection?.saveData)) return
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    ctx.close().catch(() => undefined)
  } catch {
    /* audio is optional */
  }
}

// Record WebGL contexts before the kept button makes any, so the sweep's can be handed back after the reveal.
installContextRecorder()
Object.assign(window, { __qaContexts: () => ({ live: liveContexts(), all: contextReport() }) })
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
warmAudio()
createRoot(document.getElementById('root')!).render(<App />)
