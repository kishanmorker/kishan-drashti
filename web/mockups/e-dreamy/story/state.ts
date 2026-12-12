// stateAt(P): a pure function of the smoothed scroll position (svh) that returns everything the stage draws and the
// DOM needs (worlds, figures, boxes, veil, mist, light, points). Scrolling back replays every transition exactly,
// because nothing here depends on time or on how the guest got there.
import { ANCHORS } from '../anchors'
import { flags } from '../lib/qs'
import type { FigureRef, Frame, PointsRef } from '../stage/Stage'
import type { FigKey } from '../stage/textures'
import { lagnaSky, mixWorld, SILK, WORLDS, hex3, worldUniform, type Ink, type Silk, type World } from '../worlds'
import { CH, VEIL_MASKS, g, type ChId } from './beats'
import { coupleBox, type Box, type Geo } from './layout'

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const ramp = (x: number, a: number, b: number) => clamp01((x - a) / (b - a))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const sine = (t: number) => -(Math.cos(Math.PI * clamp01(t)) - 1) / 2
const cubicIO = (t: number) => {
  t = clamp01(t)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
const quadOut = (t: number) => 1 - (1 - clamp01(t)) * (1 - clamp01(t))
const cubicOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3)
const cubicIn = (t: number) => Math.pow(clamp01(t), 3)
const lerpBox = (a: Box, b: Box, t: number): Box => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]

/** lod per unit of focus (1.0 = fully soft, about 10 px) */
const FOCUS_LOD = 3.4

export type VeilKind = 'none' | 'breeze' | 'curtain' | 'cloth' | 'lantern'

export interface VeilInfo {
  ch: ChId
  kind: VeilKind
  p: number
  c: number
  core: number
  ramp: number
  origin: [number, number]
  dir: [number, number]
}

export interface StoryState {
  frame: Frame
  ink: Ink
  veil: VeilInfo | null
  need: FigKey[]
  next: FigKey[]
  firstLight: number
  deck: { y: number; o: number }
  /** the Lagna hem's y and the hands' y (for the one-time bell) */
  lagnaHem: number
  handsY: number
  /** px: the final block's top while it scrolls over the stage */
  mistY: number
  pointsBuild: { kind: 'breeze' | 'curtain' | 'cloth' | 'lantern'; world: string; silk: Silk } | null
}

interface Scene {
  A: World
  B: World
  figA: FigureRef | null
  figB: FigureRef | null
  mist: number
  glow: number
  hands: [number, number]
  halo: [number, number, number, number]
  veil: Frame['veil']
  info: VeilInfo | null
  points: PointsRef | null
  pointsBuild: StoryState['pointsBuild']
  need: FigKey[]
  next: FigKey[]
  firstLight: number
  deck: { y: number; o: number }
  lagnaHem: number
  ink: Ink
  /** how much of the couple shows through the mist (a faint warm shape at SINK) */
  see: number
}

const NO_VEIL: Frame['veil'] = {
  kind: 0,
  origin: [0, 0],
  dir: [1, 0],
  c: -1e5,
  core: 0,
  ramp: 1,
  billow: 0,
  opSky: 0,
  opFig: 0,
  lift: 0,
  lodMax: 0,
  swapC: -1e5,
  swapFine: 0,
  skyFeather: 1,
  skyC: -1e5,
  foldDir: [1, 0],
  foldScale: 80,
  foldPhase: 0,
  foldAmp: 0,
  zari: 0,
  density: 0,
  silk: [1, 1, 1],
  light: [1, 1, 1],
  hem: [0, 0, 0, 0],
  hem2: [0, 0, 0, 0],
  sheen: [0, 0, 0, 0],
  weave: [1.6, 1, 1, 16],
  spark: [1, 1, 1],
  cover: 0.12,
  ant: [0, 0, 0, 0],
  ant2: [-1, 0, 0, 0],
}

/** pearl hems (the curtain, the breeze organza) */
const PEARL_HEM: [number, number, number, number] = [1, 0.988, 0.968, 0.9]

/** SINK (Mangalacharan, gallery, shubh din): the couple waits under the mist as a soft warm shape, never as a
 *  readable ghost behind the words (QA: their faces showed through the shloka and the big date). */
const SINK_FOCUS = 1.25
/** the families' rack focus on the person not being read about */
const RACK = 0.35

// ---- placements -------------------------------------------------------------------------------------------------

const safaPortrait = (geo: Geo, titleBottom: number) => Math.max(25 * geo.svh, titleBottom + 16)
const boxCover = (geo: Geo) => coupleBox(geo, geo.namesBottom + 16)
const boxPlain = (geo: Geo) => coupleBox(geo, 25 * geo.svh)
const boxCer = (geo: Geo, id: 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing' | 'hosts') => coupleBox(geo, safaPortrait(geo, geo.titleBottom[id]))

const handsOf = (b: Box): [number, number] => [b[0] + ANCHORS.hands[0] * b[2], b[1] + ANCHORS.hands[1] * b[3]]
const haloOf = (b: Box): [number, number, number, number] => [b[0] + ANCHORS.hands[0] * b[2], b[1] + 0.34 * b[3], 0.34 * b[3], 0.42 * b[3]]

function couple(key: FigKey, box: Box, focusL = 0, focusR = 0): FigureRef {
  return { key, box, focus: [focusL * FOCUS_LOD, focusR * FOCUS_LOD, ANCHORS.splitU, 0.025], cut: [0, 0, 0, 0] }
}

/** A solo for the intros, pushed in about the face centre. */
function solo(geo: Geo, who: 'groom' | 'bride', push: number, focus: number): FigureRef {
  const f = geo[who]
  const [x, y, w, h] = f.box
  const [fx, fy] = f.face
  const box: Box = [fx + (x - fx) * push, fy + (y - fy) * push, w * push, h * push]
  const a = ANCHORS[who]
  let cut: [number, number, number, number]
  if (a.cutFade) cut = [Math.min(a.cutFade[0], a.cutFade[1]), Math.max(a.cutFade[0], a.cutFade[1]), a.cutFade[2], 1]
  else if (who === 'groom') cut = [a.cutU, a.cutU + 0.035, a.cutFromV, 1]
  else cut = [a.cutU - 0.035, a.cutU, a.cutFromV, -1]
  return { key: who, box, focus: [focus * FOCUS_LOD, focus * FOCUS_LOD, 0.5, 0.05], cut }
}

const soloHalo = (geo: Geo, who: 'groom' | 'bride'): [number, number, number, number] => {
  const f = geo[who]
  return [f.face[0], f.face[1] + 0.03 * f.box[3], 0.2 * f.box[3], 0.26 * f.box[3]]
}

const col = (h: string) => hex3(h)

// ---- veils ------------------------------------------------------------------------------------------------------

export function breeze(geo: Geo, p: number, silk: Silk): { v: Frame['veil']; c: number; L: number } {
  const W = geo.W
  const H = geo.LH
  const L = 0.866 * W + 0.5 * H
  const e = sine(p)
  const c = (-0.35 + 1.7 * e) * L
  // a sheet of organza about 40% of the screen wide; the outfit, the sky and the light change exactly under its
  // leading hem (so the hem covers the seam), and the new world is seen through the weave behind it
  const hw = 0.19 * L
  const lead = c + hw
  return {
    L,
    c,
    v: {
      kind: 1,
      origin: [0, H],
      dir: [0.866, -0.5],
      c,
      core: hw,
      // the bokeh fade out over this distance inside the hems (the hems themselves are crisp)
      ramp: 0.07 * L,
      billow: 0.022 * L,
      opSky: 0.4,
      opFig: 0.46,
      lift: 0.1,
      // organza softens what it covers a little; it never smears it
      lodMax: 1.7,
      swapC: lead,
      swapFine: 0,
      skyFeather: 2,
      skyC: lead,
      foldDir: [0.866, -0.5],
      foldScale: silk.foldScale,
      foldPhase: 0.9 * p,
      foldAmp: silk.foldAmp,
      zari: 0,
      density: 1,
      silk: col(silk.silk),
      light: col(silk.light),
      hem: PEARL_HEM,
      hem2: PEARL_HEM,
      // the sheen slides from the leading side to the trailing side while the cloth crosses (light from one place)
      sheen: [lerp(0.8, -0.8, e), 0.42, 0.9, 0],
      weave: [1.6, 1, 1, 15],
      spark: col(silk.spark),
      cover: 0.1,
      ant: [0, 0, 0, 0],
      ant2: [-1, 0, 0, 0],
    },
  }
}

function curtain(geo: Geo, c: number, exposure: number): Frame['veil'] {
  const core = geo.curtain.core
  const s = SILK.curtain
  return {
    kind: 2,
    origin: [0, 0],
    dir: [1, 0],
    c,
    core,
    ramp: 14,
    billow: 3,
    opSky: 0.84,
    opFig: 0.92,
    lift: 0.08,
    lodMax: 4.0,
    swapC: c,
    swapFine: 0,
    skyFeather: 1,
    skyC: -1e5,
    foldDir: [0, 1],
    foldScale: s.foldScale,
    foldPhase: c / 900,
    foldAmp: s.foldAmp,
    zari: 0,
    density: 1,
    silk: col(s.silk),
    light: col(s.light),
    hem: PEARL_HEM,
    hem2: PEARL_HEM,
    // a hanging silk curtain: dense at its heart (the partner's cut side and the swap line hide there), sheer at
    // its hems, a line of light down its centre, sequins of zari light
    sheen: [0, 0.42, 0.75, exposure],
    weave: [1.6, 0.96, 0.5, 16],
    spark: col(s.spark),
    cover: 0.5,
    ant: [0, 0, 0, 0],
    ant2: [-1, 0, 0, 0],
  }
}

// ---- the scene per chapter --------------------------------------------------------------------------------------

export function stateAt(P: number, geo: Geo, opts: { exposure: number; footerTop: number; jump?: null }): StoryState {
  const s = scene(P, geo, opts.exposure)
  // the final block: the mist line follows its top (never above 14svh)
  let mist = s.mist
  let see = s.see
  const ft = opts.footerTop
  if (Number.isFinite(ft) && ft < mist + 3 * geo.svh) {
    mist = Math.max(14 * geo.svh, ft - 3 * geo.svh)
    // the final block reads on clean mist: the couple's faint shape leaves as the mist rises
    see = 0
  }
  const frame: Frame = {
    view: [geo.W, geo.LH],
    svh: geo.svh,
    worldA: worldUniform(s.A),
    worldB: worldUniform(s.B),
    figA: s.figA,
    figB: s.figB,
    legs: [0.8, 0.97],
    wrap: ANCHORS.wrap,
    ambient: 0.04,
    halo: s.halo,
    hands: [s.hands[0], s.hands[1], 0.22 * geo.Hb, s.glow],
    veil: s.veil,
    mist: [mist, 9 * geo.svh, see, P],
    points: s.points,
  }
  return {
    frame,
    ink: s.ink,
    veil: s.info,
    need: s.need,
    next: s.next,
    firstLight: s.firstLight,
    deck: s.deck,
    lagnaHem: s.lagnaHem,
    handsY: s.hands[1],
    mistY: mist,
    pointsBuild: s.pointsBuild,
  }
}

function scene(P: number, geo: Geo, exposure: number): Scene {
  const svh = geo.svh
  const base: Scene = {
    A: WORLDS.dawn,
    B: WORLDS.dawn,
    figA: null,
    figB: null,
    mist: geo.mist.cover,
    glow: WORLDS.dawn.glowK,
    hands: [geo.W / 2, 0],
    halo: [geo.W / 2, 0, 100, 100],
    veil: NO_VEIL,
    info: null,
    points: null,
    pointsBuild: null,
    need: ['lagna'],
    next: [],
    firstLight: 0,
    deck: { y: 40, o: 0 },
    lagnaHem: -1,
    ink: 'day',
    see: 0,
  }
  const setCouple = (key: FigKey, box: Box, fl = 0, fr = 0) => {
    base.figA = couple(key, box, fl, fr)
    base.hands = handsOf(box)
    base.halo = haloOf(box)
  }
  const ch = (id: ChId) => P - CH[id].start

  // ---- 1 cover, 2 Mangalacharan ----
  if (P < CH.groom.start) {
    const bc = boxCover(geo)
    setCouple('lagna', bc)
    base.next = ['groom', 'bride']
    if (P >= CH.mangal.start) {
      const l = ch('mangal')
      // stage 2: a quicker dissolve (the names stay over it), so the first light and the shloka follow at once and
      // no frame is left with only the blessing over an empty mist
      const sf = SINK_FOCUS * ramp(l, 2, 20)
      setCouple('lagna', bc, sf, sf)
      // ease-out: the mist gathers quickly, so the couple's last visible shape (the safa) never lingers alone
      base.mist = lerp(geo.mist.cover, geo.mist.mangal, cubicOut(l / 32))
      base.glow = lerp(0.3, 0.45, ramp(l, 0, 32))
      // (wow pass: it fades with its rays over the chapter's last svh instead of vanishing at the boundary)
      base.firstLight = ramp(l, 6, 18) * (1 - ramp(l, 63, 70))
      base.see = 0.045 * ramp(l, 24, 40) * (1 - ramp(l, 60, 70))
    }
    return base
  }

  // ---- 3 groom intro ----
  if (P < CH.bride.start) {
    const l = ch('groom')
    base.next = ['bride', 'lagna']
    base.mist = l < 8 ? geo.mist.mangal : lerp(geo.mist.mangal, geo.mist.intro, sine(ramp(l, 8, 40)))
    if (l < 5) {
      setCouple('lagna', boxCover(geo), SINK_FOCUS, SINK_FOCUS)
      base.glow = lerp(0.45, 0, ramp(l, 0, 5))
      base.need = ['lagna', 'groom']
      return base
    }
    const focus = lerp(0.5, 0, sine(ramp(l, 34, 42)))
    const push = lerp(1, 1.05, ramp(l, 40, CH.groom.len))
    base.figA = solo(geo, 'groom', push, focus)
    base.halo = soloHalo(geo, 'groom')
    base.glow = 0
    base.need = ['groom', 'bride']
    const c = geo.curtain.cG - (1 - sine(ramp(l, 0, 8))) * 320
    base.veil = curtain(geo, c, exposure)
    base.figB = solo(geo, 'bride', 1, 0.5)
    base.info = { ch: 'groom', kind: 'curtain', p: 0, c, core: geo.curtain.core, ramp: 14, origin: [0, 0], dir: [1, 0] }
    curtainPoints(base, geo, c)
    return base
  }

  // ---- 4 bride intro: the curtain crosses from his side to hers; the swap line is its centre ----
  if (P < CH.families.start) {
    const l = ch('bride')
    base.next = ['lagna']
    base.mist = geo.mist.intro
    const t = sine(ramp(l, 0, 70))
    const c = lerp(geo.curtain.cG, geo.curtain.cB, flags.veil != null && l < 70 ? sine(flags.veil) : t)
    base.figA = solo(geo, 'groom', 1.05, 0)
    base.figB = solo(geo, 'bride', lerp(1, 1.05, ramp(l, 70, CH.bride.len)), lerp(0.5, 0, sine(ramp(l, 60, 68))))
    base.need = ['groom', 'bride']
    base.halo = t < 0.5 ? soloHalo(geo, 'groom') : soloHalo(geo, 'bride')
    base.glow = 0
    base.veil = curtain(geo, c, exposure)
    base.info = { ch: 'bride', kind: 'curtain', p: ramp(l, 0, 70), c, core: geo.curtain.core, ramp: 14, origin: [0, 0], dir: [1, 0] }
    curtainPoints(base, geo, c)
    return base
  }

  // ---- 5 couple and families: the curtain drifts out, the solo becomes the couple under the opaque mist ----
  // (tightened in QA twice: the blank pearl screen between the bride's credits and the couple lasted about 22 svh
  // with only a stray safa tip in it; the mist now rises in 10, swaps at once and starts falling at 11)
  if (P < CH.gallery.start) {
    const l = ch('families')
    base.next = ['pithi']
    base.mist = l < 10 ? lerp(geo.mist.intro, geo.mist.mangal, cubicIO(l / 10)) : lerp(geo.mist.mangal, geo.mist.families, sine(ramp(l, 11, 32)))
    if (l < 10) {
      const c = geo.curtain.cB + sine(ramp(l, 0, 9)) * (geo.W - geo.curtain.cB + geo.curtain.core + 60)
      base.figA = solo(geo, 'groom', 1.05, 0)
      base.figB = solo(geo, 'bride', 1.05, 0)
      base.halo = soloHalo(geo, 'bride')
      base.glow = 0
      base.need = ['bride', 'lagna']
      if (l < 9) {
        base.veil = curtain(geo, c, 0)
        base.info = { ch: 'families', kind: 'curtain', p: l / 9, c, core: geo.curtain.core, ramp: 14, origin: [0, 0], dir: [1, 0] }
        curtainPoints(base, geo, c)
      }
      return base
    }
    // RACK: the groom (right) sharp and the bride soft, then the focus racks to her. A gentle rack (0.35): at 0.55
    // the other face read as a rendering fault in a still frame (QA)
    const k = sine(ramp(l, 70, 95))
    // they rise out of the mist soft and the lens finds them (QA: a crisp safa tip alone above the mist read as a
    // stray shape)
    const e = SINK_FOCUS * (1 - sine(ramp(l, 11, 26)))
    const groomF = Math.max(e, lerp(0, RACK, k))
    const brideF = Math.max(e, lerp(RACK, 0, k))
    setCouple('lagna', boxPlain(geo), brideF, groomF)
    base.glow = lerp(0, 0.3, ramp(l, 10, 26))
    base.need = ['lagna']
    return base
  }

  // ---- 6 gallery, 7 shubh din: the mist holds the page; the couple waits under it, defocused ----
  if (P < CH.pithi.start) {
    setCouple('lagna', boxPlain(geo), SINK_FOCUS, SINK_FOCUS)
    base.glow = 0.3
    base.need = ['lagna']
    base.next = ['pithi']
    if (P < CH.shubh.start) {
      const l = ch('gallery')
      // from the families' last focus (her sharp, him racked) to the soft SINK shape, continuously
      const kf = sine(ramp(l, 0, 26))
      setCouple('lagna', boxPlain(geo), lerp(0, SINK_FOCUS, kf), lerp(RACK, SINK_FOCUS, kf))
      base.mist = lerp(geo.mist.families, geo.mist.gallery, cubicIO(l / 30))
      // no faint couple under the deck: it read as a ghost photo in the space above a landscape picture (QA)
      base.see = 0
      const k = ramp(l, 18, 32)
      base.deck = { y: 40 * (1 - cubicOut(k)), o: k }
    } else {
      const l = ch('shubh')
      base.mist = lerp(geo.mist.gallery, geo.mist.shubh, ramp(l, 0, 15))
      const k = ramp(l, 0, 15)
      base.deck = { y: 40 * cubicIn(k), o: 1 - k }
      base.A = mixWorld(WORLDS.dawn, WORLDS.shubh, ramp(l, 0, 30))
      base.B = base.A
      base.see = 0.045 * ramp(l, 2, 15)
    }
    return base
  }

  // ---- 8-10 Pithi, Sangeet, Satak: the veil of light ----
  if (P < CH.lagna.start) {
    const id = P < CH.sangeet.start ? 'pithi' : P < CH.satak.start ? 'sangeet' : 'satak'
    const l = ch(id)
    const prev = id === 'pithi' ? null : id === 'sangeet' ? 'pithi' : 'sangeet'
    const fromWorld = prev ? WORLDS[prev] : WORLDS.shubh
    const toWorld = WORLDS[id]
    const fromFig: FigKey = prev ?? 'lagna'
    const fromBox = prev ? boxCer(geo, prev) : boxPlain(geo)
    const toBox = boxCer(geo, id)
    const fromMist = prev ? geo.mist[`${prev}Details`] : geo.mist.shubh
    const det = geo.mist[`${id}Details`]
    // mist: sinks to the feet, then rises for the details
    base.mist = l < 85 ? lerp(fromMist, geo.mist.arrive, cubicIO(l / 20)) : lerp(geo.mist.arrive, det, cubicIO(ramp(l, 85, 110)))
    const pv = flags.veil != null && l < 70 ? flags.veil : ramp(l, 0, 70)
    const silk = SILK[id]
    const focusDet = 0.2 * cubicIO(ramp(l, 85, 110))
    // the couple comes back into focus as the mist gives it back (from the details' 0.2, or from the SINK shape)
    const prevFocus = (prev ? 0.2 : SINK_FOCUS) * (1 - ramp(l, 0, 20))
    const box = lerpBox(fromBox, toBox, sine(pv))
    base.see = id === 'pithi' ? 0.045 * (1 - ramp(l, 0, 12)) : 0
    base.need = [fromFig, id]
    base.next = id === 'pithi' ? ['sangeet'] : id === 'sangeet' ? ['satak'] : ['lagna']
    if (pv > 0 && pv < 1) {
      const { v, c, L } = breeze(geo, pv, silk)
      base.A = fromWorld
      base.B = toWorld
      base.figA = couple(fromFig, box, prevFocus, prevFocus)
      base.figB = couple(id, box, 0, 0)
      base.veil = v
      base.info = { ch: id, kind: 'breeze', p: pv, c, core: v.core, ramp: 2, origin: v.origin, dir: v.dir }
      base.glow = lerp(prev ? WORLDS[prev].glowK : 0.3, toWorld.glowK, sine(pv))
      base.ink = pv < 0.5 ? fromWorld.ink : toWorld.ink
      base.points = {
        key: '',
        count: 0,
        mode: 0,
        cMid: 0.5 * L,
        progress: pv,
        alpha: 1,
        sway: id === 'satak' ? 12 : 0,
        rise: id === 'satak' ? 150 : 0,
        sizeK: 1,
        dots: silk.dots.map(col) as [number, number, number][],
      }
      base.pointsBuild = { kind: 'breeze', world: id, silk }
    } else {
      const done = pv >= 1
      base.A = done ? toWorld : fromWorld
      base.B = base.A
      base.figA = couple(done ? id : fromFig, box, done ? focusDet : prevFocus, done ? focusDet : prevFocus)
      base.glow = done ? toWorld.glowK : prev ? WORLDS[prev].glowK : 0.3
      base.ink = base.A.ink
    }
    base.hands = handsOf(box)
    base.halo = haloOf(box)
    return base
  }

  // ---- 11 Shubh Lagna: the antarpat comes down, rests over them while the sun sets, and is lowered ----
  if (P < CH.hosts.start) {
    const l = ch('lagna')
    const H = geo.H
    const fromBox = boxCer(geo, 'satak')
    const toBox = boxCer(geo, 'lagna')
    const box = lerpBox(fromBox, toBox, sine(ramp(l, 0, 40)))
    const core = 0.28 * H
    const safa = safaPortrait(geo, geo.titleBottom.lagna)
    // the cloth's top edge rests clearly above the safa, so its billow never lets the new red safa peek out early
    // (wow pass: the cloth is held at its two top corners and dips between them. Its edge at the hands clears the
    // subtitle, and the dip at the centre never uncovers the safa: on a tall title the cloth is held flatter)
    const sagK = Math.min(geo.W / 426, 1.4)
    const edgeHold = Math.max(safa - 22, geo.titleBottom.lagna + 10)
    const sag0 = Math.max(3, Math.min(12 * sagK, safa - 10 - edgeHold))
    const cHold = edgeHold + core
    let c: number
    if (l < 40) c = lerp(-0.45 * H, cHold, quadOut(l / 40))
    else if (l < 60) c = cHold
    else c = lerp(cHold, 1.45 * H, sine((l - 60) / 50))
    const sunset = ramp(l, 40, 56)
    const sky = lagnaSky(sunset)
    // the outfit changes under the cloth while a sheen of light slides down it (42-54), riding the swap line
    let swapC = c - 0.02 * H
    if (l >= 42) swapC = lerp(c - 0.02 * H, c + core + 0.04 * H, sine(ramp(l, 42, 54)))
    if (l >= 54) swapC = 1.7 * H
    // the mist sinks only as the cloth comes down over them (QA: sinking over 0-20 showed the Satak legs under the
    // descending cloth's lower edge); after the details it settles lower for the lamps, so the joined hands and the
    // diya glow are in the picture above the four lamps
    base.mist =
      l < 125
        ? lerp(geo.mist.satakDetails, geo.mist.arrive, cubicIO(ramp(l, 18, 40)))
        : l < 165
          ? lerp(geo.mist.arrive, geo.mist.lagnaDetails, cubicIO(ramp(l, 125, 150)))
          : lerp(geo.mist.lagnaDetails, geo.mist.lamps, cubicIO(ramp(l, 165, 173)))
    base.need = ['satak', 'lagna']
    base.next = ['closing']
    base.hands = handsOf(box)
    base.halo = haloOf(box)
    const hemY = c - core
    base.lagnaHem = l >= 60 && l < 110 ? hemY : -1
    base.glow = 0.6 + 0.2 * ramp(hemY, base.hands[1] - 40, base.hands[1] + 50) * (l >= 60 ? 1 : 0)
    if (l >= 110) base.glow = 0.8
    if (l < 110) {
      const silk = SILK.lagna
      base.A = WORLDS.satak
      base.B = sky
      base.figA = couple('satak', box, l < 20 ? 0.2 * (1 - l / 20) : 0, l < 20 ? 0.2 * (1 - l / 20) : 0)
      base.figB = couple('lagna', box)
      // the sheen rides the swap line down the cloth while the outfit changes under it (its bright core hides the
      // seam), then leaves through the lower edge
      const sheenPos = (swapC - c) / core
      // wow pass: the antarpat as a real cloth, held at its two top corners (the top edge sags between the hands that
      // hold it), with a woven kumkum border (gold zig-zag, pearl bindis) and a kumkum sathiyo in a ring of gold dots
      // between the bride and the groom. Denser rose-pearl silk, so they wait behind it as soft shapes; while it is
      // lowered, light spills over its top edge and finds their faces first.
      const held = ramp(l, 6, 22)
      const lowering = l >= 60 ? sine((l - 60) / 50) : 0
      const rim = ramp(l, 60, 66) * (1 - ramp(l, 96, 108))
      base.veil = {
        kind: 3,
        origin: [0, 0],
        dir: [0, 1],
        c,
        core,
        ramp: 0.03 * H,
        billow: 0.008 * H,
        opSky: 0.62,
        opFig: 0.76,
        lift: 0.04,
        lodMax: 2.2,
        swapC,
        swapFine: 0,
        skyFeather: 0.02 * H,
        skyC: swapC,
        foldDir: [0, 1],
        foldScale: silk.foldScale,
        foldPhase: l / 90,
        foldAmp: silk.foldAmp,
        zari: 0.85,
        density: 1,
        silk: col(silk.silk),
        light: col(silk.light),
        // the kumkum hem shows as the cloth comes down, so it reads as an antarpat with its border, not as fog (QA)
        hem: [...col('#C80E36'), 0.92 * held] as [number, number, number, number],
        hem2: [...col('#FFF8F1'), 0.8] as [number, number, number, number],
        sheen: [l < 54 ? sheenPos : 9, 1, 0.35, 0],
        weave: [5, 1, 0.94, 22],
        spark: col(silk.spark),
        cover: 0.42,
        ant: [held, ramp(l, 10, 26), sag0 + 8 * lowering * sagK, rim],
        // the mist changes with one blend while the outfit and the sky change behind the cloth
        ant2: [ramp(l, 42, 56), 18 + 0.2 * geo.Hb, 0.045 * geo.Hb, base.hands[0]],
      }
      base.info = { ch: 'lagna', kind: 'cloth', p: l / 110, c, core, ramp: 2, origin: [0, 0], dir: [0, 1] }
      // wow pass: no floating bokeh over the antarpat ("remove one accessory"): its woven border, the sathiyo and the
      // zari glints on the fold crests carry the pattern; the confetti of dots over the cloth read as noise
      base.points = null
      base.pointsBuild = null
      base.ink = sky.ink
    } else {
      base.A = WORLDS.lagna
      base.B = WORLDS.lagna
      const fd = 0.2 * cubicIO(ramp(l, 125, 150)) * (1 - ramp(l, 165, 173))
      base.figA = couple('lagna', box, fd, fd)
      base.ink = 'night'
    }
    return base
  }

  // ---- 12 hosts and the kids' line ----
  if (P < CH.closing.start) {
    const l = ch('hosts')
    const box = lerpBox(boxCer(geo, 'lagna'), boxCer(geo, 'hosts'), sine(ramp(l, 0, 20)))
    base.A = mixWorld(WORLDS.lagna, WORLDS.hosts, ramp(l, 0, 20))
    base.B = base.A
    base.mist = l < 35 ? lerp(geo.mist.lamps, geo.mist.hosts, cubicIO(l / 20)) : lerp(geo.mist.hosts, geo.mist.kids, cubicIO(ramp(l, 35, 41)))
    setCouple('lagna', box)
    base.glow = lerp(0.8, 0.4, ramp(l, 0, 20))
    base.need = ['lagna']
    base.next = ['closing']
    base.ink = 'night'
    return base
  }

  // ---- 13 closing: a rising veil of lantern light turns the night into the next dawn ----
  {
    const l = ch('closing')
    const H = geo.H
    const fromBox = boxCer(geo, 'hosts')
    const toBox = boxCer(geo, 'closing')
    const pv = flags.veil != null && l < 80 ? flags.veil : ramp(l, 0, 80)
    const box = lerpBox(fromBox, toBox, sine(pv))
    base.mist = lerp(geo.mist.kids, geo.mist.arrive, cubicIO(l / 20))
    base.need = ['lagna', 'closing']
    base.hands = handsOf(box)
    base.halo = haloOf(box)
    const silk = SILK.closing
    base.points = {
      key: '',
      count: 0,
      mode: 1,
      cMid: 0,
      progress: Math.max(0, l) / 80,
      alpha: ramp(l, 2, 14),
      sway: 0,
      rise: 0,
      sizeK: 1,
      dots: SILK.closing.dots.map(col) as [number, number, number][],
    }
    base.pointsBuild = { kind: 'lantern', world: 'closing', silk }
    if (pv < 1) {
      const c = lerp(-0.4 * H, 1.4 * H, sine(pv))
      base.A = WORLDS.hosts
      base.B = WORLDS.closing
      base.figA = couple('lagna', box)
      base.figB = couple('closing', box)
      const hw = 0.17 * H
      base.veil = {
        kind: 4,
        origin: [0, H],
        dir: [0, -1],
        c,
        core: hw,
        ramp: 0.06 * H,
        billow: 0.018 * H,
        // sheer organza of dawn light, as dense over the sky as over the couple (QA: whitening only the couple read
        // as two glowing ghosts); the night turns into the next dawn under its rising leading hem
        opSky: 0.44,
        opFig: 0.48,
        lift: 0.1,
        lodMax: 1.7,
        swapC: c + hw,
        swapFine: 0,
        skyFeather: 2,
        skyC: c + hw,
        foldDir: [0, 1],
        foldScale: silk.foldScale,
        foldPhase: pv * 1.2,
        foldAmp: silk.foldAmp,
        zari: 0,
        density: 1,
        silk: col(silk.silk),
        light: col(silk.light),
        hem: PEARL_HEM,
        hem2: PEARL_HEM,
        sheen: [lerp(0.8, -0.8, sine(pv)), 0.5, 0.9, 0],
        weave: [1.6, 1, 1, 15],
        spark: col(silk.spark),
        cover: 0.1,
        ant: [0, 0, 0, 0],
        ant2: [-1, 0, 0, 0],
      }
      base.info = { ch: 'closing', kind: 'lantern', p: pv, c, core: hw, ramp: 2, origin: [0, H], dir: [0, -1] }
      base.glow = lerp(0.4, 0.35, pv)
      base.ink = pv < 0.5 ? 'night' : 'day'
    } else {
      base.A = WORLDS.closing
      base.B = WORLDS.closing
      base.figA = couple('closing', box)
      base.glow = 0.35
      base.ink = 'day'
    }
    return base
  }
}

function curtainPoints(base: Scene, geo: Geo, c: number) {
  const silk = SILK.curtain
  base.points = {
    key: '',
    count: 0,
    mode: 0,
    cMid: (geo.curtain.cG + geo.curtain.cB) / 2,
    progress: 0,
    alpha: 0.9,
    sway: 0,
    rise: 0,
    sizeK: 1,
    dots: silk.dots.map(col) as [number, number, number][],
  }
  base.pointsBuild = { kind: 'curtain', world: 'curtain', silk }
  void c
}

/** A jump (the sheet, back to top): one time-based veil pass from the frame the guest left to the target's frame.
 *  k is the eased time (0..1); the world, the couple and the light change behind the silk, never by a cut. */
export function jumpFrame(from: Frame, to: Frame, k: number, geo: Geo): { frame: Frame; build: StoryState['pointsBuild'] } {
  const silk = SILK.welcome
  const { v, L } = breeze(geo, k, silk)
  const mix4 = (a: number[], b: number[]) => a.map((x, i) => lerp(x, b[i], k)) as [number, number, number, number]
  const frame: Frame = {
    ...to,
    worldA: from.worldA,
    worldB: to.worldA,
    figA: from.figA,
    figB: to.figA,
    halo: mix4(from.halo, to.halo),
    hands: mix4(from.hands, to.hands),
    mist: [lerp(from.mist[0], to.mist[0], k), to.mist[1], lerp(from.mist[2], to.mist[2], k), to.mist[3]],
    veil: v,
    points: { key: '', count: 0, mode: 0, cMid: 0.5 * L, progress: k, alpha: 1, sway: 0, rise: 0, sizeK: 1, dots: silk.dots.map(col) as [number, number, number][] },
  }
  return { frame, build: { kind: 'breeze', world: 'welcome', silk } }
}

/** Where a masked title's veil edge is, in px along the title's own gradient line (see the clock). */
export function maskEdges(v: VeilInfo): { lead: number; trail: number; centre: number } {
  return { lead: v.c + v.core + v.ramp * 0.5, trail: v.c - v.core - v.ramp * 0.5, centre: v.c }
}

export { VEIL_MASKS, g }
