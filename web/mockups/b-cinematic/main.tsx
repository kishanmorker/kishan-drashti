// B · Cinematic ("Agni-rekha"): a lamp-lit night film in Gujarati. Mounts the app; see App.tsx.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { contextReport, installContextRecorder } from './contexts'
import { initialSound } from './sound'
import './cinematic.css'

/** The kept button rings its bell on the press, and a page's first AudioContext costs 150-250 ms of main thread at 4x
 *  CPU (the audio device is opened); later ones cost about a millisecond. So one silent context is made and closed
 *  here, while the page loads and nothing animates yet, and the open tap no longer pays for it. Only when the bell
 *  will ring (sound on, no Save-Data). Made before any gesture, it stays suspended and plays nothing. */
function warmAudio() {
  try {
    if (!initialSound()) return
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    ctx.close().catch(() => undefined)
  } catch {
    // audio is optional
  }
}

// record WebGL contexts before the kept button makes any, so the sweep's can be handed back after the reveal
installContextRecorder()
Object.assign(window, { __qaContexts: contextReport })
history.scrollRestoration = 'manual'
warmAudio()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
