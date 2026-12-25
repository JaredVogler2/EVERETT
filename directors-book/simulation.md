# Keeping Bellwether alive

Imagine an evening at Bellwether Cut. A ferry hand can see a pair of boots running along the quay. The person inside those boots has spent an hour trying to get a second signature at the aircraft yard. Someone on the far bank has already decided the runner broke a promise. Build a town in which all three accounts can be sincere, the crossing has one departure time, and tomorrow someone still owes an explanation.

Use the evening in `study/` to learn how three people and three choices can share a moment. The production test is whether that moment still makes sense when you arrive through an entirely different life twenty years later.

## Give each resident a place to be

Keep at least 2,048 individually addressable living residents in the active town at the reference start. Exercise more than thirty years of births, arrivals, departures, changing households, disability, retirement and death. Never reuse a person’s identity. Keep departed people reachable through relationships and records. Make a distinction between moving away, losing contact and dying.

Generate homes, service catchments, ferry routes, firms, jobs and shifts together. Allocate households to affordable homes, then match people to reachable work and care arrangements. Check both directions of the commute against actual departures. Allow shortages and precarious arrangements. Give each mismatch a recognizable consequence, such as missed shifts or an aunt who takes the long bus ride twice a week. An impossible assignment silently counted as filled will corrupt years of results.

Start relationships from encounters. Housemates share expenses, apprentices return to the same bench, carers know the school secretary. Let repeated encounters create familiarity and introductions across groups. Each side keeps its own history of trust, affection, resentment and obligations. Test that the town has both close groups and bridges between them. Sample peripheral residents as well as central ones. A solitary resident should have a routine and a reason to care what happens.

Keep a compact record for every person covering location, household, role, skills, resources, current intentions, commitments, health trajectory and references to memories and ties. Give a person selected at random a credible answer to “Where was I last Tuesday, and who expected me?” Save changes to routines with effective dates and exceptions so later job changes cannot rewrite that Tuesday.

## Let the clock do the work

Run a discrete event simulation in a local worker. Bundle every dependency, asset and rule. Forbid remote services, inference calls, telemetry and network-dependent saves. The phone should be able to finish a life offline after installation.

Schedule wakeups for actual boundaries such as departures, overdue promises, payroll, rent, an incoming message or a health change. Keep a coarse calendar for distant dates and a priority queue for imminent work. Order equal-time items by an explicit phase, stable entity key and sequence. At a contested departure, collect eligible requests from the same snapshot, resolve capacity once, then notify witnesses. Test the tie rule with two people seeking the last berth. Avoid making the lowest persistent ID win every contest.

Use detail where it affects decisions.

- **In the room**, expand movement, speech, interruptions and the few cues a person can attend to.
- **Across town**, process plans at milestones. An unpaid invoice or a broken pickup can wake someone immediately through a channel they actually use.
- **Between encounters**, accumulate predictable changes over elapsed time. Schedule the first threshold crossing that could change a choice. A weekly settlement cannot skip Wednesday’s eviction deadline.

Invalidate stale wakeups with a plan revision. Coalesce duplicate notices while retaining their sources. Promotion to close detail reconstructs the current plan and its history. Merely opening a view must never change a draw, outcome or another person’s schedule. Have the worker yield between bounded batches, accept cancellation at committed boundaries and send only visible changes. Measure queue depth, time per simulated month, peak memory, save growth and input latency on the target phone. Report the hardware and separate accelerated desktop runs from device measurements.

## Give everyone a limited view

Keep world facts, observations, interpretations and recollections separate. Record who could sense an event, who attended to it and what each actually learned. A rumor has a speaker, recipient, delay, confidence and a route back to its source. Two retellings from one source offer little independent corroboration. A character can misremember the hour yet remember the humiliation. Keep the original evidence intact when their interpretation changes.

Render first-person scenes from the current person’s knowledge and surroundings. Restrict action labels, summaries, tooltips and accessibility text to that same view. Test this by changing a hidden motive while holding every visible signal fixed. The player should receive identical options and prose until a signal changes. Preserve important episodes with sensory details, an intention, a cost and an unresolved question. Revisiting an empty bench can recall its former occupant without a narrator explaining the entire chain.

## Make cooperation a gamble

For each decision, build a small feasible set from time, cash, skill, permission and relationships. Include refusal and doing nothing. Estimate likely responses using the actor’s experience of the other party. Weigh immediate needs, risk, obligations, pride and future dealings. Let pressure narrow attention. A former player character continues with their existing commitments, habits and incomplete beliefs whenever control moves elsewhere.

Try a repeated bargaining problem at the aircraft yard. A supervisor can promise to cover a late worker’s ride. Waiting costs the worker the last ferry. Paying for the ride costs the supervisor part of a scarce operating budget. An earlier broken promise changes the worker’s estimate of payment. A prepaid voucher changes the deal again. Run all three cases with the same outside conditions. Look for credible variation across people, including someone who refuses because a ride home cannot restore a missed bedtime. Record the considered alternatives and expected costs for debugging. Keep those traces private.

Represent virtue through what someone notices and does when an alternative is genuinely available. Remember who accepted a cost, what they knew and whether they followed through. Give the player a transferable lesson such as “Ask who is waiting on the other side.” In another life this may make a pause or a question available at a closing gate. The new person must discover the answer through conversation. Test the same lesson where there is nobody waiting, where asking is unwelcome and where the question comes too late. Avoid a universal score or a guaranteed reward.

## Follow a closure through two generations

Give the factory orders, stock, cash, payroll, suppliers and a rule for deciding whether to continue. Track quantities and transfers in integer units. A cancellation can reduce receipts, exhaust credit and force a closure. Settle outstanding pay, contracts and claims explicitly. Persist the shuttered site and the people who remember it.

Create a repeatable scenario in which a closure removes enough riders to put a crossing under review. A reduced timetable can close off an apprenticeship for a carless household years later. Let a cooperative, a new employer or a lift from a neighbor interrupt that chain. Verify that a child who eventually takes a different trade has a real application history, reachable alternatives and a household budget. Preserve conditions under which the crossing survives. The scenario should be able to surprise its author.

A life can end while several commitments remain open. Stop assigning decisions to the deceased, release their future reservations and distribute responsibilities through people and institutions. News reaches survivors at different times. Permit the player to continue as a contemporary or successor. Give them a first morning with their own debts, skills, memories and relationships. Keep other living former selves active and able to disagree with the player.

## Keep a history that can withstand replay

Commit consequential changes as ordered events with stable identities, time, participants, source decisions, affected quantities and links to earlier evidence. Separate enabling conditions from direct transfers and from a witness’s explanation. A path through this record explains how one outcome unfolded. To test whether a different decision would have helped, run the alternative.

When entering an earlier overlap, reconstruct from the nearest prior checkpoint and replay committed events through the selected perspective. On the first divergent action, identify the fork to the player and preserve the original timeline. Share its immutable prefix, then recompute all later decisions from the fork. Future player inputs that no longer fit cannot be replayed as commands. Keep branch-specific memories and lessons from leaking into sibling histories.

Use deterministic random draws keyed by the world seed, process, entity and stable occasion. A new conversation should leave next winter’s weather unchanged. Give genuinely new encounters their own keys. For a comparison, hold outside shocks fixed, change one decision and report the first divergence, subsequent differences and time horizon. Label any conclusion as applying to the simulated conditions. Check several seeds before describing a pattern.

Calibrate on the study’s timetable. Hold the token decision fixed and let the bus leave on schedule. A 6:10 sailing arrives at 6:19, so six commuters can transfer at 6:20. Waiting until 6:14 gets the token holder across by 6:23 and strands the six at the pier. The three train passengers still arrive at the station at 6:30 in both runs. Check the unchanged outcome too. Then let the driver decide autonomously at 6:18. The driver can act on a signal received by then, never on the eventual head count at the pier.

## Make saves trustworthy

Persist the calendar, pending requests, revisions, clocks, identities, relationships, beliefs, event history, lesson state and branch ancestry. Version the storage format, simulation rules, generator and authored content independently. Keep periodic checkpoints and a compact journal of subsequent commits. Retain referenced evidence and life-defining memories when compacting routine activity. Write and verify a new generation before atomically switching the active pointer. Keep a known-good generation and support local export and import. Migrate a copy. If the rules required for continuation are unavailable, preserve the original and offer historical playback wherever the records permit.

Build a fixed-seed acceptance run. Save just before the last ferry, close the app mid-write, restore, and finish the crossing. Compare a canonical state digest with uninterrupted play. Repeat after swapping viewpoints, changing worker batch size and loading a previous save version. Then fork at the ride offer. Confirm one charge per accepted ride, bounded ferry capacity, independent memories and an untouched original branch. Advance through the closure, a death and a successor’s first job. Inspect a random sample of residents the player never met. Their lives should show decisions with consequences that occurred without an audience.
