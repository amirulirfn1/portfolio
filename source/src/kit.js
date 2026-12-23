// Ink and cel kit. Everything is drawn through a Pen: it either paints straight away
// (ambient things) or records a display list once and replays it with culling (static layers).
export const INK = '#1c1322';
export const RED = '#e8372a', RED_D = '#a81c22';
const TAU = Math.PI * 2;
export const { sin, cos, abs, min, max, PI, floor, sqrt, hypot, atan2 } = Math;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const H = (n) => { const x = sin(n * 127.1) * 43758.5453; return x - floor(x); };
export const n1 = x => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return H(i) * (1 - u) + H(i + 1) * u; }; // 0..1
const r2 = v => Math.round(v * 100) / 100;

// ---- path strings -------------------------------------------------
export const C = (x, y, rx, ry = rx) => { const k = .5523, a = rx * k, b = ry * k; return `M${r2(x - rx)} ${r2(y)}C${r2(x - rx)} ${r2(y - b)} ${r2(x - a)} ${r2(y - ry)} ${r2(x)} ${r2(y - ry)}C${r2(x + a)} ${r2(y - ry)} ${r2(x + rx)} ${r2(y - b)} ${r2(x + rx)} ${r2(y)}C${r2(x + rx)} ${r2(y + b)} ${r2(x + a)} ${r2(y + ry)} ${r2(x)} ${r2(y + ry)}C${r2(x - a)} ${r2(y + ry)} ${r2(x - rx)} ${r2(y + b)} ${r2(x - rx)} ${r2(y)}Z`; };
export const R = (x, y, w, h, r = 0) => r ? `M${r2(x + r)} ${r2(y)}H${r2(x + w - r)}Q${r2(x + w)} ${r2(y)} ${r2(x + w)} ${r2(y + r)}V${r2(y + h - r)}Q${r2(x + w)} ${r2(y + h)} ${r2(x + w - r)} ${r2(y + h)}H${r2(x + r)}Q${r2(x)} ${r2(y + h)} ${r2(x)} ${r2(y + h - r)}V${r2(y + r)}Q${r2(x)} ${r2(y)} ${r2(x + r)} ${r2(y)}Z` : `M${r2(x)} ${r2(y)}H${r2(x + w)}V${r2(y + h)}H${r2(x)}Z`;
export const D = (pts, close = 1) => 'M' + pts.map(p => r2(p[0]) + ' ' + r2(p[1])).join('L') + (close ? 'Z' : '');
// smooth curve through points (Catmull-Rom)
export const spline = (p, closed, seg = 8) => {
  const o = [], n = p.length, g = i => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    for (let j = 0; j < seg; j++) {
      const t = j / seg, t2 = t * t, t3 = t2 * t;
      o.push([.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3),
      .5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3)]);
    }
  }
  if (!closed) o.push(p[n - 1]);
  return o;
};
const NUM = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, Z: 0 };
export function flatten(d) {
  const out = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0;
  const re = /([a-zA-Z])([^a-zA-Z]*)/g; let m;
  const cub = (x1, y1, x2, y2, x3, y3) => {
    const L = hypot(x1 - x, y1 - y) + hypot(x2 - x1, y2 - y1) + hypot(x3 - x2, y3 - y2), n = clamp(Math.ceil(sqrt(L) * 1.5), 5, 26);
    for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t; cur.pts.push([a * x + b * x1 + c * x2 + e * x3, a * y + b * y1 + c * y2 + e * y3]); }
    px = x2; py = y2; x = x3; y = y3;
  };
  while ((m = re.exec(d))) {
    let c = m[1]; const rel = c > 'Z'; c = c.toUpperCase();
    const a = (m[2].match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || []).map(Number), n = NUM[c];
    if (c === 'Z') { if (cur) { cur.closed = true; x = sx; y = sy; } cur = null; continue; }
    for (let i = 0; i < a.length; i += n) {
      const v = a.slice(i, i + n); if (rel) for (let j = 0; j < n; j++) v[j] += c === 'V' ? y : c === 'H' ? x : j % 2 ? y : x;
      if (c === 'M' && !i) { cur = { pts: [[v[0], v[1]]], closed: false }; out.push(cur); x = sx = v[0]; y = sy = v[1]; px = x; py = y; continue; }
      if (!cur) { cur = { pts: [[x, y]], closed: false }; out.push(cur); }
      if (c === 'M' || c === 'L') { x = v[0]; y = v[1]; cur.pts.push([x, y]); px = x; py = y; }
      else if (c === 'H') { x = v[0]; cur.pts.push([x, y]); px = x; py = y; }
      else if (c === 'V') { y = v[0]; cur.pts.push([x, y]); px = x; py = y; }
      else if (c === 'C') cub(...v);
      else if (c === 'S') cub(2 * x - px, 2 * y - py, ...v);
      else if (c === 'Q') { const [qx, qy, ex, ey] = v; cub(x + (qx - x) * 2 / 3, y + (qy - y) * 2 / 3, ex + (qx - ex) * 2 / 3, ey + (qy - ey) * 2 / 3, ex, ey); }
    }
  }
  return out;
}
const SC = new Map();
export function S(d) {
  let s = SC.get(d); if (s) return s;
  const polys = flatten(d), bb = [1e9, 1e9, -1e9, -1e9];
  for (const q of polys) for (const [x, y] of q.pts) { if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (x > bb[2]) bb[2] = x; if (y > bb[3]) bb[3] = y; }
  s = { polys, bb, p: ptsPath(polys) }; SC.set(d, s); return s;
}
function ptsPath(polys) { const p = new Path2D(); for (const q of polys) { q.pts.forEach((v, i) => i ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1])); if (q.closed) p.closePath(); } return p; }
const bbOf = (pts, m = 0) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a - m, b - m, c + m, d + m]; };

// ---- variable width ink --------------------------------------------
let LX = .5, LY = .86;
export const light = (x, y) => { const l = hypot(x, y); LX = x / l; LY = y / l; };
let seedN = 0; export const reseed = n => { const o = seedN; seedN = n; return o; };
function inkInto(path, src, closed, w, o) {
  // resample so straight edges breathe too
  let P = []; const n0 = src.length, step = max(w * 5, 9), sd = (seedN += 7.13) % 991;
  for (let i = 0; i < (closed ? n0 : n0 - 1); i++) {
    const a = src[i], b = src[(i + 1) % n0], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-4) continue;
    const k = clamp(Math.ceil(L / step), 1, 14); for (let j = 0; j < k; j++) P.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k, L / k, i + j / k]);
  }
  if (!closed) P.push([...src[n0 - 1], 0]);
  const n = P.length; if (n < 2) return;
  let tot = 0; for (const p of P) tot += p[2];
  const A = [], B = []; let s = 0;
  const tp = o.taper ?? (closed ? 0 : .22), flat = o.flat ? 0 : 1, wob = (o.wob ?? .3) * w;
  for (let i = 0; i < n; i++) {
    const p = P[i], a = closed ? P[(i - 1 + n) % n] : P[max(0, i - 1)], b = closed ? P[(i + 1) % n] : P[min(n - 1, i + 1)];
    let ax = p[0] - a[0], ay = p[1] - a[1], bx = b[0] - p[0], by = b[1] - p[1], la = hypot(ax, ay) || 1, lb = hypot(bx, by) || 1;
    if (!closed && !i) { ax = bx; ay = by; la = lb; } if (!closed && i === n - 1) { bx = ax; by = ay; lb = la; }
    const n1x = -ay / la, n1y = ax / la, n2x = -by / lb, n2y = bx / lb; let nx = n1x + n2x, ny = n1y + n2y; const l = hypot(nx, ny);
    let mt = 1; if (l < .2) { nx = n1x; ny = n1y; } else { nx /= l; ny /= l; mt = min(1.7, 1 / max(.3, nx * n1x + ny * n1y)); }
    const q = s / tot; s += p[2];
    let ww = w * (.62 + .62 * n1(s / (step * 4.2) + sd));
    if (closed) { const dir = o.cw < 0 ? -1 : 1; ww *= 1 + .5 * flat * (-dir) * (nx * LX + ny * LY); } else ww *= 1 + .22 * flat * abs(nx * LX + ny * LY);
    if (tp) ww *= min(1, .12 + q / tp) * min(1, .12 + (1 - q) / tp);
    if (o.ws) { const v = p[3] ?? n0 - 1, f = floor(v); ww *= lerp(o.ws[f], o.ws[min(n0 - 1, f + 1)], v - f); } ww *= .5 * mt; const wb = (n1(s / 31 + sd * 2) - .5) * wob;
    A.push([p[0] + nx * (ww + wb), p[1] + ny * (ww + wb)]); B.push([p[0] - nx * (ww - wb), p[1] - ny * (ww - wb)]);
  }
  const run = (q, rev) => { if (rev) q.reverse(); q.forEach((v, i) => i ? path.lineTo(v[0], v[1]) : path.moveTo(v[0], v[1])); };
  if (closed) { run(A); path.closePath(); run(B, 1); path.closePath(); }
  else { run(A); B.reverse(); for (const v of B) path.lineTo(v[0], v[1]); path.closePath(); }
}
const area = p => { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; };

// ---- colours --------------------------------------------------------
export const lg = (x0, y0, x1, y1, ...st) => ({ g: [x0, y0, x1, y1], st });
export const rg = (x, y, r0, r1, ...st) => ({ g: [x, y, r0, x, y, r1], st });
const paint = (c, f) => { if (typeof f === 'string') return f; const g = f.g.length === 4 ? c.createLinearGradient(...f.g) : c.createRadialGradient(...f.g); const n = f.st.length; f.st.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (n - 1), s)); return g; };
const px = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
export const mix = (a, b, t) => { const A = px(a), B = px(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
export const al = (h, a) => { const p = px(h); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };

// ---- pen ------------------------------------------------------------
const ID = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export class Pen {
  constructor(ctx, k, reg) { this.c = ctx; this.k = k; this.reg = reg; this.m = ID; this.stack = []; this.ops = ctx ? null : []; this.lod = 0; }
  // bounding box to scene units
  wb(b) { const m = this.m; if (m === ID) return b; let X = [b[0], b[2]], Y = [b[1], b[3]], o = [1e9, 1e9, -1e9, -1e9]; for (const x of X) for (const y of Y) { const u = m[0] * x + m[2] * y + m[4], v = m[1] * x + m[3] * y + m[5]; o[0] = min(o[0], u); o[1] = min(o[1], v); o[2] = max(o[2], u); o[3] = max(o[3], v); } return o; }
  emit(op) { if (this.ops) { op.lod = this.lod; this.ops.push(op); } else exec(this.c, op, this.k, this.reg); }
  raw(p, f, bb, eo) { this.emit({ t: 0, p, f, b: this.wb(bb), eo }); return this; }
  fill(d, f, eo) { const s = S(d); return this.raw(s.p, f, s.bb, eo); }
  ink(d, w = 3, col = INK, o = {}) { const s = S(d), p = new Path2D(); for (const q of s.polys) inkInto(p, q.pts, q.closed, w, { ...o, cw: q.closed ? area(q.pts) : 1 }); const b = s.bb; return this.raw(p, col, [b[0] - w, b[1] - w, b[2] + w, b[3] + w]); }
  poly(pts, f) { const p = new Path2D(); pts.forEach((v, i) => i ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1])); p.closePath(); return this.raw(p, f, bbOf(pts)); }
  loop(pts, w = 2, col = INK, o = {}) { const p = new Path2D(); inkInto(p, pts, true, w, { ...o, cw: area(pts) }); return this.raw(p, col, bbOf(pts, w)); }
  line(pts, w = 2, col = INK, o = {}) { const p = new Path2D(); inkInto(p, pts, false, w, o); return this.raw(p, col, bbOf(pts, w)); }
  stroke(pts, w, col) { const p = new Path2D(); pts.forEach((v, i) => i ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1])); this.emit({ t: 4, p, f: col, w, b: this.wb(bbOf(pts, w)) }); return this; }
  // many short strokes in one path: [[x0,y0,x1,y1]...]
  segs(a, w, col, dash) { const p = new Path2D(), q = []; for (const s of a) { p.moveTo(s[0], s[1]); p.lineTo(s[2], s[3]); q.push([s[0], s[1]], [s[2], s[3]]); } if (q.length) this.emit({ t: 4, p, f: col, w, dash, b: this.wb(bbOf(q, w)) }); return this; }
  save() { this.stack.push(this.m, this.lod); this.emit({ t: 1 }); return this; }
  restore() { this.lod = this.stack.pop(); this.m = this.stack.pop(); this.emit({ t: 2 }); return this; }
  tf(n) { this.m = mul(this.m, n); this.emit({ t: 3, n }); return this; }
  at(x, y, sc, rot, fn, sy = sc) { this.save(); const c = cos(rot || 0), s = sin(rot || 0); this.tf([c * sc, s * sc, -s * sy, c * sy, x, y]); fn(this); return this.restore(); }
  mat(n, fn) { this.save(); this.tf(n); fn(this); return this.restore(); }
  clip(d, fn, eo) { const s = typeof d === 'string' ? S(d) : { p: ptsPath([{ pts: d, closed: true }]), bb: bbOf(d) }; const open = { t: 5, p: s.p, eo, b: this.wb(s.bb) }; this.save(); this.emit(open); if (this.ops) { const i = this.ops.length; fn(this); open.skip = this.ops.length; } else fn(this); return this.restore(); }
  alpha(a, fn, mode) { this.save(); this.emit({ t: 6, a, mode }); fn(this); return this.restore(); }
  detail(k, fn) { const l = this.lod; if (this.ops) { this.lod = max(l, k); fn(this); } else if (this.k > k) fn(this); this.lod = l; return this; }
  // flat colour, hard shadow shapes, ink line
  cel(d, base, w = 3, shades = [], col = INK) { this.fill(d, base); if (shades.length) this.clip(d, g => { for (const s of shades) typeof s === 'function' ? s(g) : g.fill(s[0], s[1]); }); if (w) this.ink(d, w, col); return this; }
  // cel shape with a light rim on one side: the body is the same outline, slid away from the light
  rim(d, base, rc, dx, dy, w = 3, shades = []) { this.fill(d, rc); this.clip(d, g => { g.at(dx, dy, 1, 0, h => h.fill(d, base)); g.clip(D(S(d).polys[0].pts.map(p => [p[0] + dx, p[1] + dy])), h => { for (const s of shades) typeof s === 'function' ? s(h) : h.fill(s[0], s[1]); }); }); if (w) this.ink(d, w); return this; }
  celp(pts, base, w = 2, shade, col = INK) { this.poly(pts, base); if (shade) this.clip(pts, shade); if (w) this.loop(pts, w, col); return this; }
  // ink hatching inside current clip box
  hatch(x, y, w, h, gap, lw, col, ang = -.9, seed = 1, br = .25) { const r = rng(seed), a = [], c = cos(ang), s = sin(ang), R0 = hypot(w, h) / 2, mx = x + w / 2, my = y + h / 2; for (let v = -R0; v < R0; v += gap * (.75 + r() * .5)) { let u = -R0; while (u < R0) { const L = R0 * (.25 + r() * .9); if (r() > br) a.push([mx + c * u - s * v, my + s * u + c * v, mx + c * (u + L) - s * (v + r() * gap * .3), my + s * (u + L) + c * v]); u += L + gap; } } return this.segs(a, lw, col); }
  dots(x, y, w, h, gap, rad, col, fall) { const p = new Path2D(); let j = 0; for (let v = y; v < y + h; v += gap * .866, j++) for (let u = x + (j % 2) * gap / 2; u < x + w; u += gap) { const q = rad * (fall ? clamp(fall((u - x) / w, (v - y) / h)) : 1); if (q > .05 * gap) { p.moveTo(u + q, v); p.arc(u, v, q, 0, TAU); } } return this.raw(p, col, [x, y, x + w, y + h]); }
  // dry gouache strokes
  brush(x, y, w, h, n, lw, col, ang = 0, seed = 3) { const r = rng(seed), p = new Path2D(), c = cos(ang), s = sin(ang); for (let i = 0; i < n; i++) { const X = x + r() * w, Y = y + r() * h, L = (.15 + r() * .5) * min(w, 9e9) * .5, q = lw * (.3 + r()); const pt = (u, v) => [X + c * u - s * v, Y + s * u + c * v], a = [pt(-L, 0), pt(-L * .4, -q), pt(L * .5, -q * .8), pt(L, q * .1), pt(L * .3, q * .7), pt(-L * .6, q * .5)]; a.forEach((v, k) => k ? p.lineTo(...v) : p.moveTo(...v)); p.closePath(); } return this.raw(p, col, [x - w, y - h, x + 2 * w, y + 2 * h]); }
  glow(x, y, r, col, a = 1) { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return this.raw(p, rg(x, y, 0, r, [0, al(col, a)], [.35, al(col, a * .45)], [1, al(col, 0)]), [x - r, y - r, x + r, y + r]); }
  // bitmap-cached moving thing
  sprite(key, bb, fn) { if (this.ops) { fn(this); return this; } const list = REC.get(key) || (REC.set(key, record(fn)), REC.get(key)); SPR.draw(this, key, bb, list); return this; }
}
const REC = new Map();
export function record(fn, sd = 1) { const o = reseed(sd * 100), p = new Pen(null, 1, null); fn(p); reseed(o); return p.ops; }
function exec(c, o, k, reg) {
  switch (o.t) {
    case 0: if (hid(o, k, reg)) return; c.fillStyle = paint(c, o.f); c.fill(o.p, o.eo ? 'evenodd' : 'nonzero'); break;
    case 1: c.save(); break; case 2: c.restore(); break; case 3: c.transform(...o.n); break;
    case 4: if (hid(o, k, reg)) return; c.strokeStyle = o.f; c.lineWidth = o.w; c.lineCap = o.dash ? 'butt' : 'round'; c.lineJoin = 'round'; c.setLineDash(o.dash || []); c.stroke(o.p); break;
    case 5: c.clip(o.p, o.eo ? 'evenodd' : 'nonzero'); break;
    case 6: if (o.a < 1) c.globalAlpha *= o.a; if (o.mode) c.globalCompositeOperation = o.mode; break;
  }
}
const hid = (o, k, r) => { const b = o.b; return (r && (b[2] < r[0] || b[0] > r[2] || b[3] < r[1] || b[1] > r[3])) || (max(b[2] - b[0], b[3] - b[1]) * k < .7); };
export function replay(c, ops, k, reg) {
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i]; if (o.lod > k && o.t !== 2 && o.t !== 1 && o.t !== 3) continue;
    if (o.t === 5 && o.skip && hid(o, k, reg)) { i = o.skip - 1; continue; }
    exec(c, o, k, reg);
  }
}
export const SPR = {
  make: null, map: new Map(), draw(g, key, bb, list) {
    const m = g.m, sc = hypot(m[0], m[1]) * g.k, c = g.c; let e = this.map.get(key);
    const w = (bb[2] - bb[0]), h = (bb[3] - bb[1]);
    if (w * h * sc * sc > 3.2e6) return replay(c, list, sc, null);
    if (w * sc < 2) return;
    if (!e || sc / e.k > 1.3 || sc / e.k < .6) { const K = sc * 1.12; const cv = e ? e.cv : this.make(1, 1); cv.width = Math.ceil(w * K) + 2; cv.height = Math.ceil(h * K) + 2; const x = cv.getContext('2d'); x.setTransform(K, 0, 0, K, 1 - bb[0] * K, 1 - bb[1] * K); replay(x, list, K, null); e = { k: K, cv }; this.map.set(key, e); }
    c.drawImage(e.cv, bb[0] - 1 / e.k, bb[1] - 1 / e.k, e.cv.width / e.k, e.cv.height / e.k);
  }
};
// the thread that runs through everything
export function thread(g, pts, w = 4, o = {}) { g.line(pts, w * 1.9, o.ink || '#3a0a14', { taper: o.taper ?? .02, flat: 1, ws: o.ws }); g.line(pts, w, o.col || RED, { taper: o.taper ?? .02, flat: 1, ws: o.ws }); if (o.hi !== 0) g.line(pts.map(p => [p[0] - w * .15, p[1] - w * .22]), w * .28, '#ff9a7a', { taper: .05, ws: o.ws }); }
