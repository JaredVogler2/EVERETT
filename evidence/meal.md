# Who stops eating to answer Gus?

Gus has asked who would take the works. Kit has just got a piece of bread to his mouth when the player picks his name. Watch his fingers in [portrait](look/meal/phone-reply.jpg) and [the whole table on desktop](look/meal/desk-reply.jpg). The hand drops. The other three people carry on with lunch. In both views, the torn edge came down 23 cm between the last frame of the lift and Kit’s first line about the token.

## Notes from the player’s seat

The upper row in each pair is the earlier build. The lower one is the retake. Frames 15 through 18 run left to right, one thirtieth of a second apart.

1. In [portrait, Kit starts to lift his hand](look/meal/phone-strip.jpg). The right hand comes up empty from the rim of his bowl.
2. In [the desktop close-up](look/meal/desk-bite.jpg), Kit looks ready to bite his own fingertip. That takes the eye off the question at his place.
3. [At rest](look/meal/desk-rest.jpg), the edge of the table cuts across the nearest wrists. Following the drawn skin shows how much of the arm is lost.
4. [Across from him](look/meal/phone-rest.jpg), Jo’s hand covers her mouth and looks like a fist. The little pale corner of the roll gives her a reason to turn her wrist.
5. In [the reply](look/meal/phone-reply.jpg), a fleck of skin shows through the cloth by Kit’s bowl. The fingers are still coming up through the table when he talks.
6. In [the side view](look/meal/desk-strip.jpg), Kit balances a second, open palm under the rising fingers. It reads like the start of a speech.
7. Behind him, Hollis’s blue-grey sleeve ends at the table. The left hand actually intersects the tabletop on every measured frame of the first take.
8. The [close view of the bite](look/meal/phone-bite.jpg) and the [four portrait frames](look/meal/phone-strip.jpg) put Hollis and Kit in nearly the same silhouette when they raise the same pinched fingers. Their clocks already differ. Their elbows, reach, tilt and rest heights now differ too.
9. In [the first retake](look/meal/interim.jpg), the first two fingertips on the cloth are barely inside the edge and the roll reads like a short cork. The final pass moves the support inboard and tears a longer, paler face into the crust.
10. The [full portrait frame](look/meal/after-phone.png) cuts into Jo’s shoulder and puts a pointer across the space where Kit raises his hand. Dell’s darker crust can still disappear against his fingers. Camera, table dressing and controls are identical in these two builds so this can be judged independently of the newer work on pointing to a seat.

## What moved

Only the four seated eat loops at this table get the torn rolls. They are two small original meshes generated in [bread.ts](../src/render/people/bread.ts) with the town’s existing material. No new file is loaded by the game. The rig fits the fingers to each roll, keeps the far edge in wrist space and brings *that edge* to the moving lips. It rests the other fingertips outside the bowl. An answer eases the hand down and skips the rest of this mouthful. Changing clothes keeps the fitted food with its owner. An explicit prop takes priority and the food leaves with the act.

The literal amount of food stays fixed during the repeating pause for a choice. There is no disappearing bite, dipping spoon or replenishing bowl. The background diners still have simpler gestures. Very close inspection shows the angles of the skin and the bread.

## Measurements

| Diner | Earlier frames inside the table, left / right | Earlier frames inside a bowl | Earlier closest empty hand to lips | Retake, largest gap at a bite | Largest wrist step, before / after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kit | 0 / 441 | 24 | 8 mm | 2 mm | 48 / 36 mm |
| Jo | 54 / 416 | 0 | 3 mm | 1 mm | 51 / 32 mm |
| Hollis | 540 / 450 | 20 | 6 mm | 2 mm | 52 / 41 mm |
| Dell | 227 / 421 | 0 | 5 mm | 4 mm | 63 / 26 mm |

The retake had zero measured intersections with the table or a bowl. The closest fingers stayed at least 21 mm away from the lips. The new gap column measures the nearest point of bread against the lip landmark over the central part of a bite, seconds 1.06–1.48 of each person’s cycle. The wrist step is the largest distance between successive right-hand samples after the first second.

The same four actors, costumes, chairs and near meshes ran at 30 steps a second for 18 seconds each. The count includes a hand, forearm, cuff or elbow vertex with at least half its skin weight on those bones extending more than 1 mm into a 47 mm slab below the cloth. A second check uses a cylinder through each bowl, radius 107 mm and depth 73 mm. The lip measurement uses the middle of the two lips carried by the moving skull. These are samples of vertices and a fitted mouth landmark. A graze between samples or contact with the moving jaw is still possible.

At first the probe missed the cuff on Jo’s free arm. Including the twisted sleeve showed it cutting about 10 mm into the cloth. The wrist now tips down farther, raising the cuff. [The regression test](../test/people-touch.test.ts) covers all four, the interrupted lift, a change of costume, an explicit sandwich and a meal away from this room.

## The run

I kept three Vite builds on separate paths. The reference was `5bdcde4`, page version `6c001de0c25c0c1c`. The first retake, `01cfcb63648301e8`, still had the short crust. The second, `eadbdd8238ea649b`, is the same reference with just the seven runtime files from `a8f63c4`. Both shots use the player’s camera at `gus2/names`, minute 987225, seed 1, native controls and medium quality. Desktop was 1440 × 900 at DPR 1. Portrait was a simulated 390 × 844 at DPR 2, drawn at 780 × 1688.

[Full-size original portrait](look/meal/before-phone.png) · [retake](look/meal/after-phone.png) · [original desktop](look/meal/before-desk.png) · [retake](look/meal/after-desk.png) · [frames, positions and hashes](look/meal/frames.json)

I used Playwright WebKit 26.5 on Linux with WPE and Mesa software rendering. The four test draws matched before each run. The hand-stepped pictures combine a readback of the last draw with the live controls. All 54 requested captures arrived, including four consecutive frames on each screen per build. No page errors, reported GL errors or lost contexts occurred in the completed runs. Hand stepping checks frame identity and continuity. Wall-clock performance needs a separate run.

The script synchronizes Kit’s gesture from 25.6 through 26.6 seconds at 30 Hz. For the first and last builds the camera angles and gesture times matched exactly through the bite, with under 6 mm difference in the breathing camera position. The fan, crowd, blinks and time spent loading can differ. The ninth frame uses the offered `Ask Kit` action and the start of his actual line in `gus2/ride`. It follows his speech, so the phase of his hands can also differ.

In a separate [low-tier portrait run](look/meal/live-phone.png) with the game’s own clock and no substituted readback, the drawing buffer was 585 × 1266. The bread moved through 249 mm vertically over 45 sampled game ticks. The 4.4 seconds of game time took 164 seconds of wall time, with one 5.95-second gap between samples. That is a badly stalled software-rendered run. It demonstrates the lift and return. It says nothing reliable about a phone’s frame rate or heat. No physical handset or audio was tested here.

The extra four rolls cost 6–12 draw calls and 864–1,728 submitted triangles in the matched pre-answer pictures, including passes the renderer schedules on different frames. I measured [pose cost separately](look/meal/cpu.json) on the same shared host with Node 24.22.3. Updating all four near figures and world matrices cost median 62.8 µs before and 72.5 µs after. Reversing the builds gave 65.7 µs before and 75.1 µs after. Each run alternated eight batches of 660 poses after 1,200 warm-ups. Those are main-thread CPU times without GL, baking, initial grip fitting, sound or a crowd. I kept the added cost to give the fingers something visible to hold.

With the two trees unpacked beneath one installation of the project dependencies, build each once with Vite and run `node tools/precache.mjs` on each output directory. Serve those directories separately. Set `base` and `rev` to their local URLs, `oldTree` and `newTree` to the two source directories, and `WEBKIT_EXECUTABLE` to the available local WebKit runner if needed.

```sh
export LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1 EVERETT_TEST_TIMEOUT=3600000
node tools/webkit-frame-check.mjs --webkit
node tools/meal.mjs .cache/lunch-before --screen phone,desk --tier medium --url "$base" --webkit
node tools/meal.mjs .cache/lunch-after --screen phone,desk --tier medium --url "$rev" --webkit
node tools/meal.mjs .cache/lunch-live --screen phone --tier low --live --url "$rev" --webkit
node tools/people/phrase.mjs --meal "$oldTree" "$newTree"
node tools/people/phrase.mjs --meal "$newTree" "$oldTree"
node --test --test-isolation=none --test-concurrency=1 --test-name-pattern='four diners|interrupts a bite' test/people-touch.test.ts
```
