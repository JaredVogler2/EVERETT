# Dell walks away from the hatch

Gus has to decide whether to ask Dell to call in a favour. In the first narrow view the hat was already leaving the frame. Putting the camera on Dell revealed a worse problem. He walked past at arm’s length with his right sleeve ending inside his vest.

![From left, the lost profile, the reframing, an early repair and the last walk](turn.jpg)

[Original phone frame after the camera change](earlier.png) · [Same beat after the arm change](now.png) · [Full desktop frame](wide.png)

![The first and last walks with the new camera on the desktop](wide.jpg)

## Repeating it

Use Node 24.22.3, the lockfile and a local Playwright browser. Serve `npm run build` with `npm run preview`. The second check plays the actual game. For an installed WPE binary set `WEBKIT_EXECUTABLE` to its path.

```sh
node tools/webkit-frame-check.mjs --webkit
node tools/bargain-check.mjs .cache/call --skiff --webkit --seed 1 --shots cover,going,top,return --run 3 --tier medium --screen phone,desk
node tools/sleeves.ts
node --test --test-concurrency=1 test/people-swing.test.ts test/people-acting.test.ts test/people-touch.test.ts test/people.test.ts
mkdir -p .cache/sleeves
node tools/people-shot.mjs --list evidence/look/skiff/poses.json
```

The frame check draws four test patterns. The call uses the game. Follow `?from=gus1&until=cover&do=ride:promise,hands:dell,late:n12&seed=1&hand&silent&tier=medium`. Use the call action and confirm. Watch the profile at `floor.toHatch`, then the stairs, then the return. These are local Linux software draws, WPE WebKit 26.5, using the last-draw readback with native controls. All four calibration patterns matched. Phone is a 390 × 844 viewport at 2× with emulated touch. Desktop is 1440 × 900 at 1×. The test advances one thirtieth of a second between pictures. Scene time can wait on a caption or a walk. Wall time varies considerably.

| Page version | What changed | Frames captured across both sizes |
| --- | --- | ---: |
| `5977645c823f0dcd` | Original camera, two per stop without the stairs | 12 |
| `84770fe4c1919000` | Look follows Dell, three per stop including the stairs | 24 |
| `385109d149c95150` | Free swing clears the clothes, idle poses still under repair | 24 |
| `7100492569c5a0d5` | Open the arms before changing from rest to a step | 24 |
| `79cd59a0493d3c21` | Lift the elbow a little on release, commit `c450c3c` | 24 |

All five reached `gus2/round`. Each took two presses per layout. No darkness, lost contexts, GL errors or missing steps were reported within the runs. On the two phone originals linked above the scene clock reads 633225.159461, vertical field of view 79.98°. Gus is at (−299, 3.60, 3.9) to the nearest centimetre in the first view. His height changes by 7 mm. Dell’s eye position in normalized screen coordinates goes from (0.404, 0.136) to (0.406, 0.136). The watches agree to this precision but gait phase can vary. The last phone path sampled Dell 1,113 times without losing his eyes off the screen. These checks cannot detect an arm passing through a body.

![Three consecutive draws at the hatch](swing.jpg)

## Ten things that hurt the picture

1. The turn used to lose Dell on the right before he reached the stairs. Gus now watches him leave and come back.
2. The closer sleeve stopped halfway through the vest. The swing now allows for coat, hip, moving knee and cuff. Upper arm and forearm turn without changing length.
3. The tips of several fingers could show through the *other* side of the jacket. The turn of the hand follows the forearm.
4. Starting a walk could pull the hands straight through the body. A clasp behind the back now opens backwards and then out.
5. A hand meant to rest in a pocket vanished through solid cloth. It rests against the edge.
6. One arm in Dell’s folded pose could disappear entirely. The elbows and the two forearms now have separate places relative to the spine.
7. Loretta’s sleeve still passed inside the clothes on two steps of the repair. Raising the held elbow slightly through release removed those two flags.
8. The visible cuff ends still have sharp little teeth. Check the close phone original, particularly the wrist against the dark trousers.
9. The plain card slots and repeated fittings behind Dell look too orderly. A lit counter needs evidence of the last job someone brought in.
10. A few thin bright diagonal marks at the base and counter survive this pass. Inspect those joins separately from the character.

## What the numbers mean

`test/sleeves.ts` deforms the mesh with the same bone data as the figure. It probes hand and sleeve vertices against the clothing triangles from two horizontal directions. More than 5 mm inside the envelope flags the entire pose for inspection. This deliberately counts some gaps between legs and cannot tell an open pocket from a solid panel. It measures free arms. It does not test every triangle pair, every expression, loaded hands or collisions with the set.

| Version | Walking poses flagged | Rest blends flagged |
| --- | ---: | ---: |
| Before the arm work, figures from `e6c0f66` | 16,981 / 17,920 | 3,505 / 3,520 |
| Before the last elbow adjustment | 2 / 17,920 | 0 / 3,520 |
| `c450c3c` | 0 / 17,920 | 0 / 3,520 |

For the baseline, use the new measuring files `test/skin.ts`, `test/sleeves.ts` and `tools/sleeves.ts` against the earlier figures. Forty people each get 112 updates at 30 Hz in four gaits. The path starts with a turn and ends on a rise. Slower walkers cover only part of the path. Rest uses eleven positions through eight blends. The regression file keeps five representative bodies in the regular suite. All 65 tests across the four people files passed on the last walk.

Below is a separate rehearsal in Chromium with the people bench, lamp and camera held fixed. Read the first two rows together, then the same poses in the last two. Look especially at the missing hands at the end of row one and the elbow hold at the start of row two. These frames isolate the gesture. The pictures above are the check on the actual scene.

![Eight poses before and after, Dell at twenty-five](poses.jpg)
