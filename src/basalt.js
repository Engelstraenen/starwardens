// Basaltsäulen: dunkle Sechskantbündel am Rand der Kampfplätze. Hiebe, geschleuderte Gegner und Mechs zerlegen sie
import * as THREE from 'three';
import { seeded } from './kit/realism.js';
import { basaltStoff } from './stoff.js';
import { NOTIZEN, FEUER } from './funde.js';
import { WAFFEN } from './arsenal.js';
const { sin, cos, abs, hypot, PI, max, min, floor, ceil } = Math;

function prisma() { // Sechskant mit gebrochener Oberkante, Höhe 1
  const g = new THREE.LatheGeometry([[.001, 0], [1, 0], [1, .955], [.9, 1], [.001, 1]].map(p => new THREE.Vector2(...p)), 6).toNonIndexed(); g.computeVertexNormals(); return g;
}
export function baueBasalt(scene, W, ORT, mitte, hoehe, breite) {
  const R = seeded(4711), rr = (a, b) => a + R() * (b - a), geo = prisma(), stoff = basaltStoff(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Color();
  const teile = [], gruppen = [];
  const frei = [...NOTIZEN, ...FEUER, ...WAFFEN.filter(w => w.z != null)].map(o => [o.x ?? mitte(o.z) + (o.dx || 0), o.z, 3.5]); frei.push([mitte(-236) + 7, -236, 5]);
  /** Bündel: außen niedrig, innen hoch, leicht geneigt. riesig = nur Kulisse */
  const buendel = (x, z, r, h, fest) => {
    const G = { x, z, r: r + .25, kraft: 3, zu: true, teile: [], b: fest ? null : [x, z, r + .25] }, d = fest ? r * .24 : .27, kipp = rr(-.05, .05), kz = rr(-.05, .05), n = ceil(r / d / 1.5);
    for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) { const u = (a + (c & 1) * .5) * d * 1.74, v = c * d * 1.5, e = hypot(u, v); if (e > r) continue; const k = 1 - e / r, hh = h * (.22 + .78 * k ** .8) * rr(.72, 1.08) * (R() < .16 ? 1.25 : 1), y = hoehe(x + u, z + v) - (fest ? 6 : .5), N = fest ? 1 : max(1, min(4, ceil(hh / 1.5))); let y0 = 0; const ton = R();
      for (let i = 0; i < N; i++) { const l = (hh + (fest ? 6 : .5)) / N * (i < N - 1 ? rr(.85, 1.1) : 1), o = { p0: new THREE.Vector3(x + u + y0 * kipp, y + y0, z + v + y0 * kz), w0: new THREE.Vector3(kz, fest ? 0 : rr(-.03, .03), -kipp), s: new THREE.Vector3(d * .985, l, d * .985), ton, p: new THREE.Vector3(), w: new THREE.Vector3(), v: new THREE.Vector3(), dw: new THREE.Vector3(), l: 0, h: y0, unten: i === 0 }; y0 += l; G.teile.push(o); teile.push(o); } }
    gruppen.push(G); if (!fest) W.blocker.push(G.b); return G;
  };
  const passt = (x, z, r) => { for (const [a, b, q] of [...W.blocker, ...frei]) if (hypot(x - a, z - b) < q + r + 1.4) return false; const y = hoehe(x, z); for (let i = 0; i < 6; i++) if (abs(hoehe(x + cos(i) * r, z + sin(i) * r) - y) > .7) return false; return true; };
  const setze = (n, wo) => { for (let i = 0, k = 0; i < 400 && k < n; i++) { const r = rr(.9, 1.7), [x, z] = wo(); if (!passt(x, z, r)) continue; buendel(x, z, r, r * rr(1.7, 2.5)); k++; } };
  const rand = (z, a, b) => { const s = R() < .5 ? -1 : 1; return [mitte(z) + s * rr(a, min(b, breite(z) - 4)), z]; };
  setze(5, () => rand(rr(-22, -98), 9, 20)); setze(8, () => rand(rr(-184, -254), 10, 24)); setze(9, () => { const a = rr(0, 2 * PI), r = rr(33, 46); return [cos(a) * r, ORT.arena[1] + sin(a) * r]; });
  // Kulisse: große Türme auf den Absätzen und hinter der Arena
  for (const [x, z, r, h] of [[-47, -28, 7, 26], [50, -92, 8, 34], [-50, -188, 8, 30], [54, -222, 7, 26], [-66, -318, 11, 44], [58, -430, 13, 52], [-34, -446, 12, 46], [78, -352, 10, 40]]) buendel(x, z, r, h, true);

  const netz = new THREE.InstancedMesh(geo, stoff, teile.length); netz.castShadow = netz.receiveShadow = true; netz.frustumCulled = false; netz.userData.noEnhance = true;
  const setzeTeil = (o, k = 1) => netz.setMatrixAt(o.i, M.compose(o.p, Q.setFromEuler(E.set(o.w.x, o.w.y, o.w.z)), S.copy(o.s).multiplyScalar(k)));
  teile.forEach((o, i) => { o.i = i; o.p.copy(o.p0); o.w.copy(o.w0); setzeTeil(o); netz.setColorAt(i, C.setRGB(o.ton, 1, 1)); }); scene.add(netz);
  const aktiv = new Set(), B = { gruppen, netz };
  /** Zerlegt ein Bündel. dir = Schlagrichtung */
  function brich(G, dir) {
    if (!G.zu) return; G.zu = false; const i = W.blocker.indexOf(G.b); if (i >= 0) W.blocker.splice(i, 1);
    for (const o of G.teile) { if (o.unten && o.s.y > .7) { o.s.y0 ??= o.s.y; o.s.y = .55 + Math.random() * .28; setzeTeil(o); continue; }
      const w = Math.random() * 6.28, a = 1.2 + Math.random() * 2.4; o.v.set(cos(w) * a, 1.5 + Math.random() * 3 + o.h * .7, sin(w) * a); if (dir) o.v.addScaledVector(dir, 3 + Math.random() * 5 + o.h * .8); o.dw.set((Math.random() - .5) * 9, (Math.random() - .5) * 5, (Math.random() - .5) * 9); o.l = 4 + Math.random() * 3; aktiv.add(o); }
    netz.instanceMatrix.needsUpdate = true; B.beiBruch?.(P.set(G.x, hoehe(G.x, G.z), G.z).clone(), dir);
  }
  B.brich = brich;
  const v = new THREE.Vector3();
  B.schlag = (pos, r, blick, winkel, schwer) => { for (const G of gruppen) { if (!G.b || !G.zu) continue; const dx = G.x - pos.x, dz = G.z - pos.z, e = hypot(dx, dz); if (e - G.r > r) continue; if (blick != null && e > G.r + .6) { let a = abs(Math.atan2(dx, dz) - blick) % (2 * PI); if (a > PI) a = 2 * PI - a; if (a > winkel) continue; } if (schwer || --G.kraft <= 0) brich(G, v.set(dx, 0, dz).normalize().clone()); else B.beiStoss?.(P.set(G.x - dx / (e || 1) * G.r, pos.y + 1.1, G.z - dz / (e || 1) * G.r).clone()); } };
  /** Ein Körper fliegt hinein */
  B.rammt = (p, vel) => { for (const G of gruppen) if (G.b && G.zu && hypot(G.x - p.x, G.z - p.z) < G.r + .55) { brich(G, v.copy(vel).setY(0).normalize().clone()); return true; } return false; };
  B.neu = () => { for (const G of gruppen) { if (!G.b || (G.zu && G.kraft === 3)) continue; if (!G.zu) W.blocker.push(G.b); G.zu = true; G.kraft = 3; for (const o of G.teile) { if (o.s.y0) { o.s.y = o.s.y0; o.s.y0 = undefined; } o.l = 0; aktiv.delete(o); o.p.copy(o.p0); o.w.copy(o.w0); setzeTeil(o); } } netz.instanceMatrix.needsUpdate = true; };
  B.update = dt => { if (!aktiv.size || dt <= 0) return; for (const o of aktiv) { o.l -= dt; if (o.l <= 0) { aktiv.delete(o); setzeTeil(o, 0); continue; } o.v.y -= 17 * dt; o.p.addScaledVector(o.v, dt); o.w.addScaledVector(o.dw, dt); const b = hoehe(o.p.x, o.p.z) + o.s.x * .55; if (o.p.y < b) { o.p.y = b; if (o.v.y < -2) o.v.y *= -.28; else o.v.y = 0; const k = Math.exp(-dt * 9); o.v.x *= k; o.v.z *= k; o.dw.multiplyScalar(k); o.w.x += (PI / 2 + PI * Math.round((o.w.x - PI / 2) / PI) - o.w.x) * (1 - k); } setzeTeil(o, min(1, o.l * 1.6)); } netz.instanceMatrix.needsUpdate = true; };
  return B;
}
