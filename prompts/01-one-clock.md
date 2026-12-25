# 01 · One clock for every life

Own the simulation at a small enough scale to inspect every causal link. Read the event and attention sections of the simulation guide. Establish the contracts other contributors can trust.

## Build

1. Implement a pure, versioned command processor with stable IDs, integer units, a deterministic event queue, command validation and separate random streams for people, environments and incidental presentation. Keep a reproducible content version and a stable, canonical state summary. No wall clock in decisions.
2. Represent a ferry schedule, one bus, two alternative rides, a scarce seat, clocks, a walking route, attendance and named actors in world data. Resolve simultaneous arrivals once. Treat a promise and a witnessed promise as different records. Events must name their immediate causes and affected people.
3. Connect the greybox to the engine. The boat moves because it departs. A late rider must physically miss a departed boat. Log policies separately from dated outcomes. Ship a text-only replay tool for debugging, with no privileged information in the normal UI.
4. Use the study’s eight outcomes as fixtures. Keep a compatibility scenario for the 18 later shift plans and the full 144 combinations even if you change the story. Make timetable, weather delay, capacity and walk time editable for tests. Remove any hand-coded branch that bypasses the resulting calculations.

## Prove it

Run all eight combinations, equal-minute ties, one-minute misses, empty routes and invalid commands. Change the crossing time alone and demonstrate a computed change. Replay the same log across different frame rates, pause/resume sequences and shuffled input storage order. Require identical world results.

Record the evidence and limitations in PROGRESS.md. Continue with the next open brief without waiting for a review.
