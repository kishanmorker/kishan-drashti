// New strings (section 10 of the spec) and presentation helpers. Data is never rewritten: strings joined with
// ' · ' are split into lines and venue names are split at ' — ' into a name line and a place line.
import type { LangCode } from '@/components/LanguageSelect'
import { COPY } from '@/data/invitationData'

export const NEW: Record<
  LangCode,
  {
    gallery: string
    prevPhoto: string
    nextPhoto: string
    photoOf: (n: string, total: string) => string
    newTab: string
    shareFail: string
    replay: string
    credit: string
    language: string
    mute: string
    unmute: string
    ceremonies: string
    goTo: string
    outfit: (title: string) => string
    cover: string
    meet: string
    /** Short chapter names for the picker (its menu items and its pill; they fit the pill at 360 px). */
    short: Record<'pithi' | 'sangeet' | 'satak' | 'lagna' | 'hosts' | 'gallery' | 'closing' | 'recap', string>
    /** Narrower names for the pill only, where a short name still overflows it at 360 px. */
    pill: Partial<Record<'pithi' | 'sangeet' | 'satak' | 'lagna', string>>
    /** The picker's first item (a fresh page with the welcome and the kept sweep). */
    welcome: string
    countdownLabel: (d: string, h: string, m: string) => string
    langNames: Record<LangCode, string>
    /** The two houses of the families chapter. */
    varpaksh: string
    kanyapaksh: string
    /** Visible confirmations. */
    calendarDone: string
    shareDone: string
    /** Gallery viewer. */
    openPhoto: (caption: string) => string
    closeViewer: string
    viewer: string
    /** Recap: a tap on a ceremony goes back to it. */
    goToCeremony: (title: string) => string
    /** Role names read out for the gallery (aria-roledescription), in the page's language. */
    carousel: string
    slide: string
    /** The tab title. */
    docTitle: string
    /** The closing's one primary action, verb first (the data's label mixes a slash and RSVP). */
    rsvp: string
  }
> = {
  gu: {
    gallery: 'યાદગાર પળો',
    prevPhoto: 'પાછલો ફોટો',
    nextPhoto: 'આગલો ફોટો',
    photoOf: (n, t) => `ફોટો ${n}, કુલ ${t}`,
    newTab: 'નવી ટેબમાં ખૂલે છે',
    shareFail: 'લિંક કોપી ન થઈ. સરનામું દબાવી રાખીને કોપી કરો.',
    replay: 'સ્વાગત ફરી જુઓ',
    credit: 'ચિત્રો Google AI વડે બનાવ્યાં છે',
    language: 'ભાષા',
    mute: 'અવાજ બંધ કરો',
    unmute: 'અવાજ ચાલુ કરો',
    ceremonies: 'પ્રસંગો',
    goTo: 'પ્રકરણ પસંદ કરો',
    outfit: (t) => `${COPY.gu.coupleLine}, ${t}ના પોશાકમાં`,
    cover: 'કંકોત્રી',
    meet: 'મળો વર-કન્યાને',
    short: { pithi: 'પીઠી', sangeet: 'સંગીત સંધ્યા', satak: 'સાતક', lagna: 'શુભ લગ્ન', hosts: 'પરિવાર', gallery: 'યાદગાર પળો', closing: 'પધારશોજી', recap: 'પ્રસંગો' },
    pill: {},
    welcome: 'સ્વાગત',
    countdownLabel: (d, h, m) => `હસ્તમેળાપને ${d} દિવસ, ${h} કલાક, ${m} મિનિટ બાકી`,
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    varpaksh: 'વરપક્ષ',
    kanyapaksh: 'કન્યાપક્ષ',
    calendarDone: 'કેલેન્ડર ફાઇલ ડાઉનલોડ થઈ. ખોલીને પ્રસંગ ઉમેરો.',
    shareDone: 'કંકોત્રી મોકલવા બદલ આભાર!',
    openPhoto: (t) => `ફોટો મોટો જુઓ: ${t}`,
    closeViewer: 'બંધ કરો',
    viewer: 'ફોટો',
    goToCeremony: (t) => `${t} પર પાછા જાઓ`,
    carousel: 'ફોટાની પટ્ટી',
    slide: 'ફોટો',
    docTitle: `${COPY.gu.coupleLine}ની લગ્ન કંકોત્રી`,
    rsvp: 'WhatsApp પર જવાબ મોકલો',
  },
  en: {
    gallery: 'Moments together',
    prevPhoto: 'Previous photo',
    nextPhoto: 'Next photo',
    photoOf: (n, t) => `Photo ${n} of ${t}`,
    newTab: 'opens in a new tab',
    shareFail: "Couldn't copy the link. Press and hold the address to copy it.",
    replay: 'Watch the welcome again',
    credit: 'Illustrations made with Google AI',
    language: 'Language',
    mute: 'Mute',
    unmute: 'Turn sound on',
    ceremonies: 'Ceremonies',
    goTo: 'Go to a chapter',
    outfit: (t) => `${COPY.en.coupleLine} in their ${t} outfits`,
    cover: 'Invitation',
    meet: 'Meet the couple',
    short: { pithi: 'Pithi', sangeet: 'Sangeet', satak: 'Satak', lagna: 'Shubh Lagna', hosts: 'Families', gallery: 'Moments', closing: 'Join us', recap: 'Ceremonies' },
    pill: { lagna: 'Lagna' },
    welcome: 'Welcome',
    countdownLabel: (d, h, m) => `${d} days, ${h} hours and ${m} minutes to the Hastmelap`,
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    varpaksh: 'The groom’s family',
    kanyapaksh: 'The bride’s family',
    calendarDone: 'Calendar file downloaded. Open it to add the event.',
    shareDone: 'Thank you for sharing the invitation!',
    openPhoto: (t) => `View full screen: ${t}`,
    closeViewer: 'Close',
    viewer: 'Photo',
    goToCeremony: (t) => `Back to ${t}`,
    carousel: 'carousel',
    slide: 'slide',
    docTitle: `${COPY.en.coupleLine}: wedding invitation`,
    rsvp: 'Reply on WhatsApp',
  },
  hi: {
    gallery: 'यादगार पल',
    prevPhoto: 'पिछली फ़ोटो',
    nextPhoto: 'अगली फ़ोटो',
    photoOf: (n, t) => `फ़ोटो ${n}, कुल ${t}`,
    newTab: 'नए टैब में खुलता है',
    shareFail: 'लिंक कॉपी नहीं हुआ। पता दबाकर रखें और कॉपी करें।',
    replay: 'स्वागत फिर देखें',
    credit: 'चित्र Google AI से बनाए गए हैं',
    language: 'भाषा',
    mute: 'आवाज़ बंद करें',
    unmute: 'आवाज़ चालू करें',
    ceremonies: 'कार्यक्रम',
    goTo: 'अध्याय चुनें',
    outfit: (t) => `${COPY.hi.coupleLine}, ${t} के परिधान में`,
    cover: 'निमंत्रण',
    meet: 'मिलिए वर-वधू से',
    short: { pithi: 'पीठी', sangeet: 'संगीत संध्या', satak: 'सातक', lagna: 'शुभ विवाह', hosts: 'परिवार', gallery: 'यादगार पल', closing: 'पधारें', recap: 'कार्यक्रम' },
    pill: {},
    welcome: 'स्वागत',
    countdownLabel: (d, h, m) => `हस्तमेलाप में ${d} दिन, ${h} घंटे, ${m} मिनट बाकी`,
    langNames: { gu: 'ગુજરાતી', en: 'English', hi: 'हिन्दी' },
    varpaksh: 'वरपक्ष',
    kanyapaksh: 'कन्यापक्ष',
    calendarDone: 'कैलेंडर फ़ाइल डाउनलोड हुई। खोलकर कार्यक्रम जोड़ें।',
    shareDone: 'निमंत्रण भेजने के लिए धन्यवाद!',
    openPhoto: (t) => `फ़ोटो बड़ी देखें: ${t}`,
    closeViewer: 'बंद करें',
    viewer: 'फ़ोटो',
    goToCeremony: (t) => `${t} पर वापस जाएं`,
    carousel: 'फ़ोटो पट्टी',
    slide: 'फ़ोटो',
    docTitle: `${COPY.hi.coupleLine} का विवाह निमंत्रण`,
    rsvp: 'WhatsApp पर जवाब भेजें',
  },
}

/** Gallery captions in the page's language (GALLERY carries English alt text only). Keyed by file name, so a
 *  replaced photo falls back to its own alt text instead of a wrong caption. */
const CAPTIONS: Record<string, (c: { g: string; b: string }) => Record<LangCode, string>> = {
  g01: ({ g, b }) => ({ gu: `લગ્નના પોશાકમાં ${COPY.gu.groom} અને ${COPY.gu.bride}`, en: `${g} and ${b} in their wedding clothes`, hi: `विवाह के परिधान में ${COPY.hi.groom} और ${COPY.hi.bride}` }),
  g02: ({ g, b }) => ({ gu: `હાથમાં હાથ, ${COPY.gu.groom} અને ${COPY.gu.bride}`, en: `${g} and ${b} holding hands`, hi: `हाथों में हाथ, ${COPY.hi.groom} और ${COPY.hi.bride}` }),
  g03: ({ g, b }) => ({ gu: `હસતાં ${COPY.gu.bride} અને ${COPY.gu.groom}`, en: `${b} and ${g} smiling`, hi: `मुस्कुराते ${COPY.hi.bride} और ${COPY.hi.groom}` }),
  g04: () => ({ gu: 'જોડાયેલા હાથ અને બંગડીઓ', en: 'Their joined hands and bangles', hi: 'जुड़े हाथ और चूड़ियाँ' }),
  g05: ({ g, b }) => ({ gu: `${COPY.gu.groom} અને ${COPY.gu.bride}, જળરંગી ચિત્ર`, en: `${g} and ${b}, a watercolour portrait`, hi: `${COPY.hi.groom} और ${COPY.hi.bride}, जलरंग चित्र` }),
  g06: ({ b }) => ({ gu: `${COPY.gu.bride}ની ચૂંદડી અને ઘરેણાં`, en: `${b}’s veil and jewellery`, hi: `${COPY.hi.bride} की चुनरी और गहने` }),
  g07: ({ g, b }) => ({ gu: `સાથે ઊભાં ${COPY.gu.groom} અને ${COPY.gu.bride}`, en: `${g} and ${b} standing together`, hi: `साथ खड़े ${COPY.hi.groom} और ${COPY.hi.bride}` }),
  g08: ({ g }) => ({ gu: `સાફામાં હસતા ${COPY.gu.groom}`, en: `${g} in his safa, smiling`, hi: `साफ़े में मुस्कुराते ${COPY.hi.groom}` }),
}
export function captionOf(src: string, alt: string, lang: LangCode): string {
  const k = /\/(g\d\d)\.\w+$/.exec(src)?.[1]
  const f = k ? CAPTIONS[k] : undefined
  return f ? f({ g: COPY.en.groom, b: COPY.en.bride })[lang] : alt
}

/** 'A · B' to ['A', 'B'] */
export const dots = (s: string) => s.split(/\s+·\s+/).map((x) => x.trim()).filter(Boolean)
/** 'Name — Place' to ['Name', 'Place'] */
export const dash = (s: string) => s.split(/\s+—\s+/).map((x) => x.trim()).filter(Boolean)
/** English strings stored in all caps are shown in sentence case. */
export function sentence(s: string, lang: LangCode) {
  if (lang !== 'en' || s !== s.toUpperCase()) return s
  const low = s.toLowerCase()
  return low.charAt(0).toUpperCase() + low.slice(1)
}
/** The recap's heading: eventsEyebrow (stored in all caps in English, so shown in sentence case there). */
export const recapHeading = (lang: LangCode) => sentence(COPY[lang].eventsEyebrow, lang)
/** The blessing: English stores it in all caps, so it uses firstHeading. */
export const blessingOf = (lang: LangCode) => (lang === 'en' ? COPY.en.firstHeading : COPY[lang].blessing)
