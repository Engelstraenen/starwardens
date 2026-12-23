// Figuren: eigenes Netz aus den Bibel-Tafeln, bewegt vom CC0-Mannequin (Quaternius).
// Das Mannequin bleibt unsichtbar und liefert nur Drehungen, die Maße kommen aus der Figur selbst.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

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
export async function ladeFigur(name) {
  const [k, b, map] = await Promise.all([fetch(`assets/models/${name}.json`).then(r => r.json()), fetch(`assets/models/${name}.bin`).then(r => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(`assets/tex/${name}.webp`)]);
  map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 8;
  const T = Object.fromEntries(k.teile.map(([n, o, l]) => [n, [o, l]]));
  const A = (n, C) => new C(b, T[n][0], T[n][1]), g = new THREE.BufferGeometry();
  // Positionen auf Meter bringen, damit Skelett und Netz dieselben Einheiten haben
  const pi = A('position', Int16Array), pf = new Float32Array(pi.length); for (let i = 0; i < pi.length; i++) pf[i] = pi[i] / 32767 * k.mass;
  g.setAttribute('position', new THREE.BufferAttribute(pf, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(A('uv', Uint16Array), 2, true));
  g.setAttribute('normal', new THREE.BufferAttribute(A('normal', Int8Array), 3, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(A('gelenk', Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(A('gewicht', Uint8Array), 4, true));
  g.setIndex(new THREE.BufferAttribute(A('index', Uint32Array), 1)); g.computeBoundingSphere();
  return DATEN[name] = { k, g, map };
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
  const stoff = new THREE.MeshStandardMaterial(Object.assign({ map: D.map, roughness: .62, metalness: .25, envMapIntensity: 1.25, emissive: 0xffffff, emissiveMap: D.map, emissiveIntensity: .07 }, o.stoff));
  // Große Mechs: Kratzer, Rostporen und Staub im Meterbereich, sonst wirkt die Textur aus der Nähe weich
  if (o.detail) stoff.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vRuhe; varying vec3 vRn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRuhe = position; vRn = normal;');
    sh.fragmentShader = `varying vec3 vRuhe; varying vec3 vRn; float dKorn = .5, dRost = 0.;
      float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float r3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      ` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float grob = r3(vRuhe*1.7), fein = r3(vRuhe*9.), poren = r3(vRuhe*31.), kr = r3(vRuhe*vec3(46.,3.,46.)); dKorn = fein*.45+poren*.3+kr*.25; dRost = smoothstep(.56,.8,grob*.55+fein*.3+poren*.25);
        diffuseColor.rgb *= .62+dKorn*.8; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16,.075,.04)*(.5+poren), dRost*.55); diffuseColor.rgb += vec3(.05,.047,.043)*smoothstep(.72,.8,kr); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor+(dKorn-.5)*.7+dRost*.3,.2,1.);');
  };
  // Trefferblitz: für zwei, drei Bilder harte Silhouette, Lichtseite gleißend weiß, Schattenseite schwarz
  const blitz = { value: 0 }, vorher = o.detail ? stoff.onBeforeCompile : null; stoff.onBeforeCompile = sh => { vorher?.(sh); sh.uniforms.uBlitz = blitz; sh.fragmentShader = 'uniform float uBlitz;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `if(uBlitz>.004){float lk=dot(normal,normalize(vec3(-.45,.5,.62)));float hl=smoothstep(.6,.68,lk+(dot(diffuseColor.rgb,vec3(.33))-.12)*1.1);outgoingLight=mix(outgoingLight,mix(vec3(.004),vec3(1.25,1.2,1.12),hl),uBlitz);}
#include <opaque_fragment>`); }; stoff.customProgramCacheKey = () => 'figur-' + name + (o.detail ? 'D' : '');
  const netz = new THREE.SkinnedMesh(D.g, stoff); netz.castShadow = netz.receiveShadow = true; netz.frustumCulled = false; root.add(netz); root.updateMatrixWorld(true);
  netz.bind(new THREE.Skeleton(kn.map(n => G[n])), netz.matrixWorld);
  const mass = pos.hips.y / rp.hips.y, gw = {}; for (const n in G) gw[n] = new THREE.Quaternion();
  const F = { blitz, name, root, rig, mixer, netz, stoff, G, hoehe: K.hoehe, mass, akt: null, tempo: 1, B: { head: RB.head, neck: RB.neck, hips: RB.hips, chest: RB.spine003, handR: RB.handR, handL: RB.handL, uarmR: RB.upper_armR, farmR: RB.forearmR, uarmL: RB.upper_armL, farmL: RB.forearmL, thighL: RB.thighL, thighR: RB.thighR } };
  const clips = {};
  F.spiel = (n, { fade = .18, einmal = false, tempo = 1, neu = false } = {}) => {
    const a = clips[n] ||= mixer.clipAction(GLTF.animations.find(c => c.name === n)); a.timeScale = tempo;
    if (F.akt === a && !neu) return a;
    a.reset(); a.setLoop(einmal ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = einmal; a.fadeIn(fade).play(); if (F.akt && F.akt !== a) F.akt.fadeOut(fade); F.akt = a; return a;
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
  F.hatKampf = n => !!KAMPF[name]?.k.clips[n];
  F.kampf = (n, t, w = 1, beine = 1) => {
    const D = KAMPF[name], c = D?.k.clips[n]; if (!c || w <= 0) return false; const f = Math.min(1, Math.max(0, t)) * (c.n - 1), i = Math.min(c.n - 2, Math.floor(f)), u = f - i, a = (c.ab + i) * D.breite, b = a + D.breite, d = D.d;
    D.k.knochen.forEach((kn, j) => { const o = j * 4, g = beine < 1 && /thigh|shin|foot|hips/.test(kn) ? w * beine : w; kq.set(d[a + o], d[a + o + 1], d[a + o + 2], d[a + o + 3]).normalize(); kr.set(d[b + o], d[b + o + 1], d[b + o + 2], d[b + o + 3]).normalize(); G[kn].quaternion.slerp(kq.slerp(kr, u), g); });
    const o = D.k.knochen.length * 4; kv.set(d[a + o], d[a + o + 1], d[a + o + 2]).lerp(kw.set(d[b + o], d[b + o + 1], d[b + o + 2]), u).divideScalar(16000).add(pos.hips); G.hips.position.lerp(kv, w * beine); return true;
  };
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
  const D = DATEN[name], m = new THREE.MeshStandardMaterial({ map: D.map, roughness: .92, metalness: 0, envMapIntensity: 1 }), zeit = { value: 0 };
  m.onBeforeCompile = sh => { sh.uniforms.zeit = zeit; sh.vertexShader = 'uniform float zeit;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    {float ph=instanceMatrix[3].x*2.1+instanceMatrix[3].z,h=clamp(position.y/${D.k.hoehe.toFixed(2)},0.,1.);transformed.x+=sin(zeit*.7+ph)*.022*h*h;transformed.z+=sin(zeit*.53+ph*1.7)*.03*h*h;transformed.y+=sin(zeit*1.6+ph)*.006*h;}`); };
  const n = new THREE.InstancedMesh(D.g, m, plaetze.length), o = new THREE.Object3D(); plaetze.forEach(([x, y, z, r, s = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); n.setMatrixAt(i, o.matrix); n.setColorAt(i, new THREE.Color().setHSL(.07, .12, .62 + (i * 37 % 30) / 100)); });
  n.castShadow = n.receiveShadow = true; n.computeBoundingSphere(); n.userData.zeit = zeit; return n;
}
