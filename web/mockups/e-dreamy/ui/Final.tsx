// The final block (W10), in normal flow after the pinned track: the closing blessing and invitation, the four
// ceremonies as recap rows (each opens the sheet), the RSVP in kumkum glass, share, back to top, the welcome again,
// and the credit. The stage's mist rises with it (its line follows this block's top, never above 14svh).
import { memo } from 'react'
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, WHATSAPP_NUMBER } from '@/data/invitationData'
import { NEW } from '../copy'
import type { CeremonyId } from '../story/beats'
import { haptic } from '../lib/sound'
import { dateParts } from './content'
import { burst } from './delight'

const KEYS: Record<CeremonyId, [string, string, string]> = {
  pithi: ['#F6CF6A', '#F5A04A', '#FFE7A3'],
  sangeet: ['#E59AC0', '#6FA8C9', '#B9C8FF'],
  satak: ['#F5B567', '#8FC2A6', '#FFD08A'],
  lagna: ['#C80E36', '#F7C77E', '#F28CA6'],
}

/** Memoised with stable callbacks from App: it never re-renders while the guest scrolls. */
export const Final = memo(function Final({
  lang,
  onOpen,
  onTop,
  onReplay,
  onShare,
}: {
  lang: LangCode
  onOpen: (id: CeremonyId, opener: HTMLElement) => void
  onTop: () => void
  onReplay: () => void
  onShare: (from?: HTMLElement) => void
}) {
  const c = COPY[lang]
  const n = NEW[lang]
  const rsvp = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(c.whatsappGreeting)}`
  return (
    <footer className="final" data-final="" aria-labelledby="h-final">
      <div className="col fin-bless">
        <p className="fin-bless-line">{c.closingBlessing}</p>
        <p className="t-body ink-2" style={{ marginTop: 12 }}>
          {c.closingInvitation}
        </p>
      </div>
      {/* the recap as the wedding's programme: each ceremony under its own date numeral and bandhani key (stage 2:
          the rows were a centred document stack) */}
      {/* stage 3: in the scroll models the programme and the reply are screen pages (data-fin-page: one page when
          they fit together, two otherwise; story/scenes.ts measures it); free scrolling keeps one flowing block */}
      <div className="fin-page" data-fin-page="all">
      <div className="col agenda" id="recap" data-fin-page="a">
        <h2 id="h-final" className="fin-title">
          {n.sheetHeading}
        </h2>
        <p className="t-small ink-2 fin-hint" style={{ textAlign: 'center', marginTop: 4 }}>
          {n.recapHint}
        </p>
        <ol className="agenda-list">
          {(['pithi', 'sangeet', 'satak', 'lagna'] as CeremonyId[]).map((id) => {
            const ev = c.events.find((e) => e.id === id)!
            const k = KEYS[id]
            const d = dateParts(lang, ev.startISO)
            return (
              <li key={id}>
                <button type="button" className="ag-row" onClick={(e) => onOpen(id, e.currentTarget)}>
                  <span className="ag-date" aria-hidden="true">
                    <span className="ag-day">{d.day}</span>
                    <span className="ag-key">
                      <i style={{ background: k[0] }} />
                      <i style={{ background: k[1] }} />
                      <i style={{ background: k[2] }} />
                    </span>
                  </span>
                  <span className="ag-text">
                    <span className="ag-title">{ev.title}</span>
                    <span className="ag-when">{n.recapWhen(d.weekday, ev.timeLabel)}</span>
                    <span className="sr-only">
                      {ev.dateLabel}. {n.recapRowAria(ev.title)}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="col fin-reply" data-fin-page="b">
        <div className="final-actions">
          <a
            className="glass kumkum-glass"
            data-qa="rsvp"
            href={rsvp}
            target="_blank"
            rel="noopener"
            onClick={(e) => {
              haptic()
              burst(e.currentTarget)
            }}
          >
            {n.rsvp}
            <span className="sr-only"> ({n.newTabHint})</span>
          </a>
          <button type="button" className="glass" data-qa="share" onClick={(e) => onShare(e.currentTarget)}>
            {n.shareInvite}
          </button>
        </div>
        <div className="final-links">
          <button type="button" className="textbtn" onClick={onTop}>
            {n.backToTop}
          </button>
          <button type="button" className="textbtn" onClick={onReplay}>
            {n.replay}
          </button>
        </div>
        <p className="t-small ink-2" style={{ textAlign: 'center', marginTop: 22 }}>
          {n.credit}
        </p>
      </div>
      </div>
    </footer>
  )
})
