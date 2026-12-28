// Sturmnacht über Khepri: Felsenstadt mit Fenstern, Leuchtschilder, Suchscheinwerfer, Regen, Blitze. Läuft in New Game Plus
import * as THREE from 'three';
import { NACHT } from './wetter.js';
import { Bau } from './bau.js';
import { patina } from './stoff.js';
import { punktlicht } from './licht.js';
import { canvasTexture, seeded, noiseTex } from './kit/realism.js';
import { hoehe, mitte, breite, bodenBei, imBau, KLOTZ, SCHACHT, ORT } from './welt.js';
const { sin, cos, abs, min, max, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HANDY = matchMedia('(pointer:coarse)').matches;

const TUERME = [[-57, -41, 44], [88, -60, 40], [-66, -96, 34], [58, -186, 40], [-60, -214, 50], [64, -246, 46]];
/** Text, z, Seite, Farbe, Höhe */
const SCHILDER = [['WASSER', -30, 1, 0], ['ZOLL', -54, -1, 1], ['ERZ', -74, 1, 0], ['BRÜCKE', -98, -1, 1], ['WERK 4', -184, 1, 0], ['LOHN', -204, -1, 1], ['VERLADUNG', -236, 1, 0], ['PRANGER', -268, -1, 0]];
const FARBEN = [[1, .10, .05], [1, .52, .12]];

function leuchtschrift(text, f) {
  const n = text.length, c = `rgb(${f.map(v => v * 255 | 0).join()})`;
  return canvasTexture(160, 40 + n * 118, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px "Arial Narrow",Arial,sans-serif'; g.lineJoin = 'round';
    for (const [breit, farbe, blur] of [[9, c, 26], [6, c, 8], [2.4, '#fff3e6', 0]]) { g.lineWidth = breit; g.strokeStyle = farbe; g.shadowColor = c; g.shadowBlur = blur; [...text].forEach((b, i) => g.strokeText(b, w / 2, 82 + i * 118)); g.strokeRect(10, 10, w - 20, h - 20); } });
}

export function baueNacht(scene, { FX, ton, AU }) {
  const N = new THREE.Group(); N.visible = false; scene.add(N); const Z = seeded(9137), q = (a, b) => a + Z() * (b - a);
  const stein = patina({ farbe: 0x5b4f45, rost: 0x3a2a20, menge: .55, metall: 0, rau: .95, art: 'quader' }), stahl = patina({ farbe: 0x34322f, menge: .45 }), rost = patina({ farbe: 0x4a4038, menge: .85, metall: .5 }), dunkel = patina({ farbe: 0x1c1b1a, menge: .3 });
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.7, 1.42, .5) }), matt = new THREE.MeshBasicMaterial({ color: new THREE.Color(.95, .44, .14) }), aus = new THREE.MeshStandardMaterial({ color: 0x07090c, metalness: .9, roughness: .12 });
  const b = new Bau();

  // ---------- Felsenstadt auf den Absätzen: Gesimse, Laibungen, Fenster, Balkone, Kamine ----------
  const haus = (s, w, h, t) => {   // Vorderseite zeigt nach +z
    b.kasten(stein, w, h + 5, t, [0, h / 2 - 2.5, 0]); for (const y of [.3, h * .5, h]) b.kasten(stein, w + .5, .3, t + .5, [0, y, 0]);
    for (const u of [-1, 1]) { b.kasten(stein, .5, h, .34, [u * (w / 2 - .25), h / 2, t / 2 + .1]); b.kasten(stein, .7, 1.1, .7, [u * (w / 2 - .1), h + .5, t / 2]); b.add(stein, new THREE.ConeGeometry(.42, 1.5, 4), [u * (w / 2 - .1), h + 1.8, t / 2], [0, PI / 4, 0]); }
    const reihen = max(1, Math.round(h / 2.7)), je = max(2, Math.round(w / 1.8));
    for (let r = 0; r < reihen; r++) for (let i = 0; i < je; i++) { const x = (i + .5) / je * (w - 1.3) - (w - 1.3) / 2, y = 1.5 + r * (h - 1.6) / reihen, k = Z(), m = k < .46 ? warm : k < .68 ? matt : aus, H = 1.35;
      b.kasten(dunkel, .98, H + .3, .12, [x, y, t / 2 + .05]); b.kasten(m, .72, H, .06, [x, y, t / 2 + .13]); b.kasten(stein, 1.12, .14, .34, [x, y - H / 2 - .16, t / 2 + .15]); b.kasten(stein, 1.12, .16, .26, [x, y + H / 2 + .16, t / 2 + .12]); b.kasten(dunkel, .05, H, .05, [x, y, t / 2 + .18]); b.kasten(dunkel, .72, .05, .05, [x, y + .2, t / 2 + .18]); }
    for (const u of [-1, 1]) for (let r = 0; r < reihen; r++) if (Z() < .6) { const y = 1.5 + r * (h - 1.6) / reihen; b.kasten(dunkel, .1, 1.5, .9, [u * (w / 2 + .03), y, t * .2]); b.kasten(Z() < .6 ? warm : matt, .06, 1.2, .64, [u * (w / 2 + .08), y, t * .2]); }
    if (Z() < .6) { const y = h * .5 + .2; b.kasten(stahl, w * .7, .12, 1.3, [0, y, t / 2 + .7]); for (let i = 0; i <= 6; i++) b.stab(stahl, [(i / 6 - .5) * w * .7, y, t / 2 + 1.3], [(i / 6 - .5) * w * .7, y + .9, t / 2 + 1.3], .025); b.stab(stahl, [-w * .35, y + .9, t / 2 + 1.3], [w * .35, y + .9, t / 2 + 1.3], .035); }
    b.rohr(rost, .24, 3.2, [q(-w * .3, w * .3), h + 1.6, -t * .2], null, 12); if (Z() < .5) { b.rohr(rost, 1, 1.7, [w * .2, h + 1.7, 0], null, 18); for (const a of [-.6, .6]) b.stab(stahl, [w * .2 + a, h, 0], [w * .2 + a, h + 1, 0], .07); }
    b.stab(rost, [w * .42, 0, t / 2 + .28], [w * .42, h, t / 2 + .28], .09, false);
  };
  let zahl = 0; for (const s of [-1, 1]) for (let z = -4; z > -286;) { const w = q(5, 8.5); z -= w * .5 + q(.3, 2.4); if (z < ORT.kante + 8 && z > ORT.drueben - 8) { z = ORT.drueben - 10; continue; }
    for (const [d0, d1, hh] of [[7.5, 14, 1], [26, 36, 1.35]]) { let best = null; for (let k = 0; k < 7; k++) { const d = d0 + (d1 - d0) * k / 6, x = mitte(z) + s * (breite(z) + d), y = [hoehe(x, z), hoehe(x - s * 2.6, z), hoehe(x, z - w * .4), hoehe(x, z + w * .4)], sp = max(...y) - min(...y); if (y[0] > 8 && sp < 4.6 && (!best || sp < best[2])) best = [x, min(...y), sp]; }
      if (!best || imBau(best[0], z) || KLOTZ.some(k => Math.hypot(best[0] - k[0], z - k[1]) < 13) || Math.hypot(best[0] - SCHACHT.x, z - SCHACHT.z) < 22 || TUERME.some(t => Math.hypot(best[0] - t[0], z - t[1]) < 8)) continue;
      const h = q(4.5, 10) * hh; b.in([best[0], best[1] - .2, z], [0, -s * PI / 2 + q(-.12, .12), 0], 1, () => haus(s, w, h, q(4.4, 6))); zahl++; } z -= w * .5; }

  // Lichterketten quer über den Weg
  for (const z of [-22, -42, -62, -84, -190, -212, -232, -256]) { const B = breite(z) - 1, m = mitte(z), y = 13.5, n = 26; let vor = null; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, p = [m + u * B, y - 2.6 * (1 - u * u), z + sin(u * 3) * .8]; if (vor) b.stab(dunkel, vor, p, .032, false); if (i % 2) b.add(warm, new THREE.SphereGeometry(.1, 7, 5), [p[0], p[1] - .16, p[2]]); vor = p; } }

  // ---------- Leuchtschilder ----------
  const lichter = [], schrift = [];
  for (const [text, z, s, fi] of SCHILDER) { const x = mitte(z) + s * (breite(z) - 5.2), y = hoehe(x, z), h = text.length * .78 + .3, X = x - s * 1, Y = y + 3.4 + h / 2, f = FARBEN[fi];
    b.stab(rost, [x, y - .5, z], [x, y + 4.4 + h, z], .13); for (const v of [-.42, .42]) b.stab(stahl, [x, Y + h * v, z], [X, Y + h * v, z], .05); b.kasten(dunkel, 1.12, h + .16, .16, [X, Y, z]); b.kasten(rost, 1.24, .1, .24, [X, Y + h / 2 + .1, z]); b.kasten(rost, 1.24, .1, .24, [X, Y - h / 2 - .1, z]);
    const m = new THREE.MeshBasicMaterial({ map: leuchtschrift(text, f), transparent: true, depthWrite: false, color: new THREE.Color(2.6, 2.6, 2.6), blending: THREE.AdditiveBlending }); schrift.push(m);
    for (const u of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.04, h), m); p.position.set(X, Y, z + u * .1); if (u < 0) p.rotation.y = PI; N.add(p); }
    const l = punktlicht(new THREE.Color(...f), 0, 20, 1.6); l.position.set(X - s * .8, y + 3, z + 1.2); l.userData.k = 46; l.userData.hof = .4; N.add(l); lichter.push(l); }
  N.add(b.fertig());

  // ---------- Suchscheinwerfer und Laternenkegel ----------
  const u = { t: NACHT.t, n: { value: noiseTex() } }, kegelStoff = (farbe, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...u, f: { value: new THREE.Color(...farbe) }, k: { value: k } },
    vertexShader: 'varying vec2 u;varying float r;varying vec3 w;void main(){u=uv;vec4 p=vec4(position,1.);vec3 nn=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;nn=mat3(instanceMatrix)*nn;\n#endif\nw=(modelMatrix*p).xyz;p=modelViewMatrix*p;r=abs(dot(normalize(normalMatrix*nn),normalize(p.xyz)));gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform sampler2D n;uniform vec3 f;uniform float k,t;varying vec2 u;varying float r;varying vec3 w;void main(){float s=texture2D(n,w.xz*.021+vec2(t*.013,w.y*.03)).r*.6+texture2D(n,w.zy*.06-t*.02).r*.4,a=pow(u.y,1.7)*smoothstep(0.,.12,u.y)*pow(r,1.7)*(.35+1.1*s);gl_FragColor=vec4(f*a*k,1.);}' });
  const lang = 96, kg = new THREE.CylinderGeometry(.5, 7.5, lang, 32, 1, true).translate(0, -lang / 2, 0), ks = kegelStoff([.62, .78, 1], .34), strahlen = TUERME.map(([x, z, h], i) => { const m = new THREE.Mesh(kg, ks); m.position.set(x, hoehe(x, z) + h + 2.4, z); m.frustumCulled = false; m.renderOrder = 5; N.add(m); const l = punktlicht(0xbcd4ff, 0, 30, 1.4); l.userData.k = 170; l.userData.hof = 0; N.add(l); lichter.push(l);
    const kopf = new THREE.Mesh(new THREE.SphereGeometry(.8, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 6.2, 8) })); kopf.position.copy(m.position); N.add(kopf); return { m, l, x, z, i, d: V() }; });

  // ---------- Regen: schräge Fäden, beim Flug ziehen sie mit der Kamera lang ----------
  const RN = HANDY ? 1300 : 3200, rg = new THREE.InstancedBufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); rg.setIndex([0, 1, 2, 0, 2, 3]); rg.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(RN * 3).map(() => Math.random()), 3)); rg.instanceCount = RN;
  const ru = { o: { value: V() }, d: { value: V(0, -1, 0) }, l: { value: .6 }, blitz: NACHT.blitz }, regen = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: ru,
    vertexShader: 'attribute vec3 s;uniform vec3 o,d;uniform float l;varying vec2 v;varying float a;void main(){vec3 B=vec3(34.,24.,34.),p=mod(s*B+o-cameraPosition,B)-B*.5+cameraPosition,z=p-cameraPosition;float e=length(z);vec3 q=normalize(cross(d,z));p+=d*l*(.6+s.y*.8)*position.y+q*position.x*(.0045+e*.0011);v=position.xy;a=smoothstep(17.,9.,e)*smoothstep(.7,2.4,e)*(.4+.6*s.x);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'uniform float blitz;varying vec2 v;varying float a;void main(){gl_FragColor=vec4(vec3(.62,.72,.84)*(.62+blitz*2.),a*(1.-abs(v.x))*smoothstep(0.,.5,v.y)*smoothstep(1.,.8,v.y)*.62);}' })); regen.frustumCulled = false; regen.renderOrder = 7; N.add(regen);
  // Aufschläge am Boden
  const AN = HANDY ? 70 : 200, ag = new THREE.RingGeometry(.84, 1, 18).rotateX(-PI / 2), auf = new THREE.InstancedMesh(ag, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), AN), tr = Array.from({ length: AN }, () => ({ t: Math.random(), p: V(0, -99, 0) })), O = new THREE.Object3D(), farbe = new THREE.Color(); auf.frustumCulled = false; auf.renderOrder = 4; for (let i = 0; i < AN; i++) auf.setColorAt(i, farbe.setScalar(0)); N.add(auf);

  const wind = V(-5.5, -25, 3), alt = V(), kv = V(), ziel = V(), ab = V(0, -1, 0); let blitzT = 6, spur = 0, an = false;
  return { gruppe: N, zahl,
    schalte(a) { an = a; N.visible = a; NACHT.an.value = a ? 1 : 0; NACHT.wind.value = a ? 1 : .35; NACHT.blitz.value = 0; spur = 0; AU.regen?.(a); if (!a) lichter.forEach(l => { l.intensity = 0; }); },
    /** true, solange ein Blitz die Szene aufhellt */
    update(dt, t, held, kamera) {
      NACHT.t.value = t; if (!an) return 0; AU.regen?.(true);
      kv.copy(kamera).sub(alt).divideScalar(max(dt, .004)); if (kv.lengthSq() > 3600) kv.set(0, 0, 0); alt.copy(kamera); ru.o.value.addScaledVector(wind, dt); for (const k of ['x', 'z']) ru.o.value[k] %= 34; ru.o.value.y %= 24;
      ru.d.value.lerp(kv.multiplyScalar(-1).add(wind), .2); const v = ru.d.value.length(); ru.l.value = min(2, v * .032); ru.d.value.normalize();
      for (let i = 0; i < AN; i++) { const o = tr[i]; o.t += dt * 3.4; if (o.t > 1) { o.t = Math.random() * .3; const a = Math.random() * 6.28, r = 1 + Math.random() * 13; o.p.set(held.x + sin(a) * r, 0, held.z + cos(a) * r); o.p.y = bodenBei(o.p.x, o.p.z, held.y + 1) + .035; } O.position.copy(o.p); O.scale.setScalar(.02 + o.t * .085); O.updateMatrix(); auf.setMatrixAt(i, O.matrix); auf.setColorAt(i, farbe.setRGB(.16, .20, .24).multiplyScalar((1 - o.t) ** 1.5)); } auf.instanceMatrix.needsUpdate = auf.instanceColor.needsUpdate = true;
      for (const s of strahlen) { const a = t * (.16 + s.i * .021) + s.i * 1.9, z = s.z + cos(a * .8) * 30, x = mitte(z) + sin(a) * 15; ziel.set(x, hoehe(x, z), z); s.l.position.copy(ziel).y += 8; s.d.copy(ziel).sub(s.m.position).normalize(); s.m.quaternion.setFromUnitVectors(ab, s.d); }
      lichter.forEach((l, i) => { l.intensity = l.userData.k; }); schrift.forEach((m, i) => { const f = i % 4 === 2 && sin(t * 3.1 + i) > .93 && sin(t * 47) > 0 ? .25 : 1; m.color.setScalar(2.6 * f); lichter[i].intensity = 46 * f; });
      // Blitz: ein weiches Aufleuchten mit schwachem Nachleuchten, der Donner folgt
      blitzT -= dt; if (blitzT <= 0) { blitzT = 11 + Math.random() * 13; spur = 1; setTimeout(() => ton('donner'), 500 + Math.random() * 1300); } spur = max(0, spur - dt * 1.5); NACHT.blitz.value = spur > 0 ? (spur ** 2) * (.75 + .25 * sin(spur * 9)) : 0; return NACHT.blitz.value;
    } };
}
