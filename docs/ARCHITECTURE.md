# How EVERETT is put together

One rule shapes everything: **the whole game can be played without a screen.** `src/core` and `src/content` are plain, deterministic TypeScript. They turn a seed and a list of commands into a world, and a world into a `View` for the person you currently are. The 3D town and the text path both draw that same `View`.

```
src/core      rules. No three.js, DOM, Date, Math.random, network. No sin/cos/exp/log/pow (sqrt is fine). Integers for time, money, seats and labour.
src/content   people, places, scenes and words, written against core.
src/render    the model shop, light, water, figures, props. Knows core/places and core/cast. Never knows the story.
src/audio     everything you hear, synthesised.
src/save      local persistence. Treats a save as an opaque document.
src/play      the client. The only place where all of the above meet.
```

`.ts` files run directly in Node 22. Import with the `.ts` extension. Only erasable syntax (no enums, no parameter properties). `npx tsc --noEmit` must stay clean. No new dependencies.

## Time, people, money

`core/clock.ts` · whole minutes since midnight at the start of Year 0, 365-day years. The first evening is Friday 14 October, Year 0 (`START`).
`core/dice.ts` · keyed draws: `roll(n, seed, 'process', entity, occasion)`. Never keep a running generator in simulation state.
`core/cast.ts` · the principals, ids 1–38. Generated residents start at 64. Identities are never reused.
`core/places.ts` · every coordinate, walking distance and spot id. +X east (town), +Z south, river at y = 0. The renderer builds on these numbers.
Money is integer cents. Labour is integer minutes.

## Set pieces (`src/render/pieces/*`)

A piece is `(opt?) => Mesh`, built with `Kit` (`src/render/kit.ts`, read it first). `ferry.ts` and `pier.ts` are finished examples of the expected density and tone. Fixed parts of the town are authored in **world coordinates**. Things that move (boats, bus, train, doors, gates) are built round their own origin, front toward +X.

- `k.paint(P.x)` from `pieces/palette.ts`. Add shared colours there only if nothing fits. Vermilion belongs to the bell-cord handle, the heron, and nothing else.
- `k.ground(level, height, floor)` bakes shade near the floor. `k.openSky(v)` says how much sky reaches indoor surfaces (.15 to .4). Get both right and an interior looks lit; ignore them and it looks like plastic.
- `k.light(x,y,z,{r,p,c})` for every lamp. The game lights the nearest eight. `k.anchor(name,…)` for things a hand touches or an eye goes to. `k.mark(name,x,y,z,face,pose,h)` for places people stand or sit. A figure with `face` 0 looks along local +Z.
- `k.floor(...)` for everything walkable (slopes and stairs as sloped floors, at most 0.32 m step between neighbours), `k.solid(...)` for what blocks a walker, `k.zone(...)` for each room.
- Winding is counter-clockwise from outside. Check new shapes from both sides. Faces that never show should not exist.
- Triangles count. Budgets are per area and include interiors. Split into chunks under 40k triangles so they can be culled. Every area also exports a `…Far` version (6k triangles or fewer) with the same silhouette and colours, for the opposite bank.
- State comes in through `opt` (`{ bays: 3, sign: 'closed' }`), never from the story directly.
- No text that explains. Lettering only where a real town would have painted it. No real brands.
- Detail goes where a person's eye is: 1.0 to 1.7 m above a walkable floor and within 3 m. Repair patches, worn edges, one odd object per surface that suggests an owner. Nothing repeated in a visible row without variation.

Look at your work: `node tools/shot.mjs out.png "piece=a~b@x,y,z,deg&t=1088&from=x,y,z&to=x,y,z&fov=50&quiet"` (`t` is minute of day, 1088 is 6:08 pm; `weather=fair|haze|rain|storm|fog`; `reach=14` for tight interior shadows). `--list file.json` for several. Judge at eye height first.

### Names the scenes rely on

`m:` is a mark, `a:` an anchor. Use exactly these. Add more freely with the same prefix.

**Landing** m: `landing.step landing.rail0..5 landing.kerb square.c0..9 shelter.sit0..2 shelter.stand fish.0 fish.1 bait.counter bait.door stair.top hall.steps` a: `lantern0..15 square.clock shelter.map`
**Bus** (moving, front +X) m: `bus.driver bus.door bus.step bus.seat0..9 bus.outside` a: `bus.wheel bus.mirror bus.strip bus.clock bus.brake bus.radio bus.wiper bus.doorLever`
**Wren's room** m: `wren.bed(lie) wren.bedside(sit) wren.window wren.door wren.outside wren.tam wren.odie wren.table0..3(sit)` a: `wren.shelf wren.wall wren.drawer wren.lamp wren.view wren.page`
**Hall** m: `hall.c0..27(sit) hall.stage0..5 hall.piano(sit) hall.door hall.back hall.side hall.tape(kneel) hall.lectern` a: `hall.keys hall.pin hall.glass hall.split hall.clock hall.notice hall.bin hall.curtain hall.cupboard`
**Fair** (temporary, on the square) m: `fair.crank fair.chair(sit) fair.judge0..2(sit) fair.child0..5 fair.crowd0..11` a: `fair.stand fair.clock fair.table fair.emptyChair`
**Works** m: `bay1.work0..2 bay2.work0..2 bay3.work0..2 bay4.work0..2 floor.board floor.prep floor.machine floor.stores floor.bench0..3 floor.door floor.time office.desk0(sit) office.desk1(sit) office.window office.copier office.coats(lie) catwalk.mid catwalk.end stairs.foot` a: `bay4.lock bay4.nail bay4.craft bay3.craft bay2.craft floor.pegs floor.clock floor.rack floor.machineWork office.phone office.ledger office.copier office.photo office.till`
**Yard** m: `yard.outside yard.inside yard.hut(sit) yard.scrap yard.hob yard.c0..7 kitchen.seat0..11(sit) kitchen.counter kitchen.cook` a: `yard.latch scrap.spinner scrap.bin kitchen.fan kitchen.urn kitchen.hatch`
**Launch** (moving, front +X) m: `launch.helm launch.seat0..3(sit)` a: `launch.lamp launch.tiller launch.line`
**Street and Rise** m: `front.c0..15 repair.door repair.bench(sit) repair.stool(sit) club.rack club.lift club.bench(sit) grocer.counter grocer.till school.gate gus.porch(sit) gus.rail gus.table0(sit) gus.table1(sit) gus.bed(lie) gus.stove dell.steps(sit) dell.drum(sit) dell.table(sit) pump.a pump.b lamp.top lamp.foot lamp.band0..3 rise.c0..5` a: `repair.screen repair.screen2 club.bar club.freezer gus.phone gus.hook gus.fork gus.photo gus.window dell.sticks dell.window pump.handle pump.gauge lamp.lens lamp.name`

Marks for passers-by (`square.c*`, `front.c*`, `yard.c*`, `rise.c*`) should be places a real person would stop: a doorway, a wall to lean on, the sunny end of a bench.

## Figures, hands, props

`render/people/types.ts` is the contract. Figures are generated from `Look` and an age. Props (`render/props`) are small `() => Mesh` pieces with their grip point at the origin, +Y up, long axis along +X unless noted; articulated ones return named parts.

## Sound and saves

`audio/types.ts`, `save/types.ts`.

## The town and the works

`core/town/types.ts` and `core/works/types.ts`. Scenes speak to the town only through `TownApi`.

## Working together

Stay inside your write area. If you need a change elsewhere, say so in your report. Do not commit, push or touch git state. Never edit `study/`, `prompts/`, `directors-book/` or their tests. The machine has four cores and no GPU: run one browser or one long script at a time, prefix long ones with `nice`, keep captures to 960×600 or less unless a detail needs more. Scratch files go in the scratchpad, not the repo.
