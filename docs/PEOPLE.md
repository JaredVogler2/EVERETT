# People

How EVERETT's people are made, drawn and moved. Read this before changing anything in `src/render/people`.

A person starts as a look in `src/core/cast.ts` (or a draw in `lookfor.ts` for a resident) and ends as one lump of triangles with three ways of drawing it. The bodies, faces, clothes and hair come from numbers that `tools/people` works out of MakeHuman's CC0 data. Nothing is fetched from anywhere else while playing.

## From the source to the game

```
node tools/people/fetch.mjs <folder>            download six archives, check their SHA-256, unpack what is needed
node tools/people/build.mjs <folder>            write public/people (about four minutes on four busy cores)
node tools/people/build.mjs <folder> <out> body,hair,strands,skin,<garment>…    only some of it
node tools/people/rough.mjs                     write src/render/people/rough.ts after a change of the joints
```

The build needs `curl`, Python 3 with numpy and Pillow, and no npm package that the repository does not have. Every draw in it is keyed, so the same sources give the same files, byte for byte. Sources, authors and licenses are in `docs/ASSETS.md`. The archives are not in the repository.

| Step | File | What it does |
| --- | --- | --- |
| read | `mh.mjs` | the base mesh, the targets, how targets are mixed, things bound to the mesh |
| pose | `rest.mjs`, `bones.mjs` | from MakeHuman's stance to ours: arms down, feet ahead, hands flat on the plan that grips are worked out on (`plan.ts`) |
| thin | `body.mjs`, `slim.mjs` | which triangles are kept at three distances. Corners are only taken away, never moved |
| shapes | `shapes.mjs` | 96 kinds of people become 28 directions for heads and 22 for bodies, plus 101 features of a face and 65 movements of it |
| weights | `weights.mjs` | which joints a point answers to |
| skin | `skin.mjs`, `atlas.mjs`, `pix.mjs` | six skins by age and sex, divided by their own tone, and masks for lips, stubble, lines, nails. The empty floor of the picture between two patches is filled with skin values (`settle`), because a coarse triangle may cut across it |
| clothes | `tailor.mjs`, `wardrobe.mjs` | 38 garments: cut, mended, turned the right way out, thinned, tied to the body, folds and light baked |
| hair | `hair.mjs`, `strands.mjs` | 21 styles, beards, brows and lashes as lines on the scalp, and the one picture they are cut from |
| write | `box.mjs`, `pack.mjs` | named rows of small numbers, squeezed |

**No nude body is shipped.** Skin exists for the head and neck, a bib as deep as an open collar, the arms, the hands, the legs from mid-thigh and the feet. The skins are blank where the rest would be. Keep it that way. When checking a picture of a child, dress them or show only the head.

## Shaping somebody

Runs in the worker (`src/worker/shop.ts`), without three.js. Nothing in it asks for a clock or a dice throw that is not keyed.

1. `who.ts` says who a look belongs to. A principal is recognized by the exact JSON of their look; everybody else gets keyed draws. Kin share some.
2. `faces.ts` turns the words into features, sinew, softness and ancestry. None of it depends on age, so it is the same person at six and at sixty.
3. `mold.ts` adds up the mean, the directions and the features.
4. `carriage.ts` sets the figure right. MakeHuman's people are broad in the shoulder and short in the neck, and its children are small grown-ups. A tape measure of real sizes by age (`TAPE`) says how wide the shoulders, how big the head and how long the neck should be, and how much room each kind of cloth has at the shoulder. A child's face is built from younger targets than its age says (`faceYears`), because MakeHuman's own children look too old. The head itself is never squeezed; that ruined every child's face.
5. `model.ts` lays the hands on the plan, dresses from the inside out (`wear.ts`), pulls neck bands and armpits even, drops skin and cloth that is covered, grows the hair (`locks.ts`) and writes the lump (`pile.ts`). Under a hat, hair is pressed flat and comes out again below the rim.

Three rules keep clothes on people who move. Pictures from in front did not show the faults behind them, so they have a test of their own:

- What sits on a head goes with the head bone and nothing else (`garment` in `data.ts`). Caps and glasses once hung on the neck and stayed behind when their wearer looked down.
- Whatever lies deep inside a garment that closes around the body is not drawn, and near the hem it lies a little lower (`tent` and `SINK` in `model.ts`). A coat stands off the small of the back, so being close to the body is no measure of being covered.
- Cloth that rests on a lap goes with the leg (`onLap`). Halfway between hip and leg it sinks below the thigh, and the thigh comes through.

`needs(o)` lists the files somebody is made of. They are fetched on the page through one function, `bring` in `data.ts`, and handed to the worker with the order. A page that carries its files inside itself fills `carried` in `data.ts` with `path → address`, for example `people/body.bin`.

Until the files arrive a figure stands on the joints of a plain grown person (`rough.ts`), so it can be placed, spoken to and looked in the eye. It is not drawn. `become()` then puts the real body on.

## Drawing somebody

One geometry holds all distances. `Watch` in `shell.ts` picks one just before the picture is made: near up to 5.2 m, middle up to 15 m, then far, as a 52 degree lens sees it.

| Distance | At most | Measured mean | Draw calls |
| --- | --- | --- | --- |
| near | 14,000 triangles | 12,925 | 3: skin, cloth, hair |
| middle | 3,500 | 2,709 | 1 |
| far | 900 | 714 | 1 |

`MOST` in `model.ts` holds the limits. Whoever would cost more gets fewer and wider locks of hair.

- `shade.ts` is all the surface shading there is for people. The town's light comes in through `seam.ts` and nowhere else.
- `sheets.ts` lays the pictures out as layers that everybody shares. A garment gets a layer when somebody first wears it.
- `fine.ts` draws pores, stubble, twill, denim, wool, knit, leather and nylon on the page instead of downloading them.
- `units.ts` is a table of the 65 movements of a face for the graphics card. Up to 16 act at once.
- `tint.ts` is everything about somebody that is a color or a slider.
- Hair is drawn as solid cards with alpha turned into coverage. It writes that coverage into the picture's alpha, where other surfaces write how much of their light has a direction. Corner shade therefore treats hair as lit from all round.
- Skin is drawn from outside only. Cloth and hair are drawn from both sides, and a back face counts as an inside: darker, with softer folds. So a garment must be wound the right way out; `Tailor.turned` in the pipeline sees to it.

## Moving somebody

`puppet.ts` settles the feet first, hangs the pelvis from them, raises the back, lets the head find what it looks at, and does the hands last. `gaits.ts` and `stride.ts` are how people get about; every step is planned, so feet do not slide. `stances.ts` is how they stand, sit, lie and steer. `acts.ts` is what they do. `mind.ts` is breath, weight, glances and the face. `mitts.ts` is what a hand can do.

The player's own hands are still the older, modeled ones: `own.ts`, `ownarm.ts`, `paw.ts`, `glove.ts`, `hand.ts`, `clay.ts`, `body.ts`, `face.ts`.

## Adding things

- **A garment:** an entry in `wardrobe.mjs` that says what it is cut from, how many triangles it may have and what is baked; then `node tools/people/build.mjs <folder> public/people <name>`; then `wear.ts`, which says which looks wear it, over what and made of what.
- **A hair style:** a function in `hair.mjs` that grows locks; build `hair`; name it in `wear.ts` (`hairOf`).
- **A face:** `faces.ts`. Look at the person at every age they are played at.
- **An act:** `acts.ts`, a few lines for the back and face and a few for the hands. Add its name to `LOOPS` in `src/play/actors.ts` if it goes round.

## Looking and testing

`people.html` is an empty room with the game's light. `node tools/people-shot.mjs out.png '{"cam":{"from":[0,1.5,2],"to":[0,1.4,0]},"figs":[{"id":4}]}'` photographs it. A scene can set the time, the weather, a room, lamps, furniture, who stands where, what they do and at which seconds to take a frame. The top of `src/people-bench.ts` lists it all. Then look at them in the running game with `tools/look.mjs`.

`test/people.test.ts` shapes the cast and strangers and checks every point, bone, normal and triangle at all three distances, that nobody can see inside, that feet hold and hands close on things. `test/people-cloth.test.ts` sits people down, puts them to bed and behind a wheel, looks at them from all sides, and measures how much of what they wear underneath comes to light. `test/staging.test.ts`, `test/crowd.test.ts`, `test/ground.test.ts`, `test/bench.test.ts` and `test/overlap.test.ts` use the same people.

## Numbers

Measured in the build container (four shared cores, no graphics card). They say nothing about a phone.

- Files: 106 in `public/people`, 1,948,313 bytes in all. The opening scene asks for 66 of them, 1,438,710 bytes, as counted in the running game.
- Triangles: the cast at three ages each and 1,000 residents, 1,119 people. Nobody is over a limit. The largest are 13,944, 3,392 and 893. `node tools/people/count.mjs` counts again.
- Shaping one near figure: counted several times while other work ran on the machine, half of them took under 12 to 18 ms and nine in ten under 19 to 28 ms. The slowest one of each count took 25 to 96 ms, and 30 ms was the limit we had set. The first one ever takes half a second to a second, because the data has to be unpacked.
- One near figure, Nell, holds 611,586 bytes on the graphics card.
- Pictures for people take about 40 MB on a phone, worked out from their sizes and not measured on one.

## What is still weak

In the order of how much it hurts:

1. Faces hardly act. Mouths do not follow the captions yet, and a feeling is hard to read from three meters.
2. The player's own hands are still the older ones. Next to the new people they look like models.
3. Hands do not really meet things. Giving and taking miss by some centimeters, and a ticket is held flat in front of the face. `hop` looks like a crouch.
4. Hair does not move. Long hair falls in stiff sheets, locs are thick, angular ropes, and wet-looking locks lie on some foreheads.
5. Cloth does not move either. Folds are baked in, sleeves do not crease at the elbow, dark pleats show at some armpits, and the back of a nightshirt or a long coat hangs like a board when somebody sits or lies.
6. Faces turn dark and red against bright windows in warm rooms. Dark skin is a little too glossy, and the whites of eyes are too bright.
7. Bags are hard boxes, the outlines of hats are slightly angular, and glasses have no lenses.
8. From near to middle distance, at 5.2 m, neck bands and the outline of hair get coarser at once. Somebody who looks for it can see the change.
9. Story details are missing: the name on the shop coat, stripes on hi-vis, and odd socks. Pajamas have lost their stripes, and sweaters the bands of a second color that the older ones had. The end of one scarf is ragged, and the soles of wellingtons are wavy.
10. From far away some armpits show a dark slit, and hems are zigzag lines.
