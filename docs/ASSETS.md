# What EVERETT is made from

Everything in the game is either made by code in this repository or listed here. Nothing is fetched while playing.

| What | Source | Author | License | What was done to it |
| --- | --- | --- | --- | --- |
| three.js 0.188 | npm `three` | three.js authors | MIT | bundled |

Sounds are synthesized by `src/audio`. Buildings, boats, aircraft, props, lettering and maps are modeled by `src/render`. All names, places, signs and records are invented.

## Surfaces

Thirty-seven scanned surfaces in `public/matter/`, 5.9 MB. All are scans from Poly Haven and ambientCG under CC0 1.0 (<https://polyhaven.com/license>, <https://docs.ambientcg.com/license/>). `tools/matter/fetch.mjs` downloads them and checks them against the hashes in `tools/matter/sources.json`. `tools/matter/build.py` shrinks them to 512 pixels, takes out slow changes of tone so that they repeat less, and packs color and paint mask in one half of the picture, slope, roughness and height in the other.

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
| shell | 1.0 | [Gravel023](https://ambientcg.com/a/Gravel023) | Lennart Demes (ambientCG) |
| gravel | 1.6 | [Gravel040](https://ambientcg.com/a/Gravel040) | Lennart Demes (ambientCG) |
| soil | 2.2 | [Ground103](https://ambientcg.com/a/Ground103) | Lennart Demes (ambientCG) |
| mud | 1.3 | [brown_mud_03](https://polyhaven.com/a/brown_mud_03) | Rob Tuytel |
| lawn | 1.4 | [Grass004](https://ambientcg.com/a/Grass004) | Lennart Demes (ambientCG) |
| litter | 2.3 | [forest_leaves_03](https://polyhaven.com/a/forest_leaves_03) | Rob Tuytel, Dimitrios Savva |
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

## Leaves and far trees

Original work, made by code in this repository. Nobody's photographs were used.

| What | Files | Made by |
| --- | --- | --- |
| Twelve sprays: live oak, pine needles, palm fan, Spanish moss, cordgrass, weeds, shrub, fern, banana leaf, blossom, bough, plume | `oak needle fan moss cord weed shrub fern paddle bloom bough plume` `.webp`, 1.0 MB | `python3 -I tools/matter/sprays.py public/matter` draws them from numbers |
| Twenty far trees | `woods.webp`, 0.3 MB | `node tools/matter/woods.mjs <folder>` photographs the trees grown by `src/render/pieces/grow.ts`; `python3 -I tools/matter/woods.py <folder> public/matter/woods.webp` packs them |

## Checked and allowed, not shipped yet

To be listed above once something from them ships:

- **MakeHuman** base mesh, shape targets, skins, eyes, hair, clothes ("system assets"), face units and visemes. The project publishes them under CC0 1.0: <https://static.makehumancommunity.org/about/license.html>, <https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html>. Only packs marked CC0 may be used. Packs marked CC-BY are left out.
