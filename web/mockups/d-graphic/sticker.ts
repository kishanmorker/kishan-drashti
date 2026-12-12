// The die-cut sticker behind a cutout (spec 6.2): a chokha keyline (the alpha dilated by stamping it around a circle)
// and the page's counter colour printed 6 px down-right. The art itself stays a plain <img> and is never filtered.
// Solos are cropped at their crop line first, so the keyline never traces the cut.
import { useSyncExternalStore } from 'react'
import { C } from './palette'

export interface BakeOpts {
  /** The decoded cutout (an ImageBitmap decoded off the main thread, or the <img> itself), srcH px tall. */
  img: CanvasImageSource
  srcH: number
  /** Box size in CSS px (the image is drawn to fill it). */
  w: number
  h: number
  pad: number
  keyline: number
  print: number
  printColor: string
  /** Keep only x >= from or x <= to (image px of a source that is srcW wide). */
  crop?: { keep: 'right' | 'left'; x: number; srcW: number }
  dpr: number
}

let scratchA: HTMLCanvasElement | null = null
let scratchB: HTMLCanvasElement | null = null
const scratch = (c: HTMLCanvasElement | null, w: number, h: number) => {
  const cv = c ?? document.createElement('canvas')
  if (cv.width !== w) cv.width = w
  if (cv.height !== h) cv.height = h
  return cv
}

export function bakeSticker(out: HTMLCanvasElement, o: BakeOpts) {
  const t0 = performance.now()
  const d = o.dpr
  const W = Math.max(1, Math.round((o.w + 2 * o.pad) * d))
  const H = Math.max(1, Math.round((o.h + 2 * o.pad) * d))
  // 1. the cutout (cropped) at display size
  scratchA = scratch(scratchA, W, H)
  const a = scratchA.getContext('2d')!
  a.clearRect(0, 0, W, H)
  const px = o.pad * d
  if (o.crop) {
    const k = (o.w * d) / o.crop.srcW
    if (o.crop.keep === 'right') {
      a.drawImage(o.img, o.crop.x, 0, o.crop.srcW - o.crop.x, o.srcH, px + o.crop.x * k, px, (o.crop.srcW - o.crop.x) * k, o.h * d)
    } else {
      a.drawImage(o.img, 0, 0, o.crop.x, o.srcH, px, px, o.crop.x * k, o.h * d)
    }
  } else {
    a.drawImage(o.img, px, px, o.w * d, o.h * d)
  }
  // 2. dilate: 16 stamps around a circle of radius k and 8 at k/2, then fill with chokha (QA: 48 stamps cost more for
  //    scallops under 0.2 px either way)
  scratchB = scratch(scratchB, W, H)
  const b = scratchB.getContext('2d')!
  b.globalCompositeOperation = 'source-over'
  b.clearRect(0, 0, W, H)
  const r = o.keyline * d
  if (r > 0) {
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2
      b.drawImage(scratchA, Math.cos(t) * r, Math.sin(t) * r)
      if (i % 2 === 0) b.drawImage(scratchA, Math.cos(t + 0.2) * r * 0.5, Math.sin(t + 0.2) * r * 0.5)
    }
  }
  b.drawImage(scratchA, 0, 0)
  b.globalCompositeOperation = 'source-in'
  b.fillStyle = C.chokha
  b.fillRect(0, 0, W, H)
  b.globalCompositeOperation = 'source-over'
  // 3. print (the keyline shape in the counter colour, offset), then the keyline
  if (out.width !== W) out.width = W
  if (out.height !== H) out.height = H
  const c = out.getContext('2d')!
  c.globalCompositeOperation = 'source-over'
  c.clearRect(0, 0, W, H)
  if (o.print > 0) {
    c.drawImage(scratchB, o.print * d, o.print * d)
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = o.printColor
    c.fillRect(0, 0, W, H)
    c.globalCompositeOperation = 'source-over'
  }
  if (r > 0) c.drawImage(scratchB, 0, 0)
  performance.measure('d:bake', { start: t0 })
}

export function releaseSticker(out: HTMLCanvasElement) {
  out.width = 1
  out.height = 1
}

// Which chapters are near the current one (their stickers are baked; far ones are released).
let near = new Set<string>()
let ver = 0
const subs = new Set<() => void>()
export function setNear(ids: string[]) {
  const next = new Set(ids)
  if (next.size === near.size && [...next].every((i) => near.has(i))) return
  near = next
  ver++
  subs.forEach((f) => f())
}
export function useNear(id: string): boolean {
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => ver,
  )
  return near.has(id)
}

/** Runs f in an idle slot (or soon). */
export function idle(f: () => void, timeout = 600) {
  const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(f, { timeout })
  else setTimeout(f, 32)
}
