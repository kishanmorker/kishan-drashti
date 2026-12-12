// D · Graphic token system: named dyes of the subject (spec section 2.1 and 8). One flat field per page.
//
// Palettes (stage 3, the owner's request of 12 Dec): the dye names are roles, and a palette gives every role a colour.
// mor = the house field, morNight = the house's deep (letterbox bands, the viewer), haldi = the house's display ink and
// accents, chokha = body text on the house, keylines and light faces, gali = ink on light faces, kanku = the accent that
// reads on chokha, disc* = the chandlo discs, genda / rani / sindoor = extra dyes (photo prints, the RSVP rosette).
// PAL gives each page (house, the four ceremonies, closing) its full set. `C` and `PAL` are live objects: applyPalette()
// rewrites them in place and sets the CSS custom properties, so code that reads them at draw time follows at once.
import { useSyncExternalStore } from 'react'
import type { Lang } from './copy'
import type { OpenButtonTheme } from '../_shared/OpenButton'

export interface Tokens {
  mor: string
  morNight: string
  haldi: string
  kanku: string
  gali: string
  chokha: string
  genda: string
  rani: string
  sindoor: string
  /** The chandlo discs (Mangalacharan, the welcome date, the countdown): face, big digits, small text, print. */
  disc: string
  discInk: string
  discText: string
  discPrint: string
}

export type PalKey = 'house' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing'

export interface Pal {
  field: string
  poster: string
  text: string
  /** Dots of the print and the couple's sticker print. */
  counter: string
  /** Secondary text tint (labels) on this field. */
  label: string
  stkBg: string
  stkInk: string
  stkPrint: string
  chipBg: string
  chipInk: string
  chipPrint: string
  /** Dark end of this page's duotone (used only inside the print band). */
  deep: string
  /** The misregistered second plate of the poster (the arrival settle). */
  ghost: string
}

export type PaletteId = 'mor' | 'kumkum' | 'rani' | 'midnight' | 'mehendi' | 'paper'

export interface Palette {
  id: PaletteId
  name: Record<Lang, string>
  C: Tokens
  PAL: Record<PalKey, Pal>
}

/** The first is the original peacock-and-turmeric print. Every pair that carries text is checked in QA (body text
 *  4.5:1, posters 3:1; see LOG-d-graphic.md, stage 3). */
export const PALETTES: Palette[] = [
  {
    id: 'mor',
    name: { gu: 'મોર અને હળદર', en: 'Peacock & Turmeric', hi: 'मोर और हल्दी' },
    C: { mor: '#005C66', morNight: '#00262B', haldi: '#FFC20E', kanku: '#C8102E', gali: '#1E1B5C', chokha: '#FFF8EC', genda: '#F68B1F', rani: '#F05FA6', sindoor: '#9C0B2B', disc: '#C8102E', discInk: '#FFC20E', discText: '#FFF8EC', discPrint: '#FFC20E' },
    PAL: {
      house: { field: '#005C66', poster: '#FFC20E', text: '#FFF8EC', counter: '#FFC20E', label: '#FFC20E', stkBg: '#FFC20E', stkInk: '#1E1B5C', stkPrint: '#C8102E', chipBg: '#FFF8EC', chipInk: '#005C66', chipPrint: '#FFC20E', deep: '#00262B', ghost: '#C8102E' },
      pithi: { field: '#F68B1F', poster: '#1E1B5C', text: '#1E1B5C', counter: '#FFC20E', label: '#1E1B5C', stkBg: '#FFC20E', stkInk: '#1E1B5C', stkPrint: '#1E1B5C', chipBg: '#1E1B5C', chipInk: '#FFF8EC', chipPrint: '#FFC20E', deep: '#5A2A06', ghost: '#FFF8EC' },
      sangeet: { field: '#1E1B5C', poster: '#F05FA6', text: '#FFF8EC', counter: '#F05FA6', label: '#F05FA6', stkBg: '#F05FA6', stkInk: '#1E1B5C', stkPrint: '#FFF8EC', chipBg: '#FFF8EC', chipInk: '#1E1B5C', chipPrint: '#F05FA6', deep: '#0C0B2C', ghost: '#FFC20E' },
      satak: { field: '#FFC20E', poster: '#C8102E', text: '#1E1B5C', counter: '#C8102E', label: '#1E1B5C', stkBg: '#C8102E', stkInk: '#FFF8EC', stkPrint: '#1E1B5C', chipBg: '#1E1B5C', chipInk: '#FFF8EC', chipPrint: '#C8102E', deep: '#3A0610', ghost: '#1E1B5C' },
      lagna: { field: '#9C0B2B', poster: '#FFC20E', text: '#FFF8EC', counter: '#FFC20E', label: '#FFC20E', stkBg: '#FFC20E', stkInk: '#9C0B2B', stkPrint: '#FFF8EC', chipBg: '#FFF8EC', chipInk: '#9C0B2B', chipPrint: '#FFC20E', deep: '#3E0310', ghost: '#F05FA6' },
      closing: { field: '#005C66', poster: '#FFF8EC', text: '#FFF8EC', counter: '#FFC20E', label: '#FFC20E', stkBg: '#FFC20E', stkInk: '#1E1B5C', stkPrint: '#FFF8EC', chipBg: '#FFC20E', chipInk: '#1E1B5C', chipPrint: '#FFF8EC', deep: '#00262B', ghost: '#FFC20E' },
    },
  },
  {
    id: 'kumkum',
    name: { gu: 'કંકુ અને હળદર', en: 'Kumkum & Haldi', hi: 'कुमकुम और हल्दी' },
    C: { mor: '#A30F2B', morNight: '#4A0715', haldi: '#FFC62E', kanku: '#A30F2B', gali: '#3A0A16', chokha: '#FFF4E4', genda: '#F47A1F', rani: '#E8418C', sindoor: '#5E0A1E', disc: '#FFC62E', discInk: '#A30F2B', discText: '#3A0A16', discPrint: '#3A0A16' },
    PAL: {
      house: { field: '#A30F2B', poster: '#FFC62E', text: '#FFF4E4', counter: '#FFC62E', label: '#FFC62E', stkBg: '#FFC62E', stkInk: '#3A0A16', stkPrint: '#FFF4E4', chipBg: '#FFF4E4', chipInk: '#A30F2B', chipPrint: '#FFC62E', deep: '#4A0715', ghost: '#F47A1F' },
      pithi: { field: '#F58220', poster: '#5E0A1E', text: '#3A0A16', counter: '#FFC62E', label: '#3A0A16', stkBg: '#FFC62E', stkInk: '#3A0A16', stkPrint: '#5E0A1E', chipBg: '#5E0A1E', chipInk: '#FFF4E4', chipPrint: '#FFC62E', deep: '#5A2406', ghost: '#FFF4E4' },
      sangeet: { field: '#C2185B', poster: '#FFC62E', text: '#FFF4E4', counter: '#FFC62E', label: '#FFF4E4', stkBg: '#FFC62E', stkInk: '#3A0A16', stkPrint: '#FFF4E4', chipBg: '#FFF4E4', chipInk: '#9E1250', chipPrint: '#FFC62E', deep: '#4A0624', ghost: '#FFC62E' },
      satak: { field: '#1E7A3E', poster: '#FFC62E', text: '#FFF4E4', counter: '#FFC62E', label: '#FFF4E4', stkBg: '#FFC62E', stkInk: '#0F3A1E', stkPrint: '#FFF4E4', chipBg: '#FFF4E4', chipInk: '#165C2E', chipPrint: '#FFC62E', deep: '#0C2E17', ghost: '#A30F2B' },
      lagna: { field: '#5E0A1E', poster: '#FFC62E', text: '#FFF4E4', counter: '#FFC62E', label: '#FFC62E', stkBg: '#FFC62E', stkInk: '#5E0A1E', stkPrint: '#FFF4E4', chipBg: '#FFF4E4', chipInk: '#5E0A1E', chipPrint: '#FFC62E', deep: '#2A0410', ghost: '#E8418C' },
      closing: { field: '#A30F2B', poster: '#FFF4E4', text: '#FFF4E4', counter: '#FFC62E', label: '#FFC62E', stkBg: '#FFC62E', stkInk: '#3A0A16', stkPrint: '#FFF4E4', chipBg: '#FFC62E', chipInk: '#3A0A16', chipPrint: '#FFF4E4', deep: '#4A0715', ghost: '#FFC62E' },
    },
  },
  {
    id: 'rani',
    name: { gu: 'રાણી અને ગલગોટો', en: 'Rani & Marigold', hi: 'रानी और गेंदा' },
    C: { mor: '#9E1149', morNight: '#460522', haldi: '#FFBB33', kanku: '#9E1149', gali: '#0C2C42', chokha: '#FFF3F5', genda: '#F7931E', rani: '#E43F8A', sindoor: '#8A0C1E', disc: '#0B6A82', discInk: '#FFBB33', discText: '#FFF3F5', discPrint: '#FFBB33' },
    PAL: {
      house: { field: '#9E1149', poster: '#FFBB33', text: '#FFF3F5', counter: '#FFBB33', label: '#FFBB33', stkBg: '#FFBB33', stkInk: '#0C2C42', stkPrint: '#FFF3F5', chipBg: '#FFF3F5', chipInk: '#9E1149', chipPrint: '#FFBB33', deep: '#460522', ghost: '#1FA3C2' },
      pithi: { field: '#F7931E', poster: '#0C2C42', text: '#0C2C42', counter: '#9E1149', label: '#0C2C42', stkBg: '#FFF3F5', stkInk: '#9E1149', stkPrint: '#0C2C42', chipBg: '#0C2C42', chipInk: '#FFF3F5', chipPrint: '#FFD36B', deep: '#5A2A06', ghost: '#E43F8A' },
      sangeet: { field: '#0B5A76', poster: '#FF8FC0', text: '#FFF3F5', counter: '#FF8FC0', label: '#FFF3F5', stkBg: '#FF8FC0', stkInk: '#0C2C42', stkPrint: '#FFF3F5', chipBg: '#FFF3F5', chipInk: '#0B5A76', chipPrint: '#FF8FC0', deep: '#04293A', ghost: '#FFBB33' },
      satak: { field: '#0A6E4D', poster: '#FFBB33', text: '#FFF3F5', counter: '#FFBB33', label: '#FFF3F5', stkBg: '#FFBB33', stkInk: '#0C2C42', stkPrint: '#FFF3F5', chipBg: '#FFF3F5', chipInk: '#08573D', chipPrint: '#FFBB33', deep: '#03301F', ghost: '#E43F8A' },
      lagna: { field: '#86101F', poster: '#FFBB33', text: '#FFF3F5', counter: '#FFBB33', label: '#FFBB33', stkBg: '#FFBB33', stkInk: '#86101F', stkPrint: '#FFF3F5', chipBg: '#FFF3F5', chipInk: '#86101F', chipPrint: '#FFBB33', deep: '#33040C', ghost: '#1FA3C2' },
      closing: { field: '#9E1149', poster: '#FFF3F5', text: '#FFF3F5', counter: '#FFBB33', label: '#FFBB33', stkBg: '#FFBB33', stkInk: '#0C2C42', stkPrint: '#FFF3F5', chipBg: '#FFBB33', chipInk: '#0C2C42', chipPrint: '#FFF3F5', deep: '#460522', ghost: '#FFBB33' },
    },
  },
  {
    id: 'midnight',
    name: { gu: 'રાત અને સોનું', en: 'Midnight & Gold', hi: 'रात और सोना' },
    C: { mor: '#151A3D', morNight: '#090C21', haldi: '#E9B949', kanku: '#A31D35', gali: '#151A3D', chokha: '#FAF3E3', genda: '#E39B1B', rani: '#C2477A', sindoor: '#8F1530', disc: '#A31D35', discInk: '#E9B949', discText: '#FAF3E3', discPrint: '#E9B949' },
    PAL: {
      house: { field: '#151A3D', poster: '#E9B949', text: '#FAF3E3', counter: '#E9B949', label: '#E9B949', stkBg: '#E9B949', stkInk: '#151A3D', stkPrint: '#A31D35', chipBg: '#FAF3E3', chipInk: '#151A3D', chipPrint: '#E9B949', deep: '#090C21', ghost: '#A31D35' },
      pithi: { field: '#E39B1B', poster: '#151A3D', text: '#151A3D', counter: '#8F1530', label: '#151A3D', stkBg: '#151A3D', stkInk: '#E9B949', stkPrint: '#FAF3E3', chipBg: '#151A3D', chipInk: '#FAF3E3', chipPrint: '#F7D37A', deep: '#4A2A05', ghost: '#FAF3E3' },
      sangeet: { field: '#1E4A98', poster: '#E9B949', text: '#FAF3E3', counter: '#E9B949', label: '#FAF3E3', stkBg: '#E9B949', stkInk: '#151A3D', stkPrint: '#FAF3E3', chipBg: '#FAF3E3', chipInk: '#1E4A98', chipPrint: '#E9B949', deep: '#0A1A3E', ghost: '#C2477A' },
      satak: { field: '#0E6B4F', poster: '#E9B949', text: '#FAF3E3', counter: '#E9B949', label: '#FAF3E3', stkBg: '#E9B949', stkInk: '#08291D', stkPrint: '#FAF3E3', chipBg: '#FAF3E3', chipInk: '#0E6B4F', chipPrint: '#E9B949', deep: '#032A1D', ghost: '#C23A52' },
      lagna: { field: '#8F1530', poster: '#E9B949', text: '#FAF3E3', counter: '#E9B949', label: '#E9B949', stkBg: '#E9B949', stkInk: '#8F1530', stkPrint: '#FAF3E3', chipBg: '#FAF3E3', chipInk: '#8F1530', chipPrint: '#E9B949', deep: '#3A0612', ghost: '#6F9BEA' },
      closing: { field: '#151A3D', poster: '#FAF3E3', text: '#FAF3E3', counter: '#E9B949', label: '#E9B949', stkBg: '#E9B949', stkInk: '#151A3D', stkPrint: '#FAF3E3', chipBg: '#E9B949', chipInk: '#151A3D', chipPrint: '#FAF3E3', deep: '#090C21', ghost: '#E9B949' },
    },
  },
  {
    id: 'mehendi',
    name: { gu: 'મહેંદી', en: 'Mehendi', hi: 'मेहंदी' },
    C: { mor: '#3D4C16', morNight: '#1B2407', haldi: '#FFB52E', kanku: '#9E1230', gali: '#2E1A3F', chokha: '#FBF6E6', genda: '#F28C28', rani: '#B79BE6', sindoor: '#8E1027', disc: '#9E1230', discInk: '#FFB52E', discText: '#FBF6E6', discPrint: '#FFB52E' },
    PAL: {
      house: { field: '#3D4C16', poster: '#FFB52E', text: '#FBF6E6', counter: '#FFB52E', label: '#FFB52E', stkBg: '#FFB52E', stkInk: '#2E1A3F', stkPrint: '#9E1230', chipBg: '#FBF6E6', chipInk: '#3D4C16', chipPrint: '#FFB52E', deep: '#1B2407', ghost: '#9E1230' },
      pithi: { field: '#F2B21B', poster: '#3D4C16', text: '#2E1A3F', counter: '#8E1027', label: '#2E1A3F', stkBg: '#3D4C16', stkInk: '#FBF6E6', stkPrint: '#8E1027', chipBg: '#2E1A3F', chipInk: '#FBF6E6', chipPrint: '#3D4C16', deep: '#5A3A05', ghost: '#8E1027' },
      sangeet: { field: '#B79BE6', poster: '#2E1A3F', text: '#2E1A3F', counter: '#8E1027', label: '#2E1A3F', stkBg: '#2E1A3F', stkInk: '#FBF6E6', stkPrint: '#FFB52E', chipBg: '#2E1A3F', chipInk: '#FBF6E6', chipPrint: '#FFB52E', deep: '#2E1A3F', ghost: '#FFB52E' },
      satak: { field: '#9FD8BE', poster: '#8E1027', text: '#1B2407', counter: '#3D4C16', label: '#1B2407', stkBg: '#8E1027', stkInk: '#FBF6E6', stkPrint: '#1B2407', chipBg: '#1B2407', chipInk: '#FBF6E6', chipPrint: '#8E1027', deep: '#123322', ghost: '#3D4C16' },
      lagna: { field: '#8E1027', poster: '#FFB52E', text: '#FBF6E6', counter: '#FFB52E', label: '#FFB52E', stkBg: '#FFB52E', stkInk: '#8E1027', stkPrint: '#FBF6E6', chipBg: '#FBF6E6', chipInk: '#8E1027', chipPrint: '#FFB52E', deep: '#3A0510', ghost: '#B79BE6' },
      closing: { field: '#3D4C16', poster: '#FBF6E6', text: '#FBF6E6', counter: '#FFB52E', label: '#FFB52E', stkBg: '#FFB52E', stkInk: '#2E1A3F', stkPrint: '#FBF6E6', chipBg: '#FFB52E', chipInk: '#2E1A3F', chipPrint: '#FBF6E6', deep: '#1B2407', ghost: '#FFB52E' },
    },
  },
  {
    id: 'paper',
    name: { gu: 'કાગળ અને શાહી', en: 'Paper & Ink', hi: 'काग़ज़ और स्याही' },
    C: { mor: '#F0EADD', morNight: '#DCD0BA', haldi: '#15120E', kanku: '#F2503F', gali: '#F7F2E8', chokha: '#1F1B16', genda: '#D98A2B', rani: '#C8506E', sindoor: '#A50F28', disc: '#C8102E', discInk: '#F7F2E8', discText: '#F7F2E8', discPrint: '#15120E' },
    PAL: {
      house: { field: '#F0EADD', poster: '#15120E', text: '#1F1B16', counter: '#C8102E', label: '#15120E', stkBg: '#15120E', stkInk: '#F7F2E8', stkPrint: '#C8102E', chipBg: '#1F1B16', chipInk: '#F0EADD', chipPrint: '#C8102E', deep: '#15120E', ghost: '#C8102E' },
      pithi: { field: '#F5D9A4', poster: '#15120E', text: '#1F1B16', counter: '#15120E', label: '#1F1B16', stkBg: '#15120E', stkInk: '#F7F2E8', stkPrint: '#C8102E', chipBg: '#1F1B16', chipInk: '#F7F2E8', chipPrint: '#D9AE62', deep: '#3B2A10', ghost: '#C8102E' },
      sangeet: { field: '#F1CDD3', poster: '#15120E', text: '#1F1B16', counter: '#15120E', label: '#1F1B16', stkBg: '#15120E', stkInk: '#F7F2E8', stkPrint: '#C8102E', chipBg: '#1F1B16', chipInk: '#F7F2E8', chipPrint: '#D79AA6', deep: '#3A1B22', ghost: '#C8102E' },
      satak: { field: '#D3DFC2', poster: '#15120E', text: '#1F1B16', counter: '#15120E', label: '#1F1B16', stkBg: '#15120E', stkInk: '#F7F2E8', stkPrint: '#C8102E', chipBg: '#1F1B16', chipInk: '#F7F2E8', chipPrint: '#A3B888', deep: '#1E2A12', ghost: '#C8102E' },
      lagna: { field: '#C8102E', poster: '#F7F2E8', text: '#F7F2E8', counter: '#F7F2E8', label: '#F7F2E8', stkBg: '#F7F2E8', stkInk: '#C8102E', stkPrint: '#15120E', chipBg: '#F7F2E8', chipInk: '#A50F28', chipPrint: '#15120E', deep: '#3D0410', ghost: '#15120E' },
      closing: { field: '#F0EADD', poster: '#15120E', text: '#1F1B16', counter: '#C8102E', label: '#15120E', stkBg: '#15120E', stkInk: '#F7F2E8', stkPrint: '#C8102E', chipBg: '#1F1B16', chipInk: '#F0EADD', chipPrint: '#C8102E', deep: '#15120E', ghost: '#C8102E' },
    },
  },
]

const clonePal = (p: Record<PalKey, Pal>) =>
  Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { ...v }])) as Record<PalKey, Pal>

/** The live dye tokens of the current palette. */
export const C: Tokens = { ...PALETTES[0].C }
/** The live page palettes of the current palette. */
export const PAL: Record<PalKey, Pal> = clonePal(PALETTES[0].PAL)

const IDS = PALETTES.map((p) => p.id)
let current: PaletteId = 'mor'
const subs = new Set<() => void>()

/** The palette at load: ?palette=<id>, else the last choice (remembered), else the original. */
export function initialPalette(): PaletteId {
  try {
    const q = new URLSearchParams(location.search).get('palette') as PaletteId | null
    if (q && IDS.includes(q)) return q
    const s = localStorage.getItem('d.palette') as PaletteId | null
    if (s && IDS.includes(s)) return s
  } catch {
    /* private mode */
  }
  return 'mor'
}

const VARS: [keyof Tokens, string][] = [
  ['mor', 'mor'], ['morNight', 'mor-night'], ['haldi', 'haldi'], ['kanku', 'kanku'], ['gali', 'gali'], ['chokha', 'chokha'],
  ['genda', 'genda'], ['rani', 'rani'], ['sindoor', 'sindoor'], ['disc', 'disc'], ['discInk', 'disc-ink'], ['discText', 'disc-text'],
  ['discPrint', 'disc-print'],
]

/** Switches the palette live: the tokens, the page palettes and the CSS custom properties, then every listener. */
export function applyPalette(id: PaletteId, remember = false) {
  const p = PALETTES.find((x) => x.id === id) ?? PALETTES[0]
  current = p.id
  Object.assign(C, p.C)
  for (const k of Object.keys(PAL) as PalKey[]) Object.assign(PAL[k], p.PAL[k])
  const root = document.documentElement
  for (const [k, v] of VARS) {
    root.style.setProperty(`--${v}`, C[k])
    root.style.setProperty(`--color-${v}`, C[k])
  }
  root.style.background = C.mor
  document.body.style.background = C.mor
  root.dataset.palette = p.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', C.mor)
  if (remember) {
    try {
      localStorage.setItem('d.palette', p.id)
    } catch {
      /* private mode */
    }
  }
  subs.forEach((f) => f())
}

export function paletteId(): PaletteId {
  return current
}

/** React: the current palette id (components that bake colour, such as the sticker canvases, re-run on a change). */
export function usePaletteId(): PaletteId {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => current,
  )
}

/** CSS custom properties for a page in this palette. */
export function palVars(p: Pal): Record<string, string> {
  return {
    '--field': p.field, '--poster': p.poster, '--text': p.text, '--counter': p.counter, '--label': p.label,
    '--stk-bg': p.stkBg, '--stk-ink': p.stkInk, '--stk-print': p.stkPrint,
    '--chip-bg': p.chipBg, '--chip-ink': p.chipInk, '--chip-print': p.chipPrint, '--ghost': p.ghost,
  }
}

export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** A colour with alpha, as an rgba() string. */
export function rgba(hex: string, a: number): string {
  const [r, g, b] = rgb(hex)
  return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`
}

/** The kept open button in D's dress (stage 3, the owner's request): a die-cut sticker body in the house's display
 *  ink (haldi in the dye palettes, ink on Paper & Ink) with the ink-on-light label and a chokha keyline as its rim,
 *  squarer than a pill like D's stickers and set in Anek; the sweep floods in the palette's own dyes, from the house's
 *  deep through the Lagna red and the turmeric to the paper. Labels are 4.5:1 or better on their body in every palette
 *  (the fill is nearly opaque, so the house field barely shows through). */
const WAVES: Record<PaletteId, readonly string[]> = {
  mor: ['#00262B', '#C8102E', '#FFC20E', '#FFF8EC'],
  kumkum: ['#4A0715', '#A30F2B', '#FFC62E', '#FFF4E4'],
  rani: ['#460522', '#9E1149', '#FFBB33', '#FFF3F5'],
  midnight: ['#090C21', '#8F1530', '#E9B949', '#FAF3E3'],
  mehendi: ['#1B2407', '#8E1027', '#FFB52E', '#FBF6E6'],
  paper: ['#15120E', '#C8102E', '#F2B8A8', '#F7F2E8'],
}

export function openTheme(id: PaletteId = current): OpenButtonTheme {
  const p = PALETTES.find((x) => x.id === id) ?? PALETTES[0]
  return {
    tint: p.C.haldi,
    fill: 0.96,
    tintAmount: 0.95,
    text: p.C.gali,
    rim: p.C.chokha,
    rimAlpha: 0.95,
    radius: 16,
    size: 'xl',
    wave: WAVES[p.id],
    font: 'var(--font)',
    tracking: 0,
    weight: 700,
  }
}
