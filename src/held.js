// Solaris nach Serienbibel V27. Normalform: reiner Stahl. Energie nur in den Ahnenstufen.
import * as THREE from 'three';
import { baueFigur } from './figur.js';
import { MOVES, applyMove, moveWeight, upright } from './schwung.js';
import { hoehe } from './welt.js';
const V = () => new THREE.Vector3(), klemm = (x, a, b) => Math.min(b, Math.max(a, x)), dreh = (a, b, k) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * k; };
export const STUFEN = [
  { name: '', farbe: null, schaden: 1, tempo: 1, klinge: 1 },
  { name: 'Ahnenerwachen', zahl: 'I', farbe: 0xc9964a, schaden: 1.35, tempo: 1.06, klinge: 1.12, dauer: 16, danach: 'muede' },          // altgold, ermüdet
  { name: 'Ahnentiefe', zahl: 'II', farbe: 0x9db8d8, schaden: 1.7, tempo: 1.1, klinge: 1.25, dauer: 14, danach: 'schwer' },            // silberblau, belastet Kraft
  { name: 'Ahnenvollendung', zahl: 'III', farbe: 0xcfc4f4, schaden: 2.4, tempo: 1.16, klinge: 1.45, dauer: 12, danach: 'schwach' },    // weißer Kern, zehrt Leben
];
export const SPECIALS = {
  aurora: { name: 'Aurora Slash', text: 'Weite Klingenbahn nach vorn' }, bastion: { name: 'Bastion Wings', text: 'Flügel zu, Druckwelle ringsum' },
  roar: { name: 'Lion’s Roar', text: 'Brüllen wirft Gegner aus dem Stand' }, gravity: { name: 'Gravity Mark', text: 'Zieht Gegner zusammen' }, orbital: { name: 'Orbital Judgment', text: 'Sturz aus der Höhe' },
};
const COMBO = [['vorstoss', 26, 2.9, .55], ['sweep', 32, 3.2, 1.25], ['ueberkopf', 52, 3.3, .8]];
export function baueHeld({ scene, FX, ton, welt, schwert, fluegel }) {
  const F = baueFigur('solaris', { stoff: { roughness: .66, metalness: .2 } }); scene.add(F.root);
  F.halte('handR', schwert.gruppe); const fl = fluegel(F); const spur = FX.spur(18);
  const H = { F, pos: F.root.position, v: V(), blick: Math.PI, hp: 100, hpMax: 100, en: 0, stufe: 1, xp: 0, material: 0, klinge: 0, ahnen: 0, ahnenFrei: 0, ahnenZeit: 0, rest: 0, folge: '', hitze: 0, ueberhitzt: 0, schild: 0, boden: true, spruenge: 0, dash: 0, dashPause: 0, sicher: 0, move: null, lade: 0, combo: 0, comboZeit: 0, wunsch: null, tot: false, starr: 0, slots: ['roar', 'aurora'], gleitet: false, treffer: null, zaehler: 0, zaehlerZeit: 0 };
  H.schadenMal = () => STUFEN[H.ahnen].schaden * (1 + (H.stufe - 1) * .08) * (1 + H.klinge * .14) * (H.folge === 'schwer' || H.folge === 'schwach' ? .75 : 1);
  const vor = V(), tip = V(), base = V(), z = V(); let id = 0;
  const richtung = (a, o) => o.set(Math.sin(a), 0, Math.cos(a));
  const starte = (n, o = {}) => { H.move = { n, t: 0, d: MOVES[n].dur * (o.lang || 1), hit: MOVES[n].hit, getroffen: false, id: ++id, ...o }; ton(o.schwer ? 'swingH' : 'swing'); };
  // Ziel in Blickrichtung suchen: der Hieb zieht leicht zum Gegner
  const naechster = (r, winkel) => { let b = null, bd = 1e9; for (const g of H.gegner?.() || []) { if (g.tot) continue; z.copy(g.pos).sub(H.pos); z.y = 0; const d = z.length() - (g.r || .5); if (d > r) continue; const w = Math.abs(dreh(0, Math.atan2(z.x, z.z) - H.blick, 1)); if (w > winkel) continue; const s = d + w * 1.5; if (s < bd) { bd = s; b = g; } } return b; };
  H.naechster = naechster;
  H.nimm = (n, von, o = {}) => {
    if (H.tot || H.sicher > 0 || H.dash > 0) { if (H.dash > 0 && !o.still) { FX.stopp(.05); H.en = Math.min(100, H.en + 6); } return 'aus'; }
    if (von) { z.copy(von).sub(H.pos); z.y = 0; z.normalize(); }
    // Flügelschild schützt nur nach vorn
    if (H.schild > 0 && von && z.dot(richtung(H.blick, vor)) > .15) { H.hitze = Math.min(1, H.hitze + n / 160); H.en = Math.min(100, H.en + 5); tip.copy(H.pos).addScaledVector(vor, 1).y += 1.4; FX.funken(tip, 26, vor, 8); FX.licht(tip, 0xffb060, 26, .14); FX.stoss(.35); H.v.addScaledVector(vor, -5 - n * .06); ton('clash'); return 'schild'; }
    H.hp -= n; H.sicher = 1; H.move = null; H.lade = 0; H.zaehler = 0; FX.stoss(.6); FX.stopp(.07); ton('hurt'); H.starr = o.schwer ? .7 : .28; if (von) H.v.addScaledVector(z, o.schwer ? -13 : -5); if (o.schwer) H.v.y = 5; F.spiel('Hit_Chest', { einmal: true, fade: .05, neu: true }); H.beiSchaden?.(n);
    if (H.hp <= 0) { H.hp = 0; H.tot = true; H.setzeAhnen(0); F.spiel('Death01', { einmal: true, fade: .1 }); ton('lose'); H.beiTod?.(); } return 'treffer';
  };
  // Aussehen je Stufe (Tafel Ahnenstufen): Mähne silberweiß, Rüstung hell / dunkel / fast schwarz, leuchtende Augen
  const look = { silber: { value: 0 }, ton: { value: new THREE.Color(1, 1, 1) }, h: { value: F.hoehe } }, sollTon = new THREE.Color(1, 1, 1); let sollSilber = 0;
  F.stoff.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uSilber: look.silber, uTon: look.ton, uH: look.h });
    sh.vertexShader = 'varying vec3 vRuhe;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRuhe = position;');
    sh.fragmentShader = 'uniform float uSilber, uH; uniform vec3 uTon; varying vec3 vRuhe;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float kopf = smoothstep(.8, .83, vRuhe.y / uH) * (1. - smoothstep(.09, .12, abs(vRuhe.x / uH - .035))), l = dot(diffuseColor.rgb, vec3(.3, .59, .11));
        float rand = max(smoothstep(.03, .055, abs(vRuhe.x / uH - .037)), max(smoothstep(.95, .975, vRuhe.y / uH), 1. - smoothstep(.02, .05, vRuhe.z / uH)));
        diffuseColor.rgb = mix(diffuseColor.rgb * mix(uTon, vec3(1.), kopf), vec3(.93, .96, 1.) * (l * 1.5 + .1), kopf * uSilber * mix(.25, 1., rand)); }`);
  };
  const augenM = new THREE.MeshBasicMaterial({ color: 0xffffff }), augen = [-1, 1].map(e => { const a = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), augenM); a.scale.set(1.5, .6, .6); a.position.set(e * .036, .165, .148); a.visible = false; F.G.head.add(a); return a; });
  H.setzeLook = s => { sollSilber = s ? 1 : 0; sollTon.setRGB(...[[1, 1, 1], [1.5, 1.38, 1.15], [.72, .8, .95], [.34, .33, .4]][s]); F.stoff.envMapIntensity = [1.25, 1.7, 1.05, .45][s]; F.stoff.roughness = [.66, .55, .6, .72][s]; augen.forEach(a => { a.visible = s > 0; }); if (s) augenM.color.set(STUFEN[s].farbe).multiplyScalar(3); };
  H.lookLauf = dt => { const k = 1 - Math.exp(-dt * 5); look.silber.value += (sollSilber - look.silber.value) * k; look.ton.value.lerp(sollTon, k); };
  H.setzeAhnen = s => {
    const alt = H.ahnen; if (alt === s) return; H.ahnen = s; const S = STUFEN[s]; spur.farbe(S.farbe); schwert.stufe(s); fl.stufe(s); H.setzeLook?.(s);
    if (s > alt) { H.ahnenZeit = S.dauer; tip.copy(H.pos).y += 1.2; FX.licht(tip, S.farbe, 90, .7); FX.welle(H.pos, 6 + s * 2, .7, S.farbe, true); FX.staub(H.pos, 10, 1.6); FX.glut(H.pos, 1.6, 50, S.farbe); FX.stoss(.7); FX.stopp(.12); ton('ult'); H.beiAhnen?.(s); }
    else if (s === 0) { H.folge = H.tot ? '' : STUFEN[alt].danach; H.rest = { muede: 5, schwer: 7, schwach: 10 }[H.folge] || 0; H.beiAhnen?.(0, H.folge); }
  };
  H.gibEnergie = n => { if (H.ahnen < 3) H.en = Math.min(100, H.en + n); };
  H.heile = n => { H.hp = Math.min(H.hpMax, H.hp + n); };
  H.gibXp = n => { H.xp += n; let auf = false; while (H.xp >= H.xpNaechste()) { H.xp -= H.xpNaechste(); H.stufe++; H.hpMax += 12; H.hp = H.hpMax; auf = true; } if (auf) { FX.welle(H.pos, 3.5, .6, 0xb09a80); ton('level'); H.beiStufe?.(H.stufe); } };
  H.xpNaechste = () => 80 + (H.stufe - 1) * 70;
  function special(n) {
    if (H.en < 50 || H.move?.special || H.starr > 0) { if (H.en < 50) H.beiLeer?.(); return; } H.en -= 50; H.sicher = Math.max(H.sicher, .5);
    const farbe = STUFEN[H.ahnen].farbe, m = H.schadenMal();   // in Normalform nur Druck, Staub, Funken
    const kreis = (r, n, o) => H.treffer?.({ pos: H.pos, r, schaden: n * m, rundum: true, ...o });
    if (n === 'roar') { starte('halten', { special: true, lang: .7 }); H.move.nach = .35; H.move.tu = () => { FX.welle(H.pos, 11, .6, farbe ?? 0xb09a80, farbe != null); FX.staub(H.pos, 16, 2.4); FX.stoss(.9); ton('roar'); kreis(10, 30, { taumel: 2.4, stoss: 9 }); }; }
    if (n === 'aurora') { starte('sweep', { special: true, schwer: true, lang: 1.25 }); H.move.nach = .42; H.move.tu = () => { richtung(H.blick, vor); for (let i = 1; i < 7; i++) { z.copy(H.pos).addScaledVector(vor, i * 1.7); z.y = hoehe(z.x, z.z) + .2; FX.staub(z, 3, .7 + i * .12); if (farbe != null) FX.glut(z, 1 + i * .2, 8, farbe); FX.funken(z, 6, vor, 8, farbe ?? 0xffb060); } FX.stoss(.6); ton('swingH'); H.treffer?.({ pos: H.pos, r: 11.5, winkel: .5, schaden: 70 * m, stoss: 7, schwer: true }); }; }
    if (n === 'bastion') { H.schildZwang = .55; starte('schild', { special: true, lang: .8 }); H.move.nach = .5; H.move.tu = () => { FX.welle(H.pos, 7.5, .5, farbe ?? 0xb09a80, farbe != null); FX.staub(H.pos, 14, 1.8); tip.copy(H.pos).y += 1; FX.funken(tip, 60, null, 11, farbe ?? 0xffb060); FX.stoss(.8); ton('slam'); kreis(6.5, 45, { stoss: 13, schwer: true }); H.sicher = 1.2; }; }
    if (n === 'gravity') { starte('halten', { special: true, lang: .9 }); H.move.nach = .3; H.move.tu = () => { ton('zap'); richtung(H.blick, vor); z.copy(H.pos).addScaledVector(vor, 5); FX.welle(z, 7, .5, farbe ?? 0x6a5f55, farbe != null); H.treffer?.({ pos: z.clone(), r: 9, schaden: 20 * m, rundum: true, zieh: 11, taumel: 1.6 }); }; }
    if (n === 'orbital') { H.v.y = 15; H.boden = false; H.sturz = 1; ton('riser'); starte('halten', { special: true, lang: 1.2 }); }
  }
  function schlagTreffer(m) {
    const S = STUFEN[H.ahnen], r = m.r * (1 + (S.klinge - 1) * .8), n = H.treffer?.({ pos: H.pos, r, winkel: m.w, schaden: m.schaden * H.schadenMal(), stoss: m.stoss || 3, schwer: m.schwer, richtung: H.blick }) || 0;
    schwert.spitze.getWorldPosition(tip);
    if (m.schwer || m.n === 'ueberkopf') { richtung(H.blick, vor); z.copy(H.pos).addScaledVector(vor, 1.9); z.y = hoehe(z.x, z.z); if (H.boden) { FX.welle(z, m.schwer ? 5 : 2.6, .45); FX.staub(z, m.schwer ? 12 : 6, m.schwer ? 1.6 : .9); FX.funken(z, m.schwer ? 40 : 14, vor, m.schwer ? 11 : 7, S.farbe ?? 0xffb060); FX.stoss(m.schwer ? .7 : .3); ton('slam'); } }
    if (n) { FX.stopp(m.schwer ? .11 : .055); H.gibEnergie((m.schwer ? 14 : 7) * Math.min(2, n)); H.zaehler += n; H.zaehlerZeit = 2.6; }
  }
  H.update = (dt, I, kamW, spielbar) => {
    const S = STUFEN[H.ahnen]; H.sicher -= dt; H.dashPause -= dt; H.comboZeit -= dt; H.starr -= dt; H.zaehlerZeit -= dt; if (H.zaehlerZeit <= 0) H.zaehler = 0;
    H.lookLauf(dt); if (H.rest > 0) { H.rest -= dt; if (H.rest <= 0) { H.folge = ''; H.beiAhnen?.(0, ''); } }
    if (H.ahnen) { H.ahnenZeit -= dt; if (H.ahnen === 3) H.hp = Math.max(1, H.hp - H.hpMax * .032 * dt); if (Math.random() < dt * 26) FX.glut(H.pos, 1, 2, S.farbe); if (H.ahnenZeit <= 0) H.setzeAhnen(0); }
    const frei = spielbar && !H.tot && H.starr <= 0, neu = frei ? I.neu : {}, an = frei ? I.an : {};
    // Hitze des rechten Flügels: Schild und Flug heizen, danach Kühlpause
    if (H.ueberhitzt > 0) { H.ueberhitzt -= dt; H.hitze = Math.max(0, H.ueberhitzt / 3); if (Math.random() < dt * 9) { fl.gelenk.getWorldPosition(z); FX.staub(z, 1, .35, 0x8d8a86, .5); } } else if (H.schild <= 0 && !H.gleitet) H.hitze = Math.max(0, H.hitze - dt * .24);
    const ueber = () => { if (H.hitze >= 1 && H.ueberhitzt <= 0) { H.ueberhitzt = 3; H.schild = 0; H.gleitet = false; ton('break'); H.beiHitze?.(); } };
    if (H.schildZwang > 0) H.schildZwang -= dt; const will = ((an.schild && H.boden && !H.move) || H.schildZwang > 0) && H.ueberhitzt <= 0; H.schild = klemm(H.schild + (will ? dt * 9 : -dt * 7), 0, 1); if (!will && H.schild < .4) H.schild = Math.max(0, H.schild - dt * 6); if (will && !(H.schildZwang > 0)) H.hitze += dt / 3; ueber();
    // Bewegung
    const lx = frei ? I.x : 0, ly = frei ? I.y : 0, st = Math.hypot(lx, ly), wa = Math.atan2(-lx, ly) + kamW;   // kamW: Blickrichtung der Kamera
    if (neu.dash && H.dashPause <= 0 && !H.gleitet) { H.dash = .24; H.dashPause = .55; H.move = null; H.lade = 0; const a = st > .2 ? wa : H.blick; H.dashW = a; H.blick = a; H.sicher = Math.max(H.sicher, .26); FX.staub(H.pos, 5, .8); ton('dodge'); F.spiel(H.boden ? 'Roll' : 'Jump_Loop', { einmal: true, fade: .05, tempo: 2.2, neu: true }); }
    let tempo = (an.schild && H.schild > .3 ? 2 : 6.6) * S.tempo * (H.folge === 'muede' ? .82 : H.folge === 'schwach' ? .7 : 1); if (H.lade > 0) tempo *= .35;
    if (H.dash > 0) { H.dash -= dt; richtung(H.dashW, vor); H.v.x = vor.x * 17; H.v.z = vor.z * 17; }
    else if (H.move) { const k = Math.exp(-dt * 7); H.v.x *= k; H.v.z *= k; }
    else { const k = 1 - Math.exp(-dt * (H.boden ? 12 : 3.4)); richtung(wa, vor); H.v.x += (vor.x * st * tempo * (H.gleitet ? 1.75 : 1) - H.v.x) * k; H.v.z += (vor.z * st * tempo * (H.gleitet ? 1.75 : 1) - H.v.z) * k; if (st > .15 && H.schild < .3) H.blick = dreh(H.blick, wa, 1 - Math.exp(-dt * (H.gleitet ? 4 : 13))); else if (H.schild > .1) H.blick = dreh(H.blick, kamW, 1 - Math.exp(-dt * 12)); }
    // Sprung, Doppelsprung, kurzer Gleitflug
    if (neu.sprung && !H.move?.special) { if (H.boden || H.spruenge < 2) { H.v.y = H.boden ? 9.4 : 9; H.spruenge = H.boden ? 1 : 2; H.boden = false; H.move = null; FX.staub(H.pos, 4, .7); ton('swing'); F.spiel('Jump_Start', { einmal: true, fade: .06, tempo: 1.6, neu: true }); if (H.spruenge === 2) fl.schlag(); } }
    const wars = H.gleitet; H.gleitet = !H.boden && !!an.sprung && H.v.y < 1.5 && H.ueberhitzt <= 0 && !H.move && H.spruenge > 0 && (H.wind || H.spruenge === 2); if (H.gleitet) { if (!wars) ton('swingH'); H.hitze += dt / (H.wind ? 9 : 3.2); H.v.y += ((H.wind ? 1.5 : -1.6) - H.v.y) * (1 - Math.exp(-dt * 5)); ueber(); } else H.v.y -= (H.sturz && H.v.y < 2 ? 70 : 24) * dt;
    // Angriff: Combo Vorstoß → Sweep → Überkopf, gehalten = Charge
    if (neu.schlag) H.wunsch = .28; if (H.wunsch > 0) H.wunsch -= dt;
    if (H.wunsch > 0 && !H.move && H.dash <= 0 && H.schild < .4) { if (H.comboZeit <= 0) H.combo = 0; const [n, s, r, w] = COMBO[H.combo]; starte(n, { schaden: s, r, w, stoss: 2 + H.combo * 2, lang: 1 / S.tempo }); H.combo = (H.combo + 1) % 3; H.comboZeit = 1.05; H.wunsch = 0; const g = naechster(6, 1.5); const a = g ? Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z) : st > .2 ? wa : H.blick; H.blick = a; const d = g ? klemm(Math.hypot(g.pos.x - H.pos.x, g.pos.z - H.pos.z) - (g.r || .5) - 1.5, 0, 3.5) : 1; richtung(a, vor); H.v.x = vor.x * (2 + d * 5); H.v.z = vor.z * (2 + d * 5); if (!H.boden) H.v.y = Math.max(H.v.y, 1.5); }
    if (an.charge && !H.move && H.dash <= 0 && H.schild < .4) { const v0 = H.lade; H.lade = Math.min(1.5, H.lade + dt); for (const s of [.35, .85, 1.4]) if (v0 < s && H.lade >= s) { schwert.spitze.getWorldPosition(tip); FX.funken(tip, 12, null, 4); ton('warn'); } if (H.lade > .3 && Math.random() < dt * 22) { schwert.spitze.getWorldPosition(tip); tip.y = Math.max(tip.y - .1, hoehe(tip.x, tip.z) + .05); FX.funken(tip, 3, null, 3.5); } if (st > .2) H.blick = dreh(H.blick, wa, 1 - Math.exp(-dt * 8)); }
    else if (H.lade > 0) { const s = H.lade >= 1.4 ? 2.5 : H.lade >= .85 ? 2 : H.lade >= .35 ? 1.2 : 1; H.lade = 0; if (!H.move && frei) { const g = naechster(6, 1.8); if (g) H.blick = Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z); starte('aufwaerts', { schaden: 45 * s, r: 3.8, w: 1.5, schwer: s >= 2, stoss: 4 + s * 3 }); richtung(H.blick, vor); H.v.x = vor.x * 9; H.v.z = vor.z * 9; } }
    if (neu.special1) special(H.slots[0]); if (neu.special2) special(H.slots[1]);
    if (neu.ahnen && !H.move && H.en >= 100 && H.ahnen < H.ahnenFrei) { H.en = 0; H.setzeAhnen(H.ahnen + 1); }
    if (H.move) { const m = H.move; m.t += dt; if (m.tu && m.t >= m.nach) { m.tu(); m.tu = null; } if (!m.special && !m.getroffen && m.t >= m.hit * m.d) { m.getroffen = true; schlagTreffer(m); } if (m.t >= m.d * (H.wunsch > 0 && m.getroffen && !m.schwer ? .72 : 1)) H.move = null; }
    // Ort
    H.pos.addScaledVector(H.v, dt); welt.stoss(H.pos, .45); const b = welt.boden ? welt.boden(H.pos) : hoehe(H.pos.x, H.pos.z);
    if (H.pos.y <= b || (H.boden && H.pos.y - b < .45 && H.v.y <= 0)) { if (!H.boden) { const hart = H.v.y < -9; FX.staub(H.pos, hart ? 9 : 4, hart ? 1.2 : .7); if (hart) FX.stoss(.25); ton('step'); if (H.sturz) { H.sturz = 0; H.move = null; const c = STUFEN[H.ahnen].farbe; FX.welle(H.pos, 9, .6, c ?? 0xb09a80, c != null); FX.staub(H.pos, 20, 2.6); FX.truemmer(H.pos, 14, 1.2); FX.stoss(1.2); ton('slam'); H.treffer?.({ pos: H.pos, r: 7.5, schaden: 95 * H.schadenMal(), rundum: true, stoss: 11, schwer: true }); starte('ueberkopf', { special: true, lang: .7 }); H.move.t = .3; } } H.pos.y = b; H.v.y = 0; H.boden = true; H.spruenge = 0; } else H.boden = false;
    F.root.rotation.y = H.blick;
    // Haltung
    const v2 = Math.hypot(H.v.x, H.v.z);
    if (!H.tot && H.starr <= 0 && H.dash <= 0) { if (!H.boden) F.spiel('Jump_Loop', { fade: .15 }); else if (v2 > 4.4) F.spiel('Jog_Fwd_Loop', { tempo: v2 / 5.6 }); else if (v2 > .5) F.spiel('Walk_Loop', { tempo: v2 / 1.7 }); else F.spiel('Idle_Loop'); if (F.akt && v2 > .5 && H.boden) F.akt.timeScale = v2 > 4.4 ? v2 / 5.6 : v2 / 1.7; }
    F.update(dt); F.root.updateMatrixWorld(true); const A = { root: F.rig, B: F.B };
    if (!H.tot) { if (H.boden && H.dash <= 0) upright(A, 10, 6); if (H.move) { const t = H.move.t / H.move.d; applyMove(A, H.move.n, t, moveWeight(t), { id: H.move.id }); } else if (H.lade > .05) applyMove(A, 'halten', .5, Math.min(1, H.lade * 5), null); else if (H.schild > .05) applyMove(A, 'schild', .5, H.schild, null); }
    F.folge(); F.root.updateMatrixWorld(true); fl.update(dt, H); schwert.spitze.getWorldPosition(tip); schwert.fuss.getWorldPosition(base); spur.schiebe(base, tip, !!H.move && H.move.t / H.move.d < .82 && H.move.t / H.move.d > .12, dt);
  };
  return H;
}
