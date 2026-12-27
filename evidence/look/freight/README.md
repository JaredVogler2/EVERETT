# Jo at the crossing

**December 27, 2026** · Seed 1 · Kit at `kit/breath`, minute 412930 · medium · Linux x86-64, WPE WebKit 26.5 and software WebGL2 on a shared AMD EPYC 9V74 host.

Standing beside Jo, Kit could see almost nothing but a wall of boards. Turning toward her put her in profile against the passing cars. The larger screen now has a long view down the track and there is enough light under the truck to see through it.

| View | Earlier build `0762ee2a18a86d9d` | First revision `8e3ad5690bb6cc23` |
|---|---|---|
| 390 × 844 at 2× | [Picture](earlier.phone.png) · [camera](earlier.phone.json) | [Picture](yard-pier.phone.png) · [three frames](yard-pier.phone.json) |
| 1440 × 900 at 1× | [Picture](earlier.desk.png) · [camera](earlier.desk.json) | [Picture](yard-pier.desk.png) · [three frames](yard-pier.desk.json) |

These are unaltered captures with controls. The earlier camera looks at a bearing of 1.306 radians. In the revision Kit looks at 0.879 from the same part of the crossing. The cars move while Kit catches his breath. The three strips below follow one sign on the near car, one thirtieth of a second apart in the game. The elapsed time to render them was much longer.

![The same lettering passes the window three frames in a row](passing.jpg)

## The moving wheels

The wheel centres were plain cylinders. A thin cast rim, a chalk slash rotating with each wheel and a pair of coil springs help separate the moving parts from the frame. The axle turns by the distance the car covered divided by the radius. The test tracks one point on the steel a quarter turn forward and a quarter turn back from its original position.

![Two crops of the same truck, first without the extra pieces and then with them](wheels.jpg)

[Full frame without detail](yard-pier.desk.off.png) · [with detail](yard-pier.desk.on.png)

The same camera drew four times without advancing the clock. The desktop took 92 calls and 246,161 triangles without the detail and 94 calls and 254,921 with it. The two matching control draws for each condition gave the same picture. In the two saved full-size buffers 31,107 pixels differ by at least eight levels in at least one 8-bit channel. All of those are below row 400. Counting every one-level difference would greatly overstate the visible change.

The portrait frame paid exactly the same extra two calls and 8,760 triangles to show **no change**. Neither truck was in sight. That measurement led to the visibility check in `72b2de8`. It uses the final projection for this draw, including a turn of the head. The low tier continues to draw the wheel centres alone.

The four desktop readbacks in order took 60,662, 50,679, 69,197 and 57,988 ms. They include synchronisation, a full buffer copy and contention with several other software renders. The differences cannot establish a speed gain. Use the draw counts and pictures here. Measure frame time on hardware.

```sh
node tools/album.mjs look yard-pier --gear --screen phone,desk --tier medium --run 3 --url http://127.0.0.1:4181/ --webkit
node --test test/freight.test.ts
```

The low sun still lights too much of the track directly under the train. In portrait a handrail and a dark corner of a car fill much of the screen. A driver-level look down the line and a return to the original gaze are worth checking after any further adjustments.
