import { Engine } from './engine.js'; import { scenes, initial } from './scenes/index.js'; import { OBJ } from './scenes/desk.js'; import { ss, clamp, lerp, SPR } from './kit.js'; import { Film } from './plates.js';
export function boot() {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const cv = $('#art'); let ctx = null; try { ctx = cv.getContext && cv.getContext('2d', { alpha: false }); } catch (e) {}
const mem = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const secs = $$('.ch'), sticks = secs.map(s => s.querySelector('.stick')), IDS = secs.map(s => s.id), LAST = secs.length - 1;

// ---- the plain parts work with or without the drawing -----------------
const dlg = $('#read');
$$('[data-read]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else { dlg.setAttribute('open', ''); dlg.style.cssText = 'position:fixed;inset:10px;z-index:9;overflow:auto'; } dlg.scrollTop = 0; }));
$('#shut').addEventListener('click', () => dlg.close ? dlg.close() : (dlg.removeAttribute('open'), dlg.style.cssText = ''));
dlg.addEventListener('click', e => { if (e.target === dlg && dlg.close) dlg.close(); });
$('#copy').addEventListener('click', async () => { const t = $('#addr'); let ok = false; try { await navigator.clipboard.writeText(t.textContent); ok = true; } catch (e) { try { const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); ok = document.execCommand('copy'); } catch (e2) {} } $('#said').textContent = ok ? 'Copied. Talk soon.' : 'Your browser said no. The address is selected, so copy it by hand.'; });

if (ctx && window.Path2D && Path2D.prototype) start();

function start() {
  root.classList.add('js');
  const st = initial(), eng = new Engine(scenes, (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }); eng.st = st;
  const want = { red: 0, green: 0, card: 0, open: 0, px: 0, py: 0 };
  const rm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let motion = mem('motion') === 'off' ? false : mem('motion') === 'on' ? true : !rm.matches;
  let W = 0, H = 0, vh = 0, q = 1, top = [], end = [], z = 0, zt = 0, shownZ = -1, T = 2, last = 0, lastDraw = 0, stillFor = 0, dirty = true, flight = null, dir = 1, cur = -1, slow = 0, raf = 0;
  const DR = .03, ez = t => t * t * (3 - 2 * t);

  // ---- layout: scroll to depth and back ---------------------------------
  function measure() {
    vh = window.innerHeight || 800; const y0 = window.scrollY || 0;
    sticks.forEach(s => { s.style.setProperty('--st', Math.min(0, vh - s.offsetHeight) + 'px'); });
    top = secs.map(s => s.getBoundingClientRect().top + y0); end = secs.map((s, i) => top[i] + Math.max(0, sticks[i].offsetHeight - vh) + vh * .22);
  }
  function depth(y) { let i = 0; while (i < LAST && y >= top[i + 1] - .5) i++; if (!motion) { let j = i; if (i < LAST && y > top[i + 1] - vh * .5) j = i + 1; return j; } if (i === LAST) return LAST; if (y <= end[i]) return i + DR * clamp((y - top[i]) / (end[i] - top[i] || 1)); return i + DR + (1 - DR) * ez(clamp((y - end[i]) / (top[i + 1] - end[i] || 1))); }
  function place(v) { const i = Math.min(LAST, Math.floor(v + 1e-6)), f = v - i; if (i === LAST || f <= DR) return top[i] + (i === LAST ? 0 : clamp(f / DR) * (end[i] - top[i])); const g = (f - DR) / (1 - DR); let a = 0, b = 1; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; ez(m) < g ? a = m : b = m; } return end[i] + a * (top[i + 1] - end[i]); }
  function res() { const d = Math.min(window.devicePixelRatio || 1, Math.min(W, H) < 700 ? 1.5 : 2, Math.sqrt(4.2e6 / (W * H))) * (rest ? 1 : q); cv.width = Math.round(W * d); cv.height = Math.round(H * d); eng.dpr = d; dirty = true; }
  function size() {
    const r = cv.getBoundingClientRect(); W = Math.round(r.width) || window.innerWidth; H = Math.round(r.height) || window.innerHeight; const phone = Math.min(W, H) < 700, d = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2, Math.sqrt(4.2e6 / (W * H))) * (rest ? 1 : q); cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    eng.resize(W, H, d); sa = 0; mode = 0; motion && film.start(W, H, d, z, T, st); measure(); dirty = true; shownZ = -1;
  }

  // ---- flying ------------------------------------------------------------
  function fly(i, done) {
    if (!motion) { flight = null; window.scrollTo(0, top[i]); z = zt = i; dirty = true; done && done(); return; }
    if (zt > LAST - .02 && i < LAST) { window.scrollTo(0, 0); z = zt = 0; } const from = z, d = Math.abs(i - from); if (d < .002) { window.scrollTo(0, top[i]); done && done(); return; }
    flight = { from, to: i, t: 0, dur: clamp(850 + 380 * d, 1200, 2500), done };
  }
  const stop = () => { if (flight) flight = null; };
  ['wheel', 'touchstart', 'pointerdown'].forEach(e => window.addEventListener(e, stop, { passive: true }));
  window.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'].includes(e.key)) stop(); if (e.key === 'Escape') menu(false); });
  function go(id, focus) { const i = IDS.indexOf(id); if (i < 0) return false; fly(i, () => { try { if (location.hash !== '#' + id) { own = id; location.hash = id; } } catch (e) {} if (focus) { const h = secs[i].querySelector('h1,h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); } }); return true; }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || a.hasAttribute('data-read')) return; const id = a.getAttribute('href').slice(1); if (IDS.indexOf(id) < 0) return; e.preventDefault(); menu(false); if (a.id === 'again') return again(); go(id, e.detail === 0); });
  function again() { flight = null; const s = sticks[LAST]; s.style.transition = 'opacity .35s'; s.style.opacity = 0; setTimeout(() => { s.style.transition = ''; intro = 0; window.scrollTo(0, 0); z = zt = 0; dirty = true; try { history.replaceState(null, '', '#sky'); } catch (e) {} const h = $('h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); }, motion ? 360 : 0); }
  let own = ''; window.addEventListener('hashchange', () => { const id = (location.hash || '').slice(1), i = IDS.indexOf(id); if (id === own) return; own = id; if (i >= 0 && !flight && Math.abs(zt - i) > .3) fly(i); });
  document.addEventListener('focusin', e => { const s = e.target.closest && e.target.closest('.ch'); if (!s || flight) return; const i = secs.indexOf(s); if (Math.abs(zt - i) > .3) requestAnimationFrame(() => { if (Math.abs(depth(window.scrollY) - i) > .05 || Math.abs(z - i) > .3) fly(i); }); });

  // ---- nav ---------------------------------------------------------------
  const mb = $('#menu'), menu = o => mb.setAttribute('aria-expanded', String(o)); mb.addEventListener('click', () => menu(mb.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('pointerdown', e => { if (!(e.target.closest && e.target.closest('#knots'))) menu(false); });
  const links = $$('#list a'), lit = $('#lit');
  function mark() { const c = Math.round(z) % 6; if (c !== cur) { cur = c; links.forEach((a, i) => i === c ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); $('#where').textContent = secs[Math.min(LAST, Math.round(z))].dataset.name; } lit.style.clipPath = `inset(-9px -40px ${(100 - Math.min(100, z / 5 * 100)).toFixed(2)}% -40px)`; }
  const mo = $('#motion'), showMo = () => { mo.textContent = motion ? 'Motion on' : 'Motion off'; mo.setAttribute('aria-pressed', String(motion)); root.classList.toggle('still', !motion); };
  mo.addEventListener('click', () => { const i = Math.round(zt); motion = !motion; mem('motion', motion ? 'on' : 'off'); if (motion && !film.zs.length) film.start(W, H, eng.dpr, i, T, st); flight = null; showMo(); measure(); window.scrollTo(0, top[i]); z = zt = i; dirty = true; kick(); });

  // ---- the drawing loop ----------------------------------------------------
  let intro = 1, rest = true, mode = 0, snap = null, sa = 0, scam = null, film = new Film(eng, ($('#code') || {}).textContent || ''), fk = '';
  // keep the last picture and let it melt into the next kind of picture
  function hold(v) { if (!snap) snap = document.createElement('canvas'); if (snap.width !== cv.width || snap.height !== cv.height) { snap.width = cv.width; snap.height = cv.height; } snap.getContext('2d').drawImage(cv, 0, 0); scam = eng.cam(v); sa = 1; }
  function fades(v) { // words belong to a resting place
    sticks.forEach((s, i) => { let a = 1; if (motion) { const d = v - i; a = d >= 0 ? 1 - ss(.09, .26, d) : ss(-.2, -.02, d); if (flight && Math.abs(flight.to - i) > .5 && Math.abs(flight.from - i) > .5) a = 0; if (i === 0 && intro < 1) a *= intro; } const o = a > .995 ? '' : a.toFixed(3); if (s.style.opacity !== o && !s.style.transition) s.style.opacity = o; secs[i].classList.toggle('off', a < .5); });
  }
  function frame(now) {
    raf = requestAnimationFrame(frame); const dt = Math.min(.1, (now - (last || now)) / 1000); last = now; if (document.hidden) return;
    if (flight) { const f = flight; f.t = Math.min(1, f.t + dt * 1000 / f.dur); const e = f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; z = zt = lerp(f.from, f.to, e); if (f.t >= 1) { z = zt = f.to; flight = null; window.scrollTo(0, top[f.to]); f.done && f.done(); } else window.scrollTo(0, place(z)); }
    else { zt = depth(window.scrollY || 0); z = motion ? z + (zt - z) * (1 - Math.exp(-dt * 11)) : zt; if (Math.abs(zt - z) < 2e-5) z = zt; }
    let busy = false; for (const k in want) { const d = want[k] - st[k]; if (Math.abs(d) > .002) { st[k] += motion ? d * (1 - Math.exp(-dt * (k === 'open' ? 3.4 : k[0] === 'p' ? 3 : 8))) : d; if (!motion || Math.abs(want[k] - st[k]) < .002) st[k] = want[k]; busy = true; } }
    if (st.note.length) { st.note.forEach(n => n.age += dt); st.note = st.note.filter(n => n.age < 1.6); busy = true; }
    if (intro < 1) { intro = Math.min(1, intro + dt * 2.5); }
    const moving = Math.abs(z - shownZ) > 1e-6 && shownZ >= 0, first = shownZ < 0; if (moving) dir = z > shownZ ? 1 : -1;
    if (moving) stillFor = 0; else stillFor += dt; const still = !motion || stillFor > .14; if (motion) T += dt;
    const plates = !still && film.ready(z, st) && (moving || mode === 1), lower = moving && rest && q < 1 && (plates || mode === 0), sharp = !moving && !rest && stillFor > .3 && slow < 4;
    if (plates !== (mode === 1) && shownZ >= 0) { if (motion && q === 1) hold(shownZ); mode = plates ? 1 : 0; dirty = true; }
    if (lower) { rest = false; res(); } else if (sharp) { rest = true; res(); }
    pace(dt, moving, now);
    fades(z); if (moving || first) mark();
    const due = motion && now - lastDraw > (slow > 2 ? Math.max(90, amb) : amb); if (sa > 0) { sa = Math.max(0, sa - dt / .24); dirty = true; }
    if (!(moving || dirty || busy && now - lastDraw > 14 || due || (still && !wasStill))) return;
    const t0 = performance.now(); if (mode) film.draw(ctx, z, eng.dpr); else eng.render(ctx, z, T, st, { still, dir }); if (sa > 0 && scam) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = sa * sa * (3 - 2 * sa); film.W = W; film.H = H; film.put(ctx, snap, scam, eng.cam(z), eng.dpr); ctx.globalAlpha = 1; } const ms = performance.now() - t0; shownZ = z; if (still && !wasStill) { const c = Math.round(z) % 6; eng.trim([c, (c + 1) % 6]); } dirty = sa > 0; wasStill = still; lastDraw = now;
    if (still && !busy && !dirty) { const k = [1, 2, 3, 4].map(a => film.key(a, st)).join(); if (k !== fk) { if (fk) film.ask(z, T, st); fk = k; } }
    // keep it smooth on slow machines: drop pixels first, then ambient frames
    if (moving && !mode) { avg = avg * .92 + Math.max(ms, dt * 1000 * .8) * .08; if (avg > 27 && now - tuned > 1600 && q > .56) { q *= .82; slow++; tuned = now; avg = 14; rest = false; res(); } } 
  }
  let wasStill = false, avg = 12, tuned = 0;
  // no graphics chip? give up pixels while flying, then ambient frames at rest, then the film grain
  let mv = 12, rs = 12, amb = 31, lastMove = false;
  function pace(dt, moving, now) {
    if (moving !== lastMove) { lastMove = moving; mv = rs = 12; return; } const f = dt * 1000; if (moving) mv += (f - mv) * .2; else rs += (f - rs) * .08;
    if (moving && mode && mv > 27 && q > .45 && now - tuned > 160) { q *= .7; tuned = now; mv = 14; rest = false; res(); }
    if (!moving && rs > 27 && amb < 220) { amb *= 1.6; rs = 14; } if ((q < 1 || amb > 60) && !root.classList.contains('light')) root.classList.add('light');
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
  let rt = 0; const re = () => { clearTimeout(rt); rt = setTimeout(() => { const i = Math.round(zt), at = Math.abs(zt - i) < .06, off = (window.scrollY || 0) - top[i]; size(); if (at && Math.abs((window.scrollY || 0) - top[i] - off) > 2) window.scrollTo(0, top[i] + clamp(off, 0, end[i] - top[i])); }, 120); };
  cv.addEventListener('contextrestored', () => { eng.trim([]); SPR.map.clear(); size(); }); window.addEventListener('resize', re); if (window.ResizeObserver) { const ro = new ResizeObserver(() => { measure(); }); sticks.forEach(s => ro.observe(s)); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

  // film grain, made once
  { const n = document.createElement('canvas'); n.width = n.height = 160; const c = n.getContext('2d'); if (c && c.createImageData) { const d = c.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); try { $('#grain').style.background = `url(${n.toDataURL()}) 0 0/160px`; } catch (e) {} } }

  // ---- kite: a gentle tug ---------------------------------------------------
  window.addEventListener('pointermove', e => { if (Math.abs(z % 6) < .4) { want.px = clamp(e.clientX / W * 2 - 1, -1, 1); want.py = clamp(e.clientY / H * 2 - 1, -1, 1); } }, { passive: true });
  window.addEventListener('pointerup', e => { if (e.pointerType === 'touch') want.px = want.py = 0; });

  // ---- pick lists: desk and street ----------------------------------------
  const groups = {}; $$('[data-group]').forEach(g => { const li = [...g.children], name = g.dataset.group, set = groups[name] = n => { li.forEach((l, i) => { l.classList.toggle('on', i === n); const b = l.querySelector('button'), p = l.querySelector('p'); b.setAttribute('aria-expanded', String(i === n)); p.setAttribute('role', 'status'); }); if (name === 'desk') st.obj = n; else st.pick = n + 1; dirty = true; }; li.forEach((l, i) => l.querySelector('button').addEventListener('click', () => set(l.classList.contains('on') ? -1 : i))); set(name === 'desk' ? -1 : -1); });
  const hitDesk = e => { if (Math.abs(z - 3) > .08 || (e.target.closest && e.target.closest('.txt,#bar,dialog'))) return -1; const m = eng.cam(3 + Math.max(0, z - 3)), x = m.x + e.clientX / m.k, y = m.y + e.clientY / m.k; let b = -1, bd = 1.15; OBJ.forEach((o, i) => { const d = Math.hypot((x - o.x) / o.a, (y - o.y) / o.b); if (d < bd) { bd = d; b = i; } }); return b; };
  document.addEventListener('click', e => { const h = hitDesk(e); if (h >= 0) groups.desk(h); });
  document.addEventListener('mousemove', e => { document.body.style.cursor = hitDesk(e) >= 0 ? 'pointer' : ''; });

  // ---- the ticket -----------------------------------------------------------
  const tk = $('#tk'); tk.hidden = false; tk.setAttribute('aria-live', 'polite'); let step = -1, seen = {};
  const NAMES = ['Ask', 'Write it down', 'Test it', 'Release'], el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
  const lamp = (r, g) => { want.red = r; want.green = g; dirty = true; };
  function key(txt, cls, fn) { const b = el('button', 'key ' + (cls || ''), txt); b.type = 'button'; b.addEventListener('click', () => fn(b)); return b; }
  function draw(say, body) { const had = tk.contains(document.activeElement); tk.textContent = ''; const ol = el('ol', 'steps'); NAMES.forEach((n, i) => { const l = el('li', i < step ? 'done' : i === step ? 'on' : '', n); if (i === step) l.setAttribute('aria-current', 'step'); ol.append(l); }); if (step >= 0) tk.append(ol); if (say) tk.append(el('p', 'say', say)); body.forEach(b => b && tk.append(b)); if (had) { const f = tk.querySelector('button'); f && f.focus({ preventScroll: true }); } measure(); }
  const tapCard = () => { st.card = 0; want.card = 1; };
  function s0() { step = -1; seen = {}; want.open = 0; want.card = 0; st.clock = '6:00'; lamp(0, 0); draw('', [key('Tap the card on the reader', 'go', s1)]); }
  function s1() { step = 0; st.clock = '6:01'; tapCard(); lamp(1, 0); ask('Red light. The gate stays shut. What would you ask first?'); }
  function ask(say) { const o = el('div', 'opts'); [['Who changed the settings?', "That finds a person to blame, not the reason. Try another."], ['Was it meant to stop at 6?', 0], ['Can we just let him out?', "Kind, and somebody should. But tomorrow at 6 it happens again. Try another."]].forEach(([t, r]) => o.append(key(t, '', () => r ? ask(r) : s2()))); draw(say, [o]); }
  function s2() { step = 1; draw('Yes. It was set to 6:00, his shift ends at 6:30, and nobody had written that down.', [key('Write it down', 'go', () => { const s = el('p', 'story'); s.append(el('b', '', 'Story: '), 'as a contractor, I can leave until 6:30 pm, so that I\'m not stuck inside.', el('br'), el('b', '', 'Check: '), 'green at 5:59, green at 6:00, red at 6:30.'); draw('', [s, key('Now test it', 'go', s3)]); })]); }
  function s3() { step = 2; lamp(0, 0); want.card = 0; const o = el('div', 'opts r3'), s = el('p', 'say', 'Tap the card at each time.'), n = key('Release it', 'go', s4); n.disabled = true; [['5:59', 1], ['6:00', 1], ['6:30', 0]].forEach(([t, ok]) => o.append(key(t, '', b => { st.clock = t; tapCard(); lamp(ok ? 0 : 1, ok); want.open = ok ? .45 : 0; b.classList.add(ok ? 'ok' : 'no'); seen[t] = 1; const c = Object.keys(seen).length; s.textContent = `${t}: ${ok ? 'green' : 'red'}, as written.` + (c === 3 ? ' That is all three.' : ''); if (c === 3) n.disabled = false; }))); draw('', [s, o, n]); }
  function s4() { step = 4; st.clock = '6:00'; want.card = 0; lamp(0, 1); want.open = 1; const l = key('Run it again', 'link', s0); l.className = 'link'; draw('The gate is open and the corridor light is on. Keep scrolling, you can walk through.', [el('p', '', 'At work I introduced release versioning, a release channel, and automated tests before each release.'), l]); }
  s0();

  // ---- the microphone ---------------------------------------------------------
  $('#notes').hidden = false; let ac = null, quiet = false; const F = [220, 246.94, 293.66, 329.63, 369.99, 440];
  function sing(n) {
    st.note = [...st.note.slice(-5), { n, age: 0 }]; dirty = true; if (quiet) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, out = ac.createGain(); out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.26, t + .07); out.gain.setTargetAtTime(.13, t + .1, .25); out.gain.setTargetAtTime(0, t + .75, .22); out.connect(ac.destination);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5.2; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(F[n] * .012, t + .5); vib.connect(vg); vib.start(t); vib.stop(t + 2.2); const mix = ac.createGain(); mix.gain.value = .5; for (const [ty, det, g] of [['sawtooth', -4, .5], ['sawtooth', 5, .4], ['triangle', 0, .8]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(F[n] * .97, t); o.frequency.exponentialRampToValueAtTime(F[n], t + .09); o.detune.value = det; a.gain.value = g; vg.connect(o.frequency); o.connect(a); a.connect(mix); o.start(t); o.stop(t + 2.2); }
      for (const [f, Q, g] of [[640, 6, 1], [1080, 8, .55], [2500, 9, .16], [240, 1, .5]]) { const b = ac.createBiquadFilter(), a = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = Q; a.gain.value = g; mix.connect(b); b.connect(a); a.connect(out); } } catch (e) {}
  }
  $$('#notes [role=group] button').forEach((b, i) => { b.setAttribute('aria-label', 'Note ' + (i + 1)); b.addEventListener('click', () => { sing(i); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 180); }); });
  $('#mute').addEventListener('click', e => { quiet = !quiet; e.currentTarget.textContent = quiet ? 'Sound is off' : 'Sound is on'; e.currentTarget.setAttribute('aria-pressed', String(quiet)); });

  // ---- go -----------------------------------------------------------------------
  showMo(); size(); const h0 = IDS.indexOf((location.hash || '').slice(1)); if (h0 > 0) { window.scrollTo(0, top[h0]); z = zt = h0; } else z = zt = depth(window.scrollY || 0); mark(); fades(z); kick();
  // record the other scenes while nobody is looking
  let wi = (Math.round(z) + 1) % 6, left = 6; const idle = window.requestIdleCallback || (f => setTimeout(f, 60)); const warm = () => { if (left <= 0) return; if (!eng.warm(wi)) { wi = (wi + 1) % 6; left--; } idle(warm); }; setTimeout(warm, 500);
  window.__thread = { film, eng, st, depth, place, fly, get z() { return z; }, get top() { return top; }, get end() { return end; } };
}
}
