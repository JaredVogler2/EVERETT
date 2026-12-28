# Could she have been there?

Wren stayed late at the works. Kit kept her chair empty. At the desk, the player asks [whether she could have made it](../src/content/goals.ts). In one [recorded afternoon](../src/content/moments.ts) the chair stays empty. In the other she turns the mechanical heron.

Watch her right hand in [portrait](look/bobbin/phone-strip.jpg) and [on desktop](look/bobbin/desk-strip.jpg). These are consecutive poses, a thirtieth of a second apart. In each strip the earlier animation is above the retake.

## What gave the performance away

1. In [portrait](look/bobbin/before-phone.png) the caption reads “Wren turned the crank.” Her fingers hang below it. Across the two views her right hand marker was 149–280 mm from the middle of a 105 mm grip. In the retake this offset stays at 25.43 mm. The marker is in the hand, so I also measured the skin.
2. [The crank arm](look/bobbin/desk-turn.jpg) stays horizontal. Wren draws a circle in a different plane, as if using a winch.
3. That marker jumps 233 mm between frames 10 and 11 and comes straight back. In the retake it moves 20, 20 and 21 mm over the three steps, following the grip.
4. Her head kicks back. The eye marker jumps 286 mm in portrait and 285 on desktop. Both retakes show steps of 1, 2 and 4 mm. The solver had used the last frame’s corrected shoulder to decide whether she could reach this time.
5. Her free arm disappears into [the line of the coat](look/bobbin/before-desk.png). Her left hand now rests on the stand.
6. Her knees fold as if to crawl underneath. In [profile](look/bobbin/desk-start.jpg) and [portrait](look/bobbin/phone-start.jpg) she now stands over her feet, dipping as the knob comes down.
7. [Three attempts at the grip](look/bobbin/interim.jpg), from left to right, at the start and near the top. The first folded the wrist 70° sideways. A contact test alone let it through.
8. In the first grip the hand cut into the steel arm by up to 3.3 mm.
9. The second grip left two fingers dangling. The centre of the last joint of the middle finger fell about 6 cm past the axle along the fingers. I turned the palm in and curled the fingertips underneath.
10. That second grip also raised the elbow almost to the shoulder. Lowering it helped. The [portrait turn](look/bobbin/phone-turn.jpg) still shows a sharp fold at the armpit. The cuff hides the knuckles from this angle. [Across the stand](look/bobbin/fingers.png) all four fingers wrap around the wood.

## What drives the turn

When [Wren demonstrates the crank](../src/play/actors.ts), the bicycle arm averages 0.65 revolutions per second, easing under load. The knob follows a 150 mm radius. Its marker turns back relative to the arm, letting the carved mesh rotate in the hand. The heron pecks once per revolution. Timed cues take priority. Reduced motion holds the current position. The player keeps control on their turn.

[Wren](../src/render/people/acts.ts) bends through the hips and looks between the grip and the bird. For [this reach](../src/render/people/puppet.ts) she starts from each frame’s unassisted shoulders. Her feet stay planted. The gesture adds no geometry. The two large wooden wheels remain stationary and the neck moves in seven distinct poses.

## Contact check

| [Six seconds at 60 Hz, including the starting pose](look/bobbin/contact.json) | First grip | Second grip | Retake |
| --- | ---: | ---: | ---: |
| Largest sideways bend of right wrist | 70.3° | 22.5° | 21.1° |
| Largest forward or backward bend | 51.9° | 40.3° | 35.5° |
| Largest step of the eyes | 62 mm | 13 mm | 16 mm |
| Frames with right arm vertices over 1 mm inside the steel | 67 / 361 | 0 / 361 | 0 / 361 |
| Largest gap at the nearest point of each hand region | 1.07 mm | 0.91 mm | 0.89 mm |

The right arm cleared [the 26 × 14 mm steel bar](../src/render/pieces/landing/fair.ts) by about 8 mm in the retake. I checked the hand against the bobbin profile on every step. Every quarter second I measured the thumb, index, remaining fingers and palm against the wood and steel triangles. The deepest finger sample sat 0.14 mm inside. Edges between samples may still graze. The left hand stayed on the plank. The left eye came within 12° of the bird in 106 poses and the knob in 29. Her gaze sometimes passes the grip at the bottom.

[Tests of the four fingertips](../test/people-touch.test.ts) failed on the second grip and passed on the retake. At 30 Hz the test pauses and resumes the turn. At 60 Hz it runs continuously. Both check cues, actor removal and player priority. All 70 character and tableau tests passed at `2bb2f75`.

## Where the bill lands

The crank exposed another missed contact. On the last pose the underside of the red bill was **72.633 mm below the board**. The plank is 32 mm thick. Halfway down, one length of cable shrank from 135 mm to 22 mm as the reels went through one another.

[Five fixed lengths of cable](../src/render/pieces/landing/fair.ts) now swing through their own angles. The tip lands near the centre of the dish. At this point the bill is 1.468 mm above the board and the raised surface is 1.469 mm above it. [Rays through the two versions of the stand](look/bobbin/reels.json) put the final overlap below 0.001 mm.

The [test](../test/people-heron.test.ts) follows the underside of the last centimetre of the bill through seven meshes. It caught the old strike and passed on the retake. All 71 character and tableau tests passed on this build. I then added a ray through the actual surface at impact. The stronger check and both grip tests passed on this revision and the working tree. The scoped TypeScript check passed.

I compared `2ccc0bab93baa123` to `19b9a7bb289e7568`, the same source with just the heron motion from `6e087f1`. [Desktop before](look/bobbin/bill-before.png), [desktop after](look/bobbin/bill-after.png) and [six consecutive frames](look/bobbin/bill-strip.jpg) show the stroke. The portrait camera looks at [the other side of the grip](look/bobbin/finger-strip.jpg). Her sleeve masks the dish in portrait. In all 20 pairs the hand and knob positions, crank angle, draw calls and submitted triangle counts matched. The bill struck in frames 22–24 of each take.

[Building the seven meshes](../tools/people/heron.mjs) took median 25.75 → 24.46 ms, or 24.10 → 24.11 ms with the load order reversed. I measured CPU time in Node after three warmup sets and alternated eight runs of four sets per build. Each pose retained 1,628 triangles. Playback selects one mesh at a time. The jump to contact in frame 22 is still sharp.

## What was recorded

I built `2bb2f75` for the retake. For the reference I restored only `src/play/actors.ts` and `src/render/people/{acts,puppet,types}.ts` from `a853c1d`. The 18 matched pairs use versions `3760f5b82a2ae6de` and `2ccc0bab93baa123`. Unaltered starts are [phone before](look/bobbin/before-phone.png), [phone after](look/bobbin/after-phone.png), [desktop before](look/bobbin/before-desk.png) and [desktop after](look/bobbin/after-desk.png). The [earlier trials](look/bobbin/trials.json) used `e273085e69fb17ab`, `41e72105a9ef5135` and `f039e0f505452054`. The comparison controls moved between trials. The hand retake and its reference use the same controls. I checked 462 tracked files including `src`, the page, package manifest and Vite configuration across the three final trees.

The [camera tool](../tools/fair.mjs) plays seed 3 with choices `wait, give, leave, workshop, show, stay`, opens the desk at `child`, follows `find` and `on` and presses Home on the comparison slider. The scene is `bench/watch#1`, minute 9,878,040. The [hand study](look/bobbin/frames.json) covers frames 0, 6, 10–13, 23, 35 and 46. The [closer views](look/bobbin/detail.json) cover 0, 11, 20–25, 35 and 46. Both start 20 seconds into Wren’s turn and step at 30 Hz.

I moved only the camera. Lens and aim use metres from the stand top at (223.25, 3.1, −3.75), heading −0.485 radians. Portrait uses 390 × 844 CSS pixels at ratio 2, giving 780 × 1688. Desktop uses 1440 × 900 at ratio 1.

| Medium tier | Lens | Aim | Vertical field |
| --- | --- | --- | ---: |
| Portrait | (1.75, 0.18, 0.78) | (0.02, −0.04, 0.55) | 62° |
| Desktop | (2.25, 0.33, 1.08) | (0.02, −0.04, 0.55) | 48° |
| Fingers in portrait | (−0.92, 0.11, 0.66) | (0.14, −0.10, 0.32) | 58° |
| Bill on desktop | (1.18, 0.18, 0.85) | (0.53, 0.12, 0.05) | 43° |

I used Playwright WebKit 26.5 with WPE and Mesa software rendering, one raster thread, on a shared Linux x86-64 host reporting AMD EPYC 9V74, with four CPUs and 16 GiB available to the workspace. The four frame checks matched before each held run. The pictures combine the latest WebGL draw with native controls. The strips are crops of the captures. The browser closed between the two views in the reference run, before the first desktop picture. I repeated the desktop visit separately. All 90 hand study frames and 40 closer views of the strike and grip arrived in the completed runs. There were no recorded page or GL errors or lost contexts. The story minute and Wren’s time in the gesture match. Ambient time and other people’s gestures can differ.

The [portrait comparison](look/bobbin/players.jpg) pairs an earlier held view with [the live retake](look/bobbin/live-phone.png). The [desktop pair](look/bobbin/player-desktop.jpg) shows the original and the final performance from the same place. At the low point she still bends deeply. Both hands are clear but her feet overlap from this angle. Both pairs use the player’s camera at (220.4, 3.6, −4.7), low tier, same viewport sizes as above. Portrait uses 80° and a 585 × 1266 drawing buffer. Desktop uses 58° at 1440 × 900. The controls and phase of the turn differ between pictures. Portrait crops Wren on the right. Her hand and the empty chair are both visible. The inspection cameras crop parts of the heron or Wren’s head.

For [live runs](look/bobbin/players.json) I restored the game clock at the fair, with sound off and no readback overlay. Times run from the first sample to the last. Playback was slow on this shared software renderer. [The game clock](../src/play/app.ts) capped each step at 0.1 s. The game kept running during each screenshot, so the still can differ from the last recorded pose. The desktop still catches the bird upright. I did not measure a handset or verify a mobile frame rate.

| Player camera | Samples | Game time | Wall time | Worst interval | Vertical stroke |
| --- | ---: | ---: | ---: | ---: | ---: |
| Portrait, first grip | 21 | 2 s | 43.944 s | 2.646 s | 297 mm |
| Portrait, final grip | 21 | 2 s | 56.953 s | 3.695 s | 299 mm |
| [Portrait, new bill](look/bobbin/live-bill.png) | 21 | 2 s | 38.427 s | 3.196 s | 300 mm |
| [Desktop, new bill](look/bobbin/live-desk.png) | 21 | 2 s | 97.599 s | 7.279 s | 296 mm |

[Updating Wren and her world matrices](look/bobbin/cpu.json), including the crank, took median 26.08 → 26.97 µs on the main thread. With the builds loaded in reverse order the medians were 26.37 → 28.80 µs. Each run used Node 24.22.3, 1,200 warmup poses and eight alternating batches of 660 at a 30 Hz step. These figures exclude drawing, loading, audio and the rest of the fair. Of 18 matched pairs, two had different rendering counts. The first portrait added two triangles and one call. Desktop frame 12 added 183 triangles.

## Repeat

Unpack the three source trees beneath the installed project dependencies, build each with Vite, run `node tools/precache.mjs` on each output directory and serve the outputs separately. Use their local URLs as `base` and `rev`, the source directories as `oldTree` and `newTree`, the corrected bird build and source as `bird` and `birdTree`, and the local WPE executable as `WEBKIT_EXECUTABLE`.

```sh
export LP_NUM_THREADS=1 LIBGL_ALWAYS_SOFTWARE=1 EVERETT_TEST_TIMEOUT=1200000
node tools/webkit-frame-check.mjs --webkit
node tools/fair.mjs .cache/before --url "$base" --reference --webkit
node tools/fair.mjs .cache/after --url "$rev" --webkit
node tools/fair.mjs .cache/live --url "$rev" --live --tier low --screen phone --webkit
node tools/fair.mjs .cache/old-bill --url "$rev" --detail --webkit
node tools/fair.mjs .cache/new-bill --url "$bird" --detail --webkit
node tools/fair.mjs .cache/new-live --url "$bird" --live --tier low --screen phone --webkit
node tools/fair.mjs .cache/new-live --url "$bird" --live --tier low --screen desk --webkit
node tools/people/heron.mjs "$newTree" "$birdTree"
node tools/people/heron.mjs "$birdTree" "$newTree"
node tools/people/phrase.mjs --fair "$oldTree" "$newTree"
node tools/people/phrase.mjs --fair "$newTree" "$oldTree"
node --test --test-isolation=none --test-concurrency=1 test/people*.test.ts test/tableau.test.ts
```
