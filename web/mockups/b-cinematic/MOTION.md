# B · Cinematic: motion sheet

One personality: a patient camera, decisive edits. Everything on the stage is a pure function of the scroll position
(`beats.ts` → `evaluate()`), so scrolling back replays it exactly. Scrubbed motion is linear in scroll unless an easing
is named. Timed motion arrives on `cubic-bezier(0.22, 1, 0.36, 1)` and leaves on `cubic-bezier(0.65, 0, 0.35, 1)`;
nothing uses a plain ease-in. Lengths are in `svh` of scroll; `@` is a threshold (fires once when crossed, ±2svh
hysteresis, reversed when crossed back). When the thumb stops, the stage draws zero frames.

## Editing grammar

| Device | Meaning |
|---|---|
| Ring of ember light from the joined hands (agni-rekha) | A new ceremony |
| Gold-thread ring (no orange) | Light coming up: the date (from Priya's hand), the closing (from the dark) |
| Cut (bars shut, black, open) | A new shot (Aarav to Priya, picker jumps) |
| Fade through dark | A new idea (the Lagna to ઝલક); it lands on kohl night with stars (55%), never on black |
| Supers wipe on left to right | Text arrives only when a shot settles |

## Entrance (after the kept sweep)

The film mounts behind the wave finished: the pre-painted first frame (the title card), the matte band, the deity line
and the date are all in place, so the wave reveals a complete title card (since 12 Dec 2026; it used to reveal a
letterboxed frame whose bars, band and lines arrived only after the sweep, which read as an unfinished stage behind the
wave). What follows the reveal:

| t | What | Duration | Easing |
|---|---|---|---|
| ≈ 2-3 s | The stage boots once the kept sweep's last canvas has gone (at the latest 3.2 s; at once on a scroll or a deep link), on a frame identical to the pre-painted poster; its light settles | 0.8 s | arrival |
| + 0.8 s | When the light has settled (and the guest is still on the title card), the lamp passes over the names and the couple: the first poster is freshly lit too | 1.15 s | easeInOutQuad |

The boot never takes a long task: the shaders compile on the driver's threads (`KHR_parallel_shader_compile`, polled
between frames), the title card's cast was decoded off the main thread during the welcome, and the upload, the normal
map (three steps), each trial of the title fit, the title raster and the night plate each take a task of their own
(`idle.ts`). Looks ahead of the guest are made the same way in idle periods, so a frame only draws.

Reduced motion opens the stills, which have no entrance.

## Chapters (scroll length, then what moves)

| # | Chapter | svh | Motion |
|---|---|---|---|
| 0 | Welcome | 0 | Still, lamp-lit (names ivory-to-brass under a warm key, the couple lit, brass rim). The kept OpenButton is a brass ticket at the foot, above the date line, on a low brass pool of light. Press: its gather (600 ms) draws the page down into the ticket, then its wave rises from there like footlights (kumkum, ember, brass, lamp-white) and reveals the finished title card; then the entrance above. |
| 1 | Title card | 40 | Rest/snap at 0. 0-40: key light travels from upper left toward upper centre (azimuth −140° → −105°), camera 1.00 → 1.02 about the hands. |
| 2 | Mangalacharan | 75 | 0-20 lights down (1 → 0.08, title 1 → 0, easeInOutSine): a tungsten dim (the art darkens multiplicatively and warms, keeping its own contrast) down to solid figures in shadow, a dark indigo silhouette with a thin brass rim (1.7px, on the edges facing the key), never see-through; deity and foot lines wipe out @2. 18-28 diya glow 0 → 1 (easeOutQuad). 28-50 shloka lit word by word (opacity 0.15 → 1 per `Intl.Segmenter` word). @50 શુભ / લાભ, the chaubundi and the kuldevi line wipe in; temple bell if sound is on. Snap 52. |
| 3 | Intertitle + Aarav | 90 | 0-8 bars close to mid-screen (easeInOutCubic). @8-15 `મળો વર-કન્યાને` on black. 16-22 bars open. 22-30 push-in 1.00 → 1.05 about the chest (easeOutQuad), wordless. @29 freeze: name cuts on, exposure +8% decaying over 240 ms, column A wipes in; snap 30. @56 column A out; @57 rest B: the hobbies as a cast list and every trait at the foot (two columns); snap 58. Camera creeps 1.05 → 1.07. |
| 4 | Priya | 72 | @0 cut (bars shut 120 ms, black 60 ms, open 220 ms; at most one black per 600 ms). 0-8 push-in. @7 freeze; snap 8. @37 rest B (hobbies, every trait); snap 38. @66 the notes wipe out; 66-70 the light goes down on her (lights 1 → 0.1, easeInOutSine: a rim-lit silhouette, her name dims); 70.5-72 the dark figure leaves the empty spot. |
| 5 | Date (first light) | 70 | 0-24: the gold-thread ring opens from where her hand was (the couple's hands in the next shot; ignition 0-4) and turns her empty spot and her dimmed name into the two of them, lit (easeOutCubic: it blooms fast, then slows to the corners); camera 1.068 → 1.00 about her chest. @26 billing wipes in; snap 28. 28-70 key travels left to right; camera 1.00 → 1.03. Countdown (days, hours, minutes) rolls once a minute (240 ms strip translate) only while visible. |
| 6-9 | Pithi, Sangeet, Satak, Shubh Lagna | 130 (Lagna 160) | The ceremony change below, 0-85; snap 85; then the dwell: key travels across, camera 1.00 → 1.04; settle bell (at most every 8 s). Lagna: @118 billing out, 118-132 camera 1.00 → 1.06 (easeInOutQuad) and the four programme lamps light in order; @132 programme in; snap 134; hold to 160. |
| 10 | ઝલક (screening room) | 64 | 0-12 fade through dark: the Lagna's lights 1 → 0.05 over 0-8 (they become silhouettes, as in the Mangalacharan), then the silhouette leaves 8.5-11 (dark on dark, behind the lit screen; never a see-through couple), plate 1 → 0.55 over 0-12 (easeInOutSine); its title goes first (gone by 7); camera 1.06 → 1.00. @9 the screen lights (the frame cuts on, the gate fades up 450 ms); snap 12. Swipe, buttons or keys advance one frame (mandatory snap; a 16px frame line passes through the gate; a detent as each photo passes: `vibrate(6)` and, with sound on, a 20 ms soft click). No stage motion. |
| 11 | પધારશોજી (closing) | 120 + 76 tail | 0-75 the gold thread from their hands (easeOutCubic: it blooms fast while the screen leaves @4.5, then slows to the corners); ignition 0-7. @80 billing (blessing, invitation, WhatsApp reply) wipes in; snap 85; camera 1.00 → 1.02. @106 billing out; the recap's night floor rises over the lit closing. |
| 12 | Recap | measured | Normal scroll on its own floor (a fog edge, then Raat): a programme by day. |
| 13 | Credits | measured | Native scroll at the guest's own speed; the stage holds still behind the floor; the trailing fog edge uncovers the couple in warm light (closing look, lights 0.8). |
| 14 | Post-credits and final card | 150 (the page ends at 50, or about 40 with the URL bar hidden) | A stage beat with two fixed frames over the whole lit couple. The kids' tahuko is already on under the credits (from −100), so the credits roll up off it; snap 8. @26 it wipes out; @30 the final card wipes in (names, closing line, date, reply, share, watch again); snap 40; it holds to the end of the page. |

## The ceremony change (local u = 0..1 over 85svh)

| u | What happens | Easing |
|---|---|---|
| @0.01 | Previous billing wipes out (160 ms) | |
| 0.034-0.08 | The floor that carried it sinks (fog 1 → 0.35, its line held at the old billing): the whole couple stands in shot for a breath, never an empty floor (starts after the billing's 2svh hysteresis, so words never sit on a sinking floor) | easeOutQuad |
| 0.07-0.21 | Bars close to a 2.39:1 slit on the hands; camera to 1.08 | easeInOutCubic |
| @0.18 | Next ceremony's time card wipes into the bottom bar (280 ms) | arrival |
| 0.21-0.32 | Ignition: white-gold point at the hands; ring 0 → 0.05 | easeOutQuad |
| 0.32-0.44 | Bars release; ring 0.05 → 0.25; the time card leaves with the bar | easeOutCubic |
| 0.44-0.92 | Burn: ring crosses the frame to 1.08; camera 1.08 → 1.00; embers lift (life 0.7-1.2 s, rise 40-140 px, easeOutCubic) | easeInOutSine |
| 0.92-1.00 | Settle: fog 0.35 → 1; @0.96 new billing wipes in and the lamp passes (timed, below; the Lagna gets the agni instead) | easeOutQuad |

Hard threshold only: a pixel is the old world, the line, or the new world. Where the two outfits agree (faces, hands,
ivory) the swap is soft and invisible (the cloth gate); where cloth changes, the line is only a thin white-gold seam
(no ember glow, no orange edge, embers at 0.12 x the gate): the fire lives on the sky and the giant title. No ghosted
cross-fade anywhere. Variants: Sangeet uses a cooler
line and 60% embers; date and closing use the gold thread (≤ 30 slow specks, life 1.6-2.4 s); the Lagna ring leaves the
wedding-night planets flaring behind it. `?burn=thread` puts the gold thread on every change.

## Timed motion

| Element | Duration | Easing | Property |
|---|---|---|---|
| Stage takeover (light settles) | 800 ms | arrival | relight, shadow, grain uniforms |
| Entrance (bars, band, supers) | 1.05 s / 0.5 s / 0.6 s, staggered as above | arrival | `translateY`, `clip-path` |
| Supers in / out | 280 ms (+30 ms a line) / 160 ms | arrival / exit | `clip-path: inset()` left to right |
| Freeze flash | 240 ms | easeOutQuad | exposure uniform |
| Lamp pass (a poster lands: the title card after the entrance, the date, Pithi, Sangeet, Satak, પધારશોજી; on arrival from above or a jump, not when scrolling back into it; once per 1.5 s) | 1150 ms | easeInOutQuad travel; in over 12%, out over the last 25% | glide uniform: a warm band carried from the key's side (left) to the far side across the couple, more on the surfaces turned toward it (normals from the cutout's alpha); the poster type glints as it passes. Strength 0 at the end: the rest frame is the plain look |
| Agni flicker (the Lagna poster lands, arriving; at most once per 6 s) | 1700 ms | attack 85 ms, three detuned flickers (7.3, 12.9, 19.7 Hz), release from 30% | flick uniform: warm firelight from below on the couple (more on surfaces turned down) and the title; 0 at the end |
| Cut | 120 + 60 + 220 ms | exit / arrival | bar `translateY` |
| Jump cut (picker, deep link, focus) | 180 ms shut, ≤ 600 ms wait for the look, 300 ms open | exit / arrival | bar `translateY` |
| Picker menu | in 180 ms, out 140 ms | arrival / exit | `translateY(-8px)`, opacity |
| Language switch | 160 ms dip | linear | text opacity |
| Gallery screen on | 450 ms | arrival | opacity of the gate block |
| Gallery advance | native smooth scroll (instant under reduced motion) | browser | scroll |
| Photo arrives | 400 ms over its dominant colour | arrival | `img` opacity |
| Viewer | opens and closes as a native modal dialog (no animation) | | |
| Toast (share, copy, calendar) | rise 200 ms, hold 2.4 s, drop 160 ms | arrival / exit | `translateY` |
| RSVP press | 26 brass embers rise off the button (each 420-640 ms after a 0-60 ms stagger; the layer is removed at 720 ms); WhatsApp opens at 320 ms | arrival (rise), linear (fade) | `transform`, `opacity` of spans in a fixed layer (the billing's wipe clip cannot cut them) |
| Button press (every film and stills button) | 140 ms in, 200 ms out | arrival | `scale(0.97)` |
| Haptic tick | `navigator.vibrate(8)` on primary taps | | |

## Reduced motion

`prefers-reduced-motion: reduce` opens the designed stills (`ui/Stills.tsx`): one still frame per beat with the same
words, order and actions; no rings, bars, push-ins, embers, wipes, rolling digits, entrance or photo fade, no lamp pass,
agni flicker or RSVP embers; instant gallery scrolling. The Mangalacharan still keeps the couple as solid dark figures
with a thin brass rim (CSS `brightness`, `drop-shadow`), never a dim ghost. The end blocks carry their own still of the couple (there is no stage behind them).
