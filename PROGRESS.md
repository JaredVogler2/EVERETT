# Production ledger

Branch `everett/production-playtest`, from main `b1b7978`. The study in `study/` is untouched and still passes its tests. This file is the plan, the state and the next action. Evidence lives in `evidence/`.

## Continuation · 28 December 2026

On `everett/production-playtest`, rules **13**, content **evening-10**. The town revision is `563103b`. No deployment. Node 24.22.3. A fresh archive installed 31 packages from the lock with `npm ci --offline --no-audit --no-fund`.

- **01** · [Eight crossings on five clocks](evidence/01.md). Added a browser-to-Node replay check. Every decision matches for seed 1. Repeat the matrix after any change to the clock, commands, or first evening.
- **00** · [First contact](evidence/00.md). Added `tools/study-check.mjs`. Ran the exported file with key and touch in two engines. Reopened Kit’s choice in each.
- **06, 10, 14, 15** · [Dell’s other ride and Emeline’s Sundays](evidence/06.md), [pictures and commands](evidence/look/pump/README.md). Changed March, afternoons, river, hall, the yard and following a person in `src`. Ran `node --test test/strainer.test.ts test/bargain/skiff.test.ts test/bargain/march.test.ts` in two groups, 28 passed. Exhausted March under both October histories. Played the call in town 1 and tried it in town 4. The shelf test names both doors in `test/hostile/nasty.test.ts`.
- **16** · `4dc22a2` and `5824f49` in the puppet and stride. `node --test --test-name-pattern='floor survey|stairs|on a slope|momentum' test/people.test.ts` passed all four. Restarting a run could drop Dell’s head 846 mm on the very first frame. The second case found a runner kicking above her hip on a slope where the floor survey ended.
- **06, 16** · [Dell’s turn at stores](evidence/look/skiff/README.md), `c450c3c`, WebKit page `79cd59a0493d3c21`. Changed `src/render/people/{puppet,stances}.ts` and the people bench. `node tools/sleeves.ts` reported 0 of 17,920 walking poses and 0 of 3,520 rests beyond 5 mm in the free arm check. All 65 actor tests passed. Seed 1 returned to `gus2/round` on both layouts. The repeated cards and cuff edges still show.
- **00, 02, 03** · [Both sides of the bell](evidence/look/fare/README.md) and [the way aboard](evidence/look/gangway/README.md). Changes in `src/play`, `src/render` and `src/content`. Built again after a clean install. `node tools/bell-check.mjs .cache/bell --bird` and its WebKit counterpart recorded the same call by key and by touch on both sides. The first version of the fare missed the coin completely. A second hid it under the action. `node tools/controls-check.mjs` and `--webkit` each passed 84 layouts and 56 arrangements of the fare after moving the buttons clear of Kit's fingers. `node tools/deck-check.mjs` exercised turning, resizing, looking back and acting in both browsers. The new `tools/walk-check.mjs` compares the old and repaired landing.
- **19** · `7fd0fd1`, `src/play/govern.ts`. Repeated stalls over 250 ms could be mistaken for pauses forever. The sustained slow-frame case in `node --test test/govern.test.ts` failed first, then all 14 passed. Hardware timing and the thermal run remain outstanding.
- **02, 03, 16** · `1b53e7a`, `c6595b5`, `2af63ba`, `c3a3432`. [Both hands in portrait](evidence/look/fare/README.md) and [the walk past Tolly](evidence/look/gangway/README.md). A restored choice could start during a fade. Two new tests caught it. All 27 in `node --test test/travel-curtain.test.ts test/govern.test.ts test/renderer-recovery.test.ts` passed. Then moved the fare between open hands in the evening, puppet, performer and props. The actor, ground, crossing and prop checks passed 113 cases. A further ray test using Kit’s skinned arm failed at release, then passed after he turned his wrist. On `0c1d73563c41dc99` the four routes in `node tools/fare-check.mjs .cache/give --fps 60` kept all six transfers in view. The largest single movement of the coin near the transfer was 15 mm. This is a presentation trace at a fixed step. It says nothing about the hardware frame rate.
- **03, 16** · [The wrist and the fare](evidence/look/fare/README.md#the-wrist-and-the-fare). Two WebKit clips per build, 39 consecutive steps each. The sleeve clears Jo’s palm, then leaves the frame. All six transfers passed the Chromium trace at 30 and 60 steps per second. Jo still looks above the fare.
- **05, 15** · `7276fe4` in `src/content`, `src/core/game.ts` and the town commands. [Who was at the shelter](evidence/05.md#who-was-at-the-shelter--evening-10) has the dialogue, replay and commands. 37 + 4 passed. No independent reading yet.
- **04, 19** · `7092666`, [moving the two-night window](evidence/town-revision.md#moving-the-two-night-window). `node --test test/town/window.test.ts` passed. A paired 30-year trial and two shorter trials matched all 322 run lists. Four watches still lack a pilot in the census.
- **03, 15** · `9845357`, [the crossing with the power cut](evidence/15.md#the-crossing-with-the-power-cut). All four cases in `node tools/save-check.mjs --only 'last ferry'` survived an actual Chromium process kill and a change of batch. Includes a rules 6 export. Hardware power loss has yet to be tried.
- **03, 16** · [Jo watches it land](evidence/look/fare/README.md#jo-watches-it-land). Changed `src/play/performer.ts`, the hands test and `tools/fare-check.mjs`. The left eye was 55° off at release and now comes within 6° in the matching scene. Both WebKit reads are complete. Six changes of grip passed in Chromium at each step size. There is still some occlusion by Kit’s cuff.
- **04, 15, 18** · [The last launch](evidence/town-revision.md#rules-13--the-last-launch). Rules **13**, evening-10. Changed `src/core/town`, `src/core/world.ts`, the census, the saved-game fixtures and trip tests. `node tools/census.ts --seed 7 --years 30 --watches --launches` checked 13,562 legs. Eight discrepancies led to fixes. The repeat found zero. All 22 focused checks passed. Reopened six older rulesets at Gus's first shift. A departure after the boat is already under way is outside the dispatch check.
- **02, 08, 17** · [The walk up the hill](evidence/look/road/README.md). Changed the action projection and tests in `src/play/app.ts`, `test/travel-curtain.test.ts` and `tools`. The long run stuck on answer 39. One press now leads to the lamp on both touch orientations and with a keyboard. Three days, 43 answers, 97 key presses. After checking a second question that uses the same word, 39 focused checks passed. The cables above the square break up in both engines.
- **03, 19** · Added `tools/first-visit.mjs` for a fresh muted visit on the launch URL. On the contended software renderer, the first 90 seconds could end at the title. Changed `App.tick` to allow up to three bounded updates for one picture only after repeated stalls during a performance. `test/govern.test.ts` checks the limits, the pause and the return to deliberate input. A moving control also defeated the test’s wait for two identical frames. Recheck with taps at the visible coordinates in the emulated windows. No device timing inferred.
- **15, 19, 20** · [One copy of the town](evidence/19.md#one-copy-of-the-town). Changed `vite.config.ts`, added `tools/worker-check.mjs`, and made the [offline test](evidence/20.md#letting-the-game-install-itself) wait for the app’s own worker. Clean install, type check and build. 3,081,071 fewer bytes in the static pack. The same town and bell cord in Chromium and WebKit with workers enabled and refused. Both local offline paths passed in Chromium. Keep checking the one-file game separately.
- **04, 18** · [Counting the weekly board](evidence/town-revision.md#counting-the-weekly-board). `tools/census.ts` now counts each regular sailing that changes. A one-night cancellation had inflated seed 7’s cuts from four to six. Replayed 30 years each before and after on seeds 7 and 19, passed 12 crossing and dispatch tests plus the new whole-service case. The game rules are unchanged. Use the separate launch audit for actual trips.
- **04, 18** · Repeated the [last launch census](evidence/town-revision.md#the-last-launch-four-towns) on four rules 13 towns for 30 years each. Of 16,008 published legs, 140 were cancelled, 266 used relief pilots and 69,461 passenger trips matched. No departure, arrival or manifest fault in these runs. The hundred-town and played-life tests continue separately.
- **15, 18, 19** · [Early save refusal](evidence/15.md#refusing-a-damaged-town-before-expanding-it). Both decoders check the directory before reserving space for shelf data. Twenty file and packing tests passed, including early stops mid-stream. The real refusal timer missed its unchanged 20-second ceiling at 27,558 ms on the old reader. Repeats measured 90 and 64 ms. Run the full vault and process recovery checks and measure phone memory separately.
- **13, 18** · [Search on rules 13](evidence/18.md#search-on-rules-13--28-december-2026). Repeated `node tools/hostile.ts --search 1-6000`. Independent enumeration and the production search agreed on 169,692 questions across 614,121 generated histories. This covers small stories and return from an answer. The towns and the authored lives have separate trials.
- **02, 08, 16, 19** · [The pavement, wire and shoes](evidence/look/road/README.md#the-pavement-wire-and-shoes--28-december). Changed `src/render`, crowd footfalls and the road and shoe checks. Five consecutive draws on four screens in each of four builds. The gaps in the measured wire went from 44–73 columns to zero. Closed the bed under the slabs and gave people on low the same depth check at the floor. Eight geometry and eighteen crowd and contact tests passed. The isolated spans got faster on this host. Three medians for the last pass with contact went up. Check a longer rest by the bus and repeat on hardware.
- **17, 19** · Stopped drawing the empty stage and prepared town behind the opaque title. Both arrival orders in Chromium and WebKit reached Nell, four visits per engine, no hidden draws or draws in reading mode. Fixed inherited text changing in steps at 200% in reduced motion. Both `node tools/door-check.mjs` variants passed on `5902de0d2f73bd8a`. [Originals and comparison](evidence/look/cover/README.md#when-the-print-changes) and [WebGL replay](evidence/19.md#behind-the-front-page). Long waits on software GL still need work. No handset measurements.
- **19** · Suppressed the extra main picture during a covered reflection and deferred rebuilding the texture arrays while black. `src/render/stage.ts`, `matter.ts`, focused tests and browser probes. `node tools/atlas-check.mjs --before .cache/previous --site dist/game --tier low` and `--tier high` reduced full-array upload calls from 12 to 2 with identical readbacks of all 100 layers. [Reruns, versions and actual waits](evidence/19.md#behind-the-curtain). Long waits remain on software GL.
- **04, 19** · [The morning roll call](evidence/town-revision.md#the-morning-roll-call--28-december). `src/core/town/day.ts`, `test/town/window.test.ts`, `node tools/roll-call.ts --before .cache/before` against `53f9bc7`. Full count for on-call service, otherwise revisit anyone with a possible crossing, in person order. 33 transport tests and two sets of 12 paired five-year histories agree. Mean CPU per advance fell 14% and 19% in shared runs. Keep the wall-clock test separate.
- **16** · [Waiting for the bus](evidence/16.md#a-passenger-waiting--28-december), `src/render/people/puppet.ts`, `node tools/road-check.mjs --passenger` with the two documented views. Moved the resting hand nearer the still hem. 11 `people-swing` tests green, `node tools/sleeves.ts` found no incursions over 5 mm on 40 people. Still inspect pointed fingers and the sleeve opening. The WPE close view borrows a camera.
- **03, 17, 19** · [The first offer](evidence/03.md#the-first-offer-in-real-time--28-december), [controls](evidence/17.md#the-first-answer--28-december). `src/play/handles.ts` and `ui.css` keep invisible and obsolete answers inert. `node tools/first-visit.mjs --phone` on the ordinary page reached the cord in one tap, but only the title was visible in the first 90 s samples on software GL. 16 input tests green. Both engines passed `controls-check` and `deck-check` including delayed layout. Still need real hardware and a fresh player.
- **02** · [Kit’s fare](evidence/look/fare/README.md#the-boat-struck-on-the-fare--december-28). Gave the die relief and field distinct wear. Recorded four WPE runs of five frames, including native controls. Typecheck and 12 surface and prop tests passed. Next check the strap that disappears through Jo’s jacket.
- **05** · [The pilot’s telephone](evidence/05.md#the-launch-pilots-telephone--28-december). The launch spare could call two homes while on watch, only before a reload. Corrected the stale timetable. Reproduced the failure, passed 33 tests, compared two repairs over 12 pairs of histories each. Repeat the time budget test under quiet conditions.
- **15, 18** · [The long crossing](evidence/18.md#the-long-crossing--28-december). Chromium 17/17, WebKit 15/17. Gus completed on retry. Both passed a stronger disconnected return after stopping the actual server. WebKit’s browser switch blocks local Blobs. Repeat the full sequence on a fresh build.
- **02, 16** · [Three fittings on the pier](evidence/look/fare/README.md#across-the-yellow-jacket--december-28). Kept the strap outside the coat and joined the two tabs through movement. Checked 30 rendered frames, 72 character tests and the triangle budgets. Next check the upper edge as Jo turns.
- **03, 16** · [Jo and Kit before the handover](evidence/look/fare/README.md#waiting-for-kit--28-december). Changed `src/play/app.ts` and `tools/fare-check.mjs`. All four fares passed in both engines, 40 related tests passed and the two revised sequences include all five frames. An early glance can overlap scene preparation. Check the top bend of the strap.
- **16** · [Binding a thin edge](evidence/look/fare/README.md#the-bend-over-the-shoulder--28-december). Five close figures still fit the triangle budget, including the tote, and Jo’s shoulder strap stays visible in all ten revised images. 73/73 people tests passed. See `evidence/16.md` for commands and outstanding contact issues.
- **02, 16** · [The step on the way back](evidence/look/gangway/README.md#the-step-on-the-way-back). Aligned planks, incline and ground. `node tools/walk-check.mjs .cache/joint --apron --every 0 --screen phone` and `hall` on the two builds. Both caught the old 125 mm drop and passed at 26 mm. 31 tests passed. Check the full trip and the choices on the walk.
- **13, 18** · [Ten addresses under rules 13](evidence/town-revision.md#ten-addresses-checked-again-under-rules-13). `node tools/twice.ts` found a stale example. Replaced it with the real fare in town 19. All ten now hold and 17 history tests pass. [The viewer](evidence/13.md#the-rooms-over-the-bait-shop--28-december) showed too little change at the upstairs window. Repeat the same two cuts after the repair.
- **02** · [Returning from the moving deck](evidence/02.md#the-shoulder-at-the-hinge). Changed `src/play/{eye,ground}.ts` and `test/walking.test.ts`. Both browser returns that stopped at the collector made it back. Nine walking tests passed, including 155 approaches on real geometry and a bound on work for an occupied destination. Continue the longer street, launch and manual boarding runs.
- **02, 03, 16, 17** · [Kit carries the fare](evidence/look/gangway/README.md#walk-back-to-jo). Changed `src/play/{app,handles}.ts`, controls, first-person hand, people test, control and walk checks. Four sets of 26 pictures, phone tap and keyboard stop and return from both pier and launch, 51 tests together, 84 layouts and 56 fare checks in each browser. Focus and the 34 px inset now pass. The new `--works` walk reaches the side door and bench for the next inspection.
- **02, 17** · [The walk to the launch](evidence/02.md#when-jo-leans-into-the-path). Changed `src/play/eye.ts`, `test/walking.test.ts` and `tools/walk-check.mjs`. A moving neighbour can now force one short detour. Three stuck returns out of 36 became zero. 25 tests passed. Chromium `--back --launch --trace` restored both answers in touch and keyboard layouts when the ferry was away. Check the other berth and the open deck too.
- **13, 17** · [Two towels on the rail](evidence/look/rooms/README.md). Changed walls, bait shop, far mesh, portrait framing, comparison text and date, with wall, camera and language tests. `node tools/thread.ts 2`, `tools/thread-check.mjs` and `tools/record-check.mjs` verified the two recorded homes, full-size views and keyboard access to the last sentence. Four builds, 88 WebKit captures and both engines at six sizes with two text scales. The full first-time player task remains open.
- **19** · [Lower-detail textures and three interruptions](evidence/19.md#a-smaller-working-set-on-the-phone--28-december). `src/render/{matter,sheets}.ts`, `test/sheets.test.ts` and the atlas and recovery tools. The six expanded sheets peaked at 6.69 MB in place of 26.76 MB on low and medium. Each of 100 layers survived a low, high, low recovery sequence in Chromium and WPE WebKit on `b66616d1810646fd`, seed 3. All 38 focused tests and typecheck passed, including a late failure during a quality change.
- **02** · [From the street to the small door](evidence/hangar.md#from-the-street-to-the-small-door--28-december). `src/render/pieces/yard/{hangar,buckets,ground,plan}.ts` and `test/hangar.test.ts`. Seed 1, `kit/token`, five static builds through `9378f5700cbaeae9`. Two screen sizes, 16 stills apiece. Returned to Jo with the original fare decision in all ten walks. The four new tests and 13 ground tests passed.
- **04, 15, 19** · [Yesterday and the day before](evidence/town-revision.md#yesterday-and-the-day-before--28-december). Fixed pre-arrival history after a town grows and reused settled ferry counts in `src/core/town/day.ts`. Typecheck and 37 transport tests passed. `node tools/roll-call.ts` against the preceding core matched all 12 paired five-year trials. Keep the wall-time check separate from these CPU observations.
- **04, 12, 15** · [Four lives and thirty households](evidence/04.md#four-lives-and-thirty-households--28-december). `tools/census.ts --sample` now experiments on a copy and compares unabridged records. In seed 7 the combined three-year report went from 115 missed rides to the same 94 as the standalone run. `test/town/sample.test.ts`, the promotion case in `test/lives-town.test.ts`, `node tools/evenings.ts --order` and type checks passed. At 30 years the reference town had processed 166,533 diary entries. Those timings describe this shared VM.
- **03, 17, 19** · [The first picture](evidence/03.md#waiting-for-a-picture--28-december) and [the wait behind the title](evidence/19.md#the-light-behind-the-title--28-december). Adjusted the sky, automatic detail and the cover. Let the player continue the same turn as text while waiting. Type check, 35 focused tests, six muted Chromium visits, both engines for layout, delay, reading, cancellation and keyboard input. `cef40dd2414b9e01` had no detected blackout in 9,002 phone and 12,283 desktop video frames. It still took 269 and 396 seconds to reach the cord on shared software GL. All eight WebKit keyboard readings matched replay. The 3D routes and real device measurements remain separate.
- **05** · [The shelter walk](evidence/05.md#what-are-you-waiting-for--28-december). Replaced invented errands and a shared coat with an introduction, a habit, an intention or a boundary. The same 24 visitors meet the same people and leave the same town digests. Three replies grew to 19 after stripping introductions. Two local read-throughs, typecheck and 18 shelter and rumor tests passed. Six intentions needed direct fixtures.
- **02, 07** · [The concert and the closed works](evidence/hangar.md#the-concert-and-the-closed-works--28-december). Fixed a false reopening, corrected the inspection year and checked both the town’s record and the assembled hangar and gate. Two focused wall tests and typecheck passed. Reviewed 22 stills and 110 successive frames including the next ground pass. The window bars still break up on low. Gate contact and the crowd need closer views.
- **09, 12, 15** · [Six summers after the deal](evidence/09.md#six-summers-after-the-deal--28-december). The concert now keeps the use of Bay Four the players agreed on. Reopened all three outcomes from the same offer. Eleven concert tests, 24 paths from Gus through Dell and type checking passed. The three world digests at the landing stayed the same. The view from inside the bay needs separate inspection.
- **17** · [The first visible answer](evidence/17.md#the-first-visible-answer). The touch crossings exposed a second way to accept an invisible choice. Removed the redundant opacity transition in `src/play/ui.css`. `node tools/deck-check.mjs` now tests computed opacity. All six labels went from 0 to 1 in the stalled-frame check. Repeated the gestures in Chromium and WebKit through `nell/bell`. Check the rest of the touch route on the next build.
- **18** · [Thirty years in a hundred towns](evidence/18.md#a-hundred-towns-under-rules-13--28-december). All 100 towns and 100 life routes passed at `563103b`. The independent oracle agreed on 169,692 searches. Recorded eleven alternative policies, three audit tests and a deliberately altered year correctly caught in memory. `tools/replay-audit.mjs` checks both complete journals against the reference. Repeat it on the updated roll call, then check the latest story and interactive waits separately.
- **20, 21** · Extended `tools/program.mjs` with `tools/evidence-links.mjs` to follow inline links into the reports and check local files and headings. `node --test test/evidence-index.test.mjs` passed both fixtures including three deliberately broken references. `node tools/program.mjs --check` inspected 802 links in 91 documents on this pass. `--release` still failed on open phases 02–21. This checks navigation only. The pictures, decisions, timing and judgments require separate review.
- **02, 07** · [A way in through the little door](evidence/hangar.md#a-way-in-through-the-little-door--28-december). Matched the two gates, locks and grass to the closure and walkable ground. Ten wicket tests passed. Reviewed the three builds across 22 stills and 110 further frames. The combined ground and scenery run was unfinished at the requested stop.
- **08, 09, 16** · Gave Gus’s kitchen separate signed things and hung the token tin at Dell’s gate. Six Sunday tests passed. The take route reached Thea with the token in Dell’s pocket. The grip was unmeasured on that run. The recording timed out loading scenery and the retry with `tools/tin-check.mjs` was still pending. Five close audience tests passed. The concert now uses different poses for all neighbours within 1.2 m in the two-bank fixture.
- **03, 17, 19** · Added eight playable crossings to `tools/smoke.mjs --crossings`. All eight touch routes matched replay on the earlier build. Enlarged the reflection camera’s coverage at the existing texture size. Nine renderer tests passed. Repeat the two bank views and `tools/shore.mjs out --measure --edges --only swing,answer` to check the change on screen. A clean offline install, typecheck and production build produced `4508b42c6078d812`. This checkpoint leaves the full regression, browser, hardware and release checks open.
- **Next** · Finish the uncut trip back to the rail. Check where Jo looks, repeat the five clocks and review the muted first visit and assembled regression and browser runs. Physical hardware and a first-time player are still outstanding.

### Earlier on 28 December

On `everett/production-playtest`, rules **12**, content **evening-8** at this checkpoint. Production and main unchanged. Use Node 24.22.3. The versions in older entries identify the builds actually checked there.

- **01, 04, 13, 15, 18** · [The following morning](evidence/day.md). The trip through midnight in `src/core/town` now survives an interruption. Replayed exports under rules 6, 8, 9, 10 and 11. `node tools/twice.ts` repeated all ten pairs including year 23, house 27. The 30-year sweep `node tools/hostile.ts --seeds 1-100 --only towns --years 30 --jobs 2` is in progress, difficult towns first. First 18 clean, including seeds 22, 69, 77, 78, 85, 87 and 98. Latest completed seed 10.
- **03, 16, 17** · [The wheelhouse](evidence/helm.md), [lunch](evidence/seats.md) and [the heron](evidence/bobbin.md). Changed `src/play`, the figures, mess and launch, with paired browser pictures and movement tests. On static build `c5ef0c42576ab325`, seed 1, both browser engines completed the 390 × 844 and 1440 × 900 kitchen sequences. `node --test --test-isolation=none test/crowd.test.ts test/people-touch.test.ts test/walls.test.ts` passed 56. These machines render in software.
- **13, 18** · [The table](evidence/13.md). `src/content/bench.ts` and the independent oracle player now distinguish a partial search from a final answer. The three desk suites passed 25 tests. `node --test --test-isolation=none test/came-seen.test.ts test/unravel.test.ts` passed 16.
- **Next** · Bring the shared pump in 06 into the played town, then repeat the old and new decisions, the full tests and the offline browser checks against the assembled build. Hardware and first-time player checks remain separate.

## Continuation · 27 December 2026

The owner approved saving work on this separate branch. The production site and main stay untouched. Under rules **11** a shift could start before a worker was well enough even to walk to the ferry. The same decision now governs the walk, the seat on the boat and the report. See [the town review](evidence/town-revision.md), [camera review](evidence/lens.md), [acting review](evidence/acting.md), [rendering review](evidence/renderer-review.md) and [cold play](evidence/stranger.md). Historic results below keep the rules that produced them.

### Starting brief

1. Reproduce the crossing from the portable study, clean build and production inputs. Compare every line and question against the previous face measurements. Start with the first weak view after Nell rings.
2. Follow a resident through the timetable and household changes. Keep old saves, measured outcomes and the replay fixtures honest. Recheck the choices, inheritance, habits, alternate histories and the twelve afternoons.
3. Inspect the sandbar, cabin, mess and close-up work at desktop and phone sizes. Retake matching frames after each repair. Check cold load, worker failures, memory, offline play, accessible controls and the cost of the busiest views.
4. Exercise the static build under a prefix and at root. Package local play, showcase stills and evidence for a fresh review. Report hardware, human and release gaps separately. No publication.

Baseline on this branch, Node 24.22.3, Chromium in software, four CPU cores available. `npm ci && npm run build && npm run typecheck` succeeded, static version `faf6b418abb5a03a`. The independent browser and town reviews run alongside the checks below.

## The plan on one screen

**The game.** You start with a bell cord in your hand and two people running. One evening is seen from three bodies, then from a child's bed. Eighteen years later the child has two aircraft, four hands and a folding chair nobody is sitting in. From there you may go back and live the town forward: Gus who owns half the works, Dell who sweeps out what she threw away, Pim who has to decide what the empty bay is for, and then anybody.

**The shape.** `src/core` and `src/content` are a deterministic game with no screen. They turn a seed and a command log into a `View` for whoever you are. The 3D town and the text path draw the same `View`. Contracts are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

**The one motif.** The player rings a bell in the first minute. Their own rhythm is recorded, heard across the water, passed from person to person, and knocked on a wall a generation later. Nobody says so.

| Stage | What becomes playable | Briefs |
| --- | --- | --- |
| 1 | The crossing, uncut, from rail to street, three bodies, a knock, Wren's hangar with the exact search | 00–03 |
| 2 | 2,048 residents with somewhere to be, private beliefs, a ride that costs somebody, a works that can fail | 04–07 |
| 3 | Gus, Dell, Pim, then anyone. Undertow, habits, meeting yourself, two histories side by side | 08–14 |
| 4 | Saves, acting, access, hostile tests, measured performance, showcase package, audit | 15–21 |

**Three ways this could be wrong**

1. *It is a picture with buttons under it.* The study already reads that way. Falsified if a cold player's first consequential act is not on an object in the world within 15 seconds of control, or if the first 90 seconds stop making sense with captions and sound off. Tested first in 00 and 03, again in 21 by a reviewer who has not seen the code.
2. *The town is decoration.* Falsified if two histories that differ by one early act never lead an uncast resident to do something different within ten years, across at least 20 seeds, or if outcomes collapse into one shape regardless of play. Tested in 04, 07 and 18. Measured again on 26 December on the present rules (`node tools/reach.ts`, [output](evidence/00-reach.txt)): in each of towns 1 to 20, each of the three decisions reaches residents nobody cast. It does not do so whatever else is answered. Of 240 pairs 13 reach nobody within ten years, 11 of them at the bell. In town 12 the bell matters to two strangers in one pair of four and to none in the others.
3. *It will not run where people are.* A river that mirrors a town is expensive. Falsified if draw calls or triangles in the busiest view exceed the budgets in [docs/LOOK.md](docs/LOOK.md) (raised with the visual program from 220 calls and 450k triangles to 350 and 1.2 M on a desktop, 250 and 600k on a phone), if the core takes over 5 s for 30 years, or if real devices miss 22 ms p95. The first two can be tested here. The last cannot, because this machine has no GPU, and will be reported as unverified rather than estimated. Tested in 04 and 19.

**Next action** · Complete the new rules run and compare the two shop histories, the meeting at the table and the return to the pier. Repeat the browser checks against the resulting build.

## Where the phases stand

Each brief has an evidence entry below. “Active” means the entry still has work to prove, including some checks made obsolete by later changes. Release remains on hold pending the final runs, outside players and actual device work.

**The afternoons and the table, state of 26 December.** All twelve afternoons have been played from first to last line, by touch at 390×844 and by mouse at 1000×625. 4,555 routes through them come to 163 different outcomes; two routes count as the same when they leave the same flags behind. Which three plans protect different people, where being quick hurts everybody and where getting ready first helps everybody is in [docs/AFTERNOONS.md](docs/AFTERNOONS.md). At the table, eight people have put in their own questions ([docs/TABLE.md](docs/TABLE.md)), and an answer can be kept. Weakest, by their maker's own account: the bus afternoon is mostly two seated talks, the hangar afternoon still puts its plan on a card, and one afternoon has 1,120 routes for four outcomes. Not checked: any of its sound, a real phone, and anybody but its maker playing.

**What proving 00, 01, 04 to 07 and 18 mended, state of 26 December.** The night shift walked home twice. A cold sent people home from the clinic. A rumor carried the wrong teller's hour. Friends remembered different last meetings. Nobody was out of doors before supper. Any change of the rules refused every saved town or set it back. "It happened in March" had nothing behind it, and is an evening of its own now. People at the Payday table had already lost their jobs by the town's own book. Seven of the ten places kept in `src/content/came.ts` had to be found again, because the rules had changed (`RULES = '6'`). Measured on the way: 42 of 100 towns left alone end the same sad way, with the works shut, fewer boats and fewer people.

## 00 · First contact
Status: passed
Evidence: [first contact](evidence/00.md)

28 December · [Returned to the study by key and touch](evidence/00.md), varied just Nell’s answer and repeated the two production viewpoints. [The sound from both sides](evidence/look/fare/README.md) gives the timing and error baseline. Risks to keep testing through review follow.

- **Curiosity** · A player fails to touch a meaningful object within 15 seconds of gaining control or cannot tell what changed during the first 90 seconds muted. Play the opening blind (03, 21). The grip and the two viewpoints work. An unfamiliar player is still needed.
- **Reach** · A decision changes nobody outside the story in ten years across 20 towns. Repeat [the influence check](evidence/00-reach.txt) after any rule change (04, 07, 18). It already found 13 of 240 particular pairs with no reach.
- **Cost** · Thirty years take more than five seconds or the low tier cannot keep 30 fps on a supported phone. Recheck the clock on release data and time actual phones (04, 19).
27 December · The new [frontispiece and slow-start tests](evidence/look/cover/README.md) passed on Chromium and WebKit at five sizes including a 200% text case. The first click now owns the opening even if a second control is already queued. The first player test is still outstanding.

From a clean build the bell is pulled by key and by touch and heard on the other side. Nothing is asked of another machine, and there are no errors. Open: nobody who does not know the code has played it.

## 01 · One clock for every life
Status: passed
Evidence: [one clock](evidence/01.md)

28 December · Rules 12, content `evening-9`, seed 1. `node tools/clock-check.mjs` now accepts each of the eight crossings. All five clocks agreed for each one, including 224 pauses in total. `node tools/clock-audit.mjs .cache/clocks` compared every stop to a Node replay and each final digest to the matching evening played independently. All eight towns differed. Repeated `node tools/evenings.ts`, `--order`, `--one` and `--why wait,give,leave`. The 49 crossing, game, transit and save tests passed from a clean archive. This establishes the simulation contract. Check the experience of the journey separately in 02, 03 and 21.

## 02 · A place worth crossing
Status: active
Evidence: [the ferry, movement and first six choices](evidence/02.md)

The route from gate to wheelhouse passed, including two paths through the waiting crowd. Four input tests passed. The same 84 button layouts passed in each browser at the original and enlarged type sizes. The [opening inspection](evidence/look/opening/README.md) records both screens, their movement and the ten largest problems. The uncut return walk and physical phones remain open.

## 03 · One evening from three bodies
Status: active
Evidence: [the eight routes](evidence/03.md)

WebKit took 141 key presses through the eight text routes and reached eight distinct towns matching the rules. The moving camera also exposed a close pass between Jo and Kit. His waiting spot changed. Recheck both versions of the gift and the held bus with the camera following every step. A cold viewer still needs to watch without sound.

## 04 · A town of people with somewhere to be
Status: active
Evidence: [the town](evidence/04.md)
2,131 people on the first evening in the original run. The [timetable and housing review](evidence/town-revision.md) corrected the double count of partners to 14 pairs, gave both a single house-hunting appointment and divided the watch. Relief and absence rules have changed again since then. Check the thirty-year census, accounts and crew coverage on rules 11.

## 05 · Private worlds
Status: active
Evidence: [what people know](evidence/05.md)
Rules 8 record which two people spoke in person or by phone. Nine targeted tests passed. After four years in town 7 the two channels accounted for 706 and 1,372 secondhand memories. Repeat the thirty-year checks and the matching histories on these rules. Unwritten lives still need more ways to misunderstand each other. Independent listeners have yet to judge the voices.

## 06 · A promise that might cost you
Status: active
Evidence: [what a word is worth](evidence/06.md)
28 December · Play the phone call in March and four Sundays with a shared pump. The afternoon ends at the curb in July. Check the return to the hall after a full life with each household present or gone.

## 07 · The last bay at the works
Status: active
Evidence: [the works](evidence/07.md)
Two matched histories, and receipts that add up to the cent. Open: nobody has checked whether a player sees from the floor which order matters.

## 08 · The keeper
Status: active
Evidence: [the keys in the morning](evidence/08.md)
Three routes through Gus's death to Thea and Dell. Open questions include substitute successors and how clearly the costs can be seen.

## 09 · The hand
Status: active
Evidence: [Linus at the concert](evidence/09.md)
Replayed one conversation twice with the same other answers. Linus attends and applauds on one path. The return to the floor needs a matched picture.

## 10 · The builder
Status: active
Evidence: [three crossings](evidence/10.md)
Three distinct year 34 crossings, three new residents. Additional seeds and a save at the fifth handoff remain to check against the new town rules.

## 11 · Learn without knowing
Status: active
Evidence: [habits across lives](evidence/11.md)
The habits run passed 23 checks. Repeat the long routes after the timetable change and test whether the change reads without a label.

## 12 · Meet someone you used to be
Status: active
Evidence: [the other side of the cord](evidence/12.md)
Thirteen overlap checks and a focused replay passed. Check the silence left for Wren in motion at both sizes.

## 13 · The Butterfly Effect · Ask the past a question
Status: active
Evidence: [the house on the Rise](evidence/13.md) and [the two engine clearances](evidence/hangar.md)
32,544 study questions and three sets of oracle comparisons. Replayed the same house at four sizes. `node tools/shift-check.mjs .cache/shift --webkit --screen phone,desk --run 3` now follows the shop-floor cost through the two sign-offs. The new town rules need the long comparison checked again.

## 14 · Aftershocks · Give the player a reason to return
Status: active
Evidence: [leave the tail alone](evidence/14.md)
Across twelve afternoons, 4,555 routes produce 163 sets of flags, 61 distinguishable from a different scene. Recheck the callbacks and listen to Kit at the game.

## 15 · Save a town, keep a promise
Status: active
Evidence: [close and come back](evidence/15.md)
Real old exports reopened under rules 11. Two engines reached the new third comparison on an offline return. Repeat the hostile file, competing tabs and cache checks on the candidate.

## 16 · The last ten percent of acting
Status: active
Evidence: [six shots and acting reviews](evidence/16.md)
Paired takes and separate camera, performance and environment criticism. The ten-second transition, hand contact, the final pairs and hardware interruptions still need review.

## 17 · A thumb, a keyboard and a quiet room
Status: active
Evidence: [a complete life, reversal and return](evidence/17.md)
Keyboard, muted touch and enlarged text with reduced motion exercised in Chromium and WebKit. Repeat after the new controls and confirm with a real screen reader and phone.

## 18 · Try to break your favorite result
Status: active
Evidence: [trying to break it](evidence/18.md)
The earlier rules have a hundred towns for thirty years and 21 planted faults on record. Rules 8, 9 and 11 have separate runs. Only results on the current rules count toward acceptance. The table of selfish people on more than two towns and a single acceptance run are still open.

## 19 · Loading and recovery
Status: active
Evidence: [WebGL readback and worker recovery](evidence/19.md)

`node tools/atlas-check.mjs --before .cache/original --site .cache/film1 --tier low` on Chromium and software EGL measured 50 → 6 simultaneous decoded scans. Every finished pixel matched. See the report for flags. `node --test test/sheets.test.ts test/link.test.ts test/shop.test.ts` exercises failures and retries. `node tools/recovery-check.mjs --trace` recovered two losses across quality changes in Chromium and WPE WebKit with all 100 layers intact. Next measure higher detail, long sessions and real hardware. A capped queue says nothing about phone temperature or speed.

## 20 · Local builds and Side Quests material
Status: active
Evidence: [site and file trials](evidence/20.md)

`npm run build`, `node tools/pause-check.mjs --site dist/game --only 'site paths' --jobs 1`, `npm run portable` and `node tools/portable-check.mjs` worked offline in Chromium on the builds identified in the report. [Runbook](docs/RUNBOOK.md) and [copy for owner review](showcase/README.md). Next retest the final package and check the pictures at both editorial sizes. No publication.

## 21 · A stranger on the pier
Status: active
Evidence: [first independent player route](evidence/stranger.md)
The reviewer found an unreported overnight cost. A new selectable comparison and protection now cover it. Repeat the audit against the final build, review the scores and run the release check. No deployment.

## The visual program

The owner asked on 25 December for the whole game to be raised to a console-quality look on real browsers and phones: [the directive](directors-book/visual-excellence.md). The decisions and the inspection routine are in [docs/LOOK.md](docs/LOOK.md). The state is kept here.

| Piece | State | Proof |
| --- | --- | --- |
| Directive saved word for word, standing rules in AGENTS.md | done | this file |
| Repeatable pictures: 45 places, any screen, even steps, flicker map, side by side | done | `tools/look.mjs`, `tools/views.mjs` |
| "Before" pictures on desktop, phone and phone on its side | done | the first comparisons are in [evidence/look](evidence/look/README.md) |
| Light that bounces, surfaces from scans, a sky worked out from air, clouds, waves, river mirror, film | in | [how it works](docs/RENDERER.md), `test/light.test.ts`, `test/surfaces.test.ts`, `test/govern.test.ts` |
| Rain that falls on roofs and drips from eaves, wet ground that mirrors the street, clear glass | in; clear glass in the wheelhouse and the bus | [rain](docs/RENDERER.md), `tools/shot.mjs` with `weather=rain` |
| People: bodies, faces, skin, hair and clothes worked out from public-domain body data, at three distances | two rounds in; the second brought the player's own hands, mouths that follow the line, feelings, and hands that close on what they hold | [how they are made](docs/PEOPLE.md), `test/people.test.ts`, `test/people-cloth.test.ts`, `test/people-acting.test.ts`, `test/people-touch.test.ts` |
| The first evening's real consequences, and what they do to buildings | in | [why, and what came of it](docs/ARCHITECTURE.md), `test/came.test.ts`, `test/walls.test.ts`, `test/town/` |
| Pulling the thread: a place undone year by year, back to one evening, then lived again the other way | in | [how it works](docs/THREAD.md), `test/loom.test.ts`, `test/unravel.test.ts` |
| Land: flat marsh, creeks, tree line, live oaks, palmettos, pines, gardens, seasons, river bed | in | `src/render/land/`, `src/render/pieces/grow.ts`, `src/render/woods.ts` |
| Wheelhouse and bus rebuilt at arm's length, with three real mirrors in the bus | in | [mirrors, close detail, slices](docs/RENDERER.md), `src/render/pieces/{wheelhouse,landing/cabin}.ts`, `src/render/mirror.ts`, `test/slices.test.ts` |
| Words that keep off what they point at | in, not yet looked at in every scene | [labels](docs/LOOK.md), `test/labels.test.ts` |
| Gus's kitchen table, stove and shelves at arm's length | in | `src/render/pieces/crockery.ts` |
| Docks, boats at work, birds, Marsh Row and Workshop Row | in; nobody is at work on them yet | [what stands in the water](docs/RENDERER.md), `src/render/pieces/water/`, `src/play/traffic.ts`, `node tools/look.mjs out w-landing w-river w-marsh w-shops` |
| Lanterns on the rail, with glass, soot and flames that carry across the river | in | [glass and flames](docs/RENDERER.md), [before and after](evidence/look/README.md), `src/render/pieces/landing/lanterns.ts` |
| Trees that are grown, out to a hundred meters on a desktop and eighty on a phone | in | [leaves and trees](docs/RENDERER.md), [before and after](evidence/look/README.md), `src/render/grove.ts`, `test/grove.test.ts` |
| Wren's room from her pillow, and a lamp that can really be put out | in | [lights out](docs/RENDERER.md), [before and after](evidence/look/README.md), `src/render/pieces/landing/{room,bedding,furniture,keepsakes,laundry}.ts`, `test/light.test.ts` |
| Ground that wears down to the same gray sand | in | [what the land is made of](docs/RENDERER.md), [before and after](evidence/look/README.md), `src/render/land/spread.ts` |
| Rooms bright enough by day, without blotches, stripes or light through thin walls | in | [rooms by day](docs/RENDERER.md), [before and after](evidence/look/README.md), `test/light.test.ts`, `test/rooms.test.ts` |
| Light on people's faces | in | [light for faces](docs/RENDERER.md), `src/render/people/{meter,card}.ts`, measured by `tools/lives.mjs` |
| Talks near enough to see who is speaking, and a view that holds what there is to decide | in; the limit is six meters | [where people stand](docs/ARCHITECTURE.md), `test/staging.test.ts`, `test/afternoons-staging.test.ts` |
| Instruments for the band, played on the beat | in; nobody has listened | [a band](docs/PEOPLE.md), [before and after](evidence/look/README.md), `test/people-band.test.ts` |
| The other rooms at arm's length | open | |
| Transitions between lives, cause and chance made visible | open | |
| Refinement pass 1, 2, 3, each with reviewers, pictures, tests, results | open | |
| Seventeen scores with evidence | open | |

**What the "before" pictures show.** The staging is good and stays. What gives it away: flat light with no shade where things meet, razor-sharp edges, bare surfaces, leaves cut from paper, plastic color, thick-necked people with drawn-on faces, plain ground, a sky without depth, water without a bottom, and towns that look the same in every history.

**Still wrong with the light, seen in pictures.** The tide line on piles is too sharp. Turning vehicles keep the light they were baked with until they stop. Speed on a real phone is not known. A phone now starts at the medium level instead of loading the desktop's pictures first. The figures below are an average per frame, since the river, the sun's wide rings and the mirrors are not drawn afresh every time. They were counted on 26 and 27 December in an emulated phone (390×844, medium) and a 1280×720 window (high). They are counts, not speeds.

| | Phone: triangles, calls | Desktop: triangles, calls |
| --- | --- | --- |
| First view, in the wheelhouse | 369,000 in 130 | 610,000 in 188 |
| At the wheel of the bus | 494,000 in 202 | 991,000 in 380, over the limit of 350 |
| The bus leaving | | 1,022,000 in 376, over the limit of 350 |
| The square by day | 384,000 in 170 | 799,000 in 274 |
| Front Street, looking north | 480,000 in 169 | 550,000 in 176 |
| Wren's bed, lamp out | 333,000 in 123 | 465,000 in 165 |
| The lantern rail | 467,000 in 178 | 671,000 in 207 |
| The working end of the landing, from the river | 269,000 in 114 | 984,000 in 248 |
| Marsh Row from its road | 78,000 in 58 | 195,000 in 77 |
| Workshop Row from the lane | 131,000 in 101 | 244,000 in 151 |
| Gus's kitchen | 202,000 | 248,000 in 145 |
| The hall, full of people | 296,000 in 145 | 737,000 in 262 |
| The hangar floor, eighteen years on | 265,000 in 121 | 691,000 in 203 |
| The band on the sandbar | 129,000 in 82 | 247,000 in 111 |

**What is wrong with the people, from their maker's own list.** Hair doesn't move and long hair falls in stiff sheets. Cloth doesn't move either, so a long coat hangs like a board when somebody sits. Bent knuckles are pointed from less than a meter. Only a handful of scenes ask for a feeling yet. In a warm room, faces turned from the window are a little too orange. Bags are hard boxes and glasses have no lenses.

**What is wrong with the thread scene.** Up to 1.9 million triangles while two years stand in one place, against 1.2 million allowed. Workshop Row and Marsh Row were bare boxes when it was made, so nothing leads there yet.

**What is wrong with the water's edge, from its maker's list and from pictures.** Nobody works on the wharf or lives on the two rows yet. Houses and boats jump from their far version to the near one. The boat's wake hardly shows in the evening. Tufts in the marsh stand in rows, and the creek doesn't mirror the houses on Marsh Row.

**From one life to the next: done.** The camera leaves the one you were, looking back, goes out by whatever is open, over the town and in past the next one's shoulder, and the clock runs along. Nothing solid and nobody is flown through. People come and go on their own feet, and they look at whoever they talk to. How it works is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md); how it is checked is in [evidence/18.md](evidence/18.md). Weak: from the ferry's deck to the bus it is ten seconds, and the first town picture after a flight can still be loading its trees.

**What a picture of every line and every question showed** (`tools/lives.mjs --shots`, a desktop on the highest level, all 18 parts looked at). Five of the seven things on that list are changed now:

1. Rooms were too dark and too orange by day, and Finch's face at the piano was nearly black at noon. Rooms with small windows now get more of the day, the eye goes by the room and not by the window, and a face in front of a bright window gets light from the side.
2. People talked to you from too far off, 55 of 144 of them from over four meters or behind your back. Their places are moved, and a test complains about anybody farther than six meters who isn't meant to be shouting.
3. The band on the sandbar had nothing in its hands. It has a tuba, a clarinet, brushes on a tool case and Dell's drum, and plays them on the beat.
4. Nell sat on the bare floor of the wheelhouse. There is a stool. Priya climbs the stairs before she speaks.
5. When the bell has to be decided, both answers are in the picture.
6. **Open:** close up, hems and sleeve ends are jagged, and the shelves of the stores hold plain colored blocks.
7. **Open:** the first thing you see as Kit is a plain green load on a freight car.

The same run before the change, with a light meter at every face: 264 faces talked to you, half of them brighter than 30 on a scale where white paper is 100, and 130 darker than that. 68 of 305 lines came from more than four meters away, and 41 from outside the picture. The same run on the new build is the next thing to do.

**What is still wrong with rooms, talks and the band.** Kit on the pier at night is a dark shape five meters off. The glass on Finch's piano has hard blue edges. Mugs, bottles and bags on the mess table are blocks. Shop windows on Front Street are black panes with nothing behind them. The bus is over its limit of draw calls. The crowds with lamps that Dell and June see on both banks are in the words but not yet in the picture.

**What is still wrong with the new trees, lanterns and Wren's room.** Every tree of a kind is the same one, turned and stretched. On the lowest level crowns past 56 meters are lumpy. The far pictures are up to a quarter lighter than the grown trees they take over from. Moss close up is a hard rag. The vertex shader reads several textures for every corner of a leaf, which an old phone may not like, and none has been tried. In Wren's room the bay's curtains hang like boards, the table and the sewing corner are plain, and it takes about two seconds to build.

### Original visual queue, 26 December

1. The run over all lines again, on this build, and its numbers next to the old ones.
2. The people with lamps on both banks while the band plays, and the tide coming up over the sandbar.
3. Things at arm's length in the stores, the mess, the kitchens and the office. Hems, sleeves and collars.
4. Then play the whole built game by hand on both sizes, call it the first playable production build, and start the three passes with nine reviewers.
5. One launch is run by the same person thirteen and a half hours a day, and about 28 couples live in two houses.

## Commands

```
npm ci
npm run dev          # http://127.0.0.1:4180/
npm run build        # dist/game, static, relative paths
npm run preview      # http://127.0.0.1:4181/
npm test             # everything, including the study
npm run typecheck
node tools/shot.mjs out.png "piece=yardPier&t=1088&from=8,4,12&to=0,1,0"
```
