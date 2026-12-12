// The page sweep (picker, recap titles, back to top): the kanku line enters from the left dragging a solid panel of
// the target's paper (260 ms, power2.in); behind it the page jumps and renders the target rest; the panel leaves to the
// right (260 ms, power2.out). A wipe behind a solid shape, never a cross-fade; instant under reduced motion.
import { prefersReducedMotion } from '../../_shared/kit'
import type { Paper } from '../chapters'
import { POWER2_IN, POWER2_OUT } from './ease'

let running = false

export function pageSweep(el: HTMLElement | null, paper: Paper, jump: () => void, done: () => void) {
  if (running) return
  if (!el || prefersReducedMotion() || !el.animate) {
    jump()
    done()
    return
  }
  running = true
  el.dataset.paper = paper
  const a = el.animate([{ transform: 'translateX(-112%)' }, { transform: 'translateX(0)' }], { duration: 260, easing: POWER2_IN, fill: 'forwards' })
  a.onfinish = () => {
    jump()
    requestAnimationFrame(() => {
      const b = el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(112%)' }], { duration: 260, easing: POWER2_OUT, fill: 'forwards' })
      b.onfinish = () => {
        a.cancel()
        b.cancel()
        running = false
        done()
      }
    })
  }
}
