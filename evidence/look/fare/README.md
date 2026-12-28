# Both sides of the bell

28 December 2026 · Seed 1, the **wait** crossing. First-person game cameras. The same bell that starts Nell's story belongs to Kit too. When it sounds again the question is who gets the seat. We should see what he can give away, and to whom.

[Full frame at the cord](cord.png) · [Original fare](before.png) · [The playtest](../../../tools/bell-check.mjs)

![At the pull, on the run and at the gate on the same keyboard](sound.jpg)

## Repeat

```sh
npm ci --offline --no-audit --no-fund
npm run typecheck
npm run build
npm run preview
# In a second shell with the two Playwright browsers installed
node tools/bell-check.mjs .cache/fare --url http://127.0.0.1:4181/ --bird
node tools/webkit-frame-check.mjs --webkit
node tools/bell-check.mjs .cache/fare-wk --url http://127.0.0.1:4181/ --bird --webkit
node --test --test-isolation=none test/crossings.test.ts test/people-touch.test.ts test/wheelhouse.test.ts
```

Use `npm ci` for an empty package cache. The clean copies used Node 24.22.3 and a populated cache. On a shared AMD EPYC 9V74 Linux host with a four-core quota and 16 GiB limit, graphics were drawn in software with one Mesa worker. Browser sizes are CSS pixels. The touch screen is emulated. These measurements do not establish iPhone or desktop GPU timing.

The URL is `?hand&silent&seed=1&until=nell/ring&do=bell:wait&tier=medium`. The harness follows the play up to the rope. From there it tabs to buttons and presses Enter, or taps them. It holds the simulation clock between inputs, advances the presentation in 1/30 s steps, and waits for workers, light, actions and controls. The real input clock governs the grip. It takes successive, individually rendered frames at the grip, the gate, the pier and, with `--bird`, after examining the heron and six seconds further on. It samples the page, WebGL errors, worker command log, audio cue and caption history. Output is muted. No guarantee about hearing the bell in a noisy room follows from this.

The report beside each set gives the exact eye position, rotation, field of view, question, elapsed time, label checks and dimensions per frame. WebKit uses a readback of the last indicated draw under the real controls. Playback speed and stalls between checkpoints need a live run.

## Both sides in the running game

Elapsed wall seconds on the shared host while other tests were running. **Scene** ends at the first frame of data in the page. **Cord** includes starting the worker, building the pier, drawing and reaching the inspection point. Both start on navigation. Requests count distinct addresses. These figures include the cost of stepping a scene under test. They are unsuitable for predicting load time on a phone.

| Engine | Build | Input | Scene | Cord | Requests | Frames | Errors |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Chromium 151 | `8199bb0c1886467e` | Touch | 7.34 | 205.13 | 127 | 15 | 0 |
| Chromium 151 | `8199bb0c1886467e` | Keyboard | 5.62 | 244.52 | 126 | 15 | 0 |
| WebKit 26.5 | `ba0b4ee05949a0e4` | Touch | 9.60 | 162.26 | 127 | 10 | 0 |
| WebKit 26.5 | `ba0b4ee05949a0e4` | Keyboard | 5.27 | 114.78 | 127 | 10 | 0 |

Touch used 390 × 844 at 2× with the vertical field opening to 80° on the pier. Keyboard used 1440 × 900 at 1× and 58°. The bell was pulled once. On all four passes Nell committed `[0,34,176]` hundredths and Kit heard the cue at `[0,0.34,1.76]` seconds. The captions place the sound first overhead and then at a distance. After returning from the bird the question was still Kit’s, the state `7461fb5de2a4213e`. All requests stayed on the site.

A further clean install, type check and build reproduced `8f778783ddc11409`. On its desktop WebKit pass there were 15 frames, 127 addresses and no errors, 6.62 and 134.47 seconds on those same two clocks. On the phone layout Chromium found the **give** target across a wrist in all three frames. A narrower check in [the layout bench](../../../tools/controls-check.mjs) added the outer fingers to the places the labels must leave clear. Fourteen of its 56 arrangements of the fare failed. Reserving space up to the fingertips cleared all 56 plus the existing 84 layouts in each engine.

## First cut

![The same touch decision, first without a visible fare, then two placements covering it, then a clear hand](four.jpg)

Read across at **kit/token** in Chromium 151.0.7922.34 on 390 × 844 at 2×.

1. `7100492569c5a0d5` · The token has slipped out of the picture and Tolly is turned away. One sees the queue and the labels.
2. `a8a0076a4fcfa467` · Now it is in Kit’s palm, under a question for Jo. The control occupied its centre on all three frames.
3. `ec96f0fef6ea8e53` · The folded list lands directly on the fare. Avoiding individual labels was insufficient.
4. `8199bb0c1886467e` · With five actions on narrow glass, the folded list goes above the exchange. The brass boat is visible. The gap between the man taking fares and the one paying is still much too wide.

## What still broke the scene

| What gave it away | What we did or still owe |
| --- | --- |
| Nobody has to come down for the fare. | Tolly steps out as Kit and Jo run. He steps back after taking payment. |
| A token jumps over the gate at the launch. | Put the passenger at the helm to pay before going on to the bench. |
| Jo gets the coin before opening her hand. | Wait for her palm, with Dell seeing the same transaction. |
| Tolly holds out his left hand and takes payment with his right. | Choose the offered hand from the actor, including left-handed people. |
| A change of gesture moves the coin a whole hand length on a single tick. | Carry the offering pose into acceptance. Test zero elapsed time and then each tick. |
| Handling the bird risks showing the same coin twice. | Pocket the token first and bring back the same one after. Check its lowered position too. |
| The two palms merge. | Measure Kit’s skinned fingers against Tolly’s wrist and palm in the composed view. |
| The dot on an arm and the near label can disguise a gesture. | Give the far hand a protected area, as for the eyes and drum. |
| The tall menu masks the upper deck. | It yields a clear exchange at the price of that view. Reducing it further risks shrinking the targets or dropping a choice. |
| A patch of neck shows at the collar and the knit aliases on the closest approach. | Check the seam and the rib spacing against a close side view. |

## Room for the hand

![Four views in WebKit. The old and revised grip, the decision after examining the bird, and the same hand at rest](wrist.jpg)

From the left, WebKit 26.5 on a simulated 390 × 844 screen at 2×. `8f778783ddc11409` reproduced the obstruction on every frame at the fare. In [the revised frame](after.png) on `fe75ba94a0b1f0f7`, Tolly looks down at Kit’s hand. His fingertips are above Kit's, both clear of **Put it in Jo’s hand**. After he winds the bird, Kit looks back at Jo and lowers the same token. The sun still flattens parts of Tolly's cheek and the pole above him touches his hat in silhouette.

The second build came from another clean install, type check and build. The ten portrait frames had no errors, 127 addresses, 10.03 s to the scene and 171.40 s to the rope. Chromium's portrait run on `3f24ee8151e89d6c` took 7.36 and 243.54 s, also 127 addresses with no errors in 15 frames. On both runs the first tap at the gate turned Kit before he set off on the second. Both returned to state `7461fb5de2a4213e`.

## The wrist and the fare

[Watch both transfers](handovers.mp4) · [Compare the wrists and the launch](release.jpg)

Left, `d7196994c47bb9ad`. Right, `0c1d73563c41dc99`. In both, the ferry sailed. Kit gives Jo the token, then Jo pays Bram. At first the heel of Kit's hand blocked the release. Then his arm stayed out over the pier while Jo walked down to the boat. In the second take he rolls his wrist and takes his arm back. The collector is still small from this distance. Jo's eyes stay high while the token changes hands.

These are two distinct **1.3 s excerpts** joined at the same action on each build, 78 frames on each side. At 30 steps per second, frames 0–38 cover the start of each reach. The intervening walk is omitted. Both WPE WebKit 26.5 recordings are direct canvas readbacks at 640 × 360, medium, seed 1. No gaps in either numbered sequence or stepped times. Kit's clips start at 12.133 and 16.233 elapsed seconds respectively, Jo's at 29.200 and 33.300. The camera, gaze, token, heads, palms and projection are in the per-frame JSON from the tool. The stills show frames 21, 36 and 23. The video uses H.264 for inspection. No playback rate is inferred from stepping.

```sh
node tools/fare-check.mjs .cache/take --url http://127.0.0.1:4181/ --webkit --film --route sail-give
node tools/fare-check.mjs .cache/four --url http://127.0.0.1:4181/
node tools/fare-check.mjs .cache/sixty --url http://127.0.0.1:4181/ --fps 60
```

Chromium 151, same revised build. The trace passed all six changes of hand at both rates. At 30 Hz the largest movement between samples over a release was 30 mm for the token and 8 mm for a head. At 60 Hz the respective maxima were 15 mm and 3 mm. The animation bench drives the play clock. The [bell check](../../../tools/bell-check.mjs) uses the inputs. Its desktop runs on `3f24ee8151e89d6c` and `fe75ba94a0b1f0f7` reached the same `7461fb5de2a4213e` state as portrait. Chromium at 1440 × 900, 1×, took 7.18 s to the scene and 156.34 s to the rope (15 frames). WebKit at the same dimensions took 7.90 and 183.74 s (10 frames). Both had 127 addresses and zero issues.

## Jo watches it land

[The same release, frame 21 in both takes](eyes.jpg). Left, `0c1d73563c41dc99`. Right, `bb7976c993fe620e`. WPE WebKit 26.5, seed 1, Kit's camera, medium, 640 × 360, 1×. Repeated both 39-frame reads with the same `--webkit --film --route sail-give` command as above. All 78 frames were present. The face stays up for the first few steps of the reach and then turns down. At frame 36 the hand is on its way back. From this close Kit's sleeve still hides the lower edge of Jo's thumb.

The new check measures the angle from the forward axis of the left eye bone to the brass, looking from the midpoint between the eyes. For each release it samples from 100 ms before to just under 150 ms after, and requires at least one sample within 12° and all samples finite. This is a check on the pose, with some parallax at close range.

In Chromium 151 at 30 steps/s and low, Jo's error at the change of grip on `sail-give` fell from 55.13° to 3.93°. On a repeat it was 4.42°. In the filmed WebKit take it was 5.37°. The four routes passed all six handovers in Chromium at both 30 and 60 steps/s. The angles at release on the final two traces ranged from 0.28° to 4.42° at 30 and 0.48° to 4.50° at 60. The exact animation phase varies between launches. The test of the world-space target in `node --test --test-name-pattern='brass face' test/people-touch.test.ts` failed on the original and passed after the change.

## The boat struck on the fare · December 28

The trip out to the gangway exposed the worst fault in these pictures. At the exact instant Kit has to give away a fare, the fare looked like a hole burnt through a hand. In order of distraction I also saw Jo’s bag strap disappearing through a pocket, a weak contact shadow under the brass, Jo looking past Kit, hair ending in hard clumps, the crop at Jo’s head, hard corners in the raincoat, Bram offering a palm well above the boat, a very dark post and too much water where a phone player might look for Jo. The arrows point to her but the opening composition in portrait leaves her out.

| First draw | Old brass · `794092e912ec09e1` | Worn brass · `fe7c2bb79ed01167` |
| --- | --- | --- |
| 1280 × 720 | [![Before](dark-hall.png)](dark-hall.png) | [![After](tarnish-hall.png)](tarnish-hall.png) |
| 390 × 844 at 2× | [![Before](dark-phone.png)](dark-phone.png) | [![After](tarnish-phone.png)](tarnish-phone.png) |

The full images above are untouched. Below are five consecutive details of the old draw over five of the new, kept at capture size. Each row advances a thirtieth of a second at a time. The ferry, stack and two runs of waves can now be read in shadow. The upper edge still breaks into steps on the low tier.

![Five desktop draws before and after](strike-hall.png)
![Five portrait draws before and after](strike-phone.png)

Two static builds, identical view. Run `LP_NUM_THREADS=1 node tools/album.mjs out token --url http://127.0.0.1:4242/ --screen hall --tier low --run 5 --webkit` and repeat with `phone` and with the other build. Seed 1, Kit at `yardPier`, minute 412934, `kit/token`, player camera. WPE WebKit 26.5 on Linux with software graphics, EPYC 9V74 virtual host. Paused WebGL readbacks under the native controls. The 1× desktop used 1280 × 720 backing pixels, portrait emulation used 585 × 1266. No lost contexts, GL errors or missing steps. Individual captures after the first took 7.9–19.1 seconds on a busy machine. These are inspection frames. They cannot establish a playing rate or phone performance.

The old steel response at full metalness lost almost all its light to the dark reflection. The relief now takes a smoother finish than the low field, both with some diffuse return for tarnish. Same mesh, shader and texture. No added light. Before waiting for the capture, the album projects the 14 mm radius and reads a small square inside the rim. Median of (R + 2G + B) / 4 in displayed bytes across the five shots went from 1.5 to 32.25–36.75 on desktop (19 × 19 pixels) and from 2.75 to 55.25–60.25 in portrait (23 × 23). These are local pixel values. The worker settled at slightly different times in each build, 23.72 and 27.45 seconds on desktop, 29.92 and 19.37 in portrait. Portrait drew the same 46 / 67 alternating calls before and after. Desktop varied from 58 / 80 to 57–58 / 79 as the rest of the scene changed. A single frozen image of the rim would miss that variation.

`npm run typecheck` and `node --test --test-isolation=none test/{surfaces,prop-lifetime,shop}.test.ts` passed, 12 tests. The new check failed with the old finish. It checks for two distinct roughnesses, returned diffuse light and zero emission.

## Across the yellow jacket · December 28

I turned to Jo from Kit’s question. In portrait the gap below her breast pocket looks like a little ochre wedge cut out of the strap. The first fitting cleared the pocket but left the wedge. Two separate pieces of cloth ended eight millimetres apart. Projecting their actual skinned vertices on the 780 × 1688 capture gave a nine-pixel opening at the outside of the bend.

| Build | Portrait | Desktop |
| --- | --- | --- |
| Original · `fe7c2bb79ed01167` | [Full original](across-phone.png) | [Full original](across-hall.png) |
| Fit the spans · `fc79ab093e9564cd` | [First fitting](drape-phone.png) | [First fitting](drape-hall.png) |
| Join the ends · `05d1b7c06fa72272` | [Stitched](stitched-phone.png) | [Stitched](stitched-hall.png) |

First, second and third rows follow the table. Native controls remain in the captures. In particular the desktop hint crosses right above the joint. The portrait is the better witness.

![Kit’s fingers over the bend in the strap](join-phone.png)
![The same bend just below the keyboard hint](join-hall.png)

**Inspection.** Use `LP_NUM_THREADS=1 node tools/album.mjs out token-jo --url http://127.0.0.1:4245/ --tier low --screen phone --run 5 --webkit`, then `hall`, on each static build. Seed 1, minute 412934, Kit turns toward Jo at the offer on the yard pier. WPE WebKit 26.5 on a shared EPYC 9V74 Linux VM using software graphics. Readbacks at 390 × 844, DPR 2, backing 585 × 1266, and 1280 × 720, DPR 1. Five consecutive draws per run at a simulated 30 Hz. All 30 arrived. No context loss or GL or page errors. The readbacks themselves took 4.9–14.7 seconds per subsequent frame. Desktop first draws were at 26.27, 15.92 and 34.27 seconds, portrait at 21.15, 24.70 and 30.15. The same question can land at different phases of the breath and glance. These are not synchronized poses.

**Fitting.** I sampled the clothing at rest, after 55 steps and after 140 at 30 Hz. Ends alone were misleading. A straight edge passed about 9 mm inside a pocket on the middle cut and 23 mm on the distant one. Test the triangles in both directions. For each cut the fitter now checks the whole span against the cloth. It seats the top bend closer to the coat where there is no scarf. Each short tab and its strap keep independent fabric coordinates but share a position and the same weights for every joint at the stitch. The test for both tabs covers every principal carrying a bag, at all three distances. Jo and Ari’s front spans are also checked against their posed jackets. The old fit failed at rest.

**Cost.** Using the whole middle bag in the distance put Jo at 881 triangles, Imogen at 905 and Priya at 889, over the 868 limit. I kept just the middle strap and attachments. Distant figures now use 699 triangles for Ari, 800 for Jo, 838 for Imogen, 689 for Osric and 803 for Priya, up 14, 12, 2, 12 and 14. The two closer cuts kept their counts. Fitting takes place when the mesh is made. The change introduces no new material, per-frame simulation or draw call. The measured desktop scenes alternated 59 and 82 calls on all three builds. The first and last portrait scenes alternated 57 and 80, the middle 58 and 81.

**What still breaks the picture.** In order I noticed the lower notch, Jo looking right past Kit, the thin top bend, a dark lock piercing the yellow collar during a head turn, heavy shadow in the eyes, a sharp crease below the jacket pocket, angular cuffs, a hand hiding much of Jo’s chest, a hint across the waist and the landing appearing to end abruptly at the water. The lower join now holds in all five frames. The strap still has a very thin profile at the shoulder. The collision sweep is specific to the chest. It also found contact between the hanging pouch and the hip and a strap touching Imogen’s scarf. It would be wrong to claim every layer now clears every other one.

## Waiting for Kit · 28 December

[First portrait](stitched-phone.png) · [Revised portrait](reply-phone.png) · [First wide frame](stitched-hall.png) · [Revised wide frame](reply-hall.png)

![Five consecutive portrait samples before and after the change](gaze-phone.png)
![The same comparison in the wide view](gaze-hall.png)

Jo can take the last seat. She will not ask for it. Kit can turn toward her before volunteering anything. On the previous build, even with the question on screen, she was watching something all the way down the pier. On `299fac036567a462` she looks down at the brass in his palm and up at him. There is no line of dialogue, forced turn or time limit.

Each pair uses the `token-jo` album command above on the stitched build `05d1b7c06fa72272` and the revision, with the same seed, lens, screen, controls and driver. Upper row first. All five draws per screen arrived on the revision. No GL error, lost context or page error. First new shots at 36.45 s in portrait and 35.43 s wide. Subsequent readbacks took 6.9–13.4 wall seconds. The wide draws still alternate 59 and 82 calls. In portrait 57 and 80 became 55 and 78. There is no new model, texture or light. The title lettering still catches the silhouette, the hot edge light catches Jo’s ear and the top of her strap can vanish against the water.

**A check from the left eye.** The test takes the orientation of the joint in the drawn model and measures the angle to Kit’s actual eye. Here are the samples within six degrees during the 2½ seconds after settling and before pressing either answer. Both engines used seed 1, 640 × 360, low quality. The runs start at different phases of the breath and glance. These are animation steps on the software renderer, without a display refresh measurement.

| Pilot, Kit | WPE WebKit 26.5 at 30 Hz | Chromium at 60 Hz |
| --- | ---: | ---: |
| Sail, give | 75/75 | 100/150 |
| Wait, keep | 60/75 | 96/150 |
| Wait, give | 37/75 | 121/150 |
| Sail, keep | 71/75 | 134/150 |

The identical WebKit test on the earlier build gave 0/75 in the first case, even though both transfers passed. All six transfers in each revised run still pass, with maximum steps of 29 mm for the coin and 7 mm for a head at 30 Hz, 19 and 3 mm at 60 Hz. In a separate 32 s hold at 30 Hz, Jo spent 786/960 and 718/960 samples within six degrees of Kit in the two give scenes. The longest uninterrupted looks were 133 and 124 steps. In the first run her gaze came within 0.81° of the token as the controls appeared. The second was already near the coin by the time the scene had settled. The short glance can fall partly inside loading.

```sh
node tools/fare-check.mjs out30 --url http://127.0.0.1:4246/ --fps 30 --webkit
node tools/fare-check.mjs out60 --url http://127.0.0.1:4246/ --fps 60
```

## The bend over the shoulder · 28 December

[Revised portrait](rim-phone.png) · [Revised wide view](rim-hall.png) · [Earlier portrait](reply-phone.png) · [Earlier wide view](reply-hall.png)

![Water visible through the strap in the top row and a bound edge in the lower row](collar-phone.png)
![The comparison in the wide frame](collar-hall.png)

The gap at Jo’s shoulder looked like another split seam. The mesh there was continuous, but a ribbon seen along its surface could be thinner than a pixel. I folded the two edges down by four millimetres at adult size, sharing the bones and fabric coordinates of the bend. This only runs for a close view when the clothes are fitted. The first try caught the attachments on Imogen’s short tote and doubled the number of joints the stitch test found. Excluding the swinging parts kept the existing four. The water below the arch remains visible. Her collar does not follow the whole curve.

Same `token-jo` protocol and machine as above. Five consecutive frames per row in WPE WebKit 26.5, low tier, 30 Hz stepping. Upper rows `299fac036567a462`, lower `27cdbff45d4225e2`. The latter also has the corrected boards. Its first frames are at 22.87 s in portrait and 22.22 s wide. All arrived with no GL, context or page errors. The dark line stays continuous in both views. Jo costs 13,464 close triangles instead of 13,446. Calls still alternate 55/78 in portrait and 59/82 wide. The other nearby totals were Ari 13,918, Imogen 13,840, Osric 13,904 and Priya 13,890. The hair budget makes room on Osric. Middle and far totals held. Alternating the fits of those five 14 times on Node 24.22.3, discarding four warmups, gave median CPU times of 275 and 226 ms per set on the shared host. The overlapping ranges, 118–519 and 133–489 ms, do not establish a speed gain.
