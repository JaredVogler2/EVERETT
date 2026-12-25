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
