// The title-fit engine (spec 2.2): chooses width axis and size together under a height cap, so short words become
// monuments and long ones condense. Lines break only between words (Intl.Segmenter), never inside a Gujarati
// conjunct. Measured once per (lang, text, measure, cap) with a hidden DOM probe, batched into one layout.
import type { Lang } from '../data/copy'

export interface Fit {
  size: number
  wdth: number
  lines: string[]
}
export interface FitReq {
  key: string
  text: string
  /** Measure (px) the widest line must fit. */
  M: number
  /** Height cap (px) for all lines together (each line is 1.24 em: 1.04 line + 0.2 em clearance). */
  Hc: number
  maxSize?: number
  minSize?: number
  /** Allow one break between words (default true). */
  breakable?: boolean
  /** Restrict the width axis (e.g. the welcome doorposts are always 75). */
  wdths?: number[]
  weight?: number
  /** Line pitch in em used by the height cap (default 1.24). */
  lh?: number
}

const WDTHS = [75, 87.5, 100, 112.5, 125]
export const LH = 1.24
/** Room under the last line for below-base matras (ુ, ૂ, ૃ) and conjunct tails, in em. */
export const TAIL = 0.14
const cache = new Map<string, Fit>()

function words(text: string, lang: Lang): { word: string; space: boolean }[] {
  const seg = new Intl.Segmenter(lang, { granularity: 'word' })
  const out: { word: string; space: boolean }[] = []
  for (const s of seg.segment(text)) out.push({ word: s.segment, space: /^\s+$/.test(s.segment) })
  return out
}

/** Candidate line sets: the whole string, or one break at any run of whitespace. */
function candidates(text: string, lang: Lang, breakable: boolean): string[][] {
  const out: string[][] = [[text]]
  if (!breakable) return out
  const segs = words(text, lang)
  let acc = ''
  for (let i = 0; i < segs.length; i++) {
    if (segs[i].space && acc.trim()) {
      const rest = segs
        .slice(i + 1)
        .map((s) => s.word)
        .join('')
      if (rest.trim()) out.push([acc.trim(), rest.trim()])
    }
    acc += segs[i].word
  }
  return out
}

/** Width at 100 px, weight w, for every (text, wdth) pair, in one layout pass. */
function measureMany(items: { text: string; wdth: number; weight: number }[]): number[] {
  const box = document.createElement('div')
  box.setAttribute('aria-hidden', 'true')
  box.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;contain:layout style;white-space:nowrap'
  const spans = items.map((it) => {
    const s = document.createElement('span')
    s.textContent = it.text
    s.style.cssText = `display:inline-block;font-family:var(--font-anek);font-size:100px;line-height:1;font-weight:${it.weight};font-stretch:${it.wdth}%;font-kerning:normal`
    box.appendChild(s)
    box.appendChild(document.createElement('br'))
    return s
  })
  document.body.appendChild(box)
  const ws = spans.map((s) => s.getBoundingClientRect().width)
  box.remove()
  return ws
}

/** `cacheable` is false while the language's faces are still loading: a fit measured on a fallback face must not
 *  outlive it (QA: after a switch to हि the Lagna title kept a fallback fit and overflowed by 99 px). */
export function fitAll(reqs: FitReq[], lang: Lang, cacheable = true): Map<string, Fit> {
  const out = new Map<string, Fit>()
  const todo: { req: FitReq; ck: string; cands: string[][] }[] = []
  for (const r of reqs) {
    const ck = `${lang}|${r.text}|${Math.round(r.M)}|${Math.round(r.Hc)}|${r.maxSize ?? 180}|${(r.wdths ?? WDTHS).join(',')}|${r.weight ?? 760}|${r.breakable !== false}|${r.lh ?? LH}`
    const hit = cacheable ? cache.get(ck) : undefined
    if (hit) out.set(r.key, hit)
    else todo.push({ req: r, ck, cands: candidates(r.text, lang, r.breakable !== false) })
  }
  if (!todo.length) return out
  // Collect unique (line, wdth-end) pairs.
  const idx = new Map<string, number>()
  const items: { text: string; wdth: number; weight: number }[] = []
  const need = (text: string, wdth: number, weight: number) => {
    const k = `${text}|${wdth}|${weight}`
    if (!idx.has(k)) {
      idx.set(k, items.length)
      items.push({ text, wdth, weight })
    }
  }
  for (const t of todo) {
    const ws = t.req.wdths ?? WDTHS
    const lo = Math.min(...ws)
    const hi = Math.max(...ws)
    for (const c of t.cands) for (const line of c) need(line, lo, t.req.weight ?? 760), need(line, hi, t.req.weight ?? 760)
  }
  const widths = measureMany(items)
  const width = (text: string, wdth: number, weight: number) => widths[idx.get(`${text}|${wdth}|${weight}`)!]

  for (const t of todo) {
    const r = t.req
    const ws = r.wdths ?? WDTHS
    const lo = Math.min(...ws)
    const hi = Math.max(...ws)
    const weight = r.weight ?? 760
    const maxSize = r.maxSize ?? 180
    const minSize = r.minSize ?? 36
    let best: (Fit & { fill: number }) | null = null
    for (const c of t.cands) {
      for (const wd of ws) {
        const k = hi === lo ? 0 : (wd - lo) / (hi - lo)
        let widest = 0
        for (const line of c) {
          const a = width(line, lo, weight)
          const b = width(line, hi, weight)
          widest = Math.max(widest, a + (b - a) * k)
        }
        if (!widest) continue
        const size = Math.max(minSize, Math.min(maxSize, (r.M * 100) / widest, r.Hc / (c.length * (r.lh ?? LH) + TAIL)))
        const fill = (widest * size) / 100 / r.M
        const better =
          !best ||
          size > best.size + 0.75 ||
          (Math.abs(size - best.size) <= 0.75 &&
            (c.length < best.lines.length || (c.length === best.lines.length && fill <= 1.001 && fill > best.fill)))
        if (better) best = { size, wdth: wd, lines: c, fill }
      }
    }
    const fit: Fit = best ? { size: Math.floor(best.size * 10) / 10, wdth: best.wdth, lines: best.lines } : { size: minSize, wdth: 75, lines: [r.text] }
    if (cacheable) cache.set(t.ck, fit)
    out.set(r.key, fit)
  }
  return out
}
