// REALISMUS-BAUKASTEN für three.js (WebGL2, ab r182) – hängt an keinem Projekt.
// 11 Techniken: 1 Displacement · 2 Fraktalbäume · 3 Alpha-Masken · 4 prozedurale Texturen · 5 weiche Schatten (PCSS)
// 6 Ambient Occlusion (GTAO) · 7 planare Spiegelung · 8 Flow Map · 9 Partikel · 10 volumetrisches Licht · 11 Bloom
// Regeln: installSoftShadows() VOR dem ersten Rendern aufrufen, Materialien nur mit cloneMat() kopieren.
import { NACHT, PFUETZE } from '../wetter.js';
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// ---------------------------------------------------------------- Rauschen (CPU)
const fract = x => x - Math.floor(x), mix = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export function noise3(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  return mix(mix(mix(h3(X, Y, Z), h3(X + 1, Y, Z), u), mix(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), mix(mix(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), mix(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w); }
export function fbm3(x, y, z, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); n += a; a *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; } return s / n; }
// Risse: Abstand zur Zellgrenze (Worley F2−F1), 0 = im Riss
export function crack3(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const cx = X + i, cy = Y + j, cz = Z + k, dx = cx + h3(cx, cy, cz) - x, dy = cy + h3(cx + 71, cy, cz) - y, dz = cz + h3(cx, cy + 37, cz) - z, d = dx * dx + dy * dy + dz * dz; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.sqrt(b) - Math.sqrt(a); }
export const seeded = (s = 7) => () => (s = s * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- Hilfen
export function mergeGeo(list) {
  let vc = 0, ic = 0; for (const g of list) { vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(vc * 3), N = new Float32Array(vc * 3), U = new Float32Array(vc * 2), C = new Float32Array(vc * 3).fill(1), I = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic); let v = 0, k = 0;
  for (const g of list) { const a = g.attributes, n = a.position.count; P.set(a.position.array, v * 3); if (a.normal) N.set(a.normal.array, v * 3); if (a.uv) U.set(a.uv.array, v * 2); if (a.color) C.set(a.color.array, v * 3); if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.getX(i) + v; else for (let i = 0; i < n; i++) I[k++] = i + v; v += n; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('uv1', new THREE.BufferAttribute(U, 2)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
// Material.clone() verliert onBeforeCompile – diese Variante nicht
export function cloneMat(m) { const c = m.clone(); if (Object.hasOwn(m, 'onBeforeCompile')) c.onBeforeCompile = m.onBeforeCompile; if (Object.hasOwn(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey; return c; }
// mehrere Shader-Zusätze auf ein Material stapeln
export function chain(m, key, fn) {
  const old = Object.hasOwn(m, 'onBeforeCompile') ? m.onBeforeCompile : null, ok = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey : null;
  m.onBeforeCompile = (sh, r) => { if (old) old(sh, r); fn(sh, r); }; m.customProgramCacheKey = () => (ok ? ok() : '') + '|' + key; m.needsUpdate = true; return m;
}
export const canvasTexture = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// ================================================================ 1. DISPLACEMENT
// verschiebt jeden Punkt entlang der Normale: große Beulen + Schichten + eingeschnittene Risse; dunkelt Risse per Vertexfarbe ab
export function displace(g, { amp = .3, scale = .6, crack = .5, crackScale = 1.1, strata = .25, seed = 0 } = {}) {
  const P = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals(); const N = g.attributes.normal, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), sx = x + seed * 13.1, w = noise3(sx * .9, y * .9, z * .9);
    const big = fbm3(sx * scale, y * scale, z * scale, 5) - .5;
    const cr = 1 - sstep(0, .16, crack3((sx + w * .7) * crackScale, y * crackScale * .72, z * crackScale));
    const st = Math.abs(fract(y * 1.15 + w * 1.4) - .5) - .25;
    const d = amp * (big * 2 + st * strata - cr * crack * .55);
    P.setXYZ(i, x + N.getX(i) * d, y + N.getY(i) * d, z + N.getZ(i) * d);
    const k = (1 - cr * .72) * (.68 + big * .9); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = Math.max(.12, k);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); P.needsUpdate = true; g.computeVertexNormals(); return g;
}
// Fels: Ikosaeder mit verschweißten Ecken (sonst reißt die Oberfläche auf)
export function rockGeo(detail = 5, o = {}) { const s = new THREE.SphereGeometry(1, detail * 6, detail * 4); displace(s, { amp: .34, scale: 1.1, crack: .4, crackScale: 1.4, ...o }); // Naht schließen
  const P = s.attributes.position, N = s.attributes.normal, w = detail * 6 + 1; for (let j = 0; j <= detail * 4; j++) { const a = j * w, b = a + w - 1; P.setXYZ(b, P.getX(a), P.getY(a), P.getZ(a)); N.setXYZ(b, N.getX(a), N.getY(a), N.getZ(a)); } s.setAttribute('uv1', s.attributes.uv); return s; }

// ================================================================ 2. FRAKTALBÄUME
// Äste, die sich in kleinere Äste teilen; Ergebnis: je EINE Geometrie für Holz und Laub (2 Draw-Calls pro Baum bzw. Instanz-Satz)
export function fractalTree(rnd, { levels = 5, len = 2.4, r = .28, spread = .75, up = .25, split = 2, leaves = 3, leaf = .9, droop = 0, sides = 7 } = {}) {
  const wood = [], leafs = [], tips = [], V3 = THREE.Vector3, R = (a, b) => a + rnd() * (b - a);
  const branch = (a, dir, L, r0, d) => {
    const end = a.clone().addScaledVector(dir, L), mid = a.clone().lerp(end, .5).add(new V3(R(-.12, .12), R(-.05, .1), R(-.12, .12)).multiplyScalar(L)), sg = d > levels - 2 ? 5 : 3, sd = Math.max(3, sides - (levels - d));
    const c = new THREE.QuadraticBezierCurve3(a, mid, end), g = new THREE.TubeGeometry(c, sg, 1, sd, false), P = g.attributes.position, U = g.attributes.uv, r1 = r0 * .64;
    for (let i = 0; i < P.count; i++) { const t = Math.floor(i / (sd + 1)) / sg, q = c.getPointAt(t); let rr = mix(r0, r1, t); if (d === levels) rr *= 1 + 1.1 * Math.pow(1 - t, 5) * (1 + .35 * Math.sin(i % (sd + 1) / sd * 12.566)); P.setXYZ(i, q.x + (P.getX(i) - q.x) * rr, q.y + (P.getY(i) - q.y) * rr, q.z + (P.getZ(i) - q.z) * rr); U.setXY(i, U.getX(i) * L * .8, U.getY(i) * Math.max(1, Math.round(r0 * 9))); }
    g.computeVertexNormals(); wood.push(g);
    if (d <= 1) { tips.push(end); return; }
    if (d <= 2) tips.push(mid.clone());
    const n = split + (rnd() < .45 ? 1 : 0), off = rnd() * 6.28;
    for (let i = 0; i < n; i++) { const an = off + i / n * 6.283 + R(-.4, .4), nd = dir.clone().multiplyScalar(1).add(new V3(Math.cos(an) * spread, R(-.1, up) - droop * (levels - d) * .22, Math.sin(an) * spread)).normalize(); branch(end.clone().lerp(mid, i === 0 ? 0 : R(0, .25)), nd, L * R(.62, .82), r1 * (i ? .82 : 1), d - 1); }
  };
  branch(new V3(0, -.25, 0), new V3(R(-.12, .12), 1, R(-.12, .12)).normalize(), len, r, levels);
  if (leaves) {
    const ctr = new V3(); tips.forEach(t => ctr.add(t)); ctr.multiplyScalar(1 / tips.length); ctr.y -= len * .4;
    for (const t of tips) for (let k = 0; k < leaves; k++) { const s = leaf * R(.7, 1.25), g = new THREE.PlaneGeometry(s, s, 1, 1); g.rotateX(R(-.9, .9)); g.rotateZ(R(-3, 3)); g.rotateY(R(0, 6.28)); const o = new V3(R(-.4, .4), R(-.3, .35), R(-.4, .4)).multiplyScalar(leaf).add(t); g.translate(o.x, o.y, o.z);
      // Normalen zeigen von der Kronenmitte weg → die Krone wirkt als weiches Volumen statt als Papierschnipsel
      const n = o.clone().sub(ctr).normalize(), N = g.attributes.normal, C = new Float32Array(12), b = R(.6, 1.1) * (.65 + .35 * Math.max(0, n.y)); for (let i = 0; i < 4; i++) { N.setXYZ(i, n.x, n.y, n.z); C[i * 3] = b * R(.9, 1.15); C[i * 3 + 1] = b; C[i * 3 + 2] = b * .9; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); leafs.push(g); }
  }
  return { wood: mergeGeo(wood), leaves: leafs.length ? mergeGeo(leafs) : null, tips };
}

// ================================================================ 3. ALPHA-MASKEN (Blätter, Farne, Ranken aus flachen Karten)
const leafShape = (g, L, W, c0, c1) => { const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .4, -W, L, 0); g.quadraticCurveTo(L * .4, W, 0, 0); g.fill(); g.strokeStyle = 'rgba(210,235,170,.3)'; g.lineWidth = Math.max(.7, W * .1); g.beginPath(); g.moveTo(0, 0); g.lineTo(L * .92, 0); g.stroke(); };
// Farben außerhalb der Maske auf Blattgrün setzen, damit Mipmaps keine dunklen Säume bilden
const bleed = (g, w, h, rgb) => { const d = g.getImageData(0, 0, w, h), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { a[i] = rgb[0]; a[i + 1] = rgb[1]; a[i + 2] = rgb[2]; a[i + 3] = 1; } g.putImageData(d, 0, 0); };
export function leafClusterTex({ hue = 105, sat = 38, light = 27, size = 256, n = 26, long = 1 } = {}) { return canvasTexture(size, size, (g, w, h) => {
  g.strokeStyle = `hsl(${hue - 60},25%,16%)`; g.lineWidth = w * .012; for (let i = 0; i < 5; i++) { const a = i * 1.256 + .3; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w * .38, h / 2 + Math.sin(a) * h * .38); g.stroke(); }
  for (let i = 0; i < n; i++) { const a = i * 2.399, r = Math.sqrt(i / n) * w * .33, l = light * (.65 + Math.random() * .75), H = hue + (Math.random() - .5) * 26; g.save(); g.translate(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); g.rotate(a + (Math.random() - .5) * 1.3); leafShape(g, w * .2 * long * (.8 + Math.random() * .5), w * .055, `hsl(${H},${sat}%,${l * .7}%)`, `hsl(${H - 10},${sat + 8}%,${l * 1.25}%)`); g.restore(); }
  bleed(g, w, h, [40, 62, 30]); }); }
export function fernTex({ hue = 108, sat = 42, light = 28 } = {}) { return canvasTexture(256, 512, (g, w, h) => {
  g.strokeStyle = `hsl(${hue - 40},30%,18%)`; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 6); g.stroke();
  for (let i = 0; i < 34; i++) { const t = i / 34, y = h - 24 - t * (h - 34), L = w * .48 * Math.sin(Math.min(1, t * 1.25 + .28) * Math.PI * .5) * (1 - Math.pow(t, 2.2)) + 5; for (const s of [-1, 1]) { g.save(); g.translate(w / 2, y); g.scale(s, 1); g.rotate(-.42 - t * .45); const l = light * (.75 + Math.random() * .45 + t * .25); leafShape(g, L, 9 * (1 - t * .55), `hsl(${hue},${sat}%,${l * .62}%)`, `hsl(${hue - 12},${sat + 8}%,${l * 1.3}%)`); g.restore(); } }
  bleed(g, w, h, [36, 60, 28]); }); }
export function vineTex({ hue = 112, sat = 36, light = 24 } = {}) { const t = canvasTexture(128, 512, (g, w, h) => {
  for (let v = 0; v < 3; v++) { const x0 = w * (.25 + v * .25), end = h * (.55 + Math.random() * .45); g.strokeStyle = 'hsl(60,20%,13%)'; g.lineWidth = 3; g.beginPath(); const X = y => x0 + Math.sin(y * .02 + v * 2) * 9; g.moveTo(X(0), 0); for (let y = 0; y < end; y += 8) g.lineTo(X(y), y); g.stroke();
    for (let y = 4; y < end; y += 11) for (const s of [-1, 1]) { g.save(); g.translate(X(y), y); g.rotate(Math.PI / 2 - s * (.9 + Math.random() * .5)); const l = light * (.7 + Math.random() * .7); leafShape(g, 20 + Math.random() * 14, 7, `hsl(${hue},${sat}%,${l * .7}%)`, `hsl(${hue - 14},${sat + 6}%,${l * 1.3}%)`); g.restore(); } }
  bleed(g, w, h, [34, 54, 28]); }); return t; }
// Farnbusch: gebogene Wedel im Kreis
export function fernGeo(rnd = Math.random, n = 9, w = .44) { const parts = []; for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(w, 1, 2, 6); g.translate(0, .5, 0); const P = g.attributes.position, lift = .55 + rnd() * .5, L = .8 + rnd() * .4; for (let k = 0; k < P.count; k++) { const y = P.getY(k), x = P.getX(k); P.setZ(k, y * L * .95); P.setY(k, (y * lift - y * y * lift * .72) * 1.25 - Math.abs(x) * .22); } g.computeVertexNormals(); g.rotateY(i / n * 6.283 + rnd() * .4); const N = g.attributes.normal; for (let k = 0; k < N.count; k++) { const nx = N.getX(k) * .4, nz = N.getZ(k) * .4; N.setXYZ(k, nx, .9, nz); } parts.push(g); } return mergeGeo(parts); }
export const WIND = { time: { value: 0 }, amp: { value: 1 } };
// Laub-Material: Alpha-Test + Wind + Gegenlicht (Blätter leuchten, wenn Licht von hinten kommt)
export function foliageMat(map, { wind = .1, color = 0xffffff, alphaTest = .38, hang = false, glow = .22, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest, side: THREE.DoubleSide, roughness: .62, envMapIntensity: .5, vertexColors: true, color, ...o });
  return chain(m, `fol${wind}${hang}${glow}`, sh => { sh.uniforms.kT = WIND.time; sh.uniforms.kAmp = WIND.amp;
    sh.vertexShader = 'uniform float kT,kAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 kw0=vec4(position,1.);\n#ifdef USE_INSTANCING\nkw0=instanceMatrix*kw0;\n#endif\nkw0=modelMatrix*kw0;
      float kph=kw0.x*.55+kw0.z*.4,kk=${hang ? '(1.-uv.y)' : 'min(1.,max(position.y,0.))'}*${wind.toFixed(3)}*kAmp;
      transformed.x+=(sin(kT*1.5+kph)*.7+sin(kT*3.9+kph*2.3+position.y)*.3)*kk;transformed.z+=(cos(kT*1.2+kph*1.3)*.5+sin(kT*4.4+kph*3.)*.2)*kk;`);
    // beidseitige Karten sollen ihre Volumen-Normale behalten
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
      .replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*reflectedLight.directDiffuse*${glow.toFixed(2)};\n#include <opaque_fragment>`); });
}

// ================================================================ 4. PROZEDURALE TEXTUREN
// kachelbares Rauschen: R = fbm, GB = Gefälle (für Wellen/Unebenheit), A = feines Korn
let NT = null;
export function noiseTex() {
  if (NT) return NT; const S = 256, H = new Float32Array(S * S), D = new Uint8Array(S * S * 4);
  const tn = (x, y, p) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (i, j) => h3((X + i) % p, (Y + j) % p, p); return mix(mix(g(0, 0), g(1, 0), u), mix(g(0, 1), g(1, 1), u), v); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0, a = .5; for (let p = 8; p <= 128; p *= 2) { s += a * tn(x / S * p, y / S * p, p); a *= .5; } H[y * S + x] = s / .97; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, h = H[y * S + x], dx = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], dy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x]; D[i] = sstep(.2, .8, h) * 255; D[i + 1] = Math.max(0, Math.min(255, 128 + dx * 900)); D[i + 2] = Math.max(0, Math.min(255, 128 + dy * 900)); D[i + 3] = h3(x, y, 5) * 255; }
  NT = new THREE.DataTexture(D, S, S); NT.wrapS = NT.wrapT = THREE.RepeatWrapping; NT.magFilter = THREE.LinearFilter; NT.minFilter = THREE.LinearMipmapLinearFilter; NT.generateMipmaps = true; NT.needsUpdate = true; return NT;
}
// fertige Oberflächen aus Code (Farbe + Normalen + Rauheit): 'wood' | 'bark' | 'rock' | 'moss' | 'cloth' | 'metal' | 'leather'
const PROC = {
  wood: { n: 2.2, h: (u, v, f) => { const g = f(u * 2, v * 22, 1); return .5 + .5 * Math.sin((u * 5 + g * 1.7) * 6.283) * .55 + (f(u * 60, v * 3, 2) - .5) * .5; }, c: [[46, 27, 15], [122, 80, 46]], r: [.55, .85] },
  bark: { n: 4, h: (u, v, f) => { const w = f(u * 5, v * 5, 1); return Math.pow(Math.abs(Math.sin((u * 9 + w * 1.3) * Math.PI)), .55) * .75 + f(u * 24, v * 12, 2) * .3; }, c: [[24, 18, 13], [112, 92, 70]], r: [.8, .98] },
  rock: { n: 3, h: (u, v, f) => f(u * 6, v * 6, 1) * .6 + Math.abs(f(u * 14, v * 14, 2) - .5) * .9, c: [[46, 46, 42], [138, 134, 122]], r: [.7, .95] },
  moss: { n: 3.4, h: (u, v, f) => f(u * 10, v * 10, 1) * .5 + f(u * 50, v * 50, 2) * .5, c: [[20, 34, 10], [104, 132, 48]], r: [.9, 1] },
  cloth: { n: 1.6, h: (u, v, f) => .5 + .25 * Math.sin(u * 64 * 6.283) * (Math.sin(v * 32 * 6.283) > 0 ? 1 : -.4) + .25 * Math.sin(v * 64 * 6.283) + (f(u * 8, v * 8, 1) - .5) * .35, c: [[150, 148, 142], [228, 226, 220]], r: [.8, .98] },
  metal: { n: .7, h: (u, v, f) => f(u * 3, v * 90, 1) * .6 + f(u * 12, v * 12, 2) * .4, c: [[150, 152, 156], [222, 226, 230]], r: [.18, .5] },
  leather: { n: 2, h: (u, v, f) => 1 - Math.abs(f(u * 26, v * 26, 1) - .5) * 2.2, c: [[96, 70, 52], [168, 128, 98]], r: [.45, .75] },
};
const PC = {};
export function proceduralMaps(kind, size = 256) {
  if (PC[kind]) return PC[kind]; const K = PROC[kind], S = size, H = new Float32Array(S * S), n2 = (x, y, s) => { const a = noise3(x, y, s * 9.7), b = noise3(x * 2.1, y * 2.1, s * 5.3); return a * .65 + b * .35; };
  // nahtlos: Ränder werden mit der verschobenen Kopie überblendet
  const smp = (u, v) => K.h(u, v, n2), bl = 1 / 8;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, a = u > 1 - bl ? (u - 1 + bl) / bl : 0, b = v > 1 - bl ? (v - 1 + bl) / bl : 0; let h = smp(u, v); if (a) h = mix(h, smp(u - 1, v), a); if (b) h = mix(h, a ? mix(smp(u, v - 1), smp(u - 1, v - 1), a) : smp(u, v - 1), b); H[y * S + x] = Math.max(0, Math.min(1, h)); }
  const mk = (fn, srgb) => { const D = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, c = fn(H[i], x, y); D.set([c[0], c[1], c[2], 255], i * 4); } const t = new THREE.DataTexture(D, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const at = (x, y) => H[((y + S) % S) * S + (x + S) % S];
  return PC[kind] = { map: mk(h => K.c[0].map((a, i) => mix(a, K.c[1][i], h)), true), normalMap: mk((h, x, y) => { const dx = (at(x - 1, y) - at(x + 1, y)) * K.n, dy = (at(x, y - 1) - at(x, y + 1)) * K.n, l = Math.hypot(dx, dy, 1); return [(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; }), roughnessMap: mk(h => { const r = mix(K.r[1], K.r[0], h) * 255; return [255, r, 0]; }) };
}
export const proceduralMat = (kind, o = {}) => new THREE.MeshStandardMaterial({ ...proceduralMaps(kind), metalness: kind === 'metal' ? 1 : 0, ...o });

// Oberflächen-Veredelung für JEDES MeshStandardMaterial: Moos auf Oberseiten, Nässe, Schmutz am Saum, Stoffgewebe, Abnutzung,
// Pfützen mit Echtzeit-Spiegelung (refl = Uniforms der Spiegelung). Räumlich statt über UVs → passt auf jedes Modell.
export const WET = { value: 1 }, KTIME = WIND.time;
export function enhance(m, { moss = 0, mossCol = 0x34451f, wet = 0, weave = 0, grime = 0, wear = 0, vary = .25, refl = null, puddle = 0, local = false } = {}) {
  if (!m || !m.isMeshStandardMaterial || (m.userData.kEnh && Object.hasOwn(m, 'onBeforeCompile'))) return m; m.userData.kEnh = 1;
  const mc = new THREE.Color(mossCol), f = v => v.toFixed(3);
  return chain(m, ['enh', moss, mossCol, wet, weave, grime, wear, vary, !!refl, puddle, local].join(','), sh => {
    sh.uniforms.kNoise = { value: noiseTex() }; sh.uniforms.kWet = WET; if (puddle) sh.uniforms.kTime = KTIME; if (refl) { sh.uniforms.rTex = refl.rTex; sh.uniforms.rMat = refl.rMat; sh.uniforms.rOn = refl.rOn; }
    sh.vertexShader = (refl ? 'uniform mat4 rMat;varying vec4 kRefl;' : '') + 'varying vec3 kWP,kLP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 kw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nkw=instanceMatrix*kw;\n#endif\nkw=modelMatrix*kw;kWP=kw.xyz;kLP=${local ? 'position' : 'kw.xyz'};${refl ? 'kRefl=rMat*kw;' : ''}`);
    sh.fragmentShader = `uniform sampler2D kNoise;uniform float kWet;varying vec3 kWP,kLP;${puddle ? 'uniform float kTime;float kPud=0.;' : ''}${refl ? 'uniform sampler2D rTex;uniform float rOn;varying vec4 kRefl;vec2 kOff=vec2(0.);' : ''}
      vec4 kN(vec3 p){return mix(texture2D(kNoise,p.xz+p.y*.31),texture2D(kNoise,p.xy*.97+p.z*.27+.37),.5);}
      vec3 kBump(vec3 P,vec3 n,float h,float a){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-a*g+1e-9);}
      ` + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec3 kUp=inverseTransformDirection(normal,viewMatrix);
        float n1=kN(kLP*${local ? '.9' : '.11'}).r,n2=kN(kLP*${local ? '4.' : '.53'}).r;
        diffuseColor.rgb*=1.+(n1-.5)*${f(vary * 1.6)}+(n2-.5)*${f(vary)};
        ${moss ? `float mo=smoothstep(.42,.72,kUp.y*.62+n1*.55+n2*.3-${f(.62 - moss * .5)})*${f(Math.min(1, moss * 1.4))};
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${f(mc.r)},${f(mc.g)},${f(mc.b)})*(.35+n2*1.35),mo);roughnessFactor=mix(roughnessFactor,.96,mo);normal=normalize(mix(normal,kBump(-vViewPosition,normal,n2*.12,1.),mo*.8));` : 'float mo=0.;'}
        ${weave ? `{vec2 wv=vec2(kLP.x+kLP.z,kLP.y)*${f(weave)};float fw=max(fwidth(wv.x),fwidth(wv.y));float k=1.-smoothstep(.12,.5,fw);if(k>.01){float hh=sin(wv.x*6.283)*sin(wv.y*6.283);diffuseColor.rgb*=1.+hh*.16*k;normal=kBump(-vViewPosition,normal,hh*.0011,k);}}` : ''}
        ${grime ? `{float gr=smoothstep(.95,.05,kLP.y)*(.4+n2*.9)*${f(grime)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.021,.014),clamp(gr,0.,.85));roughnessFactor=mix(roughnessFactor,.9,gr*.6);}` : ''}
        ${wear ? `{float sc=smoothstep(.62,.8,kN(vec3(kLP.x*.7,kLP.y*.7,kLP.z*9.)).r);roughnessFactor=clamp(roughnessFactor+(n2-.5)*${f(wear)}+sc*.22*${f(wear)},.06,1.);diffuseColor.rgb*=1.-smoothstep(.62,.9,n2)*${f(wear * .55)};}` : ''}
        ${wet ? `{float we=kWet*${f(wet)}*(.3+.7*smoothstep(.1,.85,kUp.y))*smoothstep(.2,.62,n1*.6+n2*.5)*(1.-mo*.7);diffuseColor.rgb*=1.-.42*we;roughnessFactor=mix(roughnessFactor,.14,we*.82);}` : ''}
        ${puddle ? `{float pz=kN(vec3(kWP.x,0.,kWP.z)*.043).r+(n2-.5)*.12;kPud=smoothstep(${f(.72 - puddle * .2)},${f(.79 - puddle * .2)},pz)*smoothstep(.8,.96,kUp.y)*kWet;
          float da=smoothstep(${f(.6 - puddle * .2)},${f(.76 - puddle * .2)},pz)*kWet;diffuseColor.rgb*=1.-.5*da;roughnessFactor=mix(roughnessFactor,.32,da*.6);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.22,kPud);roughnessFactor=mix(roughnessFactor,.24,kPud);
          vec2 rp=kWP.xz*2.1,rc=floor(rp),rf=fract(rp)-.5;float hs=fract(sin(dot(rc,vec2(127.1,311.7)))*43758.5),ph=fract(kTime*.95+hs);vec2 rd=rf-(vec2(fract(hs*7.),fract(hs*13.))-.5)*.5;float dd=length(rd),rr=sin((dd-ph*.45)*55.)*smoothstep(.09,0.,abs(dd-ph*.45))*(1.-ph);
          vec3 un=normalize((viewMatrix*vec4(rd.x*rr*1.4,1.,rd.y*rr*1.4,0.)).xyz);normal=normalize(mix(normal,un,kPud));${refl ? 'kOff=rd*rr*.05+(kN(vec3(kWP.x,kTime*.05,kWP.z)*.4).gb-.5)*.012;' : ''}}` : ''}
      }`);
    if (refl) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{vec4 kc=kRefl;kc.xy+=kOff*kc.w;float fr=.28+.72*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=texture2DProj(rTex,kc).rgb*rOn*fr*kPud;}\n#include <opaque_fragment>`);
  });
}

// ================================================================ 5. WEICHE SCHATTEN (PCSS)
// Schatten sind am Fuß scharf und werden mit Abstand weicher. Ersetzt den Shadow-Code aller Materialien.
export function installSoftShadows(renderer, { blockers = 8, samples = 14 } = {}) {
  let s = THREE.ShaderChunk.shadowmap_pars_fragment; const i = s.lastIndexOf('float getShadow( sampler2D shadowMap'), end = s.indexOf('return mix( 1.0, shadow, shadowIntensity );', i); if (i < 0 || end < 0) return false;
  const body = `float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    float shadow = 1.0; vec3 c = shadowCoord.xyz / shadowCoord.w; vec3 dx = dFdx( c ), dy = dFdy( c ); c.z += shadowBias;
    float det = dx.x * dy.y - dx.y * dy.x; vec2 gz = abs( det ) > 1e-12 ? clamp( vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det, -1.6, 1.6 ) : vec2( 0. );
    if ( c.x > 0. && c.x < 1. && c.y > 0. && c.y < 1. && c.z < 1. ) {
      float ph = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) * 6.2831853, sr = shadowRadius * .0025, bz = 0., bn = 0.;
      for ( int i = 0; i < ${blockers}; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / ${blockers}. ), t = float( i ) * 2.3999632 + ph; vec2 o = vec2( cos( t ), sin( t ) ) * r * sr; float d = texture2D( shadowMap, c.xy + o ).r; if ( d < c.z + min( 0., dot( o, gz ) ) - .0002 ) { bz += d; bn += 1.; } }
      if ( bn > .5 ) { float pen = clamp( ( c.z - bz / bn ) * shadowRadius * .06, 1.1 / shadowMapSize.x, sr ); shadow = 0.;
        for ( int i = 0; i < ${samples}; i ++ ) { float r = sqrt( ( float( i ) + .5 ) / ${samples}. ), t = float( i ) * 2.3999632 + ph; vec2 o = vec2( cos( t ), sin( t ) ) * r * pen; shadow += step( c.z + min( 0., dot( o, gz ) ), texture2D( shadowMap, c.xy + o ).r ); }
        shadow /= ${samples}.; }
    }
    `;
  THREE.ShaderChunk.shadowmap_pars_fragment = s.slice(0, i) + body + s.slice(end); renderer.shadowMap.type = THREE.BasicShadowMap; return true;
}

// ================================================================ 6 + 10. ATMOSPHÄRE: GTAO + volumetrisches Licht in EINEM halbaufgelösten Durchgang
// Direkt nach dem RenderPass einhängen. sun = DirectionalLight mit Schatten → Lichtstrahlen im Dunst; lights() = Punktlichter mit Lichthof.
/** Wucht eines Treffers: x, y = Bildpunkt des Einschlags (0..1), z = Stärke der Unschärfe zum Einschlag hin */
export const WUCHT = { value: new THREE.Vector3(.5, .5, 0) };
export class AtmospherePass extends Pass {
  constructor(composer, camera, sun, { scale = .5, steps = 12, slices = 2, aoSteps = 4, radius = .9, maxLights = 6, height = 3.5, noise = true, spiegel = 16 } = {}) {
    super(); this.cam = camera; this.sun = sun; this.scale = scale; this.maxLights = maxLights; this.lights = []; this.sz = new THREE.Vector2();
    for (const rt of [composer.renderTarget1, composer.renderTarget2]) { rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter; }
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
    this.u = { tD: { value: null }, tS: { value: null }, tN: { value: noiseTex() }, px: { value: new THREE.Vector2() }, iP: { value: new THREE.Matrix4() }, cW: { value: new THREE.Matrix4() }, sM: { value: new THREE.Matrix4() }, sDir: { value: new THREE.Vector3() }, sCol: { value: new THREE.Color(.5, .62, .7) }, haze: { value: 1 }, glow: { value: 1 }, t: WIND.time, rad: { value: radius }, pr: { value: 1 }, hasS: { value: 0 },
      lP: { value: Array.from({ length: maxLights }, () => new THREE.Vector4()) }, lC: { value: Array.from({ length: maxLights }, () => new THREE.Vector3()) } };
    this.calc = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `
      uniform sampler2D tD,tS,tN;uniform vec2 px;uniform mat4 iP,cW,sM;uniform vec3 sDir,sCol;uniform float haze,glow,t,rad,pr,hasS;uniform vec4 lP[${maxLights}];uniform vec3 lC[${maxLights}];varying vec2 vUv;
      vec3 vp(vec2 u){u+=px*.25;vec4 p=iP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}
      void main(){
        float dz=texture2D(tD,vUv+px*.25).r;vec3 P=vp(vUv);vec2 g3=mod(floor(gl_FragCoord.xy),3.);float ign=(mod((g3.x+3.*g3.y)*4.,9.)+.5)/9.,ig2=fract(ign*7.13+.31);
        // --- GTAO: Horizontwinkel in ${slices} Schnittebenen ---
        float ao=1.;
        if(dz<.99999){
          vec3 xr=vp(vUv+vec2(px.x,0.))-P,xl=P-vp(vUv-vec2(px.x,0.)),yu=vp(vUv+vec2(0.,px.y))-P,yd=P-vp(vUv-vec2(0.,px.y));
          vec3 N=normalize(cross(abs(xr.z)<abs(xl.z)?xr:xl,abs(yu.z)<abs(yd.z)?yu:yd)),V=normalize(-P);float R=min(rad*pr/-P.z,.12),vis=0.;
          for(int s=0;s<${slices};s++){float a=(float(s)+ign)*3.14159265/${slices}.;vec2 om=vec2(cos(a),sin(a));vec3 D=vec3(om,0.),oD=D-dot(D,V)*V,ax=normalize(cross(D,V)),pn=N-ax*dot(N,ax);float pl=max(length(pn),1e-4),cn=clamp(dot(pn,V)/pl,0.,1.),n=sign(dot(oD,pn))*acos(cn);vec2 hc=vec2(-1.);
            for(int j=0;j<${aoSteps};j++){float q=(float(j)+.3+ig2*.7)/${aoSteps}.;vec2 o=om*R*q*q*vec2(px.x/px.y,1.);
              vec3 d1=vp(vUv+o)-P,d2=vp(vUv-o)-P;float l1=length(d1),l2=length(d2);
              hc.x=max(hc.x,mix(-1.,dot(d1/l1,V),clamp(1.3-l1/rad,0.,1.)));hc.y=max(hc.y,mix(-1.,dot(d2/l2,V),clamp(1.3-l2/rad,0.,1.)));}
            float h1=n+min(acos(clamp(hc.x,-1.,1.))-n,1.5708),h0=n+max(-acos(clamp(hc.y,-1.,1.))-n,-1.5708);
            vis+=pl*.25*(-cos(2.*h1-n)+cn+2.*h1*sin(n)-cos(2.*h0-n)+cn+2.*h0*sin(n));}
          ao=clamp(vis/${slices}.,0.,1.);ao=pow(ao,1.35);}
        // --- Lichtstrahlen: Schattenkarte entlang des Sehstrahls abtasten ---
        vec3 ro=cW[3].xyz,wp=(cW*vec4(P,1.)).xyz,rd=wp-ro;float L=length(rd);rd/=L;L=min(L,70.);vec3 sc=vec3(0.);
        float t0=rd.y<-.01?max(0.,(ro.y-${height.toFixed(1)}*2.)/-rd.y):0.;t0=min(t0,L);float sl=(L-t0)/${steps}.,f=0.;
        if(haze>0.){for(int i=0;i<${steps};i++){vec3 q=ro+rd*(t0+(float(i)+ign)*sl);float de=exp(-max(q.y,0.)/${height.toFixed(1)})*${noise ? '(.35+1.3*texture2D(tN,q.xz*.028+vec2(t*.006,q.y*.03+t*.004)).r)' : '1.'},li=1.;
          if(hasS>.5){vec3 c=(sM*vec4(q,1.)).xyz;if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)li=step(c.z-.001,texture2D(tS,c.xy).r);}
          f+=de*(.22+.78*li);}
          float cs=dot(rd,-sDir),g=.45,hg=(1.-g*g)/pow(1.+g*g-2.*g*cs,1.5);sc+=sCol*(1.-exp(-f*sl*.02*haze))*(.5+.5*hg);}
        // --- Lichthof der Punktlichter: exaktes Integral entlang des Strahls ---
        for(int i=0;i<${maxLights};i++){if(lP[i].w<=0.)continue;vec3 q=ro-lP[i].xyz;float b=dot(rd,q),c=dot(q,q),s=inversesqrt(max(c-b*b,.03)),d=sqrt(max(c-b*b,0.));sc+=lC[i]*s*(atan((L+b)*s)-atan(b*s))*glow*.011*smoothstep(lP[i].w,0.,d);}
        gl_FragColor=vec4(sc,ao);}` });
    this.cu = { tDiffuse: { value: null }, tA: { value: null }, tD: this.u.tD, hp: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, ao: { value: 1 }, vol: { value: 1 }, wu: WUCHT, nass: NACHT.an, nt: NACHT.t, tN: this.u.tN, iP: this.u.iP, cW: this.u.cW, pM: { value: camera.projectionMatrix } };
    this.comp = new THREE.ShaderMaterial({ uniforms: this.cu, vertexShader: vs, depthTest: false, depthWrite: false, fragmentShader: `
      uniform sampler2D tDiffuse,tA,tD;uniform vec2 hp,nf;uniform float ao,vol,nass,nt;uniform vec3 wu;uniform sampler2D tN;uniform mat4 iP,cW,pM;varying vec2 vUv;${PFUETZE}vec3 sicht(vec2 u){vec4 p=iP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}
      float lin(vec2 u){float z=texture2D(tD,u).r;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
      void main(){vec4 c=texture2D(tDiffuse,vUv);if(wu.z>.002){float fa=c.a;vec2 zu=(wu.xy-vUv)*wu.z*.22*smoothstep(.03,.4,distance(vUv,wu.xy));float ko=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);for(int i=1;i<8;i++)c+=texture2D(tDiffuse,vUv+zu*(float(i)-.5+ko*.8)/7.);c*=.125;c.a=fa;c.rgb=mix(c.rgb,vec3(dot(c.rgb,vec3(.3,.6,.1)))*.82,min(.25,wu.z*.3)*smoothstep(3.,1.,c.r));}float z=lin(vUv),w=0.;vec4 s=vec4(0.);vec2 kM=(floor(vUv/hp)+.5)*hp;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 u=kM+vec2(x,y)*hp;float k=1./(.02+max(0.,abs(lin(u)-z)/z-.02)*14.);s+=texture2D(tA,u)*k;w+=k;}s/=w;
      float l=dot(c.rgb,vec3(.3,.6,.1)),a=mix(1.,s.a,ao*(1.-smoothstep(.7,2.2,l)));
      c.rgb*=mix(vec3(a),vec3(1.),a*(1.-a)*.35);c.rgb+=s.rgb*vol*(1.-.85*smoothstep(.60,.68,c.a)*(1.-smoothstep(.82,.90,c.a)));
      // Spiegelbild im Wasser: wo nasser Boden liegt, den gespiegelten Sehstrahl durchs Bild verfolgen
      if(nass>.5&&c.a>.95&&z<70.){vec3 P=sicht(vUv);vec2 h=hp*.5;vec3 a1=sicht(vUv+vec2(h.x,0.))-P,a2=P-sicht(vUv-vec2(h.x,0.)),b1=sicht(vUv+vec2(0.,h.y))-P,b2=P-sicht(vUv-vec2(0.,h.y));
        vec3 G=normalize((cW*vec4(cross(abs(a1.z)<abs(a2.z)?a1:a2,abs(b1.z)<abs(b2.z)?b1:b2),0.)).xyz),W=(cW*vec4(P,1.)).xyz;float m=pfuetze(tN,W.xz)*smoothstep(.93,.985,G.y);
        if(m>.02){vec2 we=(texture2D(tN,W.xz*.35+nt*vec2(.05,.09)).gb+texture2D(tN,W.xz*.8-nt*vec2(.08,.04)).gb-1.004)*.075;vec3 N=normalize((vec4(we.x,1.,we.y,0.)*cW).xyz),I=normalize(P),R=reflect(I,N);float st=.35+z*.03,ko=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453),l=st*(.7+ko*.3);vec3 t=vec3(0.);float k=0.;
          for(int i=0;i<${spiegel};i++){vec3 Q=P+R*l;vec4 e=pM*vec4(Q,1.);vec2 u=e.xy/e.w*.5+.5;if(e.w<=0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float g=-Q.z-lin(u);
            if(g>0.&&g<st*2.2+l*.12){float lo=l-st,hi=l;for(int j=0;j<4;j++){float q=(lo+hi)*.5;vec3 T=P+R*q;vec4 f=pM*vec4(T,1.);vec2 y=f.xy/f.w*.5+.5;if(-T.z-lin(y)>0.){hi=q;u=y;}else lo=q;}vec2 r=smoothstep(vec2(0.),vec2(.08),u)*smoothstep(vec2(1.),vec2(.92),u);t=min(texture2D(tDiffuse,u).rgb,vec3(6.));k=r.x*r.y;break;}
            l+=st;st*=1.28;}
          float fr=.16+.84*pow(1.-clamp(-dot(I,N),0.,1.),3.);c.rgb=mix(c.rgb,t,k*m*fr*.9*(1.-smoothstep(45.,70.,z)));}}
      gl_FragColor=c;}` });
    this.q = new FullScreenQuad(this.calc); this.q2 = new FullScreenQuad(this.comp); this._v = new THREE.Vector3(); this.setSize(composer.renderTarget1.width, composer.renderTarget1.height);
  }
  setSize(w, h) { this.rt.setSize(Math.max(8, w * this.scale | 0), Math.max(8, h * this.scale | 0)); this.u.px.value.set(1 / this.rt.width, 1 / this.rt.height); this.cu.hp.value.copy(this.u.px.value); }
  // list: [{position, color, intensity, distance}] (z.B. THREE.PointLight)
  setLights(list) { for (let i = 0; i < this.maxLights; i++) { const l = list[i], p = this.u.lP.value[i]; if (!l || !(l.intensity > 0)) { p.w = 0; continue; } p.set(l.position.x, l.position.y, l.position.z, l.distance || 10); this.u.lC.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity); } }
  render(r, write, read) {
    const c = this.cam, u = this.u; u.tD.value = read.depthTexture; u.iP.value.copy(c.projectionMatrixInverse); u.cW.value.copy(c.matrixWorld); u.pr.value = c.projectionMatrix.elements[5] * .5; this.cu.nf.value.set(c.near, c.far);
    const s = this.sun && this.sun.shadow, m = s && r.shadowMap.enabled && s.map; u.hasS.value = m && m.depthTexture && !m.depthTexture.compareFunction ? 1 : 0; u.tS.value = u.hasS.value ? m.depthTexture : null;
    if (this.sun) { if (s) u.sM.value.copy(s.matrix); u.sDir.value.copy(this.sun.target.position).sub(this.sun.position).normalize().negate(); }
    r.setRenderTarget(this.rt); if (this.sparsam) { if (!this.leer) { this.leer = true; r.getClearColor(this._c ||= new THREE.Color()); const a = r.getClearAlpha(); r.setClearColor(0, 1); r.clear(); r.setClearColor(this._c, a); } } else this.q.render(r); this.cu.tDiffuse.value = read.texture; this.cu.tA.value = this.rt.texture; r.setRenderTarget(this.renderToScreen ? null : write); this.q2.render(r);
  }
  dispose() { this.rt.dispose(); this.calc.dispose(); this.comp.dispose(); this.q.dispose(); this.q2.dispose(); }
}

// ================================================================ 8. FLOW MAP: Wasser, Schaum und Wasserfall folgen der Strömung
// Geometrie braucht: attribute vec2 flow (Weltrichtung·Tempo) und attribute float edge (0 = Ufer, 1 = Mitte)
export function flowWaterMat({ refl, deep = 0x06201f, shallow = 0x1c5a52, foam = 0xcfe8e0, glow = .0, glowCol = 0x19f0c8, foamAmt = 1, opacity = .94, scale = .2, fog = true } = {}) {
  const C = c => ({ value: new THREE.Color(c) });
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: WIND.time, tN: { value: noiseTex() }, a: C(deep), b: C(shallow), fc: C(foam), gc: C(glowCol), gl: { value: glow }, fa: { value: foamAmt }, op: { value: opacity }, ...(refl ? { rTex: refl.rTex, rMat: refl.rMat, rOn: refl.rOn } : {}) },
    vertexShader: `attribute vec2 flow;attribute float edge;varying vec2 vF;varying float vE;varying vec3 vW;${refl ? 'uniform mat4 rMat;varying vec4 vR;' : ''}\n#include <fog_pars_vertex>\nvoid main(){vF=flow;vE=edge;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;${refl ? 'vR=rMat*w;' : ''}vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform sampler2D tN;uniform float t,gl,fa,op;uniform vec3 a,b,fc,gc;varying vec2 vF;varying float vE;varying vec3 vW;${refl ? 'uniform sampler2D rTex;uniform float rOn;varying vec4 vR;' : ''}\n#include <fog_pars_fragment>
      // zwei zeitversetzte Phasen überblenden → die Strömung läuft endlos ohne Sprung
      vec4 fl(vec2 p,float s){float k=t*.55,p0=fract(k),p1=fract(k+.5);return mix(texture2D(tN,(p-vF*p0*1.8)*s),texture2D(tN,(p-vF*p1*1.8)*s+.43),abs(1.-2.*p0));}
      void main(){
        vec4 n1=fl(vW.xz,${scale.toFixed(3)}),n2=fl(vW.xz+3.7,${(scale * 2.7).toFixed(3)});vec2 g=(n1.gb-.5)*1.1+(n2.gb-.5)*.8;float h=n1.r*.6+n2.r*.4,sp=length(vF);
        float e=smoothstep(0.,.16,vE+(h-.5)*.22);vec3 V=normalize(cameraPosition-vW),N=normalize(vec3(-g.x*.9,1.,-g.y*.9));float fr=.06+.94*pow(1.-max(dot(V,N),0.),4.);
        vec3 c=mix(b,a,smoothstep(.05,.75,vE+(h-.5)*.3));
        ${refl ? 'vec4 r=vR;r.xy+=g*.05*r.w;c+=texture2DProj(rTex,r).rgb*rOn*(.35+fr*.9);' : 'c+=vec3(.05,.08,.09)*fr;'}
        vec3 H=normalize(V+normalize(vec3(-.5,.75,.4)));c+=vec3(.75,.9,1.)*pow(max(dot(N,H),0.),90.)*.7;
        float fo=smoothstep(.42,.12,vE+(h-.45)*.55)*smoothstep(.35,.62,n2.r)+smoothstep(.66,.86,h+sp*.07)*.55;fo=clamp(fo*fa,0.,1.);
        c=mix(c,fc*(.28+.4*h),fo*.8);c+=gc*gl*(.18+pow(h,3.)*1.6)*smoothstep(0.,.6,vE);
        gl_FragColor=vec4(c,e*op);\n#include <fog_fragment>\n}` });
  return m;
}
// Band entlang einer Kurve (Bach): pts = [{x,y,z,w}]
export function flowRibbon(pts, { across = 6, speed = 1 } = {}) {
  const P = [], F = [], E = [], I = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
    for (let k = 0; k <= across; k++) { const s = k / across * 2 - 1; P.push(p.x + nx * s * p.w / 2, typeof p.y === 'function' ? p.y(p.x + nx * s * p.w / 2, p.z + nz * s * p.w / 2) : p.y, p.z + nz * s * p.w / 2); const v = speed * (1.15 - s * s * .7) * Math.min(2, 1.8 / p.w); F.push(dx / l * v, dz / l * v); E.push(1 - Math.abs(s)); if (i < pts.length - 1 && k < across) { const q = i * (across + 1) + k; I.push(q, q + 1, q + across + 1, q + 1, q + across + 2, q + across + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(F, 2)); g.setAttribute('edge', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); return g;
}
// Teich: Strömung läuft vom Einlauf (Wasserfall) nach außen
export function flowPool(rx, rz, { speed = .8, inlet = [0, -.6], rnd = Math.random, wob = .16 } = {}) {
  const P = [0, 0, 0], F = [0, speed * .5], E = [1], I = [], S = 48, Rn = 7, ph = rnd() * 6; for (let r = 1; r <= Rn; r++) for (let i = 0; i < S; i++) { const a = i / S * 6.2832, k = r / Rn, w = 1 + (Math.sin(a * 3 + ph) * .6 + Math.sin(a * 5 + ph * 2) * .4) * wob, x = Math.cos(a) * rx * k * w, z = Math.sin(a) * rz * k * w, dx = x - inlet[0] * rx, dz = z - inlet[1] * rz, l = Math.hypot(dx, dz) || 1; P.push(x, 0, z); const v = speed / (1 + l * .5); F.push(dx / l * v, dz / l * v); E.push(1 - k); const j = (i + 1) % S; if (r === 1) I.push(0, 1 + j, 1 + i); else { const a0 = 1 + (r - 2) * S, a1 = 1 + (r - 1) * S; I.push(a0 + i, a0 + j, a1 + i, a0 + j, a1 + j, a1 + i); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(F, 2)); g.setAttribute('edge', new THREE.Float32BufferAttribute(E, 1)); g.setIndex(I); return g;
}
export function waterfallMat({ color = 0xdff2ee, tint = 0x2a6a66, bright = .55 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: WIND.time, tN: { value: noiseTex() }, c: { value: new THREE.Color(color) }, d: { value: new THREE.Color(tint) }, k: { value: bright } },
    vertexShader: 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D tN;uniform float t,k;uniform vec3 c,d;varying vec2 vUv;varying vec3 vW;void main(){float y=1.-vUv.y,s=sqrt(y+.04);
      float a=texture2D(tN,vec2(vW.x*.33,s*.42-t*.32)).r,b=texture2D(tN,vec2(vW.x*.9+.3,s*.7-t*.55)).r,f=texture2D(tN,vec2(vW.x*2.4,s*1.1-t*.8)).r;
      float st=a*.4+b*.35+f*.25,e=min(vUv.x,1.-vUv.x)*2.,m=smoothstep(0.,.32,e+(b-.55)*.5-y*.05);
      float w=smoothstep(.38,.72,st+smoothstep(.7,1.,y)*.25);vec3 o=mix(d*.55,c,w)*k*(.75+.5*f);gl_FragColor=vec4(o,m*(.5+.5*w)*smoothstep(0.,.03,vUv.y+.01));}` });
}

// ================================================================ 9. PARTIKEL (laufen komplett auf der Grafikkarte)
// kind 'mist' = weiche Schwaden, 'spray' = Tröpfchen
export function particleField({ pos = [0, 0, 0], n = 40, spread = [1.4, .3, .6], rise = 1.4, out = 1.6, size = 1.8, life = 3.2, color = 0xbfd8d2, alpha = .16, kind = 'mist' } = {}) {
  const S = new Float32Array(n * 4), P = new Float32Array(n * 3); for (let i = 0; i < n * 4; i++) S[i] = Math.random();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 4));
  const spray = kind === 'spray', m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: spray ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: WIND.time, sp: { value: new THREE.Vector3(...spread) }, o: { value: new THREE.Vector4(rise, out, size, life) }, c: { value: new THREE.Color(color) }, al: { value: alpha }, ph: { value: 1 } },
    vertexShader: `attribute vec4 s;uniform float t,ph;uniform vec3 sp;uniform vec4 o;varying float vA,vR;void main(){float k=fract(s.w+t/o.w*(.7+.6*s.x));vec3 p=(s.xyz-.5)*2.*sp;vec2 d=normalize(vec2(s.x-.5,s.z-.3)+.001);
      ${spray ? 'p.y+=o.x*(k*2.4-k*k*3.4)*(.5+s.y);p.xz+=d*o.y*k*(.4+s.y);' : 'p.y+=o.x*k;p.xz+=d*o.y*k*(.3+s.y);'}vA=${spray ? '(1.-k)' : 'sin(k*3.1416)'};vR=s.x*6.28+k*.8;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(o.z*(${spray ? '.6' : '.55+k'})*ph/-mv.z,1.,400.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 c;uniform float al;varying float vA,vR;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;if(d>1.)discard;${spray ? 'float a=smoothstep(1.,.1,d);' : 'float an=atan(q.y,q.x)+vR;float a=pow(1.-d,1.6)*(.75+.25*sin(an*3.)*d);'}gl_FragColor=vec4(c${spray ? '*a*vA*al' : ''},${spray ? '1.' : 'a*vA*al'});}` });
  const p = new THREE.Points(g, m); p.position.set(...pos); p.renderOrder = 4; p.frustumCulled = false; const v = new THREE.Vector2(); p.onBeforeRender = (r, s, cam) => { const z = r.getRenderTarget(); z ? v.set(z.width, z.height) : r.getDrawingBufferSize(v); m.uniforms.ph.value = v.y * cam.projectionMatrix.elements[5] * .5; }; return p;
}
// Energie-Material für Angriffe: Rauschen frisst den Rand weg, Kern weiß-heiß (für Bloom). uv.x = Alter 0..1, uv.y = 0 innen … 1 Schneide
export const energyFrag = `vec4 energy(sampler2D n,vec2 u,vec3 c,float t,float a){float f=texture2D(n,vec2(u.x*1.3-t*1.7,u.y*.55+t*.15)).r,g=texture2D(n,vec2(u.x*3.1-t*2.9,u.y*1.9)).r;
  float body=smoothstep(0.,.75,u.y)*pow(1.-u.x,1.15),er=smoothstep(u.x*.85,u.x*.85+.32,f*.65+g*.35+.12),core=smoothstep(.8,.97,u.y)*pow(1.-u.x,.8);
  vec3 o=c*(body*er*(.3+.75*g))+mix(c,vec3(1.),.6)*core*er*1.5;return vec4(o*a,1.);}`;
