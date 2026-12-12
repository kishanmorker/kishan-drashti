# A · Fusion: motion

Every scroll-linked value is a pure function of the scroll position. Scrolling back reverses it exactly. Positions are local `svh` from the top of each chapter. The score lives in `story.ts` (camera, outfits, worlds) and next to each element as clock keyframes (`ui/*.tsx`).

One clock (`clock.ts`) reads `scrollY` once per frame. It writes transforms, opacity, clip-paths and font axes, plus the canvas uniforms, the field colour and the bells. It sleeps when the scroll stops: no `requestAnimationFrame` runs at rest.

## Tokens

| Token | Value | Use |
|---|---|---|
| ease-out | `cubic-bezier(0.22, 1, 0.36, 1)` | taps 140-240 ms, toasts, the picker, line rises |
| ease-camera | `cubic-bezier(0.65, 0, 0.35, 1)` | pose changes, docking, retracts |
| ease-ink | `cubic-bezier(0.2, 0.7, 0.1, 1)` | a key word's axes landing (wght 200 to 780, wdth 75 to 118) |
| ease-front | `cubic-bezier(0.22, 0.55, 0.45, 1)` | kept as a token; since stage 2 the world fronts run on linear (below) |
| ease-shutter | `cubic-bezier(0.7, 0, 0.3, 1)` | the intro shutter |
| smootherstep | `6t^5 - 15t^4 + 10t^3` | the outfit change |
| linear | | the trait roll, the closing rise, the exits (`Away`), and every world front (stage 2: while the push-in fills the screen with the couple, a steady front keeps the pattern's edge visibly sweeping until the swap, when the title takes over) |

## Time-based motion (not scroll)

| What | Timing |
|---|---|
| Welcome load (once) | names stay hidden until Anek is in (1.5 s cap), then thicken from wght 200 / wdth 75 to 780 / 118 in 700 ms (ease-ink); the couple settles 8 px up in 300 ms (ease-out) |
| Kept OpenButton | its own press, gather, wave and droplet, untouched; since 12 Dec in A's inks (`theme`): the press's light flashes the kumkum pill kanku red, and the wave runs pale haldi, kesar, kanku red, kumkum |
| Entrance (once, under the kept wave) | since 12 Dec the cover is finished before the reveal: names, blessing, date and dabs are printed when the wave uncovers them (before, all but the couple waited for the sweep's end, so the wave uncovered a bare set for about a second). Under the wave the camera eases back from 1.07 over 1.7 s (`cubic-bezier(0.16, 1, 0.3, 1)`), continuing the press's lean; the scroll hint appears at 1.9 s. CSS animations only; any scroll ends it at once. Removed with it: the blessing rise, the names' ink-in, the dab press and the date wipe at the entrance (each would have shown half-drawn behind the wave). |
| Entrance registration (wow pass) | with each name, a kesar plate of the same glyphs (a `::before`, so it inherits the name's axes) lands 0.06em left and 0.05em low, under the haldi, and slides into register by 72% of 1000 ms (`cubic-bezier(0.25, 0.6, 0.15, 1)`, from 380 / 520 ms after the reveal, as the wave crosses the names), then fades out; it exists only while the entrance runs |
| RSVP burst (wow pass) | on the closing's RSVP tap: 20 dots (kumkum, and bandhani knots of haldi in a kumkum ring) start on the pill's edge, fly 24-58 px out, peak at 28% and fade; 500-620 ms plus up to 50 ms of stagger, transform and opacity only (WAAPI), removed at 720 ms. The link opens at once. Nothing under reduced motion |
| Haptic (wow pass) | one 8 ms tick when an outfit change completes: its progress reaches 1 scrolling down, or 0 scrolling back, inside one chapter (a picker jump across chapters never ticks). Only after the guest's first tap, where `navigator.vibrate` exists |
| Tahuko stamp | presses in once as it comes into view: 480 ms, from -12° and 1.5x through -3° and 0.96 to -4° and 1 |
| Gallery | photos fade in over their own average colour (360 ms); a frame scales to 0.975 on press |
| Viewer | fades in (220 ms); the photo settles from 0.96 (260 ms); slides snap with momentum |
| Press states | buttons scale to 0.98, round buttons to 0.92, pills to 0.95 and language segments to 0.92 (140 ms); outline buttons tint |
| Scroll hint on the cover | appears after 1.2 s (600 ms), leaves within the first 3 svh of scroll |
| Buttons | scale 0.98 on press, 140 ms ease-out |
| Countdown | each changed digit rolls up in its slot, 240 ms ease-out, once a second, only while the shubh din is on screen |
| Tahuko | words pop once (scale 0.94 to 1 and opacity), 220 ms each, 60 ms apart, when the line comes into view |
| Language switch | View Transition cross-fade, 180 ms, after the welcome; instant on the welcome |
| Picker | menu grows from the pill in 200 ms; a jump to the next or previous chapter scrolls smoothly; a farther jump is an instant scroll inside a View Transition whose new page is uncovered by a toran zig-zag wipe, top to bottom (320 ms, ease-camera) |
| Top-bar veil | a soft blur under the pills fades in (200 ms) while a paper chapter scrolls beneath them, and out when the stage returns |
| Toast | under the top bar: in 200 ms, out after 2.4 s |

## Scroll-linked ranges

| Chapter (length) | Range | What |
|---|---|---|
| Cover (90) | 0-3 | scroll hint leaves |
| | 10-35 / 35-60 | name lines lift 48 px and thin to wght 300, then fade: the groom's line, then the bride's (ease-camera) |
| | 10-34 | kanku dabs leave at 1.6x scroll speed and fade |
| | 10-60 | diya glow at the hands 22% to 45% |
| | 56-90 | camera COVER to MANGAL (the couple sinks and grows into a big two-shot under the coming shloka) |
| Mangalacharan (80) | 0-30 | the સાથિયો mark, the blessing, four padas and the kuldevi line rise out of their masks (4 svh apart) |
| | 45 | rest |
| | 0-80 | the MANGAL shot holds; the groom's shutter opens over it (the intros' layer is above the stage) |
| | 86-92 | lines retract, already under the shutter |
| Groom / bride intro (100 each) | 0-14 | haldi frame opens from the centre line (ease-shutter); groom only: the couple sinks to OFF behind it |
| | 0-28 | push-in 1.00 to 1.05 (ease-out), then frozen |
| | 10-28 | name: wght 200 to 780, wdth 75 to 118, 24 px slide (ease-ink) |
| | 24-34 | profession wipes in, left to right |
| | 38 | rest |
| | 40-46 / 53-57 | logline wipes in / wipes out upward |
| | 49 | rest: the logline, whole (QA, 12 Dec: it used to be whole for 1 svh only) |
| | 57-72 | hobbies wipe in line by line (2.2 svh apart) |
| | 66-71 | trait window appears |
| | 73 | rest: name, profession, every hobby and the first whole traits (the window ends at the last trait that fits in 19svh, never shorter than the tallest trait) |
| | 74-86 | traits roll through the window (linear), stopping with the last page's first trait at the window's top |
| | 88 | rest: the last whole traits (QA, 12 Dec) |
| | 90-100 | shutter closes |
| Families (120) | bride 92-100, 0-12 | the couple rises behind the bride's closing shutter to HOUSES (70svh), looking at the groom (dx -8vw) |
| | -6-10 | the varpaksh house prints line by line over the groom (2 svh apart), starting under the shutter |
| | 10-26 / 12-26 | the kanyapaksh house prints over the bride / the camera pans to the bride (+8vw) |
| | 18-32 | the toran draws outward from the knot (clip-path) |
| | 26-38 | camera recentres; rest at 44 |
| | 58-78 | the houses scroll up and fade (`Away`) as the camera pushes in to BIG (112svh) |
| | 72-80 | the blessing line rises; rest at 96 |
| | 104-122 | the line scrolls up and fades (into the shubh din) |
| Shubh din (90) | 0-20 | camera BIG to FAR (the couple small at the foot of the date) |
| | 2-20 | heading, day number, weekday, month, year, tithi, hastmelap and countdown rise (2 svh apart); the rule draws 12-22 |
| | 45 | rest |
| | 82-104 | the block scrolls up and fades while the Pithi's push-in begins |
| Pithi, Sangeet, Satak (160 each) | 0-12 | previous accents leave (1.6x) |
| | 0-22 / 22-44 | camera pushes in to DIVE (86svh, ease-out), then settles to FULL; a ±4vw drift alternates by ceremony |
| | 2-32 | world front 0 to 1 (Pithi jaali, Sangeet bandhani in 8 beats, Satak torn paper; linear); DOM field swaps at 32 |
| | 22-66 | outfit change from the joined hands (smootherstep): a brass core with a soft warm glow either side (wider behind the front), and haldi and kumkum flecks thrown off it (wow pass, below) |
| | 32-50 / 34-58 | new light comes up / residue accents enter |
| | 32-64 | title: key word axes (ease-ink), other words rise 32-54 (it can only start at the swap: the world pass draws above the title layer); the key word's second ink plate starts 5.5% / 4.5% of the font size out of register and settles under it by 56 (ease-out), then hides at 64 |
| | 78 / 82 | bell (forward only) / poster rest |
| | 86-104 | camera to CLOSE; title docks (translate + scale) |
| | 92-118 | facts rise, 8 svh each (Pithi 2 svh apart, the others 3); the date is set in the world's ink |
| | 124 | reading rest |
| | 154-172 | facts scroll up and fade (`Away`); docked title fades 154-168; the next ceremony's push-in has already begun |
| Shubh Lagna (320) | 0-24 / 24-48 | camera pushes in to DIVE, then settles to FULL |
| | 4-42 | gharchola front: zari lines lead the fill by 12%; swap at 42 |
| | 24-80 | outfit change Satak to Lagna |
| | 42-60 / 44-68 | agni comes up / toran, zari corners, શુભ / લાભ enter |
| | 42-76 | `લગ્ન` lands on its axes, its brass plate in register by 67.5; `શુભ` rises |
| | 88 / 92 | bell / poster rest |
| | 100-118 / 106-130 / 140 | CLOSE + dock / facts rise / reading rest 1 (શુભ / લાભ leave at 100-108) |
| | 150-166 / 166-186 / 192 | facts retract / four timing rows rise / reading rest 2 |
| | 220-320 | the hosts' paper rises natively over the night (toran edge), and the whole Lagna frame (couple, docked title, timings) scrolls away with it one-to-one, so no head or lone word shows over its edge |
| Hosts (content) | on view | the tahuko stamp presses in once (time-based, see above) |
| Gallery (content) | | native vertical scroll; horizontal snap strip with momentum; each photo drifts ±6% inside its frame on a named CSS view timeline (`--slide`, compositor only). The frames' depth scale was removed as the one accessory |
| Closing (260) | -70-30 | the couple rises from below as the gallery leaves, to FULL |
| | -26-16 | `પધારશોજી` lands behind their heads while they rise, uncovered by the departing gallery paper; its kesar plate is in register by 5.5 |
| | 14-52 | change Lagna to closing |
| | 28-46 | kanku dabs press into the two bottom corners, flanking the feet (scale 0.6 to 1) |
| | 62 / 68 | bell / poster rest |
| | 72-90 / 80-96 / 112 | CLOSE + dock / blessing and invitation rise / reading rest |
| | 118-126 | blessing and invitation retract into their masks |
| | 118-136 | camera CLOSE to FINAL (55svh, feet at 78.5svh) |
| | 128-140 / 148 | the RSVP pill and then the share rise in the bottom band / final rest |
| | ~160-280 | the recap paper rises natively, and the whole closing (couple, title, actions, dabs) scrolls away with it one-to-one; the start is measured (the paper's top reaching the bottom of the screen) |

## Per-ceremony tempo

- Pithi is brisk: its fact lines rise 2 svh apart.
- Sangeet is rhythmic: its bandhani cells open in 8 quantised beats.
- Satak is steady: its torn paper tears in long, even strips (all fronts run linear since stage 2).
- Lagna is slowest: a 52 svh arrival and two reading frames.

## Differences from the spec's section 12

- The Mangalacharan's shloka rises out of line masks at its reading position instead of scrolling in. Scrolled in, it would pass behind the couple.
- The intro beats moved by a few svh, so the logline is gone before the hobbies arrive in the same slot.
- The hosts, gallery and recap are real paper in normal flow. The chapter before each rises natively over the stage, so the Lagna (320) and the closing (230) each carry one extra screen at their end. The couple sinks at the start of the hosts, behind the rising paper, instead of standing in front of a scrolling list.
- શુભ / લાભ belong to the poster rest and leave as the camera moves in.
- The closing couple starts rising while the gallery leaves, so the paper never stands empty.
- The closing's kanku dabs press into the two bottom corners, flanking the couple's feet, so a two-line closing title (Hindi, English) never sits under one.
- The Mangalacharan opens with a small geometric સાથિયો (or the owner's Ganesh idol, when that slot is filled) inside its reading block, so it rises with the blessing and stays clear of the top bar.
- QA (12 Dec): the intros got a second rest at 73 (every hobby and the first whole traits on screen), and the trait roll starts at 74, so no rest shows half a trait. The Lagna's three planet glows were removed (they read as lens flare beside the title). The closing no longer stands still under the rising recap: it scrolls away with the paper.
- QA (12 Dec): in the outfit change, only cloth takes the hard front and the brass edge. Skin, ivory and gold, which differ between two looks only by a grade (the Sangeet stand-in is graded darker for night), shift tone in one soft radial wave from the hands (`tone = smoothstep(0, 1, 1.6 p - 0.6 d)`), exactly 0 at p = 0 and 1 at p = 1.

## Stage 2 (12 Dec)

- Each chapter has its own camera (see NOTES.md). The ceremonies' arrivals push in, so the screen is never a bare field between two chapters.
- Exits: reading blocks scroll up and fade with the camera (`Away` in `ui/Rise.tsx`), instead of retracting line by line before the next world. The Lagna's facts still retract in place for its timings frame, and the closing's blessing retracts into its masks before the final frame.
- No new continuous motion. The entrance, the stamp and the viewer are time-based and run once per action. The gallery's depth and drift are scroll-driven on the compositor.

## Wow pass (12 Dec, late)

- **The outfit change is the signature moment.**
  - The front is now 74% distance from the hands and 26% brush noise (it was 62 / 38, which scattered streaks over most of the cloth at once). The change now reads as one wave travelling out from the joined hands, still brush-streaked at its edge.
  - The brass core keeps its width; a soft warm glow (`#FFD98A`) sits either side of it, about 16 device px behind the front and 6 ahead, on cloth only (never skin, ivory or gold).
  - Haldi and kumkum flecks: 96 spots on changing cloth below the heads. Each lights as the front reaches it, is thrown sideways away from the centre line (18-56 px, slowing) and falls a little (6-28 px), like powder, so it never crosses a face, then fades within 0.14 of change time. Haldi flecks are light (low alpha), kumkum flecks are powder (`#D0213C`, high alpha). They are a pure function of the change progress, drawn as GL points at tiers 1 and 2 (they were brass, tier 2 only, and too small to see).
  - One 8 ms haptic tick as each change completes (see the time-based table).
- **Two-ink registration.** The page's concept (a kankotri printed in two inks per world) is made literal twice: the cover names at the entrance (time-based) and each title's key word as it lands (scroll-linked). Plates: kesar under the cover's haldi, kesar under the Pithi's turmeric, peach `#FFD9A0` under the Sangeet's gulabi, cream `#FCE7C8` under the Satak's sindoor, brass under the Lagna's ivory, kesar under the closing's kumkum. The plate is hidden (`visibility: hidden`) whenever it is not moving.
- **The RSVP burst** (see the time-based table).
- **Removed as the one accessory:** a scale press on the title's key word (1.07 to 1 over the landing). Next to the plate it added motion without meaning, and it nudged the word against the safa while landing.
