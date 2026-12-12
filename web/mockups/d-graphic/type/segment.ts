// Grapheme clusters for Gujarati and Devanagari (never split by code point: GSAP SplitText breaks conjuncts such as
// ગ્ન and ધ્ય). If the engine splits at a virama (no Unicode 15.1 conjunct rule), the pieces are merged again.
const JOINER = /[્्‌‍]$/
const MARK = /^\p{M}/u

type Seg = { segment(input: string): Iterable<{ segment: string }> }
let seg: Seg | null | undefined

function segmenter(): Seg | null {
  if (seg !== undefined) return seg
  const I = Intl as unknown as { Segmenter?: new (l: string, o: { granularity: 'grapheme' }) => Seg }
  seg = I.Segmenter ? new I.Segmenter('gu', { granularity: 'grapheme' }) : null
  return seg
}

/** Clusters of `text`; spaces are kept as their own items. Returns null when no segmenter exists (pop by word). */
export function clusters(text: string): string[] {
  const s = segmenter()
  if (!s) return text.split(/(\s+)/).filter(Boolean)
  const out: string[] = []
  for (const { segment } of s.segment(text)) {
    const last = out[out.length - 1]
    if (last !== undefined && last.trim() && (JOINER.test(last) || MARK.test(segment))) out[out.length - 1] = last + segment
    else out.push(segment)
  }
  return out
}

/** Boot self-test from the spec: લગ્ન is લ + ગ્ન and સંધ્યા is સં + ધ્યા. */
export function segmentSelfTest(): boolean {
  const a = clusters('લગ્ન')
  const b = clusters('સંધ્યા')
  return a.length === 2 && a[1] === 'ગ્ન' && b.length === 2 && b[1] === 'ધ્યા'
}
