# Pezzi in comune per gli script della testa 3D di "Ultimo Rifugio".
# Serve:  pip install bpy numpy scipy     (Blender come modulo Python)
# e la mesh base di MakeHuman (CC0) + i pesi, scaricati da scarica.sh nella cartella "dati/".
#
# Coordinate: quelle del gioco (avanti = +x, sinistra = +y, su = +z), ma con lo zero
# nel perno dell'osso "head" del corpo Blender del gioco (PIV). Unità = unità del gioco.
import json, os, math, base64
import numpy as np
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

QUI = os.path.dirname(os.path.abspath(__file__))
DATI = os.environ.get('TESTA_DATI', os.path.join(QUI, 'dati'))      # base.obj, default_weights.mhw
OUT = os.environ.get('TESTA_OUT', os.path.join(QUI, 'out'))          # file intermedi (.json)
os.makedirs(OUT, exist_ok=True)

# dove sta il perno della testa nel corpo del gioco: g3BlBody mette u.head in (J.neck.x + .1, 0, J.neck.z + .12)
PIV = np.array([0.248, 0.0, 19.208])
# da MakeHuman (decimetri, y in su, guarda verso +z) al corpo del gioco: trovato allineando il collo (ICP) con G3BL.p.body
FIT_S = 1.4651
FIT_T = np.array([0.0625, 0.0, 10.4052])


def carica_mh():
    """mesh base MakeHuman -> punti (coordinate testa del gioco), facce per gruppo, pesi delle ossa"""
    V, F, grp = [], {}, None
    for l in open(os.path.join(DATI, 'base.obj')):
        if l.startswith('v '):
            V.append(tuple(map(float, l.split()[1:4])))
        elif l.startswith('g '):
            grp = l.split()[1]
        elif l.startswith('f '):
            F.setdefault(grp, []).append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
    V = np.array(V)
    G = np.stack([V[:, 2], V[:, 0], V[:, 1]], 1) * FIT_S + FIT_T - PIV
    W = json.load(open(os.path.join(DATI, 'default_weights.mhw')))['weights']
    return G, F, W


def pulisci():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def a_bpy(nome, V, F):
    me = bpy.data.meshes.new(nome)
    me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F])
    me.update()
    ob = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def da_bpy(ob, tri=True):
    """-> punti (n,3), triangoli (t,3) dopo i modificatori"""
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    bm = bmesh.new(); bm.from_mesh(me)
    if tri:
        bmesh.ops.triangulate(bm, faces=bm.faces)
    V = np.array([v.co[:] for v in bm.verts])
    F = np.array([[v.index for v in f.verts] for f in bm.faces], dtype=np.int64).reshape(-1, 3 if tri else 4)
    bm.free()
    return V, F


def attiva(ob):
    for o in bpy.context.scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def modif(ob, tipo, **kw):
    m = ob.modifiers.new(tipo, tipo)
    for k, v in kw.items():
        setattr(m, k, v)
    attiva(ob)
    bpy.ops.object.modifier_apply(modifier=m.name)


def normali(V, F):
    n = np.zeros_like(V)
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for k in range(3):
        np.add.at(n, F[:, k], fn)
    l = np.linalg.norm(n, axis=1); l[l == 0] = 1
    return n / l[:, None]


def bvh(V, F):
    return BVHTree.FromPolygons([Vector(v) for v in V], [tuple(int(i) for i in f) for f in F])


_RNG = np.random.default_rng(7)


def _emisfero(n):
    u, v = _RNG.random(n), _RNG.random(n)
    r, t = np.sqrt(u), 2 * np.pi * v
    return np.stack([r * np.cos(t), r * np.sin(t), np.sqrt(1 - u)], 1)   # pesato col coseno


def ombra(V, N, alberi, n=64, dist=1.6, eps=.012):
    """ombra nelle pieghe (ambient occlusion) per ogni punto: 1 = aperto, 0 = chiuso"""
    D = _emisfero(n)
    ao = np.zeros(len(V))
    for i in range(len(V)):
        nz = N[i]; a = np.array([1, 0, 0]) if abs(nz[0]) < .9 else np.array([0, 1, 0])
        tx = np.cross(nz, a); tx /= np.linalg.norm(tx); ty = np.cross(nz, tx)
        o = Vector(V[i] + nz * eps); hit = 0.0
        for d in D:
            w = Vector(tx * d[0] + ty * d[1] + nz * d[2])
            for b in alberi:
                h = b.ray_cast(o, w, dist)
                if h[0] is not None:
                    hit += 1 - .5 * (h[3] / dist) ** 2   # le cose lontane fanno meno ombra
                    break
        ao[i] = 1 - hit / n
    return ao


def visibile(V, N, albero, n=48, eps=.004):
    """quanti raggi escono all'aperto (0 = punto chiuso dentro, non si vede mai)"""
    D = _emisfero(n)
    vis = np.zeros(len(V))
    for i in range(len(V)):
        nz = N[i]; a = np.array([1, 0, 0]) if abs(nz[0]) < .9 else np.array([0, 1, 0])
        tx = np.cross(nz, a); tx /= np.linalg.norm(tx); ty = np.cross(nz, tx)
        o = Vector(V[i] + nz * eps); c = 0
        for d in D:
            if albero.ray_cast(o, Vector(tx * d[0] + ty * d[1] + nz * d[2]), 60)[0] is None:
                c += 1
        vis[i] = c / n
    return vis


def salda(V, F, extra=(), tol=1e-5):
    """toglie i punti non usati (e rinumera)"""
    usati = np.unique(F)
    mp = -np.ones(len(V), dtype=np.int64); mp[usati] = np.arange(len(usati))
    return (V[usati], mp[F]) + tuple(e[usati] for e in extra)


def salva(nome, **pezzi):
    """file intermedio: ogni pezzo = dict(V, F, sl, ao, k)"""
    out = {}
    for k, p in pezzi.items():
        out[k] = {a: (np.asarray(b).round(5).tolist() if isinstance(b, np.ndarray) else b) for a, b in p.items()}
    json.dump(out, open(os.path.join(OUT, nome + '.json'), 'w'))


def leggi(nome):
    d = json.load(open(os.path.join(OUT, nome + '.json')))
    return {k: {a: (np.array(b) if isinstance(b, list) and k != 'info' else b) for a, b in p.items()} for k, p in d.items()}


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)
