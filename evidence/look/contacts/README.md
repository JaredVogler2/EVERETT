# Four people on the sand

Build `0762ee2a18a86d9d`, seed 1, `dell3/call`, minute 8176110. Playwright WPE WebKit 26.5 on Linux with software WebGL2, 27 December 2026. Medium tier, default gaze, no stage edits. These are emulated screens. At normal size the feet looked less like they were being held above the sand with the pass enabled. In particular, look at June, second from the left, and the seated player's right foot at the far left. The difference survives the narrower view.

The top of each detail is the old lighting. Below is the same pose with the contact pass.

![Desktop crop showing all four pairs of feet](feet-desk.jpg)

![Portrait crop showing the sand at the feet](feet.jpg)

| Screen | Original buffers | Added work | Changed pixels | Repeated frames |
|---|---|---|---:|---|
| [1440 × 900, DPR 1](spit-night.desk.json) | [Off](spit-night.desk.off.png) · [On](spit-night.desk.on.png) | 1 call, 16 triangles | 32,121 darker | Both identical |
| [390 × 844, DPR 2](spit-night.phone.json) | [Off](spit-night.phone.off.png) · [On](spit-night.phone.on.png) | 1 call, 16 triangles | 45,269 darker | Both identical |
| [Pier, portrait control](yard-pier.phone.json) | No sole in range | No call | 0 | Both identical |

## How to repeat

```sh
npm run build
npm run preview
# In a second shell
node tools/album.mjs frames spit-night yard-pier --screen phone,desk --tier medium --webkit --contacts --url http://127.0.0.1:4181/
node tools/soles-check.mjs
node --test test/soles.test.ts test/people-touch.test.ts
```

The four full-size files are the direct readbacks, top row first. There are no overlays on the comparison buffers. The album records a separate frame with native controls. It develops the same scene again in order off, on, on, off. The two off images are compared, and the two on images are compared, before interpreting the difference. That keeps a blink, swell or a different instant between renders from looking like a change of lighting. Exact camera positions, clipping bounds of the difference and raw timings are in the linked JSON.

The final passes took 4646, 4945, 6532 and 4160 ms including readback on the desktop viewport and 4706, 5574, 12901 and 7104 ms on the portrait viewport while other simulations ran. Even the pier control with zero additional draws ranged from 6696 to 10624 ms. These numbers cannot distinguish the GPU time of one draw from other work on the machine. Measure it again on a physical phone. Low quality omits the pass. Medium and high reuse the half-resolution occlusion buffer and multiply its alpha channel, leaving the other channels alone.

The separate graphics test moved a grounded foot 21 cm. Its darkened region moved from x=95 to x=118, and disappeared when the foot rose 31 cm, the ground dropped 40 cm, or an object 20 cm nearer blocked the view. There was no RGB change in the occlusion buffer. The final shader uses the fourth channel as intended.

## What still caught the eye

[The hands and faces at this same instant](hands-desk.jpg) show sharp coat cuffs and the tuba player crowded behind the clarinet. The singer's hanging hand is very straight. The player at the far right sits as if about to fall off his crate. The bucket and stool still have less weight than the people. At high magnification toes come to points. These pictures triggered subsequent seat, prop and bare-foot changes. They predate those changes. June's revised bare-foot mesh measured 217 mm from heel to toe on the left instead of 226. The test uses the skinned surface on both feet over six seconds of the waiting pose. Both contacts stayed within 3 mm of the plane. That measurement covers this pose only.
