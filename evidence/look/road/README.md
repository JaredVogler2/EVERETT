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

## The pavement, wire and shoes · 28 December

Three passes at the same stop. Start on seed 1 with the URL above. Here the eye is at (225.5, 3.599, 6.3) in Gus’s place and all four views are on low. See [the earlier narrow window](early.png) and the same question after the third pass on [keyboard](at-keys.png), [desktop](at-desk.png), [portrait](at-phone.png) and [landscape](at-wide.png). These PNGs retain the controls. The details below come from the WebGL buffer. Left is earlier, right revised.

### The wire against the sky

![Five consecutive desktop frames at the top of the shelter](wires-desk.png)

![The span from the portrait view](line-phone.png)

The older tube could fit between the centres of two pixels. The [replacement material](../../../src/render/wires.ts) covers the neighbours and shades only the fraction of the pixel that the wire occupies. It shares the original tube and carries the direction and radius in the existing bevel data. A short run of indices could still send those values to ordinary paint. [The last test](../../../test/wires.test.ts) caught that after the pictures.

[The measurement](../../../tools/road-measure.mjs) follows one wire across clear sky. In each column look up to three pixels either side of the line. Count a gap if even the best sample is less than six green levels darker than the sky two pixels above and below it. A neighbouring line, a bird or a cloud can fool this check. Inspect the crops too.

| CSS window | Drawing buffer | Columns | Gaps on the five original frames | Longest break | Gaps after |
| --- | --- | ---: | --- | ---: | --- |
| Chromium 360 × 640 | 360 × 640 | 120 | 68, 68, 68, 68, 68 | 6 | 0 throughout |
| Chromium 1440 × 900 | 1440 × 900 | 200 | 72, 71, 71, 73, 70 | 42 | 0 throughout |
| WebKit 390 × 844 | 585 × 1266 | 220 | 45, 45, 44, 45, 44 | 3 | 0 throughout |
| WebKit 844 × 390 | 1266 × 585 | 130 | 64, 63, 63, 62, 61 | 26 | 0 throughout |

### The pour round the clock

![Desktop joint in five consecutive frames](pours.png)

![At the kerb in WebKit](curb.png)

The black stripes really were holes. The mortar was facing down. Different divisions on either side of the same curve left mismatched joints. One patch had lost its concrete surface. The new pours share their breaks, wear at the edges and meet the eight straight kerbs. [The tests](../../../test/paving.test.ts) first failed on the underside of the bed and on a slab coming over the kerb. They now check the faces, 484 points under the joints, the material and the setback from the street. The first narrow frame went from 165,723 to 167,982 triangles and stayed at 92 calls.

### The weight of a shoe

![WebKit portrait, the same pose without and with contact](boots.png)

Low had no corner shading, so the old path never drew a contact. Crowd shoes were missing from both paths. The speaking parts now go first, then the crowd members who have taken their places. The depth check uses the spare channel of the existing half-size exposure on low. Light stays in the other three channels.

The first Chromium run of `tools/soles-check.mjs` found **zero** darkened pixels on the old low path. Both browsers then found 4,608 on low, 4,669 with bloom also off and 4,597 with corners on. Lifting the foot, taking the floor away or drawing the next clear frame left no mark. In the actual scene `--feet` keeps the camera, cast, exposure and depth. The last pass adds one call, 16 triangles and zero textures here. A change must exceed one green level. No pixel grew brighter.

| View | Darker pixels | Greatest drop / 255 | Median final passes off / on, ms |
| --- | ---: | ---: | ---: |
| Narrow keyboard | 1,405 | 40 | 232.5 / 261.6 |
| Desktop | 5,856 | 43 | 1,489.4 / 1,692.5 |
| Portrait | 4,945 | 44 | 701 / 637 |
| Landscape | 2,494 | 40 | 600 / 785 |

These final passes include a synchronous one-pixel read. There are three observations of each setting after a warm-up pair. Three medians went up. Test the cost on hardware, particularly landscape. A shoe pressing on the pavement is easier to see at full size. The slight contact alone cannot fix a stiff pose.

### Keeping the takes apart

All 80 frames arrived, five consecutive steps of 1/30 second at each size on each build. No graphics errors, lost contexts or changes to the town during capture. Each run took one input to the porch. Here are median milliseconds from calling the game to reading one pixel. PNG encoding is outside the timer. Clocks, gestures and when passers-by appear can differ as the pieces arrive. Whole-scene times also include contention with other runs. Look at the size of the stalls. This software renderer cannot establish playability on a phone.

| Build | Change | Narrow | Desktop | Portrait | Landscape |
| --- | --- | ---: | ---: | ---: | ---: |
| `fdc83f3248a37731` | Before | 4,222 | 18,850 | 6,697 | 10,325 |
| `1312cec9a97addaa` | Wire | 5,643 | 22,754 | 7,257 | 9,442 |
| `d467a7f8137f2051` | Pavement | 3,853 | 18,094 | 6,256 | 11,429 |
| `d0842c35982c4cc4` | Contact | 4,640 | 20,396 | 8,942 | 8,303 |

### Cost of drawing the spans alone

Build `8d5db9767543b1ab` includes the short runs. On one camera, keep only the wire meshes and alternate the two materials. Ordinary tube paint gets a zero bevel as it did before. Warm both materials, then alternate the order. Time eight repetitions per one-pixel readback, four samples per material. Median milliseconds per repetition include the clear and traversal. Draw counts here are per repetition. The new material draws a little more sky but does much less work on the surface.

| Window | Draws | Triangles | Painted tube | Filtered wire |
| --- | ---: | ---: | ---: | ---: |
| Narrow | 6 | 930 | 18.4 | 6.9 |
| Desktop | 7 | 1,110 | 117.2 | 32.2 |
| Portrait | 6 | 930 | 27.9 | 12.1 |
| Landscape | 7 | 1,278 | 52.2 | 17.4 |

All four runs still reached `gus3/lantern` at `3594fabcc2bd7e76` with one press. Nothing here predicts a phone's frame budget. Linux, AMD EPYC 9V74 guest, four CPUs' quota, 16 GiB, software GL, one Mesa rendering thread, Chromium 151.0.7922.34 with EGL and WPE WebKit 26.5. CSS pixel ratios 1 and 2 respectively.

```sh
node --test test/slices.test.ts test/paving.test.ts test/wires.test.ts
node --test test/soles.test.ts test/crowd.test.ts
node tools/soles-check.mjs
node tools/soles-check.mjs --webkit
# On each static site's preview, use separate output folders per build.
node tools/road-check.mjs .cache/road-keys --screen keys --run 5 --feet
node tools/road-check.mjs .cache/road-desk --screen desk --run 5 --feet
node tools/road-check.mjs .cache/road-phone --screen phone --run 5 --feet --webkit
node tools/road-check.mjs .cache/road-wide --screen wide --run 5 --feet --webkit
node tools/road-measure.mjs .cache/road-{keys,desk,phone,wide}
node tools/road-check.mjs .cache/span --screen desk --lines
```

Use `--run 5` alone for the earlier sites. The first two commands above passed eight and eighteen tests respectively. `road-measure.mjs` reads the sky sample with ImageMagick 7. Still visible in the photographs are the clock above the frame, a half-hidden head, an awkward moment of rest by the bus and very little shadow under the circular seat. Look at a longer passage before deciding which poses need work.
