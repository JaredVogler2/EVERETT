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
