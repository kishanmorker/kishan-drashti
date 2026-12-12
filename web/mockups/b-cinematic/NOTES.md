# B · Cinematic ("Agni-rekha"): notes for the owner

A lamp-lit night film in Gujarati. Aarav and Priya stand in front of their own giant Gujarati title like the leads on a
film poster; a brass key light travels as the guest scrolls; every ceremony arrives as a thin ring of ember light that
opens from their joined hands and turns the whole frame into the next scene. On the welcome, the kept "open invitation"
button is the poster's ticket: lit brass at the foot, above the release date. Spec: `review/redesign-2026-12-11/specs/b-cinematic.md`. Motion sheet: `MOTION.md`. Overnight log (stage 2):
`review/redesign-2026-12-11/stage2/LOG-b-cinematic.md`.

**Story order (stage 2):** welcome, title card, Mangalacharan, `મળો વર-કન્યાને` and Aarav, Priya, first light (the
date, from her hand), Pithi, Sangeet, Satak, Shubh Lagna (and its programme), ઝલક (the screening room: memories before
the end), પધારશોજી (blessing and the WhatsApp reply), the recap (programme by day), the end credits (host families),
the post-credits scene (the kids' tahuko) and the final card (reply, share, watch again). The gallery used to sit
between the cards and the date; it moved after the ceremonies because the two passes through the dark around it made
empty frames, and the photos read better as the film's memories just before the blessing.

URL: `/mockups/b-cinematic/` on the dev server. Parameters:

| Parameter | Effect |
|---|---|
| `?style=1` / `2` / `3` | Couple art set (illustration, watercolour, photoreal), via the shared kit |
| `?lang=gu` / `en` / `hi` | Start language (the band switch also changes it live) |
| `?to=Name` | Guest line on the welcome (`પ્રિય Name,`) |
| `?stills=1` | The designed stills (also used for reduced motion, no WebGL2, a lost context, very large text) |
| `?burn=thread` | Gold-thread ring on every change (no orange anywhere) |
| `?now=2027-02-12T12:00:00+05:30` | Test the countdown (day-of message; `?now=2027-02-13` shows the thank-you) |
| `?tier=0` / `1` / `2` | Force the stage quality tier (DPR 1.0 / 1.25 / 1.5) |
| `?qa=anchors` | Green dots on the hands anchors, to re-measure a new couple set |
| `#pithi` `#sangeet` `#satak` `#lagna` `#gallery` `#rsvp` | Jump to that rest after the welcome (`#rsvp` is the closing rest) |

## How it is built

- `App.tsx` phase (welcome / film), mode (film / stills), language, sound, guest; reveal and replay.
- `beats.ts` the single beat table and the pure scroll → stage-state function. `clock.ts` the one clock: scroll →
  one `requestAnimationFrame` → uniforms + a few DOM writes; it stops when nothing changes (0 frames at rest).
- `main.tsx` warms the audio stack at load (one silent AudioContext, made and closed at once, only with sound on), so
  the kept button's bell no longer opens the audio device inside the open tap (that task fell from 260-311 to 90-101 ms
  at 4x CPU).
- `idle.ts` the main-thread budget: every heavy one-off step (cast upload, normal map, each title-fit trial, title
  raster, night plate) takes a task of its own, idle periods for looks ahead, the next task for what a frame needs now.
- `stage/` one raw WebGL2 canvas (composite pass + points pass), premultiplied casts with mips, titles rasterised per
  language into RG8 textures, procedural night plates (`plates.ts`), tileable noise shared by GPU and CPU (`noise.ts`),
  normals computed from each cutout's own alpha (`normal.ts`), quality tiers + frame-time governor (`tier.ts`).
- `ui/` the welcome (the kept `OpenButton` themed as a brass ticket at the foot, above the date line, through the shared
  `theme` prop; the names and couple lit by a warm key),
  the matte band with the toran progress rail, the picker (Popover API), fixed text frames, the gallery (a pinned
  screening room with a native `<dialog>` viewer), the recap, credits, post-credits and final card, the toast (any
  action calls `say()`), and the stills fallback.
- The entrance: the film mounts behind the kept sweep finished (the pre-painted title card with the band, the deity
  line and the date), so the wave reveals a complete frame; the stage boots once the sweep has gone and the lamp passes
  over the title card.
- WebGL contexts: none of ours during the welcome and the sweep; the stage boots once the sweep's last canvas has
  gone (`sweepGone`, at the latest 3.2 s after the View Transition, at once on a scroll or a deep link), on a frame
  identical to the pre-painted poster, so the swap is invisible. `contexts.ts` records
  every context from page start and hands the sweep's back (`WEBGL_lose_context`) as soon as each of its canvases leaves
  the screen, so after the reveal only two are live: the kept button's idle glass and our stage (`window.__qaContexts()`).
  The kept sweep makes fresh ones on the next press, so "watch from the start" still plays it.

## What is placeholder

- **Couple looks.** Only the Lagna outfits are real. Pithi, Sangeet, Satak and closing are recoloured stand-ins from the
  kit (same pose and faces). The ring is built for real outfit edits: where the two images agree (faces, hands) the
  swap is invisible. Where the cloth changes, the change is a hard line with only a thin white-gold seam of light: the
  ember fire lives on the sky and the giant title, never on the clothes (a bride's clothes "burning" is a loaded image).
- **Solo cutouts** for the cards were split from the couple image, so the joined hand is cut. The cards hide it three
  ways: the follow-spot pool sits well toward the far side (centre 0.22 of the width off-centre, radius 0.36), so the cut
  side is already in the spot's curved shadow; a per-style fade across the cut side (`sets.ts`); and the text column
  sits on that dark side. The stills use the same spot as a CSS mask. Real solo portraits would remove the cut entirely (set `groomCut` / `brideCut` to `null`).
- **Gallery photos** (`GALLERY`, 8 studio placeholders). Any mix of portrait and landscape works (portraits pillarbox,
  landscapes letterbox in the gate). Their captions and alt texts (gu / en / hi) are placeholder lines in `copy.ts`
  (`captions`, keyed by file name), and their dominant colours (the loading placeholder) are in `ui/Gallery.tsx`
  (`DOMINANT`). For the owner's photos: add one caption per file per language and its colour (any unknown photo falls
  back to the kit's English alt, marked `lang="en"`, and a warm grey).
- Names, dates, venues and families are the placeholder data in `src/data/invitationData.ts`.

## Owner image slots (drop-in, none exist yet)

| Slot file (in `public/mockup-assets/`) | Where | Status |
|---|---|---|
| `accent_ganesh.webp` | Above the shloka in the Mangalacharan, ≤ 17svh, shloka shifts down | Wired: shown automatically when listed in `manifest.json` |
| `accent_pithi.webp`, `accent_sangeet.webp`, `accent_satak.webp`, `accent_lagna.webp`, `toran_closing.webp` | Stage edge accents per ceremony (lower left / lower right / top right / lower left / under the band), 45-70svh, cropped by the frame, lit by the key | Slot named in the spec; the stage layer is not built yet (next step) |
| `backdrop_{pithi,sangeet,satak,lagna}.webp` | Optional night plates mixed at ≤ 35% under the procedural light | Not built yet |
| `audio_bed` (shehnai/santoor loop) | Sound bed when sound is on | Not built yet |

The images that would lift it most, in order: the couple set in the chosen style with the real Haldi / Sangeet / Satak /
closing outfits (same pose, transparent, hands visible), real solo portraits facing slightly toward the light, and 8-12
real photos for ઝલક (with a one-line description in gu / en / hi for screen readers).

## Adding the owner's couple set

Add one record to `sets.ts` (hands anchor in canvas uv, cut fades or `null`, relight strength, defringe). Use
`?qa=anchors` to check the hands anchor (the ignition point should sit on the visible clasp). Nothing else depends on
the style: the stage reads only alpha, pixel differences and these anchors.

## Proposed copy keys (in `copy.ts`, candidates for `invitationData.ts`)

`sound` (the spec's `soundLabel`; also the band button's constant name, with `aria-pressed`), `language`, `picker`,
`pickerAria` (the picker list's name; the button's name is its visible word), `shubh`, `labh`, `gallery` (ઝલક / Glimpses /
झलकियाँ), `galleryPrev`, `galleryNext`, `galleryPos`, `galleryRole`, `countdownAria`, `countdownSummary`, `programme`,
`rsvp` (WhatsApp પર જવાબ મોકલો, a verb instead of "શુભેચ્છા / RSVP"), `shareFail`, `replay` (ફરી શરૂઆતથી જુઓ),
`aiCredit`, `coupleAlt`, plus sentence-case English for `dateHeading`, `openMap`, `addToCalendar`, `closingHeading`
("Please join us": the data's "With Blessings" is a sign-off, not the invitation that પધારશોજી makes),
`eventsEyebrow`, `familyHeading`, the credit roles and the event titles. Stage 2 added `calendarDone` and `sharedDone`
(the toasts), `galleryOpen`, `viewerClose`, `viewerName`, `captions` (one line per photo, used as caption and alt),
`finalLine` (`આપની રાહ જોઈશું`) and `docTitle`. Data to tidy in `invitationData.ts`: the event `dateLabel`s use three
formats in English ("10 February 2027, Wed" / "10 Feb 2027, Wed" / "12 Feb 2027") and the Gujarati Lagna label has no
weekday (the billing now derives its weekday and month from `startISO`, so this shows only in the picker, the time
card and screen-reader text); the kit's gallery alt texts exist only in English (`copy.ts` carries gu / en / hi).

## Self-review notes

- No cream, no serif, no near-black: the base is kohl indigo with brass light; black is only the matte band, the bars,
  the gallery's gate and the viewer (a projection screen is black).
- One loud moment (the ring); everything else is still at rest.
- The welcome is lit (stage 2): the names ivory-to-brass under a warm key with a soft bloom, the couple lit with a
  brass rim (it was an unlit silhouette with grey names, which read as dim rather than premium).
- Removed after critique: a warm floor pool under the welcome couple (it competed with the foot line), and (QA,
  "remove one accessory") the ticking seconds of the countdown: days, hours and minutes roll once a minute, so the rest
  is truly still and the page loses its most widget-like element.
- The dark between ideas (the Lagna to ઝલક, ઝલક to the closing) is kohl night at 55% with stars, never black.
- Information chapters are designed, not centred stacks: the billing blocks are left-aligned and anchored by the day
  numeral (weekday and month derived from each event's `startISO` with Intl, so all three languages share one format;
  screen readers still read the owner's `dateLabel`), the recap is a programme by day, the credits are centred because
  credits are.
- Titles: the couple may cover at most 15% of a giant word; a two-line title (Sangeet) and a card name may not lose more
  than 12% / 10% of any single letter (measured per glyph-sized bin, so a conjunct like ધ્ય never sinks behind a head).
- Freeze thresholds sit 1svh before their snap rests, so a snapped scroll always lands with the text on.

## Changed or moved in stage 2 (nothing removed)

- **The welcome button (12 Dec 2026, owner's request).** The kept `OpenButton` now wears B's look through the shared
  `theme` prop (its press, bend and wave are unchanged): a lit brass ticket (`#F2B854` glass, kohl label `#15163A` in
  the condensed poster voice, lamp-white rim, a 6px title-card corner like the film's reply button), 60px tall, at the
  poster's foot just above the release-date line, in the thumb's reach. It used to sit on the couple's joined hands as
  the generic ruby pill and hid the hands. The welcome's floor now rises under the ticket with a low brass pool of
  light. The wave runs kumkum, ember, brass, lamp-white and rises from the ticket like footlights. Label contrast
  measured on the rendered fill: 5.96-6.12:1 in gu/en/hi, styles 1-3, at 360, 426 and 412 px.
- **The letterbox entrance after the sweep is gone (12 Dec 2026).** The film used to mount behind the wave with 13svh
  black bars, no band and the deity line and date hidden, then open them after the sweep: the wave revealed what looked
  like an unfinished stage. The wave now reveals the finished title card; the lamp pass after the boot still gives
  the arrival its moment.

- The trait subtitles no longer cycle two at a time with scroll: every trait is on screen at rest B, in two columns at
  the foot of the frame (the owner wants hobbies and traits visible). The two-at-a-time cut is gone with it.
- The share button moved from the closing rest to the final card (with a second WhatsApp reply); the closing rest keeps
  its WhatsApp reply.
- The closing no longer dims to 18% before the recap: the recap and credits rise on their own night floor over the lit
  closing, and the post-credits light is already up when the credits' trailing edge uncovers the couple.
- The gallery's dim neighbours (view timeline) are gone: the gate shows one projected frame at a time, with a frame line
  between photos as they advance and a detent (light haptic, a soft click with sound on) as each one passes the gate.
- The post-credits scene and the final card are fixed frames on a last stage beat (`end`), so the whole lit couple is
  always in shot behind them (as flow blocks they showed frames with only the couple's legs at 360 px).
- Remove one accessory (stage 2): the chat-bubble glyph on the WhatsApp reply; the label already says WhatsApp.
- Remove one accessory (wow pass): the brass ring on the RSVP press, replaced by the ember burst.

## Wow pass (12 Dec 2026, early morning)

- **The light going down is a shadow, not a fade.** In the Mangalacharan (and Priya's exit and the Lagna's fade into
  ઝલક) the couple used to dim toward the night's own values and read as a see-through ghost. The stage now dims them
  like a tungsten lamp going down (the art darkens multiplicatively and warms, keeping its own contrast) onto solid
  dark-indigo figures with a thin brass rim on the edges facing the key; into ઝલક the light goes down first and only
  then does the silhouette leave, dark on dark, behind the lit screen. The stills do the same with CSS filters.
- **Hand-overs are composed.** When a ceremony's billing leaves, the floor that carried it sinks with it, so the whole
  couple stands in shot for a breath before the bars close in (it used to leave the lower half an empty dark floor).
- **Each poster is freshly lit.** As a poster lands (the title card once the stage has booted, the date, Pithi,
  Sangeet, Satak, પધારશોજી), a warm lamp is carried
  past the couple from the key's side in 1.15 s, lighting the surfaces turned toward it (normals from the cutout's alpha)
  and glinting on the poster type; then it is gone (nothing at rest).
- **The Lagna is the climax.** When its poster lands, the agni below flickers warm light over the couple and the title
  for 1.7 s, then rests (the spec's "fire flicker", which had been cut).
- **The reply celebrates.** Tapping the WhatsApp reply sends a burst of brass embers up off the button (all gone by
  720 ms), and WhatsApp opens at 320 ms.
- Remove one accessory: the brass ring that used to leave the RSVP button on press (the embers now carry that moment;
  two effects on one tap were busy).

## Known limits

- **Phone profiling is still to do** (the spec's P5 rig on the vivo). Measured here (headless Chrome, 426x815, DPR
  1.69): idle main thread 0%, 0 rAF/s at every film rest; the stage starts at tier 2 (DPR 1.5) on 8-core / 8 GB devices
  and steps down if the rolling frame time exceeds 22 ms.
- The welcome itself runs 60 rAF/s (about 10% main thread here): that is the kept OpenButton's glass engine
  (`src/components/liquid-glass/engine.ts`), the same on every mockup; the button is kept unmodified.
- Not built (the spec's cut order): the ring crackle sound, the edge-accent and backdrop
  layers, the `?perf=1` HUD and `?stress=1`, the `alignedSet: false` fallback (outfit edits that do not line up), and a
  return from stills to the film after `webglcontextrestored` (a lost context stays in stills).
- Desktop wheel scrolling is native (no Lenis), so idle stays at zero frames; touch is native everywhere.
- Desktop and tablets: the film is a centred column of at most 480px (`COL_MAX` in `geo.ts`, which sets `--colw` and
  `--colx` for every fixed layer) between black pillars, like a screen in a dark room; phones are full width. The
  full-screen photo viewer uses the whole window.
- The ceremony picker needs the Popover API (Chrome 114+); on older engines the button does nothing. It is a
  disclosure: the list follows its button in Tab order, and Escape returns focus to the button.
- Normals come from each cutout's alpha, not from `couple_s*_depth.webp` (works for any owner set without a depth map).
- Dev-server note: on a shared Vite server, edits in other mockups can force a full page reload (it returns to the
  welcome). The QA runs used a private Vite instance; production builds are unaffected.

## QA pass (12 Dec 2026)

Critique and fixes: `review/redesign-2026-12-11/critiques/b-cinematic.md` ("Fixed in QA"). In short: the ring no
longer reads as burning clothes, RSVP keeps the invitation tab (the `noopener` fallback used to navigate it away), the
gallery's dark is kohl night instead of black, at most two WebGL contexts stay live after the reveal, the card cut edge
sits in the follow-spot's shadow, the programme lamps' glow is no longer clipped, the picker and sound button are
properly named and ordered for keyboard and screen readers, focus lands on the film title after the reveal, billing
lines no longer leave one-word widows, the stills cover and bride card are fixed, and the countdown shows no seconds.
