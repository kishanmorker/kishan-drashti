// New UI words for B · Cinematic (gu / en / hi), plus small render helpers for the owner's data.
// Everything else comes from COPY (web/src/data/invitationData.ts) and INTRO (mockups/_shared/intro.ts).
// These keys are proposed additions to invitationData.ts (see NOTES.md).
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, formatDigits, type EventItem } from '@/data/invitationData'

export interface UiCopy {
  sound: string
  language: string
  langNames: Record<LangCode, string>
  picker: string
  pickerAria: string
  shubh: string
  labh: string
  gallery: string
  galleryPrev: string
  galleryNext: string
  galleryPos: (n: number, total: number) => string
  galleryRole: string
  countdownAria: string
  countdownSummary: (d: number, h: number, m: number) => string
  programme: string
  rsvp: string
  share: string
  shared: string
  shareFail: string
  replay: string
  aiCredit: string
  /** What the stage shows, for screen readers (the canvases are aria-hidden). */
  coupleAlt: string
  open: string
  opening: string
  welcome: string
  // proposed sentence-case versions of data strings (en mostly)
  dateHeading: string
  openMap: string
  addToCalendar: string
  closingHeading: string
  eventsHeading: string
  familyHeading: string
  nimantrakTitle: string
  darshanTitle: string
  mosalTitle: string
  tahukoTitle: string
  units: { days: string; hours: string; mins: string; secs: string }
  eventTitles: Record<EventItem['id'], string>
  /** Toasts: what happened, in the action's own words. */
  calendarDone: string
  sharedDone: string
  /** Gallery: open the full-screen viewer (button name, followed by the photo's caption), close it, its dialog name. */
  galleryOpen: string
  viewerClose: string
  viewerName: string
  /** Per photo (gallery file name): one line shown as the caption and read as the alt text. */
  captions: Record<string, string>
  /** The final card. */
  finalLine: string
  /** The page title (browser tab, share previews) in the page's language. */
  docTitle: string
}

const gu = COPY.gu
const en = COPY.en
const hi = COPY.hi

export const UI: Record<LangCode, UiCopy> = {
  gu: {
    sound: 'અવાજ',
    language: 'ભાષા',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    picker: 'પ્રસંગો',
    pickerAria: 'પ્રસંગ પસંદ કરો',
    shubh: 'શુભ',
    labh: 'લાભ',
    gallery: 'ઝલક',
    galleryPrev: 'પાછલો ફોટો',
    galleryNext: 'આગલો ફોટો',
    galleryPos: (n, t) => `ફોટો ${n}, કુલ ${t}`,
    galleryRole: 'ફોટા',
    countdownAria: 'હસ્તમેળાપને બાકી સમય',
    countdownSummary: (d, h, m) => `હસ્તમેળાપને ${d} દિવસ, ${h} કલાક અને ${m} મિનિટ બાકી`,
    programme: 'કાર્યક્રમ',
    rsvp: 'WhatsApp પર જવાબ મોકલો',
    share: gu.shareInvite,
    shared: gu.sharedToast,
    shareFail: 'લિંક કોપી ન થઈ. ફરી પ્રયાસ કરો.',
    replay: 'ફરી શરૂઆતથી જુઓ',
    aiCredit: 'ચિત્રો Google AI વડે બનાવેલાં છે',
    coupleAlt: 'લગ્નના પોશાકમાં આરવ અને પ્રિયા, એકબીજાનો હાથ પકડીને ઊભાં છે',
    open: gu.actionIdle,
    opening: gu.actionPending,
    welcome: gu.actionSuccess,
    dateHeading: gu.dateHeading,
    openMap: gu.openMap,
    addToCalendar: gu.addToCalendar,
    closingHeading: gu.closingHeading,
    eventsHeading: gu.eventsEyebrow,
    familyHeading: gu.familyHeading,
    nimantrakTitle: gu.nimantrakTitle,
    darshanTitle: gu.darshanabhilashiTitle,
    mosalTitle: gu.mosalTitle,
    tahukoTitle: gu.tahukoTitle,
    units: gu.countdownUnits,
    eventTitles: { pithi: 'પીઠી', sangeet: 'સગાઈ અને સંગીત સંધ્યા', satak: 'સાતક', lagna: 'શુભ લગ્ન' },
    calendarDone: 'કેલેન્ડર ફાઇલ ડાઉનલોડ થઈ. તેને ખોલીને ઉમેરો.',
    sharedDone: 'કંકોત્રી શેર થઈ. આભાર!',
    galleryOpen: 'ફોટો મોટો જુઓ',
    viewerClose: 'બંધ કરો',
    viewerName: 'ઝલક, આખી સ્ક્રીન પર',
    captions: {
      'g01.webp': 'લગ્નના પોશાકમાં આરવ અને પ્રિયા',
      'g02.webp': 'હાથમાં હાથ, આરવ અને પ્રિયા',
      'g03.webp': 'પ્રિયા અને આરવનું સ્મિત',
      'g04.webp': 'જોડાયેલા હાથ અને ચૂડીઓ',
      'g05.webp': 'આરવ અને પ્રિયા, વોટરકલર ચિત્ર',
      'g06.webp': 'પ્રિયાની ચૂંદડી અને ઘરેણાં',
      'g07.webp': 'આરવ અને પ્રિયા, સાથે ઊભાં',
      'g08.webp': 'સાફામાં હસતો આરવ',
    },
    finalLine: 'આપની રાહ જોઈશું',
    docTitle: 'આરવ અને પ્રિયાની લગ્ન કંકોત્રી',
  },
  en: {
    sound: 'Sound',
    language: 'Language',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    picker: 'Ceremonies',
    pickerAria: 'Choose a ceremony',
    shubh: 'Shubh',
    labh: 'Labh',
    gallery: 'Glimpses',
    galleryPrev: 'Previous photo',
    galleryNext: 'Next photo',
    galleryPos: (n, t) => `Photo ${n} of ${t}`,
    galleryRole: 'photos',
    countdownAria: 'Time left until the hastmelap',
    countdownSummary: (d, h, m) => `${d} days, ${h} hours and ${m} minutes until the hastmelap`,
    programme: 'Programme',
    rsvp: 'Reply on WhatsApp',
    share: 'Share the invitation',
    shared: 'Link copied!',
    shareFail: "Couldn't copy the link. Try again.",
    replay: 'Watch from the start',
    aiCredit: 'Illustrations made with Google AI',
    coupleAlt: 'Aarav and Priya in their wedding clothes, standing hand in hand',
    open: 'Open the invitation',
    opening: en.actionPending,
    welcome: en.actionSuccess,
    dateHeading: 'Save the date',
    openMap: 'View venue',
    addToCalendar: 'Add to calendar',
    closingHeading: 'Please join us',
    eventsHeading: 'Wedding celebrations',
    familyHeading: 'Host families',
    nimantrakTitle: 'Invited by (Nimantrak)',
    darshanTitle: 'Awaiting your presence',
    mosalTitle: 'Maternal family (Mosal)',
    tahukoTitle: 'Kids’ sweet note',
    units: { days: 'Days', hours: 'Hours', mins: 'Minutes', secs: 'Seconds' },
    eventTitles: { pithi: 'Pithi ceremony', sangeet: 'Engagement & Sangeet', satak: 'Satak & Grahshanti', lagna: 'Shubh Lagna' },
    calendarDone: 'Calendar file downloaded. Open it to add the event.',
    sharedDone: 'Invitation shared. Thank you!',
    galleryOpen: 'View photo full screen',
    viewerClose: 'Close',
    viewerName: 'Glimpses, full screen',
    captions: {
      'g01.webp': 'Aarav and Priya in their wedding clothes',
      'g02.webp': 'Hand in hand, Aarav and Priya',
      'g03.webp': 'Priya and Aarav, smiling',
      'g04.webp': 'Their joined hands and bangles',
      'g05.webp': 'Aarav and Priya, a watercolour portrait',
      'g06.webp': 'Priya’s veil and jewellery',
      'g07.webp': 'Aarav and Priya, standing together',
      'g08.webp': 'Aarav in his safa, smiling',
    },
    finalLine: 'We look forward to seeing you',
    docTitle: 'Aarav and Priya’s wedding invitation',
  },
  hi: {
    sound: 'आवाज़',
    language: 'भाषा',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    picker: 'समारोह',
    pickerAria: 'समारोह चुनें',
    shubh: 'शुभ',
    labh: 'लाभ',
    gallery: 'झलकियाँ',
    galleryPrev: 'पिछली फ़ोटो',
    galleryNext: 'अगली फ़ोटो',
    galleryPos: (n, t) => `फ़ोटो ${n}, कुल ${t}`,
    galleryRole: 'फ़ोटो',
    countdownAria: 'हस्तमेलाप में बचा समय',
    countdownSummary: (d, h, m) => `हस्तमेलाप में ${d} दिन, ${h} घंटे और ${m} मिनट बाकी`,
    programme: 'कार्यक्रम',
    rsvp: 'WhatsApp पर जवाब भेजें',
    share: hi.shareInvite,
    shared: hi.sharedToast,
    shareFail: 'लिंक कॉपी नहीं हुआ। फिर से कोशिश करें।',
    replay: 'शुरू से देखें',
    aiCredit: 'चित्र Google AI से बनाए गए हैं',
    coupleAlt: 'शादी के जोड़े में आरव और प्रिया, एक-दूसरे का हाथ थामे खड़े हैं',
    open: hi.actionIdle,
    opening: hi.actionPending,
    welcome: hi.actionSuccess,
    dateHeading: hi.dateHeading,
    openMap: hi.openMap,
    addToCalendar: hi.addToCalendar,
    closingHeading: hi.closingHeading,
    eventsHeading: hi.eventsEyebrow,
    familyHeading: hi.familyHeading,
    nimantrakTitle: hi.nimantrakTitle,
    darshanTitle: hi.darshanabhilashiTitle,
    mosalTitle: hi.mosalTitle,
    tahukoTitle: hi.tahukoTitle,
    units: hi.countdownUnits,
    eventTitles: { pithi: 'पीठी', sangeet: 'सगाई एवं संगीत संध्या', satak: 'सातक', lagna: 'शुभ विवाह' },
    calendarDone: 'कैलेंडर फ़ाइल डाउनलोड हो गई। उसे खोलकर जोड़ें।',
    sharedDone: 'निमंत्रण शेयर हो गया। धन्यवाद!',
    galleryOpen: 'फ़ोटो पूरी स्क्रीन पर देखें',
    viewerClose: 'बंद करें',
    viewerName: 'झलकियाँ, पूरी स्क्रीन पर',
    captions: {
      'g01.webp': 'शादी के जोड़े में आरव और प्रिया',
      'g02.webp': 'हाथों में हाथ, आरव और प्रिया',
      'g03.webp': 'प्रिया और आरव की मुस्कान',
      'g04.webp': 'थामे हुए हाथ और चूड़ियाँ',
      'g05.webp': 'आरव और प्रिया, जलरंग चित्र',
      'g06.webp': 'प्रिया की चुनरी और गहने',
      'g07.webp': 'आरव और प्रिया, साथ खड़े',
      'g08.webp': 'साफ़े में मुस्कुराते आरव',
    },
    finalLine: 'आपकी प्रतीक्षा रहेगी',
    docTitle: 'आरव और प्रिया का विवाह निमंत्रण',
  },
}

/** `(હલ્દી રસમ)` -> `હલ્દી રસમ`: subtitles drop their brackets. */
export const dropBrackets = (s: string) => s.replace(/^\s*\((.*)\)\s*$/, '$1').trim()

/** ` · ` in the data renders as `, ` (never a middle dot on screen). */
export const undot = (s: string) => s.replace(/\s*·\s*/g, ', ')

/** Traits in pairs, in data order (subtitle groups). */
export function chunk2<T>(xs: readonly T[]): T[][] {
  const out: T[][] = []
  for (let i = 0; i < xs.length; i += 2) out.push(xs.slice(i, i + 2))
  return out
}

/** Words of a string by Intl.Segmenter (never by code point, so conjuncts like ગ્ન and ધ્ય stay whole). Spaces are kept
 *  attached to the preceding word so the text reflows exactly as written. */
export function words(text: string, lang: string): string[] {
  try {
    const seg = new Intl.Segmenter(lang, { granularity: 'word' })
    const out: string[] = []
    for (const s of seg.segment(text)) {
      if (s.isWordLike || out.length === 0) out.push(s.segment)
      else out[out.length - 1] += s.segment
    }
    return out
  } catch {
    return text.split(/(?<=\s)/)
  }
}

/** Splits one shloka line into two padas at the word boundary nearest its middle. */
export function splitPada(line: string, lang: string): [string, string] {
  const ws = words(line, lang)
  const total = line.length
  let best = 1
  let bestD = Infinity
  let acc = 0
  for (let i = 0; i < ws.length - 1; i++) {
    acc += ws[i].length
    const d = Math.abs(acc - total / 2)
    if (d < bestD) {
      bestD = d
      best = i + 1
    }
  }
  return [ws.slice(0, best).join('').trim(), ws.slice(best).join('').trim()]
}

export const fontFamilyFor = (lang: LangCode) =>
  lang === 'hi' ? '"Anek Devanagari", "Anek Gujarati", system-ui, sans-serif' : '"Anek Gujarati", "Anek Devanagari", system-ui, sans-serif'

export const posterFamily = (lang: LangCode) => (lang === 'hi' ? 'Anek Devanagari' : 'Anek Gujarati')

/** A short haptic tick on a primary tap (where supported, and only inside a real user gesture). */
export function tick() {
  const nav = navigator as Navigator & { userActivation?: { isActive: boolean } }
  if (nav.userActivation && !nav.userActivation.isActive) return
  try {
    nav.vibrate?.(8)
  } catch {
    // unsupported
  }
}

/** A lighter tick for a detent (a photo passing the gate while swiping): needs only an earlier tap on the page. */
export function detentTick() {
  const nav = navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }
  if (nav.userActivation && !nav.userActivation.hasBeenActive) return
  try {
    nav.vibrate?.(6)
  } catch {
    // unsupported
  }
}

/** Day numeral, weekday and month of an event, from its own startISO (the source of truth for the calendar too), in
 *  the page's language and script. The owner's time labels are shown as they are. */
export function eventDay(iso: string, lang: LangCode): { day: string; weekday: string; month: string; year: string } {
  const loc = lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN'
  const d = new Date(iso)
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, { timeZone: 'Asia/Kolkata', ...o }).format(d)
  const day = String(Number(iso.slice(8, 10)))
  return { day: formatDigits(day, lang), weekday: part({ weekday: 'long' }), month: part({ month: 'long' }), year: formatDigits(iso.slice(0, 4), lang) }
}
