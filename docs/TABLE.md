# The table

A table on the bed of the river, with a chart of the Cut on it and everything that came of the first evening standing on one side or the other. You ask it what it would have taken, and it lives other evenings through until one of them answers. The script is `src/content/bench.ts`, the search is `src/core/butterfly.ts`, and what can be asked about is `src/content/goals.ts`.

This page is about the stack of bus transfers on the corner of it, *What people lie awake with*. The questions are in `src/content/cards.ts`, the paper in `src/render/props/transfers.ts`, and the handwriting in `src/render/props/hand.ts`.

Once Nell, Kit and Ruth have all decided, a red thread hangs over the edge of the table. That one leads twenty years ahead: [docs/THREAD.md](THREAD.md).

## Whose they are

Each slip is one person's own question about the history you are in, written on the back of a transfer in that person's hand. It is only there when it fits: nobody asks for something they already have.

| Who | What they ask | What is looked for | Who is left out of it |
|---|---|---|---|
| Nell | “What if I’d waited?” or “What if I’d just gone?” | Nothing. It goes and shows her the other one. | – |
| Kit | “Could I have got to her, and nobody miss the bus?” | The story and the 6:20 | – |
| Jo | “Could I have got there without taking it off Kit?” | Robotics and the story | – |
| Ruth | “Could I have waited for him, and still got the three of them their train?” or “There was a boy running. Could I have had him and the train?” | Ari and the 6:31 | – |
| Emmett | “Could one of us have had a better night, and nobody a worse one?” | Any one thing that went wrong that evening, with everything that went right kept | – |
| Hollis | “Was it me?” | Any one thing that went wrong at the works | Everybody but Hollis |
| Wren | “Could I have been in the chair, and Etta’s name on it?” or whichever half of that she didn't get | The chair and the name | Everybody but Wren |
| Etta | “Could anybody have helped before I was born?” | Her lesson, or if she got that, her name on the paper | Everybody who was in the shop that day |

You can say who you think it was before you look, or say nobody could have. If the answer is no, they can ask for less: that is what `kit: only` or `ruth: him` means below.

## What's kept

An answered slip, a proved "No" and an idea of your own that held are written down as punched transfers (`src/core/found.ts`): whose question it was, the question, the answer in the words it was given in, and which history it was about. There's one per question and history, and the last answer counts. A pocket holds forty, and then the oldest falls out.

They belong to the town and not to any history of it. `Game` keeps them beside its branches (`GameDoc.table`), so they go into every save, copy and exported file, and into no world, answer, log or digest. They're in the pause panel under Keepsakes, in the hand of whoever asked, and the slip has its hole the next time somebody sits down. A save from before there were any opens as it always did, and one that somebody has spoiled loses only what can't be read (`src/save/check.ts`). `test/found.test.ts` proves all of that.

## What the answers are

There are 288 ways the evening and the first shift can go when nobody has been back to live it a second time: two bells, two tokens, two buses, three jobs to put first, three jobs to help with, staying or not, and two ways for Hollis to look at a seam. Every question was put to every history it fits. *Answered* means that another of the 288 does it, differing only in things that person's question leaves open. *No* means all of them were tried and none does. An example is given as the seven answers before and after, in this order: bell, token, bus, job first, job helped with, until when, how Hollis looked.

| Question | Histories it fits | Answered | How many things done differently | No | One that does it |
|---|---|---|---|---|---|
| kit | 216 | 216 | 72 with 1, 108 with 2, 36 with 3 | 0 | `sail keep leave freight freight home close` → `wait keep hold freight freight home close` |
| kit: only | 216 | 216 | 144 with 1, 72 with 2 | 0 | `sail keep leave freight freight home close` → `wait keep leave freight freight home close` |
| jo | 216 | 0 | – | 216 | – |
| jo: took | 216 | 216 | 144 with 1, 72 with 2 | 0 | `sail keep leave freight freight home close` → `wait give leave freight freight home close` |
| ruth | 288 | 0 | – | 288 | – |
| ruth: him | 144 | 144 | 144 with 1 | 0 | `sail keep leave freight freight home close` → `sail keep hold freight freight home close` |
| ruth: three | 144 | 144 | 144 with 1 | 0 | `sail keep hold freight freight home close` → `sail keep leave freight freight home close` |
| emmett | 288 | 72 | 72 with 1 | 216 | `sail keep hold freight freight home close` → `wait keep hold freight freight home close` |
| emmett: worse | 288 | 288 | 288 with 1 | 0 | `sail keep leave freight freight home close` → `sail keep hold freight freight home close` |
| hollis | 287 | 16 | 16 with 1 | 271 | `sail keep hold freight workshop home close` → `sail keep hold freight workshop home quick` |
| hollis: whose | 287 | 287 | 257 with 1, 30 with 2 | 0 | `sail keep leave freight freight home close` → `sail keep leave freight workshop stay close` |
| wren | 255 | 255 | 114 with 1, 111 with 2, 30 with 3 | 0 | `sail keep leave freight freight home close` → `sail keep leave show workshop home close` |
| wren: help | 255 | 255 | 114 with 1, 111 with 2, 30 with 3 | 0 | `sail keep leave freight freight home close` → `sail keep leave show workshop home close` |
| etta workshop | 45 | 21 | 9 with 1, 9 with 2, 3 with 3 | 24 | `sail keep leave freight freight home quick` → `wait keep hold freight freight home quick` |
| etta workshop: there | 45 | 45 | 45 with 1 | 0 | `sail keep leave freight freight home close` → `sail keep leave freight freight stay close` |
| etta apprentice | 162 | 0 | – | 162 | – |
| etta apprentice: there | 162 | 162 | 162 with 1 | 0 | `sail keep leave freight freight stay close` → `sail keep leave freight workshop stay close` |

Three of them can never be done from here. There is one seat left on the 6:10, and Kit and Jo both need it. The bus that waits for the boy misses the train. And once Etta has had her lesson, nothing anybody did on that old evening puts her name on the paper by itself.

The first of those has an answer after all, but not among the 288. Somebody who has gone back and stood in that queue as Dell can give up a seat. After that Jo's question finds it.

`test/bench-cards.test.ts` works this table out again each time it runs and compares it with this page. It also sits down at the real table in histories from every row, asks, and checks that the search comes to the same number of changes or the same no.
