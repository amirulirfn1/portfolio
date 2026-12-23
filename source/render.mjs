// node render.mjs out.png z W H [t] [stateJSON]  or  node render.mjs --set name
import { createCanvas, Path2D, loadImage } from '@napi-rs/canvas'; import fs from 'fs';
globalThis.Path2D = Path2D;
const { Engine } = await import('./src/engine.js'); const { scenes, initial } = await import('./src/scenes/index.js');
const make = (w, h) => createCanvas(w, h);
export function shot(W, H, z, t = 3, st = {}, dpr = 1, o = { still: true }) {
  const e = new Engine(scenes, make); e.resize(W, H, dpr); const cv = make(W * dpr, H * dpr), c = cv.getContext('2d');
  const T = performance.now(); e.render(c, z, t, { ...initial(), ...st }, o); cv.ms = performance.now() - T; return cv;
}
export function sheet(list, file, cols = 4, tw = 480) { // [{W,H,z,t,st}]
  const cells = list.map(a => { const cv = shot(a.W, a.H, a.z, a.t, a.st, a.dpr || 1); return { cv, w: tw, h: Math.round(tw * a.H / a.W) }; });
  const rows = []; for (let i = 0; i < cells.length; i += cols) rows.push(cells.slice(i, i + cols));
  const HH = rows.reduce((s, r) => s + Math.max(...r.map(c => c.h)) + 6, 0), out = createCanvas(cols * (tw + 6), HH), c = out.getContext('2d'); c.fillStyle = '#0f0'; c.fillRect(0, 0, out.width, HH);
  let y = 0; for (const r of rows) { r.forEach((q, i) => c.drawImage(q.cv, i * (tw + 6), y, q.w, q.h)); y += Math.max(...r.map(q => q.h)) + 6; }
  fs.writeFileSync(file, out.toBuffer('image/png'));
}
if (process.argv[1]?.endsWith('render.mjs')) {
  const [, , f, z, W, H, t, st] = process.argv; const cv = shot(+W, +H, +z, +(t || 3), st ? JSON.parse(st) : {}, 1);
  fs.mkdirSync('shots', { recursive: true }); fs.writeFileSync('shots/' + f, cv.toBuffer('image/png')); console.log(f, Math.round(cv.ms) + 'ms');
}
