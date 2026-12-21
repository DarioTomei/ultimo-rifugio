# Applica l'integrazione delle armi nuove su una COPIA di index.html (in /tmp/prova-armi), per provarla.
# Uso: mkdir -p /tmp/prova-armi && python3 aiuti/armi/prova_integrazione.py
import sys
src='/home/user/ultimo-rifugio/index.html'; dst='/tmp/prova-armi/index.html'
s=open(src,encoding='utf-8').read(); js=open('/home/user/ultimo-rifugio/aiuti/armi/armi3d.js',encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a[:60], s.count(a))
    s=s.replace(a,b)
rep("function g3ArmModel(k) {\n  try {\n", js+"\nfunction g3ArmModel(k) {\n  try {\n    const nu = typeof g3Arma3D === 'function' ? g3Arma3D(k, a3Mods(k)) : null; if (nu) return nu; // le armi nuove\n")
rep("if (m) { m = g3MergeByMat(m); G3.models.set(key, m); return m.clone(); }", "if (m) { if (!(m.userData && m.userData.a3d)) m = g3MergeByMat(m); G3.models.set(key, m); return m.clone(); }")
rep("  if (VM3.sp) VM3.sp.rotation.x = FPV.spin;\n", "  if (VM3.sp) VM3.sp.rotation.x = FPV.spin;\n  if (VM3.model && typeof g3Arma3DAnima === 'function') g3Arma3DAnima(VM3.model, { kick: A.kick, pump: A.pump, rl: A.rl });\n")
rep("swing: gt ? 0 : o.swing || 0, sit: o.sit, seed: 1, g: gg });", "swing: gt ? 0 : o.swing || 0, sit: o.sit, seed: 1, g: gg, sup: gt && r.hm && r.hm.userData.mano2 || null });")
rep("    if (r.sp) { r.spV = Math.max(o.flash ? 28 : 0, (r.spV || 0) - G3.dt * 20); r.sp.rotation.x += r.spV * G3.dt; } // le canne della minigun girano\n", "    if (r.sp) { r.spV = Math.max(o.flash ? 28 : 0, (r.spV || 0) - G3.dt * 20); r.sp.rotation.x += r.spV * G3.dt; } // le canne della minigun girano\n    if (gun && typeof g3Arma3DAnima === 'function') g3Arma3DAnima(r.hm, { kick: o.flashT != null ? clamp(1 - (time - o.flashT) / .12, 0, 1) : 0 });\n")
rep("if (hot?.ready) hot.ready(boot); else boot(hot?.data);\n}", "window.__ev = s => eval(s); // SOLO PER LE PROVE\nif (hot?.ready) hot.ready(boot); else boot(hot?.data);\n}")
open(dst,'w',encoding='utf-8').write(s); print('ok', len(s))
