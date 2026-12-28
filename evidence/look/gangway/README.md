# Where the ferry meets the pier

28 December 2026 · Seed 1 · Chromium 151.0.7922.34. Kit, on foot at **kit/token**, with the ferry waiting. Both screens used the actual player eye, without detaching it. Compare each column vertically. At the far right we try walking through the collector. The first take gets into his head. In the second he has met us on the pier and we stop short.

![A portrait approach, hinge and attempt to walk through the collector](phone.jpg)

![The same inspection in a wide window](wide.jpg)

[Full frame before](before.png) · [After](ramp.png) · [Recorder](../../../tools/walk-check.mjs)

## What the pictures and the walk exposed

1. The red bulwark still went across the entrance. Looking from the other side showed a second skin. Opened both, returned the ends and added a threshold.
2. A foot could be 28 cm below the boards. A ray through the finished planks caught a mismatch the route graph missed.
3. The ramp did not meet the moving deck at both ends of a roll. Both the working slope and the draw now use the joint positions.
4. Long supports went through the landing on approach. Shortened them and gave the toe of the ramp a landing shoe.
5. An uninterrupted slab of wood was hard to read as a slope. Added heel battens. Check their shadows in the full frame.
6. The swing became discontinuous when playing the past backwards. Opening now follows the distance between hull and shore.
7. The rope and the safe edge disagreed. On the east ramp the centre of a walker could stray 47 cm from the middle. Test a sideways stride and stepping back between the posts on both shores.
8. The gate positions could drive an actor into the rigging. Moved them along the deck.
9. Kit could step straight through Tolly. Stop for people whether walking by key or picking a destination. Ride with the deck between strides.
10. The first close look after that fix was at a man across an impassable distance with a label over his wrist. Tolly now comes down to the waiting passengers. [The fare](../fare/README.md) has the matching viewpoints. The knit, rail edges and post shadows can still shimmer at this scale.

## Reproduce

Build and preview as in the [project instructions](../../../README.md). For Mesa software rendering here we used `LIBGL_ALWAYS_SOFTWARE=1 EGL_PLATFORM=surfaceless LP_NUM_THREADS=1 GALLIVM_PERF=nopt EVERETT_GL=mesa EVERETT_TEST_TIMEOUT=1200000`. Use the browser’s normal driver on hardware.

```sh
node --test --test-isolation=none test/ground.test.ts test/walking.test.ts test/input.test.ts test/wheelhouse.test.ts
node tools/deck-check.mjs --url http://127.0.0.1:4181/
node tools/deck-check.mjs --url http://127.0.0.1:4181/ --webkit
for v in phone desk
do
  node tools/walk-check.mjs .cache/walk-$v --screen $v --board --every 0 --tier medium
  node tools/walk-check.mjs .cache/tap-$v --screen $v --tap --trace
done
```

The first three new geometry tests failed together on the earlier build. The first five checks in the free movement bench also failed there. They pass after the changes. The departure tests move the hull and try stepping onto the water from both ends of the route. There is no way to send the actual boat away while Kit is deciding what to do with the fare.

* Upper rows, `ec96f0fef6ea8e53`, used `--board --through`. The camera went right through the old position. 401 ticks on desktop and 402 in portrait, 15 stills each.
* Lower rows, `ba0b4ee05949a0e4`, used `--board` toward Tolly. 377 and 373 ticks with 14 stills each, including consecutive triples at the hinge and the ramp. The closest horizontal distances to his eyes were 48.1 and 48.5 cm. Both runs turned back to the same question and state `7461fb5de2a4213e`.
* The comparisons used medium quality, 1440 × 900 at 1× and 390 × 844 at 2×. Both used keys, including arrows to turn. The early and revised shots share the visual target. The precise path differs because the collector has moved. The entry point is `?seed=1&hand&silent&from=nell&do=bell:wait&until=kit/token&tier=medium`. `walk.json` records eye positions, yaw, pitch and time through the run. Every tick advances the presentation by 1/30 s. Between photographs the fast trace does not draw the scene.
* Actual click and tap inputs on `be11bf5d20a4d671` at low quality reached two points and stopped 19.5 and 14.3 cm short on desktop and 19.4 and 14.2 cm short on the phone layout. Both went back without spending the token or changing the town. The first attempt to pick a point in portrait had hit the bird’s button. The tool now checks the glass is empty before asking Kit to move.

## Aboard and back

On `0c1d73563c41dc99` the walker's target was half a metre inside the entrance. At 4.58 m the previous target, minus the allowance for stopping, could still be on the shoe. The test correctly reported Kit was still ashore. The revised walk keeps pressing forward to 5.18 m. It checks the floor Kit is actually riding, turns, returns to shore, then goes back to the fare.

| Keyboard run at low quality | Ticks | On the ferry | Closest to Tolly in plan | Final state |
| --- | ---: | ---: | ---: | --- |
| 1440 × 900 at 1× | 416 | 139 | 52.2 cm | `7461fb5de2a4213e` |
| 390 × 844 at 2× | 416 | 140 | 54.1 cm | `7461fb5de2a4213e` |

Both used Chromium 151 on the same local host. These are movement traces, with no pictures between steps. Use `--board --through --trace` on each screen. The tap inspection above checks a different means of travel.

## The step on the way back

In the first uncut walk from the fare to the street, the camera travelled
18.15 cm in one frame on the way back. The concrete floor extended across
the slope. The highest floor won until the last stride, then the foot
dropped about 12.5 cm. The plank tops also sat 5 cm below the walking
surface. Cut the concrete back only under the steel. The incline now runs
72 cm from the bank to the top of the boards. All five strips of grip tape
lie on the steel.

| Chromium 151.0.7922.34 | largest single rise or fall of foot | of camera | eye travel in 3D |
| --- | ---: | ---: | ---: |
| [Phone before](apron-before-phone.png) | 124.64 mm | 132.94 mm | 181.34 mm |
| [Phone after](apron-after-phone.png) | 25.69 mm | 37.20 mm | 128.82 mm |
| [Wide before](apron-before-hall.png) | 124.76 mm | 133.08 mm | 181.44 mm |
| [Wide after](apron-after-hall.png) | 25.69 mm | 37.10 mm | 128.79 mm |

Measured from successive 1/30 s samples in both directions within 85 cm
of x = −246, at a run. The pictures are the third look on approach from
the yard. See also the [phone](apron-phone.jpg) and [wide](apron-hall.jpg)
sequences. Each row has five consecutive frames in order. To the yard
then to the pier on `299fac036567a462`, repeated on `fc6ca4105b17d7d3`.
The black stripe used to stand alone across bare concrete. At full size the
new edge meets the planks and the stripe stays on the plate. Steel still
looks very dark. The controls obscure part of the joint on both screens.
These two builds predate the walk back to Jo control.

```
node --test --test-isolation=none test/{ground,input,walking,wheelhouse}.test.ts
node tools/walk-check.mjs .cache/joint --url http://127.0.0.1:4181/ --screen phone --apron --every 0
```

Repeat with `--screen hall` in a fresh output folder. Node 24.22.3,
Linux x64 virtual AMD EPYC 9V74, Mesa software rendering. Both use low,
seed 1, Nell waits at the bell, Kit at the fare. Phone emulates 390 × 844
at 2×, buffer 585 × 1266. Wide is 1280 × 720 at 1×. The arrow keys look
down to about −0.89 radians, then turn Kit back to Jo at his starting mark.
Each run saved all 16 requested stills. 1,215 phone ticks, 1,216 wide,
no clock gaps, GL errors, foreign requests or changed story digest
(`fab7ad75f7e999c8`). The old build failed the step check on both.
The new build and all 31 tests passed. Three tracks across the slope
check the stride in both directions and compare the floor to rays cast
against actual triangles. This measures movement per tick. Software
readback took seconds per picture and says nothing about phone frame rate.

## Walk back to Jo

![A question on the pier, the street, stopping on the way back and the question restored](street.jpg)

The fare belongs on the pier. Beyond 3.2 metres from the question the
offers give way to **Walk back to Jo**. While walking it says **Stop
walking**. Within 2.4 metres again at rest the question returns, including
anything the player has discovered. The space between those distances
keeps the button steady on the boundary. Kit lowers his wrist and starts
to curl the fingers on the little finger side. Looking down reveals
the fare on the same patch of his palm.

![Frames 0, 13, 25 before and after on the wide view](tokens-hall.jpg)
![Frames 0, 13, 25 before and after in portrait](tokens-phone.jpg)

| Chromium 151.0.7922.34 | Before 380734916d1a5b0c | After 848dc7816e743773 | All 26 after |
| --- | --- | --- | --- |
| 390 × 844 at 2×, 585 × 1266 canvas | [Original 25](high-phone.jpg) | [Original 25](low-phone.jpg) | [Sequence](wrist-phone.jpg) |
| 1280 × 720 at 1× | [Original 25](high-hall.jpg) | [Original 25](low-hall.jpg) | [Sequence](wrist-hall.jpg) |

Seed 1, start at Nell and wait at the bell. Kit's token, forward from the
rail, head dipped to about −0.65 radians. Low quality, Linux virtual
AMD EPYC 9V74, Mesa. Stepped by 1/30 s for each frame. Each of the four
runs wrote 26 distinct consecutive images. The landscape wrist leaves
the view sooner. In portrait the coin comes very close to the right
edge at the end of the dip. The thumb stays open and the coin still
sits rather flat against the skin. Light on the hand is much warmer
than on the boards. These are deliberate frame steps with separate
control pictures. There is no physical touch or frame pacing claim.

The first keyboard run failed after the old pictures, at **Stop walking**.
Focus had gone to the page when the old choices came down. Restoring it
has to wait for the new button to become visible. The other failure
was a button too close to the bottom on a simulated 34 px inset.

```sh
node --test test/people-touch.test.ts test/walking.test.ts test/input.test.ts test/travel-curtain.test.ts
node tools/controls-check.mjs
node tools/controls-check.mjs --webkit
node tools/walk-check.mjs .cache/wrist --screen phone --carry --back --every 0
node tools/walk-check.mjs .cache/later --screen hall --launch --back --every 0
```

Repeat with the other screen and a fresh output directory. In the two
repaired runs a tap or Tab and Enter started the walk. Forty steps of
the clock later, stop held the same position for twenty more. Resuming
ended at the original question, portrait 1,508 ticks, wide 1,512.
Digest `fab7ad75f7e999c8` before, stopped and back. With the boat gone,
both launch runs took 1,695 ticks, digest `3d40ec53b05b9c55`. No
changed options, browser errors or outside requests. The wide test
requires focus on the first available choice on return. Chromium and
WPE WebKit 26.5 each passed 84 control layouts and 56 fare checks,
including late additions, a new question and the lower inset. The
geometry test covers three aspect ratios and both directions of the
gesture. The token must lower at least 22 cm and return within 6 mm.
