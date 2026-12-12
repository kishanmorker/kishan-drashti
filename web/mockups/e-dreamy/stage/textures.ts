// Figure textures: decoded and resized in a worker with createImageBitmap (premultiplied, resized for the tier), kept
// until the stage uploads them, then closed. Load order: the hero before first paint (main.tsx), the solos and the
// next ceremony at idle, one chapter ahead. Nothing from the gallery enters WebGL.
import { COUPLE } from '../../_shared/kit'
import { INTRO } from '../../_shared/intro'
import { TIER, type Tier } from './tiers'

export type FigKey = 'lagna' | 'pithi' | 'sangeet' | 'satak' | 'closing' | 'groom' | 'bride'

export const FIG_URL: Record<FigKey, string> = {
  lagna: COUPLE.lagna,
  pithi: COUPLE.pithi,
  sangeet: COUPLE.sangeet,
  satak: COUPLE.satak,
  closing: COUPLE.closing,
  groom: INTRO.gu.groom.image,
  bride: INTRO.gu.bride.image,
}

type Decoded = ImageBitmap | HTMLImageElement

const ready = new Map<FigKey, Decoded>()
const pending = new Map<FigKey, Promise<Decoded | null>>()
let resizeOk: boolean | null = null

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => (im.decode ? im.decode().catch(() => {}).then(() => res(im)) : res(im))
    im.onerror = () => rej(new Error('image failed: ' + url))
    im.src = url
  })
}

// the decode-and-resize worker (one, made on first use); null once it has failed: the page then decodes itself
let worker: Worker | null | undefined
let seq = 0
const jobs = new Map<number, (b: ImageBitmap | null) => void>()

function decodeInWorker(url: string, height: number, low: boolean): Promise<ImageBitmap | null> {
  if (worker === undefined) {
    try {
      worker = typeof Worker === 'function' && typeof createImageBitmap === 'function' ? new Worker(new URL('./decode.worker.ts', import.meta.url), { type: 'module' }) : null
      if (worker) {
        worker.onmessage = (e: MessageEvent<{ id: number; bmp?: ImageBitmap }>) => {
          const f = jobs.get(e.data.id)
          jobs.delete(e.data.id)
          f?.(e.data.bmp ?? null)
        }
        worker.onerror = () => {
          worker = null
          jobs.forEach((f) => f(null))
          jobs.clear()
        }
      }
    } catch {
      worker = null
    }
  }
  const w = worker
  if (!w) return Promise.resolve(null)
  const id = ++seq
  return new Promise((res) => {
    jobs.set(id, res)
    w.postMessage({ id, url: new URL(url, location.href).href, height, low })
  })
}

async function decode(url: string, height: number, low: boolean): Promise<Decoded> {
  // off the main thread first (QA, 12 Dec: the resize ran on the page's main thread, 42-46 ms at 4x mid-scroll)
  const fromWorker = await decodeInWorker(url, height, low)
  if (fromWorker) return fromWorker
  if (typeof createImageBitmap === 'function' && resizeOk !== false) {
    try {
      const r = await fetch(url, { priority: low ? 'low' : 'auto' } as RequestInit)
      const blob = await r.blob()
      const bmp = await createImageBitmap(blob, {
        premultiplyAlpha: 'premultiply',
        colorSpaceConversion: 'none',
        resizeHeight: height,
        resizeQuality: 'high',
      })
      resizeOk = true
      return bmp
    } catch {
      resizeOk = false
    }
  }
  // no createImageBitmap resize: decode full size and let mipmaps do the work
  return loadImg(url)
}

export function figHeight(key: FigKey, tier: Tier): number {
  return key === 'groom' || key === 'bride' ? TIER.soloH[tier] : TIER.coupleH[tier]
}

/** Starts (or joins) the decode of a figure. */
export function want(key: FigKey, tier: Tier, low = true): Promise<Decoded | null> {
  const hit = ready.get(key)
  if (hit) return Promise.resolve(hit)
  const p = pending.get(key)
  if (p) return p
  const job = decode(FIG_URL[key], figHeight(key, tier), low)
    .then((d) => {
      ready.set(key, d)
      pending.delete(key)
      return d
    })
    .catch(() => {
      pending.delete(key)
      return null
    })
  pending.set(key, job)
  return job
}

/** Hands a decoded figure to the stage (and forgets it here: the bitmap is closed after the upload). */
export function take(key: FigKey): Decoded | null {
  const d = ready.get(key)
  if (!d) return null
  ready.delete(key)
  return d
}

export function isDecoded(key: FigKey) {
  return ready.has(key)
}

export function release(d: Decoded) {
  if (typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap) d.close()
}

/** Decodes during idle time (requestIdleCallback where it exists). */
export function idle(fn: () => void, timeout = 600) {
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  if (ric) ric(fn, { timeout })
  else setTimeout(fn, 60)
}
