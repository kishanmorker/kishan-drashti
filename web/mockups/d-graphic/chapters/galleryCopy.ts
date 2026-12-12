// Gallery-only strings (proposed, like copy.ts): the carousel's role description is spoken by screen readers, so it is
// set in the page's language (QA: the English "carousel" and "slide" leaked into the Gujarati and Hindi pages).
import type { Lang } from '../copy'

export const GALLERY_COPY: Record<Lang, { carousel: string }> = {
  gu: { carousel: 'તસવીરોની પટ્ટી' },
  en: { carousel: 'carousel' },
  hi: { carousel: 'तस्वीरों की पट्टी' },
}
