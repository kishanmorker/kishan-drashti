// The layout pass, run once per viewport and language after the fonts resolve: the fit rule (stand scale and the
// pills' place), the title fits under each zone's height cap, and the measured positions the engine needs.
import { COPY } from '@/data/invitationData'
import { INTRO } from '../../_shared/intro'
import { sentence, type Lang } from '../data/copy'
import type { Measured } from './engine'
import { fitAll, type Fit, type FitReq } from './fit'
import { familyTitle } from '../spreads/Families'

/** Latin needs no room above the line for matras or reph: a tighter pitch (1.04 line + 0.06 em). */
const LH_LATIN = 1.1
import { computeLayout, layoutVars, standFloor, type Layout, type Viewport } from './poses'

const DEVA = 'https://fonts.googleapis.com/css2?family=Anek+Devanagari:wdth,wght@75..125,100..800&family=Noto+Serif+Devanagari:wght@400..600&display=swap'

/** The Devanagari stylesheet, added on the first switch to हि; resolves once its @font-face rules exist. */
function devaSheet(): Promise<void> {
  let l = document.querySelector<HTMLLinkElement>('link[data-deva]')
  if (!l) {
    l = document.createElement('link')
    l.rel = 'stylesheet'
    l.href = DEVA
    l.dataset.deva = '1'
    document.head.appendChild(l)
  }
  const link = l
  if (link.sheet) return Promise.resolve()
  return new Promise<void>((r) => {
    link.addEventListener('load', () => r(), { once: true })
    link.addEventListener('error', () => r(), { once: true })
  })
}

/** Resolve the faces this language needs (Devanagari is fetched on the first switch to हि), at most 2.5 s.
 *  The stylesheet must be in before `fonts.load()` is asked: without its @font-face rules the call resolves at once
 *  with nothing loaded, and the titles would be fitted to a fallback face (QA: शुभ विवाह overflowed after a switch). */
export function ensureFonts(lang: Lang): Promise<void> {
  const sample = lang === 'gu' ? 'આરવ પ્રિયા' : lang === 'hi' ? 'आरव प्रिया' : 'Aarav Priya'
  const fam = lang === 'hi' ? ['Anek Devanagari', 'Noto Serif Devanagari'] : ['Anek Gujarati', 'Noto Serif Gujarati']
  const sheet = lang === 'hi' ? devaSheet() : Promise.resolve()
  const loads = () =>
    Promise.all([
      document.fonts.load(`760 100px "${fam[0]}"`, sample),
      document.fonts.load(`120 100px "${fam[0]}"`, sample),
      document.fonts.load(`400 21px "${fam[1]}"`, sample),
      document.fonts.load(`600 17px "${fam[0]}"`, sample),
    ])
  return Promise.race([sheet.then(loads).then(() => undefined), new Promise<void>((r) => setTimeout(r, 2500))]).catch(() => undefined)
}

/** True when the faces this language needs are already loaded (the welcome waited for them). For हि the
 *  stylesheet must be in too: `fonts.check()` is true for a family that has no @font-face rule yet. */
export function fontsReady(lang: Lang): boolean {
  try {
    if (lang === 'hi' && !document.querySelector<HTMLLinkElement>('link[data-deva]')?.sheet) return false
    const f = lang === 'hi' ? ['Anek Devanagari', 'Noto Serif Devanagari'] : ['Anek Gujarati', 'Noto Serif Gujarati']
    const t = lang === 'hi' ? 'आरव' : lang === 'gu' ? 'આરવ' : 'Aarav'
    return document.fonts.check(`760 100px "${f[0]}"`, t) && document.fonts.check(`400 21px "${f[1]}"`, t) && document.fonts.check(`600 17px "${f[0]}"`, t)
  } catch {
    return false
  }
}

function applyVars(st: HTMLElement, L: Layout) {
  const v = layoutVars(L)
  for (const k of Object.keys(v)) st.style.setProperty(k, v[k])
  st.dataset.pillsrow = L.pillsRow ? '1' : '0'
}

/** Spec 2.3: shrink the stand scale until every ceremony column fits (figure at least 0.46 H); if the column is
 *  narrower than a pill, the two pills move to a bottom row. */
export function fitRule(st: HTMLElement, vp: Viewport): Layout {
  const cols = [...st.querySelectorAll<HTMLElement>('[data-fitcol]')]
  const ok = () => cols.every((c) => c.scrollHeight <= c.clientHeight + 1 && c.scrollWidth <= c.clientWidth + 1)
  const base = computeLayout(vp)
  const floor = standFloor(base.W, base.H)
  for (const row of [false, true]) {
    for (let k = 1; k >= floor - 1e-6; k -= 0.04) {
      const L = computeLayout(vp, k, row)
      applyVars(st, L)
      if (ok()) return L
    }
  }
  const L = computeLayout(vp, floor, true)
  applyVars(st, L)
  return L
}

const H = (el: Element | null) => (el instanceof HTMLElement ? el.offsetHeight : 0)
const MT = (el: Element) => parseFloat(getComputedStyle(el).marginTop) || 0

/** Width of an honorific at 1 px of Anek 650 (canvas), for the cover mastheads. */
function prefixEm(text: string): number {
  const c = document.createElement('canvas').getContext('2d')
  if (!c) return 0.5 * [...text].length
  c.font = '650 100px "Anek Gujarati", "Anek Devanagari", sans-serif'
  return c.measureText(text).width / 100
}

/** Title fits for this layout and language (spec 2.2): ceremony titles under the band's cap, the intro names at 0.8 of
 *  the measure capped at 120 px, the closing word, and the cover names at one shared size. */
export function fitTitles(st: HTMLElement, L: Layout, lang: Lang): Map<string, Fit> {
  const c = COPY[lang]
  const reqs: FitReq[] = []
  const bandH = L.band.y1 - L.band.y0
  for (const ev of c.events) {
    const band = st.querySelector(`[data-band="${ev.id}"]`)
    let used = 0
    if (band) for (const ch of [...band.children]) if (ch.tagName !== 'H2') used += H(ch) + MT(ch)
    reqs.push({ key: `${ev.id}.title`, text: ev.title, M: L.M, Hc: Math.max(70, bandH - used - 6), lh: lang === 'en' ? LH_LATIN : undefined })
  }
  // The cover mastheads (the first names, with the honorific small before them) and the 'meet' title.
  // The honorific is set at 0.17 em with a 0.14 em gap, so the name gets the measure minus that (two passes: the
  // honorific's width depends on the name's size; QA: सौ. कां. pushed प्रिया past the margin at 360).
  for (const who of ['groom', 'bride'] as const) {
    const p = INTRO[lang][who]
    const base = { text: p.name, Hc: 0.27 * L.H, maxSize: 200, breakable: false, lh: lang === 'en' ? LH_LATIN : undefined }
    const f1 = fitAll([{ key: 'm', M: 0.84 * L.M, ...base }], lang, false).get('m')!
    const P = f1.size * (0.17 * prefixEm(p.prefix) + 0.14)
    reqs.push({ key: `${who}.name`, M: Math.min(0.92 * L.M, L.M - P - 6), ...base })
  }
  for (const side of ['A', 'B'] as const)
    reqs.push({ key: `fam${side}.title`, text: familyTitle(lang, side), M: L.M, Hc: Math.min(0.5 * bandH, 0.2 * L.H), maxSize: 130, lh: lang === 'en' ? LH_LATIN : undefined })
  reqs.push({ key: 'count.title', text: sentence(c.dateHeading, lang), M: L.M, Hc: Math.min(0.13 * L.H, 0.34 * bandH), maxSize: 110, lh: lang === 'en' ? LH_LATIN : undefined })
  reqs.push({ key: 'hostsA.title', text: sentence(c.familyHeading, lang), M: L.M, Hc: Math.min(0.13 * L.H, 0.34 * bandH), maxSize: 110, lh: lang === 'en' ? LH_LATIN : undefined })
  reqs.push({ key: 'intro.title', text: INTRO[lang].heading, M: L.M, Hc: Math.min(bandH, 0.36 * L.H), maxSize: 150, lh: lang === 'en' ? LH_LATIN : undefined })
  const cz = st.querySelector('[data-close-zone]')
  const bl = cz?.querySelector('[data-b="close.blessing"]')
  const closeH = (cz instanceof HTMLElement ? cz.clientHeight : bandH) - H(bl ?? null) - 18
  reqs.push({ key: 'close.title', text: sentence(c.closingHeading, lang), M: L.M, Hc: Math.max(80, closeH), maxSize: 170, lh: lang === 'en' ? LH_LATIN : undefined })
  const ready = fontsReady(lang)
  const out = fitAll(reqs, lang, ready)

  // The cover names share one size: line 1 the groom flush left, line 2 the conjunction then the bride flush right.
  const zone = st.querySelector('.cover-zone')
  const used = H(zone?.querySelector('[data-b="cover.blessing"]') ?? null) + H(zone?.querySelector('[data-b="cover.date"]') ?? null) + 14
  const Hc = (zone instanceof HTMLElement ? zone.clientHeight : 280) - used
  const sang = zone?.querySelector('.sang')
  const sangW = sang instanceof HTMLElement ? sang.getBoundingClientRect().width : 40
  let best: Fit | null = null
  for (const wd of [75, 87.5, 100, 112.5, 125]) {
    const f = fitAll(
      [
        { key: 'g', text: c.groom, M: L.M, Hc: Hc / 2, lh: 1.16, wdths: [wd], breakable: false, maxSize: 150 },
        { key: 'b', text: c.bride, M: L.M - sangW - 16, Hc: Hc / 2, lh: 1.16, wdths: [wd], breakable: false, maxSize: 150 },
      ],
      lang,
      ready,
    )
    const size = Math.min(f.get('g')!.size, f.get('b')!.size)
    if (!best || size > best.size + 0.75 || (Math.abs(size - best.size) <= 0.75 && wd > best.wdth)) best = { size, wdth: wd, lines: [] }
  }
  if (best) out.set('cover.names', best)
  return out
}

/** An element's offset inside `stop` (transforms ignored, so a block on a sheet is measured at home). */
function offsetIn(el: HTMLElement, stop: HTMLElement) {
  let x = 0
  let y = 0
  let n: HTMLElement | null = el
  while (n && n !== stop) {
    x += n.offsetLeft
    y += n.offsetTop
    n = n.offsetParent as HTMLElement | null
  }
  return { x, y }
}

/** Positions the engine needs: the dot's two homes, the bar's flip points, every masked block's x and width, and the
 *  cover sheets' cover-line columns (all in window px; the stage spans the window). */
export function measure(st: HTMLElement, L: Layout): Measured {
  const sr = st.getBoundingClientRect()
  const slot = st.querySelector('[data-dot-slot]')?.getBoundingClientRect()
  const mangalaDot = slot ? { x: slot.left - sr.left + slot.width / 2, y: slot.top - sr.top + slot.height / 2 } : { x: L.vw / 2, y: 120 }
  const cd = document.querySelector('.chip-dot')?.getBoundingClientRect()
  const barDot = cd ? { x: cd.left + cd.width / 2, y: cd.top + cd.height / 2 } : { x: 30, y: 30 }
  const flips = [...document.querySelectorAll<HTMLElement>('.bar [data-flip]')].map((el) => {
    const r = el.getBoundingClientRect()
    return r.left + r.width / 2
  })
  const blocks: Measured['blocks'] = {}
  for (const el of st.querySelectorAll<HTMLElement>('[data-b]')) {
    const o = offsetIn(el, st)
    blocks[el.dataset.b!] = { x: o.x, w: el.offsetWidth }
  }
  const cols = { groom: { x0: 0, x1: 0, y0: 0, y1: 0 }, bride: { x0: 0, x1: 0, y0: 0, y1: 0 } }
  for (const who of ['groom', 'bride'] as const) {
    const c = st.querySelector<HTMLElement>(`[data-col="${who}"]`)
    if (!c) continue
    const o = offsetIn(c, st)
    cols[who] = { x0: o.x, x1: o.x + c.offsetWidth, y0: o.y, y1: o.y + c.offsetHeight }
  }
  return { mangalaDot, barDot, flips, blocks, cols }
}
