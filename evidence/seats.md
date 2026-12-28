# Gus, halfway through lunch

The question is who did the work. If the thread saying **Ask Hollis** lands on Kit’s wrist, the player has to learn the answer off a menu. I sat in Gus’s chair and watched four pieces of bread go up and down across that question.

[First phone takes and the correction](look/seats/pointers.jpg) · [six samples from each of three arrangements](look/seats/wrist.jpg) · [Jo’s coat](look/seats/strap.jpg) · [her tools, closer](look/seats/tools.jpg) · [unaltered frame before the last handle change](look/seats/after.png)

## What I saw, worst first

1. A name could point to the wrong person. On the first phone pass 10 of 32 nearby endpoints were closest to somebody else. The worst ray missed the intended shirt by 56 cm. The actors now supply the shirt position in the pose the player is looking at.
2. A correct point could disappear behind the wrong hand. Kit’s bite ran right through Hollis’s target. I moved the seats and settings together. Over 540 steps the smallest projected gaps at the tested phone view went from zero to 13.71 CSS pixels on Kit’s side. Jo’s side clears Dell by 17.51.
3. One attempt put the tips out in the plaster. The next traded the room for a scrolling list. Both were rejected. The old line of sight and four separate buttons survive. Mags is around the corner.
4. The bread on the far bench disappeared whenever the neighbours looked up. Their rolls now stay in their hands through the turn to speak.
5. Jo’s shoulder strap cut into the arm of her coat. She has set the bag down beside her. The same cached actor has to pick it up again for work, even across a different way into the room.
6. The three tool handles read as wood blocks. Compare the two rows of frames 15–17. A taper, round ends and the folded top catch the light differently.
7. Too many people on exactly the same errand. The other tables now have a game of dominoes and a half-finished bridge puzzle, with separate targets to look at. Nobody moves a domino yet.
8. The empty run of oilcloth between the dishes needed evidence of lunch. There is a partly cut loaf, a mug left at the end, sauce, a shaker and settings matched to the hands. The bowl and book still need room.
9. Seen close, the knuckles and cloth are too stiff. There’s more difference between the gestures than between the way the fabric takes weight.
10. The light is still broad. In Edward Hopper’s *Nighthawks* the dark beyond the window and the small bright objects along the counter keep faces distinct. Here the bright kitchen beyond the hatch competes with Hollis’s profile. The phone also gives a lot of space to the rafters. I kept Gus’s eye height to preserve that tested sightline over the fists.

## Repeating it

Serve separate static builds. On Linux x86-64 I used Playwright WPE WebKit 26.5 and Chromium 151.0.7922.34 with software graphics, medium, seed 1, 390 × 844 at 2× and 1440 × 900 at 1×. The query is `?from=gus2&until=gus2/names&seed=1&hand&silent&tier=medium`. Player camera at the question, yaw −1.5708, pitch −0.1788. Run the WebKit readback check first as described in [LOOK](../docs/LOOK.md).

```sh
node tools/meal.mjs .cache/lunch-w --screen phone,desk --webkit --tier medium --labels --url http://127.0.0.1:4181/
node tools/meal.mjs .cache/lunch-c --screen desk,phone --tier medium --labels --url http://127.0.0.1:4181/
node --test --test-isolation=none test/crowd.test.ts test/people-touch.test.ts test/walls.test.ts
```

Each take measures from the same part of Kit’s bite. Frames 0, 10, **15 through 18 consecutively**, 25 and 30 at 1/30 s, then his actual answer. The JSON includes the eyes, hands, bread, key, button rays, buffer and draw counts. The timing is a rehearsal. It says nothing about sustained device speed.

| Static build | Result |
| --- | --- |
| 01cfcb63648301e8 | First phone, 10 wrong |
| de97bc17771329a5 | Targets found, arms still cross the line |
| 41e72105a9ef5135 | Wrong surface, failed 8 checks |
| bc05d9826a8c4461 | List attempt, 32 wrong |
| 33c9c97e9ba1fb71 and c0c4d42f6f4f065f | Clearer names, then a fix for the foreground arm |
| 2a7afc0f78ddc4c8 | More space between seats, and the second table occupied |
| fdcd1a9a5ae4ef14 | The bag is down. WebKit both sizes and Chromium phone complete. Chromium desktop reached the starting gesture late at 19.333 s. No take counted there. |
| c5ef0c42576ab325 | Rounded tools. WebKit both sizes, 64 of 64 nearby tips on the right diner, worst miss 2.39 cm. Chromium repeated both sizes, 64 of 64, worst miss 2.41 cm. Kit answers in all four runs. All 36 frames present, no crossed leads, WebGL errors or lost contexts. |

The 56 tests above passed. On WebKit the final nine phone draws ranged from 202,943 to 454,017 triangles, 119 to 187 calls. Desktop ranged from 279,645 to 525,192 triangles and 133 to 213 calls. The passes due vary from frame to frame. Food and the tools on the bench add 899 triangles over an unlaid table in the mesh test. Real iPhone frame pacing, skin response and rim contact under prolonged play are still to be judged.
