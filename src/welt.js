// KHEPRI – nach Serienbibel V27, Tafel Welten I (image114) und Schienengleiter (image93)
import { NACHT } from './wetter.js';
import * as THREE from 'three';
import { punktlicht } from './licht.js';
import { noise3, fbm3, seeded, noiseTex, rockGeo, particleField, chain, WIND } from './kit/realism.js';
import { patina, stoff, khepriBoden, BERG } from './stoff.js';
import { Bau } from './bau.js';
import { baueBasalt } from './basalt.js';

/** Richtung zur Sonne, für Licht, Himmel und Dunst dieselbe */
export const SONNE = new THREE.Vector3(-64, 54, -52);
// Luftperspektive: Dunst wird zur Sonne hin golden, sonst kühl, und liegt am Boden dichter
{ const C = THREE.ShaderChunk, s = SONNE.clone().normalize().toArray().map(v => v.toFixed(4)).join();
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogV;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogV=transpose(mat3(viewMatrix))*mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogV;uniform float fogDensity;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
  {float fl=length(vFogV),fh=(cameraPosition.y+vFogV.y*.5);vec3 fr=vFogV/max(fl,1e-3);float fs=max(dot(fr,vec3(${s})),0.),fd=fl*fogDensity*clamp(1.5-fh*.012,.7,1.7),ff=1.-exp(-fd*fd-fd*.12);
  #if defined(NAH)||defined(FIGUR)
  ff*=.45;   // Figuren bleiben vor dem Dunst satt
  #endif
 
  vec3 fc=mix(fogColor*vec3(.80,.90,1.08),fogColor*vec3(1.6,1.24,.95),pow(fs,4.)*.8+.08);gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,ff);}
#endif`; }
const { sin, cos, abs, max, min, PI, hypot, floor } = Math;
const sst = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
/** Verstecke: Felsnadel in der Schlucht (x, z, Radius), Kammer hinter der Bruchwand im Minenhof */
export const NADEL = [27, -127, 4.6], KAMMER = { x0: 32, x1: 58, z: -222, wand: [45, -222] };
/** Orte, die erst mit neuen Fähigkeiten erreichbar sind. Klötze: Mitte x, z, halbe Breite, halbe Tiefe, Höhe. Von x0 bis x1 liegt ringsum ein Graben, damit niemand über den Fels hineinklettert */
export const KLOTZ = [[29, -60, 5, 5, 4.4, 14, 33.4], [38.4, -66, 4.6, 4.6, 8.4, 26, 46], [46, -57, 5.4, 4.6, 12.4], [-41.5, -72, 5.5, 5, 4.4, -47.6, -24], [-42, -232, 8, 5.4, 5.9, -49, -22]];
/** Reste der gesprengten Brücke: zwei Stümpfe und zwei Pfeiler, begehbar */
export const BRUECKE = [[6, -111.2, 4.2, 5.4, .1], [9, -130, 3.2, 3.2, .1], [7, -146, 3.2, 3.2, .1], [0, -164.8, 4.2, 5.4, .1]];
/** Aufwinde: Säulen, die beim Gleiten nach oben tragen. STURM: Felsturm in der Schlucht (x, z, Radius, Höhe), nur mit Aufwind erreichbar */
export const WINDE = [{ x: -6, z: -125, r: 4.2, oben: 19 }], STURM = [-33, -124, 9, 15];
export const SCHACHT = { x: -70, z: -72, r: 13, y: 4.4, tor: [-49, -72] }, DACH = [47.6, -57], TRESOR = [-46, -232];
/** Begehbare Stege über dem Gelände: Mitte x, z, halbe Breite, halbe Tiefe, Höhe. Darunter kann man durchlaufen */
export const STEGE = [[28.4, -209, 3.5, 3.5, 9.4], [31.4, -216.8, 1.7, 5.2, 9.4], [26, -238, 3.8, 3.8, 16], [2.4, -226, 12.4, 1.9, 22], [-20, -222, 10, 9, 22], [4, -139, 60, 3.1, 21], [33, -146.2, 3.6, 4.4, 21],
  [-13, -25, 6.5, 5, 15], [-18, -58, 8, 7, 18], [-4.6, -61, 5.6, 1.6, 18], [7, -63, 6, 5.5, 18], [2, -84, 4.5, 4.5, 22], [-15, -152, 7.5, 7, 21], [6.6, -253, 10, 5, 19], [-26, -326, 7, 6, 19]];
/** Obere Ebene: je Abschnitt eine Etage, nur fliegend zu erreichen und erst ab New Game Plus bewacht. deck: Kampfplatz, truhe: x, z, Höhe */
export const EBENE = [
  { id: 'e-start', name: 'Der Ausguck', deck: STEGE[7], truhe: [-17.6, -28.2, 15] }, { id: 'e-markt', name: 'Dächer des Markts', deck: STEGE[8], truhe: [3.6, -86.6, 22] },
  { id: 'e-schlucht', name: 'Der Wasserturm', deck: STEGE[12], truhe: [-20.4, -156.6, 21] }, { id: 'e-tor', name: 'Krails Wehrgang', deck: STEGE[13], truhe: [14.8, -256, 19] }, { id: 'e-arena', name: 'Krails Loge', deck: STEGE[14], truhe: [-31, -330, 19] } ];
export const KANZEL = STEGE[4], SIGNAL = STEGE[6];
/** Bodenhöhe samt Stegen, für jemanden auf Höhe y */
/** Liegt ein Steg zwischen zwei Punkten, weil der untere darunter steht? Dann trifft nichts hindurch */
export const getrennt = (a, b) => { const u = a.y < b.y ? a : b, o = u === a ? b : a; return o.y - u.y > 1 && STEGE.some(s => o.y > s[4] - .6 && u.y < s[4] - .9 && abs(u.x - s[0]) < s[2] && abs(u.z - s[1]) < s[3]); };
export const bodenBei = (x, z, y) => { let h = hoehe(x, z); for (const s of STEGE) if (s[4] > h && y > s[4] - .9 && abs(x - s[0]) < s[2] && abs(z - s[1]) < s[3]) h = s[4]; return h; };
export const ORT = { start: [0, -8], markt: [0, -46], kante: -112, drueben: -164, hof: [0, -215], tor: -282, arena: [0, -352], arenaR: 58 };
export const mitte = z => (z > -120 ? 9 * sin(z * .035) * sst(0, -40, z) : 0) + (z < -164 && z > -290 ? 7 * sin((z + 164) * .05) : 0);

export function breite(z) {
  let w = lerp(26, 36, sst(-20, -45, z)); w = lerp(w, 21, sst(-76, -100, z)); w = lerp(w, 30, sst(-160, -185, z)); w = lerp(w, 40, sst(-190, -210, z)); w = lerp(w, 13, sst(-245, -278, z));
  if (z < -285) { const d = z - ORT.arena[1]; w = max(z > -300 ? 13 : 0, Math.sqrt(max(0, 66 * 66 - d * d))); }
  return w;
}
const terr = d => { // Terrassen: Steilwand, Absatz, Steilwand …
  if (d <= 0) return 0; let h = 0; for (const [a, b, H] of [[0, 5, 15], [17, 23, 17], [44, 52, 24], [92, 102, 14]]) h += H * sst(a, b, d); return h + d * .06;
};
/** Gewachsener Fels ohne Einschnitte und Bauten */
function grund(x, z) {
  const n = fbm3(x * .035, 3.1, z * .035, 3), dx = abs(x - mitte(z)) - breite(z) + (n - .5) * 13;
  let d = dx; if (z < -350) d = max(dx, hypot(x - ORT.arena[0], z - ORT.arena[1]) - 66 + (n - .5) * 13);
  if (z > 2) d = max(d, z - 14 + (n - .5) * 10);
  if (d > -3 && d < 116) d += (abs(fbm3(x * .085, 11, z * .085, 2) - .5) * 9 - 1.5 + (noise3(x * .3, 4, z * .3) - .5) * 2.4) * sst(-3, 1, d);   // Rinnen und Vorsprünge
  let h = terr(d), g = (fbm3(x * .06, 7, z * .06, 3) - .5) * 1.5 + (noise3(x * .4, 1, z * .4) - .5) * .16;
  h += g * (d < 0 ? sst(0, -5, d) * .55 + .45 : 1.6);
  const e = (noise3(x * .09, 5, z * .02) - .5) * 9, k = sst(ORT.kante + 1.5 + e * .25, ORT.kante - 7 + e, z) * sst(ORT.drueben - 1.5 + e * .25, ORT.drueben + 7 + e, z);   // Schlucht quer
  let y = lerp(h, -74 + n * 16 + max(0, d) * .35, k);
  const s = hypot(x - NADEL[0], z - NADEL[1]); if (s < 11) y = max(y, lerp(-1.6 + g * .25, -76, sst(NADEL[2], NADEL[2] + 3.4, s + (noise3(x * .4, 9, z * .4) - .5) * 1.8)));
  const st = hypot(x - STURM[0], z - STURM[1]); if (st < 15) y = max(y, lerp(STURM[3] + g * .2, -76, sst(STURM[2], STURM[2] + 3.6, st + (noise3(x * .4, 5, z * .4) - .5) * 1.6)));
  if (x > KAMMER.x0 - 3 && x < 70 && z > -233 && z < -211) { const t = min(1, max(0, (x - KAMMER.x0) / (KAMMER.x1 - KAMMER.x0))), q = hypot(x - lerp(KAMMER.x0, KAMMER.x1, t), z - KAMMER.z), b = lerp(2.5, 6.4, sst(.72, .95, t)); y = lerp(min(y, y), g, 1 - sst(b, b + 1.5, q + (noise3(x * .5, 2, z * .5) - .5) * .8)); }
  return y;
}
const klotzAb = (k, x, z) => { const a = abs(x - k[0]) - k[2], b = abs(z - k[1]) - k[3]; return max(a, b) < 0 ? max(a, b) : hypot(max(a, 0), max(b, 0)); };
const schachtAb = (x, z) => min(hypot(x - SCHACHT.x, z - SCHACHT.z) - SCHACHT.r, hypot(x - min(-46, max(-62, x)), z - SCHACHT.z) - 3);
/** Gelände mit Einschnitten für die Bauten und den Schacht: daraus entsteht das Netz */
function natur(x, z) {
  let y = grund(x, z), gang = false;
  if (x < -40 && z < -40 && z > -104) { const q = schachtAb(x, z) + (noise3(x * .45, 2, z * .45) - .5) * 1.1, u = SCHACHT.y; if (q < 24) { gang = q < .5; if (x < -45 && q < 3) y = max(y, u + 9 * sst(.5, 2.4, q)); y = q < .5 ? u + (noise3(x * .5, 6, z * .5) - .5) * .22 : min(y, u + 13 * sst(.5, 2.6, q) + 42 * sst(5, 13, q)); } }
  if (x > 14 && x < 60 && z < -44 && z > -82 || !gang && x < -20 && x > -60 && (z < -57 && z > -87 || z < -216 && z > -248)) for (const k of KLOTZ) { const q = klotzAb(k, x, z); if (q < 8 && x > k[5] && x < k[6]) y += 13 * sst(.85, 1.8, y) * (1 - sst(5.5, 8, q)); if (q < 5) y = min(y, x > k[5] && x < k[6] ? .25 + 44 * sst(1.3, 5, q) : k[4] - .5 + 40 * sst(1.7, 5, q)); }
  return y;
}
/** Bodenhöhe; reicht für Figuren und Kamera */
export function hoehe(x, z) {
  let y = natur(x, z); if (x > 20 && x < 56 || x < -30 && x > -54) for (const k of KLOTZ) { const q = klotzAb(k, x, z); if (q < 0) y = max(y, k[4]); }
  if (z < -104 && z > -172 && x > -6 && x < 14) for (const k of BRUECKE) if (klotzAb(k, x, z) < 0) y = max(y, k[4]);
  return y;
}
export const imBau = (x, z) => KLOTZ.some(k => klotzAb(k, x, z) < 1.8) || x < -44 && schachtAb(x, z) < 3;
export const schlucht = z => z < ORT.kante - 2 && z > ORT.drueben + 2;

const R = seeded(4711), rr = (a, b) => a + R() * (b - a);

function gelaende() {
  const xs = [], zs = []; for (let x = -190; x <= 190;) { xs.push(x); x += x > -92 && x < 72 ? 1.45 : 5; } for (let z = 60; z >= -500;) { zs.push(z); z -= z > 25 || z < -432 ? 5 : 1.45; }
  const W = xs.length, H = zs.length, p = new Float32Array(W * H * 3), idx = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 3, x = xs[i], z = zs[j], y = natur(x, z); p[o] = x; p[o + 1] = y; p[o + 2] = z; }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Tafelberg: Zylinder mit Terrassen, senkrechten Rinnen und Schutthang */
function tafelberg(r, h, seed, seg = 90) {
  const g = new THREE.CylinderGeometry(1, 1, 1, seg, 26, false), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + .5, l = hypot(x, z); if (l < .01) { p.setXYZ(i, 0, y * h, 0); continue; }
    const a = Math.atan2(z, x), ux = cos(a), uz = sin(a); let R0 = r * (1 + (fbm3(ux * 1.6 + seed, seed, uz * 1.6, 3) - .5) * .7);
    R0 *= 1 + .55 * (1 - sst(0, .42, y)) - .09 * sst(.6, .63, y) - .1 * sst(.8, .82, y); R0 += (fbm3(ux * 11 + seed, y * .8, uz * 11, 3) - .5) * r * .2 * (y > .02 ? 1 : 0);
    p.setXYZ(i, ux * R0 * l, y * h + (y > .98 ? (noise3(ux * 5, seed, uz * 5) - .5) * h * .06 : 0), uz * R0 * l);
  }
  g.computeVertexNormals(); return g;
}

export function himmel() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { n: { value: noiseTex() }, t: { value: 0 }, sd: { value: SONNE.clone().normalize() }, na: NACHT.an, bl: NACHT.blitz },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform sampler2D n;uniform float t,na,bl;uniform vec3 sd;varying vec3 d;
      float f(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*texture2D(n,p).r;p=p*2.07+vec2(.31,.17);a*=.5;}return s/.97;}
      void main(){vec3 r=normalize(d);float h=max(r.y,0.);vec2 p=r.xz/(h+.16)*.055+vec2(t*.0011,t*.0004);
        float w=f(p*.5+.2),c=f(p+vec2(w,-w)*.09),c2=f(p+sd.xz*.018+vec2(w,-w)*.09);float dn=smoothstep(.36,.68,c),li=clamp(.5+(c-c2)*5.5,0.,1.);
        float s=max(dot(r,sd),0.),nah=pow(s,5.);vec3 frei=mix(mix(vec3(.60,.53,.47),vec3(1.35,.92,.55),nah),vec3(.15,.225,.33),smoothstep(0.,.55,h))+vec3(1.,.72,.42)*pow(s,14.)*.7;
        vec3 wolke=mix(vec3(.13,.135,.165),mix(vec3(.62,.54,.49),vec3(1.75,1.15,.68),nah),li)*(.7+.65*(1.-dn));wolke+=vec3(1.6,.95,.5)*pow(s,10.)*(1.-dn)*.9;
        float dk=smoothstep(.42,.80,w*.45+c*.65);wolke*=1.-dk*.45*(1.-nah*.6);
        vec3 o=mix(frei,wolke,dn*.94);o=mix(mix(vec3(.40,.345,.30),vec3(.98,.66,.41),pow(s,3.)),o,smoothstep(-.02,.17,r.y+(w-.5)*.05));o+=vec3(5.,3.3,1.9)*pow(s,700.)*(1.-dn*.6)+vec3(1.,.66,.36)*pow(s,60.)*.7*(1.-dn*.5);
        if(na>0.){vec3 fr=mix(vec3(.075,.10,.135),vec3(.016,.027,.05),smoothstep(0.,.55,h))+vec3(.30,.40,.55)*pow(s,9.)*.8,wo=mix(vec3(.022,.029,.04),mix(vec3(.12,.155,.20),vec3(.62,.76,.95),pow(s,5.)),li)*(.75+.55*(1.-dn));
          vec3 e=mix(fr,wo,dn*.92);e=mix(mix(vec3(.115,.105,.11),vec3(.24,.16,.10),smoothstep(.55,.2,w)),e,smoothstep(-.02,.2,r.y+(w-.5)*.06));e+=vec3(3.2,3.7,4.4)*smoothstep(.99915,.99945,s)*(1.-dn*.75)+vec3(.34,.44,.6)*pow(s,120.)*(1.-dn*.5);
          e+=vec3(.55,.68,.95)*bl*(.25+1.1*li*dn)*(.5+.8*c);o=mix(o,e,na);}
        gl_FragColor=vec4(o,1.);}` });
  const k = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), m); k.frustumCulled = false; k.renderOrder = -10; k.userData.noEnhance = true; return k;
}

let MT; const mats = () => MT ||= {
  stahl: patina({ farbe: 0x34322f, menge: .45 }), rost: patina({ farbe: 0x4a4038, menge: .85, metall: .5 }), dunkel: patina({ farbe: 0x1c1b1a, menge: .3 }), stein: patina({ farbe: 0x5b4f45, rost: 0x3a2a20, menge: .55, metall: 0, rau: .95, art: 'quader' }),
  holz: patina({ farbe: 0x3a2a1e, rost: 0x1e1712, menge: .5, metall: 0, rau: .9, art: 'bohle' }), tuchR: stoff(0x8a3a2c), tuchB: stoff(0x9a7c56), tuchG: stoff(0x6a6054), lampe: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, .62) }),
  scheibe: new THREE.MeshStandardMaterial({ color: 0x0b0d10, metalness: .9, roughness: .18 }), blank: patina({ farbe: 0x8a857c, menge: .28, metall: .95, rau: .38 }) };

/** Khepris Schienengleiter: Führerstand, zwei Wasserbehälter, gedeckte Fracht (image93) */
export function zug() {
  const lm = (o) => patina({ lokal: true, figur: false, ...o }), A = lm({ farbe: 0x4f463d, menge: .72, metall: .55 }), D = lm({ farbe: 0x1f1d1b, menge: .4 }), T = lm({ farbe: 0x8a7f72, menge: .5, metall: .65, rau: .5 }), { lampe, scheibe, tuchB } = mats(), b = new Bau();
  const wagen = (z, len) => { b.kasten(D, 3, .5, len, [0, 1.15, z]); for (const s of [-1, 1]) for (let k = -len / 2 + 1.4; k < len / 2 - 1; k += 2.1) { b.kasten(A, .5, .55, 1.5, [s * 1.15, .62, z + k]); b.rohr(D, .42, .34, [s * 1.15, .42, z + k - .42], [0, 0, PI / 2], 14); b.rohr(D, .42, .34, [s * 1.15, .42, z + k + .42], [0, 0, PI / 2], 14); }
    for (const s of [-1, 1]) { b.stab(A, [s * 1.6, 2.2, z - len / 2 + .2], [s * 1.6, 2.2, z + len / 2 - .2], .035); for (let k = -len / 2 + .2; k <= len / 2; k += 1.5) b.stab(A, [s * 1.6, 1.3, z + k], [s * 1.6, 2.2, z + k], .03); } };
  // Lok, Nase zeigt nach +z
  wagen(0, 13); b.kasten(A, 2.9, 2.7, 6.6, [0, 2.75, -2.6]); b.kasten(A, 2.7, 2.9, 2.6, [0, 2.8, 2]); b.kasten(A, 2.6, 1.3, 2.6, [0, 1.95, 4.4]); b.kasten(A, 2.5, 1.9, .22, [0, 3.25, 3.75], [-.62, 0, 0]);
  for (const s of [-1, 1]) { b.kasten(scheibe, 1.05, .95, .1, [s * .6, 3.45, 3.78], [-.62, 0, 0]); b.kasten(scheibe, .08, .8, 1.3, [s * 1.37, 3.35, 2.2]); b.add(lampe, new THREE.SphereGeometry(.17, 10, 8), [s * 1, 2.35, 5.75]); b.add(lampe, new THREE.SphereGeometry(.15, 10, 8), [s * 1, 4.35, 3.1]); b.kasten(D, .1, 1.2, 1.6, [s * 1.47, 3, -3.4]); b.kasten(A, .3, 1.4, 1.8, [s * 1.5, 2.2, -.6]); }
  b.kasten(D, 3.2, 1, .25, [0, 1, 6.5], [-.7, 0, 0]); for (let i = -4; i < 5; i++) b.stab(A, [i * .33, .5, 6.9], [i * .33, 1.5, 6.15], .05); for (let i = 0; i < 5; i++) b.kasten(D, 2.4, .1, .5, [0, 4.14, -.4 - i * 1.15]); b.rohr(D, .22, 1.1, [.8, 4.7, -.3]); b.rohr(D, .16, 1.5, [-.7, 4.8, -4.6]); b.stab(D, [1, 4.1, -5.2], [1, 7, -5.2], .03); b.stab(D, [.6, 4.1, -5.4], [.6, 6.2, -5.4], .03);
  for (const z of [-12.6, -21.4]) { wagen(z, 8.2); b.rohr(T, 1.5, 5.4, [0, 2.95, z], [PI / 2, 0, 0], 26); for (const s of [-1, 1]) b.add(T, new THREE.SphereGeometry(1.5, 26, 10), [0, 2.95, z + s * 2.7], null, [1, 1, .42]); for (const k of [-1.9, 0, 1.9]) b.add(D, new THREE.TorusGeometry(1.53, .07, 6, 28), [0, 2.95, z + k]); b.rohr(D, .4, .35, [0, 4.5, z]); b.stab(D, [0, 4.6, z - 2.6], [0, 4.6, z + 2.6], .09, false); b.stab(D, [.9, 1.4, z + 3.5], [.9, 4, z + 3.5], .11, false); }
  wagen(-32.6, 12.4); b.kasten(A, 2.9, 1.7, 11.4, [0, 2.2, -32.6]); { const g = new THREE.CylinderGeometry(1.62, 1.62, 11.6, 14, 24, false, -PI / 2, PI), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + (noise3(p.getX(i) * 2, p.getY(i) * 1.4, p.getZ(i) * 2) - .5) * .16; p.setX(i, p.getX(i) * n); p.setZ(i, p.getZ(i) * n); } g.computeVertexNormals(); b.add(tuchB, g, [0, 2.75, -32.6], [-PI / 2, 0, 0]); }
  for (let k = -5; k <= 5; k += 2.5) b.add(D, new THREE.TorusGeometry(1.7, .035, 5, 18, PI), [0, 2.75, -32.6 + k]);
  return b.fertig({ moving: true });
}

function viadukt(b, y, z, x0, x1) { // Schienenbrücke auf Steinpfeilern
  const { stein, stahl, rost, dunkel } = mats(), n = Math.round((x1 - x0) / 22);
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), g = hoehe(x, z), h = y - max(g, -78); if (h > 3) { b.kasten(stein, 5, h, 6.4, [x, y - h / 2 - 1.8, z]); b.kasten(stein, 7, 2, 8.4, [x, y - 2.8, z]); b.kasten(stein, 6.2, 1, 7.4, [x, y - h * .5, z]); } }
  b.kasten(rost, x1 - x0, 1.6, .5, [(x0 + x1) / 2, y - 1, z - 3]); b.kasten(rost, x1 - x0, 1.6, .5, [(x0 + x1) / 2, y - 1, z + 3]); b.kasten(dunkel, x1 - x0, .3, 6, [(x0 + x1) / 2, y - .45, z]);
  for (let x = x0; x < x1; x += 2.2) { b.kasten(stahl, .5, .22, 4.2, [x, y - .2, z]); if (abs(x) < 120) { b.stab(rost, [x, y - 1.7, z + 3.2], [x + 1.1, y - .3, z + 3.2], .07); b.stab(rost, [x + 1.1, y - .3, z + 3.2], [x + 2.2, y - 1.7, z + 3.2], .07); } }
  for (const s of [-1, 1]) b.kasten(stahl, x1 - x0, .2, .14, [(x0 + x1) / 2, y, z + s * 1.15]);
}
function foerderturm(b, h, w = 5) {
  const { stahl, rost, stein, dunkel, lampe } = mats(); b.kasten(stein, w * 1.5, h * .3 + 18, w * 1.5, [0, h * .15 - 9, 0]); b.kasten(stein, w * 1.65, 1.2, w * 1.65, [0, h * .3, 0]);
  const e = (s, t, y) => { const k = lerp(w * .62, w * .42, (y - h * .3) / (h * .7)); return [s * k, y, t * k]; };
  for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.stab(rost, e(s, t, h * .3), e(s, t, h), .32);
  for (let i = 0, N = floor(h / 5); i < N; i++) { const y0 = h * .3 + h * .7 * i / N, y1 = h * .3 + h * .7 * (i + 1) / N; for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) { b.stab(stahl, e(...p, y0), e(...q, y1), .12); b.stab(stahl, e(...q, y0), e(...p, y1), .12); b.stab(rost, e(...p, y1), e(...q, y1), .16); } }
  b.kasten(dunkel, w * .9, h * .62, w * .55, [0, h * .62, 0]); b.kasten(rost, w * 1.5, 2.6, w * 1.4, [0, h + 1, 0]); b.kasten(dunkel, w * 1.7, .4, w * 1.6, [0, h + 2.5, 0]);
  for (const s of [-1, 1]) { b.add(stahl, new THREE.TorusGeometry(w * .42, .16, 6, 24), [s * w * .35, h + 4.6, 0], [0, PI / 2, 0]); for (let k = 0; k < 6; k++) b.stab(stahl, [s * w * .35, h + 4.6, 0], [s * w * .35, h + 4.6 + sin(k * PI / 3) * w * .42, cos(k * PI / 3) * w * .42], .05); b.stab(rost, [s * w * .35, h + 2.4, -w * .6], [s * w * .35, h + 4.6, 0], .14); b.stab(rost, [s * w * .35, h + 2.4, w * .6], [s * w * .35, h + 4.6, 0], .14); }
  for (let i = 0; i < 5; i++) b.kasten(lampe, .5, .7, .08, [rr(-w * .4, w * .4), h * rr(.4, .95), w * .3]);
}
function plane3(w, d, durch, seed) { // Zeltbahn mit Durchhang und Zipfeln
  const g = new THREE.PlaneGeometry(w, d, 22, 16).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getZ(i) / d * 2, e = max(abs(u), abs(v)); p.setY(i, -durch * (1 - u * u) * (1 - v * v * .5) + durch * .9 * abs(u * v) - (e > .93 ? .32 + noise3(u * 9, seed, v * 9) * .4 : 0) + (noise3(u * 4, seed, v * 4) - .5) * .28); }
  { const l = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) l.set([g.attributes.uv.getX(i) * 2 - 1, g.attributes.uv.getY(i) * 2 - 1, seed % 17 + .5, Math.min(w, d)], i * 4); g.setAttribute('pl', new THREE.BufferAttribute(l, 4)); }   // Lage im Tuch, damit nur die Fläche schlägt und die Ecken halten
  g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(g.attributes.uv.array, (v, i) => v * (i % 2 ? d : w) * .45), 2)); g.computeVertexNormals(); return g;
}
function stand(b, lichter, x, z, rot, tuch) {
  const { holz, dunkel, lampe, tuchG, rost, blank } = mats(), y = hoehe(x, z), s = floor(rr(1, 999));
  b.in([x, y, z], [0, rot, 0], 1, () => {
    for (const [a, c, h] of [[-3, -2, 3.9], [3, -2, 3.9], [-3, 2.2, 3], [3, 2.2, 3]]) { b.rohr(holz, .09, h + .7, [a, h / 2, c], [rr(-.03, .03), 0, rr(-.03, .03)], 7); b.stab(dunkel, [a, h, c], [a * 1.5, .05, c * 1.6], .014, false); }
    b.add(tuch, plane3(7, 5.2, .75, s), [0, 3.75, .1], [.2, 0, 0]);
    b.kasten(holz, 4.4, .14, 1.3, [0, 1.02, 1.1]); for (const a of [-1.9, 1.9]) b.kasten(holz, .3, 1, 1.1, [a, .5, 1.1]); b.add(tuchG, plane3(4, 1.6, .12, s + 5), [0, 1.16, 1.15]);
    for (let i = 0; i < 9; i++) { const k = R(), px = rr(-2, 2), pz = rr(.75, 1.5); k < .4 ? b.rohr(rost, rr(.09, .17), rr(.2, .45), [px, 1.3, pz], null, 10) : k < .7 ? b.kasten(holz, rr(.25, .5), rr(.2, .35), rr(.25, .4), [px, 1.25, pz], [0, rr(0, 3), 0]) : b.add(blank, new THREE.SphereGeometry(.13, 10, 8), [px, 1.27, pz]); }
    for (let i = 0; i < 4; i++) { const px = -2.2 + i * 1.45, py = 2.75 + (i % 2) * .16; b.stab(dunkel, [px, py + .75, -.2], [px, py + .1, -.2], .01); b.add(lampe, new THREE.SphereGeometry(.075, 8, 6), [px, py, -.2]); b.rohr(dunkel, .11, .06, [px, py + .12, -.2], null, 8); }
    for (let i = 0; i < 4; i++) { const g = rr(.6, 1.05); b.kasten(holz, g, g * .8, g, [rr(-3.4, 3.4), g * .4, rr(-1.9, -.7)], [0, rr(0, 3), 0]); }
  });
  lichter.push(new THREE.Vector3(x, y + 2.7, z));
}
/** Grubenlore: offene, nach oben weitere Wanne mit Spanten, Rahmen, Spurkranzrädern und Erz */
function lore(b, i) {
  const { rost, stahl, dunkel, stein, blank } = mats(), ne = .2;
  for (const s of [-1, 1]) { b.kasten(rost, .07, 1.05, 2.3, [s * .8, 1.15, 0], [0, 0, -s * ne]); b.kasten(rost, 1.62, 1.05, .07, [0, 1.15, s * 1.12], [s * ne * .5, 0, 0]); b.kasten(stahl, .13, .12, 2.62, [s * .94, 1.68, 0]); b.kasten(stahl, 1.95, .12, .13, [0, 1.68, s * 1.24]);
    for (const k of [-.72, 0, .72]) b.kasten(stahl, .08, 1.02, .11, [s * .87, 1.15, k], [0, 0, -s * ne]); b.kasten(dunkel, .16, .2, 2.9, [s * .55, .56, 0]); b.stab(blank, [0, .56, s * 1.4], [0, .56, s * 1.72], .05, false); b.add(dunkel, new THREE.TorusGeometry(.1, .03, 6, 12), [0, .56, s * 1.78], [PI / 2, 0, 0]); b.kasten(dunkel, 1.3, .22, .2, [0, .56, s * 1.4]); b.stab(dunkel, [-.8, .3, s * .72], [.8, .3, s * .72], .055, false);
    for (const q of [-.72, .72]) { b.rohr(stahl, .29, .12, [s * .74, .29, q], [0, 0, PI / 2], 20); b.rohr(blank, .34, .035, [s * .67, .29, q], [0, 0, PI / 2], 20); b.rohr(dunkel, .1, .18, [s * .76, .29, q], [0, 0, PI / 2], 10); for (let k = 0; k < 5; k++) b.kasten(dunkel, .02, .3, .05, [s * .805, .29, q], [k * PI / 5, 0, 0]); } }
  b.kasten(rost, 1.35, .08, 2.1, [0, .68, 0]); if (abs(i) % 3) for (let k = 0; k < 15; k++) b.add(stein, rockGeo(2), [rr(-.55, .55), 1.3 + rr(0, .32), rr(-.85, .85)], [rr(0, 6), rr(0, 6), 0], [rr(.18, .36), rr(.15, .3), rr(.18, .36)]);
}
function fass(b, x, z, y = hoehe(x, z)) { const { rost, dunkel } = mats(); b.rohr(rost, .42, 1.2, [x, y + .6, z], [0, R() * 3, 0], 16); for (const k of [.12, .6, 1.08]) b.add(dunkel, new THREE.TorusGeometry(.43, .03, 5, 18), [x, y + k, z], [PI / 2, 0, 0]); }

/** Flügelzeichen aus blankem Stahl: hier kommt nur weiter, wer die Schwinge gelernt hat. n Federpaare = nötige Flügelschläge */
function fluegelzeichen(b, pos, ry, n) {
  const { blank, dunkel, lampe } = mats(); b.in(pos, [0, ry, 0], 1, () => { b.kasten(dunkel, 1.9, .9 + n * .34, .1, [0, 0, 0]); for (const s of [-1, 1]) for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) b.kasten(blank, .62 - i * .09, .085, .05, [s * (.42 - i * .02), .16 + k * .42 - n * .14 - i * .1, .08], [0, 0, s * (.5 - i * .13)]); b.kasten(lampe, .12, .12, .06, [0, -.28 - n * .12, .08]); });
}
/** Krails Hochbahn über dem Minenhof und das Signalhaus an den Schienen: dazu die obere Ebene jedes Abschnitts. Hinauf kommt nur, wer fliegt */
function hochbahn(b, W) {
  const { stahl, rost, stein, dunkel, holz, lampe, blank, tuchR, tuchB, scheibe } = mats(), RB = seeded(88), q = (a, c) => a + RB() * (c - a), L = (x, y, z) => { b.kasten(lampe, .24, .36, .24, [x, y, z]); W.lichter.push(new THREE.Vector3(x, y - .2, z)); };
  const deck = ([x, z, hx, hz, y]) => { const quer = hx > hz, l = quer ? hx : hz, k = quer ? hz : hx, P = (a, c, h) => quer ? [x + a, h, z + c] : [x + c, h, z + a]; for (let a = -l + .3, i = 0; a < l; a += .62, i++) b.kasten(i % 5 ? rost : stahl, quer ? .57 : k * 2, .12, quer ? k * 2 : .57, P(a, 0, y - .06 - (i % 3) * .008));
    for (const s of [-1, 1]) b.kasten(stahl, quer ? l * 2 : .24, .5, quer ? .24 : l * 2, P(0, s * (k - .12), y - .37)); for (let a = -l + .4; a < l; a += 2.4) b.kasten(dunkel, quer ? .18 : k * 2, .3, quer ? k * 2 : .18, P(a, 0, y - .3)); };
  const gelaender = (x0, z0, x1, z1, y) => { const l = hypot(x1 - x0, z1 - z0), n = max(1, Math.round(l / 1.9)); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); b.stab(stahl, [x, y, z], [x, y + 1.05, z], .04); } for (const h of [.55, 1.05]) b.stab(blank, [x0, y + h, z0], [x1, y + h, z1], .028, false); };
  /** Gittermast vom Boden bis y */
  const mast = (x, z, y, w = .9) => { const u = hoehe(x, z) - .6; b.kasten(stein, w * 2.6, 1.6, w * 2.6, [x, u + .7, z]); for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.stab(rost, [x + s * w, u, z + t * w], [x + s * w * .7, y - .5, z + t * w * .7], .11); for (let h = u + 1.6, i = 0; h < y - 2; h += 2.3, i++) { const k = i % 2 ? 1 : -1; for (const [s, t] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = c => [x + (s ? s * w * .86 : c * w * .86), 0, z + (t ? t * w * .86 : c * w * .86)], A = X(-k), B = X(k); A[1] = h; B[1] = h + 2.1; b.stab(stahl, A, B, .055); } } W.blocker.push([x, z, w * 1.5, y - 1]); };
  STEGE.slice(0, 5).forEach(deck); deck(SIGNAL); STEGE.slice(7).forEach(deck);
  // Obere Ebene: Masten außen, Geländer mit Lücken, Kisten, Tücher und Lampen
  { const rand = ([x, z, a, c, y], seiten) => { for (const s of seiten) { if (s === 'w') gelaender(x - a + .1, z - c + .1, x - a + .1, z + c - .1, y); if (s === 'o') gelaender(x + a - .1, z - c + .1, x + a - .1, z + c - .1, y); if (s === 'n') gelaender(x - a + .1, z - c + .1, x + a * .3, z - c + .1, y); if (s === 's') gelaender(x - a * .3, z + c - .1, x + a - .1, z + c - .1, y); } },
      kisten = ([x, z, , , y], l) => { for (const [a, c, g] of l) b.kasten(holz, g, g * .8, g, [x + a, y + g * .4, z + c], [0, q(0, 1), 0]); }, tuch = (m, x, y, z, w, h, k, quer) => { b.stab(rost, [x - (quer ? 0 : w / 2), y, z - (quer ? w / 2 : 0)], [x + (quer ? 0 : w / 2), y, z + (quer ? w / 2 : 0)], .05); b.add(m, plane3(w, h, .2, k), [x, y - h / 2, z], [PI / 2, 0, quer ? PI / 2 : 0]); };
    const [A, M1, , M2, M3, T, R1, O] = STEGE.slice(7);
    mast(-17, -27, 15, 1.2); rand(A, 'wn'); kisten(A, [[4.8, -3.6, 1], [5.4, -2.4, .7]]); L(-7, 16.5, -29.6); b.stab(rost, [-19, 15, -29.6], [-19, 22, -29.6], .12); tuch(tuchR, -17.4, 21.8, -29.6, 3.2, 3, 91);
    mast(-24, -62, 18, 1.2); mast(-24, -54, 18, 1.2); rand(M1, 'wns'); kisten(M1, [[-6.8, 5.6, 1.1], [-5.6, 6, .8], [6.4, -5.8, .9]]); L(-25.6, 19.6, -51.4); L(-10.6, 19.6, -64.6); tuch(tuchB, -18, 17.6, -50.9, 4, 3, 92);
    mast(11, -66, 18, 1.1); rand(M2, 'on'); kisten(M2, [[4.6, 4, 1], [3.6, 4.4, .7]]); L(12.6, 19.6, -57.8); b.rohr(rost, 1.5, 2.6, [10, 19.6, -65.6], null, 24); for (const k of [18.6, 19.6, 20.6]) b.add(dunkel, new THREE.TorusGeometry(1.54, .06, 6, 28), [10, k, -65.6], [PI / 2, 0, 0]); W.blocker.push([10, -65.6, 1.6, 90, 17]);
    mast(4.5, -86.5, 22, 1); rand(M3, 'on'); L(-2, 23.6, -88); tuch(tuchB, 2, 21.6, -79.4, 3.4, 2.8, 93);
    // Wasserturm am Viadukt, der Kessel hängt unter der Bühne
    mast(-20, -156, 21, 1.3); mast(-10, -156, 21, 1.3); rand(T, 'won'); b.rohr(rost, 3.6, 4.6, [-15, 17.6, -153], null, 34); for (const k of [15.7, 17.6, 19.5]) b.add(dunkel, new THREE.TorusGeometry(3.64, .1, 6, 40), [-15, k, -153], [PI / 2, 0, 0]); b.rohr(rost, .28, 7, [-10, 19.6, -146], [PI / 2, 0, 0], 14); kisten(T, [[5.6, -5.4, 1], [6, -4, .7]]); L(-8, 22.6, -158.4); L(-22, 22.6, -145.6);
    // Wehrgang vor dem Tor
    mast(-1.4, -253, 19, 1.2); mast(14.6, -253, 19, 1.2); rand(R1, 'wo'); for (let k = -8.4; k < 9; k += 2.8) b.kasten(rost, 1.7, 1.15, .22, [6.6 + k, 19.58, -257.8]); kisten(R1, [[-8.6, 3.6, 1], [-7.4, 4, .7]]); L(-2.8, 20.7, -257.6); L(16, 20.7, -248.6); tuch(tuchR, 6.6, 18.6, -247.9, 5, 3.4, 94);
    // Krails Loge über der Arena
    mast(-26, -326, 19, 1.6); rand(O, 'wn'); for (const [s, t] of [[-6.4, -5.4], [-6.4, 5.4], [6.4, -5.4], [6.4, 5.4]]) b.stab(holz, [-26 + s, 19, -326 + t], [-26 + s, 22.6, -326 + t], .1); b.add(tuchR, plane3(13.4, 11.4, .7, 95), [-26, 22.7, -326], [0, 0, .04]); kisten(O, [[-5.6, 3.6, .9]]); L(-26, 21.8, -326); L(-20, 20.4, -331.4); }
  // Aufstieg am rechten Fels
  { const [x, z, , , y] = STEGE[0]; mast(x, z, y, 1.3); gelaender(x + 3.4, z - 2.4, x + 3.4, z + 3.4, y); gelaender(x - 3.4, z + 3.4, x + 3.4, z + 3.4, y); gelaender(x - 3.4, z - 3.4, x + 1, z - 3.4, y); b.stab(rost, [25.3, y, -212.2], [25.3, y + 4.6, -212.2], .14); b.stab(rost, [25.3, y + 4.4, -212.2], [25.9, y + 4.4, -209.5], .11); b.stab(dunkel, [25.3, y + 3, -212.2], [25.7, y + 4.4, -210.6], .06); b.stab(dunkel, [25.9, y + 4.4, -209.8], [25.9, y + 3.9, -209.8], .03, false); L(25.3, y + 4.9, -212.2); for (const [a, c, g] of [[2.3, 1.8, 1], [2.4, .5, .8], [1.2, 2.4, .7]]) b.kasten(holz, g, g * .8, g, [x + a, y + g * .4, z + c], [0, q(0, 1), 0]); }
  { const [x, z, , h, y] = STEGE[1]; mast(x, z - 3.6, y, .8); gelaender(x + 1.6, z + h, x + 1.6, z - h, y); gelaender(x - 1.6, z + h - 1, x - 1.6, z - h + 3, y); L(x + 1.6, y + 1.4, z - h + .2); for (let i = 0; i < 4; i++) b.stab(dunkel, [x + 1.6, y - .3, z + 4 - i * 2.8], [x + 6.5, y + 1.4, z + 4 - i * 2.8], .08); }
  { const [x, z, , , y] = STEGE[2]; mast(x, z, y, 1.3); gelaender(x + 3.6, z - 3.6, x + 3.6, z + 3.6, y); gelaender(x - 3.6, z - 3.6, x + 3.6, z - 3.6, y); b.stab(rost, [x + 3.4, y, z + 3.4], [x + 3.4, y + 4.4, z + 3.4], .14); b.stab(rost, [x + 3.4, y + 4.2, z + 3.4], [x + 1.4, y + 4.2, z + 2.7], .1); b.stab(dunkel, [27.6, y + 4.2, -235.2], [27.6, y + 3.7, -235.2], .03, false); L(x + 3.4, y + 4.7, z + 3.4); b.rohr(rost, .5, 1.2, [x + 2.2, y + .6, z - 2.2], null, 16); b.add(tuchR, plane3(3, 2, .3, 71), [x + 2.3, y + 3.5, z - 2.8], [.25, 0, .1]); for (const [a, c] of [[.8, -3.4], [3.4, -3.4]]) b.stab(holz, [x + a, y, z + c], [x + a, y + 3.8, z + c], .06); }
  // Kranbrücke und Kanzel auf vier Masten
  { const [x, z, hx, hz, y] = KANZEL, [bx, bz, bw, bh] = STEGE[3]; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mast(x + s * 8, z + t * 7, y, 1); for (const s of [-1, 1]) b.kasten(rost, .5, 1.3, hz * 2, [x + s * 8, y - 1, z]);
    gelaender(x - hx + .1, z - hz + .1, x - hx + .1, z + hz - .1, y); gelaender(x - hx, z - hz + .1, x + hx - 4, z - hz + .1, y); gelaender(bx - bw + 2.4, bz + bh - .1, bx + bw - 5, bz + bh - .1, y); gelaender(bx - bw + 2.4, bz - bh + .1, bx + bw - 1, bz - bh + .1, y);
    for (const s of [-1, 1]) { b.kasten(rost, bw * 2, .22, .22, [bx, y - 1.9, bz + s * 1.5]); for (let a = -bw, i = 0; a < bw - 1.5; a += 1.75, i++) b.stab(stahl, [bx + a, y - (i % 2 ? .5 : 1.8), bz + s * 1.5], [bx + a + 1.75, y - (i % 2 ? 1.8 : .5), bz + s * 1.5], .06); }
    // Führerhaus, Winde, Ausleger mit Haken über dem Hof
    b.kasten(dunkel, 4.4, 3.4, 4, [x - 6.6, y + 1.7, z - 6]); b.kasten(scheibe, 3.6, 1.3, .1, [x - 6.6, y + 2.2, z - 3.97]); b.kasten(scheibe, .1, 1.3, 3, [x - 4.37, y + 2.2, z - 6]); b.kasten(rost, 5, .3, 4.6, [x - 6.6, y + 3.55, z - 6]); W.blocker.push([x - 6.6, z - 6, 2.7, 90, y - 1]);
    b.rohr(rost, .9, 2.6, [x - 6.8, y + 1.1, z + 6], [0, 0, PI / 2], 22); for (let k = -1; k < 1.1; k += .22) b.add(dunkel, new THREE.TorusGeometry(.94, .06, 6, 22), [x - 6.8 + k, y + 1.1, z + 6], [0, PI / 2, 0]); b.kasten(stahl, 3.4, .4, 2.2, [x - 6.8, y + .2, z + 6]); W.blocker.push([x - 6.8, z + 6, 1.7, 90, y - 1]);
    const T = [x - 6.6, y + 14, z - 6]; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.stab(rost, [T[0] + s * 1.2, y + 3.6, T[2] + t * 1.2], [T[0] + s * .5, T[1], T[2] + t * .5], .13); for (let h = 4; h < 13; h += 2.2) for (const s of [-1, 1]) { b.stab(stahl, [T[0] + s, y + h, T[2] - 1], [T[0] + s * .9, y + h + 2, T[2] + 1], .06); b.stab(stahl, [T[0] - 1, y + h, T[2] + s], [T[0] + 1, y + h + 2, T[2] + s * .9], .06); }
    const A = [T[0] - 6, y + 10.4, T[2]], B = [24, y + 10.4, -233]; for (const s of [-.7, .7]) b.stab(rost, [A[0], A[1], A[2] + s], [B[0], B[1], B[2] + s], .16); b.stab(rost, [A[0], A[1] + 1.4, A[2]], [B[0], B[1] + 1, B[2]], .13); for (let i = 0; i < 24; i++) { const f = i / 24, g = (i + 1) / 24, o = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; const c = o(f), d = o(g); b.stab(stahl, [c[0], c[1], c[2] - .7], [d[0], d[1] + 1.2, d[2]], .05); b.stab(stahl, [c[0], c[1] + 1.2, c[2]], [d[0], d[1], d[2] + .7], .05); }
    b.stab(dunkel, T, [B[0] - 4, B[1] + 1, B[2]], .05, false); b.stab(dunkel, T, [A[0], A[1] + 1.3, A[2]], .05, false); b.kasten(stein, 2.4, 2.2, 2, [A[0] + .4, A[1] - 1, A[2]]);
    const s = [19.4, 27.6, -232]; for (let h = s[1] + .75, i = 0; h < y + 10.2; h += .34, i++) b.add(dunkel, new THREE.TorusGeometry(.2, .055, 5, 10).scale(1, 1.35, 1), [s[0], h, s[2]], [0, i % 2 ? PI / 2 : 0, 0]);
    L(x + 9.6, y + 1.5, z + 8.6); L(x + 9.6, y + 1.5, z - 8.6); L(x - 4.2, y + 3.2, z - 3.7); L(bx + bw - .3, y + 1.4, bz - bh + .2); for (const [a, c, g] of [[-9, 1.6, 1.1], [-8.6, .2, .8], [6.5, 8, 1], [7.6, 7.8, .7]]) b.kasten(holz, g, g * .8, g, [x + a, y + g * .4, z + c], [0, q(0, 1), 0]); for (const [a, r] of [[2, 80], [-3, 81]]) b.add(a > 0 ? tuchB : tuchR, plane3(3.2, 2.4, .2, r), [x + a, y - 1.9, z + hz - .02], [PI / 2, 0, 0]); }
  // Signalhaus auf dem Viadukt
  { const [x, z, hx, hz, y] = SIGNAL; for (const s of [-1, 1]) { b.stab(rost, [x + s * 3, y - .4, z - hz + .6], [x + s * 2.2, y - 6, z + 4.4], .16); b.stab(rost, [x + s * 3, y - .4, z], [x + s * 2.4, y - 4.6, z + 4.4], .14); } gelaender(x - hx + .1, z - hz + .1, x + hx - .1, z - hz + .1, y); gelaender(x + hx - .1, z - hz, x + hx - .1, z + hz - .4, y); gelaender(x - hx + .1, z - hz, x - hx + .1, z + 1, y);
    b.kasten(holz, 3, 2.8, 2.4, [x + 1.6, y + 1.4, z - 2.6]); b.kasten(rost, 3.5, .2, 3, [x + 1.6, y + 2.9, z - 2.6], [.08, 0, 0]); b.kasten(scheibe, 1.6, .9, .08, [x + 1.6, y + 1.8, z - 1.37]); W.blocker.push([x + 1.6, z - 2.6, 1.7, 90, y - 1]); b.stab(rost, [x - 2.9, y, z + 3.6], [x - 2.9, y + 5.4, z + 3.6], .12); b.kasten(dunkel, .5, 1.3, .4, [x - 2.9, y + 4.6, z + 3.6]); L(x - 2.9, y + 4.9, z + 3.86); L(x + 3, y + 2.4, z - 1.2);
    b.stab(rost, [11.9, y - .4, -136.2], [11.9, y + 4.2, -136.2], .13); b.stab(rost, [11.9, y + 4, -136.2], [10.8, y + 4, -136.9], .1); b.stab(dunkel, [11, y + 4, -136.9], [11, y + 3.7, -136.9], .03, false); L(11.9, y + 4.5, -136.2); }
}
/** Dächer der Wasserhändler, Verladerampe mit vergessenem Schacht, Krails Tresor */
function geheimbauten(b, W) {
  const { stein, stahl, rost, dunkel, holz, lampe, blank, tuchR, tuchB, tuchG } = mats(), RB = seeded(321), q = (a, c) => a + RB() * (c - a), L = (x, y, z) => W.lichter.push(new THREE.Vector3(x, y, z));
  // Häuser
  KLOTZ.slice(0, 3).forEach(([x, z, a, c, h], i) => { b.kasten(stein, a * 2, h + 5, c * 2, [x, (h - 5) / 2 - .12, z]); b.kasten(holz, a * 2 + .5, .22, c * 2 + .5, [x, h - .11, z]); for (let k = -a + .5; k < a; k += 1.4) b.kasten(dunkel, .16, .16, c * 2 + 1, [x + k, h - .32, z]);
    for (const s of [-1, 1]) { b.kasten(rost, .16, h + 4, .16, [x - a - .04, h / 2 - 2, z + s * (c - .5)]); b.kasten(holz, a * 2 + .3, .5, .16, [x, h + .2, z + s * (c + .1)]); }
    for (const s of [-1, 1]) { const y = h - 1.7, zz = z + s * c * .48; b.kasten(dunkel, .1, 1.1, .9, [x - a - .02, y, zz]); b.kasten(lampe, .06, .8, .62, [x - a - .06, y, zz]); for (const v of [-.16, .16]) b.kasten(dunkel, .1, .86, .05, [x - a - .08, y, zz + v]); b.add([tuchR, tuchB, tuchG][(i + (s > 0 ? 1 : 0)) % 3], plane3(1.9, 1.5, .16, 40 + i), [x - a - .8, y + .95, zz], [0, 0, .42]); }
    L(x - a - 1.2, h - 1.2, z); });
  { const [x, z, a, , h] = KLOTZ[0]; b.rohr(rost, 1.15, 2.1, [x + 2.9, h + 1.3, z + 2.9], null, 24); for (const k of [.4, 1.3, 2.2]) b.add(dunkel, new THREE.TorusGeometry(1.18, .06, 6, 26), [x + 2.9, h + k, z + 2.9], [PI / 2, 0, 0]); W.blocker.push([x + 2.9, z + 2.9, 1.3]); fluegelzeichen(b, [x - a - .16, 1.75, z], -PI / 2, 1); b.stab(dunkel, [x - 4.4, h, z - 4.4], [x - 4.4, h + 3.4, z - 4.4], .06); b.add(tuchR, plane3(1.6, 1.1, .12, 71), [x - 3.6, h + 2.8, z - 4.4], [PI / 2, 0, 0]); }
  { const [x, z, , , h] = KLOTZ[2]; for (const [u, v] of [[-3.8, -3.4], [-3.8, 3.4], [4, -3.4], [4, 3.4]]) b.rohr(holz, .09, 3.4, [x + u, h + 1.7, z + v], [q(-.03, .03), 0, q(-.03, .03)], 7); b.add(tuchB, plane3(9, 7.8, .8, 77), [x, h + 3.5, z], [0, 0, -.05]); for (let i = 0; i < 5; i++) fass(b, x + 3.9 - q(0, .9), z - 3 + i * .95, h); b.add(lampe, new THREE.SphereGeometry(.11, 8, 6), [x + .4, h + 2.6, z]); L(x + .4, h + 2.4, z); }
  // Rampe und Stolleneingang
  { const [x, z, a, c, h] = KLOTZ[3]; b.kasten(stein, a * 2, h + 5, c * 2, [x, (h - 5) / 2 - .1, z]); b.kasten(rost, a * 2 + .3, .24, c * 2 + .3, [x, h - .12, z]); for (let k = -c + .8; k < c; k += 1.6) b.kasten(dunkel, .3, h, .3, [x + a + .05, h / 2 - .2, z + k]); fluegelzeichen(b, [x + a + .24, 1.75, z], PI / 2, 1);
    for (const u of [-46.6, -50, -53.4]) { for (const s of [-1, 1]) b.kasten(holz, .38, 4.6, .38, [u, h + 2.1, z + s * 2.75], [s * .05, 0, 0]); b.kasten(holz, .44, .44, 6.6, [u, h + 4.3, z]); b.kasten(dunkel, .5, .12, .5, [u, h + 3.95, z - 2.6]); } b.kasten(lampe, .22, .36, .22, [-46.3, h + 3.6, z + 1.7]); b.kasten(lampe, .22, .36, .22, [-53.1, h + 3.6, z - 1.7]); L(-45.6, h + 3.2, z + 1.5); L(-53, h + 3.2, z - 1.4);
    for (let u = -37; u > -58; u -= .9) b.kasten(holz, .28, .1, 2, [u, h + .03, z + q(-.05, .05)], [0, q(-.06, .06), 0]); for (const s of [-.7, .7]) b.stab(blank, [-36.8, h + .14, z + s], [-58, h + .14, z + s], .04); }
  // Prüfplatz der alten Wache: Sternring im Boden, zerbrochene Säulen, Ketten
  { const { x, z, y, r } = SCHACHT, Y = y + .1; for (const [rr0, w] of [[6.4, .2], [6, .07], [2.1, .12]]) b.add(blank, new THREE.TorusGeometry(rr0, w, 5, 72), [x, Y - .02, z], [PI / 2, 0, 0], [1, 1, .35]); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.stab(i % 2 ? rost : blank, [x + cos(a) * 2.1, Y, z + sin(a) * 2.1], [x + cos(a + (i % 2 ? .12 : 0)) * 6, Y, z + sin(a) * 6], i % 2 ? .04 : .08); }
    for (let i = 0; i < 9; i++) { const a = .52 + i * .642; if (abs(Math.atan2(sin(a), cos(a))) < .45) continue; const px = x + cos(a) * (r - 1.1), pz = z + sin(a) * (r - 1.1), h = i % 3 === 1 ? q(1.4, 2.4) : q(5.5, 8); b.kasten(stein, 1.5, .5, 1.5, [px, y + .2, pz], [0, -a, 0]); b.rohr(stein, .55, h, [px, y + h / 2, pz], [i % 3 === 1 ? q(-.06, .06) : 0, 0, 0], 12); if (h > 4) { b.kasten(stein, 1.45, .5, 1.45, [px, y + h, pz], [0, -a, 0]); b.kasten(lampe, .3, .42, .3, [px - cos(a) * .75, y + 3.1, pz - sin(a) * .75], [0, -a, 0]); if (i % 2) L(px - cos(a) * 1.4, y + 3.2, pz - sin(a) * 1.4); } W.blocker.push([px, pz, .85]); }
    b.in([x - r - .2, y + 4.4, z], [0, PI / 2, 0], 1, () => { b.add(rost, new THREE.TorusGeometry(2.2, .16, 8, 40), [0, 0, 0]); for (let i = 0; i < 8; i++) { const a = i * PI / 4, l = i % 2 ? 1.2 : 2.1; b.stab(blank, [0, 0, .05], [cos(a) * l, sin(a) * l, .05], .1); } }); }
  // Krails Tresor
  { const [x, z, a, c, h] = KLOTZ[4], f = x + a; b.kasten(stahl, a * 2, h + 4, c * 2, [x, (h - 4) / 2 - .1, z]); b.kasten(rost, a * 2 + .3, .26, c * 2 + .3, [x, h - .13, z]); for (const s of [-1, 1]) { b.kasten(dunkel, .5, h, .7, [f, h / 2, z + s * (c - .5)]); b.kasten(lampe, .1, .7, .3, [f + .28, h - 1.2, z + s * (c - .5)]); }
    b.in([f + .1, 2.3, z], [0, PI / 2, 0], 1, () => { b.rohr(rost, 1.75, .34, [0, 0, 0], [PI / 2, 0, 0], 40); b.add(blank, new THREE.TorusGeometry(1.75, .14, 8, 44), [0, 0, .12]); b.add(blank, new THREE.TorusGeometry(.62, .06, 8, 28), [0, 0, .42]); b.rohr(dunkel, .2, .5, [0, 0, .25], [PI / 2, 0, 0], 16); for (let i = 0; i < 8; i++) { const w = i * PI / 4; b.rohr(blank, .1, .16, [cos(w) * 1.4, sin(w) * 1.4, .2], [PI / 2, 0, 0], 10); if (i < 6) b.stab(blank, [0, 0, .42], [cos(i * PI / 3) * .62, sin(i * PI / 3) * .62, .42], .035, false); } });
    fluegelzeichen(b, [f + .16, 2.3, z + 3.4], PI / 2, 2); for (let i = 0; i < 7; i++) b.kasten(i % 2 ? holz : rost, q(.8, 1.3), q(.6, 1), q(.8, 1.2), [x - a + q(.9, 2), h + .4, z - c + .9 + i * 1.5], [0, q(-.3, .3), 0]); L(f + 1.2, h - .8, z - 3); L(x - 1, h + 2.4, z); b.stab(dunkel, [x - 1, h, z + 4.4], [x - 1, h + 2.9, z + 4.4], .06); b.kasten(lampe, .26, .4, .26, [x - 1, h + 2.7, z + 4.2]); }
}

/** Für jeden Bodenpunkt: bis zu welcher Höhe reicht der Schatten der Wände zur Sonne hin? */
function bergschatten() {
  const S = 3, W = 128, H = 188, h = new Float32Array(W * H), o = new Uint16Array(W * H), l = hypot(SONNE.x, SONNE.z), dx = SONNE.x / l, dz = SONNE.z / l, k = SONNE.y / l;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) h[j * W + i] = hoehe(-190 + i * S, -500 + j * S);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let m = -90; for (let t = 4; t < 130; t += 2.2) { const x = i + dx * t / S, z = j + dz * t / S; if (x < 0 || z < 0 || x >= W - 1 || z >= H - 1) break; const a = floor(x), c = floor(z), u = x - a, v = z - c, q = c * W + a; m = max(m, (h[q] * (1 - u) + h[q + 1] * u) * (1 - v) + (h[q + W] * (1 - u) + h[q + W + 1] * u) * v - k * t); } o[j * W + i] = THREE.DataUtils.toHalfFloat(m); }
  const t = new THREE.DataTexture(o, W, H, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; BERG.value = t;
}
/** Büschel aus gebogenen Halmen */
function halme() {
  const p = [], n = [], u = [], RH = seeded(9); for (let i = 0, k0 = matchMedia('(pointer:coarse)').matches ? 15 : 26; i < k0; i++) { const a = RH() * 6.28, r = RH() * .16, h = .22 + RH() * .42, k = .1 + RH() * .3, w = .008 + RH() * .008, dx = cos(a), dz = sin(a), q = [-dz * w, dx * w]; let v = [];
    for (let j = 0; j <= 3; j++) { const t = j / 3, x = dx * (r + k * t * t), z = dz * (r + k * t * t), y = h * t * (1 - t * .18), b = 1 - t * .92; v.push([x + q[0] * b, y, z + q[1] * b, t], [x - q[0] * b, y, z - q[1] * b, t]); }
    for (let j = 0; j < 3; j++) for (const m of [0, 1, 2, 1, 3, 2]) { const o = v[j * 2 + m]; p.push(o[0], o[1], o[2]); n.push(dx * .4, .9, dz * .4); u.push(i / 26, o[3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
function halmStoff() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide });
  return chain(m, 'halm', sh => { sh.uniforms.wz = WIND.time; sh.vertexShader = 'uniform float wz;varying vec2 vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=uv;{vec3 o=instanceMatrix[3].xyz;float k=uv.y*uv.y*(.07+.05*sin(wz*2.3+o.x*.6+o.z*.4)+.03*sin(wz*5.1+uv.x*20.));transformed.x+=k;transformed.z+=k*.6;}'); sh.fragmentShader = 'varying vec2 vH;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=mix(vec3(.17,.105,.06),mix(vec3(.62,.44,.22),vec3(.44,.36,.19),fract(vH.x*7.3)),vH.y)*(.75+fract(vH.x*17.)*.5);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); });
}
/** Staubkörnchen im Gegenlicht, wandern mit der Kamera */
/** Sichtbarer Aufwind: gedrehte Schlieren, aufsteigende Ringe und mitgerissene Federn */
function windsaeule({ x, z, r, oben }) {
  const G = new THREE.Group(), u = { t: { value: 0 }, d: { value: 1 } }, unten = -26, H = oben + 3 - unten; G.position.set(x, 0, z);
  const vs = 'varying vec2 u;varying float r;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);r=abs(dot(n,normalize(p.xyz)));gl_Position=projectionMatrix*p;}';
  const fs = `varying vec2 u;varying float r;uniform float t,k,o,d;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p,float w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,w),b=mod(i.x+1.,w);return mix(mix(h(vec2(a,i.y)),h(vec2(b,i.y)),f.x),mix(h(vec2(a,i.y+1.)),h(vec2(b,i.y+1.)),f.x),f.y);}
    void main(){float x=u.x+u.y*k,y=u.y;float s=n(vec2(x*22.,y*7.-t*2.1),22.)*.65+n(vec2(x*46.,y*13.-t*3.4),46.)*.35;float a=smoothstep(.6,.86,s)*.7+smoothstep(.35,.8,s)*.1;
    a*=smoothstep(0.,.3,y)*smoothstep(1.,.86,y)*(.35+.65*smoothstep(1.,.15,r))*o*d;gl_FragColor=vec4(vec3(1.,.97,.9),a);}`;
  const mat = (k, o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: u.t, d: u.d, k: { value: k }, o: { value: o } }, vertexShader: vs, fragmentShader: fs });
  for (const [q, k, o] of [[1, 1.2, .78], [.6, 2.1, .45]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * q, r * q * .82, H, 40, 1, true), mat(k, o)); m.position.y = unten + H / 2; m.renderOrder = 6; m.userData.noEnhance = true; G.add(m); }
  const ringe = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(r * .8, r * .9, 56), new THREE.MeshBasicMaterial({ color: 0xfff6e4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -PI / 2; m.renderOrder = 6; m.userData.noEnhance = true; G.add(m); return m; });
  const fg = new THREE.PlaneGeometry(.16, .62, 1, 4), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const y = fp.getY(i); fp.setX(i, fp.getX(i) * (1 - abs(y) * 2.6)); fp.setZ(i, y * y * .5); } const N = 46, federn = new THREE.InstancedMesh(fg, new THREE.MeshBasicMaterial({ color: 0xd9cdb6, side: THREE.DoubleSide }), N); federn.frustumCulled = false; federn.userData.noEnhance = true; G.add(federn);
  const Q = new THREE.Object3D(), z1 = i => { const s = sin(i * 91.7) * 4375.5; return s - Math.floor(s); };
  G.takt = t => { u.t.value = t; u.d.value += ((G.drin ? .45 : 1) - u.d.value) * .08; ringe.forEach((m, i) => { const f = (t * .16 + i / 5) % 1; m.position.y = lerp(-14, oben, f); m.scale.setScalar(.85 + .2 * sin(f * 9 + i)); m.material.opacity = (G.drin ? .16 : .3) *  sst(0, .15, f) * sst(1, .8, f); });
    for (let i = 0; i < N; i++) { const f = (t * (.1 + z1(i) * .09) + z1(i + 60)) % 1, a = t * (1.1 + z1(i + 9)) + i * 2.4, q = r * (.3 + .62 * z1(i + 31)); Q.position.set(cos(a) * q, lerp(-16, oben + 1, f), sin(a) * q); Q.rotation.set(t * 2 + i, a, t * 1.3 + i * 2); Q.scale.setScalar(sst(0, .08, f) * sst(1, .9, f) * (.6 + z1(i + 5) * .8) + .001); Q.updateMatrix(); federn.setMatrixAt(i, Q.matrix); } federn.instanceMatrix.needsUpdate = true; };
  G.takt(0); return G;
}
function flimmer() {
  const N = 420, s = new Float32Array(N * 3).map(() => Math.random()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: WIND.time, sd: { value: SONNE.clone().normalize() } },
    vertexShader: 'uniform float t;uniform vec3 sd;varying float a;void main(){vec3 B=vec3(26.,9.,26.),w=position*B+vec3(t*.7,sin(t*.4+position.x*40.)*.5+t*.05,t*.35+cos(t*.5+position.z*30.)*.4);vec3 p=mod(w-cameraPosition,B)-B*.5+cameraPosition;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=length(p-cameraPosition);a=smoothstep(13.,7.,d)*smoothstep(.6,2.5,d)*(.18+1.1*pow(max(dot((p-cameraPosition)/d,sd),0.),2.))*(.6+.4*sin(t*2.+position.y*50.));gl_PointSize=projectionMatrix[1][1]*(3.+position.y*7.)/-v.z*2.2;}',
    fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.74,.46)*a*smoothstep(1.,.1,r)*.55,1.);}' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.userData.noEnhance = true; return p;
}

export function baueWelt(scene) {
  const W = { lichter: [], t: 0, blocker: [] }, m = mats(), boden = khepriBoden({ schlank: matchMedia('(pointer:coarse)').matches }); bergschatten();
  const g = new THREE.Mesh(gelaende(), boden); g.receiveShadow = g.castShadow = true; g.userData.noEnhance = true; scene.add(g);
  W.himmel = himmel(); scene.add(W.himmel);
  // Fernkulisse
  const fern = [[-210, -190, 60, 105], [-330, -80, 85, 120], [-260, -420, 90, 130], [230, -260, 75, 110], [330, -120, 95, 115], [290, -470, 95, 150], [-90, -560, 80, 105], [90, -610, 95, 135], [-420, -300, 120, 160], [430, -330, 120, 150], [0, -760, 150, 170], [-300, -650, 120, 150], [320, -700, 130, 140], [-230, 160, 100, 110], [240, 170, 100, 120]];
  fern.forEach(([x, z, r, h], i) => { const t = new THREE.Mesh(tafelberg(r, h, i * 3.7 + 1), boden); t.position.set(x, -30, z); t.userData.noEnhance = true; scene.add(t); });
  const weit = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-PI / 2), boden); weit.position.y = -46; weit.userData.noEnhance = true; const loch = weit.clone(); void loch; weit.position.y = -80; scene.add(weit);

  const b = new Bau();
  // Viadukt quer über die Schlucht, der Zug fährt darüber
  W.gleisY = 21; W.gleisZ = -139; viadukt(b, W.gleisY, W.gleisZ, -330, 330);
  // zerbrochene Straßenbrücke
  for (const [z0, dir] of [[ORT.kante + 2, -1], [ORT.drueben - 2, 1]]) { const y = 0, X = dir < 0 ? 6 : 0; for (let i = 0; i < 5; i++) { const l = 12.3 - abs(i - 2) * rr(1.5, 3.4) * .15; b.kasten(m.rost, 1.65, .4, l, [X - 3.4 + i * 1.7, y - .1 - (i % 2) * .03, z0 + dir * (l / 2 - 5)], [dir * rr(-.01, .03), 0, rr(-.012, .012)]); }
    for (const s of [-1, 1]) { b.kasten(m.stahl, .4, 1, 12, [X + s * 4.3, y - .5, z0 + dir * 1.5]); for (let k = -4; k < 7; k += 2.2) b.stab(m.stahl, [X + s * 4.3, y, z0 + dir * k], [X + s * 4.35, y + 1.1, z0 + dir * k], .05); b.stab(m.stahl, [X + s * 4.35, y + 1.1, z0 - dir * 4], [X + s * 4.35, y + 1.05, z0 + dir * 6.4], .045); } for (let i = 0; i < 7; i++) { const x = X + rr(-4, 4); b.stab(m.dunkel, [x, y - .3, z0 + dir * rr(5, 7)], [x + rr(-1, 1), y - rr(2, 7), z0 + dir * rr(8, 10)], .05); } }
  for (const [x, z, hx, hz, h] of BRUECKE.slice(1, 3)) {   // stehen gebliebene Pfeiler mit Bohlenrest
    b.kasten(m.stein, hx * 2 - 1.4, 78, hz * 2 - 1.4, [x, h - 40.6, z]); b.kasten(m.stein, hx * 2 - .1, 1.5, hz * 2 - .1, [x, h - 1.05, z]); b.kasten(m.stein, hx * 2 - .6, 1, hz * 2 - .6, [x, h - 14, z]);
    for (let i = 0; i < 5; i++) b.kasten(m.rost, 1.2, .3, hz * 2 + .5 - (i % 2) * .4, [x - 2.56 + i * 1.28, h - .15 - (i % 2) * .02, z]);
    for (const s of [-1, 1]) { b.stab(m.stahl, [x + s * 3, h - .1, z + 2.6], [x + s * 3, h + 1.1, z + 2.6], .06); b.stab(m.stahl, [x + s * 3, h - .1, z - 2.4], [x + s * 3.1, h + .8, z - 2.6], .06); b.stab(m.dunkel, [x + s * 1.4, h - .4, z + s * 3], [x + s * 1.9, h - 3.6, z + s * 3.7], .06); }
    b.kasten(m.lampe, .22, .3, .22, [x + 3, h + 1.22, z + 2.6]);
  }
  // Sturmwarte: Mastenkranz mit Tuch, Winddrehkreuz; am Brückenkopf zeigt ein Wimpel zum Aufwind
  { const [x, z, r, h] = STURM; for (let i = 0; i < 6; i++) { const a = 1.9 + i * .72, X = x + cos(a) * (r - .9), Z = z + sin(a) * (r - .9), l = 4.4 + (i % 3) * .9; b.stab(m.dunkel, [X, h - 1, Z], [X + cos(a) * .4, h + l, Z + sin(a) * .4], .08); b.add(i % 2 ? m.tuchR : m.tuchB, plane3(1.9, .8, .16, 60 + i), [X + 1, h + l - .5, Z], [PI / 2, 0, 0]); if (i % 2) { b.kasten(m.lampe, .24, .36, .24, [X, h + 2.1, Z]); W.lichter.push(new THREE.Vector3(X, h + 2.1, Z)); } }
    fluegelzeichen(b, [x + r + .5, h - 3, z - 1], PI / 2, 1); }
  hochbahn(b, W);
  // Fördertürme auf den Absätzen, Bänder dazwischen
  const T = [[-57, -41, 44], [-66, -96, 34], [58, -186, 40], [-60, -214, 50], [-74, -240, 36], [64, -246, 46], [88, -60, 40], [-128, -150, 60], [120, -170, 55]];
  for (const [x, z, h] of T) b.in([x, hoehe(x, z) - 1, z], [0, rr(-.3, .3), 0], 1, () => foerderturm(b, h, 4 + h * .06));
  for (const [i, j] of [[0, 1], [3, 4], [2, 5], [7, 0]]) { const p = T[i], q = T[j], A = [p[0], hoehe(p[0], p[1]) + p[2] * .72, p[1]], B = [q[0], hoehe(q[0], q[1]) + q[2] * .6, q[1]]; for (const s of [-1, 1]) b.stab(m.rost, [A[0] + s * .9, A[1], A[2]], [B[0] + s * .9, B[1], B[2]], .22); const N = 14; for (let k = 0; k < N; k++) { const f = k / N, x = lerp(A[0], B[0], f), y = lerp(A[1], B[1], f), z = lerp(A[2], B[2], f); b.kasten(m.stahl, 2, .15, .5, [x, y, z]); if (k % 4 == 2 && !imBau(x, z)) b.stab(m.stahl, [x, y, z], [x, hoehe(x, z), z], .25); } }
  // Markt
  for (const [x, z, r, t] of [[-15, -30, .7, 'tuchR'], [-19, -43, 1.2, 'tuchB'], [-16, -57, 1.6, 'tuchR'], [16, -36, -1, 'tuchB'], [21, -49, -1.4, 'tuchR'], [15, -63, -1.9, 'tuchG'], [-21, -70, 1.9, 'tuchB']]) { const X = x + mitte(z); stand(b, W.lichter, X, z, r, m[t]); W.blocker.push([X, z, 3.1]); }
  for (let i = 0; i < 26; i++) { const z = rr(-22, -78), s = R() < .5 ? -1 : 1, x = mitte(z) + s * rr(9, 24); R() < .55 ? fass(b, x, z) : b.kasten(m.holz, rr(.7, 1.3), rr(.6, 1), rr(.7, 1.2), [x, hoehe(x, z) + .4, z], [0, rr(0, 3), 0]); }
  for (let i = 0; i < 16; i++) { const z = rr(-14, -100), s = i % 2 ? 1 : -1, x = mitte(z) + s * (breite(z) - rr(5, 9)), h = rr(4, 8), y = hoehe(x, z); b.rohr(m.dunkel, .17, h, [x, y + h / 2, z], [rr(-.05, .05), 0, rr(-.05, .05)], 8); b.kasten(m.dunkel, 1.5, .14, .14, [x, y + h * .9, z], [0, rr(0, 3), 0]); }
  // Minenhof: Loren, Tanks, Rohre
  for (let i = 0; i < 9; i++) { const z = rr(-182, -246), s = i % 2 ? 1 : -1, x = mitte(z) + s * rr(17, 27), y = hoehe(x, z), r = rr(1.6, 2.7), h = rr(4, 8); b.rohr(m.rost, r, h, [x, y + h / 2, z], null, 26); b.add(m.stahl, new THREE.SphereGeometry(r, 26, 8, 0, 6.3, 0, PI / 2), [x, y + h, z], null, [1, .35, 1]); for (let k = .1; k < 1; k += .29) b.add(m.dunkel, new THREE.TorusGeometry(r + .04, .08, 6, 30), [x, y + h * k, z], [PI / 2, 0, 0]); b.stab(m.stahl, [x + r, y + .8, z], [x + s * 9, y + .8, z + 2], .2, false); b.rohr(m.stein, r * 1.12, .5, [x, y + .1, z], null, 26);
    b.in([x, y, z], [0, s > 0 ? -PI / 2 + .5 : PI / 2 - .5, 0], 1, () => { for (const q of [-.24, .24]) b.stab(m.dunkel, [q, .2, r + .16], [q, h + .5, r + .16], .03); for (let k = .5; k < h + .4; k += .34) b.stab(m.dunkel, [-.24, k, r + .16], [.24, k, r + .16], .018, false); b.rohr(m.rost, .2, .4, [.95, 1.3, r * .86], [PI / 2, 0, 0], 14); b.rohr(m.blank, .28, .07, [.95, 1.3, r * .86 + .2], [PI / 2, 0, 0], 14); b.add(m.tuchR, new THREE.TorusGeometry(.2, .025, 6, 20), [.95, 1.3, r * .86 + .34]); b.stab(m.dunkel, [.75, 1.3, r * .86 + .34], [1.15, 1.3, r * .86 + .34], .018, false); }); W.blocker.push([x, z, r + .4]); }
  for (let i = 0; i < 12; i++) { const z = rr(-180, -262), x = mitte(z) + rr(-22, 22), y = hoehe(x, z); if (abs(x - mitte(z)) < 6) continue; b.in([x, y, z], [0, rr(0, 6), rr(-.06, .06)], 1, () => lore(b, i)); W.blocker.push([x, z, 1.5]); }
  { const at = (z, s) => { const x = mitte(z) - 5 + s; return [x, hoehe(mitte(z) - 5, z) + .2, z]; }; for (let z = -168; z > -288; z -= .78) { const p = at(z, 0); b.kasten(m.holz, 2.3 + rr(-.15, .15), .16, .3, [p[0], p[1] - .14, z], [rr(-.02, .02), rr(-.05, .05), rr(-.02, .02)]); }
    for (let z = -168; z > -288; z -= 2) for (const s of [-.72, .72]) { b.stab(m.blank, at(z, s), at(z - 2, s), .035); b.stab(m.rost, at(z, s).map((v, i) => i === 1 ? v - .06 : v), at(z - 2, s).map((v, i) => i === 1 ? v - .06 : v), .055); }
    for (const z of [-196, -231, -262]) { const p = at(z, 0); b.in([p[0], p[1] + .02, z], [0, -.05, 0], 1, () => lore(b, z)); W.blocker.push([p[0], z, 1.5]); } }
  // Tor zur Arena
  { const z = ORT.tor, x = mitte(z), y = hoehe(x, z) - 1; for (const s of [-1, 1]) { b.kasten(m.stein, 5, 20, 6, [x + s * 10, y + 10, z]); b.kasten(m.rost, 5.6, 1.4, 6.6, [x + s * 10, y + 14, z]); b.kasten(m.lampe, .5, .9, .2, [x + s * 7.4, y + 9, z + 2]); W.lichter.push(new THREE.Vector3(x + s * 7, y + 8, z + 3)); } b.kasten(m.rost, 27, 3, 4, [x, y + 20.5, z]); b.kasten(m.dunkel, 24, 1, 5, [x, y + 18.6, z]); for (let i = -4; i < 5; i++) b.stab(m.dunkel, [x + i * 1.6, y + 18, z], [x + i * 1.6, y + rr(11, 15), z], .06); }
  // Arena: Krails Verladeplatz – Prangerbalken, Käfigwagen, Masten
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + .3, r = 53, x = cos(a) * r, z = ORT.arena[1] + sin(a) * r; if (z > -306) continue; const y = hoehe(x, z), h = rr(9, 15); b.in([x, y, z], [0, -a + PI / 2, 0], 1, () => { b.kasten(m.dunkel, .9, h, .9, [0, h / 2, 0]); b.kasten(m.rost, .7, .7, 6, [0, h - .6, 2]); b.stab(m.rost, [0, h - 4, 0], [0, h - .8, 3.4], .22); b.kasten(m.lampe, .4, .4, .4, [0, h - 1.4, 4.4]); }); if (i % 2) W.lichter.push(new THREE.Vector3(x * .9, y + h - 2, ORT.arena[1] + (z - ORT.arena[1]) * .9)); }
  geheimbauten(b, W);
  scene.add(b.fertig());

  // Felsbrocken
  const fg = [rockGeo(4), rockGeo(2)], felder = {}, D = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < 2600 && n < 420; i++) { const z = rr(8, -412), w = breite(z), k = R(), s = R() < .5 ? -1 : 1, x = mitte(z) + s * (k < .72 ? w - rr(-3, 6) : rr(6, w)); if (z < ORT.kante + 6 && z > ORT.drueben - 6) continue; if (abs(grund(x + 1.5, z) - grund(x - 1.5, z)) + abs(grund(x, z + 1.5) - grund(x, z - 1.5)) > 2.6) continue; const gr = k < .72 ? rr(.5, 2.6) : rr(.12, .5); if (hypot(x, z - ORT.arena[1]) < 44 && gr > .5) continue; D.position.set(x, hoehe(x, z) + gr * .15, z); D.rotation.set(R() * 6, R() * 6, R() * 6); D.scale.set(gr * rr(.8, 1.4), gr * rr(.55, .9), gr * rr(.8, 1.3)); D.updateMatrix(); if (imBau(x, z)) continue; n++; const fk = `${Math.floor(-z / 70)}${gr > 1 ? 'a' : 'b'}`; (felder[fk] ||= []).push(D.matrix.clone()); if (gr > .9 && abs(x - mitte(z)) < w - 1) W.blocker.push([x, z, gr * 1.1]); }
  for (const k in felder) { const m = new THREE.InstancedMesh(fg[k.endsWith('a') ? 0 : 1], boden, felder[k].length); felder[k].forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = k.endsWith('a'); m.receiveShadow = true; m.userData.noEnhance = true; scene.add(m); }

  // Kiesel, Schutt und trockenes Gras, abschnittsweise damit nur Sichtbares gezeichnet wird
  { const kg = rockGeo(1), hg = halme(), hm = halmStoff(); kg.deleteAttribute('uv1');
    const streue = (geo, mat, je, fn, schatten) => { for (let a = 0; a < 6; a++) { const l = []; for (let i = 0; i < je * 3 && l.length < je; i++) { const z = 6 - (a + R()) * 70, w = breite(z), x = mitte(z) + rr(-w - 2, w + 2); if (z < ORT.kante + 1 && z > ORT.drueben - 1 || abs(grund(x + .6, z) - grund(x - .6, z)) > 1.1) continue; if (!fn(x, z, abs(x - mitte(z)), w) || imBau(x, z)) continue; D.position.y = hoehe(x, z) + D.position.y; D.position.x = x; D.position.z = z; D.updateMatrix(); l.push(D.matrix.clone()); } const q = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((x, i) => q.setMatrixAt(i, x)); q.receiveShadow = true; q.castShadow = schatten; q.userData.noEnhance = true; scene.add(q); } };
    streue(kg, boden, 520, (x, z, d, w) => { if (R() > .25 + d / w) return false; const g = R() ** 3 * .2 + .03; D.position.set(0, g * .1, 0); D.rotation.set(R() * 6, R() * 6, R() * 6); D.scale.set(g * rr(.8, 1.5), g * rr(.5, .9), g * rr(.8, 1.3)); return true; }, false);
    streue(hg, hm, 330, (x, z, d, w) => { if (d < 5 || noise3(x * .12, 21, z * .12) < .5) return false; const g = rr(.55, 1.25); D.position.set(0, -.03, 0); D.rotation.set(0, R() * 6, 0); D.scale.set(g, g * rr(.7, 1.2), g); return true; }, false); W.halme = hm; }
  // Bruchwand vor der Kammer: geschichtete Platten, dahinter Dunkel
  { const [bx, bz] = KAMMER.wand, G = new THREE.Group(), geo = rockGeo(5), RB = seeded(77), q = (a, b) => a + RB() * (b - a); for (let i = 0; i < 26; i++) { const o = new THREE.Mesh(geo, boden); o.position.set(bx + q(-1, 1), hoehe(bx, bz) + q(0, 4.6), bz + q(-3.4, 3.4)); o.rotation.set(q(0, 6), q(0, 6), q(0, 6)); o.scale.set(q(.8, 1.4), q(.7, 1.3), q(.9, 1.7)); o.castShadow = o.receiveShadow = true; o.userData.noEnhance = true; G.add(o); } scene.add(G); const bl = [bx, bz, 3.6]; W.bruch = { p: new THREE.Vector3(bx, hoehe(bx, bz), bz), kraft: 3, zu: true, G, bl }; W.blocker.push(bl); }
  W.brichAuf = () => { const B = W.bruch; if (!B.zu) return; B.zu = false; scene.remove(B.G); W.blocker.splice(W.blocker.indexOf(B.bl), 1); };
  { const [x, z] = NADEL, y = hoehe(x, z); W.lichter.push(new THREE.Vector3(x + 1.5, y + 1.6, z), new THREE.Vector3(KAMMER.x1, hoehe(KAMMER.x1, KAMMER.z) + 2.4, KAMMER.z)); }
  W.basalt = baueBasalt(scene, W, ORT, mitte, hoehe, breite); W.zug = zug(); W.zug.rotation.y = PI / 2; W.zug.position.set(-200, W.gleisY, W.gleisZ); scene.add(W.zug);
  // Staubschwaden
  for (const [x, y, z, sx, sz] of [[0, 0, -30, 26, 20], [0, 0, -80, 20, 20], [0, -26, -138, 60, 14], [0, 0, -210, 34, 34], [0, 0, -350, 50, 50]]) { const p = particleField({ pos: [x, y + .6, z], n: 46, spread: [sx, .8, sz], rise: 2.6, out: 7, size: 13, life: 15, color: 0x9c8d7e, alpha: y < -5 ? .14 : .05 }); scene.add(p); }
  scene.add(flimmer());
  // Lampenlicht: nur wenige echte Lichter, sie springen zu den nächsten Laternen
  W.lampen = Array.from({ length: 5 }, () => { const l = punktlicht(0xffa552, 0, 15, 1.7); scene.add(l); return l; });
  W.winde = WINDE.map(w => windsaeule(w)); W.winde.forEach(g => scene.add(g));
  W.update = (dt, t, f) => {
    for (const g of W.winde) g.takt(t);
    W.t += dt; W.himmel.material.uniforms.t.value = t; W.zug.position.x = ((W.t * 17 + 60) % 620) - 270; 
    if (!(W.lt > t)) { W.lt = t + .4; W.lichter.sort((a, b) => a.distanceToSquared(f) - b.distanceToSquared(f)); W.lampen.forEach((l, i) => { const p = W.lichter[i]; p && l.position.copy(p); }); }
    W.lampen.forEach((l, i) => { l.intensity = (26 + 34 * NACHT.an.value) * (.9 + .1 * sin(t * 9 + i * 2.1) * sin(t * 5.3 + i)); });
  };
  /** Steilwände: p kam von (x0, z0). Zu steil heißt entlanggleiten oder stehen bleiben */
  W.wand = (p, x0, z0) => {
    const steil = (x, z) => { const dx = x - x0, dz = z - z0, l = hypot(dx, dz); if (l < 1e-5) return false; const h = hoehe(x, z); return h > p.y - .3 && max(h, hoehe(x + dx / l * .6, z + dz / l * .6)) - p.y > 1.15; };
    if (!steil(p.x, p.z)) return false; const x = p.x, z = p.z; if (!steil(x, z0)) p.z = z0; else if (!steil(x0, z)) p.x = x0; else { p.x = x0; p.z = z0; } return true;
  };
  /** Steht p auf einer Steilwand, rutscht er hangabwärts. In der Schlucht nicht */
  W.rutsch = (p, dt) => { if (p.z < ORT.kante + 6 && p.z > ORT.drueben - 6 || KLOTZ.some(k => klotzAb(k, p.x, p.z) < .1)) return false; const e = .35, gx = (natur(p.x + e, p.z) - natur(p.x - e, p.z)) / (2 * e), gz = (natur(p.x, p.z + e) - natur(p.x, p.z - e)) / (2 * e), l = hypot(gx, gz); if (l < 1.6) return false; p.x -= gx / l * 5.5 * dt; p.z -= gz / l * 5.5 * dt; return true; };
  /** Kreis-Hindernisse: schiebt p heraus */
  W.boden = p => bodenBei(p.x, p.z, p.y);
  W.stoss = (p, r = .5) => { for (const B of W.blocker) { const [x, z, q] = B; if (p.y > (B[3] ??= max(0, hoehe(x, z)) + 9) || p.y < (B[4] ?? -1e9)) continue; const dx = p.x - x, dz = p.z - z, d = dx * dx + dz * dz, k = q + r; if (d < k * k && d > 1e-6) { const l = Math.sqrt(d); p.x = x + dx / l * k; p.z = z + dz / l * k; } } };
  return W;
}
