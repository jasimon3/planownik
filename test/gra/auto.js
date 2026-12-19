// Automatyczne trasy dla gry Wyścig RC (moduł wczytywany przez gra/index.html)
export default function setupAuto(ctx) {
const {D, SILLS, RECTS, SEGS, inPoly, newCar, stepCar, crossed, gateGeo, GATE_HW, LS, CAR} = ctx;
// ======================================================================
// Automatyczne trasy – działają w każdym projekcie
// 1) mapa przejezdności (siatka 2,5 cm): podłoga pokoi + progi drzwi, minus meble i skrzydła drzwi; odległość do przeszkody w każdej kratce
// 2) graf pokoi przez drzwi → kolejność odwiedzin (pętla, jeśli w mieszkaniu jest obieg; inaczej trasa z nawrotami)
// 3) A* między punktami (woli środek przejść), uproszczenie i wygładzenie zakrętów, pętelki na nawrotach, pasy tam/z powrotem
// 4) bramki co ok. 1 m + w drzwiach, meta na starcie, próbny przejazd autopilotem; trasa, która się nie da przejechać, odpada
// ======================================================================
const AT = {CELL: .025, CLR: .065, GOOD: .14, NARROW: .11};
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
let GRID = null;
function buildGrid() {
  const rooms = D.rooms.map((r, i) => ({r, i})).filter(o => !o.r.out);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const {r} of rooms) for (const [x, y] of r.floor) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 -= .3; y0 -= .3; x1 += .3; y1 += .3;
  const C = AT.CELL, W = Math.ceil((x1 - x0) / C), H = Math.ceil((y1 - y0) / C), N = W * H;
  const free = new Uint8Array(N), room = new Int16Array(N).fill(-1), sill = new Int16Array(N).fill(-1);
  const cx = i => x0 + (i + .5) * C, cy = j => y0 + (j + .5) * C;
  for (const {r, i: ri} of rooms) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of r.floor) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    for (let j = Math.max(0, Math.floor((b - y0) / C)); j <= Math.min(H - 1, Math.ceil((d - y0) / C)); j++)
      for (let i = Math.max(0, Math.floor((a - x0) / C)); i <= Math.min(W - 1, Math.ceil((c - x0) / C)); i++)
        if (inPoly([cx(i), cy(j)], r.floor)) { free[j * W + i] = 1; room[j * W + i] = ri; }
  }
  const rectCells = (x, y, c, s, hw, hd, fn) => { const R = Math.hypot(hw, hd);
    for (let j = Math.max(0, Math.floor((y - R - y0) / C)); j <= Math.min(H - 1, Math.ceil((y + R - y0) / C)); j++)
      for (let i = Math.max(0, Math.floor((x - R - x0) / C)); i <= Math.min(W - 1, Math.ceil((x + R - x0) / C)); i++) {
        const dx = cx(i) - x, dy = cy(j) - y, u = dx * c + dy * s, v = -dx * s + dy * c; if (Math.abs(u) <= hw && Math.abs(v) <= hd) fn(j * W + i); } };
  SILLS.forEach((q, k) => { const kk = k; rectCells(q.x, q.y, Math.cos(q.a), Math.sin(q.a), q.w / 2, q.d / 2 + .02, n => { free[n] = 1; sill[n] = kk; }); });
  for (const r of RECTS) rectCells(r.x, r.y, r.c, r.s, r.hw, r.hd, n => { free[n] = 0; });
  // odległość do najbliższej przeszkody (fazowanie 3-4)
  const dist = new Float32Array(N); for (let n = 0; n < N; n++) dist[n] = free[n] ? 1e6 : 0;
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const n = j * W + i; if (!dist[n]) continue;
    dist[n] = Math.min(dist[n], dist[n - 1] + 1, dist[n - W] + 1, dist[n - W - 1] + 1.414, dist[n - W + 1] + 1.414); }
  for (let j = H - 2; j > 0; j--) for (let i = W - 2; i > 0; i--) { const n = j * W + i; if (!dist[n]) continue;
    dist[n] = Math.min(dist[n], dist[n + 1] + 1, dist[n + W] + 1, dist[n + W + 1] + 1.414, dist[n + W - 1] + 1.414); }
  for (let n = 0; n < N; n++) dist[n] = Math.min(dist[n], 1e5) * C;
  GRID = {x0, y0, W, H, C, free, room, sill, dist, cx, cy};
  return GRID;
}
const gIdx = (x, y) => { const G = GRID, i = Math.floor((x - G.x0) / G.C), j = Math.floor((y - G.y0) / G.C); return i < 0 || j < 0 || i >= G.W || j >= G.H ? -1 : j * G.W + i; };
const gDist = (x, y) => { const n = gIdx(x, y); return n < 0 ? 0 : GRID.dist[n]; };

// graf pokoi: drzwi (progi) łączące dwa pokoje wewnątrz mieszkania
function roomGraph() {
  const G = GRID, adj = new Map(), doors = [];
  SILLS.forEach((q, k) => { const nx = -Math.sin(q.a), ny = Math.cos(q.a), off = q.d / 2 + .12;
    const ra = G.room[gIdx(q.x + nx * off, q.y + ny * off)] ?? -1, rb = G.room[gIdx(q.x - nx * off, q.y - ny * off)] ?? -1;
    if (ra < 0 || rb < 0 || ra === rb || gDist(q.x, q.y) < AT.CLR) return;
    doors.push({k, a: ra, b: rb, x: q.x, y: q.y});
    for (const [u, v] of [[ra, rb], [rb, ra]]) { if (!adj.has(u)) adj.set(u, []); adj.get(u).push({to: v, door: doors.length - 1}); } });
  return {adj, doors};
}
// punkty w pokoju z dużym zapasem miejsca (do nawrotów i środka pętli)
function roomSpots(ri) {
  const G = GRID, out = []; let best = 0;
  for (let n = 0; n < G.W * G.H; n++) if (G.room[n] === ri) best = Math.max(best, G.dist[n]);
  const th = Math.max(AT.GOOD + .02, best * .55);
  for (let n = 0; n < G.W * G.H; n += 2) if (G.room[n] === ri && G.dist[n] >= th) out.push([G.cx(n % G.W), G.cy((n / G.W) | 0), G.dist[n]]);
  return {best, spots: out};
}
function loopSpots(ri, k, R, rev) {
  const S = roomSpots(ri).spots, f = D.rooms[ri].floor; if (S.length < 3) return [];
  const cx = f.reduce((a, p) => a + p[0], 0) / f.length, cy = f.reduce((a, p) => a + p[1], 0) / f.length, a0 = R() * Math.PI * 2, out = [];
  for (let i = 0; i < k; i++) { const lo = a0 + i * 2 * Math.PI / k, hi = lo + 2 * Math.PI / k;
    const inSec = S.filter(q => { let a = Math.atan2(q[1] - cy, q[0] - cx); while (a < lo) a += 2 * Math.PI; return a < hi; });
    if (!inSec.length) continue; inSec.sort((p, q) => (Math.hypot(q[0] - cx, q[1] - cy) + q[2]) - (Math.hypot(p[0] - cx, p[1] - cy) + p[2]));
    out.push(inSec[Math.floor(R() * Math.min(5, inSec.length))]); }
  return rev ? out.reverse() : out;
}
function roomArea(ri) { const p = D.rooms[ri].floor; let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); }

// A* po kratkach z zapasem ≥ CLR; koszt rośnie przy ścianach, więc trasa trzyma się środka przejść
function astar(ax, ay, bx, by) {
  const G = GRID, W = G.W, N = W * G.H, s = gIdx(ax, ay), t = gIdx(bx, by);
  if (s < 0 || t < 0) return null;
  const ok = n => G.dist[n] >= AT.CLR || n === s || n === t;
  const g = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = [], push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i;
    if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const tx = t % W, ty = (t / W) | 0, hh = n => Math.hypot(n % W - tx, ((n / W) | 0) - ty);
  g[s] = 0; push(s, hh(s));
  const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  while (heap.length) { const [, n] = pop(); if (closed[n]) continue; closed[n] = 1; if (n === t) break;
    const i = n % W, j = (n / W) | 0;
    for (const [di, dj, w] of NB) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= W || jj >= G.H) continue; const m = jj * W + ii; if (closed[m] || !ok(m)) continue;
      const pen = 1 + 3 * Math.max(0, .22 - G.dist[m]) / .22, ng = g[n] + w * pen; if (ng < g[m]) { g[m] = ng; came[m] = n; push(m, ng + hh(m)); } } }
  if (came[t] < 0 && s !== t) return null;
  const path = []; for (let n = t; n >= 0; n = came[n]) { path.push([G.cx(n % W), G.cy((n / W) | 0)]); if (n === s) break; }
  return path.reverse();
}
const segClear = (a, b, clr) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / .02));
  for (let i = 0; i <= n; i++) if (gDist(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) < clr) return false; return true; };
function simplify(pts) {   // Ramer–Douglas–Peucker, ale tylko tam, gdzie skrót nie zbliża się do przeszkód
  if (pts.length < 3) return pts.slice();
  const e = pts[pts.length - 1]; if (Math.hypot(e[0] - pts[0][0], e[1] - pts[0][1]) < .05) {   // trasa zamknięta: dzielimy w najdalszym punkcie
    let m = 1, md = 0; pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]); if (d > md) { md = d; m = i; } });
    if (m > 0 && m < pts.length - 1) return [...simplify(pts.slice(0, m + 1)), ...simplify(pts.slice(m)).slice(1)]; }
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const rec = (a, b) => { let m = -1, md = 0; const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L; if (d > md) { md = d; m = i; } }
    if (m > 0 && (md > .04 || !segClear(pts[a], pts[b], AT.CLR + .01))) { keep[m] = 1; rec(a, m); rec(m, b); } };
  rec(0, pts.length - 1); return pts.filter((_, i) => keep[i]);
}
function densify(pts, step) { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
  for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; }
function smooth(pts, iters) {   // Chaikin; punkt, który wypadłby za blisko przeszkody, zostaje na miejscu
  for (let it = 0; it < iters; it++) { const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], q = [a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], r = [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75];
      if (i > 0) out.push(gDist(q[0], q[1]) >= AT.CLR ? q : a); out.push(gDist(r[0], r[1]) >= AT.CLR ? r : b); }
    out.push(pts[pts.length - 1]); pts = out; }
  return pts;
}
// nawrót: zamiast obrotu w miejscu pętelka (kółko) po prawej albo lewej stronie, jeśli jest miejsce
function uTurnLoops(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i++) { const p = pts[i]; out.push(p); if (i === 0 || i === pts.length - 1) continue;
    const a = pts[i - 1], b = pts[i + 1], ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1], lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
    if ((ux * vx + uy * vy) / lu / lv > -.8) continue;
    const dx = ux / lu, dy = uy / lu;
    for (const r of [.28, .22, .17, .13]) { let done = false;
      for (const side of [1, -1]) { const nx = -dy * side, ny = dx * side, cx = p[0] + nx * r, cy = p[1] + ny * r, ring = [];
        for (let k = 1; k < 24; k++) { const ang = Math.atan2(p[1] - cy, p[0] - cx) + side * k / 24 * Math.PI * 2; ring.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]); }
        if (ring.every(q => gDist(q[0], q[1]) >= AT.CLR + .01)) { out.push(...ring, p); done = true; break; } }
      if (done) break; } }
  return out;
}
// zaokrąglenie zakrętów łukiem o promieniu 24–40 cm (autko nie skręci ciaśniej niż ok. 25 cm), jeśli łuk mieści się z zapasem
function fillet(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], p = pts[i], b = pts[i + 1], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (la < .01 || lb < .01) { out.push(p); continue; }
    const u = [(p[0] - a[0]) / la, (p[1] - a[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb], th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (th < .3 || th > 2.7) { out.push(p); continue; }
    const sg = u[0] * v[1] - u[1] * v[0] > 0 ? 1 : -1; let done = false;
    for (const r of [.4, .34, .29, .25]) { const t = r * Math.tan(th / 2); if (t > .49 * la || t > .49 * lb) continue;
      const p1 = [p[0] - u[0] * t, p[1] - u[1] * t], cx = p1[0] - u[1] * r * sg, cy = p1[1] + u[0] * r * sg, a0 = Math.atan2(p1[1] - cy, p1[0] - cx), n = Math.max(3, Math.ceil(th / .15)), arcP = [];
      for (let k = 0; k <= n; k++) { const ang = a0 + sg * th * k / n; arcP.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]); }
      if (arcP.every(q => gDist(q[0], q[1]) >= AT.CLR)) { out.push(...arcP); done = true; break; } }
    if (!done) out.push(p); }
  out.push(pts[pts.length - 1]); return out;
}
function pathLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
// pasy: tam, gdzie trasa wraca tą samą drogą w przeciwną stronę, każdy kierunek jedzie swoją prawą stroną
function lanes(pts) {
  const n = pts.length, tan = pts.map((p, i) => { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(n - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
  const arc = [0]; for (let i = 1; i < n; i++) arc.push(arc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const two = pts.map((p, i) => { for (let j = 0; j < n; j += 2) if (Math.abs(arc[i] - arc[j]) > .8 && Math.hypot(pts[j][0] - p[0], pts[j][1] - p[1]) < .22 && tan[i][0] * tan[j][0] + tan[i][1] * tan[j][1] < -.5) return 1; return 0; });
  // przesunięcie narasta i opada płynnie (średnia z ok. ±30 cm trasy), żeby pas nie „skakał”
  const want = pts.map((p, i) => two[i] ? Math.max(0, Math.min(.12, gDist(p[0], p[1]) - AT.CLR - .015)) : 0), off = want.map((_, i) => {
    let sum = 0, cnt = 0; for (let j = i; j >= 0 && arc[i] - arc[j] < .5; j--) { sum += want[j]; cnt++; } for (let j = i + 1; j < n && arc[j] - arc[i] < .5; j++) { sum += want[j]; cnt++; } return sum / cnt; });
  const out = pts.map((p, i) => { const [dx, dy] = tan[i]; for (let o = off[i]; o > .005; o -= .02) { const q = [p[0] - dy * o, p[1] + dx * o]; if (gDist(q[0], q[1]) >= AT.CLR + .005) return q; } return p; });
  const res = smooth(out, 3); res.twoFrac = off.filter(o => o > .01).length / n; return res;
}
function pointAt(pts, arc, s) { let i = 1; while (i < pts.length - 1 && arc[i] < s) i++; const a = pts[i - 1], b = pts[i], k = (s - arc[i - 1]) / ((arc[i] - arc[i - 1]) || 1);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return {x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / L, dy: (b[1] - a[1]) / L}; }

// plan trasy: kolejność punktów do odwiedzenia
let AUTO_DBG = null;
const AUTO_TYPES = {c: 'Całe mieszkanie', k: 'Krótka', p: 'Pętla', l: 'Losowa'};
function planRoute(type, seed, graph) {
  const R = rng(seed * 2654435761 + type.charCodeAt(0)), {adj} = graph;
  const indoor = D.rooms.map((r, i) => i).filter(i => !D.rooms[i].out && GRID.room.includes(i));
  let start = indoor.sort((a, b) => roomArea(b) - roomArea(a))[0]; if (start == null) return null;
  // spójna część mieszkania z największym pokojem (BFS), drzewo odwiedzin
  const seen = new Set([start]), parent = new Map(), order = [start];
  for (let q = 0; q < order.length; q++) for (const e of adj.get(order[q]) || []) if (!seen.has(e.to)) { seen.add(e.to); parent.set(e.to, order[q]); order.push(e.to); }
  const spotCache = new Map(), spotOf = ri => { if (!spotCache.has(ri)) spotCache.set(ri, roomSpots(ri)); const s = spotCache.get(ri).spots; return s.length ? s[Math.floor(R() * s.length)] : null; };
  const kids = ri => order.filter(o => parent.get(o) === ri).sort(() => R() - .5);
  const wps = [];
  const visit = (ri, depth, maxDepth, pick) => { const p = spotOf(ri); if (p) wps.push(p); for (const c of kids(ri)) { if (depth >= maxDepth || !pick(c)) continue; visit(c, depth + 1, maxDepth, pick); if (p) wps.push(p); } };
  if (type === 'c') visit(start, 0, 9, () => true);
  else if (type === 'k') { let left = 1 + (R() < .5 ? 1 : 0); visit(start, 0, 1, () => left-- > 0); }
  else if (type === 'l') visit(start, 0, 9, () => R() < .6);
  else if (type === 'p') {   // obieg przez drzwi: krawędź spoza drzewa BFS zamyka cykl
    let cyc = null;
    for (const u of order) for (const e of adj.get(u) || []) { const v = e.to; if (parent.get(v) === u || parent.get(u) === v || !seen.has(v)) continue;
      const pu = [u], pv = [v]; while (parent.has(pu[pu.length - 1])) pu.push(parent.get(pu[pu.length - 1])); while (parent.has(pv[pv.length - 1])) pv.push(parent.get(pv[pv.length - 1]));
      const lca = pu.find(x => pv.includes(x)); const c = [...pu.slice(0, pu.indexOf(lca) + 1), ...pv.slice(0, pv.indexOf(lca)).reverse()];   // u … lca … v, krawędź v–u zamyka
      if (c.length >= 3 && (!cyc || R() < .5)) cyc = c; }
    if (!cyc) return null;
    const i0 = cyc.indexOf(start); const rot = i0 >= 0 ? [...cyc.slice(i0), ...cyc.slice(0, i0)] : cyc;
    for (const ri of rot) { const p = spotOf(ri); if (p) wps.push(p); }
  }
  // tylko jeden pokój albo krótka trasa: punkty rozłożone dookoła środka pokoju (posortowane po kącie) – trasa okrąża meble w środku
  if (new Set(wps.map(String)).size < 3) { const loop = loopSpots(start, type === 'k' ? 3 : 4, R, type === 'l');
    if (loop.length >= 3) { if (type === 'k' || new Set(wps.map(String)).size < 2) { wps.length = 0; wps.push(...loop); } else wps.splice(1, 0, ...loop); } }
  if (wps.length < 2) return null;
  wps.push(wps[0]);
  return wps;
}
function buildPath(wps) {
  let raw = [];
  for (let i = 1; i < wps.length; i++) { const seg = astar(wps[i - 1][0], wps[i - 1][1], wps[i][0], wps[i][1]); if (!seg) return null; raw.push(...(raw.length ? seg.slice(1) : seg)); }
  let p = simplify(raw); p = uTurnLoops(p); p = fillet(p); p = smooth(densify(p, .05), 1);
  const center = p, ln = lanes(p); ln.center = center; p = ln;   // wąskie miejsca liczone na osi przejścia, nie na pasie
  return p;
}
// próbny przejazd: autopilot jedzie po linii trasy z fizyką gry; musi zaliczyć wszystkie bramki bez utknięcia
function trialRun(tr) {
  // postęp liczony po długości trasy; utknięcie (brak postępu 6 s, mimo prób wycofania) = trasa nieprzejezdna
  const P = tr.path, arc = tr.arc, L = arc[arc.length - 1], c = newCar(tr.start[0], tr.start[1], tr.start[2]);
  let t = 0, lastProg = 0, s = L - .12, done = 0, best = 0; const dt = 1 / 120, vmax = CAR.VMAX * .45;
  while (t < 30 + L * 4) {
    let bd = 1e9, bs = s; for (let k = -6; k <= 30; k++) { const ss = ((s + k * .02) % L + L) % L, q = pointAt(P, arc, ss), d = Math.hypot(q.x - c.x, q.y - c.y); if (d < bd) { bd = d; bs = ss; } }
    let ds = bs - s; if (ds < -L / 2) ds += L; if (ds > L / 2) ds -= L; s = bs; done += ds;
    if (done > best + .05) { best = done; lastProg = t; } if (done >= L - .15) return {ok: true, t};
    const sp = Math.hypot(c.vx, c.vy), look = pointAt(P, arc, (s + .12 + sp * .25 + Math.min(.15, bd)) % L);
    let da = Math.atan2(look.y - c.y, look.x - c.x) - c.a; da = Math.atan2(Math.sin(da), Math.cos(da));
    const want = Math.abs(da) > .6 ? vmax * .45 : vmax * (1 - Math.min(.5, Math.abs(da)));
    const stuck = t - lastProg > 2 && (t - lastProg) % 2 < .6;   // jak człowiek: chwilę do tyłu z przeciwnym skrętem
    stepCar(c, stuck ? {l: da > 0, r: da < 0, b: true, g: false, h: false} : {l: da < -.06, r: da > .06, g: sp < want, b: sp > want + .25, h: false}, dt); t += dt;
    if (t - lastProg > 6) return {ok: false, at: best, x: c.x, y: c.y, s};
  }
  return {ok: false, at: best, s};
}
function makeTrack(type, seed, sig, graph) {
  const wps = planRoute(type, seed, graph); if (!wps) return null;
  const P = buildPath(wps); if (!P || P.length < 10) return null;
  const arc = [0]; for (let i = 1; i < P.length; i++) arc.push(arc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = arc[arc.length - 1]; AUTO_DBG = {L}; if (L < 3 || L > 90) return null;
  // bramki: co ok. 1 m i dodatkowo w każdych drzwiach; meta na początku trasy
  const marks = []; for (let s = 1.1; s < L - .6; s += 1.4) marks.push(s);
  let inSill = false, s0 = 0; for (let i = 0; i < P.length; i++) { const n = gIdx(P[i][0], P[i][1]), sl = n >= 0 && GRID.sill[n] >= 0;
    if (sl && !inSill) s0 = arc[i]; if (!sl && inSill) { const m = (s0 + arc[i]) / 2; for (let k = marks.length - 1; k >= 0; k--) if (Math.abs(marks[k] - m) < .45) marks.splice(k, 1); if (m > .5 && m < L - .4) marks.push(m); } inSill = sl; }
  marks.sort((a, b) => a - b); marks.push(L);
  const geo = marks.map(s => { const q = pointAt(P, arc, Math.min(s, L - .001)); return {...q, hw: Math.max(.08, Math.min(GATE_HW, gDist(q.x, q.y) + .02))}; });
  const st = pointAt(P, arc, L - .12);
  const C0 = P.center || P, narrow = []; for (let i = 0; i < C0.length; i += 3) if (gDist(C0[i][0], C0[i][1]) < AT.NARROW && !narrow.some(q => Math.hypot(q[0] - C0[i][0], q[1] - C0[i][1]) < .5)) narrow.push([C0[i][0], C0[i][1]]);
  const two = (P.twoFrac || 0) > .15;   // spora część trasy tam i z powrotem
  const tr = {auto: true, type, seed, id: ('a-' + sig + '-' + type + seed.toString(36)).slice(0, 40), n: AUTO_TYPES[type],
    path: P, arc, len: L, geo, gates: geo.map(g => [g.x, g.y]), start: [st.x, st.y, Math.atan2(st.dy, st.dx)], narrow, kind: type === 'p' ? 'pętla' : two ? 'z nawrotami' : 'pętla'};
  const tri = trialRun(tr); AUTO_DBG.tri = tri; AUTO_DBG.tr = tr; tr.trialT = tri.t; AUTO_DBG.gates = geo.length; if (!tri.ok) return null;
  tr.d = `${tr.kind} · ${L.toFixed(0)} m · ${geo.length} bramek` + (narrow.length ? ` · wąskie miejsca: ${narrow.length}` : '');
  return tr;
}
let AUTO = {sig: '', seeds: {}, graph: null};
window.__at = {drawMap, get dbg() { return AUTO_DBG; }, buildGrid, roomGraph, planRoute, buildPath, makeTrack, trialRun, roomSpots, astar, get GRID() { return GRID; }, get SILLS() { return SILLS; }};
async function genAutoTracks(status) {
  buildGrid(); AUTO.graph = roomGraph();
  AUTO.sig = hashStr(JSON.stringify([D.rooms.map(r => [r.floor, r.furn.map(f => [f.t, f.c, f.w, f.d, f.rot])]), SILLS.map(q => [q.x, q.y])])).toString(36).slice(0, 7);
  const saved = LS('gra.auto.' + AUTO.sig) || {}, slots = ['c', 'k', 'p'], out = [];
  for (const type0 of slots) {
    const sv = saved[type0] && typeof saved[type0] === 'object' ? saved[type0] : null;   // zapamiętana trasa: rodzaj + ziarno losowania
    let type = sv ? sv.t : type0, tr = null;
    for (let tries = 0; tries < 8 && !tr; tries++) {
      const seed = tries === 0 ? (sv ? sv.s : 1) : tries + 1;   // bez losowości: na każdym urządzeniu te same trasy (wspólne rekordy)
      status && status(`Wytyczam trasy… (${AUTO_TYPES[type]})`); await new Promise(r => setTimeout(r, 0));
      tr = makeTrack(type, seed, AUTO.sig, AUTO.graph);
      if (!tr && type === 'p') type = 'l';
      if (tr) { saved[type0] = {t: type, s: seed}; tr.slot = type0; }
    }
    if (tr && !out.some(o => o.len === tr.len)) out.push(tr);
  }
  LS('gra.auto.' + AUTO.sig, saved);
  return out;
}
async function rerollAuto(tr, status) {   // „Wylosuj inną”: nowa trasa tego samego rodzaju
  const saved = LS('gra.auto.' + AUTO.sig) || {};
  for (let tries = 0; tries < 12; tries++) { const seed = (Math.random() * 1e6) | 0; let type = tr.slot === 'p' && tries > 2 ? 'l' : tr.type;
    status && status('Losuję nową trasę…'); await new Promise(r => setTimeout(r, 0));
    const nt = makeTrack(type, seed, AUTO.sig, AUTO.graph); if (nt && nt.id !== tr.id) { nt.slot = tr.slot; saved[tr.slot] = {t: type, s: seed}; LS('gra.auto.' + AUTO.sig, saved); return nt; } }
  return null;
}
// mapka w menu: plan, trasa, bramki, meta i wąskie miejsca
function drawMap(cv, tr) {
  const ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1, Wd = cv.clientWidth, rooms = D.rooms.filter(r => !r.out);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of rooms) for (const [x, y] of r.floor) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const pad = .25, sc = Math.min((Wd - 8) / (x1 - x0 + 2 * pad), 320 / (y1 - y0 + 2 * pad)), Hd = Math.ceil((y1 - y0 + 2 * pad) * sc);
  cv.width = Wd * dpr; cv.height = Hd * dpr; cv.style.height = Hd + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, Wd, Hd);
  const X = x => (x - x0 + pad) * sc + (Wd - (x1 - x0 + 2 * pad) * sc) / 2, Y = y => (y - y0 + pad) * sc;
  ctx.fillStyle = '#eef0f3'; for (const r of rooms) { ctx.beginPath(); r.floor.forEach(([x, y], i) => i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#eef0f3'; for (const q of SILLS) { ctx.save(); ctx.translate(X(q.x), Y(q.y)); ctx.rotate(q.a); ctx.fillRect(-q.w / 2 * sc, -q.d / 2 * sc, q.w * sc, q.d * sc); ctx.restore(); }
  ctx.fillStyle = '#c7ccd4'; for (const r of RECTS) { ctx.save(); ctx.translate(X(r.x), Y(r.y)); ctx.rotate(Math.atan2(r.s, r.c)); ctx.fillRect(-r.hw * sc, -r.hd * sc, 2 * r.hw * sc, 2 * r.hd * sc); ctx.restore(); }
  ctx.strokeStyle = '#4b5563'; ctx.lineWidth = 1.5; ctx.beginPath(); for (const [a, b, c, d] of SEGS) { ctx.moveTo(X(a), Y(b)); ctx.lineTo(X(c), Y(d)); } ctx.stroke();
  const line = tr.path || [tr.start, ...tr.gates];
  ctx.strokeStyle = '#007bc0'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.beginPath(); line.forEach((p, i) => i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))); ctx.stroke();
  const geo = tr.geo || gateGeo(tr);
  ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 2; geo.forEach(g => { const hw = (g.hw || GATE_HW) * sc; ctx.beginPath(); ctx.moveTo(X(g.x) + g.dy * hw, Y(g.y) - g.dx * hw); ctx.lineTo(X(g.x) - g.dy * hw, Y(g.y) + g.dx * hw); ctx.stroke(); });
  const f = geo[geo.length - 1]; ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), 5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(f.x), Y(f.y), 2.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#dc2626'; ctx.fillStyle = 'rgba(220,38,38,.18)'; ctx.lineWidth = 2; for (const [x, y] of tr.narrow || []) { ctx.beginPath(); ctx.arc(X(x), Y(y), 9, 0, 7); ctx.fill(); ctx.stroke(); }
}


return {genAutoTracks, rerollAuto, drawMap};
}
