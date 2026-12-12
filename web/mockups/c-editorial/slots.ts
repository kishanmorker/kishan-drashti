// Owner slots (spec 9): empty by default; none is needed for the design to work. Drop a URL in (for example
// asset('c-editorial/ganesh.webp')) and the design uses it. `?slots=1` outlines where each one would sit.
export const SLOTS: {
  /** A small Ganesh idol in the new art style, transparent, shown at 72 px above the Mangalacharan dot. */
  ganesh: string | null
  /** A 4:5 close-up of the joined hands (mehndi, bangles) in the Lagna outfits, under the countdown column. */
  hands: string | null
  /** One spot object per ceremony (haldi bowl, dhol, kalash, shehnai), at most 88 px, at the foot of the column. */
  spot: { pithi: string | null; sangeet: string | null; satak: string | null; lagna: string | null }
  /** A tileable 1024 px paper texture in the owner's style, multiplied at 4% over porcelain. */
  paper: string | null
  /** A licensed 60-90 s shehnai or santoor loop (fetched only after the tap, with sound on, never on Save-Data). */
  music: string | null
} = {
  ganesh: null,
  hands: null,
  spot: { pithi: null, sangeet: null, satak: null, lagna: null },
  paper: null,
  music: null,
}

export const SHOW_SLOTS = (() => {
  try {
    return new URLSearchParams(location.search).get('slots') === '1'
  } catch {
    return false
  }
})()

/** Dashed outline for an empty slot when ?slots=1 (a development aid; never shown otherwise). */
export function slotStyle(w: number, h: number): Record<string, string | number> {
  return { width: w, height: h, outline: '1.5px dashed #C80E36', outlineOffset: -1, font: '500 12px/1.3 system-ui', color: '#C80E36', padding: 4, boxSizing: 'border-box' }
}
