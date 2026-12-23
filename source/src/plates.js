// The flight film. Between resting places the drawing is shown from plates: the finished picture baked at every
// doubling of the zoom, ahead of time, in a worker. A moving frame is then three image copies and no line work.
import { Engine } from './engine.js'; import { scenes, initial } from './scenes/index.js'; import { clamp } from './kit.js';
export function marks(eng) { // depths to bake, one per doubling
  const out = []; for (let a = 0; a < eng.n; a++) { const r = eng.v[(a + 1) % eng.n].k / eng.ch[a].s / eng.v[a].k, m = Math.max(2, Math.round(Math.log2(r))); for (let i = 0; i < m; i++) out.push(a + i / m); }
  out.push(eng.n - .06); // the last one is taken once the microphone's mesh has opened, so no mesh shows round the first sky
  return out;
}
const soft = (w, h) => { const c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h); c.getContext('2d', { willReadFrequently: true }); return c; };
export function feather(c, w, h) { // soft edges, so one plate melts into the bigger one under it
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; const e = Math.round(Math.min(w, h) * .09);
  for (const [x, y, X, Y, rx, ry, rw, rh] of [[0, 0, e, 0, 0, 0, e, h], [w, 0, w - e, 0, w - e, 0, e, h], [0, 0, 0, e, 0, 0, w, e], [0, h, 0, h - e, 0, h - e, w, e]]) { const g = c.createLinearGradient(x, y, X, Y); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(rx, ry, rw, rh); }
  c.globalCompositeOperation = 'source-over';
}
export function work() { // inside the worker
  let eng = null, job = null, on = false, gen = 0;
  const next = () => {
    if (!job || !job.zs.length) { on = false; if (eng) { eng.trim([]); } return; } on = true;
    const z = job.zs.shift(), { W, H, d, T, st } = job, w = Math.round(W * d), h = Math.round(H * d), cv = soft(w, h), c = cv.getContext('2d', { willReadFrequently: true });
    eng.st = st; eng.render(c, z, T, st, { still: true, dir: 1 }); feather(c, w, h); const im = cv.transferToImageBitmap(); postMessage({ z, im, gen: job.gen, key: job.key }, [im]); eng.trim([Math.floor(z), (Math.floor(z) + 1) % 6, (Math.floor(z) + 2) % 6]); setTimeout(next, 0);
  };
  onmessage = e => { const m = e.data; if (!eng) eng = new Engine(scenes, soft); if (m.gen !== gen) { gen = m.gen; eng.resize(m.W, m.H, m.d); } job = m; if (!on) next(); };
}
export class Film {
  constructor(eng, code) { this.eng = eng; this.got = new Map(); this.gen = 0; this.dead = true; this.zs = []; try { this.w = new Worker(this.url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))); this.dead = false; this.w.onmessage = e => { const m = e.data; if (m.gen !== this.gen) return m.im.close(); const o = this.got.get(m.z); if (o) o.im.close(); this.got.set(m.z, { im: m.im, key: m.key }); }; this.w.onerror = e => { e.preventDefault && e.preventDefault(); this.dead = true; }; } catch (e) {} }
  key(a, st) { const g = `${st.clock}|${+(st.open > .5)}|${+(st.green > .5)}|${+(st.red > .5)}`, d = st.obj, s = st.pick; return a === 1 || a === 2 ? g + (a === 2 ? d : '') : a === 3 ? d + '|' + s : a === 4 ? '' + s : ''; }
  start(W, H, d, z, T, st) { // new size: throw the old film away
    if (this.dead) return; this.gen++; this.got.forEach(o => o.im.close()); this.got.clear(); this.d = Math.min(d, Math.sqrt(1.15e6 / (W * H))); this.W = W; this.H = H; this.zs = marks(this.eng); this.cam = this.zs.map(v => this.eng.cam(v)); this.ask(z, T, st);
  }
  ask(z, T, st) { // bake what is missing or out of date, nearest first
    if (this.dead || !this.zs.length) return; const s = { ...initial(), ...st, note: [], px: 0, py: 0 }, zz = z % 6, need = this.zs.filter(v => { const o = this.got.get(v); return !o || o.key[Math.floor(v)] !== this.key(Math.floor(v), s); }); if (!need.length) return;
    const far = v => { const f = v - zz; return Math.min(Math.abs(f), Math.abs(f + 6), Math.abs(f - 6)) + (f < 0 ? .4 : 0); }; need.sort((a, b) => far(a) - far(b)); const key = []; for (let a = 0; a < 6; a++) key.push(this.key(a, s)); this.w.postMessage({ gen: this.gen, W: this.W, H: this.H, d: this.d, T, st: s, key, zs: need });
  }
  spot(z) { const v = z % 6, n = this.zs.length; let j = n - 1; while (j > 0 && this.zs[j] > v + 1e-9) j--; return [(j + n - 1) % n, j, (j + 1) % n]; }
  ready(z, st) { return !this.dead && this.zs.length > 0 && this.spot(z).every(j => { const o = this.got.get(this.zs[j]), a = Math.floor(this.zs[j]); return o && o.key[a] === this.key(a, st); }); }
  // put a picture taken by camera P into the view of camera V
  put(c, im, P, V, d) {
    const n = this.eng.n, e = this.eng; let k = V.k, x = V.x, y = V.y, X = P.x, Y = P.y, pk = P.k;
    if (P.a !== V.a) { if (P.a === (V.a + 1) % n) { const q = e.ch[V.a]; X = q.x + P.x * q.s; Y = q.y + P.y * q.s; pk = P.k / q.s; } else if (V.a === (P.a + 1) % n) { const q = e.ch[P.a]; x = q.x + V.x * q.s; y = q.y + V.y * q.s; k = V.k / q.s; } else return; }
    const s = k / pk; c.drawImage(im, (X - x) * k * d, (Y - y) * k * d, this.W * s * d, this.H * s * d); return s;
  }
  draw(c, z, d) {
    const V = this.eng.cam(z), [a, b, n] = this.spot(z); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = 'low';
    const B = this.cam[b], grown = V.a === B.a ? V.k / B.k : 9; if (grown < 1.26) this.put(c, this.got.get(this.zs[a]).im, this.cam[a], V, d); // once this plate's soft edges are off screen, the one under it can't be seen
    this.put(c, this.got.get(this.zs[b]).im, B, V, d); const N = this.cam[n], s = N.a === V.a ? V.k / N.k : V.k * this.eng.ch[V.a].s / N.k; c.globalAlpha = clamp((Math.log2(s) + 1) / .55); if (c.globalAlpha > 0) this.put(c, this.got.get(this.zs[n]).im, N, V, d); c.globalAlpha = 1;
  }
}
