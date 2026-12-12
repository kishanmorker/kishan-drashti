// Map and calendar chips for one event, inside its own section (the plain document). The story uses one shared
// chips row instead, which flips colour and target as the print front passes it.
import { addToCalendar, openMap } from '../chapters/Recap'
import { haptic } from '../audio'
import type { EvId } from '../copy'
import type { Env } from '../env'

export function ChipPair({ env, ev }: { env: Env; ev: EvId }) {
  const { ui, t } = env
  const e = t.events.find((x) => x.id === ev)!
  return (
    <div className="chips-row" style={{ position: 'absolute' }}>
      <button type="button" className="chip" style={{ visibility: 'visible' }} aria-label={ui.mapLabel(e.title)} onClick={() => { haptic(8); openMap(env, ev) }}>
        {ui.openMap}
      </button>
      <button type="button" className="chip" style={{ visibility: 'visible' }} aria-label={ui.calLabel(e.title)} onClick={() => { haptic(8); addToCalendar(env, ev) }}>
        {ui.calendar}
      </button>
    </div>
  )
}
