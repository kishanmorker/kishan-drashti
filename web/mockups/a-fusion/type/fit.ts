// Line fitting for the ceremony voice: measure a hidden clone at the final axes (after document.fonts.load of the
// exact weight and script), then size each title to its column. Lines are built from whole words only.
import type { LangCode } from '@/components/LanguageSelect'
import { wordList } from './segment'

export const FAMILY = '"Anek Gujarati", "Anek Devanagari", system-ui, sans-serif'
export const DISPLAY = { w: 780, d: 118 }

let probe: HTMLSpanElement | null = null
const widths = new Map<string, number>()

/* Every time a font face finishes loading (including after the 1.5 s show-anyway timeout), measurements are
   dropped and subscribers re-fit: titles never keep widths measured with a fallback face. */
let epoch = 1
const subs = new Set<(e: number) => void>()
export const fontEpoch = () => epoch
export function onFontEpoch(fn: (e: number) => void) {
  subs.add(fn)
  return () => {
    subs.delete(fn)
  }
}
const bump = () => {
  widths.clear()
  epoch++
  for (const f of subs) f(epoch)
}
if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.addEventListener('loadingdone', () => bump())
}

function measure(text: string, w = DISPLAY.w, d = DISPLAY.d): number {
  const key = `${w}|${d}|${text}`
  const hit = widths.get(key)
  if (hit !== undefined) return hit
  if (!probe) {
    probe = document.createElement('span')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = `position:absolute;left:-9999px;top:0;white-space:pre;font-size:100px;line-height:1;font-family:${FAMILY};visibility:hidden;font-kerning:normal`
    document.body.appendChild(probe)
  }
  probe.style.fontVariationSettings = `'wght' ${w}, 'wdth' ${d}`
  probe.textContent = text
  const width = probe.getBoundingClientRect().width
  // Only cache widths measured with the real face: a fallback measurement is used once, the face is asked for,
  // and its arrival moves the font epoch so every title re-fits.
  const spec = `${w} 100px "Anek Gujarati", "Anek Devanagari"`
  let ok = true
  try {
    ok = document.fonts ? document.fonts.check(spec, text) : true
  } catch {
    ok = true
  }
  if (ok) widths.set(key, width)
  else document.fonts?.load(spec, text).catch(() => {})
  return width
}

/** Width (px) of `text` at `size` px in the display voice. */
export function widthAt(text: string, size: number, w = DISPLAY.w, d = DISPLAY.d) {
  return (measure(text, w, d) * size) / 100
}

/** Font size that makes `text` exactly `target` px wide, clamped. */
export function fitSize(text: string, target: number, min: number, max: number, w = DISPLAY.w, d = DISPLAY.d) {
  const w100 = measure(text, w, d)
  if (!w100) return min
  return Math.max(min, Math.min(max, (target / w100) * 100))
}

/** Balanced lines (1-3) of whole words, sized to `target` px: the fewest lines whose size reaches `prefer`. */
export function fitLines(
  text: string,
  lang: LangCode,
  target: number,
  min: number,
  max: number,
  prefer: number,
  maxLines = 2,
  cap: (lines: number) => number = () => Infinity,
): { lines: string[]; size: number } {
  const ws = wordList(text, lang)
  // Compare effective sizes (width fit, max and the height cap for that many lines), never the clamped minimum:
  // a line that only "fits" because of the minimum would overflow. More lines only if clearly bigger.
  let best: { lines: string[]; size: number } | null = null
  for (let n = 1; n <= Math.min(maxLines, ws.length); n++) {
    const lines = balance(ws, n)
    const widest = Math.max(...lines.map((l) => measure(l)))
    const size = Math.min((target / widest) * 100, max, cap(n))
    if (!best || size > best.size * 1.1) best = { lines, size }
    if (size >= prefer) break
  }
  if (!best) return { lines: [text], size: min }
  return { lines: best.lines, size: Math.max(min, best.size) }
}

function balance(ws: string[], n: number): string[] {
  if (n === 1) return [ws.join(' ')]
  let bestLines: string[] = [ws.join(' ')]
  let bestW = Infinity
  const rec = (start: number, left: number, acc: string[]) => {
    if (left === 1) {
      const lines = [...acc, ws.slice(start).join(' ')]
      const w = Math.max(...lines.map((l) => measure(l)))
      if (w < bestW) {
        bestW = w
        bestLines = lines
      }
      return
    }
    for (let k = start + 1; k <= ws.length - left + 1; k++) rec(k, left - 1, [...acc, ws.slice(start, k).join(' ')])
  }
  rec(0, n, [])
  return bestLines
}

/** Wait for the display voice in this script (with a timeout, then go on with the fallback). */
export function fontsReady(lang: LangCode, text: string, timeout = 1500): Promise<void> {
  if (!document.fonts?.load) return Promise.resolve()
  const fam = lang === 'hi' ? 'Anek Devanagari' : 'Anek Gujarati'
  const loads = [document.fonts.load(`780 100px "${fam}"`, text), document.fonts.load(`480 18px "${fam}"`, text), document.fonts.load(`700 28px "Anek Gujarati"`, 'Aa')]
  return Promise.race([Promise.all(loads).then(() => undefined), new Promise<void>((r) => setTimeout(r, timeout))]).then(() => {
    widths.clear()
  })
}

/** Forget cached metrics (called when the font epoch moves). */
export function resetMetrics() {
  widths.clear()
}
