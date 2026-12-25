# How the picture is made

What it should look like is in [LOOK.md](LOOK.md). This page is for whoever has to change it. Everything here runs in the browser, on WebGL2, from files in this repository. Nothing is fetched from anywhere else and nothing was rendered ahead of time on a bigger machine.

## One frame

`Stage.render()` in `src/render/stage.ts`, in this order:

1. **Matter** (`matter.ts`). A few more surface pictures are unpacked and sent to the graphics chip. Color, relief and roughness for 37 surfaces sit in two texture arrays: color with a paint mask, and slope, roughness and height.
2. **Sky** (`air.ts`, `look.ts`, `sky.ts`, `cloud.ts`). The clear sky for this height of the sun is worked out on the processor, a few rows at a time, by following light through gas, dust and ozone. Clouds are marched into a panorama, one sixty-fourth of it at a time, and two finished panoramas are blended. The sky lights the town, so there is no separate number for "ambient".
3. **Bounced light** (`bounce/`). See below.
4. **Sun shadows** (`stage.ts`). Two or three rings of shadow round the camera. The far ones are redrawn less often.
5. **Waves** (`waves.ts`, `water.ts`). One moving patch of waves, sampled at three sizes. The river shows what is really above it through a second camera, clipped at the water.
6. **Surroundings** (`around.ts`). A small picture of the room or street from where you stand, in all six directions, one direction a frame. Polished things show it, corrected for the size of the room.
7. **The town** (`paint.ts`, `glsl.ts`, `surfaces.ts`). One shader for everything that is not skin, hair, sky or water. The color comes from the piece. The scan gives grain, relief and roughness. Age, damp and rain change all three.
8. **Lens** (`post.ts`). Shade in corners (on indirect light only), glow, an eye that adjusts to the light, a film curve and a little sharpening.

## Light that has already touched something

Real rooms are lit by light that has bounced. Most games bake that on a big machine and ship the result. The rooms here change: walls are painted, bays are shut, a boat turns round, the sun goes down. So the player's own machine bakes it, in a worker, whenever something changes.

- `patches.ts` boils a piece down to flat patches with a color, in the same worker that built it.
- `grid.ts` lays the patches round a room into a grid of lumps, 16 to 34 cm wide. It works out exactly how much of each lump is covered, so nothing shines through a wall.
- `field.ts` sends 128 rays from every place in a lattice, remembers what each one met, and adds up sky, sun, lamps and two bounces. When only the light changes, the rays are not sent again.
- `mill.ts` keeps rooms and streets and decides what to do next. A room is done before a street.
- `bounce.ts` puts the results in one 3D texture: eight rooms, and the streets of the side of the river you are on. Each place knows how much light arrives and which way it mostly comes from.

`test/light.test.ts` holds it to physics: a shut box stays dark on the brightest day, and a lamp in a gray room gives what the sum by hand says it should, within a third.

Times on this container (4 processor cores, three other jobs running, no graphics chip): a small room 0.5 s the first time and under 0.1 s when only the light changes; the hangar 2 s and 0.25 s; a whole side of the river 4 to 7 s in the background. The curtain between scenes waits for the room you are going into, at most 6 s the first time and 1.8 s after that.

## Windows

A pane with a room behind it draws that room in the shader (`parlor` in `paint.ts`): walls, floor, a door, a picture, a table and a lamp, chosen by dice. Daylight and sun come in by the window's real size. After dark its lamp is lit if somebody is home.

## Years

`care.ts` says when each piece of the town was last seen to, and how damp it stands. `Kit.worn()` writes that into every vertex. Paint goes at edges, on the weather side and round fixings first; what was under it depends on what the thing is. A piece given `worn` (in years) shows that age instead.

## Quality

`TIERS` in `stage.ts` has three levels. They change sizes and counts, never what is in the picture and never the simulation. `src/play/govern.ts` watches the time between frames. It lowers sharpness first, then the level, then draws every second frame so that motion stays even, and it comes back up patiently.

| | High | Medium | Low |
| --- | --- | --- | --- |
| Most pixels per point | 2 | 1.5 | 1 |
| Shadow rings | 2048, 2048, 1536 | 1536, 1024, 1024 | 1024, 768 |
| River mirror | 768, every frame | 448, every second frame | sky only |
| Surface pictures | 512 | 256 | 256 |
| Cloud panorama | 1536 wide, 40 steps | 1024, 28 | 768, 20 |
| Surroundings | 128 | 64 | none |
| Smooth edges | 4 samples | 4 samples | none |

## Choices, and what was dropped

- **A sky at three wavelengths was violet at dusk.** The same air at eighteen wavelengths is blue. The difference is very nearly one matrix at every sun height from 35° to −6°, so the quick sum is kept and the matrix applied (`seen` in `air.ts`).
- **Paint wore away evenly in the first version** and every room looked abandoned. Wear now follows weather, edges and the years since somebody saw to it.
- **The mirror in the river** used to throw away pixels under the water one by one. The camera's near plane is now tilted onto the water instead, which costs nothing.
- **Corner shade on all light** made faces dirty. It only dims light that has no direction.
- **WebGPU** is not used. See LOOK.md.
- **Compressed textures** (KTX2) are not used yet. The scans are WebP, 5.7 MB, unpacked to about 25 MB on a phone. A transcoder would add 0.5 MB of code to save about 19 MB of graphics memory.

## Trying things

- `node tools/shot.mjs --list shots.json` photographs single pieces through `bench.html`.
- `node tools/look.mjs out x-rise --screen phone` photographs the game itself. See LOOK.md.
- `nobounce` in the address turns bounced light off. `tier=low` fixes the level.
