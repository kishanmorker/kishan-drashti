// Layers 4-5: the kumkum chandlo (the "you are here" dot that becomes each iris) and the kanku line(s) with the knot
// that glows where the two families' lines meet on the joined hands. All aria-hidden; transform and opacity only.
// Wow pass (12 Dec): a kanku line is the painted edge of a heavy card. `data-side` is the side of the sheet on top
// (its edge catches a fine highlight); `data-cast` (cover sheets only, which lie over everything) is the side its
// soft shadow falls on. Text and turn swaps cast their shadow on the paper instead (Paper.tsx, the `.edge` pair).
import { useEngine } from '../ui/parts'

export function Lines() {
  const e = useEngine()
  return (
    <div aria-hidden="true">
      <div className="kline" data-side="l" ref={e?.ref('lineL')} />
      <div className="kline" data-side="r" ref={e?.ref('lineR')} />
      <div className="kline short" data-side="l" ref={e?.ref('lineC')} />
      <div className="knot" ref={e?.ref('knot')} />
      <div className="dot" ref={e?.ref('dot')} />
    </div>
  )
}
