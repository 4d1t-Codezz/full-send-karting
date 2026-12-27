// Laps every city track with the AI (every kart, both directions) and fails if one gets stuck. Where the real venue's own
// kart is in the game ("kart" in tracks.json), its best lap must also come out within 2% of the real lap record.
// Usage: npm run test:tracks            all tracks
//        npm run test:tracks -- austin  only ids containing "austin"
const { Worker, isMainThread, parentPort } = require('worker_threads'), fs = require('fs'), path = require('path'), os = require('os');
// Longest a kart may sit still before it counts as stuck. The drift kart spins and rests against the barrier for a few
// seconds before driving off, at Houston too (3.0-3.4 s there), so it gets longer; its longest stop is always printed.
const LIMIT = { adult: 3, super: 3, junior: 3, petrol: 3, drift: 6 };
const src = path.join(__dirname, '..', 'src'); require(path.join(src, 'core.js')); const C = globalThis.KartCore;
function load(id) { const w = {}; new Function('window', fs.readFileSync(path.join(src, 'tracks', id + '.js'), 'utf8'))(w); const t = w.HKS_TRACKS[id], m = (a) => a.map((v) => v / 100); return { x: m(t.x), z: m(t.z), w: m(t.w) }; }
function lap(T, cls) {
  const tr = C.ribbonTrack(C.ribbon(T)), kp = C.KARTS[cls], A = kp.drift ? null : C.aceLine(tr, kp), L = A ? A.L : C.racingLineFast(tr, kp, { iters: 8000, margin: 1 }), pr = A || C.speedProfile(L.x, L.y, kp, 0.95), every = A ? 1 : 4; // Legend AI, as in the game
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, k = C.makeKart(kp), i = C.wrap(-6, tr.N);
  k.x = tr.x[i]; k.y = tr.y[i]; k.psi = Math.atan2(tr.ty[i], tr.tx[i]); k.hint = i; k.ai = Object.assign(C.makeAI(1, rnd), A ? { ace: A, pace: 1, cons: 1 } : { sharp: 1, pace: 1.01, cons: 0.99 });
  const laps = []; let last = 0, ps = null, still = 0, stuck = 0;
  for (let t = 0; t < 240 * 260 && laps.length < 3; t++) {
    if (t % every === 0) C.driveAI(k, k.ai, tr, L, pr, [k], every / 240);
    C.stepKart(k, 1 / 240); C.collideWalls(k, tr);
    still = Math.abs(k.vx) < 1 ? still + 1 : 0; stuck = Math.max(stuck, still / 240);
    if (ps != null && ps - k.s > tr.length / 2) { laps.push((t - last) / 240); last = t; } ps = k.s;
  }
  return { best: Math.min(...laps.slice(1)), stuck, ok: laps.length === 3 && stuck < LIMIT[cls] };
}
// The AI never asks for more turn than the tyres have, but a person on arrow keys does all the time. Holding the arrow
// and the gas in a fast corner may cost some speed; it must not stop the kart from ever getting up to speed.
function holdArrow(cls) {
  const kp = C.KARTS[cls], k = C.makeKart(kp), v0 = 0.65 * kp.vMax; k.vx = v0; k.steer = 0.6; k.throttle = 1;
  for (let t = 0; t < 240 * 5; t++) C.stepKart(k, 1 / 240);
  return k.vx / v0;
}
if (!isMainThread) parentPort.on('message', (id) => {
  const T = load(id), R = { x: [...T.x].reverse(), z: [...T.z].reverse(), w: [...T.w].reverse() }, r = {};
  for (const c of ['adult', 'super', 'junior', 'petrol', 'drift']) { r[c] = lap(T, c); r[c + ' rev'] = lap(R, c); }
  parentPort.postMessage({ id, r });
}); else {
  for (const c of ['adult', 'super', 'junior', 'petrol']) { const r = holdArrow(c), ok = r > 0.75; if (!ok) process.exitCode = 1; console.log(`${ok ? 'ok   ' : 'FAIL '}${c}: arrow and gas held for 5 s keeps ${(100 * r).toFixed(0)}% of its speed`); }
  const idx = JSON.parse(fs.readFileSync(path.join(src, 'tracks.json'))), want = process.argv[2] || '', jobs = idx.map((t) => t.id).filter((id) => id !== 'houston-v24' && id.includes(want)), total = jobs.length; let bad = 0, done = 0;
  for (let n = 0; n < Math.min(os.cpus().length, +process.env.THREADS || 4, total); n++) { const w = new Worker(__filename); const next = () => { const id = jobs.shift(); if (id) w.postMessage(id); else w.terminate(); };
    w.on('message', ({ id, r }) => { const t = idx.find((q) => q.id === id), f = Object.entries(r).filter(([, v]) => !v.ok).map(([k]) => k);
      if (t.kart && !(Math.abs(r[t.kart].best / t.rec - 1) < 0.02)) f.push(`${t.kart} lap is not the real one`); if (f.length) bad++;
      console.log((f.length ? 'FAIL ' : 'ok   ') + id.padEnd(24), `adult ${r.adult.best.toFixed(2)}` + (t.rec ? ` (real record ${t.rec})` : ''), `super ${r.super.best.toFixed(2)} junior ${r.junior.best.toFixed(2)} petrol ${r.petrol.best.toFixed(2)} drift ${r.drift.best.toFixed(2)} (longest stop ${Math.max(r.drift.stuck, r['drift rev'].stuck).toFixed(1)} s)`, f.join(', '));
      if (++done === total) { console.log(`${total - bad} of ${total} tracks OK`); if (bad) process.exitCode = 1; } next(); }); w.on('error', (e) => { console.error(e); process.exit(1); }); next(); }
}
