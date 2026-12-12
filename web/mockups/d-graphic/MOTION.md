# D · Graphic ("Bandhani print"): motion

Personality: print-shop snappy. Things land like stamps (short springs), the print itself is a steady wave scrubbed by
the guest's own scroll, and holds are completely still. Nothing loops while the page is idle.

## Scroll models (stage 3)

`?mode=free` is everything below, unchanged. In `rest`, `swipe` and `story` the story is laid out one screen per scene
(the 12 chapter rests and the title card in the groom chapter's 38-48 hold), the position follows the scroll exactly
(no scrub), and the hold beats (drifts, push-ins, the disc drift) stay at their rest state, so the hold is skipped and
each move is the chapter's in-window only: the print, the pan, the push or the title card. Arrival beats still fire at
each rest. Swipe and story play a move on the controller's clock; prints, pans and the title card run linear in that
clock (the controller's cubic in-out is undone: on top of D's own eases it squeezed a print's visible pass into the
middle 40%), the push and the recap keep its ease. Rest mode follows the finger and the browser's snap glide, with its
pages 1.4 screens apart (so a hard fling still rounds to one page).

| Token | Value | Used for |
|---|---|---|
| `step` | prints 1100-1150 ms (the Lagna 1300), title card 900-950 ms, pans 850 ms, the push 750 ms, the recap 850 ms; a second swipe speeds the move up (controller) | swipe and story moves |
| `dock` | 380 ms `cubic-bezier(.34, 1.56, .64, 1)`, scale 0.6 to 1 with an 8° settle, on landing; hidden while a move plays | the next arrow and the story play/pause twin |
| `hint-nudge` | 1100 ms ease-in-out, the chevron 6 px up (story: 5 px right), 3 cycles from +600 ms, then still | the cover's first-move hint |
| `story strip` | `transform: scaleX` CSS transition, linear, over the dwell left; frozen when held, paused or moving | story mode's progress strips |
| `curtain` | as below (220 + 230 ms) | a jump of several scenes from the scene list |


| Token | Value | Used for |
|---|---|---|
| `tap` | 120 ms press, 180 ms release, `cubic-bezier(.22, 1, .36, 1)` | chips and buttons sink 2 px into their own print |
| `stamp` | 380 ms, `back.out(2.2)`, scale 0.6 to 1 with a rotation settle | stickers, discs |
| `pop` | 520 ms, `back.out(1.6)`, clusters rise from +0.9em inside a mask padded 0.3em / 0.2em, 40 ms stagger, max 12 clusters | poster arrivals after a slide, pan or push (intros, countdown, hosts) and every poster on a language switch; printed pages land their posters with the dye instead |
| `squash` | 180 ms, scaleX 1.06 / scaleY 0.94 back to 1, `cubic-bezier(.34, 1.56, .64, 1)` | sticker taps, the tahuko |
| `flip` | 140 ms, `background-color` and `color` only | chips as the print front passes them |
| `roll` | 320 ms, `cubic-bezier(.22, 1, .36, 1)` | countdown digits (only when a digit changes) |
| `slide` | `power2.inOut` mapped onto scroll | intro pans, the title card, the hosts push |
| `print` | linear in scroll (the engine's own scrub, a 0.1 s time constant, about 0.5 s to catch up; no ScrollTrigger), smoothstep inside each lattice cell | the bandhani print |
| `curtain` | 220 ms `power2.in`, jump under full cover, 230 ms `power2.out` | jump menu, back to top |
| `menu` | 180 ms clip-path wipe down | jump menu |
| `sheet` | 240 ms open, 200 ms close, clip-path from the tile | recap detail sheets |
| `stretch` | 700 ms `power3.out`, `wdth` 75 to 125 and `wght` 600 to 800, 80 ms apart | the two welcome names, once at load |
| `swell` | 600 ms `power2.out`, `wdth` 112 to 125 and `wght` 700 to 800 | the Lagna poster at rest (tier 2 only): it is printed in at the 112 / 700 cut and swells to full width |
| `misreg` | 640 ms `cubic-bezier(.2, .75, .25, 1)`, the poster's second plate (its `::before`, the same word in the page's ghost ink) from 7-11 px off register to 0, then hidden; CSS animation on transform only | every printed page's poster as it lands (Mangalacharan, the four ceremonies, gallery, closing), the groom's name at his rest, and the cover names in the entrance; ghost inks: kanku on the house, chokha on Pithi and in the chandlo, haldi on Sangeet and the closing, gali on Satak, rani on Lagna |
| `squish` | 90 ms to scaleX 1.07 / scaleY 0.9, 140 ms to 0.97 / 1.05, 420 ms `elastic.out(1, 0.45)` home, about the feet; `navigator.vibrate(8)` on Android | a tap on any couple sticker (cover, ceremonies, closing) |
| `entrance` | once, after the kept sweep settles: the names' plates slide into register (groom, bride +100 ms), the couple sticker is pressed onto the page (+200 ms, scaleX 1.05 / scaleY 0.93 to 1, `elastic.out(1, 0.5)`), the jump pill stamps (+340 ms), the toran flags drop into the rail (+420 ms, 30 ms apart) | the print run starting, right after the open sweep |
| `toast` | 200 ms, scale 0.92 to 1 and 14 px down, `cubic-bezier(.34, 1.56, .64, 1)`, under the top bar, 2.4 s | the visible confirmations: calendar file, link copied, invitation shared |
| `sheet-over` | linear in scroll, one screen | the recap laid over the pinned closing, led by a haldi zig-zag edge |
| `ride` (wow pass) | linear in scroll, a pure function of the print's p; the sticker moves as one rigid piece on the canvas | prints with only one couple. Out (cover to Mangalacharan, Lagna to gallery): while the dye's leading line (t = 0.3) comes within 14% H of the feet, the sticker lifts (scale 1 to 1.045, a 2.6° tilt toward the side the front leads with, its print deepening from 6/6 to 13/18 px, smoothstep), then rides ahead of that line 1.2 times as fast (plus 0.12 sideways), turning a little more, and leaves over the top edge. In (countdown to Pithi, hosts to closing): it rises from below with its top 26 px under the reveal line, tilted 2° and lifted (print 12/16 px) while far from its place, and is pressed into it (tilt, scale and print back to rest) before the rest, where the DOM couple takes over. The gallery's photo strip and counter ride in the same way (DOM transforms, from `Ctl.reveal`) |
| `burst` (wow pass) | 580 ms per dot, rings 40 ms apart (660 ms in all), ease-out open to 0.5 then ease-in shrink; Web Animations, transform and opacity only; the layer is removed at the end (1.5 s at most) | a tap on a WhatsApp RSVP button (closing and recap): a bandhani rosette of 8, 12 and 16 dots with pinhole eyes in the four ceremony dyes opens out of the tap point, the rings turning against each other |

## Beats per chapter

Scroll positions are in svh, local to the chapter. "Rest" is the snap point at the end of the chapter's in-window.
Time-based beats start when the rest is crossed downward; crossing it upward sets them to their end state at once.

| # | Chapter (length, start) | Range | What moves |
|---|---|---|---|
| 0 | Welcome (fixed) | load | names stretch (80 ms apart), then the date disc stamps (scale 0.6 to 1, -14° to -6°) |
| | | after the sweep | the `entrance`: the print run starting (plates into register, couple pressed on, pill stamp, toran flags) |
| | | tap | the kept OpenButton: gather, bell, royal wave; the cover is revealed under the wave |
| 1 | Cover (60, 0) | 0-60 | the two name lines drift toward each other, 2% of W each (linear; QA: they used to drift apart, off their edges); scroll hint stamps in after 4 s without scrolling, in the free corner beside the bride's hem |
| 2 | Mangalacharan (130, 60) | 0-70 | print out: the couple's sticker lifts off the page as the dye comes and rides away over the top edge ahead of it, whole (`ride`; wow pass: it used to be tied into knots around two whole faces, which floated alone on the dot field); mor dye prints over names and blessing; the shlok, the kanku chandlo and its `શ્રી` are printed in behind the front (the reveal) |
| | | rest 70 | `શુભ` and `લાભ` (+80) stamp in their doorway places |
| | | 70-130 | the disc drifts up 12 px |
| 3 | Groom (160, 190) | 0-30 | Mangalacharan rises out, the title card rises in, set high under the top band (line 2 trails by 6 svh) |
| | | 0-30 | the letterbox closes as the title rises (finish pass: the title card used to stand alone on an open teal screen; now it is a framed film title) |
| | | 16-38 | the poster (wow pass): the two leads slide in under the title from the edges their solo images are cut at (cubic ease-out), the groom from the left and the bride from the right, at 1.1 times their intro size, heads 5% H under the title, bodies cut by the bottom band; they face each other across the field. Each is scaled about its crop point, so the cut never reaches the screen |
| | | 38-48 | the poster holds, letterboxed |
| | | 48-90 | the title exits up over 48-60 and the bride slides back out to the right over 48-60 (her own page pans in from there); the groom rises from the poster into his introduction over 48-78 (cubic ease-out, scale 1.1 to 1 about his crop point); his name lands whole when the title's last line has cleared its ink top (computed per language and size, about 52-53) with a 7 svh stamp settle (scale 1.07 to 1, about its right edge); the logline, hobbies and traits print in 5, 9 and 13 svh later (scale 0.92 to 1); the family credits appear in the closed band at 80. Nothing slides past a screen edge (finish pass: the name and column used to slide in from +60% W, so the logline ran off the right edge) |
| | | rest 90 | profession sticker stamps; the name's second plate slides into register |
| | | 90-160 | push-in 1.00 to 1.04 about the face (linear), name drifts 2% inward, toward him (never off its edge) |
| 4 | Bride (120, 350) | 0-45 | camera pan: the groom's panel to -100vw, the bride's from +100vw; the credits band resizes |
| | | rest 45 | pop and stamp, then push-in to 120 |
| 5 | Countdown (110, 470) | 0-50 | bands open; the bride's panel leaves right, this page enters from the left |
| | | rest 50 | date pops, days disc stamps; digits roll only when they change |
| | | 50-110 | the date drifts inward only within the room at the far edge (a full-width date holds still: a left drift cut the ૧) |
| 6-8 | Pithi, Sangeet, Satak (160 each, 580 / 740 / 900) | 0-90 | the bandhani print (Pithi: print in, its couple's sticker rides in from below behind the dye and is pressed into place, `ride`; the others: full print, the couple tied and untied); the page's poster, pre/post line and facts are printed in behind the front, each landing whole |
| | | rest 90 | subtitle sticker stamps; arrival note |
| | | 90-160 | poster drifts inward (right) by up to 3% of W, never past the far edge |
| 9 | Lagna (210, 1060) | 0-110 | the Lagna print: 16 px lattice, kanku knots on haldi invert into haldi knots on sindoor |
| | | rest 110 | sticker stamps; tier 2: the printed poster swells (+200 ms); the four timeline dots fill 120 ms apart from +300 ms; notes G5 + C6 |
| | | 110-210 | still (the climax holds) |
| 10 | Gallery (160, 1270) | 0-80 | print out to mor: the Lagna sticker lifts off and rides away over the top edge (`ride`); the heading is printed in behind the front; the photo strip and the counter under it ride in whole behind the reveal line, their tops a lattice cell under its lowest point (wow pass: revealed under the zig-zag edge, the first photo was a headless couple for half the print, and as a unit waiting for the dye its frame showed a flat placeholder colour); the first photos are decoded two chapters ahead |
| | | tap | a photo opens the full-screen viewer (clip-path from the frame, 240 / 200 ms); photos change by sliding, the counter stamps |
| | | rest 80 | nothing moves; nothing scroll-linked during the hold, so the strip can be swiped |
| 11 | Hosts (130, 1430) | 0-45 | vertical push: gallery to -100svh, hosts from +100svh (linear, like native scroll) |
| | | rest 45 | both heading lines pop (the second +80 ms); tahuko stamps (+200 ms) |
| 12 | Closing (160, 1560) | 0-90 | print in: wet mor dye over the hosts' text; the closing couple's sticker rides in from below behind the dye and is pressed into place (`ride`); the poster is printed in behind the front, and the blessing and the two buttons under the couple's place wait until its feet have cleared them (wow pass: the rising sticker used to slice the button labels with its silhouette) |
| | | rest 90 | the three-note bell (the ticker band was removed in QA; with `?ticker=1` it is laid across like a tape and translates -0.6 W with scroll over 90-160) |
| | | tap | WhatsApp RSVP: the `burst` rosette out of the tap point (also on the recap's RSVP) |
| | | 160 | the stage unpins |
| | | 160-260 | the stage stays pinned one more screen while the recap sheet rises over the closing, led by a haldi zig-zag edge (finish pass: the stage used to scroll away, cutting the closing poster at the top edge); the bar takes the recap's name at half cover and its solid strip when the edge reaches it |
| 13-14 | Recap and footer | flow | static; sheets open with a clip-path from their tile |

## The print, cell by cell

The front rises from below the bottom edge to past the top, tilted 6° (right side leads), with ±2.5% H of hashed
jitter per lattice cell. The active band is 0.42 H tall. Local time t per cell:

| t | inside the couple | outside |
|---|---|---|
| 0-0.15 | couple A grading halfway to its duotone (by the pixel's own place in the band, so it is a smooth sweep); keyline and print stay | old page |
| 0.15-0.28 | screen: a full-cell circle shrinks to A's dot (duotone image while larger than s/2) | old page |
| 0.28-0.42 | tie: dots tighten to the knot size (0.30 s) | old page |
| 0.30-0.62 | dye: the new field closes in from the cell edges toward the knot | the page wipe |
| 0.62 | turn: knots switch to B's counter colour, eyes to the new field | new field |
| 0.62-0.78 | untie: knots grow to B's dot size | new field |
| 0.78-0.88 | merge: dots grow over the cell, showing B's duotone once larger than s/2 | new field |
| 0.88-1 | couple B grading from half duotone to full colour (smooth, by pixel); keyline and print step in at 0.9 | new field |

Every dot larger than 3 px has a pinhole eye (0.24 r) in the field colour of that moment. Cells on the figure use 30%
of the front's jitter, so the stages cross the couple as clean bands (the full jitter made a patchwork of image tiles,
dots and dye across faces); the field around the couple keeps the full ragged edge.

**Faces are never printed (finish pass).** Each face (an ellipse from the per-style face anchors: centre of the box,
0.66 of its width and 0.8 of its height as radii, a soft rim from 0.8 to 1) stays the old couple's face, whole and
only lightly graded (0.18), until the front's turn (t = 0.62 at the face's centre) reaches it; from then on it is the
new couple's face, whole. Only the clothes are tied, dyed and untied. The face layer carries no keyline. This applies
to the couple-to-couple prints only: a print with one couple does not print it at all (below).

**The ride (wow pass).** On a print with only one couple, that couple's sticker is never tied into knots. On the two
prints out its faces used to stay whole until the turn while the body around them was already dots, so two faces
floated alone on the dot field (cover to Mangalacharan, Lagna to gallery); on the prints in the body was untied first, a
headless figure, then two faces over dots. Now the shader draws that couple as one rigid sticker (image, keyline and
print, `uRide`, `uRideT`, `uRideD`, `uRideP`) over the print, and the engine keeps it clear of the dye as a pure
function of p (`engine.rideOut`, `engine.rideIn`): lifted off and carried away ahead of the dye's leading line, or riding
in under the reveal line and pressed into its place. The field around it is printed as before.

**The wet dye (finish pass).** The dye arrives as a deeper shade of the new field (mixed toward the page's `deep`: 50%
on the two mor-on-mor prints, 28% elsewhere) and stays wet until the page under it is printed in, where it shows the
dry field of the DOM page. So a band with bandhani holes visibly carries the old page away even when the two fields are
the same colour (the cover-to-Mangalacharan and hosts-to-closing prints used to read as an empty page).

**The reveal (QA, 12 Dec).** The new page is laid out under the canvas from the first frame of a print, with its own
field behind it and `clip-path` set to the reveal line: the line below which every cell is fully dyed (t >= 0.62)
whatever its jitter. The shader leaves those cells transparent outside the incoming couple, cell by cell, so the
chandlo and photos appear under a diamond zig-zag edge as the dye finishes. Text lines, buttons, text stickers and
posters are units: each appears whole once every cell over it is clear (second QA pass: the line used to slice through
text and leave glyph fragments, and the poster waited for the rest, so a print's last fifth was a page without its
name). The new page's couple (printed by the canvas) and its arrival stickers (`[data-arrive]`) stay hidden until the
rest, where they stamp. The top bar takes the new chapter's colours and name when the front
passes it (t >= 0.5 at its centre), so its pills never sit on a field of their own colour. Every frame is still a pure
function of (chapter, p), so a print still reverses exactly.

## Never

Fade-ups, idle loops, parallax on every block, hover effects, cross-fades between couples or pages, motion during a
hold other than the listed drifts, push-in and ticker. Text never slides past a screen edge except inside the two
camera pans (groom to bride, bride to countdown), where the whole page moves as one panel.

## Palettes (stage 3)

A palette switch is instant (no transition): the dyes, the print's colours and the stickers' keylines and prints change
in place; the sticker canvases re-bake in an idle slot. The open button's wave floods in the palette's own dyes.

## Reduced motion

The plain document: no pinned stage, no snap, no pops, springs or prints; the countdown swaps digits; the gallery
scrolls instantly and its viewer opens and changes photos without motion; the language switch re-renders without a
pop; no misregistration, squish, entrance or RSVP burst (the grain stays: it is static). The title card is the plain
heading, without the poster's two stickers.
