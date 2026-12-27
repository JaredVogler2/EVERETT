# How the picture is made

What it should look like is in [LOOK.md](LOOK.md). This page is for whoever has to change it. Everything here runs in the browser, on WebGL2, from files in this repository. Nothing is fetched from anywhere else and nothing was rendered ahead of time on a bigger machine.

## One frame

`Stage.render()` in `src/render/stage.ts`, in this order:

1. **Matter** (`matter.ts`, `sheets.ts`). Color, relief and roughness for 38 scanned surfaces and twelve drawn leaves sit in two texture arrays. The renderer clears each layer to its own neutral value before play. At most six source images may be decoding or waiting for upload together. It rebuilds the mip chain after eight layers, eight calls with a dirty chain or the final upload, whichever comes first. On the low tier [a full WebGL readback](../evidence/19.md) matched all 100 original layers. This bounds the decoded backlog even when a background tab misses frames.
2. **Sky** (`air.ts`, `look.ts`, `sky.ts`, `cloud.ts`). The clear sky for this height of the sun is worked out on the processor, a few rows at a time, by following light through gas, dust and ozone. Clouds are marched into a panorama, one sixty-fourth of it at a time, and two finished panoramas are blended. The sky lights the town, so there is no separate number for "ambient".
3. **Bounced light** (`bounce/`). See below.
4. **Sun shadows** (`stage.ts`). Two or three rings of shadow round the camera. The far ones are redrawn less often (`suns` in `TIERS`), at once if you have gone too far from their middle, and never two in one frame. On a boat or the bus the near one is redrawn whenever you have moved three centimeters. A post whose shadow lags behind it flickers.
5. **Waves** (`waves.ts`, `water.ts`). One moving patch of waves, sampled at three sizes. The river shows what is really above it through a second camera, clipped at the water.
6. **Surroundings** (`around.ts`). A small picture of the room or street from where you stand, in all six directions, one direction a frame. Polished things show it, corrected for the size of the room.
7. **Looking glasses** (`mirror.ts`). At most one a frame. See below.
8. **The town** (`paint.ts`, `glsl.ts`, `surfaces.ts`). One shader for everything that is not skin, hair, sky or water. The color comes from the piece. The scan gives grain, relief and roughness. Age, damp and rain change all three.
9. **Clear glass and rain** (`clear.ts`, `rain.ts`), laid over what is behind them.
10. **Lens** (`post.ts`). Shade in corners (on indirect light only), glow, an eye that adjusts to the light, a film curve and a little sharpening. Large dark places are opened up by about half a stop to a stop, going by a very soft picture of the brightness round about, so nothing gets an outline.

## Light that has already touched something

Real rooms are lit by light that has bounced. Most games bake that on a big machine and ship the result. The rooms here change: walls are painted, bays are shut, a boat turns round, the sun goes down. So the player's own machine bakes it, in a worker, whenever something changes.

- `patches.ts` boils a piece down to flat patches with a color, in the same worker that built it.
- `grid.ts` lays the patches round a room into a grid of lumps, 16 to 34 cm wide. It works out exactly how much of each lump is covered, so nothing shines through a wall.
- `field.ts` sends 128 rays from every place in a lattice, remembers what each one met, and adds up sky, sun, lamps and two bounces. When only the light changes, the rays are not sent again.
- `mill.ts` keeps rooms and streets and decides what to do next. A room is done before a street.
- `bounce.ts` puts the results in one 3D texture: eight rooms, and the streets of the side of the river you are on. Each place knows how much light arrives and which way it mostly comes from.

`test/light.test.ts` holds it to physics: a shut box stays dark on the brightest day, and a lamp in a gray room gives what the sum by hand says it should, within a third.

Times on this container (4 processor cores, three other jobs running, no graphics chip): a small room 0.5 s the first time and under 0.1 s when only the light changes; the hangar 2 s and 0.25 s; a whole side of the river 4 to 7 s in the background. The curtain between scenes waits for the room you are going into, at most 6 s the first time and 1.8 s after that.

**Somebody puts a lamp out.** `SWITCHED` in `play/layout.ts` names the lamps that can be put out and the box that everything lit by each of them is in. The bulb goes at once. The walls it lit are baked again without it, and `bounce.ts` goes over from the old light to the new in four tenths of a second, so a room gets dark the way a room does. A lamp that somebody only blinks with counts for the walls the way it was left. In a dark room the eye opens up by nine times at most. Once somebody has put a lamp out there, it is 2.6 (`post.hush`): lights out is meant to be dark.

**Rooms by day.** A kitchen with two small windows really gets half a hundredth of the light outside. Eyes get used to that in a minute. A picture does not. So three things happen in a closed room. All three fade out with the daylight (`daylit` in `look.ts`), so a lamp after dark is left alone.

- *The day gets help.* `Field.day()` works out once how much of a plain white sky reaches a room on the average. `helped()` in `mill.ts` turns that into a factor for the sky, the ground and the sun in there. Two hundredths or more is enough: the hangar, the office, the bus and the wheelhouse are left as they are. Gus's kitchen gets .44 of a hundredth, and its day is made three times as strong. That is about the most there is.
- *The eye goes by the room, not by the window.* What is brighter than the average by half a stop counts for less, and by two stops for hardly anything (`mats.eye` in `post.ts`). The eye may open up twenty-two times.
- *White is what a page would look like where you are looking.* `Bounce.seen()` sends fifteen rays through the picture and asks what color the light is along each of them. No single place counts for much more than another, or one patch of sun by the window would make a lamplit room blue. By day most of that color is taken out of the picture (.82 in a room with small windows, .55 in a glass house). By night it is .40, so lamplight stays warm.

**Thin walls.** The light in a room is known at 24 by 24 places on each of twelve levels. In the hall they are 70 centimeters apart, so near a thin wall the light on one side used to take some of the dark from the other. A wall in front of a cupboard lost a fifth to a third of its light, and beside the stage there was a black stripe. Three things in `field.ts` and `grid.ts` keep the two sides apart now. A place that shares its lump of the model with a wall looks round from the side it is really on (`Grid.clear`). Nobody is smoothed with somebody behind a wall. And where the places are far apart, those just behind a wall take after the side that you come to first from the middle of the room (`partitions`). It takes 15 to 30 percent longer to work a room out. That happens in a worker.

**Windows and patches of sun.** 128 rays go out from every place in a room, the same 128 everywhere. A small window or a patch of sun the size of a newspaper falls between them for one place and is met by two from the next. So the walls of a small room had blotches, and a fifth of its light was missing. Now a place also goes and looks for both on purpose. Whoever saw the sky through some part of the walls tells the others, and fourteen more rays go there (`panes`). Sixteen go to whatever the sun or a lamp shines on, the brightest most often (`beams`). Whatever could be found both ways counts for less each time, so the sum still comes out right. In rooms where the places are closer than 45 centimeters, neighbors are evened out two or three times instead of once. Against the same room with eight times the rays, Gus's kitchen was .85 stops off and is now .24. A round of light takes about twice as long as before, a fifth of a second on one thread of the machine it was made on. That happens in a worker.

**The sun in the corners of a room.** Shadow maps here hold the far sides of walls. So the last one or two centimeters in front of a wall count as sunlit, and in a corner that made a bright line. In closed rooms the question is asked a little farther in, away from the sun (`tuck` in `glsl.ts`). A second fault made a row of dots. A ledge thinner than a pixel asked about a spot four centimeters inside the wall behind it. `vHere` in `paint.ts` is the same place as `vAt`, but never past the edge of what is drawn.

**Backdrops.** The hall has painted walls that are only there for a look in through the windows. They stand a step inside the real ones. The light took them for walls and the whole hall was dark by day. An entry in `LAYOUT` marked `sham` is not told to the light. `test/rooms.test.ts` looks for faces of one piece standing in the room of another.

**Light for faces.** A sky behind somebody makes a black shape of them, and most talks here happen in front of a window or the river. On a film set somebody would hold up a white board. `people/meter.ts` does that. Before the town is drawn, a strip of 24 by 2 pixels is drawn, one column for each of the nearest people. Its shader works out how much light falls on their forehead and both cheeks, with the same functions that light the town, and how much goes past them. If a face gets less than it takes to read it at this moment's exposure, the shader for people (`people/shade.ts`, `people/card.ts`) adds light from the side where most goes past. It never adds more than nine tenths of what is already on the face and half of what goes by. So nobody in the dark shines. It fades out from nine meters on, and for anybody who has turned away.

`tools/lives.mjs` measures it. At every line somebody says to you, it reads the finished picture round their face, takes the color of their skin out, and says how bright a gray card at their cheek would be.

## Windows

A pane with a room behind it draws that room in the shader (`parlor` in `paint.ts`): walls, floor, a door, a picture, a table and a lamp, chosen by dice. Daylight and sun come in by the window's real size. After dark its lamp is lit if somebody is home.

Where there is a real view behind it, a window is clear glass instead (`clear.ts`, paint kind `M.glass` 1): it reflects the side you are on, it is not quite flat, salt dries in its corners, and rain runs down it. The sun goes through it. So far that is the wheelhouse, the whole bus, Wren's bay window and the lanterns.

Two more kinds of glass share that material. Both are `M.glass` 1, told apart by their paint's `wind`:

- **Stained or sooty glass** (`wind` 1/255). `glow` says how much of what is behind it the color covers, and may change from ring to ring of a lathe. It is lit from both sides, so a lantern's globe lights up brown at the shoulder, where the soot is.
- **A flame, and the halo round it** (`wind` over .02). A flame has `glow` 1 and its `uv.y` runs from its foot to its tip. A halo is a ball round it with a `glow` of .07 to .2. Both are gone by day and flicker unless the player asked for stillness.

A flame is smaller than a pixel from across the river. So what it has no room for goes into its halo as you move away, and a halo never gets smaller to the eye than the moon. Haze takes its share. That is why the lanterns on the rail are a row of warm points from a ferry in mid-stream, with a line in the water under each.

## Looking glasses

The mirrors of the bus are real ones (`mirror.ts`). Whoever sits, stands or runs behind you is in them because they are there. A `Glass` is an outline hung where the glass is. Its picture is drawn from the other side, through the outline, by a camera that stands where your eye would be behind the mirror. `bulge` makes it a round glass: that is how the small one on the wing shows the whole street.

A mirror costs a second look at the town, so there are four rules.

- Nothing is drawn for a glass that is out of sight, behind you or more than six meters off.
- Its size and how often it is drawn follow from how much of your picture it fills. One you are looking into gets twice the turns of the rest.
- `Stage.turn()` hands out one turn a frame, to whichever has waited longest for its share. Two mirrors never come due together.
- The river has no mirror of its own inside a mirror, and your own hands are left out.

Things seen in it are drawn as finely as their size in the glass asks for, not as finely as the same thing in front of you would be.

## Leaves and trees

A tree is grown by `src/render/pieces/grow.ts` from numbers. The leaves come first: bunches of them, where a tree of that kind would carry them. Then the wood finds the shortest way to all of them that doesn't turn back, and every limb gets as thick as what hangs on it. Then the leaves are counted in boxes, and every spray is told how much of the sky it has and on which side. That is where a crown gets its dark inside and its bright rim, also where nothing throws a shadow. The twelve sprays are drawn by `tools/matter/sprays.py`, not scanned.

- **Cards turn.** A flat card seen from its edge is a blade. In `TURN` (`paint.ts`) every card turns round its own twig until its broad side faces the eye, in the picture, in the river's mirror and in the sun's shadow picture. Cards that lie on a wall stay where they are.
- **Edges** are smoothed by the four samples each pixel already has. A drawn spray has heights, but between one leaf and the next below it there is a drop, and the light must not find it: slopes that steep are left out, or every leaf gets a white line around it. From across a street the leaves stop shining one by one. From there a card would also be one big leaf with a cut edge, because the sky between its twigs has become smaller than a dot. So `twigs()` in `leaves.ts` lays the same drawing over the card again, as many times smaller as it takes for its needles to be two or three dots wide, turned and bent by the card's own dice. A crown keeps ragged edges, small lights and small darks at any distance. The portraits of the far trees do it more simply, with `airy()` in `glsl.ts`. Leaves let light through, darken toward the inside of a crown, and shine when wet.
- **Three distances.** The few trees somebody can touch are built into their piece. Every other tree is *planted* (`k.plant`): a place, a height, a kind (`land/kinds.ts`, twenty-five of them) and which way it is turned.
  - Up to 110 meters on a desktop, 80 on a phone and 56 on the lowest level (`grove` in `TIERS`), a planted tree is built by `grove.ts`. The shop grows one tree of each kind (`land/nursery.ts`) and takes it down as a list of limbs and sprays, a quarter of a megabyte for all of them. The list is in such an order that any beginning of it is already the whole tree, only rougher. The vertex shader reads it by number, so all the near trees of a piece are one draw call with no buffers of their own, and a farther tree simply gets fewer items, each a little bigger. `aim()` shares out what the tier allows among the trees in view. A limb is a strip that faces the eye and is lit as if it were round. These trees throw shade for 46 meters, also where the ground they stand on doesn't.
  - Past that a tree is a picture (`woods.ts`), photographed from the grown one by `tools/matter/woods.mjs` with color, cover, and how much of the sky each point of it sees from which side. It is lit by the same sun and sky. `specimen(kind=pair;of=0-4-3)` on the bench stands a few grown trees next to their own pictures: they have to be equally light.
  - Going over from one to the other takes 0.7 seconds by the clock, dot by dot, and never depends on where exactly somebody has stopped. A tree that comes into view is at once what it should be. In a mirror every tree is its picture.
- **A pine is mostly air.** `loblolly()` puts a cloud of needles along the outer half of every limb, all of one green, and leaves the rest of the limb bare. Its limbs come late in the list, so a pine across the street loses sticks before it loses needles. Needles let far more light through than leaves do (`body` and `shade` for id 247).
- **Where they stand** is `land/forest.ts`. No two trunks closer than two meters, nothing in anybody's yard, nothing on a road, and the pictures of a whole stretch of wood only where nobody gets closer than a hundred meters. The wood across the river stays low enough that people at the landing see the top of the big stack.
- **Nothing hangs into a road.** `pruned()` in `land/chart.ts` gives every planted tree the way to the nearest road and how far off it is. In the vertex shader any limb or spray that would hang lower than a truck over Front Street or the marsh road is left out, and the ones beside it start low and rise. A limb that has been cut that way still has its twigs on the other side.
- **The year** is one value, `uSeason`: how green, how red, how dead. Marsh, lawn, myrtle and maple each answer it in their own way.

## The land

`src/render/land/` holds both banks for four kilometers: `chart.ts` says where the water, the marsh, the creeks, the firm ground, the roads and the hammocks are; `lay.ts` lays the ground; `grass.ts` stands marsh grass on it, finer near the eye; `forest.ts` plants the tree line. The river reads the same chart as a picture of its bed, so it is shallow, muddy and quiet where the land says so. The land is flat, as it is on that coast. The tree line is the horizon.

**One forest for everybody.** A phone used to throw its dice for the woods with fewer trees in mind, and so it got other trees, in places nobody had looked at. One stood in a kitchen. Now everybody's woods are thrown the same way, and a phone leaves out about a tenth of the trees, all of them deep in the woods and more than 170 meters from any path (`spare` in `land/forest.ts`). `test/rooms.test.ts` checks that, and that nothing comes up through the floor of the kitchens over the town.

**What it is made of.** Lawn, shell, asphalt, paving and leaf litter all lie on the same gray sand, and each goes thin over it where it ends. `land/spread.ts` lays them as one cloth. For every corner a place says how high it lies, how worn it is, how damp and what color. The shader takes the top layer away by the clumps and tufts in the picture of the surface. So a hem is a strip some decimeters wide and never a line. A lawn stands up to 4.5 centimeters above the floor that feet know about, because a foot sinks into it.

**What stands in the water.** `src/render/pieces/water/` has the working end of the landing: a packing shed on piles, a wharf, a lot paved with oyster shell, two shrimp boats, and further along the bank other people's docks, crab pots and oyster beds. Marsh Row stands on legs beside its creek, Workshop Row at the end of a cart track. What stands in each house on the two rows follows the town's own record (`ROWS` in `play/walls.ts`).

**What goes by.** `play/traffic.ts` moves what nobody steers: one shrimp boat works off the river mouth from before five in the morning and comes in at about a quarter past six with her nets up and birds after her, the other waits alongside for a part, pelicans go by in a line. Where a boat is depends only on the minute, so the same evening always looks the same.

**Far and near.** An entry in `LAYOUT` (`play/layout.ts`) can say `unless: 'other'`: a cheap outline that is there only while the real thing isn't. `small` marks outdoor things that a phone starts to draw from three fifths as far away. `inland` marks what the river can never show, so the mirror skips it. The change from outline to house is still a hard one, at 82 meters on a desktop and 49 on a phone.

## Small things

A screw, a letter or a string under five centimeters does not need a shadow, a place in the river's mirror or a second look from across the street. `Kit` marks them, `standing()` hangs them as a separate mesh in a layer only the main camera sees, and `TownSet` hides them beyond about 25 meters. The wheelhouse has 36,000 triangles this way, and 14,400 of them are drawn once instead of five times.

**Arm's length.** `k.near(build)` is for what only matters when you could touch it: the tines of a fork, the lettering on a tin, the thread of a screw. Build the cheap body first, as usual. It is what throws the shadow, what the bounced light counts and what is seen from the door. Then put a fine shell over it, a hair larger, inside `near`. That part is drawn only within about nine meters on a desktop and four on a phone (`arm` in `TIERS`), measured to each piece of the thing rather than to its middle. Inside `near` the house builders' shortcuts are off, and it throws its own dice, so nothing else in the room changes when a cup does.

**Slices.** A room or a bus is one mesh, and you only ever see part of it. `slices.ts` sorts the triangles of each mesh into boxes and, before each draw, hands the graphics chip only the runs that this camera can see. The sun, the river and the looking glasses each get their own. Nothing is copied. `test/slices.test.ts` looks from hundreds of places and checks that no visible triangle was left out.

## Rain

`rain.ts` draws three things: drops that fall, drops that jump up where one landed, and drops that hang from edges and let go. Every second or so a camera looks straight down at the 28 meters round you and writes how high everything reaches. So rain falls on roofs, not through them, and drips from the eaves that are there. A drop takes its light from the sky and from lamps near it.

The ground gets dark, then shiny, then in low places there is water. While it rains and you stand on level ground, the river's mirror is held at street level instead of at the river. That gives puddles the town upside down in them for the price of nothing, and at a quarter of a mile the river can't tell.

## Years

`care.ts` says when each piece of the town was last seen to, and how damp it stands. `Kit.worn()` writes that into every vertex. Paint goes at edges, on the weather side and round fixings first; what was under it depends on what the thing is. A piece given `worn` (in years) shows that age instead.

What the buildings show after the first evening is the town's own record, never a guess. `play/walls.ts` boils `town.fabric(t)` down to what a picture can show: in use, to let, shut or boarded up, and for how long; who has it and what the sign says; how many years since anybody painted, and in what color; what has been put up there since, down to the name on a bench. `TownSet` keeps that in a layer of its own, between how a piece was drawn and what a scene says about it, and builds a piece again only when something you could see has changed. Ages move in steps (0, 1, 2, 4, 6, 9, 13 years and so on), so a town that got a month older costs nothing. `pieces/kept.ts` turns the record into paint, boards and light in the windows, `pieces/added.ts` builds what was not there before, and `yard/gone.ts` lets the weeds in. A test counts triangles: no piece may grow past half as much again, whatever has happened to it.

Two years can stand in the same place at once. `render/fold.ts` draws the edge between them: every building has the later year's look outside of it and the earlier one's inside, and one uniform says how far it has got from the knot (`away()`, distance along the ground plus height). The last rows before the edge turn into wool, with stitches that keep their size in the picture. The shader returns at once when nothing is being pulled, so an ordinary scene doesn't pay for it. Only pieces that differ between the two years are drawn twice, and only one of the two casts a shadow. [docs/THREAD.md](THREAD.md) has the rest.

The knitted curtain between two histories is drawn in the last pass (`post.ts`, `knitted`), over whatever the picture was. While it is closed the town isn't drawn at all.

## Quality

`TIERS` in `stage.ts` has three levels. They change sizes and counts, never what is in the picture and never the simulation. `src/play/govern.ts` watches the time between frames. It lowers sharpness first, then the level, then draws every second frame so that motion stays even, and it comes back up patiently.

The level a page starts with is a guess, made before anything is loaded (`firstTier` in the same file). A touch screen shorter than 1000 points on its short side, or a machine that says it has 4 GB or less, starts at medium. Everything else starts at high. It never climbs above where it began, so a phone never holds the desktop's surface pictures, not even for a second. Those would be about 137 MB, enough for a phone to throw the page out. A small screen that is not at high gets up to half a pixel per point more than the table says, since it is held close and has few points to fill. All of this is reckoned from sizes. No phone has been tried yet.

| | High | Medium | Low |
| --- | --- | --- | --- |
| Most pixels per point | 2 | 1.5 | 1 |
| Shadow rings | 2048, 2048, 1536 | 1536, 1024, 1024 | 1024, 768 |
| River mirror | 768, every frame | 448, every second frame | sky only |
| Shadow rings redrawn at least every | 1, 4, 12 frames | 2, 6, 18 | 2, 8, 24 |
| Looking glass, across and into it | 768, 64 m | 512, 36 m | 288, 16 m |
| Arm's length, at a 58° lens | 9 m | 6.5 m | 4.7 m |
| Surface pictures | 512 | 256 | 256 |
| Cloud panorama | 1536 wide, 40 steps | 1024, 28 | 768, 20 |
| Surroundings | 128 | 64 | none |
| Raindrops, splashes, drips | 9600, 1900, 900 | 4600, 1000, 480 | 1500, 320, 0 |
| Smooth edges | 4 samples | 4 samples | none |

## Choices, and what was dropped

- **A sky at three wavelengths was violet at dusk.** The same air at eighteen wavelengths is blue. The difference is very nearly one matrix at every sun height from 35° to −6°, so the quick sum is kept and the matrix applied (`seen` in `air.ts`).
- **Paint wore away evenly in the first version** and every room looked abandoned. Wear now follows weather, edges and the years since somebody saw to it.
- **The mirror in the river** used to throw away pixels under the water one by one. The camera's near plane is now tilted onto the water instead, which costs nothing.
- **Corner shade on all light** made faces dirty. It only dims light that has no direction.
- **A wall in deep shade came out black.** The light was right: a wall in a narrow yard in the evening really gets a thirtieth of what the street gets. An eye would look into the shade and adjust. The lens does a little of that now. Lifting all shadows instead made the whole picture gray.
- **Lamplight painted on by hand** in the hangar and the office, from before light was worked out, made brown patches on the ceilings. It counts only where no light has been worked out, such as when you look in from the yard.
- **White by the color of the picture.** Taking the average color of the whole picture for gray made every wooden room gray. Going by the light in the room instead of the walls leaves wood brown and paper white.
- **White by the light in the whole room, weighted by how bright it is.** The brightest places are patches of sun on the floor, so a kitchen lit by lamps came out yellower than before.
- **Taking all of the color of the light out** made cheeks lilac.
- **Leaves as solid shapes** looked like paper and cost ten times as much as cards.
- **The nearest shadow box** was 34 meters wide everywhere. Things on a table seemed to float. It is 15 meters indoors now and 26 outdoors.
- **WebGPU** is not used. See LOOK.md.
- **Compressed textures** (KTX2) are not used yet. The pictures are WebP, 6.9 MB, unpacked to about 34 MB on a phone. A transcoder would add 0.5 MB of code to save about 25 MB of graphics memory.

## Trying things

- `node tools/shot.mjs --list shots.json` photographs single pieces through `bench.html`.
- `node tools/look.mjs out x-rise --screen phone` photographs the game itself. See LOOK.md.
- `nobounce` in the address turns bounced light off. `tier=low` fixes the level.
