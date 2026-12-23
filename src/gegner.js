// Nulllegion (Kampfautomaten), Gallows Jack und Iron Verdict nach Serienbibel V27.
import * as THREE from 'three';
import { baueFigur } from './figur.js';
import { MOVES, applyMove, moveWeight } from './schwung.js';
import { hoehe } from './welt.js';
const V = () => new THREE.Vector3(), R = (a, b) => a + Math.random() * (b - a), z = V(), p = V(), q = V();
const dreh = (a, b, m) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + Math.max(-m, Math.min(m, d)); };
const diff = (a, b) => Math.abs(dreh(0, b - a, 9));

export function baueGegner({ scene, FX, ton, welt, held }) {
  const L = [], schuesse = [], G = { liste: L, boss: null };
  const sg = new THREE.CapsuleGeometry(.035, .5, 3, 6).rotateX(Math.PI / 2), sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3020).multiplyScalar(3) });
  // ---------- Nulllegion ----------
  const fs = new THREE.Shape([[-.05, 0], [.055, 0], [.035, .2], [-.03, .46]].map(a => new THREE.Vector2(...a))), finne = new THREE.ExtrudeGeometry(fs, { depth: .018, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }).rotateY(Math.PI / 2), finneM = new THREE.MeshStandardMaterial({ color: 0x9a8f80, roughness: .6, metalness: .2 });
  const vorrat = [];
  function legionHolen() { const f = vorrat.pop(); if (f) { f.root.visible = true; return f; } const F = baueFigur('legion', { stoff: { roughness: .6, metalness: .2 } }); const s = new THREE.Mesh(new THREE.BoxGeometry(.012, .15, .02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2418).multiplyScalar(3) })); s.position.set(.03, .1, .115); F.G.head.add(s); for (const e of [1, -1]) { const f = new THREE.Mesh(finne, finneM); f.position.set(e * .2, .1, -.07); f.rotation.set(-.12, 0, -e * .3); f.castShadow = true; F.G.spine003.add(f); } F.sensor = s; scene.add(F.root); return F; }
  G.legion = (x, zz, { schwer = false, schuetze = false } = {}) => {
    const F = legionHolen(), g = { art: 'legion', name: schwer ? 'Nulllegion Schwere' : 'Nulllegion', F, pos: F.root.position, v: V(), blick: 0, r: .45, hp: schwer ? 200 : 100, hpMax: schwer ? 200 : 100, z: 'an', t: 0, warte: R(.6, 2), tot: false, seite: Math.random() < .5 ? 1 : -1, schuetze, schwer, id: Math.random(), hoehe: schwer ? 2.35 : 2 };
    g.gr = schwer ? 1.18 : 1; F.root.scale.setScalar(g.gr); g.pos.set(x, hoehe(x, zz) + 5.5, zz); F.sensor.visible = true; F.spiel('Jump_Loop', { fade: 0 }); L.push(g); return g;
  };
  function angriffLegion(g) { g.z = 'schlag'; g.t = 0; g.getan = false; const n = g.schuetze ? 'Pistol_Shoot' : ['Punch_Cross', 'Punch_Jab', 'Sword_Attack'][Math.random() * 3 | 0]; g.dauer = g.schuetze ? 1.1 : 1.15; g.hieb = g.schuetze ? .62 : .58; g.F.spiel(g.schuetze ? 'Pistol_Aim_Neutral' : 'Sword_Idle', { fade: .1 }); g.anim = n; g.F.sensor.scale.set(3, 1.6, 1); ton('warn'); }
  function legion(g, dt, spieler, token) {
    const F = g.F; g.t += dt; z.copy(spieler).sub(g.pos); const dy = z.y; z.y = 0; const d = z.length(), a = Math.atan2(z.x, z.z); z.normalize();
    const b = hoehe(g.pos.x, g.pos.z);
    if (g.z === 'an') { g.v.y -= 20 * dt; g.pos.y += g.v.y * dt; if (g.pos.y <= b) { g.pos.y = b; g.v.set(0, 0, 0); FX.staub(g.pos, 8, 1.2); FX.welle(g.pos, 2.4, .4); ton('step'); F.spiel('Jump_Land', { einmal: true, fade: .05 }); g.z = 'steh'; g.t = 0; } }
    else {
      g.v.y -= 24 * dt; let vx = 0, vz = 0;
      if (g.z === 'tot') { if (g.t > 3.2) { g.weg = true; F.root.visible = false; vorrat.push(F); } }
      else if (g.z === 'treffer') { if (g.t > (g.lang || .42)) { g.z = 'steh'; g.t = 0; } }
      else if (g.z === 'schlag') {
        g.blick = dreh(g.blick, a, dt * (g.t < g.hieb * .7 ? 6 : .6));
        if (!g.getan && g.t > g.hieb * .55 && F.akt?.getClip().name !== g.anim) F.spiel(g.anim, { einmal: true, fade: .08, tempo: g.schuetze ? 1 : 1.25 });
        if (!g.schuetze && g.t > g.hieb * .6 && g.t < g.hieb + .06 && d > 1.3) { vx = Math.sin(g.blick) * 6; vz = Math.cos(g.blick) * 6; }
        if (!g.getan && g.t >= g.hieb) { g.getan = true; F.sensor.scale.set(1, 1, 1); if (g.schuetze) { const m = new THREE.Mesh(sg, sm); F.G.handR.getWorldPosition(m.position); p.copy(spieler).y += 1.2; m.userData.v = p.sub(m.position).normalize().multiplyScalar(24).clone(); m.lookAt(q.copy(m.position).add(m.userData.v)); m.userData.t = 0; scene.add(m); schuesse.push(m); ton('throw'); FX.licht(m.position, 0xff3020, 12, .1); } else { ton('swing'); if (d < 2.1 * g.gr && Math.abs(dy) < 1.6 && diff(g.blick, a) < .9) { const e = held.nimm(g.schwer ? 20 : 12, g.pos); if (e === 'schild') { g.z = 'treffer'; g.t = 0; g.lang = 1.1; F.spiel('Hit_Chest', { einmal: true, fade: .05, neu: true }); g.v.addScaledVector(z, -7); } } } }
        if (g.t > g.dauer) { g.z = 'steh'; g.t = 0; g.warte = R(.8, 2.2); }
      } else {   // laufen, umkreisen, angreifen
        g.blick = dreh(g.blick, a, dt * 7); g.warte -= dt; const soll = g.schuetze ? 11 : token(g) ? 1.5 : 4.6, k = d > soll + .5 ? 1 : d < soll - 1.1 ? -.7 : 0, sp = g.schwer ? 3 : 4.2; vx = z.x * k * sp; vz = z.z * k * sp;
        if (!k) { vx += z.z * g.seite * 1.3; vz -= z.x * g.seite * 1.3; if (Math.random() < dt * .3) g.seite *= -1; }
        for (const o of L) if (o !== g && !o.tot && o.art === 'legion') { const ex = g.pos.x - o.pos.x, ez = g.pos.z - o.pos.z, e = Math.hypot(ex, ez); if (e < 1.5 && e > .01) { vx += ex / e * (1.5 - e) * 4; vz += ez / e * (1.5 - e) * 4; } }
        if (g.warte <= 0 && (g.schuetze ? d < 18 : token(g) && d < 2.6)) angriffLegion(g);
        if (g.z !== 'schlag') { const l = Math.hypot(vx, vz); F.spiel(l > 2.6 ? 'Jog_Fwd_Loop' : l > .4 ? 'Walk_Loop' : g.schuetze ? 'Pistol_Idle_Loop' : 'Idle_Loop', { tempo: l > 2.6 ? 1 : .9 }); }
      }
      const k = 1 - Math.exp(-dt * (g.z === 'treffer' || g.z === 'tot' ? 4 : 10)); g.v.x += (vx - g.v.x) * k; g.v.z += (vz - g.v.z) * k; g.pos.addScaledVector(g.v, dt); welt.stoss(g.pos, .4); const b2 = hoehe(g.pos.x, g.pos.z); if (g.pos.y < b2) { g.pos.y = b2; g.v.y = 0; }
    }
    F.root.rotation.y = g.blick; const w = p.copy(g.pos).distanceTo(spieler); if (w < 45 || Math.random() < .3) { F.update(dt); F.folge(); }
  }
  // ---------- Mechs ----------
  const ANGRIFF = {
    jack: [{ n: 'mfeger', nah: true, r: 11, w: 1.5, s: 26, warn: 1, vor: 3 }, { n: 'mhammer', r: 7, s: 34, warn: 1.25, vor: 11, ziel: true }, { n: 'mwurf', fern: true, r: 3.2, s: 20, warn: .95, haken: true }],
    verdict: [{ n: 'mhammer', r: 9, s: 38, warn: 1.35, vor: 10, ziel: true, ring: true }, { n: 'mfeger', nah: true, r: 13, w: 1.9, s: 30, warn: 1.1, vor: 2 }, { n: 'mwurf', fern: true, r: 3.6, s: 24, warn: .9, haken: true, drei: true }],
  };
  // Kette aus Gliedern (Fangseil / Anker)
  const kg = new THREE.TorusGeometry(.42, .12, 6, 12).scale(1, .62, 1), km = new THREE.MeshStandardMaterial({ color: 0x5a4632, metalness: .85, roughness: .45 }), kette = new THREE.InstancedMesh(kg, km, 110); kette.frustumCulled = false; kette.castShadow = true; kette.visible = false; scene.add(kette); const O = new THREE.Object3D();
  function zeichneKette(a, b, anteil) { const n = 110, l = a.distanceTo(b); kette.visible = true; for (let i = 0; i < n; i++) { const u = i / (l / .62); if (u > 1) { O.scale.setScalar(0); O.updateMatrix(); kette.setMatrixAt(i, O.matrix); continue; } O.position.lerpVectors(a, b, u); O.position.y -= Math.sin(u * Math.PI) * l * .06 * (1 - anteil); O.scale.setScalar(1); O.lookAt(b); O.rotateZ(i % 2 ? Math.PI / 2 : 0); O.rotateY(Math.PI / 2); O.updateMatrix(); kette.setMatrixAt(i, O.matrix); } kette.instanceMatrix.needsUpdate = true; }
  G.mech = (art, x, zz, hp, panzer) => {
    const F = baueFigur(art, { detail: true, stoff: { roughness: .68, metalness: .3 } }); scene.add(F.root);
    const g = { art: 'mech', typ: art, name: art === 'jack' ? 'GALLOWS JACK' : 'IRON VERDICT', F, pos: F.root.position, v: V(), blick: 0, r: art === 'jack' ? 4.2 : 6, hp, hpMax: hp, panzer, panzerMax: panzer, z: 'warte', t: 0, warte: 1.5, tot: false, hoehe: F.hoehe, schrittT: 0, nr: 0, brueche: 0 }; g.pos.set(x, hoehe(x, zz), zz);
    const au = new THREE.PointLight(0xff2a18, 16, 11, 1.8); au.position.set(0, art === 'jack' ? .02 * F.hoehe : -.1 * F.hoehe, .12 * F.hoehe); F.G[art === 'jack' ? 'head' : 'spine003'].add(au); g.auge = au; G.boss = g; L.push(g); return g;
  };
  function mech(g, dt, spieler) {
    const F = g.F, H = F.hoehe; g.t += dt; z.copy(spieler).sub(g.pos); z.y = 0; const d = z.length(), a = Math.atan2(z.x, z.z); let tempo = 0, wend = g.typ === 'jack' ? 1 : .5, haltung = null;
    if (g.z === 'warte' && !g.still) {
      g.blick = dreh(g.blick, a, dt * wend); g.warte -= dt; const soll = g.r + 5; if (d > soll) tempo = g.typ === 'jack' ? 4.2 : 2.7;
      if (g.warte <= 0) { const w = ANGRIFF[g.typ].filter(x => x.fern ? d > 13 : d < 19), x = w[Math.random() * w.length | 0]; if (x && diff(g.blick, a) < .8) { g.z = 'schlag'; g.t = 0; g.x = x; g.nr++; g.getan = false; g.dauer = x.warn / MOVES[x.n].hit; const u = Math.min(Math.max(d, g.r + 2), x.haken ? 30 : g.r + 12); g.ort = x.nah ? g.pos.clone().addScaledVector(q.set(Math.sin(g.blick), 0, Math.cos(g.blick)), x.vor) : g.pos.clone().addScaledVector(z.normalize(), u); g.ort.y = hoehe(g.ort.x, g.ort.z); g.orte = [g.ort]; if (x.drei) for (const s of [-.38, .38]) { const o = V().copy(g.ort).sub(g.pos).applyAxisAngle(q.set(0, 1, 0), s).add(g.pos); o.y = hoehe(o.x, o.z); g.orte.push(o); } for (const o of g.orte) FX.warnung(o, x.r, x.warn); ton('danger'); G.beiWarnung?.(x); } else if (g.warte < -2) g.warte = .5; }
    } else if (g.z === 'schlag') {
      const x = g.x; g.blick = dreh(g.blick, Math.atan2(g.ort.x - g.pos.x, g.ort.z - g.pos.z), dt * wend * 1.4); haltung = [x.n, g.t / g.dauer]; F.G.handR.getWorldPosition(p);
      if (x.haken) { const u = (g.t - x.warn * .72) / (x.warn * .28); if (u > 0) { q.lerpVectors(p, g.ort, Math.min(1, u)); if (g.t > g.dauer * .75) { const r = 1 - (g.t - g.dauer * .75) / (g.dauer * .25); q.lerpVectors(p, g.ort, Math.max(0, r)); } zeichneKette(p, q, Math.min(1, u)); } }
      if (!g.getan && g.t >= x.warn) { g.getan = true; ton('slam'); FX.stoss(Math.max(.3, 1.3 - d * .025)); for (const o of g.orte) { FX.welle(o, x.r * 1.3, .6); FX.staub(o, x.haken ? 7 : 16, x.r * .32); FX.truemmer(o, 10, 1.6, 0x5a4a3c, 8); FX.funken(o, 26, null, 11); const e = q.copy(spieler).sub(o); const hy = e.y; e.y = 0; if (e.length() < x.r && hy < 3.2) { const res = held.nimm(x.s, g.pos, { schwer: true }); if (x.haken && res === 'treffer') held.v.addScaledVector(z.normalize(), -16); } }
        if (x.ring) g.ringe = [{ t: 0, o: g.ort.clone() }]; }
      if (g.t > g.dauer) { g.z = 'warte'; g.t = 0; g.warte = g.typ === 'jack' ? R(.7, 1.5) : R(1, 1.9); kette.visible = false; }
    } else if (g.z === 'taumel') { haltung = null; if (g.t > g.lang) { g.z = 'warte'; g.t = 0; g.warte = .8; if (!g.panzer) { g.panzer = g.panzerMax * .7; g.panzerMax = g.panzer; } } }
    // Bodenwelle, über die man springen muss
    if (g.ringe) for (const o of g.ringe) { const r0 = o.t * 13; o.t += dt; if (!o.m) { o.m = 1; FX.welle(o.o, 26, 2, 0xb09a80); } q.copy(spieler).sub(o.o); const h = spieler.y - hoehe(spieler.x, spieler.z); q.y = 0; const e = q.length(); if (e > r0 && e < o.t * 13 && h < .5) held.nimm(16, o.o); if (o.t > 2) g.ringe = null; }
    if (tempo) { q.set(Math.sin(g.blick), 0, Math.cos(g.blick)); g.pos.addScaledVector(q, tempo * dt); g.schrittT += dt; const takt = g.typ === 'jack' ? .92 : 1.25; if (g.schrittT > takt) { g.schrittT = 0; ton('slam'); F.G[(g.fuss = !g.fuss) ? 'footL' : 'footR'].getWorldPosition(p); p.y = hoehe(p.x, p.z); FX.staub(p, 7, 2.2); FX.stoss(Math.max(0, .55 - d * .012)); } }
    g.pos.y = hoehe(g.pos.x, g.pos.z); F.root.rotation.y = g.blick; g.auge.intensity = 14 + Math.sin(g.t * 9) * 3 + (g.z === 'schlag' && !g.getan ? 45 : 0);
    if (g.z === 'tot') F.spiel('Death01', { einmal: true, fade: .5, tempo: .32 }); else if (g.z === 'taumel') F.spiel('Crouch_Idle_Loop', { fade: .35, tempo: .5 }); else if (tempo) F.spiel('Walk_Loop', { fade: .5, tempo: g.typ === 'jack' ? .58 : .42 }); else F.spiel('Idle_Loop', { fade: .5, tempo: .5 });
    F.update(dt); if (haltung) { F.root.updateMatrixWorld(true); applyMove({ root: F.rig, B: F.B }, haltung[0], haltung[1], moveWeight(haltung[1]), null); } F.folge();
  }
  /** Treffer des Helden auf alle Gegner in Reichweite */
  G.treffer = o => {
    let n = 0; for (const g of L) { if (g.tot || g.unverwundbar || g.z === 'an') continue; z.copy(g.pos).sub(o.pos); const dy = z.y; z.y = 0; const e = z.length(), d = e - g.r; if (d > o.r || (g.art === 'legion' && Math.abs(dy) > 3.2)) continue; if (!o.rundum && e > g.r + .5 && diff(o.richtung ?? held.blick, Math.atan2(z.x, z.z)) > (o.winkel || 1)) continue; if (e > .01) z.multiplyScalar(1 / e); n++;
      const krit = Math.random() < .12; let s = o.schaden * (krit ? 1.6 : 1) * R(.92, 1.08); p.copy(g.pos).addScaledVector(z, -g.r * .85); p.y = Math.max(o.pos.y + 1.15, g.pos.y + .9);
      if (g.art === 'mech') { if (g.panzer > 0) { const vor = g.panzer; g.panzer = Math.max(0, g.panzer - s); s *= .28; FX.funken(p, o.schwer ? 34 : 18, q.copy(z).negate(), 9); ton('clash'); const stufe = Math.floor(g.panzer / g.panzerMax * 4), alt = Math.floor(vor / g.panzerMax * 4 - .001); if (stufe < alt && g.panzer > 0) { FX.truemmer(p, 10, 2.4, 0x3c342c, 9); ton('break'); }
          if (g.panzer <= 0) { g.z = 'taumel'; g.t = 0; g.lang = 6; g.brueche++; kette.visible = false; FX.stopp(.16); FX.stoss(1); FX.truemmer(q.copy(g.pos).setY(g.pos.y + g.hoehe * .55), 46, 4, 0x3c342c, 12); FX.funken(q, 120, null, 18); FX.licht(q, 0xffa050, 400, .5); ton('break'); ton('slam'); G.beiBruch?.(g); } }
        else { s *= g.z === 'taumel' ? 1.5 : 1; FX.funken(p, 26, q.copy(z).negate(), 9, 0xff7a40); ton('hitH'); } }
      else { FX.funken(p, o.schwer ? 30 : 15, z, 7); FX.truemmer(p, o.schwer ? 5 : 2, .55, 0xa49a8c, 4.5); FX.licht(p, 0xffc080, 16, .1); ton(o.schwer ? 'hitH' : 'hit'); if (!(g.schwer && !o.schwer && g.z === 'schlag')) { g.z = 'treffer'; g.t = 0; g.lang = o.taumel || (o.schwer ? .9 : .42); g.F.sensor.scale.set(1, 1, 1); g.F.spiel(Math.random() < .5 ? 'Hit_Chest' : 'Hit_Head', { einmal: true, fade: .04, neu: true }); g.v.addScaledVector(z, (o.zieh ? -o.zieh : o.stoss || 3) / g.gr); if (o.zieh) { g.v.set(-z.x, 0, -z.z).multiplyScalar(Math.min(o.zieh, e * 3)); } else if (o.schwer) g.v.y = 4.5; } }
      g.hp -= s; G.beiZahl?.(p, Math.round(s), krit, g.art === 'mech' && g.panzer > 0);
      if (g.hp <= 0) { g.hp = 0; g.tot = true; g.z = 'tot'; g.t = 0; if (g.art === 'legion') { g.F.sensor.visible = false; g.F.spiel('Death01', { einmal: true, fade: .08, tempo: 1.35 }); g.v.addScaledVector(z, 4); q.copy(g.pos).y += 1.1; FX.funken(q, 50, null, 9); FX.truemmer(q, 9, .8, 0xa49a8c, 6); FX.staub(q, 4, .8, 0x5a544e); ton('kill'); } else { kette.visible = false; ton('slam'); } G.beiTod?.(g); } }
    return n;
  };
  G.update = (dt, spieler) => {
    // höchstens zwei Automaten greifen gleichzeitig im Nahkampf an
    const nah = L.filter(g => g.art === 'legion' && !g.tot && !g.schuetze).sort((a, b) => a.pos.distanceToSquared(spieler) - b.pos.distanceToSquared(spieler)).slice(0, 2), token = g => nah.includes(g);
    for (const g of L) g.art === 'mech' ? mech(g, dt, spieler) : legion(g, dt, spieler, token);
    for (let i = L.length - 1; i >= 0; i--) if (L[i].weg) L.splice(i, 1);
    for (let i = schuesse.length - 1; i >= 0; i--) { const m = schuesse[i]; m.userData.t += dt; m.position.addScaledVector(m.userData.v, dt); p.copy(spieler).y += 1.1; const hit = m.position.distanceTo(p) < .75; if (hit) held.nimm(10, q.copy(m.position).sub(m.userData.v)); if (hit || m.userData.t > 2.4 || m.position.y < hoehe(m.position.x, m.position.z)) { FX.funken(m.position, 10, null, 5, 0xff5030); scene.remove(m); schuesse.splice(i, 1); } }
  };
  G.leeren = () => { for (const g of L) { if (g.art === 'legion') { g.F.root.visible = false; vorrat.push(g.F); } else scene.remove(g.F.root); } L.length = 0; for (const m of schuesse) scene.remove(m); schuesse.length = 0; G.boss = null; kette.visible = false; };
  G.lebend = () => L.filter(g => !g.tot).length;
  return G;
}
