# E · Dreamy ("Antarpat"): motion

One clock (`story/clock.ts`): a passive scroll listener sets the target position; one `requestAnimationFrame` follows it with a soft scrub (exponential follow, time constant 0.2 s, about ScrollTrigger's `scrub: 0.8`), runs `stateAt(P)` (`story/state.ts`), toggles the text frames, writes the title masks and draws the stage only if a uniform changed. When the scroll has settled and no pulse is running, the loop stops: zero frames at rest.

**Stage 3, the phone scroll models** (`?mode=`, `story/scenes.ts`): in `free` and `rest` the clock keeps the soft scrub (rest maps the scroll piecewise-linearly, one screen per scene). In `swipe` and `story` the shared engine scrolls the page on each scene's own clock and E's clock follows it exactly (no smoothing): the eased scroll fraction is turned back into linear time and played through the pair's designed timeline (scrubbed ranges at their tempo, 3 ms per svh where nothing moves, 300 ms after a text threshold when more follows, at least 650 ms). The loop runs only while a transition moves.

Two kinds of motion, never mixed on one element:
- **Scrubbed** (sky, couple, veil, mist, focus, lanterns, the deck's rise): a pure function of the smoothed scroll position. Scrolling back replays it exactly.
- **Triggered** (words, pulses, sounds): toggled when the smoothed position crosses a threshold (0.5 svh hysteresis), then played in time by CSS.

Positions are in svh. "Local" counts from a chapter's start; "global" from the cover. The track is 1310 svh; the final block follows in normal flow.

## Personality per world

| World | Feel |
|---|---|
| Dawn (welcome to shubh din) | Still and slow. Nothing moves unless the guest scrolls. |
| Pithi | The veil at the default speed; marigold muslin, coarse folds. |
| Sangeet | The bokeh steps faster (near dots 1.6x) and one dot in twelve is a sharp mirror-work glint. |
| Satak | Kesar sparks rise steadily along the breeze, with a sway that follows scroll, never time. |
| Lagna | Slows to a stop, holds while the sun sets above the cloth, then lowers the antarpat. |
| Closing | Rises: lantern glows and a silk veil lift the night into the next dawn. |

## Chapters

| # | Chapter | Global (svh) | Local beats | Easing |
|---|---|---|---|---|
| 0 | Welcome | fixed | Still until touched. Tap: the kept sweep (unchanged). Under the wave, the veiled cover (sheer organza, about a third of the light over the faces); at the sweep's end (or 1.2 s after `onReveal`) the veil lifts like a breath: it gathers and rises 7 px with a 1.4% swell (the inhale, 0-22%), then drifts off along the breeze with its crisp hem crossing the couple (the exhale); the couple swells 1.2% and settles with it. | Unveil 1500 ms `cubic-bezier(0.45, 0, 0.2, 1)` keyframes, transform only; couple breath 1500 ms; diya glow 0.45 to 0.30 over 1400 ms; top bar in 240 ms ease-out. |
| 1 | Cover | 0-15 | Rest at 0. Scroll hint after 6 s without a scroll, once per visit. | - |
| 2 | Mangalacharan | 15-85 | 0-32: mist 76 to 16 svh (cubic out: it gathers quickly, so the safa never lingers alone) while the couple softens (2-20); the names stay over the dissolve until 14 and the date until 6; the blessing stays. 6-18: the first light blooms (scale 0.55 to 1). 12: શુભ / લાભ (+300 ms). 12-34 (wow pass): the first light's rays descend through the shloka (one painted layer, scaleY 0.3 to 1 from the light, cubic out; opacity 11-19) to a pool of light on the mist at the foot of the screen; the shloka, set larger and lighter (30 px, 26 px at 360), appears line by line as the light reaches each line (13, 16, 19, 22; 4 svh each), and the kuldevi line rests in the pool (29). 63-70: the first light and its rays fade before the words leave (they vanished at the boundary). Rest 60. (Stage 2: the dissolve was 0-50 with the names gone at 0, which left the blessing alone over an empty mist.) | Mist cubic out; first light linear in scroll; rays cubic out; lines linear in scroll. |
| 3 | Groom intro | 85-200 | 0-8: the curtain drifts in under the opaque mist. 5: hidden swap to the solo. 8-40: mist 16 to 60 svh. 12-34: `મળો વર-કન્યાને`. 34-42: focus pull. 40: the name lands with the curtain's exposure pulse. 42: profession, hobbies, logline. 60: they leave; 62, 74, 86, 98: trait pairs. 40-115: push-in 1.00 to 1.05. Rests 52, 68, 80, 92, 104. | Mist and focus sine in-out; push-in linear; pulse 60 ms up, 180 ms down. |
| 4 | Bride intro | 200-330 | 0-70: the curtain crosses left to right (centre 375 px at 426); the swap line is its centre. His name is wiped left to right over 8-42% of the pass, hers uncovered over 58-92% (never both at once). 5: his traits leave. 60-68: her focus settles. 62: her credits. 70: exposure pulse. 85: credits leave; 87, 99, 111: trait pairs. 70-130: push-in. Rests 77, 93, 105, 117. | Pass sine in-out. |
| 5 | Families | 330-445 | 0: her text leaves. 0-10: mist 60 to 16 svh; 0-9: the curtain drifts out. 2: the big title in the sky. 3-23.5: the names lockup (ચિ. આરવ, two diya lights, સૌ. કાં. પ્રિયા) rests on the pearl at 44svh. 10: hidden swap to the couple. 11-32: the mist falls to the solved families line (44-60svh); they rise out of it, faces above their names, and sharpen over 11-26. 22.5: his block arrives while the card leaves (their thresholds overlap by 1 svh, so even a jump into the hand-over finds one of them; the mist is never empty). 70-95: focus racks to her. 72: his block leaves; 92: hers. Rests 62, 105. | Mist rise cubic in-out, fall sine; rack sine in-out. |
| 6 | Gallery | 445-515 | 0-30: mist 48 to 14 svh (no faint couple under the deck). 18-32: the deck rises (translateY 40 to 0 px, opacity 0 to 1). 22: heading. Horizontal swipes only at the rest (50). | Deck rise cubic out. |
| 7 | Shubh din | 515-570 | 0-15: the deck sinks (cubic in). 2: heading leaves. 0-30: the top strip warms toward godhuli rose. 16: the lines, 60 ms apart; countdown digits roll 300 ms, once a second, only while the beat is on screen. Rest 42. | Lines `cubic-bezier(0.22, 1, 0.36, 1)`. |
| 8-10 | Pithi, Sangeet, Satak | 570-700, 700-830, 830-960 | 0: previous facts leave. 0-20: mist sinks to the date mark's solved line (58-74svh). 0-70: the organza band (0.38 of the screen's breeze span wide), c(p) = -0.35 + 1.70 sine(p), drawn over the mist; the outfit, sky and mist change exactly under its leading hem (2 px feather), so the new world shows through the weave; its sheen slides from the leading to the trailing side (0.8 to -0.8 of the half-width) and its sequins twinkle with scroll; the outgoing title wiped by the leading hem, the incoming uncovered by the trailing hem; pills re-tint at p 0.5; chime at p 0.5. 60: the date mark (numeral and weekday, then the time 90 ms later). 85: it leaves; 85-110: mist rises to the details solve; 104: details. Rests 77 and 120. | Veil sine in-out; mist cubic in-out; facts 260 ms in, 200 ms out. |
| 11 | Shubh Lagna | 960-1160 | The antarpat (wow pass): a rose-pearl silk held at its two top corners (its top edge dips up to 12 px between the hands, held flatter under a tall title so that its edge clears the subtitle and the safa stays covered, and 8 px more while it is lowered; it billows less than the breeze silk), with a woven kumkum border under its hem (a gold zig-zag toran with pearl bindis between two gold rules, a row of bandhani dots below) and a kumkum sathiyo of lines and dots in a ring of gold dots, between the bride and the groom; 0.76 over the couple (they wait behind it as soft shapes), defocus lod 2.2, no floating bokeh over it. 0-40: it descends (quad out) until it covers the couple; `સાતક` wiped by its lower edge; 6-22: the hem and the border, 10-26: the sathiyo; 18-40: the mist sinks with it (never ahead of its lower edge). 40-60: hold; 42-54: the swap rides a bright sheen that slides down the cloth (sine), its core hiding the seam; 42-56: the mist changes with one blend (it followed the sky line and showed a seam below the cloth); 40-56: sunset above it (OKLab, morning, godhuli, night); 52: title and subtitle. 60-110: the cloth is lowered (sine in-out): the safa first, then the faces, then the hands (diya 0.6 to 0.8, scrubbed; bell if sound is on and one 12 ms haptic, once per session, forward only), then the clothes; 60-108: a warm light spills over its top edge and finds their faces first. 98: the date mark on the mist. 125: it leaves; 125-150: mist rises; 144: details. 165: they leave; 165-173: the mist settles lower (62 svh at most) and the couple comes back into focus, so the joined hands and the diya glow stand above the lamps; 172: four lamps, 120 ms apart. Rests 117, 157, 187 (no rest on the held cloth: snapping would pull a guest who stops mid-reveal back under it). | As listed. |
| 12 | Hosts and kids | 1160-1230 | 0: lamps leave. 0-20: mist to 46 svh; glow 0.8 to 0.4. 18: heading and lists. 35: they leave; 35-41: the mist sinks to the kids' line (62 svh at most). 42: the kids' line. Rests 27, 57. (The kids' lantern glow was removed in QA's "one accessory" pass.) | Mist cubic in-out. |
| 13 | Closing | 1230-1310, then the final block | 0: kids' line leaves. 0-20: mist sinks. 0-80: the lantern organza rises (sine in-out; as sheer over the sky as over the couple), lantern glows rise 1.0-1.6x with a scroll-driven sway, behind the couple; the new dawn and the closing outfit change under its rising leading hem; `પધારશોજી` uncovered by the trailing hem; chime at p 0.5. Then the final block scrolls up in normal flow; the mist line follows its top (never above 14 svh); about a dozen lanterns keep rising with scroll and stop when the finger stops; the title leaves once the mist passes 30 svh. | - |

## Time-based moments

| Moment | Duration | Easing |
|---|---|---|
| Welcome unveil | 1400 ms | `cubic-bezier(0.45, 0, 0.2, 1)` |
| Stage hand-off | 240 ms canvas opacity, on an identical frame | linear |
| Jump pass (sheet "See it in the invitation", back to top, keyboard focus into another beat) | 700 ms veil, words return as the silk leaves (from 78%) | sine in-out |
| Fact lines in / out | 260 ms (60 ms apart) / 200 ms | `cubic-bezier(0.22, 1, 0.36, 1)` / ease-out, opacity only |
| Freeze pulse | 60 ms up, 180 ms down | linear |
| Lamps | 260 ms each, 120 ms apart | ease-out |
| Pill re-tint | 300 ms (two glass layers cross-fade) | ease-in-out |
| Sheet open / close | 420 / 300 ms | `cubic-bezier(0.32, 0.72, 0, 1)` |
| Press feedback | 140 ms, scale 0.98 | ease-out |
| Countdown digit roll | 300 ms, once a second, only near its beat | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Gallery deck | the top card follows the finger (lift, at most 4 degrees of turn); release: a soft spring with the flick's velocity (a flick moves one card, a hard flick two, a drag past 28% one); rAF only while the spring moves | spring (`ui/Viewer.tsx`) |
| Gallery viewer | grows out of the card and closes back into it (about 300 ms scale and opacity); swipe with momentum; drag down to close; instant under reduced motion | spring / `cubic-bezier(0.32, 0.72, 0, 1)` |
| Toast (share, copy, calendar) | 200 ms in, shown 2.4 s; it rises above the control that asked for it when its usual place (28 px from the bottom) would cover that control | ease-out |
| RSVP burst (wow pass) | 600-690 ms: 26 particles (pearl lights, haldi and rose dots, kumkum and haldi kodi of four dots) spread from the WhatsApp button, rise a little and fade; Web Animations, transform and opacity only; the nodes are removed when it ends; none under reduced motion | `cubic-bezier(0.2, 0.7, 0.3, 1)` |
| Touch glow (wow pass) | while one finger rests or moves on the sky (not on a control, the deck, the viewer, the sheet or the bar): a 200 px warm pearl glow under it, in 160 ms, out 460 ms; its position is written once per frame only while the finger moves; nothing at rest, none in Pages mode or under reduced motion | ease-out |

## Stage 3: the scroll models' timings

| Transition | Designed time | Notes |
|---|---|---|
| A breeze veil (shubh din to Pithi, Pithi to Sangeet, Sangeet to Satak) | 1.45 s | the veil itself 1.4 s, linear in time (its own sine ease shapes it) |
| Satak details to the held antarpat | 2.48 s | descent 1.3 s, then the night falls above the held cloth 1.15 s |
| The antarpat lowered (held to the Lagna date mark) | 2.23 s | the lowering 2.2 s; bell (sound on) and one 12 ms haptic at the joined hands |
| Mist hand-overs (cover to Mangalacharan, into an intro, families, gallery, shubh din, hosts) | 0.86-1.65 s | |
| Text steps (trait pairs, lamps, the kids' line) | 0.65 s | the change at once, then the push-in settles |
| Hosts to the closing | 3.06 s | the lantern organza 1.7 s, then the final block rises with the scroll |
| Pages of the final block | 0.7-1.1 s | 1.1 ms per px |
| Several scenes at once (chapter list, ceremonies sheet, back to top) | 700 ms | E's own veil pass |
| Engine: finger preview | up to 30% of a transition | springs back in 240 ms |
| Engine: second swipe during a transition | 3x speed, then one more step | |
| First-scene hint | 3 nudges of 1.7 s, then still | gone after the first move |
| Story threads | one CSS transition per scene over its dwell | frozen while held or paused |
| Chapter list and palette sheet | 380 ms rise, 240 ms scrim | none under reduced motion |
| Palette switch | instant, live | the stage redraws once |

## Reduced motion

Pages mode: each beat is a full-height section in normal flow with its own static sky, halo, mist and couple image. No veil, focus pull, push-in, snap, unveil, lanterns, digit roll or jump pass. Lines appear without transitions; the sheet opens instantly.
