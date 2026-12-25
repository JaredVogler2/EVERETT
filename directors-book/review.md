# The standard for a public Side Quest

The test is whether a stranger would remember the person on the pier tomorrow. Passing a build and counting features are necessary housekeeping. They do not answer that question.

## Inspect a release candidate

Use the same seed and commands across revisions. Make a small evidence folder for each critical pass with build identifier, browser, viewport, input, render tier, seed, exact route and reproducible observations. Save selected real frames in the repository at sensible sizes. Keep large raw recordings local. Keep failed examples when they explain a significant change. Never substitute concept art or a pre-rendered trailer for actual play.

- **Cold visitor.** No explanation, cleared storage, sound off. First consequential input should be discoverable within 15 seconds of interactive load. Aim for first shift of perspective within 90 seconds and the first “I did that” within three minutes of normal play. Record timings separately from simulated time. Do not require fast reading. If people are unavailable, report only what an automated route or fresh reviewer actually established. An automated click cannot establish comprehension.
- **Return.** Reload at an awkward transition. Return a week later with the same save. Show who, when and what you last did in one short, skippable reminder. Change one earlier action and follow its consequences. Your first history still exists.
- **Skeptic.** With identical starting conditions, replay a helpful and a selfish-looking action. Trace effects into other lives. Find an apparently important decision that changes almost nothing. Improve it, or make the limits of influence intentional. Test the game against a player who does nothing when given the chance, always optimizes travel time, hoards favors or refuses the recommended role.
- **Art director.** Pick the ten worst seconds, not the best screenshot. Review a contact sheet, inspect consecutive frames at 100% and play at normal speed. Look for jitter, clipped hands, implausible reflections, identical motions, drifting feet, wrong eyelines, z-fighting, noisy light, camera jumps, overdraw, dead time and text crowding. Inspect a muted recording and listen with your eyes closed. Replace the weakest part. Re-capture the same shot.
- **Systems reviewer.** Run at least 100 seeds across 30 simulated years in a reproducible headless suite. Use at least 2,048 persistent, individually addressable residents in the population test. Inspect action diversity and conservation. Log representative histories, invariant failures, time distributions and actual memory use where measurable. Minimize each failure to a small regression before fixing it.
- **Operator.** Install from a clean checkout using the lockfile. Load at origin root and below a trailing-slash prefix. Disable outbound network except static local files. After load, block all network and play a complete route. Repeat from a verified offline install if supported. Fail on unexpected traffic, uncaught rejections or errors. Test an interrupted write, two tabs, a prior save, an invalid import and an unavailable storage backend.

## Frame and usability targets

Test 1440×900, 1280×720, 390×844, 360×740, narrow 320×568 and phone landscape. Include touch, keyboard, focus visibility, safe areas, text enlargement, high contrast, reduced motion, sound off, captions, long names, orientation changes and device-pixel ratios above one. Check Chromium and WebKit where possible. Record mobile emulation separately from actual phone or Safari runs. Check context loss and graceful low-graphics mode. The core decisions and ending must remain accessible if 3D is unavailable.

Target smooth 60 Hz on mainstream desktop and recent phones. Maintain a usable 30 Hz reduced tier under sustained load. Measure frame-time p50/p95/p99, time to input, long tasks, peak resident counts, draw calls, asset bytes and memory growth across five life changes and ten branch switches. Name hardware, browser, resolution, duration and throttling. Flag p95 above 22 ms on the primary tier or 40 ms on the reduced tier. Investigate slow outliers and repeated main-thread tasks over 50 ms. Target first play in five seconds on a 10 Mbps connection with 80 ms latency and a warm return in two seconds. Prioritize the first playable block, then stream local assets. Preserve saves on quality switches. Software rendering is useful for correctness only. Treat unsupported performance claims as unverified.

## Scoring after repairs

Score each dimension 0–5 with a concrete observation and a link. 0 missing, 1 broken, 2 demonstrable with help, 3 functional, 4 convincing in ordinary use, 5 memorable and robust under awkward conditions.

| Dimension | What earns the top score |
| --- | --- |
| Recognition | A past decision is recognized through action before explanation |
| Agency | Understandable trade-offs, surprising but defensible NPC responses and a meaningful replay |
| Lives | Death, overlapping lives, private knowledge, accumulated habit and generational change are playable |
| Place | A distinctive town, human staging, lighting and camera survive close inspection |
| Sound and writing | Distinct voices, silence and distance tell the story, with equivalent silent access |
| Reliability | Honest persistence, causal explanations, reproducibility, no data loss or dependency on services |
| Usability | A new visitor and a returning player can act comfortably on phone and desktop |
| Performance | Measured budgets, predictable degradation and bounded long sessions |

Aim for 35/40 or better, no dimension below 4. Scores must be supported. Mark missing evidence **unverified**, never round it up. Get a second independent review when available. One reproducible save-loss, impossible cause, blocked input, runtime API dependency, inaccessible ending, fake scale, privacy leak, missing rights, public-facing placeholder or materially misleading showcase claim blocks a release recommendation regardless of score. Do not require a human approval cycle to keep building. Distinguish implementation complete, local verification, remaining external checks and public release.
