// Odometer digits (spec 12 `roll`): each digit sits in a fixed-width slot measured from the widest digit of the
// script, and rolls (320 ms) only when it changes. Reduced motion swaps the digit.
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatDigits } from '@/data/invitationData'
import { measure, type Fam } from './fit'
import type { Lang } from '../copy'

function useSlot(lang: Lang, fam: Fam, weight: number) {
  return useMemo(() => {
    let w = 0
    for (let d = 0; d < 10; d++) w = Math.max(w, measure(formatDigits(d, lang), fam, weight, weight === 800 ? 'expanded' : 'semi-expanded').adv)
    return w / 100
  }, [lang, fam, weight])
}

function Digit({ ch, slot, roll }: { ch: string; slot: number; roll: boolean }) {
  const [pair, setPair] = useState<[string, string]>([ch, ch])
  const strip = useRef<HTMLSpanElement>(null)
  if (pair[1] !== ch) setPair([pair[1], ch])
  useLayoutEffect(() => {
    const el = strip.current
    if (!el) return
    el.getAnimations().forEach((a) => a.cancel())
    if (pair[0] === pair[1] || !roll) return
    el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-50%)' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' })
  }, [pair, roll])
  return (
    <span style={{ display: 'inline-block', width: `${slot}em`, height: '1.3em', overflow: 'hidden', verticalAlign: 'middle', textAlign: 'center' }}>
      <span ref={strip} style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ height: '1.3em', lineHeight: '1.3em' }}>{roll ? pair[0] : ch}</span>
        <span style={{ height: '1.3em', lineHeight: '1.3em' }}>{pair[1]}</span>
      </span>
    </span>
  )
}

/** fixed: every slot as wide as the widest digit (no jitter while seconds change); otherwise each digit's own width. */
export function Digits({ value, lang, fam, weight = 700, roll = true, pad = 0, fixed = true }: { value: number; lang: Lang; fam: Fam; weight?: number; roll?: boolean; pad?: number; fixed?: boolean }) {
  const slot = useSlot(lang, fam, weight)
  const s = formatDigits(String(value).padStart(pad, '0'), lang)
  const own = (c: string) => measure(c, fam, weight, weight === 800 ? 'expanded' : 'semi-expanded').adv / 100
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', lineHeight: 1 }} aria-hidden="true">
      {Array.from(s).map((c, i) => (
        // keyed by language too: a language switch sets the digits afresh instead of rolling every one of them from the
        // old script (stage 2 QA: the strip's hidden half kept the old script's digit, `૨` on the English page)
        <Digit key={`${lang}-${s.length - i}`} ch={c} slot={fixed ? slot : own(c)} roll={roll} />
      ))}
    </span>
  )
}
