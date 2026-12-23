// Effekte nach Bibel: Funken, Staub, Druckwelle, Trümmer. Energie nur, wenn eine Farbe übergeben wird (Ahnenstufen).
import * as THREE from 'three';
import { energyFrag, noiseTex } from './kit/realism.js';
import { hoehe } from './welt.js';
const R = (a, b) => a + Math.random() * (b - a), v = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
function scheibe(f) { const c = document.createElement('canvas'); c.width = c.height = 128; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function effekte(scene) {
  const FX = { ruck: 0, halt: 0, lupe: 0 };
  // Funken als kurze Striche in Flugrichtung
  const FN = 700, fp = new Float32Array(FN * 6), fc = new Float32Array(FN * 6), f = Array.from({ length: FN }, () => ({ l: 0, d: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), g: 14 })), fg = new THREE.BufferGeometry(); let fi = 0;
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
  const fm = new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fm.frustumCulled = false; scene.add(fm);
  FX.funken = (pos, n = 18, dir = null, kraft = 7, farbe = 0xffb060) => { for (let i = 0; i < n; i++) { const o = f[fi = (fi + 1) % FN]; o.p.copy(pos); o.v.set(R(-1, 1), R(-.2, 1.1), R(-1, 1)).normalize().multiplyScalar(kraft * R(.35, 1.2)); if (dir) o.v.addScaledVector(dir, kraft * R(.3, .9)); o.l = o.d = R(.18, .6); o.c.set(farbe).multiplyScalar(R(1.5, 4)); o.g = 14; } };
  // Glut / Energie-Teilchen, die aufsteigen
  FX.glut = (pos, r, n, farbe) => { for (let i = 0; i < n; i++) { const o = f[fi = (fi + 1) % FN], a = R(0, 6.28); o.p.set(pos.x + Math.cos(a) * r * R(.4, 1), pos.y + R(0, 1.8), pos.z + Math.sin(a) * r * R(.4, 1)); o.v.set(R(-.6, .6), R(1.4, 4), R(-.6, .6)); o.l = o.d = R(.4, .9); o.c.set(farbe).multiplyScalar(R(1, 3)); o.g = -1.5; } };
  // Staubwolken: beleuchtet wirkende Sprites
  const st = scheibe(g => { for (let i = 0; i < 46; i++) { const a = R(0, 6.28), d = R(0, 34), r = R(12, 30), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, w = 150 + R(0, 90) - (y - 64) * .9, h = g.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, `rgba(${w},${w},${w},.16)`); h.addColorStop(1, `rgba(${w},${w},${w},0)`); g.fillStyle = h; g.fillRect(0, 0, 128, 128); } });
  const wolken = Array.from({ length: 90 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, t: 1, d: 1, v: new THREE.Vector3(), a: 1, g: 1, o: 1 }; }); let wi = 0;
  FX.staub = (pos, n = 6, gr = 1, farbe = 0x9a8168, dichte = .55) => { for (let i = 0; i < n; i++) { const w = wolken[wi = (wi + 1) % wolken.length], a = R(0, 6.28), q = R(.2, 1) * gr; w.s.position.set(pos.x + Math.cos(a) * q * .5, pos.y + R(.1, .5) * gr, pos.z + Math.sin(a) * q * .5); w.v.set(Math.cos(a) * q * 1.6, R(.3, 1.2) * gr * .6, Math.sin(a) * q * 1.6); w.a = R(.7, 1.3) * gr; w.g = R(1.4, 2.6) * gr; w.t = 0; w.d = R(.7, 1.5) * (.7 + gr * .25); w.o = dichte; w.s.material.color.set(farbe); w.s.material.rotation = R(0, 6.28); w.s.visible = true; } };
  // Trümmer (Panzerplatten, Steine)
  const TN = 160, tg = new THREE.TetrahedronGeometry(.16, 1); tg.scale(1, .45, 1.5); const tm = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: .7, metalness: .35 }), TN); tm.frustumCulled = false; tm.castShadow = true; const tr = Array.from({ length: TN }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 1 })); let ti = 0; const tc = new THREE.Color(); M.makeScale(0, 0, 0); for (let i = 0; i < TN; i++) { tm.setMatrixAt(i, M); tm.setColorAt(i, tc); } scene.add(tm);
  FX.truemmer = (pos, n = 10, gr = 1, farbe = 0x4a4038, kraft = 6) => { for (let i = 0; i < n; i++) { ti = (ti + 1) % TN; const o = tr[ti]; o.p.copy(pos); o.v.set(R(-1, 1), R(.3, 1.3), R(-1, 1)).multiplyScalar(kraft); o.w.set(R(-9, 9), R(-9, 9), R(-9, 9)); o.l = R(2, 4); o.s = R(.4, 1.5) * gr; tm.setColorAt(ti, tc.set(farbe).multiplyScalar(R(.6, 1.3))); } tm.instanceColor.needsUpdate = true; };
  // Druckwelle am Boden (Staubring) bzw. Energiering
  const rg = new THREE.RingGeometry(.72, 1, 64, 1); rg.rotateX(-Math.PI / 2); const ringe = [];
  FX.welle = (pos, r = 5, d = .5, farbe = 0xb09a80, energie = false) => { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, blending: energie ? THREE.AdditiveBlending : THREE.NormalBlending })); m.position.copy(pos); m.position.y += .12; scene.add(m); ringe.push({ m, t: 0, d, r, o: energie ? .9 : .38 }); };
  // Warnfläche für schwere Angriffe
  const wg = new THREE.CircleGeometry(1, 48); wg.rotateX(-Math.PI / 2); const warn = [];
  FX.warnung = (pos, r, d) => { const m = new THREE.Mesh(wg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { u: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float u;void main(){float r=length(p);float rand=smoothstep(.05,.0,abs(r-.97));float f=step(r,u)*.22;float a=(rand*.75+f)*step(r,1.);gl_FragColor=vec4(vec3(.62,.16,.08),a);}' })); m.position.copy(pos); m.position.y += .1; m.scale.setScalar(r); scene.add(m); warn.push({ m, t: 0, d }); return m; };
  // Licht-Vorrat (feste Anzahl, damit nichts neu übersetzt wird)
  const li = Array.from({ length: 3 }, () => { const l = new THREE.PointLight(0xffffff, 0, 14, 1.8); scene.add(l); return { l, t: 0, d: 1, i: 0 }; }); let ln = 0;
  FX.licht = (pos, farbe = 0xffb060, i = 30, d = .16) => { const o = li[ln = (ln + 1) % li.length]; o.l.position.copy(pos); o.l.color.set(farbe); o.i = i; o.t = o.d = d; };
  // Klingenspur: Stahl = nur ein Hauch verwischter Luft, Ahnenstufe = Energie in Stufenfarbe
  FX.spur = (maxN = 16) => {
    const pos = new Float32Array(maxN * 6), uv = new Float32Array(maxN * 4), g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < maxN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const stahl = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tN: { value: noiseTex() } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform sampler2D tN;void main(){float n=texture2D(tN,vec2(vU.x*.3,vU.y*1.7)).r;float a=pow(1.-vU.x,1.6)*smoothstep(0.,.5,vU.y)*smoothstep(1.02,.9,vU.y)*(.35+n*.6);gl_FragColor=vec4(vec3(.72,.7,.68),a*.34);}' });
    const U = { tN: { value: noiseTex() }, c: { value: new THREE.Color() }, t: { value: 0 }, a: { value: 1 } };
    const ener = new THREE.ShaderMaterial({ uniforms: U, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, vertexShader: stahl.vertexShader, fragmentShader: 'uniform sampler2D tN;uniform vec3 c;uniform float t,a;varying vec2 vU;\n' + energyFrag + '\nvoid main(){gl_FragColor=energy(tN,vU,c,t,a);}' });
    const m = new THREE.Mesh(g, stahl); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); const h = [];
    return { farbe(c) { m.material = c == null ? stahl : ener; if (c != null) U.c.value.set(c); },
      schiebe(a, b, an, dt) { U.t.value = performance.now() * .001 % 100; for (const o of h) o.a -= dt * 5.5; if (an) h.unshift({ a: 1, p: a.clone(), q: b.clone() }); while (h.length > maxN || (h.length && h[h.length - 1].a <= 0)) h.pop(); m.visible = h.length > 1; if (!m.visible) return;
        for (let i = 0; i < maxN; i++) { const o = h[Math.min(i, h.length - 1)]; pos.set([o.p.x, o.p.y, o.p.z, o.q.x, o.q.y, o.q.z], i * 6); const x = 1 - Math.max(0, o.a); uv.set([x, 0, x, 1], i * 4); } g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true; } };
  };
  FX.stoss = k => { FX.ruck = Math.min(1.4, Math.max(FX.ruck, k)); }; FX.stopp = s => { FX.halt = Math.max(FX.halt, s); };
  FX.update = dt => {
    for (let i = 0; i < FN; i++) { const o = f[i], j = i * 6; if (o.l > 0) { o.l -= dt; o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); const b = hoehe(o.p.x, o.p.z) + .03; if (o.p.y < b && o.v.y < 0) { o.p.y = b; o.v.y *= -.35; o.v.multiplyScalar(.6); } const k = Math.max(0, o.l / o.d); fp[j] = o.p.x; fp[j + 1] = o.p.y; fp[j + 2] = o.p.z; fp[j + 3] = o.p.x - o.v.x * .028; fp[j + 4] = o.p.y - o.v.y * .028; fp[j + 5] = o.p.z - o.v.z * .028; fc[j] = o.c.r * k; fc[j + 1] = o.c.g * k; fc[j + 2] = o.c.b * k; fc[j + 3] = fc[j + 4] = fc[j + 5] = 0; } else if (fp[j + 1] > -900) fp[j + 1] = fp[j + 4] = -999; }
    fg.attributes.position.needsUpdate = fg.attributes.color.needsUpdate = true;
    for (const w of wolken) if (w.s.visible) { w.t += dt; const u = w.t / w.d; if (u >= 1) { w.s.visible = false; continue; } w.v.multiplyScalar(1 - dt * 1.9); w.s.position.addScaledVector(w.v, dt); w.s.scale.setScalar(w.a + w.g * Math.sqrt(u)); w.s.material.opacity = w.o * Math.min(1, u * 9) * (1 - u) * (1 - u * .3); }
    let neu = false; for (let i = 0; i < TN; i++) { const o = tr[i]; if (o.l <= 0) continue; neu = true; o.l -= dt; o.v.y -= 15 * dt; o.p.addScaledVector(o.v, dt); o.r.addScaledVector(o.w, dt); const b = hoehe(o.p.x, o.p.z) + .06; if (o.p.y < b) { o.p.y = b; o.v.y *= -.3; o.v.x *= .6; o.v.z *= .6; o.w.multiplyScalar(.5); } Q.setFromEuler(E.set(o.r.x, o.r.y, o.r.z)); tm.setMatrixAt(i, M.compose(o.p, Q, S.setScalar(o.l > 0 ? o.s * Math.min(1, o.l * 2) : 0))); } if (neu) tm.instanceMatrix.needsUpdate = true;
    for (let i = ringe.length - 1; i >= 0; i--) { const o = ringe[i]; o.t += dt; const u = o.t / o.d; if (u >= 1) { scene.remove(o.m); o.m.material.dispose(); ringe.splice(i, 1); continue; } o.m.scale.setScalar(.3 + o.r * (1 - (1 - u) ** 3)); o.m.material.opacity = o.o * (1 - u); }
    for (let i = warn.length - 1; i >= 0; i--) { const o = warn[i]; o.t += dt; o.m.material.uniforms.u.value = Math.min(1, o.t / o.d); if (o.t >= o.d) { scene.remove(o.m); o.m.material.dispose(); warn.splice(i, 1); } }
    for (const o of li) if (o.t > 0) { o.t -= dt; o.l.intensity = o.t > 0 ? o.i * (o.t / o.d) ** 1.4 : 0; }
    FX.ruck = Math.max(0, FX.ruck - dt * 2.6);
  };
  return FX;
}
