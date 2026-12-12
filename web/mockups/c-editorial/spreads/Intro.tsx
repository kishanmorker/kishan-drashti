// 3-4 The groom's and the bride's introductions as two magazine covers (stage 2, replacing the iris portraits, which
// read as profile avatars). Each cover is a sheet of paper that slides over the page like a page being turned, with a
// kanku line on its edge:
//   - a kicker row: the role and the wedding dates, like a magazine's issue line;
//   - the masthead: the first name, fitted huge across the measure, breathing in from hairline as the page lands;
//   - the cover star: the solo cutout, large, standing in a gali-ink picture frame whose top it breaks, so the head
//     overlaps the foot of the masthead (the classic pop-out). The frame's inner edge sits on the solo's split edge,
//     so the cut never shows (data/anchors.ts cuts; the frame top is never below the first cut);
//   - the cover lines: the profession as the main line, the hobbies as cover lines, the logline as the cover quote;
//   - turning on: a fact box of character notes (the traits) replaces the cover lines (a short kanku line).
// Both frames stand on the right, inset to the margin; each solo's split edge is on one of the frame's edges.
import type { CSSProperties } from 'react'
import { INTRO } from '../../_shared/intro'
import { ANCHORS, SOLO_SIZE } from '../data/anchors'
import { dateRange, soloAlt, UI, type Lang } from '../data/copy'
import type { Fit } from '../engine/fit'
import type { Layout } from '../engine/poses'
import { Block, FitLines, fitStyle, useEngine } from '../ui/parts'

/** The 'meet' page: મળો વર-કન્યાને set huge in the band beside the couple, before the two covers. */
export function TitleCard({ lang, fit }: { lang: Lang; fit?: Fit }) {
  return (
    <>
      <div className="zone band meet">
        <Block id="intro.title" as="h2" className="xl" title id2="h-intro" tabIndex={-1} style={fitStyle(fit, 64)}>
          <FitLines fit={fit} text={INTRO[lang].heading} />
        </Block>
      </div>
      {/* The human line, at eye level beside the couple like a ceremony's column (proposed copy). */}
      <div className="zone col meet-col">
        <Block id="intro.dek" as="p" className="b21">
          {UI.meetDek[lang]}
        </Block>
      </div>
    </>
  )
}

export interface CoverGeom {
  /** Kicker top, masthead top (frame px). */
  kick: number
  mast: number
  /** Solo image placement (frame px) and scale. */
  x0: number
  y0: number
  s: number
  /** The ink picture frame (frame px; it bleeds off the outer edge and the bottom). */
  fx0: number
  fx1: number
  ftop: number
  /** The cover-line column. */
  cx: number
  cw: number
  ctop: number
  cbot: number
}

/** The cut x that faces the frame's inner edge, over the cuts that reach the screen. */
function innerCut(who: 'groom' | 'bride', y0: number, s: number, Hs: number) {
  const p = ANCHORS.solo[who]
  const vis = p.cuts.filter((c) => y0 + c.y * s < Hs)
  const cuts = vis.length ? vis : p.cuts.slice(0, 1)
  if (who === 'groom') return cuts.length ? Math.max(...cuts.map((c) => c.x)) + 12 : p.ax[0]
  return cuts.length ? Math.min(...cuts.map((c) => c.x)) - 12 : p.ax[1]
}

/** True when the end of the name has a descender or a below-base mark: then the head stops under the letters
 *  instead of overlapping their foot (a hidden tail could change the name, e.g. Priya reading Priva). */
function hasTail(name: string, lang: Lang) {
  if (lang === 'en') return /[gjpqy]/.test(name)
  const gs = [...new Intl.Segmenter(lang, { granularity: 'grapheme' }).segment(name)].map((x) => x.segment)
  // Only the last cluster: the head stands over the end of the name (પ્રિયા's ્ર is at its start, far from the head).
  return /[\u0AC1-\u0AC4\u0941-\u0944]|\u0ACD\u0AB0|\u094D\u0930/.test(gs.slice(-1).join(''))
}

/** Cover geometry for one person, from the layout, the masthead's fitted size and the per-style solo anchors. Both
 *  covers share one face size, chosen so the groom (the wider figure) fills about 88% of the frame. */
export function coverGeom(who: 'groom' | 'bride', L: Layout, F: number, Hs: number, name: string, lang: Lang): CoverGeom {
  const p = ANCHORS.solo[who]
  const W = L.W
  const H = L.H
  const m = L.m
  const kick = L.narrow ? 62 : 66
  const mast = kick + 18
  const cw = Math.round((L.narrow ? 0.37 : 0.355) * W)
  const gap = 14
  const fx0 = m + cw + gap
  const fx1 = W - m
  const fw = fx1 - fx0
  const g = ANCHORS.solo.groom
  const gFace = g.face.y1 - g.face.y0
  const gVis = g.ax[1] - ((g.cuts[0]?.x ?? g.ax[0]) + 12)
  const fh = Math.min(104, 0.112 * H, ((0.88 * fw) / gVis) * gFace)
  const face = p.face
  const s = fh / (face.y1 - face.y0)
  // The head breaks the frame and overlaps the foot of the masthead's letters (unless the name ends in a tail).
  const headTop = mast + F * (hasTail(name, lang) ? (lang === 'en' ? 1.16 : 1.14) : 0.8)
  const y0 = headTop - p.top * s
  const cut = p.cuts[0]
  // The frame's top runs under the chin and above the first cut, so the cut is always inside the frame.
  const fhSolo = face.y1 - face.y0
  const ftopSolo = Math.min(cut ? cut.y - 2 : Infinity, face.y1 + (who === 'groom' ? 0.3 : 0.12) * fhSolo)
  const ftop = y0 + ftopSolo * s
  // The frame's inner edge sits on the split edge: the groom's cut is on his left, the bride's on her right.
  const x0 = who === 'groom' ? fx0 - innerCut(who, y0, s, Hs) * s : fx1 - innerCut(who, y0, s, Hs) * s
  const ctop = Math.round(mast + F * 1.38 + 4)
  return { kick, mast, x0, y0, s, fx0, fx1, ftop, cx: m, cw, ctop, cbot: H - (L.narrow ? 14 : 18) }
}

export function CoverSheet({ who, lang, fit, L, linear = false }: { who: 'groom' | 'bride'; lang: Lang; fit?: Fit; L: Layout; linear?: boolean }) {
  const e = useEngine()
  const I = INTRO[lang]
  const p = I[who]
  const F = fit?.size ?? 150
  const Hs = linear ? L.H : Math.max(L.H, typeof window !== 'undefined' ? window.innerHeight : L.H)
  const g = coverGeom(who, L, F, Hs + 40, p.name, lang)
  const ref = (k: string) => (linear || !e ? undefined : e.ref(k))
  // The cutout is clipped to the frame below the frame's top and free above it (the head pops out).
  const fx0 = g.fx0 - g.x0
  const fx1 = g.fx1 - g.x0
  const ft = g.ftop - g.y0
  const sw = SOLO_SIZE.w * g.s
  const sh = SOLO_SIZE.h * g.s
  const clip = `polygon(-100px -100px, ${sw + 100}px -100px, ${sw + 100}px ${ft}px, ${fx1}px ${ft}px, ${fx1}px ${sh + 400}px, ${fx0}px ${sh + 400}px, ${fx0}px ${ft}px, -100px ${ft}px)`
  const style: CSSProperties = { ['--mag-paper' as string]: who === 'groom' ? 'var(--color-porcelain)' : 'var(--color-moon)' }
  return (
    <section className={`mag ${linear ? 'mag-lin' : ''}`} data-mag={who} ref={ref('sheet:' + who)} aria-labelledby={`h-${who}`} style={style}>
      <div className="mag-in">
        <p className="mag-kick s15" style={{ top: g.kick }}>
          <span className="w6">{who === 'groom' ? I.labels.groom : I.labels.bride}</span>
          <span className="slate">{dateRange(lang)}</span>
        </p>
        <h3
          className="xl mag-name"
          id={`h-${who}`}
          ref={ref('t:' + who + '.name')}
          style={{ ...fitStyle(fit, 140), top: g.mast }}
          aria-label={`${p.prefix} ${p.name}`}
        >
          <span className="ln" aria-hidden="true">
            <span className="pre">{p.prefix}</span>
            {p.name}
          </span>
        </h3>
        <div className="mag-frame" aria-hidden="true" style={{ left: g.fx0, width: g.fx1 - g.fx0, top: g.ftop }} />
        <div className="mag-fig" style={{ left: g.x0, top: g.y0, width: sw, height: sh, clipPath: clip }}>
          <img src={p.image} alt={soloAlt(who, lang)} width={SOLO_SIZE.w} height={SOLO_SIZE.h} decoding="async" style={{ width: sw, height: sh }} />
        </div>
        <div className="mag-col" data-col={who} style={{ left: g.cx, width: g.cw, top: g.ctop, height: Math.max(120, g.cbot - g.ctop) }}>
          <Block id={`${who}.prof`} as="p" className="mag-prof">
            {p.profession}
          </Block>
          <Block id={`${who}.hob`} className="mag-hob">
            <p className="s15 slate lbl">{I.labels.hobbies}</p>
            <ul className="b17 w6" aria-label={I.labels.hobbies}>
              {p.hobbies.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </Block>
          <Block id={`${who}.quote`} as="p" className="mag-quote">
            <span className="q" aria-hidden="true">
              “
            </span>
            {p.logline}
          </Block>
          <Block id={`${who}.traits`} className="mag-traits">
            <p className="s15 slate lbl">{I.labels.traits}</p>
            <ul aria-label={I.labels.traits}>
              {p.traits.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </Block>
        </div>
      </div>
    </section>
  )
}

/** The fact box on its own (the linear magazine sets it under its cover). */
export function Traits({ who, lang }: { who: 'groom' | 'bride'; lang: Lang }) {
  const I = INTRO[lang]
  return (
    <div className="mag-traits" style={{ ['--mag-box' as string]: who === 'groom' ? 'var(--color-shade)' : 'var(--color-porcelain)' }}>
      <p className="s15 slate lbl">{I.labels.traits}</p>
      <ul aria-label={I.labels.traits}>
        {I[who].traits.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  )
}

/** Narrow or short screens: when a cover's lines overflow their column, the cover sets them a step smaller
 *  (hobbies and quote at 15 px, tighter gaps). Run in the layout pass, before the blocks are measured. */
export function tightenCovers(root: HTMLElement) {
  for (const mag of root.querySelectorAll<HTMLElement>('.mag')) {
    mag.dataset.tight = '0'
    const col = mag.querySelector<HTMLElement>('.mag-col')
    if (!col) continue
    const a = [...col.children].filter((c) => !c.classList.contains('mag-traits')) as HTMLElement[]
    const need = a.reduce((h, c) => h + c.offsetHeight, 0) + 18 * (a.length - 1)
    const traits = col.querySelector<HTMLElement>('.mag-traits')
    if (need > col.clientHeight || (traits && traits.offsetHeight > col.clientHeight)) mag.dataset.tight = '1'
  }
}
