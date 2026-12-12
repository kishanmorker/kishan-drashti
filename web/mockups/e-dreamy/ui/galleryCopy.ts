// New strings for the gallery deck and its full-screen viewer (gu / en / hi). Each language is complete on its own:
// no English in the Gujarati or Hindi labels, including the accessible names. Digits go through formatDigits.
import type { LangCode } from '@/components/LanguageSelect'

export interface GalleryCopy {
  /** the viewer dialog's accessible name */
  viewerLabel: string
  /** the viewer's close button */
  close: string
  /** said after a photo's name on the top card: what a tap does */
  openHint: string
}

export const GC: Record<LangCode, GalleryCopy> = {
  gu: {
    viewerLabel: 'તસવીરો પૂરા પડદે',
    close: 'બંધ કરો',
    openHint: 'પૂરા પડદે ખૂલે છે',
  },
  en: {
    viewerLabel: 'Photos, full screen',
    close: 'Close',
    openHint: 'Opens full screen',
  },
  hi: {
    viewerLabel: 'तस्वीरें, पूरी स्क्रीन पर',
    close: 'बंद करें',
    openHint: 'पूरी स्क्रीन पर खुलती है',
  },
}
