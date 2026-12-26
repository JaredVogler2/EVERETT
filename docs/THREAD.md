# The thread

Some afternoons there is a loose red thread on something: a gate, a stair post, a shop door. Pull it and the years come undone, row by row, until there is one small decision left at the end of it. Do that one the other way and the other town is knitted up in front of you, out of gold wool.

Nothing in it is written. Every step is an event in the town's own record with the event that caused it, and the other town is a full run of the same rules with one answer changed.

## Where it comes from

`content/loom.ts` finds it and plays it. `content/annals.ts` says each event in a sentence. `core/far.ts` lives a history again with one decision the other way.

1. **Is there one?** `loose(game, places, t)` takes places that can be seen from here. For each it asks the town why the place is the way it is (`town.because`). If that leads back to a decision somebody was asked, it plays the whole history again with that decision turned over and compares the place in both towns, in the same minute. No difference, no thread. It never says that there might have been one.
2. **The way back** (`skeinOf`) is the shortest true chain of causes, latest first, about 24 steps at most. If two steps share a name or an address, those words are printed in the color of the thread. They are what ties the one to the other.
3. **The decision** is staged where it was made, with the people who were there. "What else was it?" turns to the next decision the chain leads to, if there is one.
4. **The other way** (`weft`) shows the most telling things that happened there and not here, then both places in the same minute, and the plate: what each one is now, one thing gained, one lost, and what it took.
5. **"Go on from there"** makes a new history out of that run and puts you at its end. The old one stays. "Leave it as it was" changes nothing at all: the test compares the saved game before and after.

It is looked for only while nobody is doing anything, only after the first 300 days, and one place is offered once in a history. The search stops the moment somebody does something, and goes on later from where it was.

There is also one at the table on the bed of the river, once Nell, Kit and Ruth have all decided. It runs the town twenty years ahead, because by then something has come of it.

## What you see

| File | What it does |
|---|---|
| `play/pages.ts` | What the worker sends: each step with the record of all the buildings in that minute and up to six people who were part of it. |
| `play/shots.ts` | Twelve places for the camera, each with one spot where the thread is tied, places to stand, and a wide and a tall version. `between()` is the way from one to the next: down the road if it is close, over the roofs if it isn't. |
| `play/track.ts` | Where along the thread is which year, which light and which camera. Everything follows from one number, `p`. |
| `play/loft.ts` | The buildings of the year next door, cut in the shop worker before anybody gets there. |
| `render/fold.ts` | The edge between two years: a front that runs over the ground and the walls from the knot. Outside it is one year, inside the other, and the last rows before it are wool. |
| `play/walkers.ts` | The people of each step. Where they are follows from `p` alone, so they walk backward with their feet on the ground when you pull, and forward when you let it run. |
| `play/spool.ts` | The bar at the foot of the picture and everything a finger, mouse, wheel or key can do. |
| `play/rewind.ts` | Holds it together, frame by frame. |
| `play/slack.ts` | The loose end itself, hanging in the story. |

You pull by moving away from the knot, in any direction. Toward it gives the thread back. Arrow keys, Home and End, the wheel, and the bar do the same. Nobody gets further than there is something to see: if the next year isn't cut yet, the thread goes tight and holds.

Sounds go with it: a peg for every step, and what happened there, played from its end to its beginning while you are going back (`back` in `CueOptions`).

**Less motion**: no flights and no moving edge. The picture goes pale and comes back a step earlier. The knitted curtain becomes a plain fade.
**Reading**: the steps are a list of sentences, and the rest is the same questions and the same answers.

## What it costs

Measured on this machine, four processor cores and no graphics card. A phone or a desktop with one will differ, and neither has been tried.

- Looking for one: 0.3 to 1.4 seconds on average in six towns, 4.6 at worst, in a worker. In a very long game it grows to about 8.
- Opening one: 2 to 6 seconds, up to 13 with other work going on.
- Changing the decision: under 0.4 seconds, because that run has been made already.
- Sent over: 22 to 66 KB.
- In the picture: 0.6 to 1.9 million triangles on the high setting, most of it where two years are drawn at once. That is over the 1.2 million we allow ourselves.

## What it can't do

- Only twelve places have a camera, so a change at the clinic or out on Marsh Row can't start a thread.
- It follows recorded causes. Two towns also differ in things that nobody could name a cause for; those are counted (`core/apart.ts`) but never shown as steps.
- The chain is the shortest one, which isn't always the most telling one.
- Porches, ramps at four of the houses, and the bench at the station are in the record and not yet in the picture, so those places are left out.
