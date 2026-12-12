// Per-scene light and colour (spec section 8). Each scene: a sky (4 stops: top, 40svh, horizon 60svh, floor from 72svh),
// one key light, at most one light-borne pattern, a title colour and a burn for the change INTO it.
// Used by the WebGL plates, the DOM poster and the stills (CSS gradients from the same stops).

export type SceneId = 'cover' | 'cardGroom' | 'cardBride' | 'dark' | 'date' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing'
export type Shot = 'wide' | 'medium' | 'cardGroom' | 'cardBride'
export type CastKey = 'hero' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing' | 'groom' | 'bride'
export type Pattern = 'none' | 'bandhani' | 'abhla' | 'jaali' | 'coneR' | 'coneL' | 'havan' | 'rose'

export interface Burn {
  core: string
  glow: string
  outer: string | null
  /** Ember share (1 = full); thread variants use slow gold specks instead. */
  embers: number
  thread: boolean
}

export interface SceneDef {
  id: SceneId
  sky: [string, string, string, string]
  haze: { color: string; a: number; y: number }[]
  /** Key light: azimuth in screen space (deg, y down; -90 = from straight above, 180 = from the left) at the start and
   *  end of the dwell, elevation (deg; negative = from below), colour, strength. */
  key: { az0: number; az1: number; elev: number; color: string; strength: number }
  rim?: { az: number; color: string; strength: number }
  pattern: Pattern
  stars: number
  titleLit: string
  floor: string
  shot: Shot
  cast: CastKey
  plateK: number
  burn?: Burn
}

export const C = {
  kajal: '#15163A',
  raat: '#120F2C',
  pittal: '#F2B854',
  kumkum: '#A3162F',
  chandan: '#F4E6CC',
  dhummas: '#56658C',
  chandanDim: '#CDBFA8',
  angaar: '#FF7A2F',
  parda: '#000000',
  silhouette: '#0E0D26',
} as const

const THREAD: Burn = { core: '#FFE9B0', glow: '#FFD27A', outer: null, embers: 0.25, thread: true }

const NIGHT: SceneDef['sky'] = ['#15163A', '#1E1C4A', '#3B2443', '#120F2C']

export const SCENES: Record<SceneId, SceneDef> = {
  cover: {
    id: 'cover',
    sky: NIGHT,
    haze: [{ color: C.dhummas, a: 0.12, y: 0.34 }],
    key: { az0: -140, az1: -105, elev: 40, color: C.pittal, strength: 1 },
    pattern: 'none',
    stars: 40,
    titleLit: '#FFF1D6',
    floor: C.raat,
    shot: 'wide',
    cast: 'hero',
    plateK: 1,
  },
  cardGroom: {
    id: 'cardGroom',
    sky: ['#15163A', '#1A1942', '#221D45', '#120F2C'],
    haze: [{ color: C.dhummas, a: 0.1, y: 0.3 }],
    key: { az0: -50, az1: -50, elev: 45, color: '#FFE7B0', strength: 1 },
    pattern: 'coneR',
    stars: 24,
    titleLit: C.chandan,
    floor: C.raat,
    shot: 'cardGroom',
    cast: 'groom',
    plateK: 1,
  },
  cardBride: {
    id: 'cardBride',
    sky: ['#15163A', '#1A1942', '#221D45', '#120F2C'],
    haze: [{ color: C.dhummas, a: 0.1, y: 0.3 }],
    key: { az0: -130, az1: -130, elev: 45, color: '#FFE7B0', strength: 1 },
    pattern: 'coneL',
    stars: 24,
    titleLit: C.chandan,
    floor: C.raat,
    shot: 'cardBride',
    cast: 'bride',
    plateK: 1,
  },
  dark: {
    id: 'dark',
    sky: ['#0F1030', '#121233', '#141235', '#0E0C24'],
    haze: [],
    key: { az0: -120, az1: -120, elev: 40, color: C.pittal, strength: 0 },
    pattern: 'none',
    stars: 30,
    titleLit: C.chandan,
    floor: '#0E0C24',
    shot: 'medium',
    cast: 'lagna',
    // the look sets the level (DARK() in beats.ts): one multiplier only, so the dark stays kohl night, never black
    plateK: 1,
  },
  date: {
    id: 'date',
    sky: NIGHT,
    haze: [{ color: C.dhummas, a: 0.12, y: 0.34 }],
    key: { az0: -150, az1: -35, elev: 40, color: C.pittal, strength: 1 },
    pattern: 'none',
    stars: 40,
    titleLit: '#FFF1D6',
    floor: C.raat,
    shot: 'medium',
    cast: 'lagna',
    plateK: 1,
    burn: THREAD,
  },
  pithi: {
    id: 'pithi',
    sky: ['#5A3510', '#4A2A0E', '#3A200B', '#170E07'],
    haze: [{ color: '#D9A55B', a: 0.1, y: 0.3 }],
    key: { az0: -165, az1: -25, elev: 22, color: '#F4B73A', strength: 1 },
    pattern: 'bandhani',
    stars: 0,
    titleLit: '#FFE7A8',
    floor: '#170E07',
    shot: 'medium',
    cast: 'pithi',
    plateK: 1,
    burn: { core: '#FFF1C2', glow: '#FFC24A', outer: C.angaar, embers: 1, thread: false },
  },
  sangeet: {
    id: 'sangeet',
    sky: ['#110E30', '#16123A', '#5E1B58', '#130F2B'],
    haze: [
      { color: '#8C3F9A', a: 0.1, y: 0.78 },
      { color: C.dhummas, a: 0.08, y: 0.32 },
    ],
    key: { az0: -175, az1: -140, elev: 30, color: C.pittal, strength: 0.9 },
    rim: { az: 0, color: '#E0559F', strength: 0.35 },
    pattern: 'abhla',
    stars: 16,
    titleLit: '#F0B6D6',
    floor: '#130F2B',
    shot: 'medium',
    cast: 'sangeet',
    plateK: 1,
    burn: { core: '#FFF4D6', glow: C.pittal, outer: '#E0559F', embers: 0.6, thread: false },
  },
  satak: {
    id: 'satak',
    sky: ['#4F2214', '#43190F', '#3A150C', '#1A0B08'],
    haze: [{ color: '#E39A55', a: 0.1, y: 0.34 }],
    key: { az0: 175, az1: -150, elev: 18, color: '#F28C28', strength: 1 },
    pattern: 'jaali',
    stars: 0,
    titleLit: '#F6C98B',
    floor: '#1A0B08',
    shot: 'medium',
    cast: 'satak',
    plateK: 1,
    burn: { core: '#FFF0CF', glow: '#F28C28', outer: C.kumkum, embers: 1, thread: false },
  },
  lagna: {
    id: 'lagna',
    sky: ['#0E1130', '#1A1E4C', '#43192E', '#120E26'],
    haze: [
      { color: C.dhummas, a: 0.12, y: 0.3 },
      { color: '#B4553A', a: 0.06, y: 0.74 },
    ],
    key: { az0: 95, az1: 85, elev: -25, color: '#FF9A45', strength: 1 },
    pattern: 'havan',
    stars: 70,
    titleLit: '#F7C38F',
    floor: '#120E26',
    shot: 'medium',
    cast: 'lagna',
    plateK: 1,
    burn: { core: '#FFE3A3', glow: C.angaar, outer: C.kumkum, embers: 1, thread: false },
  },
  closing: {
    id: 'closing',
    sky: ['#1E1A46', '#262252', '#3A2A55', '#120F2C'],
    haze: [{ color: C.dhummas, a: 0.1, y: 0.32 }],
    key: { az0: -150, az1: -120, elev: 50, color: '#FFD6C8', strength: 0.8 },
    pattern: 'rose',
    stars: 60,
    titleLit: C.pittal,
    floor: C.raat,
    shot: 'medium',
    cast: 'closing',
    plateK: 1,
    burn: THREAD,
  },
}

/** The same sky as a CSS gradient (DOM poster, stills, welcome). */
export function skyCss(s: SceneDef): string {
  const [a, b, c, d] = s.sky
  return `linear-gradient(180deg, ${a} 0%, ${b} 40%, ${c} 60%, ${d} 72%, ${d} 100%)`
}

export function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function rgba(c: string, a: number): string {
  const [r, g, b] = hex(c)
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`
}

export const deg = (d: number) => (d * Math.PI) / 180

/** Unit 3D light vector (x right, y down, z toward the viewer) for a key placed in front of the couple at screen
 *  azimuth `az` (deg). A higher |elev| makes the light more frontal (shorter shadows, gentler side light). */
export function keyVector(az: number, elev: number): [number, number, number] {
  const z = 0.55 + 0.6 * Math.min(1, Math.abs(elev) / 60)
  const x = Math.cos(deg(az))
  const y = Math.sin(deg(az))
  const l = Math.hypot(x, y, z)
  return [x / l, y / l, z / l]
}
