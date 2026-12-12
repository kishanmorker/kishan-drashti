// Stage 3 (owner, 12 Dec): "make it a bit colourful and more colours to it", with a palette chooser.
// A palette is a complete system: the welcome and house sky, every ceremony's sky (and the Lagna sunset), the coloured
// halo behind the couple, the veils' silk, bandhani dots and sequins, the antarpat's cloth, border and sathiyo, the
// text inks, the glass, the rail and the story threads. It is applied LIVE by rewriting the shared world tables in
// place (worlds.ts: every consumer reads them per frame or per render), CSS variables on <html> and two shader
// colours. Day worlds keep light skies behind dark ink and night worlds deep skies behind pearl ink, so the
// time-of-day rule and the measured contrast hold in every palette.
//
// The default ("Rang") is a more colourful take on the original pastel; "Original pastel" is the stage 2 look,
// byte for byte. ?palette=<id> sets one; the guest's choice is remembered.
import type { LangCode } from '@/components/LanguageSelect'
import type { OpenButtonTheme } from '../_shared/OpenButton'
import { SILK, WORLDS, clearWorldCache, mixHex, type Silk, type World, type WorldId } from './worlds'

export type PaletteId = 'rang' | 'pastel' | 'haldi' | 'rani' | 'peacock' | 'gulabi' | 'mehendi'
type SilkId = keyof typeof SILK

/** A day or night world, by its colours only (positions and strengths keep the original's). */
interface W9 {
  top: string
  mid: string
  low: string
  b1: string
  b2: string
  halo: string
  mist: [string, string]
  glow: string
}

interface PaletteSpec {
  name: Record<LangCode, string>
  /** the chooser's chip: a sky gradient through the palette's hours */
  chip: string[]
  worlds?: Partial<Record<'dawn' | 'pithi' | 'sangeet' | 'satak' | 'godhuli' | 'lagna' | 'closing', W9>>
  /** text inks: day (dark) and night (pearl) */
  ink?: { day: string; day2: string; night: string; night2: string }
  kumkum?: string
  haldi?: string
  /** the antarpat's woven border: kumkum ground and gold */
  ant?: { kum: string; gold: string }
}

const ORIGINAL_ANT = { kum: '#C80E36', gold: '#EDBF6B' }

export const PALETTES: Record<PaletteId, PaletteSpec> = {
  rang: {
    name: { gu: 'રંગ', en: 'Rang', hi: 'रंग' },
    chip: ['#C9B6F2', '#F2BCD4', '#9FCBF2', '#4A2580', '#A8E0C6', '#FF9F7A', '#2A2470'],
    worlds: {
      dawn: { top: '#CBB8F4', mid: '#F4BFD6', low: '#FFE2CC', b1: '#FFB0C8', b2: '#FFD49A', halo: '#E9A8DA', mist: ['#FFF2EC', '#FCEAF4'], glow: '#F7C96A' },
      pithi: { top: '#A2CDF4', mid: '#FFE4A4', low: '#FFD592', b1: '#FFE07A', b2: '#BDE8C6', halo: '#FFC58C', mist: ['#FFF5D8', '#FFEBC2'], glow: '#F6B94A' },
      sangeet: { top: '#2B1F66', mid: '#4A2580', low: '#7A2F8F', b1: '#3FA7C9', b2: '#F06BAA', halo: '#E58FCB', mist: ['#3A1F6E', '#2A185A'], glow: '#FF9CC8' },
      satak: { top: '#A6E0C6', mid: '#CFEBD2', low: '#FFE2C4', b1: '#FFB98A', b2: '#F2F8CF', halo: '#9FD3E6', mist: ['#FFF2E4', '#FDE6D4'], glow: '#F4A65A' },
      godhuli: { top: '#6E54B0', mid: '#C47BB8', low: '#FF9F7A', b1: '#FFC46B', b2: '#FF9AA2', halo: '#F0A9C9', mist: ['#3E2C7C', '#2E2266'], glow: '#FFC46B' },
      lagna: { top: '#2A2470', mid: '#3B2A80', low: '#5A2E7E', b1: '#FFC46B', b2: '#D36BA8', halo: '#E7A6CF', mist: ['#2B2160', '#221A50'], glow: '#FFC46B' },
      closing: { top: '#BBB2F2', mid: '#F7C2DA', low: '#FFE3CC', b1: '#FFB6CF', b2: '#FFDCB8', halo: '#CDB8F5', mist: ['#FFF2EE', '#FBEAF3'], glow: '#FFC870' },
    },
    ink: { day: '#2A1E3C', day2: '#4A3B60', night: '#FFF8F1', night2: '#E3D5F6' },
    ant: { kum: '#C80E36', gold: '#F0C060' },
  },
  pastel: {
    name: { gu: 'મૂળ પેસ્ટલ', en: 'Original pastel', hi: 'मूल पेस्टल' },
    chip: ['#CFC6F0', '#D6CFF3', '#C1D5F2', '#2D2A63', '#C8E1D4', '#F3B9A0', '#34306E'],
  },
  haldi: {
    name: { gu: 'હળદર સવાર', en: 'Sunrise Haldi', hi: 'हल्दी सुबह' },
    chip: ['#FFC7A6', '#FFD98C', '#FF9EB5', '#6B2348', '#FFCBA4', '#FFA36B', '#3D1838'],
    worlds: {
      dawn: { top: '#FFC9A8', mid: '#FFDAB9', low: '#FFF0D9', b1: '#FF9EB5', b2: '#FFD36E', halo: '#FFB08C', mist: ['#FFF6EA', '#FFEFDD'], glow: '#FFC24A' },
      pithi: { top: '#FFD98C', mid: '#FFE9B0', low: '#FFF4D6', b1: '#FFB85C', b2: '#FFC2CF', halo: '#FFC47A', mist: ['#FFF8E3', '#FFF0CC'], glow: '#F5A623' },
      sangeet: { top: '#4A1E3F', mid: '#6B2348', low: '#93324F', b1: '#FF8A5C', b2: '#FFB35C', halo: '#FF9EAE', mist: ['#4A1E3F', '#3A1631'], glow: '#FFB35C' },
      satak: { top: '#FFCBA4', mid: '#FFE0C2', low: '#FFF3E0', b1: '#FF9F7A', b2: '#FFE58A', halo: '#FFBE9E', mist: ['#FFF6EC', '#FFECDA'], glow: '#F59A3B' },
      godhuli: { top: '#8A4A7A', mid: '#D9708A', low: '#FFA36B', b1: '#FFC85C', b2: '#FF8A7A', halo: '#FFB0A0', mist: ['#4D2347', '#3D1A3A'], glow: '#FFC85C' },
      lagna: { top: '#3D1838', mid: '#521F45', low: '#74284F', b1: '#FFC85C', b2: '#E0607A', halo: '#F4A0A8', mist: ['#3A1534', '#2E102A'], glow: '#FFC85C' },
      closing: { top: '#FFC2A8', mid: '#FFD8C4', low: '#FFF1E4', b1: '#FFA8BD', b2: '#FFE09A', halo: '#FFC9A6', mist: ['#FFF7F0', '#FFEFE6'], glow: '#FFC870' },
    },
    ink: { day: '#3A1A26', day2: '#64384A', night: '#FFF8F1', night2: '#F8D8CC' },
    kumkum: '#C8102E',
    ant: { kum: '#C8102E', gold: '#F5B83D' },
  },
  rani: {
    name: { gu: 'રાણી સંધ્યા', en: 'Rani Dusk', hi: 'रानी सांझ' },
    chip: ['#E2B6EE', '#F5A8CF', '#FFC9DD', '#5E1A6E', '#F5C6E6', '#C04D9A', '#2E0F4A'],
    worlds: {
      dawn: { top: '#E2B8EE', mid: '#F7AED2', low: '#FFD8E2', b1: '#FF86B8', b2: '#FFD27A', halo: '#EA9CD8', mist: ['#FFF1F7', '#FBE6F2'], glow: '#FFC85C' },
      pithi: { top: '#FFC9DD', mid: '#FFE2B0', low: '#FFF0D0', b1: '#FFC94F', b2: '#FF9CC4', halo: '#FFB0C8', mist: ['#FFF7E8', '#FFEFD8'], glow: '#F6B13E' },
      sangeet: { top: '#3A1258', mid: '#5E1A6E', low: '#9A2477', b1: '#FF5FA2', b2: '#B65CFF', halo: '#F07AC0', mist: ['#3B1257', '#2D0E45'], glow: '#FFB0D6' },
      satak: { top: '#F5C6E6', mid: '#FFD9E2', low: '#FFF0E0', b1: '#FFB36B', b2: '#E6C8FF', halo: '#E8A6E0', mist: ['#FFF5F2', '#FFEDEA'], glow: '#F5A04A' },
      godhuli: { top: '#6A2A8A', mid: '#C04D9A', low: '#FF8A8A', b1: '#FFC25A', b2: '#FF6FA8', halo: '#F59AD0', mist: ['#3E1458', '#300F46'], glow: '#FFC25A' },
      lagna: { top: '#2E0F4A', mid: '#45145E', low: '#6E1B6E', b1: '#FFC25A', b2: '#E0459A', halo: '#F2A0D6', mist: ['#300F46', '#250B38'], glow: '#FFC25A' },
      closing: { top: '#E7B5F0', mid: '#FFC2DA', low: '#FFE6E6', b1: '#FF94C2', b2: '#FFE09A', halo: '#EDB7F2', mist: ['#FFF5F8', '#FCEAF2'], glow: '#FFC870' },
    },
    ink: { day: '#36103C', day2: '#5E2D5C', night: '#FFF8F1', night2: '#F4D2EC' },
    kumkum: '#B8124F',
    ant: { kum: '#B8124F', gold: '#F5C04F' },
  },
  peacock: {
    name: { gu: 'મોર', en: 'Peacock', hi: 'मोर' },
    chip: ['#A6E3DE', '#9ED8F0', '#D6F0D8', '#103E66', '#B6E8D2', '#F0B060', '#0B2447'],
    worlds: {
      dawn: { top: '#A6E3DE', mid: '#BFD9F5', low: '#E6F4EC', b1: '#8FD9C8', b2: '#F6D37A', halo: '#8EC9E8', mist: ['#F2FBF7', '#E9F6F2'], glow: '#F2C45A' },
      pithi: { top: '#9ED8F0', mid: '#D6F0D8', low: '#FFF2C4', b1: '#FFE07A', b2: '#7FD3B5', halo: '#A6DDE8', mist: ['#FBF8E6', '#F4F1D6'], glow: '#F2B93E' },
      sangeet: { top: '#0C2A4D', mid: '#103E66', low: '#0F5E6E', b1: '#1FB5A3', b2: '#3F7BE0', halo: '#6FC7C9', mist: ['#0E2E4F', '#0A2240'], glow: '#F2C45A' },
      satak: { top: '#B6E8D2', mid: '#D8F1E4', low: '#FFF1D6', b1: '#F4C45A', b2: '#8FDCE0', halo: '#9FD8C8', mist: ['#FBF7EA', '#F3EFDC'], glow: '#E9A93A' },
      godhuli: { top: '#2E5A8A', mid: '#3F8C9A', low: '#F0B060', b1: '#FFD27A', b2: '#FF9A6B', halo: '#8FD0D0', mist: ['#133A5E', '#0F2E4C'], glow: '#FFD27A' },
      lagna: { top: '#0B2447', mid: '#0F3459', low: '#145066', b1: '#FFC85C', b2: '#1FA39A', halo: '#7CCFD0', mist: ['#0C2645', '#081C36'], glow: '#FFC85C' },
      closing: { top: '#A8DDF0', mid: '#C6EEDC', low: '#FFF4DA', b1: '#7ED8C0', b2: '#FFE08A', halo: '#A6D4F0', mist: ['#F6FBF6', '#EEF7F0'], glow: '#F5C86A' },
    },
    ink: { day: '#0E2836', day2: '#2C4A58', night: '#FFF8F1', night2: '#C9E8EA' },
    kumkum: '#C40E3A',
    ant: { kum: '#0E6E6A', gold: '#F0C24E' },
  },
  gulabi: {
    name: { gu: 'ગુલાબી બાગ', en: 'Gulabi Garden', hi: 'गुलाबी बाग़' },
    chip: ['#F7B8CF', '#FFD1DF', '#B5E8B0', '#5A1F5E', '#BDE8C8', '#D076A8', '#2C1B4C'],
    worlds: {
      dawn: { top: '#F7BACF', mid: '#FCD4E0', low: '#E6F6E8', b1: '#A6E6C0', b2: '#FFC2D4', halo: '#F5A8C4', mist: ['#FFF4F6', '#F1F9F1'], glow: '#FFD27A' },
      pithi: { top: '#FFD1DF', mid: '#FFEDBE', low: '#F0F8DC', b1: '#FFE07A', b2: '#B5E8B0', halo: '#FFC4D2', mist: ['#FFFAEC', '#F6F8DE'], glow: '#F5B940' },
      sangeet: { top: '#3A1A4F', mid: '#5A1F5E', low: '#7A2A68', b1: '#4FC49A', b2: '#FF7FAA', halo: '#F39AC0', mist: ['#3A1A4F', '#2C1340'], glow: '#FFB0C8' },
      satak: { top: '#BDE8C8', mid: '#DDF3DC', low: '#FFE6EC', b1: '#FFB0C4', b2: '#E5F7B5', halo: '#A9DCC0', mist: ['#FFF6F4', '#F4FAF0'], glow: '#F3A65A' },
      godhuli: { top: '#7A4A92', mid: '#D076A8', low: '#FFA0A8', b1: '#FFC870', b2: '#8FD6A8', halo: '#F4A8C8', mist: ['#42245E', '#331A4C'], glow: '#FFC870' },
      lagna: { top: '#2C1B4C', mid: '#3E2160', low: '#5C2A6A', b1: '#FFC870', b2: '#E06A9A', halo: '#F2A6C8', mist: ['#2E1B4C', '#24143D'], glow: '#FFC870' },
      closing: { top: '#F9C2D6', mid: '#FFDCE6', low: '#E9F7EC', b1: '#A6E3C0', b2: '#FFD0DC', halo: '#F7B6CE', mist: ['#FFF6F8', '#F2FAF3'], glow: '#FFD08A' },
    },
    ink: { day: '#3A1430', day2: '#5E3552', night: '#FFF8F1', night2: '#F2D0E0' },
    kumkum: '#C4103F',
    ant: { kum: '#C4103F', gold: '#E8C25A' },
  },
  mehendi: {
    name: { gu: 'મેંદી', en: 'Mehendi Mist', hi: 'मेहंदी' },
    chip: ['#C9DDB8', '#E8E39A', '#FFCF7A', '#2A3D2A', '#CFE3B8', '#F2A04A', '#1C2A20'],
    worlds: {
      dawn: { top: '#C9DDB8', mid: '#E3EAC8', low: '#FFF2DA', b1: '#FFCF7A', b2: '#D8E8B0', halo: '#B8D3A6', mist: ['#FBFAF0', '#F4F2E2'], glow: '#F5B940' },
      pithi: { top: '#E8E39A', mid: '#F3EDB8', low: '#FFF6D8', b1: '#FFC04A', b2: '#B9D79A', halo: '#E6D38A', mist: ['#FFFBEA', '#FAF4D8'], glow: '#F2A630' },
      sangeet: { top: '#1F2E22', mid: '#2A3D2A', low: '#3F4F2A', b1: '#E8A33A', b2: '#7FA35A', halo: '#C6B36A', mist: ['#1F2B20', '#172119'], glow: '#FFC24A' },
      satak: { top: '#CFE3B8', mid: '#E7F0CC', low: '#FFEFD4', b1: '#FFB85C', b2: '#F0F5C8', halo: '#BED6A8', mist: ['#FCF8EE', '#F6F0DE'], glow: '#EFA03A' },
      godhuli: { top: '#4F5E3A', mid: '#8F8A4A', low: '#F2A04A', b1: '#FFC85C', b2: '#E07A4A', halo: '#D9C27A', mist: ['#263322', '#1D281A'], glow: '#FFC85C' },
      lagna: { top: '#1C2A20', mid: '#26382A', low: '#3A4A2A', b1: '#FFC85C', b2: '#C8843A', halo: '#D8C07A', mist: ['#1B261C', '#141D15'], glow: '#FFC85C' },
      closing: { top: '#D6E6C2', mid: '#EEF0D2', low: '#FFF1DC', b1: '#FFD07A', b2: '#C8E3A8', halo: '#CFE0B8', mist: ['#FCFAF0', '#F5F3E4'], glow: '#FFC870' },
    },
    ink: { day: '#1E2A14', day2: '#43503A', night: '#FFF8F1', night2: '#E4E8CC' },
    kumkum: '#B8192E',
    ant: { kum: '#A8162C', gold: '#E8B03A' },
  },
}

export const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[]

// ---------------------------------------------------------------- applying a palette (live)

const deep = <T,>(o: T): T => JSON.parse(JSON.stringify(o)) as T
let ORIG_W: Record<WorldId, World> | null = null
let ORIG_S: Record<SilkId, Silk> | null = null
let current: PaletteId = 'rang'
let ant = ORIGINAL_ANT
const subs = new Set<() => void>()

export const currentPalette = () => current
/** The antarpat's border colours for the shader. */
export const antColors = () => ant

function put(w: World, c: W9) {
  w.top = c.top
  w.mid = c.mid
  w.low = c.low
  w.b1 = { ...w.b1, c: c.b1 }
  w.b2 = { ...w.b2, c: c.b2 }
  w.halo = c.halo
  w.mistTop = c.mist[0]
  w.mistBot = c.mist[1]
  w.glow = c.glow
}

function silkFrom(base: Silk, bloom: string, glow: string, accent: string): Silk {
  const silk = mixHex(bloom, '#FFFFFF', 0.42)
  return { ...base, silk, light: mixHex(silk, '#FFFFFF', 0.6), dots: [bloom, '#FFFFFF', glow], spark: accent }
}

const rgba = (h: string, a: number) => {
  const n = parseInt(h.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export function applyPalette(id: PaletteId) {
  if (!ORIG_W) ORIG_W = deep(WORLDS)
  if (!ORIG_S) ORIG_S = deep(SILK)
  const spec = PALETTES[id] ?? PALETTES.rang
  current = PALETTES[id] ? id : 'rang'
  // reset to the original, then lay the palette over it (in place: every consumer holds these objects)
  for (const k of Object.keys(WORLDS) as WorldId[]) Object.assign(WORLDS[k], deep(ORIG_W[k]))
  for (const k of Object.keys(SILK) as SilkId[]) Object.assign(SILK[k], deep(ORIG_S[k]))
  const w = spec.worlds
  if (w) {
    for (const k of ['dawn', 'pithi', 'sangeet', 'satak', 'godhuli', 'lagna', 'closing'] as const) if (w[k]) put(WORLDS[k], w[k]!)
    const dawn = w.dawn!
    const pithi = w.pithi!
    const godhuli = w.godhuli!
    const lagna = w.lagna!
    // derived hours: the shubh din strip (the dawn warming toward godhuli), the Lagna morning above the cloth (the
    // pithi's sky over the cloth's own mist), the hosts' night (the Lagna night, a touch softer)
    put(WORLDS.shubh, { ...dawn, top: mixHex(dawn.top, godhuli.low, 0.42), b1: mixHex(dawn.b1, godhuli.b2, 0.4) })
    put(WORLDS.lagnaMorning, { ...pithi, b1: lagna.glow, b2: mixHex(godhuli.b2, '#FFFFFF', 0.4), halo: godhuli.halo, mist: [mixHex(godhuli.top, lagna.mist[0], 0.35), mixHex(godhuli.top, lagna.mist[1], 0.6)], glow: lagna.glow })
    put(WORLDS.hosts, { ...lagna, low: mixHex(lagna.low, lagna.top, 0.3), b2: '#FFFFFF', halo: mixHex(lagna.halo, lagna.mid, 0.2) })
    WORLDS.hosts.b2 = { ...WORLDS.hosts.b2, k: 0 }
    // the veils: silk, bandhani dots and sequins from each hour's own colour
    const acc = spec.ant?.kum ?? '#C80E36'
    const sat = w.satak!
    const sang = w.sangeet!
    const clo = w.closing!
    Object.assign(SILK.welcome, silkFrom(SILK.welcome, dawn.b1, dawn.glow, mixHex(dawn.b1, acc, 0.35)))
    Object.assign(SILK.curtain, silkFrom(SILK.curtain, mixHex(dawn.b2, dawn.b1, 0.4), dawn.glow, mixHex(dawn.glow, acc, 0.25)))
    Object.assign(SILK.pithi, silkFrom(SILK.pithi, pithi.b1, pithi.glow, mixHex(pithi.glow, acc, 0.2)))
    Object.assign(SILK.sangeet, { ...silkFrom(SILK.sangeet, sang.b2, sang.glow, '#FFFFFF'), dots: [sang.b2, sang.b1, '#FFFFFF'] as [string, string, string] })
    Object.assign(SILK.satak, silkFrom(SILK.satak, sat.b1, sat.glow, mixHex(sat.glow, acc, 0.25)))
    // the antarpat: a silk in the night's own rose, never the sky's colour
    Object.assign(SILK.lagna, { silk: mixHex(lagna.b2, '#FFF4EE', 0.62), light: '#FFF4EE', dots: [mixHex(lagna.b2, '#FFFFFF', 0.4), lagna.b2, lagna.glow] as [string, string, string], spark: acc })
    Object.assign(SILK.closing, silkFrom(SILK.closing, mixHex(clo.b1, clo.glow, 0.5), clo.glow, mixHex(clo.glow, acc, 0.3)))
  }
  ant = spec.ant ?? ORIGINAL_ANT
  clearWorldCache()
  // CSS: inks, the one red, glass, the page's own day and night colours
  const r = document.documentElement.style
  const ink = spec.ink
  const set = (k: string, v: string | null) => (v ? r.setProperty(k, v) : r.removeProperty(k))
  set('--color-shahi', ink?.day ?? null)
  set('--color-shahi-2', ink?.day2 ?? null)
  set('--color-moti', ink?.night ?? null)
  set('--color-moti-2', ink?.night2 ?? null)
  set('--color-kumkum', spec.kumkum ?? null)
  set('--color-haldi', spec.haldi ?? null)
  set('--color-akash', w ? WORLDS.dawn.mid : null)
  set('--color-raat', w ? WORLDS.lagna.top : null)
  set('--glass-day', w ? rgba(mixHex(WORLDS.dawn.low, '#FFFFFF', 0.55), 0.78) : null)
  set('--glass-night', w ? rgba(mixHex(WORLDS.lagna.top, '#000000', 0.08), 0.84) : null)
  set('--sheet-day', w ? mixHex(WORLDS.dawn.mistTop, '#FFFFFF', 0.4) : null)
  document.documentElement.dataset.palette = current
  subs.forEach((f) => f())
}

export function onPalette(f: () => void) {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}

const KEY = 'e-dreamy:palette'
export function initialPalette(): PaletteId {
  try {
    const q = new URLSearchParams(location.search).get('palette') as PaletteId | null
    if (q && PALETTES[q]) return q
    const s = localStorage.getItem(KEY) as PaletteId | null
    if (s && PALETTES[s]) return s
  } catch {
    // private mode
  }
  return 'rang'
}
export function rememberPalette(id: PaletteId) {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    // private mode: not remembered
  }
}

// ---------------------------------------------------------------- the open button, in E's language (owner, 12 Dec)

/** The kept open button dressed for E: pearl glass blushed with the palette's dawn, the palette's own day ink in
 *  Anek at a lighter weight, a white rim, and a wave that is a breath of the palette's coloured light (its godhuli,
 *  its brightest glow, its dawn gold, then pearl) revealing the veiled cover. */
export function buttonTheme(): OpenButtonTheme {
  const d = WORLDS.dawn
  const sp = PALETTES[current]
  const ink = sp.ink?.day ?? '#2A1E3C'
  return {
    tint: mixHex(d.b1.c, '#FFF8F1', 0.45),
    fill: 0.88,
    tintAmount: 0.52,
    text: ink,
    rim: '#FFFFFF',
    rimAlpha: 0.9,
    size: 'xl',
    font: '"Anek Gujarati", "Anek Devanagari", system-ui, sans-serif',
    tracking: 0.01,
    weight: 500,
    wave: [WORLDS.godhuli.top, WORLDS.sangeet.b2.c, d.b2.c, mixHex(d.mistTop, '#FFFFFF', 0.3)],
  }
}

/** The soft light under the button (its clear glass shows what lies behind it): pearl, so the dark label holds. */
export const buttonPool = () => mixHex(WORLDS.dawn.mistTop, '#FFFFFF', 0.45)
