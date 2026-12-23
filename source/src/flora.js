// Original awan larat style ornament: clothoid tendrils, notched leaves, cusped flowers.
import { sin, cos, PI, rng, lerp, INK, hypot, atan2 } from './kit.js';
export const curl = (x, y, a, len, turn, n = 26, pw = 1.7) => { const o = [[x, y]]; for (let i = 0; i < n; i++) { const s = (i + .5) / n, th = a + turn * PI * 2 * Math.pow(s, pw); x += cos(th) * len / n; y += sin(th) * len / n; o.push([x, y]); } return o; };
export function leaf(g, x, y, L, a, col, side = 1, o = {}) {
  const W = L * (o.w || .3) * side, f = v => (v * L).toFixed(1), w = v => (v * W).toFixed(1);
  const d = `M0 0C${f(.08)} ${w(-.95)} ${f(.3)} ${w(-1.25)} ${f(.5)} ${w(-.8)}C${f(.62)} ${w(-1.2)} ${f(.88)} ${w(-.95)} ${f(1.04)} ${w(.12)}C${f(.82)} ${w(.1)} ${f(.44)} ${w(.95)} 0 0Z`;
  g.at(x, y, 1, a, h => { h.fill(d, col); if (o.rib) h.line([[L * .06, 0], [L * .4, W * -.22], [L * .86, W * -.12]], L * .055, o.rib, { taper: .5 }); if (o.ink) h.ink(d, o.ink, o.inkc || INK); });
}
export function flower(g, x, y, r, n, cols, a0 = 0, ink = 0) { g.at(x, y, 1, a0, h => bloom(h, 0, 0, r, n, cols, 0, ink)); }
function bloom(g, x, y, r, n, cols, a0, ink) {
  const pet = (R, wd) => { let d = ''; for (let i = 0; i < n; i++) { const a = a0 + i / n * PI * 2, P = (u, v) => { const X = u * R, Y = v * R * wd; return (x + cos(a) * X - sin(a) * Y).toFixed(1) + ' ' + (y + sin(a) * X + cos(a) * Y).toFixed(1); }; d += `M${P(.12, 0)}C${P(.3, -.75)} ${P(.72, -.72)} ${P(.86, -.22)}Q${P(.9, -.1)} ${P(1.06, 0)}Q${P(.9, .1)} ${P(.86, .22)}C${P(.72, .72)} ${P(.3, .75)} ${P(.12, 0)}Z`; } return d; };
  const wd = 2.7 / n * 1.02; g.fill(pet(r, wd), cols[0]); if (ink) g.ink(pet(r, wd), ink); a0 += PI / n; g.fill(pet(r * .66, wd), cols[1]); a0 -= PI / n; g.fill(pet(r * .42, wd * .8), cols[2] || cols[0]);
  const p = new Path2D(); p.arc(x, y, r * .15, 0, 7); g.raw(p, cols[3] || cols[1], [x - r, y - r, x + r, y + r]);
}
// a stem with alternating curls and leaves; thick(t) gives the room on each side
export function vine(g, pts, thick, o) {
  const r = rng(o.seed || 1), n = pts.length, N = o.n || 6; g.line(pts, o.w || 4, o.stem, { taper: .3, flat: 1 });
  for (let i = 0; i < N; i++) {
    const t = lerp(o.from ?? .06, o.to ?? .9, i / (N - 1 || 1)), k = Math.min(n - 2, Math.floor(t * (n - 1))), p = pts[k], q = pts[k + 1], a = atan2(q[1] - p[1], q[0] - p[0]), side = i % 2 ? 1 : -1, T = thick(t) * (o.sz || 1);
    const c = curl(p[0], p[1], a + side * -.25, T * 2.7, side * .98), m = (o.w || 4) * .8; g.line(c, m, o.stem, { taper: .35 });
    const e = c[c.length - 1]; if (T > (o.bud || 14)) flower(g, e[0], e[1], T * .27, 5, o.flower, r() * 6); else { const pp = new Path2D(); pp.arc(e[0], e[1], T * .14, 0, 7); g.raw(pp, o.flower[0], [e[0] - T, e[1] - T, e[0] + T, e[1] + T]); }
    for (const [u, s, L, cc] of [[.2, -side, .62, 0], [.42, -side, .6, 1], [.62, -side, .5, 0], [.8, -side, .36, 1]]) { const j = Math.floor(u * (c.length - 2)), A = c[j], B = c[j + 1], an = atan2(B[1] - A[1], B[0] - A[0]); leaf(g, A[0], A[1], T * L, an + s * .75, o.leaf[cc], s, { rib: o.rib }); }
    leaf(g, p[0], p[1], T * .72, a + side * 1.15, o.leaf[(i + 1) % 2], -side, { rib: o.rib }); leaf(g, p[0], p[1], T * .5, a - side * .9, o.leaf[i % 2], side, { rib: o.rib });
  }
}
// repeated little border motif between two offset curves
export function border(g, pts, sz, gap, col, col2) { let acc = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = hypot(b[0] - a[0], b[1] - a[1]); let s = gap - acc; while (s < L) { const x = lerp(a[0], b[0], s / L), y = lerp(a[1], b[1], s / L), an = atan2(b[1] - a[1], b[0] - a[0]); g.at(x, y, sz, an, h => { h.fill('M-.5 0Q0 -.62 .5 0Q0 .62 -.5 0Z', col); if (col2) h.fill('M-.16 0Q0 -.2 .16 0Q0 .2 -.16 0Z', col2); }); s += gap; } acc = L - (s - gap); } }
