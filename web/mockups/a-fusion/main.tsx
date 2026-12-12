// A · Fusion mockup entry: preloads the hero couple (style-aware) before the first render, then mounts the app.
import { createRoot } from 'react-dom/client'
import { COUPLE, preload } from '../_shared/kit'
import { App } from './App'
import { installContextRecorder } from './stage/contexts'
import { installGrain } from './type/grain'
import { registerDisplayFaces } from './type/pinned'
import './fusion.css'

/** The kept button rings its bell on the press, and a page's first AudioContext costs 150-250 ms of main thread
 *  (the audio device is looked up); later ones cost about 1 ms. So one silent context is made and closed while the
 *  page loads, and the press no longer pays for it (QA, 12 Dec, after C Editorial's phone finding). Only when the bell
 *  will ring (sound on, no Save-Data): a context made before a gesture stays suspended and plays nothing. */
function warmAudio() {
  try {
    const s = localStorage.getItem('fusion.v1.muted')
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } }
    if (s === '1' || (s === null && nav.connection?.saveData)) return
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    ctx.close().catch(() => undefined)
  } catch {
    /* audio is optional */
  }
}

// Record WebGL contexts (before any is made) so the kept sweep's can be handed back after the reveal.
installContextRecorder()
installGrain()
registerDisplayFaces()
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
warmAudio()

const root = createRoot(document.getElementById('root')!)
// The welcome shows the couple from its first frame: wait for the decoded hero (at most 1.2 s).
Promise.race([preload([COUPLE.hero]), new Promise((r) => setTimeout(r, 1200))]).then(() => root.render(<App />))
