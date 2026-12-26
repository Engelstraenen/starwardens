// Zusatzgelenke aus Blender: Finger, Zehen, Kiefer, Augen, Lider, Ohren, Schulterplatten, Tuch, Mähne, Lamellen.
// Schwingende Teile sind Pendel mit eigener Trägheit in der Welt, die um ihre Ruhelage federn und an Beinen und Brust anstoßen.
import * as THREE from 'three';
const m1 = new THREE.Vector3(), m2 = new THREE.Vector3(), V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), q1 = Q(), q2 = Q(), q3 = Q(), a = V(), b = V(), c = V(), d = V(), X = new THREE.Vector3(1, 0, 0), EINS = Q(), m = new THREE.Matrix4(), dreh = (o, q) => q.setFromRotationMatrix(m.extractRotation(o.matrixWorld)), klemm = THREE.MathUtils.clamp;
/** K: Figurendaten, G: Hauptgelenke, pos: ihre Ruhelage. Rückgabe: { liste, update } */
export function baueGelenke(K, G, pos, root) {
  const liste = [], N = {}; for (const z of K.zusatz) {
    const o = new THREE.Bone(), p = new THREE.Vector3(...z.o), e = N[z.e]; o.name = z.n; o.position.copy(p).sub(e ? e.ort : pos[z.e]); (e ? e.o : G[z.e]).add(o);
    const s = new THREE.Vector3(...z.s).sub(p), L = s.length(); liste.push(N[z.n] = { ...z, o, ort: p, eltern: e, haupt: e ? null : G[z.e], dir: s.normalize(), L, tip: V(), v: V(), alt: V(), wp: V(), wq: Q(), x: Q(), ach: z.achse && new THREE.Vector3(...z.achse).normalize(), seite: z.n.endsWith('R') ? 'R' : 'L', links: 0, kx: V(), kv: V(), mitG: z.mit ? G[z.mit] : null, start: false });
  }
  // Anstoß: Kapseln an Schenkeln, Schienbeinen und Brust. Halbmesser höchstens so groß wie der Abstand in Ruhe
  const kap = (n, r, von, bis) => ({ n: G[n], r, a: new THREE.Vector3(...K.gelenke[von]).sub(pos[n]), b: new THREE.Vector3(...K.gelenke[bis]).sub(pos[n]), A: V(), B: V(), A0: new THREE.Vector3(...K.gelenke[von]), B0: new THREE.Vector3(...K.gelenke[bis]) });
  const h = K.hoehe / 2.05, KAP = { bein: [kap('thighL', .145 * h, 'beinL', 'knieL'), kap('thighR', .145 * h, 'beinR', 'knieR'), kap('shinL', .115 * h, 'knieL', 'fussL'), kap('shinR', .115 * h, 'knieR', 'fussR')], brust: [kap('spine003', .20 * h, 'spine003', 'neck')] };
  const nah = (p, A, B, aus) => { d.copy(B).sub(A); const t = klemm(aus.copy(p).sub(A).dot(d) / d.lengthSq(), 0, 1); return aus.copy(A).addScaledVector(d, t); };
  for (const z of liste) if (z.stoss) z.kap = KAP[z.stoss].map(k => [k, Math.min(k.r, nah(c.copy(z.ort).addScaledVector(z.dir, z.L), k.A0, k.B0, b).distanceTo(c) * .98)]);
  const S = { liste, griff: { L: .4, R: 0 }, maul: 0, schau: 0, puls: 0 }; const g = { L: .4, R: 0 }; let maul = 0, blinz = 0, wann = 2, ax = 0, ay = 0, zx = 0, zy = 0, blickT = 0, t = Math.random() * 9;
  S.update = (dt, ruhig) => {
    if (dt < 1e-5) return; dt = Math.min(dt, .05); t += dt; const n = dt > .02 ? 3 : 2, H = dt / n, sk = root.scale.y; dreh(root, q3);
    for (const k of [...KAP.bein, ...KAP.brust]) { k.A.copy(k.a).applyMatrix4(k.n.matrixWorld); k.B.copy(k.b).applyMatrix4(k.n.matrixWorld); }
    for (const s of ['L', 'R']) g[s] += (S.griff[s] - g[s]) * (1 - Math.exp(-dt * 12)); maul += (S.maul - maul) * (1 - Math.exp(-dt * (S.maul > maul ? 22 : 9)));
    if ((wann -= dt) < 0) { blinz = 1; wann = .12 + Math.random() ** 2 * 5; } blinz = Math.max(0, blinz - dt * 6.5); if ((blickT -= dt) < 0) { blickT = .4 + Math.random() * 1.8; zx = (Math.random() - .5) * .34; zy = (Math.random() - .5) * .14; } ax += (zx - ax) * (1 - Math.exp(-dt * 30)); ay += (zy - ay) * (1 - Math.exp(-dt * 30));
    for (const z of liste) {
      if (z.eltern) z.wq.copy(z.eltern.wq); else dreh(z.haupt, z.wq); const o = z.o;
      if (z.a === 'feder') {
        z.wp.copy(o.position).multiplyScalar(sk).applyQuaternion(z.wq).add(z.eltern ? z.eltern.wp : a.setFromMatrixPosition(z.haupt.matrixWorld)); const L = z.L * sk;
        // Ruhelage: zwischen Elternteil und aufrechter Figur (h), Tuch hängt also, auch wenn die Hüfte kippt
        if (z.mitG) dreh(z.mitG, q1); else q1.copy(q3); q2.copy(z.wq).slerp(q1, z.h); c.copy(z.dir).applyQuaternion(q2); if (z.mitG) c.lerp(b.copy(z.dir).applyQuaternion(q3), .25).normalize();
        if (!z.start || z.alt.distanceToSquared(z.wp) > 2.2) { z.start = true; z.tip.copy(z.wp).addScaledVector(c, L); z.v.set(0, 0, 0); z.alt.copy(z.wp); }
        a.copy(z.wp).sub(z.alt); const w2 = z.w * z.w, dm = 2 * z.d * z.w;
        for (let i = 1; i <= n; i++) {
          b.copy(z.alt).addScaledVector(a, i / n); d.copy(b).addScaledVector(c, L).sub(z.tip).multiplyScalar(w2).addScaledVector(z.v, -dm).addScaledVector(a, dm * .55 / dt); d.y += Math.sin(t * 2.1 + z.ort.x * 9 + z.ort.y * 5) * .25 * L; d.x += Math.sin(t * 1.3 + z.ort.z * 8 + z.ort.y * 6) * .9 * L; d.z += Math.sin(t * 1.7 + z.ort.x * 7) * .9 * L;
          z.v.addScaledVector(d, H); const l = z.v.length(); if (l > 14) z.v.multiplyScalar(14 / l); m2.copy(z.tip); z.tip.addScaledVector(z.v, H);
          if (z.kap) for (const [k, r] of z.kap) { nah(z.tip, k.A, k.B, m1); m1.sub(z.tip).negate(); const e = m1.length(), R = r * sk; if (e < R && e > 1e-5) z.tip.addScaledVector(m1, (R - e) / e); }
          m1.copy(z.tip).sub(b); const e = m1.length() || 1; z.tip.copy(b).addScaledVector(m1, L / e); z.v.lerp(m1.copy(z.tip).sub(m2).divideScalar(H), .6);
        }
        z.alt.copy(z.wp); a.copy(z.tip).sub(z.wp).normalize(); b.copy(z.dir).applyQuaternion(z.wq); q1.setFromUnitVectors(b, a); const wi = 2 * Math.acos(Math.min(1, Math.abs(q1.w))); if (wi > z.max) { q1.slerp(EINS, 1 - z.max / wi); a.copy(b).applyQuaternion(q1); z.tip.copy(z.wp).addScaledVector(a, L); }
        q2.copy(z.wq).invert(); z.x.copy(q2).multiply(q1).multiply(z.wq); o.quaternion.copy(z.x); z.wq.premultiply(q1); continue;
      }
      z.wp.copy(o.position).multiplyScalar(sk).applyQuaternion(z.wq).add(z.eltern ? z.eltern.wp : a.setFromMatrixPosition(z.haupt.matrixWorld));
      if (z.a === 'folgt') {   // Schulterplatten: anteilig mit dem Oberarm, jede mit eigenem Nachschwingen
        q1.copy(z.mitG.quaternion); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); q2.copy(EINS).slerp(q1, z.k); const l = Math.hypot(q2.x, q2.y, q2.z), w = l > 1e-6 ? 2 * Math.atan2(l, q2.w) / l : 0; a.set(q2.x, q2.y, q2.z).multiplyScalar(w); a.z += Math.sin(t * 1.9) * .018 * (z.seite === 'L' ? 1 : -1);
        if (!z.start) { z.start = true; z.kx.copy(a); } for (let i = 0; i < n; i++) { b.copy(a).sub(z.kx).multiplyScalar(z.w * z.w * 2.6).addScaledVector(z.kv, -z.w * 1.75); z.kv.addScaledVector(b, H); z.kx.addScaledVector(z.kv, H); } const e = z.kx.length(); o.quaternion.setFromAxisAngle(e > 1e-5 ? b.copy(z.kx).divideScalar(e) : X, e);
      } else if (z.a === 'finger') { const u = klemm(g[z.seite] * (1 + Math.sin(t * .9 + z.nr * 1.1) * .10) - (z.nr < 4 ? z.nr * .045 * (1 - g[z.seite]) * g[z.seite] * 4 : 0), 0, 1); o.quaternion.setFromAxisAngle(z.ach, u * z.w);
      } else if (z.a === 'kiefer') o.quaternion.setFromAxisAngle(X, maul * .34 + Math.max(0, Math.sin(t * 1.9)) * .012);
      else if (z.a === 'auge') o.quaternion.setFromAxisAngle(X, ay).multiply(q1.setFromAxisAngle(a.set(0, 1, 0), ax));
      else if (z.a === 'lid') o.quaternion.setFromAxisAngle(X, Math.sin(Math.min(1, blinz) * Math.PI) * .92 + ay * .5 + S.schau * .12);
      else if (z.a === 'zeh') { b.set(0, 0, 1).applyQuaternion(z.wq); const w = klemm(-b.y * 1.05 - .05, 0, .85) * (ruhig ? 1 : .5); z.links += (w - z.links) * (1 - Math.exp(-dt * 26)); o.quaternion.setFromAxisAngle(X, -z.links); }
      z.wq.multiply(o.quaternion);
    }
  };
  return S;
}
