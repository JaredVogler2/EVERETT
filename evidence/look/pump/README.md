# The two pumps on the Rise

**28 December · 06 · rules 12, content evening-9.** Stand as Emeline at the green pump. There are two handles, two houses and only one basket catching grit. The question on Monday is what you will do with the ninety minutes before you open up. On Sunday you get to see what comes out of the pipe.

![The first two gardens at left and their retakes from the curb at right](july.jpg)

The top row is the offer to plant Walt’s side too. Below, Emeline stopped at the stripe. He asked to buy six. She gave him the six. In the first angle the ends of the beds vanish past the camera. From the curb you can count the pots and trace the paint back to the pump. The pictures at right came from the same seed and the same choices as their partners at left.

## Repeating the work

Build and serve the production game. These commands expect the local preview at port 4181. The tool starts at the actual question, presses the choices and confirmations, checks that it returns to the river and writes PNGs and a JSON record of the camera, times, targets and button positions. To get there while playing, finish Gus’s story or the count or door afternoon and listen for **Water hitting the bottom of a tin** in the river.

```sh
node tools/bargain-check.mjs .cache/gauge --webkit --answers fit,pay,skip,skip,line --shots dial,tin,work,week1,read1,read2,again,border,july --run 3
node tools/bargain-check.mjs .cache/flowers --webkit --answers trust,pay,skip,skip,across --shots week1,week3,border,july --run 3
node tools/bargain-check.mjs .cache/rain --screen phone --answers trust,word,skip,skip,across --shots work,week3,week4,july
```

Linux software rendering, Playwright WebKit 26.5 unless marked Chromium 151.0.7922.34. Seed 1, medium, `?from=strainer&until=strainer/dial&seed=1&hand&silent&tier=medium`. Phone here means 390 × 844 at 2× with simulated touch. Desk is 1440 × 900 at 1×. The view follows the scene marks `pump.line`, `pump.work`, `pump.draw` and `pump.curb`. The camera, sun angle, water and borders are from the running game. The sheets are reduced for review. [The second frame of the first Sunday reading](clock.png) is unaltered.

| Page version | Route and screens | Captured frames |
| --- | --- | ---: |
| `4b7bd6781971ce4c` | Both screens, four singles with no gauge and both beds, three pairs with gauge and six pots | 20 |
| `135f0029c8f46b4b` | Both screens, nine pairs with gauge, three triples without it | 54 |
| `5977645c823f0dcd` | Both screens, three consecutive frames each at the bench, both clock readings and July | 24 |
| `5977645c823f0dcd` | Chromium phone, handshake, water alone, four singles including the dry week | 4 |
| `283410979d177cdf` | Both screens, pairs at dial, tin, work, first pail, line and July | 24 |

126 retained frames. All these runs left the yard. The last pair of runs took ten presses on each screen. Some earlier routes needed an extra press to bring a choice into reach. First attempts before these runs exposed a black curtain and a missed Sunday. The tool now waits for the cut and checks the minute, screen coordinates, curtain opacity and WebGL context. No missing steps inside the retained pairs or triples. Frames are stepped at 1/30 second of game time, with scenery settled **before** each take. WebKit uses the last draw readback. These runs do not measure live frame rate, heat or an iPhone.

## What hurt, and what changed

![The opening question and the wet patch before and after on desktop](yard.jpg)

1. The desktop shot cut through Walt’s head and shoulder. Moved the eye back far enough to leave him in the question.
2. The entrance sign had too little space above it to make out the top line. Kept the building’s gable in the new shot.
3. The spill around the pail looked like a disk. Broke its edge into patches with drops away from the main stain.
4. The clear pail looked empty. Added a lip to catch light and small rings on the surface. A dry pail exposes the bottom.
5. It was hard to tell the work tray from the wire basket at phone size. Separated the places where the two choices land.
6. The words pointed across the tray and brush. Reframed the bench so the labels can sit off the objects.
7. The first Sunday close-up could stop on the pressure gauge. The hand that counts weeks now has its own face, and the shot holds both faces after the turn.
8. The end of the common bed cut through the pipes. Shortened the raised bed and left the valve clear.
9. The last shot hid what separated six pots from the whole yard. Moved to the curb and looked up the seam between the houses.
10. Walt’s first pot read like another piece of nursery stock. Gave the coffee tin a rolled rim and a label so the thing holding the money can come back as a planter.

![The workbench and the Sunday reading, with their retakes](reading.jpg)

![Clear water, brown water and a dry pump from the same eye](pail.jpg)

There is still a jump from the decision to the work. The scrub is heard. There is no close animation of grit falling from the wire. The flowers share too much of one silhouette, particularly in the long bed. The tests check both the garden state and the words at the hall. Whether someone remembers the stripe after living through the intervening years still needs a player.
