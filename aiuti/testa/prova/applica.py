#!/usr/bin/env python3
# Applica l'integrazione della testa 3D a una COPIA di index.html (per provare; l'originale non si tocca).
#   python3 applica.py ../../../index.html /tmp/gioco_con_testa.html
# Sono le stesse 4 modifiche spiegate in LEGGIMI.md; se una riga del gioco è cambiata lo dice e si ferma.
import sys, os
src, dst = sys.argv[1], sys.argv[2]
qui = os.path.dirname(os.path.abspath(__file__))
h = open(src, encoding='utf-8').read()
js = open(os.path.join(qui, '..', 'testa3d.js'), encoding='utf-8').read()

def cambia(vecchio, nuovo, cosa):
    global h
    if h.count(vecchio) != 1:
        sys.exit('NON TROVATO (o trovato più volte): ' + cosa + '\n  ' + vecchio)
    h = h.replace(vecchio, nuovo)

# 1) incollo testa3d.js subito prima del corpo Blender
cambia("// costruisce il personaggio col corpo nuovo (null = questo aspetto usa ancora quello vecchio)\nfunction g3BlBody(",
       js + "\n// costruisce il personaggio col corpo nuovo (null = questo aspetto usa ancora quello vecchio)\nfunction g3BlBody(", 'inizio di g3BlBody')
# 2) il collo del corpo rientra dentro la testa nuova
cambia("if (p.R) g3blNeck(pos, o, p.n);", "if (p.R) g3blNeckT(pos, o, p.n);", 'g3blNeck in g3blBase')
# 3) la testa nuova al posto di quella vecchia, col collo legato alle ossa
cambia("  mesh.boundingBox = new THREE.Box3(new THREE.Vector3(-5, -6, -1), new THREE.Vector3(5, 6, 23.5));\n",
       "  mesh.boundingBox = new THREE.Box3(new THREE.Vector3(-5, -6, -1), new THREE.Vector3(5, 6, 23.5));\n  g3blTestaMetti(root, L, mesh); // testa 3D fatta in Blender (aiuti/testa)\n", 'fine di g3BlBody')
# 4) il cappello del Barone sulla testa nuova
cambia("function g3BossHat(head) {\n", "function g3BossHat(head) {\n  if (head.children.some(c => c.userData.g3t)) return g3tBossMetti(head); // testa nuova\n", 'g3BossHat')
open(dst, 'w', encoding='utf-8').write(h)
print('scritto', dst, len(h) // 1024, 'KB')
