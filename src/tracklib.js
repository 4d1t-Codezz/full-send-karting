// Full Send Karting track library: everything about "ribbon" tracks (a centreline with a width and a height) that is plain
// maths. Turns them into the floor, walls and raised road the game draws, and holds the track editor's curve, its checks
// and the share codes. No DOM and no three.js in here, so scripts/test-editor.js can run it in Node.
(function (root) {
  'use strict';
  const C = root.KartCore, wrap = C.wrap, clamp = C.clamp;
  const WALL = 0.34; // barrier thickness

  // ---- Loading
  const fromCity = (t) => { const m = (a) => a.map((v) => v / 100); return C.ribbon({ x: m(t.x), z: m(t.z), w: m(t.w) }); };
  // the same track driven the other way: sample 0 stays on the start line
  function reverse(R) { const N = R.x.length, m = (a) => (a ? a.map((_, i) => a[(N - i) % N]) : a); return Object.assign({}, R, { x: m(R.x), z: m(R.z), w: m(R.w), h: m(R.h), wl: m(R.wl), wr: m(R.wr) }); }

  // ---- Floor: a grid with the distance to the wall, the road and the enclosed infield (used for drawing, never for driving).
  // use(i) picks which stretches of track to include, so raised road can be drawn apart from the ground below it.
  function floor(tr, use) {
    const f = tr.field, N = tr.N, M = 8; let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (let i = 0; i < N; i++) { a = Math.min(a, tr.x[i] - f.W[i]); b = Math.max(b, tr.x[i] + f.W[i]); c = Math.min(c, -tr.y[i] - f.W[i]); d = Math.max(d, -tr.y[i] + f.W[i]); }
    const x0 = a - M, z0 = c - M, PW = b - a + 2 * M, PH = d - c + 2 * M, res = Math.max(0.1, Math.sqrt((PW * PH) / 1.2e6), Math.max(PW, PH) / 2040), w = Math.ceil(PW / res), h = Math.ceil(PH / res), n = w * h;
    const V = new Float32Array(n).fill(-1.28), all = new Uint8Array(n);
    for (let i = 0; i < N; i++) {
      const q = (i + 1) % N, on = !use || use(i), ax = tr.x[i], az = -tr.y[i], dx = tr.x[q] - ax, dz = -tr.y[q] - az, l2 = dx * dx + dz * dz + 1e-12, R = Math.max(f.W[i], f.W[q]) + 1.28;
      const i0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - R - x0) / res)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, ax + dx) + R - x0) / res));
      const j0 = Math.max(0, Math.floor((Math.min(az, az + dz) - R - z0) / res)), j1 = Math.min(h - 1, Math.ceil((Math.max(az, az + dz) + R - z0) / res));
      for (let j = j0; j <= j1; j++) for (let g = i0; g <= i1; g++) {
        const px = x0 + (g + 0.5) * res - ax, pz = z0 + (j + 0.5) * res - az; let t = (px * dx + pz * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ux = px - dx * t, uz = pz - dz * t, v = f.W[i] + (f.W[q] - f.W[i]) * t - Math.sqrt(ux * ux + uz * uz), o = j * w + g;
        if (v > 0) all[o] = 1; if (on && v > V[o]) V[o] = v;
      }
    }
    const D = new Uint8Array(n), road = new Uint8Array(n), blue = new Uint8Array(n), zero = new Uint8Array(n);
    for (let o = 0; o < n; o++) { D[o] = clamp(Math.round(V[o] * 100 + 128), 0, 255); road[o] = V[o] > 0 ? 1 : 0; }
    // whatever the outside can't reach without crossing the track is infield
    const out = new Uint8Array(n), st = []; const see = (o) => { if (!out[o] && !all[o]) { out[o] = 1; st.push(o); } };
    for (let g = 0; g < w; g++) { see(g); see(n - 1 - g); } for (let j = 0; j < h; j++) { see(j * w); see(j * w + w - 1); }
    while (st.length) { const o = st.pop(), x = o % w; if (x > 0) see(o - 1); if (x < w - 1) see(o + 1); if (o >= w) see(o - w); if (o < n - w) see(o + w); }
    for (let o = 0; o < n; o++) blue[o] = !all[o] && !out[o] ? 1 : 0;
    return { FLOOR: { x0, z0, res, w, h, pitl: [], walls: [] }, FIELD: { d: D, dT: D, blue, road, run: zero, pit: zero } };
  }

  // ---- Walls: both edges of the road as polylines of [x, y, height, outward x, outward y, thickness]. On the inside of a
  // hairpin the edge folds over itself; those bits are cut out, and every point is settled onto the line the karts hit.
  function walls(tr) {
    const f = tr.field, N = tr.N, sd = (x, y, i) => C.sdf(f, x, y, i), out = [];
    for (const side of [1, -1]) {
      const raw = []; for (let i = 0; i < N; i++) for (const t of [0, 0.5]) { const q = (i + 1) % N, m = (a) => a[i] + (a[q] - a[i]) * t, w = m(f.W); raw.push([m(tr.x) + m(tr.nx) * side * w, m(tr.y) + m(tr.ny) * side * w, i, tr.h ? m(tr.h) : 0]); }
      const keep = raw.filter((p) => sd(p[0], p[1], p[2]) < 0.04); if (keep.length < 8) continue; keep.push(keep[0]);
      const Q = [];
      for (let e = 0; e < keep.length - 1; e++) { const a = keep[e], b = keep[e + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4)); let di = b[2] - a[2]; if (di < -N / 2) di += N; if (di > N / 2) di -= N;
        for (let j = 0; j < n; j++) { const t = j / n; Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[3] + (b[3] - a[3]) * t, 0, 0, WALL, wrap(Math.round(a[2] + di * t), N)]); } }
      for (const q of Q) { const i = q[6], G = () => { const gx = (sd(q[0] + 0.05, q[1], i) - sd(q[0] - 0.05, q[1], i)) / 0.1, gy = (sd(q[0], q[1] + 0.05, i) - sd(q[0], q[1] - 0.05, i)) / 0.1; return [gx, gy, gx * gx + gy * gy]; };
        for (let it = 0; it < 3; it++) { const d = sd(q[0], q[1], i), [gx, gy, g2] = G(); if (g2 < 0.05 || Math.abs(d) > 0.6) break; q[0] -= (gx * d) / g2; q[1] -= (gy * d) / g2; }
        const [gx, gy, g2] = G(), gl = Math.sqrt(g2) || 1; q[3] = -gx / gl; q[4] = -gy / gl;
        // where the next bit of track is right behind this wall, share the space instead of sticking out into it
        let gap = 9; for (let j = 0; j < N; j++) { const e = Math.abs(i - j); if (Math.min(e, N - e) <= f.K + 1 || (tr.h && Math.abs(tr.h[j] - q[2]) > 1.2)) continue; const s = Math.hypot(q[0] - tr.x[j], q[1] - tr.y[j]) - f.W[j]; if (s < gap) gap = s; }
        q[5] = clamp(gap / 2 - 0.01, 0.06, WALL); }
      Q.push(Q[0].slice()); out.push({ q: Q });
    }
    return out;
  }

  // ---- Raised road: how far across the road surface can reach on each side without folding over on tight corners
  function reach(tr, i, side, extra) { const k = tr.k[i] * side, w = tr.field.W[i] + extra; return k > 0.02 ? Math.min(w, 0.96 / k) : w; }
  const DECK = { thick: 0.4, solid: 1.3 }; // below 1.3 m the road sits on a solid ramp, above that it's a deck on pillars
  // Pillars under the deck, kept clear of any road below: [x, y, height]
  function pillars(tr) {
    const f = tr.field, N = tr.N, out = []; if (!tr.h) return out; let next = 0;
    for (let i = 0; i < N; i++) { if (tr.h[i] < DECK.solid + 0.2) { next = tr.s[i] + 2; continue; } if (tr.s[i] < next) continue; let put = false;
      for (const s of [1, -1]) { const r = reach(tr, i, s, 0) - 0.7, x = tr.x[i] + tr.nx[i] * s * r, y = tr.y[i] + tr.ny[i] * s * r; let ok = true;
        for (let j = 0; j < N && ok; j++) if (tr.h[j] < tr.h[i] - 1 && Math.hypot(x - tr.x[j], y - tr.y[j]) < f.W[j] + 0.9) ok = false;
        if (ok) { out.push([x, y, tr.h[i] - DECK.thick]); put = true; } }
      if (put) next = tr.s[i] + 8; }
    return out;
  }

  // ================= Track editor =================
  // A track: { name, theme: 'hall' | 'outdoor', start, dir, pts: [[x, z, width, height], ...], items: [[kind, x, z, angle], ...] }
  // pts are control points of a closed curve (metres, width = full width). start = control point the start line sits on.
  const LIM = { pts: 90, minPts: 4, wMin: 4.5, wMax: 12, hMax: 12, span: 250, lenMin: 120, lenMax: 1500, items: 150, name: 28, grade: 0.16, over: 2.6, code: 6000 };
  const THEMES = ['hall', 'outdoor'], ITEMS = ['tree', 'tyres', 'cone', 'banner', 'stand', 'light'];
  const ITEM_R = { tree: 1.2, tyres: 0.9, cone: 0.3, banner: 1.5, stand: 5, light: 0.5 }; // clear space each needs off the track

  // Centripetal Catmull-Rom through the control points: no loops or overshoot however unevenly the points are spaced.
  function curve(T, closed = true, step = 0.5) {
    const P = T.pts, n = P.length, X = { x: [], z: [], w: [], h: [], seg: [] }; if (n < 2) return X;
    const at = (i) => (closed ? P[wrap(i, n)] : i < 0 ? P[0].map((v, k) => (k < 2 ? 2 * v - P[1][k] : v)) : i >= n ? P[n - 1].map((v, k) => (k < 2 ? 2 * v - P[n - 2][k] : v)) : P[i]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p = [at(i - 1), at(i), at(i + 1), at(i + 2)], kn = [0]; for (let j = 0; j < 3; j++) kn.push(kn[j] + Math.max(1e-3, Math.sqrt(Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]))));
      const L = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), m = Math.max(1, Math.ceil(L / step));
      for (let j = 0; j < m; j++) { const t = kn[1] + ((kn[2] - kn[1]) * j) / m, o = [];
        for (let c = 0; c < 2; c++) { const A = (a, b) => ((kn[b] - t) * p[a][c] + (t - kn[a]) * p[b][c]) / (kn[b] - kn[a]), a1 = A(0, 1), a2 = A(1, 2), a3 = A(2, 3), b1 = ((kn[2] - t) * a1 + (t - kn[0]) * a2) / (kn[2] - kn[0]), b2 = ((kn[3] - t) * a2 + (t - kn[1]) * a3) / (kn[3] - kn[1]); o.push(((kn[2] - t) * b1 + (t - kn[1]) * b2) / (kn[2] - kn[1])); }
        const u = j / m, e = u * u * (3 - 2 * u); X.x.push(o[0]); X.z.push(o[1]); X.w.push(p[1][2] + (p[2][2] - p[1][2]) * e); X.h.push(p[1][3] + (p[2][3] - p[1][3]) * e); X.seg.push(i); }
    }
    if (!closed) { const e = P[n - 1]; X.x.push(e[0]); X.z.push(e[1]); X.w.push(e[2]); X.h.push(e[3]); X.seg.push(n - 1); }
    return X;
  }
  // The finished track: evenly spaced ribbon, centred, in driving direction, with sample 0 on the start line.
  function build(T) {
    const c = curve(T), n = c.x.length, j0 = Math.max(0, c.seg.indexOf(T.start)), r = (a) => a.map((_, i) => a[(i + j0) % n]);
    let x = r(c.x), z = r(c.z), w = r(c.w).map((v) => v / 2), h = r(c.h); const lo = Math.min(...h); h = h.map((v) => v - lo);
    // ease the climbs: a kart can't bend over a kink at the foot of a ramp
    for (let k = 0; k < 8; k++) h = h.map((v, i) => (h[(i + n - 2) % n] + h[(i + n - 1) % n] + v * 2 + h[(i + 1) % n] + h[(i + 2) % n]) / 6);
    const mx = (Math.min(...x) + Math.max(...x)) / 2, mz = (Math.min(...z) + Math.max(...z)) / 2; x = x.map((v) => v - mx); z = z.map((v) => v - mz);
    const flat = Math.max(...h) < 0.05; let R = C.ribbon({ x, z, w, h: flat ? null : h }); if (T.dir < 0) R = reverse(R);
    R.off = [mx, mz]; return R;
  }
  // What's wrong with a track: [{ msg, at: [x, z] }]. Empty means it can be driven.
  function check(T) {
    const E = [], n = T.pts.length; if (n < LIM.minPts) return [{ msg: `Add at least ${LIM.minPts} points`, at: null }];
    for (let i = 0; i < n; i++) { const a = T.pts[i], b = T.pts[(i + 1) % n]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 2) E.push({ msg: 'Two points are almost on top of each other', at: [a[0], a[1]] }); }
    if (E.length) return E;
    const R = build(T), N = R.x.length, L = R.length, off = R.off, P = (i) => [R.x[i] + off[0], R.z[i] + off[1]], H = (i) => (R.h ? R.h[i] : 0), ds = L / N;
    const sx = Math.max(...R.x) - Math.min(...R.x), sz = Math.max(...R.z) - Math.min(...R.z);
    if (L < LIM.lenMin) E.push({ msg: `Too short: ${Math.round(L)} m, needs ${LIM.lenMin} m`, at: null });
    if (L > LIM.lenMax) E.push({ msg: `Too long: ${Math.round(L)} m, the limit is ${LIM.lenMax} m`, at: null });
    if (Math.max(sx, sz) > LIM.span) E.push({ msg: `Too spread out: it has to fit in ${LIM.span} x ${LIM.span} m`, at: null });
    if (E.length) return E;
    const tr = C.buildTrack(R), say = (msg, i) => { if (E.length < 12 && !E.some((e) => e.msg === msg && Math.hypot(e.at[0] - P(i)[0], e.at[1] - P(i)[1]) < 15)) E.push({ msg, at: P(i) }); };
    // corners tighter than a kart can steer round
    for (let i = 0; i < N; i++) { let turn = 0; const m = Math.max(2, Math.round(3 / ds)); for (let j = -m; j < m; j++) { const a = wrap(i + j, N), b = wrap(i + j + 1, N); let d = Math.atan2(tr.ty[b], tr.tx[b]) - Math.atan2(tr.ty[a], tr.tx[a]); d = Math.atan2(Math.sin(d), Math.cos(d)); turn += d; } if (Math.abs(turn) / (2 * m * ds) > 1 / 2.6) say('This corner is too tight', i); }
    if (R.h) for (let i = 0; i < N; i++) { const g = Math.abs(H(wrap(i + 2, N)) - H(wrap(i - 2, N))) / (4 * ds); if (g > LIM.grade) say('Too steep', i); }
    // two bits of road in the same place need enough height between them
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const q = Math.min(j - i, N - (j - i)) * ds, need = R.w[i] + R.w[j] + 0.1; if (q < need * 1.35) continue; const d = Math.hypot(R.x[i] - R.x[j], R.z[i] - R.z[j]); if (d >= need) continue; const dh = Math.abs(H(i) - H(j)); if (dh < LIM.over) say(dh < 0.3 ? 'The track runs into itself here' : `Not enough room under this bridge (needs ${LIM.over} m)`, i); }
    // the grid needs a fairly straight, level run up to the line
    let bend = 0, rise = 0; for (let s = 0; s < 26 / ds; s++) { const i = wrap(-Math.round(s), N), b = wrap(i - 1, N); let d = Math.atan2(tr.ty[i], tr.tx[i]) - Math.atan2(tr.ty[b], tr.tx[b]); d = Math.atan2(Math.sin(d), Math.cos(d)); bend += d; rise = Math.max(rise, Math.abs(H(i) - H(0))); }
    if (Math.abs(bend) > 0.9) say('The 26 m before the start line should be straight, for the grid', 0); if (rise > 0.3) say('The 26 m before the start line should be level, for the grid', 0);
    for (const it of T.items) { const r = ITEM_R[it[0]]; for (let i = 0; i < N; i++) if (H(i) < 4 && Math.hypot(it[1] - P(i)[0], it[2] - P(i)[1]) < R.w[i] + 0.4 + r) { if (E.length < 12) E.push({ msg: 'Scenery is on the track', at: [it[1], it[2]] }); break; } }
    return E;
  }

  // ---- Share codes. Anything that comes out of a code (or out of storage) goes through clean(), which rebuilds the track
  // from numbers it has checked itself, so a bad code can't do worse than be refused.
  const num = (v, a, b) => { v = +v; if (!Number.isFinite(v)) throw new Error('bad number'); return clamp(v, a, b); };
  const cleanName = (s) => String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, LIM.name).replace(/[\ud800-\udbff]$/, '');
  function clean(T) {
    if (!T || !Array.isArray(T.pts)) throw new Error('not a track');
    if (T.pts.length < 2 || T.pts.length > LIM.pts) throw new Error('wrong number of points');
    const pts = T.pts.map((p) => [num(p[0], -600, 600), num(p[1], -600, 600), num(p[2], LIM.wMin, LIM.wMax), num(p[3] || 0, 0, LIM.hMax)].map((v) => Math.round(v * 20) / 20));
    const items = (Array.isArray(T.items) ? T.items : []).slice(0, LIM.items).filter((i) => Array.isArray(i) && ITEMS.includes(i[0])).map((i) => [i[0], Math.round(num(i[1], -700, 700) * 20) / 20, Math.round(num(i[2], -700, 700) * 20) / 20, (Math.round((num(i[3] || 0, -1e6, 1e6) / (2 * Math.PI)) * 64) & 63) * (Math.PI / 32)]);
    return { name: cleanName(T.name) || 'My track', theme: THEMES.includes(T.theme) ? T.theme : 'hall', start: Math.round(num(T.start || 0, 0, pts.length - 1)), dir: T.dir < 0 ? -1 : 1, pts, items };
  }
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const to64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 3) { const v = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); s += B64[v >> 18] + B64[(v >> 12) & 63] + (i + 1 < b.length ? B64[(v >> 6) & 63] : '') + (i + 2 < b.length ? B64[v & 63] : ''); } return s; };
  const from64 = (s) => { const o = []; let v = 0, n = 0; for (const c of s) { const q = B64.indexOf(c); if (q < 0) throw new Error('bad character'); v = ((v << 6) | q) & 0xffffff; n += 6; if (n >= 8) { n -= 8; o.push((v >> n) & 255); } } return o; };
  const sum = (b) => { let h = 0x811c9dc5; for (const v of b) h = Math.imul(h ^ v, 0x01000193) >>> 0; return h; };
  function bytes(T, withName) {
    const b = [], u8 = (v) => b.push(v & 255), s16 = (v) => { v = Math.round(v * 20); u8(v >> 8); u8(v); };
    u8(1); u8(THEMES.indexOf(T.theme) | (T.dir < 0 ? 128 : 0)); if (withName) { const n = [...new TextEncoder().encode(T.name)]; u8(n.length); b.push(...n); }
    u8(T.pts.length); u8(T.start); for (const p of T.pts) { s16(p[0]); s16(p[1]); u8(Math.round(p[2] * 20)); u8(Math.round(p[3] * 20)); }
    if (withName) { u8(T.items.length); for (const i of T.items) { u8(ITEMS.indexOf(i[0])); s16(i[1]); s16(i[2]); u8(Math.round((i[3] / (2 * Math.PI)) * 64) & 63); } }
    return b;
  }
  function encode(T) { T = clean(T); const b = bytes(T, true), s = sum(b); return 'FSK1.' + to64([(s >> 8) & 255, s & 255, ...b]); }
  function decode(code) {
    let s = String(code == null ? '' : code).slice(0, LIM.code * 2); const m = /FSK1\.([A-Za-z0-9_-]+)/.exec(s); if (!m) throw new Error("That isn't a track code");
    if (m[1].length > LIM.code) throw new Error('That code is too long'); let b; try { b = from64(m[1]); } catch (e) { throw new Error('That code is damaged'); }
    const h = sum(b.slice(2)); if (b.length < 12 || b[0] !== ((h >> 8) & 255) || b[1] !== (h & 255)) throw new Error('That code is incomplete or damaged');
    let o = 2; const u8 = () => { if (o >= b.length) throw new Error('That code is incomplete'); return b[o++]; }, s16 = () => { const v = (u8() << 8) | u8(); return (v & 0x8000 ? v - 65536 : v) / 20; };
    if (u8() !== 1) throw new Error('That code needs a newer version of the game');
    const fl = u8(), T = { theme: THEMES[fl & 127], dir: fl & 128 ? -1 : 1 }, nl = u8(), nb = []; for (let i = 0; i < nl; i++) nb.push(u8()); T.name = new TextDecoder().decode(new Uint8Array(nb));
    const n = u8(); T.start = u8(); T.pts = []; for (let i = 0; i < n; i++) T.pts.push([s16(), s16(), u8() / 20, u8() / 20]);
    const k = u8(); T.items = []; for (let i = 0; i < k; i++) T.items.push([ITEMS[u8()], s16(), s16(), (u8() / 64) * 2 * Math.PI]);
    try { return clean(T); } catch (e) { throw new Error("That code doesn't contain a usable track"); }
  }
  // Lap times belong to the shape of the track: change the road and it counts as a new track, rename it and it doesn't.
  const idOf = (T) => 'my-' + sum(bytes(clean(T), false)).toString(36) + '-v1';

  root.TrackLib = { fromCity, reverse, floor, walls, reach, pillars, DECK, WALL, LIM, THEMES, ITEMS, ITEM_R, curve, build, check, clean, cleanName, encode, decode, idOf };
})(typeof window !== 'undefined' ? window : globalThis);
