// Coordinate dei dati: quelle del gioco (avanti +x, sinistra +y, su +z) con lo zero nel perno
// dell'osso "head" del corpo Blender (G3T.i.piv = dove g3BlBody mette u.head).
// Zone (sl): 0 pelle (k = quanto rosso: labbra, guance; m = cuoio capelluto) · 1 bianco dell'occhio · 2 iride
//            3 pupilla · 4 lucina · 5 sopracciglia · 6 ciglia · 7 capelli/barba (k = ciocche) · 8 elastico
const G3T_DEC = {}, G3T_GEO = new Map();
function g3tB64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
function g3tPiece(k) {
  if (G3T_DEC[k]) return G3T_DEC[k];
  const p = G3T.p[k]; if (!p) return null;
  const u = g3tB64(p.b), n = p.n, t = p.t, ns = p.ns || 0; let o = 0;
  const cut = len => u.slice(o, o += len); // slice: copia allineata
  const q = new Uint16Array(cut(n * 6).buffer), sl = cut(n), ao = cut(n), kk = cut(n), m = p.m ? cut(n) : null;
  const si = ns ? cut(ns * 4) : null, sw = ns ? cut(ns * 4) : null, ix = new Uint16Array(cut(t * 6).buffer);
  const P = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) P[i] = q[i] / 65535 * G3T.s[i % 3] + G3T.q[i % 3];
  return G3T_DEC[k] = { n, t, P, sl, ao, k: kk, m, ns, si, sw, ix };
}
// quanto è lontana la pelle dal centro della testa in una direzione (serve a cappelli, cuffie, passamontagna)
function g3tProf(el, az) {
  const I = G3T.i, E = I.el, na = I.na; let j = 0;
  el = Math.max(E[0], Math.min(E[E.length - 1], el));
  while (j < E.length - 2 && E[j + 1] < el) j++;
  const fe = (el - E[j]) / (E[j + 1] - E[j]), a = ((az / (Math.PI * 2) % 1) + 1) % 1 * na, a0 = Math.floor(a) % na, a1 = (a0 + 1) % na, fa = a - Math.floor(a);
  const r0 = I.prof[j][a0] * (1 - fa) + I.prof[j][a1] * fa, r1 = I.prof[j + 1][a0] * (1 - fa) + I.prof[j + 1][a1] * fa;
  return r0 * (1 - fe) + r1 * fe;
}
function g3tMat() {
  const mk = () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 9, specular: 0x121212, side: THREE.DoubleSide });
  return typeof g3Mat === 'function' ? g3Mat('g3t', mk) : (g3tMat.m || (g3tMat.m = mk()));
}
// dove comincia il cappello (gradi sopra il centro della testa) girando intorno: più alto sulla fronte, più basso sulla nuca
const G3T_HAT = { 3: [16, 11, .1], pol: [17, 10, .12], 7: [17, 12, .2], 8: [13, 9, .13], boss: [15, 8, .1] };
// costruttore di forme: accumula punti, colori e triangoli (tutto in un pezzo solo = un disegno solo)
function g3tAcc() {
  const A = { pos: [], nor: [], col: [], idx: [], n: 0 };
  A.geo = (g, c, m) => { // una forma di THREE (scatola, sfera...) con un colore e una posizione
    if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, o = A.n;
    for (let i = 0; i < P.count; i++) { A.pos.push(P.getX(i), P.getY(i), P.getZ(i)); A.nor.push(N.getX(i), N.getY(i), N.getZ(i)); A.col.push(c.r, c.g, c.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) A.idx.push(g.index.getX(i) + o); else for (let i = 0; i < P.count; i++) A.idx.push(i + o);
    A.n += P.count; g.dispose();
  };
  A.box = (w, d, h, c, x, y, z, rz = 0, ry = 0) => A.geo(new THREE.BoxGeometry(w, d, h), c, new THREE.Matrix4().makeRotationZ(rz).multiply(new THREE.Matrix4().makeRotationY(ry)).setPosition(x, y, z));
  A.sph = (rx, ry, rz, c, x, y, z, seg = 10) => A.geo(new THREE.SphereGeometry(1, seg, Math.max(5, seg - 3)), c, new THREE.Matrix4().makeScale(rx, ry, rz).setPosition(x, y, z));
  // griglia di punti cucita a triangoli (righe[i][j] = [x, y, z], col(i, j)); chiusa = l'ultima colonna si attacca alla prima
  A.grid = (R, col, chiusa) => {
    const nr = R.length, nc = R[0].length, o = A.n, P = [];
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const p = R[i][j], c = col(i, j); A.pos.push(p[0], p[1], p[2]); A.col.push(c.r, c.g, c.b); A.nor.push(0, 0, 0); P.push(p); }
    const tri = [];
    for (let i = 0; i < nr - 1; i++) for (let j = 0; j < (chiusa ? nc : nc - 1); j++) { const j2 = (j + 1) % nc, a = i * nc + j, b = i * nc + j2, c = a + nc, d = b + nc; tri.push(a, b, d, a, d, c); }
    const v = (a, b) => [P[b][0] - P[a][0], P[b][1] - P[a][1], P[b][2] - P[a][2]];
    for (let f = 0; f < tri.length; f += 3) { // normali lisce
      const e1 = v(tri[f], tri[f + 1]), e2 = v(tri[f], tri[f + 2]), nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
      for (let k = 0; k < 3; k++) { const q = (o + tri[f + k]) * 3; A.nor[q] += nx; A.nor[q + 1] += ny; A.nor[q + 2] += nz; }
      A.idx.push(o + tri[f], o + tri[f + 1], o + tri[f + 2]);
    }
    if (chiusa === 2) for (let i = 0; i < nr; i++) for (let k = 0; k < 3; k++) { const a = (o + i * nc) * 3 + k, b = (o + i * nc + nc - 1) * 3 + k, s = A.nor[a] + A.nor[b]; A.nor[a] = A.nor[b] = s; } // cucitura a griglia ripetuta
    for (let i = o; i < o + nr * nc; i++) { const l = Math.hypot(A.nor[i * 3], A.nor[i * 3 + 1], A.nor[i * 3 + 2]) || 1; A.nor[i * 3] /= l; A.nor[i * 3 + 1] /= l; A.nor[i * 3 + 2] /= l; }
    A.n += nr * nc;
  };
  return A;
}
// un punto sopra la pelle: direzione (gradi di alzo, angolo intorno) + quanto sta staccato
function g3tSu(el, az, d) { const C = G3T.i.c, e = el * Math.PI / 180, r = g3tProf(el, az) + d; return [C[0] + Math.cos(az) * Math.cos(e) * r, C[1] + Math.sin(az) * Math.cos(e) * r, C[2] + Math.sin(e) * r]; }
// calotta che segue la testa dal bordo (e0 + e1*cos) fino in cima: d(el, az, t) spessore, col(el, az, t) colore (t = 0 al bordo, 1 in cima)
function g3tCalotta(A, e0, e1, d, col, nr = 9, na = 32, eTop = 90) {
  const R = [], EL = [];
  for (let i = -1; i <= nr; i++) {
    const row = [], t = Math.max(0, i) / nr; EL.push([]);
    for (let j = 0; j < na; j++) {
      const az = j / na * Math.PI * 2, eb = e0 + e1 * Math.cos(az), el = eb + (eTop - eb) * t;
      row.push(g3tSu(el, az, i < 0 ? -.03 : d(el, az, t))); EL[EL.length - 1].push(el); // la prima riga gira in dentro (orlo)
    }
    R.push(row);
  }
  A.grid(R, (i, j) => col(EL[i][j], j / na * Math.PI * 2, Math.max(0, i - 1) / nr), true);
}
// visiera: parte dal bordo davanti del cappello e va in avanti
function g3tVisiera(A, e0, e1, d, lung, c, half = 1.05, giu = .16) {
  const n = 12, r0 = [], r1 = [], r2 = [];
  for (let j = 0; j <= n; j++) {
    const az = -half + 2 * half * j / n, eb = e0 + e1 * Math.cos(az) + 1, p = g3tSu(eb, az, d * .6), k = Math.pow(Math.cos(az / half * Math.PI / 2), .6) * lung;
    r0.push(p); r1.push([p[0] + k * .55, p[1] * 1.04, p[2] - giu * k * .5 + .035]); r2.push([p[0] + k, p[1] * 1.02, p[2] - giu * k]);
  }
  A.grid([r0, r1, r2], () => c, false);
}
// l'aspetto → una chiave corta (le teste uguali condividono la forma)
function g3tKey(L, o) { return [L.pe, L.ca, L.cc, L.oc, L.oo, L.ba, L.ac, L.mc, L.hat || '', o && o.hat || '', L.zombie ? 1 : 0].join(); }
// ── la testa: restituisce { testa: Mesh (rigida, va dentro u.head), collo: BufferGeometry con le ossa (o null) } ──
function g3blTesta(L, opt) {
  const key = g3tKey(L, opt); let G = G3T_GEO.get(key);
  if (!G) { G = g3tBuild(L, opt || {}); G3T_GEO.set(key, G); }
  const testa = new THREE.Mesh(G.testa, g3tMat()); testa.castShadow = true; testa.receiveShadow = true; testa.userData.g3t = true;
  return { testa, collo: G.collo };
}
function g3tBuild(L, opt) {
  const K = h => new THREE.Color(h), I = G3T.i, zom = !!L.zombie;
  const skH = zom ? '#7aa86a' : (PG_SKIN[L.pe] || PG_SKIN[2])[1], haH = (PG_HAIR[L.cc] || PG_HAIR[0])[1], tH = (PG_COL[L.mc] || PG_COL[0])[1];
  const SK = K(skH), LIP = K(skH).lerp(K(zom ? '#3a4a30' : '#b03a48'), .55), HA = K(haH), HAd = K(pgShade(haH, -.22)), BRW = K(pgShade(haH, -.4)), HAl = K(pgShade(haH, .14));
  const T = K(tH), Td = K(pgShade(tH, -.18)), Tl = K(pgShade(tH, .14)), DK = K('#1c1c22'), GOLD = K('#e8c040');
  const ZC = [SK, K(zom ? '#e8e0b0' : '#f4f2ee'), K(zom ? '#d83a3a' : (PG_EYES[L.oc] || PG_EYES[0])[1]), K(zom ? '#7a1010' : '#141014'), K('#ffffff'), BRW, K('#1a1016'), HA, K('#2a2a30')];
  const ac = zom ? 0 : L.ac, hatK = opt.hat || (L.hat === 'pol' ? 'pol' : ac === 3 || ac === 7 || ac === 8 ? ac : null), HT = hatK ? G3T_HAT[hatK] : null;
  const ca = zom ? 6 : L.ca, rasato = ca === 6 || ca === 7, grande = L.oo === 2;
  const A = g3tAcc(), c = new THREE.Color(), C0 = I.c;
  // occhi grandi: una "lente" che ingrandisce l'occhio e le palpebre intorno
  const lente = P => {
    if (!grande) return;
    for (let i = 0; i < P.length; i += 3) for (const e of I.occhi) {
      const dy = P[i + 1] - e.c[1], dz = P[i + 2] - e.c[2], dx = P[i] - e.c[0], r = Math.hypot(dy, dz);
      if (r > .46 || dx < -.3) continue;
      const w = r < .22 ? 1 : (1 - (r - .22) / .24) ** 2 * (3 - 2 * (1 - (r - .22) / .24)), f = .17 * w;
      P[i] += dx * f * .5; P[i + 1] += dy * f; P[i + 2] += dz * f;
    }
  };
  // i capelli sotto il cappello si schiacciano (non lo bucano)
  const sotto = P => {
    if (!HT) return;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] - C0[0], y = P[i + 1] - C0[1], z = P[i + 2] - C0[2], r = Math.hypot(x, y, z), el = Math.asin(z / r) * 180 / Math.PI, az = Math.atan2(y, x), eb = HT[0] + HT[1] * Math.cos(az);
      if (el < eb - 6) continue;
      const lim = g3tProf(el, az) + HT[2] - .045, w = Math.min(1, (el - (eb - 6)) / 6), k = r > lim ? 1 + (lim / r - 1) * w : 1;
      P[i] = C0[0] + x * k; P[i + 1] = C0[1] + y * k; P[i + 2] = C0[2] + z * k;
    }
  };
  const norm = (P, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); const N = g.attributes.normal.array; g.dispose(); return N; };
  const colore = (p, i) => {
    const s = p.sl[i], k = p.k[i] / 255;
    c.copy(ZC[s] || SK);
    if (s === 0) { c.lerp(LIP, k); if (p.m && p.m[i]) c.lerp(HA, (rasato ? .5 : ca === 9 ? 0 : .3) * p.m[i] / 255); }
    else if (s === 7) { if (k < .5) c.lerp(HAd, (.5 - k) * 1.1); else c.lerp(HAl, (k - .5) * 1.1); }
    else if (s === 5) c.lerp(HA, k * .5);
    return c.multiplyScalar(.36 + .64 * p.ao[i] / 255);
  };
  // aggiunge un pezzo fatto in Blender; salta = quali triangoli non disegnare
  const pezzo = (nome, mod, salta) => {
    const p = g3tPiece(nome); if (!p) return null;
    const P = p.P.slice(); if (mod) mod(P);
    const N = norm(P, p.ix), o = A.n;
    for (let i = 0; i < p.n; i++) { A.pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); A.nor.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); colore(p, i); A.col.push(c.r, c.g, c.b); }
    for (let f = 0; f < p.t * 3; f += 3) if (!salta || !salta(p.ix[f], p.ix[f + 1], p.ix[f + 2])) A.idx.push(p.ix[f] + o, p.ix[f + 1] + o, p.ix[f + 2] + o);
    A.n += p.n; return { p, P, N, o };
  };
  // ── faccia, occhi, sopracciglia (il collo che si piega va a parte) ──
  const tp = g3tPiece('testa'), ns = tp.ns;
  const H = pezzo('testa', lente, (a, b, d) => a < ns || b < ns || d < ns);
  let collo = null;
  if (ns && !opt.noCollo) { // il collo: stessi punti della testa (niente fessure), ma legato alle ossa del corpo
    const used = new Map(), pos = [], nor = [], col = [], sk = [], sw = [], idx = [];
    for (let f = 0; f < tp.t * 3; f += 3) {
      const t3 = [tp.ix[f], tp.ix[f + 1], tp.ix[f + 2]]; if (!(t3[0] < ns || t3[1] < ns || t3[2] < ns)) continue;
      for (const v of t3) {
        if (!used.has(v)) {
          used.set(v, pos.length / 3);
          pos.push(H.P[v * 3] + I.piv[0], H.P[v * 3 + 1] + I.piv[1], H.P[v * 3 + 2] + I.piv[2]); nor.push(H.N[v * 3], H.N[v * 3 + 1], H.N[v * 3 + 2]);
          if (ac === 7) { const k = .5 + .5 * tp.ao[v] / 255; col.push(.013 * k, .014 * k, .017 * k); } else col.push(A.col[(H.o + v) * 3], A.col[(H.o + v) * 3 + 1], A.col[(H.o + v) * 3 + 2]); // col passamontagna il collo è coperto
          if (v < ns) for (let j = 0; j < 4; j++) { sk.push(tp.si[v * 4 + j]); sw.push(tp.sw[v * 4 + j] / 255); } else { sk.push(9, 0, 0, 0); sw.push(1, 0, 0, 0); }
        }
        idx.push(used.get(v));
      }
    }
    const SKI = new Uint16Array(sk), SWE = new Float32Array(sw);
    if (typeof g3blHalf === 'function') g3blHalf(SKI, SWE, pos.length / 3); // le stesse mezze ossa del corpo
    collo = new THREE.BufferGeometry();
    collo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); collo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); collo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    collo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SKI, 4)); collo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SWE, 4)); collo.setIndex(idx);
    collo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 11), 14);
  } else if (ns) pezzo('testa', lente, (a, b, d) => !(a < ns || b < ns || d < ns)); // senza ossa: collo rigido insieme alla testa
  pezzo(L.oo === 1 ? 'ciglia_l' : 'ciglia', lente);
  // ── capelli e barba ──
  if (ca !== 9 && ca !== 6 && ac !== 7) pezzo('capelli' + ca, sotto); // sotto il passamontagna niente capelli
  if (L.ba && ac !== 7 && !zom) pezzo('barba' + L.ba);
  // ── accessori ──
  const E = I.occhi, ex = E[0].c[0] + E[0].r, ey = E[0].c[1], ez = E[0].c[2], OR = I.orecchio;
  if (ac === 1 || ac === 2) { // occhiali da sole / da vista
    const fc = ac === 1 ? DK : K('#2a2a30'), lx = Math.max(ex, I.ponte) + .09;
    for (const sY of [1, -1]) {
      const m = new THREE.Matrix4().makeRotationZ(sY * .13).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(lx - .02, sY * (ey + .03), ez - .03);
      if (ac === 1) { const g = new THREE.CylinderGeometry(.33, .33, .035, 16); g.rotateX(Math.PI / 2); g.scale(.8, 1.18, 1); const g2 = g.clone(); A.geo(g, K('#141418'), m); g2.scale(.55, .5, 1.3); g2.translate(.05, .06, 0); A.geo(g2, K('#34343f'), m); }
      else { const g = new THREE.TorusGeometry(.3, .026, 5, 20); g.scale(.82, 1.12, 1); A.geo(g, fc, m); }
      const a0 = new THREE.Vector3(lx - .1, sY * (ey + .36), ez + .04), a1 = new THREE.Vector3(OR[0] + .1, sY * (OR[1] - .2), OR[4] + .02), d = a1.clone().sub(a0), mid = a0.clone().add(a1).multiplyScalar(.5); // stanghetta
      A.box(d.length(), .03, .045, fc, mid.x, mid.y, mid.z, Math.atan2(d.y, d.x), -Math.asin(d.z / d.length()));
    }
    A.box(.035, .22, .04, fc, lx - .01, 0, ez + .03);
  }
  if (hatK === 3) { // cappellino con la visiera (colore della maglia)
    const h = G3T_HAT[3];
    g3tCalotta(A, h[0], h[1], (el) => h[2] + (el > 80 ? .02 : 0), (el, az) => Math.cos(az * 6) > .93 ? Td : T);
    g3tVisiera(A, h[0], h[1], h[2], .95, Td);
    A.sph(.1, .1, .05, Td, C0[0] - .1, 0, I.cima + h[2] + .02, 6);
  } else if (hatK === 'pol') { // berretto da poliziotto
    const h = G3T_HAT.pol, HC = K('#1e2a4a');
    g3tCalotta(A, h[0], h[1], (el, az, t) => h[2] + .3 * Math.sin(Math.min(1, t * 2.2) * Math.PI / 2) * (1 - Math.max(0, t - .55) * 1.6) + (t < .18 ? .02 : 0), (el, az, t) => t < .18 ? DK : HC, 10);
    g3tVisiera(A, h[0], h[1], h[2], .62, DK, .95, .3);
    A.box(.06, .3, .34, GOLD, g3tSu(h[0] + h[1] + 22, 0, .34)[0], 0, g3tSu(h[0] + h[1] + 22, 0, .3)[2]);
  } else if (hatK === 7) { // casco tattico con gli occhiali sopra e il passamontagna
    const h = G3T_HAT[7], HL = K('#3e4434'), HLd = K('#2c3026'), MK = K('#1e2024');
    // passamontagna: la pelle stessa spostata un filo in fuori, tranne la fessura degli occhi
    const o = A.n, fess = v => H.P[v * 3] > 1.25 && Math.abs(H.P[v * 3 + 1]) < .84 && H.P[v * 3 + 2] > ez - .2 && H.P[v * 3 + 2] < ez + .27;
    for (let i = 0; i < tp.n; i++) { const d = tp.sl[i] === 0 ? .05 : -.2, k = .5 + .5 * tp.ao[i] / 255; A.pos.push(H.P[i * 3] + H.N[i * 3] * d, H.P[i * 3 + 1] + H.N[i * 3 + 1] * d, H.P[i * 3 + 2] + H.N[i * 3 + 2] * d); A.nor.push(H.N[i * 3], H.N[i * 3 + 1], H.N[i * 3 + 2]); A.col.push(MK.r * k, MK.g * k, MK.b * k); }
    for (let f = 0; f < tp.t * 3; f += 3) { const a = tp.ix[f], b = tp.ix[f + 1], d = tp.ix[f + 2]; if (a < ns || b < ns || d < ns || tp.sl[a] !== 0 || tp.sl[b] !== 0 || tp.sl[d] !== 0 || fess(a) || fess(b) || fess(d)) continue; A.idx.push(o + a, o + b, o + d); }
    A.n += tp.n;
    g3tCalotta(A, h[0], h[1], (el, az, t) => h[2] + (t < .12 ? .05 : 0) + (Math.cos(az) < -.3 && t < .3 ? .05 : 0), (el, az, t) => t < .12 ? HLd : HL, 9);
    A.sph(.15, .15, .1, HL, C0[0] - .1, 0, I.cima + h[2] + .03, 6);
    const ge = h[0] + h[1] + 13, band = [[], []]; // la fascia e le lenti degli occhiali sul casco
    for (let j = 0; j <= 32; j++) { const az = j / 32 * Math.PI * 2, eb = h[0] + h[1] * Math.cos(az) + 11 + 2 * Math.cos(az); band[0].push(g3tSu(eb - 3, az, h[2] + .05)); band[1].push(g3tSu(eb + 3, az, h[2] + .05)); }
    A.grid(band, () => MK, 2);
    for (const sY of [1, -1]) { const p = g3tSu(ge, sY * .27, h[2] + .12); A.box(.16, .46, .32, MK, p[0], p[1], p[2], sY * .27, -.5); A.box(.05, .36, .22, K('#5a7a8a'), p[0] + .09, p[1] + sY * .02, p[2] + .05, sY * .27, -.5); }
  } else if (hatK === 8) { // berretto di lana col risvolto e il pon pon
    const h = G3T_HAT[8];
    g3tCalotta(A, h[0], h[1], (el, az, t) => h[2] + (t > .85 ? .05 : 0), (el, az) => Math.sin(az * 16) > .1 ? T : Td, 9);
    g3tCalotta(A, h[0] - 1, h[1], () => h[2] + .08, () => Td, 2, 32, 0); // il risvolto (una fascia più spessa in basso)
    A.sph(.3, .3, .27, Tl, C0[0] - .12, 0, I.cima + h[2] + .22, 8);
  } else if (hatK === 'boss') g3tBoss(A, K);
  if (ac === 5) { // cuffie: archetto sopra la testa e padiglioni sulle orecchie
    const R = [[], [], []], cz = OR[2] + .1;
    for (let j = 0; j <= 20; j++) { const t = j / 20 * Math.PI, y = Math.cos(t), z = Math.sin(t), el = Math.atan2(cz + z * 2 - C0[2], Math.abs(y) * 1.3 + .001) * 180 / Math.PI; const az = y >= 0 ? Math.PI / 2 : -Math.PI / 2;
      const base = g3tSu(Math.max(5, Math.min(90, 90 * z)), az, .09 + (hatK ? G3T_HAT[hatK][2] : ca === 9 || rasato ? 0 : .12)); for (let k = 0; k < 3; k++) R[k].push([OR[0] - .12 + k * .12 - .05, base[1], Math.max(base[2], cz)]); }
    A.grid(R, () => DK, false);
    for (const sY of [1, -1]) { const g = new THREE.CylinderGeometry(.46, .5, .26, 14); A.geo(g, DK, new THREE.Matrix4().makeScale(.85, 1, 1.05).setPosition(OR[0] - .02, sY * (OR[1] + .04), OR[2] + .08)); const g2 = new THREE.CylinderGeometry(.3, .3, .06, 12); A.geo(g2, K('#e8343a'), new THREE.Matrix4().setPosition(OR[0] - .02, sY * (OR[1] + .19), OR[2] + .08)); }
  }
  if (ac === 6) for (const sY of [1, -1]) A.sph(.075, .075, .075, GOLD, OR[0] + .12, sY * (OR[1] - .12), OR[3] + .0, 7); // orecchini
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
  g.setIndex(A.n < 65536 ? new THREE.Uint16BufferAttribute(A.idx, 1) : new THREE.Uint32BufferAttribute(A.idx, 1));
  g.computeBoundingSphere();
  return { testa: g, collo };
}
// il cappello del Barone (cilindro basso con la fascia rossa): si chiede con g3blTesta(L, { hat: 'boss' })
function g3tBoss(A, K) {
  const h = G3T_HAT.boss, BK = K('#1a1a1a'), RD = K('#c8343a'), I = G3T.i, R = [], COL = [];
  const ring = (z, k, c, eRef) => { const row = []; for (let j = 0; j < 32; j++) { const az = j / 32 * Math.PI * 2, p = g3tSu(h[0] + h[1] * Math.cos(az) + eRef, az, h[2]); row.push([I.c[0] - .05 + (p[0] - I.c[0] + .05) * k, p[1] * k, z == null ? p[2] : z]); } R.push(row); COL.push(c); };
  const zt = I.cima + 1.0;
  ring(null, 1.7, BK, -2); ring(null, 1.1, BK, 0); ring(null, 1.12, RD, 3); ring(null, 1.1, RD, 14); ring(null, 1.1, BK, 15); ring(zt, 1.06, BK, 22); ring(zt + .02, .5, BK, 22); ring(zt + .02, .01, BK, 22);
  A.grid(R, (i) => COL[i], true);
  const B = [[], []]; for (let j = 0; j < 32; j++) { const az = j / 32 * Math.PI * 2, p = g3tSu(h[0] + h[1] * Math.cos(az) - 2, az, h[2]); B[0].push([I.c[0] - .05 + (p[0] - I.c[0] + .05) * 1.7, p[1] * 1.7, p[2] - .05]); B[1].push([p[0], p[1], p[2] - .05]); }
  A.grid(B, () => BK, true); // sotto la tesa
}
// il cappello del Barone messo dopo, su una testa già fatta (lo chiama g3BossHat del gioco)
function g3tBossMetti(head) {
  const A = g3tAcc(); g3tBoss(A, h => new THREE.Color(h));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3)); g.setIndex(A.idx);
  const m = new THREE.Mesh(g, g3tMat()); m.castShadow = true; m.scale.setScalar(1 / (head.scale.x || 1)); head.add(m); return m;
}
// ── aggancio al corpo Blender del gioco: da chiamare in g3BlBody subito dopo mesh.bind(...) ──
// toglie la testa vecchia da u.head, mette quella nuova e lega il collo alle ossa del corpo
function g3blTestaMetti(root, L, mesh, opt) {
  const u = root.userData, T = g3blTesta(L, opt);
  for (const ch of [...u.head.children]) u.head.remove(ch);
  T.testa.scale.setScalar(1 / (u.head.scale.x || 1)); // i dati sono in unità del gioco: tolgo la scala di u.head (.9)
  u.head.add(T.testa);
  if (T.collo && mesh && mesh.skeleton) {
    const n = new THREE.SkinnedMesh(T.collo, typeof g3blMat === 'function' ? g3blMat() : g3tMat()); n.castShadow = true; n.receiveShadow = true;
    root.add(n); n.bind(mesh.skeleton, mesh.bindMatrix); n.boundingSphere = mesh.boundingSphere; n.boundingBox = mesh.boundingBox;
    u.collo = n;
  }
  u.testa3d = T.testa;
  return T;
}
// il collo del corpo sopra il colletto rientra dentro la testa nuova (sostituisce g3blNeck in g3blBase)
function g3blNeckT(pos, o, n) {
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = o; i < o + n; i++) {
    const z = pos[i * 3 + 2]; if (z <= 18.75) continue;
    const t = ss(19.15, 19.45, z), xm = 1.08 - .06 * t, x = pos[i * 3];
    if (x > xm) pos[i * 3] = xm + (x - xm) * (1 - t) * (1 - t);
    const k = .08 * ss(18.75, 19.0, z) + .22 * t;
    pos[i * 3] = .42 + (pos[i * 3] - .42) * (1 - k); pos[i * 3 + 1] *= 1 - k;
  }
}
