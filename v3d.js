// Planownik: widok 3D (wersja testowa). Wczytywany tylko po wybraniu „Widok 3D (test)” z menu Plik.
// Biblioteka Three.js (okrojona, w częściach v3d/partN.js) jest wczytywana wcześniej przez aplikację i podana w globalThis.__THREE.
const THREE = globalThis.__THREE;

// typowe wysokości mebli [m]
const HT = {xbox: .301, pax:2.36, bed:.45, sofa:.42, sofaL:.42, arm:.42, cab:.88, sink:.88, cabcor:.88, cabc88:.88, hob:.88, top:.88, fridge:1.85, dw:.88, dwf:.85, wm:.9, wmb:.88,
  chest:.96, cart:.84, night:.55, rtv:.5, shelf:1.8, desk:.75, dsq:.75, dround:.75, tsq:.45, tround:.45, chair:.9, tv:.72, wc:.4, bidet:.4,
  basin:.85, vanity:.85, shower:2.0, showerq:2.0, bath:.56, bathc:.56, col:9, shaft:9, wallp:9, custom:.9};

// Buduje mieszkanie (podłogi, ściany z otworami, meble) jako grupę Three.js; używane przez widok 3D i grę.
// clip = płaszczyzna obniżania ścian (constant = wysokość cięcia, 99 = bez cięcia).
export function buildScene(D) {
  const H = D.H, T0 = D.t;
  // ---------- materiały: jednolite, jasne, z ciemnymi krawędziami ----------
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: .9, metalness: 0, clippingPlanes: [clip], ...o});
  // obniżanie ścian (clip) dotyczy tylko ścian, okien i drzwi; meble zostają w całości
  const Mf = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: .9, metalness: 0, ...o});
  const mWall = M(0xf7f7f5), mFloor = M(0xe4e5e6, {side: THREE.DoubleSide}), mOut = M(0xc9ccc9, {side: THREE.DoubleSide}), mFrame = M(0xffffff),
    mFurn = Mf(0xffffff), mDark = Mf(0x4a4f57), mSeam = Mf(0xc9cdd3), mSoft = Mf(0xf3f4f6), mBook = Mf(0xe6e8eb),
    mGlass = M(0xbcd6e6, {transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide}),
    mGlassF = Mf(0xbcd6e6, {transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide});
  const mEdge = new THREE.LineBasicMaterial({color: 0x6b7280, clippingPlanes: [clip]}), mEdgeF = new THREE.LineBasicMaterial({color: 0x6b7280});
  const edgeOf = mat => mat.clippingPlanes && mat.clippingPlanes.length ? mEdge : mEdgeF;
  const grp = new THREE.Group();
  const foot = [], over = [];   // dla gry: ślady na podłodze (nogi, bryły) i spody mebli podniesionych na nóżkach

  // prostopadłościan: środek (x, y, z), wymiary (sx, sy, sz), obrót wokół osi pionowej
  function boxAt(x, y, z, sx, sy, sz, rotY, mat = mFurn, edges = true) {
    if (sx <= 0 || sy <= 0 || sz <= 0) return null;
    const g = new THREE.BoxGeometry(sx, sy, sz), m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z); m.rotation.y = rotY; m.castShadow = true; m.receiveShadow = true;
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeOf(mat)));
    grp.add(m); return m;
  }
  function cylAt(x, y, z, r, h, mat = mFurn) {
    const g = new THREE.CylinderGeometry(r, r, h, 40), m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), edgeOf(mat))); grp.add(m); return m;
  }

  function extr(shape, h, y0, mat, px, pz, rotY) {
    const g = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false, curveSegments: 32});
    g.rotateX(Math.PI / 2); g.translate(0, y0 + h, 0);
    const m = new THREE.Mesh(g, mat); m.position.set(px, 0, pz); m.rotation.y = rotY; m.castShadow = mat !== mGlass && mat !== mGlassF; m.receiveShadow = true;
    if (mat !== mGlass && mat !== mGlassF) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), edgeOf(mat)));
    grp.add(m); return m;
  }
  // punkt w obrysie pokoju (do rozpoznania ścian zewnętrznych)
  const inPoly = (q, poly) => { let k = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > q[1]) !== (yj > q[1]) && q[0] < (xj - xi) * (q[1] - yi) / (yj - yi) + xi) k = !k; } return k; };
  // grubość ścian: wewnętrzne = ściany działowe; zewnętrzne jednakowe, grube na tyle, by zmieścić najgłębszą wnękę okienną
  let maxNd = 0; for (const r of D.rooms) for (const e of r.edges) for (const o of e.ops) if (o.t !== 'door') maxNd = Math.max(maxNd, o.nd);
  const TEXT = Math.max(T0, maxNd + .08);

  // ---------- podłogi ----------
  for (const r of D.rooms) {
    const sh = new THREE.Shape(r.floor.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, r.out ? mOut : mFloor); m.receiveShadow = true; grp.add(m);
  }

  // ---------- ściany z otworami ----------
  // otwory innych pokoi leżące na tej samej ścianie (np. drzwi między pokojami) też wycinamy
  for (const r of D.rooms) {
    if (r.out) continue;
    for (const e of r.edges) {
      const ax = e.a[0], az = e.a[1], dx = e.b[0] - ax, dz = e.b[1] - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, nx = e.n[0], nz = e.n[1];
      const pr = [ax + dx / 2 + nx * (T0 + .04), az + dz / 2 + nz * (T0 + .04)];
      const inner = D.rooms.some(o => o !== r && !o.out && inPoly(pr, o.floor));
      const t = inner ? T0 : TEXT, rotY = Math.atan2(-uz, ux);
      const holes = e.ops.map(o => ({s0: o.s0, s1: o.s1, lo: o.t === 'win' ? o.sl : 0, hi: Math.min(H, o.sl + o.ht)}));
      for (const q of D.ops) {
        const d0 = (q.p0[0] - ax) * nx + (q.p0[1] - az) * nz, d1 = (q.p1[0] - ax) * nx + (q.p1[1] - az) * nz;
        if (!(d0 > .005 && d0 < t + .1 && Math.abs(d0 - d1) < .01)) continue;
        let s0 = (q.p0[0] - ax) * ux + (q.p0[1] - az) * uz, s1 = (q.p1[0] - ax) * ux + (q.p1[1] - az) * uz;
        if (s0 > s1) [s0, s1] = [s1, s0];
        s0 = Math.max(0, s0); s1 = Math.min(len, s1); if (s1 - s0 > .05) holes.push({s0, s1, lo: q.lo, hi: Math.min(H, q.hi)});
      }
      holes.sort((p, q) => p.s0 - q.s0);
      const seg = (s0, s1, y0, y1) => {
        if (s1 - s0 < .002 || y1 - y0 < .002) return;
        const m = (s0 + s1) / 2;
        boxAt(ax + ux * m + nx * t / 2, (y0 + y1) / 2, az + uz * m + nz * t / 2, s1 - s0, y1 - y0, t, rotY, mWall);
      };
      let pos = 0;
      for (const h of holes) {
        if (h.s0 > pos) seg(pos, h.s0, 0, H);
        const a = Math.max(pos, h.s0); if (h.s1 > a) { seg(a, h.s1, 0, h.lo); seg(a, h.s1, h.hi, H); }
        pos = Math.max(pos, h.s1);
      }
      if (pos < len) seg(pos, len, 0, H);

      // stolarka tylko dla otworów tego pokoju
      for (const o of e.ops) {
        const w = o.s1 - o.s0, y0 = o.t === 'win' ? o.sl : 0, y1 = Math.min(H, o.sl + o.ht), hgt = y1 - y0, mid = (o.s0 + o.s1) / 2;
        if (o.t === 'door') {
          // ościeżnica + skrzydło otwarte pod kątem prostym (zawias i kierunek jak na planie)
          const dep = t / 2, F = .05;
          boxAt(ax + ux * (o.s0 + F / 2) + nx * dep, hgt / 2, az + uz * (o.s0 + F / 2) + nz * dep, F, hgt, t, rotY, mFrame);
          boxAt(ax + ux * (o.s1 - F / 2) + nx * dep, hgt / 2, az + uz * (o.s1 - F / 2) + nz * dep, F, hgt, t, rotY, mFrame);
          boxAt(ax + ux * mid + nx * dep, hgt - F / 2, az + uz * mid + nz * dep, w, F, t, rotY, mFrame);
          const hs = o.hg === 'R' ? o.s1 - F : o.s0 + F, lw = w - 2 * F, sgn = o.out ? 1 : -1, faceD = o.out ? t : 0;
          const hx = ax + ux * hs + nx * faceD, hz = az + uz * hs + nz * faceD;
          if (!D.noLeaves) boxAt(hx + nx * sgn * lw / 2, (hgt - F) / 2, hz + nz * sgn * lw / 2, .04, hgt - F, lw, rotY, mFrame);   // gra: bez skrzydeł
          continue;
        }
        // okno / drzwi balkonowe: rama na głębokości wnęki, szyby, słupki między skrzydłami
        const dep = Math.min(o.nd, t - .03) + .03, F = .06, cx = (s) => ax + ux * s + nx * dep, cz = (s) => az + uz * s + nz * dep;
        boxAt(cx(o.s0 + F / 2), y0 + hgt / 2, cz(o.s0 + F / 2), F, hgt, .07, rotY, mFrame);
        boxAt(cx(o.s1 - F / 2), y0 + hgt / 2, cz(o.s1 - F / 2), F, hgt, .07, rotY, mFrame);
        boxAt(cx(mid), y0 + F / 2, cz(mid), w, F, .07, rotY, mFrame);
        boxAt(cx(mid), y1 - F / 2, cz(mid), w, F, .07, rotY, mFrame);
        for (let i = 1; i < o.sk; i++) { const s = o.s0 + w * i / o.sk; boxAt(cx(s), y0 + hgt / 2, cz(s), .07, hgt, .08, rotY, mFrame); }
        const g = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * F, hgt - 2 * F), mGlass);
        g.position.set(cx(mid), y0 + hgt / 2, cz(mid)); g.rotation.y = rotY; grp.add(g);
        if (o.t === 'win' && o.nd > .03) boxAt(ax + ux * mid + nx * (dep / 2), y0 - .01, az + uz * mid + nz * (dep / 2), w + .04, .02, dep + .03, rotY, mFrame); // parapet
      }
    }
  }

  // ---------- meble (proste bryły) ----------
  const furnBy = {};
  for (const r of D.rooms) for (const f of r.furn) {
    const a = f.rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), rotY = -a;
    const P = (lx, lz) => [f.c[0] + lx * ca - lz * sa, f.c[1] + lx * sa + lz * ca];   // lokalnie: x = szerokość, z = głębokość (tył = -d/2)
    const B = (lx, y, lz, sx, sy, sz, mat) => { const p = P(lx, lz); return boxAt(p[0], y, p[1], sx, sy, sz, rotY, mat); };
    const w = f.w, d = f.d, h = Math.min(H, f.k === 'malm4' ? 1.0 : (HT[f.t] || .8));
    // krzesło w miejscu (lx, lz) mebla, obrócone o a stopni (oparcie od strony stołu na zewnątrz), jak na planie 2D
    const chairAt = (lx, lz, ad) => { const ar = ad * Math.PI / 180, cr = rotY - ar, p = P(lx, lz), bk = P(lx + .2 * Math.sin(ar), lz - .2 * Math.cos(ar));
      boxAt(p[0], .45, p[1], .42, .05, .42, cr); boxAt(bk[0], .72, bk[1], .42, .5, .04, cr);
      const cc = Math.cos(-cr), cs = Math.sin(-cr);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = [p[0] + sx * .18 * cc - sz * .18 * cs, p[1] + sx * .18 * cs + sz * .18 * cc];
        boxAt(q[0], .215, q[1], .03, .43, .03, cr); foot.push({x: q[0], y: q[1], c: cc, s: cs, hw: .018, hd: .018}); } };
    // ślady dla gry: L(lx, lz, hw, hd) prostokąt w układzie mebla; legs4 = cztery nogi w narożnikach (inset), body = spód mebla na wysokości bot
    const L = (lx, lz, hw, hd) => { const p = P(lx, lz); foot.push({x: p[0], y: p[1], c: ca, s: sa, hw, hd}); };
    const legs4 = (iw, id, r) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) L(sx * (w / 2 - iw), sz * (d / 2 - id), r, r); };
    const body = bot => { const p = P(0, 0); over.push({x: p[0], y: p[1], c: ca, s: sa, hw: w / 2, hd: d / 2, bot}); };
    let own = false;   // true: mebel sam dodał swoje ślady (nogi); inaczej cały obrys
    const IN = -.04;   // środek krzesła 4 cm pod krawędzią blatu (krzesła wsunięte), tak jak w 2D
    const tableChairs = () => { const nx = Math.max(1, Math.floor(w / .6 + 1e-6)), nz = Math.max(1, Math.floor(d / .6 + 1e-6));
      for (let i = 0; i < nx; i++) { const cx = -w / 2 + w * (i + .5) / nx; chairAt(cx, -d / 2 - IN, 0); chairAt(cx, d / 2 + IN, 180); }
      for (let i = 0; i < nz; i++) { const cz = -d / 2 + d * (i + .5) / nz; chairAt(w / 2 + IN, cz, 90); chairAt(-w / 2 - IN, cz, 270); } };
    // fotel biurowy: podstawa z 5 ramion, kolumna, siedzisko, oparcie
    const officeAt = (lx, lz, ad) => { const ar = ad * Math.PI / 180, cr = rotY - ar, p = P(lx, lz), bk = P(lx + .22 * Math.sin(ar), lz - .22 * Math.cos(ar));
      for (let i = 0; i < 5; i++) { const t = (i * 72 + 36) * Math.PI / 180, q = P(lx + .15 * Math.sin(t), lz - .15 * Math.cos(t)); boxAt(q[0], .04, q[1], .05, .04, .3, rotY - t); }
      cylAt(p[0], .25, p[1], .03, .42); boxAt(p[0], .48, p[1], .48, .08, .46, cr); boxAt(bk[0], .82, bk[1], .46, .55, .06, cr);
      foot.push({x: p[0], y: p[1], c: ca, s: sa, hw: .2, hd: .2}); };
    const FZ = d / 2 + .003;   // przód mebla
    const seamV = (lx, y0, y1) => B(lx, (y0 + y1) / 2, FZ, .008, y1 - y0, .006, mSeam);
    const seamH = (lx0, lx1, y) => B((lx0 + lx1) / 2, y, FZ, lx1 - lx0, .008, .006, mSeam);
    const handle = (lx, y, vert) => B(lx, y, FZ + .012, vert ? .015 : .12, vert ? .14 : .015, .02, mSeam);
    const drawers = (y0, y1, n, cols = 1) => { for (let c = 1; c < cols; c++) seamV(-w / 2 + w * c / cols, y0, y1);
      for (let i = 1; i < n; i++) seamH(-w / 2 + .01, w / 2 - .01, y0 + (y1 - y0) * i / n);
      for (let c = 0; c < cols; c++) for (let i = 0; i < n; i++) handle(-w / 2 + w * (c + .5) / cols, y0 + (y1 - y0) * (i + .5) / n + (y1 - y0) / n * .25, false); };
    // komora zlewu/umywalki na blacie o wysokości top (ciemne wgłębienie) + bateria za nią
    const bowl = (lx, lz, bw, bd, top) => { B(lx, top + .002, lz, bw, .004, bd, mSeam); B(lx, top + .003, lz, bw - .04, .004, bd - .04, mDark); };
    const tap = (lx, lz, top) => { const p = P(lx, lz), q = P(lx, lz + .07); cylAt(p[0], top + .13, p[1], .014, .26, mSeam); B(lx, top + .25, lz + .04, .025, .025, .1, mSeam); };
    // kolumna prysznicowa: rura przy ścianie, bateria, deszczownica
    // (lx, lz) = miejsce przy ścianie, (nx, nz) = kierunek do środka kabiny
    const column = (c) => { if (!c) return; const [lx, lz, nx, nz] = c, p = P(lx, lz); cylAt(p[0], 1.08, p[1], .013, 2.04, mSeam);
      B(lx + nx * .02, 1.05, lz + nz * .02, nz ? .18 : .05, .07, nz ? .05 : .18, mSeam);
      B(lx + nx * .14, 2.07, lz + nz * .14, nz ? .02 : .28, .02, nz ? .28 : .02, mSeam); const hd = P(lx + nx * .28, lz + nz * .28); cylAt(hd[0], 2.05, hd[1], .12, .015, mSeam); };
    const shp = (fn) => { const sh = new THREE.Shape(); fn(sh); return sh; };
    const base = (f.t === 'tv' || f.t === 'xbox') && f.host ? (f.hostK === 'rtvol' ? .5 : HT[f.host] || .8) : 0;
    switch (f.t) {
      case 'bed': { if (f.k === 'bed120' || f.k === 'bed140') {   // łóżka 120 i 140 na nóżkach (prześwit 15 cm – autko przejedzie pod spodem)
          const yb = .15; B(0, (yb + .28) / 2, .04, w, .28 - yb, d - .08);
          for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) { if (sz === 0 && w < 1.3) continue; B(sx * (w / 2 - .05), yb / 2, .04 + sz * ((d - .08) / 2 - .05), .05, yb, .05); L(sx * (w / 2 - .05), .04 + sz * ((d - .08) / 2 - .05), .025, .025); }
          { const p = P(0, .04); over.push({x: p[0], y: p[1], c: ca, s: sa, hw: w / 2, hd: (d - .08) / 2, bot: yb}); } L(0, -d / 2 + .04, w / 2, .04); own = true;   // zagłówek stoi na podłodze
        } else B(0, .14, .04, w, .28, d - .08);
        B(0, .34, .05, w - .04, .12, d - .14, mSoft);   // rama, materac
        const np = w > 1.1 ? 2 : 1, pw = (w - .12) / np - .04; for (let i = 0; i < np; i++) B(-w / 2 + .08 + pw / 2 + i * (pw + .04), .44, -d / 2 + .3, pw, .1, .34, mSoft);   // poduszki
        B(0, .42, d / 2 - (d - .62) / 2 - .02, w - .02, .06, d - .62, mSoft); B(0, .5, -d / 2 + .04, w, 1.0, .08); break; }   // kołdra, zagłówek
      case 'sofa': case 'arm': B(0, .21, 0, w, .42, d); B(0, .4, -d / 2 + .1, w, .8, .2); { const n = Math.max(1, Math.round((w - .36) / .65)), cw = (w - .36) / n; for (let i = 0; i < n; i++) B(-w / 2 + .18 + cw * (i + .5), .46, .06, cw - .02, .08, d - .3, mSoft); } B(-w / 2 + .09, .3, .1, .18, .6, d - .2); B(w / 2 - .09, .3, .1, .18, .6, d - .2); break;
      case 'sofaL': { const cw = .9, sx = f.side === 'L' ? -1 : 1;   // szezlong po prawej (P) albo lewej (L), jak na planie
        B(0, .21, -d / 2 + .45, w, .42, .9); B(sx * (w / 2 - cw / 2), .21, .45, cw, .42, d - .9);
        B(0, .4, -d / 2 + .1, w, .8, .2); B(-sx * (w / 2 - .09), .3, -d / 2 + .5, .18, .6, .8); B(sx * (w / 2 - .09), .3, .1, .18, .6, d - .2);
        L(0, -d / 2 + .45, w / 2, .45); L(sx * (w / 2 - cw / 2), .45, cw / 2, (d - .9) / 2); own = true; break; }   // kolizja w kształcie L
      case 'dsq': B(0, .73, 0, w, .04, d); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - .05), .355, sz * (d / 2 - .05), .045, .71, .045);
        legs4(.05, .05, .025); own = true; tableChairs(); break;   // stół na 4 nogach
      case 'dround': { const p = P(0, 0); const top = cylAt(p[0], .73, p[1], w / 2, .04); top.scale.z = d / w; top.rotation.y = rotY; cylAt(p[0], .36, p[1], .05, .7); L(0, 0, .06, .06); own = true; tableChairs(); break; }
      case 'tsq': B(0, .42, 0, w, .05, d); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - .045), .2, sz * (d / 2 - .045), .04, .395, .04);   // 4 proste nogi
        legs4(.045, .045, .022); own = true; break;
      case 'tround': {   // stolik skandynawski: okrągły blat, 3 drewniane nogi lekko rozchylone na boki
        const p = P(0, 0), R0 = Math.min(w, d) / 2, top = cylAt(p[0], .425, p[1], R0, .03); top.scale.z = d / w; top.rotation.y = rotY;
        const ph = .2, yTop = .41, r0 = R0 * .45, rb = r0 + yTop * Math.tan(ph), len = yTop / Math.cos(ph);
        for (let i = 0; i < 3; i++) { const th = -a + i * 2 * Math.PI / 3 + Math.PI / 2, ox = Math.cos(th), oz = Math.sin(th);
          const cx = p[0] + ox * (r0 + rb) / 2, cz = p[1] + oz * (r0 + rb) / 2, g = new THREE.CylinderGeometry(.016, .012, len, 12), m = new THREE.Mesh(g, mSeam);
          m.position.set(cx, yTop / 2, cz); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(-ox, -oz); m.rotation.x = ph; m.castShadow = true; grp.add(m);
          foot.push({x: p[0] + ox * rb, y: p[1] + oz * rb, c: 1, s: 0, hw: .02, hd: .02}); }
        own = true; break; }
      case 'desk': B(0, .73, 0, w, .04, d); B(-w / 2 + .03, .36, 0, .04, .7, d - .04); B(w / 2 - .03, .36, 0, .04, .7, d - .04);
        L(-w / 2 + .03, 0, .02, d / 2 - .02); L(w / 2 - .03, 0, .02, d / 2 - .02); own = true;
        officeAt(0, d / 2 + IN, 180); break;
      case 'chair': B(0, .45, 0, w, .05, d); B(0, .7, -d / 2 + .02, w, .45, .04); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - .03), .215, sz * (d / 2 - .03), .03, .43, .03);
        legs4(.03, .03, .018); own = true; break;
      case 'tv': { const sh = w * .5625 + .03; B(0, base + .07 + sh / 2, -d / 2 + .05, w, sh, .04, mDark); B(0, base + .04, -d / 2 + .05, .06, .07, .03, mDark); B(0, base + .01, 0, w * .3, .02, d * .6); break; }
      case 'xbox': { const xh = .301; B(0, base + xh / 2, 0, w, xh, d, mDark); const q = P(0, 0); cylAt(q[0], base + xh + .001, q[1], w * .4, .003, mSeam); break; }   // Xbox Series X (pionowo)
      case 'wc': B(0, .55, -d / 2 + .1, w, 1.1, .2); B(0, .4 - .1, .1, w * .7, .3, d - .3);   // podwieszany: pod miską (15 cm) da się przejechać
        L(0, -d / 2 + .1, w / 2, .1); { const p = P(0, .1); over.push({x: p[0], y: p[1], c: ca, s: sa, hw: w * .35, hd: (d - .3) / 2, bot: .15}); } own = true; break;
      case 'bathc': case 'showerq': { // wanna / kabina narożna: dwa proste boki przy ścianach, front po łuku
        const x0 = -w / 2, x1 = w / 2, y0 = -d / 2, y1 = d / 2, q = shp(sh => { sh.moveTo(x0, y0); sh.lineTo(x1, y0); sh.lineTo(x1, y1); sh.absellipse(x1, y0, w, d, Math.PI / 2, Math.PI, false); }), p = P(0, 0);
        if (f.t === 'bathc') extr(q, .56, 0, mFurn, p[0], p[1], rotY); else { extr(q, .06, 0, mFurn, p[0], p[1], rotY); extr(q, 1.9, .06, mGlassF, p[0], p[1], rotY); column(f.col); }
        break; }
      case 'bath': B(0, .28, 0, w, .56, d); break;
      case 'shower': {
        B(0, .03, 0, w, .06, d);
        const g = new THREE.Mesh(new THREE.BoxGeometry(w - .02, 1.9, d - .02), mGlassF), p = P(0, 0);
        g.position.set(p[0], 1.01, p[1]); g.rotation.y = rotY; grp.add(g); column(f.col); break; }
      case 'vanity': { B(0, .61, 0, w, .48, d); { const p = P(0, 0); over.push({x: p[0], y: p[1], c: ca, s: sa, hw: w / 2, hd: d / 2, bot: .37}); } own = true;   // wisząca: pod spodem wolne
        B(0, .86, 0, w, .02, d, mSoft); drawers(.4, .82, 1, f.nb === 2 ? 2 : 1);   // szafka wisząca, blat z umywalką (1 lub 2)
        const n = f.nb === 2 ? 2 : 1, bw = Math.min(n === 2 ? .45 : .6, w * (n === 2 ? .36 : .5)), bd = Math.min(d * .58, d - .13);
        for (let i = 0; i < n; i++) { const cx = n === 2 ? (i ? w / 4 : -w / 4) : 0; bowl(cx, -d / 2 + .1 + bd / 2, bw, bd, .87); tap(cx, -d / 2 + .05, .87); } break; }
      case 'basin': B(0, .8, 0, w, .12, d); break;
      case 'wallp': case 'col': case 'shaft': B(0, H / 2, 0, w, H, d, mWall); break;
      case 'shelf': { // regał: boki, tył, półki co ok. 36 cm i książki o różnej wysokości i grubości
        const t = .018, nb = Math.max(3, Math.round(h / .36)), cols = Math.max(1, Math.round(w / .8));
        B(-w / 2 + t / 2, h / 2, 0, t, h, d); B(w / 2 - t / 2, h / 2, 0, t, h, d); B(0, h / 2, -d / 2 + .005, w, h, .01);
        for (let c = 1; c < cols; c++) B(-w / 2 + w * c / cols, h / 2, 0, t, h, d);
        for (let i = 0; i <= nb; i++) B(0, Math.min(h - t / 2, i * h / nb + t / 2), 0, w - 2 * t, t, d - .01);
        const bw = [.03, .022, .035, .026, .04, .02, .03, .028, .024, .036], bh = [.24, .21, .27, .19, .25, .22, .28, .2, .23, .26]; let k = 0;
        for (let i = 0; i < nb; i++) for (let c = 0; c < cols; c++) { if ((i + c) % 3 === 2) continue;   // co trzecia półka pusta
          let x = -w / 2 + w * c / cols + t + .01; const e = -w / 2 + w * (c + 1) / cols - t - .01, y = i * h / nb + t, lim = h / nb - t - .02;
          while (x < e - .03) { const ww = Math.min(bw[k % 10], e - x), hh = Math.min(bh[k % 10], lim); B(x + ww / 2, y + hh / 2, .01, ww - .003, hh, d * .72, mBook); x += ww; k++; if (k % 8 === 0) x += .09; } }
        break; }
      case 'pax': { // korpus + drzwi BERGSBO: płyta z wgłębionymi kwadratowymi polami; szerokie pasy – pionowe po bokach,
        // poziome wspólne dla sąsiednich pól (dół jednego pola = góra następnego); uchwyty przy styku drzwi
        if (!f.doors) {   // bez drzwi: otwarty korpus (boki, góra, dół, tył) i 5 równo rozmieszczonych półek
          const t = .018, y0 = .06, y1 = h - t;
          B(-w / 2 + t / 2, h / 2, 0, t, h, d); B(w / 2 - t / 2, h / 2, 0, t, h, d); B(0, h - t / 2, 0, w, t, d); B(0, y0 - t / 2, 0, w - 2 * t, t, d); B(0, y0 / 2 - t / 2, d / 2 - .03, w - 2 * t, y0 - t, .02);
          B(0, h / 2, -d / 2 + .005, w - 2 * t, h - .02, .01);
          // wnętrze (f.inr): 0 = 5 półek, 1 = półka + drążek + półka + 4 szuflady, 2 = półka + 2 drążki + kosz, 3 = 3 półki + półka + 4 szuflady
          const iw = w - 2 * t, k = h / 2.36, shelf = y => B(0, y * k, .005, iw, t, d - .03);
          const rod = y => { const q = P(0, 0), m = cylAt(q[0], y * k, q[1], .012, iw, mDark); m.rotation.order = 'YXZ'; m.rotation.y = rotY; m.rotation.z = Math.PI / 2; };
          const drw = (a, b, n) => { for (let i = 0; i < n; i++) { const fa = (a + (b - a) * i / n) * k, fb = (a + (b - a) * (i + 1) / n) * k - .008;
            B(0, (fa + fb) / 2, d / 2 - .03, iw - .01, fb - fa, .018); B(0, fb - .02, d / 2 - .02, iw * .5, .006, .004, mSeam); } };
          const basket = (a, b) => { const ya = a * k, yb = b * k, bw = iw - .04, bd = d - .08;
            B(0, ya + .01, 0, bw, .01, bd, mSeam); for (let j = 1; j < 8; j++) B(-bw / 2 + bw * j / 8, ya + .016, 0, .004, .004, bd, mDark);   // dno z prętów
            for (const sz of [-1, 1]) B(0, (ya + yb) / 2, sz * bd / 2, bw, yb - ya, .006, mGlassF);
            for (const sx of [-1, 1]) { B(sx * bw / 2, (ya + yb) / 2, 0, .006, yb - ya, bd, mGlassF); B(sx * (bw / 2 + .006), ya + .03, 0, .008, .02, bd, mDark); }   // boki + prowadnice
            B(0, yb, bd / 2, bw, .012, .012, mDark); };
          const inr = f.inr | 0;
          if (inr === 1) { shelf(1.96); rod(1.9); shelf(.89); drw(.08, .87, 4); }
          else if (inr === 2) { shelf(2.04); rod(1.97); rod(1.08); basket(.12, .36); }
          else if (inr === 3) { shelf(2.0); shelf(1.64); shelf(1.3); shelf(.94); drw(.08, .92, 4); }
          else for (let i = 1; i <= 5; i++) B(0, y0 + (y1 - y0) * i / 6, .005, iw, t, d - .03);
          break; }
        // uchwyt: cienka czarna rurka; długość i wysokość jak wgłębienie środkowego pola BERGSBO na drzwiach 50
        const H0 = .03, H1 = h - .02, rows = Math.max(1, Math.round((H1 - H0 - .065) / (.5 - .004 - .13 + .065))), phs = (H1 - H0 - (rows + 1) * .065) / rows,
          tubeL = phs, tubeY = H0 + .065 + Math.floor(rows / 2) * (phs + .065) + phs / 2;
        const tube = (hx, zf) => { const q = P(hx, zf + .032); cylAt(q[0], tubeY, q[1], .006, tubeL, mDark); B(hx, tubeY + tubeL / 2 - .04, zf + .02, .008, .008, .028, mDark); B(hx, tubeY - tubeL / 2 + .04, zf + .02, .008, .008, .028, mDark); };
        if (Math.abs(w - .75) < .03) {   // PAX 75: gładkie drzwi 50 + 25, uchwyty przy styku skrzydeł
          B(0, h / 2, -.01, w, h, d - .02); const xm = -w / 2 + .5, zf = d / 2;
          B((-w / 2 + xm) / 2, (H0 + H1) / 2, zf - .01, .5 - .004, H1 - H0, .02, mFurn); B((xm + w / 2) / 2, (H0 + H1) / 2, zf - .01, w - .5 - .004, H1 - H0, .02, mFurn);
          tube(xm - .033, zf); tube(xm + .033, zf); break; }
        if (f.doors === 2) {   // TONSTAD: rama + 3 pola matowej, ryflowanej szyby (kolory planera)
          B(0, h / 2, -.01, w, h, d - .02); const n = w > .76 ? 2 : 1, dw = w / n, fw = .05, y0 = .03, y1 = h - .02, zf = d / 2;
          for (let i = 0; i < n; i++) { const cx = -w / 2 + dw * (i + .5), iw = dw - .004 - 2 * fw, ph = (y1 - y0 - 4 * fw) / 3, nr = Math.round(iw / .012);
            B(cx - dw / 2 + .002 + fw / 2, (y0 + y1) / 2, zf - .002, fw, y1 - y0, .022); B(cx + dw / 2 - .002 - fw / 2, (y0 + y1) / 2, zf - .002, fw, y1 - y0, .022);   // boki ramy
            for (let j = 0; j < 4; j++) B(cx, y0 + fw / 2 + j * (ph + fw), zf - .002, iw, fw, .022);   // poprzeczki
            for (let j = 0; j < 3; j++) { const yc = y0 + fw + ph / 2 + j * (ph + fw); B(cx, yc, zf - .008, iw, ph, .006, mGlassF);
              for (let r2 = 1; r2 < nr; r2++) B(cx - iw / 2 + r2 * iw / nr, yc, zf - .004, .002, ph, .002, mSeam, false); }   // ryflowanie
            tube(n === 2 ? (i ? cx - dw / 2 + .033 : cx + dw / 2 - .033) : cx + dw / 2 - .033, zf + .01); }
          break; }
        B(0, h / 2, -.01, w, h, d - .02); const n = w > .76 ? 2 : 1, dw = w / n, st = .065, rh = .065, rec = .008;
        for (let i = 0; i < n; i++) { const cx = -w / 2 + dw * (i + .5), y0 = .03, y1 = h - .02, dh = y1 - y0, zf = d / 2;
          const iw = dw - .004 - 2 * st, k = Math.max(1, Math.round((dh - rh) / (iw + rh))), ph = (dh - (k + 1) * rh) / k;
          B(cx, (y0 + y1) / 2, zf - .012 - rec / 2, dw - .004, dh, .02 - rec, mFurn);   // płyta drzwi (poziom wgłębionych pól)
          B(cx - dw / 2 + .002 + st / 2, (y0 + y1) / 2, zf - .004, st, dh, .016, mFurn); B(cx + dw / 2 - .002 - st / 2, (y0 + y1) / 2, zf - .004, st, dh, .016, mFurn);   // pasy boczne
          for (let j = 0; j <= k; j++) { const yc = y0 + rh / 2 + j * (ph + rh); B(cx, yc, zf - .004, iw, rh, .016, mFurn); }   // pasy poziome
          tube(n === 2 ? (i ? cx - dw / 2 + .033 : cx + dw / 2 - .033) : cx + dw / 2 - .033, zf); }   // uchwyt przy styku drzwi
        break; }
      case 'chest': {
        // fronty szuflad wystające z korpusu; (x0, x1, y0, y1) w układzie mebla
        const front = (x0, x1, y0, y1) => B((x0 + x1) / 2, (y0 + y1) / 2, d / 2 + .006, x1 - x0 - .006, y1 - y0 - .006, .012);
        const knob = (lx, y) => { const q = P(lx, d / 2 + .022), m = cylAt(q[0], y, q[1], .015, .026, mSeam); m.rotation.order = 'YXZ'; m.rotation.y = rotY; m.rotation.x = Math.PI / 2; };   // okrągła gałka
        if (f.k === 'hemnes8') {   // HEMNES 8 szuflad: wystający blat, nóżki, 4 małe szuflady u góry + 2 rzędy po 2 duże, gałki
          const top = h - .03, yb = .1, fr = .035;
          B(0, top + .015, 0, w + .03, .03, d + .02); B(0, (yb + top) / 2, -.01, w, top - yb, d - .02);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - .03), yb / 2, sz * (d / 2 - .03), .045, yb, .045);
          legs4(.03, .03, .023); body(yb); own = true;
          B(0, yb + .02, d / 2 - .005, w - 2 * fr, .04, .01);   // listwa dolna
          const x0 = -w / 2 + fr, x1 = w / 2 - fr, ya = yb + .05, yt = top - .02, rh = (yt - ya), r1 = ya + rh * .36, r2 = ya + rh * .72;
          for (const [a, b] of [[ya, r1], [r1, r2]]) for (let c = 0; c < 2; c++) { const xa = x0 + (x1 - x0) * c / 2, xb = x0 + (x1 - x0) * (c + 1) / 2; front(xa, xb, a, b); knob((xa + xb) / 2, (a + b) / 2); }
          for (let c = 0; c < 4; c++) { const xa = x0 + (x1 - x0) * c / 4, xb = x0 + (x1 - x0) * (c + 1) / 4; front(xa, xb, r2, yt); knob((xa + xb) / 2, (r2 + yt) / 2); }
          break; }
        if (f.k === 'malm4') {   // MALM 4 szuflady: gładkie fronty bez uchwytów, wyżłobienie do chwytania u góry każdej
          B(0, h / 2, -.01, w, h, d - .02); const y0 = .04, y1 = h - .02, n = 4;
          for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n; front(-w / 2 + .01, w / 2 - .01, a, b); B(0, b - .022, d / 2 + .0125, w - .06, .012, .002, mDark); }
          break; }
        { const yb = .08; B(0, (yb + h) / 2, 0, w, h - yb, d); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - .04), yb / 2, sz * (d / 2 - .04), .035, yb, .035);
          legs4(.04, .04, .018); body(yb); own = true; drawers(yb + .02, h - .03, w > 1 ? 4 : 3, w > 1 ? 2 : 1); } break; }
      case 'night': B(0, h / 2, 0, w, h, d); drawers(.25, h - .03, 1); break;
      case 'rtv': if (f.k === 'rtvol') {   // Szafka RTV skandynawska 100: korpus z szufladą i otwartą półką na 4 skośnych nogach
          const yb = .25, t = .018, top = .5, dl = w * .42;
          B(0, top - t / 2, 0, w, t, d); B(0, yb + t / 2, 0, w, t, d); B(-w / 2 + t / 2, (yb + top) / 2, 0, t, top - yb, d); B(w / 2 - t / 2, (yb + top) / 2, 0, t, top - yb, d);
          B(0, (yb + top) / 2, -d / 2 + .005, w - 2 * t, top - yb - 2 * t, .01); B(-w / 2 + t + dl, (yb + top) / 2, 0, t, top - yb - 2 * t, d - .01);   // tył, przegroda
          B(-w / 2 + t + dl / 2, (yb + top) / 2, d / 2 - .01, dl - .006, top - yb - 2 * t - .006, .018); B(-w / 2 + t + dl / 2, top - t - .025, d / 2 + .0005, dl * .35, .012, .002, mDark);   // szuflada z wycięciem
          const ph = .12;
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const ax = sx * (w / 2 - .07), az = sz * (d / 2 - .06), q = P(ax, az), len = yb / Math.cos(ph), g = new THREE.CylinderGeometry(.018, .011, len, 12), m = new THREE.Mesh(g, mSeam);
            const ox = sx * ca, oz = sx * sa, bx = q[0] + ox * yb * Math.tan(ph), bz = q[1] + oz * yb * Math.tan(ph);
            m.position.set((q[0] + bx) / 2, yb / 2, (q[1] + bz) / 2); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(-ox, -oz); m.rotation.x = ph; m.castShadow = true; grp.add(m);
            foot.push({x: bx, y: bz, c: 1, s: 0, hw: .018, hd: .018}); }
          body(yb); own = true; break; }
        { const yb = .1; B(0, (yb + h) / 2, 0, w, h - yb, d); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - .04), yb / 2, sz * (d / 2 - .04), .03, yb, .03);   // na nóżkach 10 cm
        legs4(.04, .04, .016); body(yb); own = true; drawers(yb + .02, h - .03, 1, Math.max(2, Math.round(w / .6))); } break;
      case 'cab': case 'sink': case 'cabcor': case 'hob': {
        // fronty szafki METOD: układ (fr) i styl (fs) – tylko wygląd z zewnątrz
        const cabFronts = (fr, fs) => {
          const g = .004, xL = -w / 2 + g, xR = w / 2 - g, y0 = .1, y1 = h - g, Z = d / 2 + .009;
          const face = (xa, xb, ya, yb) => { const fw = xb - xa - g, fh = yb - ya - g, cx = (xa + xb) / 2, cy = (ya + yb) / 2;
            B(cx, cy, Z, fw, fh, .018);
            if (fs === 1 && fw > .12 && fh > .1) { const r = Math.min(.055, fw * .18, fh * .25);   // ramka (styl klasyczny)
              B(cx, yb - g / 2 - r / 2, Z + .011, fw, r, .006); B(cx, ya + g / 2 + r / 2, Z + .011, fw, r, .006);
              B(xa + g / 2 + r / 2, cy, Z + .011, r, fh - 2 * r, .006); B(xb - g / 2 - r / 2, cy, Z + .011, r, fh - 2 * r, .006); }
            if (fs === 2) { const n = Math.max(2, Math.round(fw / .07)); for (let i = 1; i < n; i++) B(xa + g / 2 + fw * i / n, cy, Z + .009, .004, fh - .01, .002, mSeam); } };   // pionowe frezy
          const drawer = (ya, yb) => { face(xL, xR, ya, yb); B(0, yb - Math.min(.05, (yb - ya) / 3), Z + .02, Math.min(.32, w * .5), .012, .016, mDark); };
          const doors = (ya, yb) => { if (w > .45) { face(xL, 0, ya, yb); face(0, xR, ya, yb); for (const sx of [-1, 1]) B(sx * .035, yb - .11, Z + .02, .012, .14, .016, mDark); }
            else { face(xL, xR, ya, yb); B(xR - .04, yb - .11, Z + .02, .012, .14, .016, mDark); } };
          const H0 = y1 - y0, small = .17;
          if (fr === 1) doors(y0, y1);                                                          // same drzwi
          else if (fr === 2) { const m = y0 + H0 / 2; drawer(y0, m); drawer(m, y1); }           // 2 duże szuflady
          else if (fr === 3) { const a = y1 - small, m = y0 + (a - y0) / 2; drawer(a, y1); drawer(m, a); drawer(y0, m); }   // mała + 2 duże
          else if (fr === 4) { const a = y1 - small, b = a - small, m = y0 + (b - y0) / 2; drawer(a, y1); drawer(b, a); drawer(m, b); drawer(y0, m); }   // 2 małe + 2 duże
          else { drawer(y1 - small, y1); doors(y0, y1 - small); }                               // szuflada + drzwi (domyślnie)
        };
        B(0, h / 2, 0, w, h, d); const top = h + .03; B(0, h + .015, 0, w, .03, d + .01, mSoft);
        if (f.t === 'hob') {   // płyta z 4 palnikami + piekarnik z szybą i uchwytem
          B(0, top + .003, 0, w - .06, .006, d - .08, mDark);
          for (const [bx, bz, r] of [[-w / 4, -d / 4, .09], [w / 4, -d / 4, .07], [-w / 4, d / 4, .07], [w / 4, d / 4, .09]]) { const q = P(bx, bz); cylAt(q[0], top + .008, q[1], r, .006, mSeam); }
          B(0, .52, FZ, w - .08, .38, .006, mDark); handle(0, .76, false); seamH(-w / 2 + .01, w / 2 - .01, .8); seamH(-w / 2 + .01, w / 2 - .01, .2); break;
        }
        if (f.t === 'cab') { cabFronts(f.fr | 0, f.fs | 0); break; }
        seamH(-w / 2 + .01, w / 2 - .01, h - .17); handle(0, h - .1, false); if (w > .45 && f.t !== 'cabcor') seamV(0, .1, h - .19);
        if (f.t === 'sink') { const n = f.nb === 2 ? 2 : 1, iw = (w - .16 - (n - 1) * .04) / n;
          for (let i = 0; i < n; i++) bowl(-w / 2 + .08 + iw / 2 + i * (iw + .04), .04, iw, d - .2, top); tap(0, -d / 2 + .06, top); }
        if (f.t === 'cabcor') { const sx = f.side === 'R' ? -1 : 1;   // ślepa część z lewej (domyślnie) albo z prawej
          seamV(sx * (-w / 2 + .6), .1, h - .19); if (f.cs) { const bw = w - .76, bx = sx * (-w / 2 + .68 + bw / 2); bowl(bx, .04, bw, d - .2, top); tap(bx, -d / 2 + .06, top); } }
        break; }
      case 'cabc88': { // narożna 88×88 w kształcie L: ramię przy tylnej ścianie + ramię boczne; narożnik z lewej albo z prawej
        const sx = f.side === 'R' ? -1 : 1, a = .6, z1 = -d / 2 + a, top = h + .03;
        B(0, h / 2, -d / 2 + a / 2, w, h, a); B(sx * (-w / 2 + a / 2), h / 2, (z1 + d / 2) / 2, a, h, d / 2 - z1);
        B(0, h + .015, -d / 2 + a / 2, w, .03, a + .01, mSoft); B(sx * (-w / 2 + a / 2), h + .015, (z1 + d / 2) / 2, a + .01, .03, d / 2 - z1, mSoft);
        B(sx * (-w / 2 + a + .06), h - .1, z1 + .012, .015, .14, .02, mSeam); B(sx * (-w / 2 + a + .012), h - .1, z1 + .06, .02, .14, .015, mSeam);   // uchwyty drzwi przy narożniku
        if (f.cs) { const cx = sx * (-w / 2 + .36), cz = -d / 2 + .36; bowl(cx, cz, .36, .32, top); tap(sx * (-w / 2 + .14), -d / 2 + .1, top); }
        break; }
      case 'cart': { // wózek kuchenny: kółka, rama, drewniany blat; z lewej 3 zamknięte szuflady (fronty z pionowych desek, uchwyt), z prawej 2 półki z listewek i koszyk
        const p = .03, y0 = .08, yt = h - .04, dv = -w / 2 + w * .57, zf = d / 2 - p / 2;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) L(sx * (w / 2 - .035), sz * (d / 2 - .035), .032, .032);   // na kółkach: autko przejedzie pod dolną ramą (8 cm)
        body(y0); own = true;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = P(sx * (w / 2 - .035), sz * (d / 2 - .035)); cylAt(q[0], .035, q[1], .03, .03, mDark); B(sx * (w / 2 - p / 2), (y0 + yt) / 2, sz * (d / 2 - p / 2), p, yt - y0, p); }
        B(0, h - .02, 0, w + .02, .04, d + .02, mSoft);   // blat
        for (const sz of [-1, 1]) B(dv, (y0 + yt) / 2, sz * (d / 2 - p / 2), p, yt - y0, p);   // słupek między szufladami a półkami
        B(0, y0 + .015, 0, w - .02, .03, d - .02);   // dolna rama
        const xa = -w / 2 + p, xb = dv - p / 2, fh = (yt - y0 - .02) / 3;
        B((xa + xb) / 2, (y0 + yt) / 2, -.005, xb - xa, yt - y0, d - .05);   // skrzynia szuflad
        for (let i = 0; i < 3; i++) { const a = y0 + .02 + i * fh, b = a + fh - .008, cx = (xa + xb) / 2;
          B(cx, (a + b) / 2, d / 2 - .01, xb - xa - .006, b - a, .018);   // front szuflady, równo z ramą
          for (let k = 1; k < 5; k++) B(xa + (xb - xa) * k / 5, (a + b) / 2 - .01, d / 2 + .0005, .004, (b - a) * .72, .002, mSeam);   // pionowe deski
          B(cx, b - .045, d / 2 + .015, (xb - xa) * .42, .014, .02, mSeam); }   // uchwyt
        const sa = dv + p / 2, sb = w / 2 - p, sw = sb - sa;
        for (const y of [yt - .24, yt - .5]) for (let k = 0; k < 5; k++) B((sa + sb) / 2, y, -d / 2 + p + (d - 2 * p) * (k + .5) / 5, sw, .015, (d - 2 * p) / 5 - .012);   // półki z listewek
        B((sa + sb) / 2, y0 + .04, 0, sw, .01, d - 2 * p); B((sa + sb) / 2, y0 + .09, zf, sw, .11, .012); B((sa + sb) / 2, y0 + .09, -zf, sw, .11, .012);   // koszyk
        B((sa + sb) / 2, y0 + .09, d / 2 + .001, sw * .45, .025, .002, mDark);   // uchwyt-wycięcie w koszyku
        break; }
      case 'top': B(0, .885, 0, w, .03, d, mSoft); break;
      case 'dw': case 'wmb': B(0, h / 2, 0, w, h, d); B(0, h + .015, 0, w, .03, d + .01, mSoft); handle(0, h - .1, false); break;
      case 'fridge': B(0, h / 2, 0, w, h, d); seamH(-w / 2 + .01, w / 2 - .01, 1.1); handle(w / 2 - .06, 1.3, true); handle(w / 2 - .06, .9, true); break;
      case 'wm': {   // pralkosuszarka wolnostojąca (w stylu Haier): okrągłe drzwiczki z szybą, panel sterowania u góry
        const discZ = (lx, y, lz, r, t, mat) => { const q = P(lx, lz), m = cylAt(q[0], y, q[1], r, t, mat); m.rotation.order = 'YXZ'; m.rotation.y = rotY; m.rotation.x = Math.PI / 2; return m; };
        const fz = d / 2, pH = .12, pY = h - pH / 2 - .005, dY = (h - pH) / 2 + .02, R0 = Math.min(.21, w * .36);
        B(0, h / 2, 0, w, h, d);
        B(0, pY, fz + .003, w - .016, pH - .01, .006, mSoft);                                    // panel sterowania
        B(-w / 2 + .11, pY, fz + .008, .15, .065, .006, mFurn); B(-w / 2 + .11, pY - .022, fz + .012, .1, .008, .003, mSeam);   // szuflada na proszek z uchwytem
        B(.02, pY, fz + .008, .15, .05, .004, mDark);                                             // wyświetlacz
        for (let i = 0; i < 4; i++) B(-.035 + i * .038, pY - .04, fz + .008, .022, .008, .003, mSeam);   // przyciski
        discZ(w / 2 - .1, pY, fz + .012, .03, .022, mSeam); discZ(w / 2 - .1, pY, fz + .025, .022, .006, mSoft);   // pokrętło programów
        B(0, h - pH - .004, fz + .002, w - .02, .003, .003, mSeam);                              // szczelina pod panelem
        discZ(0, dY, fz + .012, R0, .024, mSeam);                                                 // pierścień drzwiczek
        discZ(0, dY, fz + .022, R0 - .035, .012, mDark);                                          // ciemna szyba
        discZ(0, dY, fz + .027, R0 - .065, .006, mGlass);                                         // wypukłe szkło (odblask)
        B(R0 - .01, dY, fz + .03, .016, .08, .012, mSeam);                                        // uchwyt drzwiczek
        B(-w / 2 + .09, .05, fz + .003, .12, .06, .004, mSoft); break; }                        // klapka filtra
      default: B(0, base + h / 2, 0, w, h, d);
    }
    if (!own && f.t !== 'tv' && !(f.t === 'xbox' && f.host)) L(0, 0, w / 2, d / 2);   // pozostałe meble: cały obrys
  }

  return {grp, clip, foot, over};
}

export function open3D(D) {
  const H = D.H, T0 = D.t;
  // ---------- okno na pełnym ekranie ----------
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#eef0f3;touch-action:none;user-select:none';
  box.innerHTML = `<div style="position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;z-index:2;font:14px system-ui,sans-serif">
    <b style="background:#fff;color:#1f2937;padding:6px 10px;border-radius:8px;border:1px solid #9aa3b0">Widok 3D</b>
    <button data-a="cut" style="padding:8px 12px;border-radius:8px;border:1px solid #9aa3b0;background:#fff;color:#1f2937;font:600 14px system-ui,sans-serif">${D.focus >= 0 ? 'Ściany: obniżone' : 'Ściany: pełne'}</button>
    <button data-a="top" style="padding:8px 12px;border-radius:8px;border:1px solid #9aa3b0;background:#fff;color:#1f2937;font:600 14px system-ui,sans-serif">Z góry</button>
    <button data-a="reset" style="padding:8px 12px;border-radius:8px;border:1px solid #9aa3b0;background:#fff;color:#1f2937;font:600 14px system-ui,sans-serif">Widok ogólny</button>
    <span style="flex:1"></span>
    <button data-a="close" style="padding:8px 14px;border-radius:8px;border:1px solid #007bc0;background:#007bc0;color:#fff;font:600 14px system-ui,sans-serif">Zamknij</button></div>
    <div style="position:absolute;bottom:10px;left:10px;right:10px;text-align:center;font:12px system-ui,sans-serif;color:#4b5563">1 palec: przesuwanie · 2 palce: obrót, przybliżenie, pochylenie</div>`;
  document.body.appendChild(box);
  const renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  box.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef0f3);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.05, 500);

  const {grp, clip} = buildScene(D); scene.add(grp);

  // ---------- światło ----------
  const bb = new THREE.Box3().setFromObject(grp), ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
  const R0 = Math.max(size.x, size.z, 3);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc2, 1.9), new THREE.AmbientLight(0xffffff, .9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.3);
  sun.position.set(ctr.x - R0 * .6, R0 * 1.2, ctr.z - R0 * .9); sun.target.position.copy(ctr);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -R0; sc.right = sc.top = R0; sc.near = .1; sc.far = R0 * 4; sun.shadow.bias = -.0005;
  scene.add(sun, sun.target);

  // ---------- sterowanie kamerą (obrót, przybliżanie, przesuwanie) ----------
  // tryb pokoju: kamera od razu na wybranym pokoju, ściany obniżone
  let fc = ctr.clone(), fR = R0, cut = false;
  if (D.focus >= 0 && D.rooms[D.focus]) { const fl = D.rooms[D.focus].floor, xs = fl.map(p => p[0]), zs = fl.map(p => p[1]);
    fc = new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2); fR = Math.max(2.5, Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)); cut = true; clip.constant = 1.1; }
  const tgt = fc.clone(); tgt.y = 0;
  // na wąskim ekranie (telefon w pionie) kamera odsuwa się dalej, żeby cały pokój mieścił się w kadrze
  const fit = () => { const a = cam.aspect || 1; return a < 1 ? 1 / Math.pow(a, .85) : 1; };
  let th = -Math.PI / 4, ph = .95, rad = fR * 1.35, moved = false;
  const place = () => { ph = Math.max(.05, Math.min(1.53, ph)); rad = Math.max(.8, Math.min(R0 * 5, rad));
    cam.position.set(tgt.x + rad * Math.sin(ph) * Math.sin(th), tgt.y + rad * Math.cos(ph), tgt.z + rad * Math.sin(ph) * Math.cos(th)); cam.lookAt(tgt); };
  // przesunięcie: palec w prawo przesuwa plan w prawo, w dół przybliża dalszą część
  const pan = (dx, dy) => { const k = rad / renderer.domElement.clientHeight * 1.2;
    tgt.x += (-Math.cos(th) * dx - Math.sin(th) * dy) * k; tgt.z += (Math.sin(th) * dx - Math.cos(th) * dy) * k; };
  const pts = new Map(); let last = null, btn = 0, ptype = 'mouse';
  const cv = renderer.domElement;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (_) {} pts.set(e.pointerId, [e.clientX, e.clientY]); btn = e.button; ptype = e.pointerType; last = null; });
  const up = e => { pts.delete(e.pointerId); last = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; moved = true; const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
      // dotyk: jeden palec przesuwa widok; mysz: lewy przycisk obraca, prawy (lub Shift) przesuwa
      if (ptype === 'touch' || btn === 2 || e.shiftKey) pan(dx, dy); else { th -= dx * .006; ph -= dy * .006; }
    } else if (pts.size === 2) {
      // dwa palce: rozsuwanie = przybliżanie, obrót palców po okręgu = obrót widoku, oba palce w górę/dół = pochylenie
      const [p, q] = [...pts.values()], dist = Math.hypot(p[0] - q[0], p[1] - q[1]), mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (last) { let da = ang - last.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        rad *= last.dist / dist; th += da; ph -= (mid[1] - last.mid[1]) * .006; }
      last = {dist, mid, ang};
    }
    place(); draw();
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); moved = true; rad *= Math.exp(e.deltaY * .0012); place(); draw(); }, {passive: false});

  // ---------- przyciski ----------
  const reset = () => { tgt.copy(fc); tgt.y = 0; th = -Math.PI / 4; ph = .95; rad = fR * 1.35 * fit(); place(); draw(); };
  box.addEventListener('click', e => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === 'close') { close(); return; }
    if (a === 'cut') { cut = !cut; clip.constant = cut ? 1.1 : 99; e.target.textContent = cut ? 'Ściany: obniżone' : 'Ściany: pełne'; draw(); }
    if (a === 'top') { th = 0; ph = .05; rad = fR * 1.4 * fit(); tgt.copy(fc); tgt.y = 0; place(); draw(); }
    if (a === 'reset') reset();
  });
  const onKey = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', onKey);

  function resize() { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!moved) { rad = fR * 1.35 * fit(); place(); } draw(); }
  let raf = 0;
  function draw() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; renderer.render(scene, cam); }); }
  const ro = new ResizeObserver(resize); ro.observe(box);
  function close() {
    ro.disconnect(); removeEventListener('keydown', onKey); cancelAnimationFrame(raf);
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    renderer.dispose(); box.remove();
  }
  place(); resize();
}
