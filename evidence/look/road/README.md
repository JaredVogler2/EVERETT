# The walk up the hill

28 December 2026. The long keyboard run stopped on Gus’s third day after 38 answers. He had seen the string and asked after the other shore. **Go up before it gets hot** was all that was left. Enter turned him towards the street. Enter again turned him towards the street. The bell and the token were still working.

![Two takes in Chromium. First row before and after turning. Second row before and after choosing the walk.](keys.jpg)

[The old bearing after two presses](bearing.png) · [On the porch](lantern.png) · [The passenger in the way, full portrait](square.png)

## The obstruction

The foot of the rise is 31.12 metres from Gus. On a 360 × 640 screen the target projected to (189, 286), just inside the outline of the person on the bench. Even after turning, the target at (181, 316) was still inside. Hiding an object behind a person makes sense when reaching for it. When walking home, the player already knows which way to go.

In [the projection](../../../src/play/app.ts), a distant walking destination straight ahead can offer a loose label. No pointer lands on the jacket. A direction out of sight still gets a bearing. Inspecting an object still requires a view. The extra 26 pixels of clearance that keep labels from flashing as people breathe now belong to an individual action. The first repair still remembered the word “home” on the porch. [Two questions that reuse the name](../../../test/travel-curtain.test.ts) caught that.

![One tap on the way home and the choice on the porch, WPE landscape](wide.jpg)

## Replay

On the shared Linux machine with Mesa software rendering. Chromium 151.0.7922.34, WPE WebKit 26.5. Real browser inputs in emulated windows. The clock advances in fixed steps between decisions, with a draw at each decision. The pictures do not measure elapsed play time. WPE used the readback of the draw beneath native controls after all four frames of the compositor test agreed.

```sh
node --test test/travel-curtain.test.ts test/labels.test.ts test/govern.test.ts test/input.test.ts
node tools/road-check.mjs .cache/home-keys
node tools/road-check.mjs .cache/home-desk --screen desk
node tools/webkit-frame-check.mjs --webkit
node tools/road-check.mjs .cache/home-touch --screen phone --webkit
node tools/road-check.mjs .cache/home-wide --screen wide --webkit
node tools/smoke.mjs --site dist/game --long --jobs 1 --only 'three of Gus' --slowly
```

Seed 1, low quality, camera inside Gus. The short route uses `?hand&silent&tier=low&seed=1&from=gus1&do=ride:promise&until=gus3%2Fday%233`. Compare the same place on separate static builds with `--url`. Keep the original PNGs and `walk.json` in separate folders.

* On `f180fcb273339695`, two presses in the narrow keyboard window left the same question **gus3/day#3** and town `0f2562ac2014c147`. The focused test failed. Before the fix the full run reached its 60-second input timeout here.
* On `4803fd83a49a056e`, Chromium at 360 × 640, 1×, and WPE touch at 390 × 844 and 844 × 390, both 2×, got **gus3/lantern** and `3594fabcc2bd7e76` after one press. The Chromium long route through all three days passed with 43 answers, 97 key presses and 159 files served, none missing. That check took 636 seconds on this shared host.
* Both rows precede the separate change that confines the margin to a single action. The new regression first failed with “another question inherited the old obstruction”. All 39 focused checks passed after that change.

## What to look at again

1. The arrow promised a turn even when Gus was already facing the destination. Fixed.
2. A pointer to the street could make the passenger look like the destination. Kept it off his clothes.
3. A little movement could make a different question keep the old bearing. Confined the margin.
4. Several overhead wires break into rows of dashes against the sky.
5. The black seams in the pavement look deeper than those around the kerb.
6. In portrait the booth leaves only the top of the other person’s head in view.
7. From this angle the seated man’s shoes have little visible contact shadow.
8. In landscape the face of the street clock runs out of the frame.
9. The porch lamp is dark on dark. The outline and the nail are easier to read in landscape.
10. The second choice partially covers the doorway in portrait. Enlarged text and a real phone still warrant inspection.
