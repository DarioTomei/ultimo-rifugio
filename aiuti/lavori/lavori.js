// ════════════════════════════════════════════════════════════════════════════
//  I LAVORI VERI (blocco di aiuto "lavori" — tutto col prefisso lav_ / LAV)
//  15 mestieri con turni, minigiochi, paga, promozioni (5 gradi), divisa,
//  mezzo di servizio, lavoro in coppia online e la schermata «I miei lavori».
//  Da incollare DENTRO lo script del gioco, subito prima della riga
//  «window.__ultimo = {».  Si aggancia da solo (vedi lav_aggancia in fondo).
//  Non usa file esterni: solo THREE e le funzioni del gioco.
// ════════════════════════════════════════════════════════════════════════════
const LAV_XP = [0, 4, 10, 20, 34];            // stelle che servono per ogni grado
const LAV_MULT = [1, 1.25, 1.6, 2, 2.5];      // la paga sale a ogni promozione
const LAV_JOBS = {
  // ── nei locali (al banco) ──
  barista: { n: 'Barista', ic: '☕', col: '#c8843a', tipo: 'banco', locale: 'bar', base: 1700, giri: 4, giochi: ['ordine'],
    gradi: ['Apprendista', 'Barista', 'Barista esperto', 'Capo barista', 'Re del caffè'], div: { ma: 2, mc: 0, pa: 0, pc: 1 },
    d: 'Prepara caffè, cappuccini e frullati: tocca gli ingredienti nell\'ordine giusto.',
    ingr: { caffe: ['☕', 'Caffè'], latte: ['🥛', 'Latte'], cacao: ['🍫', 'Cacao'], ghiaccio: ['🧊', 'Ghiaccio'], arancia: ['🍊', 'Arancia'], limone: ['🍋', 'Limone'], fragola: ['🍓', 'Fragola'], zucchero: ['🍯', 'Zucchero'], te: ['🍵', 'Tè'], panna: ['🍦', 'Panna'] },
    ricette: [['un espresso', ['caffe', 'zucchero']], ['una spremuta', ['arancia', 'arancia', 'ghiaccio']], ['un cappuccino', ['caffe', 'latte', 'cacao']], ['un tè freddo', ['te', 'limone', 'ghiaccio']], ['una cioccolata', ['latte', 'cacao', 'panna']], ['un frullato', ['fragola', 'latte', 'ghiaccio', 'zucchero']], ['un caffè shakerato', ['caffe', 'ghiaccio', 'zucchero', 'panna']], ['un marocchino', ['caffe', 'cacao', 'latte', 'panna', 'cacao']]] },
  cameriere: { n: 'Cameriere', ic: '🍽️', col: '#e85a8a', tipo: 'giro', locale: 'ristorante', base: 2000,
    gradi: ['Aiuto in sala', 'Cameriere', 'Cameriere esperto', 'Capo sala', 'Maître'], div: { ma: 3, mc: 1, pa: 0, pc: 1 },
    d: 'Vai ai tavoli a prendere gli ordini, ricordali, poi porta ogni piatto al tavolo giusto.',
    piatti: [['🍕', 'la pizza'], ['🍝', 'la pasta'], ['🍔', 'l\'hamburger'], ['🥗', 'l\'insalata'], ['🍰', 'la torta'], ['🍟', 'le patatine'], ['🍣', 'il sushi'], ['🍦', 'il gelato']] },
  cuoco: { n: 'Cuoco', ic: '👨‍🍳', col: '#f0f0f0', tipo: 'banco', locale: 'ristorante', base: 2200, giri: 4, giochi: ['ordine', 'tempo'],
    gradi: ['Lavapiatti', 'Aiuto cuoco', 'Cuoco', 'Capo cuoco', 'Chef stellato'], div: { ma: 2, mc: 0, pa: 0, pc: 0, ac: 3 },
    d: 'Metti gli ingredienti nel piatto nell\'ordine giusto e gira la padella al momento giusto.',
    ingr: { pasta: ['🍝', 'Pasta'], pomodoro: ['🍅', 'Pomodoro'], formaggio: ['🧀', 'Formaggio'], carne: ['🥩', 'Carne'], insalata: ['🥬', 'Insalata'], pane: ['🍞', 'Pane'], uovo: ['🥚', 'Uovo'], cipolla: ['🧅', 'Cipolla'], pesce: ['🐟', 'Pesce'], funghi: ['🍄', 'Funghi'] },
    ricette: [['pasta al pomodoro', ['pasta', 'pomodoro', 'formaggio']], ['frittata', ['uovo', 'uovo', 'cipolla']], ['pizza ai funghi', ['pomodoro', 'formaggio', 'funghi']], ['hamburger', ['pane', 'carne', 'formaggio', 'insalata']], ['carbonara', ['pasta', 'uovo', 'formaggio', 'carne']], ['pesce al forno', ['pesce', 'pomodoro', 'cipolla', 'insalata']], ['insalatona', ['insalata', 'pomodoro', 'formaggio', 'uovo', 'funghi']]],
    tempo: { tit: 'Gira la padella!', verbo: 'GIRA!', ic: '🍳' } },
  cassiere: { n: 'Cassiere', ic: '🛒', col: '#5ae08a', tipo: 'banco', locale: 'supermercato', base: 1800, giri: 4, giochi: ['cassa'],
    gradi: ['Commesso in prova', 'Cassiere', 'Cassiere veloce', 'Capo reparto', 'Direttore'], div: { ma: 11, mc: 3, pa: 0, pc: 10 },
    d: 'Passa la spesa alla cassa, fai il conto e dai il resto giusto.',
    merce: [['🍎', 'Mela', 2], ['🍞', 'Pane', 3], ['🥛', 'Latte', 4], ['🧀', 'Formaggio', 6], ['🍫', 'Cioccolato', 5], ['🧃', 'Succo', 3], ['🍝', 'Pasta', 2], ['🧻', 'Carta', 7], ['🧼', 'Sapone', 4], ['🍪', 'Biscotti', 5]] },
  fioraio: { n: 'Fioraio', ic: '💐', col: '#ff8ac8', tipo: 'banco', locale: 'fiori', base: 1700, giri: 4, giochi: ['ordine', 'ordine', 'cassa'],
    gradi: ['Garzone', 'Fioraio', 'Fioraio esperto', 'Maestro dei mazzi', 'Artista dei fiori'], div: { ma: 11, mc: 6, pa: 0, pc: 13 },
    d: 'Componi i mazzi di fiori come li chiede il cliente e fai il conto.',
    ingr: { rosa: ['🌹', 'Rosa'], tulipano: ['🌷', 'Tulipano'], girasole: ['🌻', 'Girasole'], margherita: ['🌼', 'Margherita'], pesco: ['🌸', 'Fior di pesco'], ibisco: ['🌺', 'Ibisco'], foglie: ['🌿', 'Foglie'], fiocco: ['🎀', 'Fiocco'], spighe: ['🌾', 'Spighe'], acqua: ['💧', 'Acqua'] },
    ricette: [['un mazzo di rose', ['rosa', 'rosa', 'foglie']], ['un mazzo di primavera', ['tulipano', 'margherita', 'fiocco']], ['un mazzo di girasoli', ['girasole', 'girasole', 'spighe', 'fiocco']], ['un mazzo tropicale', ['ibisco', 'ibisco', 'foglie', 'acqua']], ['un mazzo rosa', ['pesco', 'tulipano', 'rosa', 'fiocco']], ['un mazzo da sposa', ['rosa', 'pesco', 'margherita', 'foglie', 'fiocco']]],
    merce: [['🌹', 'Rosa', 4], ['🌷', 'Tulipano', 3], ['🌻', 'Girasole', 5], ['🌼', 'Margherita', 2], ['🌺', 'Ibisco', 6], ['🪴', 'Piantina', 8], ['🎀', 'Fiocco', 1]] },
  animali: { n: 'Commesso degli animali', ic: '🐶', col: '#4ab0e8', tipo: 'banco', locale: 'animali', base: 1700, giri: 4, giochi: ['colpisci', 'ordine'],
    gradi: ['Aiutante', 'Commesso', 'Amico degli animali', 'Capo negozio', 'Dottor Cucciolo'], div: { ma: 11, mc: 8, pa: 0, pc: 16 },
    d: 'Fai il bagnetto ai cuccioli (togli le macchie di fango) e dai a ognuno la pappa giusta.',
    ingr: { osso: ['🦴', 'Osso'], acqua: ['💧', 'Acqua'], pesce: ['🐟', 'Pesce'], latte: ['🥛', 'Latte'], carota: ['🥕', 'Carota'], insalata: ['🥬', 'Insalata'], semi: ['🌾', 'Semi'], mela: ['🍎', 'Mela'], formaggio: ['🧀', 'Formaggio'], fragola: ['🍓', 'Fragola'] },
    ricette: [['la pappa del cane 🐶', ['osso', 'acqua']], ['la pappa del gatto 🐱', ['pesce', 'latte']], ['la pappa del coniglio 🐰', ['carota', 'insalata', 'acqua']], ['la pappa del pappagallo 🦜', ['semi', 'mela', 'acqua']], ['la pappa del criceto 🐹', ['semi', 'carota', 'formaggio']], ['la pappa della tartaruga 🐢', ['insalata', 'fragola', 'acqua', 'mela']]],
    colpisci: { tit: 'Bagnetto! Togli le macchie di fango', ic: '🟤', sfondo: '🐶' } },
  meccanico: { n: 'Meccanico', ic: '🔧', col: '#7a8aa0', tipo: 'banco', locale: 'officina', base: 2400, giri: 4, giochi: ['tempo', 'ordine'],
    gradi: ['Garzone', 'Meccanico', 'Meccanico esperto', 'Capo officina', 'Mago dei motori'], div: { ma: 0, mc: 9, pa: 3, pc: 9, ac: 3 },
    d: 'Stringi i bulloni al momento giusto e monta i pezzi nell\'ordine giusto.',
    ingr: { chiave: ['🔧', 'Chiave'], ruota: ['🛞', 'Ruota'], bullone: ['🔩', 'Bullone'], olio: ['🛢️', 'Olio'], batteria: ['🔋', 'Batteria'], faro: ['💡', 'Faro'], spugna: ['🧽', 'Spugna'], benzina: ['⛽', 'Benzina'] },
    ricette: [['il cambio gomma', ['chiave', 'ruota', 'bullone']], ['il cambio dell\'olio', ['chiave', 'olio', 'bullone']], ['la batteria nuova', ['chiave', 'batteria', 'bullone', 'faro']], ['il tagliando', ['olio', 'batteria', 'ruota', 'spugna']], ['la revisione completa', ['chiave', 'olio', 'ruota', 'faro', 'benzina']]],
    tempo: { tit: 'Stringi i bulloni!', verbo: 'STRINGI!', ic: '🔩' } },
  // ── in giro per la città ──
  tassista: { n: 'Tassista', ic: '🚕', col: '#ffd23b', tipo: 'giro', base: 2400, mezzo: { m: null, c: 13, n: 'taxi' },
    gradi: ['Autista in prova', 'Tassista', 'Tassista esperto', 'Tassista di lusso', 'Re della strada'], div: { ma: 2, mc: 5, pa: 0, pc: 1, ac: 3 },
    d: 'Sali sul taxi, vai a prendere i clienti e portali dove vogliono. Più sei veloce, più mancia prendi.' },
  corriere: { n: 'Corriere', ic: '📦', col: '#c89a5a', tipo: 'giro', base: 2200, mezzo: { m: 'suv', c: 4, n: 'furgone' },
    gradi: ['Fattorino', 'Corriere', 'Corriere espresso', 'Capo spedizioni', 'Corriere lampo'], div: { ma: 11, mc: 13, pa: 5, pc: 13, ac: 3 },
    d: 'Porta i pacchi alle porte delle case. Col furgone o a piedi; in due con un amico si prende di più.' },
  postino: { n: 'Postino', ic: '✉️', col: '#4a8aff', tipo: 'giro', base: 1600,
    gradi: ['Portalettere in prova', 'Postino', 'Postino esperto', 'Capo ufficio', 'Direttore delle poste'], div: { ma: 2, mc: 8, pa: 0, pc: 10, ac: 3 },
    d: 'Fai il giro a piedi e imbuca le lettere nelle cassette del quartiere.' },
  netturbino: { n: 'Netturbino', ic: '🚛', col: '#5ad06a', tipo: 'giro', base: 1900, mezzo: { m: 'suv', c: 3, n: 'camion dei rifiuti' },
    gradi: ['Spazzino', 'Netturbino', 'Autista del camion', 'Capo squadra', 'Eroe della città pulita'], div: { ma: 0, mc: 4, pa: 3, pc: 4 },
    d: 'Fai il giro dei cassonetti, svuotali e porta tutto al centro di raccolta.' },
  pompiere: { n: 'Pompiere', ic: '🚒', col: '#ff5a3a', tipo: 'giro', base: 3000, mezzo: { m: 'suv', c: 0, n: 'camion dei pompieri' },
    gradi: ['Recluta', 'Pompiere', 'Pompiere scelto', 'Caposquadra', 'Comandante'], div: { ma: 12, mc: 3, pa: 8, pc: 10, ac: 7 },
    d: 'Corri dove c\'è un incendio e spegni tutte le fiamme con l\'idrante.',
    colpisci: { tit: 'Spegni le fiamme!', ic: '🔥', sfondo: '🏠' } },
  medico: { n: 'Medico dell\'ambulanza', ic: '🚑', col: '#ff6a8a', tipo: 'giro', base: 3000, mezzo: { m: 'suv', c: 10, n: 'ambulanza' },
    gradi: ['Volontario', 'Soccorritore', 'Infermiere', 'Medico', 'Primario'], div: { ma: 2, mc: 0, pa: 0, pc: 0 },
    d: 'Raggiungi chi sta male, fagli il massaggio al cuore a ritmo e portalo alla clinica.',
    tempo: { tit: 'Massaggio al cuore: a ritmo!', verbo: 'PREMI!', ic: '❤️' } },
  muratore: { n: 'Muratore', ic: '🧱', col: '#d8743a', tipo: 'giro', base: 2100,
    gradi: ['Manovale', 'Muratore', 'Muratore esperto', 'Capo cantiere', 'Mastro costruttore'], div: { ma: 4, mc: 0, pa: 0, pc: 16, ac: 3 },
    d: 'Prendi i mattoni dal mucchio e posali dritti sul muro: il muro cresce davvero.',
    tempo: { tit: 'Posa il mattone dritto!', verbo: 'POSA!', ic: '🧱' } },
  pilota: { n: 'Pilota', ic: '✈️', col: '#c08aff', tipo: 'giro', base: 4200,
    gradi: ['Allievo pilota', 'Pilota', 'Pilota esperto', 'Comandante', 'Asso del cielo'], div: { ma: 3, mc: 10, pa: 0, pc: 10, ac: 1 },
    d: 'Sali sull\'elicottero o sull\'aereo dell\'aeroporto, passa dentro tutti i fari in cielo e torna ad atterrare.' },
};
const LAV_K = Object.keys(LAV_JOBS);
const LAV = { S: null, ui: null, tok: 0, posti: {}, veri: {}, on: 0, cool: null, prog: 0, mezzo: null, dentro: 0, g3: null, t: 0, bar: null, divT: 0, pulito: 0 };
if (typeof NET_BG !== 'undefined') NET_BG.add('lav'); // online il mondo va avanti mentre giochi un minigioco

// ── i dati che si salvano (dentro P, quindi col salvataggio del gioco) ──
function lav_dati() {
  if (!P.lav || P.lav.v !== 1) P.lav = { v: 1, c: {}, tot: 0, turni: 0, pp: {} };
  return P.lav;
}
const lav_car = k => { const D = lav_dati(); return D.c[k] || (D.c[k] = { xp: 0, turni: 0, guad: 0, best: 0 }); };
function lav_liv(k) { const xp = lav_car(k).xp; let l = 1; for (let i = 1; i < LAV_XP.length; i++) if (xp >= LAV_XP[i]) l = i + 1; return l; }
const lav_delGiorno = () => LAV_K[(day() * 7 + 3) % LAV_K.length];
const lav_notte = () => darkness() > .4;
function lav_pagaBase(k) { const J = LAV_JOBS[k]; return Math.round(J.base * LAV_MULT[lav_liv(k) - 1] * (lav_delGiorno() === k ? 1.5 : 1) / 10) * 10; }
const lav_sfx = n => { try { if (SOUNDS[n]) sfx(n); } catch (e) { /* niente suono */ } };
const lav_rnd = () => Math.random();
const lav_mescola = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(lav_rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lav_esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ── i posti di lavoro ──
// Posto vero: lo dà il locale con lav_posto('barista', x, y, 'Bar Sport').  Se non c'è, il lavoro ha un
// posto provvisorio in città (un chioschetto colorato) così funziona anche da solo.
function lav_posto(k, x, y, nome, ins) { if (!LAV_JOBS[k]) return false; LAV.veri[k] = { x: Math.round(x), y: Math.round(y), n: nome || LAV_JOBS[k].n, ins: ins || 0 }; delete LAV.posti[k]; return true; }
function lav_libero(x, y, r) { return x > 40 && y > 40 && x < MW * TS - 40 && y < MH * TS - 40 && !blocked(x, y, r || 6, null); }
function lav_strada(x0, y0, rmin, rmax, avoid, soloStrada, largo) { // un punto libero su strada o piazza
  for (let t = 0; t < 260; t++) {
    const a = lav_rnd() * Math.PI * 2, d = rmin + lav_rnd() * (rmax - rmin), x = Math.round(x0 + Math.cos(a) * d), y = Math.round(y0 + Math.sin(a) * d);
    if (!lav_libero(x, y, soloStrada ? 9 : 6)) continue;
    const k = tileAt(Math.floor(x / TS), Math.floor(y / TS));
    if (soloStrada ? k !== PATH : (k !== PLAZA && k !== PATH)) continue;
    if (avoid && avoid.some(p => Math.hypot(p[0] - x, p[1] - y) < (largo || 46))) continue;
    return [x, y];
  }
  if (rmax < 3000) return lav_strada(x0, y0, rmin * .5, rmax * 2.2, avoid, soloStrada, largo);
  return [Math.round(x0), Math.round(y0)];
}
function lav_trovaPosto(k) { // posto provvisorio, scelto una volta e poi salvato
  const D = lav_dati(), sv = D.pp[k];
  if (sv && sv[2] === seed) return { x: sv[0], y: sv[1], n: LAV_JOBS[k].n + ' (posto provvisorio)', finto: 1, ins: 0 };
  const imp = (typeof impiegoOf === 'function' && impiegoOf()) || ents.find(e => e.t === 'jobs') || { x: P.x, y: P.y };
  const vicino = (t, kk) => ents.filter(e => e.t === t && (!kk || e.k === kk)).sort((a, b) => Math.hypot(a.x - imp.x, a.y - imp.y) - Math.hypot(b.x - imp.x, b.y - imp.y))[0];
  const usati = Object.values(D.pp).filter(q => q[2] === seed);
  let c = imp, r0 = 60, r1 = 280;
  if (k === 'cassiere') { const s = vicino('shop', 'super'); if (s) { c = s; r0 = 16; r1 = 60; } }
  else if (k === 'medico') { const s = vicino('clinic'); if (s) { c = s; r0 = 16; r1 = 60; } }
  else if (k === 'meccanico') { const s = vicino('dealer') || vicino('garage'); if (s) { c = s; r0 = 30; r1 = 90; } }
  else if (k === 'pompiere') { const s = vicino('landmark', 'questura'); if (s) { c = s; r0 = 40; r1 = 120; } }
  else if (k === 'netturbino') { const s = typeof siteOf === 'function' && siteOf('bins'); if (s) { c = s; r0 = 14; r1 = 50; } }
  else if (k === 'pilota') { const s = typeof siteOf === 'function' && (siteOf('bags') || siteOf('terminal')); if (s) { c = s; r0 = 14; r1 = 70; } }
  const strada = k === 'tassista' || k === 'pompiere' || k === 'netturbino' || k === 'corriere' || k === 'medico';
  let p = k === 'pilota' ? null : lav_strada(c.x, c.y + (c === imp ? 30 : 12), r0, r1, usati, false, 95);
  if (k === 'pilota') { p = [Math.round(c.x), Math.round(c.y + 26)]; for (let t = 0; t < 80 && !lav_libero(p[0], p[1], 6); t++) p = [Math.round(c.x - 60 + lav_rnd() * 120), Math.round(c.y - 40 + lav_rnd() * 110)]; }
  D.pp[k] = [p[0], p[1], seed, strada ? 1 : 0];
  return { x: p[0], y: p[1], n: LAV_JOBS[k].n + ' (posto provvisorio)', finto: 1, ins: 0 };
}
function lav_postoDi(k) { return LAV.veri[k] || LAV.posti[k] || (LAV.posti[k] = lav_trovaPosto(k)); }

// ── la divisa ──
function lav_divisa(k) {
  const J = LAV_JOBS[k]; if (!J || !J.div || typeof lookOf !== 'function' || !isLook(chosen)) return;
  const L = Object.assign(lookOf(chosen), J.div);
  P.skin = jwSkin(lookStr(L)); hudDirty = true;
}
function lav_togliDivisa() { if (P && typeof jwSkin === 'function') { P.skin = jwSkin(chosen); hudDirty = true; } }

// ── il mezzo di servizio (taxi, ambulanza…): compare all'inizio del turno, sparisce alla fine ──
function lav_daiMezzo(J, p) {
  if (!J.mezzo || P.car || P.inside) return;
  lav_viaMezzi();
  for (let t = 0; t < 60; t++) {
    const a = lav_rnd() * 6.283, d = 22 + t * 1.2, x = Math.round(p.x + Math.cos(a) * d), y = Math.round(p.y + Math.sin(a) * d);
    if (!lav_libero(x, y, 12) || Math.hypot(x - P.x, y - P.y) < 16) continue;
    const e = { t: 'car', x, y, c: J.mezzo.c, dir: 2, lav: 1 }; if (J.mezzo.m && CAR_MODELS[J.mezzo.m]) e.m = J.mezzo.m;
    ents.push(e); rebuildSolids(); LAV.mezzo = e; LAV.dentro = 0;
    emit(x, y - 8, ['#ffffff', J.col], 14, 40);
    return e;
  }
}
function lav_viaMezzi() { let via = 0; for (let i = ents.length - 1; i >= 0; i--) if (ents[i].t === 'car' && ents[i].lav) { emit(ents[i].x, ents[i].y - 8, ['#ffffff', '#c8ccd4'], 10, 30); ents.splice(i, 1); via = 1; } if (via) rebuildSolids(); LAV.mezzo = null; }
function lav_mezzoTick() {
  const m = LAV.mezzo;
  if (m && !ents.includes(m)) {
    if (P.car) LAV.dentro = 1;
    else if (LAV.dentro) { LAV.dentro = 0; const e = ents.filter(q => q.t === 'car' && !q.sale && Math.hypot(q.x - P.x, q.y - P.y) < 46).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; if (e) { e.lav = 1; LAV.mezzo = e; } else LAV.mezzo = null; }
    else LAV.mezzo = null;
  }
  if (!LAV.S && !P.car && ents.some(e => e.t === 'car' && e.lav)) lav_viaMezzi(); // turno finito: il mezzo torna in rimessa
}

// ════════════════════════════════════════════════════════════════════════════
//  Il turno
// ════════════════════════════════════════════════════════════════════════════
function lav_turnoNome() { const h = ((time % DAY) / DAY * 24 + 6) % 24; return lav_notte() ? 'Turno di notte' : h < 12 ? 'Turno del mattino' : h < 18 ? 'Turno del pomeriggio' : 'Turno della sera'; }
// lav_inizia('barista')            → comincia il turno al posto di lavoro (vero o provvisorio)
// lav_inizia('barista', {x, y})    → comincia QUI (per i locali: il banco dove sei adesso)
// lav_inizia('cameriere', {x, y, ins: P.inside, tavoli: [[x,y],…], cucina: [x,y]})
function lav_inizia(k, posto, opz) {
  const J = LAV_JOBS[k]; if (!J || !P || P.dead) return false;
  if (P.jail) { toast('In prigione non si lavora!'); return false; }
  if (LAV.S) { toast(`Stai già facendo il turno da ${LAV_JOBS[LAV.S.k].n.toLowerCase()}: finiscilo o lascialo`); return false; }
  lav_chiudi(true);
  const base = lav_postoDi(k);
  const p = posto && typeof posto === 'object' ? Object.assign({ x: P.x, y: P.y, ins: P.inside || 0 }, posto) : posto === true ? { x: P.x, y: P.y, ins: P.inside || 0 } : base;
  const S = LAV.S = { k, p, liv: lav_liv(k), voti: [], steps: [], i: 0, t: 0, ts: 0, prog: 0, err: 0, amici: {}, fatti: 0, notte: lav_notte(), fine: opz && opz.fine, giro: 0, mancia: 0 };
  lav_divisa(k);
  if (J.tipo === 'banco') S.steps = [{ p: [p.x, p.y], ins: p.ins || 0, r: 16, wait: .25, lbl: J.ic, txt: 'Vai al tuo posto', banco: 1 }];
  else LAV_PREP[k](S, J, p);
  if (J.mezzo && !(p.ins)) lav_daiMezzo(J, P);
  lav_sfx('pickup');
  toast(`${J.ic} ${lav_turnoNome()} da ${J.n.toLowerCase()} (${J.gradi[S.liv - 1]}): ${lav_testoPasso(S)}`);
  lav_barra(); hudDirty = true;
  return true;
}
function lav_abbandona(zitto) {
  const S = LAV.S; if (!S) return;
  LAV.S = null; LAV.tok++; lav_togliDivisa(); lav_chiudi(true); lav_barra();
  if (!zitto) toast(`Hai lasciato il turno da ${LAV_JOBS[S.k].n.toLowerCase()}: niente paga`);
  if (S.fine) try { S.fine(null); } catch (e) { /* ignora */ }
}
const lav_testoPasso = S => { const s = S.steps[S.i]; return s ? (typeof s.txt === 'function' ? s.txt(S) : s.txt) || '' : ''; };
const lav_passoP = s => typeof s.p === 'function' ? s.p() : s.p;
function lav_amiciVicini() { // gli amici online che ti stanno aiutando (vicini a te)
  const out = [];
  if (typeof NET !== 'undefined' && NET.role) for (const r of NET.peers.values()) if (r.slot != null && r.st && !r.st.p[9] && (r.st.p[5] || 0) === (P.inside || 0) && Math.hypot(r.x - P.x, r.y - P.y) < 190) out.push(r);
  return out;
}
function lav_voto(S, v) { S.voti.push(clamp(v, 0, 1)); S.fatti++; for (const r of lav_amiciVicini()) S.amici[r.id] = (S.amici[r.id] || 0) + 1; }
function lav_avanti(S) {
  const s = S.steps[S.i];
  if (s && s.dopo) s.dopo(S);
  S.i++; S.prog = 0; S.ts = 0;
  if (S.i >= S.steps.length) { lav_paga(S); return; }
  const n = S.steps[S.i];
  if (n.prima) n.prima(S);
  const t = lav_testoPasso(S); if (t) toast(t);
  lav_barra();
}
function lav_tick(dt) {
  if (!P) return;
  if (!LAV.pulito) { LAV.pulito = 1; if (!LAV.S) lav_viaMezzi(); }
  lav_mezzoTick();
  const S = LAV.S;
  if (S) {
    if (P.dead || P.jail) { lav_abbandona(); return; }
    S.t += dt; S.ts += dt;
    if ((LAV.divT -= dt) <= 0) { LAV.divT = 1.5; const J = LAV_JOBS[S.k]; if (J.div && isLook(chosen) && P.skin !== jwSkin(lookStr(Object.assign(lookOf(chosen), J.div)))) lav_divisa(S.k); lav_barra(); }
    const s = S.steps[S.i]; if (!s || LAV.ui) return;
    const ins = (P.inside || 0) === (s.ins || 0), aria = !!(P.car && isAir(P.car.m));
    let ok = false, quale = -1;
    if (s.cond) ok = !!s.cond(S);
    else if (ins) {
      const mezzoOk = s.air ? aria && (P.car.z || 0) > 10 : s.car === 1 ? !!P.car && !aria : s.car === -1 ? !P.car : !aria || (P.car.z || 0) < 2;
      const r = (s.r || 15) + (P.car && !s.air ? 26 : 0);
      if (s.multi) { s.multi.forEach((m, j) => { if (mezzoOk && Math.hypot(P.x - m.p[0], P.y - m.p[1]) < r) quale = j; }); ok = quale >= 0; }
      else { const p = lav_passoP(s); ok = mezzoOk && !!p && Math.hypot(P.x - p[0], P.y - p[1]) < r; }
    }
    S.prog = ok ? S.prog + dt : Math.max(0, S.prog - dt * 2);
    if (S.prog < (s.wait == null ? .7 : s.wait)) return;
    S.prog = 0;
    if (s.multi) { // tanti posti possibili: solo uno è quello giusto
      if (quale !== s.ok) { if (s.sbagliato !== quale) { s.sbagliato = quale; S.err++; lav_sfx('hurt'); toast(s.no || 'Non è qui! Prova un altro'); texts.push({ x: P.x, y: P.y - 26, txt: 'Sbagliato!', life: 1.2, col: '#ff7a7a' }); } return; }
      lav_voto(S, s.sbagliato == null ? 1 : .35);
    }
    if (s.banco) { lav_banco(S); return; }
    if (s.mini) { lav_gioco(s.mini, lav_cfg(S, s.mini), v => { lav_voto(S, v); lav_fx(S, s); lav_avanti(S); }); return; }
    if (s.tmax) { const v = clamp(1.3 - S.ts / s.tmax, .3, 1); lav_voto(S, v); if (v > .85) S.mancia += 1; }
    else if (!s.multi && !s.muto) lav_voto(S, 1);
    lav_fx(S, s); lav_avanti(S);
    return;
  }
  // nessun turno: se ti fermi sul cerchio di un posto di lavoro si apre la scheda
  if ((LAV.t -= dt) > 0) return; LAV.t = .2;
  if (state !== 'play' || P.car || P.dead || P.jail || P.swim || P.boat) { LAV.prog = 0; return; }
  let vic = null;
  for (const k of LAV_K) { const p = lav_postoDi(k); if ((p.ins || 0) === (P.inside || 0) && Math.hypot(p.x - P.x, p.y - P.y) < 13) { vic = k; break; } }
  if (!vic) { LAV.cool = null; LAV.prog = 0; return; }
  if (LAV.cool === vic) return;
  LAV.prog += .2;
  if (LAV.prog >= .6) { LAV.prog = 0; LAV.cool = vic; lav_scheda(vic); }
}
function lav_fx(S, s) {
  const J = LAV_JOBS[S.k], p = s.multi ? s.multi[s.ok].p : lav_passoP(s) || [P.x, P.y];
  lav_sfx(s.suono || 'pickup'); emit(p[0], p[1] - 8, ['#ffffff', J.col, '#ffe27a'], 12, 42, 8);
  if (s.fatto) texts.push({ x: p[0], y: p[1] - 28, txt: typeof s.fatto === 'function' ? s.fatto(S) : s.fatto, life: 1.4, col: '#ffe27a' });
}
// ── i turni al banco: una fila di clienti, ognuno è un minigioco ──
function lav_cfg(S, tipo) { const J = LAV_JOBS[S.k]; return Object.assign({ k: S.k, liv: S.liv, giro: S.giro, giri: J.giri || 0 }, J[tipo] || {}, tipo === 'ordine' ? { ingr: J.ingr, ricette: J.ricette } : tipo === 'cassa' ? { merce: J.merce } : {}); }
function lav_banco(S) {
  const J = LAV_JOBS[S.k];
  if (S.giro >= J.giri) { S.i = S.steps.length; lav_paga(S); return; }
  const tipo = J.giochi[S.giro % J.giochi.length];
  lav_gioco(tipo, lav_cfg(S, tipo), v => { lav_voto(S, v); S.giro++; lav_barra(); if (LAV.S === S) lav_banco(S); });
}
// ── la paga, le stelle e le promozioni ──
function lav_paga(S) {
  const J = LAV_JOBS[S.k], C = lav_car(S.k), D = lav_dati();
  const q = S.voti.length ? S.voti.reduce((a, b) => a + b, 0) / S.voti.length : 1, stelle = q >= .85 ? 3 : q >= .6 ? 2 : 1;
  const prima = lav_liv(S.k), base = lav_pagaBase(S.k);
  let paga = base * (.55 + .45 * q);
  const righe = [['Paga del turno', Math.round(paga / 10) * 10]];
  if (S.notte) { const b = Math.round(base * .25 / 10) * 10; paga += b; righe.push(['Turno di notte 🌙', b]); }
  if (S.mancia) { const b = S.mancia * Math.round(base * .06 / 10) * 10; paga += b; righe.push(['Mance 💸', b]); }
  // lavoro in coppia: l'amico che ti è stato vicino prende la sua parte (come un regalo, senza toglierla a te)
  const soci = Object.entries(S.amici).filter(([id, n]) => n >= Math.max(1, Math.ceil(S.fatti / 2)) && NET.peers.get(id) && NET.peers.get(id).st).map(([id]) => NET.peers.get(id));
  if (soci.length) {
    const b = Math.round(base * .2 / 10) * 10, parte = Math.round(base * .6 / 10) * 10; paga += b; righe.push([`Lavoro in coppia con ${soci.map(r => cleanName(r.st.n)).join(', ')} 🤝`, b]);
    for (const r of soci) NET.gifts.push([r.id, (Math.random() * 1e9) | 0, 'monete', parte, nowMs()]);
    S.soci = soci.map(r => cleanName(r.st.n)); S.parte = parte;
  }
  paga = Math.round(paga / 10) * 10;
  giveBills(paga, true);
  C.xp += stelle; C.turni++; C.guad += paga; C.best = Math.max(C.best, paga); D.tot += paga; D.turni++;
  if (D.giorno !== day()) { D.giorno = day(); D.oggi = 0; } D.oggi = (D.oggi || 0) + paga;
  P.jobsDone = (P.jobsDone || 0) + 1;
  const dopo = lav_liv(S.k); let premio = 0;
  if (dopo > prima) { premio = Math.round(base * .5 / 10) * 10; giveBills(premio, true); C.guad += premio; D.tot += premio; D.oggi += premio; }
  LAV.S = null; LAV.tok++; lav_togliDivisa(); lav_barra();
  lav_sfx('fanfare'); if (typeof addRep === 'function') addRep(1);
  texts.push({ x: P.x, y: P.y - 26, txt: `+${fmtN(paga + premio)} monete`, life: 1.8, col: '#ffe27a' });
  emit(P.x, P.y - 12, ['#ffe27a', '#f0c030', '#ffffff'], 16, 45);
  hudDirty = true; try { save(); } catch (e) { /* ignora */ }
  const res = { k: S.k, paga, premio, stelle, q, prima, dopo, righe, soci: S.soci || [], parte: S.parte || 0 };
  LAV.ultimo = res;
  if (S.fine) try { S.fine(res); } catch (e) { /* ignora */ }
  lav_risultato(res);
}

// ════════════════════════════════════════════════════════════════════════════
//  I giri dei lavori in città (i passi di ogni mestiere)
// ════════════════════════════════════════════════════════════════════════════
function lav_ordina(pts, da) { const out = [], L = pts.slice(); let c = da; while (L.length) { let b = 0, bd = 1e9; L.forEach((p, i) => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < bd) { bd = d; b = i; } }); c = L.splice(b, 1)[0]; out.push(c); } return out; }
function lav_porte(c, n, rmin, rmax, avoid) { // porte di case vicine (o punti in strada se non bastano)
  const hs = lav_mescola(ents.filter(h => h.t === 'house' && !h.ru && !h.apt && Math.hypot(h.x - c[0], h.y - c[1]) > rmin && Math.hypot(h.x - c[0], h.y - c[1]) < rmax)), out = [];
  for (const h of hs) { if (out.length >= n) break; const d = houseDoor(h), p = [Math.round(d[0]), Math.round(d[1] + 12)]; if (lav_libero(p[0], p[1], 5) && !out.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30)) out.push(p); }
  while (out.length < n) out.push(lav_strada(c[0], c[1], rmin, rmax, out.concat(avoid || []), false));
  return out;
}
const LAV_PREP = {
  tassista(S, J, p) {
    const n = 2 + Math.min(3, S.liv >> 1) + (S.liv > 4 ? 1 : 0); let c = [p.x, p.y];
    S.steps.push({ cond: () => !!P.car && !isAir(P.car.m), p: () => LAV.mezzo && ents.includes(LAV.mezzo) ? [LAV.mezzo.x, LAV.mezzo.y] : null, wait: .1, lbl: '🚕', txt: 'Sali sul taxi giallo (o su una macchina tua)', muto: 1 });
    const nomi = ['una signora', 'un turista', 'un ragazzo', 'una dottoressa', 'un nonno', 'due amiche', 'un cuoco di fretta'];
    for (let i = 0; i < n; i++) {
      const a = lav_strada(c[0], c[1], 220, 520, [c], true), b = lav_strada(a[0], a[1], 380, 900 + S.liv * 120, [a, c], true), chi = nomi[Math.floor(lav_rnd() * nomi.length)];
      S.steps.push({ p: a, r: 20, car: 1, wait: .6, lbl: '🙋', txt: `Cliente ${i + 1} di ${n}: vai a prendere ${chi}`, fatto: 'Salito!', suono: 'door', muto: 1 });
      S.steps.push({ p: b, r: 22, car: 1, wait: .5, lbl: '🏁', txt: () => `Porta ${chi} a ${typeof placeName === 'function' ? placeName(b[0], b[1]) : 'destinazione'}: più veloce = più mancia`, tmax: 14 + Math.hypot(b[0] - a[0], b[1] - a[1]) / 28, fatto: `Corsa ${i + 1}/${n} ✓`, suono: 'clink' });
      c = b;
    }
  },
  corriere(S, J, p) {
    const n = 3 + S.liv, pts = lav_ordina(lav_porte([p.x, p.y], n, 120, 420 + S.liv * 70), [p.x, p.y]);
    S.steps.push({ p: [p.x, p.y], r: 18, wait: .5, lbl: '📦', txt: `Carica i ${n} pacchi al deposito`, fatto: 'Pacchi caricati', muto: 1 });
    pts.forEach((q, i) => S.steps.push({ p: q, r: 16, wait: .6, lbl: '📦', txt: `Pacco ${i + 1} di ${n}: portalo alla porta indicata`, fatto: `Consegnato ${i + 1}/${n}`, tmax: 16 + Math.hypot(q[0] - (i ? pts[i - 1][0] : p.x), q[1] - (i ? pts[i - 1][1] : p.y)) / 9 }));
  },
  postino(S, J, p) {
    const n = 5 + S.liv, pts = lav_ordina(lav_porte([p.x, p.y], n, 50, 260 + S.liv * 25), [p.x, p.y]);
    S.steps.push({ p: [p.x, p.y], r: 16, wait: .4, lbl: '✉️', txt: `Prendi la borsa con ${n} lettere`, fatto: 'Borsa presa', muto: 1 });
    pts.forEach((q, i) => S.steps.push({ p: q, r: 14, wait: .45, lbl: '📬', txt: `Lettera ${i + 1} di ${n}: imbucala nella cassetta`, fatto: `Imbucata ${i + 1}/${n}`, tmax: 12 + Math.hypot(q[0] - (i ? pts[i - 1][0] : p.x), q[1] - (i ? pts[i - 1][1] : p.y)) / 7 }));
  },
  netturbino(S, J, p) {
    const n = 4 + S.liv, L = []; for (let i = 0; i < n; i++) L.push(lav_strada(p.x, p.y, 90, 380 + S.liv * 60, L, true));
    const pts = lav_ordina(L, [p.x, p.y]), fine = typeof siteOf === 'function' && siteOf('bins');
    pts.forEach((q, i) => S.steps.push({ p: q, r: 17, wait: .9, lbl: '🗑️', txt: `Cassonetto ${i + 1} di ${n}: fermati vicino per svuotarlo`, fatto: `Svuotato ${i + 1}/${n}`, suono: 'stone' }));
    S.steps.push({ p: fine ? [fine.x, fine.y + 14] : [p.x, p.y], r: 22, wait: .8, lbl: '♻️', txt: 'Porta tutto al centro di raccolta', fatto: 'Scaricato!', muto: 1 });
  },
  pompiere(S, J, p) {
    const n = 1 + Math.ceil(S.liv / 2); let c = [p.x, p.y]; S.fuochi = [];
    for (let i = 0; i < n; i++) {
      const q = lav_strada(c[0], c[1], 260, 620 + S.liv * 80, [c], false); S.fuochi.push({ p: q, on: 1 });
      S.steps.push({ p: q, r: 30, wait: .5, lbl: '🔥', txt: `Incendio ${i + 1} di ${n}! Corri lì col camion rosso`, mini: 'colpisci', tmax: 0, fatto: 'Incendio spento!', suono: 'heal', dopo: SS => { SS.fuochi[i].on = 0; } });
      c = q;
    }
    S.steps.push({ p: [p.x, p.y], r: 26, wait: .5, lbl: '🚒', txt: 'Bravo! Torna in caserma', fatto: 'Rientrato', muto: 1 });
  },
  medico(S, J, p) {
    const n = 1 + Math.ceil(S.liv / 2), cl = ents.find(e => e.t === 'clinic'), osp = cl ? [cl.x, cl.y + 16] : [p.x, p.y]; let c = [p.x, p.y];
    for (let i = 0; i < n; i++) {
      const q = lav_strada(c[0], c[1], 240, 600 + S.liv * 80, [c, osp], false);
      S.steps.push({ p: q, r: 22, wait: .5, lbl: '🤕', txt: `Chiamata ${i + 1} di ${n}: qualcuno sta male, corri con l'ambulanza!`, mini: 'tempo', fatto: 'Stabilizzato!', suono: 'heal' });
      S.steps.push({ p: osp, r: 26, wait: .6, lbl: '🏥', txt: 'Ora portalo alla clinica', tmax: 18 + Math.hypot(q[0] - osp[0], q[1] - osp[1]) / 22, fatto: `Paziente ${i + 1}/${n} salvo ❤️`, suono: 'heal' });
      c = osp;
    }
  },
  muratore(S, J, p) {
    const n = 3 + Math.min(3, S.liv), A = lav_strada(p.x, p.y, 45, 90, [[p.x, p.y]], false); S.muro = { p: [p.x, p.y - 12], n: 0, tot: n }; S.mucchio = A;
    for (let i = 0; i < n; i++) {
      S.steps.push({ p: A, r: 15, wait: .5, lbl: '🧱', txt: `Carico ${i + 1} di ${n}: prendi i mattoni dal mucchio`, fatto: 'Presi', suono: 'stone', muto: 1, dopo: SS => { SS.porta = 1; } });
      S.steps.push({ p: [p.x, p.y], r: 15, wait: .4, lbl: '🏗️', txt: 'Portali al muro e posali dritti', mini: 'tempo', fatto: `Muro ${i + 1}/${n}`, suono: 'stone', dopo: SS => { SS.porta = 0; SS.muro.n++; } });
    }
  },
  pilota(S, J, p) {
    const n = 3 + S.liv, cx = p.x, cy = p.y, W = MW * TS, H = MH * TS, L = [];
    for (let i = 0; i < n; i++) { let q = null; for (let t = 0; t < 60 && !q; t++) { const a = lav_rnd() * 6.283, d = 500 + lav_rnd() * (700 + S.liv * 250), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d); if (x > 250 && y > 250 && x < W - 250 && y < H - 250 && !L.some(o => Math.hypot(o[0] - x, o[1] - y) < 300)) q = [x, y]; } L.push(q || [clamp(cx + 600 + i * 200, 250, W - 250), clamp(cy + 500, 250, H - 250)]); }
    const pts = lav_ordina(L, [cx, cy]);
    S.steps.push({ cond: () => !!P.car && isAir(P.car.m), p: () => { const a = ents.filter(e => e.t === 'car' && isAir(e.m)).sort((u, v) => Math.hypot(u.x - P.x, u.y - P.y) - Math.hypot(v.x - P.x, v.y - P.y))[0]; return a ? [a.x, a.y] : null; }, wait: .1, lbl: '🚁', txt: 'Sali sull\'elicottero o sull\'aereo dell\'aeroporto e decolla', muto: 1 });
    pts.forEach((q, i) => S.steps.push({ p: q, r: 85, air: 1, wait: .05, lbl: '🎯', alto: 1, txt: `Faro ${i + 1} di ${n}: passaci dentro in volo`, fatto: `Faro ${i + 1}/${n} ✓`, suono: 'chime', tmax: 30 + Math.hypot(q[0] - (i ? pts[i - 1][0] : cx), q[1] - (i ? pts[i - 1][1] : cy)) / 30 }));
    S.steps.push({ cond: () => Math.hypot(P.x - cx, P.y - cy) < 420 && (!P.car || !isAir(P.car.m) || ((P.car.z || 0) <= 1 && Math.abs(P.car.v || 0) < 40)), p: [cx, cy], wait: .4, lbl: '🛬', txt: 'Torna all\'aeroporto e atterra', fatto: 'Atterrato!', muto: 1 });
  },
  cameriere(S, J, p) {
    const nT = Math.min(5, 2 + (S.liv >= 2) + (S.liv >= 3) + (S.liv >= 5));
    let tav = (p.tavoli || []).map(q => [q[0], q[1]]);
    if (tav.length < 2) { tav = []; for (const [ox, oy] of [[-46, -14], [46, -14], [0, -48], [-40, 36], [40, 36], [0, 50], [-70, 10], [70, 10]]) { if (tav.length < 5 && lav_libero(p.x + ox, p.y + oy, 5)) tav.push([p.x + ox, p.y + oy]); } while (tav.length < 2) tav.push(lav_strada(p.x, p.y, 30, 70, tav.concat([[p.x, p.y]]), false)); }
    tav = tav.slice(0, nT); const cuc = p.cucina || [p.x, p.y], ins = p.ins || 0;
    const piatti = lav_mescola(J.piatti).slice(0, tav.length); S.tavoli = tav; S.ord = piatti.map(() => null);
    tav.forEach((q, i) => S.steps.push({ p: q, ins, r: 13, wait: .5, lbl: '🙋', txt: `Vai al tavolo ${i + 1} a prendere l'ordine`, muto: 1, dopo: SS => { SS.ord[i] = piatti[i]; toast(`Tavolo ${i + 1}: «Per me ${piatti[i][1]} ${piatti[i][0]}». Ricordatelo!`); texts.push({ x: q[0], y: q[1] - 30, txt: piatti[i][0] + ' ' + piatti[i][1], life: 2.6, col: '#ffffff' }); } }));
    lav_mescola(tav.map((q, i) => i)).forEach((ti, j) => {
      S.steps.push({ p: cuc, ins, r: 14, wait: .5, lbl: '👨‍🍳', txt: j ? 'Torna in cucina a prendere il prossimo piatto' : 'Ordini presi! Vai in cucina a prendere i piatti', muto: 1, dopo: SS => { SS.porta = piatti[ti][0]; } });
      S.steps.push({ multi: tav.map((q, i) => ({ p: q, lbl: String(i + 1) })), ok: ti, ins, r: 13, wait: .5, txt: `È pronta ${piatti[ti][1]} ${piatti[ti][0]}: a quale tavolo va?`, no: 'Non l\'ha ordinato questo tavolo!', fatto: 'Buon appetito!', suono: 'chime', dopo: SS => { SS.porta = 0; } });
    });
  },
};

// ════════════════════════════════════════════════════════════════════════════
//  Le finestre: stile, scheda del lavoro, risultato, «I miei lavori»
// ════════════════════════════════════════════════════════════════════════════
function lav_box() {
  let b = document.getElementById('lavBox'); if (b) return b;
  const st = document.createElement('style');
  st.textContent = `
#lavBox .card{width:min(600px,96vw);position:relative;max-height:92vh;overflow:auto;gap:8px;padding:16px 14px 14px}
#lavBox h2{margin:0 34px 0 0;font-size:20px;text-align:left}#lavBox h3{font-size:13px;margin:8px 0 2px;text-align:left;color:#ffe2a8}
#lavBox .close{position:absolute;right:8px;top:8px}
.lavTot{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.lavTot div{background:#0003;padding:6px 4px;border-radius:6px;font-size:12px}.lavTot b{display:block;font-size:17px;color:#ffe27a}
.lavJ{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:8px;align-items:center;text-align:left;background:#0003;padding:6px;margin-bottom:4px;border-left:4px solid var(--c,#8a5a2e);border-radius:3px}
.lavJ.gg{background:#5a4a1a66}.lavJ .ic{font-size:26px;text-align:center;line-height:1}.lavJ b{font-size:14px}.lavJ p{margin:1px 0;font-size:12px;color:#e0cfb0}.lavJ small{font-size:11px;color:#cdb898}
.lavJ .bt{display:grid;gap:4px}.lavJ .mk{font-size:12px;padding:3px 8px;min-height:32px;white-space:nowrap}
.lavXp{height:7px;background:#0006;border-radius:4px;overflow:hidden;margin:3px 0 1px}.lavXp i{display:block;height:100%;background:linear-gradient(90deg,#f0c030,#ffe27a)}
.lavSt{color:#ffd23b;letter-spacing:1px}.lavSt i{color:#0006;font-style:normal}
.lavBig{font-size:44px;line-height:1.1}.lavPay{font-size:26px;color:#ffe27a;font-weight:700}
.lavRig{display:flex;justify-content:space-between;gap:8px;font-size:13px;background:#0003;padding:3px 8px;border-radius:4px;text-align:left}.lavRig b{color:#ffe27a;white-space:nowrap}
.lavRow{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.lavRow .mk{padding:6px 16px}
#lavBox .mk.alt{background:#3f86b5;box-shadow:inset 0 -3px 0 #24577d,inset 0 2px 0 #7fbfe6}
.lavG{display:grid;gap:8px;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.lavTop{display:flex;justify-content:space-between;align-items:center;font-size:13px;gap:8px;margin-right:36px}.lavTop b{font-size:16px}
.lavT{height:8px;background:#0006;border-radius:4px;overflow:hidden}.lavT i{display:block;height:100%;width:100%;background:#5ad06a;transform-origin:left}
.lavSay{background:#fff4df;color:#2a1a0c;border-radius:10px;padding:8px 10px;font-size:15px;font-weight:700}
.lavSeq{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}.lavSeq span{font-size:26px;width:46px;height:46px;display:grid;place-items:center;background:#0004;border:2px solid #0006;border-radius:8px}
.lavSeq span.ok{background:#2a6a3a;border-color:#5ad06a}.lavSeq span.ora{border-color:#ffe27a;box-shadow:0 0 0 2px #ffe27a66}
.lavGr{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.lavGr button{font-size:26px;min-height:58px;padding:2px;display:grid;place-items:center;line-height:1.1}.lavGr button small{font-size:10px;font-weight:400}
.lavGr.c3{grid-template-columns:repeat(3,1fr)}.lavGr.c3 button{min-height:64px;font-size:32px}
.lavGr button.no{animation:lavNo .3s}@keyframes lavNo{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.lavGr button.vuoto{background:#0003;box-shadow:none;border-color:#0005}.lavGr button.fatto{background:#2a6a3a;box-shadow:none;opacity:.8}
.lavBarT{position:relative;height:42px;background:#2a1a0c;border:3px solid #1a110a;border-radius:8px;overflow:hidden}
.lavBarT .z{position:absolute;top:0;bottom:0;background:#3fae5a}.lavBarT .z2{position:absolute;top:0;bottom:0;background:#e8c03088}.lavBarT .c{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 4px #000}
.lavOra{font-size:22px;min-height:60px}.lavEs{font-size:15px;min-height:22px;font-weight:700}
#lavBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(108px + env(safe-area-inset-bottom));z-index:12;display:flex;align-items:center;gap:8px;padding:4px 5px 4px 9px;background:#1a110aee;border:2px solid var(--c,#ffd23b);border-radius:8px;color:#fff4df;font-size:13px;max-width:min(94vw,560px);pointer-events:auto}
#lavBar .lt{display:grid;text-align:left;line-height:1.15;min-width:0}#lavBar .lt b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lavBar .lt small{font-size:11px;color:#e0cfb0;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
#lavBar button{background:#5a2a1a;border:2px solid #1a110a;color:#fff;border-radius:6px;min-width:30px;min-height:30px;font-weight:700}#lavBar .li{font-size:20px}
@media(max-height:520px){#lavBar{bottom:calc(60px + env(safe-area-inset-bottom));font-size:12px;left:auto;right:calc(8px + env(safe-area-inset-right));transform:none;max-width:44vw}#lavBox .card{padding:10px 10px 10px}.lavGr button{min-height:44px;font-size:22px}.lavGr.c3 button{min-height:44px;font-size:24px}.lavSeq span{width:36px;height:36px;font-size:20px}.lavBig{font-size:30px}.lavOra{min-height:44px}.lavBarT{height:32px}}
@media(max-width:520px){.lavJ{grid-template-columns:30px minmax(0,1fr) auto;gap:5px}.lavJ .ic{font-size:21px}.lavJ .mk{padding:3px 6px;font-size:11px}}`;
  document.head.appendChild(st);
  b = document.createElement('div'); b.id = 'lavBox'; b.className = 'overlay hidden'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Lavori');
  b.innerHTML = '<div class="card panel"><button class="sq close" id="lavX" aria-label="Chiudi">X</button><div id="lavBody"></div></div>';
  document.body.appendChild(b);
  b.querySelector('#lavX').addEventListener('click', () => lav_x());
  b.addEventListener('click', e => { const t = e.target.closest('[data-lav]'); if (t && !t.disabled) lav_click(t.dataset.lav, t.dataset.k, t); });
  addEventListener('keydown', e => {
    if (state === 'lav') { if (e.key === 'Escape') { e.preventDefault(); lav_x(); } else if ((e.key === ' ' || e.key === 'Enter') && LAV.tasto) { e.preventDefault(); if (!e.repeat) LAV.tasto(); } }
    else if (state === 'play' && e.key.toLowerCase() === 'y' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) lav_apri();
  });
  return b;
}
function lav_mostra(ui, html) { // apre la finestra (ferma il personaggio come le altre finestre del gioco)
  if (state !== 'play' && state !== 'lav') return false;
  const b = lav_box(); state = 'lav'; holdA = false; keys.clear(); LAV.ui = ui; LAV.tasto = null;
  document.getElementById('lavBody').innerHTML = html; b.classList.remove('hidden'); b.scrollTop = 0;
  return true;
}
function lav_chiudi(zitto) {
  const b = document.getElementById('lavBox'); if (b) b.classList.add('hidden');
  LAV.ui = null; LAV.tasto = null; LAV.gtok = (LAV.gtok || 0) + 1;
  if (state === 'lav') state = 'play'; hudDirty = true;
}
function lav_x() { // la X: in un minigioco chiede se lasciare il turno
  if (LAV.ui === 'gioco') { if (LAV.S && confirm('Vuoi lasciare il turno? Non prendi la paga.')) lav_abbandona(); return; }
  lav_chiudi();
}
const lav_stelle = (n, tot = 3) => `<span class="lavSt">${'★'.repeat(n)}<i>${'★'.repeat(Math.max(0, tot - n))}</i></span>`;
function lav_scheda(k) { // «Vuoi lavorare qui?»
  const J = LAV_JOBS[k]; if (!J) return false; const l = lav_liv(k), C = lav_car(k), gg = lav_delGiorno() === k;
  return lav_mostra('scheda', `<h2>${J.ic} ${J.n}</h2>
    <p class="small" style="text-align:left">${J.d}</p>
    <div class="lavRig"><span>Il tuo grado</span><b>${J.gradi[l - 1]} ${lav_stelle(l, 5)}</b></div>
    <div class="lavRig"><span>Paga di un turno fatto bene${gg ? ' (lavoro del giorno: +50%)' : ''}</span><b>${fmtN(lav_pagaBase(k))} monete</b></div>
    ${lav_notte() ? '<div class="lavRig"><span>Adesso è notte 🌙</span><b>+25%</b></div>' : ''}
    ${J.mezzo ? `<div class="lavRig"><span>Mezzo di servizio</span><b>${J.mezzo.n}</b></div>` : ''}
    ${NET.role ? '<div class="lavRig"><span>Con un amico vicino 🤝</span><b>+20% a te, paga anche a lui</b></div>' : ''}
    <p class="small">Turni fatti: ${C.turni} · Guadagnato: ${fmtN(C.guad)} monete</p>
    <div class="lavRow"><button class="mk" data-lav="via" data-k="${k}">Inizia il turno</button><button class="mk alt" data-lav="chiudi">Non ora</button></div>`);
}
function lav_risultato(r) {
  const J = LAV_JOBS[r.k];
  const ok = lav_mostra('ris', `<h2>${J.ic} Turno finito!</h2>
    <div class="lavBig">${lav_stelle(r.stelle)}</div>
    <div class="lavPay">+${fmtN(r.paga)} monete</div>
    ${r.righe.map(([a, b]) => `<div class="lavRig"><span>${lav_esc(a)}</span><b>${fmtN(b)}</b></div>`).join('')}
    ${r.soci.length ? `<div class="lavRig"><span>${lav_esc(r.soci.join(', '))} riceve</span><b>${fmtN(r.parte)}</b></div>` : ''}
    ${r.dopo > r.prima ? `<div class="lavSay">🎉 PROMOZIONE! Ora sei «${J.gradi[r.dopo - 1]}»: la paga sale e hai un premio di ${fmtN(r.premio)} monete</div>` : r.dopo < 5 ? `<p class="small">Grado: ${J.gradi[r.dopo - 1]} · ancora ${LAV_XP[r.dopo] - lav_car(r.k).xp} ★ per la promozione a «${J.gradi[r.dopo]}»</p>` : `<p class="small">Grado massimo: ${J.gradi[4]} 👑</p>`}
    <div class="lavRow"><button class="mk" data-lav="via" data-k="${r.k}">Altro turno</button><button class="mk alt" data-lav="apri">I miei lavori</button><button class="mk alt" data-lav="chiudi">Chiudi</button></div>`);
  if (!ok) toast(`${J.ic} Turno finito: +${fmtN(r.paga + r.premio)} monete ${'★'.repeat(r.stelle)}${r.dopo > r.prima ? ' · PROMOZIONE: ' + J.gradi[r.dopo - 1] : ''}`);
}
function lav_apri() { // «I miei lavori»
  const D = lav_dati(), S = LAV.S, gg = lav_delGiorno();
  if (D.giorno !== day()) { D.giorno = day(); D.oggi = 0; }
  const riga = k => {
    const J = LAV_JOBS[k], C = lav_car(k), l = lav_liv(k), a = LAV_XP[l - 1], b = LAV_XP[l] || a, pc = l >= 5 ? 100 : Math.round((C.xp - a) / (b - a) * 100), p = lav_postoDi(k);
    const qui = (p.ins || 0) === (P.inside || 0) && Math.hypot(p.x - P.x, p.y - P.y) < 70;
    return `<div class="lavJ${k === gg ? ' gg' : ''}" style="--c:${J.col}"><div class="ic">${J.ic}</div><div><b>${J.n}</b> ${k === gg ? '<small>⭐ lavoro del giorno +50%</small>' : ''}
      <p>${J.gradi[l - 1]} ${lav_stelle(l, 5)} · paga <b style="color:#ffe27a">${fmtN(lav_pagaBase(k))}</b></p>
      <div class="lavXp"><i style="width:${pc}%"></i></div><small>${l >= 5 ? 'Grado massimo 👑' : `Promozione a «${J.gradi[l]}»: ${C.xp - a}/${b - a} ★`} · turni ${C.turni} · guadagnato ${fmtN(C.guad)}</small></div>
      <div class="bt">${S && S.k === k ? '<button class="mk alt" data-lav="lascia">Lascia</button>' : qui && !S ? `<button class="mk" data-lav="via" data-k="${k}">Inizia</button>` : `<button class="mk alt" data-lav="gps" data-k="${k}" ${p.ins ? 'disabled' : ''}>📍 Portami lì</button>`}</div></div>`;
  };
  const extra = [];
  const bac = ents.find(e => e.t === 'jobs'), imp = typeof impiegoOf === 'function' && impiegoOf(), que = ents.find(e => e.t === 'landmark' && e.k === 'questura');
  if (bac) extra.push(['📋', 'Bacheca dei lavori', `Lavoretti del giorno (${(P.jobs || []).length}/3 presi)`, bac]);
  if (imp) extra.push(['🏢', 'Centro per l\'impiego', 'Pulizia strade, cantieri, aeroporto: parla con la signora Rosa', imp]);
  if (que) extra.push(['👮', 'Polizia', P.career === 'pol' ? `Sei un poliziotto · arresti: ${P.arrests || 0}` : 'Chiedi in Questura di entrare in polizia', que]);
  LAV.extra = extra;
  return lav_mostra('lista', `<h2>💼 I miei lavori</h2>
    <div class="lavTot"><div><b>${fmtN(D.tot)}</b>guadagnate in tutto</div><div><b>${fmtN(D.oggi || 0)}</b>guadagnate oggi</div><div><b>${D.turni}</b>turni fatti</div></div>
    ${S ? `<div class="lavSay">${LAV_JOBS[S.k].ic} Turno in corso: ${LAV_JOBS[S.k].n} — ${lav_esc(lav_testoPasso(S) || 'servi i clienti')}</div>` : '<p class="small">Scegli un mestiere: «Portami lì» accende il GPS fino al posto di lavoro, poi fermati sul cerchio colorato. Ogni turno fatto bene dà stelle ★: con le stelle arrivano le promozioni e la paga sale.</p>'}
    <h3>Nei locali</h3>${LAV_K.filter(k => LAV_JOBS[k].locale).map(riga).join('')}
    <h3>In giro per la città</h3>${LAV_K.filter(k => !LAV_JOBS[k].locale).map(riga).join('')}
    <h3>Altri lavori della città</h3>${extra.map((x, i) => `<div class="lavJ"><div class="ic">${x[0]}</div><div><b>${x[1]}</b><p>${lav_esc(x[2])}</p></div><div class="bt"><button class="mk alt" data-lav="gpsx" data-k="${i}">📍 Portami lì</button></div></div>`).join('')}`);
}
function lav_click(a, k) {
  if (a === 'chiudi') lav_chiudi();
  else if (a === 'apri') { lav_chiudi(true); lav_apri(); }
  else if (a === 'lascia') { lav_abbandona(); }
  else if (a === 'via') {
    lav_chiudi(true); const p = lav_postoDi(k);
    if ((p.ins || 0) === (P.inside || 0) && Math.hypot(p.x - P.x, p.y - P.y) < 90) lav_inizia(k);
    else { lav_gps(k); }
  }
  else if (a === 'gps') { lav_chiudi(true); lav_gps(k); }
  else if (a === 'gpsx') { const x = LAV.extra && LAV.extra[+k]; lav_chiudi(true); if (x && typeof gpsSet === 'function') { gpsSet(x[3].x, x[3].y + 14, x[1]); toast(`GPS acceso: ${x[1]}`); } }
}
function lav_gps(k) { const p = lav_postoDi(k), J = LAV_JOBS[k]; if (typeof gpsSet === 'function' && !p.ins) { gpsSet(p.x, p.y, J.n); toast(`${J.ic} GPS acceso fino al posto di lavoro: fermati sul cerchio colorato`); } }
// la barretta del turno in corso
function lav_barra() {
  const S = LAV.S; let el = LAV.bar;
  if (!S) { if (el) el.classList.add('hidden'); return; }
  lav_box();
  if (!el) {
    el = LAV.bar = document.createElement('div'); el.id = 'lavBar';
    el.innerHTML = '<span class="li"></span><span class="lt"><b></b><small></small></span><button aria-label="Lascia il turno">✕</button>';
    el.querySelector('button').addEventListener('click', e => { e.stopPropagation(); if (confirm('Vuoi lasciare il turno? Non prendi la paga.')) lav_abbandona(); });
    el.querySelector('.lt').addEventListener('click', () => { if (state === 'play') lav_apri(); });
    document.body.appendChild(el);
  }
  const J = LAV_JOBS[S.k], s = S.steps[S.i];
  el.style.setProperty('--c', J.col); el.classList.toggle('hidden', state !== 'play' && state !== 'lav');
  const t1 = `${J.n} · ${J.tipo === 'banco' ? `cliente ${Math.min(S.giro + 1, J.giri)}/${J.giri}` : `${Math.min(S.i + 1, S.steps.length)}/${S.steps.length}`}`;
  let t2 = lav_testoPasso(S);
  if (s && s.car === 1 && !P.car) t2 = 'Sali sul mezzo! ' + t2;
  if (s && s.air && !(P.car && isAir(P.car.m))) t2 = 'Devi essere in volo! ' + t2;
  if (lav_amiciVicini().length) t2 = '🤝 ' + t2;
  const q = el.querySelector('.li'), b = el.querySelector('b'), sm = el.querySelector('small');
  if (q.textContent !== J.ic) q.textContent = J.ic; if (b.textContent !== t1) b.textContent = t1; if (sm.textContent !== t2) sm.textContent = t2;
}

// ════════════════════════════════════════════════════════════════════════════
//  I minigiochi (si toccano col dito o col mouse; Spazio/Invio per il tempo)
//  lav_gioco(tipo, cfg, fine) → fine(voto da 0 a 1)
// ════════════════════════════════════════════════════════════════════════════
function lav_gioco(tipo, cfg, fine) {
  const J = LAV_JOBS[cfg.k] || { ic: '💼', n: 'Lavoro' };
  const testa = `<div class="lavTop"><b>${J.ic} ${J.n}</b><span>${cfg.giri ? `Cliente ${cfg.giro + 1} di ${cfg.giri}` : ''}</span></div>`;
  if (!lav_mostra('gioco', `<div class="lavG">${testa}<div id="lavGi"></div></div>`)) { fine(.6); return; }
  const tok = LAV.gtok = (LAV.gtok || 0) + 1, vivo = () => LAV.gtok === tok && LAV.ui === 'gioco', box = document.getElementById('lavGi');
  let finito = false;
  const chiudi = (v, msg) => { if (finito || !vivo()) return; finito = true; LAV.tasto = null; const e = box.querySelector('.lavEs'); if (e) e.textContent = msg || (v >= .85 ? 'Perfetto! ★★★' : v >= .6 ? 'Bene! ★★' : 'Si può fare meglio ★'); lav_sfx(v >= .6 ? 'chime' : 'pickup'); setTimeout(() => { if (!vivo()) return; lav_chiudi(true); fine(v); }, 750); };
  const timer = (sec, scaduto) => { const t0 = performance.now(), el = box.querySelector('.lavT i'); const f = () => { if (!vivo() || finito) return; const r = 1 - (performance.now() - t0) / 1000 / sec; if (el) { el.style.transform = `scaleX(${Math.max(0, r)})`; el.style.background = r < .3 ? '#e8543a' : r < .6 ? '#e8c030' : '#5ad06a'; } if (r <= 0) scaduto(); else requestAnimationFrame(f); }; requestAnimationFrame(f); };
  LAV_GIOCHI[tipo](cfg, box, { chiudi, timer, vivo, fatto: () => finito });
}
const LAV_GIOCHI = {
  // tocca gli ingredienti nell'ordine giusto
  ordine(cfg, box, G) {
    const max = 2 + cfg.liv, rs = cfg.ricette.filter(r => r[1].length <= Math.max(3, max)), R = rs[Math.floor(lav_rnd() * rs.length)], seq = R[1];
    const altri = lav_mescola(Object.keys(cfg.ingr).filter(k => !seq.includes(k))), tasti = lav_mescola([...new Set(seq)].concat(altri).slice(0, 8));
    let i = 0, err = 0; const memoria = cfg.liv >= 4;
    box.innerHTML = `<div class="lavSay">«Vorrei ${R[0]}!»</div><div class="lavT"><i></i></div><div class="lavSeq">${seq.map((k, j) => `<span data-j="${j}">${cfg.ingr[k][0]}</span>`).join('')}</div>
      <p class="small">${memoria ? 'Guarda bene: tra poco la ricetta si nasconde!' : 'Tocca gli ingredienti in quest\'ordine'}</p>
      <div class="lavGr">${tasti.map(k => `<button class="mk" data-i="${k}">${cfg.ingr[k][0]}<small>${cfg.ingr[k][1]}</small></button>`).join('')}</div><div class="lavEs"></div>`;
    const sp = [...box.querySelectorAll('.lavSeq span')], segna = () => sp.forEach((s, j) => { s.classList.toggle('ok', j < i); s.classList.toggle('ora', j === i); });
    segna();
    if (memoria) setTimeout(() => { if (G.vivo() && !G.fatto()) sp.forEach((s, j) => { if (j >= i) s.textContent = '?'; }); }, 2600);
    box.querySelector('.lavGr').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || G.fatto()) return;
      if (b.dataset.i === seq[i]) { sp[i].textContent = cfg.ingr[seq[i]][0]; i++; segna(); lav_sfx('pickup'); if (i >= seq.length) G.chiudi(clamp(1 - err * .2, .2, 1)); }
      else { err++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); lav_sfx('hurt'); if (memoria) { sp[i].textContent = cfg.ingr[seq[i]][0]; } }
    });
    G.timer(7 + seq.length * 2.6 - cfg.liv * .5, () => G.chiudi(clamp(.45 * i / seq.length - err * .05, .1, .5), 'Tempo scaduto! Il cliente ha fretta…'));
  },
  // ferma il cursore nella zona verde
  tempo(cfg, box, G) {
    const colpi = 2 + Math.ceil(cfg.liv / 2), vel = .75 + cfg.liv * .13, larg = Math.max(11, 24 - cfg.liv * 2.5);
    let n = 0, tot = 0, z0 = 0, t0 = performance.now(), pausa = 0;
    box.innerHTML = `<div class="lavSay">${cfg.ic || '⏱️'} ${cfg.tit || 'Al momento giusto!'}</div><p class="small">Premi quando la lineetta bianca è sul verde (${colpi} volte)</p>
      <div class="lavBarT"><div class="z2"></div><div class="z"></div><div class="c"></div></div><div class="lavSeq">${Array.from({ length: colpi }, () => '<span>·</span>').join('')}</div>
      <button class="mk lavOra">${cfg.verbo || 'ORA!'}</button><div class="lavEs"></div>`;
    const z = box.querySelector('.z'), z2 = box.querySelector('.z2'), c = box.querySelector('.c'), sp = [...box.querySelectorAll('.lavSeq span')];
    const nuova = () => { z0 = 8 + lav_rnd() * (84 - larg); z.style.left = z0 + '%'; z.style.width = larg + '%'; z2.style.left = (z0 - larg * .5) + '%'; z2.style.width = larg * 2 + '%'; };
    const pos = () => { const t = (performance.now() - t0) / 1000 * vel % 2; return (t < 1 ? t : 2 - t) * 100; };
    nuova();
    const f = () => { if (!G.vivo() || G.fatto()) return; if (!pausa) c.style.left = pos() + '%'; requestAnimationFrame(f); }; requestAnimationFrame(f);
    const premi = () => {
      if (G.fatto() || pausa) return; const d = Math.abs(pos() - (z0 + larg / 2)), v = d <= larg / 2 ? 1 : d <= larg ? .5 : 0;
      tot += v; sp[n].textContent = v === 1 ? '✅' : v ? '🟡' : '❌'; sp[n].classList.add('ok'); n++; lav_sfx(v ? 'pickup' : 'hurt');
      if (n >= colpi) { G.chiudi(clamp(tot / colpi, .15, 1)); return; }
      pausa = 1; setTimeout(() => { pausa = 0; nuova(); }, 260);
    };
    box.querySelector('.lavOra').addEventListener('pointerdown', e => { e.preventDefault(); premi(); });
    LAV.tasto = premi;
  },
  // passa la spesa, fai il conto, dai il resto
  cassa(cfg, box, G) {
    const n = 2 + Math.min(3, cfg.liv), L = lav_mescola(cfg.merce).slice(0, n), tot = L.reduce((a, m) => a + m[2], 0), resto = cfg.liv >= 3;
    const pagato = resto ? [10, 20, 50].find(v => v > tot) || 50 : 0, giusto = resto ? pagato - tot : tot;
    const op = new Set([giusto]); while (op.size < 3) { const v = giusto + Math.ceil(lav_rnd() * 4) * (lav_rnd() < .5 ? -1 : 1); if (v > 0) op.add(v); }
    let pass = 0, sbagli = 0;
    box.innerHTML = `<div class="lavSay">«Buongiorno! Ho preso queste cose.»</div><div class="lavT"><i></i></div><p class="small" id="lavCs">Tocca ogni cosa per passarla alla cassa (bip!)</p>
      <div class="lavGr" id="lavCm">${L.map((m, j) => `<button class="mk" data-j="${j}">${m[0]}<small>${m[1]} · ${m[2]}</small></button>`).join('')}</div>
      <div class="lavGr c3 hidden" id="lavCo">${lav_mescola([...op]).map(v => `<button class="mk" data-v="${v}" style="font-size:22px">${v}</button>`).join('')}</div><div class="lavEs"></div>`;
    box.querySelector('#lavCm').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.classList.contains('fatto') || G.fatto()) return;
      b.classList.add('fatto'); pass++; lav_sfx('clink');
      if (pass >= n) { box.querySelector('#lavCs').textContent = resto ? `Totale ${tot} monete. Il cliente ti dà ${pagato}: quanto gli dai di resto?` : `Quanto fa in tutto? (${L.map(m => m[2]).join(' + ')})`; box.querySelector('#lavCo').classList.remove('hidden'); }
    });
    box.querySelector('#lavCo').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || G.fatto()) return;
      if (+b.dataset.v === giusto) G.chiudi(sbagli ? .45 : 1, sbagli ? 'Giusto, ma al secondo colpo ★' : null);
      else { sbagli++; b.disabled = true; b.classList.add('no'); lav_sfx('hurt'); if (sbagli >= 2) G.chiudi(.2, 'Conto sbagliato… il cliente brontola'); }
    });
    G.timer(16 + n * 3 - cfg.liv, () => G.chiudi(.2, 'Troppo lento! C\'è la fila…'));
  },
  // tocca i bersagli che compaiono (fiamme, macchie…)
  colpisci(cfg, box, G) {
    const serve = 6 + cfg.liv * 2, ogni = Math.max(330, 760 - cfg.liv * 75), vita = Math.max(900, 1700 - cfg.liv * 140), ic = cfg.ic || '🔥', bg = cfg.sfondo || '';
    let presi = 0, persi = 0; const celle = Array.from({ length: 9 }, () => 0);
    box.innerHTML = `<div class="lavSay">${cfg.tit || 'Tocca i bersagli!'}</div><p class="small" id="lavCp">0 / ${serve}</p>
      <div class="lavGr c3">${celle.map((_, j) => `<button class="mk vuoto" data-j="${j}">${bg}</button>`).join('')}</div><div class="lavEs"></div>`;
    const bt = [...box.querySelectorAll('.lavGr button')], lab = box.querySelector('#lavCp');
    const togli = j => { celle[j] = 0; bt[j].textContent = bg; bt[j].classList.add('vuoto'); };
    const nasce = () => {
      if (!G.vivo() || G.fatto()) return;
      const vuote = celle.map((v, j) => v ? -1 : j).filter(j => j >= 0);
      if (vuote.length) { const j = vuote[Math.floor(lav_rnd() * vuote.length)], id = celle[j] = Math.random() + 1; bt[j].textContent = ic; bt[j].classList.remove('vuoto'); setTimeout(() => { if (G.vivo() && !G.fatto() && celle[j] === id) { togli(j); persi++; if (persi >= 12) G.chiudi(.2, 'Troppi ne sono scappati!'); } }, vita); }
      setTimeout(nasce, ogni * (.7 + lav_rnd() * .6));
    };
    box.querySelector('.lavGr').addEventListener('pointerdown', e => {
      const b = e.target.closest('button'); if (!b || G.fatto()) return; e.preventDefault(); const j = +b.dataset.j;
      if (!celle[j]) return;
      togli(j); presi++; lab.textContent = `${presi} / ${serve}`; lav_sfx('pickup');
      if (presi >= serve) G.chiudi(clamp(1 - persi * .09, .25, 1));
    });
    setTimeout(nasce, 350);
  },
};

// ════════════════════════════════════════════════════════════════════════════
//  Quello che si vede in città: cerchi, frecce, fari 3D, chioschi, fiamme, muro
// ════════════════════════════════════════════════════════════════════════════
function lav_freccia(sx, sy, col) { // freccia sul bordo dello schermo verso un punto lontano
  const a = Math.atan2(sy - VH / 2, sx - VW / 2), ex = clamp(VW / 2 + Math.cos(a) * VW, 14, VW - 14), ey = clamp(VH / 2 + Math.sin(a) * VH, 24, VH - 14);
  ctx.save(); ctx.translate(Math.round(ex), Math.round(ey)); ctx.rotate(a); ctx.fillStyle = '#1a110a'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -8); ctx.lineTo(-7, 8); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-5, 6); ctx.fill(); ctx.restore();
}
function lav_segno(p, col, lbl, prog, attivo, alto) { // cerchio per terra + freccetta + simbolo
  const sx = SX(p[0], p[1]), sy = SY(p[0], p[1]);
  if (!(sx === sx) || !(sy === sy)) return;
  const on = sx > 8 && sx < VW - 8 && sy > 20 && sy < VH - 8;
  if (!on) { if (attivo) lav_freccia(sx, sy, col); return; }
  const x = Math.round(sx), y0 = Math.round(sy), bob = Math.round(Math.sin(time * 6) * 2), y = y0 - (alto ? 44 : 26) + bob;
  ctx.globalAlpha = .55 + Math.sin(time * 5) * .2; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y0, 12, 6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  if (attivo) { px(ctx, x - 4, y, '#1a110a', 9, 5); px(ctx, x - 3, y, col, 7, 4); px(ctx, x - 2, y + 4, '#1a110a', 5, 3); px(ctx, x - 1, y + 4, col, 3, 2); px(ctx, x, y + 6, col); }
  if (lbl) { ctx.save(); ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(lbl, x, y - (attivo ? 1 : -8)); ctx.restore(); }
  if (prog > 0) { px(ctx, x - 11, y0 + 8, '#1a110a', 22, 4); px(ctx, x - 10, y0 + 9, col, Math.round(20 * Math.min(1, prog)), 2); }
}
function lav_draw() {
  if (!P) return;
  if (LAV.ui && state !== 'lav') { const b = document.getElementById('lavBox'); if (b) b.classList.add('hidden'); LAV.ui = null; LAV.gtok = (LAV.gtok || 0) + 1; } // un'altra finestra ha preso il posto
  if (LAV.bar && LAV.S) LAV.bar.classList.toggle('hidden', state !== 'play' && state !== 'lav');
  try { lav_g3(); } catch (e) { if (!LAV.g3err) { LAV.g3err = 1; console.warn('lav_g3', e); } }
  const S = LAV.S, ins = P.inside || 0;
  if (S) {
    const J = LAV_JOBS[S.k], s = S.steps[S.i]; if (!s) return;
    if ((s.ins || 0) !== ins && !s.cond) return;
    const w = s.wait == null ? .7 : s.wait;
    if (s.multi) s.multi.forEach(m => lav_segno(m.p, J.col, m.lbl, S.prog / w, true));
    else { const p = lav_passoP(s); if (p) lav_segno(p, J.col, s.lbl, s.cond ? 0 : S.prog / w, true, s.alto); }
    if (S.porta && !P.car) { const sx = Math.round(SX(P.x, P.y)), sy = Math.round(SY(P.x, P.y, P._iz)); ctx.save(); ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(S.porta === 1 ? '🧱' : S.porta, sx, sy - 34); ctx.restore(); }
    return;
  }
  for (const k of LAV_K) { // i posti di lavoro vicini
    const p = LAV.veri[k] || LAV.posti[k]; if (!p) { if (!ins) lav_postoDi(k); continue; }
    if ((p.ins || 0) !== ins || Math.hypot(p.x - P.x, p.y - P.y) > 420) continue;
    lav_segno([p.x, p.y], LAV_JOBS[k].col, LAV_JOBS[k].ic, LAV.cool ? 0 : (Math.hypot(p.x - P.x, p.y - P.y) < 13 ? LAV.prog / .6 : 0), false);
  }
}
// ── gli oggetti 3D ──
function lav_tex(ic, txt, col) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 80; const g = cv.getContext('2d');
  g.fillStyle = col; g.fillRect(0, 0, 256, 80); g.fillStyle = '#1a110a'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 75, 256, 5); g.fillRect(0, 0, 5, 80); g.fillRect(251, 0, 5, 80);
  g.font = '44px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(ic, 10, 42);
  g.font = 'bold 26px sans-serif'; g.fillStyle = '#1a110a'; let t = txt.toUpperCase(); while (g.measureText(t).width > 176 && t.length > 4) t = t.slice(0, -1); g.fillText(t, 68, 42);
  const tex = new THREE.CanvasTexture(cv); if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
function lav_chiosco(k) { // il posto di lavoro provvisorio: banco, tendone a righe e insegna
  const J = LAV_JOBS[k], g = new THREE.Group(), col = new THREE.Color(J.col), M = c => new THREE.MeshLambertMaterial({ color: c });
  const box = (w, d, h, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), m); b.position.set(x, y, z); g.add(b); return b; };
  const legno = M(0x8a5a2e), scuro = M(0x4a2e16), bianco = M(0xf4efe4), cm = M(col);
  box(30, 8, 9, 0, 12, 4.5, legno); box(31, 9, 1.2, 0, 12, 9.6, scuro);
  for (const sx of [-14, 14]) for (const sy of [8, 20]) box(1.4, 1.4, 24, sx, sy, 12, scuro);
  for (let i = 0; i < 6; i++) box(5.4, 16, 1.4, -13.5 + i * 5.4, 14, 24.5 + (i % 2) * .05, i % 2 ? bianco : cm);
  const tex = lav_tex(J.ic, J.n, '#fff4df'), sm = new THREE.MeshBasicMaterial({ map: tex });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(30, 9.4), sm); a.rotation.x = Math.PI / 2; a.position.set(0, 5.6, 30.5); g.add(a);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(30, 9.4), sm); b.rotation.x = Math.PI / 2; b.rotation.y = Math.PI; b.position.set(0, 22.4, 30.5); g.add(b);
  box(31, 16.6, 1, 0, 14, 25.6, scuro).scale.set(1, 1, .3);
  return g;
}
function lav_g3() {
  if (typeof THREE === 'undefined' || typeof G3 === 'undefined' || !G3.scene) return;
  let R = LAV.g3;
  if (!R || R.grp.parent !== G3.scene) {
    const grp = new THREE.Group(); G3.scene.add(grp);
    R = LAV.g3 = { grp, fari: [], chi: {}, fuoco: [], muro: null, tav: [] };
    for (let i = 0; i < 5; i++) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 300, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); beam.rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.RingGeometry(9, 13, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      beam.visible = ring.visible = false; grp.add(beam, ring); R.fari.push({ beam, ring });
    }
  }
  const fuori = !G3.inR && !P.inside; R.grp.visible = fuori; if (!fuori) return;
  const S = LAV.S, now = performance.now(), faro = (i, p, col, alto, r) => { const f = R.fari[i]; if (!f) return; const z = zAt(p[0], p[1]); f.beam.visible = f.ring.visible = true; f.beam.material.color.set(col); f.ring.material.color.set(col); f.beam.material.opacity = .24 + .1 * Math.sin(now / 280 + i); f.beam.position.set(p[0], -p[1], z + 150); f.ring.position.set(p[0], -p[1], z + .9); const k = (r || 12) / 12; f.beam.scale.set(k, 1, k); f.ring.scale.set(k, k, 1); };
  let nf = 0;
  if (S) { const s = S.steps[S.i], col = LAV_JOBS[S.k].col; if (s && !(s.ins)) { if (s.multi) s.multi.forEach(m => faro(nf++, m.p, col)); else { const p = lav_passoP(s); if (p) faro(nf++, p, col, s.alto, s.air ? 60 : s.r > 20 ? 18 : 12); } } }
  for (let i = nf; i < R.fari.length; i++) R.fari[i].beam.visible = R.fari[i].ring.visible = false;
  // chioschi dei posti provvisori (solo quelli vicini)
  for (const k of LAV_K) {
    const p = LAV.posti[k], vis = !!p && p.finto && !LAV.veri[k] && Math.hypot(p.x - P.x, p.y - P.y) < 900; let c = R.chi[k];
    if (vis && !c) { c = R.chi[k] = lav_chiosco(k); R.grp.add(c); }
    if (c) { c.visible = vis; if (vis) c.position.set(p.x, -p.y, zAt(p.x, p.y)); }
  }
  // le fiamme del pompiere
  const fu = S && S.fuochi ? S.fuochi.filter(f => f.on) : [];
  while (R.fuoco.length < fu.length) { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(4 + (i % 3) * 2, 16 + (i % 4) * 6, 7), new THREE.MeshBasicMaterial({ color: [0xff5a1a, 0xffa020, 0xffe060][i % 3], transparent: true, opacity: .9, fog: false })); c.rotation.x = Math.PI / 2; c.position.set(Math.cos(i * 2.4) * (4 + i * 1.6), Math.sin(i * 2.4) * (4 + i * 1.6), 9); g.add(c); } const sm = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2a2a2a, transparent: true, opacity: .45, depthWrite: false })); sm.position.z = 40; g.add(sm); R.grp.add(g); R.fuoco.push(g); }
  R.fuoco.forEach((g, i) => { const f = fu[i]; g.visible = !!f; if (!f) return; g.position.set(f.p[0], -f.p[1], zAt(f.p[0], f.p[1])); g.children.forEach((c, j) => { if (j < 7) { const s = 1 + .35 * Math.sin(now / 90 + j * 1.7); c.scale.set(1, s, 1); c.position.z = 9 * s; } else { c.position.z = 36 + ((now / 40 + j) % 30); c.material.opacity = .5 - ((now / 40) % 30) / 70; } }); });
  // il muro del muratore che cresce + il mucchio di mattoni
  const mu = S && S.muro;
  if (mu && !R.muro) { const g = new THREE.Group(), m1 = new THREE.MeshLambertMaterial({ color: 0xb8542a }), m2 = new THREE.MeshLambertMaterial({ color: 0xd8743a }); g.bricks = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, 3.4, 2.8), (r + c) % 2 ? m1 : m2); b.position.set(-10.5 + c * 7 + (r % 2) * 1.8, 0, 1.5 + r * 3); g.add(b); g.bricks.push(b); } g.pile = new THREE.Group(); for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 2.6), i % 2 ? m1 : m2); b.position.set(-6 + (i % 3) * 6.2, (i % 2) * 2 - 1, 1.4 + Math.floor(i / 3) * 2.7); g.pile.add(b); } R.grp.add(g, g.pile); R.muro = g; }
  if (R.muro) { R.muro.visible = R.muro.pile.visible = !!mu; if (mu) { R.muro.position.set(mu.p[0], -mu.p[1], zAt(mu.p[0], mu.p[1])); R.muro.pile.position.set(S.mucchio[0], -(S.mucchio[1] - 8), zAt(S.mucchio[0], S.mucchio[1])); const vis = Math.round(mu.n / mu.tot * 24); R.muro.bricks.forEach((b, i) => { b.visible = i < vis; }); } }
  // i tavoli del cameriere (solo nel posto provvisorio all'aperto)
  const tv = S && S.tavoli && !(S.p.ins) ? S.tavoli : [];
  while (R.tav.length < tv.length) { const g = new THREE.Group(), top = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 1.2, 14), new THREE.MeshLambertMaterial({ color: 0xf4efe4 })), leg = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 9, 8), new THREE.MeshLambertMaterial({ color: 0x4a2e16 })); top.rotation.x = leg.rotation.x = Math.PI / 2; top.position.z = 9.6; leg.position.z = 4.5; g.add(top, leg); R.grp.add(g); R.tav.push(g); }
  R.tav.forEach((g, i) => { const q = tv[i]; g.visible = !!q; if (q) g.position.set(q[0], -(q[1] - 11), zAt(q[0], q[1])); });
}

// ════════════════════════════════════════════════════════════════════════════
//  Agganci al gioco (si mettono da soli: vedi LEGGIMI per farli a mano)
// ════════════════════════════════════════════════════════════════════════════
function lav_bottone() { // il bottone 💼 vicino a Zaino e Telefono
  if (document.getElementById('lavBtn')) return;
  const row = document.getElementById('monRow') || document.getElementById('topr'); if (!row) return;
  const b = document.createElement('button'); b.className = 'sq'; b.id = 'lavBtn'; b.textContent = '💼'; b.title = 'I miei lavori (tasto Y)'; b.setAttribute('aria-label', 'I miei lavori');
  b.addEventListener('click', e => { e.stopPropagation(); if (state === 'play') lav_apri(); });
  row.appendChild(b);
}
function lav_aggancia() {
  if (LAV.on) return; LAV.on = 1;
  lav_box(); lav_bottone();
  // 1) ogni passo del gioco: dopo workTick
  if (typeof workTick === 'function') { const f = workTick; workTick = function (dt) { f(dt); lav_tick(dt); }; }
  // 2) ogni disegno: dopo drawWork (frecce, cerchi e oggetti 3D)
  if (typeof drawWork === 'function') { const f = drawWork; drawWork = function () { f(); lav_draw(); }; }
  // 3) bacheca dei lavori: in cima un bottone «I miei lavori»
  if (typeof renderJobs === 'function') { const f = renderJobs; renderJobs = function () { f(); const b = document.createElement('button'); b.className = 'mk'; b.style.cssText = 'width:100%;margin-bottom:6px'; b.textContent = '💼 I miei lavori: mestieri, carriera e paga'; b.onclick = e => { e.stopPropagation(); closeJobs(); lav_apri(); }; const body = $('jobsBody'); if (body) body.insertBefore(b, body.firstChild); }; }
  // 4) Centro per l'impiego: la signora Rosa ti mostra i mestieri
  if (typeof jobPersona === 'function') { const f = jobPersona; jobPersona = function () { const p = f(), a = p.acts; p.acts = function () { return [['💼 I mestieri della città', 'Barista, tassista, pompiere, pilota… con carriera e promozioni', true, () => { closeChat(); lav_apri(); }]].concat(a ? a.call(p) : []); }; return p; }; }
}
lav_aggancia();
window.__lav = { LAV, LAV_JOBS, LAV_K, LAV_GIOCHI, lav_inizia, lav_abbandona, lav_posto, lav_postoDi, lav_apri, lav_scheda, lav_liv, lav_car, lav_dati, lav_tick, lav_draw, lav_paga, lav_gioco, lav_pagaBase, lav_delGiorno, lav_chiudi };
