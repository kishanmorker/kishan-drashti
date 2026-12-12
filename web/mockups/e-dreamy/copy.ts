// New strings for E · Dreamy (listed in NOTES.md for the owner) and display helpers. Every other word comes from
// COPY (@/data/invitationData) and INTRO (../_shared/intro); the data files are never edited.
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, type EventItem } from '@/data/invitationData'

type EvId = EventItem['id']

export interface NewCopy {
  soundOn: string
  soundOff: string
  soundLabel: string
  languageGroup: string
  langNames: Record<LangCode, string>
  ceremoniesPill: string
  ceremoniesPillAria: string
  short: Record<EvId, string>
  sheetClose: string
  jumpToCeremony: string
  newTabHint: string
  galleryHeading: string
  galleryRegion: string
  gallerySlide: string
  galleryPrev: string
  galleryNext: string
  galleryStatus: (n: string, total: string) => string
  rsvp: string
  shareFailed: string
  replay: string
  skipLink: string
  recapRowAria: (title: string) => string
  /** under the final block's heading: the rows open the ceremony sheet (they had no visible affordance; QA) */
  recapHint: string
  countdownSummary: (d: string) => string
  coupleAlt: (coupleLine: string, title: string) => string
  introAlt: (prefix: string, name: string, profession: string) => string
  credit: string
  /** Proposed sentence-case CTA fixes (en only differs). */
  openMap: string
  addToCalendar: string
  shareInvite: string
  backToTop: string
  openInvitation: string
  /** Gloss lines (English titles) shown under Gujarati / Hindi titles. */
  gloss: Record<EvId, string>
  closingGloss: string
  galleryAlt: string[]
  sheetHeading: string
  lampsLabel: string
  /** proposed sentence-case display fixes (shown through copy.ts, proposed as data edits) */
  closingHeading: string
  dateHeading: string
  familyHeading: string
  /** visible confirmations (stage 2) */
  shareDone: string
  calendarDone: string
  /** the recap's weekday and time line joiner */
  recapWhen: (weekday: string, time: string) => string
  /** stage 3: the scroll models' own UI */
  swipeHint: string
  tapHint: string
  nextScene: string
  chaptersLabel: string
  chaptersOpen: string
  play: string
  pause: string
  chapterCover: string
  chapterMangal: string
  /** stage 3: the palette chooser */
  paletteLabel: string
  paletteHeading: string
}

const GALLERY_ALT_GU = [
  'આરવ અને પ્રિયા લગ્નના પહેરવેશમાં, પૂરા કદમાં',
  'હાથમાં હાથ રાખીને ઊભેલાં આરવ અને પ્રિયા',
  'હસતાં પ્રિયા અને આરવ, નજીકથી',
  'તેમના જોડાયેલા હાથ અને બંગડીઓ',
  'આરવ અને પ્રિયાનું વોટરકલર ચિત્ર',
  'પ્રિયાની ઓઢણી અને ઘરેણાં',
  'સાથે ઊભેલાં આરવ અને પ્રિયા',
  'સાફામાં હસતા આરવ',
]
const GALLERY_ALT_HI = [
  'आरव और प्रिया शादी के परिधान में, पूरे कद में',
  'हाथ में हाथ लिए खड़े आरव और प्रिया',
  'मुस्कुराते प्रिया और आरव, पास से',
  'उनके जुड़े हाथ और चूड़ियाँ',
  'आरव और प्रिया का वॉटरकलर चित्र',
  'प्रिया की ओढ़नी और गहने',
  'साथ खड़े आरव और प्रिया',
  'साफ़े में मुस्कुराते आरव',
]
const GALLERY_ALT_EN = [
  'Aarav and Priya in their wedding clothes, full length',
  'Aarav and Priya holding hands, full length',
  'Priya and Aarav smiling, close up',
  'Their joined hands and bangles',
  'Aarav and Priya, watercolour portrait',
  "Priya's veil and jewellery",
  'Aarav and Priya standing together',
  'Aarav in his safa, smiling',
]

const GLOSS: Record<EvId, string> = {
  pithi: 'Pithi Ceremony',
  sangeet: 'Engagement & Sangeet',
  satak: 'Satak & Grahshanti',
  lagna: 'Shubh Lagna',
}

export const NEW: Record<LangCode, NewCopy> = {
  gu: {
    swipeHint: 'આગળ જોવા ઉપર સરકાવો',
    tapHint: 'આગળ જોવા ટેપ કરો',
    nextScene: 'આગળનું દૃશ્ય',
    chaptersLabel: 'આ કંકોત્રીમાં',
    chaptersOpen: 'કંકોત્રીની યાદી ખોલો',
    play: 'આપમેળે આગળ વધો',
    pause: 'થોભાવો',
    chapterCover: 'આમંત્રણ',
    chapterMangal: 'મંગલાચરણ',
    paletteLabel: 'રંગ',
    paletteHeading: 'કંકોત્રીના રંગ',
    soundOn: 'અવાજ ચાલુ',
    soundOff: 'અવાજ બંધ',
    soundLabel: 'અવાજ',
    languageGroup: 'ભાષા પસંદ કરો',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    ceremoniesPill: 'પ્રસંગો',
    ceremoniesPillAria: 'પ્રસંગોની વિગત ખોલો',
    short: { pithi: 'પીઠી', sangeet: 'સંગીત', satak: 'સાતક', lagna: 'લગ્ન' },
    sheetClose: 'બંધ કરો',
    jumpToCeremony: 'કંકોત્રીમાં જુઓ',
    newTabHint: 'નવી ટેબમાં ખૂલે છે',
    galleryHeading: 'સાથેની પળો',
    galleryRegion: 'તસવીરોની હાર',
    gallerySlide: 'તસવીર',
    galleryPrev: 'પાછલી તસવીર',
    galleryNext: 'આગલી તસવીર',
    galleryStatus: (n, t) => `તસવીર ${n}, કુલ ${t}`,
    rsvp: 'WhatsApp પર જવાબ મોકલો',
    shareFailed: 'લિંક કોપી ન થઈ. સરનામું દબાવી રાખીને કોપી કરો.',
    replay: 'સ્વાગત ફરી જુઓ',
    skipLink: 'બધા પ્રસંગોની વિગત પર જાઓ',
    recapRowAria: (t) => `${t}ની વિગત ખોલો`,
    recapHint: 'પૂરી વિગત, નકશો અને કેલેન્ડર માટે પ્રસંગ દબાવો',
    countdownSummary: (d) => `હસ્તમેળાપને ${d} દિવસ બાકી`,
    coupleAlt: (c, t) => `${c}, ${t}ના પહેરવેશમાં`,
    introAlt: (p, n, pr) => `${p} ${n}, ${pr}`,
    credit: 'ચિત્રો Google AI ની મદદથી બનાવ્યાં છે',
    openMap: COPY.gu.openMap,
    addToCalendar: COPY.gu.addToCalendar,
    shareInvite: COPY.gu.shareInvite,
    backToTop: COPY.gu.backToTop,
    openInvitation: COPY.gu.actionIdle,
    gloss: GLOSS,
    closingGloss: 'With blessings',
    galleryAlt: GALLERY_ALT_GU,
    sheetHeading: COPY.gu.eventsEyebrow,
    lampsLabel: 'લગ્નની સાંજ',
    closingHeading: COPY.gu.closingHeading,
    dateHeading: COPY.gu.dateHeading,
    familyHeading: COPY.gu.familyHeading,
    shareDone: 'કંકોત્રી શેર થઈ, આભાર!',
    calendarDone: 'કેલેન્ડર માટેની ફાઇલ ડાઉનલોડ થઈ',
    recapWhen: (w, t) => `${w}, ${t}`,
  },
  en: {
    swipeHint: 'Swipe up to continue',
    tapHint: 'Tap to continue',
    nextScene: 'Next',
    chaptersLabel: 'In this invitation',
    chaptersOpen: 'Open the invitation contents',
    play: 'Play',
    pause: 'Pause',
    chapterCover: 'Invitation',
    chapterMangal: 'Mangalacharan',
    paletteLabel: 'Colours',
    paletteHeading: 'Invitation colours',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    soundLabel: 'Sound',
    languageGroup: 'Choose language',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    ceremoniesPill: 'Ceremonies',
    ceremoniesPillAria: 'Open ceremony details',
    short: { pithi: 'Pithi', sangeet: 'Sangeet', satak: 'Satak', lagna: 'Lagna' },
    sheetClose: 'Close',
    jumpToCeremony: 'See it in the invitation',
    newTabHint: 'opens in a new tab',
    galleryHeading: 'Moments together',
    galleryRegion: 'photo carousel',
    gallerySlide: 'photo',
    galleryPrev: 'Previous photo',
    galleryNext: 'Next photo',
    galleryStatus: (n, t) => `Photo ${n} of ${t}`,
    rsvp: 'Reply on WhatsApp',
    shareFailed: "Couldn't copy the link. Press and hold the address to copy it.",
    replay: 'Watch the welcome again',
    skipLink: 'Skip to all ceremony details',
    recapRowAria: (t) => `Open ${t} details`,
    recapHint: 'Tap a ceremony for its details, map and calendar.',
    countdownSummary: (d) => `${d} days to the hastmelap`,
    coupleAlt: (c, t) => `${c} in their ${t} clothes`,
    introAlt: (p, n, pr) => `${p} ${n}, ${pr}`,
    credit: 'Illustrations made with Google AI',
    openMap: 'View venue',
    addToCalendar: 'Add to calendar',
    shareInvite: 'Share invitation',
    backToTop: 'Back to top',
    openInvitation: 'Open invitation',
    gloss: { pithi: 'પીઠી', sangeet: 'સગાઈ અને સંગીત સંધ્યા', satak: 'સાતક', lagna: 'શુભ લગ્ન' },
    closingGloss: 'પધારશોજી',
    galleryAlt: GALLERY_ALT_EN,
    sheetHeading: 'Wedding celebrations',
    lampsLabel: 'The wedding evening',
    closingHeading: 'With blessings',
    dateHeading: 'Save the date',
    familyHeading: 'Host families',
    shareDone: 'Invitation shared. Thank you!',
    calendarDone: 'Calendar file downloaded',
    recapWhen: (w, t) => `${w}, ${t}`,
  },
  hi: {
    swipeHint: 'आगे देखने के लिए ऊपर सरकाएँ',
    tapHint: 'आगे देखने के लिए टैप करें',
    nextScene: 'अगला दृश्य',
    chaptersLabel: 'इस निमंत्रण में',
    chaptersOpen: 'निमंत्रण की सूची खोलें',
    play: 'अपने आप आगे बढ़ें',
    pause: 'रोकें',
    chapterCover: 'निमंत्रण',
    chapterMangal: 'मंगलाचरण',
    paletteLabel: 'रंग',
    paletteHeading: 'निमंत्रण के रंग',
    soundOn: 'आवाज़ चालू',
    soundOff: 'आवाज़ बंद',
    soundLabel: 'आवाज़',
    languageGroup: 'भाषा चुनें',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    ceremoniesPill: 'कार्यक्रम',
    ceremoniesPillAria: 'कार्यक्रमों का विवरण खोलें',
    short: { pithi: 'पीठी', sangeet: 'संगीत', satak: 'सातक', lagna: 'विवाह' },
    sheetClose: 'बंद करें',
    jumpToCeremony: 'निमंत्रण में देखें',
    newTabHint: 'नए टैब में खुलता है',
    galleryHeading: 'साथ के पल',
    galleryRegion: 'तस्वीरों की कतार',
    gallerySlide: 'तस्वीर',
    galleryPrev: 'पिछली तस्वीर',
    galleryNext: 'अगली तस्वीर',
    galleryStatus: (n, t) => `तस्वीर ${n}, कुल ${t}`,
    rsvp: 'WhatsApp पर जवाब भेजें',
    shareFailed: 'लिंक कॉपी नहीं हुआ। पता दबाकर रखें और कॉपी करें।',
    replay: 'स्वागत फिर देखें',
    skipLink: 'सभी कार्यक्रमों के विवरण पर जाएं',
    recapRowAria: (t) => `${t} का विवरण खोलें`,
    recapHint: 'पूरा विवरण, नक्शा और कैलेंडर देखने के लिए कार्यक्रम पर टैप करें',
    countdownSummary: (d) => `हस्तमेलाप में ${d} दिन बाकी`,
    coupleAlt: (c, t) => `${c}, ${t} के परिधान में`,
    introAlt: (p, n, pr) => `${p} ${n}, ${pr}`,
    credit: 'चित्र Google AI की मदद से बनाए गए हैं',
    openMap: COPY.hi.openMap,
    addToCalendar: COPY.hi.addToCalendar,
    shareInvite: COPY.hi.shareInvite,
    backToTop: COPY.hi.backToTop,
    openInvitation: COPY.hi.actionIdle,
    gloss: GLOSS,
    closingGloss: 'With blessings',
    galleryAlt: GALLERY_ALT_HI,
    sheetHeading: COPY.hi.eventsEyebrow,
    lampsLabel: 'विवाह की शाम',
    closingHeading: COPY.hi.closingHeading,
    dateHeading: COPY.hi.dateHeading,
    familyHeading: COPY.hi.familyHeading,
    shareDone: 'निमंत्रण साझा हो गया, धन्यवाद!',
    calendarDone: 'कैलेंडर फ़ाइल डाउनलोड हो गई',
    recapWhen: (w, t) => `${w}, ${t}`,
  },
}

/** "A · B" strings render as separate lines. */
export const splitDot = (s: string): string[] =>
  s
    .split(' · ')
    .map((x) => x.trim())
    .filter(Boolean)

/** venueName is split at " — " into a name line and a place line. */
export const splitDash = (s: string): string[] =>
  s
    .split(' — ')
    .map((x) => x.trim())
    .filter(Boolean)

/** Subtitles lose their brackets on their own line. */
export const stripParens = (s: string): string => s.replace(/^\s*\(/, '').replace(/\)\s*$/, '').trim()

/** The blessing shown on screen: English uses firstHeading (sentence case) instead of the all-caps blessing. */
export const blessingOf = (lang: LangCode): string => (lang === 'en' ? COPY.en.firstHeading : COPY[lang].blessing)

/** The English gloss under the names on gu / hi pages; the Gujarati line under the English names. */
export const namesGloss = (lang: LangCode): string => (lang === 'en' ? COPY.gu.coupleLine : COPY.en.coupleLine)

export const eventOf = (lang: LangCode, id: EvId): EventItem => COPY[lang].events.find((e) => e.id === id)!

/** Lagna sub-timings: "૫:૩૦ સાંજે" becomes the time and the part of day on their own lines. */
export function splitTiming(time: string, lang: LangCode): { clock: string; part: string } {
  if (lang === 'en') return { clock: time.trim(), part: '' }
  const [clock, ...rest] = time.trim().split(/\s+/)
  return { clock, part: rest.join(' ') }
}

/** Days until the hastmelap, for the screen-reader summary. */
export const LAGNA_KEYS: EvId[] = ['pithi', 'sangeet', 'satak', 'lagna']
