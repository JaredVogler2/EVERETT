# 04 · A town of people with somewhere to be

Build the first persistent population. Preserve the hand-authored cast within the same rules as any other resident. Review the scale and scheduler design in the simulation guide.

## Build

1. Generate at least 2,048 distinct living residents in the reference town. Create households, jobs, skills, affordability, service areas, travel options, acquaintances and conflicts from a seed. Give everyone stable identity, memory and a routine. Use fictional data authored in this repo. Keep a smaller fixture for rapid tests.
2. Move scalable work to a local worker with pause, cancellation, bounded batches, back pressure, a reproducible headless entry and a simple fallback for debugging. Preserve individuals between detailed encounters, distant changes and historical time jumps. Avoid advancing simulated decades during a real-world absence by default.
3. Use agent plans and event-driven movements for daily routines, shortages, births, deaths, moves and changed duties. Make people where you can see them follow the same calendar as those offscreen. Show a missed ride causing a second delay in another district.
4. Expose a developer-only inspector for one selected resident, one edge and one queue. Include a population census with identity and event checks. Keep it separate from the player experience.

## Prove it

Sample 30 residents across households and districts. Reconstruct their whereabouts yesterday. Follow two after promotion to close detail. Compare the same event history in observed and unobserved runs. Show measured queue size, settlement throughput and memory after accelerated years. Count real identities and decisions, not decorative meshes.

Record the evidence and limitations in PROGRESS.md. Continue with the next open brief without waiting for a review.
