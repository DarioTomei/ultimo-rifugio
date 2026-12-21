// ════════════════════════════════════════════════════════════════════════════
//  ARMI 3D NUOVE — tutte le armi del gioco rifatte in 3D, una per una.
//  Stesse regole dei modelli vecchi (g3GunModel): davanti = +x (la canna),
//  su = +z, sinistra = +y, il punto (0,0,0) è dove la mano destra stringe.
//  Usa solo il THREE globale. Si usa così:  const m = g3Arma3D('assalto', mods)
//  m.userData = { a3d:1, canna:[x,y,z], mano2:[x,y,z], tipo, parti:{...} }
//  I pezzi che si muovono sono gruppi con un nome: 'carrello', 'pompa',
//  'caricatore', 'tamburo', 'otturatore', 'spin' (+ 'flash' per la fiammata).
// ════════════════════════════════════════════════════════════════════════════
const A3D = (() => {
  const T = THREE, PI = Math.PI;
  // ── materiali: quelli del gioco se ci sono (g3Pho / g3Lam / g3Mat), se no fatti qui ──
  const MC = new Map();
  const mat = (key, mk) => typeof g3Mat === 'function' ? g3Mat('a3d' + key, mk) : (MC.get(key) || (MC.set(key, mk()), MC.get(key)));
  const pho = (hex, sh = 60, o = {}) => typeof g3Pho === 'function' ? g3Pho(hex, sh, o) : mat('P' + hex + sh + JSON.stringify(o), () => new T.MeshPhongMaterial(Object.assign({ color: hex, shininess: sh, specular: 0x444444 }, o)));
  const lam = (hex, o = {}) => typeof g3Lam === 'function' ? g3Lam(hex, o) : mat('L' + hex + JSON.stringify(o), () => new T.MeshLambertMaterial(Object.assign({ color: hex }, o)));
  const COL = { blk: '#353941', grey: '#5a616b', steel: '#a9b1bb', tan: '#b59b6d', olive: '#5b6742', red: '#a92b2b', gold: '#d9a930' };
  const scuro = (hex, k) => { const c = new T.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };
  function materiali(col, mods) {
    let tint = null; try { tint = mods && mods.skin && typeof SKINS !== 'undefined' && SKINS[mods.skin] && SKINS[mods.skin][2] || null; } catch (e) { }
    const lux = mods && (mods.skin === 'oro' || mods.skin === 'diamante') || col === 'gold';
    const body = tint || COL[col] || col || COL.blk;
    const chiaro = col === 'tan' || col === 'olive' || col === 'red';
    return {
      tint, lux, body,
      met: pho(body, lux ? 150 : 70, lux ? { specular: 0xfff0c0 } : {}), // il metallo del corpo
      met2: pho(scuro(body, .78), lux ? 140 : 60, lux ? { specular: 0xfff0c0 } : {}),
      poly: tint ? pho(scuro(tint, .86), 40) : chiaro ? lam(body) : lam('#2c3036'), // la plastica
      poly2: tint ? pho(scuro(tint, .7), 30) : chiaro ? lam(scuro(body, .8)) : lam('#1e2126'),
      dark: pho('#22252a', 50), nero: lam('#0d0e10'), steel: pho('#b9c1c9', 120, { specular: 0xffffff }), ferro: pho('#6d737c', 90),
      wood: pho('#7d4a25', 26, { specular: 0x2a1a0c }), woodD: pho('#5e3517', 22, { specular: 0x201208 }), woodL: pho('#a8693a', 26, { specular: 0x2a1a0c }),
      gomma: lam('#15161a'), brass: pho('#d2a640', 110, { specular: 0xfff0b0 }), oro: pho('#e6b62e', 160, { specular: 0xfff0b0 }),
      glass: mat('glass', () => new T.MeshPhongMaterial({ color: 0x2f6aa0, shininess: 220, specular: 0xffffff, emissive: 0x08182c })),
      glassR: mat('glassR', () => new T.MeshPhongMaterial({ color: 0x7a3030, shininess: 220, specular: 0xffffff, emissive: 0x300808 })), lente: mat('lente', () => new T.MeshPhongMaterial({ color: 0x141c26, shininess: 240, specular: 0xaaccff })),
      rosso: mat('rosso', () => new T.MeshBasicMaterial({ color: 0xff2a2a })), luce: mat('luce', () => new T.MeshBasicMaterial({ color: 0xfff6d0 })),
      verde: lam('#4b5537'), verde2: lam('#3a4329'), rossoV: pho('#b02a26', 60), giallo: lam('#e8c030'), arancio: lam('#e8742a'), avorio: pho('#f0e6cc', 60),
    };
  }

  // ── geometrie di base (tutte tornano una BufferGeometry già al suo posto) ──
  const nonIdx = g => { const o = g.index ? g.toNonIndexed() : g; if (!o.attributes.normal) o.computeVertexNormals(); for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); return o; };
  function unisci(L) {
    let n = 0; for (const g of L) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let k = 0;
    for (const g of L) { pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); k += g.attributes.position.count; }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); return G;
  }
  // lastra: un profilo visto di lato (punti [x,z]) spesso w, con gli spigoli smussati
  function lastra(pts, w, bev = .08, y = 0, buchi) {
    const sh = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    if (buchi) for (const h of buchi) sh.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
    bev = Math.max(0, Math.min(bev, w * .45));
    const g = new T.ExtrudeGeometry(sh, { depth: w - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 1, steps: 1, curveSegments: 1 });
    g.rotateX(PI / 2); g.translate(0, y + w / 2 - bev, 0);
    return nonIdx(g);
  }
  // scatola da x0 a x1, larga w, da z0 a z1 (bev = spigoli smussati)
  function box(x0, x1, w, z0, z1, y = 0, bev = 0) {
    if (bev > 0) return lastra([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], w, bev, y);
    const g = new T.BoxGeometry(Math.abs(x1 - x0), w, Math.abs(z1 - z0)); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return nonIdx(g);
  }
  // tornio: profilo [x, raggio] che gira intorno all'asse x (all'altezza z, spostato di y). Spigoli vivi fra un tratto e l'altro.
  function tornio(pts, y = 0, z = 0, seg = 12, tappi = true) {
    const P = [], N = [], A = pts.slice();
    if (tappi) { if (A[0][1] > 1e-4) A.unshift([A[0][0], 0]); if (A[A.length - 1][1] > 1e-4) A.push([A[A.length - 1][0], 0]); }
    const tri = (a, b, c, na, nb, nc) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      if (fx * (na[0] + nb[0] + nc[0]) + fy * (na[1] + nb[1] + nc[1]) + fz * (na[2] + nb[2] + nc[2]) < 0) { P.push(...a, ...c, ...b); N.push(...na, ...nc, ...nb); } else { P.push(...a, ...b, ...c); N.push(...na, ...nb, ...nc); }
    };
    for (let i = 0; i + 1 < A.length; i++) {
      const [x0, r0] = A[i], [x1, r1] = A[i + 1], dx = x1 - x0, dr = r1 - r0, len = Math.hypot(dx, dr); if (len < 1e-6) continue;
      const nx = -dr / len, nr = dx / len;
      for (let s = 0; s < seg; s++) {
        const a0 = s / seg * PI * 2, a1 = (s + 1) / seg * PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        const pa = [x0, r0 * c0, r0 * s0], pb = [x1, r1 * c0, r1 * s0], pc = [x1, r1 * c1, r1 * s1], pd = [x0, r0 * c1, r0 * s1], n0 = [nx, nr * c0, nr * s0], n1 = [nx, nr * c1, nr * s1];
        if (r1 > 1e-5) tri(pa, pb, pc, n0, n0, n1);
        if (r0 > 1e-5) tri(pa, pc, pd, n0, n1, n1);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.translate(0, y, z); return g;
  }
  const cil = (x0, x1, r, y = 0, z = 0, seg = 12, r1) => tornio([[x0, r], [x1, r1 == null ? r : r1]], y, z, seg);
  // lo stesso ma con l'asse lungo y (da y0 a y1) o lungo z (da z0 a z1)
  const cilY = (y0, y1, r, x = 0, z = 0, seg = 12, r1) => { const g = tornio([[y0, r], [y1, r1 == null ? r : r1]], 0, 0, seg); g.rotateZ(PI / 2); g.translate(x, 0, z); return g; };
  const cilZ = (z0, z1, r, x = 0, y = 0, seg = 12, r1) => { const g = tornio([[z0, r], [z1, r1 == null ? r : r1]], 0, 0, seg); g.rotateY(-PI / 2); g.translate(x, y, 0); return g; };
  const tornioY = (pts, x = 0, z = 0, seg = 12) => { const g = tornio(pts, 0, 0, seg); g.rotateZ(PI / 2); g.translate(x, 0, z); return g; };
  const tornioZ = (pts, x = 0, y = 0, seg = 12) => { const g = tornio(pts, 0, 0, seg); g.rotateY(-PI / 2); g.translate(x, y, 0); return g; };
  // pelle: una forma tonda che cambia lungo x. Ogni sezione: [x, z del centro, mezza larghezza, mezza altezza, (quadratura), (y del centro)]
  function pelle(S, seg = 14, e0 = 2.6) {
    const P = [], idx = [], nS = S.length;
    for (const s of S) { const e = 2 / (s[4] || e0); for (let i = 0; i < seg; i++) { const a = i / seg * PI * 2, c = Math.cos(a), si = Math.sin(a); P.push(s[0], (s[5] || 0) + s[2] * Math.sign(c) * Math.abs(c) ** e, s[1] + s[3] * Math.sign(si) * Math.abs(si) ** e); } }
    const fw = S[1][0] >= S[0][0];
    for (let j = 0; j + 1 < nS; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; if (fw) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals(); g = g.toNonIndexed();
    const C = [];
    for (const [j, flip] of [[0, !fw], [nS - 1, fw]]) { // i tappi
      const s = S[j], o = j * seg * 3, cx = s[0], cy = s[5] || 0, cz = s[1];
      for (let i = 0; i < seg; i++) { const a = o + i * 3, b = o + (i + 1) % seg * 3; const pa = [P[a], P[a + 1], P[a + 2]], pb = [P[b], P[b + 1], P[b + 2]]; if (flip) C.push(cx, cy, cz, ...pa, ...pb); else C.push(cx, cy, cz, ...pb, ...pa); }
    }
    const gc = new T.BufferGeometry(); gc.setAttribute('position', new T.Float32BufferAttribute(C, 3)); gc.computeVertexNormals();
    return unisci([g, gc]);
  }
  // gira una geometria intorno a un asse che passa per (px,py,pz)
  function gira(g, asse, ang, px = 0, py = 0, pz = 0) { g.translate(-px, -py, -pz); if (asse === 'x') g.rotateX(ang); else if (asse === 'y') g.rotateY(ang); else g.rotateZ(ang); g.translate(px, py, pz); return g; }
  const sposta = (g, x, y, z) => { g.translate(x, y, z); return g; };
  const scala = (g, x, y, z) => { g.scale(x, y, z); return g; };
  const sfera = (r, x, y, z, w = 10, h = 7) => { const g = new T.SphereGeometry(r, w, h); g.rotateX(PI / 2); g.translate(x, y, z); return nonIdx(g); };
  const arco = (cx, cz, r, a0, a1, n = 6, rz) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * (rz || r)]); } return o; };
  // un'asta tonda da un punto all'altro (gambe del bipiede, calci di filo, maniglie)
  function asta(a, b, r, seg = 8, r1) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = tornio([[0, r], [L, r1 == null ? r : r1]], 0, 0, seg);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.normalize())); g.translate(a[0], a[1], a[2]); return g;
  }

  // ── il costruttore: si aggiungono pezzi (materiale + geometrie), alla fine diventano poche mesh ──
  class Arma {
    constructor() { this.P = { '': [] }; this.cur = ''; this.def = {}; this.canna = [6, 0, .7]; this.mano2 = null; this.pt = {}; }
    a(m, ...G) { for (const g of G) if (g) this.P[this.cur].push([m, g]); return this; }
    // un pezzo che si muove: nome, perno [x,y,z], corsa [dx,dy,dz] (quanto si sposta al massimo)
    parte(nome, o, corsa, fn, mano) { const p = this.cur; this.cur = nome; this.P[nome] = this.P[nome] || []; this.def[nome] = { o: o || [0, 0, 0], corsa: corsa || [0, 0, 0] }; if (mano) this.def[nome].mano = 1; fn(); this.cur = p; return this; }
    fine(ud = {}) {
      const root = new T.Group();
      for (const nome of Object.keys(this.P)) {
        const by = new Map(); for (const [m, g] of this.P[nome]) { let a = by.get(m); if (!a) by.set(m, a = []); a.push(g); }
        let par = root, o = [0, 0, 0];
        if (nome) { par = new T.Group(); par.name = nome; o = this.def[nome].o; par.position.set(o[0], o[1], o[2]); root.add(par); }
        for (const [m, L] of by) { const G = unisci(L); if (nome) G.translate(-o[0], -o[1], -o[2]); G.computeBoundingSphere(); const me = new T.Mesh(G, m); me.castShadow = !m.transparent; me.receiveShadow = true; par.add(me); }
      }
      root.userData = Object.assign({ a3d: 1, canna: this.canna.slice(), mano2: this.mano2 ? this.mano2.slice() : null, parti: this.def }, ud);
      return root;
    }
  }
  // ── pezzi che servono a tante armi ──
  // impugnatura a pistola: parte da (x,0,0) e scende inclinata all'indietro
  function impugna(b, m, x = -.4, len = 3, ang = .3, w = 1.05, m2) {
    const p = [[.66, .1], [.68, -.45], [.57, -.72], [.66, -1.25], [.56, -1.55], [.63, -len + .15], [.5, -len], [-.62, -len - .06], [-.74, -len + .3], [-.7, -1.5], [-.8, -.55], [-1.0, .1]];
    b.a(m, sposta(gira(lastra(p, w, .22), 'y', ang), x, 0, 0));
    if (m2) { // le guancette zigrinate
      const q = [[.36, -.35], [.3, -len + .45], [-.45, -len + .4], [-.5, -.4]];
      b.a(m2, sposta(gira(lastra(q, w + .05, .03), 'y', ang), x, 0, 0));
    }
  }
  // il grilletto con la sua guardia (x = dove comincia, z = sotto il corpo)
  function grilletto(b, m, mg, x = -.2, z = -.3, lung = 2, alt = 1.05) {
    const o = [[x - .25, z + .15], [x + lung, z + .15], [x + lung + .05, z - alt * .5], [x + lung - .38, z - alt], [x + .1, z - alt], [x - .25, z - alt * .7]];
    const i = [[x - .1, z - .02], [x + lung - .14, z - .02], [x + lung - .1, z - alt * .46], [x + lung - .46, z - alt + .15], [x + .16, z - alt + .15], [x - .1, z - alt * .65]];
    b.a(m, lastra(o, .34, .06, 0, [i]));
    b.a(mg, lastra([[x + .72, z], [x + .98, z], [x + .85, z - .42], [x + .96, z - .8], [x + .8, z - .84], [x + .62, z - .4]], .17, .04));
  }
  // rotaia con i denti (per mirini e accessori). giu = 1: sotto la canna
  function rotaia(b, m, x0, x1, z, w = .62, h = .3, y = 0, giu) {
    const s = giu ? -1 : 1;
    b.a(m, box(x0, x1, w * .72, z, z + s * h * .5, y));
    for (let x = x0 + .08; x + .24 <= x1; x += .42) b.a(m, box(x, x + .24, w, z + s * h * .35, z + s * h, y));
  }
  // la canna: tubo con la bocca scura
  function canna(b, m, nero, x0, x1, r, z, seg = 12, r1) {
    r1 = r1 == null ? r : r1;
    b.a(m, tornio([[x0, r], [x1, r1], [x1, r1 * .55], [x1 - .25, r1 * .55]], 0, z, seg, false));
    b.a(nero, tornio([[x1 - .25, r1 * .56], [x1 - .25, 0]], 0, z, seg, false));
  }
  // spegnifiamma a gabbia
  function spegni(b, m, nero, x, z, r = .36, len = 1.1) {
    b.a(m, tornio([[x, r * .8], [x + .15, r], [x + len - .12, r], [x + len, r * .85], [x + len, r * .5], [x + len - .3, r * .5]], 0, z, 10, false));
    b.a(nero, tornio([[x + len - .3, r * .51], [x + len - .3, 0]], 0, z, 10, false));
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + .3; b.a(nero, gira(box(x + .3, x + len - .22, .12, r - .03, r + .012, 0), 'x', a, 0, 0, 0).translate(0, 0, z)); }
  }
  // freno di bocca grosso (cecchini): scatola con le feritoie
  function freno(b, m, nero, x, z, len = 1.8, w = 1.0, h = .8) {
    b.a(m, box(x, x + len, w, z - h / 2, z + h / 2, 0, .12));
    const n = Math.max(2, Math.round(len / .65));
    for (let i = 0; i < n; i++) { const x0 = x + .28 + i * (len - .4) / n; b.a(nero, box(x0, x0 + .26, w + .03, z - h * .28, z + h * .28)); }
    b.a(nero, tornio([[x + len + .012, h * .22], [x + len + .012, 0]], 0, z, 10, false));
  }
  // silenziatore
  function silenz(b, m, m2, nero, x, z, len = 4, r = .5) {
    b.a(m, tornio([[x, r * .7], [x + .12, r], [x + len - .12, r], [x + len, r * .8], [x + len, r * .34], [x + len - .2, r * .34]], 0, z, 14, false));
    b.a(nero, tornio([[x + len - .2, r * .35], [x + len - .2, 0]], 0, z, 10, false));
    for (const k of [.12, .2, .82, .9]) b.a(m2, cil(x + len * k, x + len * k + .1, r + .025, 0, z, 14));
  }
  // cannocchiale: x = dove comincia (l'occhio), z = altezza dell'asse, zb = dove appoggiano gli attacchi
  function ottica(b, M, x, len, z, r = .5, zb = 1.3) {
    const R = r * 1.42, Ro = r * 1.28, xs = x + len * .47;
    b.a(M.dark, tornio([[x + .12, Ro * .82], [x, Ro * .82], [x, Ro], [x + 1.0, Ro], [x + 1.35, r], [xs - .55, r], [xs - .55, r * 1.28], [xs + .55, r * 1.28], [xs + .55, r], [x + len - 2.0, r], [x + len - 1.5, R], [x + len, R], [x + len, R * .86], [x + len - .25, R * .86]], 0, z, 16, false));
    b.a(M.glass, tornio([[x + len - .25, R * .87], [x + len - .25, 0]], 0, z, 16, false));
    b.a(M.lente, tornio([[x + .12, 0], [x + .12, Ro * .83]], 0, z, 16, false));
    b.a(M.dark, cilZ(z + r, z + r * 1.28 + .55, .3, xs, 0, 10), cilY(-r * 1.28 - .5, r * 1.28 + .12, .28, xs, z, 10)); // le torrette
    b.a(M.ferro, cilZ(z + r * 1.28 + .55, z + r * 1.28 + .62, .24, xs, 0, 10));
    for (const k of [.27, .72]) { const xa = x + len * k; b.a(M.dark, cil(xa - .2, xa + .2, r + .1, 0, z, 16), box(xa - .2, xa + .2, .5, zb, z - r + .05), box(xa - .32, xa + .32, .78, zb, zb + .22)); } // gli anelli
  }
  // mirino a punto rosso (piccolo, col vetro)
  function puntoRosso(b, M, x, z) {
    b.a(M.dark, box(x - .1, x + 1.5, .78, z, z + .22, 0, .05), lastra([[x, z + .2], [x + 1.4, z + .2], [x + 1.4, z + .5], [x + 1.25, z + 1.15], [x + .95, z + 1.15], [x + .95, z + .5], [x + .45, z + .42], [x, z + .42]], .78, .08, 0));
    b.a(M.nero, box(x + .93, x + 1.42, .56, z + .5, z + 1.02)); b.a(M.lente, box(x + .9, x + .94, .56, z + .5, z + 1.02)); b.a(M.glass, box(x + 1.41, x + 1.45, .56, z + .5, z + 1.02));
  }
  // caricatore curvo (kalashnikov, fucili d'assalto): punto in alto al centro, lunghezza, profondità, curva
  function profCurvo(x, z, lung, prof = 1.15, curva = .5, inc = .08, n = 5) {
    const F = [], B = []; let px = x, pz = z;
    for (let i = 0; i <= n; i++) { const th = inc + curva * i / n, c = Math.cos(th), s = Math.sin(th); F.push([px + c * prof / 2, pz + s * prof / 2]); B.push([px - c * prof / 2, pz - s * prof / 2]); px += Math.sin(th + curva / n / 2) * lung / n; pz -= Math.cos(th + curva / n / 2) * lung / n; }
    return F.concat(B.reverse());
  }
  function caricCurvo(b, m, m2, x, z, lung, prof = 1.15, curva = .5, inc = .08, w = .62) {
    const p = profCurvo(x, z, lung, prof, curva, inc), n = p.length / 2;
    b.a(m, lastra(p, w, .1));
    b.a(m2, lastra([p[n - 2], p[n - 1], p[n], p[n + 1]].map((q, i) => [q[0], q[1] - (i === 1 || i === 2 ? .12 : 0)]), w + .12, .06)); // il fondello
    for (const i of [1, 3]) if (i + 1 < n - 1) b.a(m2, lastra([p[i], [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2], [(p[2 * n - 1 - i][0] + p[2 * n - 2 - i][0]) / 2, (p[2 * n - 1 - i][1] + p[2 * n - 2 - i][1]) / 2], p[2 * n - 1 - i]], w + .04, .02)); // le costole
  }
  // bipiede: due gambe aperte che scendono da (x,z)
  function bipiede(b, m, m2, x, z, len = 4, av = .25, ap = .5) {
    b.a(m, box(x - .35, x + .35, .9, z - .3, z + .1, 0, .08));
    for (const s of [-1, 1]) {
      const a = [x, s * .35, z - .2], e = [x + av * len, s * (.35 + ap * len * .55), z - len];
      b.a(m, asta(a, e, .16, 8, .13)); b.a(m2, asta([e[0] - av * .5, e[1] - s * ap * .28, e[2] + .5], [e[0] + av * .08, e[1] + s * ap * .05, e[2] - .08], .2, 8));
    }
  }
  // vite o perno che si vede sui due lati
  const perno = (b, m, x, z, w, r = .1) => b.a(m, cilY(-w / 2 - .02, w / 2 + .02, r, x, z, 8));
  // tacca di mira e mirino semplici
  function mire(b, m, xa, xp, z, w = .7, h = .25) {
    b.a(m, box(xa - .12, xa + .12, .16, z, z + h + .03)); // davanti
    for (const s of [-1, 1]) b.a(m, box(xp - .15, xp + .15, w * .32, z, z + h, s * w * .34));
    b.a(m, box(xp - .15, xp + .15, w, z, z + h * .4));
  }
  // ── PISTOLE ──
  // il fusto con l'impugnatura (un pezzo solo): xf = fin dove arriva davanti, zt = sopra
  function profFusto(xf, zt, len = 3.1, back = .95, gw = 1.7, dz = .28) {
    const f = .4;
    return [[-1.6, zt], [xf, zt], [xf, zt - .45], [xf - .3, -dz], [2.0, -dz], [1.9, -.38], [f, -.38], [f - back * .33, -len * .33], [f - back * .66, -len * .66], [f - back, -len],
    [f - back - gw, -len - .1], [f - back * .7 - gw + .1, -len * .62], [f - back * .35 - gw + .22, -len * .3], [-1.45, -.25], [-1.85, .08], [-1.85, .3]];
  }
  // la guancetta sull'impugnatura (stessa inclinazione del fusto)
  function guancia(len = 3.1, back = .95, gw = 1.7) {
    const f = .4, a = .22;
    return [[f - back * .2 - a, -len * .2], [f - back * .9 - a, -len * .9], [f - back * .9 - gw + a + .15, -len * .93], [f - back * .5 - gw + a + .2, -len * .5], [f - back * .2 - gw + a + .3, -len * .2]];
  }
  function fondello(b, m, len, back, gw, extra = 0) { // il caricatore: si vede il fondo (e tutto quando lo togli)
    const f = .4, k = back / len;
    b.parte('caricatore', [f - back - gw / 2, 0, -len], [-k * 3, 0, -3], () => {
      b.a(m, lastra([[f - back + .08 - k * extra, -len - extra + .05], [f - back - gw - .1 - k * extra, -len - extra - .08], [f - back - gw - .12 - k * extra, -len - extra - .42], [f - back + .14 - k * extra, -len - extra - .34]], .95, .1));
      b.a(m, lastra([[f - back * .1 - .3, -len * .1], [f - back - .3 - k * extra, -len - extra], [f - back - gw + .45 - k * extra, -len - extra], [f - back * .1 - gw + .5, -len * .1]], .6, .05));
    });
  }
  function zigrini(b, m, x0, n, w, z0, z1, passo = .2) { for (let i = 0; i < n; i++) b.a(m, box(x0 + i * passo, x0 + i * passo + .09, w, z0, z1)); }

  const ARMI = {};
  // Pistola: nera, carrello aperto sopra (si vede la canna), cane esterno
  ARMI.pistola = (b, M, mods) => {
    const BZ = 1.08;
    b.a(M.met, lastra(profFusto(4.7, .5), 1.0, .14));
    b.a(M.poly2, lastra(guancia(), 1.12, .1)); perno(b, M.ferro, -.75, -1.75, 1.12, .13);
    grilletto(b, M.met, M.dark, .3, -.38, 1.8, 1.05);
    b.a(M.dark, lastra([[.9, .1], [2.3, .1], [2.5, .25], [.9, .3]], 1.08, .03)); // la leva di smontaggio
    b.a(M.ferro, cil(1.0, 5.0, .3, 0, BZ, 12)); b.a(M.dark, cil(4.5, 5.0, .2, 0, .66, 8));
    b.parte('carrello', [0, 0, BZ], [-1.15, 0, 0], () => {
      b.a(M.met, lastra([[-1.6, .5], [5.0, .5], [5.0, .98], [1.35, .98], [1.1, 1.55], [-1.4, 1.55], [-1.6, 1.38]], 1.06, .13));
      b.a(M.met, lastra([[4.2, .9], [5.0, .9], [5.0, 1.45], [4.88, 1.55], [4.4, 1.55], [4.2, 1.35]], 1.06, .13));
      zigrini(b, M.nero, -1.3, 7, 1.08, .62, 1.42, .2);
      b.a(M.dark, box(-.3, .5, 1.1, .95, 1.2)); // la sicura
      mire(b, M.dark, 4.65, -1.2, 1.55, .7, .24);
    });
    canna(b, M.ferro, M.nero, 4.9, 5.22, .27, BZ, 12);
    b.a(M.dark, lastra([[-1.62, .55], [-1.62, 1.2], [-1.95, 1.42], [-2.1, 1.25], [-1.85, .9], [-1.85, .55]], .3, .06)); // il cane
    fondello(b, M.dark, 3.1, .95, 1.7, mods.mag === 1 ? 1.5 : 0);
    b.canna = [5.22, 0, BZ]; b.pt = { rail: [-1.1, 1.55], sotto: [3.3, -.28], pist: 1 };
  };
  // Pistola automatica: squadrata, fusto di plastica, caricatore lungo, tagli sopra la canna
  ARMI.pistola_auto = (b, M, mods) => {
    const BZ = 1.02, xf = 5.7, ex = mods.mag === 1 ? 3.2 : 1.9;
    b.a(M.poly, lastra(profFusto(xf - .1, .45, 3.1, .85, 1.75, .3), 1.02, .16));
    b.a(M.poly2, lastra(guancia(3.1, .85, 1.75), 1.07, .05));
    b.a(M.poly, lastra([[.2, -.2], [2.3, -.2], [2.35, -1.3], [2.1, -1.42], [.3, -1.42], [.0, -1.1]], .36, .08, 0, [[[.35, -.4], [2.15, -.4], [2.15, -1.22], [.45, -1.22], [.3, -1.0]]])); // guardia squadrata
    b.a(M.dark, lastra([[1.05, -.38], [1.3, -.38], [1.18, -.8], [1.28, -1.1], [1.12, -1.12], [.95, -.75]], .17, .04));
    rotaia(b, M.poly, 2.6, 5.4, -.3, .7, .26, 0, 1);
    b.parte('carrello', [0, 0, BZ], [-1.2, 0, 0], () => {
      b.a(M.met, lastra([[-1.6, .45], [xf, .45], [xf, 1.42], [xf - .15, 1.58], [-1.45, 1.58], [-1.6, 1.45]], 1.1, .13));
      zigrini(b, M.nero, -1.35, 7, 1.12, .6, 1.45, .2); zigrini(b, M.nero, 4.2, 4, 1.12, .6, 1.45, .2);
      b.a(M.nero, box(1.4, 2.7, .5, 1.3, 1.6, -.31)); b.a(M.ferro, box(1.45, 2.65, .3, 1.28, 1.56, -.3)); // la finestra dei bossoli
      for (const x of [3.3, 3.75]) b.a(M.nero, box(x, x + .28, .55, 1.5, 1.6)); // i tagli del compensatore
      mire(b, M.dark, xf - .3, -1.25, 1.58, .72, .24);
      b.a(M.ferro, cilY(.5, .58, .2, -.9, .78, 10)); // il selettore di raffica
    });
    canna(b, M.ferro, M.nero, xf - .1, xf + .12, .27, BZ, 12); b.a(M.nero, cil(xf, xf + .02, .15, 0, .66, 8));
    fondello(b, M.dark, 3.1, .85, 1.75, ex);
    b.canna = [xf + .12, 0, BZ]; b.pt = { rail: [-1.1, 1.58], sotto: [3.6, -.56], pist: 1 };
  };
  // Pistola silenziata: grigia, sottile, guancette di legno, col silenziatore
  ARMI.pistola_silenziata = (b, M, mods) => {
    const BZ = 1.02;
    b.a(M.met, lastra(profFusto(3.5, .5, 3.0, .72, 1.6, .2), .9, .12));
    b.a(M.woodD, lastra(guancia(3.0, .72, 1.6), 1.06, .12)); for (const z of [-.9, -2.4]) perno(b, M.ferro, -.75 - (z + .9) * -.24, z, 1.08, .1);
    b.a(M.met, lastra([[-1.5, .3], [-2.3, .35], [-2.45, .15], [-1.6, -.2]], .6, .08)); // la coda
    grilletto(b, M.met, M.dark, .3, -.36, 1.7, 1.0);
    b.a(M.ferro, cil(3.5, 5.1, .2, 0, .68, 8));
    b.parte('carrello', [0, 0, BZ], [-1.15, 0, 0], () => {
      b.a(M.met2, lastra([[-1.55, .5], [5.15, .5], [5.15, 1.32], [5.0, 1.5], [-1.35, 1.5], [-1.55, 1.36]], .96, .14));
      zigrini(b, M.nero, -1.3, 8, .98, .62, 1.4, .17);
      b.a(M.nero, box(1.3, 2.5, .4, 1.2, 1.52, -.3)); b.a(M.ferro, box(1.35, 2.45, .25, 1.2, 1.5, -.27));
      mire(b, M.dark, 4.8, -1.2, 1.5, .66, .42);
    });
    b.a(M.dark, lastra([[-1.58, .6], [-1.58, 1.15], [-1.9, 1.5], [-2.12, 1.4], [-1.82, 1.0], [-1.8, .6]], .26, .06)); // il cane
    b.a(M.dark, box(-.9, -.1, .98, .32, .5)); // la sicura
    b.a(M.ferro, cil(5.1, 5.6, .26, 0, BZ, 12));
    silenz(b, M.dark, M.nero, M.nero, 5.5, BZ, 3.8, .52);
    fondello(b, M.dark, 3.0, .72, 1.6, mods.mag === 1 ? 1.4 : 0);
    b.canna = [9.3, 0, BZ]; b.silFatto = 1; b.pt = { rail: [-1.1, 1.5], sotto: [2.7, -.2], pist: 1 };
  };
  // Pistola pesante: enorme, d'acciaio, canna a triangolo
  ARMI.pistolone = (b, M, mods) => {
    const BZ = 1.3, me = M.tint ? M.met : M.steel, me2 = M.tint ? M.met2 : M.ferro;
    b.a(me, lastra(profFusto(4.9, .55, 3.4, 1.0, 1.9, .3), 1.15, .16));
    b.a(M.gomma, lastra(guancia(3.4, 1.0, 1.9), 1.3, .14)); zigrini(b, M.nero, -1.55, 0, 1, 0, 0);
    for (let i = 0; i < 5; i++) b.a(M.nero, sposta(gira(box(-.9, .15, 1.32, -.04, .04), 'y', -.29), -.2 - i * .16, 0, -.95 - i * .5));
    b.a(me, lastra([[.2, -.2], [2.5, -.2], [2.6, -.9], [2.2, -1.5], [.3, -1.5], [.0, -1.1]], .4, .1, 0, [[[.36, -.4], [2.3, -.4], [2.38, -.88], [2.08, -1.3], [.46, -1.3], [.3, -1.0]]]));
    b.a(M.dark, lastra([[1.0, -.38], [1.28, -.38], [1.14, -.85], [1.25, -1.15], [1.08, -1.17], [.9, -.8]], .2, .04));
    b.a(me, lastra([[2.3, .5], [7.0, .5], [7.0, 1.5], [6.7, 1.92], [2.3, 1.92]], 1.2, .32)); // la canna fissa a triangolo
    b.a(me2, box(2.6, 6.6, .5, 1.9, 2.0)); zigrini(b, M.nero, 2.7, 9, .52, 1.9, 2.01, .42);
    b.a(M.nero, tornio([[7.012, .3], [7.012, 0]], 0, BZ, 12, false)); b.a(M.dark, tornio([[7.01, .42], [7.01, .3]], 0, BZ, 12, false));
    b.a(me2, lastra([[4.9, .1], [6.4, .25], [6.4, .55], [4.9, .55]], .9, .12));
    b.parte('carrello', [0, 0, BZ], [-1.3, 0, 0], () => {
      b.a(me, lastra([[-1.75, .55], [2.3, .55], [2.3, 1.92], [-1.5, 1.92], [-1.75, 1.7]], 1.22, .2));
      zigrini(b, M.nero, -1.45, 8, 1.24, .75, 1.75, .22);
      b.a(M.dark, box(-1.2, -.3, 1.26, .62, .82)); // la sicura
      for (const s of [-1, 1]) b.a(M.dark, box(-1.5, -1.2, .22, 1.92, 2.2, s * .27));
    });
    b.a(M.dark, box(6.5, 6.75, .18, 1.92, 2.25));
    b.a(M.dark, lastra([[-1.78, .65], [-1.78, 1.3], [-2.1, 1.6], [-2.3, 1.45], [-2.0, 1.05], [-2.0, .65]], .32, .06));
    fondello(b, M.dark, 3.4, 1.0, 1.9, mods.mag === 1 ? 1.4 : 0);
    b.canna = [7.0, 0, BZ]; b.pt = { rail: [.2, 1.95], sotto: [4.2, -.3], pist: 1 };
  };
  // Revolver d'oro: tamburo a sei colpi, canna con la bindella, guancette d'avorio
  ARMI.revolver = (b, M, mods) => {
    const BZ = 1.05, CZ = .72, g = M.tint ? M.met : M.oro, g2 = M.tint ? M.met2 : pho('#b88a1e', 130, { specular: 0xfff0b0 });
    b.a(g, lastra([[-1.55, 1.25], [-1.2, 1.75], [1.75, 1.75], [1.75, .2], [1.5, -.4], [-.3, -.4], [-.9, -.2], [-1.6, .4]], .72, .14, 0, [[[-.72, -.2], [1.32, -.2], [1.32, 1.52], [-.72, 1.52]]])); // il telaio
    b.a(g, tornio([[1.6, .44], [1.9, .4], [6.0, .36]], 0, BZ, 12)); b.a(M.nero, tornio([[6.012, .2], [6.012, 0]], 0, BZ, 10, false)); // la canna
    b.a(g, lastra([[1.75, .15], [5.5, .32], [5.7, .5], [5.7, .75], [1.75, .75]], .5, .16)); // il peso sotto la canna
    b.a(g2, lastra([[1.7, 1.38], [6.0, 1.36], [6.0, 1.58], [1.7, 1.72]], .34, .06)); for (let i = 0; i < 6; i++) b.a(M.nero, box(2.2 + i * .6, 2.55 + i * .6, .36, 1.42, 1.52)); // la bindella coi buchi
    b.a(g2, lastra([[5.3, 1.56], [5.95, 1.56], [5.9, 1.95], [5.75, 1.95]], .16, .03)); b.a(g2, box(-1.2, -.8, .5, 1.75, 1.95));
    b.parte('tamburo', [.3, 0, CZ], [0, 0, 0], () => {
      b.a(g, tornio([[-.68, .8], [-.6, .9], [1.2, .9], [1.28, .8]], 0, CZ, 18));
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + PI / 6, a2 = i / 6 * PI * 2; b.a(g2, tornio([[.1, .0], [.3, .22], [1.3, .24]], Math.cos(a) * .86, CZ + Math.sin(a) * .86, 8)); b.a(M.nero, tornio([[1.292, .2], [1.292, 0]], Math.cos(a2) * .52, CZ + Math.sin(a2) * .52, 8, false)); }
    });
    grilletto(b, g, g2, -.35, -.4, 1.75, 1.05);
    b.a(g2, lastra([[-1.5, 1.2], [-1.4, 1.75], [-1.95, 2.1], [-2.15, 1.95], [-1.85, 1.6], [-1.9, 1.2]], .3, .06)); // il cane
    b.a(M.tint ? M.poly : M.avorio, lastra([[-.35, -.35], [-.15, -1.2], [-.5, -2.2], [-.75, -3.0], [-1.3, -3.4], [-2.2, -3.3], [-2.55, -2.7], [-2.15, -1.5], [-1.75, -.6], [-1.95, .1], [-1.6, .55], [-.9, -.1]], 1.12, .3));
    b.a(g, cilY(-.585, .585, .22, -1.2, -.9, 10));
    b.a(g, cilY(-.37, -.5, .3, .3, CZ, 10));
    b.canna = [6.0, 0, BZ]; b.pt = { rail: [-.6, 1.78], sotto: [3.4, .16], pist: 1 };
  };
  // ── MITRA ──
  // calcio di plastica pieno (profilo), col calciolo di gomma
  function calcio(b, m, gomma, p, w = .9, buco) {
    b.a(m, lastra(p, w, .22, 0, buco ? [buco] : null));
    let xm = 1e9, z0 = 1e9, z1 = -1e9; for (const q of p) xm = Math.min(xm, q[0]); for (const q of p) if (q[0] < xm + .45) { z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
    b.a(gomma, box(xm - .22, xm + .06, w + .06, z0 + .05, z1 - .05, 0, .08));
  }
  // Mitraglietta: piccola e squadrata, il caricatore entra nell'impugnatura, calcio di filo
  ARMI.mitraglietta = (b, M, mods) => {
    const BZ = .75, ml = mods.mag === 1 ? 3.4 : 2.1;
    b.a(M.met, lastra([[-2.7, .08], [5.2, .08], [5.2, 1.3], [5.0, 1.48], [-2.5, 1.48], [-2.7, 1.3]], 1.15, .12));
    for (const z of [.5, 1.0]) b.a(M.nero, box(-2.2, 4.8, 1.17, z, z + .1)); // le nervature della lamiera
    b.a(M.met2, lastra([[-1.2, 1.48], [3.6, 1.48], [3.5, 1.62], [-1.1, 1.62]], .7, .04));
    b.parte('otturatore', [1.6, 0, 1.6], [-1.6, 0, 0], () => { b.a(M.dark, box(1.3, 1.9, .8, 1.6, 1.78, 0, .05), cilZ(1.6, 2.0, .22, 1.6, 0, 8)); b.a(M.nero, box(.0, 1.3, .3, 1.6, 1.64)); });
    b.a(M.poly, lastra([[.45, .15], [.4, -2.95], [.2, -3.1], [-1.2, -3.1], [-1.45, -2.9], [-1.5, .15]], 1.12, .2)); // impugnatura dritta
    b.a(M.poly2, lastra([[.1, -.5], [.1, -2.7], [-1.15, -2.7], [-1.15, -.5]], 1.17, .04)); b.a(M.dark, box(-1.62, -1.45, .5, -1.9, -.5, 0, .05));
    b.parte('caricatore', [-.5, 0, -3], [0, 0, -3.2], () => { b.a(M.dark, box(-1.0, .0, .62, -3.1 - ml, -.3, 0, .06)); b.a(M.ferro, box(-1.06, .06, .7, -3.2 - ml, -3.05 - ml, 0, .04)); });
    grilletto(b, M.met, M.dark, .35, .1, 1.9, 1.05);
    b.a(M.poly, lastra([[2.5, .1], [5.0, .1], [5.0, -.35], [4.7, -.55], [2.8, -.55], [2.5, -.3]], 1.3, .2)); // il paramano
    b.a(M.poly, box(2.5, 5.0, 1.3, .0, .8, 0, .12)); for (let i = 0; i < 6; i++) b.a(M.nero, box(2.75 + i * .36, 2.9 + i * .36, 1.32, .05, .7));
    b.a(M.dark, tornio([[5.2, .55], [5.75, .55], [5.85, .42], [6.0, .42]], 0, BZ, 12)); canna(b, M.ferro, M.nero, 6.0, 7.4, .24, BZ, 10);
    // i mirini con le orecchie di protezione
    for (const x of [4.5, -2.1]) { const h = x < 0 ? .38 : .65; for (const s of [-1, 1]) b.a(M.met, lastra([[x - .3, 1.45], [x + .3, 1.45], [x + .2, 1.45 + h], [x - .2, 1.45 + h]], .12, .03, s * (x < 0 ? .3 : .36))); b.a(M.dark, box(x - .08, x + .08, .14, 1.45, 1.4 + h * (x < 0 ? .6 : 1))); }
    // il calcio di ferro piegato
    for (const s of [-1, 1]) { b.a(M.ferro, asta([-2.7, s * .42, .45], [-6.2, s * .42, .3], .11, 6), asta([-6.2, s * .42, .3], [-6.5, s * .42, -1.3], .11, 6)); }
    b.a(M.ferro, lastra([[-6.7, .75], [-6.3, .75], [-6.3, -1.6], [-6.75, -1.6]], 1.1, .12)); b.a(M.dark, box(-3.0, -2.6, 1.0, .2, .7, 0, .06));
    b.canna = [7.4, 0, BZ]; b.mano2 = [3.7, 0, -.4]; b.pt = { rail: [-.6, 1.6], sotto: [3.8, -.55], latoLaser: 0 };
  };
  // Mitra: corpo tondo grigio, caricatore curvo, paramano largo, calcio pieno
  ARMI.mitra = (b, M, mods) => {
    const BZ = .72, ml = mods.mag === 1 ? 5.2 : 3.8;
    b.a(M.met, pelle([[-2.3, .78, .4, .45], [-2.1, .75, .52, .62], [4.4, .75, .52, .62], [4.6, .78, .4, .45]], 14, 2.6)); // il castello
    b.a(M.poly, lastra([[-2.2, .5], [2.5, .5], [2.5, -.1], [2.2, -.48], [-.9, -.48], [-2.2, -.1]], 1.02, .14));
    b.a(M.met, lastra([[2.4, .5], [3.85, .5], [3.9, -.75], [2.5, -.65]], .92, .1)); // il pozzetto del caricatore
    impugna(b, M.poly, -.4, 2.85, .27, 1.05, M.poly2);
    grilletto(b, M.poly, M.dark, .2, -.45, 1.95, 1.0);
    b.a(M.ferro, cilY(.4, .56, .2, -.2, .05, 10)); b.a(M.rosso, box(.1, .25, .04, -.02, .12, .53)); // il selettore
    b.parte('caricatore', [3.1, 0, -.6], [.6, 0, -3.5], () => caricCurvo(b, M.dark, M.ferro, 3.15, -.3, ml, 1.05, .42, .04, .6));
    b.a(M.poly, pelle([[4.3, .4, .5, .7], [4.6, .35, .68, .8], [7.7, .32, .64, .76], [8.0, .4, .5, .6]], 14, 3.2)); // il paramano
    for (let i = 0; i < 4; i++) b.a(M.nero, box(5.0 + i * .7, 5.35 + i * .7, 1.38, .25, .45));
    b.a(M.met, cil(4.5, 8.7, .3, 0, 1.3, 10)); b.a(M.nero, box(5.2, 8.2, .12, 1.26, 1.34, .27)); // il tubo dell'otturatore
    b.parte('otturatore', [7.6, .3, 1.3], [-2.4, 0, 0], () => { b.a(M.dark, cilY(.25, .85, .14, 7.6, 1.3, 8)); b.a(M.dark, sfera(.2, 7.6, .9, 1.3, 8, 6)); });
    b.a(M.met, tornio([[8.0, .36], [8.6, .36]], 0, BZ, 12)); b.a(M.met, tornio([[8.45, .55], [8.45, .66], [8.75, .66], [8.75, .55]], 0, 1.3, 14, false)); b.a(M.dark, box(8.52, 8.68, .12, .95, 1.55)); // mirino ad anello
    canna(b, M.ferro, M.nero, 8.6, 10.6, .23, BZ, 10); for (const x of [9.9, 10.2]) b.a(M.dark, cil(x, x + .12, .3, 0, BZ, 10));
    b.a(M.dark, cilZ(1.3, 1.6, .32, -1.5, 0, 12)); b.a(M.nero, cilZ(1.6, 1.62, .15, -1.5, 0, 8)); // la tacca a tamburo
    calcio(b, M.poly, M.gomma, [[-2.2, 1.25], [-6.3, 1.12], [-6.7, .8], [-6.7, -1.55], [-6.2, -1.65], [-4.3, .0], [-2.2, .1]], .92);
    b.a(M.met, tornio([[-2.55, .5], [-2.2, .62]], 0, .75, 14));
    b.canna = [10.6, 0, BZ]; b.mano2 = [6.0, 0, -.35]; b.pt = { rail: [.2, 1.37], sotto: [6.4, -.45], presa: [6.4, -.4] };
  };
  // Mitra a tamburo: quello dei gangster, legno e caricatore rotondo
  ARMI.mitra_tamburo = (b, M, mods) => {
    const BZ = .78;
    b.a(M.met, lastra([[-2.5, .0], [4.3, .0], [4.3, 1.2], [4.1, 1.36], [-2.3, 1.36], [-2.5, 1.2]], 1.05, .12));
    b.a(M.met2, lastra([[-2.5, .05], [2.3, .05], [2.3, -.42], [-2.2, -.42], [-2.5, -.2]], .92, .1));
    b.a(M.nero, box(.6, 2.6, .3, 1.05, 1.38, -.4)); b.a(M.ferro, box(.7, 2.5, .2, 1.0, 1.3, -.36));
    b.parte('otturatore', [1.9, 0, 1.36], [-1.8, 0, 0], () => { b.a(M.dark, box(1.6, 2.2, .5, 1.36, 1.5), cilZ(1.5, 1.85, .2, 1.9, 0, 8), sfera(.26, 1.9, 0, 1.95, 8, 6)); });
    b.a(M.nero, box(-.2, 1.6, .2, 1.34, 1.38));
    impugna(b, M.wood, -.45, 2.9, .36, 1.08, M.woodD);
    grilletto(b, M.met, M.dark, .2, -.4, 1.9, 1.0);
    b.parte('caricatore', [3.0, 0, -2.0], [0, 0, -3.2], () => { // il tamburo
      b.a(M.met2, tornioY([[-.68, 1.5], [-.6, 2.0], [.6, 2.0], [.68, 1.5]], 3.0, -2.0, 22));
      for (const s of [-1, 1]) { b.a(M.met, tornioY([[s * .68, 1.5], [s * .78, 1.35], [s * .78, .5], [s * .86, .4]].sort((p, q) => p[0] - q[0]), 3.0, -2.0, 18)); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.a(M.dark, cilY(s > 0 ? .7 : -.84, s > 0 ? .84 : -.7, .09, 3.0 + Math.cos(a) * 1.7, -2.0 + Math.sin(a) * 1.7, 6)); } }
      b.a(M.ferro, lastra([[2.3, -2.12], [3.7, -2.12], [3.7, -1.88], [2.3, -1.88]], 1.8, .05)); // la chiavetta di carica
      b.a(M.met2, box(2.5, 3.5, .7, -.3, .05));
    });
    const P = [[4.3, .46]]; for (let x = 4.5; x < 6.9; x += .3) P.push([x, .46], [x + .13, .46], [x + .13, .33], [x + .3, .33]); P.push([6.9, .3], [9.1, .27]);
    b.a(M.met, tornio(P, 0, BZ, 12)); // la canna con le alette
    b.a(M.met, tornio([[9.1, .34], [9.25, .44], [10.3, .44], [10.4, .36], [10.4, .2], [10.2, .2]], 0, BZ, 12, false)); b.a(M.nero, tornio([[10.2, .21], [10.2, 0]], 0, BZ, 10, false));
    for (let i = 0; i < 4; i++) b.a(M.nero, box(9.42 + i * .22, 9.52 + i * .22, .5, BZ + .3, BZ + .46)); // il compensatore
    b.a(M.dark, lastra([[9.9, 1.2], [10.3, 1.2], [10.2, 1.62], [10.05, 1.62]], .14, .03));
    b.a(M.wood, pelle([[4.5, .05, .4, .3], [4.8, -.02, .56, .44], [7.6, -.05, .52, .42], [7.9, .02, .36, .28]], 12, 2.8)); // il paramano di legno
    for (let i = 0; i < 3; i++) b.a(M.woodD, box(5.4 + i * .6, 5.5 + i * .6, 1.16, -.3, .1));
    b.a(M.met2, box(4.3, 7.6, .4, .1, .46));
    b.a(M.wood, lastra([[-2.5, .9], [-3.6, .7], [-6.6, .35], [-6.7, -2.0], [-6.3, -2.15], [-3.3, -.75], [-2.5, -.4]], .98, .3)); b.a(M.dark, box(-6.9, -6.66, 1.0, -2.1, .35, 0, .06));
    b.a(M.dark, lastra([[-2.2, 1.36], [-1.8, 1.36], [-1.85, 1.7], [-2.15, 1.7]], .44, .05, 0, [[[-2.1, 1.44], [-1.9, 1.44], [-1.9, 1.62], [-2.1, 1.62]]]));
    b.canna = [10.4, 0, BZ]; b.mano2 = [6.2, 0, -.05]; b.pt = { rail: [-.9, 1.4], sotto: [8.0, .4], latoLaser: .01 };
  };
  // ── FUCILI D'ASSALTO E MITRAGLIATRICE ──
  // mirino a prisma corto (quello col filo rosso sopra)
  function prisma(b, M, x, z) {
    b.a(M.dark, lastra([[x, z + .35], [x + .9, z + .35], [x + 1.2, z + .5], [x + 2.3, z + .5], [x + 2.7, z + .25], [x + 3.5, z + .25], [x + 3.5, z + 1.55], [x + 2.7, z + 1.55], [x + 2.3, z + 1.3], [x + 1.2, z + 1.3], [x + .9, z + 1.45], [x, z + 1.45]], .9, .2));
    b.a(M.dark, box(x + .6, x + 2.9, .7, z, z + .4, 0, .06)); for (const xx of [x + .9, x + 2.4]) b.a(M.ferro, cilY(-.5, .5, .16, xx, z + .18, 8));
    b.a(M.glass, tornio([[x + 3.51, .5], [x + 3.51, 0]], 0, z + .9, 12, false)); b.a(M.lente, tornio([[x - .01, 0], [x - .01, .4]], 0, z + .9, 12, false));
    b.a(M.rosso, box(x + 1.3, x + 2.5, .16, z + 1.3, z + 1.38));
  }
  // Fucile d'assalto: nero, moderno, calcio regolabile, caricatore un po' curvo
  ARMI.assalto = (b, M, mods) => {
    const BZ = .7, ml = mods.mag === 1 ? 4.6 : 3.3;
    b.a(M.met, lastra([[-1.5, .15], [4.0, .15], [4.0, 1.25], [3.8, 1.4], [-1.25, 1.4], [-1.5, 1.2]], 1.0, .14)); // sopra
    b.a(M.met, lastra([[-1.5, .2], [2.0, .2], [2.0, -.2], [1.9, -.4], [-.9, -.4], [-1.5, -.1]], .95, .14)); // sotto
    b.a(M.met, lastra([[1.9, .2], [3.9, .2], [3.9, -.6], [3.75, -1.05], [2.15, -.9]], 1.02, .14)); // il pozzetto
    rotaia(b, M.dark, -1.2, 3.9, 1.4, .62, .3);
    b.a(M.nero, box(1.3, 3.1, .3, .5, 1.02, -.38)); b.parte('otturatore', [2.2, -.4, .76], [-1.5, 0, 0], () => b.a(M.steel, box(1.35, 3.05, .3, .56, .96, -.36)));
    b.a(M.met, lastra([[-.4, .55], [.1, .5], [.6, .9], [.1, 1.15]], .3, .06, -.5)); // il paracolpi dei bossoli
    b.a(M.dark, box(-1.85, -1.4, .95, 1.02, 1.28, 0, .06)); // la leva di armamento
    perno(b, M.ferro, 3.65, -.1, 1.04, .12); perno(b, M.ferro, -1.05, .0, .97, .12); b.a(M.ferro, cilY(.4, .56, .19, -.2, .0, 10)); b.a(M.dark, box(-.25, .35, .06, -.06, .06, .56));
    impugna(b, M.poly, -.4, 2.9, .3, 1.05, M.poly2);
    grilletto(b, M.met, M.dark, .15, -.38, 1.9, 1.0);
    b.parte('caricatore', [2.95, 0, -.9], [.5, 0, -3.2], () => caricCurvo(b, M.ferro, M.dark, 2.95, -.4, ml + .5, 1.3, .3, .1, .6));
    // il calcio regolabile sul suo tubo
    b.a(M.dark, tornio([[-4.9, .44], [-1.6, .44], [-1.5, .55], [-1.3, .55]], 0, .78, 12));
    b.a(M.poly, lastra([[-2.9, 1.3], [-6.3, 1.35], [-6.6, 1.05], [-6.65, -1.5], [-6.2, -1.72], [-5.6, -1.5], [-4.9, -.2], [-2.9, .22]], .92, .2));
    b.a(M.nero, lastra([[-5.5, -.9], [-6.05, -.9], [-6.05, .0], [-5.1, .0]], .94, .03)); b.a(M.gomma, box(-6.86, -6.6, .98, -1.55, 1.2, 0, .08)); b.a(M.dark, box(-4.3, -3.4, .5, -.1, .2));
    // il paramano con le feritoie e la rotaia sopra
    b.a(M.poly, pelle([[4.0, .5, .56, .82, 5], [4.3, .48, .66, .92, 5], [8.9, .48, .64, .9, 5], [9.2, .5, .5, .7, 5]], 16, 5));
    rotaia(b, M.dark, 4.1, 9.1, 1.4, .62, .3);
    for (let i = 0; i < 4; i++) { b.a(M.nero, box(4.8 + i * 1.05, 5.5 + i * 1.05, 1.35, .42, .62), box(4.8 + i * 1.05, 5.5 + i * 1.05, .3, -.46, -.3), box(4.8 + i * 1.05, 5.5 + i * 1.05, 1.35, -.02, .16)); }
    b.a(M.ferro, cil(9.1, 10.2, .25, 0, BZ, 10)); b.a(M.dark, lastra([[10.0, .4], [10.9, .4], [10.8, 1.1], [10.55, 2.05], [10.35, 2.05], [10.1, 1.1]], .5, .1, 0, [[[10.3, .95], [10.65, .95], [10.5, 1.6]]])); // il mirino a triangolo
    b.a(M.ferro, cil(10.2, 13.5, .25, 0, BZ, 10)); spegni(b, M.dark, M.nero, 13.4, BZ, .36, 1.2);
    b.a(M.dark, lastra([[-.9, 1.7], [-.5, 1.7], [-.55, 2.0], [-.85, 2.0]], .5, .05, 0, [[[-.8, 1.78], [-.6, 1.78], [-.6, 1.93], [-.8, 1.93]]])); // la tacca
    b.canna = [14.6, 0, BZ]; b.mano2 = [6.6, 0, -.42]; b.pt = { rail: [.6, 1.7], sotto: [7.6, .2], latoLaser: .72, presa: [7.0, -.4] };
  };
  // Fucile d'assalto pesante: verde, corpo alto e squadrato, caricatore grosso, mirino a prisma
  ARMI.assalto_pesante = (b, M, mods) => {
    const BZ = .78, ml = mods.mag === 1 ? 4.2 : 3.0;
    b.a(M.poly, lastra([[-1.6, .2], [9.6, .2], [9.6, 1.3], [9.3, 1.56], [-1.4, 1.56], [-1.6, 1.3]], 1.16, .16)); // il castello lungo
    rotaia(b, M.dark, -1.3, 9.3, 1.56, .64, .3);
    for (let i = 0; i < 5; i++) b.a(M.nero, box(5.0 + i * .9, 5.6 + i * .9, 1.18, .7, .95));
    b.a(M.nero, box(1.2, 3.2, .3, .6, 1.1, -.46)); b.parte('otturatore', [2.2, -.5, .85], [-1.7, 0, 0], () => { b.a(M.steel, box(1.25, 3.15, .3, .65, 1.05, -.44)); b.a(M.dark, cilY(-.95, -.5, .13, 4.3, 1.0, 8)); });
    b.a(M.dark, lastra([[-1.6, .25], [4.3, .25], [4.3, -1.0], [2.35, -1.0], [2.05, -.42], [-1.0, -.42], [-1.6, -.1]], 1.0, .14)); // sotto (nero)
    b.a(M.poly2, lastra([[4.3, .25], [9.5, .25], [9.5, -.2], [9.1, -.48], [4.3, -.48]], 1.08, .16)); rotaia(b, M.dark, 5.0, 9.0, -.48, .6, .26, 0, 1);
    impugna(b, M.dark, -.4, 2.95, .3, 1.08, M.nero);
    grilletto(b, M.dark, M.ferro, .15, -.4, 1.95, 1.0);
    b.a(M.ferro, cilY(.42, .6, .2, -.2, .0, 10));
    b.parte('caricatore', [3.3, 0, -1], [.3, 0, -3.4], () => { b.a(M.dark, lastra([[2.5, -.5], [4.1, -.5], [4.45, -1 - ml], [2.85, -1.1 - ml]], .78, .1)); b.a(M.ferro, lastra([[2.75, -.95 - ml], [4.5, -.85 - ml], [4.55, -1.15 - ml], [2.8, -1.28 - ml]], .86, .06)); for (const k of [.35, .65]) b.a(M.nero, lastra([[2.5 + .35 * k, -.5 - (ml + .5) * k], [4.1 + .35 * k, -.5 - (ml + .5) * k], [4.12 + .35 * k, -.62 - (ml + .5) * k], [2.52 + .35 * k, -.62 - (ml + .5) * k]], .8, .02)); });
    calcio(b, M.poly, M.gomma, [[-1.6, 1.4], [-3.0, 1.4], [-3.4, 1.78], [-6.1, 1.78], [-6.6, 1.4], [-6.6, -1.45], [-6.1, -1.62], [-5.5, -1.3], [-4.6, -.1], [-1.6, -.1]], .98, [[-4.4, .45], [-5.9, .45], [-5.75, -.8], [-5.2, -.7]]);
    b.a(M.ferro, cil(9.6, 15.0, .31, 0, BZ, 10)); b.a(M.dark, lastra([[10.6, .5], [11.6, .5], [11.6, 1.2], [10.6, 1.2]], .8, .12)); b.a(M.dark, lastra([[10.8, 1.2], [11.4, 1.2], [11.3, 1.62], [10.9, 1.62]], .3, .05));
    freno(b, M.dark, M.nero, 14.9, BZ, 1.6, .8, .76);
    prisma(b, M, .2, 1.86);
    b.canna = [16.5, 0, BZ]; b.mano2 = [7.0, 0, -.48]; b.pt = { ottica: 1, sotto: [8.2, .5], latoLaser: .74, presa: [7.2, -.72] };
  };
  // Carabina: quella di legno col caricatore a banana
  ARMI.carabina = (b, M, mods) => {
    const BZ = .7, ml = mods.mag === 1 ? 5.4 : 4.2;
    b.a(M.met, lastra([[-1.4, -.38], [4.3, -.38], [4.3, .95], [-1.2, .95], [-1.4, .7]], .95, .12)); // il castello
    b.a(M.met2, pelle([[-1.25, .95, .3, .2], [-1.1, .95, .46, .46], [3.8, .95, .46, .46], [3.95, .95, .3, .2]], 12, 2.2)); for (let i = 0; i < 3; i++) b.a(M.nero, cil(.2 + i * 1.1, .32 + i * 1.1, .475, 0, .95, 12)); // il coperchio
    b.a(M.met, lastra([[3.9, .9], [5.3, .9], [5.3, 1.3], [4.1, 1.55], [3.9, 1.5]], .7, .1)); b.a(M.dark, lastra([[4.0, 1.5], [5.4, 1.32], [5.45, 1.45], [4.3, 1.75], [4.0, 1.75]], .4, .05)); // la tacca
    b.parte('otturatore', [2.4, -.5, .85], [-1.8, 0, 0], () => { b.a(M.steel, box(1.6, 3.2, .12, .68, 1.0, -.49)); b.a(M.ferro, cilY(-1.05, -.45, .13, 2.9, .85, 8)); });
    b.a(M.dark, lastra([[.0, .35], [2.6, .1], [2.7, .25], [.1, .6]], .1, .02, -.52)); // la leva della sicura
    impugna(b, M.woodD, -.45, 2.9, .3, 1.05);
    grilletto(b, M.met, M.dark, .25, -.36, 1.9, 1.0);
    b.parte('caricatore', [3.1, 0, -.6], [.9, 0, -3.3], () => caricCurvo(b, M.dark, M.ferro, 3.05, -.2, ml, 1.3, .78, .1, .62));
    b.a(M.met, cil(4.3, 13.5, .25, 0, BZ, 10));
    b.a(M.wood, pelle([[4.3, .3, .5, .62], [4.6, .28, .62, .7], [7.7, .3, .56, .62], [8.0, .36, .42, .48]], 14, 3)); for (let i = 0; i < 3; i++) b.a(M.woodD, box(5.2 + i * .75, 5.75 + i * .75, 1.26, .25, .42)); // il paramano
    b.a(M.wood, pelle([[5.3, 1.22, .3, .24], [5.5, 1.24, .42, .36], [7.8, 1.24, .4, .34], [8.0, 1.24, .28, .22]], 12, 2.4));
    b.a(M.met2, cil(8.0, 9.7, .2, 0, 1.3, 8)); b.a(M.met, lastra([[9.4, .45], [10.1, .45], [10.0, 1.5], [9.5, 1.55]], .55, .1)); b.a(M.met2, box(8.0, 8.2, 1.2, -.2, 1.5, 0, .06));
    b.a(M.ferro, cil(8.2, 13.2, .07, 0, .36, 6));
    b.a(M.met, lastra([[12.2, .5], [13.0, .5], [12.9, 1.2], [12.75, 1.95], [12.45, 1.95], [12.3, 1.2]], .5, .08)); for (const s of [-1, 1]) b.a(M.met, lastra([[12.35, 1.6], [12.85, 1.6], [12.8, 2.2], [12.4, 2.2]], .1, .03, s * .3));
    b.a(M.met, tornio([[13.4, .3], [13.6, .36], [14.3, .36]], 0, BZ, 10)); b.a(M.nero, tornio([[14.31, .2], [14.31, 0]], 0, BZ, 8, false));
    b.a(M.wood, lastra([[-1.4, .9], [-2.4, .8], [-6.5, .45], [-6.6, -1.75], [-6.2, -1.9], [-2.6, -.45], [-1.4, -.35]], .95, .3)); b.a(M.met2, box(-6.8, -6.56, .97, -1.85, .45, 0, .06)); // il calcio
    b.canna = [14.3, 0, BZ]; b.mano2 = [6.1, 0, -.4]; b.pt = { rail: [.4, 1.42], sotto: [9.0, .0], latoLaser: .01, presa: [6.6, -.4] };
  };
  // Mitragliatrice leggera: grossa, con la cassetta dei colpi, la maniglia e il bipiede
  ARMI.mitragliatrice = (b, M, mods) => {
    const BZ = .75, big = mods.mag === 1 ? 1.25 : 1;
    b.a(M.met, lastra([[-1.8, -.5], [5.0, -.5], [5.0, 1.2], [4.6, 1.3], [-1.6, 1.3], [-1.8, 1.1]], 1.25, .14));
    b.a(M.met2, lastra([[-1.5, 1.3], [4.4, 1.3], [4.2, 1.72], [-1.2, 1.72], [-1.5, 1.55]], 1.1, .12)); rotaia(b, M.dark, -.6, 3.4, 1.72, .6, .26); // il coperchio
    b.a(M.dark, lastra([[-1.1, 1.72], [-.7, 1.72], [-.75, 2.05], [-1.05, 2.05]], .5, .05, 0, [[[-1.0, 1.8], [-.8, 1.8], [-.8, 1.97], [-1.0, 1.97]]]));
    impugna(b, M.poly, -.4, 2.9, .3, 1.08, M.poly2);
    grilletto(b, M.met, M.dark, .2, -.5, 1.9, 1.0);
    b.parte('otturatore', [2.6, -.65, .5], [-1.8, 0, 0], () => b.a(M.dark, cilY(-1.15, -.6, .14, 2.6, .5, 8), sfera(.2, 2.6, -1.2, .5, 8, 6)));
    b.parte('caricatore', [2.8, .35, -1.8], [0, 0, -3.2], () => { // la cassetta dei colpi
      b.a(M.verde, lastra([[1.3, -.55], [4.3, -.55], [4.3, -3.1 * big], [1.3, -3.1 * big]], 1.9 * big, .14, .3));
      b.a(M.verde2, box(1.25, 4.35, 1.95 * big, -.95, -.6, .3, .06)); for (const x of [2.0, 3.6]) b.a(M.verde2, box(x - .08, x + .08, 1.92 * big, -3.0 * big, -1.0, .3));
      for (let i = 0; i < 5; i++) b.a(M.brass, cil(2.0, 3.0, .12, .72 + i * .14, 1.05 - i * .34, 6), tornio([[3.0, .12], [3.4, .04]], .72 + i * .14, 1.05 - i * .34, 6));
    });
    b.a(M.poly, pelle([[5.0, .1, .6, .55], [5.3, .08, .7, .62], [8.8, .1, .66, .58], [9.1, .15, .5, .42]], 14, 3.4)); for (let i = 0; i < 5; i++) b.a(M.nero, box(5.6 + i * .62, 5.9 + i * .62, 1.44, -.1, .2)); // il paramano
    b.a(M.met2, lastra([[5.0, 1.0], [9.0, 1.0], [9.0, 1.3], [5.0, 1.35]], .86, .1)); for (let i = 0; i < 6; i++) b.a(M.nero, box(5.4 + i * .58, 5.7 + i * .58, .88, 1.08, 1.22), box(5.4 + i * .58, 5.7 + i * .58, .5, 1.3, 1.36)); // lo scudo del calore
    b.a(M.ferro, tornio([[5.0, .38], [9.3, .36], [9.5, .33], [15.3, .3]], 0, BZ, 12)); b.a(M.dark, cil(9.0, 12.2, .22, 0, .18, 8)); b.a(M.dark, box(11.9, 12.5, .7, .05, 1.1, 0, .08));
    b.a(M.dark, lastra([[12.0, 1.1], [12.45, 1.1], [12.35, 1.75], [12.1, 1.75]], .22, .04));
    b.a(M.dark, tornio([[15.2, .34], [15.5, .44], [16.5, .5], [16.5, .28], [16.2, .28]], 0, BZ, 12, false)); b.a(M.nero, tornio([[16.2, .29], [16.2, 0]], 0, BZ, 10, false)); for (let i = 0; i < 4; i++) b.a(M.nero, gira(box(15.6, 16.3, .12, .42, .5), 'x', i * PI / 2 + PI / 4).translate(0, 0, BZ));
    // la maniglia per portarla
    b.a(M.dark, asta([5.6, 0, 1.3], [5.9, .5, 2.1], .13, 6), asta([5.9, .5, 2.1], [7.6, .5, 2.1], .2, 8), asta([7.6, .5, 2.1], [7.9, 0, 1.3], .13, 6));
    bipiede(b, M.dark, M.gomma, 11.2, .1, 4.3, .22, .5);
    calcio(b, M.poly, M.gomma, [[-1.8, 1.15], [-6.3, 1.0], [-6.7, .6], [-6.7, -1.6], [-6.2, -1.72], [-4.2, -.5], [-1.8, -.3]], 1.0, [[-3.0, .5], [-5.9, .45], [-5.9, -.9], [-4.4, -.05]]);
    b.a(M.ferro, asta([-6.4, 0, 1.0], [-5.0, 0, 1.45], .1, 6), asta([-5.0, 0, 1.45], [-3.6, 0, 1.1], .1, 6));
    b.canna = [16.5, 0, BZ]; b.mano2 = [7.0, 0, -.5]; b.pt = { rail: [.6, 1.98], sotto: [8.0, .1], latoLaser: .8, presa: [7.4, -.5], fiamma: 1.3 };
  };
  // ── FUCILI A POMPA ──
  function corpoPompa(b, M, m, L, BZ = .88, mc) {
    b.a(m, lastra([[-1.6, -.5], [3.5, -.5], [3.8, -.2], [3.8, 1.2], [3.6, 1.36], [-1.0, 1.36], [-1.6, .9]], 1.15, .2));
    b.a(M.nero, box(1.0, 3.0, .3, .55, 1.05, -.46)); b.parte('otturatore', [2, -.5, .8], [-1.6, 0, 0], () => b.a(M.steel, box(1.05, 2.95, .3, .6, 1.0, -.44)));
    b.a(M.nero, box(.6, 3.2, .7, -.54, -.44)); // dove entrano le cartucce
    perno(b, M.ferro, .4, .2, 1.17, .1); perno(b, M.ferro, 2.9, -.05, 1.17, .1);
    canna(b, mc || M.met2, M.nero, 3.8, L, .4, BZ, 12);
  }
  // Fucile a pompa: legno e ferro, la pompa scorre sotto la canna
  ARMI.fucile = (b, M, mods) => {
    const L = 15, BZ = .88, tl = mods.mag === 1 ? 14.2 : 12.6;
    corpoPompa(b, M, M.met, L, BZ);
    b.a(M.met, tornio([[3.8, .37], [tl, .37], [tl + .12, .42], [tl + .5, .42], [tl + .62, .3]], 0, .1, 12)); b.a(M.met, box(tl - .9, tl - .5, .6, .0, 1.2, 0, .1));
    b.parte('pompa', [7.8, 0, .05], [-2.3, 0, 0], () => {
      b.a(M.wood, pelle([[6.0, .1, .5, .5], [6.3, .05, .7, .66], [9.4, .05, .7, .66], [9.7, .1, .5, .5]], 14, 2.8));
      for (let i = 0; i < 6; i++) b.a(M.woodD, tornio([[6.8 + i * .42, .0], [6.8 + i * .42, .1]], 0, 0, 4, false), box(6.8 + i * .42, 6.94 + i * .42, 1.44, -.3, .35));
      b.a(M.ferro, box(3.9, 6.2, .9, .0, .2));
    });
    grilletto(b, M.met, M.dark, .2, -.5, 2.0, 1.0);
    b.a(M.wood, lastra([[-1.0, 1.3], [-2.3, .95], [-3.4, .8], [-6.6, .55], [-6.6, -2.2], [-6.1, -2.3], [-3.5, -1.05], [-2.4, -1.15], [-2.0, -2.5], [-1.0, -2.7], [-.5, -1.3], [.15, -.5], [-1.6, -.5]], 1.05, .34)); // calcio con l'impugnatura
    b.a(M.woodD, lastra([[-.75, -1.1], [-1.1, -2.4], [-1.8, -2.3], [-2.0, -1.0]], 1.09, .04)); b.a(M.gomma, box(-6.9, -6.56, 1.08, -2.25, .55, 0, .1));
    b.a(M.brass, sfera(.16, L - .35, 0, BZ + .46, 8, 6));
    b.canna = [L, 0, BZ]; b.mano2 = [7.8, 0, -.25]; b.pt = { rail: [.4, 1.36], sotto: [11.0, .1], latoLaser: .5 };
  };
  // Fucile a pompa rosso: scudo del calore sulla canna e le cartucce pronte sul fianco
  ARMI.pompa_carica = (b, M, mods) => {
    const L = 14.6, BZ = .88, tl = mods.mag === 1 ? 13.8 : 12.4, r = M.tint ? M.met : M.rossoV;
    corpoPompa(b, M, r, L, BZ, M.dark);
    b.a(M.dark, tornio([[3.8, .37], [tl, .37], [tl + .12, .42], [tl + .5, .42], [tl + .62, .3]], 0, .1, 12)); b.a(M.dark, box(tl - .9, tl - .5, .6, .0, 1.2, 0, .1));
    b.a(M.dark, lastra([[4.2, 1.02], [11.6, 1.02], [11.6, 1.42], [4.2, 1.42]], 1.0, .18)); for (let i = 0; i < 9; i++) b.a(M.nero, box(4.7 + i * .76, 5.1 + i * .76, 1.02, 1.1, 1.28), box(4.7 + i * .76, 5.1 + i * .76, .4, 1.4, 1.43)); // lo scudo coi buchi
    b.parte('pompa', [7.8, 0, .05], [-2.3, 0, 0], () => {
      b.a(r, pelle([[6.1, .1, .5, .5, 4], [6.4, .0, .72, .72, 4], [9.3, .0, .72, .72, 4], [9.6, .1, .5, .5, 4]], 14, 4));
      for (let i = 0; i < 5; i++) b.a(M.nero, box(6.9 + i * .48, 7.1 + i * .48, 1.46, -.4, .3));
      b.a(M.ferro, box(3.9, 6.3, .9, .0, .2));
    });
    grilletto(b, M.dark, M.ferro, .2, -.5, 2.0, 1.0);
    impugna(b, M.dark, -.5, 2.9, .3, 1.08, M.nero);
    calcio(b, M.dark, M.gomma, [[-1.2, 1.3], [-2.6, 1.0], [-6.4, .8], [-6.6, .5], [-6.6, -1.9], [-6.1, -2.0], [-3.6, -.5], [-1.6, -.4]], 1.0);
    b.a(M.dark, box(.3, 3.3, .2, -.1, .35, .62, .04)); for (let i = 0; i < 5; i++) { b.a(M.rossoV, cilZ(-.3, .75, .24, .7 + i * .55, .82, 8)); b.a(M.brass, cilZ(-.5, -.3, .25, .7 + i * .55, .82, 8)); } // le cartucce sul fianco
    b.a(M.dark, lastra([[-.5, 1.36], [-.1, 1.36], [-.15, 1.7], [-.45, 1.7]], .5, .05, 0, [[[-.4, 1.44], [-.2, 1.44], [-.2, 1.62], [-.4, 1.62]]])); b.a(M.dark, lastra([[L - .8, 1.25], [L - .2, 1.25], [L - .35, 1.75], [L - .6, 1.75]], .2, .04));
    b.canna = [L, 0, BZ]; b.mano2 = [7.8, 0, -.3]; b.pt = { rail: [.8, 1.36], sotto: [10.8, .1], latoLaser: .5 };
  };
  // Fucile a pompa tattico: color sabbia, semiautomatico, calcio a scheletro, rotaia e torcia
  ARMI.fucile_tattico = (b, M, mods) => {
    const L = 14, BZ = .88, tl = mods.mag === 1 ? 13.4 : 11.4;
    corpoPompa(b, M, M.met, L, BZ, M.dark);
    rotaia(b, M.dark, -.6, 3.6, 1.36, .62, .28);
    b.a(M.dark, tornio([[3.8, .37], [tl, .37], [tl + .12, .42], [tl + .5, .42], [tl + .62, .3]], 0, .1, 12)); b.a(M.dark, box(tl - .9, tl - .5, .6, .0, 1.2, 0, .1));
    b.a(M.poly, pelle([[3.9, .25, .56, .6, 4], [4.2, .2, .72, .78, 4], [9.0, .2, .68, .74, 4], [9.3, .25, .5, .55, 4]], 14, 4)); for (let i = 0; i < 6; i++) b.a(M.poly2, box(4.7 + i * .7, 5.05 + i * .7, 1.46, -.15, .5)); // il paramano
    grilletto(b, M.dark, M.ferro, .2, -.5, 2.0, 1.0);
    impugna(b, M.dark, -.5, 2.9, .3, 1.08, M.nero);
    b.a(M.dark, tornio([[-5.6, .36], [-1.3, .36]], 0, .75, 10)); // il calcio a scheletro
    b.a(M.poly, lastra([[-3.4, 1.2], [-6.3, 1.2], [-6.6, .9], [-6.6, -1.7], [-6.1, -1.8], [-5.2, -.9], [-5.2, .2], [-3.4, .3]], .95, .2, 0, [[[-5.5, .0], [-6.2, .0], [-6.2, -1.2], [-5.7, -1.1]]])); b.a(M.gomma, box(-6.86, -6.58, 1.0, -1.7, 1.0, 0, .08));
    b.a(M.dark, lastra([[.5, 1.62], [.9, 1.62], [.85, 1.96], [.55, 1.96]], .5, .05, 0, [[[.6, 1.7], [.8, 1.7], [.8, 1.88], [.6, 1.88]]])); b.a(M.dark, lastra([[L - .9, 1.25], [L - .2, 1.25], [L - .35, 1.8], [L - .65, 1.8]], .22, .04));
    b.a(M.dark, tornio([[9.6, .3], [11.0, .3], [11.2, .42], [11.7, .42]], -.82, .5, 10)); b.a(M.luce, tornio([[11.705, .36], [11.705, 0]], -.82, .5, 10, false)); b.a(M.dark, box(10.0, 10.5, .5, .3, .7, -.45)); // la torcia
    b.parte('caricatore', [0, 0, 0], [0, 0, 0], () => { });
    b.canna = [L, 0, BZ]; b.mano2 = [6.6, 0, -.25]; b.pt = { rail: [1.6, 1.62], sotto: [7.4, .3], latoLaser: .76, presa: [7.2, -.5] };
  };

  // ── FUCILI DI PRECISIONE ──
  // la leva dell'otturatore (a destra) con il pomello
  function leva(b, M, x, z, corsa = -1.7) {
    b.parte('otturatore', [x, 0, z], [corsa, 0, 0], () => {
      b.a(M.steel, cil(x - .2, x + 2.2, .3, 0, z, 10)); b.a(M.dark, tornio([[x - 1.0, .3], [x - .8, .38], [x - .2, .38]], 0, z, 10));
      b.a(M.steel, asta([x, -.3, z], [x - .25, -1.15, z - .55], .13, 8)); b.a(M.dark, sfera(.3, x - .28, -1.25, z - .62, 10, 7));
    }, 1);
  }
  // Fucile da caccia: quello di legno del nonno, a otturatore, col cannocchiale
  ARMI.fucile_caccia = (b, M, mods) => {
    const BZ = .72, L = 16.8;
    b.a(M.wood, lastra([[9.6, .5], [9.6, .05], [9.2, -.3], [3.0, -.52], [.25, -.52], [-.4, -1.3], [-.9, -2.7], [-1.9, -2.55], [-2.3, -1.1], [-3.4, -1.05], [-6.6, -2.3], [-6.6, .55], [-3.3, .95], [-2.4, .6], [-1.6, .4], [-1.4, .5]], 1.08, .36));
    b.a(M.woodD, lastra([[-.7, -1.1], [-1.05, -2.4], [-1.75, -2.3], [-1.95, -1.0]], 1.12, .04), lastra([[5.0, -.3], [8.6, -.15], [8.6, .25], [5.0, .2]], 1.12, .04)); // le zigrinature
    b.a(M.gomma, box(-6.9, -6.56, 1.1, -2.3, .55, 0, .1)); b.a(M.dark, lastra([[9.5, .0], [10.0, .1], [10.0, .5], [9.5, .5]], 1.0, .2));
    b.a(M.met, tornio([[-1.4, .44], [3.9, .44], [4.2, .36], [L, .23]], 0, BZ, 12)); b.a(M.nero, tornio([[L + .01, .13], [L + .01, 0]], 0, BZ, 8, false));
    b.a(M.nero, box(.6, 2.6, .3, .7, 1.1, -.36)); leva(b, M, .4, BZ);
    grilletto(b, M.met, M.dark, .3, -.5, 1.9, .95); b.a(M.met, box(2.2, 4.0, .7, -.6, -.5, 0, .03));
    b.a(M.met, lastra([[L - 1.2, .9], [L - .3, .9], [L - .45, 1.3], [L - .7, 1.3]], .16, .03)); b.a(M.met, cil(L - 1.3, L - .2, .27, 0, BZ, 10));
    for (const x of [-5.2, 8.6]) b.a(M.ferro, cilY(-.1, .1, .16, x, x < 0 ? -2.0 : -.38, 8));
    ottica(b, M, -1.1, 6.6, 1.95, .48, 1.12);
    b.canna = [L, 0, BZ]; b.mano2 = [6.6, 0, -.3]; b.pt = { ottica: 1, sotto: [9.0, .55], latoLaser: .6 };
  };
  // Fucile con mirino: verde, calcio a scheletro col buco per la mano, canna lunga e sottile
  ARMI.fucile_mirino = (b, M, mods) => {
    const BZ = .72, ml = mods.mag === 1 ? 3.6 : 2.3;
    b.a(M.dark, lastra([[-1.5, -.4], [4.4, -.4], [4.4, .98], [-1.3, .98], [-1.5, .8]], .95, .12));
    b.a(M.dark, pelle([[-1.35, .98, .3, .2], [-1.2, .98, .46, .42], [4.1, .98, .46, .42], [4.3, .98, .3, .2]], 12, 2.2));
    b.a(M.nero, box(1.4, 3.2, .3, .6, 1.0, -.36)); b.parte('otturatore', [2.3, -.5, .8], [-1.7, 0, 0], () => { b.a(M.steel, box(1.45, 3.15, .3, .64, .96, -.34)); b.a(M.ferro, cilY(-.95, -.4, .12, 3.0, .8, 8)); });
    b.a(M.poly, lastra([[.3, -.4], [-.2, -1.3], [-.7, -2.9], [-2.0, -3.0], [-6.3, -2.4], [-6.7, -2.0], [-6.7, .5], [-6.4, .88], [-1.5, .92], [-1.5, -.4]], 1.0, .26, 0, [[[-1.8, .1], [-5.3, .2], [-5.7, -1.6], [-2.4, -2.2], [-1.7, -1.0]]])); // calcio a scheletro
    b.a(M.gomma, box(-6.95, -6.66, 1.02, -2.2, .7, 0, .08)); b.a(M.dark, lastra([[-5.4, .88], [-2.6, .92], [-2.8, 1.25], [-5.2, 1.22]], .8, .14));
    grilletto(b, M.dark, M.ferro, .3, -.4, 1.9, 1.0);
    b.parte('caricatore', [3.1, 0, -.5], [.3, 0, -3], () => { b.a(M.dark, lastra([[2.35, -.3], [3.75, -.3], [4.05, -.5 - ml], [2.6, -.62 - ml]], .7, .1)); for (const k of [.4, .7]) b.a(M.nero, box(2.45 + k * .25, 3.9 + k * .25, .72, -.4 - ml * k - .1, -.4 - ml * k)); });
    b.a(M.poly, pelle([[4.4, .35, .5, .7, 4], [4.7, .32, .64, .78, 4], [8.8, .34, .58, .72, 4], [9.1, .4, .44, .56, 4]], 14, 4)); for (let i = 0; i < 6; i++) b.a(M.nero, box(5.1 + i * .62, 5.45 + i * .62, 1.3, .5, .72)); // paramano
    b.a(M.ferro, tornio([[4.4, .3], [9.3, .28], [15.2, .23]], 0, BZ, 10)); b.a(M.dark, lastra([[11.2, .5], [11.9, .5], [11.8, 1.2], [11.7, 1.8], [11.4, 1.8], [11.3, 1.2]], .44, .08));
    b.a(M.dark, cil(9.1, 11.3, .16, 0, 1.2, 8));
    b.a(M.dark, tornio([[15.1, .26], [15.3, .34], [16.7, .34], [16.8, .27], [16.8, .16], [16.5, .16]], 0, BZ, 10, false)); b.a(M.nero, tornio([[16.5, .17], [16.5, 0]], 0, BZ, 8, false)); for (let i = 0; i < 5; i++) b.a(M.nero, gira(box(15.5, 16.5, .1, .3, .35), 'x', i * PI * .4).translate(0, 0, BZ));
    ottica(b, M, -1.0, 6.2, 2.1, .5, 1.3);
    b.canna = [16.8, 0, BZ]; b.mano2 = [6.6, 0, -.4]; b.pt = { ottica: 1, sotto: [8.4, .3], latoLaser: .7, presa: [7.0, -.45] };
  };
  // Fucile di precisione: nero, a otturatore, canna pesante, bipiede e cannocchiale grande
  ARMI.fucile_precisione = (b, M, mods) => {
    const BZ = .72, ml = mods.mag === 1 ? 2.4 : 1.4;
    b.a(M.poly, lastra([[10.2, .5], [10.2, -.1], [9.7, -.45], [3.0, -.55], [.3, -.55], [-.2, -1.3], [-.7, -2.9], [-2.2, -2.95], [-3.0, -2.35], [-6.6, -2.35], [-6.9, -2.0], [-6.9, .9], [-6.5, 1.15], [-1.5, .9], [-1.3, .45]], 1.18, .3, 0, [[[-1.75, .2], [-2.9, .25], [-3.3, -1.5], [-2.4, -2.2], [-1.75, -1.0]]]));
    b.a(M.poly2, lastra([[-5.9, 1.1], [-3.0, .95], [-3.0, 1.38], [-5.7, 1.45]], .95, .18)); b.a(M.gomma, box(-7.18, -6.86, 1.2, -2.3, .95, 0, .1)); for (const x of [-4.0, -5.0]) b.a(M.ferro, cilY(-.62, .62, .14, x, .8, 8));
    for (let i = 0; i < 4; i++) b.a(M.nero, box(5.0 + i * 1.1, 5.7 + i * 1.1, 1.2, -.15, .1));
    b.a(M.met, tornio([[-1.5, .48], [4.2, .48]], 0, BZ, 12)); rotaia(b, M.dark, -1.0, 4.0, 1.16, .6, .26);
    b.a(M.nero, box(.6, 2.8, .3, .7, 1.1, -.4)); leva(b, M, .4, BZ);
    const P = [[4.2, .42]]; for (let x = 4.6; x < 16.4; x += 1.0) P.push([x, .42], [x + .12, .37], [x + .8, .365], [x + .92, .4]); P.push([17.9, .36]);
    b.a(M.met2, tornio(P, 0, BZ, 12)); freno(b, M.dark, M.nero, 17.8, BZ, 1.7, .95, .78);
    grilletto(b, M.dark, M.ferro, .3, -.55, 1.9, .95);
    b.parte('caricatore', [2.8, 0, -.6], [0, 0, -2.6], () => { b.a(M.dark, lastra([[2.0, -.4], [3.7, -.4], [3.7, -.6 - ml], [2.1, -.7 - ml]], .8, .1)); b.a(M.ferro, box(2.0, 3.8, .86, -.82 - ml, -.62 - ml, 0, .05)); });
    bipiede(b, M.dark, M.gomma, 9.4, -.4, 4.2, .2, .5);
    ottica(b, M, -1.6, 8.4, 2.3, .66, 1.42);
    b.canna = [19.5, 0, BZ]; b.mano2 = [6.6, 0, -.45]; b.pt = { ottica: 1, sotto: [9.6, .6], latoLaser: .65, noSil: 0 };
  };
  // Cecchino pesante: color sabbia, enorme, corpo a scatola con le nervature, freno di bocca a freccia
  ARMI.cecchino_pesante = (b, M, mods) => {
    const BZ = .8, ml = mods.mag === 1 ? 3.4 : 2.4;
    b.a(M.met, lastra([[-2.0, .0], [10.8, .0], [10.8, 1.3], [10.5, 1.56], [-2.0, 1.56]], 1.3, .16)); // sopra
    for (let i = 0; i < 9; i++) b.a(M.met2, box(-1.4 + i * 1.3, -.5 + i * 1.3, 1.33, .45, .62), box(-1.4 + i * 1.3, -.5 + i * 1.3, 1.33, .95, 1.12));
    rotaia(b, M.dark, -1.6, 9.8, 1.56, .64, .3);
    b.a(M.nero, box(1.6, 4.0, .3, .5, 1.1, -.52)); b.parte('otturatore', [2.8, -.6, .8], [-2.2, 0, 0], () => { b.a(M.steel, box(1.65, 3.95, .3, .55, 1.05, -.5)); b.a(M.dark, cilY(-1.1, -.6, .15, 4.6, .8, 8)); });
    b.a(M.met, lastra([[-2.0, .05], [4.7, .05], [4.7, -.95], [2.45, -.95], [2.05, -.45], [-2.0, -.45]], 1.1, .14)); // sotto
    b.a(M.dark, lastra([[4.7, .05], [10.7, .05], [10.7, -.2], [10.4, -.38], [4.7, -.38]], 1.0, .1));
    impugna(b, M.dark, -.4, 2.95, .3, 1.1, M.nero);
    grilletto(b, M.dark, M.ferro, .15, -.45, 1.95, 1.0);
    b.parte('caricatore', [3.6, 0, -1], [.3, 0, -3.2], () => { b.a(M.dark, lastra([[2.6, -.5], [4.55, -.5], [4.8, -.9 - ml], [2.85, -1.05 - ml]], .92, .12)); b.a(M.ferro, lastra([[2.8, -.9 - ml], [4.85, -.75 - ml], [4.9, -1.05 - ml], [2.85, -1.25 - ml]], 1.0, .06)); for (const k of [.35, .65]) b.a(M.nero, box(2.7 + k * .25, 4.65 + k * .25, .94, -.6 - ml * k - .1, -.6 - ml * k)); });
    b.a(M.met, lastra([[-2.0, 1.56], [-6.2, 1.56], [-6.6, 1.2], [-6.6, -1.35], [-6.0, -1.5], [-4.8, -.45], [-2.0, -.45]], 1.2, .2, 0, [[[-4.6, .1], [-5.8, .1], [-5.8, -.8]]])); b.a(M.gomma, box(-6.92, -6.56, 1.24, -1.4, 1.3, 0, .1)); b.a(M.dark, box(-5.6, -2.6, .9, 1.56, 1.8, 0, .1));
    const P = [[10.8, .5]]; for (let x = 11.2; x < 19.6; x += 1.2) P.push([x, .5], [x + .14, .43], [x + .95, .42], [x + 1.09, .47]); P.push([20.4, .42]);
    b.a(M.met2, tornio(P, 0, BZ, 12));
    // il freno di bocca a freccia
    b.a(M.dark, tornio([[20.3, .45], [20.5, .52], [22.9, .52], [22.9, .3], [22.6, .3]], 0, BZ, 10, false)); b.a(M.nero, tornio([[22.6, .31], [22.6, 0]], 0, BZ, 10, false));
    for (const x of [21.0, 22.1]) for (const s of [-1, 1]) b.a(M.dark, gira(box(x - .12, x + .12, 1.0, BZ - .5, BZ + .5, s * .8, .06), 'z', s * -.5, x, s * .4, 0)); for (const x of [20.75, 21.85]) b.a(M.nero, box(x, x + .5, 1.07, BZ - .25, BZ + .25));
    bipiede(b, M.dark, M.gomma, 9.4, -.3, 4.5, .2, .52);
    b.a(M.dark, asta([4.4, 0, 1.6], [4.8, 0, 2.9 + 0], .14, 6)); // (attacco del cannocchiale alto)
    ottica(b, M, -.9, 8.6, 2.75, .7, 1.86);
    b.canna = [22.9, 0, BZ]; b.mano2 = [6.8, 0, -.38]; b.pt = { ottica: 1, sotto: [10.0, .4], latoLaser: .72, fiamma: 1.5, noSil: 1 };
  };
  // ── ARMI PESANTI ──
  // Minigun: sei canne che girano ('spin'), motore, maniglie e nastro dei colpi
  ARMI.minigun = (b, M, mods) => {
    const Z = .6;
    b.parte('spin', [2, 0, Z], [0, 0, 0], () => {
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, y = Math.cos(a) * .78, z = Z + Math.sin(a) * .78; b.a(M.steel, tornio([[2, .27], [14.3, .25], [14.3, .14], [14.1, .14]], y, z, 8, false)); b.a(M.nero, tornio([[14.1, .15], [14.1, 0]], y, z, 6, false)); }
      b.a(M.ferro, cil(2, 14.0, .3, 0, Z, 8));
      for (const x of [3.0, 7.6, 12.6]) { b.a(M.dark, tornio([[x, 1.05], [x + .08, 1.16], [x + .42, 1.16], [x + .5, 1.05]], 0, Z, 18)); }
      b.a(M.dark, tornio([[13.6, 1.0], [13.7, 1.2], [14.0, 1.2], [14.0, 1.05]], 0, Z, 18, false));
    });
    b.a(M.met, tornio([[-3.4, 1.0], [-3.2, 1.45], [.6, 1.45], [.8, 1.6], [1.8, 1.6], [2.0, 1.3]], 0, Z, 18)); // il motore
    for (let i = 0; i < 5; i++) b.a(M.nero, cil(-2.6 + i * .6, -2.4 + i * .6, 1.47, 0, Z, 18));
    b.a(M.met2, lastra([[-3.2, -.6], [1.4, -.6], [1.4, -1.5], [.8, -1.9], [-2.6, -1.9], [-3.2, -1.5]], 1.9, .2)); // la scatola sotto
    b.a(M.dark, cilY(.9, 1.7, .75, -1.2, .4, 14)); b.a(M.ferro, cilY(1.7, 1.85, .5, -1.2, .4, 12)); // il motorino elettrico
    // il nastro dei colpi che scende a sinistra
    for (let i = 0; i < 9; i++) { const a = i / 8 * 1.5, y = 1.2 + Math.sin(a) * 1.9, z = .9 - (1 - Math.cos(a)) * 2.6 - (i > 6 ? (i - 6) * .5 : 0); b.a(M.ferro, gira(box(-.9, .9, .5, -.13, .13), 'x', -a * .9).translate(.3, y, z)); b.a(M.brass, cil(-.6, .5, .13, y, z + .02, 6)); }
    b.a(M.verde, lastra([[-1.2, -3.2], [1.9, -3.2], [1.9, -5.4], [-1.2, -5.4]], 1.6, .14, 3.0)); b.a(M.verde2, box(-1.25, 1.95, 1.66, -3.5, -3.2, 3.0, .06));
    // la maniglia sopra
    b.a(M.dark, asta([-2.4, 0, 1.9], [-2.4, 0, 3.45], .2, 8), asta([1.6, 0, 1.9], [1.6, 0, 3.45], .2, 8)); b.a(M.gomma, tornio([[-2.7, .26], [-2.5, .34], [1.7, .34], [1.9, .26]], 0, 3.45, 10));
    // l'impugnatura dietro (a staffa) e quella a pistola
    b.a(M.dark, asta([-3.3, 0, .45], [-3.95, 0, .45], .22, 8), asta([-3.3, 0, -1.85], [-3.95, 0, -1.85], .22, 8)); b.a(M.gomma, cilZ(-2.1, .7, .3, -3.95, 0, 10));
    impugna(b, M.poly, -2.6, 2.5, .1, 1.08, M.poly2); b.a(M.rosso, cilY(.5, .6, .16, -2.9, -1.1, 8));
    // la sbarra sotto le canne con l'impugnatura davanti
    b.a(M.dark, box(1.2, 4.2, .6, -.95, -.6, 0, .08)); b.a(M.poly, pelle([[0, 0, .44, .44], [.3, 0, .5, .5], [2.4, 0, .44, .44], [2.6, 0, .32, .32]], 10, 2.4).rotateY(PI / 2).translate(2.6, 0, -.7));
    b.a(M.dark, box(1.6, 2.4, 1.0, -.7, .1, 0, .08));
    b.canna = [14.3, 0, Z]; b.mano2 = [-.4, 0, 3.95]; b.pt = { noSil: 1, fiamma: 1.4 };
  };
  // Lanciagranate: tamburo grosso a sei colpi, canna larga, calcio
  ARMI.lanciagranate = (b, M, mods) => {
    const CZ = .2, BZ = 1.3, ol = M.tint ? M.met : M.verde, ol2 = M.tint ? M.met2 : M.verde2;
    b.parte('tamburo', [2.2, 0, CZ], [0, 0, 0], () => {
      b.a(ol, tornio([[.7, 1.7], [.85, 1.95], [3.6, 1.95], [3.75, 1.75]], 0, CZ, 20));
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + PI / 2, a2 = a + PI / 6; b.a(M.nero, tornio([[3.752, .62], [3.752, 0]], Math.cos(a) * 1.1, CZ + Math.sin(a) * 1.1, 10, false)); b.a(ol2, tornio([[1.0, .0], [1.3, .3], [3.76, .32]], Math.cos(a2) * 1.9, CZ + Math.sin(a2) * 1.9, 8)); }
    });
    b.a(M.dark, cil(.2, 4.2, .3, 0, CZ, 8));
    b.a(M.dark, lastra([[.2, -1.0], [.7, -1.0], [.7, 2.3], [.2, 2.3], [-.2, 1.2], [-.2, -.4]], 1.5, .2)); // la piastra dietro
    b.a(M.dark, lastra([[3.8, -.9], [4.3, -.9], [4.3, 2.3], [3.8, 2.3]], 1.6, .2)); // la piastra davanti
    b.a(M.dark, box(.2, 4.3, 1.0, 2.15, 2.45, 0, .08)); rotaia(b, M.dark, .4, 6.6, 2.45, .62, .28); b.a(M.dark, box(4.3, 6.8, .5, 2.1, 2.45, 0, .06));
    b.a(M.dark, tornio([[4.3, .9], [4.6, .8], [8.0, .8], [8.1, .95], [8.5, .95], [8.5, .62], [8.2, .62]], 0, BZ, 16, false)); b.a(M.nero, tornio([[8.2, .63], [8.2, 0]], 0, BZ, 14, false)); b.a(ol, cil(5.2, 7.2, .86, 0, BZ, 16));
    b.a(M.dark, box(4.3, 6.6, .7, -.25, .55, 0, .1)); rotaia(b, M.dark, 4.4, 6.5, -.25, .6, .24, 0, 1);
    b.a(M.poly, pelle([[0, 0, .44, .44], [.3, 0, .5, .5], [2.3, 0, .44, .44], [2.5, 0, .32, .32]], 10, 2.4).rotateY(PI / 2 - .1).translate(5.4, 0, -.35)); // impugnatura davanti
    b.a(M.dark, lastra([[-1.6, .3], [.3, .3], [.3, -.4], [-1.0, -.4], [-1.6, -.1]], 1.0, .14));
    impugna(b, M.poly, -.4, 2.8, .27, 1.06, M.poly2);
    grilletto(b, M.dark, M.ferro, .1, -.4, 1.8, 1.0);
    b.a(M.dark, tornio([[-5.4, .36], [-1.5, .36]], 0, .0, 10));
    b.a(M.poly, lastra([[-3.3, .5], [-6.2, .55], [-6.5, .25], [-6.5, -2.2], [-6.0, -2.35], [-5.2, -1.5], [-5.0, -.5], [-3.3, -.45]], .95, .2)); b.a(M.gomma, box(-6.76, -6.48, 1.0, -2.25, .4, 0, .08));
    // il mirino a cerchio
    b.a(M.dark, tornio([[3.2, .4], [3.2, .5], [3.9, .5], [3.9, .4], [3.2, .4]], 0, 3.2, 14, false)); b.a(M.lente, tornio([[3.5, 0], [3.5, .41]], 0, 3.2, 14, false)); b.a(M.glass, tornio([[3.52, .41], [3.52, 0]], 0, 3.2, 14, false));
    b.canna = [8.5, 0, BZ]; b.mano2 = [5.4, 0, -1.0]; b.pt = { noSil: 1, ottica: 1, fiamma: 1.2 };
  };
  // Lanciarazzi: il tubo con la protezione di legno, il razzo a punta davanti
  ARMI.lanciarazzi = (b, M, mods) => {
    const Z = 1.6, ol = M.tint ? M.met : M.verde, ol2 = M.tint ? M.met2 : M.verde2;
    b.a(ol, tornio([[-8.4, 1.3], [-8.2, 1.36], [-6.4, .86], [-6.0, .8], [8.6, .8], [8.8, .98], [9.1, .98], [9.1, .72], [8.8, .72]], 0, Z, 16, false)); // il tubo
    b.a(M.nero, tornio([[-8.4, 0], [-8.4, 1.3]], 0, Z, 16, false), tornio([[8.8, .73], [8.8, 0]], 0, Z, 16, false));
    b.a(M.wood, tornio([[-4.9, .86], [-4.7, 1.0], [-.9, 1.0], [-.7, .86]], 0, Z, 16)); for (const x of [-4.4, -2.8, -1.3]) b.a(M.dark, cil(x - .12, x + .12, 1.03, 0, Z, 16)); // la protezione di legno
    for (const x of [2.6, 6.4]) b.a(M.dark, cil(x - .2, x + .2, .87, 0, Z, 16));
    b.a(M.dark, lastra([[-.9, .85], [1.6, .85], [1.6, .2], [1.2, -.3], [-.6, -.3], [-.9, .1]], .8, .12)); // il gruppo del grilletto
    impugna(b, M.woodD, -.3, 2.7, .12, 1.05); grilletto(b, M.dark, M.ferro, .15, -.3, 1.7, .95);
    b.a(M.dark, box(3.1, 4.1, .7, .5, .85, 0, .08)); b.a(M.woodD, pelle([[0, 0, .44, .44], [.3, 0, .5, .5], [2.2, 0, .46, .46], [2.4, 0, .34, .34]], 10, 2.4).rotateY(PI / 2).translate(3.6, 0, .5)); // impugnatura davanti
    // il mirino ottico a sinistra e quelli di ferro sopra
    b.a(M.dark, box(1.2, 2.4, .5, 1.9, 2.5, 1.0, .08), lastra([[.9, 2.4], [3.4, 2.4], [3.4, 3.3], [2.6, 3.5], [.9, 3.2]], .8, .14, 1.25)); b.a(M.gomma, tornio([[.3, .45], [.95, .36]], 1.25, 2.85, 10)); b.a(M.glass, tornio([[3.41, .34], [3.41, 0]], 1.25, 2.9, 10, false));
    b.a(M.dark, lastra([[5.0, 2.35], [5.5, 2.35], [5.4, 3.1], [5.1, 3.1]], .16, .03), lastra([[-.4, 2.35], [.2, 2.35], [.1, 3.0], [-.3, 3.0]], .5, .05, 0, [[[-.22, 2.6], [.02, 2.6], [.02, 2.85], [-.22, 2.85]]]));
    // il razzo
    b.a(M.ferro, cil(8.7, 9.8, .42, 0, Z, 10)); b.a(ol2, tornio([[9.7, .45], [11.3, 1.2], [11.9, 1.25], [13.6, .5], [14.3, .22]], 0, Z, 16)); b.a(M.steel, tornio([[14.3, .22], [14.7, .2], [14.9, .08]], 0, Z, 10)); b.a(M.giallo, cil(11.55, 11.75, 1.27, 0, Z, 16));
    b.canna = [14.9, 0, Z]; b.mano2 = [3.6, 0, -.3]; b.pt = { noSil: 1, ottica: 1, fiamma: 1.3 };
  };
  // ── SPADE, LANCIA E ATTREZZI (il manico passa per il punto 0,0,0 e va lungo x) ──
  function spada(b, M, o) {
    const { L = 10.5, w = 1.2, lama, guardia, manico, gemma, G = 1.9 } = o;
    b.a(guardia, sfera(.5, -1.6, 0, 0, 10, 8)); b.a(manico, tornio([[-1.25, .3], [-.4, .36], [.6, .36], [1.2, .32]], 0, 0, 10)); for (let i = 0; i < 4; i++) b.a(guardia, cil(-.95 + i * .55, -.83 + i * .55, .385, 0, 0, 10));
    b.a(guardia, lastra([[1.15, -G], [1.5, -G - .25], [1.75, -G], [1.7, -.5], [1.9, 0], [1.7, .5], [1.75, G], [1.5, G + .25], [1.15, G], [1.25, .5], [1.2, -.5]], .5, .16)); // la guardia
    if (gemma) b.a(gemma, sposta(scala(sfera(.34, 0, 0, 0, 8, 6), 1, 1.2, 1), 1.5, 0, 0));
    const x0 = 1.8, x1 = x0 + L, hw = w / 2;
    // la lama: a losanga, con la punta
    const P = [], N = [], sec = [[x0, hw], [x1 - 1.6, hw * .85], [x1, 0]], T2 = .14;
    const quad = (a, b2, c, d) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b2, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
    for (let i = 0; i < 2; i++) { const [xa, ha] = sec[i], [xb, hb] = sec[i + 1]; for (const sy of [1, -1]) for (const sz of [1, -1]) { const a = [xa, sy * T2, 0], b2 = [xb, sy * T2 * (hb ? 1 : 0), 0], c = [xb, 0, sz * hb], d = [xa, 0, sz * ha]; b.a(lama, sy * sz > 0 ? quad(a, b2, c, d) : quad(a, d, c, b2)); } }
    if (o.sguscio) b.a(o.sguscio, box(x0 + .1, x1 - 2.6, T2 * 2 + .03, -.1, .1));
  }
  ARMI.spada = (b, M) => spada(b, M, { lama: pho('#b9c1c9', 150, { specular: 0xffffff }), guardia: pho('#77593a', 70), manico: lam('#3a2414'), sguscio: pho('#8a929a', 120) });
  ARMI.spada_argento = (b, M) => spada(b, M, { lama: pho('#eef2f6', 200, { specular: 0xffffff }), guardia: pho('#c8d0d8', 160, { specular: 0xffffff }), manico: lam('#2a3a6a'), gemma: pho('#3a7aff', 200, { specular: 0xffffff, emissive: 0x0a1a50 }), sguscio: pho('#b0b8c2', 160) });
  ARMI.spada_diamante = (b, M) => spada(b, M, { lama: pho('#8aeef8', 220, { specular: 0xffffff, emissive: 0x0e4a52 }), guardia: pho('#e8b830', 160, { specular: 0xfff0b0 }), manico: lam('#2a6a8a'), gemma: pho('#ff3a5a', 200, { specular: 0xffffff, emissive: 0x400010 }), sguscio: pho('#5ac8d8', 160) });
  ARMI.spadone = (b, M) => spada(b, M, { L: 13.5, w: 1.9, G: 2.5, lama: pho('#9aa2b0', 170, { specular: 0xffffff }), guardia: pho('#e0b030', 160, { specular: 0xfff0b0 }), manico: lam('#3a1016'), gemma: pho('#b01020', 200, { specular: 0xffffff, emissive: 0x400008 }), sguscio: pho('#5a6070', 120) });
  ARMI.lancia = (b, M) => {
    b.a(M.wood, tornio([[-7, .28], [14.8, .25]], 0, 0, 8)); for (const x of [-1.3, 1.3]) b.a(M.woodD, cil(x - .5, x + .5, .32, 0, 0, 8));
    b.a(M.ferro, tornio([[14.6, .36], [16.0, .3]], 0, 0, 8));
    b.a(M.steel, scala(tornio([[15.9, .25], [17.0, .95], [20.6, .02]], 0, 0, 4), 1, .3, 1)); b.a(lam('#b02a26'), tornio([[14.0, .3], [14.6, .42], [14.75, .3]], 0, 0, 8));
  };
  ARMI.motosega = (b, M) => {
    const bk = lam('#1e2024'), st = M.steel;
    b.a(M.arancio, lastra([[-1.5, -2.9], [3.6, -2.9], [3.9, -2.4], [3.9, .2], [3.2, .7], [-1.0, .7], [-1.5, .2]], 2.6, .3)); // il motore
    b.a(bk, lastra([[-1.2, .7], [2.0, .7], [1.6, 1.5], [-.8, 1.5]], 2.2, .2)); for (let i = 0; i < 5; i++) b.a(bk, box(-.9 + i * .5, -.7 + i * .5, 2.64, -2.2, -.3));
    b.a(M.ferro, cilY(1.3, 1.5, .8, 1.6, -1.2, 12)); b.a(bk, cilY(1.5, 1.6, .3, 1.6, -1.2, 8));
    b.a(bk, asta([-1.4, 0, -2.4], [-3.0, 0, -2.3], .3, 8), asta([-3.0, 0, -2.3], [-3.2, 0, .3], .32, 8), asta([-3.2, 0, .3], [-1.2, 0, .9], .3, 8)); // la maniglia dietro
    b.a(bk, asta([2.5, -1.9, -1.4], [2.5, -1.9, 2.0], .22, 8), asta([2.5, -1.9, 2.0], [2.5, 1.9, 2.0], .25, 8), asta([2.5, 1.9, 2.0], [2.5, 1.9, -1.4], .22, 8)); // la maniglia sopra
    b.a(st, lastra([[3.8, -2.0], [13.0, -2.0], [13.9, -1.6], [14.2, -1.1], [13.9, -.6], [13.0, -.2], [3.8, -.2]], .3, .08)); // la barra
    b.a(bk, lastra([[3.8, -2.12], [13.05, -2.12], [14.0, -1.7], [14.34, -1.1], [14.0, -.5], [13.05, -.08], [3.8, -.08]], .2, .02, 0, [[[3.9, -1.98], [13.0, -1.98], [13.85, -1.6], [14.15, -1.1], [13.85, -.6], [13.0, -.22], [3.9, -.22]]]));
    for (let i = 0; i < 13; i++) for (const z of [-2.2, -.05]) b.a(M.ferro, box(4.2 + i * .72, 4.5 + i * .72, .26, z - .08, z + .08));
  };
  ARMI.trivella = (b, M) => {
    const bk = lam('#1e2024');
    b.a(M.giallo, lastra([[-1.8, -.6], [3.2, -.6], [3.6, .0], [3.6, 1.5], [3.0, 1.9], [-1.4, 1.9], [-1.8, 1.4]], 1.8, .3)); b.a(bk, box(-1.9, -.4, 1.86, -.3, 1.6, 0, .12)); for (let i = 0; i < 4; i++) b.a(lam('#3a3c40'), box(-1.5 + i * .35, -1.35 + i * .35, 1.9, .1, 1.3));
    impugna(b, bk, -.4, 3.0, .15, 1.25); b.a(M.giallo, sposta(gira(box(-1.3, 1.5, 1.9, -4.3, -3.1, 0, .2), 'y', .15), -.4, 0, 0)); b.a(bk, sposta(gira(box(-1.3, 1.5, 1.95, -3.25, -3.0), 'y', .15), -.4, 0, 0));
    b.a(M.rossoV, lastra([[.5, -.6], [.9, -.6], [.8, -1.3], [.5, -1.2]], .4, .05));
    b.a(bk, tornio([[3.6, .75], [4.6, .7], [5.0, .5]], 0, .9, 12));
    b.parte('spin', [5, 0, .9], [0, 0, 0], () => { b.a(M.steel, tornio([[5.0, .22], [9.2, .2], [9.8, .0]], 0, .9, 8)); for (let i = 0; i < 9; i++) b.a(M.ferro, gira(box(5.3 + i * .45, 5.6 + i * .45, .62, -.06, .06), 'x', i * .8).translate(0, 0, .9)); });
  };
  ARMI.canna = (b, M) => {
    b.a(lam('#c89a60'), tornio([[-2.6, .34], [-2.4, .42], [1.0, .4], [1.2, .3]], 0, 0, 10)); b.a(lam('#22252a'), cil(-2.8, -2.6, .38, 0, 0, 10), cil(1.2, 2.0, .3, 0, 0, 10));
    b.a(lam('#6a3a20'), tornio([[2.0, .26], [23.2, .06]], 0, 0, 8));
    b.a(M.steel, tornioY([[-.35, .9], [-.25, 1.0], [.25, 1.0], [.35, .9]], .4, -1.25, 14)); b.a(lam('#22252a'), box(.1, .7, .3, -.45, -.25), cilY(.35, .9, .12, .4, -1.25, 6), sfera(.2, .4, .95, -1.25, 6, 5));
    for (const x of [6, 11, 16, 20.5, 23.1]) { const g = new T.TorusGeometry(.24 - x * .004, .045, 4, 8); g.rotateY(PI / 2); g.translate(x, 0, -.34 + x * .006); b.a(M.steel, nonIdx(g)); }
  };
  // ── i pezzi aggiunti in armeria: silenziatore, mirino, laser, impugnatura davanti ──
  function accessori(b, M, mods) {
    const c = b.canna, pt = b.pt || {};
    if (mods.sil === 1 && !b.silFatto && !pt.noSil) { const len = pt.pist ? 3.4 : 4.2; silenz(b, M.dark, M.nero, M.nero, c[0] - .1, c[2], len, pt.pist ? .5 : .55); c[0] += len - .1; }
    if (mods.sight === 1 && pt.rail && !pt.ottica) puntoRosso(b, M, pt.rail[0], pt.rail[1]);
    if (mods.laser === 1 && pt.sotto) {
      const [x, z] = pt.sotto, y = pt.latoLaser ? pt.latoLaser : 0, zz = pt.latoLaser ? z : z - .62;
      b.a(M.dark, box(x - .7, x + .7, .62, zz, zz + .62, y, .1)); b.a(M.rosso, tornio([[x + .705, .14], [x + .705, 0]], y, zz + .31, 8, false));
    }
    if (mods.grip === 1 && pt.presa) { const [x, z] = pt.presa; b.a(M.poly2, pelle([[0, 0, .42, .42, 2.4], [.3, 0, .46, .46, 2.4], [2.3, 0, .4, .4, 2.4], [2.5, 0, .3, .3, 2.4]], 10).rotateY(PI / 2 - .08).translate(x, 0, z)); }
  }
  const INFO = {
    pistola: 'blk', pistola_auto: 'blk', pistola_silenziata: 'grey', pistolone: 'steel', revolver: 'gold',
    mitraglietta: 'blk', mitra: 'grey', mitra_tamburo: 'blk', assalto: 'blk', assalto_pesante: 'olive', carabina: 'blk', mitragliatrice: 'blk',
    fucile: 'blk', pompa_carica: 'red', fucile_tattico: 'tan', fucile_caccia: 'blk', fucile_mirino: 'olive', fucile_precisione: 'blk', cecchino_pesante: 'tan',
    minigun: 'grey', lanciagranate: 'olive', lanciarazzi: 'olive',
  };
  const cache = new WeakMap();
  function crea(k, mods = {}) {
    const f = ARMI[k]; if (!f) return null;
    const M = materiali(INFO[k], mods), b = new Arma();
    f(b, M, mods);
    if (INFO[k]) accessori(b, M, mods);
    const m = b.fine({ chiave: k, arma: INFO[k] ? 1 : 0 });
    if (INFO[k]) { // la fiammata: quella del gioco (a3Flash) se c'è
      const c = b.canna, s = b.pt && b.pt.pist ? .9 : b.pt && b.pt.fiamma || 1.15;
      if (typeof a3Flash === 'function') { a3Flash(m, c[0], c[2], s); const fl = m.getObjectByName('flash'); if (fl) fl.position.y = c[1] || 0; }
      else { const fl = new T.Group(); fl.name = 'flash'; fl.visible = false; fl.position.set(c[0], c[1] || 0, c[2]); m.add(fl); }
    }
    return m;
  }
  // muove i pezzi: A = { kick: 0-1 (rinculo), pump: 0-1 (pompa), rl: 0-1 (ricarica), spin: angolo, colpi: numero di colpi sparati }
  function anima(m, A = {}) {
    const ud = m && m.userData; if (!ud || !ud.a3d || !ud.parti) return;
    let c = cache.get(m); if (!c) { c = {}; for (const n in ud.parti) c[n] = m.getObjectByName(n); cache.set(m, c); }
    const put = (n, k) => { const o = c[n], d = ud.parti[n]; if (o && d) o.position.set(d.o[0] + d.corsa[0] * k, d.o[1] + d.corsa[1] * k, d.o[2] + d.corsa[2] * k); };
    const kick = A.kick || 0, rl = A.rl > 0 && A.rl < 1 ? Math.sin(A.rl * PI) : 0;
    put('carrello', Math.min(1, kick * 1.2)); put('otturatore', ud.parti.otturatore && ud.parti.otturatore.mano ? (A.pump || 0) : Math.min(1, kick * 1.2)); put('pompa', A.pump || 0); put('caricatore', Math.min(1, rl * 1.6));
    if (c.tamburo) c.tamburo.rotation.x = (A.colpi || 0) * PI / 3 + (rl ? 0 : -kick * PI / 3);
    if (c.spin && A.spin != null) c.spin.rotation.x = A.spin;
  }
  return { crea, anima, ARMI, INFO, chiavi: () => Object.keys(ARMI), arnesi: { lastra, box, tornio, pelle, cil, cilY, cilZ } };
})();
// il modello nuovo di un'arma (o null se non c'è): mods = { sil, mag, sight, laser, grip, skin } come gmods(k)
function g3Arma3D(k, mods) { try { return A3D.crea(k, mods || {}); } catch (err) { console.warn('arma 3D nuova', k, err); return null; } }
// muove carrello, pompa, caricatore, tamburo, canne che girano
function g3Arma3DAnima(m, A) { A3D.anima(m, A); }
