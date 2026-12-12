import { createSceneController, readSceneMode } from '../_shared/scenes'

const mode = readSceneMode('swipe')
const vh = () => innerHeight
const c = createSceneController({
  mode,
  scenes: () => [...document.querySelectorAll('section')].map((s, i) => ({
    id: 's' + i, chapter: 'c' + i, label: 'Scene ' + i, y: (s as HTMLElement).offsetTop + Math.round(vh() * 0.3), duration: 700, dwell: 1500,
  })),
})
const hud = document.getElementById('hud')!
c.subscribe(() => { const s = c.getState(); hud.textContent = `${s.mode} ${s.index}/${s.count} ${s.moving ? 'moving' : ''} ${s.playing ? 'playing' : ''}` })
;(window as unknown as { __clicks: number }).__clicks = 0
document.getElementById('btn')!.addEventListener('click', () => { (window as unknown as { __clicks: number }).__clicks++ })
