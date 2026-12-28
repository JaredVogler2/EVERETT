# Out on the cut

The first thing a visitor could see was a name against a blank wall. On a slow start it stayed there a long time. The new print borrows five tyres, nine open bays and the wheelhouse pennant from the Soonest. The bird drying its wings and the two banks establish the scale before you meet Nell. Nobody has made the first decision. The illustration never stands in for a result.

| Screen | Original | Revised |
| --- | --- | --- |
| 1440 × 900 | [Blank](before-wide.jpg) | [Across the cut](after-wide.jpg) |
| 390 × 844 at 2× | [Blank](before-phone.jpg) | [Both landmarks](after-phone.jpg) |
| 320 × 568 at 2× and 200% type | [First and second layout side by side](large-pair.jpg) | [WebKit](large-wk.jpg) |
| 568 × 320 at 2× | | [Two actions below the boat](short.jpg) |

The first print put a 200% button across all the passengers. The narrow layout now places the boat above the button. The top of the first button moved from y=229 to 284 CSS pixels in Chromium. The wide capture is shown at CSS size. These are reader-mode captures. On the ordinary entrance the secondary button offers reading. Neither path requires the illustration to load.

## Reproduce on a clean build

```
npm run build
node tools/door-check.mjs --shots .cache/doors/chromium
node tools/door-check.mjs --webkit --shots .cache/doors/webkit
```

The build reviewed on 27 December 2026 was `fc0a7a98abca3565`, at `.cache/covergame2` via `--site`. Chromium 151.0.7922.34 and Linux WPE WebKit 26.5 opened at 1440 × 900, rotated between 390 × 844 and 844 × 390, then 568 × 320 and 320 × 568. Both repeated at 200% text and with the game's high contrast setting. The action boxes were at least 44 CSS pixels in both dimensions. The primary action first appeared at y=648, 598, 281, 216 and 355 respectively in both engines at default type size. The old reference used Chromium and the same question, with keyboard focus visible on desktop.

The test held back delivery of the initial start request. Enter, Tab, another Enter and a queued click on the alternative opened just one town. Both runs reached `nell/look` in reading mode with no stage, network request outside the local origin or page error. This is a deliberate delay, unsuitable for timing startup. The print adds 201,674 bytes to the site. The rejected 3200 × 1600 proof was 804,488 bytes. No graphics context, worker or animation loop was added for it. High contrast uses the plain background. These are emulated viewports, with different installed fonts. A returning player and the fade into the live wheelhouse still need separate review.

## When the print changes

![WebKit with the same 200% setting before and after, during the change](size.jpg)

[Original frame](before-size.png) · [Revised frame](after-size.png) · 320 × 568 CSS pixels at 2×, WPE WebKit 26.5, 28 December 2026. The print has finished loading in both. These are unaltered Playwright screenshots with the real controls. The pair above reduces each to CSS size. The poster, framing, seed (default), reading mode, sound off, reduced motion on and held start request are the same. There is no gameplay camera yet. Both pictures were taken after changing the text setting. In the left one the controls are **still at their old size**. It is a transient failure. A later picture could and did conceal it.

The ten most distracting things on the return to this page, in order of urgency, were the wait for a tappable button, the wait after touching it, a button moving out from under the finger, a second change of line breaks in the other choice, a simmering change in stroke width with reduced motion, a long interval on one unchanging picture, the jump from the printed river to a dark wheelhouse, the amount of the nearest bank lost to the enlarged button, the small alternative on desktop and the tighter fit of the letters over the trees on a narrow screen. The [render check](../../19.md#behind-the-front-page) addresses the first. Cutting the inadvertent animation fixes the third through fifth. The time to reach a decision remains the biggest concern.

The old style shortened transitions to 10 ms even on elements without a transition. That included inherited text size. On `20066df76c167a75` both Chromium 151.0.7922.34 and WPE failed the new immediate computed-size check at 200%. The body was 34 px while the page, words and secondary control were 17 px and the primary was 20.4 px. On `5902de0d2f73bd8a` the cover has no transitions with reduced motion. Both browsers passed the check at the change and again after decoding the print and waiting for paint. The primary started at y=284. Both actions fit without scrolling. The two commands above also passed for wide, phone, both landscape sizes, small, contrast, return to print and the delayed single start. The primary still starts at the five original positions at normal size. The change adds no render pass or asset.

## The wait for the wheelhouse

At 75 seconds in an ordinary muted visit the pause mark seemed to be the only thing left of the game. **The town had its name on screen and zero lit pictures.** The cover had been listening for the name. Watch at the same offsets in each recording, before on top and after below.

![Phone at 45, 55, 75, 95, 105 and 115 seconds](first-light-phone.jpg)

![Desktop at 55, 65, 75, 105, 125 and 145 seconds](first-light-desk.jpg)

These are frames of the 25 Hz Chromium recordings in [03](../../03.md#waiting-for-a-picture--28-december). The **bottom row is still waiting**. Look below the ferry. There is now a way to pick up the same story while the picture is late. It becomes available eight seconds into the wait for a first lit draw. A browser stalled inside a single long graphics operation can take longer to show it. The earlier choice to read from the start remains.

### Following one turn across the glass

[Chromium portrait](chromium-wait-phone.png) · [short landscape](chromium-wait-short.png) · [after the tap](chromium-wait-reading.png)

[WebKit portrait](webkit-wait-phone.png) · [short landscape](webkit-wait-short.png) · [after the tap](webkit-wait-reading.png)

These six originals use `cef40dd2414b9e01`, default seed, medium tier, silent, 390 × 844 → 568 × 320 → 390 × 844 CSS pixels at 2×. No picture has been drawn. I stopped the graphics clock on purpose. The illustrated boat stays clear of the action at both sizes. Tapping the new line brings up Nell, Dell's tapping and the six actions. The keyboard run took the same route with Enter. Focus goes to the reading area. First offer `nell/look`, one press on the cord, next offer `nell/bell`, zero stage draws. Both paths worked in Chromium 151.0.7922.34 and Linux WPE WebKit 26.5. The test also checks for accidental input under the cover. A regression test caught a cancelled performance that put a second set of controls behind the text.

The worst remaining issue is that this host can take minutes to show the 3D decision. Other things that hurt in this sequence were the dead black interval, the nearly black first fade, the gap with no second way in, controls visible but already disabled in the recording, frames where the loading line disappears before the picture changes, a crowded first turn, a thin line to the cord across the clock, loss of the other passengers in portrait and how long the camera can take to answer the first touch. Waiting for light and offering the same turn as text address the second through fourth. Neither the print nor the new control makes the renderer fast.

```sh
node tools/door-check.mjs --site dist/game --shots .cache/layout
node tools/opening-check.mjs --url http://127.0.0.1:4181/ --prepared --during --shots .cache/wait
node tools/opening-check.mjs --url http://127.0.0.1:4181/ --during --keys
```

Repeat with `--webkit` and separate output directories. Run the opening check again with no options, `--prepared`, `--read` and `--read --prepared` to test the normal fade and the original choice to read. These tests use a local static preview in a clean browser. Hardware Safari, VoiceOver and thermal behaviour still need a device.
