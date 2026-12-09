import type { LangCode } from '@/components/LanguageSelect'

export interface EventItem {
  id: 'pithi' | 'sangeet' | 'satak' | 'lagna'
  bgImage: string
  dark?: boolean
  badge: string
  title: string
  subtitle: string
  dateLabel: string
  timeLabel: string
  venueName: string
  address: string
  mapUrl: string
  dressCodeLabel: string
  dressCode: string
  startISO: string
  endISO: string
  subTimings?: { label: string; time: string }[]
}

export interface InvitationCopy {
  // Welcome / Seal Screen
  blessing: string
  eyebrow1: string
  groom: string
  conjunction: string
  bride: string
  shlokaLine1: string
  shlokaLine2: string
  dayCaption: string
  weekday: string
  tithi: string
  dayNum: string
  monthYear: string
  venueCaption: string
  cityShort: string
  areaShort: string
  kuldeviFull: string
  actionIdle: string
  actionPending: string
  actionSuccess: string
  guestPrefix: string

  // Floating Navigation & Common Labels
  replayWelcome: string
  scrollHint: string
  openMap: string
  addToCalendar: string
  calendarShort: string
  coupleLine: string
  sangeetEyebrow: string
  lagnaEyebrow: string
  rsvpWhatsapp: string
  shareInvite: string
  sharedToast: string
  backToTop: string

  // Page 1 — Mangalacharan
  firstEyebrow: string
  firstHeading: string
  firstDotDate: string

  // Page 2 — Couple & Families
  coupleEyebrow: string
  coupleHeading: string
  groomPrefix: string
  groomFull: string
  groomParentsLabel: string
  groomParents: string
  groomGrandparents: string
  groomPlace: string
  bridePrefix: string
  brideFull: string
  brideParentsLabel: string
  brideParents: string
  brideGrandparents: string
  bridePlace: string
  coupleClosingLine: string

  // Page 3 — Shubh Din & Countdown
  dateEyebrow: string
  dateHeading: string
  dateTithiFull: string
  dateBigLine: string
  hastmelapNote: string
  countdownUnits: { days: string; hours: string; mins: string; secs: string }
  dayOfMessage: string
  afterMessage: string

  // Pages 4–7 — Events
  eventsEyebrow: string
  events: EventItem[]

  // Page 8 — Family, Mosal & Bal Tahuko
  familyEyebrow: string
  familyHeading: string
  nimantrakTitle: string
  nimantrak: string[]
  darshanabhilashiTitle: string
  darshanabhilashi: string[]
  mosalTitle: string
  mosal: string[]
  tahukoTitle: string
  tahukoMessage: string
  tahukoNames: string

  // Page 9 — Closing & Ashirvad
  closingEyebrow: string
  closingHeading: string
  closingBlessing: string
  closingInvitation: string
  whatsappGreeting: string
  shareTitle: string
  shareText: string
}

export const HASTMELAP_ISO = '2027-02-12T19:00:00+05:30'
export const WHATSAPP_NUMBER = '919876543210'

const GU_DIGITS = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯']
const HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']

export function formatDigits(value: string | number, lang: LangCode): string {
  const str = String(value)
  if (lang === 'gu') return str.replace(/\d/g, (d) => GU_DIGITS[Number(d)])
  if (lang === 'hi') return str.replace(/\d/g, (d) => HI_DIGITS[Number(d)])
  return str
}

export function buildIcsDownload(title: string, startISO: string, endISO: string, location: string, description: string) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shubh Lagna Kankotri//EN',
    'BEGIN:VEVENT',
    `DTSTART:${fmt(startISO)}`,
    `DTEND:${fmt(endISO)}`,
    `SUMMARY:${title}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'shubh-lagna-kankotri.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const COPY: Record<LangCode, InvitationCopy> = {
  gu: {
    blessing: '॥ શ્રી ગણેશાય નમઃ ॥',
    eyebrow1: 'શુભ લગ્ન કંકોત્રી',
    groom: 'આરવ',
    conjunction: 'સંગ',
    bride: 'પ્રિયા',
    shlokaLine1: 'વક્રતુંડ મહાકાય સૂર્યકોટિ સમપ્રભ ।',
    shlokaLine2: 'નિર્વિઘ્નં કુરુ મે દેવ સર્વકાર્યેષુ સર્વદા ॥',
    dayCaption: 'શુભ દિવસ',
    weekday: 'શુક્રવાર',
    tithi: 'મહા સુદ છઠ',
    dayNum: '૧૨',
    monthYear: 'ફેબ્રુઆરી ૨૦૨૭',
    venueCaption: 'શુભ સ્થળ',
    cityShort: 'સુરત',
    areaShort: 'પાલ · અડાજણ',
    kuldeviFull: 'શ્રી ખોડિયાર માતાજીની અસીમ કૃપાથી',
    actionIdle: 'કંકોત્રી ખોલો',
    actionPending: 'ખુલી રહી છે',
    actionSuccess: 'પધારો',
    guestPrefix: 'પ્રિય',

    replayWelcome: 'સ્વાગત',
    scrollHint: 'નીચે સ્ક્રોલ કરો',
    openMap: 'સ્થળ જુઓ',
    addToCalendar: 'કેલેન્ડરમાં ઉમેરો',
    calendarShort: 'કેલેન્ડર',
    coupleLine: 'આરવ અને પ્રિયા',
    sangeetEyebrow: 'શુભ અવસર',
    lagnaEyebrow: 'મુખ્ય પ્રસંગ · વરઘોડો અને હસ્તમેળાપ',
    rsvpWhatsapp: 'WhatsApp પર શુભેચ્છા / RSVP',
    shareInvite: 'કંકોત્રી શેર કરો',
    sharedToast: 'લિંક કોપી થઈ ગઈ!',
    backToTop: 'ઉપર જાઓ',

    firstEyebrow: 'શુભારંભ',
    firstHeading: '॥ શ્રી ગણેશાય નમઃ ॥',
    firstDotDate: '૧૨ · ૦૨ · ૨૦૨૭',

    coupleEyebrow: 'મંગલ પરિણય',
    coupleHeading: 'વર અને વધૂ',
    groomPrefix: 'ચિ.',
    groomFull: 'આરવ',
    groomParentsLabel: 'સુપુત્ર',
    groomParents: 'શ્રી રાજેશભાઈ તથા અ. સૌ. મીનાબેન પટેલ',
    groomGrandparents: 'પૌત્ર: શ્રી પ્રવીણચંદ્રભાઈ તથા શ્રીમતી કમળાબેન પટેલ',
    groomPlace: 'ગામ: કામરેજ (હાલ: વેસુ, સુરત)',
    bridePrefix: 'સૌ. કાં.',
    brideFull: 'પ્રિયા',
    brideParentsLabel: 'સુપુત્રી',
    brideParents: 'શ્રી મહેશભાઈ તથા અ. સૌ. નિતાબેન શાહ',
    brideGrandparents: 'પૌત્રી: શ્રી હસમુખભાઈ તથા શ્રીમતી શારદાબેન શાહ',
    bridePlace: 'ગામ: નવસારી (હાલ: અડાજણ, સુરત)',
    coupleClosingLine: 'આ મંગલ પ્રસંગે આપ સહપરિવાર પધારી નવદંપતીને શુભ આશીર્વાદ આપશોજી.',

    dateEyebrow: 'શુભ મુહૂર્ત',
    dateHeading: 'શુભ લગ્ન દિવસ',
    dateTithiFull: 'વિક્રમ સંવત ૨૦૮૩ · મહા સુદ છઠ',
    dateBigLine: 'શુક્રવાર, ૧૨ ફેબ્રુઆરી ૨૦૨૭',
    hastmelapNote: 'હસ્તમેળાપ · સાંજે ૭:૦૦ કલાકે',
    countdownUnits: { days: 'દિવસ', hours: 'કલાક', mins: 'મિનિટ', secs: 'સેકન્ડ' },
    dayOfMessage: 'આજે શુભ લગ્નનો પાવન દિવસ છે! આપનું હાર્દિક સ્વાગત છે.',
    afterMessage: 'નવદંપતીના સુખી દામ્પત્ય જીવન માટે આપના શુભ આશીર્વાદ બદલ હૃદયપૂર્વક આભાર.',

    eventsEyebrow: 'માંગલિક પ્રસંગો',
    events: [
      {
        id: 'pithi',
        bgImage: './assets/optimized/ceremony_haldi.webp',
        badge: 'પ્રસંગ ૧ · બુધવાર',
        title: 'પીઠી',
        subtitle: '(હલ્દી રસમ)',
        dateLabel: 'તા. ૧૦-૦૨-૨૦૨૭, બુધવાર',
        timeLabel: 'સવારે ૧૦:૦૦ કલાકે',
        venueName: 'શ્રીજી પાર્ટી પ્લોટ — આંગણ લોન',
        address: 'વેસુ કેનાલ રોડ, વેસુ, સુરત - ૩૯૫૦૦૭',
        mapUrl: 'https://maps.google.com/?q=Vesu+Canal+Road+Surat',
        dressCodeLabel: 'પહેરવેશ',
        dressCode: 'પીળો અથવા કેસરી પરંપરાગત પહેરવેશ',
        startISO: '2027-02-10T10:00:00+05:30',
        endISO: '2027-02-10T13:00:00+05:30',
      },
      {
        id: 'sangeet',
        bgImage: './assets/optimized/ceremony_sangeet.webp',
        dark: true,
        badge: 'પ્રસંગ ૨ · બુધવાર રાત્રી',
        title: 'સગાઈ અને સંગીત સંધ્યા',
        subtitle: '(ડીજે નાઈટ)',
        dateLabel: 'તા. ૧૦-૦૨-૨૦૨૭, બુધવાર',
        timeLabel: 'રાત્રે ૮:૦૦ કલાકે',
        venueName: 'રાજવી બેન્ક્વેટ અને ગ્રાન્ડ લોન',
        address: 'ડુમસ રોડ, પીપલોદ, સુરત - ૩૯૫૦૦૭',
        mapUrl: 'https://maps.google.com/?q=Dumas+Road+Piplod+Surat',
        dressCodeLabel: 'પહેરવેશ',
        dressCode: 'ઝગમગતો ઉત્સવી અથવા ઇન્ડો-વેસ્ટર્ન',
        startISO: '2027-02-10T20:00:00+05:30',
        endISO: '2027-02-10T23:30:00+05:30',
      },
      {
        id: 'satak',
        bgImage: './assets/optimized/ceremony_satak.webp',
        badge: 'પ્રસંગ ૩ · ગુરુવાર',
        title: 'સાતક',
        subtitle: '(ગણેશ સ્થાપન તથા ગ્રહશાંતિ)',
        dateLabel: 'તા. ૧૧-૦૨-૨૦૨૭, ગુરુવાર',
        timeLabel: 'સવારે ૯:૩૦ કલાકે',
        venueName: 'અમારા નિવાસસ્થાને — શુભમ બંગલોઝ',
        address: 'પાર્લે પોઈન્ટ પાસે, અઠવાલાઈન્સ, સુરત - ૩૯૫૦૦૭',
        mapUrl: 'https://maps.google.com/?q=Parle+Point+Athwalines+Surat',
        dressCodeLabel: 'પહેરવેશ',
        dressCode: 'પરંપરાગત ભારતીય પહેરવેશ',
        startISO: '2027-02-11T09:30:00+05:30',
        endISO: '2027-02-11T13:00:00+05:30',
      },
      {
        id: 'lagna',
        bgImage: './assets/optimized/ceremony_lagna_conceptA.webp',
        dark: true,
        badge: 'મુખ્ય પ્રસંગ · શુક્રવાર',
        title: 'શુભ લગ્ન',
        subtitle: '(વરઘોડો, હસ્તમેળાપ અને મંગળ ફેરા)',
        dateLabel: 'તા. ૧૨-૦૨-૨૦૨૭',
        timeLabel: 'સાંજે ૫:૩૦ કલાકેથી',
        venueName: 'મંગલમ પેલેસ એન્ડ પાર્ટી પ્લોટ, પાલ - અડાજણ, સુરત',
        address: 'ગૌરવ પથ રોડ, પાલ - અડાજણ, સુરત - ૩૯૫૦૦૯',
        mapUrl: 'https://maps.google.com/?q=Gaurav+Path+Road+Pal+Adajan+Surat',
        dressCodeLabel: 'પહેરવેશ',
        dressCode: 'શાહી પરંપરાગત ગુજરાતી પહેરવેશ',
        startISO: '2027-02-12T17:30:00+05:30',
        endISO: '2027-02-12T22:30:00+05:30',
        subTimings: [
          { label: 'જાન આગમન', time: '૫:૩૦ સાંજે' },
          { label: 'હસ્તમેળાપ', time: '૭:૦૦ સાંજે' },
          { label: 'ભોજન', time: '૭:૩૦ સાંજે' },
          { label: 'વિદાય', time: '૧૦:૩૦ રાત્રે' },
        ],
      },
    ],

    familyEyebrow: 'સ્નેહીજનો',
    familyHeading: 'નિમંત્રક પરિવાર',
    nimantrakTitle: 'નિમંત્રક',
    nimantrak: [
      'શ્રી પ્રવીણચંદ્રભાઈ તથા શ્રીમતી કમળાબેન પટેલ',
      'શ્રી રાજેશભાઈ તથા અ. સૌ. મીનાબેન પટેલ',
    ],
    darshanabhilashiTitle: 'દર્શનાભિલાષી',
    darshanabhilashi: [
      'શ્રી કિરણભાઈ તથા અ. સૌ. હેતલબેન પટેલ',
      'શ્રી નિલેશભાઈ તથા અ. સૌ. પૂજાબેન પટેલ',
      'તથા સમસ્ત પટેલ પરિવાર',
    ],
    mosalTitle: 'મોસાળ પક્ષ',
    mosal: ['શ્રી અશ્વિનભાઈ તથા અ. સૌ. દક્ષાબેન દેસાઈ (સુરત)'],
    tahukoTitle: 'બાળ ટહુકો',
    tahukoMessage: '“અમારા કાકાના લગ્નમાં જલુલ જલુલથી આવજો!”',
    tahukoNames: '— કિયા, વિવાન, આરાધ્યા અને દેવ',

    closingEyebrow: 'સ્નેહભર્યું નિમંત્રણ',
    closingHeading: 'પધારશોજી',
    closingBlessing: 'આપની ઉપસ્થિતિ અને આશીર્વાદ એ જ અમારી અમૂલ્ય ભેટ છે.',
    closingInvitation: 'આ મંગલ પ્રસંગે આપ સહપરિવાર પધારી નવદંપતીને શુભ આશીર્વાદ આપશોજી.',
    whatsappGreeting: 'જય શ્રી ગણેશ! ચિ. આરવ અને સૌ. કાં. પ્રિયાના શુભ લગ્ન માટે હાર્દિક શુભેચ્છાઓ. અમે જરૂરથી પધારીશું!',
    shareTitle: 'શુભ લગ્ન કંકોત્રી · આરવ સંગ પ્રિયા',
    shareText: 'શ્રી ખોડિયાર માતાજીની કૃપાથી ચિ. આરવ અને સૌ. કાં. પ્રિયાના શુભ લગ્ન પ્રસંગે આપ સહપરિવાર પધારશોજી (૧૨ ફેબ્રુઆરી ૨૦૨૭, સુરત).',
  },

  en: {
    blessing: '॥ SHREE GANESHAYA NAMAH ॥',
    eyebrow1: 'ROYAL WEDDING KANKOTRI',
    groom: 'Aarav',
    conjunction: 'weds',
    bride: 'Priya',
    shlokaLine1: 'Vakratunda Mahakaya Suryakoti Samaprabha,',
    shlokaLine2: 'Nirvighnam Kuru Me Deva Sarvakaryeshu Sarvada.',
    dayCaption: 'AUSPICIOUS DAY',
    weekday: 'Friday',
    tithi: 'Maha Sud 6',
    dayNum: '12',
    monthYear: 'February 2027',
    venueCaption: 'VENUE',
    cityShort: 'Surat',
    areaShort: 'Pal · Adajan',
    kuldeviFull: 'With the infinite grace of Maa Khodiyar',
    actionIdle: 'Open Invitation',
    actionPending: 'Opening',
    actionSuccess: 'Welcome',
    guestPrefix: 'Dear',

    replayWelcome: 'Cover',
    scrollHint: 'Scroll down',
    openMap: 'View Venue',
    addToCalendar: 'Add to Calendar',
    calendarShort: 'Calendar',
    coupleLine: 'Aarav & Priya',
    sangeetEyebrow: 'CELEBRATION NIGHT',
    lagnaEyebrow: 'MAIN CEREMONY · BARAAT & HASTMELAP',
    rsvpWhatsapp: 'RSVP on WhatsApp',
    shareInvite: 'Share Invitation',
    sharedToast: 'Invitation link copied!',
    backToTop: 'Back to Top',

    firstEyebrow: 'AUSPICIOUS BEGINNING',
    firstHeading: '॥ Shree Ganeshaya Namah ॥',
    firstDotDate: '12 · 02 · 2027',

    coupleEyebrow: 'THE SACRED UNION',
    coupleHeading: 'Bride & Groom',
    groomPrefix: 'Chi.',
    groomFull: 'Aarav',
    groomParentsLabel: 'Beloved son of',
    groomParents: 'Shri Rajeshbhai & Smt. Meenaben Patel',
    groomGrandparents: 'Grandson of Shri Pravinchandrabhai & Smt. Kamlaben Patel',
    groomPlace: 'Native: Kamrej · Residing: Vesu, Surat',
    bridePrefix: 'Sau. Ka.',
    brideFull: 'Priya',
    brideParentsLabel: 'Beloved daughter of',
    brideParents: 'Shri Maheshbhai & Smt. Nitaben Shah',
    brideGrandparents: 'Granddaughter of Shri Hasmukhbhai & Smt. Shardaben Shah',
    bridePlace: 'Native: Navsari · Residing: Adajan, Surat',
    coupleClosingLine: 'We cordially invite you with your family to grace this joyous occasion and bless the couple.',

    dateEyebrow: 'AUSPICIOUS MUHURAT',
    dateHeading: 'Save the Date',
    dateTithiFull: 'Vikram Samvat 2083 · Maha Sud 6',
    dateBigLine: 'Friday, 12 February 2027',
    hastmelapNote: 'Hastmelap · 7:00 PM IST',
    countdownUnits: { days: 'Days', hours: 'Hours', mins: 'Mins', secs: 'Secs' },
    dayOfMessage: 'Today is the auspicious wedding day! Warmest welcome.',
    afterMessage: 'Thank you wholeheartedly for your blessings on the newlyweds.',

    eventsEyebrow: 'WEDDING CELEBRATIONS',
    events: [
      {
        id: 'pithi',
        bgImage: './assets/optimized/ceremony_haldi.webp',
        badge: 'Event 1 · Wednesday',
        title: 'Pithi Ceremony',
        subtitle: '(Haldi Ritual)',
        dateLabel: '10 February 2027, Wed',
        timeLabel: '10:00 AM onwards',
        venueName: 'Shreeji Party Plot — Aangan Lawn',
        address: 'Vesu Canal Road, Vesu, Surat - 395007',
        mapUrl: 'https://maps.google.com/?q=Vesu+Canal+Road+Surat',
        dressCodeLabel: 'Attire',
        dressCode: 'Yellow or Saffron Traditional Wear',
        startISO: '2027-02-10T10:00:00+05:30',
        endISO: '2027-02-10T13:00:00+05:30',
      },
      {
        id: 'sangeet',
        bgImage: './assets/optimized/ceremony_sangeet.webp',
        dark: true,
        badge: 'Event 2 · Wednesday Evening',
        title: 'Engagement & Sangeet',
        subtitle: '(DJ Night)',
        dateLabel: '10 Feb 2027, Wed',
        timeLabel: '8:00 PM onwards',
        venueName: 'Rajvi Banquet & Grand Lawn',
        address: 'Dumas Road, Piplod, Surat - 395007',
        mapUrl: 'https://maps.google.com/?q=Dumas+Road+Piplod+Surat',
        dressCodeLabel: 'Attire',
        dressCode: 'Festive Glam or Indo-Western',
        startISO: '2027-02-10T20:00:00+05:30',
        endISO: '2027-02-10T23:30:00+05:30',
      },
      {
        id: 'satak',
        bgImage: './assets/optimized/ceremony_satak.webp',
        badge: 'Event 3 · Thursday',
        title: 'Satak & Grahshanti',
        subtitle: '(Ganesh Sthapan)',
        dateLabel: '11 February 2027, Thu',
        timeLabel: '9:30 AM onwards',
        venueName: 'Our Residence — Shubham Bungalows',
        address: 'Near Parle Point, Athwalines, Surat - 395007',
        mapUrl: 'https://maps.google.com/?q=Parle+Point+Athwalines+Surat',
        dressCodeLabel: 'Attire',
        dressCode: 'Traditional Indian Attire',
        startISO: '2027-02-11T09:30:00+05:30',
        endISO: '2027-02-11T13:00:00+05:30',
      },
      {
        id: 'lagna',
        bgImage: './assets/optimized/ceremony_lagna_conceptA.webp',
        dark: true,
        badge: 'Main Ceremony · Friday',
        title: 'Shubh Lagna',
        subtitle: '(Baraat, Hastmelap & Mangal Phera)',
        dateLabel: '12 Feb 2027',
        timeLabel: '5:30 PM onwards',
        venueName: 'Mangalam Palace & Party Plot, Pal - Adajan, Surat',
        address: 'Gaurav Path Road, Pal - Adajan, Surat - 395009',
        mapUrl: 'https://maps.google.com/?q=Gaurav+Path+Road+Pal+Adajan+Surat',
        dressCodeLabel: 'Attire',
        dressCode: 'Royal Traditional Gujarati Wear',
        startISO: '2027-02-12T17:30:00+05:30',
        endISO: '2027-02-12T22:30:00+05:30',
        subTimings: [
          { label: 'Baraat', time: '5:30 PM' },
          { label: 'Hastmelap', time: '7:00 PM' },
          { label: 'Feast', time: '7:30 PM' },
          { label: 'Viday', time: '10:30 PM' },
        ],
      },
    ],

    familyEyebrow: 'WITH LOVE FROM',
    familyHeading: 'Host Families',
    nimantrakTitle: 'Invited By (Nimantrak)',
    nimantrak: [
      'Shri Pravinchandrabhai & Smt. Kamlaben Patel',
      'Shri Rajeshbhai & Smt. Meenaben Patel',
    ],
    darshanabhilashiTitle: 'Awaiting Your Presence',
    darshanabhilashi: [
      'Shri Kiranbhai & Smt. Hetalben Patel',
      'Shri Nileshbhai & Smt. Poojaben Patel',
      '& the entire Patel Family',
    ],
    mosalTitle: 'Maternal Family (Mosal)',
    mosal: ['Shri Ashwinbhai & Smt. Dakshaben Desai (Surat)'],
    tahukoTitle: 'Kids’ Sweet Note',
    tahukoMessage: '“Please definitely come to our uncle’s wedding!”',
    tahukoNames: '— Kiya, Vivaan, Aaradhya & Dev',

    closingEyebrow: 'WARMEST INVITATION',
    closingHeading: 'With Blessings',
    closingBlessing: 'Your gracious presence and heartfelt blessings are the greatest gift to us.',
    closingInvitation: 'Join us with your family as Aarav & Priya begin their journey together.',
    whatsappGreeting: 'Warm wishes to Aarav & Priya! We are delighted to join the wedding celebrations.',
    shareTitle: 'Wedding Invitation · Aarav weds Priya',
    shareText: 'With the blessings of Maa Khodiyar, you are warmly invited to the wedding of Aarav & Priya on 12 February 2027 in Surat.',
  },

  hi: {
    blessing: '॥ श्री गणेशाय नमः ॥',
    eyebrow1: 'शुभ विवाह पत्रिका',
    groom: 'आरव',
    conjunction: 'संग',
    bride: 'प्रिया',
    shlokaLine1: 'वक्रतुंड महाकाय सूर्यकोटि समप्रभ ।',
    shlokaLine2: 'निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
    dayCaption: 'शुभ दिवस',
    weekday: 'शुक्रवार',
    tithi: 'माघ शुक्ल षष्ठी',
    dayNum: '१२',
    monthYear: 'फ़रवरी २०२७',
    venueCaption: 'शुभ स्थल',
    cityShort: 'सूरत',
    areaShort: 'पाल · अडाजण',
    kuldeviFull: 'श्री खोड़ियार माताजी की असीम कृपा से',
    actionIdle: 'निमंत्रण खोलें',
    actionPending: 'खुल रहा है',
    actionSuccess: 'स्वागत है',
    guestPrefix: 'प्रिय',

    replayWelcome: 'स्वागत',
    scrollHint: 'नीचे स्क्रॉल करें',
    openMap: 'स्थान देखें',
    addToCalendar: 'कैलेंडर में जोड़ें',
    calendarShort: 'कैलेंडर',
    coupleLine: 'आरव एवं प्रिया',
    sangeetEyebrow: 'शुभ अवसर',
    lagnaEyebrow: 'मुख्य प्रसंग · बारात एवं हस्तमेलाप',
    rsvpWhatsapp: 'WhatsApp पर RSVP / शुभकामनाएं',
    shareInvite: 'निमंत्रण शेयर करें',
    sharedToast: 'लिंक कॉपी हो गया!',
    backToTop: 'ऊपर जाएं',

    firstEyebrow: 'शुभारंभ',
    firstHeading: '॥ श्री गणेशाय नमः ॥',
    firstDotDate: '१२ · ०२ · २०२७',

    coupleEyebrow: 'मंगल परिणय',
    coupleHeading: 'वर एवं वधू',
    groomPrefix: 'चि.',
    groomFull: 'आरव',
    groomParentsLabel: 'सुपुत्र',
    groomParents: 'श्री राजेशभाई एवं श्रीमती मीनाबेन पटेल',
    groomGrandparents: 'पौत्र: श्री प्रवीणचंद्रभाई एवं श्रीमती कमलाबेन पटेल',
    groomPlace: 'निवास: वेसू, सूरत (मूल: कामरेज)',
    bridePrefix: 'सौ. कां.',
    brideFull: 'प्रिया',
    brideParentsLabel: 'सुपुत्री',
    brideParents: 'श्री महेशभाई एवं श्रीमती नीताबेन शाह',
    brideGrandparents: 'पौत्री: श्री हसमुखभाई एवं श्रीमती शारदाबेन शाह',
    bridePlace: 'निवास: अडाजण, सूरत (मूल: नवसारी)',
    coupleClosingLine: 'इस मंगल प्रसंग पर सपरिवार पधारकर नवदंपति को शुभाशीर्वाद प्रदान करें।',

    dateEyebrow: 'शुभ मुहूर्त',
    dateHeading: 'शुभ विवाह दिवस',
    dateTithiFull: 'विक्रम संवत २०८३ · माघ शुक्ल षष्ठी',
    dateBigLine: 'शुक्रवार, १२ फ़रवरी २०२७',
    hastmelapNote: 'हस्तमेलाप · सायं ७:०० बजे',
    countdownUnits: { days: 'दिन', hours: 'घंटे', mins: 'मिनट', secs: 'सेकंड' },
    dayOfMessage: 'आज शुभ विवाह का पावन दिवस है! आपका हार्दिक स्वागत है।',
    afterMessage: 'नवदंपति के सुखी वैवाहिक जीवन हेतु आपके आशीर्वाद के लिए हृदय से धन्यवाद।',

    eventsEyebrow: 'मांगलिक कार्यक्रम',
    events: [
      {
        id: 'pithi',
        bgImage: './assets/optimized/ceremony_haldi.webp',
        badge: 'कार्यक्रम १ · बुधवार',
        title: 'पीठी',
        subtitle: '(हल्दी रस्म)',
        dateLabel: '१० फ़रवरी २०२७, बुधवार',
        timeLabel: 'प्रातः १०:०० बजे',
        venueName: 'श्रीजी पार्टी प्लॉट — आंगन लॉन',
        address: 'वेसू कैनाल रोड, वेसू, सूरत - ३९५००७',
        mapUrl: 'https://maps.google.com/?q=Vesu+Canal+Road+Surat',
        dressCodeLabel: 'परिधान',
        dressCode: 'पीला अथवा केसरिया पारंपरिक परिधान',
        startISO: '2027-02-10T10:00:00+05:30',
        endISO: '2027-02-10T13:00:00+05:30',
      },
      {
        id: 'sangeet',
        bgImage: './assets/optimized/ceremony_sangeet.webp',
        dark: true,
        badge: 'कार्यक्रम २ · बुधवार संध्या',
        title: 'सगाई एवं संगीत संध्या',
        subtitle: '(डीजे नाइट)',
        dateLabel: '१० फ़रवरी २०२७, बुधवार',
        timeLabel: 'रात्रि ८:०० बजे',
        venueName: 'राजवी बैंक्वेट एवं ग्रैंड लॉन',
        address: 'डुमस रोड, पीपलोद, सूरत - ३९५००७',
        mapUrl: 'https://maps.google.com/?q=Dumas+Road+Piplod+Surat',
        dressCodeLabel: 'परिधान',
        dressCode: 'उत्सवी या इंडो-वेस्टर्न परिधान',
        startISO: '2027-02-10T20:00:00+05:30',
        endISO: '2027-02-10T23:30:00+05:30',
      },
      {
        id: 'satak',
        bgImage: './assets/optimized/ceremony_satak.webp',
        badge: 'कार्यक्रम ३ · गुरुवार',
        title: 'सातक',
        subtitle: '(गणेश स्थापन एवं ग्रहशांति)',
        dateLabel: '११ फ़रवरी २०२७, गुरुवार',
        timeLabel: 'प्रातः ९:३० बजे',
        venueName: 'हमारा निवास — शुभम बंगलोज़',
        address: 'पार्ले पॉइंट के पास, अठवालाइंस, सूरत - ३९५००७',
        mapUrl: 'https://maps.google.com/?q=Parle+Point+Athwalines+Surat',
        dressCodeLabel: 'परिधान',
        dressCode: 'पारंपरिक भारतीय परिधान',
        startISO: '2027-02-11T09:30:00+05:30',
        endISO: '2027-02-11T13:00:00+05:30',
      },
      {
        id: 'lagna',
        bgImage: './assets/optimized/ceremony_lagna_conceptA.webp',
        dark: true,
        badge: 'मुख्य कार्यक्रम · शुक्रवार',
        title: 'शुभ विवाह',
        subtitle: '(बारात, हस्तमेलाप एवं मंगल फेरे)',
        dateLabel: '१२ फ़रवरी २०२७',
        timeLabel: 'सायं ५:३० बजे से',
        venueName: 'मंगलम पैलेस एंड पार्टी प्लॉट, पाल - अडाजण, सूरत',
        address: 'गौरव पथ रोड, पाल - अडाजण, सूरत - ३९५००९',
        mapUrl: 'https://maps.google.com/?q=Gaurav+Path+Road+Pal+Adajan+Surat',
        dressCodeLabel: 'परिधान',
        dressCode: 'शाही पारंपरिक गुजराती परिधान',
        startISO: '2027-02-12T17:30:00+05:30',
        endISO: '2027-02-12T22:30:00+05:30',
        subTimings: [
          { label: 'बारात', time: '५:३० सायं' },
          { label: 'हस्तमेलाप', time: '७:०० सायं' },
          { label: 'भोजन', time: '७:३० सायं' },
          { label: 'विदाई', time: '१०:३० रात्रि' },
        ],
      },
    ],

    familyEyebrow: 'स्नेहीजन',
    familyHeading: 'निमंत्रक परिवार',
    nimantrakTitle: 'निमंत्रक',
    nimantrak: [
      'श्री प्रवीणचंद्रभाई एवं श्रीमती कमलाबेन पटेल',
      'श्री राजेशभाई एवं श्रीमती मीनाबेन पटेल',
    ],
    darshanabhilashiTitle: 'दर्शनाभिलाषी',
    darshanabhilashi: [
      'श्री किरणभाई एवं श्रीमती हेतलबेन पटेल',
      'श्री नीलेशभाई एवं श्रीमती पूजाबेन पटेल',
      'एवं समस्त पटेल परिवार',
    ],
    mosalTitle: 'ननिहाल पक्ष (मोसाल)',
    mosal: ['श्री अश्विनभाई एवं श्रीमती दक्षाबेन देसाई (सूरत)'],
    tahukoTitle: 'बाल मनुहार',
    tahukoMessage: '“हमारे चाचा की शादी में जलूल-जलूल आइएगा!”',
    tahukoNames: '— किया, विवान, आराध्या एवं देव',

    closingEyebrow: 'स्नेहपूर्ण आमंत्रण',
    closingHeading: 'सपरिवार पधारें',
    closingBlessing: 'आपकी गरिमामयी उपस्थिति और आशीर्वाद ही हमारे लिए अमूल्य उपहार है।',
    closingInvitation: 'इस पावन अवसर पर पधारकर नवदंपति को शुभाशीर्वाद दें।',
    whatsappGreeting: 'जय श्री गणेश! चि. आरव और सौ. कां. प्रिया के शुभ विवाह की हार्दिक शुभकामनाएं। हम सपरिवार अवश्य पधारेंगे!',
    shareTitle: 'शुभ विवाह निमंत्रण · आरव संग प्रिया',
    shareText: 'श्री खोड़ियार माताजी की कृपा से चि. आरव एवं सौ. कां. प्रिया के शुभ विवाह में सपरिवार पधारें (१२ फ़रवरी २०२७, सूरत)।',
  },
}
