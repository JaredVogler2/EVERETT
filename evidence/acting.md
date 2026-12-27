# Dell’s four taps and a band at the water’s edge

27 December 2026 · Independent character animation review

I watched the same performers during their entrance, the wait, the first stroke and the song. Looking only at the question screens missed two of the strongest tells. At the first tap Dell was sitting with his hands in his lap. Answer the call on the sandbar promptly and the band could play in the shoes they had already taken off.

[The opening from the wheelhouse](look/acting/rail.jpg) · [The band from Dell’s seat](look/acting/song.jpg) · [Five frames across the second tap](look/acting/strike.jpg) · [Bix and Osric in motion](look/acting/reed.jpg)

## What I would send back to the animators

I ranked these by how much they disturbed the scene at play size. Each measurement of a pose comes from the game’s own rig. Millimetres are in scene units, measured on the indicated body or object.

1. **Four taps with nobody playing.** The [original phone capture](look/acting/rail-before.png) shows his hands out of view. Dell stays idle across all eight samples from 0 to 1.03 seconds after the cue. `evening.ts` puts the rhythm immediately before his looping action. `Performer.play` waited through the caption before raising his hands. The 1.54 second wait and the reach could put his first visible tap roughly two seconds behind the sound. [The new capture](look/acting/rail-after.png) catches him on the wood at the first scheduled tap. The reach now occupies the existing half second of margin. The caption starts at the same point in the scene. The quiet and hurried paths retain their waits.
2. **Boots reappearing on the sand.** See [before](look/acting/song-before.png) and [after](look/acting/song-after.png). Both captures show their shoes laid out behind June. A fast answer could invalidate an outstanding clothing request by telling `Actors.people` about the very same person again. The same person now keeps the request. A genuinely new outfit still supersedes the first.
3. **A gap above June’s calf in a gust.** In a desktop retake the top of her shin was visibly cut off. The next two frames showed the same thing. The portrait album looked fine. That shot was seven seconds later. [A timed retake](look/acting/gust.jpg) reproduced the fault on both screens. The cloth’s wind weight allowed it to move up to 22 cm sideways. The leg mesh ends where the skirt should hide it. `wear.ts` now allows an adult hem just under 5 cm of travel and less on a child. The regression holds June’s pose fixed, samples ten seconds of wind across the gust and compares the cloth and calves from sixteen directions at all three levels of detail. The largest measured excursion fell from 213 mm to 45 mm. At the nearest level the top of a calf extended beyond the projected hem at 58 of the 301 samples. The revision had no such samples at any level. Minimum projected clearance at the closest level went from −108 mm to +54 mm. This checks the outline of the skirt from each direction. It does not measure the distance from each calf to the nearest fold.
4. **Osric’s blue eyes turned brown when he took his shoes off.** [Compare their faces](look/acting/faces.jpg). All four musicians lost their identities when the model shop made their bare feet. The same happened to Dell and Thea in a separate costume test. Osric’s iris colour changed from `#3b5468` to `#4a3220` in the original build. It stays `#3b5468` now. `who.ts` looked up the cast by a string containing every garment. It now uses height, build, complexion, hair and beard. These identify every member of the original cast uniquely. The test puts a coat and beanie on each and takes off their shoes. Their face, eyes, asymmetry, build and temperament stay with them.
5. **A heavy tuba kicking sideways.** The older portrait sequence with Osric looking west had a jump in the rim. The newer staging turns him toward the drum. Repeating the westward look on his year-15 body revealed the fault was still there. After one second to settle, 91 of 330 steps exceeded 20 mm at the rim. The worst was 52 mm in one thirtieth of a second, 79 mm at a wrist, and the bottom of the horn lost a thigh by 124 mm. In `Played.body` his chest now turns less than his eyes and neck. On the same westward hold the bell moved less than 1 mm per step and the bottom of the horn stayed within 3.2 mm of both thighs.
6. **Right action, wrong rhythm.** In `acts.ts` Dell’s hands were playing the eight-stroke pattern for sticks. His rail motif has four attacks at 0, 420, 630 and 1040 ms. The hand animation now follows the actual cue, with a lower rebound, small shoulder follow-through and a pause before the next bar. The regression changes the intervals on the hurried run to check that the fingers follow the cue.
7. **Two hands suspended over the rail.** [Three frames at the question](look/acting/held.jpg) show the old hands up together. In an eight-second 60 Hz check from the start of the reach, both sets of fingers cleared the wood by more than 27 mm on 173 of the 451 samples from the first tap onward. One now rests while the other comes up. The same check found no such double lift. The fingertips passed 22 mm into the 45 mm teak section on the old approach. They come up on the near side first and clear the rim. The regression allows 3 mm at the solid core.
8. **Bix’s reed appeared to sit below his lip.** The nearest skin vertex to the instrument was less than 1 mm away. In the first three [close-ups](look/acting/lips.jpg) a strip of skin still showed between the blackwood and the dark line of his mouth. The old target was a landmark inside the lower lip. The beak now comes to the opening, and Osric’s cup bears higher on both lips. The test derives a centre between upper and lower lip ridges on the finished head and carries that point with the skull. Across 330 samples in the song that distance stayed within 2.6 mm for the reed and 2.1 mm for the brass.
9. **[June](look/acting/june.jpg) slid into the first note.** One planted foot travelled 82 mm while her stance widened and advanced, then slid back when she finished. She takes that stance before the count. All four musicians now keep a point within 5 mm of each starting footprint through the change into playing, a twelve-second passage and two seconds of rest.
10. **The singer’s arm snapped back out.** Just when June should have been closing the gesture, its amplitude changed in one frame. At 30 Hz the distance between consecutive right-wrist positions peaked at 63 mm. Her hand now carries across the swung syllables, opens further on the second line and changes reach at rest. The peak over 24 seconds fell to 27.7 mm. The largest change of displacement between consecutive steps fell from 63.5 to 2.6 mm.
11. **Osric’s ankles lifted with the horn.** His soles started 7 and 9 mm above his mark and one rose to 65 mm. Each seated player now rocks about the ball of their own foot, calculated from the ankle and toe joints. His feet still move on the beat. The largest height errors relative to the marks were 1.9 mm for Osric, 1.1 for Cass, 2.6 for Bix and 1.0 for June.
12. **Cass looked suspended on the chair.** Their case sat solidly across their knees while both feet hung 8–13 mm above the mark, reaching 43 mm as they played. Their heels can now rise without picking up the toes. The existing brush tests still check both sweeps against the lid itself.
13. **Bix seemed to stand on Osric’s toes.** I brought his near foot inward without closing his stance. In the seated portrait view the test projects skin vertices through the player camera over the whole movement and measures 5.1 CSS pixels of clear space. Bix and June now rock on the heel pad.
14. **Dell’s eyes lost the reason for the gesture.** A random work interval could keep him studying the wood long after the opening. `Mind.head` follows the first tap, then the existing look across the Cut. The test checks eye direction both at contact and a second later, within 1.2 degrees at both samples. The off hand came close to the portrait edge. Shifting the centre of the two contact points toward the leading hand keeps the fingertips in the 390-pixel framing.
15. **A change of mesh could drop the bell.** Replacing the tuba with another level of detail lost the world position until the next pose update. A new `Played` of the same kind retains the previous rotation and origin. The test changes near, middle and far geometry both ways mid-note and checks the new rim immediately.
16. **Changing shoes could finish a phrase early.** A delayed model arriving one third of the way up to the mouth snapped Osric’s horn straight to his lips. Carrying the clock alone still left a 56 mm bell jump in a follow-up test. `Somebody.resume` and `Puppet.become` keep his gaze, voice, pose, velocity, lift and beat. The horn is fitted to the new hands and thighs. The same swap now moved the bell 5.2 mm and the right hand 8.0 mm. The eyes stayed within 0.1 mm.

## Pictures and method

I used seed 1, the ordinary player camera and the medium tier on separate static builds. Control `ade41d7cf07073e3` came from `6303a1a`. Revision `9004b927facc0542` uses the same tree with only two play files and eight character files changed. `243b294` and `4f67ec2` contain those changes. Interim `0218f87957b9242d` exposed the gap at Bix’s mouth. With that fixed, `d278f190cc18d1b6` showed the wind problem. This keeps the comparison independent of simultaneous changes to the coast, lighting, story and controls.

| Moment | Frame in the story | What to inspect |
| --- | --- | --- |
| [Ferry, portrait](look/acting/first-look.phone.jpg) and [desktop](look/acting/first-look.desk.jpg) | `nell/look` at minute 412927 | Dell’s wrists in the gap between the sill and the wheelhouse post |
| [Spit, portrait](look/acting/spit-night.phone.jpg) and [desktop](look/acting/spit-night.desk.jpg) | `dell3/call` at minute 8176110 | The footprints, the space around the horn and the looks across the group |
| [The cue](look/acting/strike.jpg) | `nell/look` | Samples 10–14 at 30 Hz from the scheduled first tap |
| [The gust](look/acting/gust.jpg) | `dell3/call` | The first three frames starting at 20.469 seconds of game time on each screen |
| [The song](look/acting/reed.jpg) | `dell3/end` at minute 8176184 | Samples 140–144 at 30 Hz from the start of June’s action |

In each pair the earlier build is on the left. The face comparison starts at the second interim build, after the shoes came off. In the strips of five consecutive frames the control is on top and the revision below. The third row of the rail strip is the desktop retake. The three-frame rail comparison shows the portrait question after the caption. The original is above the revision, at different points in their loops. In the gust strip the first three frames are from the second interim build and the last three from the revision. Portrait is above desktop. The clarinet close-up compares both interim builds and this revision in order, each at frames 45, 116 and 140. The portrait viewport was 390 × 844 at DPR 2 and the desktop 1440 × 900 at DPR 1. The bare pairs show the question with the UI hidden. The PNGs are untouched captures of play with native controls. The close-ups are crops of the same draws. The [capture records](look/acting/frames.json) include both camera angles, draw sizes, action clocks and GL results. The action samples are aligned to their cues. The player’s head and the music are free to move, and the time spent loading varies.

All 50 before-and-after pairs matched the intended frames, with no missing captures, GL errors, lost contexts or page errors in the completed sequences. The records include 22 further frames from the interim builds. A service interruption stopped the first portrait rail retake after one frame. I repeated the draw check and took that sequence again from its first frame. The difference in camera angle for the action pairs was at most 0.010° in yaw and 0.083° in pitch. WPE WebKit 26.5 passed the four-frame draw check on this host. The capture helper reads the last WebGL draw and keeps native controls over it. I used a shared Debian 13 environment on AMD EPYC 9V74, four CPU cores of quota, 16 GiB, Node 24.22.3 and Playwright 1.62.1, with software rendering and one Mesa worker. The 1/30 second steps are for comparison and do not measure playback speed.

I also ran [the opening on the browser’s own clock](look/acting/rail-live.png) in portrait on low, without stepping the game or substituting a readback. It drew at 585 × 1266. The tap caption appeared, the wrists moved and Tolly’s line followed. Across 36 observed updates Dell looked within 2.4° of the rail at contact and within 0.6° of the clock one game second later. After contact the left wrist moved through 42 mm vertically and the right through 53 mm. The question became available with no page or GL error. Playback stalled badly on this software renderer. The 3.5 game seconds from the reach to the question took 85 wall seconds, with gaps as long as 3.61 seconds between samples. This checks the sequence under load. Real phone performance and audio synchrony remain unverified.

I measured pose cost with the changes off and on. Each run warmed up for 1,200 updates at a 30 Hz step, then timed eight batches of 660 updates, alternating which build went first. I repeated the run in a fresh process with the build order reversed. These are medians of all sixteen batches in main thread CPU microseconds per update. [Both runs](look/acting/pose.json) include the full range of samples.

| Pose | Original | Revision |
| --- | ---: | ---: |
| Dell at the rail | 26.0 | 26.8 |
| Four musicians waiting | 325.6 | 312.8 |
| Four musicians playing | 337.5 | 334.5 |

The direction of each difference reversed between runs. With this spread I would treat them as essentially tied. The visual gain matters. No extra render pass was added. The measurements include the attached instruments, hand poses and world matrices. They exclude rendering, model creation, UI, audio, crowd and simulation.

To reproduce, set `WEBKIT_EXECUTABLE` to the local Playwright WebKit runner if needed. Run these from the revision with each build served separately. Use `$base` for the control origin, `$interim` for the version with the gust and `$rev` for the revision.

```sh
export LIBGL_ALWAYS_SOFTWARE=1 LP_NUM_THREADS=1 EVERETT_TEST_TIMEOUT=3600000
node tools/webkit-frame-check.mjs --webkit
node tools/acting.mjs .cache/acting-take0 rail band --screen phone,desk --tier medium --url "$base" --webkit
node tools/acting.mjs .cache/acting-hem4 hem --screen desk,phone --tier medium --url "$interim" --webkit
node tools/acting.mjs .cache/acting-take5 hem rail band --screen phone,desk --tier medium --url "$rev" --webkit
node tools/album.mjs .cache/acting-base first-look spit-night --screen phone,desk --tier medium --run 3 --bare --url "$base" --webkit
node tools/album.mjs .cache/acting-after5 first-look spit-night --screen phone,desk --tier medium --run 3 --bare --url "$rev" --webkit
node tools/acting.mjs .cache/acting-live5 rail --screen phone --tier low --live --url "$rev" --webkit
node tools/look.mjs --pair .cache/acting-base .cache/acting-after5 .cache/acting-pairs
node --test --test-isolation=none --test-concurrency=1 test/people*.test.ts test/crowd.test.ts test/travel-curtain.test.ts
node --test --test-isolation=none --test-concurrency=1 --test-name-pattern='a rhythm is moments|three knocks are three|anybody’s knock can be danced' test/audio.test.ts
```

The seven files passed all 84 tests with no skips, including gait on stairs, on slopes and on a pitching deck, changing costume during the song and preserving timing when hurrying a caption. The three files with added assertions passed TypeScript checking against the project configuration. Three separate rhythm tests passed, covering timing offsets, variation and the band’s response to a knock. In the 60 Hz test the four detected contacts occurred at 0.500, 0.933, 1.133 and 1.550 seconds after Dell began the reach. The next line was free at 1.550 seconds. On the hurried 30 Hz path the next line was free within one step, while the separately scheduled impacts still ran.

To repeat the pose timings, use two fresh directories under the same installation of Node and Three.js. The archives keep everything except the animation changes identical. The timing code uses Node’s `process.threadCpuUsage`.

```sh
mkdir -p .cache/acting-pre .cache/acting-src
for copy in .cache/acting-pre .cache/acting-src
do
  git archive 6303a1a src public package.json | tar -x -C "$copy"
done
git archive 4f67ec2 src/render/people src/play/actors.ts src/play/performer.ts | tar -x -C .cache/acting-src
node tools/people/phrase.mjs .cache/acting-pre .cache/acting-src
node tools/people/phrase.mjs .cache/acting-src .cache/acting-pre
```

## What the tests leave open

* The camera is looking toward Osric after his line. In the [quick-response portrait sequence](look/acting/song-phone.png) it misses June and Cass during their entrance. The desktop retake catches June, but crops half of Cass. I would use the existing count to turn toward `spit.band` again. The held four-shot before the answer is much stronger.
* The capture script picks the offered `call` and `play` actions directly and supplies the rhythm through `App.submit`. The camera might move differently after touching the drum. The browser run is silent. The 30 and 60 Hz tests compare actual skin contact and the visible ring against the game’s cue schedule within a step. The sound engine adds 22 ms of scheduling lead for a phrase plus distance to the listener. Sample startup, travel and device latency remain to be heard on hardware.
* Foot heights are relative to the local marks. The softened sand is uneven. Sampling the sand triangles under the sole found as much as 23 mm of burial at Cass’s mark. The wire fans can also disappear into the dark case at small sizes. I would revisit contact shading there.
* The lip check uses the rest mesh carried with the skull. It cannot resolve every facial blend, every key, every stride or every seat. This review covers two performances. Six-shot direction, extended transition playback, device performance and the rest of the release review have separate evidence requirements.
