# One assignment for Codex

Select the JaredVogler2/EVERETT checkout on a working branch based on the latest main. Give the following prompt once. The same message resumes a later session. No special slash command, model plugin or API token is part of the game.

> Build EVERETT end to end in this repository. Read AGENTS.md and START_HERE.md and run node tools/program.mjs. Treat the entire numbered series in prompts/ as one implementation assignment. Start at the first unproved gate, preserve working changes, make your own creative decisions and keep going through the final audit. Write and play the actual game. Challenge your own work with screenshots, replays and adversarial tests, repair the worst problem, then inspect it again. The study is only a starting point. No gameplay API keys, remote services or private data. Leave reviewable changes and proof in this repo. No deployments or changes to JaredVogler.com. If interrupted, checkpoint exactly where to resume. Be candid about every gate you could not prove.

## How the assignment runs

1. Inspect the checkout and read the five documents in `directors-book/`. Look at existing output before changing it. Run `node --test` and actually play `study/`. Before production code, write a one-screen plan in PROGRESS.md. Then act on it in the same run.
2. Use `node tools/program.mjs` for the order and `node tools/program.mjs --next` for the first open brief. Keep a stable, runnable build. Treat each prompt as a brief to execute, including its verification. Each is a checkpoint in a single build. Do not send a question or a completion message after each. Choose the strongest approach that runs well on ordinary phones and desktops.
3. Use separate workers where available for independent content, simulation, art and adversarial review. Agree on stable interfaces first. Give each a distinct write area. Integrate, replay and visually inspect the combined result yourself. If solo, make separate implementation and criticism passes. No unattended external jobs required.
4. When something is missing, investigate it, choose a reversible local solution and keep working. Missing GPU evidence can leave rendering review open while you build gameplay. Missing external authorization never grants permission. Do not spend the run designing infrastructure. Get from the first decision to the opposite shore quickly.
5. A phase is complete only when its evidence holds for the current game. Record a header, status line and evidence line exactly as below. The example is illustrative and belongs outside the ledger.

```md
## 03 · A human-scale chapter
Status: open
Evidence: [playtest](evidence/03.md)
```

Use `open`, `active`, `blocked` or `passed`. Keep one heading per phase in PROGRESS.md. For a pass, the evidence link must point to a real, tracked, repository-relative Markdown report in `evidence/` with the command or route, a concrete observation, deficiencies, a fix or disposition and how to reproduce the result. Include images and measurements when the brief calls for them. Label real hardware, emulation, synthetic benchmarks, human observation and automated observations accurately. A ledger parser cannot certify quality.

6. Update the ledger with the current branch or worktree, changed paths, exact runnable commands, version, last successful seed and the *next concrete action*. Preserve the work in normal reviewable changes. Use small commits on a task branch when supported. Do not force-push, merge or deploy. If a run is about to end, secure the checkpoint before responding. A session cannot promise to relaunch itself. On resumption inspect existing work and evidence and continue, do not regenerate completed work.
7. Run `node tools/program.mjs --check` to validate the program, then `node tools/program.mjs --release` for the strict evidence index at the end. Maintain these commands alongside production checks. Never modify them to paper over missing proof. A blocked release can still have a working game. Report the distinction.

The final response should lead with how to play, a link to the reviewable changes if available, the strongest moment, the most visible remaining weakness and the true state of the release gates. A published website is outside this assignment.
