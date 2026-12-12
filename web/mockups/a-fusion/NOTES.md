# A · Fusion: notes

A modern kankotri printed in two inks per world, on one fixed stage. The couple holds the centre line, standing slightly low. The ceremony's name is printed huge behind their heads in Anek Gujarati. Each ceremony opens from behind the couple through its craft pattern: jaali, bandhani, torn kankotri paper, gharchola. Then their clothes change outward from their joined hands in one brush-streaked wave, along a brass line with a soft warm glow that throws off haldi and kumkum flecks; a light haptic tick marks each completed change. Tradition sits only in the transitions and at the screen edges: kanku dabs, toran zig-zags, jaali, bandhani dots, શુભ / લાભ.

Open it at `http://127.0.0.1:8771/mockups/a-fusion/` (port 8771 is the shared dev server).

## How it is built

- `story.ts` is the score: chapters, lengths, rests, camera poses, outfit changes and world reveals.
- `clock.ts` is the one clock. It reads `scrollY` once per frame and writes the DOM and the canvas, then sleeps when scrolling stops.
- `stage/Stage.ts` is the only canvas: raw WebGL2, rendered on demand. `stage/glsl.ts` holds the shaders: the couple pass, the world pass and the haldi and kumkum flecks (tiers 1 and 2).
- `stage/Fallback.ts` covers the no-WebGL case and the moments before the hand-off: two stacked `<img>` and a circular wipe.
- `ui/` holds the chapters: welcome, card (cover, Mangalacharan, the two houses, the shubh din), intro, ceremony, paper (hosts panel and tahuko stamp, the ceremonies index), gallery (strip and full-screen viewer) and closing, plus the static document for reduced motion. `ui/feedback.tsx` holds the haptic tick, the one toast line, add-to-calendar with its confirmation, and the RSVP's burst.
- **A camera per chapter** (`story.ts`, stage 2). Every shot is solved from the reading block above it:
  - COVER: full length and small, under the names.
  - MANGAL: a big, low two-shot (100svh) under the shloka, with the diya at the bottom edge.
  - HOUSES: a medium shot (70svh). It rises looking at the groom, pans to the bride, then settles under both houses.
  - BIG: a close two-shot (112svh, faces large) under the families' blessing line.
  - FAR: a long shot (40svh). The couple stands small at the foot of the shubh din's date.
  - DIVE: a push-in (86svh) that carries every ceremony arrival while the world blooms around them.
  - FULL: the posters. CLOSE: the reading frames.
  - FINAL: the closing's last frame (title, couple, RSVP, share).
  - The intros' layer sits above the stage, so the groom's shutter opens straight over the Mangalacharan's couple.
- The kept `OpenButton` keeps its press, bend and wave; since 12 Dec it wears A's two inks through its `theme` (`OPEN_THEME` in `ui/Welcome.tsx`):
  - **Look.** A kumkum pill with a haldi label, the page's own `.btn-primary` and the same voice as the closing's hero RSVP pill (Anek, weight 650), with a pital (brass) rim like a kankotri's foil edge. The tint is a touch redder than the names' kumkum (`#6C0C12`), so the press's kept light flashes fresh kanku red instead of pink.
  - **Size.** 60 px at 400 px wide and up; A's standard 48 px below (at 360 px the English label would otherwise fill 280 of 360 px).
  - **Place.** The last line of the card's centre column, on the couple's axis: blessing, names, couple, date, then the button 14 px under the date (12 px at 48 px), never closer than 18 px to the bottom edge plus the safe area.
  - **Wave.** Kumkum `#6A0C1F` (wake), kanku red `#C42A1E`, kesar `#EE8A22`, pale haldi `#FFE7A0` (front line): it runs from the welcome's haldi into the cover's kumkum.
  - **The second kanku dab** moved from the bottom-right corner (where it touched the droplet, and overlapped it at 360 px) to the right edge level with the couple's shins (`dabSideTop` in `ui/geometry.ts`), on the welcome and the cover alike, so the reverse print still lines up.
  - **Painted names.** The sweep paints the welcome (the bend) and the cover (the wave's band) with a canvas painter that ignores font-stretch and variation axes, so the names painted 16% narrower and visibly shrank as the bend took over. `type/pinned.ts` registers the same Google Fonts files as `Anek Gujarati Display` / `Anek Devanagari Display` with weight 780 and width 118% pinned in their descriptors; the names use them first. The page looks identical (0.0 pixel difference); the painted copy now matches the welcome (mean difference 1.2-1.5 of 255, down from 7.3).

The stage is created only after the kept sweep has finished. At that point the sweep's two contexts (gather and wave) are handed back, so two WebGL contexts stay live: the kept glass engine and this stage.

## URL flags

| Flag | Effect |
|---|---|
| `?style=1\|2\|3` | couple art: semi-real illustration (default), watercolour, photoreal |
| `?lang=gu\|en\|hi` | first language (the choice is also remembered) |
| `?to=Name` | guest line on the welcome: `પ્રિય Name,` |
| `?open=1` | skip the welcome (development) |
| `?snap=0` | turn off the proximity snap to composed rests |
| `?tier=0\|1\|2` | force the quality tier: DPR 1.0 / 1.25 / 1.5 (1 and 2 draw the haldi and kumkum flecks) |
| `?nogl=1` | the no-WebGL fallback (two images and a soft wipe) |
| `?slots=1` | outline every empty owner-art slot with its id |

Dev hook: `__fusionGo('pithi', 40)` jumps to a chapter's local position (svh) and waits for the textures. `__qaScrollTo(p)` is the shared QA contract.

## What is a placeholder

- **Names and dates.** The names are Aarav & Priya and the dates are February 2027 (the real Lagna date is in the owner's private notes, about 9 PM). Every string comes from `invitationData.ts`, `_shared/intro.ts` or `copy.ts`. The light follows each event's `startISO`, and the Lagna uses `HASTMELAP_ISO`, so real times relight the page.
- **The ceremony outfits.** Pithi, Sangeet, Satak and the closing are the Lagna couple with only the clothes recoloured. The morph reads as a change of clothes because pose, faces and alpha are identical.
- **The solo cutouts.** They were split from the couple image, so the joined hand is cut. The intro sets the cut column exactly on the screen edge (a film-still crop: his arm runs off the left edge, hers off the right), so the partner's remnant is never on screen; a 3% feather at the edge is only a safety margin. The name lockup is sized to stand beside the head (`head` in `calib.ts`), never over it.
- **The gallery.** Eight placeholder photos; any aspect works.
  - Portraits share one frame height (76% of the column at most); a landscape takes a wider frame at its own height.
  - Each frame shows the photo's measured average colour (`TONE` in `ui/Gallery.tsx`, by file name) until the photo fades in. A replaced photo gets a neutral haldi tone.
  - Captions (`captionOf` in `copy.ts`) exist in gu, en and hi for the eight placeholders, keyed by file name; any other photo falls back to its own alt text.
- **The kanku dabs, toran, jaali, bandhani, torn strip, zari corners and the small સાથિયો.** They are geometry: CSS gradients, clip-paths, shader cells, and lines and dots in SVG. None of them is an illustration.
- **The print grain.** A faint speckle over every field, made at start-up as two 128 px tiles (no image file): one for the dark dyes, a lighter one for haldi and kesar. It ties the separately coloured worlds into one printed card.

## The information chapters (stage 2)

- **Families: two houses.** Kanyapaksh stands over the bride (left) and varpaksh over the groom (right), each hugging its outer margin.
  - Each house reads: its side, the prefix, the name in the ceremony voice, then the relation, the parents, the grandparents and the village, each a step quieter.
  - A fine toran (a thread, hanging leaves and a knot over the joined hands) links them.
  - Then a close two-shot carries the blessing line.
- **Shubh din.** The day number is set huge beside the weekday, month and year. The tithi and the hastmelap hour sit in two columns under a fine rule, and the countdown is four columns. Left-aligned.
- **Ceremonies.** The date is set in the world's ink as the reading frame's anchor.
- **Hosts.** A kumkum panel with haldi corner marks; the nimantrak names lead, and the other groups follow, separated by bandhani dots. The kids' tahuko is a rotated rubber stamp of type that presses in once.
- **Gallery.** A snap strip, an index in the ceremony voice, a caption, and a full-screen viewer.
- **Closing.** A poster, then a reading frame (the blessing), then the final frame: the title, the couple, one RSVP pill and a quieter share.
- **Recap.** An index of tiles in each world's colours. The day number is the hero; each tile has map and calendar buttons, and a tap goes back to that ceremony.

## The wow pass (12 Dec, late)

- **The signature change.** One wave from the joined hands (74% distance, 26% brush noise), a brass core with a soft warm glow on cloth only, haldi and kumkum flecks thrown off the edge, and one light haptic tick when it completes.
- **Two-ink registration.** At the entrance, a kesar plate of each name lands a little out of register and settles under the haldi; each ceremony title's key word does the same with its world's second ink as it lands (see MOTION.md).
- **The RSVP burst.** Kumkum dots and bandhani knots thrown off the pill on tap; the link opens at once.
- **Removed:** the title's scale press (the one accessory).

## Owner images that would lift it

1. **The couple set in the chosen style.** Master (Lagna), haldi, sangeet, satak and closing, from one master, same canvas, scale, feet line and hand position, with transparent edges.
   - **Figure-ground per world.** Haldi outfits sit on mango-leaf green, so keep them yellow. For the Sangeet, an ivory or silver mirror-work bandhgala with a rani-pink chaniya choli reads best on indigo; avoid a midnight-blue bandhgala. Keep the Satak groom out of saffron, because the field is saffron.
   - **Swapping them in.** Overwrite the `couple_s{n}_*.webp` files, or point `_shared/kit.ts` at the new ones. If the hands or heads move, update that style's row in `calib.ts`: `hands`, `groomTop`, `brideTop`, `safa`, `brideHead`.
2. **Solo portraits of each of them.** These remove the split edge. Set `cut` in `calib.ts` to the person's own edge, and `face` to the face centre.
3. **Accent objects in the same style, for the slots below.** A Ganesh idol, a haldi bowl, a dhol, a kalash, a shehnai and a marigold toran strip.
4. **Real gallery photos.** 1200 px on the long side, any mix of portrait and landscape.
5. **A flat handmade haldi-paper texture** (1024 px tile, low contrast). It would replace the procedural grain on the paper worlds.

## Owner-art slots

Empty by default. To fill one, put the transparent WebP in `web/public/mockup-assets/a-fusion/slots/` and write its file name in `slots.ts`. `?slots=1` outlines the empty ones.

| Id | Chapter, layer | Box at 426x815 | Motion | Suggested file |
|---|---|---|---|---|
| `slot.cover.ganesh` | Mangalacharan, inside the reading block, centred above the blessing (replaces the small સાથિયો) | 15svh square; the block and the couple move down to make room | rises with the blessing (0-8), retracts at 67 | `ganesh_idol.webp` |
| `slot.pithi.edge` | Pithi, nearest layer, bottom-left, cropped by the frame | 30vw | enters 54-77 after the jaali swap, leaves at 1.6x | `haldi_bowl.webp` |
| `slot.sangeet.edge` | Sangeet, nearest layer, bottom-right, cropped | 34vw | same rhythm | `dhol.webp` |
| `slot.satak.edge` | Satak, nearest layer, bottom-left | 28vw x 34vw | same rhythm | `kalash.webp` |
| `slot.satak.ganesh` | Satak, nearest layer, bottom-right | 24vw x 28vw | same rhythm | `ganesh_idol.webp` |
| `slot.lagna.toran` | Lagna, nearest layer, full width at the top (replaces the zig-zag) | 100vw x 14svh | enters 66-88 | `toran_marigold.webp` |
| `slot.lagna.edge` | Lagna, nearest layer, right edge, cropped | 30vw x 40svh | enters 66-88 | `shehnai.webp` |
| `slot.closing.edge` | Closing, nearest layer, bottom-left | 28vw x 34vw | presses in with the dabs (28-46) | `kalash.webp` or a new-style diya |

## Calibration (`calib.ts`)

Measured from today's files with PIL. `u` is x / 1220 and `v` is y / 1514 on the shared couple canvas.

| Style | Hands (u, v) | Safa top (v) | Bride head (v) | Feet (v) | Safa u-range | Rim / shadow / band px / glow / grade |
|---|---|---|---|---|---|---|
| 1 illustration | 0.525, 0.456 | 0.025 | 0.114 | 0.983 | 0.537-0.704 | 0.30 / 0.32 / 2.0 / 0.90 / 1.0 |
| 2 watercolour | 0.505, 0.456 | 0.025 | 0.116 | 0.983 | 0.532-0.695 | 0.15 / 0.22 / 3.0 / 0.70 / 0.6 |
| 3 photoreal | 0.497, 0.558 | 0.025 | 0.112 | 0.983 | 0.558-0.711 | 0.22 / 0.30 / 1.5 / 0.75 / 0.8 |

Solo cut columns: groom 0.33 (all styles); bride 0.73 (styles 1-2) and 0.71 (style 3).

Solo head extents (`head`, u of rows v 0-0.13, measured with PIL): groom 0.333-0.605 / 0.329-0.599 / 0.374-0.621; bride 0.416-0.707 / 0.432-0.722 / 0.384-0.654 (styles 1 / 2 / 3).

**What the calibration drives:**
- The welcome lockup is solved from these anchors. The bride's name stops 14 px short of the safa, and her head tucks into the bottom of her name.
- Ceremony titles sit so the safa covers the bottom of the last line by about 10% of the font size.
- The intro screens: the cut column sits on the screen edge, the light centres on `face`, and the name lockup is capped by `head`.
- The CLOSE frames: the couple stands 16 px under its reading block; a tall block (English or Hindi at 360 px) lowers them further, down below the screen if needed (cap 98 svh), so a safa never covers a button.

## Figure-ground guard

Stand-in garments separate from every field. The spec's ΔE table was measured on these files and every pair scores 21 or more.

For a real set that scores under 20, switch that world's field in `worlds.ts` to its alternate:

| World | Alternate field |
|---|---|
| Pithi | deeper asopalav `#234620` |
| Sangeet | plum night `#2E1033` |
| Satak | sindoor field with kesar ink |

## Contrast

Computed for every world:

| Text | Ratio |
|---|---|
| Body text on its field | 5.29 or more |
| Display ink | 4.60 or more (large text) |
| Pill labels | 5.24 or more (each world has its own pill fill) |
| Primary buttons | 4.60 or more |
| Welcome open button (haldi on the kumkum glass, measured on screen) | 7.88 at rest; 5.0 or more at the glass's brightest highlight. During the press's brief kept light the label turns panetar: 3.0 at the flash's peak, 5.6 as it fades |

The lights stay under the text at these levels:
- The Pithi sun gradient peaks at 20%: 4.37 at the very top-right corner, where there is no text, and higher where the facts sit.
- The Lagna agni glow: 5.96 at its strongest.

## Accessibility

- **Structure.**
  - Landmarks: a `header` (top bar) and a `main`.
  - One `h1`, the names; its accessible name is `coupleLine`.
  - One `h2` per chapter, focused after a picker jump.
  - Each section carries a visually hidden line naming the couple's outfit for that ceremony.
- **Controls.**
  - Pills are 44 px; buttons, menu items and gallery controls are 48 px.
  - The picker menu takes taps itself (`pointer-events: auto` inside the pass-through bar).
  - The language control is a radiogroup with arrow keys.
  - The picker is a menu with arrow keys, Home, End and Escape.
  - The gallery is a carousel region (`aria-roledescription` in the page's language). Each photo is a button that opens the viewer, with a roving tabindex: Left and Right move one photo, Home and End go to the first and last, and a polite live region says `ફોટો ૩, કુલ ૮`.
  - The viewer is a modal dialog portalled to `<body>`, above the top bar. Its close button takes focus. Tab stays inside it, Escape closes it, Left and Right move between photos, swiping works, the page under it is locked, and focus returns to the photo it was opened from. The caption follows the language.
  - The recap is an ordered list of ceremony tiles. Each tile's date and title form one button ("back to Pithi, date, time") that jumps to that ceremony and focuses its h2.
  - Confirmations (share, copy, calendar) are one toast line under the top bar, in a polite status region. Primary taps give an 8 ms haptic tick where supported, and so does each completed outfit change (once per crossing, never at rest). The RSVP tap also throws a short burst of kumkum dots and bandhani knots (decorative, `aria-hidden`, under 700 ms; none under reduced motion).
- **Off-screen content.** Text parked off-screen keeps `opacity: 0` and stays in the accessibility tree. Focusing a control inside a ceremony brings its reading frame on screen, and focusing the RSVP or share brings the closing's final frame on screen.
- **Reduced motion** is a designed document:
  - No canvas, stage, snap, kinetic axes, shutter or push-in.
  - Each chapter is a full-width section in its two inks, joined at a toran edge.
  - Each section shows the couple's still image for that ceremony.
  - The families are the same two houses under their toran; the shubh din is the same date lockup with the countdown; the tahuko stamp rests at its angle without the press; the closing has its RSVP and share.
  - The countdown shows days, hours and minutes and updates once a minute.
  - Every display size in the document (cover names, intro names, the closing title) is fitted to the column, and the gallery takes the measured viewport width. Before the QA fix (12 Dec), a `vw` clamp let `With Blessings` run past the screen and the English (599 px) and Hindi (541 px) documents were laid out wider than a 426 px phone.
  - No entrance registration, no title plates, no flecks, no burst and no change haptic: none of them exists in the document.
- **Sound.**
  - Nothing plays before the open tap. The kept bell plays on open, and a soft bell plays once at each ceremony's poster rest when scrolling forward.
  - The mute pill is always visible and remembered. Sound starts off on Save-Data.

## Performance

**Rendering**
- One WebGL2 canvas, `100lvh`, with a capped DPR: 1.0, 1.25 or 1.5 by tier.
- It draws only when progress, pose, front or light changes. The world pass is full-screen and runs only during an arrival.
- **Governor.** A rolling 30-frame average over 22 ms steps the tier down, at most once every 3 s.

**Textures**
- Couple textures are decoded off the main thread with `createImageBitmap`, premultiplied, at the tallest shot's height (the close two-shot, `MAX_SHOT_H` 112svh) x tier DPR x 1.05, capped at the source's 1514 px (about 1440 px at 426x815, tier 2). Four resident textures are about 27 MB.
- They are uploaded at quiet moments, with mipmaps. At most four stay resident.

**The open tap (QA after the real-phone run, 12 Dec)**
- The vivo showed three long tasks after the open tap (185, 413 and 318 ms). Three changes spread the boot out:
  - Only the cover and the Mangalacharan mount at the reveal (all the kept sweep photographs). The other twelve chapters mount one per idle task after the sweep, each rendered as a React transition (5 ms slices). A picker jump and the QA hooks mount the rest at once first (`mountAllChapters`).
  - The stage's three programs compile and link in parallel (`KHR_parallel_shader_compile`), polled once a frame; nothing is drawn until they are in. Textures upload one per idle task; nothing flushes the whole queue in one task.
  - During the welcome, the first texture (`lagna` at the stage's decode height) is fetched and decoded off the main thread (`predecode`), and the cover's image is decoded at full size.
  - While the page loads, one silent `AudioContext` is made and closed (`main.tsx`, only when sound is on). The kept bell no longer pays for the page's first audio context inside the press: the press task fell from 188-308 ms to 61-74 ms at 4x CPU.
- Measured with `perf.py` (4x CPU, 426x815 @1.69): open long tasks 179 and 725 ms before, 178, 310 and 51 ms after; with a 4 s welcome dwell, 158, 283 and 50 ms. Two contexts at most during the sweep are the kept component's own; the stage is created only after the sweep, once its contexts are handed back.
- What remains in the reveal is the kept sweep photographing the new page: it decodes the cover's couple `<img>` synchronously (about 160 + 90 ms at 4x CPU). A smaller derived image for that one frame would cut it, but it touches the no-WebGL fallback and the canvas hand-off; not done.

**Idle**
- No `requestAnimationFrame` runs at rest: `shoot.py --idle` measures 0% of the main thread and 0 rAF/s.
- The countdown ticks once a second, and only while the shubh din is on screen (1% of the main thread there, no rAF).
- On the welcome, before opening, the kept OpenButton runs its own animation loop (about 60 rAF/s, 4% of the main thread). That is the kept component; it stops after the reveal.

**Images**
- Gallery images mount only within 1.5 screens of the gallery, then load lazily over their average colour; the viewer loads only the current photo and its two neighbours.
- Old painted assets are never requested.

## Known limits

- **Not measured on a phone.** The vivo trace (section 14 of the spec) and an iOS Low Power Mode pass are still to do. The step-down governor is untested on a real device.
- **Proximity snap.** It may fight Android momentum. `?snap=0` turns it off.
- **The big shots** (MANGAL 100svh, BIG 112svh) show the couple art at about 1:1 on the canvas (DPR capped at 1.5). On the vivo's 1.69 the close two-shot is a touch soft; real 2x art would fix it.
- **Share confirmation.** After the native sheet, the thank-you toast depends on the platform resolving `navigator.share` (Android Chrome does). A cancel shows nothing, by design. Without the sheet, the link is copied and a toast says so.
- **The entrance** is skipped by any scroll in its first 3 s (by design: the guest's own scroll always wins).
- **Replay.** "Watch the welcome again" (and the picker's `સ્વાગત`) reloads the page. The sweep's contexts were handed back after the first reveal, and the kept gather does not make a new one by itself.
- **Top bar.** The pills are CSS (a tinted fill, a rim and a highlight), not `GlassButton`. This keeps the stage the only canvas the page adds, and keeps idle at zero. Swapping in `GlassButton material="tinted"` is a drop-in.
  - While a paper chapter (hosts, gallery, recap) scrolls under the pills, or the closing scrolls away under the rising recap, a soft blur veil (`backdrop-filter`, masked to fade out) sits beneath them, so passing text never crowds the pills. It is hidden, and costs nothing, on the stage chapters.
  - The pill shows a short chapter name (`NEW.short`, `NEW.pill`) that fits at 360 px in all three languages; the menu and the headings keep the full names.
- **QA on the shared dev server.** Port 8771 serves every mockup, and Tailwind's Vite plugin broadcasts a full reload when another mockup's files change. A screenshot run that coincides with someone else's edit can land back on the welcome; run it again (or keep Vite's HMR socket from connecting in the harness).
- **Couple seating.**
  - The rim and tint are fixed, not relit from a depth map.
  - The contact shadow is an ellipse at the feet.
  - Photoreal art may want a softer shadow: adjust `shadow` in `calib.ts`.
- **The gallery's landscape photos** leave paper above them, because every photo shares the baseline.
- **Fleck spots.** 96 spots, found from a 104 x 128 analysis of the two outfits (the same dye test as the shader, so never on skin or ivory), and only below the heads (the safa and the veil are left out), because the flecks are thrown sideways and fall. With the real set, a few may land on jewellery. Tier 0 draws none.
- **Haptics.** `navigator.vibrate` exists on Android Chrome only; iOS gets no tick. The tick also needs the guest's first tap (the open button gives it).
- **Between chapters (fixed in stage 2).** The bare-field pause is gone:
  - Reading blocks now leave with the camera, scrolling up and fading (`Away`), while the next world opens.
  - The camera pushes in (DIVE), so the couple fills the frame.
  - The world front comes out of the hands quickly.
  - The only frames without text are the first few svh of each push-in, where the couple is large and the previous text is still fading.
- **Not built: music.** The `slot.music` toggle bed is not wired.

## Proposed data edits for the owner (not applied here)

- `rsvpWhatsapp`:
  - gu: `WhatsApp પર જવાબ મોકલો`
  - en: `Reply on WhatsApp`
  - hi: `WhatsApp पर जवाब भेजें`
  - Stage 2 already shows these on the closing's button (`NEW.rsvp`), because the data label mixed a slash and the English "RSVP" into Gujarati and Hindi. The data is unchanged.
- English, in sentence case:
  - `Open invitation`
  - `View venue`
  - `Add to calendar`
  - `Share invitation`
  - `Back to top`
  - `blessing` as `॥ Shree Ganeshaya Namah ॥`
- English `groomPlace` and `bridePlace` join two facts with ` · `. The page shows them as two lines; storing them as two fields would be cleaner.
- Gujarati and Hindi alt text for the gallery photos. The page already shows them from `copy.ts` (`captionOf`); moving them into the shared data would serve every site.
