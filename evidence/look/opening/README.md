# The window, the pier and the launch

Baseline on 27 December, build `faf6b418abb5a03a` from `b1b7978`. Chromium 151.0.7922.34 with Mesa EGL in software, medium tier on both screens, seed 1, `nell/look`. Desktop 1440 × 900 at 1×. Touch emulation 390 × 844 at 2×. Use the original aspect ratios. The shots here are JPEG copies at the capture dimensions. The comparison harness produces uncompressed pixel data in PNG files and a JSON record.

| Baseline | First picture | Five steps at 1/30 second | Reversing pixels |
|---|---|---|---|
| Desktop | [full](before-first-look.desk.jpg) | [0](before-first-look.desk.run000.jpg) [1](before-first-look.desk.run001.jpg) [2](before-first-look.desk.run002.jpg) [3](before-first-look.desk.run003.jpg) [4](before-first-look.desk.run004.jpg) | [0.323%](before-first-look.desk.flicker.jpg) |
| Portrait | [full](before-first-look.phone.jpg) | [0](before-first-look.phone.run000.jpg) [1](before-first-look.phone.run001.jpg) [2](before-first-look.phone.run002.jpg) [3](before-first-look.phone.run003.jpg) [4](before-first-look.phone.run004.jpg) | [0.239%](before-first-look.phone.flicker.jpg) |

```sh
node tools/look.mjs before first-look yard-pier --screen desk,phone --tier medium --jobs 1 --run 5 --url http://127.0.0.1:4141/
node tools/look.mjs after first-look yard-pier --screen desk,phone --tier medium --jobs 1 --run 5 --url http://127.0.0.1:4145/
node tools/look.mjs --pair before after pairs
```

The original desktop cost was 488,000 triangles in 164 draws on average, 238,000 triangles for the eye alone. Portrait used 421,000 triangles in 151 draws, 188,000 for the eye. The flicker map records a reversal between successive samples in a second short run. Moving highlights can do this too. Nothing here measures sustained speed on a phone.

## Where the illusion breaks

The low light on the boards and the red of the grip do the work. The child's drawing is small enough to be found on the second look. Keep those.

| Priority | What I saw | What to check on the return |
|---|---|---|
| 1 | The [portrait pier label](before-first-look.phone.jpg) lies across Dell's right hand, the cause of the tapping. Three more actions merge into a dark mass at the left. | Shorten directions while a tap only turns your head. Restore the full words and minutes in view. |
| 2 | In portrait the sock pointer stops above the sock. Wide, it points to the empty shelf beside the mug. | Use the cuff as the end of the pointer. Keep the full length of the sock clear for the words. |
| 3 | The ledger and its neighbors conceal one hand. The fingers on the other hand are suspended in front of the window. | Move the books, pose both hands against the wood and sample the fingertips as the wrists move. See [detail](before-detail.png). |
| 4 | The red grip, the strongest cue on desktop, disappears entirely from the tall frame. | Compare a slight left turn with the original framing. Keep the face and the hands. |
| 5 | Following Jo to the launch brings her through Kit's space. The eye check caught this between stills. | Move his waiting spot. Walk the approach to both boats and repeat the camera run with and without stopping at the questions. |
| 6 | The [cuff](before-cuff.jpg) has oddly dark metal. In the detailed mesh all 152 cap triangles face inward. | Reverse that winding and check both sleeves and levels of detail. |
| 7 | The [launch](before-launch.jpg) has a hard paper pyramid for an umbrella. The middle feels unsupported. | Bow the ribs, raise the seams and give it a binding, a finial and a repair. |
| 8 | Two vertical hairlines of daylight pick out the corner to the right of the tide sheet. | Inspect the joints from inside the wheelhouse and look up at the head trim. |
| 9 | The passengers past Dell sit looking in the same direction for too long at the first question. | Keep some of them watching the gate. Let a nearby sound draw an individual glance. |
| 10 | In the wider view, Bram's eyes read as one dark shape below the peak. The brightest object is Kit's hand. | Bring out the eyes without changing the light on the water or lifting every shadow in town. |

## Repairs that can be checked separately

[The two canopies](canopy.jpg) are enlarged from the running game in Linux WebKit, scene `kit/token`, 1120 × 630 high tier, early sailing and a gift. The original is on the left. The new frame came from build `0a4dbc572c39b855`. These are geometry references from slightly different points on the moving deck. The compositor in this test browser could present a draw late relative to the text. Use the readback check in [the test guide](../../../AGENTS.md) for any judgment that needs the exact draw and the current caption.

The loaded launch went from 4,085 triangles to 5,841. Empty, from 3,643 to 5,399. The added mesh storage was 82,144 bytes. The boarding lane remains open. The material folds down to the same attachment, so the passenger locations and capacity stay the same. The launch canopy test, four departure tests, four winding tests and the walking route passed separately.

```sh
node --test test/launch-canopy.test.ts test/launch-stop.test.ts test/buttons.test.ts test/people-touch.test.ts
node --test --test-name-pattern='a missed ferry' test/ground.test.ts
node tools/webkit-frame-check.mjs --webkit
```
