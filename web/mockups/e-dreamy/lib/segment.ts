// Gujarati-safe splitting: only at word boundaries (Intl.Segmenter), never by code point, so conjuncts such as
// ગ્ન, ધ્ય and પ્ર and every matra stay whole. Used for balanced two-line titles and the shloka's half-lines.
import type { LangCode } from '@/components/LanguageSelect'

const cache = new Map<string, string[]>()

/** The words of a line with their trailing punctuation kept on them (। ॥ , stay with the word before). */
export function words(text: string, lang: LangCode): string[] {
  const key = lang + '|' + text
  const hit = cache.get(key)
  if (hit) return hit
  let out: string[] = []
  try {
    const seg = new Intl.Segmenter(lang, { granularity: 'word' })
    let cur = ''
    for (const s of seg.segment(text)) {
      if (/^\s+$/.test(s.segment)) {
        if (cur) out.push(cur)
        cur = ''
      } else cur += s.segment
    }
    if (cur) out.push(cur)
  } catch {
    out = text.split(/\s+/).filter(Boolean)
  }
  cache.set(key, out)
  return out
}

/** Splits a line in two at the word boundary nearest its middle (by characters), for balanced lines. */
export function halves(text: string, lang: LangCode): [string, string] {
  const ws = words(text, lang)
  if (ws.length < 2) return [text, '']
  const total = ws.reduce((n, w) => n + w.length, 0) + ws.length - 1
  let best = 1
  let bestD = Infinity
  let run = 0
  for (let i = 0; i < ws.length - 1; i++) {
    run += ws[i].length + (i > 0 ? 1 : 0)
    const d = Math.abs(run - (total - run - 1))
    if (d < bestD) {
      bestD = d
      best = i + 1
    }
  }
  return [ws.slice(0, best).join(' '), ws.slice(best).join(' ')]
}

/** The two halves of a shloka line, split at the danda-free word boundary nearest the middle. */
export function shlokaHalves(line: string, lang: LangCode): [string, string] {
  return halves(line, lang)
}
