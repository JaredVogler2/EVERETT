# Two hundred and six to two hundred and five

27 December 2026 · Dell's first concert on the Cut

The yard claps back first. Its lamps move before the landing’s. By the time the band has played, the water reaches June’s ankles and the Soonest fills the gap behind her. Now Dell’s choice to stay or go is visible from his seat. The biggest remaining problems are slight shimmer on the far bank and four very similar waiting poses at the end.

* [The first question and the wet decision in portrait](look/shore/shore-phone.jpg) and [on desktop](look/shore/shore-desk.jpg) compare the original game on the left with the retake on the right.
* [Both replies in portrait](look/shore/shore-lamps-phone.jpg) and [on desktop](look/shore/shore-lamps-desk.jpg) show the yard above the landing. Each pair shares one instant. I hid only the listeners on the left.
* [One unaltered portrait](look/shore/spit-night.phone.png) includes the actual controls. [The hands and feet](look/shore/shore-notes.jpg) are at twice the size over six consecutive frames.
* [The last take](look/shore/shore-final.jpg) keeps all four faces and the entire brass bell in frame. On the rising tide the ferry fills the channel in [this full-size WebKit frame](look/shore/spit-flood.phone.png). The two tall pictures come first. The two wide ones are stacked on the right.

## The first screening

I played through the call and the song with a browser script. I checked the full-size views at the drum, each echo and a turn down the island after the song. These ten things stood out.

| Priority | View | What I saw |
| --- | --- | --- |
| 1 | Yard | The sun went down behind an empty rail. The pier had piles and no people. |
| 2 | Landing | The warm windows drew my eye. I could find no lights in the crowd on the water side of the houses. |
| 3 | Encore | Dry ground showed through to the tip when the choice said the water was at my ankles. |
| 4 | Encore | Nell calls to the band. The Soonest was missing from the channel behind June. |
| 5 | Call | There was nothing to move in reply to my particular rhythm on either shore. |
| 6 | Yard | The solitary lamp, a clue to where Linus had ended up, was missing too. |
| 7 | Drum | The keg and boxes were empty. The lamp beside them was down around the level of the sand. |
| 8 | Landing | A punt sat motionless beside the island, even before I chose to find out who was rowing. |
| 9 | Stool | The right edge cut through the tuba on desktop. In portrait the frame cut two faces while most of the upper half was sky. |
| 10 | Feet | The blue-gray ground was so uniformly bright the performers seemed suspended over it. The bucket and shoes had the same problem. |

## Four specialist reviews

I reviewed the four disciplines separately. I am one contributor, independent of the town, accessibility and animation reviews. The four National Park Service photographs are daylight references for scale, spacing and composition. None ships in the game.

### Shore AD · Art director

Keep the yard peach and the houses blue. We need to recognize both banks in a glance. The [outdoor gathering in Beaufort County](https://www.nps.gov/common/uploads/structured_data/C2997746-D47E-84C7-1C854884CDEF916C.jpg) has dark clusters against open ground and a broken line of brighter shoulders. I put two rows of different heights along the quay, with gaps for stairs and slips. Some hands carry lights. One stands apart when Dell left Linus there. In the retake I could follow the groups west from the hangar to the pier and east under the hall windows, with lights returning in the water below them.

### Shore DP · Cinematographer

The [Cockspur Island view](https://www.nps.gov/common/uploads/structured_data/3C870BDE-1DD8-B71B-0BC14E049D336470.jpg) has a low band of trees with one strong vertical away from center. A broad turn across the river at full magnification made the banks rush past. I staged the turn at the normal lens, drew in when the lights came into view and let Dell turn back through the players between the two echoes. Sampling the game's camera at 60 steps per second on desktop, the original turn peaked at 240°/s through a 33° horizontal field. The staged one peaked at 118°/s through 63°. Portrait went from 7.2 to 3.1 picture widths per second. These are camera motions. With motion reduced, the two shots keep the wider lens.

### Shore EA · Environment artist

The [north pier on the Savannah River](https://www.nps.gov/common/uploads/grid_builder/fopu/crop16_9/260C380C-E8D7-7C18-30DEA1E9C92E3446.jpg) shows how little sand can separate two planes of water. The [approach to Fort Sumter](https://www.nps.gov/common/uploads/structured_data/5940E3D9-BA8F-CC70-B7721D361AA47CC3.jpg) has a dark, irregular waterline. I wanted that changing line measured against something Dell could recognize. A slack rope and stake in the blue and cream of Nell's sounding pole mark where the ferry comes back. The player's second measure is the plank of shoes between the two leads. The water crosses the sand and the plank. Neither they nor the performers move vertically to make the effect.

### Shore GE · Graphics programmer

A denser depth chart would spend most of the extra memory on the open river. I kept the grid and changed its precision on the GPU. In the close shot, a dashed stripe across the sand survived that change. I tracked it to the choice of texture, with another error in the renderer’s texture upload settings uncovered by swapping the charts. The tests and costs for all three are below. The weakest part remains the lamps in motion, especially during the end of a turn.

## Where the story enters

* Pim's count supplies 206 places at the yard and 205 at the landing. These are scripted spectators. There is no claim that 411 simulated residents individually decided to attend.
* The previous conversation with Linus decides between a seat on the island and a light apart on shore. Pim appears in her boat when Dell looks for the oars. The rescue route takes her toward the child only on that ending.
* Dell's strikes drive the replies. The yard sways first, then the town. Hands follow the band clock at individual offsets. Motion reduction holds the lights steady.
* On this route the clock runs from 20:30 at the drum to 21:44 at the choice. The Soonest crosses during the time lapse and takes seven real seconds for the last eleven metres. The river rises 54 cm, covering the bar by about 12 cm. Waiting for quiet or taking the extra reply gives 81 cm and costs the encore. On the quicker path the last wash reaches 70 cm after the decision.

## What the retakes exposed

### The missing musicians

In [the first framing change](look/shore/shore-seats.jpg), two heads still filled the picture. The western seat was a hollow box. The eastern one looked like a plain cylinder. The old mark for Linus was 74 mm above the sand and looked down through the opening of his seat.

My first adjustment moved Dell's stool and drum 61 cm back, took the end players a little toward the water and lowered the aim by 28 cm. All four faces fit. The new framing takes the lamps on the near boxes out of both tall views of the banks. The slatted crate and padded tin now have handles, lids and shade beneath them. The furniture and shoes leave with the players. They used to appear on visits with Nell and Wren too.

[The gear comparison](look/shore/shore-gear.jpg) shows the choice covering part of the coil and a floating stone. I laid the coil next to the bucket and hung the towel from a bar. The pebbles now start at real sand vertices, 9 mm buried and 6–11 mm exposed. The first supports under the plank still left a 16 mm gap up to the battens. I lengthened them by 17 mm. In the latest mesh both joints overlap by 1 mm. The top is now 58 cm above the datum, dry at the quick decision, submerged if Dell spends the time. Rays through the lowest vertices found the four legs of the folding stool 6–11 mm into the sand. The bag and coil lie within 2 mm of the mesh.

In [the next portrait](look/shore/spit-night.phone.png), June is blinking. Her fingers stay clear of her dress on the following five frames. The two pairs of bare feet stay on the ground. The new pose, toes and contact shadows are the lead contributor's character work. I still see a cropped bell, stiff poses and long high stares. [Three later takes in portrait](look/shore/shore-call.jpg) show the first problem clearly. At left the frame cuts off Osric’s bell. In the middle, moving the stool back another 37 cm had bought room for the bell, which now hid his face. On the right, after the last 4 cm and a change of grip and gaze, the bell fits and both eyes are visible. [The same turn of the horn on desktop](look/shore/shore-right.jpg) lets me see who is watching the drum. Cass looks up to June and Bix looks at Cass. In the wet decision everyone turns toward Dell. I still want different waiting poses there and more give in the hands around the horn.

### A shimmer in the letters

[Six draws of the first revision](look/shore/shore-motion.jpg) show pieces of the hangar name vanishing on the next breath. At 280 m the ordinary 6 cm near plane gives a 24-bit depth step about 78 mm long. The letters stand 18 mm clear of the backing. Moving the near plane out to 1.1 m during the long view across open water brings the step down to 4.2 mm. Dragging or turning away immediately restores the original near plane while the field of view eases back.

In the [last portrait instant repeated](look/shore/compare-phone.png), the ordinary setting is above the long one. The blank panel left of the lettering contains 180 pixels at x = 312…341 and y = 813…818. Of these, 162 were below 120 in brightness on the first draw and none on the second. I use (R + 2G + B) / 4 on the original 8-bit images. On [the desktop comparison](look/shore/shore-clip.jpg), the same threshold across the blank part of the board at x = 576…629 and y = 393…402 caught 494 of 540 pixels with the original plane and 110 with the new one. In [six desktop frames](look/shore/shore-sign.jpg) the name Astley Estates is legible throughout on the right.

The lights are small too. I counted red values above 83% in a 612 × 8 strip starting at x = 45, y = 839 in the first portrait long shot. There were 43 bright pixels with the audience hidden, 171 with them visible, and 165–173 across the six draws. That includes building lights. Individual people are hard to read at this distance.

### The ankle-deep water

[Three looks at the water](look/shore/shore-tide.jpg) show the first revision partway through the rise, the original at the decision, and the integrated retake at the same decision. In the last one the Soonest sits across the channel and I can follow its light between the shoes.

Looking down the island I could see straight diagonal steps in the shallows. The renderer filtered a byte chart of the channel. In OpenGL ES 3, blending two bytes from 225 to 231 across 256 pixels and remapping to the display range gave just seven levels and a maximum jump of 43. Switching to a half-float texture gave 254 levels and a largest jump of one. This keeps one filtered sample in the game.

In the bottom strip of two portrait visits, 286 of 73,575 adjacent horizontal pairs differed by more than six brightness levels in the first version, 28 in the retake. These runs also differ in lighting and camera placement. To isolate the difference I repeated the test at the same game time with the tide at 54 cm. I rendered the game’s half-float chart, an exact byte reconstruction and the half-float chart again. In [the two enlargements](look/shore/shore-chart.jpg), portrait comes first. Each pair puts the byte chart above the half-float chart. Look for the straight steps across the light coming from the right.

| Strip | Pairs | Over six levels, half → byte → half | Mean absolute change from first image, byte → repeat |
| --- | ---: | ---: | ---: |
| Portrait | 73,575 | 3 → 218 → 3 | 2.548 → 0.009 |
| Desktop | 72,504 | 4,454 → 4,770 → 4,440 | 1.862 → 0.368 |
| Desktop between rope and barrel | 32,328 | 157 → 372 → 148 | 2.433 → 0.345 |

The strip is 15–85% across, 90–98% down the frame. On desktop it catches the rope and crates. The detail uses x = 630…1079, clear of the props. The repeated draw measures how much the image can change even with the clock stopped.

### Loading the depth chart

On my first attempt to compare the charts, Chromium rejected the upload at both sizes. The desktop run reported WebGL error 1282 at `texSubImage2D`. The light map for rooms had set the GPU to two-byte row alignment behind the renderer’s back. The renderer remembered one byte. The driver then expected a padding byte after each 321-byte row except the last, 467 more bytes than the chart supplied.

Room updates now go through Three’s cached state. A regression test reproduced the disagreement on the previous code. I also checked the cache against WebGL directly. After the change Chromium accepted both 150,228-byte uploads. Alignment, vertical flip and premultiplication agreed before the upload, after it and after both draws and readbacks. The 20 images from both runs arrived without a browser or WebGL error. Neither seven-frame sequence repeated a picture. The desktop sequence and controls finished at 249 seconds and the portrait ones at 465 seconds from launch.

### Looking past the tide gauge

The trees ended on a ruler-straight bank. At 860 m upstream the marsh starts at x = −190 m and the wood at −40 m, but the terrain divided the banks at zero. In two metres from left to right the river rose from 5.50 m below the surface to land 2.68 m above it. I sampled twenty places across the mapped marsh every ten metres from 860 to 1,300 m. All 900 were on the wrong bank. The channel now divides the banks, all 900 samples cleared the water and the same two heights near x = 0 differ by about 1 cm.

A second problem was the white line peeking out from behind June. The corners of one reflective pool floated 9–206 mm above the sloping sand. The next had a corner 209 mm up. Each pool now has a bed, a damp rim and its own water level. The first is 27 mm deep and sits 12 mm below its lip. In WPE WebKit the sharp white stripe disappeared. Peach light came through gaps between the trunks on the left. In [the bend comparison](look/shore/shore-bend.jpg), desktop comes first, original above retake. Portrait comes next, original on the left. I checked the [same bend with a borrowed camera in daylight](look/shore/shore-upstream.jpg) at twice the size. There is a strip of marsh between the water and trees. The wood runs out in a few low clumps, with a gap in the haze beyond the last one. The water still looks too regular on the horizon.

### One more line in the sand

A faint dashed line above the drum persisted for six draws on Chromium and both on WebKit. At x = 382, y = 1486 in Chromium, brightness jumped by 33 levels inside one triangle. The selector for the two ground samples was 3.99997. Across the boundary, the pair changed from 3 and 4 to 4 and 5. Although 4 carried all the weight, both lookups moved.

I set a test texture to 24 in the red channel and every coarser level to 224. The sample footprint stayed smaller than a pixel. At 4× anisotropy, 844 of 16,384 pixels selected a coarser level. Even and odd samples now have separate lookups. When the value crosses 4, the even sample stays at 4 and only the invisible one moves. The actual game function produced zero coarse samples at 1× and 4× and preserved the weighted offsets within 0.00002. In [the two WebKit pictures at eight times the size](look/shore/sand-zoom.png), the same 13 × 11 cm patch fills fewer pixels on the right because the stool moved. I sampled neighboring horizontal pairs. On the left, 19 of 4,455 pairs averaged more than 14 levels brighter than the two outer neighbors, with the largest difference 32. On the right, zero of 2,546 did, and the largest difference was 4.625. After the last camera change, the same test gave zero of 2,275 and a largest difference of 5.

### Two shores in the same place

The turn to town still showed a sharp, angular boundary. I projected the edge of the island and the bottom of the slope separately. The line from (158, 1059) to (441, 1099) on the phone was the rim of the submerged mesh. It joined only every second row of sand, then fell abruptly away. I joined every row, carried the shoal out another 4.8 m before the drop and tucked the northern tip under the water beyond the gauge. The new test follows six rays through the water from Dell's seat, on concert and ordinary visits. All twelve met submerged sand.

[The near water at both banks](look/shore/shore-rim.jpg) has the earlier Chromium take on the left and the last WebKit one on the right. In the two portrait rows first and two desktop rows below, the yard precedes the landing. I projected the old rim again in both cameras, using every second row from 10 to 18 in `spit`, rounded to the nearest centimetre. At each column I subtracted the mean brightness 2–4 pixels below the line from the mean 2–4 above. Ripples can produce large individual changes of either sign. A fixed edge should produce a sustained drop.

| View | Mean drop on old line, before → after | Mean drop on new line, after |
| --- | ---: | ---: |
| Portrait, yard | 53.9 → 3.2 | 8.1 |
| Portrait, landing | 26.6 → 1.8 | 4.6 |
| Desktop, yard | 29.8 → 4.7 | −0.8 |
| Desktop, landing | 27.7 → 1.3 | 7.0 |

Looking west into the light I can still find single pixels more than 20 levels brighter than their neighbors. The second sharp outline of the island has disappeared on both banks.

## The moving pictures

I took six draws at the first decision and six during the westward reply. I counted changes of brightness above ten levels that reversed by more than ten on the next draw, both across the image and in the central 84% by 9% strip at the horizon. The camera columns give the largest step in each run.

| View | Turn | Eye height change | Image reversals | Horizon reversals |
| --- | ---: | ---: | ---: | ---: |
| Portrait, band | 0° | 0.1285 mm | 0.0043% | 0.0245% |
| Portrait, yard | 0.0453° | 0.1158 mm | 0.4555% | 2.2648% |
| Desktop, band | 0° | 0.1320 mm | 0.0139% | 0.0385% |
| Desktop, yard | 0.0466° | 0.1295 mm | 2.4549% | 2.3892% |

The first revision's yard strip returned 2.1275% in portrait and 2.6282% on desktop. The broad strip got a little worse in portrait even though the sign stayed whole. Water, lamps and trees all contribute here. I still see sparkle around small lights and a little sliding of the shoreline as the camera comes to rest.

In [the six desktop views of the tuba](look/shore/bell-zoom.png) the reflection brightened on draw six. I recorded [seven more draws on each screen](look/shore/bell-last.jpg), with portrait above desktop. In both recordings the renderer finished all six sides of its first reflection cube on that draw. Brightness in the flared part of the bell rose from 39.9 to 62.5 in portrait (35 × 18 pixels from x = 664, y = 612) and 40.8 to 62.3 on desktop (30 × 19 from x = 946, y = 262). The script explicitly requests a fresh cube after the cut and skips the normal draws while the scene fades in. Check this in live play before deciding whether to change how new reflections appear.

The portrait field of view went from 80° to 61.817° at the yard and 65.954° at the landing. It was back to 79.997° on the rising tide. At both banks the pause control was visible. No first-person arm or caption plate appeared. I checked the visible meshes, the game state and the browser pages. On desktop the corresponding vertical angles were 58°, 19.629°, 21.261° and 57.997°. Both sizes returned to a near plane of 6 cm after both replies. The largest turn steps on the yard run would move a point near the center by 2.11 desktop pixels and 1.12 portrait pixels.

## What the two banks cost

Each bank takes one instanced draw for the still bodies and one for the arms with lamps. The original five-sided section in the model looked inexpensive on paper. The existing lathe rounds sections of that size as if they were foreground objects. Measuring the generated index buffers caught it. Four sides preserve the outer silhouette here.

| Mesh | Instances | Triangles before | Triangles now |
| --- | ---: | ---: | ---: |
| Yard, including 77 lamps | 206 | 51,160 | 14,616 |
| Town, including 80 lamps | 205 | 51,330 | 14,680 |

On the first revision I drew each bank once with the concert group hidden and again with it visible, at the same simulation instant. Counts are for Dell’s view. Milliseconds include all passes with a pixel readback on a software renderer. Exposure, reflections and driver work can change between draws. The mesh counts are more reliable than the timing differences.

| Bank and viewport | Eye triangles, off → on | Eye calls, off → on | Readback ms, off → on |
| --- | ---: | ---: | ---: |
| Yard, portrait | 33,597 → 48,213 | 24 → 26 | 15,257 → 35,169 |
| Yard, desktop | 33,597 → 48,213 | 24 → 26 | 25,519 → 25,990 |
| Town, portrait | 95,657 → 110,337 | 37 → 39 | 15,100 → 16,022 |
| Town, desktop | 95,876 → 110,556 | 37 → 39 | 35,187 → 39,270 |

The sand surface takes 5,176 extra triangles while the band plays to hold shade and dampness under feet, boxes and shoes.

| Island mesh | Concert | Other dry visits |
| --- | ---: | ---: |
| Original | 20,883 | 20,883 |
| Seated group with the gear | 26,721 | 11,182 |
| After cutting the pools | 27,008 | 11,261 |
| After extending the shoal | 27,420 | 11,417 |

The bend added 249 triangles to the medium terrain mesh, from 32,034 to 32,283. The mesh gained 8,576 bytes. At full detail it added 532 triangles and 19,276 bytes. The new wood adds 100 trees at medium and 116 at full detail. I compared the original and new planting lists. All 2,720 other medium placements and 3,053 full placements were unchanged.

The river takes its depth from a 321 × 468 chart of the channel, sampled every three metres. I stamp the island's profile on a temporary 150,228-byte copy on entry. The original chart goes back when the story leaves. The GPU now keeps 300,456 bytes for the filtered map, an extra 150,228. The CPU keeps a 300,456-byte half-float array and a 512-byte lookup table. The texture object stays alive through changes of scene and is released with the water. An upload test checks both changes and checks that a lamp cue leaves the chart alone.

The moving arms update 10,048 bytes of matrices each step across both shores. With motion reduced, those updates stop after one placement. A disposal check counted four meshes and their four geometries released and no concert groups left in the scene. The group borrows the game's existing material.

## Running it again

I kept the builds separate and served them on localhost. All concert captures use seed 1, medium detail, silent sound and manual time.

| Browser | Page version | Picture |
| --- | --- | --- |
| Chromium | `faf6b418abb5a03a` | Before at `b1b7978` |
| Chromium | `index-0wtym-2H.js` | First revision and audience comparison |
| Chromium | `f3171c04f567ab38` | Integrated retake, lens and motion measurements |
| WebKit | `0762ee2a18a86d9d` | Earlier gear and bend during a contact shadow check |
| WebKit | `8265ef07d0147850` | Bend, pools and the first sand detail |
| WebKit | `bb2ec9bd40c31daa` | Corrected sand. Bell across Osric’s face |
| Both | `66ad5c0172c866da` | Last take and depth control from `d69a5fa` with the lighting fix from `326b4af` |

The first revision ran straight from Vite before it had a version tag. Running the precache script on a copy gave `532fe1d1c2b73325`. A workspace interruption ended the first attempt at the new framing on `66401902f968e13b` before it saved a picture.

The earlier script warmed the baseline and counted passes before taking a browser screenshot. To repeat the baseline with the current tools, serve the older bundle separately and use `--only night,yard,town,flood,stage` without `--cost`, `--clip` or `--chart`. For the retake, run `npm run build && npm run preview` in one terminal, then the following in another.

```sh
npm run typecheck
EGL_PLATFORM=surfaceless LIBGL_ALWAYS_SOFTWARE=1 python3 tools/matter/filter.py
node --test --test-isolation=none test/concert.test.ts test/grove.test.ts test/slices.test.ts test/light.test.ts test/texture-state.test.ts
node tools/shore.mjs .cache/shore/after --screen phone,desk --tier medium --run 5 --cost
node tools/shore.mjs .cache/shore/after --measure
node tools/shore.mjs .cache/shore/seats --screen phone,desk --tier medium --sequence both --run 5 --clip
node tools/shore.mjs .cache/shore/seats --measure --sequence both --clip
node tools/shore.mjs .cache/shore/chart16 --screen desk,phone --tier medium --only night,stage --run 6 --sequence night --chart
node tools/shore.mjs .cache/shore/chart16 --measure --only night,stage --sequence night --chart
node tools/look.mjs --pair .cache/shore/before .cache/shore/seats .cache/shore/pairs
node tools/webkit-frame-check.mjs --webkit
node tools/album.mjs .cache/shore13 spit-night first-look --screen phone,desk --tier medium --run 2 --webkit
node tools/album.mjs .cache/shore13 x-bend x-shore --screen desk --tier medium --run 1 --webkit --inspect
node tools/album.mjs .cache/shore/final16 spit-night spit-yard spit-town spit-flood --screen phone,desk --tier medium --run 3 --webkit
```

The concert tests passed 10/10 after the shoal change. The terrain and vegetation tests passed 8/8, and the room lighting and texture settings tests passed 12/12. I ran these in groups during development. The isolated final build and type check passed. Vite warned about the size of the entry script, 2,054 kB minified and 722 kB compressed.

The script starts at `dell3/call`. It plays the call and the song with strikes at 0, 34, 52, 104 and 138 hundredths of a second. The wide views at the drum and the final look down the island are scripted turns at fixed marks. The tracking shots through the lights and the change of water level are the game's own. In Chromium I took browser screenshots at both decisions and to check hands and captions. I read the other Chromium images straight from the canvas, without the interface. The sequence after the first swing uses five more rendered frames at 1/30-second intervals, without cuts. The second sequence starts when the first question appears. It uses the canvas from the same draw as that screenshot and the next five draws at the same interval.

WPE WebKit 26.5 took pictures from the last WebGL draw with the browser's controls over it. The frame test above checks that the two layers are from the same cut. The album labels its chosen 1/30-second time steps with `fps`. The daylight bend used `gus3/day` at (6, 1.73, 33.71) looking at (−160, 2, −940) through a 32° lens. I took the concert views at Dell’s actual seat. In the first build it was at (6, 1.73, 33.10), on the integrated Chromium run at (6, 1.73, 33.71) and in the latest take at (6, 1.73, 34.12), with a few millimetres of vertical movement from his breathing.

All eighteen gameplay draws and two lens controls in each integrated Chromium run arrived without a WebGL error. Neither six-frame sequence repeated an image. The first portrait took 2,446 seconds including launch and load. The first desktop took 715 seconds. The five subsequent desktop images each waited between 14.2 and 120.5 seconds for rendering and readback. The extra byte comparison failed on the original runs as described above. On the final WebKit run all four frame tests matched. I recorded 24 full-size renders in eight sequences of three. I checked each opening frame at native size and compared enlarged details across all three frames. The first portrait arrived after 54.4 seconds and the last desktop frame after 386.8 seconds. Each sequence kept its timestamps and buffer size. No frames repeated, the context survived and neither WebGL nor the browser reported an error. I checked the hand around the bell, the water at June’s ankles and both lines of lamps at 2× in portrait and 1.75× on the desktop. A bright sliver beside Bix’s foot travels with the ripples. The distant lights still look very small.

The host was a shared Linux environment with a four-core CPU quota on an AMD EPYC 9V74. Node 24.22.3 and Playwright 1.62.1 ran Chromium 151.0.7922.34 with ANGLE over Mesa llvmpipe, LLVM 19.1.7, OpenGL ES 3.2. For this software renderer I set `LIBGL_ALWAYS_SOFTWARE=1 EGL_PLATFORM=surfaceless LP_NUM_THREADS=2 EVERETT_GL=mesa EVERETT_TEST_TIMEOUT=1200000` and supplied the local server address with `--url http://127.0.0.1:4298/`. For the final runs I reduced `LP_NUM_THREADS` to 1 and served the same build on port 4299 for WebKit and port 4298 for Chromium. The desktop viewport is 1440 × 900 with a pixel ratio of one. The portrait viewport is 390 × 844 CSS pixels with touch and a device pixel ratio of two. Both use the medium tier. Readback times in `notes.json` include shared CPU time, driver compilation and synchronous work. They cannot establish gameplay speed on a GPU, sustained frame rate, temperature, battery use or physical iPhone behavior. Sound was off throughout.
