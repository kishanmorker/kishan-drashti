// Gujarati-safe text splitting: only at word boundaries (Intl.Segmenter), never by code point, so conjuncts such
// as ગ્ન, ધ્ય and પ્ર and every matra stay whole.
import type { LangCode } from '@/components/LanguageSelect'

export interface Seg {
  text: string
  word: boolean
}

const cache = new Map<string, Seg[]>()

export function words(text: string, lang: LangCode): Seg[] {
  const key = lang + '|' + text
  const hit = cache.get(key)
  if (hit) return hit
  let out: Seg[]
  try {
    const seg = new Intl.Segmenter(lang, { granularity: 'word' })
    out = []
    for (const s of seg.segment(text)) {
      const w = s.isWordLike ?? /\S/.test(s.segment)
      const prev = out[out.length - 1]
      // keep punctuation glued to the word before it (, ॥ ।)
      if (!w && prev && prev.word && /^[^\s]+$/.test(s.segment)) prev.text += s.segment
      else if (w && prev && !prev.word && /^[^\s]+$/.test(prev.text)) {
        prev.text += s.segment
        prev.word = true
      } else out.push({ text: s.segment, word: w })
    }
  } catch {
    out = text.split(/(\s+)/).filter(Boolean).map((t) => ({ text: t, word: /\S/.test(t) }))
  }
  cache.set(key, out)
  return out
}

/** Only the visible word groups (spaces dropped). */
export function wordList(text: string, lang: LangCode): string[] {
  return words(text, lang)
    .filter((s) => s.word || /\S/.test(s.text))
    .map((s) => s.text)
}

/** Key word whose axes animate as a title lands (one word at a time). */
export const KEY_WORDS: Record<LangCode, string[]> = {
  gu: ['પીઠી', 'સંગીત', 'સાતક', 'લગ્ન', 'પધારશોજી'],
  en: ['Pithi', 'Sangeet', 'Satak', 'Lagna', 'Blessings'],
  hi: ['पीठी', 'संगीत', 'सातक', 'विवाह', 'पधारें'],
}

export function keyIndex(ws: string[], lang: LangCode): number {
  const keys = KEY_WORDS[lang]
  for (const k of keys) {
    const i = ws.findIndex((w) => w.includes(k))
    if (i >= 0) return i
  }
  return ws.length - 1
}
