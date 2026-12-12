# D · Graphic ("Bandhani print"): notes for the owner

Open `/mockups/d-graphic/` on the phone. The invitation is a two-colour print: every page is one flat dye field with its
name set in giant Gujarati, the couple stands on it as a die-cut sticker, the house colour is peacock teal (mor), and
each ceremony dyes the page its own colour (marigold Pithi, indigo Sangeet, turmeric Satak, sindoor Lagna). Between
ceremonies the screen runs through a bandhani bath driven by your own scroll: the couple is tied into dots, the next
dye floods around the knots, and the couple is untied in the next outfit. Where a print has the couple on one side
only, the sticker itself rides the dye: it is lifted off the page and carried away ahead of it, or rides in behind it
and is pressed into its place. Scroll back and it all prints backwards.

Spec: `review/redesign-2026-12-11/specs/d-graphic.md`. Motion: `MOTION.md`.

## Stage 3 (12 Dec, midday): scroll models for real fingers, colour palettes, the open button

- **Three ways to move through it** (compare them on the phone): `?mode=swipe` (default: one swipe plays one whole
  print or pan at its own tempo; the page follows the finger a little and springs back from a small drag),
  `?mode=rest` (native scrolling, but every flick lands exactly on a page), `?mode=story` (WhatsApp-status style: tap
  the right side for the next page, the left third for the previous one, hold to pause; it plays itself), and
  `?mode=free` (the site exactly as it was). Reduced motion always gets the plain document.
- **Pages ("scenes")**: the 12 chapter rests, the title card and the recap: 14 finished screens at 360x740, 426x815 and
  412x915. In the three new modes every page is one screen of scroll after the one before, and the drifts and push-ins
  of the holds stay at their rest state, so a step goes straight into its print.
- **Controls**: a next arrow on every page (bottom-right unless something is there), the play/pause twin in story
  mode (upright on the cover; on phones under 400 px the map and calendar chips use short labels in story mode so the
  pair fits beside them; checked to cover no text, couple or photo at any page, mode or size), a "swipe up" / "tap to continue" hint on the cover, story strips at the top, a "you are here" knot in the toran,
  and the jump pill opens a list of every page in the new modes.
- **Colours**: the round chip with four dye dots beside the language control (inside the jump menu on phones under 400
  px wide) opens six palettes: Peacock & Turmeric (the original), Kumkum & Haldi, Rani & Marigold, Midnight & Gold,
  Mehendi, Paper & Ink. The switch is live, remembered, and `?palette=<id>` sets it (`mor`, `kumkum`, `rani`,
  `midnight`, `mehendi`, `paper`). Everything follows, the bandhani print included.
- **The open button** wears D's dress in every palette: a squarer sticker body in the house's display ink with a
  keyline rim and an Anek label; its wave floods in the palette's own dyes. The welcome is now painted whole in the
  sweep's bend (names, the date disc's ring and print, the bar's controls).
- Rest mode spaces its pages 1.4 screens apart: Chrome lands a hard fling on the snap point nearest its predicted
  end, and at one screen apart a hard flick skipped a page; at 1.4 every flick moves exactly one.
- QA (headless Chrome, 426x815 and 360x740): all three models walked down and back up with real touch gestures, 188
  gestures, every one settled exactly on a page, no console errors; at 4x CPU p95 frame 16.7-16.8 ms in every mode, no
  long task; idle 0%. Details in the log.
- Log: `review/redesign-2026-12-11/stage3/LOG-d-graphic.md`.

## What is placeholder

| Thing | Today | Replace with |
|---|---|---|
| Couple, Lagna outfit (`couple_s{1,2,3}_lagna`) | your real art (style 1 by default) | the final couple in the chosen style |
| Pithi, Sangeet, Satak, closing couples | your Lagna image with only the clothes recoloured | the real outfit edits (same canvas, pose, faces, scale) |
| Groom and bride solos | split from the couple image (cut hand, photoreal saree sliver) | real solo portraits; then set the crop lines in `anchors.ts` to the image edges |
| Gallery (8 photos) | studio-style stand-ins made from the couple styles | your photos, any mix of portrait and landscape, 1200 px on the long side, WebP q80 |
| Names, dates, venues | Aarav & Priya, February 2027 (data file) | your real details in `web/src/data/invitationData.ts` |
| Countdown | counts to `HASTMELAP_ISO` | follows the data automatically |

Every couple and solo is a stand-in: placement reads only the per-style anchors in `anchors.ts` (alpha box, faces,
crop lines), so a new image on the same 1220x1514 canvas (760x1514 for solos) drops in without layout changes. If the
new set's outer box differs, update the numbers in `anchors.ts` (`?anchors=1` draws them over the images).

## Owner-image slots (empty slots show nothing; `?slots=1` outlines them)

| Slot | Where | Size | Notes |
|---|---|---|---|
| `couple.pithi / sangeet / satak / lagna / closing` | the five couple moments | 1220x1514 canvas | outfit colours to avoid: yellow or saffron for Satak (it sits on turmeric) |
| `solo.groom`, `solo.bride` | the two introductions | 760x1514 or any 1:2 | a real portrait needs no crop |
| `object.ganesh` | inside the Mangalacharan chandlo, replacing `શ્રી` | 0.62 of the disc | the most valuable single accent |
| `object.haldiBowl` | Pithi, foot of the facts column | 72 px | brass bowl of turmeric with marigold petals |
| `object.dhol` | Sangeet, foot of the facts column | 72 px | |
| `object.kalash` | Satak, foot of the facts column | 72 px | brass kalash with coconut and mango leaves |
| `object.shehnai` | Lagna, beside the chips | 64 px | |
| `object.toran` | hosts, a full-width strip under the top bar | 84 px tall | marigold and mango-leaf toran |
| `gallery[0..n]` | the gallery strip | 1200 px long side | |
| `audio.bed` | optional soft shehnai bed after the open tap | | not built |

Accent objects should be transparent cutouts with no shadow, in the chosen art style; the sticker baker adds D's
chokha keyline and coloured print. None of the old painted assets is used anywhere.

## Proposed copy (D-only strings, in `copy.ts`, waiting for your approval)

Stage 3 strings are in `ui/sceneCopy.ts`: hint `ઉપર સરકાવો` / `Swipe up` / `ऊपर सरकाएँ`, story hint `આગળ જોવા ટૅપ કરો` /
`Tap to continue` / `आगे देखने के लिए टैप करें`, next `આગળનું પાનું`, play `આપમેળે આગળ ચલાવો`, pause `થોભાવો`, list title
`પાનું પસંદ કરો`, colours `રંગ` / `રંગ પસંદ કરો`; palette names in `palette.ts` (`મોર અને હળદર`, `કંકુ અને હળદર`, `રાણી અને
ગલગોટો`, `રાત અને સોનું`, `મહેંદી`, `કાગળ અને શાહી`).

Language control `ભાષા પસંદ કરો`; sound `અવાજ બંધ કરો` / `અવાજ ચાલુ કરો`; jump pill and menu `પ્રસંગ પસંદ કરો`; map chip
label `{title}નું સ્થળ જુઓ`; calendar label `{title} કેલેન્ડરમાં ઉમેરો`; RSVP `WhatsApp પર શુભેચ્છા મોકલો` (the data's
`WhatsApp પર શુભેચ્છા / RSVP` has no verb); replay `કંકોત્રી ફરી ખોલો`; recap `વિગતો જુઓ`; sheet `બંધ કરો`; gallery heading
`તસવીરો`, buttons `પાછલી તસવીર` / `આગલી તસવીર`, status `તસવીર ૩, કુલ ૮`; trait button `બીજી ખાસિયત જુઓ`; couple alt
`{title}ના પહેરવેશમાં આરવ અને પ્રિયા`; countdown (spoken) `હસ્તમેળાપને {d} દિવસ બાકી`; skip link `સાદી કંકોત્રી વાંચો`;
credit `ચિત્રો Google AI થી બનાવેલાં છે.`; the `શુભ` / `લાભ` stickers; Gujarati and Hindi alt texts for the gallery.
English and Hindi equivalents are in the same file. English is shown in sentence case through an override list (the
data is untouched).

Display rules: eyebrow and badge fields are not rendered; strings joined with ` · ` are split onto lines; subtitle
brackets are dropped; `dateLabel` is shown weekday first; PIN codes never break away from the city; English ceremony
dates are shown in one form (`10 February 2027, Wednesday`).

## URL switches

| Switch | Effect |
|---|---|
| `?style=1|2|3` | couple art style (illustration, watercolour, photoreal); the layout does not change |
| `?lang=gu|en|hi` | starting language (otherwise the last choice, remembered) |
| `?to=Name` | the guest line on the welcome and cover (sanitised as in the current app; removed from shared links) |
| `?sticker=0` | no keyline and print on the cutouts (compare with the photoreal style) |
| `?plain=1` | the plain document (same as reduced motion) |
| `?tier=0|1|2` | force DOM mode, DPR 1.25 or DPR 1.5 |
| `?perf=1` | a small HUD: tier, canvas DPR, live WebGL contexts, resident textures, print frame time |
| `?slots=1` | outline the owner-image slots |
| `?anchors=1` | draw the per-style anchors (alpha boxes, faces, crop lines) |
| `?snap=0` | no scroll snapping to the rests on touch screens (free mode) |
| `?mode=free|rest|swipe|story` | the scroll model (default swipe; reduced motion is always the plain document) |
| `?palette=mor|kumkum|rani|midnight|mehendi|paper` | the colour palette (otherwise the last choice, remembered) |
| `?ticker=1` | bring back the closing's trilingual ticker band (removed in QA, see below) |

## How it is built (and where it differs from the spec)

- One sticky stage over a 1720 svh spacer (plus one screen at the end, see the finish pass); every chapter page is
  layered in it and driven by `engine.ts`, a pure function of the scroll position. The recap and footer follow in
  normal flow: the recap is laid over the still-pinned closing, then the stage unpins under it.
- **Scroll driver:** native scrolling read into a position with a 0.1 s time constant (the feel of a 0.5 s scrub). GSAP
  ScrollTrigger is not used: it keeps a permanent `requestAnimationFrame` loop alive even at rest. Lenis is not used
  either (it would also loop); touch stays fully native. GSAP drives only the time-based arrival beats, and its ticker
  sleeps when they end. Measured idle: 0% main thread, 0 frames per second.
- **The print:** one WebGL2 canvas, one program, one full-screen triangle, drawn only when the position changes
  (`stage/Stage.ts`, `stage/shaders.ts`). Premultiplied alpha, mipmapped couple textures, R8 keyline masks, highp,
  canvas DPR 1.5 (tier 2) or 1.25 (tier 1), shader compile and link logs checked, context loss falls back to the DOM
  dye slab. Only the textures the next prints need are resident. The front formula ends exactly at the top edge at
  p = 1, so no part of a print window is a finished, idle frame (the spec's formula left about 25% of each window
  showing the new field and couple without the page's text).
- **Contexts:** the sweep's gather and wave contexts are handed back after the reveal (`stage/contexts.ts`); live
  contexts after the welcome: 2 (the kept glass engine and the stage), also after a replay.
- **Sticker baker:** keyline and print baked on a 2D canvas in idle slots on the main thread, from an ImageBitmap
  decoded off the main thread (about 1 ms a bake on desktop), rather than in a worker; only chapters near the current
  one keep their baked canvases. The stage's couple textures are also decoded and resized off the main thread
  (`createImageBitmap` from the cached file), with a half-size keyline mask.
- **Snap:** free mode: CSS proximity snap to the rests on touch screens only (desktop scrolls freely). The scroll
  models (stage 3) use the shared controller (`_shared/scenes.ts`, D's scene table in `scenes.ts`) over a compact
  layout (one screen per scene, `engine.compact`), with the position following the scroll exactly (`engine.exact`)
  and, in swipe and story, a linear tempo for the prints, pans and the title card (`engine.tempo`).
- **Software WebGL** (for example headless QA) starts on tier 1 instead of DOM mode, so the print can be reviewed; the
  frame-time governor steps down a tier at the next rest if prints average over 22 ms.
- **Mangalacharan:** the chandlo group is centred vertically (the spec put the disc at y 84, which left the lower half
  of the screen empty). **Hosts:** the heading is a two-line poster (`નિમંત્રક` / `પરિવાર`), like every other page's
  giant type, and the bal tahuko follows the families; if the families would not fit under two lines (long English
  names on a small phone) it falls back to one line.
- **Removed accessories:** the two abhla (mirror-work) stickers at the end of the Sangeet poster read as decoration
  without meaning next to the type. In QA the small chandlo behind the bride's hem on the cover went too: half hidden
  by the saree, it showed a cut-off date (`૧` / `ફેબ્ર`); on the cover the chandlo has simply become the couple. The
  second QA pass removed the closing ticker (`?ticker=1` brings it back): a haldi band with `પધારશોજી ○ With blessings
  ○ सपरिवार पधारें` across the couple's knees repeated the poster as a marquee (the cliché the spec itself listed) and
  read like tape over the couple. The finale is now the poster, the couple, the blessing and the two actions.
- **Recap sheets** open with a clip-path from their tile (Web Animations) instead of a React view transition.
- Chapters mount one per idle slot under the welcome (and on after the open, one per slot), so no long task blocks the
  open tap.
- **Stage boot (stage 2 QA):** the shaders compile with `KHR_parallel_shader_compile` and are polled before the first
  draw (`Stage.begin/poll/finish`); the cover's couple is decoded during the welcome (`predecode`); each couple's colour
  texture and keyline mask go up in separate idle slots. The audio stack is warmed on the welcome (a silent context made
  and closed at once); D's own context is made after the sweep.

## Wow pass (12 Dec, morning): what changed

- **The sticker rides the dye (faces never float alone).** On the four prints with the couple on one side only, the
  couple is no longer tied into knots: on the cover-to-Mangalacharan and Lagna-to-gallery prints its two whole faces
  used to float alone on the dot field. Now the sticker is lifted off the page as the dye arrives (a slight scale, a
  tilt toward the side the dye leads with, its haldi print deepening like a shadow) and is carried away over the top
  edge ahead of the dye, whole. On the countdown-to-Pithi and hosts-to-closing prints the new sticker rides in from
  below just behind the dye and is pressed into its place (it used to be untied bottom-up: a headless body, then two
  faces over dots). The couple-to-couple prints are unchanged. All of it is drawn by the same shader and is a pure
  function of the scroll, so it reverses exactly.
- **The gallery photo is there, whole, mid-print.** The photo strip (and the counter under it) rides in behind the dye
  the same way, so the first photo is never a flat placeholder colour and never a headless photo cut by the dye's edge;
  the first photos are decoded two chapters ahead.
- **The title card is a poster.** Under `મળો વર-કન્યાને` (now set high under the top band) the two leads slide in from
  the screen edges their solo images are cut at and face each other across the field, cut at the waist by the
  letterbox: a film poster. Then the bride slides back out (her page pans in from there later) and the groom rises from
  the poster into his introduction; his name lands the moment the title's last line has cleared (computed for each
  language and size, so there is neither an overlap nor an empty beat).
- **A celebration on the RSVP tap.** A tap on a WhatsApp RSVP button (closing and recap) opens a bandhani rosette at
  the finger: three rings of dyed dots with pinhole eyes in the four ceremony colours, turning as they open, gone in
  0.66 s. Nothing in reduced motion.
- **Closing print-in:** the blessing and the buttons under the couple's place appear only once the rising sticker has
  passed them, so its silhouette never slices a label.
- **Removed accessory:** the burst's kanku centre knot (not one of the four dyes, and it sat on the button's label).

## Finish pass (12 Dec, early morning): what changed

- **Faces are never printed.** Mid-print the dots used to cover the faces (about a fifth of every couple-to-couple
  print, and the countdown-to-Pithi print). Each face now stays the old couple's face, whole, until the print's turn
  reaches it, then it is the new couple's face, whole; only the clothes are tied, dyed and untied. The faces come from
  the per-style face anchors in `anchors.ts`, so the owner's real art keeps working after its anchors are set.
- **The wet dye.** The dye arrives as a deeper shade of the new colour and dries as the page prints in, so the two
  mor-on-mor prints (cover to Mangalacharan, hosts to closing) show a visible bandhani band instead of an empty page.
- **The groom's entrance stays on screen.** He slides in from the edge his image is cut at; his name lands whole and
  his logline, hobbies and traits print in a block at a time, in place (they used to slide in from the right and run
  off the edge). The letterbox now closes as the title card rises, so `મળો વર-કન્યાને` is a framed film title; the
  family credits appear in the closed band once he is in.
- **The recap is laid over the closing.** The stage stays pinned one more screen and the recap rises over the closing,
  led by a haldi zig-zag edge, instead of the closing scrolling away with its poster cut at the top.
- **Print craft.** A static screen-print grain over the opened invitation (`mockup-assets/d-graphic/grain.png`, made
  procedurally); every printed page's poster lands with its second plate a few px off register and slides home (the
  ghost ink differs per page); a tap on any couple squishes the sticker with a haptic tick on Android.
- **The print run starting.** Right after the open sweep: the cover names' plates slide into register, the couple is
  pressed onto the page, the jump pill stamps and the toran flags drop into the rail (about a second, once).
- **Gallery** (rebuilt): sticker-cut photos (chokha keyline, a hard print in haldi, rani or genda), a big index counter
  instead of the dot rail, native snap, and a full-screen viewer (tap or Enter: swipe, previous and next, close button,
  Escape and Back, focus kept inside and returned, caption in the page's language, the same counter). Frames show each
  photo's dominant colour until it loads. Mid-print each photo appears whole (a full-length photo revealed bottom-up
  read as a headless couple). New strings in `chapters/galleryCopy.ts` (proposed, like `copy.ts`).
- **Confirmations and taps.** Adding to the calendar, copying the link and a finished share each show a toast under the
  top bar, in the page's language (a share that cannot run copies the link instead; a cancel says nothing). Every
  primary tap calls `navigator.vibrate(8)` on Android, and every control has a press state (chips, pills, segments,
  round buttons, menu rows, photos, the trait sticker).
- **Proposed copy added:** `{title}ની કેલેન્ડર ફાઇલ ડાઉનલોડ થઈ` / `{title} calendar file downloaded` / `{title} की कैलेंडर
  फ़ाइल डाउनलोड हो गई`; `કંકોત્રી મોકલાઈ ગઈ` / `Invitation shared` / `निमंत्रण भेज दिया गया`; the gallery's carousel
  name `તસવીરોની પટ્ટી` / `तस्वीरों की पट्टी`.

## QA pass (12 Dec): what changed

- **The page is printed in behind the front.** A print used to end with a field and a couple but no text for its last
  ~30% (the whole second half of the two teal-on-teal prints), because the new page appeared only at p = 1. Now the new
  page is laid out under the canvas from the first frame, clipped to the reveal line, and the shader leaves fully dyed
  cells below that line transparent: facts, buttons, the Mangalacharan chandlo and the gallery photos appear under a
  diamond zig-zag edge as the dye finishes (`engine.revealFrame`, `uRevL` in `stage/shaders.ts`). In this first pass
  the poster still waited for the rest; the second pass prints it in too (below).
- **The top bar flips with the front** (colours and name), instead of at p = 1: the Pithi's indigo pills used to vanish
  on the Sangeet's indigo field mid-print.
- **Posters are set flush to the screen edge, never cut.** The spec's 3% bleed (2.5% built) took a whole stroke off a
  narrow first letter: સ lost its loop (સાતક read like ચાતક), પ its stem, વ its bar, and the hold drifts (outward) cut
  the countdown's `૧`, the bride's i-matra and the Sangeet's last `ા`. Drifts now move inward only, within the room at
  the far edge: the cover names drift toward each other, the intro names toward the person, ceremony posters to the
  right; the countdown date holds still.
- **PIN codes stay with the city:** a word joiner after the hyphen (a line could still break between the hyphen and a
  no-break space, so `૩૯૫૦૦૭` wrapped to its own line with a stray space before it).
- **Welcome:** the chandlo sits in the middle of the space between the names and the kept button (it left a dead band
  above the button). **Cover:** the scroll hint moved off the couple's feet into the corner beside the hem.
- **Small phones:** at 360 the jump pill's key gives way and the label steps to 15 px, so no label is cut ("આરવ અને
  પ્રિ…", "મળો વર-ક…"). Past the pinned story the bar gets a solid house strip, so the recap does not scroll under the
  floating pills.
- **Lagna timeline:** time over label for every row (a narrow column wrapped two rows and not the other two).
- **Gallery:** the gap equals the snap padding (a 4 px sliver of the previous photo showed at the left edge) and the
  last photo snaps to the same line as the others.
- **Trait stickers** balance their lines (no single word left on a line).
- **Audio:** D's context is made on the open button's click, not its touch `pointerdown` (a touch is not a user
  activation until `touchend`, so the context started suspended and Chrome logged a warning on every open).
- **Sound toggle:** an action label only (it also carried `aria-pressed`, so a screen reader heard "Turn sound off,
  pressed").
- **Copy (proposed, English):** pills `Invocation` (was `Auspicious beginning`) and `All ceremonies` (was `Wedding
  celebrations`), which fit a 360 phone; `View details` (matches `View venue`); credit `Images made with Google AI.`
  (style 3 is photoreal, not an illustration); the ceremony dates in one form (`10 February 2027, Wednesday`: the data
  mixes `Feb`/`February` and `Wed`/`Friday`).

## QA pass 2 (12 Dec): what changed

- **Every frame of a print is a whole page.** The poster and the arrival stickers used to wait for the rest, so the
  last fifth of every print showed a page without its name (an empty red disc at the Mangalacharan, a nameless Pithi,
  Sangeet, Satak, Lagna, gallery and closing). Posters are now printed in with the facts and land whole once the dye
  has cleared above them; only the subtitle stickers, `શુભ` / `લાભ` and the Lagna timeline dots wait for the rest,
  where they stamp. The poster pop now answers a language switch only (`repop`).
- **No more sliced text.** The reveal line used to cut through text lines and leave stray glyph fragments (`· · ૮:૦૦`,
  half a shloka line). Text lines, buttons, text stickers and posters now appear whole, a line at a time, once every
  canvas cell over them is clear (`textUnits` in `engine.ts`); the chandlo and photos are still revealed under the
  zig-zag edge, as shapes.
- **Faces stay faces mid-print.** The full duotone turned faces olive (house), red (Satak) or jaundiced (Pithi), and the
  per-cell jitter plus per-cell grading made a patchwork of diamond tiles across faces (the groom's face read as a
  yellow X at the Pithi print). In the shader the grade is now half strength and follows each pixel's place in the band
  (a smooth sweep), and cells on the figure keep a tight front (30% of the jitter), so the dots cross the couple as a
  clean band; the field around them keeps the ragged bandhani edge.
- **The Lagna swell:** on tier 2 the Lagna poster is printed at a narrower, lighter cut (`wdth` 112, `wght` 700) and
  swells to full width at the rest.
- **Title card:** it now clears the top in 20 svh (50-70) and the groom slides in over 60-90; when both moved over
  50-90, the exiting `વર-કન્યાને` ran into the arriving `આરવ`.
- **Scroll hint:** its width comes from the room left of the hem, measured from the cutout's own alpha; at 360 wide
  the one-line sticker sat on the hem in every style (and in the photoreal style at 426).
- **Ceremony stickers** balance their lines and shrink to the widest line (`Baraat, Hastmelap / & Mangal Phera` used to
  leave `Phera` alone, then sat in a box with an empty right third).
- **Main thread while scrolling:** couple textures and sticker bakes are decoded off the main thread. A scripted
  scroll from the Pithi to the Lagna at 4x CPU throttle went from 4 frames over 50 ms (p99 117 ms) to none (p99 17 ms).
- **Audio:** no context while muted (one used to start at the open tap even with sound off); turning sound on starts
  it; it sleeps between notes instead of rendering silence for the whole visit.
- **Copy (English):** the recap heading `All ceremonies` and the Mangalacharan heading `Invocation` match their pills
  (they said `Wedding celebrations` and `Auspicious beginning`). The detail sheet drops the `પહેરવેશ:` label in front
  of a dress code that already ends in `પહેરવેશ`.

## Stage 2 QA (12 Dec, 09:30-10:40): what changed

- The open tap: see "Stage boot" above. At 4x CPU the tap's task went from about 200 ms to 90-135 ms (the rest is the
  kept button's), the late-font re-render in the middle of the sweep (about 100 ms) is gone, and the stage's compile,
  link and texture uploads no longer block the main thread.
- The Mangalacharan mark is `श्री` on the Hindi and English pages (Gujarati `શ્રી` on the Gujarati page): the Gujarati mark
  was the one Gujarati word left on them. The gallery's spoken status and the countdown digits follow a language switch.
- Once the recap covers the closing, the pinned pages leave the tab order; the gallery photo's focus ring is no longer
  clipped (16 px above the frames).
- Verdicts and evidence: `review/redesign-2026-12-11/critiques/d-graphic-stage2.md`.

## Known limits

- The couple outfits for Pithi, Sangeet, Satak and the closing are recoloured stand-ins; the print is designed to
  work with any art (no pixel alignment needed), but the real set will read better as a change of clothes.
- Measured in desktop headless Chrome only; the owner's vivo still needs a USB trace (budget: print p95 under 16 ms
  on tier 2; otherwise ship tier 1). The reveal adds a `clip-path` change per print frame on the incoming page (a
  repaint of that page's strip); on desktop a scripted scroll through three prints held 60 fps (p95 16.8 ms) at about
  15% main-thread time (the scripted scroll included), and at 4x CPU no frame went over 50 ms.
- Around the Satak three couples are resident (the print into it and the print out of it), not two: about 14 MB of
  GPU memory at tier 2. Worth watching on the vivo.
- Sticker bakes (keyline and print for the DOM couple) run in idle slots, about 1 ms each on desktop now that the
  image is decoded off the main thread.
- The open tap still carries one task of about 90-135 ms at 4x CPU in headless Chrome (was about 200): what is left in
  it is the kept button's own work (its wave shaders, the gather and the bell's context, which now starts fast because
  the audio stack is warmed on the welcome). D's own context is made after the sweep.
- A print's last tenth still shows its page without the subtitle sticker, which stamps at the rest; the poster is
  there.
- The `og:image` for WhatsApp previews is not made yet (1200x630 from the cover, once the art is final).
- The open tap was the heaviest moment on the vivo (tasks of 409, 312 and 254 ms). Stage 2 QA spread it out (see
  below); worth a fresh vivo run to confirm.
- No custom sound bed; arrival notes are soft sine bells after the open tap only.
- Haptics are Android-only taps; iOS ignores them.
- Faces are kept whole from the per-style face anchors (`anchors.ts`); when the owner's real outfit set arrives, check
  its faces sit inside those boxes (`?anchors=1`) or update them, else a face could be printed as dots.
- The screen-print grain is one more full-screen composited layer while scrolling (static, no blend mode); worth a look
  in the vivo trace. Remove the `.grain` element in `Story.tsx` to compare.
- The title card's poster bakes one more sticker (the bride's copy, about 3 MB of canvas at DPR 1.7) while the groom
  chapter is near; it is released with the other far stickers.
- The riding stickers are drawn by the canvas at its DPR (1.5 on tier 2), a touch softer than the DOM sticker at rest,
  as the printed couples always were.

## QA snapshot (desktop headless Chrome, 12 Dec 2026, after the wow pass)

- Sweeps of 41 positions at 426x815 (with idle) and 360x740; chapter-local captures of the four one-couple prints, the
  title card (gu, en at 426, hi at 360, `?style=3`) and the RSVP burst; reduced motion.
- Phone proxy (`tools/mockups/perf.py` as updated at 06:35, 4x CPU, touch scrolling to the bottom), measured on a
  machine under heavy load (load average 20-28): the original code scrolled at p95 16.8 ms, p99 33.3 ms (1 of 2004
  frames over 33 ms); the wow pass scrolls at p95 16.8 ms, p99 16.8 ms (8 of 3475 frames over 33 ms, none over 50 ms),
  with no long task while scrolling in either. Open tap: interleaved A/B runs (Long Animation Frame attribution) give
  the same tasks in both versions within noise (the tap itself 220-430 ms, the fonts `loadingdone` re-render of every
  poster about 1.4 s later 70-136 ms in both); no new long task. Idle 0% and 0 rAF per second at the cover, Lagna,
  gallery, closing and recap rests and parked mid-print (1% at the countdown: its one tick a second).
- No console errors or warnings, no failed resources; `npx tsc -p tsconfig.mockups.json` clean for this folder.

## QA snapshot (desktop headless Chrome, 12 Dec 2026, after the finish pass)

- Sweeps of 41 positions at 426x815, 360x740 and 412x915, plus `?lang=en` at 360, `?lang=hi` at 426, `?style=2|3` and
  reduced motion: no console errors or warnings, no failed resources; idle main thread 0% and 0 rAF per second at the
  cover, countdown, Lagna, gallery, closing and recap rests and parked mid-print.
- Scripted print scroll (Pithi to Lagna) at 360x740: p95 16.8 ms at 1x and at 4x CPU, no frame over 50 ms.
- Every recap tile, sheet button (map opens a new tab, calendar confirms, RSVP), Escape, Back, focus return, back to top
  (the curtain), replay and a second open (2 WebGL contexts) driven over CDP; the gallery viewer by the gallery pass.
- DOM language scan: in gu and hi only `WhatsApp`, `Google AI` and `MBBS` are Latin; in en only the Gujarati `શ્રી`
  mark and the data's `॥`.
- `npx tsc -p tsconfig.mockups.json`: clean for this folder.

## QA snapshot (desktop headless Chrome, 426x815 and 360x740, 12 Dec 2026, after the second QA pass)

- `npx tsc -p tsconfig.mockups.json`: clean for this folder.
- `tools/mockups/shoot.py --idle`: no console errors or warnings, no failed resources; idle main thread 0%, 0 frames
  per second (the scrub loop and the countdown stop when nothing changes); 1% at the countdown rest (one update a
  second), 0% at the Satak, groom and gallery rests.
- WebGL: no `getError()` after print frames, shader compile and link logs clean; a context lost mid-print hands over
  to the DOM dye slab and the shader returns after `restoreContext()`; 2 live contexts after the open, 1 on the replayed
  welcome, 2 again after the second open.
- Live WebGL contexts after the welcome: 2, also after a replay. Renderer in QA: ANGLE Metal (tier 2).
- One long task (about 120-170 ms) during the welcome load: the kept OpenButton's glass engine starting up (its lens
  and first draw); the story itself mounts one chapter per idle slot, so it adds none.
- Checked: gu, en and hi; `?style=1|2|3`; reduced motion (the plain document); `?tier=0` (the DOM dye slab); the jump
  menu and curtain, trait decks, gallery buttons, swipe, keys and status, recap sheets (Esc, Back, focus return),
  replay, language switch at a rest and mid-print, keyboard focus rings.
- Second pass: idle 0% (0 frames per second) at the story midpoint, 0-2% at the Satak, countdown, gallery, groom and
  cover rests and parked mid-print; scripted print scrolls at 360x740 with 4x CPU throttle: p95 16.8 ms, no frame over
  50 ms; no GL errors after prints or after a replay; contexts 2 / 1 / 2 across a replay; tsc clean.
