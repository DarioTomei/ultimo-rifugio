# Armi 3D nuove — istruzioni per incollarle nel gioco

Tutte le armi rifatte in 3D con più dettagli e proporzioni vere: 22 armi da fuoco + 4 spade, lancia, motosega, trivella e canna da pesca (30 modelli, ~41.000 triangoli in tutto, da ~600 a ~2.500 l'uno).

- `armi3d.js` (~80 KB): il codice da incollare. Usa solo il `THREE` globale e, se ci sono, `g3Pho` / `g3Lam` / `g3Mat` / `a3Flash` / `SKINS` del gioco. Nessuna texture, nessun file esterno.
- `anteprima.html`: tutte le armi girabili (prende three.js da `../../index.html`; va aperta da un server, es. GitHub Pages o `python3 -m http.server`). Tasti: Tutte, scegli arma, Muovi i pezzi, Accessori, colore.
- `foto/`: `tutte.jpg`, `tutte_con_accessori.jpg`, `arma_<chiave>.jpg` per ogni modello, `terza_persona_*.jpg` e `prima_persona_*.jpg` fatte dentro il gioco.
- `prova_integrazione.py`: lo script che ho usato per applicare i 5 ritocchi qui sotto su una copia di `index.html` (utile come riferimento esatto). Attenzione: aggiunge anche una riga `window.__ev` che serve SOLO alle prove con Playwright, da non mettere nel gioco.

## Le regole dei modelli (uguali a quelli vecchi)

Davanti = +x (la canna), su = +z, sinistra = +y, il punto (0,0,0) è dove la mano destra stringe. Le misure sono le stesse di `g3GunModel`, quindi **`G3_GUN`, `G3_HOLD`, `VM3_POSE`, `vm3Build` restano come sono** (le mani cadono già al posto giusto).

```js
const m = g3Arma3D('assalto', mods);   // mods = come gmods(k): { sil, mag, sight, laser, grip, skin }. Torna null se la chiave non c'è.
m.userData = { a3d: 1, chiave, canna: [x,y,z], mano2: [x,y,z] | null, parti: { carrello: { o, corsa }, ... } }
g3Arma3DAnima(m, { kick, pump, rl, spin, colpi });   // muove i pezzi (tutti i campi sono facoltativi)
```

- `flash`: gruppo con questo nome sulla bocca della canna (è proprio quello di `a3Flash`, quindi `g3sMuzzle`, fiammata e colpi funzionano come prima).
- Pezzi mobili (gruppi con nome): `carrello` (pistole), `otturatore` (fucili, mitra), `pompa` (fucile, pompa_carica), `caricatore`, `tamburo` (revolver, lanciagranate), `spin` (minigun e punta della trivella).
- Il modello esce già unito per materiale (poche mesh): **non va passato a `g3MergeByMat`**, se no i pezzi mobili si fondono col corpo.
- Chiavi: pistola, pistola_auto, pistola_silenziata, pistolone, revolver, mitraglietta, mitra, mitra_tamburo, assalto, assalto_pesante, carabina, mitragliatrice, fucile, pompa_carica, fucile_tattico, fucile_caccia, fucile_mirino, fucile_precisione, cecchino_pesante, minigun, lanciagranate, lanciarazzi, spada, spada_argento, spada_diamante, spadone, lancia, motosega, trivella, canna.

## Cosa fare in `index.html` (5 ritocchi)

**1. Incolla tutto `armi3d.js`** subito prima di `function g3ArmModel(k) {` (deve stare dentro il blocco `{ 'use strict'; ... }` del gioco, come il resto).

**2. `g3ArmModel`**: prova prima il modello nuovo (basta questo per vedere le armi nuove dappertutto: in mano, in prima persona, in armeria, nelle vetrine).

```js
function g3ArmModel(k) {
  try {
    const nu = typeof g3Arma3D === 'function' ? g3Arma3D(k, a3Mods(k)) : null; if (nu) return nu; // le armi nuove
    if (G3_GUN[k]) return g3GunModel(k, a3Mods(k));
    return g3ToolModel(k);
  } catch (err) { console.warn('arma 3D', k, err); return null; }
}
```

**3. `g3HeldModel`**: non unire i modelli nuovi.

```js
// prima:  if (m) { m = g3MergeByMat(m); G3.models.set(key, m); return m.clone(); }
if (m) { if (!(m.userData && m.userData.a3d)) m = g3MergeByMat(m); G3.models.set(key, m); return m.clone(); }
```

**4. `vm3Render`** (prima persona): muovi carrello, pompa e caricatore. Dopo la riga `if (VM3.sp) VM3.sp.rotation.x = FPV.spin;` aggiungi:

```js
if (VM3.model && typeof g3Arma3DAnima === 'function') g3Arma3DAnima(VM3.model, { kick: A.kick, pump: A.pump, rl: A.rl });
```

**5. `g3PutPlayer`** (terza persona, la funzione con `g3SetHeld(r, ...)` e `g3Pose(r.o, {...})`):

```js
// a) nella chiamata g3Pose(r.o, { ... seed: 1, g: gg }) aggiungi in fondo la mano sinistra dell'arma:
//    ..., seed: 1, g: gg, sup: gt && r.hm && r.hm.userData.mano2 || null });
// b) dopo la riga "if (r.sp) { ... } // le canne della minigun girano" aggiungi:
if (gun && typeof g3Arma3DAnima === 'function') g3Arma3DAnima(r.hm, { kick: o.flashT != null ? clamp(1 - (time - o.flashT) / .12, 0, 1) : 0 });
```

(`sup` serve soprattutto al mitra a tamburo e alla mitraglietta: senza, la mano sinistra finisce dentro il caricatore.)

Facoltativo: dopo l'integrazione `g3GunModel` e `g3ToolModel` non servono più (restano solo come riserva se `g3Arma3D` torna `null`); si possono togliere per risparmiare spazio. Vanno però tenuti `G3_GUN`, `a3Flash`, `a3Mods`, `a3ModKey` e `g3MergeByMat`.

## Cosa ho provato

Su una copia di `index.html` (quello di `main` del 21 dicembre) con i 5 ritocchi, aperta con Playwright in modalità creativa, 3D vera:

- Terza persona: tutte le 22 armi da fuoco in posa di mira + spade, lancia, motosega, trivella, canna. Stanno in mano bene, nessun errore in console.
- Prima persona (in un giardino di villa): tutte le 22 armi da fuoco + spade e attrezzi. Nessun errore in console.
- Anteprima: tutti i modelli, con tutti gli accessori (silenziatore, mirino, laser, impugnatura, caricatore lungo), col colore oro, e i pezzi che si muovono.

## Cosa NON ho provato (o so che è così)

- Il movimento dei pezzi (carrello, pompa, tamburo) l'ho visto solo nell'anteprima: nel gioco il codice gira senza errori ma non sono riuscito a fotografare l'istante dello sparo.
- La prima persona vecchia disegnata a mano (`VM.fucile`, `VM.pistola`, `fpvDraw`: quella senza three.js) non l'ho toccata.
- Armeria, vetrine dei negozi (`g3DispGun`), armi a terra, altri giocatori online, telefono: usano `g3ArmModel`, quindi dovrebbero prendere i modelli nuovi da soli, ma non li ho guardati.
- Prestazioni sul telefono: i modelli nuovi hanno più triangoli dei vecchi (in media ~1.400 contro qualche centinaio) e i pezzi mobili sono mesh separate. Se con tanti giocatori armati rallenta, si può tornare a unire tutto togliendo il ritocco 3 (si perdono solo i pezzi mobili).
- Nel revolver il tamburo fa un piccolo scatto a ogni colpo ma non conta i colpi veri (si può passare `colpi` a `g3Arma3DAnima`).
- In prima persona le armi col cannocchiale coprono un bel pezzo di schermo in basso a destra, come quelle vecchie.
