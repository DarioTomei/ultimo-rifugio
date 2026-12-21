// Tira fuori dal gioco (index.html) il collo del corpo Blender e i vestiti intorno al collo,
// così gli script di Blender possono attaccarci la testa.   node estrai_collo.js [percorso/index.html]
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../../../index.html'), 'utf8');
const m = html.match(/^const G3BL = (\{.*\});?\s*$/m); if (!m) throw new Error('G3BL non trovato');
const G3BL = JSON.parse(m[1]);
function piece(k) {
  const p = G3BL.p[k], u = new Uint8Array(Buffer.from(p.b, 'base64')), n = p.n, t = p.t; let o = 0;
  const cut = len => u.slice(o, o += len);
  const q = new Int16Array(cut(n * 6).buffer), si = cut(n * 4), sw = cut(n * 4); cut(n); cut(n); const ix = new Uint16Array(cut(t * 6).buffer);
  const P = []; for (let i = 0; i < n * 3; i++) P.push(+((q[i] + 32768) / 65535 * G3BL.rs[i % 3] + G3BL.rx[i % 3]).toFixed(4));
  return { P, ix: Array.from(ix), si, sw };
}
const out = { j: G3BL.j };
for (const k of ['body', 'hoodie', 'tee']) { // solo sopra il petto
  const p = piece(k), keep = new Map(), P = [], I = [], SI = [], SW = [];
  for (let f = 0; f < p.ix.length; f += 3) {
    const t = [p.ix[f], p.ix[f + 1], p.ix[f + 2]];
    if (Math.min(...t.map(v => p.P[v * 3 + 2])) < 16.8) continue;
    for (const v of t) { if (!keep.has(v)) { keep.set(v, P.length / 3); P.push(p.P[v * 3], p.P[v * 3 + 1], p.P[v * 3 + 2]); for (let j = 0; j < 4; j++) { SI.push(p.si[v * 4 + j]); SW.push(p.sw[v * 4 + j]); } } I.push(keep.get(v)); }
  }
  out[k] = { P, I, SI, SW };
}
fs.mkdirSync(path.join(__dirname, 'dati'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dati/collo_gioco.json'), JSON.stringify(out));
console.log('scritto dati/collo_gioco.json', Object.keys(out).map(k => k + ':' + (out[k].P ? out[k].P.length / 3 : '')).join(' '));
