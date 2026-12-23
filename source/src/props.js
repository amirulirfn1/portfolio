import { C, D, S, rng, sin, cos, PI, lerp, INK, mix, al, n1, max, min, spline, lg } from './kit.js';
// scalloped cel cloud outline: bumps of uneven size over an arch, a loose flat belly
export function puff(cx, cy, w, h, n, seed, flat = .22) {
  const r = rng(seed), P = [], st = [0]; for (let i = 0; i < n; i++) st.push(st[i] + .55 + r() * 1.2 * (i % 3 === 1 ? 1.35 : 1)); const T = st[n];
  for (let i = 0; i <= n; i++) { const a = PI - PI * st[i] / T, q = .84 + r() * .32; P.push([cx + cos(a) * w / 2 * (i && i < n ? q : 1), cy - Math.pow(sin(a), .85) * h * (i && i < n ? q : 0)]); }
  let d = `M${P[0].map(v => v.toFixed(1)).join(' ')}`; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], nx = b[1] - a[1], ny = a[0] - b[0], u = .5 + r() * .3; d += `C${(a[0] + nx * u).toFixed(1)} ${(a[1] + ny * u).toFixed(1)} ${(b[0] + nx * u).toFixed(1)} ${(b[1] + ny * u).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
  const b = P[n], a = P[0], f = v => v.toFixed(1); d += `C${f(b[0] + w * .05)} ${f(cy + h * flat * .8)} ${f(cx + w * .3)} ${f(cy + h * flat * .4)} ${f(cx + w * .16)} ${f(cy + h * flat * .8)}S${f(cx - w * .12)} ${f(cy + h * flat * .5)} ${f(cx - w * .2)} ${f(cy + h * flat)}S${f(a[0] - w * .05)} ${f(cy + h * flat * 1.1)} ${f(a[0])} ${f(a[1])}Z`; return d;
}
// cumulus: lit edge, body, then deep shade, each the same bank slid away from the light, plus loose inner puffs
export function cloud(g, x, y, w, h, seed, cols, o = {}) {
  const n = o.n || 8, r = rng(seed + 77), base = puff(x, y, w, h, n, seed), lx = (o.lx ?? .05), ly = o.ly ?? .13, [c0, c1, c2] = cols, c3 = cols[3] || mix2(c1, c2);
  const small = (k, a, b) => { for (let i = 0; i < k; i++) { const u = r() - .5, sw = w * (.12 + r() * .16); a.fill(puff(x + u * w * .82, y - h * (b + r() * .3) * (1 - abs(u) * 1.1) + sw * .2, sw, sw * .62, 5, seed + i * 7 + 90, .5), i % 2 ? c0 : c3); } };
  for (let i = 0; i < 3; i++) g.fill(puff(x + (r() - .5) * w * 1.15, y + h * (.1 + r() * .12), w * (.16 + r() * .14), h * .16, 5, seed + 60 + i, .4), i % 2 ? c1 : c3);
  g.fill(base, c0);
  g.clip(base, q => { q.at(x + lx * w, y + ly * h, 1, 0, u => u.at(0, 0, 1, 0, v => v.fill(puff(0, 0, w, h, n, seed, 3), c3))); q.at(x + lx * w * 1.7, y + ly * h * 2.1, .97, 0, u => u.fill(puff(0, 0, w, h, n, seed, 3), c1)); small(5, q, .34);
    q.fill(puff(x + w * .16, y + h * .12, w * .78, h * .5, n - 1, seed + 9, 3), c2); q.fill(puff(x - w * .3, y + h * .14, w * .5, h * .34, 5, seed + 11, 3), c2); q.fill(puff(x + w * .3, y + h * .2, w * .4, h * .36, 5, seed + 13, 3), mix2(c2, c1)); q.fill(puff(x - w * .06, y + h * .24, w * .4, h * .26, 5, seed + 15, 3), mix2(c2, c1)); });
  if (o.ink) g.ink(base, o.ink, o.inkc || INK, { flat: 0 });
}
const mix2 = (a, b) => mix(a, b, .5), abs = Math.abs;
// leaf canopy: scalloped masses with three tones
export function canopy(g, x, y, w, h, seed, c, ink = 2, o = {}) {
  const r = rng(seed), blob = (cx, cy, a, b, n, sd) => { const q = rng(sd); let d = ''; const P = []; for (let i = 0; i < n; i++) { const t = i / n * PI * 2, m = .84 + q() * .3; P.push([cx + cos(t) * a * m, cy + sin(t) * b * m]); } P.forEach((p, i) => { const s = P[(i + 1) % n], X = s[0] - p[0], Y = s[1] - p[1], u = .5; if (!i) d = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`; d += `C${(p[0] + Y * u).toFixed(1)} ${(p[1] - X * u).toFixed(1)} ${(s[0] + Y * u).toFixed(1)} ${(s[1] - X * u).toFixed(1)} ${s[0].toFixed(1)} ${s[1].toFixed(1)}`; }); return d + 'Z'; };
  const N = o.n || 12, d = blob(x, y, w / 2, h / 2, N, seed); g.fill(d, c[1]);
  g.clip(d, q => { for (let i = 0; i < 5; i++) q.fill(blob(x + (r() - .3) * w * .7, y + (.12 + r() * .5) * h, w * (.16 + r() * .14), h * .2, 7, seed + i * 3), c[2]); for (let i = 0; i < 6; i++) q.fill(blob(x + (r() - .7) * w * .7, y - (.05 + r() * .4) * h, w * (.1 + r() * .13), h * .13, 7, seed + 40 + i), c[0]); });
  if (ink) g.ink(d, ink, o.inkc || INK);
}

// somebody at a window: head, hair, shoulders, maybe a mug or a phone. x,y = sill centre, s = height
export function bust(g, x, y, s, k, a = '#3a2a5a', b = '#523a78', h = '#22163c') {
  g.at(x, y, s / 100, k & 1 ? .02 : -.03, q => { const f = k & 1 ? -1 : 1; q.mat([f, 0, 0, 1, 0, 0], u => { u.fill('M-46 0C-46 -34 -36 -46 -14 -52L-10 -64H12L15 -52C36 -46 46 -34 46 0Z', a); u.fill('M10 -52C36 -46 46 -34 46 0H22C26 -20 20 -40 10 -52Z', b); u.fill('M-19 -82C-20 -58 -8 -52 3 -52C15 -52 23 -62 22 -82Z', mix(a, '#c98a6a', .35)); u.fill('M-23 -70C-30 -98 -14 -112 4 -110C24 -112 32 -92 25 -74C20 -82 14 -88 2 -88C-10 -88 -16 -84 -17 -72Z', h); if (k % 3 === 0) { u.fill('M30 -34H54V-8H30ZM54 -28H62V-14H54Z', '#f6e6c8'); } if (k % 3 === 1) u.fill('M-52 -58L-34 -62L-28 -34L-46 -30Z', '#bfe6ff'); }); });
}
