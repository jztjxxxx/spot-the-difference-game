// paint.js — every picture in Twinlight Atelier, drawn with canvas vector
// shapes. One painter per scene renders BOTH panels: it receives the set of
// difference ids that are "active" (empty for the left panel, full for the
// right) and the clock, so the twins can never drift apart by accident.
// Ambient motion (water, lanterns, bubbles) is a pure function of the clock,
// identical in both panels, so motion itself is never a difference.

import { PANEL_W as W, PANEL_H as H } from './scenes.js';

// ---------- small drawing vocabulary ----------
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function rrect(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x0, y0, x1, y1, col, w = 2) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function curve(c, x0, y0, cx, cy, x1, y1, col, w = 2) {
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
// Deterministic scatter: same stars/sparkles every frame and in both panels.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function stars(c, seed, n, ymax, col, t) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * ymax, s = 0.8 + r() * 1.9;
    c.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.39));
    circle(c, x, y, s, col);
  }
  c.globalAlpha = 1;
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function bird(c, x, y, s, col, flap) {
  const lift = Math.sin(flap) * 4 * s;
  curve(c, x - 16 * s, y + lift, x - 7 * s, y - 8 * s, x, y, col, 3 * s);
  curve(c, x, y, x + 7 * s, y - 8 * s, x + 16 * s, y + lift, col, 3 * s);
}

// ---------- 1 · Harbor at Dusk ----------
function paintHarbor(c, d, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 320, [[0, '#2c2a5e'], [0.45, '#7a3b69'], [0.78, '#e0664f'], [1, '#ffb35c']]));
  stars(c, 11, 46, 130, '#ffe9c9', t);
  // low sun + halo, sitting on the waterline
  glow(c, 330, 308, 150, 'rgba(255,170,80,0.55)');
  circle(c, 330, 308, 44, '#ffd98a');
  circle(c, 330, 308, 36, '#fff0bd');
  // layered clouds
  for (const [x, y, s, col] of [[110, 70, 1, 'rgba(70,45,95,0.85)'], [430, 52, 0.8, 'rgba(80,50,100,0.8)'],
      [250, 128, 0.65, 'rgba(150,70,90,0.75)'], [520, 150, 0.55, 'rgba(160,80,95,0.7)'], [60, 168, 0.5, 'rgba(170,85,95,0.65)']]) {
    ellipse(c, x, y, 62 * s, 15 * s, col); ellipse(c, x + 34 * s, y + 5 * s, 44 * s, 12 * s, col);
    ellipse(c, x - 38 * s, y + 6 * s, 40 * s, 11 * s, col);
  }
  // gulls — one of them is difference "gull"
  bird(c, 96, 128, 0.8, '#2e2450', t * 3 + 1);
  if (!d.has('gull')) bird(c, 148, 92, 1.05, '#241c44', t * 3);
  bird(c, 420, 96, 0.7, '#2e2450', t * 3 + 2.4);
  bird(c, 468, 140, 0.55, '#3a2c5c', t * 3 + 4);
  // distant headland + lighthouse on its rock (right)
  poly(c, [[0, 312], [90, 272], [180, 296], [250, 312]], '#453064');
  poly(c, [[452, 314], [500, 252], [548, 252], [596, 314]], '#3a2858');
  const lampOn = !d.has('lamp');
  if (lampOn) { // beam sweeping the dusk
    const a = 0.32 + Math.sin(t * 0.5) * 0.1;
    c.save(); c.translate(508, 128); c.rotate(a);
    poly(c, [[0, 0], [-190, -26], [-190, 30]], 'rgba(255,230,160,0.20)'); c.restore();
    glow(c, 508, 128, 46, 'rgba(255,220,140,0.8)');
  }
  poly(c, [[492, 254], [524, 254], [518, 150], [498, 150]], '#f2e7d5');
  poly(c, [[494, 224], [522, 224], [520, 196], [496, 196]], '#c84b4b');
  poly(c, [[497, 176], [519, 176], [518, 152], [498, 152]], '#c84b4b');
  rect(c, 496, 140, 24, 14, '#2e2450');
  circle(c, 508, 128, 11, lampOn ? '#ffe89a' : '#5a5570');
  poly(c, [[492, 140], [524, 140], [508, 120]], '#2e2450');
  rect(c, 503, 232, 10, 18, '#5a3b2e');
  // sea
  rect(c, 0, 312, W, H - 312, grad(c, 0, 312, 0, H, [[0, '#8a4a63'], [0.25, '#4a3568'], [1, '#241c44']]));
  const r = rng(23);
  for (let i = 0; i < 90; i++) { // sun glitter path + wave flecks
    const y = 318 + r() * 150, spread = 26 + (y - 312) * 0.55;
    const x = 330 + (r() - 0.5) * 2 * spread + Math.sin(t * 2 + i) * 3;
    c.globalAlpha = 0.25 + r() * 0.6;
    rect(c, x, y, 8 + r() * 22, 2.2, i % 3 ? '#ffb35c' : '#ffd98a');
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = 322 + r() * 140;
    c.globalAlpha = 0.18 + r() * 0.3;
    curve(c, x, y, x + 12, y - 3, x + 26, y, '#c9b8ff', 2);
  }
  c.globalAlpha = 1;
  // the big sailboat, centre-left; sail stripe + flag are differences
  const bob = Math.sin(t * 1.3) * 3;
  c.save(); c.translate(0, bob);
  line(c, 262, 118, 262, 330, '#3a2a20', 5);
  poly(c, [[262, 118], [262, 146], [292, 132]], d.has('flag') ? '#3f8fe0' : '#e04b4b');
  poly(c, [[268, 140], [268, 316], [348, 316]], '#f6ecd8');           // mainsail
  c.save(); c.beginPath(); c.moveTo(268, 140); c.lineTo(268, 316); c.lineTo(348, 316); c.closePath(); c.clip();
  rect(c, 268, 222, 84, 30, d.has('sail') ? '#d6339e' : '#1f9e9a');   // the stripe
  rect(c, 268, 286, 84, 12, 'rgba(190,120,70,0.35)');
  c.restore();
  poly(c, [[256, 156], [256, 316], [196, 316]], '#e8d9bd');           // jib
  line(c, 262, 118, 196, 316, 'rgba(40,28,50,0.7)', 1.6);
  line(c, 262, 118, 350, 316, 'rgba(40,28,50,0.7)', 1.6);
  poly(c, [[182, 316], [362, 316], [336, 352], [208, 352]], '#6e3b2a'); // hull
  rect(c, 182, 316, 180, 8, '#8a5238');
  circle(c, 232, 334, 6, '#ffd98a'); circle(c, 272, 334, 6, '#ffd98a'); circle(c, 312, 334, 6, '#ffd98a');
  ellipse(c, 272, 362, 92, 8, 'rgba(255,180,100,0.25)');
  c.restore();
  // little fishing boat, right
  const bob2 = Math.sin(t * 1.6 + 2) * 2.5;
  c.save(); c.translate(0, bob2);
  poly(c, [[428, 356], [516, 356], [498, 380], [444, 380]], '#2e6e6a');
  rect(c, 428, 350, 88, 7, '#3f8a84');
  line(c, 472, 350, 472, 300, '#3a2a20', 4);
  poly(c, [[472, 302], [472, 348], [506, 348]], '#efe3c8');
  glow(c, 440, 340, 22, 'rgba(255,210,130,0.7)'); circle(c, 440, 340, 5, '#ffe89a');
  ellipse(c, 472, 388, 52, 6, 'rgba(160,200,255,0.22)');
  c.restore();
  // dock foreground: planks, posts, crates, barrels, lantern
  rect(c, 0, 436, W, H - 436, '#4a2f28');
  for (let x = 0; x < W; x += 46) line(c, x, 436, x - 10, H, 'rgba(0,0,0,0.35)', 3);
  rect(c, 0, 436, W, 7, '#6e4634');
  for (const x of [36, 300, 556]) { rect(c, x, 408, 12, 40, '#3a241e'); ellipse(c, x + 6, 408, 8, 4, '#54342a'); }
  const barrel = (x, y, col) => {
    ellipse(c, x, y - 34, 17, 6, col); rect(c, x - 17, y - 34, 34, 36, col);
    ellipse(c, x, y + 2, 17, 6, col);
    rect(c, x - 17, y - 26, 34, 4, 'rgba(30,18,12,0.55)'); rect(c, x - 17, y - 10, 34, 4, 'rgba(30,18,12,0.55)');
  };
  if (!d.has('barrel')) barrel(92, 446, '#7a4a30');
  barrel(132, 448, '#8a5638');
  rrect(c, 452, 402, 46, 42, 3, '#7a5636'); line(c, 452, 402, 498, 444, 'rgba(40,24,14,0.6)', 3);
  line(c, 498, 402, 452, 444, 'rgba(40,24,14,0.6)', 3);
  rrect(c, 466, 366, 38, 36, 3, '#8a653e'); line(c, 466, 366, 504, 402, 'rgba(40,24,14,0.6)', 3);
  // coiled rope + lantern post
  ellipse(c, 380, 458, 30, 9, 'none'); c.strokeStyle = '#c9a86a'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(380, 458, 30, 9, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(380, 458, 19, 6, 0, 0, Math.PI * 2); c.stroke();
  line(c, 548, 436, 548, 356, '#2e1c16', 6);
  line(c, 548, 356, 522, 356, '#2e1c16', 5);
  glow(c, 518, 372, 40, 'rgba(255,200,110,0.75)');
  rrect(c, 508, 358, 20, 26, 4, '#ffe2a0'); rect(c, 506, 354, 24, 6, '#2e1c16');
}

// ---------- 2 · The Glasshouse ----------
function leaf(c, x, y, len, ang, col, vein) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  c.fillStyle = col; c.fill();
  curve(c, 4, 0, len * 0.5, 0, len - 6, 0, vein, 2.4);
  for (let i = 1; i <= 4; i++) {
    const px = len * i / 5;
    curve(c, px, 0, px + 8, -len * 0.14, px + 16, -len * 0.2, vein, 1.6);
    curve(c, px, 0, px + 8, len * 0.14, px + 16, len * 0.2, vein, 1.6);
  }
  c.restore();
}
function flower(c, x, y, s, petal, core) {
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 - Math.PI / 2;
    ellipse(c, x + Math.cos(a) * 10 * s, y + Math.sin(a) * 10 * s, 9 * s, 6 * s, petal, a);
  }
  circle(c, x, y, 5 * s, core);
}
function paintGlasshouse(c, d, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#bfe8d8'], [0.55, '#7fc9a4'], [1, '#3f7d5c']]));
  // arched glass panes with sky beyond
  for (let i = 0; i < 5; i++) {
    const x = 26 + i * 112;
    c.beginPath(); c.moveTo(x, 330); c.lineTo(x, 130);
    c.quadraticCurveTo(x + 48, 34, x + 96, 130); c.lineTo(x + 96, 330); c.closePath();
    c.fillStyle = grad(c, 0, 30, 0, 330, [[0, '#dff6ff'], [0.6, '#a8dcc8'], [1, '#79bd97']]); c.fill();
    c.strokeStyle = 'rgba(38,80,60,0.85)'; c.lineWidth = 5; c.stroke();
    line(c, x + 48, 62, x + 48, 330, 'rgba(38,80,60,0.55)', 3);
    line(c, x, 210, x + 96, 210, 'rgba(38,80,60,0.45)', 3);
  }
  glow(c, 480, 70, 120, 'rgba(255,250,200,0.65)'); circle(c, 480, 66, 26, '#fff6c9');
  // distant tree silhouettes behind glass
  const r = rng(41);
  for (let i = 0; i < 14; i++) {
    const x = r() * W, h = 60 + r() * 90;
    ellipse(c, x, 330 - h, 34 + r() * 30, h * 0.62, 'rgba(52,110,78,0.5)');
  }
  // floor: stone path to the fountain
  rect(c, 0, 330, W, H - 330, grad(c, 0, 330, 0, H, [[0, '#5c9a72'], [1, '#2f5c42']]));
  poly(c, [[258, 492], [338, 492], [322, 372], [274, 372]], '#c9b48c');
  for (let i = 0; i < 5; i++) ellipse(c, 298, 386 + i * 24, 26 - i * 2, 7, 'rgba(120,95,60,0.45)');
  // hanging pots from the arches; left pot is a difference
  const pot = (x, y, col) => {
    line(c, x, 0, x, y - 16, 'rgba(40,70,50,0.8)', 2.5);
    poly(c, [[x - 24, y - 16], [x + 24, y - 16], [x + 16, y + 20], [x - 16, y + 20]], col);
    rect(c, x - 26, y - 22, 52, 9, col);
    for (let i = -2; i <= 2; i++) leaf(c, x + i * 7, y - 20, 34, -Math.PI / 2 + i * 0.42, i % 2 ? '#2e7d4f' : '#3f9e63', '#256b41');
    flower(c, x - 12, y - 34, 0.7, '#ff9ec4', '#fff0a0'); flower(c, x + 14, y - 40, 0.6, '#ffd166', '#e07b39');
  };
  pot(118, 138, d.has('pot') ? '#7a5fd0' : '#c85f3f');
  pot(298, 104, '#3f8a8a');
  pot(478, 140, '#c85f3f');
  // big monstera leaves framing the sides; snail rides the left one
  leaf(c, -10, 300, 190, -0.5, '#256b41', '#1c5433');
  leaf(c, -6, 380, 210, -0.12, '#2e7d4f', '#256b41');
  leaf(c, 606, 310, 190, Math.PI + 0.45, '#256b41', '#1c5433');
  leaf(c, 602, 400, 200, Math.PI - 0.1, '#2e7d4f', '#256b41');
  leaf(c, 60, 470, 150, -0.7, '#3f9e63', '#2e7d4f');
  leaf(c, 540, 478, 150, Math.PI + 0.65, '#3f9e63', '#2e7d4f');
  if (!d.has('snail')) {
    c.save(); c.translate(206, 262); c.rotate(-0.25);
    ellipse(c, 4, 8, 20, 7, '#d9b380');                       // foot
    circle(c, -4, -4, 14, '#e08a4b');                          // shell
    c.beginPath(); c.arc(-4, -4, 9, 0.4, 5.2); c.strokeStyle = '#a85a28'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(-4, -4, 4.5, 0.4, 5.6); c.stroke();
    line(c, 20, 2, 27, -12, '#d9b380', 3.4); line(c, 14, 2, 17, -13, '#d9b380', 3.4);
    circle(c, 27, -13, 3.4, '#8a5a30'); circle(c, 17, -14, 3.4, '#8a5a30');
    c.restore();
  }
  // fountain centre: basin, column, arcs of water
  ellipse(c, 298, 424, 96, 26, '#8a9a94');
  ellipse(c, 298, 416, 96, 26, '#b9cdc2');
  ellipse(c, 298, 414, 84, 21, '#7fd4d8');
  const rip = (Math.sin(t * 2.2) + 1) / 2;
  c.globalAlpha = 0.5; ellipse(c, 298, 414, 40 + rip * 26, 10 + rip * 6, 'none');
  c.strokeStyle = '#e8fbff'; c.lineWidth = 2.4;
  c.beginPath(); c.ellipse(298, 414, 40 + rip * 26, 10 + rip * 6, 0, 0, Math.PI * 2); c.stroke();
  c.globalAlpha = 1;
  if (d.has('lily')) { // the lily that only opens on the right
    ellipse(c, 312, 408, 17, 7, '#2e9e63');
    flower(c, 312, 400, 0.95, '#ffb7d5', '#ffe89a');
  } else {
    ellipse(c, 262, 420, 14, 6, '#2e9e63'); ellipse(c, 340, 418, 12, 5, '#35b06e');
  }
  rect(c, 288, 330, 20, 84, '#9db3a8');
  ellipse(c, 298, 332, 44, 13, '#b9cdc2'); ellipse(c, 298, 329, 38, 10, '#7fd4d8');
  circle(c, 298, 306, 11, '#9db3a8');
  for (const s of [-1, 1]) {
    c.beginPath(); c.moveTo(298, 300);
    c.quadraticCurveTo(298 + s * 52, 318, 298 + s * 66, 408);
    c.strokeStyle = 'rgba(210,245,255,0.85)'; c.lineWidth = 3.4; c.stroke();
    c.beginPath(); c.moveTo(298, 302);
    c.quadraticCurveTo(298 + s * 34, 326, 298 + s * 40, 410);
    c.strokeStyle = 'rgba(210,245,255,0.55)'; c.lineWidth = 2.4; c.stroke();
  }
  // orchid stand right; one bloom is a difference
  rrect(c, 452, 356, 72, 14, 3, '#6e4a30'); rect(c, 460, 370, 8, 62, '#54382a'); rect(c, 508, 370, 8, 62, '#54382a');
  poly(c, [[468, 356], [508, 356], [500, 322], [476, 322]], '#8a5fd0');
  curve(c, 488, 324, 478, 282, 462, 268, '#2e7d4f', 3.4);
  curve(c, 488, 324, 500, 278, 520, 262, '#2e7d4f', 3.4);
  leaf(c, 488, 330, 52, -2.6, '#2e7d4f', '#256b41'); leaf(c, 488, 330, 52, -0.55, '#35945c', '#2e7d4f');
  flower(c, 462, 264, 1, '#e07bd8', '#fff0a0'); flower(c, 478, 288, 0.85, '#ff9ec4', '#fff0a0');
  flower(c, 520, 258, 1, '#e07bd8', '#fff0a0');
  if (!d.has('orchid')) flower(c, 486, 322, 1.05, '#ff7db8', '#ffe89a');
  else flower(c, 506, 292, 0.8, '#ff9ec4', '#fff0a0');
  // watering can left; colour is a difference
  const canCol = d.has('can') ? '#e07b39' : '#1f9e9a';
  c.save(); c.translate(142, 418);
  rrect(c, -26, -18, 52, 44, 8, canCol);
  poly(c, [[-24, -6], [-58, -30], [-50, -40], [-18, -18]], canCol);
  ellipse(c, -54, -36, 10, 6, canCol, -0.7);
  c.beginPath(); c.arc(30, 2, 17, -1.2, 1.2); c.strokeStyle = canCol; c.lineWidth = 7; c.stroke();
  c.beginPath(); c.arc(0, -18, 20, Math.PI, 0); c.stroke();
  rect(c, -26, 4, 52, 6, 'rgba(0,0,0,0.18)');
  c.restore();
  // fern pots + scattered blooms along the floor
  for (const [x, col] of [[66, '#c85f3f'], [392, '#3f8a8a'], [548, '#c85f3f']]) {
    poly(c, [[x - 20, 446], [x + 20, 446], [x + 14, 478], [x - 14, 478]], col);
    for (let i = -3; i <= 3; i++) leaf(c, x, 448, 46, -Math.PI / 2 + i * 0.3, i % 2 ? '#2e7d4f' : '#3f9e63', '#256b41');
  }
  const r2 = rng(97);
  for (let i = 0; i < 22; i++) {
    const x = 20 + r2() * 556, y = 352 + r2() * 128;
    if (Math.abs(x - 298) < 110 && y > 390) continue;
    flower(c, x, y, 0.45, ['#ffd166', '#ff9ec4', '#ffffff'][i % 3], '#e07b39');
  }
  // butterfly, wings a difference; drifts on the clock, same in both panels
  const bx = 438 + Math.sin(t * 0.9) * 10, by = 138 + Math.cos(t * 1.3) * 8;
  const flap = 0.55 + Math.abs(Math.sin(t * 9)) * 0.45;
  const wing = d.has('butterfly') ? '#3f8fe0' : '#ff8a3f';
  const wing2 = d.has('butterfly') ? '#9fd8ff' : '#ffd166';
  c.save(); c.translate(bx, by); c.rotate(Math.sin(t * 0.9) * 0.2);
  ellipse(c, -13 * flap, -7, 14, 9, wing, -0.6); ellipse(c, 13 * flap, -7, 14, 9, wing, 0.6);
  ellipse(c, -10 * flap, 7, 10, 7, wing2, 0.5); ellipse(c, 10 * flap, 7, 10, 7, wing2, -0.5);
  ellipse(c, 0, 0, 3.6, 13, '#3a2a3a');
  curve(c, 0, -12, -8, -20, -13, -21, '#3a2a3a', 1.8); curve(c, 0, -12, 8, -20, 13, -21, '#3a2a3a', 1.8);
  c.restore();
  // drifting pollen motes in the light
  const r3 = rng(7);
  for (let i = 0; i < 26; i++) {
    const x = (r3() * W + t * 9 * (0.4 + r3())) % W, y = 60 + r3() * 330 + Math.sin(t + i) * 6;
    c.globalAlpha = 0.35; circle(c, x, y, 1.8, '#fff6c9');
  }
  c.globalAlpha = 1;
}

// ---------- 3 · Night Market Lane ----------
function lantern(c, x, y, s, col, t, phase) {
  const sway = Math.sin(t * 1.4 + phase) * 3;
  c.save(); c.translate(x + sway, y);
  glow(c, 0, 0, 34 * s, 'rgba(255,190,110,0.35)');
  ellipse(c, 0, 0, 15 * s, 18 * s, col);
  ellipse(c, 0, 0, 8 * s, 18 * s, 'rgba(255,255,255,0.20)');
  rect(c, -6 * s, -21 * s, 12 * s, 5 * s, '#5a3b2e');
  rect(c, -6 * s, 16 * s, 12 * s, 5 * s, '#5a3b2e');
  line(c, 0, 21 * s, 0, 32 * s, '#e0b45c', 2.4 * s);
  circle(c, 0, 34 * s, 3 * s, '#e0b45c');
  c.restore();
}
function paintMarket(c, d, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#171233'], [0.5, '#33204f'], [1, '#4a2545']]));
  stars(c, 31, 70, 190, '#ffe9c9', t);
  // moon; a paper star joins it on the right (difference)
  glow(c, 70, 62, 52, 'rgba(255,240,200,0.4)');
  circle(c, 70, 62, 24, '#f6ecd0'); circle(c, 61, 55, 5, '#e2d2ac'); circle(c, 79, 70, 4, '#e2d2ac');
  if (d.has('star')) {
    c.save(); c.translate(518, 84); c.rotate(0.2 + Math.sin(t * 1.2) * 0.06);
    glow(c, 0, 0, 40, 'rgba(255,215,130,0.55)');
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 11 : 26;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fillStyle = '#ffd166'; c.fill();
    c.strokeStyle = '#e09a39'; c.lineWidth = 2.4; c.stroke();
    c.restore();
    line(c, 518, 0, 518, 58, 'rgba(255,230,190,0.5)', 1.6);
  }
  // rooftops silhouette
  poly(c, [[0, 210], [70, 160], [150, 196], [230, 150], [320, 190], [410, 146], [500, 188], [596, 158], [596, 240], [0, 240]], '#241742');
  const r = rng(53);
  for (let i = 0; i < 26; i++) { // lit windows in the rooftops
    const x = 14 + r() * 560, y = 176 + r() * 44;
    c.globalAlpha = 0.55 + r() * 0.45;
    rect(c, x, y, 9, 12, r() > 0.3 ? '#ffca7a' : '#9fd8ff');
  }
  c.globalAlpha = 1;
  // strings of lanterns across the lane; one lantern is a difference
  const strings = [
    { y: 74, sag: 34, cols: ['#ff5f6d', '#ffb35c', '#ff5f6d', '#ffd166', '#ff5f6d', '#ffb35c'] },
    { y: 128, sag: 40, cols: ['#ffd166', '#ff7d9c', '#ffb35c', '#ff5f6d', '#ffd166', '#ff7d9c'] },
  ];
  strings.forEach((str, si) => {
    c.beginPath(); c.moveTo(-6, str.y);
    c.quadraticCurveTo(W / 2, str.y + str.sag * 2, W + 6, str.y - 6);
    c.strokeStyle = 'rgba(20,12,40,0.9)'; c.lineWidth = 2.6; c.stroke();
    for (let i = 0; i < 6; i++) {
      const f = (i + 0.5) / 6;
      const x = -6 + f * (W + 12);
      const y = (1 - f) * (1 - f) * str.y + 2 * (1 - f) * f * (str.y + str.sag * 2) + f * f * (str.y - 6);
      let col = str.cols[i];
      if (si === 0 && i === 1 && d.has('lantern')) col = '#4fe08a'; // ~x196,y104
      line(c, x, y, x, y + 12, 'rgba(20,12,40,0.9)', 2);
      lantern(c, x, y + 30, 0.92, col, t, i * 1.3 + si * 2);
    }
  });
  // street floor with warm pools of light
  rect(c, 0, 392, W, H - 392, grad(c, 0, 392, 0, H, [[0, '#3d2247'], [1, '#221236']]));
  for (const x of [110, 298, 486]) ellipse(c, x, 448, 105, 26, 'rgba(255,180,100,0.14)');
  const r2 = rng(67);
  for (let i = 0; i < 40; i++) ellipse(c, r2() * W, 400 + r2() * 84, 12 + r2() * 16, 4, 'rgba(200,170,255,0.10)');
  // stall back walls, warm against the night, with garlands of bulbs
  rect(c, 34, 238, 172, 154, '#3a2145'); rect(c, 426, 238, 150, 154, '#33204a');
  rect(c, 34, 238, 172, 154, 'rgba(255,170,90,0.08)'); rect(c, 426, 238, 150, 154, 'rgba(255,170,90,0.08)');
  for (const [gx, gw] of [[40, 160], [432, 138]]) {
    c.beginPath(); c.moveTo(gx, 252); c.quadraticCurveTo(gx + gw / 2, 282, gx + gw, 252);
    c.strokeStyle = 'rgba(20,12,40,0.85)'; c.lineWidth = 2.2; c.stroke();
    for (let i = 0; i < 7; i++) {
      const f = (i + 0.5) / 7;
      const x = gx + f * gw, y = 252 + Math.sin(f * Math.PI) * 15;
      glow(c, x, y + 6, 13, 'rgba(255,205,120,0.55)');
      circle(c, x, y + 6, 3.6, ['#ffd166', '#ff7d9c', '#7fe0a8'][i % 3]);
    }
  }
  // a proper canopy: striped trapezoid with a scalloped valance
  const canopy = (x, w, cols) => {
    const n = 7, top = 192, bot = 240;
    for (let i = 0; i < n; i++) {
      const tx0 = x + 14 + (w - 28) * i / n, tx1 = x + 14 + (w - 28) * (i + 1) / n;
      const bx0 = x + w * i / n, bx1 = x + w * (i + 1) / n;
      poly(c, [[tx0, top], [tx1, top], [bx1, bot], [bx0, bot]], cols[i % 2]);
      c.beginPath(); c.arc((bx0 + bx1) / 2, bot, (bx1 - bx0) / 2, 0, Math.PI);
      c.fillStyle = cols[i % 2]; c.fill();
    }
    rect(c, x + 10, top - 6, w - 20, 8, '#4a2c20');
  };
  // left stall: striped awning (difference), counter, jars, cat on a crate
  const awn = d.has('awning') ? ['#3f8fe0', '#eaf6ff'] : ['#e04b5a', '#fff1dd'];
  canopy(24, 188, awn);
  rect(c, 40, 242, 8, 150, '#4a2c20'); rect(c, 190, 242, 8, 150, '#4a2c20');
  rect(c, 34, 330, 172, 62, '#6e4230'); rect(c, 34, 322, 172, 12, '#8a5638');
  for (let i = 0; i < 5; i++) { // spice jars on the counter
    const x = 56 + i * 34;
    rrect(c, x, 292, 24, 32, 5, ['#e0a339', '#c84b4b', '#7fae4c', '#d97b39', '#a85fd0'][i]);
    rect(c, x - 2, 286, 28, 8, '#3a241e');
    ellipse(c, x + 12, 306, 7, 9, 'rgba(255,255,255,0.28)');
  }
  lantern(c, 60, 272, 0.7, '#ffb35c', t, 5); lantern(c, 182, 272, 0.7, '#ff5f6d', t, 7);
  // crate + cat (difference)
  rrect(c, 92, 398, 74, 48, 3, '#7a5636');
  line(c, 92, 414, 166, 414, 'rgba(40,24,14,0.6)', 3); line(c, 92, 430, 166, 430, 'rgba(40,24,14,0.6)', 3);
  if (!d.has('cat')) {
    c.save(); c.translate(128, 384);
    ellipse(c, 0, 8, 26, 13, '#5a4878');                       // curled body
    circle(c, 20, -2, 12, '#5a4878');                          // head
    poly(c, [[12, -11], [15, -22], [20, -12]], '#5a4878');    // ears
    poly(c, [[22, -12], [28, -21], [30, -10]], '#5a4878');
    curve(c, -24, 12, -40, 2, -34, -12, '#5a4878', 6);         // tail
    circle(c, 24, -4, 2.2, '#ffd166'); circle(c, 16, -4, 2.2, '#ffd166');
    curve(c, 10, 6, 20, 11, 30, 5, '#e04b5a', 4); circle(c, 20, 11, 3.4, '#ffd166');
    c.restore();
  } else { // a folded cloth where the cat was
    rrect(c, 104, 382, 50, 16, 6, '#3f8a8a'); rect(c, 104, 388, 50, 4, '#ffd166');
  }
  // centre fruit cart; the pile is a difference
  rect(c, 252, 356, 150, 14, '#8a5638');
  rect(c, 262, 370, 10, 52, '#54382a'); rect(c, 382, 370, 10, 52, '#54382a');
  circle(c, 276, 436, 17, '#3a241e'); circle(c, 276, 436, 7, '#8a653e');
  circle(c, 382, 436, 17, '#3a241e'); circle(c, 382, 436, 7, '#8a653e');
  line(c, 402, 362, 438, 330, '#54382a', 6);
  const fruitCol = d.has('fruit') ? '#d63a4b' : '#f08a2e';
  const fruitHi = d.has('fruit') ? '#ff8a96' : '#ffc46b';
  for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) {
    const x = 282 + i * 24 + row * 12, y = 344 - row * 19;
    circle(c, x, y, 12, fruitCol); circle(c, x - 4, y - 4, 4, fruitHi);
    if (d.has('fruit')) leaf(c, x, y - 11, 13, -0.9, '#3f9e63', '#2e7d4f');
  }
  for (let i = 0; i < 4; i++) { // melons beside the pile
    ellipse(c, 262 + i * 6, 392 + (i % 2) * 16, 17, 12, '#3f8a5c', 0.3);
    curve(c, 250 + i * 6, 384 + (i % 2) * 16, 262 + i * 6, 392 + (i % 2) * 16, 274 + i * 6, 384 + (i % 2) * 16, 'rgba(20,60,35,0.6)', 2);
  }
  lantern(c, 258, 300, 0.8, '#ffd166', t, 3); lantern(c, 398, 300, 0.8, '#ff7d9c', t, 9);
  line(c, 258, 252, 258, 282, '#2e1c16', 4); line(c, 398, 252, 398, 282, '#2e1c16', 4);
  // right noodle stall: sign (difference), banner (difference), steam bowls
  rect(c, 428, 242, 8, 150, '#4a2c20'); rect(c, 562, 242, 8, 150, '#4a2c20');
  canopy(418, 166, ['#1f9e9a', '#eafaf6']);
  rect(c, 426, 330, 150, 62, '#5c3a5e'); rect(c, 426, 322, 150, 12, '#7a4a7d');
  // hanging sign board
  line(c, 474, 240, 474, 168, 'rgba(20,12,40,0.9)', 3);
  rrect(c, 442, 168, 64, 56, 8, '#fff1dd');
  c.strokeStyle = '#c84b4b'; c.lineWidth = 4; c.beginPath(); c.roundRect(442, 168, 64, 56, 8); c.stroke();
  if (d.has('sign')) { // a star instead of the noodle bowl
    c.save(); c.translate(474, 196); c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 9 : 21;
      i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath(); c.fillStyle = '#e0a339'; c.fill(); c.restore();
  } else { // steaming noodle bowl glyph
    c.beginPath(); c.arc(474, 196, 19, 0.15 * Math.PI, 0.85 * Math.PI); c.closePath();
    c.fillStyle = '#c84b4b'; c.fill();
    rect(c, 452, 192, 44, 5, '#8a2f3a');
    for (const dx of [-9, 0, 9]) curve(c, 474 + dx, 186, 474 + dx + 5, 176, 474 + dx, 168 + 4, '#7a6a8a', 2.6);
    line(c, 486, 188, 502, 172, '#8a5a30', 3); line(c, 492, 192, 506, 178, '#8a5a30', 3);
  }
  // banner across the stall front: dots vs stripes (difference)
  rrect(c, 404, 282, 68, 48, 5, '#ffd166');
  c.save(); c.beginPath(); c.roundRect(404, 282, 68, 48, 5); c.clip();
  if (d.has('banner')) { for (let i = 0; i < 5; i++) rect(c, 404 + i * 15, 282, 8, 48, '#e04b5a'); }
  else for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) circle(c, 416 + i * 16, 294 + j * 14, 4.6, '#e04b5a');
  c.restore();
  // bowls with rising steam on the counter
  for (const x of [462, 506, 544]) {
    c.beginPath(); c.arc(x, 312, 16, 0.1 * Math.PI, 0.9 * Math.PI); c.closePath();
    c.fillStyle = '#eaf6ff'; c.fill();
    ellipse(c, x, 311, 16, 4.5, '#f2c14e');
    const wob = Math.sin(t * 2.4 + x) * 3;
    curve(c, x - 5, 300, x - 9 + wob, 288, x - 4, 278, 'rgba(240,240,255,0.75)', 2.6);
    curve(c, x + 5, 300, x + 9 - wob, 288, x + 4, 278, 'rgba(240,240,255,0.6)', 2.6);
  }
  // paper umbrella + stool, foreground right
  poly(c, [[520, 420], [596, 420], [558, 384]], '#e04b5a');
  for (let i = 0; i < 4; i++) line(c, 558, 384, 528 + i * 20, 420, 'rgba(255,255,255,0.5)', 2.4);
  line(c, 558, 384, 558, 470, '#54382a', 4);
  rrect(c, 470, 440, 40, 10, 3, '#8a5638'); rect(c, 476, 450, 7, 26, '#54382a'); rect(c, 498, 450, 7, 26, '#54382a');
}

// ---------- 4 · Alpine Cabin ----------
function pine(c, x, y, s, snowCap) {
  rect(c, x - 4 * s, y - 26 * s, 8 * s, 28 * s, '#4a3226');
  for (let i = 0; i < 3; i++) {
    const wHalf = (44 - i * 11) * s, top = y - (58 + i * 34) * s, base = y - (18 + i * 34) * s;
    poly(c, [[x - wHalf, base], [x + wHalf, base], [x, top]], ['#1f4d3a', '#256b4a', '#2e7d57'][i]);
    if (snowCap) poly(c, [[x - wHalf * 0.42, top + 16 * s], [x + wHalf * 0.42, top + 16 * s], [x, top]], 'rgba(240,248,255,0.92)');
  }
}
function paintCabin(c, d, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 330, [[0, '#0e1e42'], [0.6, '#274a7d'], [1, '#7fb2d9']]));
  stars(c, 71, 90, 210, '#ffffff', t);
  // aurora ribbons
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 58 + k * 26 + Math.sin(x / 90 + t * 0.35 + k * 1.7) * 16;
      x ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = ['rgba(90,255,190,0.30)', 'rgba(120,220,255,0.22)', 'rgba(190,140,255,0.18)'][k];
    c.lineWidth = 15 - k * 3; c.lineCap = 'round'; c.stroke();
  }
  // moon: full vs crescent (difference)
  glow(c, 84, 74, 54, 'rgba(220,235,255,0.45)');
  circle(c, 84, 74, 25, '#f2f6ff');
  circle(c, 76, 66, 5, '#d8e2f2'); circle(c, 93, 83, 4, '#d8e2f2');
  if (d.has('moon')) circle(c, 98, 66, 22, '#16294f');
  // mountain ranges
  poly(c, [[0, 300], [110, 168], [205, 258], [300, 150], [405, 262], [500, 180], [596, 272], [596, 330], [0, 330]], '#3d6391');
  for (const [x, y] of [[110, 168], [300, 150], [500, 180]])
    poly(c, [[x - 30, y + 38], [x + 30, y + 38], [x + 10, y + 24], [x, y + 34], [x - 12, y + 22], [x, y]], '#eaf4ff');
  poly(c, [[0, 330], [80, 252], [170, 318], [470, 306], [596, 252], [596, 360], [0, 360]], '#2c4a70');
  // snowfield
  rect(c, 0, 348, W, H - 348, grad(c, 0, 348, 0, H, [[0, '#dfeefc'], [1, '#a9c8e8']]));
  ellipse(c, 120, 420, 150, 30, 'rgba(255,255,255,0.55)');
  ellipse(c, 500, 452, 160, 34, 'rgba(255,255,255,0.45)');
  ellipse(c, 330, 486, 220, 26, 'rgba(190,215,245,0.6)');
  // frozen lake sheen, lower right
  ellipse(c, 478, 466, 104, 20, 'rgba(150,205,245,0.55)');
  curve(c, 410, 462, 470, 454, 540, 464, 'rgba(255,255,255,0.8)', 2.4);
  // pines; the tall left one may lose its snow (difference)
  pine(c, 66, 356, 1.25, !d.has('pine'));
  pine(c, 128, 372, 0.85, true);
  pine(c, 540, 366, 1.05, true);
  pine(c, 584, 392, 0.8, true);
  pine(c, 196, 352, 0.62, true);
  pine(c, 452, 348, 0.58, true);
  // cabin centre
  const wall = '#7a4a30';
  rect(c, 236, 272, 168, 104, wall);
  for (let y = 284; y < 376; y += 15) line(c, 236, y, 404, y, 'rgba(50,28,16,0.5)', 3);
  poly(c, [[218, 278], [422, 278], [320, 196]], '#54382a');                    // roof
  poly(c, [[218, 278], [422, 278], [320, 196]], 'rgba(0,0,0,0)');
  poly(c, [[232, 266], [408, 266], [320, 196]], '#eaf4ff');                    // snow blanket
  poly(c, [[252, 252], [388, 252], [320, 196]], '#ffffff');
  // chimney + smoke puffs (one puff is a difference)
  rect(c, 372, 196, 26, 44, '#8a5a4a'); rect(c, 368, 190, 34, 10, '#6e4638');
  ellipse(c, 385, 190, 18, 6, '#ffffff');
  const puffs = d.has('smoke') ? [[398, 168, 13], [428, 138, 19]] : [[398, 168, 13], [392, 128, 17], [428, 138, 19]];
  for (const [x, y, r] of puffs) {
    const drift = Math.sin(t * 0.7 + y) * 3;
    circle(c, x + drift, y, r, 'rgba(235,242,252,0.88)');
    circle(c, x + drift + r * 0.7, y + 4, r * 0.7, 'rgba(235,242,252,0.75)');
  }
  // windows: one may go dark (difference); door with wreath
  const win = (x, lit) => {
    rrect(c, x, 292, 34, 40, 3, lit ? '#ffca7a' : '#22344f');
    if (lit) glow(c, x + 17, 312, 40, 'rgba(255,190,100,0.5)');
    line(c, x + 17, 292, x + 17, 332, '#54382a', 3.4); line(c, x, 312, x + 34, 312, '#54382a', 3.4);
    c.strokeStyle = '#54382a'; c.lineWidth = 4; c.beginPath(); c.roundRect(x, 292, 34, 40, 3); c.stroke();
    rect(c, x - 3, 332, 40, 6, '#ffffff');
  };
  win(258, true);
  win(352, !d.has('window'));
  rrect(c, 306, 296, 40, 80, 4, '#4a6e4f');
  c.strokeStyle = '#33513a'; c.lineWidth = 4; c.beginPath(); c.roundRect(306, 296, 40, 80, 4); c.stroke();
  circle(c, 338, 338, 4, '#ffd166');
  c.beginPath(); c.arc(326, 316, 11, 0, Math.PI * 2); c.strokeStyle = '#2e7d4f'; c.lineWidth = 6; c.stroke();
  circle(c, 318, 308, 3.4, '#e04b5a'); circle(c, 334, 310, 3.4, '#e04b5a'); circle(c, 326, 326, 3.4, '#ffd166');
  // porch lantern + footprints to the door
  glow(c, 296, 292, 26, 'rgba(255,200,110,0.65)'); rrect(c, 290, 282, 12, 17, 3, '#ffe2a0');
  const r = rng(83);
  for (let i = 0; i < 7; i++) ellipse(c, 318 + (i % 2 ? 12 : -12) + r() * 4, 392 + i * 14, 7, 4.4, 'rgba(140,175,220,0.75)', 0.3);
  // woodpile left of cabin; a log is a difference
  const logAt = (x, y) => { circle(c, x, y, 11, '#a87a4e'); circle(c, x, y, 6.5, '#c9a06a'); circle(c, x, y, 2.6, '#8a6238'); };
  logAt(196, 428); logAt(220, 428); logAt(208, 408);
  if (!d.has('logs')) logAt(232, 428); else logAt(184, 408);
  rect(c, 182, 438, 66, 6, 'rgba(120,160,205,0.6)');
  // snowman left; scarf colour is a difference
  circle(c, 122, 442, 30, '#ffffff'); circle(c, 122, 402, 21, '#ffffff'); circle(c, 122, 372, 15, '#ffffff');
  ellipse(c, 122, 466, 34, 8, 'rgba(150,185,225,0.6)');
  circle(c, 117, 368, 2.4, '#22344f'); circle(c, 128, 368, 2.4, '#22344f');
  poly(c, [[122, 372], [142, 376], [122, 378]], '#f08a2e');
  circle(c, 122, 398, 3, '#22344f'); circle(c, 122, 412, 3, '#22344f');
  const scarf = d.has('scarf') ? '#3f8fe0' : '#e04b5a';
  rrect(c, 104, 382, 37, 10, 5, scarf);
  rrect(c, 130, 388, 11, 30, 4, scarf); rect(c, 130, 410, 11, 4, 'rgba(255,255,255,0.65)');
  line(c, 104, 404, 76, 382, '#6e4630', 4.4); line(c, 86, 390, 76, 372, '#6e4630', 3.4);
  line(c, 140, 404, 168, 388, '#6e4630', 4.4);
  // deer right; the second antler is a difference
  c.save(); c.translate(504, 356);
  ellipse(c, 0, 26, 34, 20, '#a8744a');                       // body
  ellipse(c, -4, 30, 24, 13, '#c08d5c');
  for (const dx of [-22, -12, 16, 26]) rect(c, dx, 38, 7, 34, '#8a5f3c');
  rect(c, -24, 68, 10, 6, '#5c3d26'); rect(c, 24, 68, 10, 6, '#5c3d26');
  poly(c, [[24, 14], [40, -16], [52, -10], [36, 22]], '#a8744a'); // neck
  ellipse(c, 52, -14, 15, 10, '#b98356', 0.35);               // head
  circle(c, 64, -9, 4.4, '#3a2418'); circle(c, 50, -18, 3, '#241812');
  ellipse(c, 40, -24, 8, 4, '#a8744a', -0.6);                 // ear
  const antler = (x, flip) => {
    curve(c, x, -24, x + flip * 4, -44, x + flip * 12, -54, '#e8dcc4', 4);
    curve(c, x + flip * 5, -40, x + flip * 14, -44, x + flip * 18, -52, '#e8dcc4', 3);
    curve(c, x + flip * 2, -33, x - flip * 6, -40, x - flip * 8, -48, '#e8dcc4', 3);
  };
  antler(46, -1);
  if (d.has('deer')) antler(56, 1);
  circle(c, -32, 18, 8, '#f2e7d5');                           // tail
  for (const [x, y] of [[-14, 18], [2, 24], [14, 14]]) circle(c, x, y, 3.4, 'rgba(255,244,224,0.8)');
  c.restore();
  // sled foreground right; paint colour is a difference
  const sled = d.has('sled') ? '#1f9e9a' : '#c84b4b';
  c.save(); c.translate(448, 436); c.rotate(-0.04);
  for (let i = 0; i < 4; i++) rrect(c, -44, -14 + i * 9, 92, 7, 3, sled);
  rect(c, -36, 22, 8, 12, '#6e4630'); rect(c, 30, 22, 8, 12, '#6e4630');
  curve(c, -52, 38, 0, 44, 54, 36, '#8a5a30', 5);
  curve(c, 54, 36, 66, 30, 64, 18, '#8a5a30', 5);
  curve(c, 48, -12, 66, -26, 84, -20, '#c9a86a', 3.4);        // tow rope
  rrect(c, -18, -34, 40, 22, 5, '#3f6ea8'); rect(c, -18, -26, 40, 5, '#ffd166'); // parcel
  c.restore();
  // falling snow, identical in both panels
  const r2 = rng(101);
  for (let i = 0; i < 80; i++) {
    const x = (r2() * W + Math.sin(t * 0.8 + i) * 12 + W) % W;
    const y = (r2() * H + t * (16 + r2() * 22)) % H;
    c.globalAlpha = 0.5 + r2() * 0.5;
    circle(c, x, y, 1.4 + r2() * 2.2, '#ffffff');
  }
  c.globalAlpha = 1;
}

// ---------- 5 · The Coral Observatory ----------
function fish(c, x, y, s, col, fin, flip = 1) {
  c.save(); c.translate(x, y); c.scale(flip * s, s);
  ellipse(c, 0, 0, 17, 9, col);
  poly(c, [[-15, 0], [-27, -10], [-27, 10]], fin);
  poly(c, [[-2, -8], [6, -15], [10, -7]], fin);
  circle(c, 10, -2, 2.6, '#10222e');
  curve(c, 4, -7, 0, 0, 4, 7, 'rgba(16,34,46,0.45)', 2.2);
  c.restore();
}
function coralBranch(c, x, y, s, col, seed) {
  const r = rng(seed);
  const branch = (bx, by, ang, len, w, depth) => {
    const ex = bx + Math.cos(ang) * len, ey = by + Math.sin(ang) * len;
    line(c, bx, by, ex, ey, col, w);
    circle(c, ex, ey, w * 0.62, col);
    if (depth === 0) return;
    branch(ex, ey, ang - 0.35 - r() * 0.3, len * 0.72, w * 0.72, depth - 1);
    branch(ex, ey, ang + 0.3 + r() * 0.35, len * 0.68, w * 0.7, depth - 1);
  };
  branch(x, y, -Math.PI / 2, 34 * s, 9 * s, 3);
}
function paintReef(c, d, t) {
  rect(c, 0, 0, W, H, grad(c, 0, 0, 0, H, [[0, '#7fd8e8'], [0.35, '#2e8fb8'], [0.75, '#17557f'], [1, '#0d3358']]));
  // god rays from the surface
  for (let i = 0; i < 5; i++) {
    const x = 60 + i * 118 + Math.sin(t * 0.4 + i * 2) * 10;
    poly(c, [[x, 0], [x + 34, 0], [x + 96, 360], [x + 30, 360]], 'rgba(220,250,255,0.10)');
  }
  // sunken stone arch, backdrop
  c.beginPath(); c.arc(298, 430, 238, Math.PI, 0); c.lineTo(536, 492); c.lineTo(470, 492);
  c.arc(298, 430, 172, 0, Math.PI, true); c.lineTo(60, 492); c.closePath();
  c.fillStyle = 'rgba(38,84,104,0.85)'; c.fill();
  c.strokeStyle = 'rgba(120,190,200,0.35)'; c.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + i / 6 * Math.PI;
    line(c, 298 + Math.cos(a) * 172, 430 + Math.sin(a) * 172, 298 + Math.cos(a) * 238, 430 + Math.sin(a) * 238, 'rgba(20,50,66,0.7)', 4);
  }
  // sandy floor
  poly(c, [[0, 438], [140, 420], [320, 436], [470, 418], [596, 434], [596, 492], [0, 492]], '#e8d9a8');
  poly(c, [[0, 462], [200, 446], [420, 460], [596, 450], [596, 492], [0, 492]], '#dcc488');
  const r = rng(113);
  for (let i = 0; i < 46; i++) ellipse(c, r() * W, 432 + r() * 54, 3 + r() * 7, 2, 'rgba(160,130,80,0.5)');
  for (let i = 0; i < 10; i++) { // shells
    const x = 24 + r() * 548, y = 448 + r() * 34;
    c.beginPath(); c.arc(x, y, 7, Math.PI, 0); c.closePath();
    c.fillStyle = i % 2 ? '#ffb7c9' : '#fff1dd'; c.fill();
    line(c, x, y, x, y - 7, 'rgba(160,110,90,0.6)', 1.6);
  }
  // seaweed forests left and right, swaying together
  const weed = (x, h, col, phase) => {
    for (let i = -1; i <= 1; i++) {
      c.beginPath(); c.moveTo(x + i * 10, 470);
      c.bezierCurveTo(x + i * 10 + Math.sin(t * 1.1 + phase + i) * 14, 470 - h * 0.4,
        x + i * 10 - Math.sin(t * 0.9 + phase) * 16, 470 - h * 0.75,
        x + i * 12 + Math.sin(t * 1.2 + phase + i * 2) * 18, 470 - h);
      c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
    }
  };
  weed(40, 190, '#1f7d5c', 0); weed(84, 140, '#2e9e6e', 2);
  weed(556, 200, '#1f7d5c', 4); weed(516, 130, '#2e9e6e', 1);
  // corals; the stag coral right may turn turquoise (difference)
  coralBranch(c, 524, 452, 1.15, d.has('coral') ? '#2fd8c8' : '#ff7d6b', 17);
  coralBranch(c, 66, 458, 0.95, '#ff9e5c', 29);
  coralBranch(c, 250, 466, 0.7, '#e07bd8', 43);
  // brain corals + tube sponges
  for (const [x, y, rr, col] of [[150, 452, 30, '#e0a35c'], [470, 458, 24, '#c86bb8'], [340, 468, 20, '#5cb8a8']]) {
    c.beginPath(); c.arc(x, y, rr, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill();
    for (let i = 1; i <= 3; i++) {
      c.beginPath(); c.arc(x, y, rr * i / 3.4, Math.PI * 1.08, Math.PI * 1.92);
      c.strokeStyle = 'rgba(60,30,50,0.4)'; c.lineWidth = 2.4; c.stroke();
    }
  }
  for (const [x, h, col] of [[196, 52, '#ffd166'], [214, 38, '#ffb35c'], [404, 44, '#ff8ab0']]) {
    rrect(c, x - 9, 466 - h, 18, h, 7, col);
    ellipse(c, x, 466 - h, 9, 4.6, 'rgba(90,40,60,0.65)');
  }
  // anemones; one bloom closes on the right (difference)
  const anemone = (x, y, col, open) => {
    ellipse(c, x, y + 8, 20, 10, col);
    const n = open ? 11 : 5;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i / (n - 1)) * Math.PI;
      const sway = Math.sin(t * 2 + i * 1.4 + x) * 3;
      curve(c, x, y + 4, x + Math.cos(a) * 16, y + Math.sin(a) * 16,
        x + Math.cos(a) * (open ? 24 : 13) + sway, y + Math.sin(a) * (open ? 24 : 13), col, 4.4);
      circle(c, x + Math.cos(a) * (open ? 24 : 13) + sway, y + Math.sin(a) * (open ? 24 : 13), 3.4, '#fff1f6');
    }
  };
  anemone(182, 398, '#ff7db8', !d.has('anemone'));
  anemone(120, 420, '#b88aff', true);
  anemone(486, 408, '#ff9e5c', true);
  // starfish on the sand (difference: it creeps away)
  if (!d.has('starfish')) {
    c.save(); c.translate(104, 442); c.rotate(0.4);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 9 : 21;
      i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath(); c.fillStyle = '#f08a3f'; c.fill();
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 - Math.PI / 2;
      circle(c, Math.cos(a) * 11, Math.sin(a) * 11, 2.4, '#ffd9a8');
    }
    circle(c, 0, 0, 3.4, '#ffd9a8');
    c.restore();
  }
  // treasure chest; the gem in its lid is a difference
  c.save(); c.translate(436, 430);
  rrect(c, -42, -6, 84, 40, 5, '#6e4630');
  c.beginPath(); c.arc(0, -6, 42, Math.PI, 0); c.closePath(); c.fillStyle = '#7d5238'; c.fill();
  for (const dx of [-28, 0, 28]) rect(c, dx - 5, -44, 10, 78, '#3a3f4a');
  rect(c, -42, -10, 84, 8, '#2e333e');
  rrect(c, -9, -16, 18, 22, 3, '#e0b45c'); circle(c, 0, -6, 4, '#5c4318');
  glow(c, 0, -34, 26, d.has('gem') ? 'rgba(80,255,170,0.5)' : 'rgba(255,90,120,0.5)');
  poly(c, [[0, -48], [11, -34], [0, -20], [-11, -34]], d.has('gem') ? '#2fe08a' : '#e83a5c');
  poly(c, [[0, -48], [11, -34], [-11, -34]], 'rgba(255,255,255,0.45)');
  for (const [x, y] of [[-52, 30], [-40, 36], [48, 32], [58, 26]]) {
    circle(c, x, y, 7, '#ffd166'); circle(c, x, y, 4, '#e0a339');
  }
  c.restore();
  // fish school arcing over the arch; one fish is a difference
  const school = [[96, 118], [130, 100], [152, 148], [186, 122], [118, 176], [214, 96], [246, 132]];
  school.forEach(([x, y], i) => {
    const swim = Math.sin(t * 2.2 + i * 1.7) * 4;
    const isDiff = i === 2;
    fish(c, x + swim, y + Math.cos(t * 1.8 + i) * 3, 0.95,
      isDiff && d.has('fish') ? '#ffd166' : '#3fa8d8',
      isDiff && d.has('fish') ? '#e09a39' : '#2e7fb8');
  });
  fish(c, 452, 220, 0.8, '#ff9e5c', '#e07b39', -1);
  fish(c, 492, 252, 0.65, '#ff7db8', '#d85a96', -1);
  fish(c, 96, 268, 0.7, '#7fe0a8', '#3fae72');
  // sea turtle gliding centre; a shell spot is a difference
  const tx = 306 + Math.sin(t * 0.45) * 14, ty = 196 + Math.cos(t * 0.6) * 7;
  c.save(); c.translate(tx, ty); c.rotate(Math.sin(t * 0.45) * 0.05);
  const paddle = Math.sin(t * 2.6) * 0.35;
  ellipse(c, -34, 26, 24, 10, '#3f8a6e', 0.7 + paddle);
  ellipse(c, 34, 26, 24, 10, '#3f8a6e', -0.7 - paddle);
  ellipse(c, -40, -18, 20, 9, '#35755e', -0.6 - paddle);
  ellipse(c, 40, -18, 20, 9, '#35755e', 0.6 + paddle);
  ellipse(c, 0, 0, 52, 38, '#2e7d5c');
  ellipse(c, 0, -2, 44, 31, '#3f9e72');
  for (const [x, y, rr] of [[-24, -12, 11], [0, -18, 12], [24, -12, 11], [-14, 8, 10], [14, 8, 10]]) {
    if (d.has('turtle') && x === 0 && y === -18) continue; // the missing spot
    c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2);
    c.fillStyle = '#256b4a'; c.fill();
    c.strokeStyle = 'rgba(220,255,230,0.5)'; c.lineWidth = 2; c.stroke();
  }
  circle(c, 62, -6, 14, '#4aa87e');                            // head
  circle(c, 67, -10, 3, '#10222e');
  curve(c, 66, 2, 72, 4, 76, 0, '#256b4a', 2.4);
  c.restore();
  // jellyfish; its colour is a difference
  const jx = 484 + Math.sin(t * 0.7) * 8, jy = 128 + Math.cos(t * 0.9) * 9;
  const jellyCol = d.has('jelly') ? 'rgba(190,130,255,0.85)' : 'rgba(255,150,200,0.85)';
  glow(c, jx, jy, 52, d.has('jelly') ? 'rgba(170,110,255,0.35)' : 'rgba(255,140,190,0.35)');
  c.beginPath(); c.arc(jx, jy, 30, Math.PI, 0); c.closePath(); c.fillStyle = jellyCol; c.fill();
  ellipse(c, jx, jy, 30, 8, jellyCol);
  ellipse(c, jx - 10, jy - 16, 11, 7, 'rgba(255,255,255,0.5)', -0.4);
  for (let i = -2; i <= 2; i++) {
    c.beginPath(); c.moveTo(jx + i * 11, jy + 6);
    c.bezierCurveTo(jx + i * 11 + Math.sin(t * 2 + i * 2) * 9, jy + 34,
      jx + i * 11 - Math.sin(t * 1.7 + i) * 9, jy + 56,
      jx + i * 12 + Math.sin(t * 2.3 + i * 3) * 7, jy + 80);
    c.strokeStyle = jellyCol; c.lineWidth = 4.4; c.lineCap = 'round'; c.stroke();
  }
  // seahorse by the arch; it turns away on the right (difference)
  c.save(); c.translate(364, 336); c.scale(d.has('seahorse') ? -1 : 1, 1);
  c.beginPath();
  c.moveTo(0, -34); c.quadraticCurveTo(16, -30, 14, -12);
  c.quadraticCurveTo(24, 6, 10, 20); c.quadraticCurveTo(-2, 32, -12, 24);
  c.quadraticCurveTo(-20, 16, -10, 12);
  c.strokeStyle = '#f2c14e'; c.lineWidth = 13; c.lineCap = 'round'; c.stroke();
  poly(c, [[2, -40], [26, -34], [4, -26]], '#f2c14e');          // snout
  poly(c, [[-4, -38], [-12, -50], [4, -44]], '#e0a339');        // coronet
  circle(c, 6, -34, 3, '#10222e');
  ellipse(c, -12, -6, 13, 7, 'rgba(255,220,150,0.8)', -0.7 + Math.sin(t * 10) * 0.25); // flutter fin
  for (let i = 0; i < 4; i++) line(c, -6 + i * 2, -20 + i * 12, 12, -16 + i * 12, 'rgba(160,110,30,0.55)', 2.6);
  c.restore();
  // bubble columns; one column only rises on the right (difference)
  const bubbles = (x, seed, n) => {
    const rr = rng(seed);
    for (let i = 0; i < n; i++) {
      const speed = 26 + rr() * 30, span = 300;
      const y = 452 - ((rr() * span + t * speed) % span);
      const bx = x + Math.sin(t * 2 + i * 2.1) * 6 + (rr() - 0.5) * 16;
      c.globalAlpha = 0.35 + rr() * 0.45;
      circle(c, bx, y, 2.6 + rr() * 4.6, 'rgba(230,250,255,0.5)');
      circle(c, bx - 1.6, y - 1.6, 1.3, '#ffffff');
    }
    c.globalAlpha = 1;
  };
  bubbles(120, 5, 12);
  bubbles(470, 9, 10);
  if (d.has('bubbles')) bubbles(226, 13, 14);
  // plankton sparkle
  const r2 = rng(127);
  for (let i = 0; i < 40; i++) {
    c.globalAlpha = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.9 + i * 2.7));
    circle(c, r2() * W, r2() * 400, 1.7, '#e8fbff');
  }
  c.globalAlpha = 1;
}

export const PAINTERS = {
  harbor: paintHarbor,
  glasshouse: paintGlasshouse,
  market: paintMarket,
  cabin: paintCabin,
  reef: paintReef,
};
