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
| own hands | `own.mjs` | the arms of the same base mesh once more, whole, for the player's own hands: 1,981 faces with the shares of the same directions, features and nail masks |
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

- What sits on a head goes with the head bone and nothing else (`garment` in `data.ts`). A peak or a wide brim keeps the shape it was made in and is only turned and stretched as a whole (`stiffen` in `model.ts`); tied to brows and eyelids it came out in waves. Caps and glasses once hung on the neck and stayed behind when their wearer looked down.
- Whatever lies deep inside a garment that closes around the body is not drawn, and near the hem it lies a little lower (`tent` and `SINK` in `model.ts`). A coat stands off the small of the back, so being close to the body is no measure of being covered.
- Cloth that rests on a lap goes with the leg (`onLap`). Halfway between hip and leg it sinks below the thigh, and the thigh comes through.

`needs(o)` lists the files somebody is made of. They are fetched on the page through one function, `bring` in `data.ts`, and handed to the worker with the order. A page that carries its files inside itself fills `carried` in `data.ts` with `path → address`, for example `people/body.bin`.

Until the files arrive a figure stands on the joints of a plain grown person (`rough.ts`), so it can be placed, spoken to and looked in the eye. It is not drawn. `become()` then puts the real body on.

## Drawing somebody

One geometry holds all distances. `Watch` in `shell.ts` picks one just before the picture is made: near up to 5.2 m, middle up to 15 m, then far, as a 52 degree lens sees it.

A crowd gets less. `SHARE` in `shell.ts` says how many people in the picture may be near and middling at once: 9 and 18 where the sun's first picture is 2,048 wide, 4 and 9 where it is 1,536, 3 and 6 below that. The nearest come first. When somebody goes from near to middle, both shapes are drawn for a quarter of a second in one grain, each where the other is not, so nobody sees a face change. A cut of the camera does not wait for that.

Shadows are one draw. Whoever is near casts the middling shape into the sun's nearest picture. Everybody else, and everybody in the wider pictures, casts the far shape.

| Distance | At most | Measured mean | Draw calls |
| --- | --- | --- | --- |
| near | 14,000 triangles | 12,925 | 3: skin, cloth, hair |
| middle | 3,500 | 2,709 | 1 |
| far | 900 | 714 | 1 |

`MOST` in `model.ts` holds the limits. Whoever would cost more gets fewer and wider locks of hair.

- `shade.ts` is all the surface shading there is for people. The town's light comes in through `seam.ts` and nowhere else.
- `sheets.ts` lays the pictures out as layers that everybody shares. A garment gets a layer when somebody first wears it.
- `fine.ts` draws pores, stubble, twill, denim, wool, knit, leather and nylon on the page instead of downloading them.
- `units.ts` is a table of the 65 movements of a face for the graphics card. Up to 22 act at once.
- A garment can carry a mark (`MARK` in `wear.ts`): bands, stripes, a name, reflective tape, one odd color. `marked` in `shade.ts` draws it from how far up the body a point is, so it costs no picture.
- Knitwear has its shape from `WOOL` in `wardrobe.mjs`: ribs that hold cuff and hem, wool that hangs over them, a seam round the armhole, folds inside the elbow, and for sweaters a yoke of ropes and ladders.
- `tint.ts` is everything about somebody that is a color or a slider.
- Hair is drawn as solid cards with alpha turned into coverage. It writes that coverage into the picture's alpha, where other surfaces write how much of their light has a direction. Corner shade therefore treats hair as lit from all round.
- Skin is drawn from outside only. Cloth and hair are drawn from both sides, and a back face counts as an inside: darker, with softer folds. So a garment must be wound the right way out; `Tailor.turned` in the pipeline sees to it.

## Moving somebody

`puppet.ts` settles the feet first, hangs the pelvis from them, raises the back, lets the head find what it looks at, and does the hands last. `gaits.ts` and `stride.ts` are how people get about; every step is planned, so feet do not slide. `stances.ts` is how they stand, sit, lie and steer. `acts.ts` is what they do. Everyday rounds such as eating, reading or sweeping have a beat of their own for everybody (`ROUNDS` in `puppet.ts`), so that nobody at a table lifts a hand together with the neighbor. `mind.ts` is breath, weight, glances and the face. `mitts.ts` is what a hand can do.

**Feelings.** `feel.ts` has seven: tired, worried, glad, angry, grieving, embarrassed, amused. Each says what brows, lids and mouth do, how somebody stands and breathes, where the hands go, how fast they turn and what they fidget with. `figure.mood({ feel: 'worried', much: .8 })` sets one. The two old numbers, ease and joy, still work.

**Speech.** `figure.speak(seconds, energy, text)` works out which of 14 mouth shapes comes when from the letters of the line, with stress, rests at commas and full stops, a breath before a long line and closed lips at the end (`speech.ts`). Without a text the mouth moves as before, in made-up syllables. While they talk, eyes look away to think and come back to finish. A lock in `mind.ts` keeps two people from blinking at the same moment.

**Hands on things.** `fit.ts` closes a hand on the real triangles of what it holds: every finger bends until its pad touches. `mitts.ts` knows the plans: bar, page, slip, tool, palm, hook. A ticket is held by its end between thumb and forefinger. A box is carried by its two sides.

**Forward and back.** `figure.along(seconds)` puts somebody at that moment of the walk they are on, in any order. Legs, pelvis and place depend on that number alone; breath, blinks and glances go on. `null`, `place()` and a new `walk()` end it. It never calls back for a footfall or an arrival.

**Eyes on each other.** Nobody talks to somebody without looking at them. The director (`speak` in `src/play/performer.ts`) turns the eyes of both to one another. "Me" means into your eyes, wherever the camera is. If the script gave their eyes something else to do, they finish the sentence on you and go back to it (`glance` in `src/play/actors.ts`). Others within five and a half meters may look up, each in their own time (`heard`). Somebody on their feet or on a stool turns round when you stand behind them, and their work waits until they have finished (`facing`). In a chair the back does more of the turning. `figure.heed(seconds)` lifts the eyes from the work in hand. A script needs `gaze` only for somebody who should look at something else.

**A band.** An instrument belongs to a body and not to a hand. `band.ts` lays a tuba in a lap, hangs a clarinet from the lips and puts a tool case across two knees, against the real clothes. Then the hands go to it and stay there. The bell of the tuba, the sticks and the brushes move on the beat. `tuba`, `clarinet`, `brushes`, `sing` and `pianoLeft` are playing (`pianoRight` is Finch with the tune alone, at his own pace); the same names with `Rest` are holding it and waiting. The instruments are in `props/band.ts`.

Everybody keeps the same time. `Bandstand.beat` in `src/audio` says which beat of the tune can be heard at this moment, `follow()` in `band.ts` hands it to the players, and whoever is a little out is helped along so that nobody sees it. With the sound off they keep the time among themselves.

### A hand leaving a pocket

The free arm starts from the moving shoulder. `Puppet.sleeve` turns the upper arm and forearm to clear the waist, clothing and swinging knee, preserves their lengths and turns the fingers with the forearm. An outstretched hand can cross back in front once it is clear. In `stances.ts`, `releaseArc` and `bow` send the hand round the body on the way out of a clasp. The inside of a pocket is solid, so place the fingers along its edge. Check changes to either side of a clasp on a left-handed person too.

Run `node tools/sleeves.ts` for all forty people or pass cast names like `dell nell loretta` to isolate a turn. Read the [measurements and film frames](../evidence/look/skiff/README.md) together. A clear waist in the probe says nothing about the bag on the hip, the other sleeve or the door jamb.

## The player's own hands

`ownrig.ts` holds 38 joints for two arms, `ownbody.ts` shapes the skin of the same person at the same age from `own.bin` (`ownSkin`), `ownsleeve.ts` puts the sleeve they really wear around it, and `ownarm.ts` puts both together. `skinown.ts` draws nails, knuckles, tendons and veins on the page. `own.ts` moves them and holds things, `paw.ts` and `gauge.ts` say how a hand closes on what. A hand that is sent to close round something looks for what is really there (`found` in `own.ts`): if a handle lies up to six centimeters beside that place, it closes on the handle. `ownNeeds(o)` lists the files. A desktop gets about 20,000 triangles for an arm. Phones with a small picture get the shape before the last smoothing step.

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

- Files: 107 in `public/people`, 2,053,098 bytes in all. The opening scene asks for 67 of them, 1,537,067 bytes, as counted in the running game. 56,819 of those are the player's own hands, which are fetched last because the first picture does not show them.
- Triangles: the cast at three ages each and 1,000 residents, 1,119 people. Nobody is over a limit. The largest are 13,950, 3,392 and 893. `node tools/people/count.mjs` counts again.
- Shaping one near figure: half of them under 13.4 ms, nine in ten under 17.3 ms. The first one ever takes about half a second, because the data has to be unpacked.
- The two arms of the player: 47 to 156 ms whenever somebody else's life begins or the sleeve changes.
- Pictures for people take about 40 MB on a phone, worked out from their sizes and not measured on one.

What all people in view cost together, shadows and reflections included, as triangles and draw calls. The mean of nine pictures in a row, and the dearest one, in which all three of the sun's pictures are new:

| Scene | Tier | People in the picture | Mean | Dearest picture | Before, mean | Before, dearest |
| --- | --- | --- | --- | --- | --- | --- |
| meeting | high | 28 | 119,371 / 71 | 150,387 | 199,821 / 71 | 318,025 |
| meeting | medium | 16 | 48,796 / 40 | 71,353 | 72,720 / 40 | 121,264 |
| fair | high | 10 | 114,090 / 57 | 147,636 | 115,020 / 52 | 177,676 |
| fair | medium | 6 | 68,825 / 36 | 95,468 | 82,699 / 32 | 133,126 |
| square-day | high | 13 | 52,418 / 41 | 77,609 | 77,264 / 40 | 132,212 |
| square-day | medium | 6 | 20,547 / 23 | 35,973 | 32,099 / 23 | 59,957 |

The high tier was counted at 1,440 by 900, the medium one at 390 by 844. The aim was 250,000 and 120,000.

## What is still weak

In the order of how much it hurts:

1. Hair does not move. Long hair falls in stiff sheets, locs are thick, angular ropes, and hair that is combed back ends in a row of small teeth against the sky.
2. Cloth does not move either. Folds are baked in. A long coat or a nightshirt still hangs like a board when somebody sits or lies down.
3. The hands of others have pointed knuckles when they are bent and seen from less than a meter.
4. Feelings are there, but scenes have to ask for them. Only a handful do.
5. In a warm room, faces that turn away from the window are still a little too orange, and ears and nostrils go red first.
6. Bags are hard boxes, and glasses have no lenses. A lens would have to be drawn with the hair, because of how edges are smoothed.
7. White hair under a cap comes out in ragged flakes at the temple.
8. The own hands have more veins and tendons than most photographs show, and the sleeve does not press into the wrist when the hand bends far back.
9. One end of one scarf is ragged, the soles of wellingtons are wavy, and the odd sock hardly shows while its owner sits.
10. From far away some armpits show a dark slit, and hems are zigzag lines.
11. Somebody who crouches has elbows as high as the shoulders, a coat that stands off behind like a tail, and pale splinters at the bent knees.
12. The collar of Ruth's coat is jagged at the shoulder, and Dell's vest gapes at the armholes.
13. A bright blue smear was once seen on Ruth's coat in the bus. It has not been looked into.
14. In the band, breath hardly shows. Osric's left hand lies flat against the tuba instead of holding it, and June's free arm hangs straight down while she sings. Nobody has yet listened to whether the beat of the hands and the beat in the speakers are the same to the ear.
