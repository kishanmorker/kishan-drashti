// Fitted display type (spec 2.2): ceremony titles 44-64 px (40-56 at 360) by their widest line, the intro names
// 72-96 px (64-80) within 300 px (260). Measured once per language with a hidden DOM probe that carries the same
// classes (so the variable font's width axis and the English serif are measured exactly), never per frame.
import type { LangCode } from '@/components/LanguageSelect'

let probeEl: HTMLSpanElement | null = null
function probe(cls: string, size: number, text: string): number {
  if (!probeEl) {
    probeEl = document.createElement('span')
    probeEl.setAttribute('aria-hidden', 'true')
    probeEl.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;'
    document.body.appendChild(probeEl)
  }
  probeEl.className = cls
  probeEl.style.setProperty('--fs', `${size}px`)
  probeEl.style.fontSize = `${size}px`
  probeEl.textContent = text
  return probeEl.getBoundingClientRect().width
}

/** Fits one title: a single line when it sets at `oneMin` px or larger, otherwise two balanced lines. */
export function fitTitle(el: HTMLElement, max: number, min: number, maxW: number, oneMin: number) {
  const en = document.documentElement.lang === 'en'
  const lines = [...el.children].map((c) => (c.textContent ?? '').trim())
  const k = en ? 1.08 : 1
  const one = probe('t-title', max * k, lines.join(' '))
  let fs = one > 0 ? Math.min(max, (max * maxW) / one) : max
  let n = 1
  if (lines.length > 1 && fs < oneMin) {
    let widest = 0
    for (const l of lines) widest = Math.max(widest, probe('t-title', max * k, l))
    fs = widest > 0 ? Math.min(max, (max * maxW) / widest) : max
    n = 2
  }
  el.dataset.lines = String(n)
  el.style.setProperty('--fs', `${Math.max(min, fs).toFixed(1)}px`)
}

export function fitAll() {
  const W = document.documentElement.clientWidth || innerWidth
  const small = W < 380
  document.querySelectorAll<HTMLElement>('[data-fit="title"]').forEach((el) => {
    if (el.closest('.sheet')) fitTitle(el, small ? 40 : 44, 30, Math.min(W - 64, 420), small ? 34 : 38)
    else fitTitle(el, small ? 56 : 64, small ? 40 : 44, Math.min(W - 80, 440), small ? 46 : 52)
  })
  document.querySelectorAll<HTMLElement>('[data-fit="close"]').forEach((el) => {
    const max = small ? 56 : 64
    const k = document.documentElement.lang === 'en' ? 1.08 : 1
    const w = probe('t-close', max * k, el.textContent ?? '')
    const fs = w > 0 ? Math.max(40, Math.min(max, (max * Math.min(W - 80, 440)) / w)) : max
    el.style.setProperty('--fs', `${fs.toFixed(1)}px`)
  })
  document.querySelectorAll<HTMLElement>('[data-fit="lead"]').forEach((el) => {
    const max = small ? 80 : 96
    const min = small ? 64 : 72
    const maxW = small ? 260 : 300
    const w = probe('t-lead', max, el.textContent ?? '')
    const fs = w > 0 ? Math.max(min, Math.min(max, (max * maxW) / w)) : max
    el.style.setProperty('--fs', `${fs.toFixed(1)}px`)
  })
}

/** Loads the faces the page needs for a language (Anek Devanagari is injected on the first switch to Hindi). */
export async function loadFonts(lang: LangCode, timeout = 1500): Promise<void> {
  if (lang === 'hi' && !document.querySelector('link[data-anek-deva]')) {
    const l = document.createElement('link')
    l.rel = 'stylesheet'
    l.href = 'https://fonts.googleapis.com/css2?family=Anek+Devanagari:wdth,wght@75..125,100..800&display=swap'
    l.setAttribute('data-anek-deva', '')
    document.head.appendChild(l)
    await new Promise((r) => {
      l.onload = r
      l.onerror = r
      setTimeout(r, timeout)
    })
  }
  const fam = lang === 'hi' ? 'Anek Devanagari' : 'Anek Gujarati'
  const sample = lang === 'hi' ? 'आरव संग प्रिया' : lang === 'en' ? 'Aarav weds Priya' : 'આરવ સંગ પ્રિયા'
  const jobs = [
    document.fonts.load(`280 52px "${fam}"`, sample),
    document.fonts.load(`430 18px "${fam}"`, sample),
    document.fonts.load(`560 18px "${fam}"`, sample),
    document.fonts.load(`italic 22px "Instrument Serif"`, 'Aarav & Priya'),
  ]
  if (lang === 'en') jobs.push(document.fonts.load(`56px "Instrument Serif"`, 'Aarav weds Priya'))
  await Promise.race([Promise.all(jobs).catch(() => {}), new Promise((r) => setTimeout(r, timeout))])
}
