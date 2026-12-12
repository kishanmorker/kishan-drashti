// The welcome / cover lockup, solved from the couple's own anchors (calib.ts): each name stands above its own
// person, the bride's head tucks 10-20% into the bottom of her name, and her name stops short of the safa.
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'
import { ASPECT, CAL } from '../calib'
import { fitSize, fontEpoch } from '../type/fit'

export interface CoverGeo {
  vw: number
  svh: number
  box: { x: number; y: number; w: number; h: number }
  size: number
  /** top of the line boxes (px) */
  groomTop: number
  brideTop: number
  /** horizontal limits of the column (px) */
  colL: number
  colR: number
  dateTop: number
  feet: number
}

/** Baseline position inside a 1.04 line box, as a share of the font size (measured once). */
let baseRatio = 0
let baseEpoch = 0
function baseline(): number {
  if (baseRatio && baseEpoch === fontEpoch()) return baseRatio
  baseEpoch = fontEpoch()
  const d = document.createElement('div')
  d.style.cssText = 'position:absolute;left:-9999px;top:0;font-size:100px;line-height:1.04;font-family:"Anek Gujarati",system-ui;font-variation-settings:"wght" 780,"wdth" 118;white-space:nowrap;visibility:hidden'
  d.textContent = 'આરવ'
  const s = document.createElement('span')
  s.style.cssText = 'display:inline-block;width:1px;height:0;vertical-align:baseline'
  d.appendChild(s)
  document.body.appendChild(d)
  const r = s.offsetTop / 100
  d.remove()
  if (r > 0.3 && r < 1.2) baseRatio = r
  return r > 0.3 && r < 1.2 ? r : 0.8
}

export function coverGeo(vw: number, svh: number, lang: LangCode, fontsIn: number): CoverGeo {
  const h = 50 * svh
  const w = h * ASPECT
  const y = (82 - 0.983 * 50) * svh
  const x = vw / 2 - CAL.hands[0] * w
  const col = Math.min(vw, 480)
  const m = col <= 380 ? 20 : 24
  const colL = (vw - col) / 2 + m
  const colR = (vw + col) / 2 - m
  const safaL = x + CAL.safa[0] * w
  const brideHeadTop = y + CAL.brideTop * h
  const groomName = COPY[lang].groom
  const brideName = COPY[lang].bride
  let size = 80
  if (fontsIn) {
    const a = fitSize(groomName, 0.6 * (colR - colL), 48, 150)
    const b = fitSize(brideName, safaL - 14 - colL, 48, 150)
    size = Math.min(a, b)
  }
  // Head covers ~15% of the glyph body (body ~0.55em): baseline sits 0.08em below the head's top.
  const base = baseline()
  const brideTop = brideHeadTop + 0.085 * size - base * size
  const groomTop = brideTop - 1.04 * size
  const feet = y + CAL.feet * h
  return { vw, svh, box: { x, y, w, h }, size, groomTop, brideTop, colL, colR, dateTop: feet + 12, feet }
}

/** Top of the welcome's and the cover's side dab (a 150 px box whose visible presses centre 75 px down): level with
 *  the couple's shins (v 0.8), where the figures are narrowest, so it frames them without crowding the groom. */
export const dabSideTop = (g: CoverGeo) => Math.round(g.box.y + 0.8 * g.box.h - 75)
