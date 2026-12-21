# Testa 3D del personaggio (faccia, capelli, barba) — fatta in Blender

Ramo `aiuto/testa-3d`, cartella `aiuti/testa/`. **`index.html` non è stato toccato.**

La testa vecchia (forme semplici dentro `g3Body`) viene sostituita, **solo sul corpo Blender** (`g3BlBody`, cioè maglietta/felpa con pantaloni/jeans strappati), da una testa vera:

- base MakeHuman (CC0), la stessa del corpo `G3BL`, allineata al collo del corpo del gioco;
- faccia modellata (naso, bocca, orecchie, palpebre), occhi a sfera con iride e pupilla, sopracciglia, ciglia;
- tutti i tagli `ca` (Corti, Spettinati, Lunghi, Coda, Chignon, Ricci, Rasati, Cresta, Caschetto, Calvo);
- tutte le barbe `ba` (Barba, Baffi, Pizzetto), le forme degli occhi `oo` (Normali, Ciglia lunghe, Grandi);
- tutti gli accessori di testa `ac` (occhiali da sole, occhiali, cappellino, cuffie, orecchini, casco tattico col passamontagna, berretto di lana), più il berretto del poliziotto (`L.hat === 'pol'`) e il cilindro del Barone;
- colori del giocatore: pelle `pe`, capelli `cc` (anche sopracciglia e barba), occhi `oc`, cappellino/berretto col colore della maglia `mc`. Ombra nelle pieghe già calcolata in Blender, niente texture.

Peso: `testa3d.js` = **284 KB** (262 KB di dati + codice). Una testa = 1 disegno (testa, occhi, capelli, barba, accessori tutti in una forma sola) + 1 pezzetto di collo.

## I file

| File | Cosa c'è |
|---|---|
| `testa3d.js` | **da incollare nel gioco**: `const G3T = {...}` (dati) + il codice. Usa solo `THREE` globale e, del gioco, `PG_SKIN`, `PG_HAIR`, `PG_EYES`, `PG_COL`, `pgShade`, `g3Mat`, `g3blMat`, `g3blHalf` |
| `src/testa3d.codice.js`, `src/testa3d.testata.js` | il codice a parte (il file sopra lo genera `blender/04_esporta.py` = testata + dati + codice). Se cambi il codice, cambialo qui e rilancia lo script 04 |
| `blender/` | gli script per rifare tutto (vedi in fondo) |
| `anteprima.html` | pagina con tutte le scelte (va aperta da un server, es. `python3 -m http.server` nella radice del repo: prende Three.js da `../../index.html`) |
| `prova/applica.py` | applica da solo le 4 modifiche qui sotto a una **copia** di `index.html` (l'ho usato per provare) |
| `foto/` | le immagini |

## Come agganciarla al gioco: 4 modifiche

Si può fare a mano, oppure guardare `prova/applica.py` che fa esattamente queste sostituzioni (e si ferma se una riga non c'è più).

**1) Incolla tutto `testa3d.js`** subito prima di questo commento (sopra `function g3BlBody`):

```js
// costruisce il personaggio col corpo nuovo (null = questo aspetto usa ancora quello vecchio)
function g3BlBody(s, jn, jr, jb) {
```

**2) In `g3blBase`**, il collo del corpo deve rientrare dentro la testa nuova (funzione nuova `g3blNeckT`, sta in `testa3d.js`):

```js
// prima
if (p.R) g3blNeck(pos, o, p.n);
// dopo
if (p.R) g3blNeckT(pos, o, p.n);
```

(`g3blNeck` vecchia poi non serve più e si può togliere.)

**3) In `g3BlBody`**, subito dopo la riga `mesh.boundingBox = new THREE.Box3(...)`, aggiungi:

```js
g3blTestaMetti(root, L, mesh); // testa 3D fatta in Blender (aiuti/testa)
```

`g3blTestaMetti` toglie da `u.head` le forme della testa vecchia, ci mette la testa nuova (una `Mesh` rigida che gira con l'osso `head`) e aggiunge a `root` il collo (una `SkinnedMesh` legata allo **stesso scheletro** del corpo, come fa `g3blAddVest`). Non serve cambiare `u.head.position` né `u.head.scale` (.9): la funzione compensa da sola la scala. In `userData` restano `u.testa3d` (la mesh della testa) e `u.collo`.

**4) In `g3BossHat`**, prima riga della funzione:

```js
function g3BossHat(head) {
  if (head.children.some(c => c.userData.g3t)) return g3tBossMetti(head); // testa nuova
```

Tutto qui. `g3Clone` funziona già (rilega le `SkinnedMesh` allo scheletro della copia). La collana (`g3blNeckPts`) non cambia.

### Le funzioni principali

- `g3blTesta(L, opt)` → `{ testa: THREE.Mesh, collo: THREE.BufferGeometry | null }`. `L` è l'aspetto (`g3LookOf(s)`). `opt.hat`: `'pol'` o `'boss'` per forzare un cappello; `opt.noCollo: true` mette anche il collo nella mesh rigida (per usarla senza ossa, come fa l'anteprima). Le forme sono in una cache per aspetto (`G3T_GEO`).
- `g3blTestaMetti(root, L, mesh, opt)` → l'aggancio descritto sopra.
- `g3blNeckT(pos, o, n)` → al posto di `g3blNeck`.
- `g3tBossMetti(head)` → il cilindro del Barone su una testa già fatta.
- `g3tProf(alzo, angolo)` / `g3tSu(alzo, angolo, distacco)` → il profilo della testa visto dal suo centro: comodo per fare altri cappelli che la seguono (vedi `g3tCalotta`, `g3tVisiera`).

### Come funziona il collo (niente buchi né scalini)

La testa ha il suo collo che copre quello del corpo (2 centesimi più in fuori) e scende fin **sotto il colletto** di maglietta e felpa. Quei punti hanno gli stessi pesi delle ossa del corpo (copiati da `G3BL.p.body`, poi passati in `g3blHalf`), quindi quando la testa gira o il busto si piega il collo si piega insieme e la giunzione resta nascosta. Verso la mascella i pesi diventano tutti "testa" (osso 9) e i punti sono gli stessi della mesh rigida: nessuna fessura. `g3blNeckT` rimpicciolisce un po' il collo del corpo lì sotto, così non spunta.

### Cose da sapere

- **Capelli e cappelli**: sotto cappellino, berretto, casco e berretto del poliziotto i capelli vengono schiacciati dentro il cappello (non lo bucano) e restano visibili sotto. Col casco tattico (passamontagna) capelli e barba non si disegnano. Prima con casco/berretto il gioco metteva sempre i capelli rasati: ora no.
- **Rasati e Cresta** non hanno una forma per i capelli corti: si colora il cuoio capelluto (sfumato).
- **Capelli lunghi/caschetto/coda** sono rigidi con la testa: dietro entrano un po' nel cappuccio della felpa (si vede come capelli infilati nel cappuccio).
- **Prima persona**: il gioco non disegna il giocatore, quindi non c'è niente da fare.
- **Corpo vecchio** (tutti gli altri vestiti, zombie, poliziotto, carcerato): usano ancora la testa vecchia. `g3blTesta(L, { noCollo: true })` funziona anche da sola, ma **non l'ho attaccata al corpo vecchio** (collo e proporzioni sono diversi): quando gli altri vestiti passeranno al corpo Blender avranno la testa nuova da soli.
- La faccia è una sola per tutti (quella neutra di MakeHuman): cambiano colori, occhi, capelli e barba, non i lineamenti.
- Se il corpo `G3BL` viene rifatto con un collo diverso, rilancia gli script (partendo da `estrai_collo.js`): il collo della testa viene ricalcolato su quello del corpo.

## Cosa ho provato

- `prova/applica.py` su una copia di `index.html` (commit di `main` da cui parte questo ramo), aperta con Playwright/Chromium:
  - partita nuova avviata davvero (`newGame`), vista 3D, camminata: **0 errori e 0 avvisi in console**, il giocatore ha la testa nuova (`foto/07_nel_gioco_partita.png`);
  - `g3CharModel` con tanti aspetti, maglietta e felpa, collana, cappello del Barone, testa girata e piegata (`foto/06_nel_gioco_sul_corpo.png`).
- `anteprima.html`: tutti i tagli, barbe, colori, forme degli occhi e accessori (`foto/01`–`05`).

Cosa **non** ho provato: telefoni veri (prestazioni), multigiocatore online, tutte le animazioni con le armi una per una, NPC in gran numero insieme.

## Rifare tutto in Blender

```sh
pip install bpy numpy scipy
cd aiuti/testa/blender
./scarica.sh                # base MakeHuman (CC0) + pesi → dati/
node estrai_collo.js        # il collo del corpo del gioco da ../../../index.html → dati/collo_gioco.json
python3 01_testa.py         # testa: ritaglio, pulizia, raccordo al collo, pesi, occhi, ombre
python3 02_dettagli.py      # sopracciglia e ciglia
python3 03_capelli.py       # tutti i tagli e le barbe
python3 04_esporta.py       # → ../testa3d.js
```

`comune.py` ha i pezzi in comune (allineamento MakeHuman→gioco, ombra nelle pieghe, ecc.). Le cartelle `dati/` e `out/` non sono nel repo.
