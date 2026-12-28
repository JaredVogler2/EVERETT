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
