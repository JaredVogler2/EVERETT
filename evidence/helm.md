# Before the first bell

At 6.07 pm the decision can wait. Give the player a moment to spot *why* Dell is out there with his hands on the rail. The diagonal through his knuckles took two rounds of looking to find.

![First look on a short phone, original and revised](look/helm/choices.jpg)

[Original PNG](look/helm/tiny-before.png) and [revised PNG](look/helm/tiny-after.png) at 640 × 1136. Same seed, scene, tier and CSS dimensions. Idle motion, light on the water and the time the hint appears vary slightly. The pictures are from separately served, precached builds.

## Ten observations and decisions

1. A tall list covered Dell's face, both hands and the pull in the 320 × 568 shot. Give that height back to the scene by using the available space beside each object.
2. The last action, waiting for the bell, was cut off below the chart and sock. Use short verbs and put minutes on a second line in small windows. Keep all six full names for speech and in the text game.
3. A very tall screen could put either the handle or a hand in the margin. Set a local width for this view and allow up to 90° vertically. The right edge of the cap and elbow are the first things to check after any change to the seat.
4. The voice described the cord at the right hand and the town ahead. It now describes the deck, the pier and the red pull where Nell sees them.
5. In the wider eye some labels were laid out before the wheelhouse field of view took effect. Pass the arriving stance through the camera calculation, including the first cut.
6. The sock's pointer appeared on the sill. Locate the wool itself and project its position. The sock is still easy to miss against the timber.
7. A pointer to a seated person could end on a distant shape. Measure against the actor's shirt in the actual draw and limit the displacement of the tip.
8. The straight line to Dell crossed his fingers even in a picture that passed all the checks above. Include the hands when pricing each possible line and check the resulting segment separately.
9. Wide, short windows needed room for the look hint below the rail. Check 844 × 390 independently. The two left edge labels still take up a corner of the instrument.
10. Enlarging type can make a free arrangement impossible. Preserve a scrollable, keyboard-operable list in that case. The tray remains conspicuous at double text size. Repeat with VoiceOver, safe areas and a real thumb before accepting the layout.

![Detail at the rail, three successive WebKit frames before and after protecting the hands](look/helm/rail.jpg)

## What ran

Town 1, `?from=nell&until=nell/look&hand&silent&seed=1&tier=medium`. The camera follows Nell's head. [Measured camera and outcomes by frame](look/helm/frames.json) include world position, Euler components x/y/z in YXZ order, vertical field of view, drawing time in game seconds and errors. Distances below are projected on the screen, divided by pixels per metre at the chest. They describe what a player can see.

| Build | Linux headless software rendering | Result |
| --- | --- | --- |
| `41e72105a9ef5135` | Chromium 151.0.7922.34, low | First 320 × 568 still had seven failures including an absent line |
| `e23eb9dfc5e5271f` | Chromium, low | 12 frames, six options reachable, minimum wrist gap 6.45 cm |
| `4f929e7475478737` | WPE WebKit 26.5, medium | 12 frames, tip within 2.78 cm, line passed over the wrist in landscape |
| `0d31ed104be7b969` | Chromium and WPE WebKit, medium | 24 frames, worst miss 3.39 cm, least wrist clearance 13.61 cm |

[Portrait](look/helm/upright.jpg) shows 320 × 568 and 390 × 844 at 2×, Chromium then WebKit for each. [Landscape](look/helm/short.jpg) shows 844 × 390 at 2× in the same order. The rail crops above come from 1440 × 900 at 1×. Each new take was three consecutive advances of 1/30 s. No missing advances, external requests, page errors or lost GL contexts in the final pairs. WebKit pictures use the checked WebGL readback and native controls. Stepped pictures say nothing about sustained frame rate or iPhone Safari.

Run against the static build with `node tools/helm-check.mjs .cache/helm --url http://127.0.0.1:4181/` and again with a new folder and `--webkit`. The geometry test checks both wrists, eyes, three points on the cord, wool, price, accessible label, screen margins, button intersections and 44 CSS pixel minimum size.

- `node --test test/labels.test.ts test/wheelhouse.test.ts test/buttons.test.ts` passed 18 tests.
- `node tools/controls-check.mjs` and its WebKit run exercised the DOM separately at 84 combinations each. No problems reported. The list was used 33 times in Chromium and 35 in WebKit.
- `node tools/deck-check.mjs --webkit` on the last build reached `nell/bell` after looking away and back. `node tools/cord-check.mjs` in Chromium cancelled, confirmed and returned on phone and desktop with the same seed 3 record `fb4835c0d6bd6055`.
- The keyboard-only eight-evening smoke run on `e23eb9dfc5e5271f` reached eight distinct matching headless outcomes in 140 presses. Five local files served, none missing.
