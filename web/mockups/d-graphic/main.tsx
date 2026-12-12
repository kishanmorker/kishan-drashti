// D · Graphic ("Bandhani print") mockup entry. The context recorder goes in first, before the kept glass engine and
// sweep make their WebGL contexts, so the sweep's two contexts can be handed back after the reveal.
import './stage/install'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { applyPalette, initialPalette } from './palette'
import './d-graphic.css'

applyPalette(initialPalette())
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
createRoot(document.getElementById('root')!).render(<App />)
