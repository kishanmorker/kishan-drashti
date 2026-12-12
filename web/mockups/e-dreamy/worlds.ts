// The hours of the wedding as light (spec 8). Every world puts a cool halo behind the couple and warm light in
// front of them. The same numbers feed the WebGL sky, the DOM welcome and the reduced-motion pages, so the three
// always agree. Also the time-of-day check: each ceremony's ink must match its real hour.
import { COPY, HASTMELAP_ISO } from '@/data/invitationData'

export type Ink = 'day' | 'night'
export type WorldId = 'dawn' | 'shubh' | 'pithi' | 'sangeet' | 'satak' | 'lagnaMorning' | 'godhuli' | 'lagna' | 'hosts' | 'closing'

export interface Bloom {
  x: number
  y: number
  r: number
  k: number
  c: string
}

export interface World {
  top: string
  mid: string
  midStop: number
  low: string
  lowStop: number
  b1: Bloom
  b2: Bloom
  halo: string
  haloK: number
  mistTop: string
  mistBot: string
  glow: string
  glowK: number
  stars: number
  ink: Ink
}

const B0: Bloom = { x: 0.5, y: 0.5, r: 0.3, k: 0, c: '#ffffff' }

export const WORLDS: Record<WorldId, World> = {
  dawn: {
    top: '#CFC6F0',
    mid: '#D6CFF3',
    midStop: 0.38,
    low: '#EDE4F6',
    lowStop: 0.72,
    b1: { x: 0.16, y: 0.1, r: 0.3, k: 0.85, c: '#F9D9E3' },
    b2: { x: 0.88, y: 0.15, r: 0.26, k: 0.8, c: '#FBE3C7' },
    halo: '#C3BCEB',
    haloK: 0.95,
    mistTop: '#FCEFF1',
    mistBot: '#F7EAF5',
    glow: '#F7D98A',
    glowK: 0.3,
    stars: 0,
    ink: 'day',
  },
  // the shubh din strip: the dawn's zenith warming toward godhuli rose (a preview of the evening)
  shubh: {
    top: '#F2CBD6',
    mid: '#E2CFEF',
    midStop: 0.4,
    low: '#EDE4F6',
    lowStop: 0.72,
    b1: { x: 0.16, y: 0.08, r: 0.32, k: 0.85, c: '#F9D3DC' },
    b2: { x: 0.88, y: 0.12, r: 0.28, k: 0.8, c: '#FBE3C7' },
    halo: '#C3BCEB',
    haloK: 0.95,
    mistTop: '#FCEFF1',
    mistBot: '#F7EAF5',
    glow: '#F7D98A',
    glowK: 0.3,
    stars: 0,
    ink: 'day',
  },
  pithi: {
    top: '#C1D5F2',
    mid: '#CFE0F7',
    midStop: 0.4,
    low: '#E4EEF8',
    lowStop: 0.76,
    b1: { x: 0.12, y: 0.1, r: 0.34, k: 0.95, c: '#FFF1C2' },
    b2: { x: 0.94, y: 0.6, r: 0.3, k: 0.75, c: '#DDF0D6' },
    halo: '#BFD4F2',
    haloK: 0.95,
    mistTop: '#FFF6DC',
    mistBot: '#FBEFCF',
    glow: '#F6CF6A',
    glowK: 0.3,
    stars: 0,
    ink: 'day',
  },
  sangeet: {
    top: '#2D2A63',
    mid: '#352F70',
    midStop: 0.38,
    low: '#4A3E86',
    lowStop: 0.8,
    b1: { x: 0.06, y: 0.72, r: 0.3, k: 0.55, c: '#6FA8C9' },
    b2: { x: 0.96, y: 0.68, r: 0.28, k: 0.5, c: '#E59AC0' },
    halo: '#D7A3CF',
    haloK: 0.55,
    mistTop: '#3A2F70',
    mistBot: '#2F2763',
    glow: '#F4A8C8',
    glowK: 0.35,
    stars: 0.7,
    ink: 'night',
  },
  satak: {
    top: '#C8E1D4',
    mid: '#D5EADF',
    midStop: 0.4,
    low: '#ECF4EE',
    lowStop: 0.76,
    b1: { x: 0.08, y: 0.66, r: 0.32, k: 0.85, c: '#FBD3B0' },
    b2: { x: 0.9, y: 0.08, r: 0.28, k: 0.45, c: '#EEF7F1' },
    halo: '#C2D9E6',
    haloK: 0.95,
    mistTop: '#FFF1E2',
    mistBot: '#FBE7D6',
    glow: '#F5B567',
    glowK: 0.45,
    stars: 0,
    ink: 'day',
  },
  // the Lagna sky above the cloth: morning blue, then godhuli, then night (sunset 0 -> 0.5 -> 1)
  lagnaMorning: {
    top: '#C1D5F2',
    mid: '#CFE0F7',
    midStop: 0.4,
    low: '#E4EEF8',
    lowStop: 0.78,
    b1: { x: 0.5, y: 0.98, r: 0.34, k: 0.0, c: '#F7C77E' },
    b2: { x: 0.9, y: 0.7, r: 0.3, k: 0.3, c: '#F3D9E4' },
    halo: '#D9B8D8',
    haloK: 0.7,
    mistTop: '#6C5A97',
    mistBot: '#4F427F',
    glow: '#F7C77E',
    glowK: 0.6,
    stars: 0,
    ink: 'day',
  },
  godhuli: {
    top: '#8E7BB8',
    mid: '#B395C2',
    midStop: 0.5,
    low: '#F3B9A0',
    lowStop: 0.86,
    b1: { x: 0.5, y: 0.98, r: 0.36, k: 0.15, c: '#F7C77E' },
    b2: { x: 0.85, y: 0.78, r: 0.32, k: 0.45, c: '#F6C4AE' },
    halo: '#D9B8D8',
    haloK: 0.65,
    mistTop: '#463A7C',
    mistBot: '#352D68',
    glow: '#F7C77E',
    glowK: 0.6,
    stars: 0.15,
    ink: 'night',
  },
  lagna: {
    top: '#34306E',
    mid: '#3A3578',
    midStop: 0.42,
    low: '#4B3F80',
    lowStop: 0.82,
    b1: { x: 0.5, y: 0.98, r: 0.36, k: 0.32, c: '#F7C77E' },
    b2: { x: 0.9, y: 0.72, r: 0.3, k: 0.2, c: '#B98FC4' },
    halo: '#D9B8D8',
    haloK: 0.55,
    mistTop: '#2E2860',
    mistBot: '#262150',
    glow: '#F7C77E',
    glowK: 0.6,
    stars: 0.85,
    ink: 'night',
  },
  hosts: {
    top: '#34306E',
    mid: '#38336F',
    midStop: 0.42,
    low: '#463B78',
    lowStop: 0.82,
    b1: { x: 0.5, y: 0.98, r: 0.34, k: 0.22, c: '#F7C77E' },
    b2: B0,
    halo: '#C8A9CF',
    haloK: 0.45,
    mistTop: '#2E2860',
    mistBot: '#262150',
    glow: '#F7C77E',
    glowK: 0.4,
    stars: 0.85,
    ink: 'night',
  },
  closing: {
    top: '#BFBCEA',
    mid: '#CBC8EE',
    midStop: 0.4,
    low: '#F4E3EC',
    lowStop: 0.8,
    b1: { x: 0.9, y: 0.64, r: 0.36, k: 0.85, c: '#F9D3DC' },
    b2: { x: 0.5, y: 0.94, r: 0.5, k: 0.75, c: '#FFE6DE' },
    halo: '#C9C6EF',
    haloK: 0.95,
    mistTop: '#FDF0EE',
    mistBot: '#F8EAF2',
    glow: '#FFD08A',
    glowK: 0.35,
    stars: 0,
    ink: 'day',
  },
}

/** Veil material per incoming world (spec 6.4 / 6.5). Colours as hex; the shader gets linear-ish sRGB triples. */
export interface Silk {
  silk: string
  light: string
  dots: [string, string, string]
  /** share of the third (special) dot colour */
  special: number
  foldAmp: number
  foldScale: number
  nearSpeed: number
  /** the organza's sequins (fine glints on a bandhani lattice) */
  spark: string
}

export const SILK: Record<'welcome' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing' | 'curtain', Silk> = {
  welcome: { silk: '#FFF8F1', light: '#FFFDF8', dots: ['#F2B3C6', '#FFFFFF', '#F7D98A'], special: 0.1, foldAmp: 0.3, foldScale: 92, nearSpeed: 1.35, spark: '#D98BA6' },
  pithi: { silk: '#FFEDB8', light: '#FFF8E2', dots: ['#FFD36B', '#FFFFFF', '#F7A21B'], special: 0.11, foldAmp: 0.34, foldScale: 74, nearSpeed: 1.35, spark: '#E39A2C' },
  sangeet: { silk: '#F7C6E0', light: '#FDE6F2', dots: ['#F7B8D8', '#B9C8FF', '#FFFFFF'], special: 0.083, foldAmp: 0.34, foldScale: 88, nearSpeed: 1.6, spark: '#FFFFFF' },
  satak: { silk: '#FFE2C4', light: '#FFF4D6', dots: ['#FFB867', '#FFF4D6', '#FFD08A'], special: 0.2, foldAmp: 0.32, foldScale: 80, nearSpeed: 1.3, spark: '#DE7E2E' },
  lagna: { silk: '#F5CDD5', light: '#FFF4EE', dots: ['#F6C1A8', '#F28CA6', '#FFE3A3'], special: 0.15, foldAmp: 0.17, foldScale: 150, nearSpeed: 1.2, spark: '#C80E36' },
  closing: { silk: '#FFF4E8', light: '#FFE7CC', dots: ['#FFD08A', '#FF9F5A', '#FFF4E8'], special: 0.2, foldAmp: 0.26, foldScale: 110, nearSpeed: 1.3, spark: '#F0A64E' },
  curtain: { silk: '#FFF6E0', light: '#FFF8F1', dots: ['#F2B3C6', '#FFFFFF', '#F7D98A'], special: 0.1, foldAmp: 0.2, foldScale: 96, nearSpeed: 1.2, spark: '#D9A24E' },
}

// ---- colour helpers -----------------------------------------------------------------------------------------------

export function hex3(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const toHex = (c: [number, number, number]) =>
  '#' +
  c
    .map((v) =>
      Math.round(Math.max(0, Math.min(1, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

// OKLab mixing for the sunset (the spec's "linear in OKLab")
function srgbToLin(v: number) {
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}
function linToSrgb(v: number) {
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055
}
function toOk([r, g, b]: [number, number, number]): [number, number, number] {
  const R = srgbToLin(r)
  const G = srgbToLin(g)
  const Bc = srgbToLin(b)
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * Bc)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * Bc)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * Bc)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function fromOk([L, a, b]: [number, number, number]): [number, number, number] {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3)
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3)
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3)
  return [
    linToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]
}
export function mixHex(a: string, b: string, t: number): string {
  if (t <= 0) return a
  if (t >= 1) return b
  const A = toOk(hex3(a))
  const Bk = toOk(hex3(b))
  return toHex(fromOk([A[0] + (Bk[0] - A[0]) * t, A[1] + (Bk[1] - A[1]) * t, A[2] + (Bk[2] - A[2]) * t]))
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const mixBloom = (a: Bloom, b: Bloom, t: number): Bloom => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  r: lerp(a.r, b.r, t),
  k: lerp(a.k, b.k, t),
  c: mixHex(a.c, b.c, t),
})

export function mixWorld(a: World, b: World, t: number): World {
  if (t <= 0) return a
  if (t >= 1) return b
  return {
    top: mixHex(a.top, b.top, t),
    mid: mixHex(a.mid, b.mid, t),
    midStop: lerp(a.midStop, b.midStop, t),
    low: mixHex(a.low, b.low, t),
    lowStop: lerp(a.lowStop, b.lowStop, t),
    b1: mixBloom(a.b1, b.b1, t),
    b2: mixBloom(a.b2, b.b2, t),
    halo: mixHex(a.halo, b.halo, t),
    haloK: lerp(a.haloK, b.haloK, t),
    mistTop: mixHex(a.mistTop, b.mistTop, t),
    mistBot: mixHex(a.mistBot, b.mistBot, t),
    glow: mixHex(a.glow, b.glow, t),
    glowK: lerp(a.glowK, b.glowK, t),
    stars: lerp(a.stars, b.stars, t),
    ink: t < 0.5 ? a.ink : b.ink,
  }
}

/** The Lagna sky by sunset (0 morning, 0.5 godhuli, 1 night). */
export function lagnaSky(sunset: number): World {
  return sunset <= 0.5 ? mixWorld(WORLDS.lagnaMorning, WORLDS.godhuli, sunset * 2) : mixWorld(WORLDS.godhuli, WORLDS.lagna, (sunset - 0.5) * 2)
}

const worldCache = new Map<World, Float32Array>()
/** Stage 3: a palette rewrites the worlds in place, so their packed uniforms are rebuilt. */
export function clearWorldCache() {
  worldCache.clear()
}
/** 12 vec4 for the shader (see glsl.ts). */
export function worldUniform(w: World): Float32Array {
  const hit = worldCache.get(w)
  if (hit) return hit
  const out = new Float32Array(48)
  const put = (i: number, c: string, wv: number) => {
    const [r, g, b] = hex3(c)
    out.set([r, g, b, wv], i * 4)
  }
  put(0, w.top, w.stars)
  put(1, w.mid, w.midStop)
  put(2, w.low, w.lowStop)
  out.set([w.b1.x, w.b1.y, w.b1.r, w.b1.k], 12)
  put(4, w.b1.c, 0)
  out.set([w.b2.x, w.b2.y, w.b2.r, w.b2.k], 20)
  put(6, w.b2.c, 0)
  put(7, w.halo, w.haloK)
  put(8, w.mistTop, 0)
  put(9, w.mistBot, 0)
  put(10, w.glow, w.glowK)
  put(11, '#000000', 0)
  if (worldCache.size > 64) worldCache.clear()
  worldCache.set(w, out)
  return out
}

const rgba = (h: string, a: number) => {
  const [r, g, b] = hex3(h)
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`
}
/** A Gaussian light as a radial gradient (the same falloff as the shader's exp(-d^2)). */
function gauss(c: string, k: number, x: number, y: number, rx: number, ry: number): string {
  const a = (v: number) => rgba(c, k * v)
  return `radial-gradient(${Math.round(2 * rx)}px ${Math.round(2 * ry)}px at ${Math.round(x)}px ${Math.round(y)}px, ${a(1)} 0%, ${a(0.78)} 25%, ${a(0.37)} 50%, ${a(0.105)} 75%, ${a(0)} 100%)`
}

/** A static CSS picture of a world's sky that matches the shader (the welcome before the stage exists, and the
 *  reduced-motion pages). W and H in px; the halo centre and radii in px. */
export function cssSky(w: World, W: number, H: number, halo: [number, number, number, number]): string {
  const layers = [gauss(w.halo, w.haloK, halo[0], halo[1], halo[2], halo[3])]
  if (w.b2.k > 0.02) layers.push(gauss(w.b2.c, w.b2.k, w.b2.x * W, w.b2.y * H, w.b2.r * H, w.b2.r * H))
  if (w.b1.k > 0.02) layers.push(gauss(w.b1.c, w.b1.k, w.b1.x * W, w.b1.y * H, w.b1.r * H, w.b1.r * H))
  layers.push(`linear-gradient(180deg, ${w.top} 0px, ${w.mid} ${Math.round(w.midStop * H)}px, ${w.low} ${Math.round(w.lowStop * H)}px, ${w.low} 100%)`)
  return layers.join(', ')
}

/** The mist as a CSS gradient: transparent above the line, then the world's mist colours. */
export function cssMist(w: World, line: number, edge: number): string {
  return `linear-gradient(180deg, ${rgba(w.mistTop, 0)} 0px, ${rgba(w.mistTop, 0.5)} ${Math.round(edge * 0.5)}px, ${w.mistTop} ${Math.round(edge)}px, ${w.mistBot} 100%)`
}

export const GLASS = {
  day: 'rgba(255, 248, 241, 0.62)',
  night: 'rgba(45, 42, 99, 0.72)',
}

/** Time-of-day check (spec 8): night is 18:00-06:00 local (IST). QA reads window.__dreamyTimeCheck. */
export function timeOfDayCheck(): { id: string; hour: number; expected: Ink; world: Ink; ok: boolean }[] {
  const worldInk: Record<string, Ink> = { pithi: WORLDS.pithi.ink, sangeet: WORLDS.sangeet.ink, satak: WORLDS.satak.ink, lagna: WORLDS.lagna.ink }
  return COPY.gu.events.map((e) => {
    const iso = e.id === 'lagna' ? HASTMELAP_ISO : e.startISO
    const m = /T(\d\d):(\d\d)/.exec(iso)
    const hour = m ? Number(m[1]) + Number(m[2]) / 60 : 12
    const expected: Ink = hour >= 18 || hour < 6 ? 'night' : 'day'
    return { id: e.id, hour, expected, world: worldInk[e.id], ok: expected === worldInk[e.id] }
  })
}
