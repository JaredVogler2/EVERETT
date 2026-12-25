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

**Next action** · Build the walking crossing (00–03) while the town, works, art, figures and sound are built in parallel against the contracts.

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
