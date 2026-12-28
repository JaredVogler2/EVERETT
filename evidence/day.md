# The last seven minutes of the shift

The most revealing failure in these five towns was a machinist who had spent the day at home. At 10.10 pm they suddenly turned up across the water for the last seven minutes of a shift, just in time to catch a launch home. The answer was in a visit to the clinic. The doctor's discharge had overwritten the walk to work and the ferry journey up to bedtime. The remaining minutes of the original shift then became visible again.

[The five days in both versions](day.json) are recorded in minutes from midnight, with place, activity and, if applicable, a witness note. The first failure comes from the independent thirty-year checker on town source `26b46e530fe8`. Each timetable was then regenerated from creation in both revisions. The town source for rules 12 is `b060a68a610b`.

| Seed | Day | Resident | What broke | What happens in the new town |
| --- | --- | --- | --- | --- |
| 69 | 4044 | 2797 | A third birthday cut four minutes out of the school walk | Age at midnight governs the register, boat and minder. The child stays with the minder from 8.10 to 3.00 |
| 77 | 10301 | 3770 | Clinic discharge covered a valid outbound trip | Home at 11.17, out at 12.26, ferry at 12.35, works at 12.45, shift ends at 10.17 pm |
| 78 | 6534 | 2827 | A pilot appeared on a boat before taking the watch | Wait at the shelter, set out at 12.29, on the bridge at 12.30 |
| 85 | 4271 | 2026 | A driver was already on a bus with no run | Stay in the shelter until the 1.15 pm handover at that stop |
| 87 | 3980 | 877 | A sorter turning back ill borrowed two minutes from the walk | Finish the turn at the actual road junction. Bed at 2.24 pm, 23 minutes after leaving the station |

## Repeat

- On `2bb2f75`, `node tools/hostile.ts --only towns --seeds 69,77,78,85,87 --years 30 --jobs 1 --journal .cache/before.jsonl` gives one violation per town. Choose an empty journal when reproducing old failures. The new checks use the same residents and dates.
- `node --test --test-isolation=none test/town/interrupted.test.ts test/town/watches.test.ts test/town/school-boats.test.ts test/town/work-boats.test.ts` passed 22/22 in 90.3 s in this shared Linux environment. [The regression](../test/town/interrupted.test.ts) advances fresh towns to the affected days and also checks preservation of the old birthday on a round trip.
- `node --test --test-name-pattern='export keeps the old crossing' test/pause-vault.test.ts` passed 5/5 in 32.5 s. [Actual older exports](../test/save/gus6.md) retain their checksums and the decisions already taken. The first advance schedules the revised timetable for midnight. It leaves a discontinuity in a day already lived in the old version intact. That is deliberate.
- `node tools/twice.ts` checked [all ten histories](twice12.txt). The old tenth, house 5 after thirty years, no longer distinguished two lives. `node tools/twice.ts --pair 10 --years 12,15,18,20,21,22,23,24,25,26,27,28,29,30` found house 27 in year 23 in the same seed with the same answers. Ruth leaves or holds the gate. The house is empty or occupied respectively. Eight and nine recorded links lead back to the two decisions. The search changes no rules or saved histories.

These are regressions for specific counterexamples. The larger thirty-year census and automated whole lives are separate runs.
