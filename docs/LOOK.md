# How EVERETT looks, and how we check

The owner's brief is [the visual excellence directive](../directors-book/visual-excellence.md). This page turns it into decisions. Change a decision here when a better one has been seen on screen, and say what changed.

## The picture in one paragraph

A working river town on the Carolina coast at the end of a warm day. The air is wet, so light arrives from somewhere and passes through something on the way. Nothing is new, and most things have been mended. The water is in almost every picture, as a surface, a reflection, or a moving patch of light on a ceiling. The people are the most finished thing in the frame, because the game is about them.

## Rules of the look

1. **Late light.** Home is 6:08 pm in October: a low sun through wet air. Shadows are cool and full of sky, never black, never gray. Every other hour is judged by how far it is from this one. Noon is allowed to be plain.
2. **Everything has been handled.** Wear goes where hands, feet, weather and water go: the edge of a counter, the third step, the sunny side of a wall, the tide line on a pile. A clean new surface means somebody spent money, and it should be possible to say who.
3. **One red.** Vermilion belongs to the bell cord, the heron and the thread. Everything else keeps its voice down: salt-gray wood, oxide, marsh gold, live-oak green, tabby, faded signal yellow. Strong paint exists in the town and it has faded.
4. **People first.** A face is never the darkest thing near the middle of the picture. Eyes catch a light. Hands touch what they hold.
5. **Big shape, middle shape, small shape.** Every frame reads at thumbnail size, holds something to look at within three meters, and gives the eye somewhere to go beyond it.
6. **Nothing twice.** No two trees, planks, windows or walks in one view are the same. If the eye finds the repeat, it was too cheap.
7. **The other world is this one.** Memory, chance and cause are never space, neon or a diagram. They are the river: lanterns seen from underneath, two evenings in one pane of glass, tide running the wrong way. What a line of light joins is always two people and a record.
8. **Nothing is aged by taste.** If a shop has a new sign, somebody opened it, and the record knows who and why. Two histories of one town look different because different things were done in them.

## The frame

One forward pass with real materials, in linear light, on WebGL2. How it is built is in [RENDERER.md](RENDERER.md). The parts that make it look expensive are worked out ahead of time or a slice at a time.

| Part | What it does | Where |
| --- | --- | --- |
| Baked light | How much sky, bounced sun and lamplight reaches every corner of a room, ray cast on the player's own machine in the background | light volumes |
| Sky | The real scattering of light in air, with clouds, painted slowly into a panorama that also lights and reflects | sky panorama |
| Sun | Shadows in several rings round the camera, soft, held still while you walk | cascades |
| Surfaces | Color, relief and roughness from scans in the public domain; the piece's own paint decides the hue, and age decides how much of it is left | material library |
| Edges | Every sawn, cast or folded edge catches a thread of light and loses its paint first | the kit |
| Corners | Fine shade where things meet, on indirect light only | after the main pass |
| Air | Haze with height, and shafts where the sun comes past something | after the main pass |
| Lens | A little glow, a film-like curve, a grade for the hour, sharp focus only given up in a staged shot | last |

Tiers change how finely all this is done, never what is there to be seen and never the simulation.

**Why not WebGPU as the main path.** WebGL2 runs on every iPhone since iOS 15 and on every desktop browser we want. The picture above needs nothing that WebGL2 cannot do. A second renderer would mean two sets of shaders to keep the same. WebGPU is worth using only where it does a job faster behind the scenes, and it has to win a measurement first.

## Budgets

| | Desktop | Phone | Lowest |
| --- | --- | --- | --- |
| Target | 60 a second | 60 a second | steady 30 |
| Pixels drawn | up to 3.7 M | about 1.3 M, scaled down under load | about 0.6 M |
| Triangles in a frame, all passes | 1.2 M | 600 k | 300 k |
| Draw calls, all passes | 350 | 250 | 150 |
| Texture memory | 160 MB | 90 MB | 50 MB |
| Before the first picture | 6 MB | 6 MB | 6 MB |

What a frame costs is reckoned on the average. The river, the sun's wider rings and the looking glasses are not drawn afresh each time, so `tools/look.mjs` counts every pass once, divides each by how seldom it comes round, and also names the worst single frame there could be. These are limits to design against. They are not measurements. Measurements go in `evidence/`, with the machine named. This container has four processor cores and no graphics chip, so it can count triangles, calls and bytes, and it can compare one shader with another. It cannot say how fast a phone will be.

## How we check

Nothing visual is finished until this has been done, and the pictures looked at by somebody.

1. Build it and serve it: `npm run build && npm run preview`.
2. `node tools/look.mjs before all --screen desk,phone,wide` before touching anything.
3. Make the change. Take the same pictures into `after`.
4. `node tools/look.mjs after x-rise --run 12` for twelve consecutive steps and a map of what flickers.
5. `node tools/look.mjs --pair before after sheets` puts them side by side.
6. Look at them at full size. Then zoom in on hands, faces, corners, the waterline, the far bank, the edges of shadows.
7. Write down the ten things that hurt most. Fix the worst. Go back to 3.

For people there is `node tools/lives.mjs --shots <folder>` (add `--phone` for a phone). It plays every life in the story and takes a picture in the middle of each line that is said to you, and of each question. `--eyes` tells which lines were said past somebody.

The places are listed in [tools/views.mjs](../tools/views.mjs). Thirty-six are what a player sees when they are asked something. The nine that start with `x-` stand a camera closer than a player can. The clock is moved by hand, so a slow machine takes the same picture as a fast one. The screens copy a window size and a pixel ratio. They do not copy a phone.

Look for, by name: texture repeat, plastic surfaces, wrong scale, wrong shadows, light leaking, things passing through each other, water that is not water, empty rooms, stiff people, jumps between poses, flicker, the camera inside something, things popping in, sudden changes of detail, unnatural color, too much of any effect, labels in the way, buttons too small for a thumb.

## Labels

What you can do is written next to the thing you would do it to. `src/play/labels.ts` finds the place: near, never on the thing itself or on another label, off faces where there is any other place, and with a line that stays out of other people's words. On 2,400 random layouts 12 of 7,261 lines still cross a label, 11 of them on a screen 320 pixels wide. While the picture moves a label keeps to where it was. When it comes to rest the whole set is thought over once more, with each label getting to choose first in turn. Things out of sight wait in a list at the edge they are on. On a narrow screen the shorter list stands on top of the longer one. `test/labels.test.ts` checks this on six screens.

## What it is made from

Sources, authors, licenses and what was done to each are in `docs/ASSETS.md`. Public domain first. Nothing that cannot be passed on. Photographs of real places are for studying only: no real building, person, sign or brand is copied.
