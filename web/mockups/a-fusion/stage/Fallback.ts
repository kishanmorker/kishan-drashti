// The couple without WebGL (no WebGL2, ?nogl=1, a second context loss) and before the canvas hand-off:
// two stacked <img> layers (A under B). B is revealed through a soft circular wipe from the joined hands; world
// reveals become a clip-path circle growing from the hands on an incoming field layer. Same clock, same poses.
import { COUPLE } from '../../_shared/kit'
import { CAL, D_MAX } from '../calib'
import type { Layout, SceneState, StageLike } from '../clock'
import type { Look } from '../story'
import { WORLDS } from '../worlds'

const URL_OF: Record<Look, string> = {
  lagna: COUPLE.lagna,
  pithi: COUPLE.pithi,
  sangeet: COUPLE.sangeet,
  satak: COUPLE.satak,
  closing: COUPLE.closing,
}

export class DomStage implements StageLike {
  private last = ''
  constructor(
    private box: HTMLElement,
    private a: HTMLImageElement,
    private b: HTMLImageElement,
    private incoming: HTMLElement,
  ) {}

  need() {}

  render(s: SceneState, L: Layout) {
    const { box, look, world } = s
    const p = look.p
    const A = p >= 1 ? look.b : look.a
    const B = look.b
    const morph = look.a !== look.b && p > 0 && p < 1
    const base = this.box.offsetHeight || box.h
    // the soft circular wipe reaches the farthest painted corner (D_MAX box heights) as the change completes
    const R = morph ? p * (D_MAX * 1.06 * base + 24) - 24 : 0
    const sig = `${box.x.toFixed(1)}|${box.y.toFixed(1)}|${box.h.toFixed(1)}|${A}|${B}|${morph ? R.toFixed(1) : '-'}|${world.pass ? world.pass.to + world.pass.front.toFixed(3) : '-'}`
    if (sig === this.last) return
    this.last = sig
    // The layer is sized once (66svh, CSS) and only translated and scaled: never width/height per frame.
    const st = this.box.style
    st.transform = `translate3d(${box.x.toFixed(2)}px, ${box.y.toFixed(2)}px, 0) scale(${(box.h / base).toFixed(4)})`
    if (this.a.dataset.look !== A) {
      this.a.dataset.look = A
      this.a.src = URL_OF[A]
    }
    if (morph) {
      if (this.b.dataset.look !== B) {
        this.b.dataset.look = B
        this.b.src = URL_OF[B]
      }
      const hx = (CAL.hands[0] * 100).toFixed(2)
      const hy = (CAL.hands[1] * 100).toFixed(2)
      const m = `radial-gradient(circle at ${hx}% ${hy}%, #000 ${R.toFixed(1)}px, transparent ${(R + 24).toFixed(1)}px)`
      this.b.style.maskImage = m
      this.b.style.webkitMaskImage = m
      this.b.style.visibility = ''
    } else {
      this.b.style.visibility = 'hidden'
    }
    const inc = this.incoming.style
    if (world.pass) {
      const r = world.pass.front * Math.hypot(Math.max(s.hands.x, L.vw - s.hands.x), Math.max(s.hands.y, L.lvh - s.hands.y)) * 1.02
      inc.backgroundColor = WORLDS[world.pass.to].field
      inc.clipPath = `circle(${r.toFixed(1)}px at ${s.hands.x.toFixed(1)}px ${s.hands.y.toFixed(1)}px)`
      inc.visibility = 'visible'
    } else inc.visibility = 'hidden'
  }
}
