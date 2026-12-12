// Layer 0: the paper (porcelain, moon porcelain, or the ink of the Lagna night), the incoming paper panels that ride
// on the kanku line(s), and the Lagna sky: a sparse bandhani dot field (four-dot clusters on a 34 px grid, every
// seventh brighter), procedural. The sky rides inside the ink panels as window and counter-window, so the dots stay
// still while the ink slides. (QA, remove one accessory: the three planet points went; at 2-3 px they read as specks
// of dust beside the bride's face and competed with the kumkum dot. The bandhani clusters are a little stronger, so
// the one kankotri motif of the night actually shows on a phone.)
import { memo } from 'react'
import type { Layout } from '../engine/poses'
import { useEngine } from '../ui/parts'

function tile(): string {
  const g = 34
  const n = 7
  let dots = ''
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const bright = c === (r * 3) % n
      const a = bright ? 0.22 : 0.1
      const cx = c * g + g / 2
      const cy = r * g + g / 2
      for (const [dx, dy] of [
        [0, -2.5],
        [2.5, 0],
        [0, 2.5],
        [-2.5, 0],
      ])
        dots += `<circle cx="${cx + dx}" cy="${cy + dy}" r="1" fill="rgb(242,244,243)" fill-opacity="${a}"/>`
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${g * n}" height="${g * n}">${dots}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
const TILE = tile()

/** The Lagna sky in stage coords: bandhani dots behind and above the couple. */
export const Sky = memo(function Sky({ L, dots }: { L: Layout; dots: boolean }) {
  const x0 = L.off + Math.max(L.col.x1 + 6, 0.45 * L.W)
  const y0 = L.band.y1 - 40
  const x1 = L.off + L.W + 30
  const y1 = 0.78 * L.H
  return (
    <div className="sky" aria-hidden="true">
      {dots ? (
        <div className="sky-dots" style={{ left: x0, top: y0, width: x1 - x0, height: y1 - y0, backgroundImage: TILE, backgroundPosition: `${-x0}px ${-y0}px` }} />
      ) : null}
    </div>
  )
})

export function Paper({ L, dots }: { L: Layout; dots: boolean }) {
  const e = useEngine()
  return (
    <>
      <div className="paper" data-paper="porcelain" ref={e?.ref('paper')} aria-hidden="true" />
      <div ref={e?.ref('sky')} style={{ visibility: 'hidden' }}>
        <Sky L={L} dots={dots} />
      </div>
      <div className="panel" data-paper="ink" ref={e?.ref('panelL')} aria-hidden="true" style={{ transform: `translateX(${-L.vw - 20}px)` }}>
        <div className="panel-in" ref={e?.ref('panelLi')} style={{ transform: `translateX(${L.vw + 20}px)` }}>
          <SkyIfInk L={L} dots={dots} />
        </div>
      </div>
      <div className="panel" data-paper="ink" ref={e?.ref('panelR')} aria-hidden="true" style={{ transform: `translateX(${L.vw + 20}px)` }}>
        <div className="panel-in" ref={e?.ref('panelRi')} style={{ transform: `translateX(${-L.vw - 20}px)` }}>
          <SkyIfInk L={L} dots={dots} />
        </div>
      </div>
      {/* The edge of the incoming sheet, on the paper (under the text and the couple, who stand in front of the page):
          a fine highlight on the sheet's own edge and its soft cast shadow on the page it slides over. */}
      <div className="edge" ref={e?.ref('edgeL')} aria-hidden="true" />
      <div className="edge r" ref={e?.ref('edgeR')} aria-hidden="true" />
    </>
  )
}

/** The panel's copy of the sky, shown only when the panel carries the ink (CSS on the panel's data-paper). */
function SkyIfInk({ L, dots }: { L: Layout; dots: boolean }) {
  return (
    <div className="panel-sky">
      <Sky L={L} dots={dots} />
    </div>
  )
}
