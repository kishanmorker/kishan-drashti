// The display voice for the kept sweep's pictures. The sweep paints the welcome (the press's bend) and the cover (the
// wave's band) with dom-snapshot, which sets a canvas font from weight, size and family only: no font-stretch and
// no variation axes. The names (wght 780, wdth 118) were painted at wdth 100, 16% narrower, so they visibly shrank
// as the bend took over (snap check, 12 Dec). These faces are the same Google Fonts files with both axes pinned in
// their descriptors: Chrome clamps any request to a face's range and sets the axes from it, so a canvas asking for
// "780 ... 'Anek Gujarati Display'" draws exactly what the page shows (measured: 267.76 px against 267.77 px).
// In the page they look the same as the plain family at 780 / 118; if this never loads, the stack falls back to it.

export const DISPLAY_FAMILIES = ['Anek Gujarati Display', 'Anek Devanagari Display']

let started = false

export function registerDisplayFaces(): void {
  if (started || typeof FontFace === 'undefined' || !document.fonts) return
  started = true
  const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis.com"]')
  if (!link) return
  // The stylesheet's response varies on Sec-Fetch-Dest/Mode, and the HTTP cache keeps one variant per URL: fetching
  // the link's own URL from script replaced the stylesheet's cached copy, so the next visit waited on the network for
  // its render-blocking CSS (4.3 s blank in a test). The same families in the other order are the same faces at
  // another URL, with a cache entry of their own.
  const url = new URL(link.href)
  const fams = url.searchParams.getAll('family')
  url.searchParams.delete('family')
  for (const f of [...fams].reverse()) url.searchParams.append('family', f)
  if (url.href === link.href) return
  fetch(url.href, { priority: 'low' } as RequestInit)
    .then((r) => (r.ok ? r.text() : ''))
    .then((css) => {
      for (const m of css.matchAll(/@font-face\s*{([^}]*)}/g)) {
        const body = m[1]
        const fam = /font-family:\s*'([^']+)'/.exec(body)?.[1]
        const src = /src:\s*(url\([^)]+\)\s*format\([^)]+\))/.exec(body)?.[1]
        const range = /unicode-range:\s*([^;]+);/.exec(body)?.[1]
        if (!fam || !src || !DISPLAY_FAMILIES.includes(`${fam} Display`)) continue
        // loaded lazily, by the first text that asks for it (the welcome's names, at once)
        document.fonts.add(new FontFace(`${fam} Display`, src, { weight: '780', stretch: '118%', unicodeRange: range, display: 'swap' }))
      }
    })
    .catch(() => {
      /* the plain family at 780 / 118 stays in the stack */
    })
}
