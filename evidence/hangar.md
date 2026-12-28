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

## The concert and the closed works · 28 December

I went back to the same fire point in town 8. The door was lit, the pails were hanging up and the gate stood open. Astley Estates had boarded the works two years earlier. Dell’s concert on the sandbar was dressing Bay Four for practice all the way across the river. Even the aircraft parts obeyed that instruction.

[Front gate on desktop](look/closure/y-shut.hall.jpg) · [Front gate on phone](look/closure/y-shut.phone.jpg) · [Pails on desktop](look/closure/y-rail-later.hall.jpg) · [Pails on phone](look/closure/y-rail-later.phone.jpg) · [Working cooperative](look/closure/y-gate.hall.jpg) · [Unmodified gate capture](look/closure/boarded.png)

The left image is build `d8d3bfa958838258`, the right `7f143e098541a8ef`. The scene is `dell3/call`, minute 8176110 in year 15, reached by taking off the boots and sitting at the drum. Seed 8 has a boarded building from event 18907 at 6612480 and zero bays. Seed 6 has a working cooperative, event 19421, with two bays. These are two checks against property records in different towns. A fork of one life would be needed to say a particular choice separated them. The old camera used `dell2/linus` in year 9. Its supposed closed works was in use.

A bay occupied in an actual works scene can still open. Outside, a closed works keeps its recorded state across the hangar, gate, rooms and planes. The test in `test/walls.test.ts` failed first on the hangar. It now follows the move to the works, back to the yard and into a later reopening. The camera tool checks both the minute and what actually got assembled for the two exteriors.

### Looking again

The ten most distracting things I saw, in order, were the open gate under a rental sign, light spilling from the empty shop, a view right through the big doors, pails and hose still in daily use, a little door ajar in the chained one, a wire V floating on a fence, little plugs of grass in unbroken concrete, strobing white paint where two frames met, broken window bars at a distance and rows of angular, armless listeners in the wide inspection view. The first four changed here. The closer gate, grass and crowd reviews follow separately. Even when the building is right the narrow window bars break up in the low tier at this distance.

[Five steps at the gate](look/closure/street.jpg) · [Five at the hooks](look/closure/hooks.jpg) · [Capture records and cameras](look/closure/wall.json)

Read the strips downwards. The third row is the later ground revision `90524844792976ec`. Across all three builds there are 22 stills and 110 consecutive frames, five at 1/30 s after each still. No missing or duplicate frames within a sequence. In a separate five-step sample the greatest share of pixel reversals above 10 luminance levels was 0.005%. Slight differences in the time of the first draw, foliage and lamp motion can change pixels between runs. The first build logged the town’s instructions. Later builds log the assembled pieces too.

| Visible draw at the gate | First | Corrected |
| --- | ---: | ---: |
| Boarded, desktop | 96,298 triangles in 31 calls | 95,903 in 32 |
| Boarded, phone layout | 46,659 in 32 | 49,680 in 31 |
| Working, desktop | 99,940 in 31 | 99,940 in 31 |
| Working, phone layout | 49,184 in 31 | 49,184 in 31 |

Chromium 151.0.7922.34 on Linux, Mesa software rendering, low tier at scale 1. Desktop 1280 × 720 at 1×, simulated portrait 390 × 844 at 2×. Elapsed time on a physical phone remains open. I reviewed all four gate and fire point pairs at full size, enlarged the hook and window areas and read the runs in sequence. To repeat, serve each build on its own port and run the current camera tool against each. A current check against the original build should flag the incorrect closure.

```sh
node --test --test-isolation=none --test-name-pattern='works that shut|concert on the sandbar' test/walls.test.ts
node tools/look.mjs before y-rail-later y-shut y-works y-gate --tier low --screen hall,phone --run 5 --jobs 1 --url http://127.0.0.1:4181/
node tools/look.mjs after y-rail-later y-shut y-works y-gate --tier low --screen hall,phone --run 5 --jobs 1 --url http://127.0.0.1:4182/
node tools/look.mjs --pair before after pairs
```

## A way in through the little door · 28 December

At the river the works looked closed. Standing on the apron, Dell could see the light through a door standing open inside a chained gate. Walking the same line exposed two different accounts of who could get in.

[The little door, desktop](look/closure/y-wicket.hall.jpg) · [portrait](look/closure/y-wicket.phone.jpg) · [The street, desktop](look/closure/y-padlock.hall.jpg) · [portrait](look/closure/y-padlock.phone.jpg)

The ten things that broke the illusion most, in order of the walk.

1. A stale opening could win over a recorded chain at the street.
2. A shoulder passed through the small white gate.
3. The lock dangled below a bent rod.
4. The rod ended in air on both sides. The terminal links now fit over two iron handles.
5. The plywood notice had no visible fixings and stood proud of the planks. Two through bolts pick up intact boards on either side of the missing one.
6. Grass grew in the middle of poured slabs. The roots now follow the joints and leave the threshold clear.
7. Daylight and the inside of the shop showed through the pedestrian entrance after boarding.
8. Walking clearance for the open door disagreed with its swing.
9. A bottom rail would have caught both ankles when the pedestrian door was open.
10. Two white surfaces fought for the same pixels under the hangar lock. The meeting edges now have one coat of paint.

The pedestrian passage can still open on a quiet day without boards. The shared chain has fifteen alternately turned links. One leg of the bow goes through the middle link. At the street the handles line up despite the sagging gate. Tests cast rays through the rendered door and walk across the same opening. They also sample the mounting points and lock, check the street with both ordinary and stale open positions and look for grass coming through intact slabs.

### Three looks at the same closure

Seed 8, year 15, `dell3/call`. The two earlier builds were `90524844792976ec` and `dfe95f8016bad058`. The last was `04d0b438c76d5626`. Each was served separately. Same Linux software renderer, Chromium 151.0.7922.34, low at scale 1, 1280 × 720 at 1× and emulated 390 × 844 at 2×. [Camera, lens, date, town, assembled pieces and draw counts for every cut](look/closure/doors.json). The other angles include an open yard as a control.

| Main view | Original | First repair | Second repair |
| --- | ---: | ---: | ---: |
| Hangar, desktop | 50,973 in 28 calls | 51,245 in 29 | 52,612 in 28 |
| Hangar, portrait | 40,666 in 30 | 40,694 in 31 | 42,059 in 30 |
| Street, desktop | 85,741 in 32 | 85,669 in 32 | 85,777 in 32 |
| Street, portrait | 71,959 in 31 | 72,528 in 30 | 72,752 in 30 |

The whole hangar mesh in a separate 13-year abandonment fixture went from 31,239 triangles to 29,877 after clearing the apron, then 31,543 with the repairs. A working hangar went from 19,365 to 19,987. Visibility and streaming can change the total submitted per view. These counts give no physical phone timing.

[Hangar run on desktop](look/closure/strip-y-wicket-hall-584-593-606.jpg) · [portrait](look/closure/strip-y-wicket-phone-584-593-606.jpg) · [Street run on desktop](look/closure/strip-y-padlock-hall-587-593-606.jpg) · [portrait](look/closure/strip-y-padlock-phone-587-593-606.jpg)

Each strip reads down the three versions and across five draws at 1/30 s. I checked the full images, enlarged hardware and paint, and reviewed the movement across the yard, rail and gate. All 22 stills and 110 successive draws were present. No file repeated within its sequence. The largest area of bright reversals in the separate flicker measurement was 0.099% in the first portrait repair at the street. In the last pass at that angle it was 0.016%. The chain can still sparkle on low and the fine bars still thin out from the far bank. The lock here records a condition. It has no key interaction.

Original PNGs include the [open gap](look/closure/wicket-old.png), [fitted door](look/closure/wicket-new.png), [rod](look/closure/lock-old.png) and [linked chain](look/closure/lock-new.png).

```sh
node --test --test-isolation=none --test-reporter=tap test/{ground,hangar,scenery,walls,wicket}.test.ts
node tools/look.mjs doors y-wicket y-padlock y-rail-later y-shut y-works --tier low --screen hall,phone --run 5 --jobs 1 --url http://127.0.0.1:4181/
node tools/look.mjs --pair before doors compare
```
