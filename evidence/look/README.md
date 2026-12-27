# Before and after

Pictures of the same place, the same minute and the same screen. "Before" is the state at the start of the visual work, kept by `node tools/look.mjs before all`. "After" is the built game at the commit that added the picture. All of them were made in Chromium on a machine without a graphics card: they show what is drawn, not how fast.

| Picture | What to look at | Make it again |
| --- | --- | --- |
| [lanterns.jpg](lanterns.jpg) | The lantern rail at 7 am and after midnight, on a phone. Glass you can see through, soot at the shoulder of the globe, a flame with a wick instead of a yellow lump, and answers that no longer cover what they point at. Still wrong: the three answers after midnight cover a paper lantern. | `node tools/look.mjs out lantern-rail landing-late --screen phone` |
