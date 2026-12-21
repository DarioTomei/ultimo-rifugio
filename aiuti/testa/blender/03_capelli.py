# 3) I capelli (tutti i tagli del gioco) e le barbe (barba, baffi, pizzetto), modellati sopra la testa.
#    Ogni taglio è un guscio che segue il cranio con l'attaccatura vera (fronte, tempie, intorno
#    alle orecchie, nuca) più i pezzi suoi: ciocche, coda, chignon, ricci, cresta, tendina dei capelli lunghi.
#    Esce out/capelli.json   (python3 03_capelli.py, dopo 01_testa.py)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

T = leggi('testa')
HV, HF = T['testa']['V'], T['testa']['F'].astype(int)
alb = bvh(HV, HF)
C = np.array([.72, 0, 2.05])                      # centro della testa
rnd = np.random.default_rng(3)


def raggio(d, o=C):
    h = alb.ray_cast(Vector(o), Vector(d), 9)
    return (np.array(h[0]), np.array(h[1])) if h[0] is not None else (None, None)


def interp(tab, x):
    xs = [p[0] for p in tab]; ys = [p[1] for p in tab]
    return float(np.interp(x, xs, ys))


# attaccatura: quota (z) dove finiscono i capelli, per ogni direzione (gradi: 0 = fronte, 180 = nuca)
ATT = [(0, 3.02), (30, 3.0), (48, 2.78), (60, 2.3), (68, 1.95), (80, 1.9), (88, 2.32), (110, 2.28), (120, 1.6), (134, 1.05), (150, .85), (180, .8)]


def guscio(sp, att=ATT, na=34, nt=10, bordo=.22, fz=0.0, k=None, sl=7, giu=0.0, solchi=.035):
    """guscio di capelli: sp(a, t) = spessore (a in gradi 0..180 col segno, t = 0 in cima .. 1 all'attaccatura)
       fz = quanto scende l'attaccatura sulla fronte (frangia), giu = quanto scende dappertutto"""
    P, K = [], []
    cas = np.random.default_rng(11).random(na)
    for ia in range(na):
        a = (ia / na) * 360 - 180
        aa = abs(a); ar = math.radians(a)
        zl = interp(att, aa) - giu - fz * max(0, 1 - aa / 62) ** .8
        # scendo lungo il meridiano finché la pelle arriva alla quota dell'attaccatura
        e = math.pi / 2; e_fine = -1.2
        while e > -1.2:
            d = np.array([math.cos(ar) * math.cos(e), math.sin(ar) * math.cos(e), math.sin(e)])
            p, n = raggio(d)
            if p is None or p[2] < zl:
                e_fine = e; break
            e -= .02
        for it in range(nt + 1):
            t = it / nt
            e = math.pi / 2 - (math.pi / 2 - e_fine) * t ** .85
            d = np.array([math.cos(ar) * math.cos(e), math.sin(ar) * math.cos(e), math.sin(e)])
            p, n = raggio(d)
            if p is None:
                p = C + d * 1.2; n = d
            dir_ = n * .6 + d * .4; dir_ /= np.linalg.norm(dir_)
            s = sp(a, t)
            if sl == 7: s += solchi * (cas[ia] - .5) * smooth(0, .25, t)
            if t > 1 - bordo:                              # il bordo è arrotondato e in fondo entra nella pelle
                u = (t - (1 - bordo)) / bordo
                s = s * math.sqrt(max(0, 1 - u ** 2.4)) - .02 * u ** 3
            P.append(p + dir_ * s)
            K.append(k(a, t) if k else .2 + .6 * cas[ia])
    I = []
    for ia in range(na):
        ib = (ia + 1) % na
        for it in range(nt):
            p0, p1, q0, q1 = ia * (nt + 1) + it, ia * (nt + 1) + it + 1, ib * (nt + 1) + it, ib * (nt + 1) + it + 1
            if it == 0:
                I.append([p0, p1, q1])
            else:
                I += [[p0, p1, q1], [p0, q1, q0]]
    P = np.array(P)
    cima = P[::nt + 1].mean(0)
    P[::nt + 1] = cima                                 # tutti i meridiani partono dallo stesso punto in cima
    return dict(V=P, F=np.array(I), sl=np.full(len(P), sl), k=np.clip(np.array(K), 0, 1))


def ciocca(punti, raggi, lati=5, schiaccia=1.0, k=.5, sl=7, chiudi=True):
    """tubo che segue dei punti (una ciocca, la coda...), raggi[i] per ogni punto"""
    punti = np.array(punti, float); n = len(punti)
    P, I = [], []
    su = np.array([0, 0, 1.0])
    for i in range(n):
        tg = punti[min(i + 1, n - 1)] - punti[max(i - 1, 0)]; tg /= np.linalg.norm(tg)
        a = np.cross(tg, su)
        if np.linalg.norm(a) < 1e-3: a = np.cross(tg, np.array([1.0, 0, 0]))
        a /= np.linalg.norm(a); b = np.cross(tg, a)
        for j in range(lati):
            t = j / lati * 2 * math.pi
            P.append(punti[i] + (a * math.cos(t) * schiaccia + b * math.sin(t)) * raggi[i])
    for i in range(n - 1):
        for j in range(lati):
            j2 = (j + 1) % lati
            p0, p1, q0, q1 = i * lati + j, i * lati + j2, (i + 1) * lati + j, (i + 1) * lati + j2
            I += [[p0, q0, q1], [p0, q1, p1]]
    if chiudi:
        for i0, pt, giro in ((0, punti[0], 1), ((n - 1) * lati, punti[-1], -1)):
            c = len(P); P.append(pt)
            for j in range(lati):
                j2 = (j + 1) % lati
                I.append([c, i0 + j, i0 + j2] if giro > 0 else [c, i0 + j2, i0 + j])
    P = np.array(P); I = np.array(I)
    # giro tutto verso fuori se serve
    cen = P.mean(0); f = I[0]; nrm = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])
    if nrm @ (P[f].mean(0) - punti[0] if False else P[f].mean(0) - punti[min(1, n - 1)] * 0 - cen) < 0 and False:
        I = I[:, ::-1]
    return dict(V=P, F=I, sl=np.full(len(P), sl), k=np.full(len(P), float(k)))


def palla(c, r, sub=1, sc=(1, 1, 1), k=.5, sl=7, bozzi=0.0):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)
    V = np.array([v.co[:] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free()
    if bozzi:
        V = V * (1 + bozzi * np.sin(V[:, 0] * 7 + 1) * np.sin(V[:, 1] * 6.3 + 2) * np.sin(V[:, 2] * 6.7))[:, None]
    V = V * r * np.array(sc) + np.array(c)
    return dict(V=V, F=F, sl=np.full(len(V), sl), k=np.full(len(V), float(k)))


def unisci(pezzi):
    V_, F_, S_, K_ = [], [], [], []
    o = 0
    for p in pezzi:
        V_.append(p['V']); F_.append(p['F'] + o); S_.append(p['sl']); K_.append(p['k']); o += len(p['V'])
    return dict(V=np.vstack(V_), F=np.vstack(F_).astype(int), sl=np.concatenate(S_), k=np.concatenate(K_))


def orienta(p):
    """tutti i triangoli verso fuori: provo dai due lati quale vede più "aperto" (per pezzo collegato)"""
    V, F = p['V'], p['F']
    # componenti collegate
    par = list(range(len(V)))
    def trova(x):
        while par[x] != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    for f in F:
        a, b, c = trova(f[0]), trova(f[1]), trova(f[2]); par[b] = a; par[c] = a
    comp = np.array([trova(i) for i in range(len(V))])
    for cid in np.unique(comp):
        fi = np.where(comp[F[:, 0]] == cid)[0]
        vol = 0.0
        for f in F[fi]:
            vol += V[f[0]] @ np.cross(V[f[1]], V[f[2]])
        aperto = _aperto(V, F[fi])
        if aperto is None:
            if vol < 0: F[fi] = F[fi][:, ::-1]
        elif aperto < 0:
            F[fi] = F[fi][:, ::-1]
    return p


def _aperto(V, F):
    """per i gusci aperti: il verso giusto è quello che guarda via dal centro della testa"""
    bordi = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])):
            bordi[(min(a, b), max(a, b))] = bordi.get((min(a, b), max(a, b)), 0) + 1
    if all(v == 2 for v in bordi.values()):
        return None
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); c = V[F].mean(1)
    return float(((c - np.array([.72, 0, 1.6])) * n).sum())


def tendina(z0, z1, a0, sp=.1, larg=0.0, nz=7, na=22, curva=.12, k_amp=.3, ymin=1.34, dietro=0.0, corto=0.0):
    """i capelli che scendono dai lati e da dietro (lunghi, caschetto): da quota z0 a z1, da a0 gradi in poi"""
    def fuori(a, z):
        ar = math.radians(a); d = np.array([math.cos(ar), math.sin(ar), 0])
        zc = max(z, 1.25)
        o = np.array([.55, 0, zc])
        h = alb.ray_cast(Vector(o + d * 4), Vector(-d), 8)
        r = 4 - h[3] if h[0] is not None else 1.1
        rampa = float(smooth(z0, z0 - .6, z))
        p = o + d * (r + .09 + larg * rampa)
        if abs(p[1]) < ymin and 62 < abs(a) < 125:        # sopra le orecchie passa fuori
            w = smooth(62, 80, abs(a)) * smooth(125, 108, abs(a)) * rampa
            p[1] = math.copysign(abs(p[1]) + (ymin - abs(p[1])) * w, p[1])
        if a and abs(a) > 110: p[0] -= dietro * smooth(110, 160, abs(a)) * smooth(z0, z1, z)
        p[2] = z
        u = (z0 - z) / (z0 - z1)
        if z < 1.25:                                       # sotto la mascella scende dritta e in fondo gira un po' in dentro
            c2 = np.array([.45, 0, z]); v = p - c2; p = c2 + v * (1 - curva * smooth(.55, 1.0, u) ** 2)
        return p
    Pout, Pin, K = [], [], []
    angs = [a0 + (360 - 2 * a0) * i / (na - 1) for i in range(na)]
    for a in angs:
        a_ = a if a <= 180 else a - 360
        zf = z1 + corto * smooth(150, 60, abs(a_)) + .05 * math.sin(a * .7)
        for iz in range(nz + 1):
            z = z0 + (zf - z0) * (iz / nz) ** .9
            p = fuori(a_, z)
            cz = np.array([.5, 0, z]); v = p - cz; v /= np.linalg.norm(v)
            lato = smooth(0, 1, min(1, (a - a0) / 14)) * smooth(0, 1, min(1, (360 - a0 - a) / 14))   # ai due bordi si assottiglia
            s_ = sp * (.35 + .65 * lato) * (1 - .6 * (iz / nz) ** 3) * (.25 + .75 * smooth(z0, z0 - .5, z))
            Pout.append(p + v * s_ * .5); Pin.append(p - v * s_ * .5)
            K.append(.5 + k_amp * math.sin(a * 1.7))
    n1 = nz + 1; P = Pout + Pin; I = []; o = len(Pout)
    for ia in range(na - 1):
        for iz in range(nz):
            p0, p1, q0, q1 = ia * n1 + iz, ia * n1 + iz + 1, (ia + 1) * n1 + iz, (ia + 1) * n1 + iz + 1
            I += [[p0, p1, q1], [p0, q1, q0]]
            if z0 + (z1 - z0) * (iz + 1) / nz < 1.5:       # il dentro serve solo dove si può vedere (sotto le orecchie)
                I += [[o + p0, o + q1, o + p1], [o + p0, o + q0, o + q1]]
        b0, b1 = ia * n1 + nz, (ia + 1) * n1 + nz          # il bordo in fondo
        I += [[b0, o + b0, o + b1], [b0, o + b1, b1]]
    for ia in (0, na - 1):                                 # i due bordi davanti
        for iz in range(nz):
            p0, p1 = ia * n1 + iz, ia * n1 + iz + 1
            I += [[p0, o + p0, o + p1], [p0, o + p1, p1]] if ia else [[p0, o + p1, o + p0], [p0, p1, o + p1]]
    return dict(V=np.array(P), F=np.array(I), sl=np.full(len(P), 7), k=np.clip(np.array(K + K), 0, 1))


def onde(a, t, f1=5.0, f2=7.0):
    return abs(math.sin(math.radians(a) * f1 + t * f2))


TAGLI = {}

# 0 Corti: più pieni sopra e davanti (ciuffo), corti ai lati
def sp0(a, t):
    aa = abs(a)
    sopra = smooth(.75, .3, t)
    ciuffo = smooth(75, 20, aa) * smooth(.45, .85, t)
    return .07 + .08 * sopra + .13 * ciuffo + .015 * math.sin(a * .21 + t * 9)
TAGLI[0] = [guscio(sp0, bordo=.2)]

# 1 Spettinati: guscio mosso più ciocche che escono dappertutto
def sp1(a, t):
    return .1 + .1 * smooth(.9, .3, t) + .07 * onde(a, t, 4.0, 9.0) * smooth(1, .6, t) + .08 * smooth(70, 20, abs(a)) * smooth(.4, .85, t)
p1 = [guscio(sp1, bordo=.18, na=36, nt=11)]
for i in range(26):
    a = math.radians(-175 + i * 47.3 + rnd.uniform(-10, 10)); e = math.radians(rnd.uniform(30, 85) if i % 4 else rnd.uniform(12, 30))
    if abs(math.degrees(a)) % 360 > 70 and e < math.radians(40): e += .4
    d = np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)])
    p, n = raggio(d)
    tg = np.array([rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-.2, .6)]) + np.array([.5, 0, 0]); tg -= n * (tg @ n); tg /= np.linalg.norm(tg)
    L = rnd.uniform(.4, .58); v = tg * .9 + n * .32
    p1.append(ciocca([p - n * .04 - tg * .12, p + n * .1 + v * L * .3, p + n * .12 + v * L * .7, p + n * .1 + v * L + tg * .05], [.19, .2, .13, .012], lati=6, schiaccia=.85, k=.2 + .6 * rnd.random()))
TAGLI[1] = p1

# 2 Lunghi: riga in mezzo, scendono sulle spalle
def sp2(a, t):
    return .1 + .05 * smooth(1, .5, t) + .03 * abs(math.sin(math.radians(a) * 1.0)) + .05 * smooth(50, 15, abs(a)) * smooth(.5, .9, t) * 0
ATT_L = [(0, 2.98), (30, 2.9), (48, 2.5), (60, 2.0), (70, 1.7), (180, 1.7)]
TAGLI[2] = [guscio(sp2, att=ATT_L, bordo=.1), tendina(2.8, -.7, 56, sp=.15, nz=9, na=26, curva=.12, dietro=.1, corto=.3)]

# 3 Coda: tirati indietro, la coda dietro con l'elastico
def sp3(a, t):
    return .06 + .025 * smooth(1, .4, t)
cx = -.78
coda = ciocca([[cx + .2, 0, 2.72], [cx - .12, 0, 2.8], [cx - .36, 0, 2.6], [cx - .46, 0, 2.1], [cx - .44, 0, 1.5], [cx - .38, 0, .9], [cx - .33, 0, .45]], [.15, .2, .24, .25, .21, .14, .02], lati=7, schiaccia=1.15, k=.6)
ela = ciocca([[cx + .07, 0, 2.76], [cx - .04, 0, 2.8]], [.19, .19], lati=7, k=.0, sl=8)
TAGLI[3] = [guscio(sp3, bordo=.25, k=lambda a, t: .5 + .28 * math.sin(a * .35)), coda, ela]

# 4 Chignon: tirati su, la crocchia in alto dietro
chi = palla([-.42, 0, 3.42], .46, sub=2, sc=(1.05, 1.1, .85), k=.55, bozzi=.05)
ch2 = ciocca([[-.15, 0, 3.3], [-.4, 0, 3.2]], [.34, .36], lati=8, k=.3)
TAGLI[4] = [guscio(sp3, bordo=.25, k=lambda a, t: .5 + .28 * math.sin(a * .35 + t * 3)), chi, ch2]

# 5 Ricci: tanti, a boccoli (guscio gonfio e bozzuto)
def sp5(a, t):
    ar = math.radians(a)
    b = (math.sin(ar * 9 + t * 3) * math.sin(t * 17 + ar * 2) + math.sin(ar * 5.3 - t * 11) * .6)
    return .25 + .1 * smooth(.95, .5, t) + .085 * b
def k5(a, t):
    ar = math.radians(a)
    return .5 + .32 * math.sin(ar * 9 + t * 3) * math.sin(t * 17 + ar * 2)
ATT_R = [(0, 2.95), (30, 2.9), (48, 2.65), (60, 2.3), (70, 2.1), (118, 2.0), (128, 1.4), (145, 1.0), (180, .95)]
p5 = [guscio(lambda a, t: .17 + .05 * smooth(1, .5, t), att=ATT_R, na=30, nt=9, bordo=.16, solchi=.0)]
NR = 46
for i in range(NR):                                   # i boccoli: palline sparse su tutta la chioma
    zz = 1 - (i + .5) / NR * 1.55; rr = math.sqrt(max(0, 1 - zz * zz)); ph = i * 2.39996
    d = np.array([rr * math.cos(ph), rr * math.sin(ph), zz])
    p, n = raggio(d)
    if p is None: continue
    aa = abs(math.degrees(math.atan2(d[1], d[0])))
    if p[2] < interp(ATT_R, aa) + .12: continue
    r = rnd.uniform(.3, .4)
    p5.append(palla(p + n * (.03 + rnd.uniform(0, .1)), r, sub=2, bozzi=.12, k=rnd.uniform(.15, .85)))
TAGLI[5] = p5

# 6 Rasati: un velo sottile (nel gioco prende un colore a metà tra capelli e pelle)
TAGLI[6] = []                                         # niente forma: si colora il cuoio capelluto (vedi 'cuoio' più sotto)

# 7 Cresta: rasato ai lati, la cresta alta in mezzo dalla fronte alla nuca
cr = []
PC, RC = [], []
for i in range(13):
    e = math.radians(28 + i * 11.5)                     # dal davanti (fronte) fin dietro
    d = np.array([math.cos(e), 0, math.sin(e)])
    p, n = raggio(d)
    PC.append((p, d))
P7, I7, K7 = [], [], []
nc = len(PC)
for i, (p, d) in enumerate(PC):
    s = i / (nc - 1)
    alt = (.62 + .1 * (i % 2)) * math.sin((.1 + .82 * s) * math.pi) ** .55 + .06
    w = .17 * (1 - .3 * abs(s - .45))
    for (dy, hh) in ((w, 0.0), (w * .9, alt * .45), (0, alt), (-w * .9, alt * .45), (-w, 0.0)):
        P7.append(p + d * (hh - .03) + np.array([0, dy, 0])); K7.append(.35 + .5 * (hh / max(alt, .01)))
for i in range(nc - 1):
    for j in range(4):
        p0, p1, q0, q1 = i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j, (i + 1) * 5 + j + 1
        I7 += [[p0, q1, p1], [p0, q0, q1]]
for i0, giro in ((0, 1), ((nc - 1) * 5, -1)):
    for j in range(1, 4):
        I7.append([i0, i0 + j, i0 + j + 1] if giro > 0 else [i0, i0 + j + 1, i0 + j])
cresta = dict(V=np.array(P7), F=np.array(I7), sl=np.full(len(P7), 7), k=np.array(K7))
TAGLI[7] = [cresta]

# 8 Caschetto: frangia sulla fronte e capelli pari all'altezza del mento
def sp8(a, t):
    return .11 + .05 * smooth(1, .5, t) + .05 * smooth(60, 25, abs(a)) * smooth(.55, .9, t)
ATT_C = [(0, 2.42), (38, 2.42), (52, 2.2), (60, 1.9), (70, 1.7), (180, 1.7)]
TAGLI[8] = [guscio(sp8, att=ATT_C, bordo=.12, na=36), tendina(2.8, .38, 58, sp=.17, nz=7, na=26, curva=.22, larg=.03)]

# ── barbe: la pelle della faccia stessa, spinta in fuori dove c'è il pelo ──
# m(p) > 0 dove c'è pelo (cresce verso l'interno della zona): il bordo viene liscio perché
# la barba si "immerge" piano nella pelle invece di finire a scalini.
HN = normali(HV, HF)

def pelo(m, sp, sl=8):
    M = np.array([m(p) for p in HV]); S = np.array([sp(p) for p in HV])
    usa = (M[HF] > -.6).any(1) & (M[HF] > 0).any(1)
    off = np.where(M > 0, S * np.clip(M, 0, 1) ** .7, np.maximum(-.03, M * .05))
    P = HV + HN * off[:, None]
    K = .5 + .3 * np.sin(HV[:, 1] * 23 + HV[:, 2] * 31) * np.sin(HV[:, 0] * 17)
    P, F, K = salda(P, HF[usa], (K,))
    return dict(V=P, F=F, sl=np.full(len(P), sl), k=np.clip(K, 0, 1))

def labbra_sdf(p):                                     # > 0 fuori dalle labbra
    y = abs(p[1]); u = max(0.0, 1 - (y / .45) ** 2)
    return (abs(p[2] - .875) - (.2 * u ** .55 + .01)) * 9 if y < .45 else 1.0

def m_barba(p):
    x, y, z = p; ay = abs(y)
    a = math.degrees(math.atan2(ay, x - .75))
    su = interp([(0, 1.24), (14, 1.22), (24, 1.08), (36, 1.0), (50, 1.15), (64, 1.5), (76, 1.95), (84, 2.1), (100, 2.1)], a)
    m = min((su - z) * 6, labbra_sdf(p), (92 - a) / 7, (z + .12) * 5, (x - .1) * 4 + (z - .2) * 6)
    if ay < .2 and z > 1.16: m = min(m, (1.24 - z) * 9, 1)        # sotto il naso
    if x < .85 and z < .25: m = min(m, (x - .45) * 4)               # verso la gola sfuma
    return m
def s_barba(p):
    return .08 + .08 * float(smooth(1.05, .35, p[2])) + .015 * math.sin(p[1] * 19 + p[2] * 27)
BARBE = {1: [pelo(m_barba, s_barba)]}

def m_baffi(p):
    x, y, z = p; ay = abs(y); u = max(0.0, 1 - (ay / .40) ** 2)
    giu = .88 + .155 * u ** .6 - .03 if ay < .36 else .88 - (ay - .36) * 1.6     # segue il labbro, ai lati scende
    return min((1.245 - .22 * ay - z) * 10, (z - giu) * 11, (.52 - ay) * 9, (x - 1.5) * 9)
BARBE[2] = [pelo(m_baffi, lambda p: .075)]

def m_pizzo(p):
    x, y, z = p; ay = abs(y)
    mento = min((.36 - .08 * float(smooth(.5, .1, z)) - ay) * 8, (.71 - z) * 10, (x - 1.15) * 5, labbra_sdf(p))
    lati = min((ay - .37) * 14, (.53 - ay) * 12, (1.0 - z) * 8, (z - .45) * 6, (x - 1.5) * 9)
    return max(m_baffi(p), mento, lati)
BARBE[3] = [pelo(m_pizzo, lambda p: .07 + .07 * float(smooth(.7, .3, p[2])))]

# ── alleggerisco un po', oriento, calcolo l'ombra ──
out = {}
def finisci(nome, pezzi, ratio=1.0):
    p = orienta(unisci(pezzi))
    V, F = p['V'], p['F']
    N = normali(V, F)
    tutto = bvh(np.vstack([HV, V]), np.vstack([HF, F + len(HV)]))
    ao = ombra(V, N, [tutto], n=48, dist=1.0, eps=.02)
    p['ao'] = np.clip(.25 + .85 * ao, 0, 1)
    out[nome] = p
    print(nome, len(V), 'punti', len(F), 'triangoli')

for i, pz in TAGLI.items():
    if pz: finisci('capelli%d' % i, pz)
for i, pz in BARBE.items():
    finisci('barba%d' % i, pz)
# il cuoio capelluto: quanto ogni punto della testa sta sotto i capelli (per i rasati e per l'ombra della radice)
cu = np.zeros(len(HV))
for i, p in enumerate(HV):
    d = p - C; aa = abs(math.degrees(math.atan2(d[1], d[0])))
    cu[i] = float(smooth(-.07, .09, p[2] - interp(ATT, aa))) * float(smooth(1.33, 1.1, abs(p[1])))
out['cuoio'] = dict(m=cu)
salva('capelli', **out)
