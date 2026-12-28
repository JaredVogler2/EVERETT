
# The rooms above the shop · 28 December

Follow [the two accounts](../../13.md#the-rooms-over-the-bait-shop--28-december) back from Tam's move. Then cover the words. Can you tell which home is empty?

![Four passes on the same address, with the empty rooms on the left](rail.jpg)

On the **left** Kit gave Jo the fare. The rooms are vacant. On the **right** Kit used it. Kit and Ines live here. The shop downstairs can stay open either way. Both records say the light upstairs is out.

| Original captures | Gave it to Jo | Used it |
| --- | --- | --- |
| 390 × 844, 2× | [Before](phone.mine.before.png) · [Now](phone.mine.png) | [Before](phone.other.before.png) · [Now](phone.other.png) |
| 1440 × 900, 1× | [Before](desk.mine.before.png) · [Now](desk.mine.png) | [Before](desk.other.before.png) · [Now](desk.other.png) |

## What got in the way

1. Even with the two pictures alongside each other the empty room was almost impossible to pick out. Both sashes stood open. They close now, with their stays.
2. Both returned the same deep brown hole. The empty rooms have their blinds down, including on the side facing the street.
3. Boots and a plant lingered after everyone left. Clear them when the rooms are vacant.
4. A lamp could imply someone was up. Take it from the recorded windows after the opening evening.
5. The empty rail said little about people living together. Let one bath towel fold over it, with room for a second when the household grows. The shape belongs to the occupancy and says nothing about who is present or who did the washing.
6. The first treatment lost half the ochre towel on the small screen. In portrait the camera now takes in the whole upper landing. No movement of either house or furniture for the picture.
7. At high magnification the colour on the first cloth was almost flat. The second pass shades inside each fold. The lower hems break at different heights. The weave still disappears at this distance.
8. On the tall screen the record hid its last sentence, the price Jo paid. Tighten the space between entries and protect the middle of the picture. Leave the record scrollable on short screens and with large letters.
9. The nails evenly spaced in the upper wall still catch the eye like a print pattern. On the low tier thin balusters and brass bars break into steps as the camera breathes.
10. The long bottom wall retains too many similar vertical marks. More variation at the foot of the wall and under the steps would help. The bright stair rails almost disappear against it. Keep the chalk marks and flood levels visible.

## Repeating it

```sh
node tools/thread.ts 2 .cache/rooms.json
node tools/webkit-frame-check.mjs --webkit
node tools/thread-check.mjs .cache/rooms.json .cache/rooms --url http://127.0.0.1:4181/ --screen phone,desk --tier low --run 5 --webkit
node tools/record-check.mjs .cache/rooms.json
node tools/record-check.mjs .cache/rooms.json --webkit
node --test --test-isolation=none --test-concurrency=1 test/walls.test.ts test/pause-words.test.ts
node --test --test-name-pattern='whole upstairs|every place there is a picture|any of them to any other' test/unravel.test.ts
```

Serve each static build in turn and regenerate the pair from the matching source. The picture instructions travel with each saved comparison. A trial with the old pair on the first revision lost the washing. The checker now rejects that stale input. Seed 19, Nell waits, Kit gives, Ruth holds. Switch Kit's answer to keep. Both records stop at minute 15655294, Saturday 14 October, 29 years on, at `home:2`. The camera is `bait`. Wide looks from (211.6, 4.4, −15.6) toward (227.4, 4.7, −20.4) at 50°. Portrait looks from (211.2, 4.4, −16) toward (223.8, 5.2, −20.97) at 74°, formerly z −20.4 and 72°. Same small idle movement as the game.

From the top of the comparison sheet, the four builds are `6f912092b5cb1ca3` (old shop), `fc3c538afff3c3fe` (occupancy), `9b43c9be45e92c3d` (composition and cloth) and `cefddbc88eb0547a` (text). WPE WebKit 26.5 on Linux, software GL, low tier, 585 × 1266 and 1440 × 900 buffers. The small readback test matched all four frames. These are readbacks with the native controls. The browser plays the recorded pages through Rewind and takes the two arrow keys. Finding the story by walking the streets is a separate test.

[Five draws in portrait](motion.jpg) · [Five draws wide](desk.jpg). Rows show empty and occupied before, then empty and occupied after. Each group steps at 1/30 s. Across the four builds, 88 of 88 pictures including one return per run. I saw no cut to the wrong home, late window, lost context or frame where a towel blinked out. Page and GL error lists were clear. The first occupied wide frame went from 210,942 triangles to 211,258 at 91 calls. Portrait went from 134,964 at 80 calls to 130,038 at 78, including the change of view. These are submission counts. The test advances one draw at a time and gives no estimate of sustained frame rate.

The isolated record test uses the real labels and controls and switches right, left and back. At 390 × 844, the last line ran 24 CSS pixels past the record in Chromium 151.0.7922.34 and two in WebKit 26.5. Now there are 11 pixels to spare in both and 267 / 289 pixels of open picture between the panels. All six sizes at 100% and 130% passed in both engines, including the check for 44-pixel actions. Where the text needs to scroll, End reaches the last line and changing sides reveals the active entry. Physical phones, interaction with assistive technology and thermal performance remain untested here.
