// Nulllegion (Kampfautomaten), Gallows Jack und Iron Verdict nach Serienbibel V27.
import { alsFigur } from './gemalt.js';
import * as THREE from 'three';
import { punktlicht } from './licht.js';
import { baueFigur } from './figur.js';
import { MOVES, applyMove, moveWeight } from './schwung.js';
import { hoehe, bodenBei, getrennt } from './welt.js';
import { TYPEN, UNIKATE, SCHLAEGE, waehle, reichweite, kleide } from './feinde.js';
const V = () => new THREE.Vector3(), R = (a, b) => a + Math.random() * (b - a), z = V(), p = V(), q = V();
const dreh = (a, b, m) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + Math.max(-m, Math.min(m, d)); };
const diff = (a, b) => Math.abs(dreh(0, b - a, 9));

export function baueGegner({ scene, FX, ton, welt, held }) {
  const L = [], schuesse = [], G = { liste: L, boss: null, zwboss: null };
  const sg = new THREE.CapsuleGeometry(.035, .5, 3, 6).rotateX(Math.PI / 2), sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3020).multiplyScalar(3) });
  // ---------- Nulllegion ----------
  const fs = new THREE.Shape([[-.045, 0], [.040, 0], [.012, .12], [-.055, .30]].map(a => new THREE.Vector2(...a))), finne = new THREE.ExtrudeGeometry(fs, { depth: .006, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 1 }).rotateY(Math.PI / 2), finneM = alsFigur(new THREE.MeshStandardMaterial({ color: 0x3c3d42, roughness: .38, metalness: .9 }));
  const vorrat = [];
  function legionHolen() { const f = vorrat.pop(); if (f) { f.root.visible = true; return f; } const F = baueFigur('legion', { stoff: { roughness: .6, metalness: .2 } }); const s = new THREE.Mesh(new THREE.BoxGeometry(.012, .15, .02), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2418).multiplyScalar(3) })); s.position.set(.03, .1, .115); F.G.head.add(s); for (const e of [1, -1]) { const f = new THREE.Mesh(finne, finneM); f.position.set(e * .2, .1, -.07); f.rotation.set(-.12, 0, -e * .3); f.castShadow = true; F.G.spine003.add(f); } F.sensor = s; scene.add(F.root); return F; }
  /** Kampfautomat setzen. o: { typ, unik, schwer, schuetze } */
  G.legion = (x, zz, { schwer = false, schuetze = false, unik = null, typ = null, y = null } = {}) => {
    const U = unik && UNIKATE[unik]; typ = U?.typ || typ || (schwer ? 'schwer' : schuetze ? 'schuetze' : 'normal'); const T = TYPEN[typ], F = legionHolen(), gr = T.gr * (U ? 1.18 : 1), hp = T.hp * (U ? 3.4 : 1) * (G.haerte || 1); kleide(F, typ, U);
    const g = { art: 'legion', typ, name: U?.name || T.name, unik: U ? unik : null, eig: U?.eig || [], zw: !!T.zw, plus: !!T.zw && !!G.plus, F, pos: F.root.position, v: V(), blick: 0, r: .45 * gr, hp: hp * (T.zw && G.plus ? 1.4 : 1), hpMax: hp * (T.zw && G.plus ? 1.4 : 1), haltung: 0, z: 'an', t: 0, warte: R(.6, 2), tot: false, seite: Math.random() < .5 ? 1 : -1, schuetze: typ === 'schuetze', schwer: typ === 'schwer', fest: !!T.zw || !!U, zaeh: (T.zaeh || 1) * (U ? 1.8 : 1), sp: T.sp || 4.2, schild: (T.schild || 0) * (U ? 2 : 1), wut: 0, sogT: 4, gr, id: Math.random(), hoehe: 2 * gr };
    F.root.scale.setScalar(gr); g.steg = y; g.pos.set(x, (y ?? hoehe(x, zz)) + 5.5, zz); F.frisch(); F.sensor.visible = true; F.sensor.scale.set(1, 1, 1); F.spiel('Jump_Loop', { fade: 0 }); L.push(g); if (g.zw) G.zwboss = g; return g;
  };
  // ---------- New Game Plus: Bodenwellen, Risse, Einschläge, Federn ----------
  const ringe = [], hagel = [], feder = new THREE.OctahedronGeometry(.11).scale(.6, .14, 3.4), federM = new THREE.MeshStandardMaterial({ color: 0xd8d0c4, metalness: .8, roughness: .28, emissive: 0x6a4020, emissiveIntensity: .7 });
  G.ring = (o, s, t = 0) => ringe.push({ o: o.clone(), s, t: -t });
  /** Angekündigter Einschlag: Kreis am Boden, nach t Sekunden trifft er */
  G.einschlag = (x, y, zz, r, t, s) => { const o = V().set(x, bodenBei(x, zz, y + .5), zz); FX.warnung(o, r, t); hagel.push({ o, r, t, s }); };
  function streue(n, um, r, s, warn) { for (let i = 0; i < n; i++) { const a = i * 2.4, d = i ? 2.2 + 1.9 * Math.sqrt(i) : 0; G.einschlag(um.x + Math.sin(a) * d, um.y, um.z + Math.cos(a) * d, r, warn + i * .1, s); } }
  function plusTat(g, A, a, spieler) {
    const s = A.s * (TYPEN[g.typ]?.mild || 1); if (A.ring) G.ring(g.pos, s * .7);
    if (A.bahn) for (let i = 0; i < A.bahn; i++) { const w = g.blick + (i - (A.bahn - 1) / 2) * .5; for (let k = 1; k < 8; k++) G.einschlag(g.pos.x + Math.sin(w) * k * 2.3, g.pos.y, g.pos.z + Math.cos(w) * k * 2.3, 1.35, .3 + k * .1, s); }
    if (A.hagel) streue(A.hagel, spieler, 1.9, s, .85);
    if (A.faecher) for (let i = 0; i < A.faecher; i++) { const w = Math.atan2(spieler.x - g.pos.x, spieler.z - g.pos.z) + (i - (A.faecher - 1) / 2) * .2, m = new THREE.Mesh(feder, federM); m.position.copy(g.pos).y += 1.25 * g.gr; m.userData = { v: V().set(Math.sin(w) * 17, (spieler.y + 1.1 - m.position.y) * .9, Math.cos(w) * 17), t: 0, g, s }; m.lookAt(q.copy(m.position).add(m.userData.v)); scene.add(m); schuesse.push(m); }
  }
  function plusLauf(dt, spieler) {
    for (let i = ringe.length - 1; i >= 0; i--) { const o = ringe[i], r0 = Math.max(0, o.t) * 12; if (o.t <= 0 && o.t + dt > 0) { FX.welle(o.o, 20, 1.7, 0xc0563a); FX.staub(o.o, 12, 1.6); } o.t += dt; if (o.t < 0) continue; q.copy(spieler).sub(o.o); const h = q.y; q.y = 0; const e = q.length(); if (e > r0 && e <= o.t * 12 && h < .5 && h > -1) held.nimm(o.s * Math.sqrt(G.haerte || 1), o.o, { art: 'rot' }); if (o.t > 1.65) ringe.splice(i, 1); }
    for (let i = hagel.length - 1; i >= 0; i--) { const o = hagel[i]; if ((o.t -= dt) > 0) continue; hagel.splice(i, 1); FX.welle(o.o, o.r * 1.5, .4); FX.staub(o.o, 5, 1.2); FX.truemmer(o.o, 5, .7, 0x5a4a3c, 7); FX.funken(o.o, 10, null, 7); FX.stoss(.16); ton('clash'); const h = spieler.y - o.o.y; if (Math.hypot(spieler.x - o.o.x, spieler.z - o.o.z) < o.r && h < 1.5 && h > -1) held.nimm(o.s * Math.sqrt(G.haerte || 1), o.o, { art: 'rot' }); }
  }
  function angriffLegion(g, d) {
    const n = waehle(g, d), A = SCHLAEGE[n]; g.nahkampf = !g.nahkampf;
    Object.assign(g, { z: 'schlag', t: 0, getan: false, A, nr: 0, rot: !!A.rot, hieb: A.zeiten[0], dauer: A.dauer, anim: A.anim?.[Math.random() * (n === 'doppel' || A.takt ? 1 : A.anim.length) | 0], geschwungen: 0, gesprungen: false, ort: null, weg2: false }); if (A.rat) G.beiNeu?.(n, A);
    g.F.spiel(g.schuetze ? 'Pistol_Aim_Neutral' : 'Sword_Idle', { fade: .1 }); g.F.sensor.scale.set(3, 1.6, 1); ton(g.zw && A.rot ? 'danger' : 'warn');
    if (A.sprung) { g.ort = held.pos.clone(); const l = q.copy(g.ort).sub(g.pos).setY(0).length(), m = Math.min(1, 11 / Math.max(.1, l)); g.ort.copy(g.pos).addScaledVector(q, m); g.ort.y = bodenBei(g.ort.x, g.ort.z, g.pos.y); FX.warnung(g.ort, A.kreis, g.hieb); } else if (A.kreis) g.warnung = FX.warnung(g.pos.clone(), A.kreis, g.hieb);
  }
  /** Explosion: trifft Solaris und jeden Automaten im Umkreis */
  function explodiere(g, r = 4.4) {
    const o = g.pos.clone(); q.copy(o).y += 1; FX.licht(q, 0xffa860, 60, .25); FX.funken(q, 90, null, 13); FX.staub(q, 14, 2.2, 0x6a5a4c, .8); FX.truemmer(q, 14, .8, 0x4a3c30, 9); FX.welle(o, r * 1.3, .5); FX.stoss(.9); ton('slam');
    if (held.pos.distanceTo(o) < r) held.nimm(34 * Math.sqrt(G.haerte || 1), o, { schwer: true, art: 'rot' });
    for (const x of L) if (x !== g && !x.tot && x.art === 'legion' && x.z !== 'an' && x.z !== 'opfer' && x.pos.distanceTo(o) < r + .5) { x.hp -= 140; G.beiZahl?.(p.copy(x.pos).setY(x.pos.y + 1.5), 140, true); if (x.hp <= 0) stirb(x, q.copy(x.pos).sub(o).setY(0).normalize().clone()); else wanke(x, 1, 40); }
  }
  const sq = V(), ra = V(), rq = new THREE.Quaternion();
  function schildWeg(g) { g.schild = 0; for (const s of g.F.aus.schild || []) s.visible = false; q.copy(g.pos).y += 1.2; FX.truemmer(q, 16, .9, 0x57504a, 8); FX.funken(q, 60, null, 10); FX.stopp(.08); ton('break'); g.z = 'treffer'; g.t = 0; g.lang = 1.3; g.F.sensor.scale.set(1, 1, 1); g.F.spiel('Hit_Chest', { einmal: true, fade: .05, neu: true }); }
  function brich(g) { g.haltung = 100; g.z = 'gebrochen'; g.t = 0; g.F.sensor.scale.set(1, 1, 1); g.F.spiel('Crouch_Idle_Loop', { fade: .12 }); q.copy(g.pos).y += 1.4; FX.funken(q, 40, null, 8); FX.licht(q, 0xffd9a0, 16, .2); ton('break'); G.beiHaltung?.(g); }
  const wanke = (g, lang, n) => { if (g.z === 'opfer' || g.z === 'gebrochen') return; g.haltung += n / (g.zw ? 2.2 : g.gr); if (g.haltung >= 100) return brich(g); g.z = 'treffer'; g.t = 0; g.lang = lang; g.F.sensor.scale.set(1, 1, 1); g.F.spiel('Hit_Chest', { einmal: true, fade: .05, neu: true }); };
  function stirb(g, r) {
    if (g.tot) return; g.hp = 0; g.tot = true; if (G.zwboss === g) { G.zwboss = null; kette.visible = false; FX.lupe = Math.max(FX.lupe, 1.1); FX.stoss(1); } g.knall = g.selbst ? 0 : g.typ === 'spreng' || g.eig?.includes('sprengend') ? .7 : 0; if (g.knall) FX.warnung(g.pos.clone(), 4.4, .7); if (g.eig?.includes('zwilling')) for (const o of L) if (o !== g && !o.tot && o.eig?.includes('zwilling')) { o.eig = [...o.eig, 'rasend']; FX.welle(o.pos, 6, .6); ton('roar'); G.beiRasend?.(o); } g.z = 'tot'; g.t = 0; if (g.art === 'legion') { g.F.sensor.visible = false; g.F.spiel('Death01', { einmal: true, fade: .08, tempo: 1.35 }); if (r) g.v.addScaledVector(r, 4); q.copy(g.pos).y += 1.1; FX.funken(q, 50, null, 9); FX.truemmer(q, 9, .4, 0xa49a8c, 6); FX.staub(q, 4, .8, 0x5a544e); ton('kill'); } else { kette.visible = false; ton('slam'); } G.beiTod?.(g);
  }
  function panzerWeg(g) { g.panzer = 0; g.z = 'taumel'; g.t = 0; g.lang = 6; g.zerlegt = false; g.brueche++; kette.visible = false; FX.stopp(.16); FX.stoss(1); FX.truemmer(q.copy(g.pos).setY(g.pos.y + g.hoehe * .55), 46, 4, 0x3c342c, 12); FX.funken(q, 120, null, 18); FX.licht(q, 0xffa050, 400, .5); ton('break'); ton('slam'); G.beiBruch?.(g); }
  held.toete = g => { if (!g.fest) return stirb(g, null); const n = g.hpMax * (g.zw ? .16 : .45); g.hp -= n; G.beiZahl?.(p.copy(g.pos).setY(g.pos.y + 2), Math.round(n), true); if (g.hp <= 0) return stirb(g, null); g.z = 'treffer'; g.t = 0; g.lang = 1.2; g.haltung = 0; g.v.copy(g.pos).sub(held.pos).setY(0).normalize().multiplyScalar(10); g.F.spiel('Hit_Chest', { einmal: true, fade: .05, neu: true }); };
  held.beiSchildriss = g => { g.schild = .01; schildWeg(g); g.lang = 1.6; g.v.copy(held.pos).sub(g.pos).setY(0).normalize().multiplyScalar(6); };
  held.stich = (g, n) => { if (g.tot) return; g.hp -= n; G.beiZahl?.(p.copy(held.pos).setY(held.pos.y + 1.6), Math.round(n), true); if (g.hp <= 0) stirb(g); };
  function legion(g, dt, spieler, token) {
    const F = g.F; g.t += dt; z.copy(spieler).sub(g.pos); const dy = z.y; z.y = 0; const d = z.length(), a = Math.atan2(z.x, z.z); z.normalize();
    const b = bodenBei(g.pos.x, g.pos.z, g.pos.y), eile = (g.wut > 0 ? 1.5 : 1) * (g.p2 ? 1.35 : 1) * (g.eig.includes('rasend') ? 1.6 : 1); g.wut -= dt;
    if (g.zw && !g.p2 && !g.tot && g.hp < g.hpMax * .5 && (g.z === 'steh' || g.z === 'schlag')) { g.p2 = true; g.z = 'steh'; g.t = 0; g.warte = 1; kette.visible = false; FX.welle(g.pos, 10, .7); FX.staub(g.pos, 14, 2); FX.stoss(.8); ton('roar'); G.beiPhase?.(g); }
    if (g.eig.includes('sog') && !g.tot && g.z === 'steh' && (g.sogT -= dt) <= 0 && d < 16) { g.sogT = 8; ton('zap'); FX.welle(g.pos, 13, .6); if (d > 3) held.v.addScaledVector(z, -15); g.warte = .25; }
    if (g.z === 'an') { g.v.y -= 20 * dt; g.pos.y += g.v.y * dt; if (g.pos.y <= b) { g.pos.y = b; g.v.set(0, 0, 0); FX.staub(g.pos, 8, 1.2); FX.welle(g.pos, 2.4, .4); ton('step'); F.spiel('Jump_Land', { einmal: true, fade: .05 }); g.z = 'steh'; g.t = 0; } }
    else {
      g.v.y -= (g.luft ? 14 : 24) * dt; if (g.z === 'steh' || g.z === 'schlag') g.haltung = Math.max(0, g.haltung - dt * (g.zw ? 1.5 : 5)); g.t0 = (g.t0 || 0) + dt; let vx = 0, vz = 0;
      if (g.z === 'puppe') F.spiel('Idle_Loop');
      else if (g.z === 'tot') { if (g.knall > 0 && (g.knall -= dt) <= 0) explodiere(g); if (g.t > 3.2) { g.weg = true; F.root.visible = false; vorrat.push(F); } }
      else if (g.z === 'opfer') { g.v.set(0, 0, 0); if (g.t > 2.6) { g.z = 'steh'; g.t = 0; g.haltung = 0; } }
      else if (g.z === 'gebrochen') { if (g.t > 3.4) { g.z = 'steh'; g.t = 0; g.haltung = g.zw ? 0 : 35; g.warte = .3; } }
      else if (g.z === 'treffer') { if (g.luft) g.t = Math.min(g.t, .1); if (g.t > (g.lang || .42)) { g.z = 'steh'; g.t = 0; } }
      else if (g.z === 'schlag') {
        g.blick = dreh(g.blick, a, dt * (g.t < g.hieb * .7 ? 6 : .6));
        const A = g.A; if (!g.getan && g.t > g.hieb - .27 && g.geschwungen !== g.hieb) { g.geschwungen = g.hieb; if (g.anim) F.spiel(g.anim, { einmal: true, fade: .08, tempo: g.schuetze ? 1 : 1.25, neu: true }); }
        if (g.warnung && A.folgt) { g.warnung.position.x = g.pos.x; g.warnung.position.z = g.pos.z; }
        if (A.sprung && !g.getan && g.t > g.hieb - .5) { const r = Math.max(.02, g.hieb - g.t); vx = (g.ort.x - g.pos.x) / r; vz = (g.ort.z - g.pos.z) / r; const l = Math.hypot(vx, vz); if (l > 26) { vx *= 26 / l; vz *= 26 / l; } if (!g.gesprungen) { g.gesprungen = true; g.v.y = 6.2; FX.staub(g.pos, 6, 1.1); ton('swingH'); } }
        if (A.schatten && !g.weg2 && g.t > A.zeiten[0] - .62) { g.weg2 = true; FX.staub(g.pos, 16, 1.6, 0x8d8378, .8); ton('dodge'); const w = held.blick; q.set(spieler.x - Math.sin(w) * 2.4, 0, spieler.z - Math.cos(w) * 2.4); if (Math.abs(bodenBei(q.x, q.z, spieler.y) - spieler.y) < 1.5) { g.pos.set(q.x, bodenBei(q.x, q.z, spieler.y), q.z); g.v.set(0, 0, 0); g.blick = Math.atan2(spieler.x - g.pos.x, spieler.z - g.pos.z); } FX.staub(g.pos, 14, 1.4, 0x8d8378, .8); ton('warn'); }
        if (A.ramm && !g.getan && g.t > g.hieb - A.anlauf) { if (Math.random() < dt * 24) FX.staub(g.pos, 2, 1); if (d < 2 * g.gr) g.t = g.hieb; }
        if (A.lauf && !g.getan && g.t > g.hieb - (A.anlauf || .26) && d > 1.3) { vx = Math.sin(g.blick) * A.lauf; vz = Math.cos(g.blick) * A.lauf; }
        if (A.zug) { F.G.handR.getWorldPosition(p); const u = g.t < g.hieb ? (g.t - g.hieb + .22) / .22 : 1 - (g.t - g.hieb) / .4; if (u > 0) { q.copy(spieler).y += 1.1; q.sub(p); if (q.length() > A.zug) q.setLength(A.zug); q.multiplyScalar(Math.min(1, u)).add(p); zeichneKette(p, q, 1, .34); } else kette.visible = false; }
        if (!g.getan && g.t >= g.hieb) {
          g.nr++; if (g.nr < A.zeiten.length) { g.hieb = A.zeiten[g.nr]; if (A.anim) g.anim = A.anim[g.nr % A.anim.length]; if (A.kreis && !A.sprung) g.warnung = FX.warnung(g.pos.clone(), A.kreis, g.hieb - g.t); } else { g.getan = true; F.sensor.scale.set(1, 1, 1); } g.geschwungen = 0;
          if (g.schuetze) { const m = new THREE.Mesh(sg, sm); F.G.handR.getWorldPosition(m.position); p.copy(spieler).y += 1.2; m.userData.v = p.sub(m.position).normalize().multiplyScalar(22).clone(); m.lookAt(q.copy(m.position).add(m.userData.v)); m.userData.t = 0; m.userData.g = g; scene.add(m); schuesse.push(m); ton('throw'); FX.licht(m.position, 0xff3020, 12, .1); }
          else if (A.takt) { ton('drum'); FX.welle(g.pos, 9, .5); for (const o of L) if (o !== g && !o.tot && o.art === 'legion' && o.pos.distanceTo(g.pos) < 20) o.wut = 7; }
          else if (A.knall) { g.selbst = true; explodiere(g, A.kreis); stirb(g, null); }
          else if (A.zug) { ton('throw'); if (d < A.zug && diff(g.blick, a) < .3 && Math.abs(dy) < 3) { const e = held.nimm(A.s * (TYPEN[g.typ]?.mild || 1) * Math.sqrt(G.haerte || 1), g.pos, { g }); if (e === 'treffer') { held.v.copy(z).multiplyScalar(-Math.min(24, d * 2.4)); held.v.y = 4; g.warte = .1; } else if (e === 'parade') wanke(g, 1.4, 70); } }
          else {
            ton(g.zw ? 'swingH' : 'swing'); if (A.rat) plusTat(g, A, a, spieler); if (A.kreis) { FX.welle(g.pos, A.kreis * 1.2, .5); FX.staub(g.pos, 14, 1.6); FX.stoss(.5); ton('slam'); }
            if (A.kreis ? d < A.kreis && dy < .8 && dy > -2 : d < (A.r || 2.1) * g.gr && Math.abs(dy) < 1.6 && diff(g.blick, a) < .9) {
              const e = held.nimm(A.s * (TYPEN[g.typ]?.mild || 1) * Math.sqrt(G.haerte || 1) * (g.wut > 0 ? 1.25 : 1), g.pos, { g, art: g.rot ? 'rot' : '', schwer: g.rot });
              if (e === 'parade') { g.v.addScaledVector(z, -4); wanke(g, 1.5, 58); } else if (e === 'geist') wanke(g, 1, 24); else if (e === 'schild') { g.v.addScaledVector(z, -6); wanke(g, .8, 12); }
            }
          }
          if (g.z !== 'schlag' && !(g.warte < .2)) g.warte = R(.5, 1.2);
        }
        if (g.z === 'schlag' && g.t > g.dauer) { g.z = 'steh'; g.t = 0; g.warte = A.zug ? .15 : A.takt ? R(4, 6) : R(.35, 1.1) * (g.plus ? .7 : 1); if (A.zug) kette.visible = false; }
      } else {   // laufen, umkreisen, angreifen
        g.blick = dreh(g.blick, a, dt * 7); g.warte -= dt * eile; const soll = g.schuetze || g.typ === 'trommel' ? 11 : g.zw ? 2.6 : g.typ === 'spreng' ? 1 : token(g) ? 1.5 : 4.6, k = d > soll + .5 ? 1 : d < soll - 1.1 ? -.7 : 0, sp = g.sp * (eile > 1 ? 1.2 : 1); vx = z.x * k * sp; vz = z.z * k * sp; if (g.ruht) vx = vz = 0;
        if (!k && !g.ruht) { vx += z.z * g.seite * 1.3; vz -= z.x * g.seite * 1.3; if (Math.random() < dt * .3) g.seite *= -1; }
        for (const o of L) if (o !== g && !o.tot && o.art === 'legion') { const ex = g.pos.x - o.pos.x, ez = g.pos.z - o.pos.z, e = Math.hypot(ex, ez); if (e < 1.5 && e > .01) { vx += ex / e * (1.5 - e) * 4; vz += ez / e * (1.5 - e) * 4; } }
        if (g.warte <= 0 && (g.schuetze ? d < 18 : g.zw || g.typ === 'spreng' || (g.typ === 'trommel' && L.some(o => o !== g && !o.tot)) ? d < reichweite[g.typ] : token(g) && (d < (reichweite[g.typ] === 24 ? 2.6 : reichweite[g.typ]) || (g.typ === 'normal' && d > 3.4 && d < 6 && Math.random() < dt * .8)))) angriffLegion(g, d);
        if (g.z !== 'schlag') { const l = Math.hypot(g.v.x, g.v.z) / g.gr; if (l < .3 && g.schuetze) F.spiel('Pistol_Idle_Loop'); else F.lauf(l, dt, g.v.x * Math.sin(g.blick) + g.v.z * Math.cos(g.blick) < -.3); }
      }
      const k = 1 - Math.exp(-dt * (g.z === 'treffer' || g.z === 'tot' ? 4 : 10)); g.v.x += (vx - g.v.x) * k; g.v.z += (vz - g.v.z) * k; const x0 = g.pos.x, z0 = g.pos.z; g.pos.addScaledVector(g.v, dt); { const s = Math.hypot(g.v.x, g.v.z); if (s > 5 && welt.basalt.rammt(g.pos, g.v)) { q.copy(g.v).setY(0).normalize(); g.v.multiplyScalar(.35); if (!g.tot) { g.hp -= 45; g.haltung += 30; if (g.hp <= 0) stirb(g, q.clone()); } } } welt.stoss(g.pos, .4); welt.wand?.(g.pos, x0, z0); let b2 = bodenBei(g.pos.x, g.pos.z, g.pos.y);
      if (g.steg != null && b2 < g.steg - 1 && !g.stuerzt) { if (g.fest || g.z === 'steh' || g.z === 'schlag') { g.pos.x = x0; g.pos.z = z0; g.v.x = g.v.z = 0; b2 = bodenBei(x0, z0, g.pos.y); } else if (g.pos.y < g.steg - 1.5) { g.stuerzt = true; G.beiSturz?.(g); } }   // vom Steg gestoßen
      if (g.pos.y < b2) { if (g.stuerzt && !g.tot) { FX.staub(g.pos, 14, 1.6); FX.stoss(.4); ton('slam'); stirb(g, null); } if (g.luft) { g.luft = false; FX.staub(g.pos, 9, .7, undefined, .5, .5); FX.stoss(.12); g.lang = .85; g.t = 0; } g.pos.y = b2; g.v.y = 0; }
    }
    const w = p.copy(g.pos).distanceTo(spieler), gdt = dt; let gdreh = 0; g.pause = (g.pause || 0) + dt; F.weit(w > 17); if (w < 32 || g.pause > (w < 60 ? .03 : .06)) { dt = g.pause; g.pause = 0; F.root.updateMatrixWorld(true); F.update(dt); g.hs = ''; const A = g.z === 'schlag' && g.A?.moves ? g.A : null;
      if (A) { let i = g.getan ? A.zeiten.length - 1 : g.nr; if (i > 0 && !g.getan && g.t < A.zeiten[i - 1] + .22) i--; const T = A.zeiten[i], n = A.moves[i], M = MOVES[n], vorl = Math.min(.75, T - (A.zeiten[i - 1] || 0)), u = g.t < T ? M.hit * (1 - (T - g.t) / vorl) : M.hit + (g.t - T) / .7 * (1 - M.hit); if (A.dreht && u > 0) gdreh = Math.min(1, u) * 6.283; if (u > 0 && u < 1) { F.root.updateMatrixWorld(true); applyMove({ root: F.rig, B: F.B }, n, u, 1, null); g.hs = n + i; } }
      else if (g.schild > 0 && (g.z === 'steh' || g.z === 'schlag')) { F.root.updateMatrixWorld(true); applyMove({ root: F.rig, B: F.B }, 'deckung', .5, 1, null); g.hs = 'd'; }
      F.folge(); F.glatt(dt, g.id + g.hs, g.hs ? .2 : undefined); F.schwer(dt, g.blick, g.v.x, g.v.z, { neig: g.z === 'steh' || g.z === 'schlag' ? 1 : 0, extra: gdreh, w: 14 });
      // Hochgeschleudert: der Körper kippt rücklings, Arme und Beine hängen nach, danach schlägt er auf und rappelt sich hoch
      const kz = g.luft && !g.tot ? 1 : g.z === 'treffer' && g.kipp > .3 && g.t < g.lang * .55 ? 1 : 0; g.kipp = (g.kipp || 0) + (kz - (g.kipp || 0)) * (1 - Math.exp(-dt * (g.luft ? 9 : kz ? 14 : 7)));
      if (g.kipp > .01) { const k = g.kipp, sw = Math.sin(g.id * 2.1 + g.t0 * 7) * (g.luft ? 1 : .2), nahB = 1 - Math.min(1, Math.max(0, g.pos.y - bodenBei(g.pos.x, g.pos.z, g.pos.y)) / 1.2), bieg = (b, x, z = 0) => { const B = F.G[b]; if (B) B.quaternion.premultiply(rq.setFromAxisAngle(ra.set(1, 0, 0), x * k)).premultiply(rq.setFromAxisAngle(ra.set(0, 0, 1), z * k)); }; const hang = 1 - nahB * .8;
        bieg('hips', -1.42, .22 * sw * hang); F.G.hips.position.y -= .72 * k * nahB * (F.G.hips.position.y / 1); bieg('spine002', -.22 * hang); bieg('neck', -.35 * hang); bieg('thighL', (.55 + .3 * sw) * hang - .2, .12); bieg('thighR', (.2 - .3 * sw) * hang - .1, -.16); bieg('shinL', .7 * hang + .25); bieg('shinR', 1 * hang + .35); bieg('upper_armL', (.8 - .3 * sw) * hang, .55); bieg('upper_armR', (.6 + .35 * sw) * hang, -.65); }
      if (g.ruck > .01) {   // Oberkörper wird in Schlagrichtung weggerissen und federt zurück
        const c = Math.cos(-g.blick), si = Math.sin(-g.blick), lx = g.rz.x * c + g.rz.z * si, lz = -g.rz.x * si + g.rz.z * c, a = g.ruck * .62; ra.set(lz, 0, -lx); for (const [b, m] of [['spine001', .3], ['spine002', .35], ['spine003', .35], ['head', -.55]]) F.G[b]?.quaternion.premultiply(rq.setFromAxisAngle(ra, a * m)); g.ruck *= Math.exp(-dt * 7.5); } else g.ruck = 0; }
  }
  // ---------- Mechs ----------
  const ANGRIFF = {
    jack: [{ n: 'mwurf', plus: true, regen: 9, r: 3, s: 20, warn: 1, name: 'Galgenregen', rat: 'Seile fallen vom Himmel. Die Kreise zeigen den Einschlag' }, { n: 'mhammer', plus: true, r: 7, s: 32, warn: 1.35, vor: 11, ziel: true, ringe: 2, name: 'Doppelbeben', rat: 'Zwei Bodenwellen. Spring zweimal' }, { n: 'mfeger', nah: true, r: 11.5, w: 1.5, s: 28, warn: 1, vor: 3 }, { n: 'mhammer', r: 7, s: 34, warn: 1.25, vor: 11, ziel: true }, { n: 'mwurf', fern: true, r: 3.2, s: 20, warn: .95, haken: true }],
    verdict: [{ n: 'mwurf', plus: true, regen: 13, r: 3, s: 23, warn: .95, name: 'Urteilsregen', rat: 'Raus aus den Kreisen, dann sofort angreifen' }, { n: 'mhammer', plus: true, r: 9, s: 33, warn: 1.5, vor: 10, ziel: true, ringe: 3, name: 'Dreifaches Urteil', rat: 'Drei Bodenwellen. Oder du bleibst in der Luft' }, { n: 'mfeger', r: 9, s: 33, warn: 1.35, vor: 10, ziel: true, ring: true }, { n: 'mfeger', nah: true, r: 13, w: 1.9, s: 30, warn: 1.1, vor: 2 }, { n: 'mwurf', fern: true, r: 3.6, s: 24, warn: .9, haken: true, drei: true }],
  };
  // Kette aus Gliedern (Fangseil / Anker)
  const kg = new THREE.TorusGeometry(.42, .12, 6, 12).scale(1, .62, 1), km = alsFigur(new THREE.MeshStandardMaterial({ color: 0x5a4632, metalness: .85, roughness: .45 })), kette = new THREE.InstancedMesh(kg, km, 110); kette.frustumCulled = false; kette.castShadow = true; kette.visible = false; scene.add(kette); const O = new THREE.Object3D();
  function zeichneKette(a, b, anteil, dick = 1) { const n = 110, l = a.distanceTo(b); kette.visible = true; for (let i = 0; i < n; i++) { const u = i / (l / (.62 * dick)); if (u > 1) { O.scale.setScalar(0); O.updateMatrix(); kette.setMatrixAt(i, O.matrix); continue; } O.position.lerpVectors(a, b, u); O.position.y -= Math.sin(u * Math.PI) * l * .06 * (1 - anteil); O.scale.setScalar(dick); O.lookAt(b); O.rotateZ(i % 2 ? Math.PI / 2 : 0); O.rotateY(Math.PI / 2); O.updateMatrix(); kette.setMatrixAt(i, O.matrix); } kette.instanceMatrix.needsUpdate = true; }
  G.mech = (art, x, zz, hp, panzer) => {
    { const k = (G.haerte || 1) * (G.plus ? 1.5 : 1); hp *= k; panzer *= k; }
    const F = baueFigur(art); scene.add(F.root);
    const g = { art: 'mech', typ: art, name: art === 'jack' ? 'GALLOWS JACK' : 'IRON VERDICT', F, pos: F.root.position, v: V(), blick: 0, r: art === 'jack' ? 4.2 : 6, hp, hpMax: hp, panzer, panzerMax: panzer, z: 'warte', t: 0, warte: 1.5, tot: false, hoehe: F.hoehe, schrittT: 0, nr: 0, brueche: 0 }; g.pos.set(x, hoehe(x, zz), zz);
    const au = punktlicht(0xff2a18, 16, 11, 1.8); au.position.set(0, art === 'jack' ? .02 * F.hoehe : .08 * F.hoehe, (art === 'jack' ? .12 : .29) * F.hoehe); F.G[art === 'jack' ? 'head' : 'spine003'].add(au); g.auge = au; G.boss = g; L.push(g); return g;
  };
  function mech(g, dt, spieler) {
    const F = g.F, H = F.hoehe; if (held.riese?.g !== g) g.t += dt; else g.t = Math.min(g.t, 4.5); z.copy(spieler).sub(g.pos); z.y = 0; const d = z.length(), a = Math.atan2(z.x, z.z); let tempo = 0, wend = g.typ === 'jack' ? 1 : .5, haltung = null;
    if (g.z === 'warte' && !g.still) {
      g.blick = dreh(g.blick, a, dt * wend); g.warte -= dt; const soll = g.r + 5; if (d > soll) tempo = g.typ === 'jack' ? 4.2 : 2.7;
      if (g.warte <= 0) { const hoch = spieler.y > g.pos.y + 9 && held.boden, w = ANGRIFF[g.typ].filter(x => (!x.plus || (G.plus && !g.warNeu)) && (hoch && G.plus ? x.regen : x.regen || (x.fern ? d > 13 : d < 19))), x = w[Math.random() * w.length | 0]; g.warNeu = !hoch && !!x?.plus; if (x?.rat) G.beiNeu?.(x.name, x); if (x && diff(g.blick, a) < .8) { g.z = 'schlag'; g.t = 0; g.x = x; g.nr++; g.getan = false; g.dauer = x.warn / MOVES[x.n].hit; const u = Math.min(Math.max(d, g.r + 2), x.haken ? 30 : g.r + 12); g.ort = x.nah ? g.pos.clone().addScaledVector(q.set(Math.sin(g.blick), 0, Math.cos(g.blick)), x.vor) : g.pos.clone().addScaledVector(z.normalize(), u); g.ort.y = hoehe(g.ort.x, g.ort.z); g.orte = x.regen ? [] : [g.ort]; if (x.regen) streue(x.regen, spieler, 2.3, x.s, x.warn); if (x.drei) for (const s of [-.38, .38]) { const o = V().copy(g.ort).sub(g.pos).applyAxisAngle(q.set(0, 1, 0), s).add(g.pos); o.y = hoehe(o.x, o.z); g.orte.push(o); } for (const o of g.orte) FX.warnung(o, x.r, x.warn); g.rot = x.n === 'mhammer' || !!x.regen; ton('danger'); G.beiWarnung?.(x); } else if (g.warte < -2) g.warte = .5; }
    } else if (g.z === 'schlag') {
      const x = g.x; g.blick = dreh(g.blick, Math.atan2(g.ort.x - g.pos.x, g.ort.z - g.pos.z), dt * wend * 1.4); haltung = [x.n, g.t / g.dauer]; F.G.handR.getWorldPosition(p);
      if (x.haken) { const u = (g.t - x.warn * .72) / (x.warn * .28); if (u > 0) { q.lerpVectors(p, g.ort, Math.min(1, u)); if (g.t > g.dauer * .75) { const r = 1 - (g.t - g.dauer * .75) / (g.dauer * .25); q.lerpVectors(p, g.ort, Math.max(0, r)); } zeichneKette(p, q, Math.min(1, u)); } }
      if (!g.getan && g.t >= x.warn) { g.getan = true; ton('slam'); FX.stoss(Math.max(.3, 1.3 - d * .025)); for (const o of g.orte) { welt.basalt.schlag(o, x.r, null, 9, true); FX.welle(o, x.r * 1.3, .6); FX.staub(o, x.haken ? 7 : 16, x.r * .32); FX.truemmer(o, 10, 1.6, 0x5a4a3c, 8); FX.funken(o, 26, null, 11); const e = q.copy(spieler).sub(o); const hy = e.y; e.y = 0; if (e.length() < x.r && hy < 2.2) { const res = held.nimm(x.s * 1.3 * Math.sqrt(G.haerte || 1), g.pos, { schwer: true, g, art: g.rot ? 'rot' : '' }); if (res === 'parade') { FX.stoss(.9); if (g.panzer > 0) { g.panzer -= g.panzerMax * .16; if (g.panzer <= 0) panzerWeg(g); } else g.hp = Math.max(1, g.hp - g.hpMax * .03); } if (x.haken && res === 'treffer') held.v.addScaledVector(z.normalize(), -16); } }
        for (let i = 0; i < (x.ringe || 0); i++) G.ring(g.ort, 18, i * .62); if (x.ring) g.ringe = [{ t: 0, o: g.ort.clone() }]; }
      if (g.z === 'schlag' && g.t > g.dauer) { g.z = 'warte'; g.t = 0; g.warte = g.typ === 'jack' ? R(.35, .95) : R(1.1, 2); kette.visible = false; }
    } else if (g.z === 'taumel') { haltung = null; if (g.t > g.lang) { g.z = 'warte'; g.t = 0; g.warte = .8; if (!g.panzer) { g.panzer = g.panzerMax * .7; g.panzerMax = g.panzer; } } }
    // Bodenwelle, über die man springen muss
    if (g.ringe) for (const o of g.ringe) { const r0 = o.t * 13; o.t += dt; if (!o.m) { o.m = 1; FX.welle(o.o, 26, 2, 0xb09a80); } q.copy(spieler).sub(o.o); const h = spieler.y - hoehe(spieler.x, spieler.z); q.y = 0; const e = q.length(); if (e > r0 && e < o.t * 13 && h < .5) held.nimm(16, o.o); if (o.t > 2) g.ringe = null; }
    // Verdict dampft aus den vier Schloten, bei jedem Angriff kräftiger
    if (g.typ === 'verdict' && g.z !== 'tot' && (g.rauch = (g.rauch || 0) - dt * (g.z === 'schlag' ? 3 : 1)) < 0) { g.rauch = .34; g.schlot = ((g.schlot || 0) + 1) % 4; const s = g.schlot & 1 ? 1 : -1, h = g.schlot & 2; p.set(s * (h ? 4.9 : 4.1), h ? 6.9 : 7.9, h ? -2.4 : -1.2); F.G.spine003.localToWorld(p); FX.staub(p, 1, 2.8, 0x1d1a19, .7); }
    if (tempo) { q.set(Math.sin(g.blick), 0, Math.cos(g.blick)); g.pos.addScaledVector(q, tempo * dt); g.schrittT += dt; const takt = g.typ === 'jack' ? .92 : 1.25; if (g.schrittT > takt) { g.schrittT = 0; ton('slam'); F.G[(g.fuss = !g.fuss) ? 'footL' : 'footR'].getWorldPosition(p); p.y = hoehe(p.x, p.z); FX.staub(p, 7, 2.2); FX.stoss(Math.max(0, .55 - d * .012)); } }
    g.pos.y = hoehe(g.pos.x, g.pos.z); g.auge.intensity = 14 + Math.sin(g.t * 9) * 3 + (g.z === 'schlag' && !g.getan ? 45 : 0);
    if (g.z === 'tot') F.spiel('Death01', { einmal: true, fade: .5, tempo: .32 }); else if (g.z === 'taumel') F.spiel('Crouch_Idle_Loop', { fade: .35, tempo: .5 }); else if (tempo) F.spiel('Walk_Loop', { fade: .5, tempo: g.typ === 'jack' ? .58 : .42 }); else F.spiel('Idle_Loop', { fade: .5, tempo: .5 });
    F.update(dt); if (haltung) { F.root.updateMatrixWorld(true); applyMove({ root: F.rig, B: F.B }, haltung[0], haltung[1], 1, null); } F.folge(); F.glatt(dt, haltung ? haltung[0] + g.nr : '', haltung ? .7 : 1); F.schwer(dt, g.blick, 0, 0, { neig: 0, w: 6 });
  }
  /** Treffer des Helden auf alle Gegner in Reichweite */
  /** Ein Schwerttreffer, Schicht für Schicht: Blitz, Ruck im Körper, Schnittlinie, Glut, Staubdruck, Bildwucht */
  function wucht(g, o, z, krit, n) {
    const k = (o.schwer ? 1 : .42) + (krit ? .25 : 0) + (g.hp <= 0 ? .3 : 0); g.blitzT = Math.max(g.blitzT || 0, .05 + .06 * k); g.blitzK = (g.art === 'mech' ? .14 : o.schwer || krit || g.hp <= 0 ? .2 : .14) * (FX.ruhig ? .25 : 1); g.F.blitz.value = g.blitzK; g.ruck = Math.min(1.3, k) * (g.art === 'mech' ? .25 : g.zw ? .5 : 1); (g.rz ||= V()).copy(z);
    if (!o.schnitt || n > 3) return; sq.copy(p); if (g.art !== 'mech') sq.addScaledVector(z, g.r * .6); FX.schnitt(sq, o.schnitt, k * (g.art === 'mech' ? 1.4 : 1), o.farbe); FX.stern(sq, (g.art === 'mech' ? 2.1 : 1) * (k > .6 ? 1.5 + k * .9 : .85), z, o.farbe); if (k > .6) FX.splitter(sq, z, 7 + 7 * k | 0, g.art === 'mech' ? 2.2 : 1); if (n > 1) return;
    if (g.hp <= 0 ? o.schwer || krit || !L.some(a => a !== g && !a.tot) : o.schwer && krit) FX.roentgen(sq, g.F, g.hp > 0 || L.some(a => a !== g && !a.tot)); FX.wucht(sq, .06 + .24 * k, z); FX.stoss(.24 + .5 * k); if (k > .6) { FX.asche(sq, 10 + 14 * k); q.copy(g.pos).addScaledVector(z, .5); FX.staub(q, 7, 1.5, 0x9a8168, .5); } navigator.vibrate?.(o.schwer ? 28 : 11);
  }
  /** Läuft in Echtzeit, auch im Trefferstopp: Blitz klingt ab, getroffene Körper zittern */
  G.echt = (dt, steht) => { for (const g of L) { if (g.blitzT > 0) { g.blitzT -= dt; g.F.blitz.value = g.blitzK * Math.min(1, Math.max(0, g.blitzT / .03)); } else if (g.F.blitz.value) g.F.blitz.value = 0; if (FX.durch === g.F) g.F.blitz.value = 2; const h = g.F.G.hips.parent; if (g.ruck > .01) { const a = steht ? g.ruck * .055 : 0; if (g.art === 'mech' && !steht) g.ruck *= Math.exp(-dt * 7.5); h.position.set(Math.sin(performance.now() * .11) * a, 0, Math.cos(performance.now() * .13) * a); } else if (h.position.x) h.position.set(0, 0, 0); } };
  /** Reicht der Treffer wirklich bis zum Körper? d Abstand zur Körperoberfläche, u und h Unter- und Oberkante des Körpers über dem Ursprung.
      Klinge: ihr gemessener Weg, nach oben hin kürzer. Druckwelle: nur am Boden. Alles andere (Explosion, Kunst): niedrige Glocke. */
  const reicht = (o, g, d, y) => {
    const u = y + (g.luft ? .35 : 0), h = y + (g.art === 'mech' ? g.hoehe : g.luft ? 1.45 : 1.9 * g.gr); if (o.nur) return true;
    if (!o.klinge) return d <= o.r && u < (o.hoch ?? 2.3) && h > -(o.hoch ?? 1.2);
    const [w, tief, hoch] = o.klinge, rand = g.art === 'mech' ? .9 : .4; if (o.bebt && d <= o.r && !g.luft && Math.abs(y) < 1.2) return true;
    if (h < tief - .2 || u > hoch + .2) return false; const s = Math.max(0, u - 1.4) / Math.max(.4, hoch + .2 - 1.4); return d <= (w + rand) * Math.sqrt(Math.max(0, 1 - s * s));
  };
  G.treffer = o => {
    let n = 0; for (const g of L) { if (g.tot || g.unverwundbar || g.z === 'an' || g.z === 'opfer' || g.z === 'puppe' || (o.nur && o.nur !== g) || (o.einmal && g.einmal === o.einmal)) continue; z.copy(g.pos).sub(o.pos); const dy = z.y; z.y = 0; const e = z.length(), d = o.nur ? 0 : e - g.r; if (!reicht(o, g, d, dy) || (!o.nur && getrennt(o.pos, g.pos))) continue; if (!o.rundum && e > g.r + .5 && diff(o.richtung ?? held.blick, Math.atan2(z.x, z.z)) > (o.winkel || 1)) continue; if (e > .01) z.multiplyScalar(1 / e); n++; if (o.einmal) g.einmal = o.einmal; if (o.fern) z.copy(g.pos).sub(held.pos).setY(0).normalize();
      const krit = o.krit || Math.random() < .1 + (held.wert?.('krit') || 0); let s = o.schaden * (krit ? 1.6 : 1) * (held.hat('jaeger') && (g.luft || g.z === 'gebrochen' || diff(g.blick, Math.atan2(g.pos.x - held.pos.x, g.pos.z - held.pos.z)) < 1.1) ? 1.5 : 1) * R(.92, 1.08); p.copy(g.pos).addScaledVector(z, -g.r * .85); p.y = Math.max(o.pos.y + 1.15, g.pos.y + .9);
      if (g.art === 'legion' && g.eig.includes('gepanzert')) s *= .65;
      if (g.schild > 0 && !g.luft && (g.z === 'steh' || g.z === 'schlag') && diff(g.blick, Math.atan2(held.pos.x - g.pos.x, held.pos.z - g.pos.z)) < 1.05) {   // Schild vorn: schwere Hiebe, Bruch und Panzerschaden zerschlagen ihn
        g.schild -= s * (o.schwer ? 1.7 : .7) * (o.panzer || 1) + (o.bruch > 60 ? 60 : 0); FX.funken(p, 22, q.copy(z).negate(), 8); ton('clash'); g.v.addScaledVector(z, o.schwer ? 2.5 : 1); if (g.schild <= 0) schildWeg(g); G.beiZahl?.(p, Math.round(s * .1), false, true); g.hp -= s * .1; if (g.hp <= 0) stirb(g, z); continue; }
      if (g.art === 'mech') { if (g.panzer > 0) { const vor = g.panzer; g.panzer = Math.max(0, g.panzer - s * (o.panzer || 1)); s *= .28; FX.funken(p, o.schwer ? 34 : 18, q.copy(z).negate(), 9); ton('clash'); const stufe = Math.floor(g.panzer / g.panzerMax * 4), alt = Math.floor(vor / g.panzerMax * 4 - .001); if (stufe < alt && g.panzer > 0) { FX.truemmer(p, 10, 2.4, 0x3c342c, 9); ton('break'); }
          if (g.panzer <= 0) panzerWeg(g); }
        else { s *= g.z === 'taumel' ? 1.5 : 1; FX.funken(p, 26, q.copy(z).negate(), 9, 0xff7a40); ton('hitH'); } }
      else { FX.funken(p, o.schwer ? 30 : 15, z, 7); FX.truemmer(p, o.schwer ? 5 : 2, .32, 0xa49a8c, 4.5); ton(o.schwer ? 'hitH' : 'hit'); g.haltung += (o.bruch || (o.schwer ? 34 : 13)) / g.zaeh * (held.hat('eisern') ? 1.4 : 1) * (1 + (held.wert?.('bruch') || 0));
        if (g.z === 'gebrochen') { /* kniet, wartet auf die Vollstreckung */ } else if (g.haltung >= 100 && !g.luft && !o.heb) brich(g);
        else if (o.leicht) { g.v.addScaledVector(z, .8); } else if (g.zw) { g.v.addScaledVector(z, o.schwer ? .8 : .2); } else if (!((g.schwer || g.rot || g.unik) && !o.schwer && !o.heb && g.z === 'schlag' && !g.getan)) { g.z = 'treffer'; g.t = 0; g.lang = o.taumel || (o.schwer ? .9 : .5); g.F.sensor.scale.set(1, 1, 1); g.F.spiel(Math.random() < .5 ? 'Hit_Chest' : 'Hit_Head', { einmal: true, fade: .04, neu: true }); g.v.addScaledVector(z, (o.zieh ? -o.zieh : o.stoss || 3) / g.gr);
          if (o.zieh && !g.fest) g.v.set(-z.x, 0, -z.z).multiplyScalar(Math.min(o.zieh, Math.hypot(g.pos.x - held.pos.x, g.pos.z - held.pos.z) * 3)); else if (o.heb && !g.schwer && !g.fest) { g.v.set(0, g.luft ? Math.min(o.heb, 4.5) : o.heb, 0); g.luft = true; } else if (o.luft && g.luft) { g.v.set(0, 4, 0); } else if (o.schwer) g.v.y = 4.5; } }
      g.hp -= s; if (!o.fern && !o.leicht) wucht(g, o, z, krit, n); G.beiZahl?.(p, Math.round(s), krit, g.art === 'mech' && g.panzer > 0);
      if (g.hp <= 0) stirb(g, z); }
    return n;
  };
  G.update = (dt, spieler) => {
    plusLauf(dt, spieler);
    // höchstens zwei Automaten greifen gleichzeitig im Nahkampf an
    const nah = L.filter(g => g.art === 'legion' && !g.tot && !g.schuetze && g.typ !== 'trommel' && g.typ !== 'spreng').sort((a, b) => a.pos.distanceToSquared(spieler) - b.pos.distanceToSquared(spieler))  .slice(0, G.druck || 3), token = g => nah.includes(g);
    for (const g of L) g.art === 'mech' ? mech(g, dt, spieler) : legion(g, dt, spieler, token);
    for (let i = L.length - 1; i >= 0; i--) if (L[i].weg) L.splice(i, 1);
    for (let i = schuesse.length - 1; i >= 0; i--) { const m = schuesse[i]; m.userData.t += dt; m.position.addScaledVector(m.userData.v, dt); p.copy(spieler).y += 1.1; const hit = !m.userData.zurueck && m.position.distanceTo(p) < .75; if (hit) { const e = held.nimm((m.userData.s || 14) * Math.sqrt(G.haerte || 1), q.copy(m.position).sub(m.userData.v)), g = m.userData.g; if (e === 'parade' && g && !g.tot) { m.userData.v.copy(g.pos).setY(g.pos.y + 1.2).sub(m.position).normalize().multiplyScalar(34); m.userData.t = 0; m.userData.zurueck = g; m.lookAt(q.copy(m.position).add(m.userData.v)); continue; } } const zg = m.userData.zurueck; if (zg && !zg.tot && m.position.distanceTo(q.copy(zg.pos).setY(zg.pos.y + 1.2)) < 1) { FX.funken(m.position, 30, null, 8); zg.hp -= 80; if (zg.hp <= 0) stirb(zg); else wanke(zg, 1.2, 60); m.userData.t = 9; } if (hit || m.userData.t > 2.4 || m.position.y < hoehe(m.position.x, m.position.z)) { FX.funken(m.position, 10, null, 5, 0xff5030); scene.remove(m); schuesse.splice(i, 1); } }
  };
  G.leeren = () => { for (const g of L) { if (g.art === 'legion') { g.F.root.visible = false; vorrat.push(g.F); } else scene.remove(g.F.root); } L.length = 0; for (const m of schuesse) scene.remove(m); schuesse.length = ringe.length = hagel.length = 0; G.boss = G.zwboss = null; kette.visible = false; };
  G.lebend = () => L.filter(g => !g.tot).length;
  return G;
}
