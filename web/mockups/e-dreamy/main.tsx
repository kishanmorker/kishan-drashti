// E · Dreamy mockup entry: installs the WebGL context recorder (before any context exists, so the kept sweep's
// contexts can be handed back), makes the grain tile, waits for the decoded hero couple (at most 1.2 s), renders.
import { createRoot } from 'react-dom/client'
import { COUPLE, preload } from '../_shared/kit'
import { App } from './App'
import { installGrain } from './lib/grain'
import { applyPalette, initialPalette } from './palettes'
import { warmAudioDevice } from './lib/sound'
import { installContextRecorder } from './stage/contexts'
import './dreamy.css'

installContextRecorder()
// stage 3: the guest's palette (or ?palette=), applied before anything is painted or baked
applyPalette(initialPalette())
installGrain()
// while the hero loads: the first AudioContext's start-up cost, paid here instead of inside the open tap
warmAudioDevice()
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

const root = createRoot(document.getElementById('root')!)
Promise.race([preload([COUPLE.hero]), new Promise((r) => setTimeout(r, 1200))]).then(() => root.render(<App />))
