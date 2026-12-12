// Layer 2: the couple. A solid-mask window (cover and set, never a fade) around a pose wrapper in canvas units
// (1220x1514): one base <img> per look, then the prism layer whose faces show slices of the old and new looks, and
// the hard-wipe image used at tier 2. Any transparent full-body couple on the shared canvas drops in (anchors.ts).
import { memo } from 'react'
import { COUPLE_SIZE } from '../../_shared/kit'
import { ANCHORS, headBoxes, prismGrid } from '../data/anchors'
import { coupleAlt, type Lang } from '../data/copy'
import { LOOKS, lookUrl } from '../engine/engine'
import { useEngine } from '../ui/parts'

const HEADS = headBoxes()

const SHOW_ANCHORS = (() => {
  try {
    return new URLSearchParams(location.search).get('anchors') === '1'
  } catch {
    return false
  }
})()

export const Couple = memo(function Couple({ lang }: { lang: Lang }) {
  const e = useEngine()
  const a = ANCHORS
  const g = prismGrid(a)
  return (
    <div className="cwin" ref={e?.ref('cwin')}>
      <div className="ccounter" ref={e?.ref('ccounter')}>
        {/* The entrance wrapper: the couple settles into place once after the reveal (Cover.tsx). */}
        <div className="centry">
        <div className="pose" ref={e?.ref('pose')}>
          {LOOKS.map((l) => (
            <img
              key={l}
              ref={e?.ref('img:' + l) as ((el: HTMLImageElement | null) => void) | undefined}
              src={l === 'lagna' ? lookUrl('lagna') : undefined}
              alt={coupleAlt(l, lang)}
              width={COUPLE_SIZE.w}
              height={COUPLE_SIZE.h}
              decoding="async"
              style={{ visibility: l === 'lagna' ? 'visible' : 'hidden' }}
            />
          ))}
          <img className="wipe" ref={e?.ref('wipe') as ((el: HTMLImageElement | null) => void) | undefined} alt="" aria-hidden="true" style={{ display: 'none' }} />
          <div className="prisms" ref={e?.ref('prisms')} aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <div key={i} className="face" ref={e?.ref('face:' + i)} />
            ))}
          </div>
          {/* The face lock: each head stays whole through a turn (old look, then the new one at the line). */}
          {(['bride', 'groom'] as const).map((who) => {
            const h = HEADS[who]
            return (
              <div
                key={who}
                className="lock"
                ref={e?.ref('lock:' + who)}
                aria-hidden="true"
                style={{ left: h.x0, top: h.y0, width: h.x1 - h.x0, height: h.y1 - h.y0, backgroundPosition: `${-h.x0}px ${-h.y0}px`, display: 'none' }}
              />
            )
          })}
          {SHOW_ANCHORS ? (
            <div className="anchors" aria-hidden="true">
              <i style={{ left: a.box.x0, top: a.box.y0, width: a.box.x1 - a.box.x0, height: a.box.y1 - a.box.y0 }} />
              <i style={{ left: a.brideFace.x0, top: a.brideFace.y0, width: a.brideFace.x1 - a.brideFace.x0, height: a.brideFace.y1 - a.brideFace.y0 }} />
              <i style={{ left: a.groomFace.x0, top: a.groomFace.y0, width: a.groomFace.x1 - a.groomFace.x0, height: a.groomFace.y1 - a.groomFace.y0 }} />
              <i style={{ left: a.hands.x - 12, top: a.hands.y - 12, width: 24, height: 24, borderRadius: '50%', borderColor: '#ff2bd6' }} />
              {Array.from({ length: 8 }, (_, i) => (
                <i key={i} style={{ left: g.x0 + i * g.w, top: 0, width: 0, height: 1514, borderWidth: '0 0 0 2px', borderColor: '#00c2ff88' }} />
              ))}
            </div>
          ) : null}
        </div>
        </div>
      </div>
    </div>
  )
})
