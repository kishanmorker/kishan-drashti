// D-only strings (spec section 10). Everything factual comes from COPY / INTRO; the strings here are marked
// "proposed" in NOTES.md until the owner approves them. English sentence-case overrides leave the data untouched.
import { COPY, type EventItem, type InvitationCopy } from '@/data/invitationData'
import { INTRO } from '../_shared/intro'

export type Lang = 'gu' | 'en' | 'hi'
export type EvId = EventItem['id']

export interface Ui {
  langLabel: string
  langNames: Record<Lang, string>
  langShort: Record<Lang, string>
  soundOff: string
  soundOn: string
  jump: string
  pills: Record<string, string>
  openMap: string
  mapLabel: (t: string) => string
  calendar: string
  calLabel: (t: string) => string
  rsvp: string
  share: string
  backToTop: string
  replay: string
  details: string
  detailsLabel: (t: string) => string
  close: string
  photos: string
  prevPhoto: string
  nextPhoto: string
  photoStatus: (i: number, n: number) => string
  nextTrait: string
  coupleAlt: (title: string) => string
  countdownSpoken: (d: number) => string
  skip: string
  credit: string
  shubh: string
  labh: string
  menuTitle: string
  open: string
  galleryAlt: string[]
  /** Confirmations (finish pass): the calendar file and a finished share. */
  calToast: (t: string) => string
  sharedDone: string
}

const fd = (v: number | string, l: Lang) => {
  const s = String(v)
  if (l === 'gu') return s.replace(/\d/g, (d) => '૦૧૨૩૪૫૬૭૮૯'[+d])
  if (l === 'hi') return s.replace(/\d/g, (d) => '०१२३४५६७८९'[+d])
  return s
}

export const UI: Record<Lang, Ui> = {
  gu: {
    langLabel: 'ભાષા પસંદ કરો',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    langShort: { gu: 'ગુ', en: 'En', hi: 'हि' },
    soundOff: 'અવાજ બંધ કરો',
    soundOn: 'અવાજ ચાલુ કરો',
    jump: 'પ્રસંગ પસંદ કરો',
    pills: {
      cover: COPY.gu.coupleLine, mangal: 'શુભારંભ', intro: INTRO.gu.heading, countdown: 'શુભ લગ્ન દિવસ',
      pithi: 'પીઠી', sangeet: 'સંગીત', satak: 'સાતક', lagna: 'લગ્ન', gallery: 'તસવીરો', hosts: 'નિમંત્રક પરિવાર',
      closing: 'પધારશોજી', recap: 'માંગલિક પ્રસંગો',
    },
    openMap: 'સ્થળ જુઓ',
    mapLabel: (t) => `${t}નું સ્થળ જુઓ`,
    calendar: 'કેલેન્ડરમાં ઉમેરો',
    calLabel: (t) => `${t} કેલેન્ડરમાં ઉમેરો`,
    rsvp: 'WhatsApp પર શુભેચ્છા મોકલો',
    share: COPY.gu.shareInvite,
    backToTop: COPY.gu.backToTop,
    replay: 'કંકોત્રી ફરી ખોલો',
    details: 'વિગતો જુઓ',
    detailsLabel: (t) => `${t}ની વિગતો જુઓ`,
    close: 'બંધ કરો',
    photos: 'તસવીરો',
    prevPhoto: 'પાછલી તસવીર',
    nextPhoto: 'આગલી તસવીર',
    photoStatus: (i, n) => `તસવીર ${fd(i, 'gu')}, કુલ ${fd(n, 'gu')}`,
    nextTrait: 'બીજી ખાસિયત જુઓ',
    coupleAlt: (t) => `${t}ના પહેરવેશમાં ${COPY.gu.groom} અને ${COPY.gu.bride}`,
    countdownSpoken: (d) => `હસ્તમેળાપને ${fd(d, 'gu')} દિવસ બાકી`,
    skip: 'સાદી કંકોત્રી વાંચો',
    credit: 'ચિત્રો Google AI થી બનાવેલાં છે.',
    shubh: 'શુભ',
    labh: 'લાભ',
    menuTitle: 'પ્રસંગ પસંદ કરો',
    open: COPY.gu.actionIdle,
    calToast: (t) => `${t}ની કેલેન્ડર ફાઇલ ડાઉનલોડ થઈ`,
    sharedDone: 'કંકોત્રી મોકલાઈ ગઈ',
    galleryAlt: [
      'લગ્નના પહેરવેશમાં આરવ અને પ્રિયા, પૂરા કદમાં',
      'હાથમાં હાથ રાખીને ઊભાં આરવ અને પ્રિયા',
      'હસતાં પ્રિયા અને આરવ, નજીકથી',
      'તેમના જોડાયેલા હાથ અને બંગડીઓ',
      'આરવ અને પ્રિયા, વોટરકલર ચિત્ર',
      'પ્રિયાનો ઘૂંઘટ અને ઘરેણાં',
      'સાથે ઊભાં આરવ અને પ્રિયા',
      'સાફામાં હસતા આરવ',
    ],
  },
  en: {
    langLabel: 'Choose language',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    langShort: { gu: 'ગુ', en: 'En', hi: 'हि' },
    soundOff: 'Turn sound off',
    soundOn: 'Turn sound on',
    jump: 'Go to a ceremony',
    pills: {
      cover: COPY.en.coupleLine, mangal: 'Invocation', intro: INTRO.en.heading, countdown: 'Save the date',
      pithi: 'Pithi', sangeet: 'Sangeet', satak: 'Satak', lagna: 'Lagna', gallery: 'Photos', hosts: 'Host families',
      closing: 'With blessings', recap: 'All ceremonies',
    },
    openMap: 'View venue',
    mapLabel: (t) => `View the ${t} venue`,
    calendar: 'Add to calendar',
    calLabel: (t) => `Add ${t} to calendar`,
    rsvp: 'Send wishes on WhatsApp',
    share: 'Share invitation',
    backToTop: 'Back to top',
    replay: 'Open the invitation again',
    details: 'View details',
    detailsLabel: (t) => `View ${t} details`,
    close: 'Close',
    photos: 'Photos',
    prevPhoto: 'Previous photo',
    nextPhoto: 'Next photo',
    photoStatus: (i, n) => `Photo ${i} of ${n}`,
    nextTrait: 'Show another trait',
    coupleAlt: (t) => `${COPY.en.groom} and ${COPY.en.bride} dressed for ${t}`,
    countdownSpoken: (d) => `${d} days to the hastmelap`,
    skip: 'Read the plain invitation',
    credit: 'Images made with Google AI.',
    shubh: 'Shubh',
    labh: 'Labh',
    menuTitle: 'Go to a ceremony',
    open: 'Open invitation',
    calToast: (t) => `${t} calendar file downloaded`,
    sharedDone: 'Invitation shared',
    galleryAlt: [],
  },
  hi: {
    langLabel: 'भाषा चुनें',
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    langShort: { gu: 'ગુ', en: 'En', hi: 'हि' },
    soundOff: 'आवाज़ बंद करें',
    soundOn: 'आवाज़ चालू करें',
    jump: 'प्रसंग चुनें',
    pills: {
      cover: COPY.hi.coupleLine, mangal: 'शुभारंभ', intro: INTRO.hi.heading, countdown: 'शुभ विवाह दिवस',
      pithi: 'पीठी', sangeet: 'संगीत', satak: 'सातक', lagna: 'विवाह', gallery: 'तस्वीरें', hosts: 'निमंत्रक परिवार',
      closing: 'सपरिवार पधारें', recap: 'मांगलिक कार्यक्रम',
    },
    openMap: 'स्थान देखें',
    mapLabel: (t) => `${t} का स्थान देखें`,
    calendar: 'कैलेंडर में जोड़ें',
    calLabel: (t) => `${t} कैलेंडर में जोड़ें`,
    rsvp: 'WhatsApp पर शुभकामनाएं भेजें',
    share: COPY.hi.shareInvite,
    backToTop: COPY.hi.backToTop,
    replay: 'निमंत्रण फिर से खोलें',
    details: 'विवरण देखें',
    detailsLabel: (t) => `${t} का विवरण देखें`,
    close: 'बंद करें',
    photos: 'तस्वीरें',
    prevPhoto: 'पिछली तस्वीर',
    nextPhoto: 'अगली तस्वीर',
    photoStatus: (i, n) => `तस्वीर ${fd(i, 'hi')}, कुल ${fd(n, 'hi')}`,
    nextTrait: 'दूसरी ख़ासियत देखें',
    coupleAlt: (t) => `${t} के परिधान में ${COPY.hi.groom} और ${COPY.hi.bride}`,
    countdownSpoken: (d) => `हस्तमेलाप में ${fd(d, 'hi')} दिन बाकी`,
    skip: 'सादा निमंत्रण पढ़ें',
    credit: 'चित्र Google AI से बनाए गए हैं।',
    shubh: 'शुभ',
    labh: 'लाभ',
    menuTitle: 'प्रसंग चुनें',
    open: COPY.hi.actionIdle,
    calToast: (t) => `${t} की कैलेंडर फ़ाइल डाउनलोड हो गई`,
    sharedDone: 'निमंत्रण भेज दिया गया',
    galleryAlt: [
      'विवाह के परिधान में आरव और प्रिया, पूरे कद में',
      'हाथों में हाथ लिए खड़े आरव और प्रिया',
      'मुस्कुराते प्रिया और आरव, नज़दीक से',
      'उनके जुड़े हाथ और चूड़ियाँ',
      'आरव और प्रिया, जलरंग चित्र',
      'प्रिया का घूंघट और गहने',
      'साथ खड़े आरव और प्रिया',
      'साफ़े में मुस्कुराते आरव',
    ],
  },
}

/** English sentence case (spec 10): the data stays as it is, the display uses these. */
const EN_OVERRIDE: Partial<Record<keyof InvitationCopy, string>> = {
  actionIdle: 'Open invitation',
  openMap: 'View venue',
  addToCalendar: 'Add to calendar',
  shareInvite: 'Share invitation',
  backToTop: 'Back to top',
  dateHeading: 'Save the date',
  familyHeading: 'Host families',
  closingHeading: 'With blessings',
  // the same names as the jump pill (QA: the recap heading said "Wedding celebrations" under a pill that said "All
  // ceremonies", and the Mangalacharan's heading "Auspicious beginning" under "Invocation")
  firstEyebrow: 'Invocation',
  eventsEyebrow: 'All ceremonies',
  nimantrakTitle: 'Invited by (Nimantrak)',
  darshanabhilashiTitle: 'Awaiting your presence',
  mosalTitle: 'Maternal family (Mosal)',
  tahukoTitle: 'Kids’ sweet note',
  replayWelcome: 'Cover',
}
// English dates are shown in one form (the data mixes "10 Feb" and "10 February", "Wed" and "Friday")
const EN_EVENTS: Record<EvId, Partial<EventItem>> = {
  pithi: { title: 'Pithi ceremony', subtitle: 'Haldi ritual', dressCode: 'Yellow or saffron traditional wear', dateLabel: '10 February 2027, Wednesday' },
  sangeet: { subtitle: 'DJ night', dressCode: 'Festive glam or Indo-Western', dateLabel: '10 February 2027, Wednesday' },
  satak: { subtitle: 'Ganesh Sthapan', dressCode: 'Traditional Indian attire', dateLabel: '11 February 2027, Thursday' },
  lagna: { dressCode: 'Royal traditional Gujarati wear', dateLabel: '12 February 2027' },
}

/** The copy as displayed: English sentence case, subtitle brackets dropped. */
export function T(l: Lang): InvitationCopy {
  const base = COPY[l]
  const t = (l === 'en' ? { ...base, ...EN_OVERRIDE } : base) as InvitationCopy
  return {
    ...t,
    events: base.events.map((e) => {
      const o = l === 'en' ? EN_EVENTS[e.id] : {}
      const m = { ...e, ...o }
      return { ...m, subtitle: m.subtitle.replace(/^\(|\)$/g, '') }
    }),
  }
}

/** Poster words per ceremony (spec 4): pre + poster + post equals the data title. */
export const POSTER: Record<EvId, Record<Lang, { pre?: string; poster: string; post?: string; hidden?: string }>> = {
  pithi: { gu: { poster: 'પીઠી' }, en: { poster: 'Pithi', hidden: ' ceremony' }, hi: { poster: 'पीठी' } },
  sangeet: {
    gu: { pre: 'સગાઈ અને', poster: 'સંગીત સંધ્યા' },
    en: { pre: 'Engagement &', poster: 'Sangeet' },
    hi: { pre: 'सगाई एवं', poster: 'संगीत संध्या' },
  },
  satak: { gu: { poster: 'સાતક' }, en: { poster: 'Satak', post: '& Grahshanti' }, hi: { poster: 'सातक' } },
  lagna: { gu: { poster: 'શુભ લગ્ન' }, en: { poster: 'Shubh Lagna' }, hi: { poster: 'शुभ विवाह' } },
}

if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
  for (const id of Object.keys(POSTER) as EvId[])
    for (const l of ['gu', 'en', 'hi'] as Lang[]) {
      const p = POSTER[id][l]
      const title = T(l).events.find((e) => e.id === id)!.title
      const joined = [p.pre, p.poster + (p.hidden ?? ''), p.post].filter(Boolean).join(' ')
      if (joined !== title) console.info('[d] poster words differ from the data title', id, l, joined, '|', title)
    }
}

/** Splits a data string joined with ' · ' into separate lines (spec 10 rule 2). */
export const lines = (s: string) => s.split(' · ')

/** Binds a PIN code to its city (spec 10 rule 5): no-break spaces, and a word joiner after the hyphen, because a
 *  line may still break between a hyphen and a no-break space (UAX 14, LB12a); the PIN used to wrap to its own line. */
export const bindPin = (s: string) => s.replace(/(\S+) - ([0-9૦-૯०-९]{6})/, '$1\u00a0-\u2060\u00a0$2')

/** dateLabel shown weekday first, split at its last comma. */
export function splitDate(label: string, fallbackWeekday: string): { weekday: string; date: string } {
  const i = label.lastIndexOf(',')
  if (i < 0) return { weekday: fallbackWeekday, date: label }
  return { weekday: label.slice(i + 1).trim(), date: label.slice(0, i).trim() }
}

export const fmt = fd
