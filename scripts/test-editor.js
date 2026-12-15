// Checks the track editor's maths without a browser: curve, validation, share codes, and that the AI can lap what it builds.
const fs = require('fs'), path = require('path'), assert = require('assert'), S = (p) => path.join(__dirname, '..', 'src', p);
globalThis.window = globalThis;
for (const f of ['core.js', 'tracklib.js']) (0, eval)(fs.readFileSync(S(f), 'utf8'));
const L = TrackLib, C = KartCore, item = [['tree', 60, 60, 1], ['tyres', -60, 50, 0]];
const oval = { name: 'Oval', theme: 'outdoor', start: 0, dir: 1, pts: [[0, -22, 8, 0], [30, -22, 8, 0], [46, 0, 8, 0], [30, 22, 8, 0], [0, 22, 7, 0], [-30, 22, 8, 0], [-46, 0, 8, 0], [-30, -22, 8, 0]], items: item };
// figure of eight with a bridge
const eight = { name: 'Eight', theme: 'hall', start: 1, dir: 1, pts: [[-70, -32, 8, 0], [-40, -32, 8, 0], [-18, -18, 8, 0], [0, 0, 8, 0], [18, 18, 8, 0], [40, 32, 8, 0], [70, 22, 8, 1], [80, 0, 8, 2.4], [70, -22, 8, 3.6], [40, -32, 8, 4.2], [18, -18, 8, 4.2], [0, 0, 8, 4.2], [-18, 18, 8, 4.2], [-40, 32, 8, 3.2], [-72, 30, 8, 1.6], [-92, 0, 8, 0], [-88, -24, 8, 0]], items: [] };
const ok = (n, f) => { f(); console.log('ok  ' + n); };
for (const T of [oval, eight]) {
  ok(T.name + ': valid', () => assert.deepStrictEqual(L.check(T), []));
  ok(T.name + ': share code round trip', () => { const c = L.encode(T), D = L.decode('see https://x.y/#t=' + c + ' !'); assert.deepStrictEqual(D, L.clean(T)); assert.strictEqual(L.encode(D), c); assert.strictEqual(L.idOf(D), L.idOf(T)); console.log('      ' + c.length + ' characters, id ' + L.idOf(T)); });
  for (const rev of [0, 1]) ok(T.name + (rev ? ' reversed' : '') + ': AI laps it', () => {
    let R = L.build(T); if (rev) R = L.reverse(R); const tr = C.ribbonTrack(R), line = C.racingLineFast(tr, C.KARTS.adult, { iters: 9000, margin: 1.1 }), prof = C.speedProfile(line.x, line.y, C.KARTS.adult), k = C.makeKart(C.KARTS.adult), dt = 1 / 240, ai = C.makeAI(0.9);
    Object.assign(k, { x: tr.x[0], y: tr.y[0], psi: Math.atan2(tr.ty[0], tr.tx[0]), hint: 0 }); let t = 0, prev = 0, laps = [], t0 = null, stuck = 0, maxZ = 0;
    while (t < 200 && laps.length < 3) { C.driveAI(k, ai, tr, line, prof, [k], dt); C.stepKart(k, dt); C.collideWalls(k, tr); C.settle(k, tr); t += dt; maxZ = Math.max(maxZ, k.z || 0); stuck = Math.abs(k.vx) < 0.6 && t > 3 ? stuck + dt : 0; assert(stuck < 2, 'stuck'); if (prev > tr.length - 30 && k.s < 30) { if (t0 != null) laps.push(t - t0); t0 = t; } prev = k.s; }
    assert(laps.length === 3, 'laps ' + laps.length); console.log('      ' + tr.length.toFixed(0) + ' m, laps ' + laps.map((v) => v.toFixed(2)).join(' ') + ', top height ' + maxZ.toFixed(1) + ' m'); });
  ok(T.name + ': floor, walls, pillars', () => { const tr = C.ribbonTrack(L.build(T)); const W = L.walls(tr); assert(W.length === 2 || T === eight, 'walls ' + W.length); for (const w of W) for (const q of w.q) assert(q.every(Number.isFinite)); const f = L.floor(tr, (i) => !tr.h || tr.h[i] < 0.05); assert(f.FLOOR.w * f.FLOOR.h < 1.4e6); console.log('      walls ' + W.map((w) => w.q.length) + ', pillars ' + L.pillars(tr).length); });
}
ok('problems are found', () => {
  const m = (T) => L.check(T).map((e) => e.msg).join('; '), J = (f) => { const T = JSON.parse(JSON.stringify(oval)); f(T); return T; };
  assert(/runs into itself/.test(m(Object.assign({}, eight, { pts: eight.pts.map((p) => [p[0], p[1], p[2], 0]) }))));
  assert(/Too short/.test(m(J((T) => T.pts.forEach((p) => { p[0] *= 0.4; p[1] *= 0.4; })))));
  assert(/steep/.test(m(J((T) => { T.pts[4][3] = 8; }))));
  assert(/Scenery/.test(m(J((T) => { T.items.push(['tree', 0, 22, 0]); }))));
  assert(/at least/.test(m(J((T) => { T.pts.length = 3; }))));
});
ok('bad codes are refused', () => {
  const good = L.encode(oval); let n = 0;
  for (const c of ['', null, 'hello', 'FSK1.', 'FSK1.AAAA', good.slice(0, -5), good.replace(/.$/, (v) => (v === 'A' ? 'Q' : 'A')), 'FSK1.' + 'A'.repeat(9000), {}, '<img src=x onerror=alert(1)>']) assert.throws(() => L.decode(c));
  for (let i = 0; i < 3000; i++) { const a = good.split(''); for (let k = 0; k < 3; k++) a[5 + Math.floor(Math.random() * (a.length - 5))] = 'ABCxyz059-_'[Math.floor(Math.random() * 11)]; try { const T = L.decode(a.join('')); assert.deepStrictEqual(L.clean(T), T); } catch (e) { assert(/code/.test(e.message), e.message); n++; } }
  console.log('      ' + n + '/3000 scrambled codes refused');
  assert.strictEqual(L.cleanName(' <b>Hi</b>\u202e\u0000  there '), 'bHi/b there');
  for (const bad of [{ pts: [[NaN, 0, 8, 0], [1, 1, 8, 0]] }, { pts: 'x' }, { pts: Array(500).fill([0, 0, 8, 0]) }, null]) assert.throws(() => L.clean(bad));
});
console.log('editor: all good');
