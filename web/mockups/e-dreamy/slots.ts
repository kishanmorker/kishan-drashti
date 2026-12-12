// Owner slots for new-style art (spec 9). Every source is empty today, so nothing 404s; `?slots=1` outlines the
// edge slots with dashed boxes and their ids. To fill one, put the file in public/mockup-assets/e-dreamy/ and set
// its `src` here to asset('e-dreamy/<file>'). The old painted-miniature images are never used.
export interface Slot {
  id: string
  /** where it appears (for NOTES.md and the ?slots=1 outline) */
  where: string
  /** asset() URL, or '' while the owner's art does not exist */
  src: string
  /** CSS placement of the edge slots (fixed, cropped by the frame); null for stage slots */
  box: { left?: string; right?: string; top?: string; bottom?: string; width: string; height: string } | null
  /** the chapter whose world it belongs to */
  chapter: 'mangal' | 'pithi' | 'sangeet' | 'satak' | 'lagna' | 'closing' | 'all'
}

export const SLOTS: Slot[] = [
  { id: 'ganesh', where: 'Mangalacharan: replaces the core of the first light, 96-120 px tall', src: '', box: { left: 'calc(50% - 54px)', top: 'calc(var(--first-light-y, 176px) - 54px)', width: '108px', height: '108px' }, chapter: 'mangal' },
  { id: 'haldi', where: 'Pithi: a brass bowl of haldi with marigold petals, lower left on the mist, 30vw, cropped 24%', src: '', box: { left: '-7vw', bottom: '-4svh', width: '30vw', height: '30vw' }, chapter: 'pithi' },
  { id: 'sangeet', where: 'Sangeet: a dhol or a shehnai at the right edge, 34vw, cropped 30%', src: '', box: { right: '-10vw', top: '44svh', width: '34vw', height: '40svh' }, chapter: 'sangeet' },
  { id: 'kalash', where: 'Satak: a brass kalash at the lower-left edge, up to 30svh, cropped, nearest layer', src: '', box: { left: '-8vw', bottom: '-6svh', width: '32vw', height: '30svh' }, chapter: 'satak' },
  { id: 'toran', where: 'Lagna: a marigold-and-mango-leaf toran hanging up to 12svh into the top edge, behind the pills', src: '', box: { left: '0', top: '0', width: '100vw', height: '12svh' }, chapter: 'lagna' },
  { id: 'petals', where: 'Every veil: a sprite sheet of 8-16 real petals riding the veil wake', src: '', box: null, chapter: 'all' },
  { id: 'silk', where: 'Every veil: a grayscale tileable 512x512 sheer silk that replaces the procedural folds', src: '', box: null, chapter: 'all' },
  { id: 'lantern', where: 'Closing: a sky-lantern sprite in 3 sizes that replaces the glows', src: '', box: null, chapter: 'closing' },
  { id: 'plate.<world>', where: 'Any world: an optional soft backdrop, always defocused, at most 45% presence', src: '', box: null, chapter: 'all' },
  { id: 'music', where: 'Sound: a shehnai or santoor loop, fetched only after a tap with sound on, never on Save-Data', src: '', box: null, chapter: 'all' },
]

export const EDGE_SLOTS = SLOTS.filter((s) => s.box)
