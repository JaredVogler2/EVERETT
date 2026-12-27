# Renderer review · sustained play

Independent graphics and mobile engineering review, 27 December 2026. Baseline `fd7f4b7` on the production branch. The checkout also contained acting and story edits. I inspected the existing [desktop](look/acting/first-look.desk.jpg) and [portrait](look/acting/first-look.phone.jpg) captures, the three original portrait frames in sequence and the [live low-tier picture](look/acting/rail-live.png). I ran focused Node 24.22.3 probes. Browser evidence below comes from [the earlier acting capture](acting.md), build `9004b927facc0542`, seed 1, WPE WebKit 26.5, software rendering on a shared Linux AMD EPYC 9V74 host with four cores of quota. No physical phone, temperature or battery measurements were available.

## What the opening cost

The [record](look/acting/frames.json) at `after["first-look.phone"].sequence` has 165, 143 and 146 draws and 503,131, 342,611 and 370,247 triangles. The camera was Nell's at `nell/look`, 390 × 844 CSS pixels at DPR 2, medium. The clock and Dell's fingertips are readable in all three. The desktop draws were 177, 151 and 158 at 1440 × 900 DPR 1. These are manually stepped images.

The separate low-tier `live.sequence` has 36 updates spanning 85,043 ms for 3.5 seconds of game time. Sort the 35 successive differences of `wallMs` and select ranks 18, 34 and 35. The gaps are 2,422, 3,258 and 3,606 ms at p50, p95 and p99. This demonstrates severe stalls on that host. The 100 ms cap on game updates explains the discrepancy. It cannot establish a phone frame rate. To repeat the capture against a local build, use the environment and browser flags in [the acting log](acting.md) and run `node tools/acting.mjs .cache/graphics-live rail --screen phone --tier low --live --webkit` against port 4181.

## Ten priorities from the baseline, in order of impact

1. **Keep 30 Hz when the browser caps callbacks.** With a synthetic 30 Hz input, [App.tick](../src/play/app.ts) averaged 15 draws per second in the final minute of a three-minute run. The same probe at 60 and 120 Hz produced 60 and 120. Pace by elapsed time. Test the callback loop as well as the [governor](../src/play/govern.ts).
2. **Recover after sustained load.** Feed the governor 60 seconds of 50 ms callbacks and then 900 seconds of 60 Hz callbacks. Skip alternate callbacks when `half` is set and accumulate their time. The baseline ends on low at 0.87 scale and half pace. Allow a trial at full cadence with backoff after a failed trial.
3. **Retire props between lives.** Ten cycles of Kit's heron, wound then pocketed then cleared, created 80 distinct geometries and issued zero disposal events from [Things](../src/play/things.ts), despite eight shop builds. Three 0.188 stores binding state by geometry ID. Count disposals and verify a plateau after actual draws. Object counts alone cannot measure leaked GPU bytes.
4. **Recover every generated image.** [Stage](../src/render/stage.ts) repopulated the surface and tree sheets. The [cloud volume](../src/render/cloud.ts) remained flagged as ready and [waves](../src/render/waves.ts) could skip a repeat of the same timestamp. Invalidate reflection, roof, shadow and exposure history too. The existing [loss check](../tools/pause-check.mjs) verifies the saved question. Compare the picture on a fast restore before the words fallback.
5. **Let light settle in reduced motion.** App held shader time at 12. Stage also used that clock for [lamp fades](../src/render/bounce/bounce.ts) and exposure. Zero elapsed time could keep rebuilding the same intermediate light field. Supply the real presentation step separately.
6. **Forget old reflections.** At low, Stage bypassed [Water.reflect](../src/render/water.ts) while the mirror flag remained 1. A medium-to-low change during rain also left the puddle flag at 1. Reset both on disable and retire unused buffers. Verify with a camera turn across a wet quay.
7. **Keep the latest planning preview.** [Plan.show](../src/play/plan.ts) replaced the strips before checking for superseded work. Delay one cut while a cached preview returns, then check the displayed lengths and disposal of the old strips.
8. **Budget multisampling before increasing resolution.** Medium portrait renders 1,316,640 pixels, slightly more than desktop at DPR 1. With RGBA16F, four bytes of depth, four separate samples and a resolved copy, [the main target](../src/render/post.ts) alone would cost 75.34 MiB. Low at 585 × 1266 without MSAA would cost 8.48 MiB. These are layout estimates. Tiled storage, driver limits and extensions vary. Compare two samples and four on hardware, especially the stepped ceiling lines and clock lettering in the low capture.
9. **Profile the busiest reflection and shadow frames.** The medium rail action reached 516,426 triangles and 166 draws on portrait. The band reached 201,629 triangles and 97 draws at their respective maxima. Time passes separately before reducing character detail. Compare identical camera, seed and outcomes with individual effects disabled.
10. **Measure a whole session.** [The atlas result](19.md) bounds decoded scans. It leaves prop buffers, worker memory, render targets and long-session heat unmeasured. Log five life changes and ten history switches per tier. Include cold and warm first control, frame gaps, long tasks, draws, memory, saves and matching state digests. Flag p95 above 22 ms on primary or 40 ms on reduced as [the brief requires](../directors-book/review.md).

## What changed and how to check it

| Probe | Baseline | Revision |
| --- | --- | --- |
| Synthetic callbacks at 30, 60 and 120 Hz | 15, 60 and 120 draws/s | 30, 60 and 120 draws/s at `dfeb979` |
| Sustained slowdown followed by 900 s at 60 Hz | Low, 0.87 scale, reduced cadence | Medium, full scale and cadence at `dfeb979` |
| Heron, ten cycles, eight shop builds | 0 of 80 geometries disposed | 80 of 80 at `7c64801` |

For the callback probe, create an object inheriting from `App.prototype` under Node with a stub medium stage, `settings.mode = 'stage'`, no outstanding shop jobs, `auto = true`, a counting `step`, a visible document and a no-op `requestAnimationFrame`. Call `tick(1000 + i * 1000 / hz)` for `180 * hz` callbacks. Reset the count at `120 * hz`. This isolates pacing from rendering. The 120 Hz result still warrants a power comparison with a 60 Hz cap.

[Prop tests](../test/prop-lifetime.test.ts) also cover detached brushes, borrowed meshes, and delayed cuts for a token and the planning board. [Renderer tests](../test/renderer-recovery.test.ts) exercise `cac776d` with Three cameras, targets and uniforms and a draw recorder. At an unchanged clock the restore requested all 64 cloud layers, both wave maps, a fresh roof map and every face of an interrupted cube. The tests also check exposure and reflection invalidation, elapsed time for still mode, and rain buffers across tier changes. The old sky stays available through tile 63 of a resize. Tile 64 now causes one draw to the displayed sky instead of two.

All 27 focused checks passed with no skips. The two new test files and their imports also passed TypeScript checking under the project configuration. Repeat the tests from the project root with Node 24.

```sh
node --test --test-concurrency=1 --test-isolation=none --test-reporter=tap \
  test/renderer-recovery.test.ts test/prop-lifetime.test.ts test/sheets.test.ts \
  test/shop.test.ts test/govern.test.ts test/texture-state.test.ts
```

These checks observe draw requests, scheduling and disposal events. The next visual check is a live WebGL loss and return at a wet quay followed by a quality change at the same camera. Actual pixels, driver memory reclamation, sustained device cadence and heat still need measurement.
