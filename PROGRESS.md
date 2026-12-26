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
2. *The town is decoration.* Falsified if two histories that differ by one early act never lead an uncast resident to do something different within ten years, across at least 20 seeds, or if outcomes collapse into one shape regardless of play. Tested in 04, 07 and 18. For the first evening it held on 25 December over seeds 1 to 20 for each of its three decisions, with three gaps: in seeds 6 and 9 (the bell) and 16 (the token) one setting of the other two answers reaches nobody outside the cast (`test/came.test.ts`, [how it is counted](docs/ARCHITECTURE.md)).
3. *It will not run where people are.* A river that mirrors a town is expensive. Falsified if draw calls or triangles in the busiest view exceed the budgets in [docs/LOOK.md](docs/LOOK.md) (raised with the visual program from 220 calls and 450k triangles to 350 and 1.2 M on a desktop, 250 and 600k on a phone), if the core takes over 5 s for 30 years, or if real devices miss 22 ms p95. The first two can be tested here. The last cannot, because this machine has no GPU, and will be reported as unverified rather than estimated. Tested in 04 and 19.

**Next action** · See the two sections below. The 22 phases are playable in part and none is proved yet. The visual program runs alongside them from now on.

## Where the phases stand

Built and tested, with the proof still to be written up: the first evening from three bodies and a child's bed (00, 01, 03), both banks (02), the town (04), beliefs and the ride (05, 06), the works and its economy (07), Gus, Dell, Pim and anybody (08, 09, 10), the space between lives and its habits (11), meeting yourself (12), the table where "what would it have taken" is worked out by replay (13), twelve afternoons in other people's lives (14), saves and settings (15). Still to do: hostile runs over 100 towns on the final rules (18), measurements (19), the showcase package (20), the audit (21).

**The afternoons and the table, state of 26 December.** All twelve afternoons have been played from first to last line, by touch at 390×844 and by mouse at 1000×625. 4,555 routes through them come to 163 different outcomes; two routes count as the same when they leave the same flags behind. Which three plans protect different people, where being quick hurts everybody and where getting ready first helps everybody is in [docs/AFTERNOONS.md](docs/AFTERNOONS.md). At the table, eight people have put in their own questions ([docs/TABLE.md](docs/TABLE.md)), and an answer can be kept. Weakest, by their maker's own account: the bus afternoon is mostly two seated talks, the hangar afternoon still puts its plan on a card, and one afternoon has 1,120 routes for four outcomes. Not checked: any of its sound, a real phone, and anybody but its maker playing.

## The visual program

The owner asked on 25 December for the whole game to be raised to a console-quality look on real browsers and phones: [the directive](directors-book/visual-excellence.md). The decisions and the inspection routine are in [docs/LOOK.md](docs/LOOK.md). The state is kept here.

| Piece | State | Proof |
| --- | --- | --- |
| Directive saved word for word, standing rules in AGENTS.md | done | this file |
| Repeatable pictures: 45 places, any screen, even steps, flicker map, side by side | done | `tools/look.mjs`, `tools/views.mjs` |
| "Before" pictures on desktop, phone and phone on its side | done | to be put in `evidence/look/` with the first comparison |
| Light that bounces, surfaces from scans, a sky worked out from air, clouds, waves, river mirror, film | in | [how it works](docs/RENDERER.md), `test/light.test.ts`, `test/surfaces.test.ts`, `test/govern.test.ts` |
| Rain that falls on roofs and drips from eaves, wet ground that mirrors the street, clear glass | first version in; glass only in the wheelhouse | [rain](docs/RENDERER.md), `tools/shot.mjs` with `weather=rain` |
| People: bodies, faces, skin, hair and clothes worked out from public-domain body data, at three distances | two rounds in; the second brought the player's own hands, mouths that follow the line, feelings, and hands that close on what they hold | [how they are made](docs/PEOPLE.md), `test/people.test.ts`, `test/people-cloth.test.ts`, `test/people-acting.test.ts`, `test/people-touch.test.ts` |
| The first evening's real consequences, and what they do to buildings | in | [why, and what came of it](docs/ARCHITECTURE.md), `test/came.test.ts`, `test/walls.test.ts`, `test/town/` |
| Pulling the thread: a place undone year by year, back to one evening, then lived again the other way | in | [how it works](docs/THREAD.md), `test/loom.test.ts`, `test/unravel.test.ts` |
| Land: flat marsh, creeks, tree line, live oaks, palmettos, pines, gardens, seasons, river bed | in | `src/render/land/`, `src/render/pieces/grow.ts`, `src/render/woods.ts` |
| Wheelhouse rebuilt at arm's length | in | `src/render/pieces/wheelhouse.ts` |
| Docks, boats at work, birds; the bus and the other rooms at arm's length | open | |
| Transitions between lives, cause and chance made visible | open | |
| Refinement pass 1, 2, 3, each with reviewers, pictures, tests, results | open | |
| Seventeen scores with evidence | open | |

**What the "before" pictures show.** The staging is good and stays. What gives it away: flat light with no shade where things meet, razor-sharp edges, bare surfaces, leaves cut from paper, plastic color, thick-necked people with drawn-on faces, plain ground, a sky without depth, water without a bottom, and towns that look the same in every history.

**Still wrong with the light, seen in pictures.** Warm pools painted into floors by hand still sit under the real light. The tide line on piles is too sharp. Turning vehicles keep the light they were baked with until they stop. Speed on a real phone is not known. A phone now starts at the medium level instead of loading the desktop's pictures first. At that level the ferry and pier views cost it 430,000 to 540,000 triangles in about 100 to 120 draw calls. The bus and the square cost 650,000 to 710,000, which is over the limit of 600,000. Those are counts from an emulated phone, not speeds.

**What is wrong with the people, from their maker's own list.** Hair doesn't move and long hair falls in stiff sheets. Cloth doesn't move either, so a long coat hangs like a board when somebody sits. Bent knuckles are pointed from less than a meter. Only a handful of scenes ask for a feeling yet. In a warm room, faces turned from the window are a little too orange. Bags are hard boxes and glasses have no lenses.

**What is wrong with the thread scene.** Up to 1.9 million triangles while two years stand in one place, against 1.2 million allowed. The bus, where the most important decision is staged, is crude at arm's length. Workshop Row and Marsh Row are bare boxes, so nothing leads there. On a phone 320 pixels wide a label covers the bell cord it points at.

**Next action** · Paused on 26 December at the owner's request. Nothing in the tree is half built. Next is the bus at arm's length, which is planned and not begun:

1. Two flat sheets for the windscreen instead of four panes behind thick posts. Window frames with turned corners, glass in all of them.
2. A new file for the inside: a boarded and battened ceiling, fluted seats on steel tube, a dash with switches that say what they do, a slatted aisle, real luggage. It is only drawn within about twelve meters.
3. A real mirror over the windscreen, drawn only when the eye is close to it, so that whoever comes running is in it.
4. Then count triangles at the medium level, where the bus and the square are over the limit.

After that: labels that keep off what they point at, the lanterns on the rail, people at work on the water, and the rest of the windows.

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
