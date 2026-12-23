import { INK, lerp } from './kit.js';
// one point perspective with drawable faces: everything is authored in metres
export class Cam {
  constructor(vx, vy, f, eye) { Object.assign(this, { vx, vy, f, eye }); }
  p(X, Y, Z) { return [this.vx + this.f * X / Z, this.vy - this.f * (Y - this.eye) / Z]; }
  face(o, u, n) { return new Face(this, o, u, n); }
  box(g, x0, y0, z0, x1, y1, z1, c, w = 2) { // c: front, side, top
    const p = (x, y, z) => this.p(x, y, z), E = this.eye, vX = 0;
    if (x0 > vX) g.celp([p(x0, y0, z0), p(x0, y1, z0), p(x0, y1, z1), p(x0, y0, z1)], c[1], w); if (x1 < vX) g.celp([p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1)], c[1], w);
    if (y1 < E) g.celp([p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1)], c[2], w); else if (y0 > E) g.celp([p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1)], c[2], w);
    g.celp([p(x0, y0, z0), p(x1, y0, z0), p(x1, y1, z0), p(x0, y1, z0)], c[0], w);
  }
}
export class Face {
  constructor(c, o, u, n) { Object.assign(this, { c, o, u, n }); }
  p(a, b, d = 0) { const { o, u, n } = this; return this.c.p(o[0] + u[0] * a + n[0] * d, o[1] + b, o[2] + u[2] * a + n[2] * d); }
  q(a0, b0, a1, b1, d = 0) { return [this.p(a0, b0, d), this.p(a1, b0, d), this.p(a1, b1, d), this.p(a0, b1, d)]; }
  r(g, a0, b0, a1, b1, col, w = 1.5, d = 0, shade) { const P = this.q(a0, b0, a1, b1, d); return g.celp(P, col, w, shade); }
  l(g, a0, b0, a1, b1, w, col = INK, d = 0) { g.line([this.p(a0, b0, d), this.p(a1, b1, d)], w, col, { taper: .03 }); }
  segs(g, list, w, col, d = 0) { g.segs(list.map(s => [...this.p(s[0], s[1], d), ...this.p(s[2], s[3], d)]), w, col); }
  arch(a0, b0, a1, b1, h, d = 0, n = 8) { const o = [this.p(a0, b0, d), this.p(a1, b0, d)]; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; o.push(this.p(lerp(a0, a1, .5 + .5 * Math.cos(t)), b1 - h + Math.sin(t) * h, d)); } return o; }
  // slab sticking out of the wall between d0 and d1
  slab(g, a0, b0, a1, b1, d1, c, w = 1.5, d0 = 0) { const E = this.c.eye, y0 = this.o[1] + b0, y1 = this.o[1] + b1, P = (a, b, d) => this.p(a, b, d);
    if (y1 < E) g.celp([P(a0, b1, d0), P(a1, b1, d0), P(a1, b1, d1), P(a0, b1, d1)], c[2], w); if (y0 > E) g.celp([P(a0, b0, d0), P(a1, b0, d0), P(a1, b0, d1), P(a0, b0, d1)], c[2], w);
    if (this.u[2]) g.celp([P(a0, b0, d0), P(a0, b1, d0), P(a0, b1, d1), P(a0, b0, d1)], c[1], w); else { const x0 = this.o[0] + a0, x1 = this.o[0] + a1; if (x0 > 0) g.celp([P(a0, b0, d0), P(a0, b1, d0), P(a0, b1, d1), P(a0, b0, d1)], c[1], w); if (x1 < 0) g.celp([P(a1, b0, d0), P(a1, b1, d0), P(a1, b1, d1), P(a1, b0, d1)], c[1], w); }
    g.celp(this.q(a0, b0, a1, b1, d1), c[0], w); }
}
