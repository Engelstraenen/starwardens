// Fernkampf: gefundene Waffen, Geschosse, Federn. Stahl und Staub, keine Leuchtgeschosse.
import * as THREE from 'three';
import { punktlicht } from './licht.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bodenBei } from './welt.js';
import { WAFFEN } from './arsenal.js';
import { patina } from './stoff.js';
const V = () => new THREE.Vector3(), R = (a, b) => a + Math.random() * (b - a), z = V(), p = V(), q = V(), auf = new THREE.Vector3(0, 1, 0);
export function baueFernkampf({ scene, FX, ton, H, welt }) {
  const stahl = patina({ farbe: 0x6f6b66, rost: 0x4a3224, menge: .25, rau: .42, metall: .85, mass: 8, lokal: true }), dunkel = patina({ farbe: 0x3a3632, rost: 0x4a2c1c, menge: .35, rau: .5, metall: .8, mass: 7, lokal: true });
  const an = (g, x, y, zz, rx = 0, ry = 0, rz = 0) => { const n = g.index ? g.toNonIndexed() : g; n.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, zz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); return n; };
  const Z = (r, l, n = 14, r2 = r) => new THREE.CylinderGeometry(r, r2, l, n), B = (...a) => new THREE.BoxGeometry(...a), H2 = Math.PI / 2;
  // Modelle: Lauf entlang +z, Griff am Nullpunkt
  const griff = () => [an(B(.045, .15, .06), 0, -.07, -.02, .25), an(Z(.012, .05, 8), 0, -.05, .06, 0, 0, H2)];
  const BAU = {
    nieten: () => [[an(B(.075, .1, .34), 0, .04, .1), an(Z(.022, .3), 0, .055, .4, H2), an(Z(.034, .06), 0, .055, .54, H2), an(Z(.06, .07, 18), 0, -.02, .16, 0, 0, H2)], [...griff(), an(B(.05, .03, .2), 0, .105, .1), an(Z(.02, .22), .05, .02, .16, H2)]],
    klingen: () => [[-2, -1, 0, 1, 2].map(i => an(new THREE.ConeGeometry(.026, .34, 4), i * .035, .02, .2 - Math.abs(i) * .02, H2, 0, i * .1)), [an(B(.2, .03, .06), 0, 0, .02), ...griff().slice(0, 1)]],
    harpune: () => [[an(Z(.03, .62), 0, .05, .26, H2), an(new THREE.ConeGeometry(.045, .18, 4), 0, .05, .66, H2), an(B(.02, .02, .14), .05, .05, .6, 0, -.5), an(B(.02, .02, .14), -.05, .05, .6, 0, .5)], [...griff(), an(new THREE.TorusGeometry(.075, .024, 8, 20), 0, -.04, .16, 0, H2), an(B(.06, .09, .22), 0, .03, .04)]],
    schrot: () => [[an(Z(.034, .44), .034, .06, .28, H2), an(Z(.034, .44), -.034, .06, .28, H2), an(Z(.05, .05, 14, .04), .034, .06, .5, H2), an(Z(.05, .05, 14, .04), -.034, .06, .5, H2)], [...griff(), an(B(.12, .1, .18), 0, .04, .02), an(B(.1, .05, .2), 0, -.01, .24)]],
    ladung: () => [[an(Z(.075, .22, 16), 0, .06, .1), an(Z(.085, .03, 16), 0, .15, .1), an(Z(.085, .03, 16), 0, -.03, .1)], [an(Z(.02, .09, 8), 0, .2, .1), an(new THREE.TorusGeometry(.05, .012, 6, 16), 0, .24, .1)]],
    rad: () => [[an(new THREE.TorusGeometry(.17, .03, 6, 28), 0, .04, .16, H2), ...Array.from({ length: 12 }, (_, i) => an(new THREE.ConeGeometry(.03, .08, 3), Math.cos(i * .5236) * .22, .04, .16 + Math.sin(i * .5236) * .22, 0, 0, -H2 + 0))], [an(Z(.05, .05, 12), 0, .04, .16), an(B(.3, .025, .04), 0, .04, .16), an(B(.04, .025, .3), 0, .04, .16)]],
    speer: () => [[an(B(.03, .05, .95), .045, .06, .4), an(B(.03, .05, .95), -.045, .06, .4), an(Z(.014, 1.05, 8), 0, .06, .45, H2)], [...griff(), an(B(.14, .13, .26), 0, .05, 0), ...[.2, .42, .64].map(x => an(B(.15, .09, .05), 0, .06, x)), an(Z(.035, .3), 0, -.02, .14, H2)]],
    schwarm: () => [Array.from({ length: 8 }, (_, i) => an(B(.03, .008, .3), Math.sin((i - 3.5) * .2) * .14, .04 + Math.cos((i - 3.5) * .2) * .05, .2, 0, (i - 3.5) * .12)), [an(B(.16, .05, .1), 0, 0, .02), an(Z(.05, .12, 14), 0, -.01, .02, 0, 0, H2)]],
  };
  const modell = id => { const g = new THREE.Group(), [a, b] = BAU[id](); for (const [l, m] of [[a, stahl], [b, dunkel]]) { const k = l.map(x => { x = x.index ? x.toNonIndexed() : x; for (const n in x.attributes) if (!['position', 'normal', 'uv'].includes(n)) x.deleteAttribute(n); return x; }), o = new THREE.Mesh(mergeGeometries(k), m); o.castShadow = true; g.add(o); } return g; };
  const hand = {}; for (const w of WAFFEN) { hand[w.id] = modell(w.id); hand[w.id].visible = false; hand[w.id].scale.setScalar(1.25); scene.add(hand[w.id]); }
  // Geschosse
  const GEO = { bolzen: new THREE.CylinderGeometry(.018, .018, .34, 6).rotateX(H2), klinge: new THREE.ConeGeometry(.05, .42, 4).rotateX(H2).scale(1, .3, 1), feder: new THREE.OctahedronGeometry(.1).scale(.55, .12, 3), speer: new THREE.CylinderGeometry(.03, .012, 1.7, 8).rotateX(H2), flasche: new THREE.CylinderGeometry(.09, .09, .26, 12), rad: new THREE.CylinderGeometry(.42, .42, .05, 14) };
  const hell = new THREE.MeshStandardMaterial({ color: 0xd8d0c4, metalness: .75, roughness: .28, emissive: 0x4a3420, emissiveIntensity: .5 }), form = { nieten: 'bolzen', klingen: 'klinge', harpune: 'speer', schrot: 'bolzen', ladung: 'flasche', rad: 'rad', speer: 'speer', schwarm: 'feder' };
  const S = [], ketten = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: 0x4a4038 })); ketten.visible = false; ketten.frustumCulled = false; scene.add(ketten);
  const mitteVon = (g, o) => o.copy(g.pos).setY(g.pos.y + (g.art === 'mech' ? g.hoehe * .42 : 1.2 + (g.schwer ? .25 : 0)));
  function neu(w, pos, dir, o = {}) { const m = new THREE.Mesh(GEO[o.form || form[w.id]], hell); m.position.copy(pos); m.castShadow = true; scene.add(m); const s = { m, w, v: dir.clone().multiplyScalar(w.v), t: 0, schon: new Set(), start: pos.clone(), ...o }; m.lookAt(q.copy(pos).add(s.v)); S.push(s); return s; }
  /** Bestes Ziel in Blickrichtung der Kamera */
  function zielFern(kamW, weit = 42) { let b = null, bs = 9e9; for (const g of H.gegner?.() || []) { if (g.tot || g.unverwundbar || g.z === 'an' || g.z === 'opfer') continue; const dx = g.pos.x - H.pos.x, dz = g.pos.z - H.pos.z, d = Math.hypot(dx, dz) - g.r; if (d > weit) continue; let u = Math.abs(Math.atan2(dx, dz) - kamW) % 6.28318; if (u > Math.PI) u = 6.28318 - u; if (u > .75) continue; const s = u * 26 + d; if (s < bs) { bs = s; b = g; } } return b; }
  const F = { waffe: () => WAFFEN.find(w => w.id === H.waffen[H.waffeNr]), modell, geschosse: S };
  F.schuss = (kamW, neigung) => {
    const w = F.waffe(); if (!w || H.takt > 0 || H.mun < w.kosten) { if (w && H.mun < w.kosten && H.takt <= 0) { H.takt = .3; H.beiLeerMun?.(); } return false; }
    H.mun -= w.kosten; H.takt = w.takt; H.zeigt = 1.1; const g = zielFern(kamW), a = g ? Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z) : kamW; if (!H.move) H.blick = a; H.zielW = a;
    p.copy(H.pos); p.y += 1.45; p.x += Math.sin(a) * .75 + Math.cos(a) * .22; p.z += Math.cos(a) * .75 - Math.sin(a) * .22;
    const dir = g ? mitteVon(g, V()).sub(p) : V().set(Math.sin(a), -neigung * .7, Math.cos(a)); const d = dir.length(); dir.normalize(); if (w.bogen) dir.y += g ? Math.min(.75, d * .021) : .35;
    for (let i = 0, n = w.zahl || 1; i < n; i++) { const r = dir.clone(); if (n > 1) r.applyAxisAngle(auf, ((i / (n - 1)) - .5) * w.faecher); if (w.streu || w.id === 'schrot') { const s = w.streu || .05; r.x += R(-s, s); r.y += R(-s, s); r.z += R(-s, s); } if (w.sucht) r.y += R(.2, .7); neu(w, p, r.normalize(), { ziel: w.sucht ? g : null }); }
    FX.funken(p, w.leicht ? 5 : 14, dir, w.leicht ? 4 : 7); if (!w.leicht) { FX.staub(p, 3, .5, 0x9a8e80, .5); FX.stoss(w.id === 'speer' ? .55 : .22); if (H.boden && !H.move) { H.v.x -= Math.sin(a) * (w.id === 'schrot' ? 6 : 2.5); H.v.z -= Math.cos(a) * (w.id === 'schrot' ? 6 : 2.5); } } FX.licht(p, 0xffc890, w.leicht ? 3 : 9, .07);
    ton(w.id === 'speer' || w.id === 'schrot' ? 'slam' : w.id === 'nieten' ? 'tick' : 'throw'); return true;
  };
  F.wechsel = n => { if (H.waffen.length < 1) return; H.waffeNr = (H.waffeNr + n + H.waffen.length) % H.waffen.length; H.zeigt = .9; ton('equip'); };
  const FEDER = { id: 'feder', v: 32, s: 38, bruch: 12 };
  F.feder = (n, faecher) => { for (let i = 0; i < n; i++) { const a = H.blick + (i / (n - 1) - .5) * faecher; p.copy(H.pos).y += 1.35; neu(FEDER, p, q.set(Math.sin(a), 0, Math.cos(a)).clone(), { form: 'feder' }); } };
  /** Federn, die sich ihr Ziel selbst suchen (Thousand Feathers) */
  F.wolke = (n, s) => { const l = (H.gegner?.() || []).filter(g => !g.tot && g.z !== 'an' && !g.unverwundbar && g.pos.distanceTo(H.pos) < 26); for (let i = 0; i < n; i++) { const a = H.blick + R(-1.7, 1.7); p.copy(H.pos).y += 1.6; neu({ id: 'feder', v: 21, s, bruch: 7, leicht: true }, p, q.set(Math.sin(a), R(.3, 1), Math.cos(a)).normalize().clone(), { form: 'feder', ziel: l.length ? l[Math.random() * l.length | 0] : null }); } };
  F.regen = s => { let i = 0; for (const g of H.gegner?.() || []) { if (g.tot || g.pos.distanceTo(H.pos) > 24) continue; for (let k = 0; k < (g.art === 'mech' ? 8 : 3); k++) { mitteVon(g, p); p.x += R(-.5, .5) * g.r; p.z += R(-.5, .5) * g.r; p.y += 13 + i++ * .8; neu({ id: 'feder', v: 30, s: s / 2, bruch: 14 }, p, q.set(0, -1, 0).clone(), { form: 'feder', folgt: g, dx: p.x - g.pos.x, dz: p.z - g.pos.z }); } } };
  F.splitter = (von, ausser, s) => { let b = null, bd = 9; for (const g of H.gegner?.() || []) { if (g.tot || g === ausser) continue; const d = g.pos.distanceTo(von); if (d < bd) { bd = d; b = g; } } if (b) { p.copy(von).y += 1.3; neu({ id: 'feder', v: 26, s, bruch: 8, leicht: true }, p, mitteVon(b, V()).sub(p).normalize(), { form: 'bolzen', schon: new Set([ausser]) }); } };
  const risse = []; F.riss = (o, dir, weit, s) => risse.push({ o, dir, weit, s, t: 0, n: 1 });
  function triff(s, g) { const w = s.w; s.schon.add(g); q.copy(s.m.position); q.y -= 1.15; H.treffer?.({ pos: q.clone(), r: 1, rundum: true, nur: g, schaden: w.s * H.schadenMal(), leicht: w.leicht, bruch: w.bruch, stoss: w.stoss || 2, zieh: w.zieh, panzer: w.panzer, schwer: w.id === 'speer' || w.id === 'schrot', fern: true }); H.zaehler++; H.zaehlerZeit = 3.2; H.gibEnergie(w.leicht ? .6 : 3); }
  function knall(s) { q.copy(s.m.position); FX.licht(q, 0xffa860, 60, .25); FX.funken(q, 90, null, 13); FX.staub(q, 16, 2.2, 0x6a5a4c, .8); FX.truemmer(q, 16, .8, 0x4a3c30, 9); FX.welle(z.copy(q).setY(bodenBei(q.x, q.z, q.y)), 6, .5); FX.stoss(.9); FX.stopp(.05); ton('slam'); H.treffer?.({ pos: z.clone(), r: s.w.spreng, hoch: s.w.spreng, rundum: true, schaden: s.w.s * H.schadenMal(), bruch: s.w.bruch, stoss: 9, schwer: true, fern: true }); }
  F.update = (dt, kamW) => {
    H.takt -= dt; H.zeigt -= dt; const w = F.waffe(); for (const x of WAFFEN) hand[x.id].visible = !!w && x === w && H.zeigt > 0 && !H.move && !H.tot; if (w && hand[w.id].visible) { const m = hand[w.id]; H.F.G.handL.getWorldPosition(m.position); m.rotation.set(0, H.zielW ?? H.blick, 0); }
    let kette = false;
    for (let i = S.length - 1; i >= 0; i--) { const s = S[i], w = s.w, m = s.m; s.t += dt; if (w.bogen) s.v.y -= 15 * dt; if (s.folgt && !s.folgt.tot) { m.position.x = s.folgt.pos.x + s.dx; m.position.z = s.folgt.pos.z + s.dz; } if (s.ziel && !s.ziel.tot && s.t > .18) { mitteVon(s.ziel, q).sub(m.position).normalize().multiplyScalar(w.v * 1.5); s.v.lerp(q, 1 - Math.exp(-dt * 7)); }
      if (w.rueck && s.t > .62) { s.zurueck ||= (s.schon.clear(), true); q.copy(H.pos).setY(H.pos.y + 1.3).sub(m.position); if (q.length() < 1.2) s.t = 9; s.v.lerp(q.normalize().multiplyScalar(w.v * 1.15), 1 - Math.exp(-dt * 7)); }
      const l = s.v.length() * dt, teile = Math.max(1, Math.ceil(l / .7)); let weg = false;
      for (let k = 0; k < teile && !weg; k++) { m.position.addScaledVector(s.v, dt / teile);
        for (const g of H.gegner?.() || []) { if (g.tot || g.z === 'an' || g.unverwundbar || s.schon.has(g)) continue; const d = Math.hypot(g.pos.x - m.position.x, g.pos.z - m.position.z), y = m.position.y - g.pos.y; if (d < g.r * (g.art === 'mech' ? .62 : 1) + .32 && y > -.3 && y < (g.hoehe || 2) + .3) { if (w.spreng) { weg = true; break; } triff(s, g); if (!w.durch && !w.rueck) { weg = true; break; } } }
        if (!weg && m.position.y < bodenBei(m.position.x, m.position.z, m.position.y + .5) + .04) { if (w.rueck) m.position.y = bodenBei(m.position.x, m.position.z, m.position.y + .5) + .1; else { weg = true; if (!w.spreng) { FX.funken(m.position, 5, null, 4); FX.staub(m.position, 1, .4); } } } }
      if (w.bogen) m.rotation.x += dt * 9; else if (w.rueck) m.rotation.set(0, s.t * 26, 0); else m.lookAt(q.copy(m.position).add(s.v)); if (w.zieh && !weg) { kette = true; ketten.geometry.setFromPoints([q.copy(H.pos).setY(H.pos.y + 1.35).clone(), m.position]); }
      if (weg || s.t > (w.rueck ? 3 : 2.4) || (w.weite && s.start.distanceTo(m.position) > w.weite)) { if (w.spreng) knall(s); scene.remove(m); S.splice(i, 1); } }
    ketten.visible = kette;
    for (let i = risse.length - 1; i >= 0; i--) { const r = risse[i]; r.t += dt; while (r.t > r.n * .035 && r.n * 1.5 < r.weit) { z.copy(r.o).addScaledVector(r.dir, r.n * 1.5); z.y = bodenBei(z.x, z.z, z.y + 1); FX.staub(z, 3, 1.1); FX.truemmer(z, 4, .9, 0x6a5642, 6); FX.funken(z, 6, null, 6); H.treffer?.({ pos: z.clone(), r: 1.6, rundum: true, schaden: r.s, einmal: r, bruch: 30, stoss: 2, heb: 8 }); r.n++; } if (r.n * 1.5 >= r.weit) risse.splice(i, 1); }
  };
  F.leeren = () => { for (const s of S) scene.remove(s.m); S.length = 0; risse.length = 0; };
  // Fundstücke: Waffe auf einer Kiste, dreht sich langsam
  F.fundstuecke = []; const kiste = new THREE.BoxGeometry(.9, .55, .6), holz = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: .9 });
  F.lege = (w, pos) => { const g = new THREE.Group(), m = modell(w.id), k = new THREE.Mesh(kiste, holz), b = new THREE.Mesh(new THREE.BoxGeometry(.94, .06, .64), dunkel); k.position.y = .27; b.position.y = .5; k.castShadow = k.receiveShadow = true; m.scale.setScalar(1.7); m.position.y = 1.15; const l = punktlicht(0xffd2a0, 5, 5, 1.8); l.position.y = 1.6; g.add(k, b, m, l); g.position.copy(pos); scene.add(g); F.fundstuecke.push({ g, m, w }); };
  F.finde = (t, frei) => { for (let i = F.fundstuecke.length - 1; i >= 0; i--) { const f = F.fundstuecke[i]; f.m.rotation.y = t * .9; f.m.position.y = 1.15 + Math.sin(t * 1.7) * .06; if (frei && f.g.position.distanceTo(H.pos) < 1.9) { scene.remove(f.g); F.fundstuecke.splice(i, 1); if (!H.waffen.includes(f.w.id)) H.waffen.push(f.w.id); H.waffeNr = H.waffen.length - 1; H.mun = 100; H.zeigt = 2.5; ton('lootU'); H.beiWaffe?.(f.w); } } };
  F.raeumen = () => { for (const f of F.fundstuecke) scene.remove(f.g); F.fundstuecke.length = 0; };
  return F;
}
