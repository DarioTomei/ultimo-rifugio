# 1) La testa: ritaglio dalla base MakeHuman (CC0), tolgo l'interno (bocca, orbite), alleggerisco
#    la parte che non è faccia, aggiungo gli occhi, calcolo l'ombra nelle pieghe e le zone di colore.
#    Esce out/testa.json   (python3 01_testa.py)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

pulisci()
G, FG, W = carica_mh()
NB = 13380                                   # i punti del corpo (gli altri sono aiuti: occhi, denti, ciglia...)

# quanto ogni punto è "testa" (1) o "collo/corpo" (0), dai pesi delle ossa di MakeHuman
TESTA_OSSA = [k for k in W if k.split('.')[0].rstrip('0123456789') in ('head', 'jaw', 'levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'special', 'tongue', 'eye')]
h = np.zeros(len(G))
for k in TESTA_OSSA:
    for i, w in W[k]:
        h[i] += w
h = np.clip(h, 0, 1)

# ── ritaglio: tutto quello che sta sopra la base del collo ──
ZT = -.8
F = [f for f in FG['body'] if min(G[i][2] for i in f) > ZT and max(abs(G[i][1]) for i in f) < 1.7]
tri = []
for f in F:
    for k in range(1, len(f) - 1):
        tri.append([f[0], f[k], f[k + 1]])
tri = np.array(tri)
V, T, hh = salda(G, tri, (h,))
print('ritaglio', len(V), len(T))

# ── occhi: due sfere (solo il davanti) con iride e pupilla a spicchi netti ──
def occhio(c, r, lato):
    P, I, S = [], [], []
    ang = [0, 13, 13, 33, 33, 50, 68, 88, 108]        # gradi dal centro dello sguardo
    zona = [4, 4, 3, 3, 2, 2, 2, 2, 2]                # 4 pupilla, 3 iride, 2 bianco
    n = 14
    righe = []
    for a, z in zip(ang, zona):
        t = math.radians(a)
        if a == 0:
            righe.append([len(P)]); P.append([r * 1.0, 0, 0]); S.append(z); continue
        riga = []
        for j in range(n):
            p = j / n * 2 * math.pi
            bomb = 1.04 if a < 34 else 1.0             # la cornea sporge un filo
            riga.append(len(P)); P.append([r * math.cos(t) * bomb, r * math.sin(t) * math.cos(p), r * math.sin(t) * math.sin(p)]); S.append(z)
        righe.append(riga)
    for a in range(len(righe) - 1):
        A, B = righe[a], righe[a + 1]
        if zona[a] != zona[a + 1] and len(A) > 1 and ang[a] == ang[a + 1]:
            continue                                    # stesso anello ripetuto: cambia solo il colore
        for j in range(n):
            j2 = (j + 1) % n
            if len(A) == 1:
                I.append([A[0], B[j], B[j2]])
            else:
                I.append([A[j], B[j], B[j2]]); I.append([A[j], B[j2], A[j2]])
    # la lucina bianca nell'occhio (in alto, verso fuori)
    o = len(P); t0 = math.radians(17)
    for dy, dz in [(-.035, 0), (.035, 0), (0, .05), (0, -.03)]:
        y = r * math.sin(t0) * .7 * lato + dy * r / .2; z = r * math.sin(t0) * .75 + dz * r / .2
        x = math.sqrt(max(0, (r * 1.045) ** 2 - y * y - z * z)) + .004
        P.append([x, y, z]); S.append(9)
    I += [[o, o + 1, o + 2], [o, o + 3, o + 1]] if lato > 0 else [[o, o + 1, o + 2], [o, o + 3, o + 1]]
    P = np.array(P) + np.array(c)
    return P, np.array(I), np.array(S)

OCCHI = []
for nome, lato in (('helper-l-eye', 1), ('helper-r-eye', -1)):
    ids = sorted(set(i for f in FG[nome] for i in f))
    mn, mx = G[ids].min(0), G[ids].max(0)
    c = (mn + mx) / 2; r = float((mx - mn)[1:].mean() / 2)
    c[1] = lato * abs(c[1])
    OCCHI.append((c, r, lato))
print('occhi', [(np.round(c, 3).tolist(), round(r, 3)) for c, r, l in OCCHI])

# ── tolgo quello che non si vede mai (dentro la bocca, dietro gli occhi, dentro il naso) ──
ev, ef = [], []
for c, r, l in OCCHI:
    P, I, S = occhio(c, r * 1.02, l)
    ef.append(I + len(V) + sum(len(x) for x in ev)); ev.append(P)
Vt = np.vstack([V] + ev); Tt = np.vstack([T] + ef)
N = normali(V, T)
vis = visibile(V, N, bvh(Vt, Tt), n=64)
# il fondo del ritaglio (il collo, aperto sotto) si vede "da sotto": non conta, lo decido io più avanti
tieni = (vis[T] > 0).any(1)
print('facce nascoste tolte', (~tieni).sum(), 'di', len(T))
T = T[tieni]
V, T, hh, vis = salda(V, T, (hh, vis))

# ── in Blender: chiudo i buchi rimasti (narici, bocca, orbite), tengo aperto solo il collo ──
ob = a_bpy('testa', V, T)
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bordo = [e for e in bm.edges if e.is_boundary]
# i giri di bordo: quello più grande e più in basso è il collo
def giri(edges):
    es = set(edges); out = []
    while es:
        e = es.pop(); loop = [e]; pila = [e]
        while pila:
            a = pila.pop()
            for v in a.verts:
                for b in v.link_edges:
                    if b in es:
                        es.remove(b); loop.append(b); pila.append(b)
        out.append(loop)
    return out
G_ = giri(bordo)
zm = lambda L: sum(v.co.z for e in L for v in e.verts) / (2 * len(L))
G_.sort(key=zm)                                     # il più basso è il collo
print('buchi', [(len(L), round(zm(L), 2)) for L in G_])
collo = G_[0]
altri = [e for L in G_[1:] for e in L]
bmesh.ops.holes_fill(bm, edges=altri, sides=0)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
bm.normal_update()
bm.to_mesh(ob.data); bm.free()
V0, T0 = da_bpy(ob)
from scipy.spatial import cKDTree
alb0 = cKDTree(V)
_, ii = alb0.query(V0)
h0 = hh[ii]


# ── raccordo col collo del corpo del gioco (che è un po' più grosso di quello di MakeHuman) ──
# Il collo della testa copre quello del corpo (un filo più fuori) e scende fin sotto il colletto:
# lì si piega con le stesse ossa del corpo, così non si vede nessuna giunzione.
CG = json.load(open(os.path.join(DATI, 'collo_gioco.json')))
Bv = np.array(CG['body']['P']).reshape(-1, 3) - PIV; Bf = np.array(CG['body']['I']).reshape(-1, 3)
Bsi = np.array(CG['body']['SI']).reshape(-1, 4); Bsw = np.array(CG['body']['SW']).reshape(-1, 4) / 255.0
bc = Bv[Bf].mean(1)
buoni = ~(((bc[:, 2] > -.02) & (bc[:, 0] > .88)) | (bc[:, 2] > .3))   # non il mento/mascella rimasti sul corpo
BfB = Bf[buoni]
albB = bvh(Bv, BfB)
BnF = np.cross(Bv[BfB[:, 1]] - Bv[BfB[:, 0]], Bv[BfB[:, 2]] - Bv[BfB[:, 0]]); BnF /= np.linalg.norm(BnF, axis=1)[:, None]
FUORI = .022
def taglio(x):                                         # dove finisce il collo della testa (sotto il colletto)
    return -.5 + (.85 - x) * .2
for i in range(len(V0)):
    w = float((1 - smooth(.3, .95, h0[i])) * smooth(.8, .4, V0[i][2]))
    if w <= 0: continue
    p, n, fi, d = albB.find_nearest(Vector(V0[i]), .45)
    if p is not None:
        giu = float(smooth(taglio(V0[i][0]) + .16, taglio(V0[i][0]) + .02, V0[i][2]))   # in fondo rientra dentro il corpo
        V0[i] += (np.array(p) + BnF[fi] * (FUORI - .07 * giu) - V0[i]) * w
V0[np.abs(V0[:, 1]) < 1e-4, 1] = 0
tieni = (V0[T0][:, :, 2] > taglio(V0[T0][:, :, 0])).all(1)
T0 = T0[tieni]
V0, T0, h0, ii = salda(V0, T0, (h0, ii))
vis0 = vis[ii]
ob0 = a_bpy('testa0', V0, T0)

# ── alleggerisco (la faccia ha più pieghe e resta più fitta, il cranio liscio perde punti) ──
RATIO = float(os.environ.get('TESTA_RATIO', .72))
modif(ob0, 'DECIMATE', ratio=RATIO, use_symmetry=True, symmetry_axis='Y', use_collapse_triangulate=True)
V1, T1 = da_bpy(ob0)
V1[np.abs(V1[:, 1]) < 2e-3, 1] = 0
print('testa alleggerita', len(V1), len(T1))
N1 = normali(V1, T1)
_, i1 = cKDTree(V0).query(V1)
vis1 = vis0[i1]; h1 = h0[i1]

# ── i pesi delle ossa per il collo: copiati dal corpo del gioco; verso la mascella tutto "testa" (osso 9) ──
SI = np.zeros((len(V1), 4), int); SW = np.zeros((len(V1), 4)); SI[:, 0] = 9; SW[:, 0] = 1
for i in range(len(V1)):
    s = float(smooth(.35, .8, h1[i]))
    if s >= 1 or V1[i][2] > .9: continue
    p, n, fi, d = albB.find_nearest(Vector(V1[i]), 1.0)
    if p is None: continue
    a, b, c = Bv[BfB[fi]]; p = np.array(p)
    v0, v1, v2 = b - a, c - a, p - a
    d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
    den = d00 * d11 - d01 * d01 or 1
    bv = (d11 * d20 - d01 * d21) / den; bw = (d00 * d21 - d01 * d20) / den; bar = np.clip([1 - bv - bw, bv, bw], 0, 1)
    acc = {}
    for q, wq in zip(BfB[fi], bar):
        for j in range(4):
            if Bsw[q, j] > 0: acc[int(Bsi[q, j])] = acc.get(int(Bsi[q, j]), 0) + wq * Bsw[q, j]
    tot = sum(acc.values()) or 1
    acc = {k: v / tot * (1 - s) for k, v in acc.items()}
    acc[9] = acc.get(9, 0) + s
    top = sorted(acc.items(), key=lambda kv: -kv[1])[:4]; tot = sum(v for k, v in top)
    SI[i] = 0; SW[i] = 0
    for j, (k, v) in enumerate(top): SI[i, j] = k; SW[i, j] = v / tot
    if SW[i, 0] > .985 and SI[i, 0] == 9: SI[i] = [9, 0, 0, 0]; SW[i] = [1, 0, 0, 0]
molle = ~((SI[:, 0] == 9) & (SW[:, 0] >= 1))
print('punti del collo che si piegano', molle.sum())

# ── il collo del corpo deve stare dentro: provo qui la stessa formula che va nel gioco (g3blNeck nuovo) ──
def schiaccia(B):                                      # B in coordinate del gioco
    B = B.copy(); z = B[:, 2]
    t = smooth(19.15, 19.45, z); xm = 1.08 - .06 * t; m = B[:, 0] > xm
    B[m, 0] = xm[m] + (B[m, 0] - xm[m]) * (1 - t[m]) ** 2
    k = .08 * smooth(18.75, 19.0, z) + .22 * t
    B[:, 0] = .42 + (B[:, 0] - .42) * (1 - k); B[:, 1] *= (1 - k)
    return B
Bs = schiaccia(Bv + PIV) - PIV
albT = bvh(V1, T1); fuori = 0; dmin = 9
for p in Bs[Bs[:, 2] > -.35]:
    q, n, fi, d = albT.find_nearest(Vector(p), 2.0)
    if q is None: continue
    dentro = (np.array(p) - np.array(q)) @ np.array(n) < 0
    if p[2] > taglio(p[0]) + .2:
        if not dentro: fuori += 1
        else: dmin = min(dmin, d)
print('punti del collo del corpo che restano fuori dalla testa:', fuori, ' margine minimo', round(dmin, 3))

# ── labbra (k = quanto rosso), guance; i punti chiusi (fessura della bocca, narici) scuri ──
def labbra(P):
    y = np.abs(P[:, 1]); z = P[:, 2]
    u = np.clip(1 - (y / .40) ** 2, 0, 1)
    zs = .88 - .012 * (y / .4) ** 2                    # la linea della bocca
    hu = .155 * u ** .6 * (1 - .13 * np.exp(-(y / .05) ** 2)) + .001   # labbro sopra (con l'arco)
    hl = .165 * u ** .8 + .001                                       # labbro sotto
    su = smooth(hu + .012, hu - .022, z - zs) * (z >= zs)
    sl = smooth(hl + .012, hl - .022, zs - z) * (z < zs)
    return (su + sl) * smooth(1.6, 1.75, P[:, 0]) * (y < .41)
k1 = labbra(V1)
for sy in (1, -1):                                    # guance appena rosate
    d = np.linalg.norm((V1 - np.array([1.72, sy * .68, 1.22])) / np.array([.5, .34, .3]), axis=1)
    k1 = np.maximum(k1, .2 * np.exp(-d * d * 1.6))
d = np.linalg.norm((V1 - np.array([2.25, 0, 1.4])) / np.array([.2, .2, .2]), axis=1)
k1 = np.maximum(k1, .1 * np.exp(-d * d))               # punta del naso

# ── occhi veri (sfere) ──
pezzi_occhi = [occhio(c + np.array([-.012, 0, 0]), r, l) for c, r, l in OCCHI]
Vo = np.vstack([p[0] for p in pezzi_occhi])
off = np.cumsum([0] + [len(p[0]) for p in pezzi_occhi])
To = np.vstack([p[1] + off[i] for i, p in enumerate(pezzi_occhi)]); So = np.concatenate([p[2] for p in pezzi_occhi])

# ── ombra nelle pieghe (contano anche le spalle del corpo) ──
alb = bvh(np.vstack([V1, Vo, Bv]), np.vstack([T1, To + len(V1), Bf[bc[:, 2] < -.3] + len(V1) + len(Vo)]))
ao1 = ombra(V1, N1, [alb], n=96, dist=1.2)
ao1 = np.where(vis1 < .02, ao1 * .25, ao1)             # dentro la bocca e le narici: buio
ao1 = np.where(molle & (V1[:, 2] < -.1), np.maximum(ao1, .55), ao1)   # il collo sotto il colletto non diventa nero
aoo = ombra(Vo, normali(Vo, To), [alb], n=64, dist=.5)
aoo = np.where(So == 9, 1.0, np.clip(aoo * 1.5, 0, 1))
print('ombra testa', ao1.min().round(2), ao1.mean().round(2), 'occhi', aoo.min().round(2), aoo.mean().round(2))

# i punti che si piegano per primi (così nel file i pesi si scrivono solo per loro)
ordine = np.concatenate([np.where(molle)[0], np.where(~molle)[0]]); inv = np.empty(len(V1), int); inv[ordine] = np.arange(len(V1))
salva('testa', testa=dict(V=V1[ordine], F=inv[T1], sl=np.zeros(len(V1), int), ao=ao1[ordine], k=k1[ordine], si=SI[ordine][:molle.sum()], sw=SW[ordine][:molle.sum()]),
      occhi=dict(V=Vo, F=To, sl=np.where(So == 9, 4, So - 1), ao=aoo, k=np.zeros(len(Vo))),
      info=dict(occhi=[dict(c=c.tolist(), r=r, lato=l) for c, r, l in OCCHI]))
