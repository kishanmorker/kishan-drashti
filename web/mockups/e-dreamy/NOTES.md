# E · Dreamy ("Antarpat"): notes for the owner

A portrait in a pastel sky. The couple floats on dawn mist while the sky keeps the wedding's hours (lilac first light, a haldi morning, a violet Sangeet night, a pista Satak morning, the Lagna dusk falling into night, the next dawn). Every change happens behind one material: a sheer veil of bandhani light that crosses on one breeze (lower left to upper right), like the antarpat held between a bride and groom. Inside its densest core the outfit and the sky switch pixel by pixel (old, new or bright silk, never a ghosted mix). At the Lagna an antarpat (rose-pearl silk with a woven kumkum border and a kumkum sathiyo) comes down from the top, is held over the couple while the sun sets above it, and is lowered: the safa first, then their faces, then the joined hands as the diya light blooms and the bell rings.

Open: `http://127.0.0.1:8771/mockups/e-dreamy/` (phone size). Spec: `review/redesign-2026-12-11/specs/e-dreamy.md`. Timings: `MOTION.md`.

## Flags

| Flag | Effect |
|---|---|
| `?mode=swipe|story|rest|free` | stage 3: the phone scroll model (default `swipe`; reduced motion keeps Pages mode, unchanged) |
| `?palette=rang|pastel|haldi|rani|peacock|gulabi|mehendi` | stage 3: the colour palette (default `rang`; the guest's choice is remembered) |
| `?style=1|2|3` | the couple art style (kit): 1 semi-real (default), 2 watercolour, 3 photoreal |
| `?lang=gu|en|hi` | language (also remembered) |
| `?to=Name` | `પ્રિય Name,` above the names (tags and control characters stripped, 40 characters); stripped from shared links |
| `?open=1` | skip the welcome (development only) |
| `?pages=1` / `?nogl=1` | force Pages mode (the reduced-motion story) |
| `?tier=0|1|2` | force a quality tier (DPR 1.0 / 1.25 / 1.5) |
| `?snap=0` | no scroll snapping in `free` (handy for reviewing transitions) |
| `?veil=0.5` | freeze the breeze veils, the curtain pass and the lantern veil at that progress (art review) |
| `?slots=1` | outline the empty owner slots with their ids |
| `?perf=1` | a small HUD: rAF p50/p95/p99, frames over 20 ms, tier, DPR, stage frames, live WebGL contexts, renderer |

## What is placeholder

- **The couple per ceremony.** Only the Lagna couple is the owner's real image. Pithi, Sangeet, Satak and the closing are the same image with only the clothes recoloured (kit `COUPLE`). The veil already treats them as outfit changes, so real outfit edits in the same pose drop straight in.
- **The solos** (`solo_s{n}_groom/bride`) are split from the couple image, so the joined hand is cut. The curtain of light stands exactly where the partner stood; the cut starts below the shoulders and the mist covers the hands. The photoreal groom's sliver of saree fades out in the shader (`anchors.ts`, `cutFade`). Real solo portraits need no cut at all.
- **Gallery**: eight placeholder photos (kit `GALLERY`); any mix of portrait and landscape works. Their dominant colours (the placeholders shown while a photo loads) are hard-coded per file in `ui/Viewer.tsx`; a new photo falls back to a pastel until it loads.
- **Names and dates**: Aarav & Priya, February 2027, from `invitationData.ts`.
- **Petals, silk, lanterns**: procedural light only (no drawn shapes). The owner's sprites would replace them (slots below).
- **Anchors** (`anchors.ts`): the hands, faces, cut columns and wrap strength per style were measured for the current set. A new set in the same pose needs only these numbers re-measured.

## Images that would lift it (in priority order)

Make each in the Gemini app with your chosen couple image attached as Image 1 so the style carries over (`prompt_pack.md`).

1. **The five-outfit couple set and real solo portraits.** The veil and the intros depend on them. For E, ask for the solos turned a touch toward the centre (the groom toward the viewer's left, the bride toward the right), full body, transparent, no floor or shadow.
2. **A sheer silk texture** (slot `silk`): "A single sheet of sheer white chiffon filling the whole frame, softly backlit so it glows, gentle folds running from the lower left to the upper right, no objects, no people, no text. Square." This one image would lift the signature more than any code.
3. **A petal sprite sheet** (slot `petals`): twelve loose marigold, rose and jasmine petals far apart on transparent, in the couple's style.
4. **Accents for the edge slots**: a small Ganesh idol (`ganesh`), a brass bowl of haldi with marigold petals (`haldi`), a dhol or shehnai (`sangeet`), a brass kalash (`kalash`), a marigold-and-mango-leaf toran (`toran`).
5. **A sky lantern (kandil)** (slot `lantern`), so the closing's glows become lanterns in your style.
6. **Optional soft backdrop plates** (`plate.<world>`), always shown defocused at 30-45%.
7. **Optional sound**: a 30-90 s shehnai or santoor loop you have the rights to (slot `music`).
8. **Real gallery photos** with a one-line description in Gujarati, English and Hindi for the alt text.

## Owner slots (`slots.ts`, all empty today, so nothing 404s)

| Slot | Where |
|---|---|
| `ganesh` | Mangalacharan: replaces the core of the first light, 96-120 px |
| `haldi` | Pithi: lower left on the mist, 30vw, cropped |
| `sangeet` | Sangeet: right edge, 34vw, cropped |
| `kalash` | Satak: lower-left edge, up to 30svh, nearest layer |
| `toran` | Lagna: hanging up to 12svh into the top edge, behind the pills |
| `petals` | every veil: 8-16 real petals riding the veil's wake |
| `silk` | every veil: a grayscale tileable 512x512 silk replacing the procedural folds |
| `lantern` | closing: a sky-lantern sprite replacing the glows |
| `plate.<world>` | any world: an optional backdrop, always defocused |
| `music` | sound: fetched only after a tap with sound on, never on Save-Data |

To fill one: put the file in `public/mockup-assets/e-dreamy/` and set its `src` in `slots.ts` with `asset('e-dreamy/<file>')`. The old painted-miniature images are never loaded.

## New strings (`copy.ts`, `ui/galleryCopy.ts`)

gu / en / hi for: the share and calendar confirmations (`shareDone`, `calendarDone`), the recap's weekday and time line, the gallery viewer's name, close button and open hint (`ui/galleryCopy.ts`), sound on/off and label, language group and names, the ceremonies pill and its label, the short ceremony names, sheet close, "See it in the invitation", the new-tab hint, the gallery heading, region, slide, prev/next and status, the RSVP label (`WhatsApp પર જવાબ મોકલો`), share failed, watch the welcome again, the skip link, recap row labels, the recap hint (`પૂરી વિગત, નકશો અને કેલેન્ડર માટે પ્રસંગ દબાવો`, added in QA: the rows open the ceremony sheet but had no visible sign of it), the countdown sentence, the couple and intro alt texts, the credit, and the gallery alt texts in Gujarati and Hindi.

**Proposed data edits** (shown through `copy.ts` today): English sentence case for `Open invitation`, `View venue`, `Add to calendar`, `Share invitation`, `Back to top`, `Save the date`, `Wedding celebrations`, `Host families`, `With blessings`; English shows `firstHeading` instead of the all-caps blessing; the gallery's Gujarati and Hindi alt texts. Strings joined with ` · ` are shown as separate lines, venues are split at ` — `, subtitles lose their brackets.

## Stage 2 (12 Dec, overnight): what changed

Full log with times: `review/redesign-2026-12-11/stage2/LOG-e-dreamy.md`.

- **The veil is sheer silk organza** everywhere (shader `stage/glsl.ts`, parameters in `story/state.ts`):
  - crisp hems, soft drape folds, a sheen that slides across with the scroll, and fine sequins on a bandhani (kodi) lattice;
  - the breeze and lantern veils change the outfit and the sky exactly under their leading hem (the hem covers the seam), and the new world shows through the weave;
  - the Lagna antarpat is a rose-pearl silk with a kumkum hem and a zari thread, and its outfit change rides a sheen sliding down the cloth;
  - the intro curtain is the same silk, dense at its heart.

  It is never a smear, and still drawn only on demand.
- **The welcome veil** is the same organza at about a third of the light over the couple, so they are recognisable at first sight. Its trailing hem is crisp. The entrance lifts it like a breath: an inhale, then a drift along the breeze, while the couple swells 1.2% and settles.
- **The date mark.** Every ceremony's arrival shows its day as a big light numeral, with the weekday and month beside it and the time set large beneath. It also leads the reduced-motion ceremony pages. The details lead with the date and time at 22 px.
- **Families.**
  - The chapter has a big title.
  - While the mist turns the solo into the couple, a names lockup rests on the pearl; the couple rises above it and hands over to the groom's family at once.
  - Each family is a lockup under its person, on a mist line solved from the block.
- **Intro credits** are set like the trait credits: the profession as a light display line, the logline, a diya point, then the hobbies.
- **The final block's recap is the wedding's programme:** date numerals with bandhani keys, each row opening the sheet.
- **Gallery.**
  - A card stack with soft spring physics, a flick with momentum, and depth on the cards behind.
  - Tap opens a full-screen viewer: swipe, drag down to close, close button, Escape, focus trap, caption in the page's language.
  - Lazy photos over their dominant colours.
- **One language at a time.**
  - The cross-language glosses are gone; each title has its own subtitle in the page's language.
  - The cover and closing glosses are removed.
  - The tab title follows the language.
- **Confirmations, haptics and press states.**
  - Share, copy and calendar confirm in the toast.
  - `navigator.vibrate(8)` fires on primary taps.
  - Every control has a press state; the kept OpenButton is untouched.
- **Lagna:** the title and its subtitle arrive at local 52, as soon as the godhuli sky carries pearl ink.
- **No empty windows.**
  - The Mangalacharan's mist gathers quickly (ease-out) while the names stay, and the shloka arrives at 12.
  - The families' card hands over to the groom's block at one threshold.
  - Measured contrast: everything is 5.25:1 or better (`finish/con2`, `con360`, `con3` in the scratchpad).
  - The pills' glass tint is denser (day 0.75, night 0.82), so their second ink holds about 5:1 even while a veil carries the other world behind them.

## Wow pass (12 Dec, 06:05-07:15): the most memorable minute on a phone

Full log: `review/redesign-2026-12-11/stage2/LOG-e-dreamy.md` (wow pass entries). Captures: `/private/tmp/claude-501/s/576758486590/scratchpad/stage2/e-dreamy/wow/`.

- **The Lagna antarpat is now a real antarpat** (shader `stage/glsl.ts`, `uAnt`/`uAnt2`; parameters in `story/state.ts`). A rose-pearl silk held at its two top corners (its top edge dips between the hands that hold it, flatter under a tall title, so it clears the subtitle and never uncovers the safa early), with a woven kumkum border under the hem (a gold zig-zag toran with pearl bindis between two gold rules, a row of bandhani dots below) and a kumkum sathiyo of lines and dots in a ring of gold dots, between the bride and the groom. It is dense enough (0.76) that they wait behind it as soft shapes while the night falls above it; as the guest scrolls it is lowered, the red safa first, then their faces (a warm light spills over its top edge and finds them), then the joined hands, where the diya blooms, the bell rings (sound on) and one 12 ms haptic fires. Procedural geometry and cloth shading only. The confetti of bokeh over the cloth is gone (the accessory removed). The mist under it now changes with one blend: it followed the sky line and showed a hard wavy seam below the cloth while the outfit changed (local 46-54).
- **The Mangalacharan fills its screen.** The first light between શુભ and લાભ sends rays down through the shloka to a pool of light on the mist, where the kuldevi line now rests at the foot of the screen; the shloka is set larger and lighter (30 px, 26 px at 360) and appears line by line as the light reaches it (scrubbed by scroll). One painted layer moved by `scaleY` and opacity; the light and the rays fade before the chapter ends instead of vanishing at the boundary.
- **A glow under the finger.** While a finger rests or moves on the sky, a soft warm pearl glow follows it (`ui/delight.ts`); it fades when the finger lifts. Controls, the deck, the viewer, the sheet and the bar keep their own feedback. Nothing at rest; none in Pages mode or under reduced motion.
- **The RSVP celebrates.** Tapping "WhatsApp પર જવાબ મોકલો" throws a short burst of pearl light and bandhani dots (kumkum and haldi kodi) from the button (under 700 ms, then removed), with the 8 ms haptic; none under reduced motion.
- **Tried and removed:** a snap rest on the held antarpat. Proximity snapping pulled a guest who stopped mid-reveal back up under the cloth.

## Independent QA, stage 2 (12 Dec, 09:17-10:30): what changed

Full log: `review/redesign-2026-12-11/stage2/LOG-e-dreamy.md` (QA entries). Sheet: `review/redesign-2026-12-11/critiques/e-dreamy-stage2.md`. Captures and scripts: `/private/tmp/claude-501/s/576758486590/scratchpad/stage2/e-dreamy/qa/`.

- **Smoother scrolling on the phone** (the owner's vivo showed p99 50 ms, 15 of 1093 frames over 33 ms):
  - the figures are decoded and resized in a worker (`stage/decode.worker.ts`): `createImageBitmap` ran its resize on the main thread, 42-46 ms per figure on a 4x-slowed CPU, in the middle of the scroll;
  - the story, the final block, the bar and the sheet no longer re-render while the guest scrolls (memoised; the countdown's on/off and the gallery's first mount are live flags in `ui/live.ts`): each App render re-rendered every chapter, 40-58 ms at 4x, right at the chapter boundaries;
  - the next chapter's couple is decoded early and uploaded in a frame with no veil on screen, one per frame;
  - inside a veil the defocused couple takes two fewer taps (never below 3).
  - perf.py (4x CPU, vivo size): 0 of 1675 frames over 33 ms (was 10 of 1993), p99 16.8 ms (was 33.2), no long task while scrolling (was 54 and 51 ms); open long tasks 121, 55 and 55 ms (were 353, 177, 133, 126 and 105 ms and more).
- **A shorter open**: a silent AudioContext is made and closed while the hero loads (the browser's first one was most of the press task, inside the kept button's bell), the noise tile is built in idle slices on the welcome, the hero couple and the first solo are decoded there (worker), our audio context is created at idle after the open (the kit's bell already makes one in the tap; ours cost 48 ms of the tap at 4x), the Lagna bell plays on that one context (the kit's `playSoftBell` made a new AudioContext mid-scroll), the story stays inert through the cover and the clock's first measure runs in its own task. What is left in the open is the kept OpenButton's own sweep (its DOM snapshot and its wave program compile).
- **The kept button's label held 3.75:1** on the pale mist (its clear glass shows what lies behind it). A pool of kumkum light under it (`.w-pool`, a plain gradient) brings it to 4.9-5.0:1; the button itself is untouched.
- **Language: the last tap wins.** A slow font load (Hindi fetches its stylesheet) could land after a newer choice.
- **The toast** no longer covers the control that asked for it (the calendar chips, the sheet's "See it in the invitation"), and short confirmations stay on one line.
- **Hindi recap hint** wraps in balanced lines.

## Stage 3 (12 Dec, 11:11-): phone scroll models, palettes, the open button

Full log: `review/redesign-2026-12-11/stage3/LOG-e-dreamy.md`. Captures: `/private/tmp/claude-501/s/576758486590/scratchpad/stage3/e-dreamy/`.

- **Four scroll models** on the shared engine (`_shared/scenes.ts`), wired in `story/scenes.ts` and `App.tsx`:
  - `swipe` (default): one swipe, one scene; each transition plays at its designed tempo whatever the finger did.
  - `story`: like WhatsApp Status (tap right or swipe up for the next, tap the left 30% for the previous, auto-advance
    after a reading time, hold to pause).
  - `rest`: native scrolling that always lands on a scene. E's rests are laid out evenly here, one screen of scroll per
    scene, so a flick never drags past a 12 svh trait rest.
  - `free`: today's scroll, kept for comparison (E's own proximity snapping, the soft scrub).
- **Scenes:** the 27 stage 2 rests, the held antarpat (Lagna 57), the closing and the final block's pages (one page for
  the programme and the reply when they fit, two otherwise): 29 at 426x815, 30 at 360x740. Every one is a finished
  frame at 360x740, 426x815 and 412x915.
- **E's clock in swipe and story** follows the engine's scroll exactly (no soft scrub) and maps each transition onto a
  designed timeline: every veil crosses in about 1.4 s, the antarpat is held while the night falls (1.15 s) and then
  lowered over 2.2 s with its bell and one 12 ms haptic, the mist hand-overs take 0.8-1.35 s, text steps 0.65 s.
- **UI** (`ui/SceneUI.tsx`): the first scene's hint (a chevron that nudges three times; story: a haldi point that
  breathes three times), a 44 px next arrow (hidden on the last scene), the rail of bandhani dots on the right edge
  (rest, swipe) that opens the chapter list, and in story mode one thread of light per chapter at the top plus
  play/pause.
- **Palettes** (`palettes.ts`, owner request): Rang (new default, more colourful), Original pastel (stage 2), Sunrise
  Haldi, Rani Dusk, Peacock, Gulabi Garden, Mehendi Mist. Each recolours the skies of every hour, the halos behind the
  couple, the veils' silk, bandhani dots and sequins, the antarpat's silk, border and gold, the inks, the red, the glass,
  the rail and the threads. Live switch from a kodi button in the top bar (and on the welcome); remembered. Measured
  contrast: no failure at any rest in any palette (lowest 5.1:1).
- **The open button** is dressed for E through the kit's new `theme` (owner request): pearl glass blushed with the
  palette's dawn, the palette's ink in Anek 500, a white rim; its wave is the palette's coloured light. Its press, bend
  and wave are the kept ones. The kumkum pool under it became a pearl light (the label is dark now): 10.9-11.1:1 in every palette.
- **Measured** (`review/redesign-2026-12-11/stage3/LOG-e-dreamy.md`): gesture walks down and back up in every model at
  426x815 and 360x740 (plus Hindi with style 3 at 412x915 and English with style 2 at 426), every frame on a scene; slow
  drags spring back; a fast double flick moves two; story taps on buttons act without stepping, holds pause. Frame times
  at 4x CPU: p95 16.8 ms in every model, no long task while moving; idle 0% and 0 rAF/s at rest in every model.
- **New strings** (`copy.ts`, gu/en/hi): `swipeHint`, `tapHint`, `nextScene`, `chaptersLabel`, `chaptersOpen`, `play`,
  `pause`, `chapterCover`, `chapterMangal`, `paletteLabel`, `paletteHeading`; the palette names live in `palettes.ts`.

## Decisions that differ from the spec, and why

- **No GSAP ScrollTrigger and no Lenis.** ScrollTrigger keeps an empty `requestAnimationFrame` loop alive forever (`_rafBugFix`), which kept the page at 64 rAF/s at rest. The clock follows a passive native scroll listener with its own soft scrub instead (free and rest; swipe and story follow the engine exactly, stage 3). Idle is now 0%.
- **Stage 3: the scroll models' decisions.** The held antarpat is a scene (in free scrolling a rest there pulled guests back under the cloth; in the models a step always completes). The rest model uses an even layout, one screen per scene (with the story's own spacing a finger's drag passed several trait rests). The palette pill is a 44 px kodi of the palette's colours, not a text pill: a "Colours" pill did not fit beside the language segments, the ceremonies pill and the bell at 360 in English. The old "scroll down" hint after 6 s is replaced by the models' own hint on the first scene.
- **The sky is computed inside the composite** rather than in two quarter-resolution framebuffers: two draws per frame instead of three, cheaper at this canvas size.
- **The intro names swap in turn.** At rest the curtain overlaps the centred name, so wiping by the curtain's edges would cut his name at the first pixel of scroll, and swapping at the centre line made a hybrid word ("પ્રેરવ"). His name is wiped left to right over the first part of the pass, hers uncovered over the last part, never both at once.
- **The glass pills are CSS tinted glass** (no backdrop-filter, no extra WebGL): the kept OpenButton is the only LiquidGlass, and the live contexts stay at two after the reveal.
- **Frost by focus for the sheet** is replaced by a soft scrim and a near-opaque sheet.
- **The hosts' mist rests at 46svh** (spec 40) so the faces are not cut at the chin.
- **QA (12 Dec) re-balanced three rests that left the bottom third empty:** the Lagna's first rest now shows its date and time on the mist like the other ceremonies; the four lamps and the kids' line sit on a lower mist (62svh at most), so the couple shows down to the joined hands and the diya glow above them.
- **QA: the breeze veil is drawn over the mist,** so the band crosses the whole screen and the two worlds' mists never meet in a bare diagonal wedge under it. The intro curtain, the Lagna cloth and the lantern veil stay behind the mist.
- **QA: the lantern veil is as dense over the sky as over the couple** (it whitened only the couple, who read as two glowing ghosts with a torn swap line), and the lantern glows rise behind the couple (one sat on the bride's forehead).
- **QA: the Lagna mist sinks with the cloth** (18-40 instead of 0-20), so the Satak outfit's legs never show under its lower edge; **the families' hidden swap is shorter** (mist up in 10 svh, swap, then the couple rises out of the mist soft and sharpens).
- **QA "remove one accessory":** the kids' lantern (a separate CSS glow beside the groom at the kids' line) is gone; the closing's lanterns carry the idea.
- **QA: Pages mode** (reduced motion, no WebGL2, landscape) has a band in the colour of the page under the top bar, which also re-inks and re-labels the pills per page; the couple stands below each title block; the intro curtain is soft light with folds instead of a flat stripe.
- **QA, smaller fixes:**
  - the Lagna cloth shows its kumkum hem from the descent (14-30);
  - no faint couple under the gallery deck;
  - no bandhani dots above the names on the welcome;
  - hobbies never break inside a hobby;
  - focus lands on the ceremony's heading after "See it in the invitation";
  - the skip link is 44 px;
  - a replay clears the pending scroll hint;
  - the final block has a one-line instruction for the recap rows.

  Full list, with before and after: `review/redesign-2026-12-11/critiques/e-dreamy.md`.
- **The closing blessing and invitation open the final block** and scroll up with it; the mist follows the block's top.
- **Stage 2: no Latin gloss lines under Gujarati and Hindi titles (and no Gujarati under English ones).** The orchestrator's rule is one language per page. Instrument Serif now carries the English display voice only, and each ceremony's subtitle (from the data) stands under its title in the same language. `NEW.*.gloss` and `closingGloss` stay in `copy.ts` for the owner's reference, unused.
- **Not built**: the depth-map light glide, the tilt drag on open sky, `?align=1`, and the shoot.py extension that samples contrast behind every text box (outside this folder).

## Quality and performance

- WebGL: one stage canvas (raw WebGL2, two programs, at most two draws per frame), created only after the kept sweep has finished and its two contexts are handed back (`stage/contexts.ts`). Live contexts: 1 on the welcome, 3 during the sweep (all the kept button's own: its glass, the gather and the wave), 2 after the reveal. Shaders compile with `KHR_parallel_shader_compile` where available (polled per frame before the first draw); logs are checked; context loss switches to Pages mode.
- Figures are decoded and resized in a worker (`stage/decode.worker.ts`, with a main-thread fallback); the hero and the first solo are decoded during the welcome; the next chapter's figure is uploaded one per frame, never inside a veil.
- Renders only when the packed uniforms change. At rest: zero frames, zero rAF (shoot.py `--idle`: 0% main thread).
- Tiers: T1 on phones (DPR 1.25, 896 px couples), T2 on strong desktops (1.5), T0 on Save-Data or 2G (1.0); a frame-time governor steps down at rests, and after a step-down it never climbs back above that tier (on a 90 Hz phone, 11 ms frame intervals would otherwise read as "fast" and the tier could bounce).
- Gujarati is split only at word boundaries (`Intl.Segmenter`); masked and fading lines carry `padding-block: 0.12em`.
- Accessibility: landmarks (header, main, footer), one h1, h2 per chapter (visually hidden where the design shows none), intro names as h3, every trait in a list for screen readers, couple alt text per beat, a skip link to the ceremonies, 44 px or larger targets, visible focus (Shahi by day, Moti by night), the gallery and the toast as polite status regions, the language control as a radiogroup and the sheet's tabs as a tablist. Reduced motion, no WebGL2 and landscape phones get Pages mode.

## Known limits

- **Stage 3:** the swipe/story timeline inverts the engine's cubic ease-in-out (`unease()` in `story/scenes.ts`); if the engine's ease changes, landings stay exact but mid-transition tempos drift. In rest mode, an extreme drag that leaves the screen (650 px in 0.1 s at 360x740) can still pass one scene before the snap; real flicks (up to 450 px at 5000 px/s) move one. A programmatic `go()` during a running transition is queued as one more step (the engine's rule).

- The welcome's veil and the sweep's pictures are 2D canvas and CSS; the hand-off to WebGL is invisible but the veil on the welcome is a still bake (it moves only when lifted). The drifting copy is baked larger than the screen (about 785x1003 CSS px at DPR 1.25 on the vivo) so that no canvas edge ever shows while it leaves.
- Masked titles assume the frames do not move while a veil crosses (true at every rest; a language change mid-veil re-measures).
- The countdown targets `HASTMELAP_ISO` (the page's placeholder date). The real Lagna date is in the owner's private notes (about 9 PM); change the data and the time-of-day check (`window.__dreamyTimeCheck`) re-verifies every world's ink.
- Headless QA measures layout and idle, not the vivo's GPU: the veil passes should be checked on the phone with `?perf=1`.
