// Gegnertypen, Unikate und Zwischenbosse der Nulllegion: Werte, Angriffe und sichtbare Ausrüstung.
// Farbsprache: gold = parierbar, rot = nur ausweichen. Alles aus Stahl, Seil und Pulver, keine Energie.
import * as THREE from 'three';
import { patina, stoff } from './stoff.js';
import { MOVES } from './schwung.js';

/** hp Leben, gr Größe, sp Tempo, zaeh Standfestigkeit, schild Haltbarkeit des Schilds, zw Zwischenboss */
export const TYPEN = {
  normal: { name: 'Nulllegion', hp: 145, gr: 1 },
  schwer: { name: 'Nulllegion Schwere', hp: 300, gr: 1.18, sp: 3, zaeh: 1.7 },
  schuetze: { name: 'Nulllegion Schütze', hp: 145, gr: 1 },
  schild: { name: 'Schildträger', hp: 170, gr: 1.05, sp: 3.4, zaeh: 1.2, schild: 120, ton: 0xb9b2a6 },
  klinge: { name: 'Klingenläufer', hp: 110, gr: .95, sp: 6.2, ton: 0xc9a48c },
  spreng: { name: 'Sprengläufer', hp: 70, gr: .98, sp: 5.4, ton: 0xd6b48c },
  trommel: { name: 'Taktgeber', hp: 180, gr: 1.06, sp: 3.6, ton: 0xa89c90 },
  eintreiber: { name: 'DER EINTREIBER', hp: 2500, mild: .78, gr: 1.5, sp: 3.9, zaeh: 7.5, zw: true, ton: 0xb48a70 },
  kettenwart: { name: 'DER KETTENWÄRTER', hp: 4300, gr: 1.46, sp: 3.7, zaeh: 7.5, zw: true, ton: 0x8f8a86 },
  waechter: { name: 'DER ERSTE WÄCHTER', hp: 6400, gr: 1.4, sp: 4.8, zaeh: 8.5, zw: true, ton: 0xc4bfb4 },
  kraehe: { name: 'DIE STURMKRÄHE', hp: 4200, gr: 1.26, sp: 5.6, zaeh: 6.5, zw: true, ton: 0x6e6a70 },
};
/** Benannte Gegner. eig: rasend, gepanzert, sprengend, sog, zwilling. beute = Kennung aus beute.js */
export const UNIKATE = {
  rostzahn: { name: 'Rostzahn, der Zöllner', typ: 'klinge', eig: ['rasend', 'sprengend'], beute: 'rostzahn', ton: 0xd07a4c },
  posten: { name: 'Der stille Posten', typ: 'schwer', eig: ['gepanzert', 'sog'], beute: 'waechterplatte', ton: 0x8894a0 },
  links: { name: 'Torzwilling Links', typ: 'schild', eig: ['zwilling'], beute: 'trommelfell', ton: 0xc0a878 },
  kranmeister: { name: 'Der Kranmeister', typ: 'schwer', eig: ['gepanzert', 'rasend'], beute: 'kranhaken', ton: 0xb08a58 },
  rechts: { name: 'Torzwilling Rechts', typ: 'klinge', eig: ['zwilling'], beute: 'windschneide', ton: 0xc0a878 },
};
export const EIG = { rasend: 'rasend', gepanzert: 'gepanzert', sprengend: 'explodiert', sog: 'zieht heran', zwilling: 'Zwilling' };

// anim: Bewegungen des Mannequins, moves: eigene Schwungbewegungen. r Reichweite, kreis Bodenkreis, anlauf Sekunden Vorlauf
export const SCHLAEGE = {
  hieb: { anim: ['Punch_Cross', 'Punch_Jab', 'Sword_Attack'], zeiten: [.6], dauer: 1.15, s: 19, lauf: 6 },
  doppel: { anim: ['Punch_Jab', 'Punch_Cross'], zeiten: [.55, 1], dauer: 1.55, s: 15, lauf: 5 },
  rammen: { anim: ['Punch_Cross'], zeiten: [.95], dauer: 1.6, s: 30, lauf: 12, rot: true },
  wucht: { anim: ['Sword_Attack'], zeiten: [.8], dauer: 1.5, s: 30, lauf: 6 },
  stampf: { anim: ['Sword_Attack'], zeiten: [1], dauer: 1.8, s: 34, lauf: 0, rot: true, kreis: 4.2 },
  schuss: { anim: ['Pistol_Shoot'], zeiten: [.62], dauer: 1.1, s: 14, lauf: 0 },
  schildstoss: { moves: ['knauf'], zeiten: [.7], dauer: 1.3, s: 20, lauf: 9 },
  klingen: { moves: ['slash1', 'slash2', 'kreuz1'], zeiten: [.5, .82, 1.2], dauer: 1.7, s: 13, lauf: 6 },
  satz: { moves: ['ueberkopf'], zeiten: [.85], dauer: 1.4, s: 24, sprung: true, kreis: 2.6, still: true },
  zuend: { anim: ['Hit_Chest'], zeiten: [.95], dauer: 1.2, s: 0, lauf: 3.4, anlauf: .8, rot: true, kreis: 4.4, knall: true },
  trommeln: { anim: ['Punch_Jab', 'Punch_Cross', 'Punch_Jab'], zeiten: [.4, .75, 1.1], dauer: 1.6, s: 0, lauf: 0, takt: true },
  // Der Eintreiber
  hack: { moves: ['slash1', 'slash2', 'fallbeil'], zeiten: [.8, 1.35, 2.15], dauer: 2.8, s: 23, lauf: 6, r: 2.3 },
  ansturm: { moves: ['schraube'], zeiten: [1.55], dauer: 2.3, s: 34, lauf: 17, anlauf: .75, rot: true, ramm: true, r: 1.9 },
  erdschlag: { moves: ['fallbeil'], zeiten: [1.25], dauer: 2.2, s: 34, sprung: true, kreis: 5.4, rot: true },
  // Der Kettenwärter
  peitsche: { moves: ['halbmond', 'halbmond2'], zeiten: [.75, 1.4], dauer: 2.1, s: 21, lauf: 4, r: 3.4 },
  zug: { moves: ['wurf'], zeiten: [.95], dauer: 1.6, s: 12, lauf: 0, zug: 17 },
  kettenkreis: { moves: ['wirbel', 'wirbel', 'wirbel'], zeiten: [1.1, 1.7, 2.3], dauer: 3, s: 19, lauf: 3.2, anlauf: .5, rot: true, kreis: 5.6, folgt: true, dreht: true },
  // Die Sturmkrähe
  kfolge: { moves: ['slash1', 'slash2', 'kreuz1', 'slash2', 'halbmond'], zeiten: [.6, .9, 1.25, 1.55, 2.15], dauer: 2.7, s: 16, lauf: 7.5, r: 2.2 },
  ksturz: { moves: ['ueberkopf'], zeiten: [.95], dauer: 1.5, s: 30, sprung: true, kreis: 3.8, rot: true },
  kboe: { moves: ['wirbel', 'wirbel', 'wirbel'], zeiten: [.95, 1.4, 1.85], dauer: 2.5, s: 17, lauf: 6, anlauf: .5, rot: true, kreis: 4.2, folgt: true, dreht: true },
  // Der erste Wächter
  wfolge: { moves: ['slash1', 'slash2', 'kreuz1', 'halbmond'], zeiten: [.7, 1.12, 1.6, 2.3], dauer: 2.9, s: 21, lauf: 6.5, r: 2.5 },
  wstich: { moves: ['knauf', 'halbmond2'], zeiten: [.95, 1.55], dauer: 2.2, s: 26, lauf: 15, anlauf: .4, r: 2.4 },
  wsturz: { moves: ['ueberkopf'], zeiten: [1.05], dauer: 1.7, s: 35, sprung: true, kreis: 4.8, rot: true },
  wkreis: { moves: ['wirbel', 'wirbel'], zeiten: [1, 1.6], dauer: 2.3, s: 27, lauf: 5, anlauf: .5, rot: true, kreis: 4.6, folgt: true, dreht: true },
};
/** Neue Bossattacken im New Game Plus. ring: Bodenwelle zum Überspringen, bahn: Risse in Linien, hagel: Einschläge ums Ziel, faecher: Stahlfedern (parierbar), schatten: taucht hinter Solaris auf.
 *  name und rat erscheinen beim ersten Mal */
export const PLUS = {
  beben: { moves: ['fallbeil', 'fallbeil', 'fallbeil'], zeiten: [1.15, 1.85, 2.55], dauer: 3.3, s: 26, lauf: 0, kreis: 4, rot: true, ring: true, name: 'Dreifachbeben', rat: 'Spring über jede Bodenwelle' },
  schuldspur: { moves: ['fallbeil'], zeiten: [1.05], dauer: 2.3, s: 24, lauf: 0, rot: true, kreis: 3, bahn: 3, name: 'Schuldspur', rat: 'Lauf zwischen die Risse' },
  kettenregen: { moves: ['wirbel'], zeiten: [1], dauer: 2.6, s: 20, lauf: 0, rot: true, kreis: 3.4, hagel: 8, name: 'Kettenregen', rat: 'Bleib in Bewegung, die Kreise zeigen den Einschlag' },
  doppelzug: { moves: ['wurf', 'wurf'], zeiten: [.95, 1.8], dauer: 2.4, s: 13, lauf: 0, zug: 18, name: 'Doppelzug', rat: 'Zweimal parieren' },
  federsturm: { moves: ['halbmond', 'halbmond2', 'halbmond'], zeiten: [.8, 1.3, 1.8], dauer: 2.6, s: 15, lauf: 0, faecher: 5, name: 'Federsturm', rat: 'Pariere eine Feder, sie fliegt zurück' },
  abloesung: { moves: ['slash1', 'halbmond2'], zeiten: [1.05, 1.6], dauer: 2.3, s: 26, lauf: 5, r: 2.5, schatten: true, name: 'Wachablösung', rat: 'Er taucht hinter dir auf. Dreh dich um und pariere' },
  sichelflug: { moves: ['kreuz1', 'halbmond'], zeiten: [.75, 1.2], dauer: 1.9, s: 14, lauf: 0, faecher: 7, name: 'Sichelflug', rat: 'Pariere oder weiche seitlich aus' },
  sturmhagel: { moves: ['ueberkopf'], zeiten: [.9], dauer: 2.2, s: 21, lauf: 0, rot: true, kreis: 3, hagel: 10, name: 'Sturmhagel', rat: 'Die Kreise zeigen, wo es einschlägt' },
};
const PLUSWAHL = { eintreiber: d => d < 8 ? ['beben', 'schuldspur'] : ['schuldspur'], kettenwart: () => ['kettenregen', 'doppelzug'], waechter: () => ['federsturm', 'abloesung'], kraehe: () => ['sichelflug', 'sturmhagel'] };
Object.assign(SCHLAEGE, PLUS);
/** Welcher Angriff passt zu Typ, Abstand und Phase? */
export function waehle(g, d) {
  const w = Math.random(), t = g.typ;
  if (g.plus && PLUSWAHL[t] && !g.warNeu && Math.random() < (g.p2 ? .75 : .55)) { const l = PLUSWAHL[t](d); g.warNeu = true; return g.letzteNeu = l.length > 1 ? l.find(x => x !== g.letzteNeu) : l[0]; } g.warNeu = false;
  if (t === 'schuetze') return 'schuss'; if (t === 'schwer') return w < .42 ? 'stampf' : 'wucht'; if (t === 'schild') return w < .55 ? 'schildstoss' : 'hieb';
  if (t === 'klinge') return d > 3.2 ? 'satz' : 'klingen'; if (t === 'spreng') return 'zuend'; if (t === 'trommel') return d < 3 && w < .6 ? 'hieb' : 'trommeln';
  if (t === 'eintreiber') { if (d > 9) return w < .6 ? 'ansturm' : 'erdschlag'; return w < .5 ? 'hack' : w < (g.p2 ? .8 : .74) ? 'erdschlag' : 'ansturm'; }
  if (t === 'kettenwart') { if (d > 7) return 'zug'; return w < .5 ? 'peitsche' : w < .82 ? 'kettenkreis' : 'zug'; }
  if (t === 'kraehe') { if (d > 6) return 'ksturz'; return w < .55 ? 'kfolge' : w < (g.p2 ? .82 : .75) ? 'kboe' : 'ksturz'; }
  if (t === 'waechter') { if (d > 7) return w < .55 ? 'wsturz' : 'wstich'; return w < .46 ? 'wfolge' : w < .66 ? 'wstich' : w < (g.p2 ? .84 : .9) ? 'wkreis' : 'wsturz'; }
  return d > 3 ? 'rammen' : w < .3 ? 'doppel' : 'hieb';
}
/** Ab welchem Abstand darf angegriffen werden? */
export const reichweite = { normal: 2.6, schwer: 2.8, schild: 3, klinge: 7.5, spreng: 3, trommel: 24, eintreiber: 17, kettenwart: 15, waechter: 14, kraehe: 13 };

// Schildhaltung: linke Hand nach vorn, rechte Faust an der Hüfte
MOVES.deckung = { dur: 1, hit: 9, l: [16, -6, .7], k: [[0, { h: [-50, -34, .5], b: [-20, 20], tw: -8, ln: 8 }], [1, { h: [-50, -34, .5], b: [-20, 20], tw: -8, ln: 8 }]] };

// ---------- Ausrüstung: Knochenachsen liegen in Ruhe wie die Welt, +z vorn, +x links, Arme hängen nach −y ----------
let M; const mat = () => M ||= {
  eisen: patina({ farbe: 0x57504a, rost: 0x4a2c1c, menge: .5, rau: .5, metall: .85, mass: 5, lokal: true }), blank: patina({ farbe: 0x9a948a, rost: 0x4a3224, menge: .25, rau: .32, metall: .95, mass: 7, lokal: true }),
  rost: patina({ farbe: 0x6a4630, rost: 0x3a2014, menge: .7, rau: .75, metall: .55, mass: 4, lokal: true }), dunkel: patina({ farbe: 0x2c2826, menge: .35, rau: .6, metall: .7, mass: 6, lokal: true }),
  haut: stoff(0x9a8464), tuch: stoff(0x7a2f22), glut: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a28).multiplyScalar(2.2) }),
};
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Z = (r, l, n = 14, r2 = r) => new THREE.CylinderGeometry(r, r2, l, n), H2 = Math.PI / 2;
const teil = (e, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; e.add(o); return o; };
const an = (F, k) => { const g = new THREE.Group(); F.G[k].add(g); return g; };
const kette = (e, m, n, x, y, z) => { for (let i = 0; i < n; i++) teil(e, new THREE.TorusGeometry(.045, .014, 6, 12), m, x, y - i * .066, z, 0, i % 2 ? H2 : 0, 0).scale.set(1, 1.25, 1); };
const BAU = {
  schild(F, m) { const s = an(F, 'spine003'); s.position.set(.1, -.2, .5); s.rotation.x = -.06;
    const p = new THREE.Shape(); p.moveTo(-.36, .62); p.lineTo(.36, .62); p.lineTo(.42, .3); p.lineTo(.4, -.55); p.lineTo(.22, -.78); p.lineTo(-.22, -.78); p.lineTo(-.4, -.55); p.lineTo(-.42, .3); p.closePath(); const w = new THREE.Path(); w.moveTo(-.2, .44); w.lineTo(.2, .44); w.lineTo(.2, .37); w.lineTo(-.2, .37); w.closePath(); p.holes.push(w);
    const g = new THREE.ExtrudeGeometry(p, { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - a.getX(i) ** 2 * .55); g.computeVertexNormals(); teil(s, g, m.eisen);
    teil(s, B(.1, 1.2, .05), m.rost, 0, -.12, .05); teil(s, B(.7, .09, .05), m.rost, 0, .06, .03); for (const x of [-.3, .3]) for (const y of [.52, .14, -.3, -.58]) teil(s, new THREE.SphereGeometry(.026, 8, 6), m.blank, x, y, .01); return [s]; },
  klinge(F, m) { return ['L', 'R'].map(k => { const e = an(F, 'forearm' + k), s = k === 'L' ? 1 : -1, f = new THREE.Shape(); f.moveTo(-.035, .16); f.lineTo(.05, .1); f.quadraticCurveTo(.1, -.3, .02, -.86); f.quadraticCurveTo(-.03, -.4, -.035, .16); teil(e, new THREE.ExtrudeGeometry(f, { depth: .012, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 1 }), m.blank, s * .1, -.02, .05, 0, -H2, 0); teil(e, B(.05, .22, .13), m.rost, s * .08, -.05, .03); teil(e, new THREE.TorusGeometry(.085, .018, 6, 16), m.dunkel, .02 * s, .02, .02, H2, 0, 0); return e; }); },
  spreng(F, m) { const e = an(F, 'spine003'); for (const s of [-1, 1]) { teil(e, Z(.125, .52, 18), m.rost, s * .14, -.02, -.3); teil(e, Z(.13, .05, 18), m.glut, s * .14, .1, -.3); teil(e, Z(.135, .04, 18), m.dunkel, s * .14, -.18, -.3); teil(e, new THREE.SphereGeometry(.125, 16, 8, 0, 6.3, 0, H2), m.eisen, s * .14, .24, -.3); teil(e, B(.05, .5, .04), m.haut, s * .13, -.02, .17, -.1); } teil(e, Z(.02, .3, 6), m.dunkel, 0, .32, -.3, 0, 0, H2); return [e]; },
  trommel(F, m) { const e = an(F, 'spine001'); teil(e, Z(.3, .34, 26), m.rost, 0, .02, .42, H2 - .35); teil(e, Z(.305, .02, 26), m.haut, 0, .08, .58, H2 - .35); for (const q of [-.15, .15]) teil(e, new THREE.TorusGeometry(.305, .02, 6, 30), m.eisen, 0, .02 + q * .35, .42 + q, -.35); const r = an(F, 'spine003'); for (const s of [-1, 1]) { teil(r, Z(.018, 1.15, 7), m.dunkel, s * .2, .42, -.2, -.12, 0, -s * .16); teil(r, B(.26, .4, .012), m.tuch, s * .3, .72, -.27, 0, 0, -s * .16); } return [e, r]; },
  eintreiber(F, m) { const h = new THREE.Group(); teil(h, Z(.026, 1.5, 12), m.dunkel, .42, 0, 0, 0, 0, H2); // Hammer aus einem Schienenstück
    for (const [w, y] of [[.2, .1], [.1, 0], [.24, -.1]]) teil(h, B(w === .1 ? .06 : w, .1, .62), m.eisen, 1.14 + y, 0, 0); teil(h, B(.3, .16, .1), m.rost, 1.14, 0, .28); teil(h, B(.3, .16, .1), m.rost, 1.14, 0, -.28); teil(h, Z(.045, .16, 10), m.blank, -.34, 0, 0, 0, 0, H2); const hh = F.halte('handR', h), l = [hh];
    for (const k of ['L', 'R']) { const e = an(F, 'upper_arm' + k), s = k === 'L' ? 1 : -1; for (let i = 0; i < 3; i++) teil(e, new THREE.SphereGeometry(.17 - i * .018, 18, 8, 0, 6.3, 0, 1.25), i % 2 ? m.rost : m.eisen, s * .04, .03 - i * .08, 0, 0, 0, -s * .5).scale.set(1, .75, 1.1); for (let i = 0; i < 3; i++) teil(e, new THREE.ConeGeometry(.024, .13, 6), m.blank, s * (.05 + i * .055), .17 - i * .035, 0, 0, 0, -s * (.3 + i * .3)); l.push(e); }
    const c = an(F, 'spine003'); teil(c, new THREE.TorusGeometry(.19, .035, 8, 26), m.eisen, 0, .13, .02, H2); for (let i = 0; i < 9; i++) { const a = -1.1 + i * .275; teil(c, B(.085, .11, .01), i % 3 ? m.haut : m.blank, Math.sin(a) * .23, -.03 - Math.cos(a) * .04, .02 + Math.cos(a) * .2, -.1, a); } const g = an(F, 'hips'); kette(g, m.blank, 6, .2, -.02, .12); kette(g, m.blank, 5, -.2, -.02, .12); teil(g, B(.32, .5, .02), m.tuch, 0, -.3, .17, -.06); l.push(c, g); return l; },
  kettenwart(F, m) { const h = new THREE.Group(); teil(h, Z(.03, .3, 10), m.haut, 0, 0, 0, 0, 0, H2); for (let i = 0; i < 9; i++) { const o = teil(h, new THREE.TorusGeometry(.06, .019, 6, 12), m.blank, .2 + i * .1, 0, 0, i % 2 ? H2 : 0, 0, 0); o.scale.set(1.3, 1, 1); } teil(h, new THREE.TorusGeometry(.13, .032, 8, 20, 4.3), m.eisen, 1.2, .02, 0, 0, 0, 2.2); teil(h, new THREE.ConeGeometry(.045, .16, 6), m.blank, 1.15, .16, 0, 0, 0, .9); const l = [F.halte('handR', h)];
    const c = an(F, 'spine003'); for (const s of [-1, 1]) { teil(c, Z(.21, .16, 22), m.rost, s * .17, .02, -.33, 0, 0, H2); for (const q of [-.09, .09]) teil(c, Z(.26, .025, 22), m.eisen, s * .17 + q, .02, -.33, 0, 0, H2); } for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; const o = teil(c, new THREE.TorusGeometry(.05, .016, 6, 12), m.blank, Math.sin(a) * .23, -.06 + Math.sin(a) * .17, .02 + Math.cos(a) * .2, i % 2 ? H2 : 0, a, .7); o.scale.set(1.3, 1, 1); } l.push(c);
    const k = an(F, 'head'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; teil(k, Z(.009, .3, 6), m.eisen, Math.sin(a) * .16, .12, .03 + Math.cos(a) * .16); } for (const y of [-.02, .27]) teil(k, new THREE.TorusGeometry(.16, .014, 6, 24), m.eisen, 0, y, .03, H2); l.push(k); const g = an(F, 'hips'); for (const x of [-.2, -.1, .1, .2]) kette(g, m.blank, 7, x, -.02, .13); l.push(g); return l; },
  /** Die Sturmkrähe: Schnabelmaske, zwei Sicheln, Flügel aus Tuchfetzen und Segellatten */
  kraehe(F, m) { const l = [...BAU.klinge(F, m)], k = an(F, 'head'), c = an(F, 'spine003'); teil(k, new THREE.ConeGeometry(.085, .46, 10), m.blank, 0, .06, .3, H2 + .28).scale.set(.8, 1, 1.1); teil(k, new THREE.SphereGeometry(.155, 20, 12, 0, 6.3, 0, 1.5), m.eisen, 0, .1, .02); for (const s of [-1, 1]) { teil(k, new THREE.TorusGeometry(.04, .012, 6, 16), m.blank, s * .075, .12, .15, 0, s * .5); teil(k, new THREE.SphereGeometry(.03, 10, 8), m.glut, s * .073, .12, .145); }
    for (let i = 0; i < 7; i++) teil(k, B(.035, .3 - Math.abs(i - 3) * .03, .008), i % 2 ? m.dunkel : m.tuch, (i - 3) * .04, .3, -.08, -.55, 0, -(i - 3) * .16); l.push(k);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const L = 1.12 - i * .09, g = new THREE.Shape(); g.moveTo(0, .04); g.lineTo(L, .02); g.lineTo(L - .1, -.07); g.lineTo(L - .16, -.03); g.lineTo(L - .3, -.13); g.lineTo(L * .5, -.08); g.lineTo(0, -.06); g.closePath(); const h = new THREE.Group(); h.position.set(s * .1, .16 - i * .05, -.2 - i * .014); h.rotation.set(0, s > 0 ? .6 : Math.PI - .6, .75 - i * .24); teil(h, new THREE.ExtrudeGeometry(g, { depth: .012, bevelEnabled: false }), i % 3 === 1 ? m.tuch : m.dunkel); teil(h, Z(.011, L, 6), m.blank, L / 2, .025, .006, 0, 0, H2); c.add(h); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; teil(c, B(.09, .2, .01), i % 3 ? m.dunkel : m.tuch, Math.sin(a) * .2, .12, .02 + Math.cos(a) * .18, .5 * Math.cos(a), a, 0); } l.push(c); const g = an(F, 'hips'); for (let i = 0; i < 7; i++) teil(g, B(.1, .46 + (i % 3) * .1, .012), i % 2 ? m.tuch : m.dunkel, (i - 3) * .075, -.3, .14 - Math.abs(i - 3) * .02, -.05, (i - 3) * .12); l.push(g); return l; },
  /** Der erste Wächter: Großschwert, Stahlschwingen, Sternkranz. Ein Automat der alten Sternenwacht */
  waechter(F, m) { const h = new THREE.Group(), f = new THREE.Shape(); f.moveTo(0, -.1); f.lineTo(1.42, -.075); f.lineTo(1.66, 0); f.lineTo(1.42, .075); f.lineTo(0, .1); f.closePath(); const kl = new THREE.ExtrudeGeometry(f, { depth: .014, bevelEnabled: true, bevelSize: .018, bevelThickness: .016, bevelSegments: 1 }); teil(h, kl, m.blank, .24, 0, -.007); teil(h, B(1.2, .035, .05), m.dunkel, .9, 0, 0); teil(h, Z(.024, .5, 10), m.haut, -.02, 0, 0, 0, 0, H2); teil(h, B(.07, .42, .08), m.eisen, .24, 0, 0); for (const s of [-1, 1]) teil(h, new THREE.ConeGeometry(.04, .14, 6), m.blank, .27, s * .26, 0, 0, 0, s > 0 ? 0 : Math.PI); teil(h, new THREE.OctahedronGeometry(.06), m.blank, -.3, 0, 0); const l = [F.halte('handR', h)];
    const c = an(F, 'spine003'); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const g = new THREE.Shape(), L = .95 - i * .1; g.moveTo(0, -.05); g.lineTo(L * .8, -.06); g.lineTo(L, .02); g.lineTo(L * .7, .06); g.lineTo(0, .05); g.closePath(); const o = teil(c, new THREE.ExtrudeGeometry(g, { depth: .01, bevelEnabled: true, bevelSize: .007, bevelThickness: .006, bevelSegments: 1 }), i % 3 === 2 ? m.rost : m.blank, s * .1, .14 - i * .055, -.22 - i * .012, 0, s > 0 ? .5 : Math.PI - .5, 0); o.rotation.z = 1.0 - i * .24; } teil(c, new THREE.TorusGeometry(.13, .022, 6, 28), m.blank, 0, -.05, .2, -.1); for (let i = 0; i < 4; i++) teil(c, B(.03, i % 2 ? .2 : .32, .02), m.blank, 0, -.05, .215, -.1, 0, i * Math.PI / 4); l.push(c);
    for (const k of ['L', 'R']) { const e = an(F, 'upper_arm' + k), s = k === 'L' ? 1 : -1; for (let i = 0; i < 4; i++) teil(e, new THREE.SphereGeometry(.18 - i * .017, 18, 8, 0, 6.3, 0, 1.2), i % 2 ? m.rost : m.eisen, s * .03, .05 - i * .075, 0, 0, 0, -s * .5).scale.set(1, .7, 1.1); l.push(e); }
    const k = an(F, 'head'); teil(k, new THREE.TorusGeometry(.2, .012, 6, 34), m.blank, 0, .16, -.08); for (let i = 0; i < 9; i++) { const a = -.2 + i * .44; teil(k, new THREE.ConeGeometry(.016, i % 2 ? .12 : .2, 5), m.blank, Math.cos(a) * .25, .16 + Math.sin(a) * .25, -.08, 0, 0, a - H2); } l.push(k); const g = an(F, 'hips'); for (const [x, y] of [[0, .56], [-.17, .42], [.17, .42]]) teil(g, B(.15, y, .02), x ? m.tuch : m.haut, x, -y / 2 - .04, .16, -.05); l.push(g); return l; },
  /** Abzeichen aller Unikate: gebrochenes Banner und Hörner aus Schrott */
  unik(F, m) { const k = an(F, 'head'); for (const s of [-1, 1]) { teil(k, new THREE.ConeGeometry(.035, .3, 6), m.blank, s * .13, .27, .02, -.2, 0, -s * .55); teil(k, new THREE.ConeGeometry(.024, .18, 6), m.blank, s * .1, .2, .1, .5, 0, -s * .7); } const r = an(F, 'spine003'); teil(r, Z(.02, 1.5, 8), m.eisen, .02, .5, -.24, -.08); teil(r, B(.6, .03, .03), m.rost, .02, 1.16, -.3); const f = new THREE.PlaneGeometry(.54, .7, 10, 10), p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + p.getY(i) * 3) * .03); f.computeVertexNormals(); const t = teil(r, f, m.tuch, .02, .8, -.3); t.material = m.tuch.clone(); t.material.side = THREE.DoubleSide; return [k, r]; },
};
/** Figur aus dem Vorrat für einen Typ einkleiden */
export function kleide(F, typ, unik) {
  F.aus ||= {}; for (const k in F.aus) for (const g of F.aus[k]) g.visible = false;
  for (const k of [typ, unik && 'unik']) if (k && BAU[k]) for (const g of F.aus[k] ||= BAU[k](F, mat())) g.visible = true;
  F.stoff.color.set(unik?.ton ?? TYPEN[typ].ton ?? 0xffffff);
}
