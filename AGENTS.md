# EVERETT · instructions for coding agents

These rules apply to the entire game. Work on the task the owner assigned. A documentation fix, review, or test request does not authorize a full production run.

## When asked to build or continue EVERETT

Read [START_HERE.md](START_HERE.md), [the creative brief](directors-book/vision.md), [the people](directors-book/people.md), [Butterfly Effect](directors-book/butterfly.md), [simulation design](directors-book/simulation.md) and [the release standard](directors-book/review.md). Run `node tools/program.mjs`. Follow the numbered files in [prompts](prompts/) in numerical order, starting at the first unproved gate. The prompts together are one assignment. Do the engineering, write the content, render, play, debug and improve it. Planning alone never completes a phase.

- Keep existing user changes. Inspect status, current instructions and evidence after every context change. Work within EVERETT. Do not touch another repository or publish anything without explicit authorization. Never assume that a production branch is a scratch branch.
- No API key or account to play. No model, inference service, remote font, analytics, CDN, external calls, multiplayer server or cloud save in gameplay. Bundle the game and all assets locally. Build-time tools may help author the work. Only commit original or redistributable assets with provenance. Use invented names, places, employers and records. No private biography.
- No clock, network, DOM or frame-dependent effects in simulation state. Require deterministic commands, explicit migrations and replay tests. Keep witnesses' beliefs separate from world facts. No point totals for goodness.
- Make reversible creative and technical calls yourself. Put tests next to each important change. Prefer the strongest playable experience over a long feature list. Never lower the stated release standard to get a passing run. No fake benchmarks, scripted claims of emergence or fabricated user feedback.
- The small study in `study/` is a working question. Keep its regression tests. Change any artistic detail that improves the experience. Building an extended choice slideshow or a new menu around the study fails the brief.
- After every phase record its artifacts, commands, limitations and next action in `PROGRESS.md` using the format in START_HERE. Keep work playable. Recheck earlier gates affected by later changes. Continue without waiting for routine approval. If interrupted, leave reproducible work and honest state.
- A real blocker on one activity is a reason to do the next independent activity. Never mark an unverified gate passed. Report credentials, physical tests and publishing work separately. Never consume paid services or enable tracking.

## How it has to look

The owner's [visual excellence directive](directors-book/visual-excellence.md) applies to all work from now on, in full. Read it after every context change. It asks for the craft of a console game inside a phone's browser, on real hardware, without faking a number. What it comes down to every day:

- **Look, don't assume.** Nothing visual is done until somebody has opened the running game, taken pictures of it at full size on a desktop screen and a phone screen, taken a run of consecutive frames, zoomed in, and written down the ten things that hurt most. Fix the worst, take the same pictures again, put the two side by side, repeat. Reading code or passing tests says nothing about how it looks. The tools and the fixed list of places are in [docs/LOOK.md](docs/LOOK.md).
- **It has to be a place.** A coastal town in the spirit of the South Carolina Lowcountry: marsh, tidal creeks, live oaks and moss, weathered docks, an aircraft works, homes somebody lives in. The same corner has to be recognizable forty years later and different for a reason. No identical trees, repeating textures, floating objects, bare walls, plastic surfaces or empty rooms.
- **Consequences are records.** Everything shown as a result of a choice comes from the simulation and its recorded causes. Never paint an outcome that the town did not reach.
- **People carry it.** Weight, breath, eyes that follow, hands that really hold, a walk of their own, the same person at eight and at forty. No sliding feet, no crowd in step, nobody staring into space.
- **Phone first.** Thumb, portrait and landscape, safe areas, interruptions, heat. 60 frames a second on capable devices and a stable 30 on the lowest tier. The simulation is the same on every tier. Measure and write down the machine. Emulation is not a phone; say which it was.
- **Effects earn their cost.** Benchmark each one, on and off. Whatever makes a scene slower without making it better comes out again.
- **Assets are local and free to pass on.** Public domain or as permissive, with the source, author, license and what was done to it in `docs/ASSETS.md`. No paid runtime dependency, key, remote service or hosted asset.
- **Others judge it.** Independent reviewers with different jobs, each with evidence, encouraged to disagree. At least three separate refinement passes after the first complete playable build, each with new pictures, tests and written results. Then assume you have grown used to the flaws, and look again. A score without evidence is worth nothing.

### Repeating a visual pass

Keep the original and the revision on separate static builds. Record the build version from the page, seed, question, camera, tier, dimensions, pixel ratio and actual browser. Keep an unaltered capture and report missing or stalled frames. In the WPE test browser an isolated WebGL draw can appear one cut behind the page. Check `node tools/webkit-frame-check.mjs --webkit` before trusting paused captures from that browser. A frame taken with this helper is a readback of the last draw with native controls. Check live playback separately. Re-run `node tools/door-check.mjs` and its `--webkit` variant after changing the frontispiece, navigation or startup. Check the site and the one-file build offline again after adding an asset.
