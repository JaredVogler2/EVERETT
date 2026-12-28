# What Wren left on the hangar floor

[Four passes on phone](look/hangar/passes.jpg) · [Three passes on desktop](look/hangar/bays.jpg) · [Both jobs, both accounts](look/hangar/signature.jpg) · [Full-size island](look/hangar/yard.png) · [Full-size yellow](look/hangar/yellow.png) · [Blade at 1×](look/hangar/blade.jpg)

In town 3 Wren stayed to work and the folding chair at the fair sat empty. Ask the desk what would have happened if she had run to the square. In the new account she turns the crank. Both planes lose their sign-off. They were already late in the first account. The test uses [the shift plan](../src/content/hangar.ts) from the played game to decide where and when to look.

## Watching the same piece of metal

Four runs on 27 December, Linux x86-64, Playwright WPE WebKit 26.5 with Mesa software rendering, low detail. The phone viewport was 390 × 844 at 2×, the desktop 1440 × 900 at 1×. The game buffers on the last pass measured 585 × 1266 and 1440 × 900. The images use [the readback helper](../tools/webkit-frame.mjs) with live HTML controls.

| Static build | What the player actually saw |
|---|---|
| `a14a40f371ada224` | Two failures per screen. The exterior at 5 pm and 5:15 pm explains a departure. Neither aircraft had left. |
| `6c001de0c25c0c1c` | The right floor at 5:25 and 5:45. A hoist and an empty engine mount tell the wrong story. The slider sits on the action. |
| `765463ec99b5de0f` | The engine is fitted. A striped warning sleeve stays over the lower blade until Hollis clears the job. A post fills the left half of the yellow comparison. |
| `e273085e69fb17ab` | The gantry stands down the aisle. From the new mark we can see the bottom blade on both planes. Sliding to either end keeps both accounts readable. Passed 16 observations at each size with no page, request or WebGL errors. |

A clearance closes the engine cowling and takes off the sleeve. The test checks both values of `done` in the records and the projection of the actual sleeve, including its position relative to Flip and the paper below it. An aircraft that went outside gets the completed model. An empty bay has no aircraft to clear. The red canvas, tape, stencil and stitching are generated locally by the [propeller model](../src/render/pieces/yard/plane.ts).

| Cut | Town time | Eye in metres |
|---|---|---|
| Coat hooks | 17:20 | −286.4, 3.6, 4.9 |
| The square | 18:00 | 220.4, 3.6, −4.7 |
| Island plane | 17:25 | −282.9, 3.6, −18.7 |
| Yellow plane | 17:45 | −305.95, 3.6, −5.78 |

The order follows the question back to what it cost. The clock can run backwards. The vertical field is 80° on phone and 58° on desktop. Waiting for the same street scenery in both histories also restored missing doorway detail on the pale house behind the fair. The slider sits at one fifth height with a 48-pixel target. An ochre rule marks the selected account. Both sheets stay fully opaque.

## Repeat

```sh
npm run build
npm run preview
# From a second shell
node tools/shift-check.mjs .cache/shift --url http://127.0.0.1:4181/ --webkit --screen phone,desk --run 3 --tier low
node --test test/aircraft-shift.test.ts test/bench-choices.test.ts
```

The input to [the worker route](../tools/shift-check.mjs) is `wait, give, leave, workshop, show, stay` with seed 3. The probe visits the four cuts from the desk and returns to the desk. At each plane it also reads three consecutive steps at 1/30 second with the divider held halfway. Both endpoints use the same clock. This measures a comparison of two held views. It says nothing about sustained frame rate or touch latency. The full images retain the angular cockpit sill and some jagged window lines in the distance. The fair wrist and its moving handle need a separate close-up.

## From the street to the small door · 28 December

Leave Jo with the fare undecided. Walk on past the gate to the hangar. Turn to the door under the propeller, then the long bench. Tap to go back, stop partway and resume the walk. In ten visits across five static builds the player returned to the same question with the same choices, body and history digest `fab7ad75f7e999c8`. Chromium 151.0.7922.34, Linux EPYC 9V74, Mesa software rendering on a shared host. All 16 requested stills per visit arrived. No browser errors. Each phone walk took 1,977 controlled steps and each wide walk took 1,982.

The test starts at `kit/token` after Nell waits at the bell, seed 1, low detail. Kit's ordinary eye faces west. For the middle picture of the rail his feet are about (−266.89, 2.1, 0.61). At the door and bench he stands about 3.73 m off the wall. The strips use five consecutive steps at 1/30 s from each inspection walk. The two layouts are emulated. Nothing here measures live frame rate.

|View|Earlier PNG|Final PNG|Fire equipment in motion|Door|Bench|
|---|---|---|---|---|---|
|390 × 844 touch, DPR 2|[Before](look/hangar/phone.before.png)|[After](look/hangar/phone.png)|[Five builds](look/hangar/phone.jpg)|[Original size](look/hangar/wicket.png)|[Original size](look/hangar/seat-phone.png)|
|1280 × 720, DPR 1|[Before](look/hangar/hall.before.png)|[After](look/hangar/hall.png)|[Five builds](look/hangar/hall.jpg)|[Original size](look/hangar/wicket-hall.png)|[Original size](look/hangar/seat.png)|

Read the rows top to bottom. [Door details](look/hangar/steps.jpg) run left to right and [bench details](look/hangar/bench.jpg) from the top, skipping the second build in each.

|Page|What the return visit showed|
|---|---|
|`9b43c9be45e92c3d`|The pails floated below a stick. Nothing identified them as fire equipment. The curb ran across the door.|
|`c22474d388e19451`|The hooks, painted sign and hose held up in the walk. A dark stripe cut through the bottom of the coil. The panes were nearly black.|
|`7a0ab93118470907`|The supply pipe turns in behind the reel and the panes take their light from the works. Daylight still showed under a bench shoe.|
|`b66616d1810646fd`|All six feet sit in the paving. Overlaps and screw heads gave some scale to the iron on the desktop. The small fittings disappeared on the phone.|
|`9378f5700cbaeae9`|A square face for each head, slight variation in height and drips at the foot of the sheets. The seams survive in portrait, especially beside the lamp.|

### What needed fixing

1. Pails had no attachment. Hooks take wire bails through ears on both sides.
2. Pails blended into the iron. Enamel bands and the FIRE SAND board give the eye a reason to stop.
3. The hose described in the workshop plan was missing. One continuous coil now leads out to a nozzle resting in its clip.
4. The supply in the first revision broke through the cloth. Slicing the actual triangles at 82 cm found metal 20.8 cm out. The pipe now clears the turn, behind 15 cm.
5. Kit could stand through the equipment. Two local obstacles keep shoulders clear.
6. A strip of foundation blocked the door. The door, jambs and kick plate now sit outside the curb, on the step.
7. The old square pane looked like paper. Four panes show the works light. After closure plywood takes their place.
8. The propeller looked like a straightedge. Twisted sections, a bolted hub, brass and tip bands catch the light under the shade.
9. The bench stood on three slabs. Braces, a stretcher and six splayed feet keep both old seating marks. The shoes and doorstep extend below the lowest local pour and darken the paving immediately under them.
10. Broad stripes changed colour in the middle of a flat wall. Folded laps and fasteners now follow the sheet spacing. The darkest iron still loses some of the small fasteners at dusk. The thin handles can shimmer and the bright panes suggest a room with very little depth.

The weathering takes the existing upkeep value. After closure the hooks, pipe, bracket and bench remain, while removable equipment is put away. The mesh test checks this with a closed works fixture. It also checks both sit positions. All the new geometry is original, made with the existing kit and surface library.

### Cost and repeat

Counting built triangles in `PIECES.hangar({})` gives 15,560 before, 19,088 with the fittings, 20,887 with cylindrical screws and 19,365 with the simple faces. In the closed fixture the same counts were 29,952, 30,947, 32,762 and 31,239. Local contact shade raised the apron from 22,454 to 22,736. The wall kept its four lights when open and one when shut. These are built mesh counts before camera culling.

```sh
node --test --test-isolation=none --test-concurrency=1 test/hangar.test.ts test/ground.test.ts
for screen in phone hall
do
  node tools/walk-check.mjs ".cache/works-$screen" --url http://127.0.0.1:4181/ --screen "$screen" --works --back --every 0
done
node --input-type=module -e "import {PIECES} from './src/render/pieces/index.ts'
for (const o of [{}, {sign:'closed',since:13}]) for (const key of ['hangar','yardGround']) {
  const m = PIECES[key](o)
  console.log(key, o, m.index.length/3, m.solids.length, m.lights.length)
}"
```
