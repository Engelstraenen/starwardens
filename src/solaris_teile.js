// Eidbrecher (Tafel „Drei Formen“), Klingenflügel (Tafel „Wings deployed“) und Schweif.
import * as THREE from 'three';
import { punktlicht } from './licht.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patina, stoff } from './stoff.js';
import { noiseTex } from './kit/realism.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), mix = THREE.MathUtils.lerp;
const FARBE = [null, 0xe0a050, 0x7fa8ff, 0xcbb8ff];
// Klinge: Rautenquerschnitt entlang x, Umriss als [x, halbe Breite]
function klinge(um, dick, zacken = 0) {
  const p = [], ix = [], uv = []; um.forEach(([x, b], i) => { const z = zacken && i % 2 ? zacken : 0; p.push(x, b + z, 0, x, b * .5, dick, x, -b * .5, dick, x, -b - z, 0, x, -b * .5, -dick, x, b * .5, -dick); for (let k = 0; k < 6; k++) uv.push(x, k / 6); });
  for (let i = 0; i < um.length - 1; i++) for (let k = 0; k < 6; k++) { const a = i * 6 + k, b = i * 6 + (k + 1) % 6; ix.push(a, a + 6, b, b, a + 6, b + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
}
const an = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s))); };
function platte(l, b, d) { const s = new THREE.Shape(); s.moveTo(-l * .5, -b * .3); s.lineTo(-l * .32, b * .5); s.lineTo(l * .5, b * .12); s.lineTo(l * .2, -b * .42); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * .5, bevelThickness: d * .4, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return g; }
function kern(farbe) {   // Runenkern: heller Kern, pulsierende Adern in Stufenfarbe
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(farbe) }, t: { value: 0 }, tN: { value: noiseTex() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float t;uniform sampler2D tN;void main(){float n=texture2D(tN,vec2(u.x*.7-t*.35,u.y*.35+t*.05)).r,y=abs(u.y-.5+(n-.5)*.16)*2.;float k=exp(-y*y*60.),h=exp(-y*y*9.)*.34,r=step(.62,fract(u.x*9.))*smoothstep(.34,.2,abs(y-.2))*.35;float e=smoothstep(0.,.04,u.x)*smoothstep(1.,.93,u.x);gl_FragColor=vec4((vec3(1.)*k*2.6+c*(h*3.+r*1.6))*e*(.8+n*.5),1.);}' });
}
export function baueSchwert() {
  const gruppe = new THREE.Group(), spitze = new THREE.Object3D(), fuss = new THREE.Object3D(); gruppe.position.set(0, .085, 0);
  const alt = patina({ farbe: 0x8f8d88, rost: 0x4a3426, menge: .3, rau: .34, metall: .95, mass: 9, lokal: true }), dunkel = patina({ farbe: 0x4e4842, rost: 0x33241a, menge: .3, rau: .4, metall: .9, mass: 8, lokal: true }), bronze = patina({ farbe: 0x7d6547, rost: 0x3a2a1c, menge: .28, rau: .38, metall: .95, mass: 9, lokal: true }), leder = stoff(0x3a2119);
  const M = (g, m, z = gruppe) => { const o = new THREE.Mesh(g, m); o.castShadow = true; z.add(o); return o; };
  // Griff mit Wicklung und Ringknauf: in allen Formen gleich
  const griff = [an(new THREE.CylinderGeometry(.021, .019, .3, 14), -.09, 0, 0, 0, 0, Math.PI / 2)]; for (let i = 0; i < 11; i++) for (const s of [1, -1]) griff.push(an(new THREE.TorusGeometry(.0225, .0035, 5, 16), .045 - i * .027, 0, 0, 0, Math.PI / 2 + s * .42, 0)); M(mergeGeometries(griff), leder);
  const ring = [an(new THREE.TorusGeometry(.05, .013, 6, 26), -.305, 0, 0), an(new THREE.CylinderGeometry(.026, .024, .03, 12), -.245, 0, 0, 0, 0, Math.PI / 2), an(new THREE.BoxGeometry(.03, .024, .024), -.352, 0, 0)]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; ring.push(an(new THREE.BoxGeometry(.016, .032, .03), -.305 + Math.cos(a) * .05, Math.sin(a) * .05, 0, 0, 0, a + Math.PI / 2)); } M(mergeGeometries(ring), bronze);
  const splitter = M(an(new THREE.OctahedronGeometry(.011), -.305, 0, 0, 0, 0, 0, [3, .55, .55]), new THREE.MeshStandardMaterial({ color: 0x2a1a10, emissive: 0xffa04a, emissiveIntensity: 2.2 }));
  // Form I: schlafend, schmale Stahlklinge mit alter Schweißnaht
  const f1 = new THREE.Group(); { const um = []; for (let i = 0; i <= 26; i++) { const u = i / 26; um.push([.1 + u * .98, u > .93 ? .036 * (1 - (u - .93) / .07) + .001 : mix(.05, .036, u) - (Math.sin(i * 12.9) * .5 + .5) * .0022]); } M(klinge(um, .009), alt, f1); const p = [an(new THREE.BoxGeometry(.05, .22, .038), .085, 0, 0)]; for (const s of [1, -1]) { p.push(an(new THREE.BoxGeometry(.085, .05, .034), .1, s * .125, 0, 0, 0, s * -.3), an(new THREE.ConeGeometry(.022, .07, 5), .15, s * .148, 0, 0, 0, -Math.PI / 2), an(new THREE.ConeGeometry(.02, .05, 5), .055, s * .145, 0, 0, 0, Math.PI / 2)); } M(mergeGeometries(p), dunkel, f1); const n = []; for (let i = 0; i < 7; i++) n.push(an(new THREE.SphereGeometry(.0065, 7, 6), .062 + i * .009, .04 + Math.sin(i * 2) * .003, .021)); M(mergeGeometries(n), alt, f1); }
  // Löwenparier der Formen II und III
  const parier = () => { const p = []; for (const s of [1, -1]) { p.push(an(platte(.17, .1, .045), .09, s * .1, 0, 0, 0, s * 1.35), an(platte(.13, .075, .04), .1, s * .18, 0, 0, 0, s * 1.0)); for (const [x, y, r, l] of [[.17, .215, -.35, .15], [.0, .225, 2.6, .13], [.15, .12, -.2, .1]]) p.push(an(new THREE.ConeGeometry(.02, l, 5), x, s * y, 0, 0, 0, -Math.PI / 2 + s * r)); }
    for (const z of [1, -1]) { p.push(an(new THREE.SphereGeometry(.05, 16, 12), .1, 0, z * .022, 0, 0, 0, [1.1, .95, .62]), an(new THREE.BoxGeometry(.058, .024, .03), .082, 0, z * .056, 0, 0, 0), an(new THREE.SphereGeometry(.018, 10, 8), .057, 0, z * .062, 0, 0, 0, [.9, 1.3, .8]), an(new THREE.BoxGeometry(.012, .07, .02), .128, 0, z * .054)); for (let i = 0; i < 11; i++) { const a = -2.35 + i / 10 * 4.7; p.push(an(new THREE.ConeGeometry(.0135, .068, 4), .1 + Math.cos(a) * .058, Math.sin(a) * .058, z * .024, 0, 0, a - Math.PI / 2)); } } return mergeGeometries(p); };
  const augen = c => { const p = []; for (const z of [1, -1]) for (const s of [1, -1]) p.push(an(new THREE.SphereGeometry(.0062, 8, 6), .113, s * .018, z * .055)); return new THREE.Mesh(mergeGeometries(p), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3) })); };
  const blende = (l, b, x) => { const g = new THREE.PlaneGeometry(l, b, 1, 1); g.translate(x + l / 2, 0, 0); const h = g.clone().rotateX(Math.PI / 2); return mergeGeometries([g, h]); };
  const KM = [];
  function form(n) { const g = new THREE.Group(), L = n === 3 ? 1.42 : 1.2, B = n === 3 ? .085 : .062; M(parier(), bronze, g); g.add(augen(FARBE[n]));
    // zwei Klingenwangen, dazwischen der offene Kern
    for (const s of [1, -1]) { const t = n === 3 ? 15 : 8, teile = []; for (let i = 0; i < t; i++) { const u = i / t, b = B * (1 - u * .42), l = L / t; teile.push(an(platte(l * (n === 3 ? 1.9 : 1.35), b * 1.15, .016), .17 + (u + .5 / t) * L * .95, s * (.012 + b * .5), (i % 2 ? .006 : -.006), s > 0 ? 0 : Math.PI, 0, s * (n === 3 ? .3 : .06))); } M(mergeGeometries(teile), dunkel, g); }
    M(an(new THREE.ConeGeometry(B * .62, .17, 4), .17 + L, 0, 0, 0, 0, -Math.PI / 2, [1, 1, .3]), alt, g);
    const k = kern(FARBE[n]); KM.push(k); const m = new THREE.Mesh(blende(L + .06, n === 3 ? .2 : .13, .15), k); m.renderOrder = 7; g.add(m); g.userData.L = L + .2;
    if (n === 3) { const s = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.02).scale(2.4, 1, .45), dunkel, 26); s.frustumCulled = false; g.add(s); g.userData.splitter = s; } return g; }
  const f2 = form(1), f2b = form(2), f3 = form(3), formen = [f1, f2, f2b, f3]; formen.forEach((f, i) => { f.visible = !i; gruppe.add(f); }); spitze.position.x = 1.08; fuss.position.x = .3; gruppe.add(spitze, fuss);
  const licht = punktlicht(0xffffff, 0, 6, 1.8); licht.position.x = .8; gruppe.add(licht); let st = 0; const O = new THREE.Object3D();
  return { gruppe, spitze, fuss, stufe(s) { st = s; formen.forEach((f, i) => { f.visible = i === s; }); spitze.position.x = s ? formen[s].userData.L + .1 : 1.08; licht.intensity = s ? 9 + s * 4 : 0; if (s) licht.color.set(FARBE[s]); splitter.material.emissive.set(s === 3 ? 0xcbb8ff : 0xffa04a); },
    update(t) { for (const k of KM) k.uniforms.t.value = t % 60; if (st) licht.intensity = (9 + st * 4) * (.85 + Math.sin(t * 23) * .1 + Math.sin(t * 7.3) * .08); if (st === 3) { const s = f3.userData.splitter; for (let i = 0; i < 26; i++) { const u = i / 26, a = i * 2.4 + t * (.5 + u); O.position.set(.2 + u * 1.25, Math.cos(a) * (.15 + (i % 5) * .02), Math.sin(a) * (.12 + (i % 4) * .02)); O.rotation.set(a, 0, Math.sin(a) * .3); O.scale.setScalar(.6 + (i % 3) * .35); O.updateMatrix(); s.setMatrixAt(i, O.matrix); } s.instanceMatrix.needsUpdate = true; } } };
}

export function baueFluegel(F) {
  // Klingenfeder: dünner Stahl mit Mittelgrat und ausgebrochener Kante
  const um = [[0, .018], [.05, .03], [.2, .043], [.42, .05], [.6, .047], [.76, .037], [.9, .02], [1, .001]], feder = klinge(um.map(([x, b]) => [x, b]), .006), M = patina({ farbe: 0x5d5a56, rost: 0x5a4a38, menge: .13, rau: .46, metall: .5, mass: 3, lokal: true });
  const N = 21, inst = new THREE.InstancedMesh(feder, M, N * 2 * 2); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; const wurzel = new THREE.Group(); F.root.add(wurzel); wurzel.add(inst);
  const teil = (g) => { const m = new THREE.Mesh(g, M); m.castShadow = true; wurzel.add(m); return m; };
  const arm = () => mergeGeometries([an(new THREE.BoxGeometry(1, .085, .075), .5, 0, 0), an(new THREE.CylinderGeometry(.026, .026, .8, 10), .5, .07, .02, 0, 0, Math.PI / 2), an(new THREE.CylinderGeometry(.018, .018, .7, 8), .48, -.062, .03, 0, 0, Math.PI / 2), an(new THREE.BoxGeometry(.3, .11, .1), .2, .01, 0)]);
  const gel = () => mergeGeometries([an(new THREE.CylinderGeometry(.072, .072, .1, 20), 0, 0, 0, Math.PI / 2), an(new THREE.CylinderGeometry(.04, .04, .14, 14), 0, 0, 0, Math.PI / 2), an(new THREE.TorusGeometry(.06, .011, 6, 20), 0, 0, .055)]);
  const T = [0, 1].map(() => ({ a: teil(arm()), b: teil(arm()), g0: teil(gel()), g1: teil(gel()), g2: teil(gel()) })), gelenk = new THREE.Object3D(); wurzel.add(gelenk);
  // Schweif: Kette, die der Bewegung nachläuft, mit Quaste
  const SN = 9, kette = Array.from({ length: SN }, () => ({ p: V(), v: V() })); let init = false; const fell = new THREE.MeshStandardMaterial({ color: 0x86643f, roughness: .95 }), quaste = new THREE.MeshStandardMaterial({ color: 0xc6a882, roughness: 1 });
  const sg = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.5, 1, 4, 8).rotateX(Math.PI / 2), fell, SN - 1); sg.frustumCulled = false; sg.castShadow = true; const qg = []; for (let i = 0; i < 42; i++) { const a = i * 2.4, r = .012 + (i % 6) * .008; qg.push(an(new THREE.ConeGeometry(.014, .24 + (i % 5) * .025, 4), Math.cos(a) * r, Math.sin(a) * r, .09 + (i % 4) * .02, Math.PI / 2 - Math.sin(a) * .22, Math.cos(a) * .22)); } const qu = new THREE.Mesh(mergeGeometries(qg), quaste); qu.castShadow = true; const welt = new THREE.Group(); welt.add(sg, qu);
  let auf = 0, schl = 0, zu = 0; const O = new THREE.Object3D(), A = V(), K1 = V(), K2 = V(), u = V(), up = V(0, 1, 0), nrm = V(), d = V(), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), inv = new THREE.Matrix4(), z = V(), seite = V();
  const stelle = (m, a, b) => { d.copy(b).sub(a); const l = d.length(); d.normalize(); seite.crossVectors(nrm, d).normalize(); m4.makeBasis(d, seite, z.crossVectors(d, seite)); m.quaternion.setFromRotationMatrix(m4); m.position.copy(a); m.scale.set(l, 1, 1); };
  const S = { gelenk, schlag() { schl = 1; }, stufe(s) { M.color.setHex([0x3a3836, 0x8d8272, 0x5a5c62, 0x2e2c34][s]); },
    update(dt, H) {
      if (!welt.parent) F.root.parent.add(welt);
      const ziel = H.gleitet ? 1 : H.dash > 0 ? .55 : !H.boden ? .5 : H.ahnen ? .28 : 0; auf += (ziel - auf) * (1 - Math.exp(-dt * (ziel > auf ? 11 : 6))); schl = Math.max(0, schl - dt * 2.6); zu += (H.schild - zu) * (1 - Math.exp(-dt * 16));
      const br = F.G.spine003; inv.copy(F.root.matrixWorld).invert(); m4.multiplyMatrices(inv, br.matrixWorld); wurzel.position.setFromMatrixPosition(m4); wurzel.quaternion.setFromRotationMatrix(m4.extractRotation(m4)); const h = F.hoehe / 2.05, flap = Math.sin(schl * Math.PI) * -.9 + (H.gleitet ? Math.sin(performance.now() * .0045) * .07 : Math.sin(performance.now() * .0012) * .012), gz = mix(-.17, -.17, auf) * h;
      let n = 0; for (const s of [1, -1]) {
        const t = T[s > 0 ? 0 : 1], rechts = s < 0, yaw = mix(mix(.3, .2, auf), -1.62, zu), off = Math.max(auf, zu * .8);
        u.set(Math.cos(yaw) * s, 0, -Math.sin(yaw)); nrm.crossVectors(u, up).multiplyScalar(s); A.set(s * .15 * h, .2 * h, gz);
        const w1 = mix(1.2, .5, off) + flap * .5, w2 = mix(-.2, .28, off) + flap; K1.copy(A).addScaledVector(u, Math.cos(w1) * .34 * h).addScaledVector(up, Math.sin(w1) * .34 * h); K2.copy(K1).addScaledVector(u, Math.cos(w2) * mix(.13, .52, off) * h).addScaledVector(up, Math.sin(w2) * mix(.13, .52, off) * h);
        stelle(t.a, A, K1); stelle(t.b, K1, K2); t.g0.position.copy(A); t.g1.position.copy(K1); t.g2.position.copy(K2); m4.makeBasis(u, up, z.crossVectors(u, up)); for (const g of [t.g0, t.g1, t.g2]) g.quaternion.setFromRotationMatrix(m4); if (rechts) gelenk.position.copy(K1);
        for (let lage = 0; lage < 2; lage++) for (let i = 0; i < N; i++) { const q = i / (N - 1), e = q < .35 ? null : 1, p = O.position; if (q < .35) p.lerpVectors(A, K1, q / .35); else p.lerpVectors(K1, K2, (q - .35) / .65);
          const zit = Math.sin(i * 7.7 + s + lage * 3) * .5, ph = mix(mix(-1.62, -1.24, q) + zit * .07, mix(-1.5, .62, q ** 1.15) + zit * .03, off) + flap * q * .8; const lang = (lage ? .42 + .2 * q : mix(.62, 1.22, Math.sin(Math.min(1, q * 1.15) * 1.57)) * (1 - Math.max(0, q - .85) * .7)) * (rechts && (i === 9 || i === 14) ? .62 : 1) * h * (1 + zit * .1);
          p.addScaledVector(nrm, ((i % 3) * .012 + (lage ? .05 : 0)) * (zu > .5 ? -1 : 1)); d.copy(u).multiplyScalar(Math.cos(ph)).addScaledVector(up, Math.sin(ph)); seite.crossVectors(nrm, d); const kipp = mix(.5, .16, off); z.copy(nrm).multiplyScalar(Math.cos(kipp)).addScaledVector(seite, Math.sin(kipp)); seite.crossVectors(z, d); m4.makeBasis(d, seite, z); O.quaternion.setFromRotationMatrix(m4); O.scale.set(lang, (lage ? 1.05 : 1.25) * h, h); O.updateMatrix(); inst.setMatrixAt(n++, O.matrix); }
      } inst.instanceMatrix.needsUpdate = true;
      // Schweif
      F.G.hips.getWorldPosition(A); F.G.hips.getWorldQuaternion(qa); u.set(0, 0, -1).applyQuaternion(qa); A.addScaledVector(u, .16 * h); A.y -= .02; const tt = performance.now() * .0016; seite.crossVectors(up, u);
      for (let i = 0; i < SN; i++) { const o = kette[i]; if (!i || !init) { o.p.copy(A).addScaledVector(u, i * .06); o.p.y -= i * .09; continue; } const v = i / SN; O.position.copy(kette[i - 1].p).addScaledVector(u, .04 + v * v * .075).addScaledVector(seite, Math.sin(tt - i * .55) * .035); O.position.y -= .1 * (1 - v * v * 1.05); o.p.lerp(O.position, 1 - Math.exp(-dt * (24 - i * 1.6))); d.copy(o.p).sub(kette[i - 1].p).setLength(.108 * h); o.p.copy(kette[i - 1].p).add(d); } init = true;
      for (let i = 0; i < SN - 1; i++) { O.position.lerpVectors(kette[i].p, kette[i + 1].p, .5); O.lookAt(kette[i + 1].p); const r = mix(.075, .04, i / SN) * h; O.scale.set(r, r, .075 * h); O.updateMatrix(); sg.setMatrixAt(i, O.matrix); } sg.instanceMatrix.needsUpdate = true; qu.position.copy(kette[SN - 1].p); qu.lookAt(d.copy(kette[SN - 1].p).multiplyScalar(2).sub(kette[SN - 2].p)); qu.scale.setScalar(h);
    } };
  return S;
}
