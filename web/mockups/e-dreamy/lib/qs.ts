// Query flags and the small remembered settings (language, sound). Flags are read once at start-up.
import type { LangCode } from '@/components/LanguageSelect'

export const qs = new URLSearchParams(typeof location !== 'undefined' ? location.search : '')

const KEY = 'e-dreamy:'
export const store = {
  get(k: string): string | null {
    try {
      return localStorage.getItem(KEY + k)
    } catch {
      return null
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(KEY + k, v)
    } catch {
      /* private mode: not remembered */
    }
  },
}

export function initialLang(): LangCode {
  const q = qs.get('lang')
  if (q === 'gu' || q === 'en' || q === 'hi') return q
  const s = store.get('lang')
  return s === 'en' || s === 'hi' ? s : 'gu'
}

type NetInfo = { saveData?: boolean; effectiveType?: string }
export const net = (): NetInfo => (navigator as Navigator & { connection?: NetInfo }).connection ?? {}

/** Sound is on by default, off under Save-Data; the guest's own choice is remembered. */
export function initialSound(): boolean {
  const s = store.get('sound')
  if (s === '1' || s === '0') return s === '1'
  return !net().saveData
}

/** `?to=Name`: stripped of tags and control characters, cut at 40 characters. */
export function guestName(): string | null {
  const raw = qs.get('to')
  if (!raw) return null
  const clean = raw
    .replace(/<[^>]*>/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
    .trim()
    .slice(0, 40)
  return clean || null
}

export const flags = {
  open: qs.get('open') === '1',
  pages: qs.get('pages') === '1' || qs.get('nogl') === '1',
  snap: qs.get('snap') !== '0',
  slots: qs.get('slots') === '1',
  perf: qs.get('perf') === '1',
  tier: ((): 0 | 1 | 2 | null => {
    const t = qs.get('tier')
    return t === '0' ? 0 : t === '1' ? 1 : t === '2' ? 2 : null
  })(),
  veil: ((): number | null => {
    const v = qs.get('veil')
    if (v == null) return null
    const n = Number(v)
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : null
  })(),
  align: qs.get('align') === '1',
}
