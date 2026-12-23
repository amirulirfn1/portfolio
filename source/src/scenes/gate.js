import { C, R, D, S, lg, rg, al, mix, spline, rng, sin, cos, PI, INK, RED, thread, clamp, lerp, ss, floor, max, min, n1 } from '../kit.js';
import { canopy, puff } from '../props.js'; import { flower, leaf } from '../flora.js'; import { Cam } from '../persp.js';
const K = new Cam(500, 400, 800, 1.6), p = (x, y, z) => K.p(x, y, z), W = 5.6, H = 3.7, Z1 = 12, Z0 = .7, CW = 1.45, CH = 2.95, Z2 = 24;
const PZ = 800 / Z2, px0 = 500 - 1.12 * PZ, py0 = 400 - 1.12 * PZ, pw = 2.24 * PZ, ph_ = 2.72 * PZ;
const M = { wall: '#d3f3e6', wallS: '#a5dccf', wallD: '#6fb8b2', ceil: '#eafff8', floor: '#bfe6dc', tile: '#e9fbf4', teal: '#2f7f86', deep: '#1d4f60', steel: '#c9dbe2', steelS: '#7f9db0', steelD: '#4d6b82' };
const quad = (a, b, c, d) => [p(...a), p(...b), p(...c), p(...d)];
const LANES = [-2.62, -1.31, 0, 1.31, 2.62], GZ0 = 3.5, GZ1 = 5.1; // pedestals between lanes
const PEDS = [-3.27, -1.96, -.655, .655, 1.96, 3.27];
function ped(g, x) {
  const w = .15, y = 1.02, F = K.face([x - w, 0, GZ0], [1, 0, 0], [0, 0, -1]);
  // soft reflection in the floor
  g.poly(quad([x - w, 0, GZ0], [x + w, 0, GZ0], [x + w, -.9, GZ0], [x - w, -.9, GZ0]), al('#4d8f96', .35));
  K.box(g, x - w, 0, GZ0, x + w, y, GZ1, [M.steel, M.steelS, '#f4fbff'], 3);
  F.r(g, 0, 0, w * 2, .1, M.deep, 1.6); g.clip(F.q(0, .1, w * 2, y), q => { q.poly([F.p(w * 1.3, 0), F.p(w * 2, 0), F.p(w * 2, y), F.p(w * 1.3, y)], M.steelS); q.poly([F.p(w * .2, 0), F.p(w * .45, 0), F.p(w * .7, y), F.p(w * .45, y)], '#ffffff'); }); F.r(g, .05, .2, w * 2 - .05, .62, '#a9c2cf', 1.5); g.segs(Array.from({ length: 5 }, (_, i) => [...F.p(.09, .3 + i * .06), ...F.p(w * 2 - .09, .3 + i * .06)]), 1.6, M.steelD);
  g.loop(F.q(0, 0, w * 2, y), 3.4);
}
function reader(g, st) { // big friendly card reader on the right of the middle lane
  const [x, y] = p(.655, 1.02, GZ0), k = 800 / GZ0 / 100, lamp = st.red > .02 ? '#ff4a3d' : st.green > .02 ? '#36e08a' : '#8fe8ff', on = max(st.red, st.green, .35);
  g.at(x, y, k, 0, h => { h.cel('M-16 2L-13 -14H13L16 2Z', M.steelD, 2.6); h.cel(R(-21, -72, 42, 62, 8), '#22394f', 3.6, [[R(4, -72, 20, 64), '#152536'], [R(-21, -72, 42, 6), '#6f94ad']]); h.fill(C(0, -48, 14), '#0f1c2a'); h.stroke(ring(0, -48, 12.5), 4, lamp); h.glow(0, -48, 44, lamp, .75 * on); h.ink('M-4.5 -43C-1.5 -46 -1.5 -50 -4.5 -53M.5 -41C4.5 -45.5 4.5 -50.5 .5 -55M5.5 -39C11 -45 11 -51 5.5 -57', 1.9, lamp); h.cel(R(-13, -28, 26, 11, 2), '#0f1c2a', 1.4); if (st.red > .02) h.ink('M-4 -26.5L4 -18.5M4 -26.5L-4 -18.5', 2.4, lamp); else if (st.green > .02) h.ink('M-6 -23L-1 -18.5L7 -26.5', 2.4, lamp); else h.segs([[-8, -22.5, -4, -22.5], [-1, -22.5, 3, -22.5], [6, -22.5, 9, -22.5]], 2, '#5f8fa8'); });
}
const ring = (x, y, r) => Array.from({ length: 25 }, (_, i) => [x + cos(i / 24 * PI * 2) * r, y + sin(i / 24 * PI * 2) * r]);
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
export function digits(g, s, x, y, h, col) { const w = h * .52, L = []; for (const c of s) { if (c === ':') { L.push([x + h * .02, y + h * .3, x + h * .02, y + h * .34], [x + h * .02, y + h * .68, x + h * .02, y + h * .72]); x += h * .26; continue; } const q = { a: [0, 0, w, 0], b: [w, 0, w, h / 2], c: [w, h / 2, w, h], d: [0, h, w, h], e: [0, h / 2, 0, h], f: [0, 0, 0, h / 2], g: [0, h / 2, w, h / 2] }; for (const k of SEG[c] || '') { const v = q[k], a = h * .07, hz = v[1] === v[3]; L.push([x + v[0] + (hz ? a : 0), y + v[1] + (hz ? 0 : a), x + v[2] - (hz ? a : 0), y + v[3] - (hz ? 0 : a)]); } x += w + h * .22; } g.segs(L, h * .13, col); }
const LAN = [[-5.6, 2.25, 6.1], [-5.6, 2.25, 6.45], [-5.6, 2.25, 6.8], [-5.6, 2.25, 7.15], [-5.6, 2.25, 7.5], [-5.6, 2.25, 7.85]];
function room(g) {
  g.fill(R(-7000, -7000, 14000, 14000), M.wallS);
  // ceiling, walls, floor
  g.poly(quad([-W, H, Z0], [W, H, Z0], [W, H, Z1], [-W, H, Z1]), '#b9e4da'); g.poly(quad([-W, 0, Z0], [W, 0, Z0], [W, 0, Z1], [-W, 0, Z1]), M.floor);
  const L = []; for (let x = -W; x <= W + .1; x += 1.12) L.push([...p(x, H, Z0), ...p(x, H, Z1)]); for (let z = 1; z < Z1; z += 1.1) L.push([...p(-W, H, z), ...p(W, H, z)]); g.segs(L, 1.3, '#8cc4bd');
  // floor tiles: a pattern like old shophouse cement tiles down the middle
  for (let i = 0; i < 12; i++) for (let j = 0; j < 15; j++) { const x = -5.6 + i * .934, z = 1.4 + j * .72; if ((i + j) % 2) g.poly(quad([x, 0, z], [x + .934, 0, z], [x + .934, 0, z + .72], [x, 0, z + .72]), M.tile); }
  const r = rng(3); for (let i = 0; i < 260; i++) { const z = 1.2 + r() * r() * 10, a = p((r() - .5) * 11, 0, z), s = (8 + r() * 14) / z; g.fill(`M${(a[0] - s).toFixed(1)} ${a[1].toFixed(1)}l${s.toFixed(1)} ${(-s * .3).toFixed(1)}l${s.toFixed(1)} ${(s * .25).toFixed(1)}l${(-s * .9).toFixed(1)} ${(s * .2).toFixed(1)}Z`, ['#7fc0b8', '#f0a58a', '#5a98a0', '#ffffff'][i % 4]); }
  for (const [x, a] of [[-2.5, .5], [2.5, .5], [0, .6]]) g.poly(quad([x - .5, 0, 1.2], [x + .5, 0, 1.2], [x + .34, 0, 10.6], [x - .34, 0, 10.6]), al('#ffffff', a));
  // side walls with a teal dado
  for (const s of [-1, 1]) { const X = s * W; g.celp(quad([X, 0, Z0], [X, H, Z0], [X, H, Z1], [X, 0, Z1]), s < 0 ? '#c4ecdf' : '#a9ddd1', 0); g.poly(quad([X, 0, Z0], [X, 1.15, Z0], [X, 1.15, Z1], [X, 0, Z1]), s < 0 ? '#5fa9a8' : '#4a9099'); g.poly(quad([X, 1.15, Z0], [X, 1.24, Z0], [X, 1.24, Z1], [X, 1.15, Z1]), '#f2fff9'); g.poly(quad([X, 0, Z0], [X, .16, Z0], [X, .16, Z1], [X, 0, Z1]), M.deep); const T = []; for (let z = 1; z < Z1; z += .42) T.push([...p(X, .16, z), ...p(X, 1.15, z)]); T.push([...p(X, .65, Z0), ...p(X, .65, Z1)]); g.segs(T, 1.1, al('#1d4f60', .45)); g.line([p(X, H, Z0), p(X, H, Z1)], 3); g.line([p(X, 0, Z0), p(X, 0, Z1)], 3); g.line([p(X, 1.24, Z0), p(X, 1.24, Z1)], 1.6); }
  // end wall
  const E = K.face([-W, 0, Z1], [1, 0, 0], [0, 0, -1]), c0 = W - CW, c1 = W + CW; E.r(g, 0, 0, W * 2, H, M.wall, 2.6); g.poly(E.q(0, 0, W * 2, 1.15), '#4f9da0'); g.poly(E.q(0, 1.15, W * 2, 1.24), '#f2fff9'); g.clip(E.q(0, 1.24, W * 2, H), q => { q.poly([E.p(0, H), E.p(W * 2, H), E.p(W * 2, H - .5), E.p(0, H - .9)], '#a9ddd1'); q.brush(130, 260, 740, 160, 26, 5, al('#ffffff', .4), -.25, 2); q.brush(130, 260, 740, 180, 24, 6, al('#7fc8c0', .22), -.25, 5); }); g.clip(E.q(0, 0, W * 2, 1.15), q => q.brush(130, 400, 740, 100, 30, 4, al('#2f7f86', .35), 0, 6));
  // awan larat relief on the end wall, either side of the corridor
  for (const s of [-1, 1]) for (const [x, y, q] of [[2.4, 2.35, 30], [3.5, 2.75, 20], [3.6, 1.8, 18], [4.6, 2.3, 24]]) { const a = p(s * x, y, Z1); for (let i = 0; i < 6; i++) leaf(g, a[0], a[1], q * 1.5, i * PI / 3 + .4, i % 2 ? '#8fd3c6' : '#b6e6d9', 1); flower(g, a[0], a[1], q * .7, 6, ['#ffffff', '#8fd3c6', '#ffffff', '#f2a07a']); }
  // corridor
  const cz = Z2; g.poly(quad([-CW, 0, Z1], [CW, 0, Z1], [CW, CH, Z1], [-CW, CH, Z1]), '#7fbfb9'); g.poly(quad([-CW, 0, Z1], [CW, 0, Z1], [CW, 0, cz], [-CW, 0, cz]), '#dff6ee'); g.poly(quad([-CW, CH, Z1], [CW, CH, Z1], [CW, CH, cz], [-CW, CH, cz]), '#eafff8'); g.poly(quad([-CW, 0, Z1], [-CW, CH, Z1], [-CW, CH, cz], [-CW, 0, cz]), '#a8dccf'); g.poly(quad([CW, 0, Z1], [CW, CH, Z1], [CW, CH, cz], [CW, 0, cz]), '#8accc4');
  for (const s of [-1, 1]) { g.poly(quad([s * CW, 0, Z1], [s * CW, .95, Z1], [s * CW, .95, cz], [s * CW, 0, cz]), s < 0 ? '#4f9da0' : '#3f858d'); for (const z of [14, 17.4, 20.6]) { g.celp(quad([s * CW, 0, z], [s * CW, 2.2, z], [s * CW, 2.2, z + 1.5], [s * CW, 0, z + 1.5]), s < 0 ? '#e98f6a' : '#c96f5f', 1.3); g.celp(quad([s * CW, 1.3, z + .3], [s * CW, 1.95, z + .3], [s * CW, 1.95, z + 1.1], [s * CW, 1.3, z + 1.1]), '#dffbf2', .8); } }
  for (const z of [13, 15.4, 17.8, 20.2, 22.4]) g.poly(quad([-.5, CH, z], [.5, CH, z], [.5, CH, z + 1.2], [-.5, CH, z + 1.2]), '#ffffff'); g.poly(quad([-.7, 0, Z1], [.7, 0, Z1], [1, 0, cz], [-1, 0, cz]), '#ffe9bf');
  g.celp(quad([-CW, 0, cz], [CW, 0, cz], [CW, CH, cz], [-CW, CH, cz]), '#ffcf8f', 1.2); g.cel(R(px0 - 4, py0 - 4, pw + 8, ph_ + 4), '#8a4a3a', 1.6);
  // the last door: frame, name plate, pencil marks, and everybody's shoes left outside
  { const x0 = px0, x1 = px0 + pw, y1 = py0 + ph_; g.cel(R(x0 - 5, py0 - 6, 5, ph_ + 6), '#c4714a', .8, [[R(x0 - 2, py0 - 6, 3, ph_ + 6), '#7a3a34']]); g.cel(R(x1, py0 - 6, 5, ph_ + 6), '#e09a62', .8, [[R(x1, py0 - 6, 2, ph_ + 6), '#8a4a3a']]); g.cel(R(x0 - 6, py0 - 7, pw + 12, 6), '#f2b878', .8); g.cel(R(x1 + 6.4, py0 + 34, 6, 4.4, .6), '#fff6dc', .5); g.segs([[x1 + 7.4, py0 + 35.6, x1 + 11.4, py0 + 35.6], [x1 + 7.4, py0 + 37, x1 + 10, py0 + 37]], .4, '#7a4a3a'); for (const [i, h] of [[0, 34], [1, 40], [2, 47], [3, 53]]) g.segs([[x0 - 4.4, y1 - h, x0 - 1.6, y1 - h]], .5, '#3a1a2a'); g.poly([[x0 + 8, y1 + .5], [x1 - 8, y1 + .5], [x1 - 5, y1 + 4.6], [x0 + 5, y1 + 4.6]], '#b8503f'); g.segs([[x0 + 10, y1 + 2.4, x1 - 10, y1 + 2.4]], .7, '#ffd9a0', [2, 1.2]);
    [[x0 + 3, '#2f8f98'], [x0 + 7.4, '#2f8f98'], [x1 - 4, '#3a3f6a'], [x1 - 8.6, '#3a3f6a'], [x1 + 4, '#e8483c'], [x1 + 8.2, '#e8483c']].forEach(([x, c], i) => { g.at(x, y1 + 5.4 + (i % 3) * .5, .42, (i % 2 ? .12 : -.1), h => { h.cel(C(0, 0, 3.8, 6), c, 1); h.ink('M-3 -.4Q-.8 -3.4 0 -4.2Q.8 -3.4 3 -.4', 1, '#fff6dc'); }); }); }
  for (const s of [-1, 1]) g.line([p(s * CW, 0, Z1), p(s * CW, 0, cz)], 1.4); g.loop(quad([-CW, 0, Z1], [CW, 0, Z1], [CW, CH, Z1], [-CW, CH, Z1]), 3.2); g.loop(quad([-CW - .16, 0, Z1], [CW + .16, 0, Z1], [CW + .16, CH + .16, Z1], [-CW - .16, CH + .16, Z1]), 2.2); g.poly(quad([-CW - .16, CH, Z1], [CW + .16, CH, Z1], [CW + .16, CH + .16, Z1], [-CW - .16, CH + .16, Z1]), '#f4b04a');
  // clock housing over the corridor
  const q = p(0, 3.42, Z1); g.cel(R(q[0] - 34, q[1] - 13, 68, 26, 4), '#1a2f40', 2.4, [[R(q[0] - 34, q[1] - 13, 68, 5), '#5f86a0']]);
  // right wall: notice board, water cooler, chairs, plant
  const RF = K.face([W, 0, 4], [0, 0, 1], [-1, 0, 0]); RF.r(g, 1.6, 1.4, 4.6, 2.9, '#e0a96a', 2.4); RF.r(g, 1.75, 1.52, 4.45, 2.78, '#c97f4f', 1.4); const nt = [[1.9, 2.1, .7, .6, '#ffffff'], [2.7, 1.7, .5, .9, '#ffe07a'], [3.35, 2.05, .8, .62, '#bff0ff'], [3.3, 1.6, .5, .36, '#ffb4a4'], [2, 1.62, .5, .38, '#c8f0b8']]; nt.forEach((a, i) => { RF.r(g, a[0], a[1], a[0] + a[2], a[1] + a[3], a[4], 1.1, .03); RF.segs(g, Array.from({ length: 4 }, (_, k) => [a[0] + .07, a[1] + a[3] - .12 - k * .08, a[0] + a[2] * (k === 3 ? .5 : .88), a[1] + a[3] - .12 - k * .08]), 1, '#5a7a8a', .04); const d = RF.p(a[0] + a[2] / 2, a[1] + a[3] - .03, .06); g.fill(C(d[0], d[1], 2.4), RED); });
  for (let i = 0; i < 4; i++) { const z = 5.2 + i * .85; g.at(...p(4.75, 0, z), 800 / z / 100, 0, h => { h.segs([[-22, -44, -26, 0], [22, -44, 26, 0]], 5, INK); h.cel('M-34 -52Q-36 -44 -28 -42H26Q34 -44 32 -52Z', ['#f28a5a', '#2f8f98'][i % 2], 3); h.cel('M22 -56C30 -80 34 -100 34 -108Q42 -112 46 -104L38 -50Z', ['#e06a48', '#1f6f7c'][i % 2], 3); }); }
  // left wall: red lanyards on hooks
  const LF = K.face([-W, 0, 0], [0, 0, 1], [1, 0, 0]); LF.r(g, 5.8, 2.15, 8.2, 2.42, '#e0a96a', 2); LAN.forEach((v, i) => { const a = LF.p(v[2], 2.25, .05), b = LF.p(v[2] + .1, 1.62, .05), k = 800 / v[2] / 100; g.line(spline([[a[0], a[1]], [a[0] - 9 * k, a[1] + 28 * k], [b[0] - 1, b[1]]], 0, 6), 3.4 * k, i % 3 === 2 ? '#2f8f98' : RED, { taper: .02 }); g.line(spline([[a[0], a[1]], [a[0] + 10 * k, a[1] + 28 * k], [b[0] + 1, b[1]]], 0, 6), 3.4 * k, i % 3 === 2 ? '#1f6f7c' : '#a81c22', { taper: .02 }); g.cel(R(b[0] - 9 * k, b[1], 18 * k, 25 * k, 2), '#ffffff', 1.5, [[R(b[0] - 9 * k, b[1], 18 * k, 7 * k), ['#f7b13a', '#36b08a', '#8f7ae0'][i % 3]]]); });
  LF.r(g, 3.2, 1.6, 4.9, 2.75, '#1d4f60', 2.4); LF.r(g, 3.3, 1.7, 4.8, 2.65, '#2f7f86', 1); LF.segs(g, Array.from({ length: 6 }, (_, i) => [3.45, 2.5 - i * .14, 4.65 - (i % 3) * .2, 2.5 - i * .14]), 2.2, '#dffbf2', .02); // directory
  const pot = (x, z, s, sd) => g.at(...p(x, 0, z), 800 / z / 100 * s, 0, h => { h.fill(C(6, 2, 44, 8), al('#1d4f60', .35)); for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * .27, L = 92 + (i % 3) * 22; h.line([[0, -40], [cos(a) * L * .6, -40 + sin(a) * L * .62]], 3, '#1c5a56'); leaf(h, cos(a) * L * .35, -40 + sin(a) * L * .4, L * .82, a + (i - 4) * .06, i % 2 ? '#2f9a78' : '#1f7468', i < 4 ? -1 : 1, { ink: 2.4, w: .24, rib: '#8fe0b0' }); } h.cel('M-30 -48H30L22 0H-22Z', '#f4f0e0', 3.4, [['M4 -50H34V2H0Z', '#c0b0a8']]); h.segs([[-27, -30, 27, -30]], 4, '#e98f6a'); }); pot(5, 10.6, 1, 1); pot(-1.95, 11.2, .8, 2); pot(2, 11.2, .8, 3); pot(5, 4.4, 1.1, 4);
}
function counter(g) { // security desk on the left
  const c = [M.teal, M.deep, '#fff4dc']; K.box(g, -5.4, 0, 6, -3.0, 1.12, 7.1, c, 3); const F = K.face([-5.4, 0, 6], [1, 0, 0], [0, 0, -1]); for (let i = 0; i < 6; i++) F.r(g, .1 + i * .38, .15, .4 + i * .38, .92, i % 2 ? '#3a929a' : '#36868f', 1.2); K.box(g, -5.45, 1.12, 5.9, -2.95, 1.2, 7.2, ['#e0a96a', '#a8703f', '#ffe2b0'], 2.4);
  const b = (x, z) => p(x, 1.2, z), k = 800 / 6.4 / 100; g.at(...b(-3.6, 6.5), k, 0, h => { // his cap, a flask, a log book, a chunky monitor
    h.cel(R(-128, -66, 74, 58, 8), '#e6ded0', 3.6, [[R(-78, -66, 30, 60), '#a99c98']]); h.cel(R(-121, -58, 54, 40, 6), '#123040', 2.4); h.segs([[-114, -48, -92, -48], [-114, -40, -80, -40], [-114, -32, -98, -32]], 3, '#4fe0a8'); h.cel('M-112 -8H-70L-64 2H-118Z', '#c9beb0', 3); 
    h.cel('M-38 -4Q-36 -34 -8 -36Q18 -34 20 -6Z', '#2f4f8a', 3.4, [['M0 -40H30V0H4Z', '#1c2f5e']]); h.cel('M-46 -4Q-10 -14 28 -6Q24 4 -8 4Q-36 4 -46 -4Z', '#1c2f5e', 3); h.cel(C(-10, -22, 6, 7), '#ffcf5a', 1.8);
    h.cel(R(40, -52, 24, 52, 5), '#e8483c', 3.2, [[R(54, -52, 14, 52), '#9a2040']]); h.cel(R(43, -64, 18, 14, 4), '#f4f0e0', 2.8); h.segs([[41, -28, 63, -28]], 4, '#ffe9c4'); });
  // desk fan
  g.at(...b(-3.25, 6.9), k, 0, h => { h.segs([[0, 0, 0, -44]], 6, INK); h.cel(C(0, -2, 20, 6), '#dfe9ee', 3); });
}
const strap = [[-3.6, 1.23, 6.2], [-3.2, 1.24, 6.0], [-2.98, 1.0, 5.85], [-2.85, .3, 5.6], [-2.3, .01, 4.6], [-1.1, .01, 2.75], [-.2, .01, 2.9], [.05, .01, 3.8], [-.12, .01, 5.4], [.18, .01, 7.6], [-.1, .01, 10], [.12, .01, 13], [-.05, .01, 17], [.0, .01, 23.8]];
const strapLine = (g, a, b) => { const S3 = spline(strap.map(v => p(...v)), 0, 9).slice(a * 9, b * 9 + 1), z = S3.map((_, i) => lerp(strap[a + floor(i / 9)][2], strap[min(strap.length - 1, a + floor(i / 9) + 1)][2], (i % 9) / 9)); thread(g, S3, 1, { taper: .001, ws: z.map(v => clamp(21 / v, .8, 7)) }); };
export default {
  id: 'gate', frame: { l: { core: [-90, 30, 920, 870], side: 'l' }, p: { core: [70, 90, 740, 800] } },
  portal: { d: R(px0, py0, pw, ph_), inner: [px0, py0, pw, ph_], stand: '#ffcf8f' },
  layers: [
    { s: room },
    { draw(g, t, st, ph) { // corridor lights, fluorescent tubes
      const o = max(st.open, ph > 0 ? ss(.04, .3, ph) : 0), a = (1 - o) * .62; g.clip(quad([-CW, 0, Z1], [CW, 0, Z1], [CW, CH, Z1], [-CW, CH, Z1]), q => { q.fill(R(380, 290, 240, 230), al('#0f3346', a)); if (o > 0) q.glow(500, 415, 130, '#ffd88a', .5 * o); else q.glow(500, 415, 70, '#ffb45c', .55); });
      const fl = (sin(t * 31) > .2 && sin(t * 1.7) > .82) ? .25 : 1; [[-2.5, 1.6], [2.5, 1.6], [-2.5, 4.4], [2.5, 4.4], [-2.5, 7.6], [2.5, 7.6], [0, 4.4], [0, 7.6], [0, 1.6]].forEach(([x, z], i) => { const b = i === 3 ? fl : 1; g.poly(quad([x - .62, H, z], [x + .62, H, z], [x + .62, H, z + 2], [x - .62, H, z + 2]), '#7fb8b4'); g.poly(quad([x - .5, H, z + .1], [x + .5, H, z + .1], [x + .5, H, z + 1.9], [x - .5, H, z + 1.9]), al('#ffffff', .35 + .65 * b)); });
      const q = p(0, 3.42, Z1); digits(g, st.clock || '6:00', q[0] - 22.5, q[1] - 7, 14, st.red > .02 ? '#ff6a5a' : '#6ff2c0'); } },
    { s: counter },
    { draw(g, t) { const k = 1.25, a = p(-3.25, 1.2, 6.9); g.at(a[0], a[1] - 62 * k, k, 0, h => { h.fill(C(0, 0, 27), al('#dffbf2', .55)); for (let i = 0; i < 3; i++) { const u = t * 9 + i * 2.09; h.poly([[0, 0], [cos(u) * 22, sin(u) * 22], [cos(u + .7) * 20, sin(u + .7) * 20]], '#4f9da0'); } h.stroke(ring(0, 0, 27), 2.6, INK); for (let i = 0; i < 8; i++) h.segs([[cos(i * .785) * 6, sin(i * .785) * 6, cos(i * .785) * 26, sin(i * .785) * 26]], 1, INK); h.fill(C(0, 0, 6), RED); }); } },
  ],
  over: [
    { s(g) { strapLine(g, 6, 13); } },
    { s(g) { for (const x of [-3.27, 3.27, -1.96, 1.96]) ped(g, x); for (const x of [-.655, .655]) ped(g, x); } },
    { draw(g, t, st, ph) { // glass flaps
      const o = max(st.open, ph > 0 ? ss(.04, .3, ph) : 0); for (const L of LANES) { const mid = L === 0, e = mid ? o : 0; for (const s of [-1, 1]) { const x0 = L + s * .5, x1 = lerp(L + s * .02, L + s * .47, e), z = 4.2, z1 = lerp(4.2, 4.75, e); const q = quad([x0, .2, z], [x1, .26, z1], [x1, 1.02, z1], [x0, 1.18, z]); g.poly(q, al(mid && st.red > .02 ? '#ff8a7a' : '#8fe6e6', mid ? .5 : .42)); g.poly(quad([lerp(x0, x1, .15), .3, z], [lerp(x0, x1, .4), .3, z], [lerp(x0, x1, .7), 1, z], [lerp(x0, x1, .45), 1, z]), al('#ffffff', .6)); g.stroke([...q, q[0]], 2.4, INK); } }
      for (const x of PEDS) { const mid = abs(x) < 1, c = mid ? (st.red > .02 ? '#ff4a3d' : o > .5 || st.green > .02 ? '#36e08a' : '#ffb03a') : '#ff6a4a', a = p(x, 1.03, 3.72); g.fill(C(a[0], a[1], 9, 3.4), c); g.glow(a[0], a[1], 26, c, .5); }
    } },
    { draw(g, t, st) { reader(g, st); if (st.card > .01) { const a = p(.655, 1.02, GZ0), k = 2.286, u = st.card, x = a[0] + lerp(230, 30, u), y = a[1] + lerp(190, -118, u); thread(g, spline([[x, y - 6], [x + 46, y - 60], [x + 130, y - 20], [x + 190, y + 120], [x + 330, y + 260], [x + 700, y + 500]], 0, 8), 6, { taper: .01 }); g.at(x, y, k * .92, -.16, h => { h.cel(R(-17, 0, 34, 48, 4), '#fffdf4', 2.8, [[R(-17, 0, 34, 13), '#f7a13a'], [R(9, 0, 12, 50), al('#8a6a7a', .25)]]); h.fill(R(-5, 2.6, 10, 2.6, 1.2), INK); h.cel(C(0, 22, 6.4, 6.4), '#c9beb0', 1.4); h.cel('M-10 36Q-9 28 0 28Q9 28 10 36Z', '#8f9db0', 1.4); h.segs([[-10, 40, 10, 40], [-10, 44, 4, 44]], 1.8, '#5a7a8a'); }); } } },
    { s(g) { strapLine(g, 0, 7); sign(g); } },
  ],
};
const abs = Math.abs;
function sign(g) { const a = p(-1.55, 0, 2.9); g.at(a[0], a[1], 1.9, 0, h => { h.fill(C(6, 0, 44, 7), al('#1d4f60', .4)); h.cel('M10 -92L34 0H24L2 -80Z', '#c98a1f', 3); h.cel('M-10 -96H12L28 0H-30Z', '#ffd23f', 3.4, [['M6 -98H14L30 2H14Z', '#e8a52a']]); h.cel('M-3 -78L10 -52H-17Z', '#ffd23f', 2.4); h.segs([[-3.4, -70, -3.4, -62]], 3, INK); h.fill(C(-3.4, -56.6, 1.7), INK); h.segs([[-14, -38, 12, -38], [-15, -30, 6, -30]], 2.6, INK); h.ink('M-9 -8C-12 -18 0 -20 -3 -12C2 -22 10 -14 5 -7', 2.2); }); }
