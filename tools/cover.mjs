// Draw the frontispiece once, at the bindery. No render work or random
// numbers in the game. The same seed keeps the cuts, clouds and water fixed.
// node tools/cover.mjs [path.webp]    (Playwright's Chromium)
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';

function print() {
  const W = 2000, H = 1000, scale = 1.28;
  function plate() {
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ink = canvas.getContext('2d', { willReadFrequently: true });
    ink.scale(scale, scale);
    ink.lineJoin = ink.lineCap = 'round';
    return ink;
  }
  const paper = plate();
  let g = paper, seed = 1809;
  const r = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const span = (a, b) => a + (b - a) * r();
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function spot(c, x, y, rx, ry = rx, rot = 0) {
    g.fillStyle = c;
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill();
  }
  function path(c, d, size = 0) {
    const p = new Path2D(d);
    if (size) { g.strokeStyle = c; g.lineWidth = size; g.stroke(p); }
    else { g.fillStyle = c; g.fill(p); }
  }
  function line(c, w, x, y, u, v) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(u, v);
    g.strokeStyle = c; g.lineWidth = w; g.stroke();
  }
  function field(y, h, stops) {
    const p = g.createLinearGradient(0, y, 0, y + h);
    for (const [at, c] of stops) p.addColorStop(at, c);
    box(p, 0, y, W, h);
  }
  function light(x, y, w, h, c) {
    g.save(); g.translate(x, y); g.scale(w, h);
    const p = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    p.addColorStop(0, c); p.addColorStop(1, c.slice(0, 7) + '00');
    box(p, -1, -1, 2, 2); g.restore();
  }
  // Small cut marks carry a tone across the print. The relief at the edge of a
  // cloud is made with the same tool as the tips of a pine on the opposite bank.
  function stipple(c, x, y, w, h, n, size) {
    for (let i = 0; i < n; i++) {
      const a = 6.283 * r(), d = Math.sqrt(r());
      const l = span(.25, 1.2) * size;
      spot(c, x + Math.cos(a) * w * d, y + Math.sin(a) * h * d, l, l * span(.28, .7), span(-.35, .35));
    }
  }
  const sx = 1105, sy = 436, sea = 481;
  field(0, sea + 1, [[0, '#0a1b26'], [.32, '#18394a'], [.61, '#5b797d'], [.82, '#d4977d'], [1, '#f4b270']]);
  light(1000, 68, 1080, 320, '#07172296');
  light(sx, sy, 650, 262, '#ffc68565');
  light(sx, sy, 246, 130, '#ffcd7fbc');
  for (let i = 0; i < 3800; i++) {
    const x = r() * W, y = span(140, sea);
    line(r() > .5 ? '#fbe1a80a' : '#041a2908', span(.09, 1.1), x, y, x + span(.6, 84), y + span(-1.6, .3));
  }
  // Plumes of sea haze. Break the pink lower edge up into streaks.
  function cloud(x, y, w, h, c) {
    for (let i = 0; i < 60; i++) {
      const d = span(-.98, .98), a = (1 - d * d) * h;
      const t = x + d * w, u = y - a * r();
      const l = span(.07, .29) * w;
      spot(c, t, u, l, a * span(.09, .34), -.044);
      if (i % 3 === 1) line('#ffc99a31', span(.3, 1.5), t - l, u + a * .53, t + l * .56, u + a * .53 - l * .06);
    }
  }
  for (const [x, y, w, h] of [[275, 330, 376, 80], [740, 380, 182, 22], [525, 375, 240, 42], [1681, 336, 377, 93], [1274, 357, 176, 19], [1510, 396, 230, 42], [640, 434, 220, 14], [1212, 424, 142, 12]]) {
    cloud(x, y, w, h, '#3c495619');
  }
  spot('#fff3c2', sx, sy, 27);
  light(sx, sy, 72, 72, '#fff4aee0');
  for (let j = 0; j < 110; j++) {
    const x = span(660, 1340), y = span(384, 477);
    spot(j % 4 ? '#ffd19a59' : '#dd94774b', x, y, span(5, 77), span(.24, 1.8), -.01);
  }
  function ridge(c, y, high, low, edge, end) {
    for (let x = edge; x < end;) {
      const d = Math.abs(x - edge) / Math.abs(end - edge);
      const a = high + (low - high) * d;
      const h = a * (.84 + .21 * Math.cos(x / 37) + span(-.16, .27));
      const w = h * span(.27, 1.16);
      box(c, x - w * .6, y - .55 * h, w * 1.15, h * .55 + .6);
      spot(c, x, y - .54 * h, w * .92, h * .37);
      stipple(c, x, y - .61 * h, w, h * .38, 40, Math.max(.61, h * .18));
      if (r() < .23) {
        const l = h * span(1.04, 1.46);
        line(c, .87, x, y - l, x, y);
        for (let i = 0; i < 23; i++) {
          const top = span(.68, 1.02) * l;
          spot(c, x + span(-1.9, 1.9), y - top, span(.6, 1.56) * (l * 1.08 - top) * .46, .9);
        }
      }
      x += span(.35, 1) * w;
    }
  }
  function highWater(c, y, a, b) {
    box(c, a, y, b - a, 2);
    for (let i = 0; i < 2100; i++) {
      const x = span(a, b), h = span(1, 6);
      line(c, span(.29, 1), x, y, x + span(-2, 1), y - h);
    }
  }
  // Town, yard and the tower at Bell. No painted history or choice.
  const smoke = '#806e66', blue = '#415658', deep = '#223e44';
  ridge('#b08670', 481, 26, 4, 0, 1090);
  ridge('#b08670', 481, 4, 24, 1115, W);
  light(sx, sy + 18, 250, 86, '#ffd693a1');
  ridge(smoke, 482, 33, 9, 0, 870);
  ridge('#826e65', 482, 10, 36, 1162, W);
  function house(x, y, w, h, c) {
    const peak = x + w * .67, top = y - h - w * .27;
    box(c, x, y - h, w, h);
    path(c, 'M' + (x - 2) + ',' + (y - h) + 'l' + w * .26 + ',-' + w * .27 + 'H' + peak + 'L' + (x + w + 2) + ',' + (y - h) + 'Z');
    box(c, x + w * .24, top - 2, 2, 5);
    for (let k = 0; k < 3; k++) {
      if (r() < .51) box('#ffdb91', x + w * (.16 + k * .26), y - h * .66, 1.8, 2.6);
    }
  }
  for (let x = 1205; x < 1730; x += span(19, 38)) house(x, 481, span(11, 29), span(6, 14), '#565858');
  path(blue, 'M449 486V444L478 431H603L623 444V486Z M634 485V454H741V485Z');
  for (let n = 0; n < 14; n++) box('#dfac72', 467 + n * 11, 453, 5, 4);
  for (const x of [509, 558, 569, 685, 722]) {
    const h = span(29, 75);
    box(blue, x, 481 - h, span(2, 5), h);
    box('#ffb063', x, 482 - h, 1, 1);
  }
  const tower = '#4b5353';
  path(tower, 'M1281 480V424H1279L1290 410L1301 424H1299V480Z M1287 417L1290 389L1293 417Z');
  box('#e8ad79', 1284, 428, 3, 7); box('#e8ad79', 1293, 428, 3, 7);
  ridge(blue, 483, 56, 17, 0, 588);
  ridge(blue, 483, 16, 54, 1332, W);
  ridge('#4c5756', 484, 23, 8, 610, 812);
  ridge('#4c5756', 484, 5, 17, 1190, 1450);
  function pier(x1, x2, y, ink) {
    line(ink, 3.7, x1, y, x2, y);
    line(ink, 1.1, x1, y - 6, x2, y - 6);
    for (let x = x1; x < x2; x += 14) {
      const h = r() < .18 ? 13 : 8;
      line(ink, 2.3, x, y - h, x, y + 18);
      line(ink, 1.4, x, y + 1, x + 8, y + 13);
    }
    line(ink, 3, x2, y - 10, x2, y + 18);
    spot('#ffdb92', x2, y - 11, 1.2);
    light(x2, y - 11, 12, 12, '#ffc977a0');
  }
  pier(568, 838, 475, deep);
  pier(1243, 1412, 475, deep);
  // Three birds share a current. A fourth flies close to the surface.
  function bird(x, y, a, rot, wing) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(a, a);
    const ink = '#32393e';
    if (!wing) path(ink, 'M-19 -7Q-9 -7 0 -1Q5 -7 16 -6Q6 -5 2 1L6 2L0 2Q-5 -4 -19 -7Z');
    else path(ink, 'M-15 3Q-6 -2 -1 0Q3 -9 14 -10Q7 -7 1 2L6 3H0Q-6 0 -15 3Z');
    g.restore();
  }
  bird(990, 359, .78, -.08, false); bird(1018, 342, .62, .04, true);
  bird(960, 352, .41, -.24, false); bird(1160, 431, .35, .12, false);
  // On the water, slow interference between the run of the current and
  // the wind out of the marsh. The visible reflection is cut out of the
  // impression above it, in uneven strips.
  function reflect(src, x, y, w, h, strength, stretch) {
    g.save();
    let i = 0;
    while (i < h) {
      const d = Math.max(.08, i / h);
      const from = (y - i / stretch - 1) * scale;
      const j = span(.6, 1.52) * (1 + 1.6 * d);
      const slip = span(-1, 1) * (2 + d * 19);
      g.globalAlpha = strength * (1 - d * d) * span(.63, 1);
      g.drawImage(src.canvas, x * scale, from, w * scale, scale, x + slip, y + i, w, j + .5);
      i += j + span(0, d * 6);
    }
    g.restore();
  }
  field(sea, 1000 - sea, [[0, '#da9f73'], [.12, '#ae7761'], [.27, '#486470'], [.46, '#203d4b'], [.69, '#122e3d'], [1, '#081921']]);
  reflect(paper, 0, sea, W, 197, .61, 1.78);
  light(sx, 542, 204, 155, '#ffc04f6a');
  for (let i = 0; i < 8500; i++) {
    const t = r(), y = sea + t * t * 515, x = r() * W;
    const l = (.26 + t * t) * span(1, 92), a = span(-.12, .12);
    const c = r() < .45 ? '#092b394d' : '#ffe8a222';
    spot(c, x, y, l, span(.32, .59 + t * 1.45), a * t * .36);
  }
  for (let i = 0; i < 960; i++) {
    const t = r(), y = sea + t * t * 188, x = sx + (r() + r() - 1) * (45 + 113 * t);
    const c = Math.abs(sx - x) < 26 + t * 11 && t < .74 ? '#fff6bacc' : '#ffb96482';
    spot(c, x, y, span(.27, 17), span(.3, 1.37), span(-.01, .01));
  }
  // The wake leads the eye back out past the piles.
  for (let i = 0; i < 720; i++) {
    const t = r(), x = 888 - t * span(210, 350), y = 553 + 25 * t + span(-6, 4);
    spot(r() < .47 ? '#fbe0a986' : '#53332727', x, y, span(.2, 21), span(.13, 1.45), -.08);
  }
  // Twenty metres. Five tyres on short lines. Nine bays open to the air.
  // One of Nell's windows catches the light. A passenger looks back.
  const ferry = plate();
  const ink = '#131f28', dark = '#0c1a24', red = '#984b39', brass = '#e39658', bone = '#ffc789';
  g = ferry;
  g.save(); g.translate(975, 554); g.scale(1.15, 1.15);
  const cord = (w, d) => path(ink, d, w);
  const passenger = (x, y, h, way = 1) => {
    g.save(); g.translate(x, y); g.scale(way * h / 17, h / 17);
    spot(ink, 0, -15.5, 1.25, 1.6); spot(ink, 1, -15.6, .6, .62);
    path(ink, 'M-.6 -15L1 -14L2 -12L2 -7L1 0H-.3L-.5 -6L-1.3 0H-2.6L-2 -8L-2 -12Z');
    cord(.96, 'M1 -13L2 -9L4.3 -9.6'); g.restore();
  };
  // The bow and stern are different in both rake and sheer.
  path(ink, 'M-99 -21Q-29 -17 37 -20Q79 -21 103 -28L97 -11L92 0L-94 0Z');
  path('#305358', 'M-95 -12Q16 -4 98 -16L92 -3L-93 -3Z');
  path('#e984475c', 'M55 -14L98 -19L93 -5L84 -7Z');
  path(brass, 'M-99 -21Q23 -13 103 -28L101 -25Q18 -12 -99 -20Z');
  path(bone, 'M-98 -20Q-15 -13 98 -25', .81);
  line(red, 1, -94, -1, 91, -1);
  for (const x of [-72, -38, -5, 28, 56]) {
    line(ink, .83, x - 1, -17, x, -9);
    spot(dark, x, -7, 4.7, 4.9);
    spot('#384547', x, -7, 2.17);
    path('#ad8661', 'M' + x + ' -11q3 0 3.5 3', .64);
  }
  for (const x of [-88, 65, 75, 84]) box(ink, x, -26, 2.2, 5);
  // The iron rail over the saloon, and the ladder up from the stern.
  cord(1.42, 'M-89 -20L-67 -41H49 M-88 -29L-68 -49H48V-42');
  for (let x = -66; x < 47; x += 8.9) line(ink, .95, x, -49, x, -39);
  for (let x = -86; x < -66; x += 5) line(ink, .89, x, -20, x, -114 - x);
  box(ink, -68, -41, 118, 5.86);
  box(red, -67, -37, 116, 1.87);
  box('#c5804c99', -64, -35, 110, 17);
  for (let i = 0; i <= 9; i++) {
    const x = -64 + i * 12.15;
    box(ink, x, -36, 2.05, 20);
    box('#ffb762', x + 1.85, -34, .39, 15);
    if (i < 9) box('#fcb354', x + 2.3, -35, 8.5, 1.1);
  }
  box(ink, -64, -25, 111, 8.3);
  for (const x of [-46, -16, 14]) {
    spot('#ffefb7', x, -33, 1.25);
    light(x, -32, 8, 8, '#ffb83bc0');
  }
  passenger(-54, -17, 13, -1); passenger(-35, -17, 12);
  passenger(18, -17, 17); passenger(37, -17, 15, -1);
  passenger(-48, -41, 17, -1);
  cord(1.7, 'M-45 -45H-17 M-42 -42V-45 M-20 -41V-45');
  // White-painted wheelhouse and windward edge of the roof.
  path(ink, 'M1 -40L4 -64H43L45 -40Z');
  box('#bd7750', 4, -62, 38, 13);
  box('#ffd788', 26, -62, 15, 12.6);
  for (const x of [6, 15, 24, 32, 40]) box(ink, x, -63, 1.63, 15);
  passenger(30, -40, 17.4);
  box(ink, -.5, -66, 47, 3.3);
  box(bone, .5, -66.7, 46, .74);
  line('#f2b25d', 1.1, 43, -63, 45, -41);
  path(brass, 'M6 -48H44L44.5 -46Z');
  cord(1.48, 'M11 -66V-83 M8 -79H14');
  cord(.61, 'M-67 -49Q-16 -63 11 -80L65 -24 M6 -62L11 -83');
  path(red, 'M11 -79Q-2 -82 -14 -75L-22 -72Q-3 -76 11 -75Z');
  spot('#fff2ae', 11, -83, 1.5);
  light(11, -83, 10, 10, '#ffce518a');
  spot('#ffe299', 46, -41, 1.8); light(46, -41, 12, 12, '#ffb635c9');
  spot('#fff6b8', 99, -26, 1.17);
  g.restore();
  g = paper;
  g.drawImage(ferry.canvas, 0, 0, W, H);
  reflect(ferry, 833, 553, 290, 126, .85, 1.42);
  for (let i = 0; i < 550; i++) {
    const d = r();
    const x = span(850, 1105), y = 554 + d * d * 63;
    spot(i % 4 ? '#122b3555' : '#e4a37350', x, y, span(.5, 14), span(.21, .99), -.024);
    if (i < 76) spot('#fff2ba9e', 1092 - span(0, 18), 554 + span(-3, 5), span(.7, 14), r(), .02);
  }
  // The channel narrows where the cordgrass first holds. Cut it in
  // three depths to leave a bright ribbon of water between the banks.
  const blueBlack = '#091d27', near = '#08171f';
  highWater('#323e40', 530, 0, 716);
  highWater('#303f41', 523, 1342, W);
  highWater('#263942', 533, 1280, W);
  function grass(c, x, y, n, width, h, thick, seedHead) {
    for (let i = 0; i < n; i++) {
      const u = x + r() * width, l = h * span(.19, 1.1);
      const v = u + l * span(-.69, .43), a = y - l;
      const d = thick * span(.19, 1.34);
      path(c, 'M' + u + ',' + y + 'Q' + u + ',' + (a + l * .19) + ' ' + v + ',' + a +
        'Q' + (u + d) + ',' + (a + l * .14) + ' ' + (u + d) + ',' + y);
      if (seedHead && r() < .16) {
        const angle = span(-1.16, .4);
        line(c, .76, v, a, v + Math.sin(angle) * 9, a - Math.cos(angle) * 9);
        spot(c, v + Math.sin(angle) * 7, a - Math.cos(angle) * 7, .9, span(4.7, 8), angle);
      }
    }
  }
  function island(x, y, w, h) {
    spot('#081f2a99', x, y + 4, w * 1.15, 4.5);
    for (let k = 0; k < 41; k++) {
      const t = k / 20 - 1;
      const m = h * Math.sqrt(1.05 - t * t) * (.82 + .23 * Math.cos(k / 3));
      grass('#885d44', x + w * t, y, 57, w * .08, m * 1.2, 1.22);
      grass(blueBlack, x + w * t, y, 89, w * .1, m, 1.47);
      line('#0b2530', 2.37, x + w * t, y + r() * 4, x + w * (t + .15), y + 1);
    }
  }
  island(240, 583, 364, 52);
  island(1541, 582, 298, 35);
  island(1769, 645, 414, 74);
  island(455, 711, 264, 72);
  island(1634, 797, 451, 104);
  // Tidal stains, staples, split tops. A cormorant, wings hung to dry.
  function post(x, y, w, h, lean) {
    g.save(); g.translate(x, y); g.rotate(lean);
    const t = -h;
    box(blueBlack, 0, t, w, h);
    spot(blueBlack, w * .5, t, w / 2, 2);
    box('#07141b', .3, t + h * .68, w, .32 * h);
    line('#c87e4c', 1.1, w + .2, t, w, t + h * .57);
    for (let n = 0; n < 17; n++) {
      const a = r() * w, b = span(t, -h * .22);
      line(n % 2 ? '#041015' : '#26333a', .53, a, b, a + .4, b + r() * 27);
    }
    for (const v of [t + 14, t + 23]) {
      box(near, -.7, v, w + 1.5, 3);
      spot('#905e3b', w - 3, v + 1.1, .8);
    }
    g.restore();
    for (let i = 0; i < 43; i++) {
      const d = r();
      line('#07171daf', span(.5, 3.7), x - span(.1, 1.2) * w * d, y + d * h, x + w * span(.7, 1.52), y + d * h + 1);
    }
  }
  post(742, 624, 11, 91, -.02);
  post(769, 622, 14, 112, .059);
  post(732, 628, 8, 58, .083);
  path(near, 'M774 506Q785 504 785 493Q789 484 784 481Q782 477 786 476L791 476Q788 474 785 474Q779 474 781 484L778 488Q764 472 749 478Q761 478 769 491L774 494Q771 504 766 506L775 504L777 511H780L779 506L783 503Z');
  // A live oak reaches over the creek from the left. The moss hangs in
  // uneven curtains, with a few open gaps of sky through the older limbs.
  function moss(x, y, len, w) {
    for (let k = 0; k < 15; k++) {
      const a = x + r() * w, n = len * span(.21, 1);
      let u = a, v = y;
      for (let i = 0; i < n; i += 5) {
        const next = a - Math.sin(i * .077 + k * .1) * 2 - i * .076 + span(-2.6, 2.6);
        line(k % 3 ? '#0b2029bc' : '#1029328f', span(.31, 1.9), u, v, next, v + 5);
        u = next; v += 5;
      }
    }
  }
  function branch(x, y, angle, l, w, step) {
    const u = x + Math.cos(angle) * l, v = y + Math.sin(angle) * l;
    const mid = y + (v - y) * .49 + span(-.9, 1.1) * w;
    const dx = Math.sin(angle) * w * .5, dy = Math.cos(angle) * w * .5;
    path(blueBlack, 'M' + (x - dx) + ',' + (y + dy) + 'Q' + (x + u) / 2 + ',' + (mid + dy) + ' ' +
      (u - dx * .6) + ',' + (v + dy * .6) + 'L' + (u + dx * .6) + ',' + (v - dy * .6) +
      'Q' + (x + u) / 2 + ',' + (mid - dy) + ' ' + (x + dx) + ',' + (y - dy) + 'Z');
    if (step <= 3 && r() < .17 && u < 756) moss(u, v - 3, span(32, 163), span(4, 24));
    if (step > 0) {
      branch(u, v, angle + span(-.28, .32), l * span(.62, .91), w * .63, step - 1);
      branch(u, v, angle + (r() < .5 ? 1 : -1) * span(.49, 1.1), l * span(.46, .84), w * .53, step - 1);
    } else {
      stipple('#12313a', u, v, 52, 24, 120, 5.2);
      for (let i = 0; i < 13; i++) {
        const c = i < 3 ? deep : blueBlack;
        stipple(c, u + span(-38, 38), v + span(-18, 14), span(8, 18), 8, 36, 3.5);
      }
    }
  }
  branch(-63, 88, -.16, 172, 51, 6);
  branch(-30, 74, .47, 178, 58, 6);
  branch(2110, 217, 3.56, 189, 52, 6);
  branch(2040, 111, 3.66, 118, 36, 6);
  path(near, 'M0 0H680Q473 41 367 28Q125 23 0 133Z M2000 0V196Q1847 31 1527 0Z');
  // A last rim of light in the seed heads.
  for (let x = -30; x < W + 50; x += 44) {
    const t = Math.abs(1000 - x) / 1000;
    const y = 990 - 267 * t + span(-21, 26);
    const h = span(107, 215) * Math.sqrt(t);
    grass('#563f35', x, y, 48, 58, h, 2.7, true);
    grass(blueBlack, x, y, 87, 59, h, 4.4, true);
    grass(near, x, y, 71, 58, h * .78, 5.1, true);
    box(near, x - 6, y - 13, 65, 1014 - y);
  }
  field(603, 397, [[0, '#07172000'], [.5, '#06151e69'], [.92, '#081923'], [1, '#081923']]);
  field(0, 131, [[0, '#081923'], [.06, '#081923'], [1, '#08192300']]);
  // Fine tooth. Keep enough uninterrupted ink for compression and the type.
  const surface = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  const data = surface.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (r() + r() - 1) * (3 + data[i + 1] * .014);
    data[i] += n; data[i + 1] += n; data[i + 2] += n;
  }
  g.putImageData(surface, 0, 0);
  return g.canvas.toDataURL('image/webp', .76);
}
const browser = await chromium.launch({ args: ['--disable-gpu'] });
try {
  const page = await browser.newPage();
  const encoded = await page.evaluate(print);
  const dest = process.argv[2] ?? 'src/play/pause/crossing.webp';
  if (!encoded?.startsWith('data:image/webp;base64,')) throw new Error('No WebP encoder');
  const bytes = Buffer.from(encoded.split(',')[1], 'base64');
  await writeFile(dest, bytes);
  console.log(dest, bytes.length, 'bytes');
} finally { await browser.close(); }
