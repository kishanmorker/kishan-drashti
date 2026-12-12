// Section 8 of the spec as data: every world is one field colour plus one ink, lit by the hour of its ritual.
// Colours stay exactly as written in CSS (sRGB), so the canvas hand-off to the DOM field is exact.

export const C = {
  haldi: '#F6D365',
  kumkum: '#6A0C1F',
  panetar: '#FFF4E5',
  pital: '#F3C15A',
  neel: '#1C2257',
  asopalav: '#2F5A2A',
  turmeric: '#F4BC12',
  gulabi: '#F27BB1',
  kesar: '#EE8A22',
  sindoor: '#5E120C',
  raat: '#3A0611',
  agni: '#F5A43C',
} as const

export type WorldId = 'paper' | 'card' | 'pithi' | 'sangeet' | 'satak' | 'lagna'

export interface World {
  id: WorldId
  field: string
  /** Titles and the primary fill. */
  ink: string
  /** Body text. */
  text: string
  focus: string
  primary: { bg: string; fg: string }
  secondary: { line: string; fg: string }
  /** Rim light colour and strength, tint colour and amount (<= 6%), rim weighted to lower edges (agni). */
  rim: [string, number]
  tint: [string, number]
  rimLow: number
  /** World reveal pattern on arrival: 0 jaali, 1 bandhani, 2 torn paper, 3 gharchola grid. */
  pattern: number
  cell: number
  /** Line colour of the reveal (jaali none, bandhani halo, torn paper lip, zari) and the shade outside it. */
  line: string
  shade: string
  /** Ink of the top bar pills on this field, and their tinted-glass fill (contrast >= 5:1 with the ink). */
  pill: string
  pillBg: string
}

export const WORLDS: Record<WorldId, World> = {
  paper: {
    id: 'paper',
    field: C.haldi,
    ink: C.kumkum,
    text: C.kumkum,
    focus: C.neel,
    primary: { bg: C.kumkum, fg: C.haldi },
    secondary: { line: C.kumkum, fg: C.kumkum },
    rim: [C.pital, 0],
    tint: [C.haldi, 0],
    rimLow: 0,
    pattern: -1,
    cell: 0,
    line: C.kumkum,
    shade: C.kumkum,
    pill: C.kumkum,
    pillBg: '#F9DF90',
  },
  card: {
    id: 'card',
    field: C.kumkum,
    ink: C.haldi,
    text: C.panetar,
    focus: C.panetar,
    primary: { bg: C.haldi, fg: C.kumkum },
    secondary: { line: C.haldi, fg: C.haldi },
    rim: [C.pital, 0.25],
    tint: ['#FFD9A0', 0.02],
    rimLow: 0,
    pattern: -1,
    cell: 0,
    line: C.pital,
    shade: C.kumkum,
    pill: C.haldi,
    pillBg: '#7E2829',
  },
  pithi: {
    id: 'pithi',
    field: C.asopalav,
    ink: C.turmeric,
    text: C.panetar,
    focus: C.panetar,
    primary: { bg: C.turmeric, fg: C.asopalav },
    secondary: { line: C.panetar, fg: C.panetar },
    rim: ['#FFE7A0', 0.3],
    tint: ['#FFE7A0', 0.04],
    rimLow: 0,
    pattern: 0,
    cell: 44,
    line: '#F9D86A',
    shade: C.asopalav,
    pill: C.panetar,
    pillBg: '#4C7044',
  },
  sangeet: {
    id: 'sangeet',
    field: C.neel,
    ink: C.gulabi,
    text: C.panetar,
    focus: C.panetar,
    primary: { bg: C.gulabi, fg: C.neel },
    secondary: { line: C.panetar, fg: C.panetar },
    rim: [C.gulabi, 0.35],
    tint: ['#2A2F7A', 0.03],
    rimLow: 0,
    pattern: 1,
    cell: 28,
    line: '#FFD9A0',
    shade: C.neel,
    pill: C.panetar,
    pillBg: '#3C3F6B',
  },
  satak: {
    id: 'satak',
    field: C.kesar,
    ink: C.sindoor,
    text: C.sindoor,
    focus: C.neel,
    primary: { bg: C.sindoor, fg: C.panetar },
    secondary: { line: C.sindoor, fg: C.sindoor },
    rim: ['#FFE0B0', 0.25],
    tint: ['#FFE0B0', 0.03],
    rimLow: 0,
    pattern: 2,
    cell: 0,
    line: '#FCE7C8',
    shade: C.sindoor,
    pill: C.sindoor,
    pillBg: '#F3AD64',
  },
  lagna: {
    id: 'lagna',
    field: C.raat,
    ink: C.panetar,
    text: C.panetar,
    focus: C.panetar,
    primary: { bg: C.panetar, fg: C.raat },
    secondary: { line: C.panetar, fg: C.panetar },
    rim: [C.agni, 0.4],
    tint: [C.agni, 0.04],
    rimLow: 1,
    pattern: 3,
    cell: 40,
    line: C.pital,
    shade: C.raat,
    pill: C.panetar,
    pillBg: '#56272F',
  },
}

export function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** The light preset follows each event's real hour (startISO in IST), so real times relight the page. */
export function hourOf(iso: string): number {
  const m = /T(\d\d):(\d\d)/.exec(iso)
  return m ? Number(m[1]) + Number(m[2]) / 60 : 12
}
export type Hour = 'morning' | 'day' | 'dusk' | 'night'
export function presetOf(hour: number): Hour {
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 16) return 'day'
  if (hour >= 16 && hour < 19) return 'dusk'
  return 'night'
}
