# What EVERETT is made from

Everything in the game is either made by code in this repository or listed here. Nothing is fetched while playing.

| What | Source | Author | License | What was done to it |
| --- | --- | --- | --- | --- |
| three.js 0.188 | npm `three` | three.js authors | MIT | bundled |
| [The crossing](../src/play/pause/crossing.webp), frontispiece | [Canvas drawing](../tools/cover.mjs), based on the Soonest in `src/render/pieces/ferry.ts` | Original work for EVERETT | Original game artwork, no third-party material | A seeded print of the cut, one local WebP. Rebuild with `node tools/cover.mjs` and the pinned Chromium. The site serves it separately and the portable edition carries it in its CSS. |

The [third-party notice](../public/NOTICE.txt) travels with the static site
and inside the single-file edition. It includes the full three.js license.

Sounds are synthesized by `src/audio`. Buildings, boats, aircraft, props, lettering and maps are modeled by `src/render`. All names, places, signs and records are invented.

## Surfaces

Thirty-eight scanned surfaces in `public/matter/`, 6.0 MB. All are scans from Poly Haven and ambientCG under CC0 1.0 (<https://polyhaven.com/license>, <https://docs.ambientcg.com/license/>). `tools/matter/fetch.mjs` downloads them and checks them against the hashes in `tools/matter/sources.json`. `tools/matter/build.py` shrinks them to 512 pixels, takes out slow changes of tone so that they repeat less, and packs color and paint mask in one half of the picture, slope, roughness and height in the other. The mask half of `grunge` is drawn by `build.py` itself: clumps, tufts, blades and crumbs, which decide where a lawn, a road or a pavement goes thin over the sand it lies on.

| Surface | One tile, m | Scan | Author |
| --- | --- | --- | --- |
| enamel | 1.0 | [green_metal_rust](https://polyhaven.com/a/green_metal_rust) | Rob Tuytel |
| board | 1.1 | [Wood094](https://ambientcg.com/a/Wood094) | Lennart Demes (ambientCG) |
| grain | 0.9 | [Wood062](https://ambientcg.com/a/Wood062) | Lennart Demes (ambientCG) |
| timber | 0.9 | [rough_wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel |
| veneer | 1.2 | [Wood026](https://ambientcg.com/a/Wood026) | Lennart Demes (ambientCG) |
| flake | 1.2 | [PaintedWood008A](https://ambientcg.com/a/PaintedWood008A), [wood_peeling_paint_weathered](https://polyhaven.com/a/wood_peeling_paint_weathered) | Lennart Demes (ambientCG), Rob Tuytel, Dimitrios Savva |
| steel | 1.0 | [Metal055A](https://ambientcg.com/a/Metal055A) | Lennart Demes (ambientCG) |
| zinc | 1.4 | [Metal041A](https://ambientcg.com/a/Metal041A) | Lennart Demes (ambientCG) |
| rust | 1.2 | [Rust008](https://ambientcg.com/a/Rust008) | Lennart Demes (ambientCG) |
| chips | 1.5 | [PaintedMetal010](https://ambientcg.com/a/PaintedMetal010) | Lennart Demes (ambientCG) |
| tread | 0.55 | [DiamondPlate008C](https://ambientcg.com/a/DiamondPlate008C) | Lennart Demes (ambientCG) |
| brick | 2.55 × 1.27 | [Bricks097](https://ambientcg.com/a/Bricks097) | Lennart Demes (ambientCG) |
| paver | 1.8 | [herringbone_brick](https://polyhaven.com/a/herringbone_brick) | Rob Tuytel |
| asphalt | 3.0 | [asphalt_02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| floor | 1.9 | [garage_floor](https://polyhaven.com/a/garage_floor) | Jenelle van Heerden |
| cast | 2.5 | [brushed_concrete](https://polyhaven.com/a/brushed_concrete) | Dario Barresi, Dimitrios Savva |
| shell | 3.0 | [shell_floor_01](https://polyhaven.com/a/shell_floor_01) | Rob Tuytel |
| gravel | 1.6 | [Gravel040](https://ambientcg.com/a/Gravel040) | Lennart Demes (ambientCG) |
| soil | 2.0 | [forrest_sand_01](https://polyhaven.com/a/forrest_sand_01) | Rob Tuytel |
| mud | 1.3 | [brown_mud_03](https://polyhaven.com/a/brown_mud_03) | Rob Tuytel |
| lawn | 2.0 | [sparse_grass](https://polyhaven.com/a/sparse_grass) | Amal Kumar |
| litter | 1.5 | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) | Rob Tuytel |
| sand | 4.0 | [coast_sand_01](https://polyhaven.com/a/coast_sand_01) | Rob Tuytel |
| stucco | 3.2 × 1.6 | [PaintedPlaster017](https://ambientcg.com/a/PaintedPlaster017), [white_rough_plaster](https://polyhaven.com/a/white_rough_plaster) | Lennart Demes (ambientCG), Rob Tuytel |
| plaster | 2.0 | [Plaster001](https://ambientcg.com/a/Plaster001) | Lennart Demes (ambientCG) |
| tabby | 1.0 | [coral_fort_wall_02](https://polyhaven.com/a/coral_fort_wall_02) | Dimitrios Savva |
| shingle | 2.7 × 2.2 | [RoofingTiles003](https://ambientcg.com/a/RoofingTiles003) | Lennart Demes (ambientCG) |
| denim | 0.09 | [Fabric077](https://ambientcg.com/a/Fabric077) | Lennart Demes (ambientCG) |
| weave | 0.18 | [Fabric030](https://ambientcg.com/a/Fabric030) | Lennart Demes (ambientCG) |
| knit | 0.17 | [Fabric045](https://ambientcg.com/a/Fabric045) | Lennart Demes (ambientCG) |
| leather | 0.3 | [Leather037](https://ambientcg.com/a/Leather037) | Lennart Demes (ambientCG) |
| paper | 0.45 | [Paper005](https://ambientcg.com/a/Paper005) | Lennart Demes (ambientCG) |
| rope | 0.42 × 0.21 | [Rope001](https://ambientcg.com/a/Rope001) | Lennart Demes (ambientCG) |
| bark | 1.1 | [Bark012](https://ambientcg.com/a/Bark012) | Lennart Demes (ambientCG) |
| palm | 1.0 × 2.0 | [palm_tree_bark](https://polyhaven.com/a/palm_tree_bark) | Dimitrios Savva, Rico Cilliers |
| pine | 1.6 | [pine_bark](https://polyhaven.com/a/pine_bark) | Dimitrios Savva |
| grunge | 3.4 | [Scratches005](https://ambientcg.com/a/Scratches005), [SurfaceImperfections003](https://ambientcg.com/a/SurfaceImperfections003), [SurfaceImperfections015](https://ambientcg.com/a/SurfaceImperfections015) | Lennart Demes (ambientCG) |
| walk | 2.4 | [granular_concrete](https://polyhaven.com/a/granular_concrete) | Dario Barresi, Michael Jenkins |

## Leaves and far trees

Original work, made by code in this repository. Nobody's photographs were used.

| What | Files | Made by |
| --- | --- | --- |
| Twelve sprays: live oak, pine needles, palm fan, Spanish moss, cordgrass, weeds, shrub, fern, banana leaf, blossom, bough, plume | `oak needle fan moss cord weed shrub fern paddle bloom bough plume` `.webp`, 1.0 MB | `python3 -I tools/matter/sprays.py public/matter` draws them from numbers |
| Twenty-five far trees | `woods.webp`, 0.4 MB | `node tools/matter/woods.mjs <folder>` photographs the trees grown by `src/render/pieces/grow.ts`; `python3 -I tools/matter/woods.py <folder> public/matter/woods.webp` packs them |

## People

Bodies, faces, clothes, shoes and skin in `public/people/` are worked out from six archives of the MakeHuman community. `node tools/people/fetch.mjs <folder>` downloads them, checks size and SHA-256 and unpacks only what is used. `node tools/people/build.mjs <folder>` turns that into the files the game loads. The archives themselves are not in the repository. `docs/PEOPLE.md` explains the rest.

License: CC0 1.0 for everything used. The project says so for its base mesh, targets, skins and system clothes (<https://static.makehumancommunity.org/about/license.html>, <https://static.makehumancommunity.org/mpfb/faq/is_it_really_free.html>, <https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html>), each file header repeats it, and each pack lists the license of every asset in it. Packs and assets marked CC-BY or AGPL were left out.

All addresses begin with `https://files.makehumancommunity.org/`.

| Archive | What is used | Author | What was done to it |
| --- | --- | --- | --- |
| `plugins/mpfb2-20261225.zip` (MPFB 2.0.18, 44,979,925 bytes, SHA-256 `c49a2633…9809e`; built again every night, so `fetch.mjs` also accepts a later one whose data adds up to the same sum) | the data folder only: `3dobjs/base.obj`, shape targets, weights of the standard rig, masks for lips, ears and nails, the mirror table. `body.bin` and `own.bin` (the player's own hands) both come from it. Its program code is GPL and is not used | Data Collection AB, Joel Palmius, Jonas Hauquier | posed for our joints, thinned to three distances, the torso's skin taken out, 96 kinds of people reduced to 50 directions and 101 features, new weights for half joints |
| `asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip` (280,737,770 bytes, SHA-256 `b542127a…0107`) | clothes `male_casualsuit01`, `02`, `05`, `06`, `male_elegantsuit01`, `female_elegantsuit01`, `shoes01`, `shoes02`; skins `young`, `middleage` and `old` `caucasian` `female` and `male` | Data Collection AB, Joel Palmius, Jonas Hauquier | clothes: cut into single garments, mended, turned the right way out, changed in length and fit, thinned, tied to the body, folds and light baked anew, no color kept. Skins: laid on our own sheet, divided by their own tone into how light and how red a place is, the torso left blank; the color is the person's own |
| `asset_packs/shirts01/shirts01_cc0.zip` (24,479,483 bytes, SHA-256 `a5a723b0…bcd3`) | [toigo_fisherman_sweater](http://www.makehumancommunity.org/node/1187) | MargaretToigo (MRT) | as the clothes above |
| `asset_packs/shoes01/shoes01_cc0.zip` (82,953,569 bytes, SHA-256 `ded3f704…ada`) | [toigo_ankle_boots_male](http://www.makehumancommunity.org/node/1743), [toigo_ballet_flats](http://www.makehumancommunity.org/node/1734) | MargaretToigo (MRT) | as the clothes above |
| `functional/faceunits01.zip` (257,821 bytes, SHA-256 `d113107b…7146`) | 51 movements of the face | Mika Suominen | kept only where they move something, written as steps of a tenth of a millimeter |
| `functional/visemes01.zip` (179,683 bytes, SHA-256 `f61f4f36…e4d3`) | 14 mouth shapes | Mika Suominen | the same |

The full sums are in `tools/people/fetch.mjs`.

Made here, by code in `tools/people` and `src/render/people`: all hair, beards, brows and lashes, eyes, hats, the bandana, the apron, bags, glasses, earrings, the scarf, socks, wellingtons, ribs, ropes and folds of the knitwear and the nightshirts, the marks on clothes (bands, stripes, tape, the name GUS), and the close patterns of skin and cloth. A pair of rubber boots from `shoes01` was tried and taken out again, because its own file header names another license than the pack does.
