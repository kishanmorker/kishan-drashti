// The RSVP burst (wow pass): a tap on a WhatsApp RSVP button opens a bandhani rosette out of the tap point, the way a
// tied motif sits on the cloth: three rings of dots (8, 12, 16), each dot with its pinhole eye in the field colour, in
// the four ceremony dyes (genda, gali, haldi, sindoor). The rings turn a little against each other as they open, then
// the dots shrink away. Web Animations on transform and opacity only, 660 ms at most including the stagger, and the
// layer is removed when it ends: nothing is left running. Nothing at all in reduced motion. (A kanku centre knot was
// the accessory removed at the end: it is not one of the four dyes and sat on the button's label for 150 ms.)
import { C, PAL } from '../palette'

// the four ceremony dyes of the current palette (read at the tap, so a palette switch is followed)
const dyes = () => [PAL.pithi.field, PAL.sangeet.field, PAL.satak.field, PAL.lagna.field]
const RINGS = [
  { n: 8, r: 50, size: 16, spin: 14, delay: 0 },
  { n: 12, r: 94, size: 13, spin: -10, delay: 40 },
  { n: 16, r: 136, size: 10, spin: 8, delay: 80 },
]

/** Throws the rosette at the tap (or at the element's centre for a keyboard press). `still`: the plain document. */
export function dyeBurst(e: { clientX: number; clientY: number; detail: number; currentTarget: EventTarget & Element }, still = false) {
  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = e.currentTarget.getBoundingClientRect()
  const tapped = e.detail > 0 && (e.clientX || e.clientY)
  const x = tapped ? e.clientX : r.left + r.width / 2
  const y = tapped ? e.clientY : r.top + r.height / 2
  const layer = document.createElement('div')
  layer.setAttribute('aria-hidden', 'true')
  layer.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:0;height:0;z-index:70;pointer-events:none`
  const eye = C.mor
  const dot = (size: number, col: string) => {
    const d = document.createElement('i')
    d.style.cssText = `position:absolute;left:${-size / 2}px;top:${-size / 2}px;width:${size}px;height:${size}px;border-radius:50%;` +
      `background:radial-gradient(circle,${eye} 0 23%,${col} 27%);opacity:0`
    layer.appendChild(d)
    return d
  }
  const anims: Animation[] = []
  const ease = 'cubic-bezier(.2,.8,.3,1)'
  RINGS.forEach((ring, ri) => {
    for (let i = 0; i < ring.n; i++) {
      const a = (360 * i) / ring.n + (ri % 2 ? 180 / ring.n : 0)
      const d = dot(ring.size, dyes()[(i + ri) % dyes().length])
      // the rosette opens fast (ease-out to 0.5), then the dots shrink away as the rings finish turning
      anims.push(d.animate([
        { transform: `rotate(${a}deg) translateX(0px) scale(.3)`, opacity: 1, easing: ease },
        { transform: `rotate(${a + ring.spin * 0.7}deg) translateX(${ring.r * 0.9}px) scale(1)`, opacity: 1, offset: 0.5, easing: 'cubic-bezier(.45,0,.75,1)' },
        { transform: `rotate(${a + ring.spin}deg) translateX(${ring.r}px) scale(0)`, opacity: 0.5 },
      ], { duration: 580, delay: ring.delay, fill: 'both' }))
    }
  })
  document.body.appendChild(layer)
  let gone = false
  const end = () => {
    if (gone) return
    gone = true
    layer.remove()
  }
  Promise.all(anims.map((an) => an.finished)).then(end, end)
  // belt and braces: a background tab (WhatsApp opening) can hold the animations; the layer never outlives 1.5 s
  window.setTimeout(end, 1500)
}
