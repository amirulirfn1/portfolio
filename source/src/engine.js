import { Pen, S, reseed, record, replay, SPR, min, max, clamp } from './kit.js';
// Camera: z = n means scene n at rest. Between n and n+1 the view shrinks exponentially
// round one fixed point until it equals the resting view of the child inside the portal.
export class Engine {
  constructor(scenes, make) { this.sc = scenes; this.make = make; SPR.make = make; this.n = scenes.length; this.caches = new Map(); this.built = 0; }
  resize(W, H, dpr) {
    this.W = W; this.H = H; this.dpr = dpr; this.port = W / H < .95;
    this.v = this.sc.map(s => this.rest(s)); this.ch = this.sc.map((s, i) => this.link(i));
  }
  rest(s) {
    const { W, H, port } = this, f = port ? s.frame.p || s.frame.l : s.frame.l, [x, y, w, h] = f.core; let k, cx, cy;
    if (port) { const bh = H * .56; k = min(W / w, bh / h); if (k * w < W * .8) k = min(W * .8 / w, bh / h * 1.12); cx = W / 2; cy = bh / 2 + H * .02; }
    else { const bw = min(W * .6, H * 1.35); k = min(bw / w, H * .97 / h); const off = min(W * .205, H * .56) * (f.side === 'l' ? -1 : 1); cx = W / 2 + off; cy = H / 2; }
    const X = x + w / 2 + (f.dx || 0), Y = y + h / 2; return { k, x: X - cx / k, y: Y - cy / k, w: W / k, h: H / k };
  }
  link(i) { // child -> parent similarity
    const I = this.sc[i].portal.inner, V = this.v[(i + 1) % this.n], s = min(I[2] / V.w, I[3] / V.h);
    return { s, x: I[0] + I[2] / 2 - (V.x + V.w / 2) * s, y: I[1] + I[3] / 2 - (V.y + V.h / 2) * s };
  }
  cam(z) {
    const i = Math.floor(z + 1e-9), t = z - i, a = i % this.n, V = this.v[a], c = this.ch[a], U = this.v[(a + 1) % this.n];
    const k0 = V.k, k1 = U.k / c.s, k = k0 * Math.pow(k1 / k0, clamp(t)), x1 = c.x + U.x * c.s, y1 = c.y + U.y * c.s;
    const fx = (x1 * k1 - V.x * k0) / (k1 - k0), fy = (y1 * k1 - V.y * k0) / (k1 - k0);
    return { a, t: clamp(t), k, x: fx - (fx - V.x) * k0 / k, y: fy - (fy - V.y) * k0 / k };
  }
  render(ctx, z, time, st, o = {}) {
    const m = this.cam(z), d = this.dpr; this.still = !!o.still; this.dir = o.dir || 1; this.used = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.scene(ctx, m.a, { k: m.k * d, x: m.x, y: m.y }, [m.x, m.y, m.x + this.W / m.k, m.y + this.H / m.k], m.t, time, st, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  scene(ctx, a, M, reg, ph, time, st, depth) {
    const s = this.sc[a], c = this.ch[a], I = s.portal.inner, b = (a + 1) % this.n;
    const full = depth === 0 && reg[0] >= I[0] - 1e-6 && reg[1] >= I[1] - 1e-6 && reg[2] <= I[0] + I[2] + 1e-6 && reg[3] <= I[1] + I[3] + 1e-6 && ph > .5;
    if (!full) this.layers(ctx, a, s.layers, 'b', M, reg, ph, time, st, c);
    // the next scene, alive inside the portal
    const pb = S(s.portal.d).bb, r2 = [max(reg[0], pb[0]), max(reg[1], pb[1]), min(reg[2], pb[2]), min(reg[3], pb[3])];
    const px = min(pb[2] - pb[0], pb[3] - pb[1]) * M.k;
    if (depth < 2 && r2[2] > r2[0] && r2[3] > r2[1] && px > 2.5 && (depth === 0 || px > 9)) {
      const M2 = { k: M.k * c.s, x: (M.x - c.x) / c.s, y: (M.y - c.y) / c.s }, rr = [(r2[0] - c.x) / c.s, (r2[1] - c.y) / c.s, (r2[2] - c.x) / c.s, (r2[3] - c.y) / c.s];
      ctx.save();
      if (!full) { ctx.setTransform(M.k, 0, 0, M.k, -M.x * M.k, -M.y * M.k); ctx.clip(S(s.portal.d).p); }
      this.scene(ctx, b, M2, rr, ph - 1, time, st, depth + 1); ctx.restore();
    } else if (depth >= 1 && s.portal.stand) { ctx.setTransform(M.k, 0, 0, M.k, -M.x * M.k, -M.y * M.k); ctx.fillStyle = s.portal.stand; ctx.fill(S(s.portal.d).p); }
    if (!full && s.over) this.layers(ctx, a, s.over, 'o', M, reg, ph, time, st, c);
  }
  layers(ctx, a, ls, tag, M, reg, ph, time, st, ch) {
    ls.forEach((l, i) => {
      if (l.until !== undefined && ph > l.until) return;
      ctx.setTransform(M.k, 0, 0, M.k, -M.x * M.k, -M.y * M.k);
      if (l.fps && this.still) this.held(ctx, a + tag + i, l, M, reg, ph, time, st, ch);
      else if (l.s) this.stat(ctx, a + tag + i, l, M, reg, l.key ? l.key(st) : '');
      else { const g = new Pen(ctx, M.k, reg); g.child = ch; reseed(i * 50); l.draw(g, time, st, ph); }
    });
  }
  // ambient layers drawn "on threes": redrawn a few times a second, reused in between
  held(ctx, id, l, M, reg, ph, time, st, ch) {
    const tick = Math.floor(time * l.fps) + '|' + M.k + '|' + M.x + '|' + M.y; let e = this.caches.get(id); const x0 = M.x + Math.floor((reg[0] - M.x) * M.k) / M.k, y0 = M.y + Math.floor((reg[1] - M.y) * M.k) / M.k, w = max(1, Math.ceil((reg[2] - x0) * M.k)), h = max(1, Math.ceil((reg[3] - y0) * M.k));
    if (!e) this.caches.set(id, e = { cv: this.make(1, 1) }); if (e.cv.width !== w || e.cv.height !== h) { e.cv.width = w; e.cv.height = h; e.tick = 0; }
    if (e.tick !== tick) { e.tick = tick; const c = e.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(M.k, 0, 0, M.k, -x0 * M.k, -y0 * M.k); const g = new Pen(c, M.k, reg); g.child = ch; reseed(7); l.draw(g, Math.floor(time * l.fps) / l.fps, st, ph); }
    ctx.drawImage(e.cv, x0, y0, w / M.k, h / M.k);
  }
  stat(ctx, id, l, M, reg, ver) {
    if (!l.ops || l.ver !== ver) { l.ops = record(g => l.s(g, ver)); l.ver = ver; l.bb = l.ops.reduce((b, o) => o.b ? [min(b[0], o.b[0]), min(b[1], o.b[1]), max(b[2], o.b[2]), max(b[3], o.b[3])] : b, [1e9, 1e9, -1e9, -1e9]); }
    const B = l.bb, r = [max(reg[0], B[0]), max(reg[1], B[1]), min(reg[2], B[2]), min(reg[3], B[3])]; if (r[2] <= r[0] || r[3] <= r[1]) return;
    let e = this.caches.get(id); const q = e ? M.k / e.k : 9, covers = e && e.ver === ver && e.x <= r[0] + 1e-4 && e.y <= r[1] + 1e-4 && e.x1 >= r[2] - 1e-4 && e.y1 >= r[3] - 1e-4;
    const ok = covers && (this.still ? abs1(q) < .004 : q > .55 && (q < 1.45 || (this.used && q < 3.2)));
    if (!ok) {
      let k = M.k, x0 = r[0], y0 = r[1], x1 = r[2], y1 = r[3];
      if (!this.still) { this.used = 1; if (this.dir > 0) k *= 1.08; else { const f = .3, mx = (x1 - x0) * f, my = (y1 - y0) * f; x0 = max(B[0], x0 - mx); y0 = max(B[1], y0 - my); x1 = min(B[2], x1 + mx); y1 = min(B[3], y1 + my); k *= .72; } }
      else { x0 = M.x + Math.floor((x0 - M.x) * k) / k; y0 = M.y + Math.floor((y0 - M.y) * k) / k; }
      const w = max(1, Math.ceil((x1 - x0) * k)), h = max(1, Math.ceil((y1 - y0) * k));
      if (!e) this.caches.set(id, e = { cv: this.make(1, 1) }); if (e.cv.width !== w || e.cv.height !== h) { e.cv.width = w; e.cv.height = h; }
      const c = e.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      Object.assign(e, { k, x: x0, y: y0, x1: x0 + w / k, y1: y0 + h / k, ver }); this.built++;
      replay(c, l.ops, k, [x0, y0, e.x1, e.y1]);
    }
    ctx.drawImage(e.cv, e.x, e.y, e.x1 - e.x, e.y1 - e.y);
  }
  trim(keep) { for (const [k, e] of this.caches) if (!keep.includes(+k[0])) { e.cv.width = e.cv.height = 1; this.caches.delete(k); } }
  warm(a) { const s = this.sc[a % this.n]; for (const l of [...s.layers, ...(s.over || [])]) if (l.s && !l.ops) { const ver = l.key ? l.key(this.st || {}) : ''; l.ops = record(g => l.s(g, ver)); l.ver = ver; l.bb = l.ops.reduce((b, o) => o.b ? [min(b[0], o.b[0]), min(b[1], o.b[1]), max(b[2], o.b[2]), max(b[3], o.b[3])] : b, [1e9, 1e9, -1e9, -1e9]); return true; } return false; }
}
const abs1 = q => Math.abs(q - 1);
