// Owner-art slots: empty by default. To fill one, put the transparent WebP (in the chosen new style) in
// web/public/mockup-assets/a-fusion/slots/ and write its file name here. `?slots=1` outlines every slot with its id.
// Boxes, layers and motion are listed in NOTES.md. Edge slots are the nearest layer: cropped by the frame,
// entering with their chapter's residue accents and leaving at 1.6x scroll speed.
export const SLOTS: Record<string, string | null> = {
  'slot.cover.ganesh': null, // Mangalacharan, centred above the blessing, <= 18svh tall (ganesh_idol.webp)
  'slot.pithi.edge': null, // Pithi, bottom-left, cropped 24% by the frame, 30vw (haldi_bowl.webp)
  'slot.sangeet.edge': null, // Sangeet, bottom-right, cropped 30%, 34vw (dhol.webp)
  'slot.satak.edge': null, // Satak, bottom-left, 28vw (kalash.webp)
  'slot.satak.ganesh': null, // Satak, bottom-right, 24vw (ganesh_idol.webp)
  'slot.lagna.toran': null, // Lagna, full width at the top edge, <= 14svh, replaces the zig-zag (toran_marigold.webp)
  'slot.lagna.edge': null, // Lagna, right edge, cropped, 30vw (shehnai.webp)
  'slot.closing.edge': null, // Closing, bottom-left, 28vw (kalash.webp or a new-style diya)
}
