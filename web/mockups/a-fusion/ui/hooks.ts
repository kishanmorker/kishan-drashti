import { useCallback, useEffect, useRef, useState } from 'react'
import { clock, type KfSource, type TrackOpts } from '../clock'
import type { ChId, CloseKey } from '../story'

/** Callback ref that registers an element with the clock for one chapter's keyframes (local svh). */
export function useTrack<T extends HTMLElement = HTMLElement>(ch: ChId, src: KfSource, opts?: TrackOpts) {
  const srcRef = useRef(src)
  srcRef.current = src
  return useCallback(
    (el: T | null) => {
      if (!el) return
      return clock.track(ch, el, (L) => {
        const s = srcRef.current
        return typeof s === 'function' ? s(L) : s
      }, opts)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ch],
  )
}

/** Marks a reading block whose bottom solves the CLOSE camera below it. */
export function useReader(key: CloseKey) {
  return useCallback((el: HTMLElement | null) => {
    clock.reader(key, el)
    if (!el) return
    return () => clock.reader(key, null)
  }, [key])
}

/** Viewport metrics: width and px per svh (URL-bar changes ignored). */
export function useViewport() {
  const read = () => {
    const vw = document.documentElement.clientWidth || innerWidth
    let svh = innerHeight / 100
    try {
      const p = document.createElement('div')
      p.style.cssText = 'position:fixed;top:0;left:0;height:100svh;width:0;visibility:hidden'
      document.body.appendChild(p)
      svh = p.offsetHeight / 100 || svh
      p.remove()
    } catch {
      /* noop */
    }
    return { vw, svh, vh: innerHeight }
  }
  const [v, setV] = useState(read)
  useEffect(() => {
    let w = innerWidth
    const on = () => {
      if (innerWidth === w) return
      w = innerWidth
      setV(read())
    }
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])
  return v
}

export const qs = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')
