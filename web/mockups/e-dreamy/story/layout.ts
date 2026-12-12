// The placement solve (spec 2.3 and 4.1): viewport units, the couple box per chapter (safa under the title block),
// mist heights (fixed per beat, or solved from the facts' measured height), the intro framing by face size, and the
// curtain's rest positions. Re-run after fonts load, on resize and on a language change. No layout reads per frame.
import { ANCHORS } from '../anchors'
import type { CeremonyId } from './beats'

export type Box = [number, number, number, number]

export interface IntroFrame {
  box: Box
  face: [number, number]
  cutX: number
  farX: number
  k: number
}

export interface Geo {
  W: number
  /** 100svh in px */
  H: number
  /** 100lvh in px (the canvas height) */
  LH: number
  svh: number
  safeT: number
  safeB: number
  Hb: number
  Bw: number
  namesBottom: number
  titleBottom: Record<CeremonyId | 'closing' | 'hosts', number>
  mist: Record<string, number>
  groom: IntroFrame
  bride: IntroFrame
  curtain: { core: number; cG: number; cB: number }
  firstLightY: number
}

const probe = (css: string) => {
  const d = document.createElement('div')
  d.style.cssText = 'position:fixed;left:0;top:0;width:1px;visibility:hidden;pointer-events:none;' + css
  document.body.appendChild(d)
  const r = d.getBoundingClientRect()
  const cs = getComputedStyle(d)
  d.remove()
  return { r, cs }
}

export function viewport() {
  const W = document.documentElement.clientWidth || innerWidth
  const sv = probe('height:100svh').r.height || innerHeight
  const lv = probe('height:100lvh').r.height || innerHeight
  const sa = probe('padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);height:0')
  return { W, H: sv, LH: Math.max(lv, sv), safeT: parseFloat(sa.cs.paddingTop) || 0, safeB: parseFloat(sa.cs.paddingBottom) || 0 }
}

/** The couple box (the full 1220x1514 canvas) with the safa at `safaY`, centred on the joined hands' u. */
export function coupleBox(geo: Pick<Geo, 'W' | 'Hb' | 'Bw'>, safaY: number): Box {
  return [geo.W / 2 - ANCHORS.hands[0] * geo.Bw, safaY - ANCHORS.safaV * geo.Hb, geo.Bw, geo.Hb]
}

function introFrame(who: 'groom' | 'bride', W: number, svh: number, nameBottom: number): IntroFrame {
  const a = ANCHORS[who]
  let k = (10.5 * svh) / (a.faceH * 1514)
  let faceY = 40 * svh
  const cutX = who === 'groom' ? 0.337 * W : 0.663 * W
  for (let it = 0; it < 12; it++) {
    const bw = 760 * k
    const bh = 1514 * k
    const top = faceY - a.face[1] * bh
    const headTop = top + 0.024 * bh
    if (headTop < nameBottom + 16 && faceY < 44 * svh) {
      faceY = Math.min(44 * svh, faceY + (nameBottom + 16 - headTop))
      continue
    }
    const left = cutX - a.cutU * bw
    const farX = left + a.farU * bw
    if ((who === 'groom' && farX > W - 16) || (who === 'bride' && farX < 16)) {
      k *= 0.97
      continue
    }
    return { box: [left, top, bw, bh], face: [left + a.face[0] * bw, faceY], cutX, farX, k }
  }
  const bw = 760 * k
  const bh = 1514 * k
  const left = cutX - a.cutU * bw
  const top = faceY - a.face[1] * bh
  return { box: [left, top, bw, bh], face: [left + a.face[0] * bw, faceY], cutX, farX: left + a.farU * bw, k }
}

const frameEl = (id: string) => document.querySelector<HTMLElement>(`[data-frame="${id}"]`)
const bottomOf = (el: HTMLElement | null, fallback: number) => {
  if (!el) return fallback
  const top = parseFloat(el.style.top || getComputedStyle(el).top) || 0
  return top + el.offsetHeight
}

/** Measures the frames and solves every placement. Frames anchored to the mist get their `top` written here. */
export function solve(): Geo {
  const vp = viewport()
  const { W, H, LH, safeT, safeB } = vp
  const svh = H / 100
  const Hb = 68 * svh
  const Bw = (Hb * 1220) / 1514

  const namesEl = document.querySelector<HTMLElement>('[data-frame="names"] h1')
  const namesBottom = namesEl ? namesEl.getBoundingClientRect().bottom || 13.25 * svh + 58 : 13.25 * svh + 58

  const titleBottom = {
    pithi: bottomOf(frameEl('pithiTitle'), 182),
    sangeet: bottomOf(frameEl('sangeetTitle'), 182),
    satak: bottomOf(frameEl('satakTitle'), 182),
    lagna: bottomOf(frameEl('lagnaTitle'), 182),
    closing: bottomOf(frameEl('closeTitle'), 160),
    hosts: bottomOf(frameEl('hosts')?.querySelector<HTMLElement>('h2') ?? null, 120),
  }

  // the facts sit on the mist: line + 24 px; DETAILS solve the mist from their height, clamped to 40-56svh
  const usable = H - safeB - 24
  const detailsMist = (id: string) => {
    const el = frameEl(id)
    const h = el ? el.offsetHeight : 320
    return Math.max(40 * svh, Math.min(56 * svh, usable - h - 24))
  }
  // the arrival's date mark sits on the mist: its line is solved from the tallest mark (58-74svh)
  let arriveH = 0
  document.querySelectorAll<HTMLElement>('[data-mist="arrive"]').forEach((el) => {
    arriveH = Math.max(arriveH, el.offsetHeight)
  })
  const arrive = arriveH ? Math.max(58 * svh, Math.min(74 * svh, usable - arriveH - 24)) : 74 * svh
  const mist: Record<string, number> = {
    cover: 76 * svh,
    arrive,
    mangal: 16 * svh,
    intro: 60 * svh,
    families: 48 * svh,
    gallery: 14 * svh,
    galleryDeck: 14 * svh + 46,
    shubh: 16 * svh,
    hosts: 46 * svh,
    pithiDetails: detailsMist('pithiDetails'),
    sangeetDetails: detailsMist('sangeetDetails'),
    satakDetails: detailsMist('satakDetails'),
    lagnaDetails: detailsMist('lagnaDetails'),
  }
  // the lamps and the kids' line sit lower than their neighbours (QA: both left the bottom third of the screen empty
  // under a bust crop); the couple then shows down to the joined hands and the diya glow. Never above the details'
  // own line, and always leaving 40 px under the block.
  const lowMist = (id: string) => {
    const el = frameEl(id)
    const h = el ? el.offsetHeight : 160
    return Math.max(mist.lagnaDetails, Math.min(62 * svh, usable - h - 24 - 40))
  }
  mist.lamps = lowMist('lamps')
  // the families' line is solved from the taller block, so each family sits at thumb height under its person
  {
    const h = Math.max(frameEl('groomFamily')?.offsetHeight ?? 0, frameEl('brideFamily')?.offsetHeight ?? 0) || 200
    mist.families = Math.max(44 * svh, Math.min(60 * svh, usable - h - 24))
  }
  mist.kids = Math.max(mist.hosts, lowMist('kids'))

  // intro names sit in the sky (y 68-176 at 815); their bottom bounds the head top
  const gName = frameEl('groomName')
  const nameBottom = gName ? bottomOf(gName, 176) : 176
  const groom = introFrame('groom', W, svh, nameBottom)
  const bride = introFrame('bride', W, svh, nameBottom)
  const core = Math.max(120 * (W / 426), (groom.cutX + 2) / 2 + 8, (W - bride.cutX + 2) / 2 + 8)
  const curtain = { core, cG: groom.cutX + 2 - core, cB: bride.cutX - 2 + core }

  // write the tops of the mist-anchored frames
  document.querySelectorAll<HTMLElement>('[data-mist]').forEach((el) => {
    const key = el.dataset.mist!
    const m = mist[key]
    if (m != null) el.style.top = `${Math.round(m + 24)}px`
  })

  return {
    W,
    H,
    LH,
    svh,
    safeT,
    safeB,
    Hb,
    Bw,
    namesBottom,
    titleBottom,
    mist,
    groom,
    bride,
    curtain,
    firstLightY: mist.mangal + 24 + 22,
  }
}
