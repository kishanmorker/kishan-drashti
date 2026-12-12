// The closing: haldi paper; the couple rises and changes into the closing outfit; પધારશોજી lands behind their heads;
// kanku dabs press into two corners; then the reading frame with the one primary action (RSVP on WhatsApp).
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, WHATSAPP_NUMBER } from '@/data/invitationData'
import { NEW } from '../copy'
import { clock, type Kf, type Layout } from '../clock'
import { CHAPTERS, IDX } from '../story'
import { C } from '../worlds'
import { Slot } from './Ceremony'
import { useReader, useTrack } from './hooks'
import { burst, tick, toast } from './feedback'
import { Rise } from './Rise'
import { Title, useTitleFit } from './Title'

export function Closing({ lang, vw, svh, fontsIn }: { lang: LangCode; vw: number; svh: number; fontsIn: number }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const ch = CHAPTERS[IDX.closing]
  const { fit, verify } = useTitleFit(c.closingHeading, lang, vw, svh, fontsIn, 150)
  const reader = useReader('closing')
  const press: Kf[] = [
    { at: 28, s: 0.6, o: 0 },
    { at: 30, s: 0.66, o: 1 },
    { at: 46, s: 1, o: 1, e: 'out' },
  ]
  // both dabs press into the bottom corners, flanking the couple's feet like kanku pagla: the title (one or two
  // lines in any language) and the reading text above always stay clear of them
  const dabBL = useTrack<HTMLDivElement>('closing', press, { hide: true })
  const dabBR = useTrack<HTMLDivElement>('closing', press, { hide: true })
  const slotRef = useTrack<HTMLDivElement>('closing', [
    { at: 28, o: 0 },
    { at: 46, o: 1, e: 'out' },
  ], { hide: true })
  // As the recap's paper rises, the closing scrolls away with it, one-to-one (the camera does the same for the
  // couple), so the paper's toran edge never slices a face or a line of text.
  const away = (L: Layout): Kf[] => {
    const l0 = clock.closingRise()
    return [
      { at: l0, y: 0 },
      { at: l0 + 120, y: -120 * L.svh },
    ]
  }
  const awayTitle = useTrack<HTMLDivElement>('closing', away)
  const awayRead = useTrack<HTMLDivElement>('closing', away)
  const awayEdge = useTrack<HTMLDivElement>('closing', away)
  const share = useShare(lang)
  const rsvp = rsvpUrl(lang)
  const top = fit.dockBottom + 16
  return (
    <section ref={(el) => clock.section('closing', el)} className="ch w-paper" style={{ height: `${ch.len}svh` }} aria-labelledby="h-closing" data-ch="closing">
      {ch.rests.map((r) => (
        <div key={r} className="snap" style={{ top: `${r}svh` }} aria-hidden="true" />
      ))}
      <p className="sr-only">{n.outfit(c.closingHeading)}</p>
      <div ref={awayTitle} className="layer z-title">
        <Title ch="closing" id="h-closing" text={c.closingHeading} lang={lang} fit={fit} color={C.kumkum} plate={C.kesar} timing={{ enter: [-26, 16], rise1: 4, dock: [72, 90], leave: null }} verify={verify} />
      </div>
      <div ref={awayRead} className="layer z-read" style={{ color: 'var(--kumkum)' }}>
        <div ref={reader} className="read center" style={{ top }}>
          <Rise ch="closing" at={80} out={120} dist={44} className="v-head closing-blessing">
            {c.closingBlessing}
          </Rise>
          <Rise ch="closing" at={84} out={118} dist={34} className="v-body closing-invite">
            {c.closingInvitation}
          </Rise>
        </div>
        {/* the final frame: the title, the couple, and one clear action with a quieter second one under it. A focused
            action brings the final frame on screen (QA, 12 Dec: Tab reached the RSVP at the screen's bottom edge and
            the share button below it, from the gallery), as a focused ceremony action does for its reading frame. */}
        <div
          className="closing-final"
          onFocus={() => {
            const y = clock.yOf('closing', 148)
            if (Math.abs(scrollY - y) > 4) window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
          }}
        >
          <Rise ch="closing" at={128} dist={64} pad={8} className="closing-actions">
            <a
              className="btn btn-primary btn-hero"
              href={rsvp}
              target="_blank"
              rel="noopener"
              onClick={(e) => {
                tick()
                burst(e.currentTarget)
              }}
            >
              {n.rsvp}
              <span className="sr-only"> ({n.newTab})</span>
            </a>
          </Rise>
          <Rise ch="closing" at={132} dist={48} pad={6} className="closing-share">
            <button type="button" className="btn btn-secondary btn-quiet" onClick={share}>
              {c.shareInvite}
            </button>
          </Rise>
        </div>
      </div>
      <div ref={awayEdge} className="layer z-edge" aria-hidden="true" style={{ ['--dab' as string]: '106 12 31' }}>
        <div ref={dabBL} className="fx" style={{ position: 'absolute', left: 0, top: 'calc(100svh - 160px)', width: 160, height: 160, transformOrigin: '0 100%' }}>
          <div className="dab dab-bl" />
        </div>
        <div ref={dabBR} className="fx" style={{ position: 'absolute', right: 0, top: 'calc(100svh - 160px)', width: 160, height: 160, transformOrigin: '100% 100%' }}>
          <div className="dab dab-br" />
        </div>
        <div ref={slotRef} className="fx" style={{ position: 'absolute', inset: 0 }}>
          <Slot id="slot.closing.edge" style={{ left: '2vw', top: 'calc(96svh - 34vw)', width: '28vw', height: '34vw' }} />
        </div>
      </div>
    </section>
  )
}

export const rsvpUrl = (lang: LangCode) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(COPY[lang].whatsappGreeting)}`

/** Share the card (the native sheet, else copy the link), with a visible confirmation either way. */
export function useShare(lang: LangCode) {
  const c = COPY[lang]
  const n = NEW[lang]
  return async () => {
    tick()
    const url = (() => {
      const u = new URL(location.href)
      u.searchParams.delete('to')
      u.searchParams.delete('open')
      return u.toString()
    })()
    try {
      if (navigator.share) {
        await navigator.share({ title: c.shareTitle, text: c.shareText, url })
        toast(n.shareDone)
        return
      }
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(url)
      toast(c.sharedToast)
    } catch {
      // the async clipboard can be refused (no permission, an old WebView): the legacy copy still works there
      toast(legacyCopy(url) ? c.sharedToast : n.shareFail)
    }
  }
}

/** The closing's two actions for the reduced-motion document (same names, same confirmations). */
export function ClosingActions({ lang }: { lang: LangCode }) {
  const c = COPY[lang]
  const n = NEW[lang]
  const share = useShare(lang)
  return (
    <div className="closing-static">
      <a className="btn btn-primary btn-hero" href={rsvpUrl(lang)} target="_blank" rel="noopener" onClick={tick}>
        {n.rsvp}
        <span className="sr-only"> ({n.newTab})</span>
      </a>
      <button type="button" className="btn btn-secondary btn-quiet" onClick={share}>
        {c.shareInvite}
      </button>
    </div>
  )
}

/** Copies through a hidden textarea (execCommand): the fallback where the async clipboard is refused. */
function legacyCopy(text: string): boolean {
  try {
    const t = document.createElement('textarea')
    t.value = text
    t.setAttribute('readonly', '')
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
    document.body.appendChild(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  } catch {
    return false
  }
}
