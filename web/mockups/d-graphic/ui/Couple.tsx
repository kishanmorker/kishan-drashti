// A cutout (couple or solo) as a plain <img> at native DPR, with its baked die-cut sticker (keyline + print) on a
// canvas behind it. The sticker is baked only while the chapter is near, in an idle slot.
import { useCallback, useEffect, useRef, type CSSProperties, type Ref } from 'react'
import { gsap } from 'gsap'
import { bakeSticker, idle, releaseSticker, useNear } from '../sticker'
import { ANCHORS, type Box } from '../anchors'
import { haptic } from '../audio'
import { usePaletteId } from '../palette'

/** The sticker squish (finish pass): a tapped couple squashes into the page and springs back, with a haptic tick. */
export function squish(el: HTMLElement | null) {
  haptic(8)
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  gsap.killTweensOf(el)
  gsap
    .timeline()
    .set(el, { transformOrigin: '50% 100%' })
    .to(el, { scaleX: 1.07, scaleY: 0.9, duration: 0.09, ease: 'power2.out' })
    .to(el, { scaleX: 0.97, scaleY: 1.05, duration: 0.14, ease: 'power2.out' })
    .to(el, { scaleX: 1, scaleY: 1, duration: 0.42, ease: 'elastic.out(1, 0.45)', clearProps: 'transform,transformOrigin' })
}

const SHOW_ANCHORS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('anchors') === '1'

export interface BoxLike {
  left: number
  top: number
  w: number
  h: number
}

export function Cutout({
  chapter, src, box, natural, print, alt, crop, keyline, sticker, wrapRef, imgRef, style, className = '', eager = false, tap = false,
}: {
  chapter: string
  src: string
  box: BoxLike
  natural: { w: number; h: number }
  print: string
  alt: string
  crop?: { keep: 'right' | 'left'; x: number }
  keyline: number
  sticker: boolean
  wrapRef?: Ref<HTMLDivElement>
  imgRef?: (el: HTMLImageElement | null) => void
  style?: CSSProperties
  className?: string
  eager?: boolean
  /** Tap to squish (the couple stickers). */
  tap?: boolean
}) {
  const near = useNear(chapter) || eager
  // the keyline (chokha) and the print are baked into the canvas: a palette switch bakes them again
  const palette = usePaletteId()
  const canvas = useRef<HTMLCanvasElement>(null)
  const img = useRef<HTMLImageElement | null>(null)
  const pad = 14
  const setImg = useCallback(
    (el: HTMLImageElement | null) => {
      img.current = el
      imgRef?.(el)
    },
    [imgRef],
  )

  useEffect(() => {
    const cv = canvas.current
    if (!cv) return
    if (!near || !sticker) {
      releaseSticker(cv)
      return
    }
    let off = false
    const run = async () => {
      const im = img.current
      if (!im) return
      if (!im.complete || !im.naturalWidth) await new Promise((r) => im.addEventListener('load', r, { once: true }))
      // The bake draws from an ImageBitmap decoded off the main thread (QA: drawing the <img> of a hidden page made
      // Chrome decode the 1220x1514 file synchronously inside the bake, 15-25 ms of a 17-29 ms task)
      let src: CanvasImageSource = im
      let srcH = im.naturalHeight
      try {
        const bm = await createImageBitmap(await (await fetch(im.currentSrc || im.src)).blob())
        src = bm
        srcH = bm.height
      } catch {
        try {
          await im.decode()
        } catch {
          /* decoded on paint */
        }
      }
      const done = () => {
        if (src instanceof ImageBitmap) src.close()
      }
      if (off) return done()
      idle(() => {
        if (off || !canvas.current) return done()
        bakeSticker(canvas.current, {
          img: src,
          srcH,
          w: box.w,
          h: box.h,
          pad,
          keyline,
          print: 6,
          printColor: print,
          crop: crop ? { ...crop, srcW: natural.w } : undefined,
          dpr: Math.min(2, window.devicePixelRatio || 1),
        })
        done()
      }, 300)
    }
    void run()
    return () => {
      off = true
    }
  }, [near, sticker, box.w, box.h, print, src, keyline, crop?.keep, crop?.x, natural.w, palette])

  // ?anchors=1: the per-style anchors (alpha box, faces, crop line) drawn over the cutout for review
  const k = box.w / natural.w
  const boxes: Box[] = !SHOW_ANCHORS ? [] : crop ? [crop.keep === 'right' ? ANCHORS.groom.box : ANCHORS.bride.box] : [ANCHORS.couple, ANCHORS.faceBride, ANCHORS.faceGroom]
  return (
    <div
      className={`couple ${tap ? 'tap ' : ''}${className}`}
      ref={wrapRef}
      onClick={tap ? (e) => squish(e.currentTarget) : undefined}
      style={{ left: box.left, top: box.top, width: box.w, height: box.h, ...style }}
    >
      <canvas ref={canvas} aria-hidden="true" width={1} height={1} style={{ left: -pad, top: -pad, width: box.w + 2 * pad, height: box.h + 2 * pad }} />
      <img ref={setImg} src={src} alt={alt} width={natural.w} height={natural.h} decoding="async" draggable={false} />
      {boxes.map((b, i) => (
        <i key={i} aria-hidden="true" style={{ position: 'absolute', left: b.x0 * k, top: b.y0 * k, width: (b.x1 - b.x0) * k, height: (b.y1 - b.y0) * k, outline: '2px dashed #00f0ff', pointerEvents: 'none' }} />
      ))}
      {SHOW_ANCHORS && crop ? <i aria-hidden="true" style={{ position: 'absolute', left: crop.x * k, top: 0, width: 0, height: '100%', borderLeft: '2px solid #ff00aa' }} /> : null}
    </div>
  )
}
