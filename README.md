# EVERETT

**What if you had to live with your decision as the person on the other side of it?**

The ferry is ready to leave. Six people need the last bus. Two are running down the pier. There is one seat left.

Eighteen years later, a planner has to get two planes through the same hangar and still make it to a child’s mechanical bird contest. Somewhere between the pier and the empty chair lies a decision you can change.

[![Nell’s fingers around the red pull in the wheelhouse, looking out toward the works at sunset](evidence/look/fare/cord.png)](evidence/look/fare/README.md)

## Play it

With Node 22.18 or later:

```
npm ci
npm run build
npm run preview
```

Open `http://127.0.0.1:4181`. A mouse, a keyboard or a finger is enough. There is no account and no API key, and nothing is loaded from anywhere else.

**On a phone**, on the same Wi-Fi: run `npx vite preview --host --port 4181` instead of the last line, and open the address it prints after "Network". Turn the phone either way. The game saves by itself. Over an address like that it can't be kept for playing offline, which browsers only allow on `https`.

Drag to look around. Pinch on the scene, scroll the mouse wheel, or press `+` and `-` to look closer. Hold an empty part of the view or press `R` to face the scene again. When you’re on foot, tap open ground, slide two fingers together up or down, or use `W A S D` to walk. Use Tab and Enter to choose.

If a picture is too much for the machine, the door offers the same game in words. In the pause there are settings for sound, motion, text size and picture quality.

For a desktop copy you can open without a server, run `npm run portable` and open `dist/EVERETT.html`. Before moving that file or changing browsers, choose **Pause → Your town → Take it with you**. On the other side choose **Bring one in**. The [runbook](docs/RUNBOOK.md) covers settings, install paths and offline play.

This is a development build. [The ledger](PROGRESS.md) records the tests, including Chromium and Linux WebKit. Phone views are emulated. Physical iPhone testing and the public release review are still open.

## For whoever works on it

- **The assignment** · [One launch prompt](START_HERE.md) covers [all 22 implementation briefs](prompts/) and resumes from [the ledger](PROGRESS.md).
- **How it is made** · [Architecture](docs/ARCHITECTURE.md), [the picture](docs/RENDERER.md), [the look](docs/LOOK.md), [people](docs/PEOPLE.md), [where everything comes from](docs/ASSETS.md).
- **Play the [short study](study/stills/pilotbig.webp) it began as** · With Node 20+ run `node tools/portable.mjs`. Open `dist/EVERETT_First_Crossing.html` in a browser. Alternatively, serve the repository with `python3 -m http.server 4173 --bind 127.0.0.1` and open [the study](http://127.0.0.1:4173/study/). Sound is optional. The circular arrow replays the short experiment. No account, API keys or downloads during play.
- **Test the rules** · Run `npm test` and `node tools/program.mjs --check`. The full suite includes decades of simulation. For browser tests first run `npx playwright install chromium webkit`. `node tools/smoke.mjs` plays by key and by touch. `node tools/lives.mjs --eyes` checks the actors and camera. The stricter `--release` check is expected to fail while full-game gates are open.

## Try the Butterfly Effect in the study

After the first evening, choose **Eighteen years later**. Finish Wren’s shift. Select **Butterfly Effect**, pick one goal to rescue and another to protect. Try keeping the ferry evening fixed, then let it change. Compare what someone else gave up. The study checks all 18 shift plans for a fixed past, or 144 combinations across both chapters. Those are decision sequences. The four main goals produce 15 distinct combinations of results.

For a repeatable experiment choose **Wait four minutes**, **Give it to Jo**, **Leave at 6:20**, then **Bird workshop first**, **Coach the apprentice** and **Stay until close**. Look at the cargo deadline. Ask to save cargo, the apprentice and the story with Dad. Follow the proposed change back to the pier, then switch to the previous history.

![A floatplane over the same shore eighteen years later, rendered by the study](study/stills/flightbig.webp)

## The director’s book

| Read | For |
| --- | --- |
| [A town you keep coming back to](directors-book/vision.md) | Direction, lives, visual language and sound |
| [Six people at Bellwether Cut](directors-book/people.md) | Voices, ambitions, relationships and specific playable scenes |
| [The Butterfly Effect](directors-book/butterfly.md) | Tracing a consequence, finding a small intervention and living in the result |
| [Keeping Bellwether alive](directors-book/simulation.md) | Scheduling, private beliefs, a changing population and replay |
| [The standard for a public Side Quest](directors-book/review.md) | Quality thresholds, evidence, performance and release blockers |

This is a fictional town. The quick study uses a compact timetable and authored links between two days. In the game those connections are earned: playable lives, a town of two thousand people that goes on without you, decisions that come back, and a place that remembers. All comparisons describe simulated conditions. No external services are needed to play.
