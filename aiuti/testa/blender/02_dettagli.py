# 2) I dettagli della faccia: sopracciglia e ciglia (corte per tutti, lunghe per "Ciglia lunghe").
#    Sono pezzetti di forma appoggiati sulla pelle, così restano netti anche da vicino.
#    Esce out/dettagli.json   (python3 02_dettagli.py, dopo 01_testa.py)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

T = leggi('testa')
V, F = T['testa']['V'], T['testa']['F'].astype(int)
N = normali(V, F)
alb = bvh(V, F)
OCCHI = T['info']['occhi']


def sulla_pelle(y, z, fuori=0.0):
    """il punto della faccia che si vede da davanti a (y, z), spostato in fuori lungo la pelle"""
    h = alb.ray_cast(Vector((6, y, z)), Vector((-1, 0, 0)), 12)
    if h[0] is None:
        return None
    return np.array(h[0]) + np.array(h[1]) * fuori


def striscia(righe, sl, k):
    """righe = lista di file di punti (stessa lunghezza): le cucio a triangoli"""
    P, I = [], []
    n = len(righe[0])
    for r in righe:
        P += list(r)
    for a in range(len(righe) - 1):
        for j in range(n - 1):
            p0, p1, q0, q1 = a * n + j, a * n + j + 1, (a + 1) * n + j, (a + 1) * n + j + 1
            I += [[p0, p1, q1], [p0, q1, q0]]
    return dict(V=np.array(P), F=np.array(I), sl=np.full(len(P), sl), k=np.full(len(P), float(k)))


def unisci(pezzi):
    V_, F_, S_, K_ = [], [], [], []
    o = 0
    for p in pezzi:
        V_.append(p['V']); F_.append(p['F'] + o); S_.append(p['sl']); K_.append(p['k']); o += len(p['V'])
    return dict(V=np.vstack(V_), F=np.vstack(F_), sl=np.concatenate(S_), k=np.concatenate(K_))


def verso_fuori(p, lato):
    """i triangoli devono guardare in avanti/fuori: se serve li giro"""
    Vp, Fp = p['V'], p['F']
    n = np.cross(Vp[Fp[:, 1]] - Vp[Fp[:, 0]], Vp[Fp[:, 2]] - Vp[Fp[:, 0]])
    c = Vp[Fp].mean(1)
    for i in range(len(Fp)):
        q = alb.find_nearest(Vector(c[i]), 1.0)
        if q[0] is not None and n[i] @ np.array(q[1]) < 0:
            Fp[i] = Fp[i][::-1]
    return p


# ── sopracciglia: una striscia che si assottiglia verso fuori, un po' sollevata dalla pelle ──
def sopracciglio(lato):
    ns = 9
    sotto, mezzo, sopra = [], [], []
    for i in range(ns):
        s = i / (ns - 1)
        y = lato * (.15 + .68 * s)
        z = 2.185 + .085 * math.sin(min(1, s / .62) * math.pi / 2) - .11 * max(0, s - .62) / .38 - .02 * (1 - s) ** 2
        sp = .062 * (1 - .62 * s ** 1.3) * (1 - .35 * (1 - s) ** 4) + .008    # mezzo spessore
        sotto.append(sulla_pelle(y, z - sp, .004)); mezzo.append(sulla_pelle(y, z, .022)); sopra.append(sulla_pelle(y, z + sp, .004))
    p = striscia([sotto, mezzo, sopra], 5, .5)
    p['k'] = np.array([.35] * ns + [.6] * ns + [.35] * ns)
    return verso_fuori(p, lato)


# ── ciglia: seguono il bordo della palpebra di sopra ──
def bordo_palpebra(o, y):
    """la quota dove la palpebra di sopra copre l'occhio, guardando da davanti"""
    c, r = np.array(o['c']), o['r']
    z = c[2]
    ultimo = None
    while z < c[2] + r * 1.3:
        h = alb.ray_cast(Vector((6, y, z)), Vector((-1, 0, 0)), 12)
        if h[0] is not None:
            dy, dz = y - c[1], z - c[2]
            xs = c[0] + math.sqrt(max(0, r * r - dy * dy - dz * dz))        # il davanti della sfera dell'occhio
            if h[0][0] > xs + .004:
                return np.array(h[0]), np.array(h[1])
        z += .004
    return None, None


def ciglia(o, lunghe):
    c, r, lato = np.array(o['c']), o['r'], o['lato']
    ns = 9
    base, dentro, punta = [], [], []
    for i in range(ns):
        s = i / (ns - 1)                                 # 0 = verso il naso, 1 = verso fuori
        y = c[1] + lato * r * (-.86 + 1.78 * s)
        p, n = bordo_palpebra(o, y)
        if p is None:
            p = sulla_pelle(y, c[2] + .02); n = np.array([1, 0, 0])
        lung = (.1 if lunghe else .026) * (.45 + .55 * math.sin(s * math.pi * .62 + .25)) * (1.25 if s > .6 and lunghe else 1)
        d = np.array([.8, lato * (.25 + .5 * s) * (s - .25), .52 if lunghe else .12]); d /= np.linalg.norm(d)
        b = p + np.array([.004, 0, -.008])
        base.append(b); dentro.append(b + np.array([-.02, 0, .028])); punta.append(b + d * lung + np.array([0, 0, .012]))
    sopra = striscia([dentro, base, punta] if False else [dentro, punta], 6, 0)       # sopra (si vede dall'alto e da davanti)
    sotto = striscia([punta, base], 6, 0)                                             # sotto (il bordo scuro della palpebra)
    p = unisci([sopra, sotto])
    # giro i triangoli: il pezzo di sopra guarda in su/avanti, quello di sotto in giù/avanti
    Vp, Fp = p['V'], p['F']
    nf = np.cross(Vp[Fp[:, 1]] - Vp[Fp[:, 0]], Vp[Fp[:, 2]] - Vp[Fp[:, 0]])
    meta = len(sopra['F'])
    for i in range(len(Fp)):
        su = nf[i][2] + nf[i][0] * .3 > 0
        if (i < meta) != su:
            Fp[i] = Fp[i][::-1]
    return p


sop = unisci([sopracciglio(1), sopracciglio(-1)])
cig = unisci([ciglia(o, False) for o in OCCHI])
cigl = unisci([ciglia(o, True) for o in OCCHI])
for p in (sop, cig, cigl):
    p['ao'] = np.ones(len(p['V']))
sop['ao'] = np.clip(ombra(sop['V'], normali(sop['V'], sop['F']), [alb], n=48, dist=.6) * 1.15, 0, 1)
print('sopracciglia', len(sop['V']), 'ciglia', len(cig['V']), 'ciglia lunghe', len(cigl['V']))
salva('dettagli', sopracciglia=sop, ciglia=cig, ciglia_lunghe=cigl)
