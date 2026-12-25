# Production ledger

Branch `claude/magical-ptolemy-q0w3l1`. The study in `study/` is untouched and still passes its tests. This file is the plan, the state and the next action. Evidence lives in `evidence/`.

## The plan on one screen

**The game.** You start with a bell cord in your hand and two people running. One evening is seen from three bodies, then from a child's bed. Eighteen years later the child has two aircraft, four hands and a folding chair nobody is sitting in. From there you may go back and live the town forward: Gus who owns half the works, Dell who sweeps out what she threw away, Pim who has to decide what the empty bay is for, and then anybody.

**The shape.** `src/core` and `src/content` are a deterministic game with no screen. They turn a seed and a command log into a `View` for whoever you are. The 3D town and the text path draw the same `View`. Contracts are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

**The one motif.** The player rings a bell in the first minute. Their own rhythm is recorded, heard across the water, passed from person to person, and knocked on a wall a generation later. Nobody says so.

| Stage | What becomes playable | Briefs |
| --- | --- | --- |
| 1 | The crossing, uncut, from rail to street, three bodies, a knock, Wren's hangar with the exact search | 00–03 |
| 2 | 2,048 residents with somewhere to be, private beliefs, a ride that costs somebody, a works that can fail | 04–07 |
| 3 | Gus, Dell, Pim, then anyone. Undertow, habits, meeting yourself, two histories side by side | 08–14 |
| 4 | Saves, acting, access, hostile tests, measured performance, showcase package, audit | 15–21 |

**Three ways this could be wrong**

1. *It is a picture with buttons under it.* The study already reads that way. Falsified if a cold player's first consequential act is not on an object in the world within 15 seconds of control, or if the first 90 seconds stop making sense with captions and sound off. Tested first in 00 and 03, again in 21 by a reviewer who has not seen the code.
2. *The town is decoration.* Falsified if two histories that differ by one early act never lead an uncast resident to do something different within ten years, across at least 20 seeds, or if outcomes collapse into one shape regardless of play. Tested in 04, 07 and 18.
3. *It will not run where people are.* A river that mirrors a town is expensive. Falsified if draw calls exceed 220 or triangles 450k in the busiest view, if the core takes over 5 s for 30 years, or if real devices miss 22 ms p95. The first two can be tested here. The last cannot, because this machine has no GPU, and will be reported as unverified rather than estimated. Tested in 04 and 19.

**Next action** · See the two sections below. The 22 phases are playable in part and none is proved yet. The visual program runs alongside them from now on.

## Where the phases stand

Built and tested, with the proof still to be written up: the first evening from three bodies and a child's bed (00, 01, 03), both banks (02), the town (04), beliefs and the ride (05, 06), the works and its economy (07), Gus, Dell, Pim and anybody (08, 09, 10), the space between lives and its habits (11), meeting yourself (12), the table where "what would it have taken" is worked out by replay (13), saves and settings (15). Being written now: twelve afternoons in other people's lives (14). Still to do: hostile runs over 100 towns on the final rules (18), measurements (19), the showcase package (20), the audit (21).

## The visual program

The owner asked on 25 December for the whole game to be raised to a console-quality look on real browsers and phones: [the directive](directors-book/visual-excellence.md). The decisions and the inspection routine are in [docs/LOOK.md](docs/LOOK.md). The state is kept here.

| Piece | State | Proof |
| --- | --- | --- |
| Directive saved word for word, standing rules in AGENTS.md | done | this file |
| Repeatable pictures: 45 places, any screen, even steps, flicker map, side by side | done | `tools/look.mjs`, `tools/views.mjs` |
| "Before" pictures on desktop, phone and phone on its side | done | to be put in `evidence/look/` with the first comparison |
| Light that bounces, surfaces from scans, a sky worked out from air, clouds, waves, river mirror, film | first version in | [how it works](docs/RENDERER.md), `test/light.test.ts`, `test/surfaces.test.ts`, `test/govern.test.ts` |
| People | started | |
| The first evening's real consequences, and what they do to buildings | started | |
| Marsh, trees, streets, works, homes, and forty years of wear | started: leaves and grasses drawn | |
| Transitions between lives, cause and chance made visible | open | |
| Refinement pass 1, 2, 3, each with reviewers, pictures, tests, results | open | |
| Seventeen scores with evidence | open | |

**What the "before" pictures show.** The staging is good and stays. What gives it away: flat light with no shade where things meet, razor-sharp edges, bare surfaces, leaves cut from paper, plastic color, thick-necked people with drawn-on faces, plain ground, a sky without depth, water without a bottom, and towns that look the same in every history.

**Still wrong with the light, seen in pictures.** Warm pools painted into floors by hand still sit under the real light. The tide line on piles is too sharp. White paint in the wheelhouse reads tan at sunset. No rain falls. Turning vehicles keep the light they were baked with until they stop. Speed on a real phone is not known.

**Next action** · The landscape: live oaks, palmettos and pines made of real leaves, marsh with creeks in it, a flat horizon. The hills behind the works and the flat-topped trees are wrong for this coast.

## Commands

```
npm ci
npm run dev          # http://127.0.0.1:4180/
npm run build        # dist/game, static, relative paths
npm run preview      # http://127.0.0.1:4181/
npm test             # everything, including the study
npm run typecheck
node tools/shot.mjs out.png "piece=yardPier&t=1088&from=8,4,12&to=0,1,0"
```
