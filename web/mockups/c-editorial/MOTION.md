# C · Editorial ("Patrika"): motion

Spec section 12, as built. Units: svh of scroll (1 svh = 1% of the small viewport height). Every scrubbed beat is a pure function of the scroll position (`engine/engine.ts`, data in `chapters.ts`), so scrolling back plays it backwards exactly and a guest may stop anywhere, mid-turn included.

## Personality

Calm and precise. Everything that moves goes left to right or comes out of the kanku dot, settles exactly and never bounces. One thing moves at a time. Every beat ends on a still, readable rest with a snap point.

## The clock

- One clock (`engine/clock.ts`). The page scrolls natively (no Lenis, no `syncTouch`, no JS snap). A `scroll` event wakes one `requestAnimationFrame` loop that follows the scroll with a 0.085 s exponential lag (the feel of GSAP `scrub: 0.25`) and calls `render(pos)`. The loop stops as soon as it has caught up: nothing runs at rest (measured: 0% main thread, 0 rAF/s at rest).
- The stage is pinned with CSS `position: sticky` (100lvh tall, laid out in svh), so the Android address bar never moves the composition. The couple's feet hang from the large viewport, so they never float when the bar retracts.
- The story is 1640 svh of scroll. The stage then stays pinned for one more screen while the back matter rises over it as a sheet of porcelain with the kanku line on its top edge (the poster is covered from the bottom up; its crop edge never enters the page), and from there everything scrolls in normal flow. In the programme, each day's big date is sticky while its ceremonies scroll by (CSS only).
- Writes are cached per element and property: a rest writes nothing.

## Eases

| Ease | Definition | Used for |
|---|---|---|
| set | `power2.out` | text and couple reveals |
| cover | `power2.in` | text and couple exits |
| crease | `easeInOutCubic` | prism faces |
| glide | `power2.inOut` | pose glides, the dot's journey, the cover sheets, the text-swap lines |
| breath | `power2.out` | title axes (`wght` 120 to 760, `wdth` 75 to the fitted width) |
| line | linear in scroll (by phase) | the turns' kanku lines |
| tap | `cubic-bezier(.22,1,.36,1)` | every timed UI answer |

## Pages, swaps and masks (stage 2)

- The story is a sequence of pages. A page only gives way to the next through a **swap**, and every swap has a designed edge, so no scroll position shows an empty page:
  - **line**: the kanku line sweeps the page left to right (power2.inOut over the swap); the outgoing page stays whole to the right of it, the incoming page is already whole to its left;
  - **turn**: the same with the line of a costume change (and two lines at the Lagna: the incoming page outside them, the outgoing between them), while the couple turns;
  - **sheetIn / sheetOut**: a cover slides over the page from the right like a turned page, or away to the left, with the kanku line on its edge (glide);
  - **col**: on a cover, a short line (only as tall as the cover-line column) swaps the cover lines for the fact box.
- **The line is the painted edge of a heavy card** (wow pass): a crisp 2 px kumkum edge (no glow on paper; the lit line of the night keeps its glow), a 1 px highlight on the side of the sheet on top (`data-side`), and a soft cast shadow on the page beneath. For text swaps and turns the incoming page is the sheet on top, sliding in from the left: its edge is drawn on the paper (`.edge`, 12 px of highlight on the sheet, 56 px of shadow on the old page, under the text and the couple, who stand in front of the page), riding the line with transform and fading in over its first 40 px so it never pops in at the screen's edge; at the Lagna the right ink sheet has its mirrored edge. A cover sheet lies over everything, so its line casts the shadow itself (`data-cast`: to the left as it slides in, to the right as the bride's cover leaves). The page sweep and the back sheet cast theirs from their own box (`box-shadow`, so the sweep now rests at -112%, off the page with its shadow).
- Blocks are clipped with `clip-path: inset()` exactly at the line, padded 0.3 em on every other side, so no matra or reph is ever cut except by the line itself. A block that is not on screen is clipped away and takes no taps; it is never `display: none` or `aria-hidden`. Until the engine's first render every stage block is masked by CSS, except the cover's.
- A ceremony's word is revealed by the line as a hairline and **inks in while the line crosses the couple** (wght 120 to 760, wdth 75 to the fit), so the big word arrives with the turn.

## Scrubbed beats (global svh; S = snap rest)

| Swap or beat | svh | Notes |
|---|---|---|
| Cover rest | S 0 | The names, blessing and date; the couple in HERO. |
| Cover to Mangalacharan | line 28-52 | The couple glides HERO to STAND 34-70. The chandlo scales in 50-57 above the shloka. |
| Mangalacharan rest | S 78 | |
| The chandlo flies to the bar | 100-118 | It shrinks to 0.75 and merges with the picker chip's dot. |
| Mangalacharan to "meet the couple" | line 106-128 | મળો વર-કન્યાને breathes in 114-136, beside the couple. S 142. |
| The groom's cover slides in | sheetIn 158-182 | The masthead breathes in 180-198. The couple is hidden behind the covers 182-404. S 202 (cover lines). |
| Cover lines to the fact box | col 228-246 | S 262 (traits). |
| The bride's cover slides in over his | sheetIn 282-306 | Masthead breath 304-320. S 324, col 350-368, S 384. |
| The bride's cover slides away to the left | sheetOut 404-428 | The groom's family is already set under it; પટેલ પરિવાર breathes in 418-440. S 455. |
| Groom's family to bride's family | line 488-508 | શાહ પરિવાર breathes 496-516. S 524. |
| Families to countdown | line 544-564 | S 584. Digits roll once a second only between 540 and 700. |
| Countdown to Pithi | turn 630-700 | Title breath 651-697. S 732. |
| Pithi to Sangeet | turn 780-850 | Breath 801-847. S 882. |
| Sangeet to Satak | turn 930-1000 | Breath 951-997. S 1032. |
| Satak to Lagna | the special 1080-1165 | Breath 1105-1157. S 1204. |
| Lagna to hosts | turn 1260-1330 | નિમંત્રક પરિવાર breathes 1281-1327. S 1352. |
| Hosts to the tahuko | line 1378-1398 | S 1408. |
| Tahuko to gallery | line 1420-1444 | The couple's window rides on the line (covered). S 1462 (a long rest, 66 svh, for swiping). |
| Gallery to closing poster | line 1528-1552 | The couple is set by the line in HERO (reception outfit); પધારશોજી breathes 1544-1580. S 1600; the soft bell once at 1596. Then the back matter (the programme first) rises over the pinned poster (100lvh) and the page scrolls on. |
| The back cover's monogram (normal flow) | its top from 92% to 38% of the screen | The initials ink in from hairline like a title's breath (wght 120 to 760, wdth 75 to 100, power2.out), the bride's a quarter beat after the groom's; scrubbed by the scroll, so scrolling back thins them again. The scroll listener writes only while the cover is near the screen (IntersectionObserver); nothing at rest. Reduced motion: set at rest. |

## The kanku turn (one turn = 70 svh, f = 0..1)

| f | Kanku line |
|---|---|
| 0-0.04 | waits at x -2 |
| 0.04-0.30 | crosses the empty page to the couple's box, fast |
| 0.30-0.96 | crosses the couple to past the grid's right edge (and the window's), slowly: scroll time is spent on the clothes |
| 0.96-1.00 | holds off screen; at f = 1 the base image swaps to the new look |

- The new paper is a solid panel whose right edge is the line; the bar has no surface of its own on the stage, and each control (picker chip, each language, mute) flips its ink as the line passes its own centre (120 ms colour transition).
- The face lock: each head (from the safa or veil top to the neck) is a window above the prisms showing one whole look; it switches when the line reaches the middle of that face, and the prisms have holes there. Faces never split; only the clothes turn.
- Seven prisms, centred on the joined hands. Prism i turns with t = clamp((X - Li) / 1.4w), c = easeInOutCubic(t): the new face grows from the prism's left edge (`scaleX(c)`, `brightness(0.78 + 0.22c)`), the old face shrinks to its right edge (`scaleX(1 - c)`, `brightness(1 - 0.22c)`). Faces are 2 canvas px wider than the prism, so there is never a gap. Every pixel is the old look, the new look or a foreshortened slice of one of them: no cross-fade, ever.
- Tier 1 drops the brightness; tier 2 replaces the prisms by a hard wipe (one `clip-path` polygon on the new look).

## The Lagna special (85 svh)

| f | Left line | Right line |
|---|---|---|
| 0.05-0.30 | from the left edge to the couple's box | from beyond the right edge toward the hands, linearly over 0.05-0.80 |
| 0.30-0.80 | from the box to the hands | (same) |
| 0.80-0.86 | the lines merge; a 10 px kumkum-lit knot glows on the hands; the bell once per session (not on scroll-back), one 12 ms vibration | |
| 0.86-0.95 | the merged line and the knot fade out (opacity: a line, not a picture) | |
| 0.95-1.00 | hold, then swap | |

Prisms 0-2 turn from the left line, 4-6 from the right line (mirrored), and prism 3 (the hands) as two halves that finish exactly as the lines meet. The ink panels close in from both edges with the bandhani sky riding in them (window and counter-window, so the dots stay still).

## Timed beats (only ever an answer to a tap)

| Beat | Duration and ease |
|---|---|
| The door (kept OpenButton, behaviour unchanged, C's theme) | Press: the kept glass lights and merges the droplet; the page (painted whole: doorposts in canvases, real knob and underline) leans in towards the card for about a second; then the wave rings out of the card: ink at the back, kumkum on it, kumkum-lit ahead (C's kanku line as a ring), and the cover is under it. |
| The entrance, like opening a magazine (once per reveal) | Built paused during the reveal's commit (so the kept sweep's picture is its first frame), played when the sweep lets go (`html[data-sweep]` removed, +80 ms; at most 4 s): the couple settles from scale 1.06 to 1 about their feet (1300 ms, tap); the names ink in from hairline at normal width (900 ms each, +140 ms and +260 ms); the blessing and the date are set left to right (620 ms, +260 ms and +380 ms); the bar fades in last (420 ms linear, +820 ms). |
| Countdown digit roll | 240 ms `power2.out`, only the digits that changed, once a second, only while the countdown is near |
| Bar control ink flip (per control) | 120 ms linear |
| Picker sheet | grows from the chip (clip-path) 320 ms in, 240 ms out, tap ease |
| Page sweep (picker, programme titles, back to top) | 260 ms in (`power2.in`) + 260 ms out (`power2.out`): a solid panel of the target's paper behind the kanku line |
| Toast (share, copy, calendar) | 160 ms in, 2.4 s hold, 160 ms out (opacity) |
| Pressed states (every control of C, never the kept button) | scale 0.96 (titles and links 0.98) and a tone, 160 ms tap ease |
| Gallery strip | native momentum (a flick carries on and snaps cleanly to a photo, `scroll-snap-type: x mandatory`); buttons use the browser's smooth scroll. While the strip moves, each photo drifts up to 22 px against the swipe inside its frame (transform, one rAF per scroll event, nothing at rest). A photo fades in over its dominant colour when it has loaded (240 ms). |
| Gallery viewer | opens with the ink coming up (220 ms linear) while the photo grows out of its frame (FLIP, 340 ms tap); closes in 160 ms (opacity); swipes natively, one photo at a time (`scroll-snap-stop: always`). A vertical swipe drags the photo with the finger while the ink thins (its own layer's opacity); past 110 px it closes, short of that it settles back (220 ms tap). |
| Contact sheet (wow pass) | a tap on the folio: the porcelain sheet grows out of the folio (clip-path inset from the folio's box to the screen, 320 ms tap) and closes back into it (240 ms tap). A frame opens the viewer on top (the same FLIP, from the frame); closing the viewer returns to the sheet. Instant under reduced motion. |
| Gallery folio digit | only the digit that changed rolls in its cell, the way the photos went (up for the next photo, down for the previous one), 240 ms `power2.out`, once per change; none under reduced motion |
| Haptics | `navigator.vibrate(8)` on primary taps (map, calendar, RSVP, share, gallery); 12 ms once at the Lagna meeting |

## Never

A bounce or overshoot, an idle loop (the countdown's seconds are the only one, and only near its spread), a fade-and-rise, a cross-fade, an empty page between two spreads, a split face, page parallax (the only parallax is inside the gallery's frames, and only while the strip moves), or hover-only motion. Reduced motion (and tier 3, screens below 320x560, 200% zoom) is a designed linear magazine with no transitions at all.
