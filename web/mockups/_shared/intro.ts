// Content for the groom's and bride's introduction screens (owner, 11 Dec 2026): a cinematic "introducing" moment for
// each of them, with profession, hobbies and personality. Names come from COPY (placeholders Aarav & Priya); the
// profession, hobbies and personality are the real couple's, as the owner described them. Gujarati is primary.
import { COPY } from '@/data/invitationData'
import type { LangCode } from '@/components/LanguageSelect'
import { asset, COUPLE_STYLE } from './kit'

export interface PersonIntro {
  /** First name, from COPY (placeholder). */
  name: string
  /** Honorific used on the invitation (ચિ. / સૌ. કાં.). */
  prefix: string
  /** What they do, as a short title. */
  profession: string
  /** One cinematic line that sums them up (use it as the character's logline). */
  logline: string
  /** Hobbies as short tags. */
  hobbies: string[]
  /** Personality as short, warm, slightly playful traits (the owner's own words, softened for guests). */
  traits: string[]
  /** Solo cutout of this person (cropped from the couple image of the current style), transparent WebP. */
  image: string
}

export interface IntroCopy {
  /** Title for the pair of screens, e.g. "Meet the couple". */
  heading: string
  /** Small labels, only if the design needs them (prefer showing the content without labels). */
  labels: { profession: string; hobbies: string; traits: string; groom: string; bride: string }
  groom: PersonIntro
  bride: PersonIntro
}

const SOLO = (who: 'groom' | 'bride') => asset(`solo_s${COUPLE_STYLE}_${who}.webp`)

export const INTRO: Record<LangCode, IntroCopy> = {
  gu: {
    heading: 'મળો વર-કન્યાને',
    labels: { profession: 'વ્યવસાય', hobbies: 'શોખ', traits: 'સ્વભાવ', groom: 'વરરાજા', bride: 'કન્યા' },
    groom: {
      name: COPY.gu.groom,
      prefix: COPY.gu.groomPrefix,
      profession: 'સોફ્ટવેર ડેવલપર',
      logline: 'દિવસે કોડ લખે, રાત્રે સ્કેચ બનાવે, અને સૌથી સરસ ગીતો બાથરૂમમાં ગાય.',
      hobbies: ['ફિલ્મો અને વેબ સિરીઝ', 'પ્રવાસ', 'સંગીત', 'બાથરૂમ સિંગિંગ', 'સ્કેચિંગ'],
      traits: [
        'શાંત, પણ છંછેડો તો થોડો ગુસ્સો',
        'રમૂજી અને હંમેશા હસતો',
        'ભરપૂર ઊર્જા, બસ સવારે નહીં',
        'રાતનો જીવ',
        'થોડો અંતર્મુખી, છતાં વાતોડિયો',
        'વધારે વિચારનાર',
        'ખૂબ કાળજી રાખનાર અને દયાળુ',
      ],
      image: SOLO('groom'),
    },
    bride: {
      name: COPY.gu.bride,
      prefix: COPY.gu.bridePrefix,
      profession: 'MBBS ડૉક્ટર',
      logline: 'દિવસે દર્દીઓની સંભાળ, બાકીનો સમય પુસ્તકો, સંગીત અને ચિત્રો સાથે.',
      hobbies: ['વાંચન', 'સંગીત', 'ગાયન', 'કળા અને ચિત્રકામ'],
      traits: [
        'શાંત, પણ ગુસ્સો નાક પર',
        'ગંભીર અને સમજદાર',
        'અંતર્મુખી, પણ પોતાનાં લોકો સાથે ખૂબ વાતોડી',
        'સવારની વ્યક્તિ નથી, પણ જરૂર પડે તો સમયસર તૈયાર',
        'સમયની પાક્કી',
        'પોતાનાં કામમાં છેલ્લી ઘડી સુધી આળસ',
      ],
      image: SOLO('bride'),
    },
  },
  en: {
    heading: 'Meet the couple',
    labels: { profession: 'Profession', hobbies: 'Hobbies', traits: 'Personality', groom: 'The groom', bride: 'The bride' },
    groom: {
      name: COPY.en.groom,
      prefix: COPY.en.groomPrefix,
      profession: 'Software developer',
      logline: 'Writes code by day, sketches by night, and saves his best songs for the bathroom.',
      hobbies: ['Movies and web series', 'Travelling', 'Music', 'Bathroom singing', 'Sketching'],
      traits: [
        'Calm, until provoked',
        'Funny, always smiling',
        'Full of energy, except in the morning',
        'Night owl',
        'A little introverted, yet talkative',
        'Overthinker',
        'Over-caring and kind',
      ],
      image: SOLO('groom'),
    },
    bride: {
      name: COPY.en.bride,
      prefix: COPY.en.bridePrefix,
      profession: 'Doctor (MBBS)',
      logline: 'Looks after her patients by day, and spends the rest with books, music and her sketchbook.',
      hobbies: ['Reading', 'Music', 'Singing', 'Art and drawing'],
      traits: [
        'Calm, but quick to anger',
        'Serious and understanding',
        'Introverted, yet a chatterbox with her people',
        'Not a morning person, yet ready on time when it matters',
        'Always punctual',
        'Leaves her own chores to the very last minute',
      ],
      image: SOLO('bride'),
    },
  },
  hi: {
    heading: 'मिलिए वर-वधू से',
    labels: { profession: 'पेशा', hobbies: 'शौक़', traits: 'स्वभाव', groom: 'दूल्हा', bride: 'दुल्हन' },
    groom: {
      name: COPY.hi.groom,
      prefix: COPY.hi.groomPrefix,
      profession: 'सॉफ़्टवेयर डेवलपर',
      logline: 'दिन में कोड लिखते हैं, रात में स्केच बनाते हैं, और सबसे अच्छे गाने बाथरूम में गाते हैं।',
      hobbies: ['फ़िल्में और वेब सीरीज़', 'घूमना', 'संगीत', 'बाथरूम सिंगिंग', 'स्केचिंग'],
      traits: [
        'शांत, पर छेड़ो तो थोड़ा ग़ुस्सा',
        'मज़ाकिया और हमेशा मुस्कुराते',
        'भरपूर एनर्जी, बस सुबह नहीं',
        'रात के उल्लू',
        'थोड़े इंट्रोवर्ट, फिर भी बातूनी',
        'ज़्यादा सोचने वाले',
        'बहुत ख़याल रखने वाले और दयालु',
      ],
      image: SOLO('groom'),
    },
    bride: {
      name: COPY.hi.bride,
      prefix: COPY.hi.bridePrefix,
      profession: 'MBBS डॉक्टर',
      logline: 'दिन में मरीज़ों की देखभाल, बाक़ी वक़्त किताबें, संगीत और चित्र।',
      hobbies: ['पढ़ना', 'संगीत', 'गाना', 'कला और चित्रकारी'],
      traits: [
        'शांत, पर ग़ुस्सा नाक पर',
        'गंभीर और समझदार',
        'इंट्रोवर्ट, पर अपनों के साथ खूब बातूनी',
        'सुबह की इंसान नहीं, पर ज़रूरत हो तो समय पर तैयार',
        'समय की पक्की',
        'अपने कामों को आख़िरी पल तक टालने वाली',
      ],
      image: SOLO('bride'),
    },
  },
}
