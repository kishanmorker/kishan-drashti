// Proposed strings (spec section 10, listed in NOTES.md for the owner's approval) and the presentation helpers that
// turn COPY's data into this design's text: ' · ' and ' — ' become line breaks, brackets drop, English title case
// becomes sentence case. Everything else is read verbatim from @/data/invitationData and ../_shared/intro.
import type { LangCode } from '@/components/LanguageSelect'
import { COPY, formatDigits, type EventItem } from '@/data/invitationData'

export type Lang = LangCode
export type Look = 'lagna' | 'pithi' | 'sangeet' | 'satak' | 'closing'
type T = Record<Lang, string>

export const UI = {
  guestLine: { gu: 'પ્રિય સ્વજન,', en: 'Dear family and friends,', hi: 'प्रिय स्वजन,' } as T,
  rangeTo: { gu: 'થી', en: 'to', hi: 'से' } as T,
  sound: { gu: 'અવાજ', en: 'Sound', hi: 'आवाज़' } as T,
  language: { gu: 'ભાષા', en: 'Language', hi: 'भाषा' } as T,
  picker: { gu: 'પ્રસંગો', en: 'Ceremonies', hi: 'कार्यक्रम' } as T,
  pickerLabel: { gu: 'પ્રસંગ પસંદ કરો', en: 'Jump to a ceremony', hi: 'कार्यक्रम चुनें' } as T,
  close: { gu: 'બંધ કરો', en: 'Close', hi: 'बंद करें' } as T,
  map: { gu: 'નકશામાં જુઓ', en: 'Open in Maps', hi: 'नक्शे में देखें' } as T,
  rsvp: { gu: 'WhatsApp પર જવાબ આપો', en: 'Reply on WhatsApp', hi: 'WhatsApp पर जवाब दें' } as T,
  gallery: { gu: 'તસવીરો', en: 'Photos', hi: 'तस्वीरें' } as T,
  prev: { gu: 'પાછલી તસવીર', en: 'Previous photo', hi: 'पिछली तस्वीर' } as T,
  next: { gu: 'આગલી તસવીર', en: 'Next photo', hi: 'अगली तस्वीर' } as T,
  replay: { gu: 'સ્વાગત ફરી જુઓ', en: 'See the welcome again', hi: 'स्वागत फिर देखें' } as T,
  credit: { gu: 'ચિત્રો Google AI વડે બનાવેલાં છે.', en: 'Illustrations made with Google AI.', hi: 'चित्र Google AI से बनाए गए हैं।' } as T,
  calendarSaved: { gu: 'કેલેન્ડરની ફાઇલ ડાઉનલોડ થઈ, ખોલીને ઉમેરો', en: 'Calendar file downloaded: open it to add the event', hi: 'कैलेंडर फ़ाइल डाउनलोड हुई, खोलकर जोड़ें' } as T,
  shared: { gu: 'કંકોત્રી મોકલાઈ', en: 'Invitation shared', hi: 'निमंत्रण भेजा गया' } as T,
  meetDek: { gu: 'પહેલાં વરરાજા, પછી કન્યા.', en: 'First the groom, then the bride.', hi: 'पहले दूल्हा, फिर दुल्हन।' } as T,
  carousel: { gu: 'તસવીરોની પટ્ટી', en: 'carousel', hi: 'तस्वीरों की पट्टी' } as T,
  slide: { gu: 'તસવીર', en: 'slide', hi: 'तस्वीर' } as T,
  viewer: { gu: 'તસવીર મોટી જુઓ', en: 'View photo full screen', hi: 'तस्वीर बड़ी देखें' } as T,
  viewerLabel: { gu: 'તસવીરો, આખા પડદે', en: 'Photos, full screen', hi: 'तस्वीरें, पूरी स्क्रीन पर' } as T,
  sheet: { gu: 'બધી તસવીરો', en: 'All photos', hi: 'सभी तस्वीरें' } as T,
  sheetOpen: { gu: 'બધી તસવીરો એકસાથે જુઓ', en: 'See all the photos at once', hi: 'सभी तस्वीरें एक साथ देखें' } as T,
}

export const LANGS: { code: Lang; short: string; name: string }[] = [
  { code: 'gu', short: 'ગુ', name: 'ગુજરાતી' },
  { code: 'en', short: 'En', name: 'English' },
  { code: 'hi', short: 'हि', name: 'हिन्दी' },
]

export const DOORPOSTS: Record<Lang, [string, string]> = { gu: ['શુભ', 'લાભ'], en: ['Shubh', 'Labh'], hi: ['शुभ', 'लाभ'] }

export const SHORT: Record<EventItem['id'], T> = {
  pithi: { gu: 'પીઠી', en: 'Pithi', hi: 'पीठी' },
  sangeet: { gu: 'સંગીત', en: 'Sangeet', hi: 'संगीत' },
  satak: { gu: 'સાતક', en: 'Satak', hi: 'सातक' },
  lagna: { gu: 'શુભ લગ્ન', en: 'Lagna', hi: 'विवाह' },
}

/** One human line per ceremony, said rather than set (Noto Serif). */
export const HUMAN: Record<EventItem['id'], T> = {
  pithi: { gu: 'પીઠી ચોળાશે, હાસ્ય છલકાશે.', en: 'Turmeric for the couple, laughter for everyone.', hi: 'हल्दी लगेगी, हँसी छलकेगी।' },
  sangeet: { gu: 'પહેલાં વીંટી, પછી આખી રાત સંગીત.', en: 'Rings first, then music all night.', hi: 'पहले अंगूठी, फिर रात भर संगीत।' },
  satak: { gu: 'પહેલું આમંત્રણ ગણપતિ બાપ્પાને.', en: 'The first invitation goes to Ganpati.', hi: 'पहला निमंत्रण गणपति बप्पा को।' },
  lagna: { gu: 'બે હાથ મળશે, બે પરિવાર એક થશે.', en: 'Two hands join, and two families become one.', hi: 'दो हाथ मिलेंगे, दो परिवार एक होंगे।' },
}

const LOOK_NAME: Record<Look, T> = {
  lagna: { gu: 'લગ્ન', en: 'Lagna', hi: 'विवाह' },
  pithi: { gu: 'પીઠી', en: 'Pithi', hi: 'पीठी' },
  sangeet: { gu: 'સંગીત', en: 'Sangeet', hi: 'संगीत' },
  satak: { gu: 'સાતક', en: 'Satak', hi: 'सातक' },
  closing: { gu: 'રિસેપ્શન', en: 'reception', hi: 'रिसेप्शन' },
}

export function coupleAlt(look: Look, lang: Lang) {
  const n = LOOK_NAME[look][lang]
  if (lang === 'gu') return `આરવ અને પ્રિયા, ${n}ના પહેરવેશમાં`
  if (lang === 'hi') return `आरव और प्रिया, ${n} के परिधान में`
  return `Aarav and Priya in their ${n} outfits`
}

export function soloAlt(who: 'groom' | 'bride', lang: Lang) {
  if (lang === 'gu') return who === 'groom' ? 'આરવ, લગ્નના પહેરવેશમાં' : 'પ્રિયા, લગ્નના પહેરવેશમાં'
  if (lang === 'hi') return who === 'groom' ? 'आरव, विवाह के परिधान में' : 'प्रिया, विवाह के परिधान में'
  return who === 'groom' ? 'Aarav in his wedding outfit' : 'Priya in her wedding outfit'
}

export const GALLERY_ALT: Record<'gu' | 'hi', string[]> = {
  gu: [
    'આરવ અને પ્રિયા લગ્નના પહેરવેશમાં, પૂરા કદમાં',
    'હાથ પકડીને ઊભેલાં આરવ અને પ્રિયા',
    'હસતાં પ્રિયા અને આરવ, નજીકથી',
    'તેમના જોડાયેલા હાથ અને ચૂડીઓ',
    'આરવ અને પ્રિયા, વોટરકલર ચિત્ર',
    'પ્રિયાની ઓઢણી અને ઘરેણાં',
    'સાથે ઊભેલાં આરવ અને પ્રિયા',
    'સાફામાં હસતા આરવ',
  ],
  hi: [
    'आरव और प्रिया शादी के परिधान में, पूरी लंबाई',
    'हाथ थामे खड़े आरव और प्रिया',
    'मुस्कुराते प्रिया और आरव, नज़दीक से',
    'उनके जुड़े हाथ और चूड़ियाँ',
    'आरव और प्रिया, वॉटरकलर चित्र',
    'प्रिया का घूँघट और गहने',
    'साथ खड़े आरव और प्रिया',
    'साफ़े में मुस्कुराते आरव',
  ],
}

export function galleryPos(n: number, total: number, lang: Lang) {
  const a = formatDigits(n, lang)
  const b = formatDigits(total, lang)
  if (lang === 'gu') return `તસવીર ${a}, કુલ ${b}`
  if (lang === 'hi') return `तस्वीर ${a}, कुल ${b}`
  return `Photo ${a} of ${b}`
}

export function recapGo(title: string, lang: Lang) {
  if (lang === 'gu') return `${title} પર જાઓ`
  if (lang === 'hi') return `${title} पर जाएं`
  return `Go to ${title}`
}

// ── presentation helpers ───────────────────────────────────────────────────────

/** English strings set in title case or all caps in COPY.en become sentence case (Latin only; the owner may veto). */
export const sentence = (s: string, lang: Lang) => (lang === 'en' ? s.charAt(0) + s.slice(1).toLowerCase() : s)
export const splitDot = (s: string) => s.split(' · ')
export const splitDash = (s: string) => s.split(' — ')
export const dropBrackets = (s: string) => s.replace(/^\(\s*/, '').replace(/\s*\)$/, '')
export const dropLeadDash = (s: string) => s.replace(/^—\s*/, '')
/** ' - ' in an address or venue never ends a line: 'સુરત - ૩૯૫૦૦૭' and 'પાલ - અડાજણ' stay together (no-break spaces). */
export const keep = (s: string) => s.replace(/ - /g, '\u00a0-\u00a0')

/** The family's name as a display word: the last word of the parents' line (પટેલ), as 'પટેલ પરિવાર'. */
export function familyWord(parents: string, lang: Lang): string | null {
  const last = parents.trim().split(/\s+/).pop() ?? ''
  if (!last || /[.&,:]/.test(last) || last.length < 2) return null
  return lang === 'gu' ? `${last} પરિવાર` : lang === 'hi' ? `${last} परिवार` : `The ${last} family`
}
/** 'પૌત્ર: names' or 'Grandson of names' as a relation and the names. */
export function lineageParts(s: string): { label: string; value: string } {
  const i = s.indexOf(':')
  if (i > 0) return { label: s.slice(0, i).trim(), value: s.slice(i + 1).trim() }
  const m = s.match(/^(.*?\bof)\s+(.*)$/)
  return m ? { label: m[1], value: m[2] } : { label: '', value: s }
}
/** 'ગામ: કામરેજ (હાલ: વેસુ, સુરત)', 'Native: Kamrej · Residing: Vesu, Surat' or 'निवास: वेसू, सूरत (मूल: कामरेज)'
 *  as label and value pairs. */
export function placeParts(s: string): { label: string; value: string }[] {
  const parts = s.includes(' · ') ? s.split(' · ') : s.replace(/\)\s*$/, '').split(/\s*\(/)
  return parts.map((p) => {
    const i = p.indexOf(':')
    return i > 0 ? { label: p.slice(0, i).trim(), value: p.slice(i + 1).trim() } : { label: '', value: p.trim() }
  })
}

/** Labels for the Open button and every button that COPY spells in title case. */
export function actions(lang: Lang) {
  const c = COPY[lang]
  return {
    open: sentence(c.actionIdle, lang),
    pending: c.actionPending,
    success: c.actionSuccess,
    calendar: sentence(c.addToCalendar, lang),
    share: sentence(c.shareInvite, lang),
    top: sentence(c.backToTop, lang),
    recap: lang === 'en' ? 'Wedding celebrations' : c.eventsEyebrow,
  }
}

/** The blessing line: English uses firstHeading, because COPY.en.blessing is all caps. Hair spaces inside the dandas. */
export function blessing(lang: Lang) {
  const raw = lang === 'en' ? COPY.en.firstHeading : COPY[lang].blessing
  return raw.replace(/^॥\s*/, '॥ ').replace(/\s*॥$/, ' ॥')
}

/** '10 થી 12 ફેબ્રુઆરી 2027, સુરત' from the first and last event dates. */
export function dateRange(lang: Lang) {
  const c = COPY[lang]
  const days = c.events.map((e) => new Date(e.startISO).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric' }))
  const d1 = formatDigits(days[0], lang)
  const d2 = formatDigits(days[days.length - 1], lang)
  return `${d1} ${UI.rangeTo[lang]} ${d2} ${c.monthYear}, ${c.cityShort}`
}

const LOCALE: Record<Lang, string> = { gu: 'gu-IN', en: 'en-IN', hi: 'hi-IN' }

/** Day of the month (IST) of an ISO time, e.g. 10. */
export function dayOf(iso: string) {
  return Number(new Date(new Date(iso).getTime() + 5.5 * 3600e3).toISOString().slice(8, 10))
}
/** Month name in the page's language, e.g. 'ફેબ્રુઆરી'. */
export function monthOf(iso: string, lang: Lang) {
  try {
    return new Date(iso).toLocaleDateString(LOCALE[lang], { month: 'long', timeZone: 'Asia/Kolkata' })
  } catch {
    return ''
  }
}

/** Weekday of an event in the page's language, e.g. 'બુધવાર'. */
export function weekdayOf(iso: string, lang: Lang) {
  try {
    return new Date(iso).toLocaleDateString(LOCALE[lang], { weekday: 'long', timeZone: 'Asia/Kolkata' })
  } catch {
    return ''
  }
}

// ── countdown ─────────────────────────────────────────────────────────────────

export type Remaining = { d: number; h: number; m: number; s: number }
export type CountState = { kind: 'before'; r: Remaining } | { kind: 'day' } | { kind: 'after' }

const istDay = (t: number) => new Date(t + 5.5 * 3600e3).toISOString().slice(0, 10)

export function countState(target: string, now = Date.now()): CountState {
  const t = new Date(target).getTime()
  if (istDay(now) === istDay(t)) return { kind: 'day' }
  if (now > t) return { kind: 'after' }
  let s = Math.max(0, Math.floor((t - now) / 1000))
  const d = Math.floor(s / 86400)
  s -= d * 86400
  const h = Math.floor(s / 3600)
  s -= h * 3600
  const m = Math.floor(s / 60)
  s -= m * 60
  return { kind: 'before', r: { d, h, m, s } }
}

/** The countdown as a sentence, split into text and number parts so the numbers can sit in digit cells. */
export function countParts(r: Remaining, lang: Lang): (string | { n: string })[] {
  const p2 = (v: number) => formatDigits(String(v).padStart(2, '0'), lang)
  const n = (v: string) => ({ n: v })
  if (lang === 'gu')
    return ['હસ્તમેળાપને હજુ ', n(formatDigits(r.d, lang)), ' દિવસ, ', n(p2(r.h)), ' કલાક, ', n(p2(r.m)), ' મિનિટ અને ', n(p2(r.s)), ' સેકન્ડ બાકી છે.']
  if (lang === 'hi')
    return ['हस्तमेलाप में अभी ', n(formatDigits(r.d, lang)), ' दिन, ', n(p2(r.h)), ' घंटे, ', n(p2(r.m)), ' मिनट और ', n(p2(r.s)), ' सेकंड बाकी हैं।']
  const pr = new Intl.PluralRules('en')
  const u = (v: number, one: string, many: string) => (pr.select(v) === 'one' ? one : many)
  return [
    'The Hastmelap is ',
    n(String(r.d)),
    ` ${u(r.d, 'day', 'days')}, `,
    n(String(r.h).padStart(2, '0')),
    ` ${u(r.h, 'hour', 'hours')}, `,
    n(String(r.m).padStart(2, '0')),
    ` ${u(r.m, 'minute', 'minutes')} and `,
    n(String(r.s).padStart(2, '0')),
    ` ${u(r.s, 'second', 'seconds')} away.`,
  ]
}

/** The same sentence as plain text without seconds, for the once-a-minute live text. Written out (QA 12 Dec: cutting
 *  the seconds out of the full sentence left "… 59 minutes and away" / "મિનિટ અને બાકી છે"). */
export function countSentence(r: Remaining, lang: Lang) {
  const p2 = (v: number) => formatDigits(String(v).padStart(2, '0'), lang)
  if (lang === 'gu') return `હસ્તમેળાપને હજુ ${formatDigits(r.d, lang)} દિવસ, ${p2(r.h)} કલાક અને ${p2(r.m)} મિનિટ બાકી છે.`
  if (lang === 'hi') return `हस्तमेलाप में अभी ${formatDigits(r.d, lang)} दिन, ${p2(r.h)} घंटे और ${p2(r.m)} मिनट बाकी हैं।`
  const pr = new Intl.PluralRules('en')
  const u = (v: number, one: string, many: string) => (pr.select(v) === 'one' ? one : many)
  return `The Hastmelap is ${r.d} ${u(r.d, 'day', 'days')}, ${String(r.h).padStart(2, '0')} ${u(r.h, 'hour', 'hours')} and ${String(r.m).padStart(2, '0')} ${u(r.m, 'minute', 'minutes')} away.`
}
