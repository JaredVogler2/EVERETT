# 19 · Measure the time the player waits

Benchmark the full game on its busiest shift. Optimize the worst observed bottleneck. Preserve the number of consequential people and the meaning of the simulation.

## Build

1. Use the dimensions, budgets and measurement rules in directors-book/review.md. Measure cold startup through first meaningful control, warm return, assets by type, queue throughput, frame-time percentiles, stalls, worker messages, saves and memory under consecutive life changes.
2. Profile the worst two scenes and largest comparison search. Align quality settings with measured headroom. Consider spatial partitioning, instancing, batching, lazy local asset loading, texture compression, fewer transparent draws, reflection resolution limits, dirty-region updates, event coalescing and compact typed data where warranted.
3. Budget main-thread time. Stream or cancel long searches, respond to navigation, terminate stale workers, release GPU and audio resources and recover from a cold resume. Verify offline readiness despite deferred loading. Keep save progress unblocked.
4. Play for an extended session and repeat the same authored route under every tier. Compare the same machine, seed, input and camera before and after. Report evidence gaps where real mobile hardware is unavailable. Do not use synthetic desktop results to advertise phone performance.

## Prove it

Show measured before/after numbers and matching state summaries. Check for growing memory through five life changes and ten branch switches. Re-inspect the art after optimizations. Document unresolved misses honestly and make the next narrow performance fix.

Record the evidence and limitations in PROGRESS.md. Continue with the next open brief without waiting for a review.
