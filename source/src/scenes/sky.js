import { C, R, D, S, lg, rg, al, mix, spline, rng, sin, cos, PI, INK, RED, thread, clamp, lerp, ss, floor, max, min, n1, hypot, flatten } from '../kit.js';
import { cloud, canopy, puff } from '../props.js'; import { curl, leaf, flower, vine, border } from '../flora.js';
const PX = 590, PY = 1690, PR = 900, pl = (a, h) => [PX + sin(a) * (PR + h), PY - cos(a) * (PR + h)]; // planet
// ---- kite, local units, nose up -------------------------------------
const mir = d => d + ' ' + d.replace(/([A-Z])([^A-Z]*)/g, (m, c, a) => c + a.trim().split(/[ ,]+/).filter(Boolean).map((v, i) => i % 2 ? v : -v).join(' '));
const WING = 'M0 -128C70 -176 196 -150 270 -76C296 -50 318 -46 346 -64C338 -16 300 22 236 44C160 70 70 62 0 40C-70 62 -160 70 -236 44C-300 22 -338 -16 -346 -64C-318 -46 -296 -50 -270 -76C-196 -150 -70 -176 0 -128Z';
const WIN = 'M0 -108C70 -152 184 -130 256 -62C284 -36 304 -32 322 -40C308 -12 280 12 228 30C156 54 70 46 0 24C-70 46 -156 54 -228 30C-280 12 -308 -12 -322 -40C-304 -32 -284 -36 -256 -62C-184 -130 -70 -152 0 -108Z';
const MOONK = 'M-128 118C-150 176 -132 262 -66 292C-30 308 30 308 66 292C132 262 150 176 128 118C122 168 96 214 52 224C20 230 -20 230 -52 224C-96 214 -122 168 -128 118Z';
const MIN = 'M-126 150C-136 196 -118 252 -62 276C-28 290 28 290 62 276C118 252 136 196 126 150C114 196 86 230 50 240C20 246 -20 246 -50 240C-86 230 -114 196 -126 150Z';
const HEAD = 'M0 -128C-16 -140 -30 -164 -26 -186C-14 -180 -8 -188 0 -214C8 -188 14 -180 26 -186C30 -164 16 -140 0 -128Z';
function tassel(g, x, y, a, L, c1, c2) { g.at(x, y, 1, a, h => { h.cel(C(0, 5, 6), c2, 1.6); const d = `M-5 9C-9 ${L * .5} -12 ${L * .8} -9 ${L}L-4 ${L * .92}L0 ${L * 1.05}L5 ${L * .92}L10 ${L}C12 ${L * .8} 8 ${L * .5} 5 9Z`; h.cel(d, c1, 1.8, [[`M1 8L16 8L16 ${L * 1.1}L2 ${L}Z`, c2]]); h.segs([[-4, 14, -6, L * .85], [1, 14, 0, L * .9]], 1, INK); }); }
export function kite(g) {
  const A = '#c4162f', A2 = '#8d0f2c', GD = '#ffc55a', CR = '#fff0cf', TL = '#16a394', NV = '#1b1a4a';
  // humming bow and spine behind
  g.line(spline([[-150, -170], [-90, -214], [0, -230], [90, -214], [150, -170]], 0), 6, '#7a4a22'); g.line([[-150, -170], [0, -176], [150, -170]], 1.6, '#e9c78a', { taper: .02 });
  g.cel(R(-5, -236, 10, 540), '#a8692f', 2);
  // small back leaves between the wing and the moon
  for (const s of [-1, 1]) { leaf(g, 0, 118, 84, s < 0 ? PI + .5 : -.5, GD, s, { ink: 2.2, w: .36 }); leaf(g, 0, 122, 56, s < 0 ? PI + .16 : -.16, TL, s, { ink: 2, w: .4 }); leaf(g, 0, 78, 66, s < 0 ? PI + .62 : -.62, A, s, { ink: 2.2, w: .4 }); }
  // moon tail
  const sh = al('#a01c3c', .4);
  g.fill(MOONK, CR); g.fill(MIN, NV);
  g.clip(MIN, q => { for (const s of [-1, 1]) q.mat([s, 0, 0, 1, 0, 0], h => { const p = spline([[4, 262], [46, 262], [90, 236], [112, 200], [124, 160]], 0, 9); vine(h, p, t => lerp(24, 11, t), { n: 6, w: 3.2, stem: GD, leaf: [GD, TL], flower: [CR, A], seed: 4, to: .82, rib: NV }); }); flower(q, 0, 262, 27, 8, [CR, A, GD, NV]); });
  for (const s of [-1, 1]) border(g, spline([[0, 284], [36, 282], [72, 272], [104, 246], [126, 206], [131, 160]], 0, 8).map(p => [p[0] * s, p[1] + 9 - Math.abs(p[0]) * .02]), 9, 13, A);
  g.clip(MOONK, q => q.fill('M20 100L190 90L170 330L-30 330C60 300 100 240 118 120Z', sh)); g.ink(MOONK, 4.6); g.ink(MIN, 1.8);
  // wing
  g.fill(WING, CR); g.fill(WIN, A);
  g.clip(WIN, q => {
    q.fill('M0 -108C60 -60 60 -10 0 24C-60 -10 -60 -60 0 -108Z', NV);
    for (const s of [-1, 1]) q.mat([s, 0, 0, 1, 0, 0], h => {
      const p = spline([[36, -52], [86, -66], [138, -44], [190, -40], [242, -28], [306, -36]], 0, 10); vine(h, p, t => 46 * Math.pow(1 - t, .62) + 6, { n: 7, w: 5, stem: GD, leaf: [GD, CR], flower: [CR, NV, TL], seed: 7, from: .05, to: .86, rib: A2, bud: 16 });
      for (const [x, y, z, a] of [[96, -112, 1, .22], [168, -98, .9, .5], [226, -66, .7, .7], [70, 20, 1, .1], [138, 25, 1, -.1], [204, 14, .8, -.35], [262, -8, .55, -.6]]) h.at(x, y, z, a, u => { const d = y > -30 ? -1 : 1; leaf(u, 0, 0, 30, .15 * d, TL, d, { w: .34, rib: GD }); leaf(u, 0, 0, 30, PI - .15 * d, TL, -d, { w: .34, rib: GD }); leaf(u, 0, 0, 19, .95 * d, GD, d); leaf(u, 0, 0, 19, PI - .95 * d, GD, -d); flower(u, 0, 0, 9, 6, [CR, NV, GD]); });
      leaf(h, 10, -84, 34, .5, GD, 1); leaf(h, 10, 4, 34, -.5, GD, -1); leaf(h, 14, -62, 26, -.7, TL, 1); leaf(h, 14, -20, 26, .7, TL, -1);
    });
    flower(q, 0, -42, 44, 8, [CR, A, GD, NV], PI / 8);
  });
  // paper border: petals
  for (const s of [-1, 1]) { border(g, spline([[8, -120], [66, -146], [140, -140], [214, -100], [264, -62], [296, -42]], 0, 10).map(p => [p[0] * s, p[1] - 2]), 13, 17, A, GD); border(g, spline([[12, 36], [70, 50], [150, 52], [226, 38], [282, 10], [318, -24]], 0, 10).map(p => [p[0] * s, p[1] - 1]), 12, 16, TL, CR); }
  g.clip(WING, q => { q.fill('M-346 -64C-300 0 -120 40 0 20C140 40 280 10 346 -64L360 90L-360 90Z', sh); q.fill('M0 -128C60 -60 40 0 0 40L30 60C80 20 70 -90 30 -150Z', al('#5a0a3a', .4)); q.fill('M-268 -76C-196 -148 -70 -172 0 -126L0 -118C-70 -160 -190 -138 -262 -70Z', al('#ffffff', .75)); });
  g.ink(WING, 5.4); g.ink(WIN, 1.8);
  // ribs, held with thread
  g.segs([[0, -128, 0, 40]], 5, '#a8692f'); g.segs([[-2, -128, -2, 40]], 1.4, '#efc98c');
  g.cel(HEAD, GD, 3.4, [['M2 -214L40 -214L40 -120L2 -120Z', '#c97a24']]); leaf(g, 0, -138, 34, -PI / 2, A, 1); leaf(g, 0, -138, 34, -PI / 2, A2, -1);
  tassel(g, 344, -62, -.5, 74, GD, A); tassel(g, -344, -62, .5, 74, GD, A); tassel(g, 128, 118, -.25, 54, A, A2); tassel(g, -128, 118, .25, 54, A, A2);
}
// ---- stars: one per hole of the microphone mesh (pitch SP) ----------
export const SP = 100; const h2 = (i, j, k) => { const x = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return x - floor(x); };
export function starField(g, t, e, reg, lit) {
  const x0 = reg[0], y0 = reg[1], x1 = reg[2], y1 = reg[3], ry = SP * .866, B = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], k = g.k;
  for (let j = floor(y0 / ry) - 1; j <= y1 / ry + 1; j++) for (let i = floor(x0 / SP) - 1; i <= x1 / SP + 1; i++) {
    const a = h2(i, j, 1), hx = (i + (j & 1) * .5) * SP, hy = j * ry, x = lerp(hx, hx + (h2(i, j, 2) - .5) * SP * 1.1, e), y = lerp(hy, hy + (h2(i, j, 3) - .5) * SP * 1.1, e);
    const m = Math.pow(a, 5), sz = lerp(2.4, .7 + m * 5.2, e); if (sz * k < .16) continue;
    const tw = m > .1 ? .75 + .25 * sin(t * (1 + a * 2) + i * 3) : 1, b = m > .62 ? 3 : (i + j * 2 & 3) % 3, p = B[b], s = sz * tw;
    if (m > .62) { const q = s * 2.4; p.moveTo(x, y - q); p.quadraticCurveTo(x, y, x + q, y); p.quadraticCurveTo(x, y, x, y + q); p.quadraticCurveTo(x, y, x - q, y); p.quadraticCurveTo(x, y, x, y - q); }
    else { p.moveTo(x + s, y); p.arc(x, y, s, 0, 7); }
  }
  if (e > .4) { const d = new Path2D(), P2 = SP * .37; for (let j = floor(y0 / P2); j <= y1 / P2; j++) for (let i = floor(x0 / P2); i <= x1 / P2; i++) { const a = h2(i, j, 7), s = (.5 + a * a * 1.5) * (e - .4) / .6; if (a < .3 || s * k < .3) continue; const x = (i + h2(i, j, 8)) * P2, y = (j + h2(i, j, 9)) * P2; d.rect(x, y, s, s); } g.raw(d, '#a9b8ff', reg); }
  ['#9fb4ff', '#dfe6ff', '#ffd9b0', '#fffbe8'].forEach((c, i) => g.raw(B[i], c, reg));
}
const KX = 545, KY = 330, KS = 1.08;
const sway = (t, st) => ({ x: KX + sin(t * .5) * 9 + (st.px || 0) * 34, y: KY + sin(t * .37 + 1) * 7 + (st.py || 0) * 24, r: -.3 + sin(t * .43) * .035 + (st.px || 0) * .09 });
const town = [612, 700];
export default {
  id: 'sky', frame: { l: { core: [70, 0, 960, 960], side: 'r' }, p: { core: [120, 20, 860, 930] } },
  portal: { d: 'M545 793C530 766 528 716 548 690C566 664 592 652 612 652C632 652 658 664 676 690C696 716 694 766 679 793C650 789 580 789 545 793Z', inner: [553, 681, 118, 106], stand: '#ff9a4a' },
  layers: [
    { s(g) { g.fill(R(-7000, -7000, 14000, 14000), lg(0, -900, 0, 1100, [0, '#070922'], [.35, '#0c1138'], [.62, '#1a1f5c'], [.8, '#33307e'], [.92, '#6a3f8c'], [1, '#a4527f'])); } },
    { draw(g, t, st, ph) { starField(g, t, ph < 0 ? ss(-.62, -.1, ph) : 1, g.reg, st); } },
    { s(g) { // moon with cel maria
      const X = 730, Y = 236, r = 208; g.glow(X, Y, 520, '#9fa8ff', .34); g.fill(C(X, Y, r + 26), al('#b9c0ff', .14)); g.fill(C(X, Y, r + 11), al('#d9dcff', .16));
      g.fill(C(X, Y, r), '#fff3cf'); g.clip(C(X, Y, r), q => { q.fill(C(X - 60, Y - 60, r * 1.22), '#fff9e4'); const m = (x, y, a, b, s) => q.fill(puff(x, y, a, b, 7, s, .6), '#f1d7a4'); m(X + 40, Y - 20, 190, 90, 3); m(X - 80, Y + 60, 130, 60, 8); m(X + 70, Y + 90, 160, 60, 12); q.fill(`M${X + 60} ${Y - r - 10}C${X + 190} ${Y - 90} ${X + 170} ${Y + 110} ${X - 20} ${Y + r + 10}L${X + r + 30} ${Y + r}L${X + r + 30} ${Y - r}Z`, al('#d59a8b', .42)); for (const [a, b, c] of [[-90, -110, 20], [-130, -10, 13], [-30, 120, 24], [110, -110, 16], [-60, -40, 9], [20, -140, 10], [130, 40, 12]]) { q.fill(C(X + a, Y + b, c, c * .9), '#e8c78f'); q.fill(C(X + a + c * .18, Y + b + c * .2, c * .8, c * .7), '#fff3cf'); } q.dots(X - 20, Y - r, r * 1.4, r * 2, 9, 3.6, al('#c98577', .5), (u, v) => u * 1.3 - .35); });
      g.ink(C(X, Y, r), 3.4, '#2b2350'); } },
    { draw(g, t) { const dr = (x, y, w, h, s, c, v) => { const X = x + ((t * v + 4000) % 1) * 0 + sin(t * v) * 40; g.sprite('ck' + s, [x - w * .7, y - h * 1.6, x + w * .7, y + h * .9], q => cloud(q, x, y, w, h, s, c)); }; g.at(sin(t * .05) * 26, 0, 1, 0, () => { dr(985, 470, 420, 120, 5, ['#aab4f4', '#6a70c4', '#474c9c']); dr(1500, 330, 520, 150, 15, ['#8e97e0', '#555bac', '#3b3f86']); dr(-760, 300, 420, 90, 25, ['#3d4490', '#2c3274', '#232760']); }); g.at(sin(t * .04 + 2) * 34, 0, 1, 0, () => { dr(250, 640, 470, 110, 6, ['#8f95e6', '#585db2', '#3f4490']); dr(-420, 760, 760, 150, 16, ['#5d63b8', '#43488f', '#343878']); }); } },
    { s(g) { planet(g); } },
    { draw(g, t, st) { // string, then kite
      const k = sway(t, st), c = cos(k.r), s = sin(k.r), p = (x, y) => [k.x + (c * x - s * y) * KS, k.y + (s * x + c * y) * KS]; const a = p(0, -60), b = p(0, 40), m = p(6, 70);
      g.at(k.x, k.y, KS, k.r, h => h.sprite('kite', [-430, -260, 430, 340], kite));
      const tx = town[0], ty = town[1] - 40, q = []; for (let i = 0; i <= 26; i++) { const u = i / 26, sag = sin(u * PI) * (-90 + sin(t * .6) * 10 - (st.px || 0) * 60), v = u * u * .35 + u * .65; q.push([lerp(m[0], tx, v) + sag, lerp(m[1], ty, u) + sin(u * 9 + t * 1.6) * 3 * sin(u * PI)]); }
      thread(g, q, 3.4, { taper: .001 }); g.fill(C(m[0], m[1], 5), RED); g.line([a, m], 2.4, RED); g.line([b, m], 2.4, RED);
    } },
    { s(g) { // light bubble round the town, flat bands
      const [x, y] = [612, 742]; g.clip(D([[0, 0], [1200, 0], [1200, 795], [0, 795]]), q => { [[230, '#ff8a4a', .16], [165, '#ff9a4e', .24], [116, '#ffb45c', .4]].forEach(([r, c, a]) => q.fill(C(x, y - 6, r, r * .94), al(c, a))); }); } },
  ],
  over: [{ s(g) { // rim of the bubble and little houses in front
      const d = 'M545 793C530 766 528 716 548 690C566 664 592 652 612 652C632 652 658 664 676 690C696 716 694 766 679 793'; g.ink(d, 3.2, '#ffe2a0', { flat: 0, taper: .02 }); g.ink('M556 690C574 668 592 660 606 659', 2, '#ffffff'); front(g); } },
    { draw(g, t) { // a tiny car going round the planet
      const a = -.28 + ((t * .012) % .62), p = pl(a, 3), da = a; g.at(p[0], p[1], .3, da, h => { h.poly([[30, -16], [170, -34], [170, 6], [30, -6]], 'rgba(255,230,150,.35)'); h.cel('M-34 0L-34 -16Q-30 -20 -20 -21L-10 -34Q0 -38 14 -36L26 -21Q34 -20 36 -12L36 0Z', '#e8483c', 4); h.fill('M-6 -22L-2 -31Q6 -33 12 -31L18 -22Z', '#bfe6ff'); h.fill(C(-18, 0, 8), INK); h.fill(C(20, 0, 8), INK); }); } }],
};
const bandPts = (a0, a1, h, n, bump = 0, sd = 0) => { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push(pl(a, h + (bump ? (n1(i * .9 + sd) - .5) * bump : 0))); } return o; };
function planet(g) {
  const T = ['#3f6fb0', '#1f3f7c', '#152a5c', '#0f1d46', '#0b1537'];
  g.fill(C(PX, PY, PR + 34), al('#7f7df0', .22)); g.fill(C(PX, PY, PR + 15), al('#b59af6', .28));
  g.fill(C(PX, PY, PR), T[2]); const P = C(PX, PY, PR);
  g.clip(P, q => {
    q.fill(C(PX + 8, PY + 16, PR), T[1]); const lay = (h, c, b, s) => { const a = spline(bandPts(-1.5, 1.5, h, 44, b, s), 0, 4); q.poly([...a, [PX + 1100, PY + 1000], [PX - 1100, PY + 1000]], c); return a; };
    q.poly([...bandPts(-.62, -.16, -4, 20), ...bandPts(-.7, -.06, -46, 20, 12).reverse()], '#3b7fc0'); q.segs(Array.from({ length: 26 }, (_, i) => { const a = -.6 + n1(i * 3.3) * .46, h = -8 - n1(i * 7.7) * 32, p = pl(a, h), z = pl(a + .012 + n1(i) * .02, h); return [...p, ...z]; }), 1.6, '#cfe8ff');
    lay(-38, T[1], 14, 3); lay(-62, T[2], 18, 9);
    // padi terraces
    for (let i = 0; i < 6; i++) q.line(bandPts(.2 + i * .012, .46 - i * .02, -16 - i * 9, 16, 5, i), 2.2, i % 2 ? '#5fc0b0' : '#2f8a92');
    lay(-108, T[3], 24, 21); lay(-190, T[4], 40, 31);
    // roads of light and villages
    for (const [a0, a1, h0, h1, s] of [[.03, -.3, -18, -150, 1], [.05, .34, -20, -170, 2], [.02, .05, -16, -230, 3]]) { const p = []; for (let i = 0; i <= 24; i++) { const u = i / 24; p.push(pl(lerp(a0, a1, u) + sin(u * 7 + s) * .012 * u, lerp(h0, h1, u))); } q.line(p, 5, al('#ff9a4a', .35), { taper: .5 }); q.stroke(p, 1, al('#ffcf86', .5)); const r = rng(s); for (let i = 0; i < 24; i++) { const v = p[floor(r() * 24)]; q.raw((() => { const z = new Path2D(); z.arc(v[0] + (r() - .5) * 46, v[1] + (r() - .5) * 18, .9 + r() * 1.7, 0, 7); return z; })(), ['#ffd98a', '#ffb45c', '#fff1c4'][i % 3], [v[0] - 30, v[1] - 30, v[0] + 30, v[1] + 30]); } }
    const r = rng(5); for (let i = 0; i < 60; i++) { const p = pl((r() - .5) * 1.1, -120 - r() * 500); q.fill(C(p[0], p[1], 1 + r() * 1.6), al('#ffcf86', .25 + r() * .3)); }
    q.dots(PX - 900, 780, 1800, 330, 10, 3.4, al('#060b24', .5), (u, v) => v * 1.4 - .3);
  });
  g.ink(P, 4, '#0a0f2c'); g.line(bandPts(-.75, .1, -3.5, 40), 3, '#a9c4ff', { taper: .3 });
  // forest on the skyline
  const r = rng(9), G = [['#2f6d8a', '#1a4468', '#102c50'], ['#3b7d8c', '#1c4d66', '#12304e']]; for (let i = 0; i < 30; i++) { const a = -.62 + i * .044 + r() * .02; if (a > -.12 && a < .16) continue; const p = pl(a, 3 + r() * 5), w = 24 + r() * 24; g.at(p[0], p[1], 1, a, h => canopy(h, 0, 0, w, w * .62, i * 7 + 3, G[i % 2], 1.8, { n: 9 })); }
  const palm = (a, h, s) => { const p = pl(a, 0); g.at(p[0], p[1], s, a, q => { q.line(spline([[0, 0], [4, -26], [14, -56]], 0, 6), 5, '#132a4a', { taper: .02 }); for (let i = 0; i < 7; i++) q.line(spline([[14, -56], [14 + cos(-2.9 + i * .5) * 18, -62 + sin(-2.9 + i * .5) * 12], [14 + cos(-2.9 + i * .5) * 34, -50 + sin(-2.9 + i * .5) * 12]], 0, 5), 6, i % 2 ? '#2f7a86' : '#1b4c68'); }); };
  palm(-.2, 0, .8); palm(-.17, 0, .55); palm(.2, 0, .7); palm(.42, 0, .8);
  // stilt house, football pitch lights
  const hs = (a, s) => { const p = pl(a, 0); g.at(p[0], p[1], s, a, q => { q.segs([[-20, 0, -20, -14], [0, 0, 0, -14], [20, 0, 20, -14]], 3, INK); q.cel(R(-26, -34, 52, 21), '#5a4a86', 2.4, [[R(4, -34, 30, 21), '#3d3268']]); q.cel('M-34 -33L-14 -58L14 -58L34 -33Z', '#c4574a', 2.6, [['M2 -58L40 -33L4 -33Z', '#8a3048']]); q.fill(R(-16, -30, 11, 12), '#ffd98a'); q.fill(R(8, -30, 9, 12), '#ffb45c'); q.line([[-34, 0], [-27, -13]], 3); }); }; hs(-.26, .8); hs(.27, .7); hs(-.44, .7);
  // a small boat with a lantern, a signal dish, floodlit goalposts
  { const p = pl(-.36, -22); g.at(p[0], p[1], .8, -.34, q => { q.cel('M-30 -6Q0 4 32 -10L24 6Q0 12 -22 6Z', '#c98a4a', 2.4, [['M-30 0Q0 10 30 0V14H-30Z', '#7a4a4a']]); q.segs([[-4, -2, -4, -34]], 2.4, INK); q.cel(C(-4, -36, 5, 6), '#ffd98a', 1.8); q.glow(-4, -36, 26, '#ffcf70', .7); q.cel('M8 -6C6 -18 10 -22 14 -22C20 -22 22 -14 20 -7Z', '#5a4a86', 1.8); q.cel('M4 -22L14 -30L24 -22Z', '#e0b070', 1.8); q.line([[20, -14], [40, -30]], 1.6); q.line([[40, -30], [42, -4]], .8, '#dfe6ff'); }); }
  { const p = pl(.335, 0); g.at(p[0], p[1], .7, .33, q => { q.segs([[-30, 0, -30, -20], [-30, -20, 6, -20], [6, -20, 6, 0]], 2.6, '#f4f6ff'); q.segs([[26, 0, 26, -58]], 3, INK); q.cel(R(16, -66, 20, 10), '#fff6cf', 2); q.glow(26, -60, 40, '#fff0b0', .6); q.fill(C(-10, -4, 3.4), '#ffffff'); }); }
}
function front(g) { // tiny silhouettes at the foot of the bubble, all below the inner window
  const r = rng(21); for (let i = 0; i < 17; i++) { const a = -.074 + i * .0122, p = pl(a, 2), w = 9 + r() * 6, h = 6 + r() * 9; g.at(p[0], p[1], 1, a, q => { if (i % 4 === 2) canopy(q, 0, -4, w * 1.6, 14, i, ['#7a4a78', '#3f2a5c', '#2a1c48'], 1); else { q.cel(R(-w / 2, -h, w, h + 5), i % 3 ? '#4a2f66' : '#38245a', 1.2, [[R(1, -h, w, h + 5), '#2a1c48']]); if (i % 3 === 0) q.cel(`M${-w * .65} ${-h}L0 ${-h - 6}L${w * .65} ${-h}Z`, '#8a3a56', 1.1); q.fill(R(-w * .3, -h + 3, 2.4, 3), '#ffd98a'); q.fill(R(w * .1, -h + 3, 2.4, 3), '#ffb45c'); } }); }
}
