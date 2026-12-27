// Der Kettenhaken: Waffe in den Kombos, dann Greifer, dann Seilzug. Solaris nimmt ihn dem Kettenwärter ab und baut ihn selbst aus.
import * as THREE from 'three';
import { ANKER, bodenBei } from './welt.js';
import { HAKEN } from './arsenal.js';
import { patina } from './stoff.js';
const V = () => new THREE.Vector3(), { sin, cos, max, min, PI, hypot, atan2 } = Math, klemm = (x, a, b) => min(b, max(a, x)), q = V(), p = V(), hand = V(), spitze = V(), N = 90;
export const REICHWEITE = 26;
export function baueHaken({ scene, FX, ton, H, starte, anhaengen, ziel, fl, F, welt }) {
  const stahl = patina({ farbe: 0xb0a898, rost: 0x5a4030, menge: .16, rau: .36, metall: .9, mass: 7, lokal: true, figur: true });
  const glied = new THREE.InstancedMesh(new THREE.TorusGeometry(.105, .034, 6, 10).scale(1, .62, 1), stahl, N), kopf = new THREE.Group(), O = new THREE.Object3D(); glied.frustumCulled = false; glied.castShadow = true;
  { const t = (g, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(g, stahl); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; kopf.add(m); }; t(new THREE.CylinderGeometry(.035, .05, .26, 8), 0, 0, -.05, PI / 2); t(new THREE.OctahedronGeometry(.075), 0, 0, .1);
    for (let i = 0; i < 3; i++) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.TorusGeometry(.13, .024, 6, 12, 2.3), stahl), s = new THREE.Mesh(new THREE.ConeGeometry(.034, .13, 5), stahl); m.rotation.y = PI / 2; m.position.set(0, .12, .06); s.position.set(0, .19, -.05); s.rotation.x = -2.2; m.castShadow = true; g.add(m, s); g.rotation.z = i * 2.094; kopf.add(g); } kopf.scale.setScalar(1.9); }
  glied.visible = kopf.visible = false; scene.add(glied, kopf);
  const K = { an: false, pause: 0, z: 'aus', t: 0, anker: null, spitze }; H.hakenKann ||= new Set();
  const kann = id => H.gabe.has('haken') && H.hakenKann.has(id), kraft = () => H.schadenMal() * (1 + H.wert('haken')), weite = g => hypot(g.pos.x - H.pos.x, g.pos.z - H.pos.z) - (g.r || .5);
  const faust = o => F.G.handL.getWorldPosition(o), brust = (g, o) => o.copy(g.pos).setY(g.pos.y + (g.art === 'mech' ? g.hoehe * .5 : 1.15 * g.gr));
  function male(a, b, wellen) {
    const l = a.distanceTo(b), n = min(N, max(1, Math.ceil(l / .155 / max(1, l / (N * .155))))), d = q.copy(b).sub(a).normalize(), sx = d.z, sz = -d.x; glied.visible = kopf.visible = true; glied.count = n;
    for (let i = 0; i < n; i++) { const u = i / n, w = sin(u * PI) * wellen; O.position.lerpVectors(a, b, u); const s = sin(u * 15 - K.t * 38) * w; O.position.x += sx * s; O.position.z += sz * s; O.position.y += cos(u * 11 - K.t * 30) * w * .7; O.lookAt(b); O.rotateZ(i % 2 ? PI / 2 : 0); O.rotateY(PI / 2); O.scale.setScalar(max(1, l / n / .155)); O.updateMatrix(); glied.setMatrixAt(i, O.matrix); }
    glied.instanceMatrix.needsUpdate = true; kopf.position.copy(b); kopf.lookAt(p.copy(b).add(d)); kopf.rotateZ(K.t * 9 * (wellen > .02 ? 1 : 0));
  }
  const aus = () => { K.z = 'aus'; K.an = false; H.haengt = false; glied.visible = kopf.visible = false; };
  K.abbruch = aus; K.reicht = () => REICHWEITE;
  /** Hakenpunkt, auf den die Kamera am ehesten zeigt. frei: nah genug und Ausbau vorhanden */
  K.suche = yaw => {
    let b = null, bs = 1e9; for (const a of ANKER) { const dx = a.p[0] - H.pos.x, dy = a.p[1] - H.pos.y - 1.4, dz = a.p[2] - H.pos.z, d = hypot(dx, dy, dz), h = hypot(dx, dz); if (d > 60 || (hypot(a.nach[0] - H.pos.x, a.nach[2] - H.pos.z) < 3.2 && H.pos.y > a.nach[1] - 1.5)) continue; let w = Math.abs(atan2(dx, dz) - yaw) % (2 * PI); w = min(w, 2 * PI - w); if (h > 4 && w > .95) continue; const s = d + w * 22; if (s < bs) { bs = s; b = { a, d, nah: d <= REICHWEITE }; } }
    if (b) b.frei = b.nah && kann('hoch'); return K.anker = b;
  };
  const wirf = (art, ziel3, o = {}) => { Object.assign(K, { an: true, z: 'raus', art, t: 0, g: null, A: null, bis: ziel3.clone(), lang: klemm(H.pos.distanceTo(ziel3) / 95, .1, .26), halt: 0, ...o }); H.blick = atan2(ziel3.x - H.pos.x, ziel3.z - H.pos.z); H.dash = 0; H.lade = 0; starte('kwurf', { special: true, still: true, lang: .8 }); ton('kette'); };
  /** Taste gedrückt. Liefert false, wenn der Haken gerade nicht kann */
  K.los = (w, kampf) => {
    if (!H.gabe.has('haken') || H.haengt) return false;
    if (K.an && !K.A && K.z !== 'kreis' && kann('wirbel') && !K.dreh && H.boden) { K.dreh = true; aus(); anhaengen('H'); K.pause = .9; starte('wirbel', { special: true, dreht: true, lang: 1.15 }); Object.assign(K, { an: true, z: 'kreis', t: 0, art: 'kreis', schon: 0 }); H.sicher = max(H.sicher, .5); ton('kette'); ton('swingH'); H.beiMeldung?.(p.copy(H.pos).setY(H.pos.y + 2.5), 'Kettenwirbel'); return true; }
    if (K.an || K.pause > 0) return false; K.dreh = false; const r = 14 + 4 * H.wert('haken'), g = ziel(w, r), A = K.anker;
    if (A?.frei && !(g && kampf && weite(g) < 9)) { K.pause = .35; H.v.multiplyScalar(.2); wirf(A.a.schwung ? 'schwung' : 'hoch', q.set(...A.a.p), { A: A.a }); return true; }
    if (g && Math.abs(g.pos.y - H.pos.y) < 7) {
      const d = weite(g), leicht = g.art === 'legion' && !g.fest && !g.schwer; K.pause = .55; let art = 'hieb';
      if (g.schild > 0 && kann('reiss')) art = 'reiss'; else if (!H.boden && g.luft && kann('luft')) art = 'luft'; else if (leicht && kann('heran')) art = 'heran'; else if (!leicht && kann('hin') && d > 2.5) art = 'hin'; else if (d > 7) return K.leer(w);
      brust(g, p); anhaengen('H'); wirf(art, p, { g }); return true;
    }
    return K.leer(w);
  };
  /** Schlag ins Leere: die Kette peitscht nach vorn */
  K.leer = w => { K.pause = .55; const b = w ?? H.blick; anhaengen('H'); wirf('hieb', p.set(H.pos.x + sin(b) * 6.4, H.pos.y + 1.2, H.pos.z + cos(b) * 6.4)); return true; };
  function trifft() {
    K.z = 'halt'; const g = K.g, o = { pos: H.pos, r: 30, rundum: true, nur: g, schaden: 30 * kraft(), bruch: 16, fern: true, stoss: 2 }; ton('einrast'); FX.funken(K.bis, 22, null, 7); K.halt = .16; H.comboZeit = max(H.comboZeit, 1.1);
    if (K.art === 'hoch' || K.art === 'schwung') { FX.licht(K.bis, 0xffc27a, 20, .2); FX.stoss(.25); K.z = 'zug'; K.t = 0; H.haengt = true; H.move = null; H.boden = false; K.von = H.pos.clone(); K.nach = K.art === 'hoch' ? V().set(...K.A.nach) : V().copy(K.bis).setY(K.bis.y - 2.1); K.dauer = klemm(K.von.distanceTo(K.nach) / 27, .34, .95); ton('zug2'); fl.schlag(); FX.staub(H.pos, 9, 1.2); return; }
    if (!g || g.tot || g.weg) { if (K.art === 'hieb') { H.treffer?.({ pos: H.pos, r: 6.4, winkel: .42, richtung: H.blick, schaden: 30 * kraft(), bruch: 16, stoss: 3 }); } K.z = 'ein'; K.t = 0; return; }
    const n = () => { H.zaehler++; H.zaehlerZeit = 3.2; H.sammle('ruhm', 3); H.gibEnergie(4); FX.stopp(.05); };
    if (K.art === 'hieb') { H.treffer?.({ ...o, stoss: 3 }); n(); }
    if (K.art === 'reiss') { H.beiSchildriss?.(g); n(); FX.stoss(.5); H.beiMeldung?.(p.copy(g.pos).setY(g.pos.y + 2.4), 'Schild entrissen'); }
    if (K.art === 'heran') { if (g.typ === 'spreng') { H.treffer?.({ ...o, schaden: 9999 }); n(); H.beiMeldung?.(p.copy(g.pos).setY(g.pos.y + 2.4), 'Gezündet'); } else { H.treffer?.({ ...o, taumel: 1.15 }); n(); if (!g.tot) { const d = max(0, weite(g) - 1.2), a = atan2(H.pos.x - g.pos.x, H.pos.z - g.pos.z); g.v.set(sin(a), 0, cos(a)).multiplyScalar(d * 4.6); g.v.y = 3.2; K.halt = .4; ton('zug2'); } } }
    if (K.art === 'luft') { H.treffer?.({ ...o, schaden: 80 * kraft(), schwer: true }); n(); if (!g.tot) g.v.set((H.pos.x - g.pos.x) * 1.5, -26, (H.pos.z - g.pos.z) * 1.5); H.nachlauf.push([.14, () => { FX.welle(g.pos, 6, .45); FX.staub(g.pos, 10, 1.4); FX.stoss(.6); ton('slam'); H.treffer?.({ pos: g.pos, r: 3.6, rundum: true, schaden: 40 * kraft(), stoss: 7, schwer: true }); }]); H.v.y = max(H.v.y, 4); H.beiMeldung?.(p.copy(g.pos).setY(g.pos.y + 1.4), 'Luftfang'); }
    if (K.art === 'hin') { H.treffer?.({ ...o, schaden: 20 * kraft(), leicht: g.art !== 'mech' }); n(); K.z = 'zug'; K.t = 0; H.haengt = true; H.move = null; K.von = H.pos.clone(); K.dauer = klemm(weite(g) / 34, .16, .5); H.sicher = max(H.sicher, K.dauer + .25); ton('zug2'); fl.schlag(); FX.staub(H.pos, 8, 1.1); }
  }
  /** Je Bild vor der Bewegung. Solange H.haengt gilt, führt der Haken den Körper */
  K.update = dt => {
    K.pause -= dt; if (!K.an) return; K.t += dt; if (H.tot || H.opfer || H.riese) return aus(); faust(hand);
    if (K.z === 'raus') { if (K.g && !K.g.tot) brust(K.g, K.bis); if (K.A) H.v.set(0, H.boden ? 0 : 1, 0); if (K.t >= K.lang) trifft(); }
    else if (K.z === 'zug') {
      const u = min(1, K.t / K.dauer), e = u * u * (3 - 2 * u) * .55 + u * .45, g = K.g;
      if (K.art === 'hin') { brust(g, K.bis); const r = g.r + 1.05; K.nach = q.copy(H.pos).sub(g.pos).setY(0).normalize().multiplyScalar(r).add(g.pos).clone(); K.nach.y = bodenBei(K.nach.x, K.nach.z, H.pos.y); }
      H.pos.lerpVectors(K.von, K.nach, e); H.pos.y += sin(u * PI) * (K.art === 'hoch' ? 1.5 : K.art === 'hin' ? .7 : 0); if (K.art !== 'hin') H.pos.y = max(H.pos.y, bodenBei(H.pos.x, H.pos.z, H.pos.y)); H.v.set(0, 0, 0); H.blick = atan2(K.bis.x - K.von.x, K.bis.z - K.von.z); H.boden = false; H.flugT = .3; H.spruenge = 1; H.sicher = max(H.sicher, .1);
      if (u >= 1) { H.haengt = false; K.z = 'ein'; K.t = 0;
        if (K.art === 'hoch') { H.v.set(0, 2.5, 0); FX.staub(H.pos, 8, 1); ton('step'); H.beiHaken?.(K.A); }
        else if (K.art === 'schwung') { const [x, y, zz] = K.A.nach, T = .95; H.wurfT = T; H.wurfX = (x - H.pos.x) / T; H.wurfZ = (zz - H.pos.z) / T; H.v.set(H.wurfX, (y + .3 - H.pos.y + 12 * T * T) / T, H.wurfZ); fl.schlag(); ton('swingH'); H.beiHaken?.(K.A); }
        else { H.boden = true; starte('knauf', { schaden: 46 * (1 + H.wert('haken')), r: 3.4, w: 1.4, stoss: 5, bruch: 34, panzer: 1.5, schwer: true, lang: .9 }); H.comboZeit = 1.5; FX.stoss(.4); } }
    } else if (K.z === 'kreis') { const u = K.t / .62; if (K.t > .12 && K.schon < 2 && K.t > .12 + K.schon * .26) { K.schon++; const n = H.treffer?.({ pos: H.pos, r: 6.2, rundum: true, schaden: 44 * kraft(), stoss: K.schon > 1 ? 9 : 1, bruch: 22, schwer: K.schon > 1 }) || 0; if (n) { H.zaehler += n; H.zaehlerZeit = 3.2; FX.stopp(.05); } FX.welle(H.pos, 7, .4); } if (u >= 1) return aus(); const a = H.blick + K.t * 21; spitze.set(H.pos.x + sin(a) * 5.6, H.pos.y + 1.1, H.pos.z + cos(a) * 5.6); male(hand, spitze, .12); if (Math.random() < dt * 60) FX.funken(spitze, 3, null, 4); return; }
    else if (K.halt > 0) { K.halt -= dt; if (K.g && !K.g.weg) brust(K.g, K.bis); if (K.halt <= 0) { K.z = 'ein'; K.t = 0; } }
    if (K.z === 'aus') return; const f = K.z === 'raus' ? min(1, K.t / K.lang) : K.z === 'ein' ? 1 - K.t / .16 : 1; if (f <= 0) return aus(); spitze.lerpVectors(hand, K.bis, f); male(hand, spitze, K.z === 'raus' ? .34 * (1 - f * .6) : K.z === 'ein' ? .2 : .01);
  };
  /** Ausbau kaufen */
  K.offen = h => !H.hakenKann.has(h.id) && (!h.vor || H.hakenKann.has(h.vor)); K.lernbar = h => K.offen(h) && H.punkte >= h.preis && H.material >= h.schrott;
  K.lerne = id => { const h = HAKEN.find(x => x.id === id); if (!h || !H.gabe.has('haken') || !K.lernbar(h)) return false; H.punkte -= h.preis; H.material -= h.schrott; H.hakenKann.add(id); return true; };
  return K;
}
/** Sichtbare Hakenpunkte: schwere Eisenringe mit ruhigem Glutrand */
export function baueRinge(scene) {
  const eisen = patina({ farbe: 0x6a625a, rost: 0x5a3018, menge: .4, rau: .4, metall: .9, mass: 5, lokal: true }), glut = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb45a).multiplyScalar(2.6) }), hof = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { a: { value: .5 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}', fragmentShader: 'uniform float a;varying vec2 u;void main(){float r=length(u);gl_FragColor=vec4(vec3(1.,.66,.3)*a*(exp(-r*4.5)+.5*smoothstep(.09,.0,abs(r-.62))),1.);}' });
  const R = ANKER.map(a => { const g = new THREE.Group(), r = new THREE.Mesh(new THREE.TorusGeometry(.52, .155, 10, 28), eisen), i = new THREE.Mesh(new THREE.TorusGeometry(.52, .024, 6, 28), glut), h = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), hof), b = new THREE.Mesh(new THREE.TorusGeometry(.16, .06, 6, 12), eisen); i.position.z = .075; b.position.y = .62; b.rotation.y = PI / 2; h.userData.noEnhance = true; r.castShadow = true; g.add(r, i, b, h); g.position.set(...a.p); g.rotation.y = a.w || 0; scene.add(g); return g; });
  return t => { hof.uniforms.a.value = .42 + .22 * sin(t * 2.6); R.forEach((g, i) => { g.rotation.x = .12 * sin(t * 1.1 + i * 2); }); };
}
