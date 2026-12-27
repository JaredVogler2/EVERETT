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
**Bus** (moving, front +X) m: `bus.driver bus.door bus.step bus.seat0..9 bus.outside` a: `bus.wheel bus.mirror bus.wing bus.strip bus.clock bus.brake bus.radio bus.wiper bus.doorLever bus.ahead`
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

## From one life to the next

When the story goes on in somebody else, the camera goes to them. `play/performer.ts` picks how, in `change`:

| what comes next | how you get there |
|---|---|
| somebody else, within twelve minutes, and both of you out in the town | a flight |
| the same person, a few steps off, with everything as it was | they walk there |
| the same person, somewhere else | a blink |
| another day, or somewhere shut off from the town | the curtain, with a title if it needs one |

**A flight** (`play/passage.ts`) is worked out before it starts, a few milliseconds a frame, while the picture stays alive. That took .25 to 1.3 seconds here, on a slow machine. You leave somebody backwards, so you see who you were. You go out by whatever is open: a door, a window, a windscreen. You go past the next one's shoulder and wait a moment behind them, so you see who you are about to be. Then you are them. With a wall at their back, you come from the front. The clock runs from one minute to the other on the way, and the boats and the bus with it.

**What is in the way** is for `play/feeler.ts` to say. It knows every triangle of everything that stands in the place, and where each boat, the bus and the train are at each moment of the flight. Nothing solid is ever gone through. Clear glass may be, and leaves if there is no better way. Nobody's eyes are ever nearer than 32 cm, and to squeeze by somebody counts for more than anything else but a wall. While the camera goes along with a boat or the bus, its path is worked out and smoothed in their space. In the world's space a bus in a bend is never quite where it was on the average, and its window frames are close by.

At the table, a step along the thread is the same kind of flight, but nobody is left behind, so it is shorter and straighter.

A tap ends a flight at once. With reduced motion there is none, only a short fade. The same goes for the rare case that no way is found.

**People come and go on their own feet.** A script takes somebody out of a scene with `out` and brings somebody in with `put`. The performer asks whether you could see that. If you could, they walk off, or walk in from the nearest spot you cannot see (`goes`, `comes`, `wings`). If you could not, they are simply there. Whoever is on their way when the scene changes keeps walking. The person you were stays behind with a body of their own, and sets off once the camera is out of their head.

**Boats and the bus carry people.** Somebody belongs to a boat from the first step on her deck to the last (`board` in `play/actors.ts`). A seat may be built after the person who sits in it (`lost`). No boat leaves while somebody is still getting on (`aboard`).

To give a room a way out, its zone needs a real hole in a real wall, at least 25 cm wide and high. `test/passage.test.ts` flies every way the first evening can go, with heads turned three ways, and a sample of the steps along the thread. It also checks the feeler against the ray of three.js itself.

## Where people stand when they talk

A talk belongs within three meters, with light on the face. Somebody may call across a floor if it is meant as a call. The places are in `NOTES` in `play/layout.ts`, or in the piece itself for a boat or the bus. `test/staging.test.ts` and `test/afternoons-staging.test.ts` play people's lives without a picture. They complain about anybody who talks to you through a wall, or from more than six meters off. The three lines that are meant to carry farther are listed in `test/theatre.ts` (`CALLS`).

**Whoever speaks to you is looked at** if they are not already well inside the picture (`faced` in `performer.ts`). Well inside means less on a phone held upright, because its picture is narrow, and less toward the bottom, because that is where the words are. The turn stops as soon as they are inside. It never fights a finger or a mouse that is moving the view.

**At a question** you see what there is to decide (`face` in `app.ts`). If two weighty answers hang on two things, the view turns until both are in the picture (`gather` in `eye.ts`), as far as one picture can hold them. Otherwise nothing moves while at least one answer can be seen. If none can, it turns to somebody close by.

**Somebody is in the picture when their eyes are in it.** Their label hangs lower, and a view that held only the label used to cut off the head.

**A long walk is not walked in full.** On foot you do 1.8 meters a second, and across the works that is half a minute. Past fourteen meters you walk the first few steps, the picture dips to dark, and you walk the last few (`skip`). Everybody else gets as far in that time as they would have. A tap makes you hurry. Kit's dash for the pier is shown in full, because it is the point.

## The town and the works

`core/town/types.ts` and `core/works/types.ts`. Scenes speak to the town only through `TownApi`.

### The town as a place (`core/town/fabric.ts`)

What every building, boat, street and bench is like at any minute from the first morning to now, read off recorded events and off who was living and working where. Nothing is stored for it and asking changes nothing. No field is a guess: whatever has changed names the event that changed it, and `event: 0` means it was already so on the first morning.

```ts
town.fabric(t?)              // { t, places: PlaceView[], streets: StreetView[] }: 40 places, the 14 homes there is a picture of, 10 streets
town.place(id, t?)           // one of them: 'works', 'rail', 'gus' or 'home:45'
town.street(spot, t?, most?) // the other homes on one street, in the order they stand
```

One call costs 1 to 10 ms, the first one on a new day up to 70 (4 × Xeon 2.10 GHz, Node 22). Ask once when a scene opens and once an hour of game time after that, not every frame.

**The places.** `kind` is `works`, `shop`, `home`, `public`, `road`, `boat` or `play`.

| ids | what they are |
| --- | --- |
| `works` `bayFour` `office` `slip` `gate` | the big shed, the locked bay, the office over the floor, the slipway, the gate and its hut |
| `kitchen` `scrap` | the union kitchen, Tackett’s |
| `yardPier` `pier` `ferry` `launch` `bridge` | the two landings, the Soonest, the Otherwise, and the road bridge if there ever is one |
| `rail` `track` | the lantern rail along the landing, the freight crossing by the yard |
| `hall` `square` `shelter` `bait` `fish` | round the landing: the hall, the square, the bus shelter, the bait shop, the fish tables |
| `grocer` `repair` `club` `hats` `bread` `lane` `school` | Front Street: Mabel’s, Amara’s, the tram shed, Pyne’s old shop, the old baker’s, the shed in the lane, the school |
| `pump` `lamp` `green` | the pump house, the Lamp, the grass at the top of the Rise |
| `station` `clinic` | up the line |
| `front` `rise` `marsh` `depot` `yard` | the roads: Front Street, Cooper’s Rise, the marsh road, the depot road, the yard road |
| `playSquare` `playRise` `playMarsh` `playDepot` | four pieces of ground with nothing on them until somebody pays for it |
| `home:1` and up, with `drawn` = `nell` `wren` `corner` `gus` `vane` `dell` `rose` `hens` `mabel` `hallRooms` `oak` `breadRooms` `top` `pumpRooms` | the homes there is one picture of. `drawn` is what to look them up by |

**`use`**, `since` when, and the `event` that made it so (`since` 0 is longer than anybody has written down):

| value | what to draw |
| --- | --- |
| `used` | in business, or lived in. Doors, washing, goods out, lamps at the hours people are there |
| `empty` | nobody. Dark, shut, the last sign still up, things growing where feet used to go. A home: no curtains, no washing, no chairs out |
| `offered` | the same, with a card in the window: to let |
| `boarded` | boards over doors and windows, and a chain on the works’ gate. No light ever |
| `building` | footings, frame, a pile of lumber. New houses take four to eight months |
| `gone` | taken down. Bare ground with the marks of it (only the playgrounds) |
| `never` | there has not been one yet. Draw what is there now: rough grass, or open water for the bridge. `condition` and `worn` say nothing here |

**`windows`** is `boarded`, `lit` (somebody is in there and awake at minute `t`) or `dark`. `people` is how many live or work there, `inside` how many are in there and up now. `who` is who lives there, oldest first, or who keeps the shop.

**`owner.kind`**: `person` (`who` is which), `partners`, `linus`, `cooperative` (the hands), `astley`, `outside` (somebody up the line), `county`, `nobody`. For the works this is the difference between four pictures. `partners` and `linus`: cream walls, BELLWETHER AIR WORKS. `cooperative`: blue-green, the same words with COOPERATIVE after them. `astley`: gray-green, ASTLEY ESTATES. `outside`: white, NORTHWATER AIR. `nobody`: shut, and whatever the last owners painted is still there under the weather. Do not work the sign out from the owner. Draw `sign.text` in the paint that `paint.color` names.

**`condition`** is 9 for new and 0 for falling down. **`worn`** is the same thing in years, 0 to 55: how long an ordinary house with people in it goes without being seen to before it looks like this. It is the number to hand to a piece’s `worn`. **`seen`** is the plain fact, whole years since somebody last came with a hammer or a brush, and by which event. They are different on purpose: an empty house ages two and a half times as fast as one with people in it, and a boarded one twice as fast. On the first morning `seen` is as long ago as the place looks. Piers, the rail, boats and roads answer the same way.

| `condition` | `worn` | a building | a road | a pier or a rail |
| --- | --- | --- | --- | --- |
| 9 to 8 | 0 to 6 | new wood still yellow, sharp edges, clean gutters | black, with a hard edge | pale boards, bright bolts |
| 7 to 6 | 7 to 18 | sound, a little chalky | gray, a patch or two | gray boards, one or two replaced |
| 5 to 4 | 19 to 30 | paint going on the weather side, a slipped slate | cracked at the edges, puddles where they always are | splits, a leaning post, green at the tide line |
| 3 to 2 | 31 to 42 | bare wood showing, a sagging gutter, a mended pane | potholes, grass down the middle | a missing board with a plank over it, hooks gone |
| 1 to 0 | 43 to 55 | daylight through the roof, a door off a hinge, vines | more hole than road | not safe, and roped off |

**`paint`** is `null` where there has never been any (brick, tin, bare wood), or `color` and how many `years` it has been on. Colors: `white` `cream` `sky` (pale blue) `sage` (gray-green) `rose` (pink) `mustard` (yellow) `teal` (blue-green) `oxblood` (dark red) `river` (dark green). Under 4 years it is fresh, by 10 it is chalk, past 15 it is coming off.

**`sign`** is `null` or the exact words, in capitals, as somebody painted them. It outlives whoever it names.

**`added`** is what was not there at first, each with the `event`, `t`, `years` it has stood and `by` whom.

| `what` | where | also | what to draw |
| --- | --- | --- | --- |
| `porch` | homes | | a porch deep enough for a bed |
| `ramp` | homes | | a wooden ramp where the front steps were |
| `tree` | homes, playgrounds | `name`: a fig, a live oak, a crape myrtle, a pecan, a loquat, a camellia, a lemon, a red cedar | `years` is its size: knee high at 0, over a man’s head by 6, shade by 12, over the roof by 25 |
| `bench` | `square` `station` `green` | `name`: whose name is on it, `of`: which person | a bench with a small brass plate |
| `shelter` | `shelter` | | the new one, three sides and a roof, dark green |
| `lane` | `depot` `front` | | a second lane. Only ever where there is a bridge |
| `boards` | `works` | | a chain on the gate and boards over the low windows |
| `boats` | `works` | | the shed used for other people’s boats, under covers |
| `swings` | playgrounds | `n`: 2 or 3 | a frame with that many swings |
| `ribs` `boat` | playgrounds | | the ribs of a shrimp boat to climb on; a rowing boat set in the sand |

Only the works has `bays` (0 to 4 open) and `night` (a second shift, so lamps until 10:15). Only a shop somebody has opened has `trade`: bread, soup and coffee, bicycles, books, flowers, records, nets and rope, paint and paper, haircuts, lamps and radios, tables and chairs, shoes, hats. That is what goes in the window.

A **`StreetView`** is a whole row in numbers, for everything there is no one picture of: `homes`, of which `used`, `empty`, `boarded`, `building`; `people`; `lit` windows; average `condition` and `worn`; `worst`, the id of the one in the poorest state; `fresh`, painted within four years; `porches`, `ramps`, `trees`, and `tallest`, the years of the oldest tree anybody planted there. Dress that many of the houses in the row that way. `street()` gives them one by one when somebody walks up to them.

The client asks for this once per scene, on a copy of the world, in the worker. `play/walls.ts` turns it into options for the pieces (`Frame.walls`, by minute), and nothing else in the client reads the town. The first evening is always the way it was drawn.

### Why, and what came of it (`core/town/trace.ts`)

Everything recorded has its causes written beside it. These walk them, and cost 1 to 60 ms.

```ts
town.because(event | id, { to?, t?, most? }) // back: { spine, ends, choices, behind }
town.led(event | key, most?)                 // on: { events, years, people, everybody, places, everywhere }
town.history(id, { since?, until?, most? })  // one building, oldest first: { pages, left }
town.reel(id, { from?, to?, step?, most?, pages? }) // the same place a year at a time, latest first
town.chosen()                                // every decision written down: { key, option, event, t, who }
```

- `because('works')` starts from whatever left it as it is. To ask about something else, pass its event: `place.sign.event`, `place.owner.event`, `place.seen.event`, `added[i].event`. `spine` runs from there to where it began, each because of the next. `ends` says which kind of end that is: `decision`, `first morning` (it was already so), `nobody wrote down why`, or `too far back` (cut at `most`). `choices` are all the decisions anywhere behind it, nearest first, and `to` picks one of them by its key. That something led to something is not the same as that it would not have happened otherwise. For that, ask `core/far.ts`.
- A key is the scene and the question, `ruth/gate`. The game’s `decisions()` has the same key, with what the person knew when they chose.
- `reel` is for standing in front of a shut works and watching it run backward. Each frame has the place as it was, its hands, and the few things that happened to it since the frame before. No lamps are worked out for it: there `inside` is everybody who has any business there.
- `stood(who, t?)` says the same of a person: here, left, died or not yet, behind which door, at what work, with whom, and the event behind each. People have other numbers in other histories. `lot(who)` is theirs in all of them, and `whose(lot)` finds them by it.

### Two histories side by side (`core/apart.ts`)

A lot of what is different after ten years has no causes back to the evening, because it comes of something that did not happen: whoever would have had the house never came. An absence is written down as an event (`nobody`) only where somebody could have noticed it: a job nobody has come about, a home nobody has taken, a card that has been in the window a year. The rest is found by laying one history beside the other.

```ts
const two = parting(here, there) // two histories of one town
two.same; two.t                  // how many events they have word for word, and the minute they part
two.only(event, side?)           // whether it happened in only one of them. `side` is 'here' or 'there'
two.of(event, side?, most?)      // the way back from it: { steps, parted, both, compared, ends }
two.shares(until?)               // how much of what differs has a way back, and which kind
```

Each step is `{ side, event, about }`. Where `about.by` is `record`, the event is one of the written causes of the step before it. Everywhere else it is a comparison: the last thing before it that was different, in either town, for the same home, the same post, the same people or the same household. `parted` is where the record of its own town runs out: the last step written down as a cause that is in only one of the two, with the `side` it is on. `both` are the causes of that one, which the two towns share. Nobody in either town knows what comes after it, and whoever shows it has to say that two histories are being compared.

**Ten of them** are kept in `content/came.ts`, picked out of 168 pairs (`node tools/twice.ts --look 1-14`) because the difference can be seen from the road and the way back is written down from one end to the other, by way of people the story never cast. `test/came-seen.test.ts` lives all ten through both ways, so any change of the town’s rules that spoils one is heard of there.

```ts
for (const x of TWICE) { // { seed, c, key, other, year, place, what?, name?, told: 'here' | 'there' | 'both' }
  const until = START + x.year * YEAR, here = alone(rig().town(x.seed), x.c, until), there = alone(rig().town(x.seed), flip(x.c, x.key, x.other), until);
  // two generators. Go on with them a slice at a time ({ k: 'work', done, of } in days), and each returns its town.
  const e = madeSo(a.place(x.place)!, x);                       // the event to ask about: how the place is used, or the bench or the ramp
  a.because(e, { to: x.key }); a.reel(x.place, { from: START }); // the way back, and the place a year at a time, latest first
}
```

`because` takes the shortest way back, so each step is true and each led to the next, but the last event nearly always had other causes as well. They are its own `why`. A picture that shows one line should have room for them too.

### Which decision? (`core/far.ts`)

`because` says what somebody wrote down. This finds out by living it again. `turned(game, { place: 'works', t }, wish?, onto?)`, or `{ who, t }`, is a generator like `smallest`: go on with it for as long as there is time, and stop when you like. It tries every decision before that minute the other way, one at a time, those that stand behind the thing by the record first. It ends with `{ why, found, was, sides, tried, of }`. `none` is only said when it has been through all of them.

What a player sees of all this is a loose red thread: [docs/THREAD.md](THREAD.md).

### What the town does by itself

An evening becomes dated orders in `content/came.ts`, each with the decisions it was down to. An order says what somebody does, or means to do: `comes`, `wont`, `asks`, `remember`, `late`, `shows`. None of them is an outcome. Ivo means to come. Whether there is a bed for him is up to who else wanted one.

- **Luck** goes by who and where, never by how much has happened or by a row number: `s.lot(who)`, `s.door(home)`, `s.desk(post)`, and the date. So the same person has the same luck in two histories, and nobody a decision has nothing to do with is touched by it. Any new throw has to keep to that, or `test/town/alike.test.ts` fails.
- **Homes.** The rent of an empty one comes down after 150 days. Boards go up after two years with nobody in it, if it is in a poor way by then, and come down when hardly a room is to be had, which is written down as the last few that went.
- **Shops** (`shops.ts`). Three places on Front Street change hands. Somebody who lives here and has the savings and the trade opens, and lives on what a few dozen households have over at the end of the month.
- **Playgrounds** (`play.ts`). $6,200, from somebody with a little put by and a memory behind it. Children near enough go there on real afternoons, some of them remember it, and those are the ones who mend it when they are grown.
- **The works** (`works/`, `town/trouble.ts`, `town/hands.ts`). What went wrong is written down as it goes wrong, so a closing has late boats, short pay and lost orders behind it. Owned by its hands it keeps back some of the pay in a thin month, buys nothing big quickly, and now and then has an offer from outside to vote on. Up the line keeps to a plan and a head office. Astley has another use for the ground.
- **Causes.** `s.tell(…, { why })` takes up to nine, and each must have happened already. Give the last thing that passed between two people (`between`), what somebody lives on (`s.lives`), and the thing they turned down for this one. An event with no cause is where a chain runs out.

## Working together

Stay inside your write area. If you need a change elsewhere, say so in your report. Do not commit, push or touch git state. Never edit `study/`, `prompts/`, `directors-book/` or their tests. The machine has four cores and no GPU: run one browser or one long script at a time, prefix long ones with `nice`, keep captures to 960×600 or less unless a detail needs more. Scratch files go in the scratchpad, not the repo.
