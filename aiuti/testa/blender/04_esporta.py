# 4) Esporta tutto in formato compatto (come G3BL del gioco: punti a 16 bit + zone + ombra + triangoli, in base64)
#    e scrive ../testa3d.js = dati + codice (src/testa3d.codice.js).   (python3 04_esporta.py)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comune import *

T, D, CP = leggi('testa'), leggi('dettagli'), leggi('capelli')
HV, HF = T['testa']['V'], T['testa']['F'].astype(int)

def unisci(pezzi):
    o = 0; V_, F_, S_, A_, K_ = [], [], [], [], []
    for p in pezzi:
        V_.append(p['V']); F_.append(p['F'].astype(int) + o); S_.append(p['sl']); A_.append(p['ao']); K_.append(p['k']); o += len(p['V'])
    return dict(V=np.vstack(V_), F=np.vstack(F_), sl=np.concatenate(S_), ao=np.concatenate(A_), k=np.concatenate(K_))

pezzi = {}
t = unisci([T['testa'], T['occhi'], D['sopracciglia']])
t['m'] = np.concatenate([CP['cuoio']['m'], np.zeros(len(t['V']) - len(HV))])
t['si'] = T['testa']['si'].astype(int); t['sw'] = T['testa']['sw']
pezzi['testa'] = t
pezzi['ciglia'] = D['ciglia']; pezzi['ciglia_l'] = D['ciglia_lunghe']
for k, p in CP.items():
    if k == 'cuoio': continue
    if k.startswith('barba'): p['sl'] = np.full(len(p['V']), 7)
    pezzi[k] = p

tutti = np.vstack([p['V'] for p in pezzi.values()])
q0 = np.floor(tutti.min(0) * 100 - 1) / 100; qs = np.ceil((tutti.max(0) - q0) * 100 + 1) / 100
b8 = lambda a: np.clip(np.round(np.asarray(a, float) * 255), 0, 255).astype(np.uint8).tobytes()
P = {}
tot = 0
for k, p in pezzi.items():
    n, tr = len(p['V']), len(p['F'])
    assert n < 65536
    buf = np.clip(np.round((p['V'] - q0) / qs * 65535), 0, 65535).astype('<u2').tobytes()
    buf += np.asarray(p['sl'], np.uint8).tobytes() + b8(p['ao']) + b8(p['k'])
    e = dict(n=n, t=tr)
    if 'm' in p: buf += b8(p['m']); e['m'] = 1
    if 'si' in p:
        ns = len(p['si']); e['ns'] = ns
        buf += np.asarray(p['si'], np.uint8).tobytes() + b8(p['sw'])
    buf += np.asarray(p['F'], '<u2').tobytes()
    e['b'] = base64.b64encode(buf).decode()
    P[k] = e; tot += len(e['b'])
    print('%-10s %5d punti %5d triangoli %6.1f KB' % (k, n, tr, len(e['b']) / 1024))

# il profilo della testa visto dal centro (per cappelli, cuffie, passamontagna e per schiacciare i capelli sotto i cappelli)
C = np.array([.72, 0, 2.05]); alb = bvh(HV, HF)
ELS = list(range(-75, 91, 7)) ; NA = 32
if ELS[-1] != 90: ELS.append(90)
prof = []
for e in ELS:
    riga = []
    for ia in range(NA):
        a = ia / NA * 2 * math.pi; er = math.radians(e)
        d = Vector((math.cos(a) * math.cos(er), math.sin(a) * math.cos(er), math.sin(er)))
        h = alb.ray_cast(Vector(C), d, 9)
        riga.append(round(h[3], 2) if h[0] is not None else 0)
    for i in range(NA):                                 # buchi (sotto, nel collo): copio dal vicino
        if not riga[i]: riga[i] = max(riga) or 1.0
    prof.append(riga)
orec = HV[(np.abs(HV[:, 1]) > 1.12) & (HV[:, 2] > 1)]
naso = HV[(np.abs(HV[:, 1]) < .1) & (np.abs(HV[:, 2] - 1.9) < .1)]
info = dict(c=C.tolist(), el=ELS, na=NA, prof=prof, occhi=T['info']['occhi'],
            orecchio=[round(float(orec[:, 0].mean()), 3), round(float(np.abs(orec[:, 1]).max()), 3), round(float(orec[:, 2].mean()), 3), round(float(orec[:, 2].min()), 3), round(float(orec[:, 2].max()), 3)],
            cima=round(float(HV[:, 2].max()), 3), ponte=round(float(naso[:, 0].max()), 3), piv=PIV.tolist())
G3T = dict(q=q0.tolist(), s=qs.tolist(), i=info, p=P)
dati = 'const G3T = ' + json.dumps(G3T, separators=(',', ':')) + ';\n'
cod = open(os.path.join(QUI, '..', 'src', 'testa3d.codice.js')).read()
testa = open(os.path.join(QUI, '..', 'src', 'testa3d.testata.js')).read()
open(os.path.join(QUI, '..', 'testa3d.js'), 'w').write(testa + dati + cod)
print('dati %.1f KB, testa3d.js %.1f KB' % (len(dati) / 1024, (len(testa) + len(dati) + len(cod)) / 1024))
print('orecchio', info['orecchio'], 'cima', info['cima'])
