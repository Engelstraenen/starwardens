// Figuren: eigenes Netz aus den Bibel-Tafeln, bewegt vom CC0-Mannequin (Quaternius).
// Das Mannequin bleibt unsichtbar und liefert nur Drehungen, die Maße kommen aus der Figur selbst.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ruestStoff, BLITZ } from './ruestung.js';
import { baueGelenke } from './gelenke.js';

let GLTF = null; const DATEN = {};
function glb(json, bin) {
  const js = new TextEncoder().encode(JSON.stringify(json)), pj = (4 - js.length % 4) % 4, pb = (4 - bin.length % 4) % 4;
  const jl = js.length + pj, bl = bin.length + pb, out = new Uint8Array(28 + jl + bl), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); out.set(js, 20); out.fill(0x20, 20 + js.length, 20 + jl);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004E4942, true); out.set(bin, 28 + jl);
  return out.buffer;
}
export async function ladeSkelett() {
  const json = await (await fetch('assets/models/mannequin.json')).json();
  const bin = Uint8Array.from(atob(json.buffers[0].uri.split(',')[1]), c => c.charCodeAt(0)); delete json.buffers[0].uri;
  GLTF = await new GLTFLoader().parseAsync(glb(json, bin), '');
  return GLTF;
}
async function ladeNetz(name) {
  const [k, b] = await Promise.all([fetch(`assets/models/${name}.json`).then(r => r.json()), fetch(`assets/models/${name}.bin`).then(r => r.arrayBuffer())]), g = new THREE.BufferGeometry(), T = Object.fromEntries(k.teile.map(([n, o, l]) => [n, [o, l]])), A = (n, C) => new C(b, T[n][0], T[n][1]), S = (n, m, C, z, norm) => T[n] && g.setAttribute(m, new THREE.BufferAttribute(A(n, C), z, norm));
  const pi = A('position', Int16Array), pf = new Float32Array(pi.length); for (let i = 0; i < pi.length; i++) pf[i] = pi[i] / 32767 * k.mass; g.setAttribute('position', new THREE.BufferAttribute(pf, 3));   // in Metern, damit Skelett und Netz dieselben Einheiten haben
  S('normal', 'normal', T.farbe || !k.hoehe ? Int16Array : Int8Array, 3, true); S('uv', 'uv', Uint16Array, 2, true); S('farbe', 'farbe', Uint8Array, 3, true); S('mt', 'mt', Uint8Array, 4, true); S('pl', 'pl', Int16Array, 4, true); S('gelenk', 'skinIndex', Uint8Array, 4); S('gewicht', 'skinWeight', Uint8Array, 4, true);
  g.setIndex(new THREE.BufferAttribute(A('index', Uint32Array), 1)); g.computeBoundingSphere(); return { k, g };
}
const karten = name => Promise.all(['', '_nor', '_orm'].map(e => new THREE.TextureLoader().loadAsync(`assets/tex/${name}${e}.webp`).then(t => { if (!e) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t; })));
export async function ladeFigur(name) {
  // Geschmiedete Figuren: ohne Bilder, dazu ein grobes Netz für Schatten und Ferne
  if (name !== 'laeufer') { const [N, f] = await Promise.all([ladeNetz(name + (name === 'solaris' && matchMedia('(pointer:coarse)').matches ? '_mittel' : '')), ladeNetz(name + '_fern')]); return DATEN[name] = { ...N, fern: f.g }; }
  const [{ k, g }, [map, nor, orm]] = await Promise.all([ladeNetz(name), karten(name)]);
  return DATEN[name] = { k, g, map, nor, orm };
}

/** Eigene Animationen aus Blender: je Bild 18 Drehungen und der Hüftversatz */
const KAMPF = {};
export async function ladeKampf(name) {
  const [k, b] = await Promise.all([fetch(`assets/models/${name}_kampf.json`).then(r => r.json()), fetch(`assets/models/${name}_kampf.bin`).then(r => r.arrayBuffer())]); KAMPF[name] = { k, d: new Int16Array(b), breite: k.knochen.length * 4 + 3 };
}
const kq = new THREE.Quaternion(), kr = new THREE.Quaternion(), kv = new THREE.Vector3(), kw = new THREE.Vector3(), kp = Array.from({ length: 6 }, () => new THREE.Vector3());

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), ELTERN = {
  spine001: 'hips', spine002: 'spine001', spine003: 'spine002', neck: 'spine003', head: 'neck',
  upper_armL: 'spine003', forearmL: 'upper_armL', handL: 'forearmL', upper_armR: 'spine003', forearmR: 'upper_armR', handR: 'forearmR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR' };
// Richtung des Knochens im Mannequin: zum nächsten Gelenk
const ZIEL = { upper_armL: 'forearmL', forearmL: 'handL', upper_armR: 'forearmR', forearmR: 'handR', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR' };

/** Clip einmalig verdichten: weiche Kurven (Catmull-Rom) statt gerader Stücke zwischen den 24 Bildern je Sekunde */
const fein = {}; function clip(n) {
  if (fein[n]) return fein[n]; const c = GLTF.animations.find(a => a.name === n), rund = /Loop|Idle/.test(n), M = 3;
  c.tracks = c.tracks.map(T => { const k = T.times.length, w = T.getValueSize(); if (k < 5 || !(w === 4 || w === 3)) return T; const v = T.values, N = (k - 1) * M + 1, z = new Float32Array(N), o = new Float32Array(N * w), i4 = i => i < 0 ? (rund ? k - 1 + i : 0) : i >= k ? (rund ? i - k + 1 : k - 1) : i;
    if (w === 4) for (let i = 1; i < k; i++) { let d = 0; for (let j = 0; j < 4; j++) d += v[i * 4 + j] * v[i * 4 - 4 + j]; if (d < 0) for (let j = 0; j < 4; j++) v[i * 4 + j] *= -1; }
    for (let q = 0; q < N; q++) { const i = Math.min(k - 2, q / M | 0), u = q / M - i, a = i4(i - 1), b = i, e = i + 1, f = i4(i + 2); z[q] = T.times[b] + (T.times[e] - T.times[b]) * u; let sa = 1, sf = 1, l = 0; if (w === 4) { let x = 0, y = 0; for (let j = 0; j < 4; j++) { x += v[a * 4 + j] * v[b * 4 + j]; y += v[f * 4 + j] * v[e * 4 + j]; } if (x < 0) sa = -1; if (y < 0) sf = -1; }
      for (let j = 0; j < w; j++) { const A = v[a * w + j] * sa, B = v[b * w + j], C = v[e * w + j], D = v[f * w + j] * sf, x = .5 * (2 * B + (C - A) * u + (2 * A - 5 * B + 4 * C - D) * u * u + (3 * B - A - 3 * C + D) * u * u * u); o[q * w + j] = x; l += x * x; } if (w === 4) { l = Math.sqrt(l); for (let j = 0; j < 4; j++) o[q * 4 + j] /= l; } }
    return new T.constructor(T.name, z, o); }); return fein[n] = c;
}
const NURSCHATTEN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Figur bauen. o.stoff überschreibt Material-Werte. Rückgabe: { root, rig, B, G, spiel(name), update(dt), folge() } */
export function baueFigur(name, o = {}) {
  const D = DATEN[name], K = D.k, root = new THREE.Group(), rig = SkeletonUtils.clone(GLTF.scene);
  rig.traverse(m => { if (m.isMesh) m.visible = false; }); root.add(rig);
  const RB = {}; rig.traverse(b => { if (b.name.startsWith('DEF-')) RB[b.name.slice(4)] = b; });
  // Ruhelage des Mannequins (T-Haltung) messen
  const mixer = new THREE.AnimationMixer(rig), tp = mixer.clipAction(GLTF.animations.find(a => a.name === 'A_TPose')); tp.play(); mixer.update(0); rig.updateMatrixWorld(true);
  const rq = {}, rp = {}; for (const n in RB) { rq[n] = RB[n].getWorldQuaternion(new THREE.Quaternion()); rp[n] = RB[n].getWorldPosition(new THREE.Vector3()); }
  tp.stop();
  // eigenes Skelett
  const G = {}, liste = [], kn = K.knochen.map(e => e[0]), pos = {};
  for (const [n, a] of K.knochen) if (!pos[n]) pos[n] = new THREE.Vector3(...K.gelenke[a]);
  const ausr = {};
  for (const n of ['hips', ...Object.keys(ELTERN)]) {
    if (!pos[n]) continue; const b = new THREE.Bone(); b.name = n; let e = ELTERN[n]; while (e && !G[e]) e = ELTERN[e];
    b.position.copy(pos[n]); if (e) { b.position.sub(pos[e]); G[e].add(b); } G[n] = b; b.userData.e = e; liste.push(n);
    const z = ZIEL[n], end = K.knochen.find(k => k[0] === n)[2];
    ausr[n] = new THREE.Quaternion(); if (z) ausr[n].setFromUnitVectors(v1.fromArray(K.gelenke[end]).sub(pos[n]).normalize().clone(), rp[z].clone().sub(rp[n]).normalize());
    else if (n.startsWith('hand')) ausr[n].copy(ausr['forearm' + n.slice(-1)]);
  }
  const halter = new THREE.Group(); halter.add(G.hips); root.add(halter);
  const blitz = { value: 0 }, ton = { value: new THREE.Color(1, 1, 1) }, wehen = { value: new THREE.Vector4() }, silber = { value: 0 }, ruest = D.fern ? ruestStoff(name, blitz, ton, wehen, silber, K.hoehe > 5 ? K.hoehe / 2 : 1) : null;
  const stoff = D.fern ? ruest : new THREE.MeshStandardMaterial(Object.assign({ map: D.map, normalMap: D.nor, roughnessMap: D.orm, metalnessMap: D.orm, envMapIntensity: 1.1, normalScale: new THREE.Vector2(1, 1).multiplyScalar(.5) }, o.stoff, { roughness: 1.5, metalness: .4 }));
  // Trefferblitz: für zwei, drei Bilder harte Silhouette, Lichtseite gleißend weiß, Schattenseite schwarz
  if (stoff !== ruest) { stoff.onBeforeCompile = sh => { sh.uniforms.uBlitz = blitz; sh.fragmentShader = 'uniform float uBlitz;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{float al=max(dot(diffuseColor.rgb,vec3(.3,.59,.11)),1e-4),an=.36*pow(al,.72)/(.24+pow(al,.72))*1.28;diffuseColor.rgb*=mix(1.12,an/al,.38);}`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.4));{float kl=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.5);reflectedLight.indirectDiffuse+=vec3(.42,.50,.62)*kl*(.07+diffuseColor.rgb*.55);}').replace('#include <opaque_fragment>', BLITZ); }; stoff.customProgramCacheKey = () => 'figur-' + name; }
  root.updateMatrixWorld(true); const ZG = K.zusatz ? baueGelenke(K, G, pos, root) : null; root.updateMatrixWorld(true); const haut = new THREE.Skeleton([...kn.map(n => G[n]), ...(ZG ? ZG.liste.map(z => z.o) : [])]), zieh = (g, m, wirft, faengt = true) => { const x = new THREE.SkinnedMesh(g, m); x.castShadow = wirft; x.receiveShadow = faengt; x.frustumCulled = false; root.add(x); root.updateMatrixWorld(true); x.bind(haut, x.matrixWorld); return x; };
  const netz = zieh(D.g, ruest || stoff, !D.fern), fernNetz = D.fern ? zieh(D.fern, NURSCHATTEN, true) : null;
  const mass = pos.hips.y / rp.hips.y, gw = {}; for (const n in G) gw[n] = new THREE.Quaternion();
  const F = { blitz, ton, wehen, silber, ruest, fern: fernNetz, gelenke: ZG, name, root, rig, mixer, netz, stoff, G, hoehe: K.hoehe, mass, akt: null, nr: 0, weich: .2, tempo: 1, B: { head: RB.head, neck: RB.neck, hips: RB.hips, chest: RB.spine003, handR: RB.handR, handL: RB.handL, uarmR: RB.upper_armR, farmR: RB.forearmR, uarmL: RB.upper_armL, farmL: RB.forearmL, thighL: RB.thighL, thighR: RB.thighR } };
  /** Weit weg reicht das grobe Netz, nah wirft es nur den Schatten */
  let weit = false; F.weit = w => { if (!fernNetz || w === weit) return; weit = w; netz.visible = !w; fernNetz.material = w ? ruest : NURSCHATTEN; };
  const clips = {};
  const akt = n => clips[n] ||= mixer.clipAction(clip(n));
  /** Clip starten. Er springt sofort in die neue Haltung, den weichen Übergang macht F.glatt über das ganze Skelett */
  F.spiel = (n, { fade = .18, einmal = false, tempo = 1, neu = false } = {}) => {
    const a = akt(n); a.timeScale = tempo; if (F.akt === a && !neu) return a; for (const x in clips) if (clips[x] !== a) clips[x].stop();
    a.reset(); a.setEffectiveWeight(1); a.setLoop(einmal ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = einmal; a.play(); F.akt = a; F.nr++; F.weich = Math.max(.17, fade * 1.5); return a;
  };
  /** Stehen, Gehen, Laufen stufenlos nach Tempo gemischt; die Schritte laufen im selben Takt */
  const GANG = [['Idle_Loop', 0, 0], ['Walk_Loop', 1.7, 0], ['Jog_Fwd_Loop', 5.6, 0], ['Sprint_Loop', 8.6, 0]]; let takt = 0, ruhe = 0, vg = 0; const gw4 = [1, 0, 0, 0];
  F.lauf = (v, dt, rueck = false) => {
    if (F.akt !== 'lauf') { for (const x in clips) clips[x].stop(); F.akt = 'lauf'; F.nr++; F.weich = .3; for (const [n] of GANG) { const a = akt(n); a.reset(); a.setLoop(THREE.LoopRepeat); a.clampWhenFinished = false; a.timeScale = 0; a.play(); } }
    vg += (v - vg) * (1 - Math.exp(-dt * (v > vg ? 8 : 10))); const vEcht = v; v = vg; gw4.fill(0); let i = 0; while (i < 2 && v > GANG[i + 1][1]) i++; let u = Math.min(1, Math.max(0, (v - GANG[i][1]) / (GANG[i + 1][1] - GANG[i][1]))); if (!i) u = Math.min(1, u * 1.6); else u = u * u * (3 - 2 * u); gw4[i] = 1 - u; gw4[i + 1] = u;
    let f = 0, g = 0; GANG.forEach(([n, s], j) => { if (j) { f += gw4[j] * Math.max(.55, Math.min(1.5, vEcht / s)) / akt(n).getClip().duration; g += gw4[j]; } }); if (g > 0) takt = (takt + dt * f / g * (rueck ? -1 : 1) + 1) % 1; ruhe = (ruhe + dt / akt('Idle_Loop').getClip().duration) % 1;
    GANG.forEach(([n, , o], j) => { const a = akt(n); a.setEffectiveWeight(gw4[j]); a.time = (j ? (takt + o) % 1 : ruhe) * a.getClip().duration; });
  };
  /** Trägheit: Wechselt die Bewegung (anderer Schlüssel), behält jedes Gelenk Lage und Schwung und läuft gedämpft in die neue Bewegung ein */
  const TR = liste.map(n => ({ b: G[n], x: new THREE.Vector3(), v: new THREE.Vector3(), o: new THREE.Quaternion(), a: new THREE.Quaternion() })), HP = { x: new THREE.Vector3(), v: new THREE.Vector3(), o: new THREE.Vector3(), a: new THREE.Vector3() }; let sch = null, trT = 9, trW = 20, trD = 1 / 60;
  const lot = (q, o) => { const s = q.w < 0 ? -1 : 1, l = Math.hypot(q.x, q.y, q.z), a = 2 * Math.atan2(l, q.w * s); return l < 1e-7 ? o.set(0, 0, 0) : o.set(q.x, q.y, q.z).multiplyScalar(s * a / l); };
  F.glatt = (dt, schl, weich = F.weich) => {
    schl += '|' + F.nr; if (sch === null) { sch = schl; trT = 9; for (const e of TR) { e.o.copy(e.b.quaternion); e.a.copy(e.o); } HP.o.copy(G.hips.position); HP.a.copy(HP.o); return; }
    if (schl !== sch) { sch = schl; trT = 0; trW = 5.2 / weich; for (const e of TR) { lot(q1.copy(e.o).multiply(q2.copy(e.b.quaternion).invert()), e.x); lot(q1.copy(e.o).multiply(q2.copy(e.a).invert()), e.v).divideScalar(trD).clampLength(0, 11).multiplyScalar(.6); } HP.x.copy(HP.o).sub(G.hips.position); HP.v.copy(HP.o).sub(HP.a).divideScalar(trD).clampLength(0, 2).multiplyScalar(.6); }
    trT += dt; const k = Math.exp(-trW * trT), an = k > .002;
    for (const e of TR) { if (an) { v1.copy(e.v).addScaledVector(e.x, trW).multiplyScalar(trT).add(e.x).multiplyScalar(k); const l = v1.length(); if (l > 1e-5) e.b.quaternion.premultiply(q1.setFromAxisAngle(v1.divideScalar(l), l)); } if (dt > 1e-4) { e.a.copy(e.o); e.o.copy(e.b.quaternion); } }
    if (an) G.hips.position.add(v1.copy(HP.v).addScaledVector(HP.x, trW).multiplyScalar(trT).add(HP.x).multiplyScalar(k)); if (dt > 1e-4) { HP.a.copy(HP.o); HP.o.copy(G.hips.position); trD = dt; }
  };
  F.frisch = () => { sch = null; };
  /** Körpergewicht: neigt sich ins Beschleunigen, Bremsen und in Kurven; Drehung federt nach; Kopf schaut voraus; Tuch und Mähne wehen nach */
  const L = { y: null, yv: 0, vx: 0, vz: 0, nx: 0, nz: 0, nvx: 0, nvz: 0, k: 0, w: new THREE.Vector3(), wv: new THREE.Vector3(), t: 0 };
  F.schwer = (dt, blick, vx, vz, { neig = 1, extra = 0, w = 17, vorn = 0, rolle = 0, rund = 0 } = {}) => {
    if (L.y === null || dt > .2) { L.y = blick; L.yv = 0; } let d = (blick - L.y) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, ziel = L.y + d; for (let i = 0; i < n; i++) { L.yv += ((ziel - L.y) * w * w - L.yv * 2 * w * .95) * h; L.y += L.yv * h; }
    root.rotation.y = L.y + extra; const c = Math.cos(-L.y), s = Math.sin(-L.y), lx = vx * c + vz * s, lz = -vx * s + vz * c, idt = 1 / Math.max(dt, .004), ax = Math.max(-40, Math.min(40, (lx - L.vx) * idt)), az = Math.max(-40, Math.min(40, (lz - L.vz) * idt)); L.vx = lx; L.vz = lz;
    const zx = Math.max(-.3, Math.min(.3, az * .006 + lz * .004)) * neig, zz = Math.max(-.26, Math.min(.26, -L.yv * Math.min(6, Math.hypot(vx, vz)) * .0052 - ax * .004)) * neig;
    for (let i = 0; i < n; i++) { L.nvx += ((zx - L.nx) * 90 - L.nvx * 15) * h; L.nx += L.nvx * h; L.nvz += ((zz - L.nz) * 90 - L.nvz * 15) * h; L.nz += L.nvz * h; } { const py = pos.hips.y + .16 * rund, w = vorn + rolle; halter.rotation.x = L.nx * .45 + w; halter.position.set(0, py * (1 - Math.cos(w)) - rund * (py - .56), -py * Math.sin(w)); }   // Vorlage dreht um die Hüfte, nicht um die Füße. In der Rolle liegt die Mitte tief und der Rücken ist rund
     halter.rotation.z = L.nz * .7;
    L.k += (Math.max(-.5, Math.min(.5, d * .9 + L.yv * .035)) - L.k) * (1 - Math.exp(-dt * 12)); const drauf = (b, a, x) => { if (G[b]) G[b].quaternion.premultiply(q1.setFromAxisAngle(v1.set(0, 1, 0), a)).premultiply(q1.setFromAxisAngle(v1.set(1, 0, 0), x)); }; drauf('spine002', L.k * .22 * neig, L.nx * .35); drauf('spine003', L.k * .22 * neig, L.nx * .3); drauf('neck', L.k * .3 * neig, -L.nx * .35 - vorn * .32); drauf('head', L.k * .3 * neig, -L.nx * .3 - vorn * .38);
    if (rund > .01) for (const [b, a] of [['spine001', .3], ['spine002', .4], ['spine003', .4], ['neck', .45], ['head', .4]]) G[b]?.quaternion.premultiply(q1.setFromAxisAngle(v1.set(1, 0, 0), a * rund));
    v1.set(-lx * .05 - L.yv * .03, Math.abs(lz) * .012, -lz * .052).clampLength(0, .42); for (let i = 0; i < n; i++) { kw.copy(v1).sub(L.w).multiplyScalar(110).addScaledVector(L.wv, -9.5); L.wv.addScaledVector(kw, h); L.w.addScaledVector(L.wv, h); } L.t += dt; const wk = ZG ? .3 : 1; wehen.value.set(L.w.x * wk, L.w.y * wk, L.w.z * wk, L.t % 600);
    if (ZG && !weit) { root.updateMatrixWorld(true); ZG.update(dt, Math.hypot(vx, vz) > .4); }
  };
  // Der Mixer schreibt einen Knochen nur, wenn sich sein Wert ändert. Zusatzbewegungen (aufrichten, zielen) würden sich sonst Bild für Bild aufaddieren
  const rein = []; rig.traverse(b => { if (b.isBone) rein.push([b, b.quaternion.clone(), b.position.clone()]); });
  F.update = dt => { for (const [b, q, p] of rein) { b.quaternion.copy(q); b.position.copy(p); } mixer.update(dt * F.tempo); for (const [b, q, p] of rein) { q.copy(b.quaternion); p.copy(b.position); } };
  /** Drehungen vom Mannequin übernehmen (nach allen Zusatzbewegungen aufrufen) */
  F.folge = () => {
    root.updateMatrixWorld(true); root.getWorldQuaternion(q2).invert();
    for (const n of liste) {
      const r = RB[n] || RB.hips; r.getWorldQuaternion(q1).premultiply(q2);
      gw[n].copy(q1).multiply(q1.copy(rq[n]).invert()).multiply(ausr[n]);
      const e = G[n].userData.e; if (e) G[n].quaternion.copy(gw[e]).invert().multiply(gw[n]); else G[n].quaternion.copy(gw[n]);
    }
    RB.hips.getWorldPosition(v1); root.worldToLocal(v1); G.hips.position.copy(pos.hips).add(v1.sub(rp.hips).multiplyScalar(mass));
  };
  /** Blender-Animation n bei Fortschritt t (0..1) mit Gewicht w über die Grundhaltung legen (nach folge aufrufen) */
  F.hatKampf = n => KAMPF[name]?.k.clips[n];
  F.kampf = (n, t, w = 1, beine = 1) => {
    const D = KAMPF[name], c = D?.k.clips[n]; if (!c || w <= 0) return false; const f = Math.min(1, Math.max(0, t)) * (c.n - 1), i = Math.min(c.n - 2, Math.floor(f)), u = f - i, a = (c.ab + i) * D.breite, b = a + D.breite, d = D.d;
    const A0 = Math.max(0, i - 1), A3 = Math.min(c.n - 1, i + 2), o0 = (c.ab + A0) * D.breite, o3 = (c.ab + A3) * D.breite, u2 = u * u, u3 = u2 * u, c0 = -.5 * u + u2 - .5 * u3, c1 = 1 - 2.5 * u2 + 1.5 * u3, c2 = .5 * u + 2 * u2 - 1.5 * u3, c3 = -.5 * u2 + .5 * u3, W = o => d[o0 + o] * c0 + d[a + o] * c1 + d[b + o] * c2 + d[o3 + o] * c3;   // Catmull-Rom über vier Bilder
    D.k.knochen.forEach((kn, j) => { const o = j * 4, g = beine < 1 && /thigh|shin|foot|hips/.test(kn) ? w * beine : w; kq.set(W(o), W(o + 1), W(o + 2), W(o + 3)).normalize(); G[kn].quaternion.slerp(kq, g); });
    const o = D.k.knochen.length * 4; kv.set(W(o), W(o + 1), W(o + 2)).divideScalar(8000).add(pos.hips); G.hips.position.lerp(kv, w * beine); return true;
  };
  /** Luft-Haltung: Hüfte streckt sich, die Beine folgen eigenen Winkeln. Brust und Arme bleiben, damit die Klinge ihren Weg behält.
   *  p = [Hüftneigung, vorderer Schenkel, vorderes Knie, hinterer Schenkel, hinteres Knie, Spreizung, Zehen] in Grad, Schenkel + nach vorn */
  const vorn = {}, lq = n => gw[n].copy(G[n].quaternion).premultiply(gw[G[n].userData.e] || q2.identity()), GR = Math.PI / 180, EX = new THREE.Vector3(1, 0, 0), EY = new THREE.Vector3(0, 1, 0), EZ = new THREE.Vector3(0, 0, 1), yq = new THREE.Quaternion();
  F.vornBein = (n, t) => vorn[n] ??= (F.kampf(n, t, 1), ['hips', 'thighL', 'thighR', 'shinL', 'shinR'].forEach(lq), kp[0].set(0, -1, 0).applyQuaternion(gw.thighL).z + kp[1].set(0, -1, 0).applyQuaternion(gw.shinL).z >= kp[2].set(0, -1, 0).applyQuaternion(gw.thighR).z + kp[3].set(0, -1, 0).applyQuaternion(gw.shinR).z ? 'L' : 'R');
  F.schwebe = (p, w, v = 'L') => {
    if (w <= .001) return; for (const n of ['hips', 'spine001', 'spine002']) lq(n); const gier = Math.max(-.6, Math.min(.6, Math.atan2(2 * (gw.hips.x * gw.hips.z + gw.hips.w * gw.hips.y), 1 - 2 * (gw.hips.x ** 2 + gw.hips.y ** 2)))) * .6; yq.setFromAxisAngle(EY, gier);
    kq.copy(yq).multiply(q1.setFromAxisAngle(EX, p[0] * GR)); G.hips.quaternion.slerp(kq, w); q1.copy(G.hips.quaternion).invert(); G.spine001.quaternion.slerp(kq.copy(q1).multiply(gw.spine001), w * .6);
    kr.copy(G.hips.quaternion).multiply(G.spine001.quaternion).invert(); G.spine002.quaternion.slerp(kq.copy(kr).multiply(gw.spine002), w);   // ab hier steht der Rumpf wieder wie im Clip
    G.hips.position.y += (Math.max(G.hips.position.y, pos.hips.y + .02) - G.hips.position.y) * w; G.hips.position.x *= 1 - w * .5; G.hips.position.z += (Math.min(G.hips.position.z, .16) - G.hips.position.z) * w;
    for (const s of ['L', 'R']) { const h = s === v ? 1 : 3, z = s === 'L' ? 1 : -1; kq.copy(yq).multiply(q1.setFromAxisAngle(EZ, z * p[5] * GR)).multiply(q2.setFromAxisAngle(EX, -p[h] * GR)); G['thigh' + s].quaternion.slerp(kr.copy(G.hips.quaternion).invert().multiply(kq), w); G['shin' + s].quaternion.slerp(q1.setFromAxisAngle(EX, p[h + 1] * GR), w); G['foot' + s].quaternion.slerp(q1.setFromAxisAngle(EX, p[6] * GR), w); }
  };
  /** Arme im Flug: um die Längsachse des Körpers heben (+) oder senken, beide Seiten gleich */
  F.arme = (a, vor = 0) => { if (Math.abs(a) + Math.abs(vor) < .002) return; root.updateMatrixWorld(true); root.getWorldQuaternion(q2); for (const [n, z] of [['upper_armL', 1], ['upper_armR', -1]]) { const b = G[n]; if (!b) continue; b.parent.getWorldQuaternion(q1).premultiply(kq.copy(q2).invert()); kr.setFromAxisAngle(EZ, a * z).multiply(yq.setFromAxisAngle(EX, vor)); b.quaternion.premultiply(q1.clone().invert().multiply(kr).multiply(q1)); } };
  /** Stehende Füße an der Welt festhalten, solange sie den Boden berühren und die Figur sich nicht weit entfernt */
  const fest = { L: null, R: null }; F.stand = (boden, an) => {
    if (!an) { fest.L = fest.R = null; return; } root.updateMatrixWorld(true);
    for (const s of ['L', 'R']) { const [H, K, X, E, Q, R] = kp, o = G['thigh' + s], k = G['shin' + s], f = G['foot' + s]; f.getWorldPosition(X); const hoch = X.y - boden - pos['foot' + s].y * root.scale.y; if (hoch > .09) { fest[s] = null; continue; } fest[s] ||= X.clone(); if (Math.hypot(fest[s].x - X.x, fest[s].z - X.z) > .42) { fest[s].lerp(X, .35); }
      E.set(fest[s].x, X.y, fest[s].z); o.getWorldPosition(H); k.getWorldPosition(K); const l1 = H.distanceTo(K), l2 = K.distanceTo(X), n = Q.copy(E).sub(H); const d = Math.min(n.length(), (l1 + l2) * .995); n.normalize(); const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), p = R.copy(K).sub(H); p.addScaledVector(n, -p.dot(n)).normalize(); const knie = p.multiplyScalar(Math.sqrt(Math.max(0, l1 * l1 - x * x))).addScaledVector(n, x).add(H), fuss = kv.copy(H).addScaledVector(n, d);
      f.getWorldQuaternion(kr); const fq = kr.clone(); for (const [b, kind, zielp] of [[o, k, knie], [k, f, fuss]]) { b.getWorldPosition(H); kind.getWorldPosition(K); q1.setFromUnitVectors(K.sub(H).normalize(), kw.copy(zielp).sub(H).normalize()); b.getWorldQuaternion(kq).premultiply(q1); b.parent.getWorldQuaternion(kr).invert(); b.quaternion.copy(kr.multiply(kq)); b.updateMatrixWorld(true); }
      f.parent.getWorldQuaternion(kr).invert(); f.quaternion.copy(kr.multiply(fq)); f.updateMatrixWorld(true); }
  };
  /** Gegenstand an die Hand: gleiche Lage wie am Mannequin */
  F.halte = (n, ding, versatz) => { const g = new THREE.Group(); g.quaternion.copy(ausr[n]).invert().multiply(rq[n]); if (versatz) g.position.copy(versatz); G[n].add(g); g.add(ding); return g; };
  F.spiel(o.start || 'Idle_Loop', { fade: 0 }); return F;
}

/** Stehende Figur ohne Skelett (Marktleute, Tiere): atmet leicht im Shader */
export function stehend(name, plaetze) {
  const D = DATEN[name], m = new THREE.MeshStandardMaterial({ map: D.map, normalMap: D.nor, roughness: .92, metalness: 0, envMapIntensity: 1 }), zeit = { value: 0 };
  m.onBeforeCompile = sh => { sh.uniforms.zeit = zeit; sh.vertexShader = 'uniform float zeit;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    {float ph=instanceMatrix[3].x*2.1+instanceMatrix[3].z,h=clamp(position.y/${D.k.hoehe.toFixed(2)},0.,1.);transformed.x+=sin(zeit*.7+ph)*.022*h*h;transformed.z+=sin(zeit*.53+ph*1.7)*.03*h*h;transformed.y+=sin(zeit*1.6+ph)*.006*h;}`); };
  const n = new THREE.InstancedMesh(D.g, m, plaetze.length), o = new THREE.Object3D(); plaetze.forEach(([x, y, z, r, s = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); n.setMatrixAt(i, o.matrix); n.setColorAt(i, new THREE.Color().setHSL(.07, .12, .62 + (i * 37 % 30) / 100)); });
  n.castShadow = n.receiveShadow = true; n.computeBoundingSphere(); n.userData.zeit = zeit; return n;
}
