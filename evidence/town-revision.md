# Taking turns on the Cut

Independent game design and simulation review, 27 December 2026. These are synthetic runs under Node 24 on a shared Linux host. They say nothing about the frame rate on a phone.

## Rules 7 · the change of watches

I compared the original town at `b1b7978` with rules 7 at `4c13e06`, town and works source fingerprint `0679764289d7`. The measurements through [the rules 7 test commands](#repeating-the-checks) refer to that version. The [rules 8 review](#what-somebody-could-know-under-rules-8) follows those commands.

## Who brings the boat back

The old roster made the same person responsible for almost every waking hour of a boat. It also left the launch without a morning crew for the trip remembered at seven minutes past seven. The first register of town 7 had nine residents working shifts longer than twelve hours. Bram Tull was on from 10 am until 11.30 pm. By year ten it was Philippa Birdsall's turn.

The weekday ferry comes in at 12.29 pm and goes back at 12.35. The relief waits on the landing. Nell and Tolly take over at 12.30, with the morning crew free to go home. The launch changes hands at two. Bram still has the last trip of the evening. The weekend bus drivers split their day too.

| Crew | First watch | Second watch |
| --- | --- | --- |
| Weekday ferry pilot and deckhand | 06:15–12:30 | 12:30–19:50 |
| Weekday launch | 06:00–14:00 | 14:00–23:00 |
| Weekend ferry | 07:50–18:40 | |
| Weekend buses | 06:30–13:30 | 13:15–20:30 |

An empty morning job can no longer be filled by someone taking the afternoon job. A quarterly payroll review cannot quietly bring the ferry back after a bridge has replaced it. A substitute comes from the other crew, has to be free of travel and care duties, able to walk down, and able to get ten hours between watches. The inspector says when they are standing in. In a forced absence on Monday night, the pilot who finished at eleven could no longer be called back for the first ferry on Tuesday. The answer was the same after reopening the save and asking two months later.

The payroll and the landings give different answers. In 361 monthly snapshots of town 7, 3,234 of 3,249 posts had somebody in the job, seven had somebody waiting to start and eight were vacant. No post went unstaffed on two consecutive checks. I then sampled one weekday and one weekend day per month for 30 years. Ten minutes inside the start and end of 2,880 watches, the same regular was there 2,840 times, a relief hand 36 times and nobody four times. No check found two people at the wheel. The sample covers 720 days in thirty years.

The four gaps were all on the late launch. I checked both ends of the 10.10 pm and 10.30 pm sailings on those dates. Eight scheduled legs still account for 34 passenger trips despite having no pilot on record.

| Month and day number | Why the register was empty | Riders each way | Trained job seeker tested in a separate copy |
| --- | --- | --- | --- |
| 14 · 710 | Tove Brightwell had accepted but had yet to start. The weekend pilot post had no incumbent. | 1, 0 | Rosamund Wilcox, 864 |
| 85 · 2869 | Kerensa Doucet was due to start. Quill Zelaya was already standing in for Nell, who was sick. | 0, 7 | Olena Elmahdi, 1650 |
| 158 · 5088 | Kerensa had a broken wrist. Quill would have only eight hours and fifty minutes before Saturday duty. | 0, 12 | Jovan Peralta, 3193 |
| 255 · 8041 | Kerensa was ill in bed from 8.39 am. Esi Garrity was free, but the relief list had been made at 3.59 am. | 2, 12 | Henrike Melancon, 176 |

For each row I copied the town at `day * DAY - 1`, the previous night. The named job seeker had the boat skill, no job pending, no care duty, no journey or illness in the way and passed the hiring and walking checks. In the copy I issued a `hire` for the crossing's `launchman` post, at the existing wage and hours. Each worked 2 pm to 11 pm and the departure times and passenger counts were unchanged that day. That order replaces the permanent or incoming pilot and requires advance knowledge of the gap. It cannot count as a day of voluntary relief in the original town. Rechecking the unaltered town after thirty years gave `530eeb7e8a61a80f`.

**Remaining limit.** The public timetable still governs the journeys of passengers. A vacancy or absence with no assigned substitute leaves an empty wheel in the daily record. It does not cancel a crossing, change the fare income or award overtime. A later call to the reserve or a voluntary substitute from outside the crossing would need its own dated decision.

## Whose Saturday it is

The earlier count of 28 couples in year ten of town 7 counted both ends of a relationship. There were 14 pairs living apart. The oldest had been together for 238 days. All 14 had time set aside to look for a place. One pair had two appointments. Three more entries concerned people already living together. Other seeds produced as many as three visits for a single pair. An unsuccessful search could also run out of retries.

The first appointment still follows a courtship of roughly two to sixteen months. Both partners now show the same plan. A birthday cannot book a second one. A failed search keeps a Saturday ten weeks later, and leaving or parting cancels it. The household has to fit, jobs have to be reachable, and children cannot be cut off from school. Making the same vacant home affordable in one copy and unaffordable in the other sends one pair to a new front door and the other back to the diary. Counting every couple in two houses as a failure would have erased that distinction.

There is a date worth looking up in the ordinary town without any player orders. Two years into seed 7, Nell Tarrant, 54, and Bram Tull, 64, have agreed to go house hunting on Saturday, November 10 at 9.22 am. They are one of twelve couples keeping separate addresses that October. All twelve have dates. Another 510 pairs share an address.

When you first play either person, they can think of the other over breakfast. The date and name come from their diary. “I’d like two keys to the same door.” An early version checked the time down to the minute and missed the reminder because breakfast came before the appointment hour. The test now follows a returning resident through three mornings. The thought appears only at breakfast on the Saturday a week before the visit. Hiding this thought in a second pass leaves the question, available actions and world digest unchanged.

Remembering somebody is different from still working with them. The old year-ten register included 1,140 outdated neighbour labels, 598 colleague labels and 141 housemate labels among 22,654 directed ties. The new register presents 1,918 of 22,256 connections as former relationships and retains trust, warmth, strain and the last meeting. No stale current label remained in the year-ten or year-thirty sample. The change of label itself does not alter a friendship score.

| Town 7 | Rules 6, year 10 | Rules 7, year 10 | Rules 6, year 30 | Rules 7, year 30 |
| --- | ---: | ---: | ---: | ---: |
| Residents | 2,177 | 2,163 | 2,075 | 2,033 |
| Pairs living apart | 14 | 12 | 11 | 8 |
| Pairs without an appointment | 0 | 0 | 0 | 0 |

Changing the available jobs changes who gets hired, who moves and who meets whom. Different outcomes after a decade cannot be attributed to the appointment change alone.

The [older thirty-year census](04-town-7.txt) gives a useful comparison. The revised town has 4,706 distinct residents over its lifetime, 1,143 people working in year thirty, 154 looking for work, six sailings and an open works. The ledger balances to the cent. There are 2,586 entries pending in the diary and the town reports 10,067,210 bytes for tables, logs and diary.

| Town 7 over thirty years | Rules 6 | Rules 7 |
| --- | ---: | ---: |
| Births | 789 | 763 |
| Deaths | 580 | 592 |
| Arrival events | 1,060 | 1,086 |
| Departure events | 1,239 | 1,264 |
| House moves | 1,919 | 2,057 |
| Hires | 4,495 | 4,539 |
| New partnerships | 633 | 658 |
| Partings | 279 | 295 |

One arrival or departure can include a whole family. To estimate net migration in people, subtract births and add deaths to the change in population. On that basis the earlier town lost 265 people to migration and the revised one lost 269. The other 38 of the 42 fewer residents in year thirty came from fewer births and more deaths.

As a cross-check I compared the first four thirty-year runs with [the earlier register](18-towns.txt). Town 1 fell from 1,876 to 1,793 residents and ended with a closed works and four sailings. Town 2 went from 1,963 to 1,951, town 3 from 1,931 to 1,941 and town 4 from 1,974 to 1,958. The works was open in those three. All four passed the town invariants. Four samples are too few to infer a general decline.

I picked 30 people at even intervals through town 7's register in year two. I compared their complete routines on Thursday, and four times on that Thursday and one 364 days earlier. Twenty-eight people got a different job. Every answer about the two days stayed the same after another 200 days.

## How news reaches the other bank

The [earlier account of how a rumor travels](05.md) overstated the guarantee of a meeting. I checked seed 7 under rules 7 against the independent run of `watch` in `test/hostile/laws.ts`. It reached the same year-thirty digest, `530eeb7e8a61a80f`, with 51,978 events and no failures of its asserted rules. The proximity counts below are observations. A clean run does not certify that people met.

The checker compares each resident's retained beliefs with the previous day's snapshot across all 10,950 days, counting repeat reports of the same fact separately. On days 0, 23, 46 and so on through 345 of each 365-day year, it also looks up people's whereabouts. That gives 480 sampled days. Beliefs forgotten or overwritten before the next snapshot may be absent.

- **Secondhand reports.** For 3,285 sampled reports with a named source, the checker asked where both people were at the recorded minute. They shared a named spot 2,123 times. They occupied different spots 1,162 times, including 739 across the water. At least one person was sleeping 1,363 times and away six times. These categories overlap. A shared district does not establish a conversation. A call could cross the water and a message could wait until morning. The town records neither a medium nor a later reading time, so it cannot establish that either happened.
- **Direct reports.** For beliefs with source zero, a known event location and a resident absent from the event's participant list, the checker looked one minute before the event. Sixty of 134 reports placed the resident at that spot and 74 elsewhere. Fourteen involved a sleeping resident. The one-minute offset leaves room for an arrival. Also, `news` in `src/core/town/talk.ts` includes eligible household members among the people given direct knowledge. The inspector now says “no teller recorded” for these entries.
- **A meeting the player can see.** The rumor scene in `src/content/cases.ts` seats the questioner at the shelter. That scene asserts a physical encounter. The resident's earlier line “I had it from” identifies the source, leaving the earlier conversation's location open. The explicit `tell` command logs the speaker's home district via `spotOf`. That field cannot verify who was present at the shelter. The 30-year sample runs without authored scenes or player orders, so it does not count or validate those encounters.

Reproduce the sample with `node tools/hostile.ts --only towns --seeds 7 --years 30 --jobs 1 --journal .cache/town-7-audit.jsonl`. The journal entry's `counts` includes the whereabouts checks. The script calls a matching spot “told face to face” and a direct record “saw”. Both labels need the qualifications above.

This issue also appears across the first eight runs. Of 23,233 sampled secondhand reports, 8,330 involved people in different places and 9,481 involved at least one sleeper. A rule that discarded every such message would change relationships as well as the stories people hear. A future fix needs to distinguish a meeting, a remote report waiting to be read and a household notification. It must preserve what earlier saves actually recorded.

I measured the cost of checking locations separately, with two copies of town 7 at the end of year one. Both advanced through 365 days, stopping at noon each day, then to 10 am on the anniversary. On the shared host, the control took 2.00 CPU seconds. Asking the single-resident inspector about 32 people at each noon took 4.74 CPU seconds total. Both copies had digest `19c98592b6fa7f43`. This is one timing sample. It suggests sharing a day's reconstructed schedule across all queries.

## Older towns

The saved day's original roster remains available by date. The first advance changes the contracts once and advertises missing posts. A new hand has to apply. The former crew keeps its old hours in the part of the diary already lived. A closed crossing stays closed. Old duplicate visits are reduced to the first one and any pair whose visit was lost gets a new Saturday.

I loaded packed towns made with `b1b7978` at seed 7, both on the first morning and ten years later. Original checksums survived unpacking, copying and repacking. I checked a previous Wednesday against the original and compared an advance in small slices with a save and reload after 120 of 180 days. Both continuations agreed and the household invariant checks passed.

In the ten-year save, the appointment register fell from 18 entries to 14. After 180 days the early and weekend ferry jobs were both empty. The morning pilot had left for a job up the line and the weekend pilot had quit because of the baby. One replacement had begun by day 190 and the other had accepted. Both were working by day 200 and still employed a year after the change.

| Starting age | Original town digest | Digest after 180 more days |
| --- | --- | --- |
| First morning | `345cafb298b2a5d5` | `65be0eddc0957df6` |
| Ten years | `e47844c49ad9199d` | `b44b9a38f6c8dff2` |

I also played the original game from Nell on seed 7, taking the suggested action 66 times to reach `dell2/count`. The new game accepted the saved checkpoint under its original checksum `39c6cbe7f0f5f472`. A fresh save and reload at that point gave the same result as continuing directly. After 25 more answers the two copies were both at `pim2/round#2`, digest `ff4e485fff98c933`. Without a checkpoint, replaying the original answers still reached `dell2/count` in this run, but the underlying town differed because it had lived the whole time under the new rules.

## What changed down the road

The old examples could no longer be assumed to hold under a different roster. I kept the swings in town 14, selected nine new comparisons from simulated histories and checked each cause against the other town. The longest thread ran to 24 rows. Of 110 adjacent links, 108 shared a word connecting the two lines. These are regression examples. A player's own comparisons come from their history.

In town 13, Nell waits, Kit gives Jo the token and Ruth leaves at 6.20. Teo catches his train. His brother Ivo comes to live near him. Years later Ivo and Astley put a new roof on 31 Marsh Row. Nirmala Juarez takes the house. Sven Kowalczyk takes 13 Reed Lane instead and later gets a job at the works as a machinist. When another machinist is needed, nobody comes forward. The harbor watch's skiff engine is late. Notice is given. Rafael Tavares eventually boards the low windows.

The comparison twenty years on has 17 rows. Twelve follow recorded causes all the way back to Ruth's decision. All twelve occurred only on that side. The other five show the opening and groups of workers who lost their jobs. If Ruth holds the bus, the sign still says ASTLEY ESTATES, but 61 people work there. Ari is an electrician. Ivo never came. That outcome depends on the town and the other answers given that evening.

| Town | Year | Decision changed | Difference visible at the same address | Events on the recorded path |
| --- | ---: | --- | --- | ---: |
| 13 | 20 | Ruth holds | Boarded works or open works | 12 |
| 1 | 20 | Kit keeps | Works on offer or boarded | 17 |
| 2 | 25 | Nell sails | Mishra Hair or Duplessis Flowers | 11 |
| 14 | 30 | Nell sails | Swings or rough grass | 4 |
| 1 | 16 | Ruth holds | Union kitchen in use or empty | 14 |
| 2 | 30 | Ruth holds | A second bench at the square for Alma Vo or just the one for Wanda Kaczmarek | 10 |
| 1 | 30 | Kit keeps | Bonheur Books open or Otieno Books for rent | 13 |
| 1 | 25 | Ruth holds | A ramp at the front of house 11 or none | 11 |
| 1 | 30 | Ruth holds | House 9 lived in or boarded | 14 |
| 3 | 16 | Ruth holds | House 12 empty or lived in | 14 and 7 on the other side |

The written comparison used to pick the first plaque at the square. That would have described Wanda's bench twice and left Alma out. It also named the occupants at house 11 without mentioning the ramp. The revised comparison checks the additions on each side. An absent plaque can now be distinguished from a square without any benches. A second check found that the text described the empty kitchen as being for rent. In the year sixteen example the kitchen is simply empty. In the year thirty example the shop on Front Street really is on offer.

## Repeating the checks

The four test files below passed all 25 cases in one serial run with Node 24.22.3. Their combined 1,210 seconds of wall time included heavy contention from other work.

```
node tools/census.ts --seed 7 --years 2 --watches --pairs
node tools/census.ts --seed 7 --years 2 --who 1 --sample 30 --on thu
node tools/census.ts --seed 7 --years 10 --pairs
node tools/census.ts --seed 7 --years 30
node tools/census.ts --seed 7 --years 30 --watches --pairs
node --test --test-isolation=none --test-concurrency=1 --test-reporter=tap test/looking-together.test.ts test/town/watches.test.ts test/town/orders.test.ts test/town/boats.test.ts
```

To inspect other histories, `node tools/twice.ts --look 13 --years 20` compares all eight evenings in town 13 at the same age. For the saved examples and the text drawn from them, use the rules 7 revision containing this report. The first eight Loom tests passed in 3,349 seconds, including all ten threads, the plaque, the ramp, reopening a branch and interrupting a comparison. The ninth test covering the empty kitchen was added after that run began. Its result and the two other files below were still pending at this checkpoint.

```
node --test --test-isolation=none --test-concurrency=1 --test-reporter=tap test/loom.test.ts
node --test --test-isolation=none --test-concurrency=1 --test-reporter=tap test/came-seen.test.ts
node --test --test-isolation=none --test-concurrency=1 --test-reporter=tap test/unravel.test.ts
```

## What somebody could know under rules 8

This review uses the town and works fingerprint `4c9061800ccc`. The cost of changing how news travels reaches beyond a change of wording. Hearing a report alters a relationship. The next person offered a job, a room or a seat at somebody’s table can therefore change too.

Two small tests caught problems in the comparisons themselves.

- On the first morning I sold the works to Astley in one copy of the small town 7. The headcount was exactly the same in both histories. The old comparison gave the same count on both sides. Now each side also gives the name on its sign.
- In two copies of the small town, Ari left his job. In one, Bram left his too. Ari still lived at the same address, and the comparison used to add that he did the same work. Neither copy had a job for him. The comparison now stops at the address. For Bram, the difference in work was visible the next day. Asking about that day five years later used to lose his line because he had passed retirement age. His age is now calculated at the time shown.

Both checks passed with `node --test --test-isolation=none --test-concurrency=1 --test-reporter=tap --test-name-pattern='same workers|uses the age' test/loom.test.ts`.

On the reporting side I repeated `node tools/census.ts --seed 7 --years 2 --who 1 --sample 30 --on thu`. Nell had received notice of her partnership with Bram at 10:42 am on Saturday, November 4. Her entry now says how she learned it. The inspector distinguishes notices, phone calls and conversations in the same place. An older entry without that information can still name a teller if one was recorded. The thirty residents' sampled accounts agreed again after another two hundred days.

## Two questions Gus could no longer answer

I played town 7 from Gus's first morning, gave away a token, showed Dell how to hold the other side and went to the kitchen on payday. I asked Kit first and agreed to put the ride home in writing. Both choices had reached the town register. Going back to the first one through the register threw an exception in `tiedAt`. We had eight places to go back to and ten decisions that could lead there.

The return to the stores hatch puts Gus on one side with the work order and Dell behind the counter. The ride is decided between Kit and Gus at the kitchen table. Each question uses the alternatives available then. A reconstruction at the works now consults the number of working bays on that date. Dell can still have the band together in Four. A minute across midnight is yesterday, and a memory from October can no longer say “this month” on November 1.

For an import check I played those answers in `711053c` on rules 7. From Gus's first scene I chose `none` for the ride and `dell` for the extra pair of hands. On payday I chose `crew`, asked Kit first and chose `give`. I took the suggested answer everywhere else. After 30 actions I saved at `gus3/key`.

- The original digest was `1d37be9cd2b4d135`. Rules 8 accepted the stored scene boundary under its original checksum `e08fcc3d74b7d96e`. The two questions still offered `if.stay` and `if.me` at the counter, and `if.no` at the table. When Gus held it herself the works looked the same. Declining the ride gave a different result. I checked the new choice in each replay and the unchanged original.
- Opening just the answers also reached `gus3/key` with the same choices. A stored checkpoint carries forward the earlier history. Playing the answers again from the beginning uses the new rules throughout. The first route now has digest `3b6f673db57cee02`, the second `1263c52a3a33c754`. I put each away and opened it again with its new checkpoint. Each matched its own result.
- There are two times to keep straight here. The town recorded orders at the start of each staged day. The scene kept the time of the question itself. On Saturday those times were 7:20 and 8:07 am. On payday they were 7:50 am and 1:45 pm. The return to the question uses the scene time. The underlying simulation still groups the orders at the earlier time.

## The boards below the Astley sign

In town 1 I let Nell wait and Ruth hold the bus. Twenty years after Kit gave away the token, the works were for rent. When he kept it, the works had boards over the windows. Both signs said ASTLEY ESTATES. The old comparison treated both as shut and could tell somebody that the place was unchanged. The revised comparison distinguishes an offer to let, boards, and an empty building. This pair fails the stricter test for a thread made entirely of events unique to one history. It cannot count toward the ten examples of an unbroken chain.

The same distinction matters at the playground. Rough grass where no playground has ever stood, a playground under construction and a site where the swings were taken down each have a different entry. The first year of a new playground used to get rounded up. A pair of swings put up yesterday now reads “less than a year old”. I checked the wording for these states with controlled variations of a place record in the small town.

All six focused checks below passed together in 499 seconds of wall time. For Gus the check goes on to her next scene, returns to each decision, plays the alternative, reads the answer in the new history and verifies the whole original save and digest. The Theatre check uses the actual scenery in memory to check seat positions, lines of sight and reach. It does not measure picture quality or phone performance.

```sh
node --test --test-isolation=none --test-concurrency=1 --test-reporter=tap --test-name-pattern='Gus can be asked again|the time between two things|boards over the windows|a new playground|same workers|uses the age' test/unravel.test.ts test/loom.test.ts
```

## What the comparison can say about that day

I arranged for Ivo to arrive one day later in the second history. A player looking back at the first day used to read “Ivo never came.” He was due the next morning. The line now reads “Ivo isn’t in town.” I advanced the second town past his arrival and turned back to the first day. The wording remained true of that page.

A line about Bram getting work also used to hide what stayed the same for Ari. The comparison now checks both residence records at the time on the page. It compares the home identifier and displayed address, and looks up the role and employer on both sides before mentioning shared work. If the only shared fact it can verify is that a person lives in Bellwether, it says that. The job, address and age all come from the date under discussion.

Finally, I compared two boarded buildings under different ownership, and two empty shops with different signs. Two copies of “It’s boarded up” or “It’s for rent” hid the difference. The comparison reads the signs now. The two histories can agree on the boards and disagree on the name. This change also covers a sign that is missing on just one side.

All three failures appeared on rules 8 before the text change at `cc32cae`. The two neighboring checks passed. After the change all five passed in 44 seconds on the shared host.

```sh
node --test --test-isolation=none --test-concurrency=1 --test-reporter=tap --test-name-pattern='different sign on two|uses the age|who is in town|the same workers|boards over the windows' test/loom.test.ts
```

## Ten different addresses under rules 8

In town 8, Nell holds the boat and Kit gives Jo the token. Ruth leaves at 6.20. Teo catches his train. His brother Ivo moves down. Etta is born. Ten years later she and two other Lisks leave 109 Wall End. The next family takes that address. A succession of three moves involves 56 North Front Street, 47 Yard Cottages and 3 Lamp Walk. When the works opens under new management, the record leads back through those moves and that train. Twenty years on, 22 people work at Northwater Air. Had Ruth held the bus, the cooperative’s sign would be over boarded windows.

I counted the ten records along that route separately from the eight other entries in the same picture. For instance, a plane taken away unfinished helps show what the works has been through. It does not establish a link to Ruth. Three neighbors among 85 pairs of consecutive lines across the ten stories lack a shared word. Every step on the recorded route has a direct cause in the next step.

| Town | Year | One change | What the two records show | Exclusive events |
| --- | ---: | --- | --- | ---: |
| 8 | 20 | Ruth holds | Northwater Air employs 22, or the cooperative is boarded up | 10 |
| 1 | 21 | Kit keeps | House 25 is empty, or Dmitri Underhill lives there | 10 |
| 14 | 20 | Nell sails | Rooms over the bait shop are empty, or Kit and Ines live there | 11 |
| 14 | 30 | Nell sails | Three swings at the square or rough grass | 4 |
| 1 | 18 | Ruth holds | Union kitchen open or empty for a year | 14 |
| 8 | 21 | Ruth holds | Two benches common to both, a third for Konrad Oyelaran in just one | 8 |
| 2 | 23 | Ruth holds | A notice to let under Truong Hats or Ueda Hats | 11 in each |
| 8 | 18 | Ruth holds | 73 Cooper’s Rise empty in both, with the ramp in just one | 4 |
| 2 | 25 | Ruth holds | Jo’s rooms on Front Street empty or occupied | 10 |
| 2 | 30 | Ruth holds | House 5 empty or home to three people | 12 in each |

I looked for these cases by replaying evenings one answer apart and inspecting earlier years of the same histories. To check the candidates I returned to the exact year in each case. I used 16 stored histories from source `4c9061800ccc` and ran four to the required date with `70d0305ecec4`. On the same twenty histories I applied both the earlier comparison from `f1f987c` and the corrected one from `4130b19`. All ten paths had the same lengths under both comparisons. I checked every event for an explicit link and for absence in the other town. Every path includes at least one person outside the cast. I checked the two-sided examples in both directions. Each report has a verified common fact and different opening lines. The longest line in those reports is 66 characters.

A second check reopened the exact years for the works and the playground and ran the Loom, its return to Ruth, the two-sided place records and the track in both directions. It also compared the third plaque and the ramp. All four checks passed. The two sets of pages measured 93,664 and 16,321 characters as JSON, below the limit of 130,000. The plate scrolls in the browser. This check measures the data sent to it. At the time of the check, the town recorded house 14 as `oak` and the comparison named its ramp. The scene had no dedicated camera or matching piece for that house. A picture of the ramp still needs independent inspection.

The answers for each evening are in `TWICE` in `src/content/came.ts`. The place records are in `SEEN` in `test/came-seen.test.ts`. The latter now keeps only the pair being checked. The narrative test reads the first side of every thread and creates the second side when the player follows it. The full two-sided test still starts each town from scratch. To repeat the checks on the current sources, run `node tools/twice.ts` or the three test commands above. In the earlier rules 7 check, all eight original Loom checks and both place tests passed. The extra kitchen check was added after that Loom run.

## Moving the two-night window

I compared `6740114` and `7092666` under Node 24 on the shared Linux host. The new crew index is append-only like the job log. A settled day can lend two nights to the next day if nobody carried a journey, missed shift or night away into the older of the two. Guesses about tomorrow are still thrown out when the town changes. `node --test test/town/window.test.ts` compares whole days in both directions with a fresh observer, through small-boat, ferry and save changes.

Across the two revisions I compared seed 7 through year 30, 19 through year 5 and 83 through year 10 at years 0, 1, 2, 5, 10, 20 and 30 where applicable. I packed and reopened both at year 2. At each stop and again in reverse order I asked for sailings at offsets +1, 0, −1, −2, +3, +5, +6, −8, +9, −100 and −300 days from the anniversary, skipping dates before the start. On each date I also asked about the wheelhouse at minute 413 and 1019, the ferry at 697, the launch at 616 and 1162 and the bus at 1081. All 322 run lists, 1,932 answers covering 3,352 appearances and all town digests matched.

With the two town modules in one Node process I warmed each on two years in seed 1. I then alternated order for three pairs of ten-year advances in each of seeds 7, 21, 81 and 19. Total process CPU over twelve trials per build went from 66,116 to 53,746 ms, including creation and digest. Every paired result matched. These are host CPU times under contention.

The new code reproduced the **four missing watches** in seed 7. `node tools/census.ts --seed 7 --years 30 --watches --pairs --sample 30 --whole` still found the gaps above. A full 30-year advance ended at `74f555e57d107723`. The speedup leaves the question of who actually took out those boats open.

## Rules 13 · The last launch

The published timetable is an offer. A ticket on it no longer guarantees a crossing. On weekdays when the 10.10 and 10.30 pm trips are advertised, the morning roster stands, with a second chance to call the spare at 1 pm for the 2 pm watch. The spare has to be in town and free under the existing duty, travel, care and rest rules. A later absence can still tie up the launch. The same pilot has to take the boat out and bring it back. The public timetable stays up for tomorrow.

The change is in `src/core/town/{day,cross,index,codes,state}.ts` and `src/core/world.ts`. The county still counts once a month. On those dates the dawn estimate for the launch and the connecting bus is settled in the **same** slot at dispatch. Earlier entries and the order of the journeys don't move. The cancellation and affected fares get linked notices on a counting day. On other days the dated routines, departures from town and absences still reconstruct the sailing list, journeys and places people slept. There is no new recurring salary or permanent hire. This check is for the late launch. It doesn't decide who can cover an interruption after casting off.

### Following a fare

On day 430 in seed 7 there was one passenger, 2189. In a copy I sent Bram away at four in the afternoon. The boat disappeared but the passenger still sailed. Once boarding was fixed the passenger appeared at home on the opposite bank. The traveller had been at the lamp tower. The shelter was only being used after a shift. The test now requires a wait at the landing at 10.10 pm, sleep in the shelter on both sides of midnight, zero passengers carried and one left behind. The missed fare leads to the notice on the landing and back to Bram's absence. Reopening at the pier and just after the call and advancing three events at a time agree with uninterrupted play.

### Following the crew

The monthly sample in seed 7 found the same vacancies on days 710, 2869 and 5088. The launch stayed tied up on all three dates. On day 8041 a spare took the second watch. Checking every leg then found eight more discrepancies. Seven injured pilots stayed at work on a moored launch as if already at sea. On day 2854, pilot 2224 left town at 5.15 pm for another job. Seven passengers were still counted on the return. The launch now checks that the pilot is still in town, using the dated household records. A later homecoming cannot change the answer.

On the repeat, of **13,562 scheduled legs**, 132 stayed tied up and 13,430 sailed, including 242 under relief. All **69,207 passenger trips** matched the manifest. On every sailing the same pilot was recorded working at departure and the last minute afloat on both legs. On the 720 days sampled separately, none of the 2,880 watches had two pilots. The three empty late watches operated zero sailings. After 200 days and 23 job changes all 30 sampled biographies still gave the same answers. Digest at 10 am on the thirtieth anniversary was `f0fbd6acdfd9e591`.

```sh
node --test test/town/dispatch.test.ts test/town/interrupted.test.ts test/town/watches.test.ts test/town/window.test.ts
node tools/census.ts --seed 7 --years 30 --watches --launches --pairs --sample 30 --whole
node --test test/pause-vault.test.ts
```

The 22 focused tests passed together on Node 24.22.3. The old [Gus exports](../test/save/gus6.md) now include an actual rules 12 save. All six read, forked and reopened against the original checkpoints. The migration keeps past trips and the imported day as lived. The next full day is the first subject to the launch check.

## Counting the weekly board

A pilot can call in sick the evening after the November vote. A test took that notice for the implementation of the vote, and the thirty-year census counted the cancellation as a permanent reduction. Both read the word “timetable” in the event log.

Now the census compares successive weekly boards, one departure at a time. It counts every departure lost or restored when the crossing itself changes. The test checks the date and cause of the January change, checks the old service one minute before, and looks up the running time on both sides of the vote. A separate test sends both pilots home for the evening.

| Rules 13, 30 years | Old cuts | Cuts on the board | Restored | Final departures | Living |
| --- | ---: | ---: | ---: | ---: | ---: |
| 7 | 6 | 4 | 3 | 6 | 2,018 |
| 19 | 4 | 4 | 1 | 4 | 1,816 |

Both towns start with seven. The other counts and the works history matched each time. No rule, record or player history changed. These numbers measure the published service. For how many trips actually sailed use `--launches`.

```sh
node --test test/town/boats.test.ts test/town/dispatch.test.ts
node tools/census.ts --seeds 7 --years 30
node tools/census.ts --seeds 19 --years 30
```

The twelve crossing and dispatch tests passed together. The added whole-service check passed separately on Node 24.22.3.

## The last launch, four towns

28 December 2026, Node 24.22.3, rules 13. On a fresh copy of each town the census looked up everyone ever assigned to the crossing. For every scheduled pair of late trips it compared the person working the wheel at departure and a minute before arrival, in both directions. It checked the number of journeys naming each leg against the passenger counts. A cancelled pair may carry nobody. A sailing pair needs one common pilot in all four observations.

| Seed | Scheduled legs | Tied up | Relief legs | Passenger trips | Faults | 30-year town |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 642 | 8 | 0 | 201 | 0 | `ab6fb87814f767db` |
| 7 | 13,562 | 132 | 242 | 69,207 | 0 | `f0fbd6acdfd9e591` |
| 19 | 642 | 0 | 8 | 0 | 0 | `b194316ceaf0824c` |
| 81 | 1,162 | 0 | 16 | 53 | 0 | `fad1e1c177c38cc0` |

```sh
for seed in 1 7 19 81
do
  node tools/census.ts --seed "$seed" --years 30 --watches --launches
done
```

The count covers the last launch in those four histories. A full year without a late service contributes no observations, as happens after some changes in the crossing. The separate watch sample can still find a vacant shift on days when the launch stayed tied up.

## The morning roll call · 28 December

A person with an ordinary day on the town side and no crossing in any row can usually be omitted from seat allocation. A late trip to see somebody is the exception. If service is on call today or any day in the retained window, look at everybody. A visitor may be on the other side in the morning. Otherwise take the sorted union of **all** non-quiet rows to date, keep looking up the applicable row at the requested date and honour last night's passengers. Sorting by person preserves the ordering at a full boat. The index belongs to the in-memory routine log. It grows as people move and change jobs and rebuilds from the rows of a loaded town. No change of rules or save format.

```sh
mkdir -p .cache/before
git archive 53f9bc7 src package.json | tar -x -C .cache/before
node tools/roll-call.ts --before .cache/before
node --test --test-isolation=none --test-concurrency=1 test/town/window.test.ts test/town/boats.test.ts test/town/work-boats.test.ts test/town/school-boats.test.ts test/town/dispatch.test.ts test/town/watches.test.ts
```

33/33 transport tests passed, including the reconstructed window across a move and a load. Two separate comparisons matched the old implementation in all 12 paired advances of five years in each run, alternating which ran first. Three seed 11 pairs, then seeds 1, 7, 19, 63, 102, 132, 4, 77, 111 with Bram called away on day 3 after looking at the departures. Compared final population and digest in every case. On the absence runs compared trips, manifests, launch attendance and Bram's whereabouts on 11 dates, including a forecast beyond the stopping point.

Node 24.22.3, Linux virtual AMD EPYC 9V74, four CPUs of quota shared with other tests. Omit the first two seed 11 pairs as warmup. Mean process CPU milliseconds per advance, including garbage collection, went from 2551.5 to 2200.7 in the trial (9/10 faster) and from 2819.5 to 2283.5 on the repeat with the checked-in driver (8/10 faster). Substantial spread, including regressions at seed 63 in the first and seeds 19 and 132 in the second. These figures describe the process's work. The wall-time budget in `test/town/time.test.ts` remains a separate check.

## Ten addresses checked again under rules 13

`node tools/twice.ts` caught one obsolete example. In town 14, year 20,
sailing instead of waiting left the rooms above the bait shop in use both
ways. Neither record supplied the old chain. Kept town 14 for the swings
and looked for an actual pair at the same address. The new third entry
changes the fare in town 19. Only the example changed. No event, rate or
rule of the town changed to make this work.

| No. | Town | Year | First three answers | Change | First history / other history | Exclusive links in each history, counted as events |
| ---: | ---: | ---: | --- | --- | --- | ---: |
| 1 | 8 | 20 | wait give leave | Ruth holds | Northwater Air / boarded cooperative | 10 / 0 |
| 2 | 1 | 21 | wait give leave | Kit keeps | House 25 empty / occupied | 10 / 0 |
| 3 | 19 | 29 | wait give hold | Kit keeps | Rooms above bait shop empty / occupied | 15 / 0 |
| 4 | 14 | 30 | wait give hold | Nell sails | Swings at the square / no play lot | 4 / 0 |
| 5 | 1 | 18 | wait keep leave | Ruth holds | Union kitchen used / empty | 14 / 0 |
| 6 | 8 | 21 | wait give leave | Ruth holds | Third bench for Konrad Oyelaran / two benches | 8 / 0 |
| 7 | 2 | 23 | sail give leave | Ruth holds | Truong Hats / Ueda Hats, both offered | 11 / 11 |
| 8 | 8 | 18 | wait give leave | Ruth holds | House 14 empty with ramp / empty without it | 4 / 0 |
| 9 | 2 | 25 | sail keep leave | Ruth holds | House 3 empty / occupied | 10 / 0 |
| 10 | 2 | 23 | sail give leave | Ruth holds | House 27 empty / occupied | 8 / 9 |

All ten held on the repeat. Zero means there was no complete exclusive
chain under the test in that direction. It does not mean nothing
happened. The guard requires a different visible fact and at least one
chain made entirely of events unique to that side, through a person
outside the principal cast, back to the changed decision. The 17 tests
in `test/came-seen.test.ts` and `test/loom.test.ts` passed together on Node
24.22.3. The longest display chain ran to 18 rows. Of 85 adjacent pairs,
82 shared at least one word.

## Yesterday and the day before · 28 December

In the small town with seed 7 I asked where Kit was at 08:30 on day two. Two years later, asking about the next new resident at that **same** minute returned four undefined fields. Reopening the save said person 267 was gone. The cached snapshot predated their row in the register. Both the one-person and all-person lookups now check the size of the roll before accepting an old snapshot. The new test failed with the missing fields, then matched the reopened town. Kit's own answer stayed the same.

A different cache holds the boats and their passengers. Once the morning count is in, a change after four can still cost the last launch its pilot. Keep the day's provisional roster only while the head of every crew member's assignment and absence history still matches. Adding a crew member or resident invalidates that shortcut. A hold replaces the timetable. The exact minute of dispatch still counts. At one minute past, sending the pilot away cannot undo the crossing.

If yesterday was never requested, the night before may still be usable. Reuse it only if it took no passengers, missed work or overnight stays from an earlier night. Copy the calendar header, discard the temporary list of swings and keep a relief watch only where the launch required it. The saved town still has no calendars or minute snapshots in it.

```sh
mkdir -p .cache/before-watch
git archive 956c8f3 src package.json | tar -x -C .cache/before-watch
node tools/roll-call.ts --before .cache/before-watch
node --test --test-isolation=none --test-concurrency=1 test/town/{window,dispatch,watches,work-boats,school-boats,boats}.test.ts
npm run typecheck
```

The reference core is identical at `0ec7514` and `956c8f3`. All 37 focused tests and the type check passed. Includes a new absence in the middle of a shift, loss of the substitute, the two sides of the departure boundary and gaps in the sequence of questions. The two reuse assertions also failed before the change.

On Node 24.22.3, Linux virtual AMD EPYC 9V74, four CPUs of quota shared with browser and long-run work, the 12 pairs in the morning roll call all matched. After the two warmup pairs, mean process CPU for the five-year advance was 2,308.9 ms before and 2,060.2 ms after. Seven cheaper, three more expensive (11, 7 and 63). An earlier trial before the minute-snapshot fix also matched all pairs, 2,284.7 to 1,937.8 ms. Separate local counters on the first seed 11 advance recorded 13,224 day requests both times, 3,561 to 2,449 calendar builds and 1,261,151 to 821,413 trips. Both ended with 2,097 residents and digest `f0ea4d08e16db287`. These are workload comparisons. The wall-time check in `test/town/time.test.ts` has its own limit.
