// Solaris nach Serienbibel V27. Normalform: reiner Stahl. Energie nur in den Ahnenstufen.
import * as THREE from 'three';
import { baueFigur } from './figur.js';
import { MOVES, applyMove, moveWeight, upright } from './schwung.js';
import { hoehe, bodenBei, STEGE } from './welt.js';
import { baueHaken } from './haken.js';
import { TECHNIK, WAFFEN } from './arsenal.js';
import { HIEB, SUPER, SUPERPREIS, FREI, kombo, knoten, offen } from './kombo.js';
import { item } from './beute.js';
import { baueKuenste } from './kuenste.js';
import { baueFernkampf } from './fernkampf.js';
export { TECHNIK };
const V = () => new THREE.Vector3(), klemm = (x, a, b) => Math.min(b, Math.max(a, x)), dreh = (a, b, k) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * k; };
export const STUFEN = [
  { name: '', farbe: null, schaden: 1, tempo: 1, klinge: 1 },
  { name: 'Ahnenerwachen', zahl: 'I', farbe: 0xc9964a, schaden: 1.35, tempo: 1.06, klinge: 1.12, dauer: 16, danach: 'muede' },          // altgold, ermüdet
  { name: 'Ahnentiefe', zahl: 'II', farbe: 0x9db8d8, schaden: 1.7, tempo: 1.1, klinge: 1.25, dauer: 14, danach: 'schwer' },            // silberblau, belastet Kraft
  { name: 'Ahnenvollendung', zahl: 'III', farbe: 0xcfc4f4, schaden: 2.4, tempo: 1.16, klinge: 1.45, dauer: 12, danach: 'schwach' },    // weißer Kern, zehrt Leben
];
export const SPECIALS = {
  comet: { name: 'Comet Lance', text: 'Vorstoß durch alles, bricht Panzer', fund: true }, feathers: { name: 'Thousand Feathers', text: '24 Stahlfedern suchen ihre Ziele', fund: true }, oath: { name: 'Oathbreaker', text: 'Drei Risse laufen durch den Boden', fund: true },
  aurora: { name: 'Aurora Slash', text: 'Weite Klingenbahn nach vorn' }, bastion: { name: 'Bastion Wings', text: 'Flügel zu, Druckwelle ringsum' },
  sternfall: { name: 'Sternfall', text: 'Aufsteigen, Klingenregen, Einschlag', fund: true },
  roar: { name: 'Lion’s Roar', text: 'Brüllen wirft Gegner aus dem Stand' }, gravity: { name: 'Gravity Mark', text: 'Zieht Gegner zusammen' }, orbital: { name: 'Orbital Judgment', text: 'Sturz aus der Höhe' },
};
// L = leichter Hieb, S = schwerer Hieb, D = Ausweichen davor. Grundketten laufen endlos weiter,
// Techniken greifen, sobald das Ende der Eingabefolge passt (die längste gewinnt).
// Welcher Hieb auf welche Folge kommt, steht in kombo.js, die Bewegungen in blender/kampf_daten.py.
// Techniken und Künste nutzen dieselben neuen Bewegungen
const CLIP = { vorstoss: 'stich', durchstoss: 'stich', thrust: 'stich', slash1: 'hieb1', kreuz1: 'hieb1', slash2: 'hieb2', kreuz2: 'hieb2', rueckhand: 'hieb2', halbmond: 'hieb3', halbmond2: 'hieb4', slash3: 'wucht1', ueberkopf: 'wucht1', aufwaerts: 'wucht3', schraube: 'lade1' };
// Einschlag im Boden: [Radius des Kraters, Stärke]
/** Wege der Klingenspitze, im Spiel gemessen: Reichweite, tiefster und höchster Punkt über Solaris' Füßen */
const gl2 = x => x * x * (3 - 2 * x);
/** Haltung der Beine bei Angriffen in der Luft: Ausholen, Treffer, Ausschwung. Werte siehe F.schwebe */
const LUFTART = {
  schnitt: [[14, -4, 42, -40, 62, 5, 40], [-8, 34, 14, -38, 16, 7, 46], [-2, 16, 26, -34, 44, 6, 42]],   // Bogen spannen, Schere, ausschwingen
  hoch: [[-10, 38, 58, -22, 30, 6, 30], [12, 2, 6, -30, 24, 5, 52], [16, -8, 14, -36, 44, 5, 50]],        // aus der Hocke der Klinge nach strecken
  spalt: [[24, -26, 74, -44, 84, 8, 48], [-22, 40, 10, 14, 16, 10, 30], [-12, 28, 22, -8, 30, 9, 34]],     // ganzer Körper als Bogen, dann peitschen beide Beine nach vorn
  stich: [[4, 12, 48, -30, 62, 5, 40], [26, -34, 8, -52, 12, 4, 56], [20, -26, 18, -46, 28, 5, 52]],       // langgestreckt wie ein Speer
  kreisel: [[4, 6, 20, -10, 70, 6, 44], [2, 4, 6, 18, 84, 14, 50], [2, 2, 10, 6, 60, 10, 46]],             // ein Bein lang als Achse, das andere angezogen
  sturz: [[26, -30, 70, -46, 88, 8, 50], [18, -22, 40, -48, 56, 7, 54], [-6, 26, 30, -24, 44, 9, 30]] };
/** Beine im Flug: Gleiten, ausgeholt (Schwingen oben), durchgezogen (Schwingen unten). Werte wie LUFTART */
const FLUG = [[16, -8, 12, -24, 20, 4, 54], [6, 24, 54, -2, 62, 7, 42], [20, -12, 10, -26, 16, 4, 58]];
const luftart = c => /^(ferse|doppelsalto|mondfall|muehle|rueckwirbel|lade[123]|kzug|kwurf|halten\d?|stille|satz)$/.test(c) ? null : c === 'fallbeil' ? 'sturz' : /^(stich|stiche|vorstoss|thrust|durchstoss|schraube|ramme|voll1)$/.test(c) ? 'stich' : /^(wirbel|spin|orkan|kehr|hieb3)$/.test(c) ? 'kreisel' : /^(ueberkopf|axt|wucht4|hieb5|slash3|voll2|exec|kreuzstern)$/.test(c) ? 'spalt' : /^(aufwaerts|wucht3|hieb4)$/.test(c) ? 'hoch' : 'schnitt', lh = Array(7).fill(0);
const KLINGE = { axt: [2.4, -.3, 3.4], doppelsalto: [2.5, -.7, 4.6], ferse: [1.9, .5, 1.8], hieb1: [2.1, .4, 2.7], hieb2: [2, .2, 2.9], hieb3: [2.1, .3, 1.5], hieb4: [2, .5, 2.6], kehr: [2.2, .1, 3.1], kreuzstern: [3, 0, 2.9], lade1: [2.6, 1, 2.9], lade3: [2.3, -.7, 5.4], luft1: [1.9, .3, 2.5], luft2: [1.9, .3, 2.7], mondfall: [2.4, -.6, 5.7], muehle: [2.2, -.1, 2.9], orkan: [2.5, .2, 2.6], ramme: [2.5, .8, 1.6], rueckwirbel: [2.3, .9, 2], sense: [2.1, -.1, 1.5], stich: [2.4, .9, 1.5], stiche: [2.5, .9, 1.5], stille: [2.5, .4, 1.8], wirbel: [2.1, .8, 1.5], wucht1: [2.3, -.3, 2.8], wucht2: [2.1, .4, 1.8], wucht3: [2.1, -.4, 4], wucht4: [2.4, -.7, 4.3], lade2: [2.3, .1, 5.1], hieb5: [2.2, -.3, 3.1], knauf: [1.7, .8, 1.9], sweep: [2, .3, 1.5], durchstoss: [2.4, .9, 1.5], aufwaerts: [2.1, -.4, 4], schraube: [2.5, .9, 2.9], halbmond: [2.2, .3, 1.5], halbmond2: [2.2, .3, 1.5], fallbeil: [2.2, -.1, 3.5], konter: [2, .9, 1.9] }, STAHL = [2.3, 0, 2.7];
const EINSCHLAG = { axt: [2, .6], doppelsalto: [3.4, .95], mondfall: [4.2, 1.15], hieb5: [2.4, .75], wucht1: [1.7, .5], wucht4: [4, 1.1], lade3: [6.2, 1.4] };
/** "bewegung:schaden!>*" in Hiebe zerlegen */
const lies = seq => seq.split(' ').map(x => { const [, n, d, z] = x.match(/^(\w+):(\d+)(.*)$/); return { n, s: +d, schwer: z.includes('!'), heb: z.includes('^') ? 10 : 0, weit: z.includes('>') ? 7 : 0, spalt: z.includes('*'), naechster: z.includes('~') }; });
/** Gemeinsame Pause der Kampfkünste, in Sekunden: nie zwei direkt hintereinander */
export const SPERRE = 4;
/** So hoch tragen die Schwingen: knapp über die höchste Etage */
const DECKE = 24;
const AUSWEICH = { schritt: [.2, 14.7, .34, .24], rolle: [.5, 9.3, .72, .48], luft: [.34, 18.5, .5, .34] }, KUGEL = [6, 122, 128, 112, 134, 9, 24], glatt = x => (x = klemm(x, 0, 1)) * x * (3 - 2 * x);   // Ausweichen: Dauer, Spitzentempo, Pause bis zum nächsten, unverwundbar. Einmal tippen: kurzer Schritt. Doppelt tippen: Rolle, doppelt so weit
/** Zeitverlauf eines schweren Hiebs: langsam ausholen, dann bricht der Schlag los und schwingt träge aus. Liefert das Tempo bei Fortschritt u */
const gang = (m, u) => { if (!m.lahm) return 1; const h = m.hits[0]; return u < h ? m.lahm + (1.5 - m.lahm) * glatt((u / h - .52) / .26) : 1.5 - .78 * glatt((u - h) / .1); };
const dauer = (m, bis) => { let t = 0; for (let i = 0; i < 48; i++) t += bis / 48 * m.d / gang(m, (i + .5) / 48 * bis); return t; };
export const LADEN = [.38, .88, 1.45];   // Sekunden bis Ladestufe 1, 2, 3
const LADUNG = [null, { n: 'lade1', s: 78, r: 4, w: 1.1, weit: 9, bruch: 40, name: 'Stahlschraube' }, { n: 'lade2', s: 168, r: 4.8, w: 3.2, bruch: 65, schwer: true, heb: 11.5, name: 'Klingensäule' }, { n: 'lade3', s: 310, r: 7.2, w: 3.2, bruch: 100, panzer: 1.6, schwer: true, spalt: true, name: 'Sternensturz' }];
export function baueHeld({ scene, FX, ton, welt, schwert, fluegel }) {
  const F = baueFigur('solaris'); scene.add(F.root);
  F.halte('handR', schwert.gruppe); const fl = fluegel(F); const spur = FX.spur(18);
  /** gabe: erlernte Schwingen: gleiten, doppel, aufwind, fliegen. flugK: Flugkraft 0 bis 1, meister: Meisterungen aus Sternstahl */
  const H = { gabe: new Set(), meister: new Set(), stern: 0, flugK: 1, fliegt: false, flugWill: false, rutschT: 0, nachlauf: [], F, pos: F.root.position, v: V(), blick: Math.PI, hp: 100, hpMax: 100, en: 0, stufe: 1, xp: 0, material: 0, klinge: 0, ahnen: 0, ahnenFrei: 0, ahnenZeit: 0, rest: 0, folge: '', hitze: 0, ueberhitzt: 0, schild: 0, boden: true, spruenge: 0, dash: 0, dashD: .2, dashP: 14.7, dashArt: '', tippT: 0, rollK: 0, dashPause: 0, sicher: 0, move: null, lade: 0, kette: '', kettenNr: 0, comboZeit: 0, letzte: '', letzteZeit: 0, schwerWunsch: 0, punkte: 1, kann: new Set([...TECHNIK.filter(t => !t.preis).map(t => t.id), ...FREI]), wunsch: null, tot: false, starr: 0, slots: ['aurora', 'roar'], gleitet: false, wind: null, treffer: null, zaehler: 0, zaehlerZeit: 0, parade: 0, paradePause: 0, paradeMued: 0, dashMued: 0, konter: 0, konterZiel: null, luftKette: '', kunst: ['klingensturm', null], kunstKann: new Set(['klingensturm']), kunstPause: {}, ruhm: 0, wut: 0, sperre: 0, satz: 0, absprung: 0, landung: 0, flugT: 0, haut: 0, spiegel: 0, zorn: 0, zeit: 0, haltPause: 0, waffen: [], waffeNr: 0, mun: 100, takt: 0, zeigt: 0, trefferNr: 0, reihe: [], krit: 0, opfer: null, riese: null, luft: 0 };
  H.schadenMal = () => STUFEN[H.ahnen].schaden * (1 + (H.stufe - 1) * .08) * (1 + H.klinge * .14) * (H.folge === 'schwer' || H.folge === 'schwach' ? .75 : 1) * (H.zorn > 0 ? 1.4 : 1) * (H.eifer > 0 ? 1.3 : 1) * (1 + H.wert('schaden')) * (H.hat('trotz') && H.hp < H.hpMax / 3 ? 1.6 : 1) * (H.hat('rausch') ? 1 + Math.min(40, H.zaehler) * .012 : 1);
  H.items = []; H.trag = { klinge: null, ruestung: null, amulett: null }; H.gegen = 0; H.eifer = 0; H.hiebNr = 0; H.specialKann = new Set(['aurora', 'roar']);
  /** Summe eines Werts über alle getragenen Fundstücke */
  H.wert = n => { let s = 0; for (const k in H.trag) if (H.trag[k]) s += item(H.trag[k])?.wert[n] || 0; return s; }; H.traegt = id => H.trag[item(id).platz] === id;
  H.lege = id => { const p = item(id).platz, vor = H.wert('hp'); H.trag[p] = H.trag[p] === id ? null : id; const d = H.wert('hp') - vor; H.hpMax += d; H.hp = klemm(H.hp + Math.max(0, d), 1, H.hpMax); };
  /** Ehre wächst mit ausgeteilten Treffern und lädt das erste Special, Wut mit eingesteckten und lädt das zweite */
  H.sammle = (was, n) => { const v = H[was]; H[was] = Math.min(100, v + n * (H.traegt('sternkarte') ? 1.4 : 1)); if (v < 100 && H[was] >= 100) H.beiVolleLeiste?.(was); };
  H.hat = id => H.kunst[0] === id || H.kunst[1] === id;
  const vor = V(), tip = V(), base = V(), z = V(); let id = 0; const bodenH = (x, z) => bodenBei(x, z, H.pos.y);
  const richtung = (a, o) => o.set(Math.sin(a), 0, Math.cos(a));
  const q0 = V(), UP = new THREE.Vector3(0, 1, 0), bahn = V(), altTip = V(), altPos = V();   // Weg der Klingenspitze im letzten Bild: Richtung der Schnittlinie
  const starte = (n, o = {}) => {
    const c = o.roh ? n : CLIP[n] || n, k = F.hatKampf(c), neu = k?.dur ? k : null, hits = neu ? (neu.hit.length ? neu.hit : [9]) : [MOVES[c].hit];
    H.move = { n, c, t: 0, d: (neu ? neu.dur : MOVES[c].dur) * (o.lang || 1), hits: o.mehr > 1 ? hits.slice(0, 1) : hits, nr: 0, hit: hits[0], cut: neu?.cut || .62, frei: neu?.frei, vor: neu?.vor, getroffen: false, id: ++id, ...o }; const m = H.move; H.dash = H.satz = 0;
    if (o.wucht) { let a = .14, b = 1.3; for (let i = 0; i < 9; i++) { m.lahm = (a + b) / 2; if (dauer(m, m.hit) > o.wucht) a = m.lahm; else b = m.lahm; } } else ton(o.schwer ? 'swingH' : 'swing');
    m.T = dauer(m, Math.min(1, m.hit));
    spur.art(o.schwer || wuchtig(c) || o.laden ? 1 : 0); if (neu?.frei && c !== 'lade1') fl.schlag();
  };
  // Ziel in Blickrichtung suchen: der Hieb zieht leicht zum Gegner
  const naechster = (r, winkel) => { let b = null, bd = 1e9; for (const g of H.gegner?.() || []) { if (g.tot) continue; z.copy(g.pos).sub(H.pos); z.y = 0; const d = z.length() - (g.r || .5); if (d > r) continue; const w = Math.abs(dreh(0, Math.atan2(z.x, z.z) - H.blick, 1)); if (w > winkel) continue; const s = d + w * 1.5; if (s < bd) { bd = s; b = g; } } return b; };
  H.naechster = naechster;
  H.nimm = (n, von, o = {}) => {
    if (H.tot || H.opfer || H.riese) return 'aus';
    if (H.dash > .06 && H.dashSchutz && o.g && !o.g.tot) { geisterschritt(o.g); return 'geist'; }     // im letzten Moment ausgewichen
    if ((H.parade > 0 || H.spiegel > 0) && o.art !== 'rot' && !o.boden) { parade(o.g, von); return 'parade'; }
    if (H.sicher > 0) return 'aus';
    const zorn = k => H.sammle('wut', k * (11 + 90 * n / H.hpMax));
    n *= 1 - H.wert('schutz'); if (von) { z.copy(von).sub(H.pos); z.y = 0; z.normalize(); }
    // Flügelschild schützt nur nach vorn
    const vorn = H.schild > 0 && von && z.dot(richtung(H.blick, vor)) > .15;
    if (vorn && o.art === 'rot') { n *= .5; H.schild = 0; H.hitze = 1; H.ueberhitzt = 3; ton('break'); FX.funken(tip.copy(H.pos).setY(H.pos.y + 1.4), 40, null, 9); H.beiHitze?.(); }
    else if (vorn) { H.hitze = Math.min(1, H.hitze + n / 160); zorn(.3); H.en = Math.min(100, H.en + 5); tip.copy(H.pos).addScaledVector(vor, 1).y += 1.4; FX.funken(tip, 26, vor, 8); FX.licht(tip, 0xffb060, 26, .14); FX.stoss(.35); fl.prall(Math.min(1.5, .6 + n / 40)); H.v.addScaledVector(vor, -5 - n * .06); ton('clash'); return 'schild'; }
    if (H.haut > 0) { zorn(.5); H.hp = Math.max(1, H.hp - n * .5); H.sicher = .5; FX.funken(tip.copy(H.pos).setY(H.pos.y + 1.3), 20, null, 6); ton('clash'); return 'treffer'; }
    if (H.hp - n <= 0 && H.hat('halt') && H.haltPause <= 0) { H.haltPause = 60; H.hp = Math.max(n + 1, n + H.hpMax * .2); FX.lupe = Math.max(FX.lupe, .8); ton('roar'); melde('Letzter Halt'); }
    if (H.traegt('kettenhemd') && H.gegen <= 0) { H.gegen = 4; FX.welle(H.pos, 6, .4); FX.staub(H.pos, 10, 1.4); H.treffer?.({ pos: H.pos, r: 5, rundum: true, schaden: 40 * H.schadenMal(), stoss: 12, schwer: true }); z.copy(von || H.pos).sub(H.pos).setY(0).normalize(); }
    // Mitten im Ausholen steht Solaris fest: leichte Treffer tun weh, brechen den schweren Hieb aber nicht ab
    if (H.move?.wucht && !H.move.nr && !H.move.getroffen && !o.schwer && H.hp > n) { zorn(1); H.hp -= n; H.sicher = .4; tip.copy(H.pos).y += 1.3; FX.funken(tip, 18, null, 6); FX.stoss(.3); ton('clash'); H.beiSchaden?.(n); return 'treffer'; }
    zorn(1); H.hp -= n; H.sicher = 1; H.move = null; H.danach = null; H.reihe.length = 0; H.lade = 0; H.zaehler = 0; FX.stoss(.6); FX.stopp(.07); ton('hurt'); H.starr = o.schwer ? .7 : .28; if (von) H.v.addScaledVector(z, o.schwer ? -13 : -5); if (o.schwer) H.v.y = 5; F.spiel('Hit_Chest', { einmal: true, fade: .05, neu: true }); H.beiSchaden?.(n);
    if (H.hp <= 0) { H.hp = 0; H.tot = true; H.setzeAhnen(0); F.spiel('Death01', { einmal: true, fade: .1 }); ton('lose'); H.beiTod?.(); } return 'treffer';
  };
  const melde = t => { tip.copy(H.pos).y += 2.5; H.beiMeldung?.(tip, t); };
  /** Perfekte Parade: Zeit stockt, der Angreifer steht offen, der nächste Hieb wird zum Konter */
  function parade(g, von) {
    H.parade = 0; H.paradePause = 0; H.paradeMued = 0; H.sicher = .5; H.konter = 1.1; H.konterZiel = g && !g.tot ? g : null; if (von) H.blick = Math.atan2(von.x - H.pos.x, von.z - H.pos.z);
    richtung(H.blick, vor); tip.copy(H.pos).addScaledVector(vor, .9).y += 1.45; FX.funken(tip, 70, null, 11); FX.funken(tip, 30, vor, 13); FX.licht(tip, 0xffd9a0, 22, .2); FX.stopp(.1); FX.lupe = Math.max(FX.lupe, .38); FX.stoss(.5); H.v.addScaledVector(vor, -4); ton('clash'); ton('parry'); anhaengen('P');
    if (H.meister.has('s1')) H.fern.feder(7, 1.5); H.move = null; starte('parade', { special: true, still: true }); H.gibEnergie(14); { const ab = H.traegt('taktgeber') ? 3.5 : 1.5; H.sammle('ruhm', 8); for (const k in H.kunstPause) H.kunstPause[k] -= ab; if (ab > 2) H.mun = Math.min(100, H.mun + 25); } H.zaehler++; H.zaehlerZeit = 3.4; melde('Parade'); H.beiParade?.();
  }
  /** Ausweichen im letzten Moment: Schritt hinter den Gegner */
  function geisterschritt(g) {
    z.set(Math.sin(g.blick), 0, Math.cos(g.blick)); const weit = g.r + (g.art === 'mech' ? 2.2 : 1.1); FX.staub(H.pos, 9, 1.1, 0x8d8378, .7); H.beiSchatten?.();
    H.pos.copy(g.pos).addScaledVector(z, -weit); H.pos.y = bodenH(H.pos.x, H.pos.z); welt.stoss(H.pos, .45); H.blick = Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z); H.v.set(0, 0, 0); H.dash = 0; H.sicher = .8; H.krit = 1.6; H.konter = 1.3; H.konterZiel = g; H.kette = '';
    FX.staub(H.pos, 7, .9, 0x8d8378, .7); FX.lupe = Math.max(FX.lupe, .7); FX.stopp(.05); ton('dodge'); ton('swingH'); H.gibEnergie(16); H.zaehler++; H.zaehlerZeit = 3.4; melde('Geisterschritt'); H.beiGeist?.();
  }
  let vollNr = 0;
  /** Vollstreckung an einem gebrochenen Gegner */
  H.vollstrecke = g => {
    const n = ['voll1', 'voll2', 'voll3'][vollNr++ % 3]; g.z = 'opfer'; g.t = 0; H.opfer = g; H.sicher = 2; H.dash = 0; H.lade = 0; H.zaehlerZeit = 5;
    z.copy(H.pos).sub(g.pos).setY(0); if (z.lengthSq() < .01) z.set(0, 0, 1); z.normalize(); H.pos.copy(g.pos).addScaledVector(z, 1.45 * Math.max(1, (g.gr || 1) * .95)); H.pos.y = bodenH(H.pos.x, H.pos.z); H.blick = Math.atan2(-z.x, -z.z); g.blick = H.blick + Math.PI; H.v.set(0, 0, 0); H.move = null; ton('riser'); starte(n, { special: true, still: true, nach: MOVES[n].dur * MOVES[n].hit });
    H.move.tu = () => { tip.copy(g.pos).y += 1.2; FX.schnitt(tip, z.set(Math.cos(H.blick), .9, -Math.sin(H.blick)), 1.4, STUFEN[H.ahnen].farbe); FX.schnitt(tip, z.set(Math.cos(H.blick), -.35, -Math.sin(H.blick)), 1.1, STUFEN[H.ahnen].farbe); FX.roentgen(tip, g.F); FX.wucht(tip, 1); FX.asche(tip, 30); g.blitzT = .16; FX.funken(tip, 90, null, 12); FX.licht(tip, STUFEN[H.ahnen].farbe ?? 0xffc080, 24, .25); FX.truemmer(tip, 14, .42, 0xa49a8c, 7); FX.stopp(.14); FX.lupe = Math.max(FX.lupe, .6); FX.stoss(.8); ton('hitH'); ton('break'); H.toete?.(g); if (H.traegt('trommelfell')) H.eifer = 6; H.gibEnergie(22); H.heile(H.hpMax * .08); H.zaehler += 2; H.zaehlerZeit = 4; };
    H.beiVoll?.(g);
  };
  /** Zerlegen: Solaris springt am gebrochenen Mech hoch und schlägt vier Mal in den Kern */
  H.zerlege = g => { H.riese = { g, t: 0, n: 0, von: H.pos.clone(), w: Math.atan2(H.pos.x - g.pos.x, H.pos.z - g.pos.z) }; g.zerlegt = true; H.move = null; H.dash = 0; H.lade = 0; H.v.set(0, 0, 0); ton('riser'); fl.schlag(); FX.staub(H.pos, 12, 1.6); H.beiVoll?.(g); };
  function riese(dt) {
    const Q = H.riese, g = Q.g; Q.t += dt; const h = g.hoehe * .5, r = g.r * .72 + .9; vor.set(Math.sin(Q.w), 0, Math.cos(Q.w)); z.copy(g.pos).addScaledVector(vor, r); z.y = g.pos.y + h; H.blick = Q.w + Math.PI; H.boden = false; H.sicher = 1;
    if (Q.t < .5) { const u = Q.t / .5, e = 1 - (1 - u) ** 2; H.pos.lerpVectors(Q.von, z, e); H.pos.y += Math.sin(u * Math.PI) * 2; }
    else if (Q.n < 4) { H.pos.lerp(z, .4); H.pos.y += Math.sin(Q.t * 9) * .03; if (Q.t > .5 + Q.n * .42 && !H.move) { const n = ['luft1', 'luft2', 'luft1', 'ueberkopf'][Q.n], ende = Q.n === 3; Q.n++; starte(n, { special: true, still: true, roh: true, nach: MOVES[n].dur * MOVES[n].hit, schwer: ende }); H.move.tu = () => { schwert.spitze.getWorldPosition(tip); FX.funken(tip, ende ? 160 : 60, vor, ende ? 17 : 11, 0xff8a40); FX.licht(tip, 0xff8a40, ende ? 240 : 90, .25); FX.truemmer(tip, ende ? 26 : 8, ende ? 2 : 1.1, 0x3c342c, 9); FX.stopp(ende ? .16 : .06); FX.stoss(ende ? 1.2 : .5); if (ende) FX.lupe = Math.max(FX.lupe, .5); ton('hitH'); ton('break'); H.stich?.(g, (ende ? 190 : 85) * H.schadenMal()); H.zaehler++; H.zaehlerZeit = 4; }; } }
    else if (!H.move) { H.riese = null; H.v.copy(vor).multiplyScalar(11); H.v.y = 7; H.spruenge = 1; F.spiel('Jump_Loop', { fade: .1 }); }
  }
  // Aussehen je Stufe (Tafel Ahnenstufen): Mähne silberweiß, Rüstung hell / dunkel / fast schwarz, leuchtende Augen
  const look = { silber: F.silber, ton: F.ton }, sollTon = new THREE.Color(1, 1, 1); let sollSilber = 0;
  const augenM = new THREE.MeshBasicMaterial({ color: 0xffffff }), augen = [-1, 1].map(e => { const a = new THREE.Mesh(new THREE.SphereGeometry(.0105, 10, 8), augenM); a.scale.set(1.2, .62, .5); a.position.set(e * .0495, .163, .127); a.visible = false; F.G.head.add(a); return a; });
  H.setzeLook = s => { sollSilber = s ? 1 : 0; sollTon.setRGB(...[[1, 1, 1], [1.5, 1.38, 1.15], [.72, .8, .95], [.34, .33, .4]][s]); F.ruest.envMapIntensity = [1.6, 2, 1.4, .9][s]; augen.forEach(a => { a.visible = s > 0; }); if (s) augenM.color.set(STUFEN[s].farbe).multiplyScalar(3); };
  H.lookLauf = dt => { const k = 1 - Math.exp(-dt * 5); look.silber.value += (sollSilber - look.silber.value) * k; look.ton.value.lerp(sollTon, k); };
  H.setzeAhnen = s => {
    const alt = H.ahnen; if (alt === s) return; H.ahnen = s; const S = STUFEN[s]; spur.farbe(S.farbe); schwert.stufe(s); fl.stufe(s); H.setzeLook?.(s);
    if (s > alt) { H.ahnenZeit = S.dauer; tip.copy(H.pos).y += 1.2; FX.licht(tip, S.farbe, 90, .7); FX.welle(H.pos, 6 + s * 2, .7, S.farbe, true); FX.staub(H.pos, 10, 1.6); FX.glut(H.pos, 1.6, 50, S.farbe); FX.stoss(.7); FX.stopp(.12); ton('ult'); H.beiAhnen?.(s); }
    else if (s === 0) { H.folge = H.tot ? '' : STUFEN[alt].danach; H.rest = { muede: 5, schwer: 7, schwach: 10 }[H.folge] || 0; H.beiAhnen?.(0, H.folge); }
  };
  H.gibEnergie = n => { if (H.ahnen < 3) H.en = Math.min(100, H.en + n); };
  H.heile = n => { H.hp = Math.min(H.hpMax, H.hp + n * (1 + H.wert('heil'))); };
  H.gibXp = n => { H.xp += n; H.beiXp?.(n); let auf = false; while (H.xp >= H.xpNaechste()) { H.xp -= H.xpNaechste(); H.stufe++; H.punkte++; H.hpMax += 15; H.hp = H.hpMax; auf = true; } if (auf) { FX.welle(H.pos, 3.5, .6, 0xb09a80); ton('level'); H.beiStufe?.(H.stufe); } };
  H.xpNaechste = () => 110 + (H.stufe - 1) * 80;
  function special(n, was) {
    if (!H.gabe.has(was === 'wut' ? 'wut' : 'ehre')) return;
    if (!n) return H.beiLeerPlatz?.();
    if (H.move?.special || H.starr > 0) return; if (H[was] < 100) return H.beiNichtVoll?.(was, H[was]); H[was] = 0; H.sicher = Math.max(H.sicher, .5);
    const kette = Math.max(H.comboZeit > 0 ? lauf().length : 0, H.letzteZeit > 0 ? 5 : 0), farbe = STUFEN[H.ahnen].farbe, m = H.schadenMal() * 1.5 * (kette > 2 ? 1.4 : 1); if (kette > 2) melde('Kombo + Special');    // in Normalform nur Druck, Staub, Funken
    const kreis = (r, n, o) => H.treffer?.({ pos: H.pos, r, schaden: n * m, rundum: true, ...o });
    if (n === 'roar') { starte('halten', { special: true, lang: .7 }); H.move.nach = .35; H.move.tu = () => { FX.welle(H.pos, 11, .6, farbe ?? 0xb09a80, farbe != null); FX.staub(H.pos, 16, 2.4); FX.stoss(.9); ton('roar'); kreis(10, 46, { taumel: 2.4, stoss: 9, bruch: 30 }); }; }
    if (n === 'aurora') { starte('sweep', { special: true, schwer: true, lang: 1.25 }); H.move.nach = .42; H.move.tu = () => { richtung(H.blick, vor); for (let i = 1; i < 7; i++) { z.copy(H.pos).addScaledVector(vor, i * 1.7); z.y = bodenH(z.x, z.z) + .2; FX.staub(z, 3, .7 + i * .12); if (farbe != null) FX.glut(z, 1 + i * .2, 8, farbe); FX.funken(z, 6, vor, 8, farbe ?? 0xffb060); } FX.stoss(.6); ton('swingH'); H.treffer?.({ pos: H.pos, r: 11.5, winkel: .5, schaden: 115 * m, stoss: 7, schwer: true }); }; }
    if (n === 'bastion') { H.schildZwang = .55; starte('schild', { special: true, lang: .8 }); H.move.nach = .5; H.move.tu = () => { FX.welle(H.pos, 7.5, .5, farbe ?? 0xb09a80, farbe != null); FX.staub(H.pos, 14, 1.8); tip.copy(H.pos).y += 1; FX.funken(tip, 60, null, 11, farbe ?? 0xffb060); FX.stoss(.8); ton('slam'); kreis(6.5, 80, { stoss: 13, schwer: true }); H.sicher = 1.2; }; }
    if (n === 'gravity') { starte('halten', { special: true, lang: .9 }); H.move.nach = .3; H.move.tu = () => { ton('zap'); richtung(H.blick, vor); z.copy(H.pos).addScaledVector(vor, 5); FX.welle(z, 7, .5, farbe ?? 0x6a5f55, farbe != null); H.treffer?.({ pos: z.clone(), r: 9, hoch: 5, schaden: 45 * m, rundum: true, zieh: 11, taumel: 1.8, bruch: 25 }); }; }
    // Fundstücke: Lanze im Vorstoß, Federwolke, dreifacher Bodenriss
    if (n === 'comet') { starte('schraube', { special: true, schwer: true, lang: 1.3 }); H.sicher = 1; H.move.nach = .3; const von = H.pos.clone(); H.move.tu = () => { richtung(H.blick, vor); const a = vor.clone(); H.move.zug = .34; H.move.zx = a.x * 42; H.move.zz = a.z * 42; FX.stoss(.9); FX.staub(H.pos, 16, 2); ton('slam'); ton('swingH'); let i = 0; const schon = {}; const lauf = () => { H.treffer?.({ pos: H.pos, r: 3.2, hoch: 9, rundum: true, schaden: 120 * m, schwer: true, bruch: 70, panzer: 2.4, stoss: 5, einmal: schon }); FX.funken(H.pos.clone().setY(H.pos.y + 1), 26, a, 12, farbe ?? 0xffb060); FX.staub(H.pos, 4, 1.3); if (++i < 7) H.nachlauf.push([.055, lauf]); }; lauf(); }; }
    if (n === 'feathers') { starte('halten', { special: true, lang: .8 }); H.move.nach = .25; H.move.tu = () => { fl.schlag(); ton('riser'); FX.staub(H.pos, 14, 1.8); let i = 0; const wurf = () => { H.fern.wolke(4, 24); ton('throw'); if (++i < 6) H.nachlauf.push([.11, wurf]); }; wurf(); }; }
    if (n === 'oath') { starte('fallbeil', { special: true, schwer: true, lang: 1.3 }); H.sicher = 1; H.move.nach = .45; H.move.tu = () => { FX.stoss(1.3); FX.stopp(.12); FX.welle(H.pos, 8, .6, farbe ?? 0xb09a80, farbe != null); ton('slam'); ton('break'); kreis(5, 90, { schwer: true, stoss: 6, bruch: 60 }); for (const w of [-.42, 0, .42]) H.fern.riss(H.pos.clone(), new THREE.Vector3(Math.sin(H.blick + w), 0, Math.cos(H.blick + w)), 18, 75 * m); }; }
    if (n === 'sternfall') { H.v.y = 19; H.boden = false; H.sturz = 4; H.sicher = Math.max(H.sicher, 1.4); ton('riser'); fl.schlag(); FX.staub(H.pos, 18, 2); starte('halten', { special: true, lang: 1.4 }); H.nachlauf.push([.4, () => { H.fern.regen(78 * m); ton('swingH'); }], [.7, () => { H.fern.regen(78 * m); fl.schlag(); }]); }
    if (n === 'orbital') { H.v.y = 15; H.boden = false; H.sturz = 3.4; ton('riser'); starte('halten', { special: true, lang: 1.2 }); }
  }
  function schlagTreffer(m0) {
    const letzter = m0.nr >= m0.hits.length - 1, m = m0.hits.length < 2 ? m0 : { ...m0, schaden: m0.schaden / m0.hits.length, schwer: letzter && m0.schwer, stoss: letzter ? m0.stoss : .6, bruch: m0.bruch && m0.bruch / m0.hits.length, heb: letzter && m0.schwer ? 0 : m0.heb }, wumms = EINSCHLAG[m.c];
    const krit = H.krit > 0; H.krit = 0; if (m.weit) { richtung(H.blick, vor); FX.staub(H.pos, 8, 1.1); }
    const S = STUFEN[H.ahnen], r = m.r * (1 + (S.klinge - 1) * .8), n = H.treffer?.({ pos: H.pos, r, klinge: (k => [k[0] * (1 + (S.klinge - 1) * .8), k[1], k[2] * (1 + (S.klinge - 1) * .4)])(KLINGE[m.c] || STAHL), bebt: !!wumms && letzter && H.boden, winkel: m.w, schaden: m.schaden * (krit ? 1.8 : 1) * (H.boden ? 1 : 1 + H.wert('luft')) * H.schadenMal(), stoss: m.stoss || 3, schwer: m.schwer, wucht: m.wucht, richtung: H.blick, heb: m.heb, luft: !H.boden && !m.heb, krit, leise: !letzter, bruch: m.bruch, panzer: m.panzer, schnitt: bahn.lengthSq() > .0004 ? bahn : vor.set(Math.cos(H.blick), .25, -Math.sin(H.blick)), farbe: S.farbe }) || 0;
    if (H.traegt('irianstein') && ++H.hiebNr % 4 === 0) { richtung(H.blick, vor); for (let i = 1; i < 6; i++) { z.copy(H.pos).addScaledVector(vor, i * 1.7); z.y = bodenH(z.x, z.z) + .3; FX.staub(z, 2, .8); FX.funken(z, 8, vor, 9); } ton('swingH'); H.treffer?.({ pos: H.pos, r: 9, winkel: .4, richtung: H.blick, schaden: 45 * H.schadenMal(), stoss: 3 }); }
    if (letzter && (m.schwer || m.wucht) && !m0.echo && !H.riese) { if (H.meister.has('k1')) H.fern.schneide(); if (n && H.meister.has('k2')) { const o = { pos: H.pos, r: m.r, winkel: m.w, richtung: H.blick, schaden: m.schaden * .45 * H.schadenMal(), stoss: 2, bruch: 10 }; H.nachlauf.push([.2, () => { FX.schnitt(q0.copy(H.pos).addScaledVector(richtung(o.richtung, vor), 1.8).setY(H.pos.y + 1.2), z.set(-Math.cos(o.richtung), .5, Math.sin(o.richtung)), 1.2, STUFEN[H.ahnen].farbe); ton('swing'); H.treffer?.(o); }]); } }
    if (n && H.nachsatz) H.v.y = Math.min(H.v.y, 3.2);   // auf Höhe des Gegners bleiben
    if (m.laden && H.traegt('hammerkopf')) { FX.welle(H.pos, 6 + m.laden, .5); FX.staub(H.pos, 12, 1.6); FX.stoss(.7); H.treffer?.({ pos: H.pos, r: 4 + m.laden, rundum: true, schaden: 22 * m.laden * H.schadenMal(), stoss: 8, schwer: true }); }
    schwert.spitze.getWorldPosition(tip);
    if (wumms && letzter && H.boden) {
      const [kr, st] = wumms; richtung(H.blick, vor); z.copy(H.pos).addScaledVector(vor, 1.7); z.y = bodenH(z.x, z.z); FX.krater(z, kr); FX.welle(z, kr * 1.9, .5); FX.staub(z, 5 + st * 12 | 0, .6 + st * .6, undefined, .55, 1.1 + st * 1.1); FX.truemmer(z, 6 + st * 18 | 0, .4 + st * .4, 0x5e5246, 5 + st * 4); FX.funken(z, 20 + st * 50 | 0, null, 7 + st * 5, S.farbe ?? 0xffb060); q0.copy(z).y += .9; FX.stern(q0, 1.4 + st * 1.5, UP, S.farbe); FX.splitter(q0, UP, 8 + st * 12 | 0, .8 + st * .5); FX.wucht(z, .12 + st * .26); FX.stoss(.3 + st * .75); FX.stopp(.05 + st * .07); ton('slam'); if (st > 1) ton('break');
      if (m.laden === 3) { FX.lupe = Math.max(FX.lupe, .25); for (const a of [-.5, 0, .5]) H.fern.riss(H.pos.clone(), new THREE.Vector3(Math.sin(H.blick + a), 0, Math.cos(H.blick + a)), 11, 26 * H.schadenMal()); }
    } else if (m.schwer || m.spalt) { richtung(H.blick, vor); z.copy(H.pos).addScaledVector(vor, 1.9); z.y = bodenH(z.x, z.z); if (H.boden) { FX.welle(z, m.schwer ? 5 : 2.6, .45); FX.staub(z, m.schwer ? 12 : 6, m.schwer ? 1.6 : .9); FX.funken(z, m.schwer ? 40 : 14, vor, m.schwer ? 11 : 7, S.farbe ?? 0xffb060); FX.stoss(m.schwer ? .7 : .3); ton('slam'); } }
    if (n) { H.trefferNr++; if (H.hat('nachhall') && H.trefferNr % 5 === 0) { FX.welle(H.pos, 5, .4); FX.staub(H.pos, 8, 1.4); H.treffer?.({ pos: H.pos, r: 4.6, rundum: true, schaden: 36 * H.schadenMal(), stoss: 5, bruch: 20 }); } if (H.hat('splitter') && m.schwer) { const g = naechster(5, 3.2); H.fern.splitter(H.pos, g, 34 * H.schadenMal()); } H.mun = Math.min(100, H.mun + 5 * Math.min(3, n) * (H.hat('sammler') ? 2 : 1)); FX.stopp(!letzter ? .02 : m.schwer ? .17 : m.wucht ? .13 : .06); if (letzter && !wumms && (m.schwer || wuchtig(m.c || '') || m.laden)) { const g = naechster(m.r + 1, 3.2); if (g) { q0.copy(g.pos).lerp(H.pos, .25).y += 1.25; FX.staub(q0, 3, .9, 0x9a8168, .45); } } H.sammle('ruhm', (m.schwer || m.wucht ? 7 : 3.5) * (n > 1 ? 1.4 : 1) / Math.max(m0.hits.length, m0.mehr0 || 1)); H.gibEnergie((m.schwer || m.wucht ? 10 : 5) * (n > 1 ? 1.5 : 1) / Math.max(m0.hits.length, m0.mehr0 || 1)); H.zaehler += n; H.zaehlerZeit = 3.2; if (m.mit && H.boden) { H.v.y = 10.6; H.boden = false; H.spruenge = 1; } if (!H.boden && !m.mit) H.v.y = Math.max(H.v.y, 2.6); }
  }
  const weite = g => Math.hypot(g.pos.x - H.pos.x, g.pos.z - H.pos.z) - (g.r || .5);
  const angreifer = () => { let b = null, bt = 1; for (const g of H.gegner?.() || []) if (!g.tot && g.z === 'schlag' && !g.getan && weite(g) < 7) { const q = (g.hieb ?? g.x?.warn ?? 1) - g.t; if (q < bt) { bt = q; b = g; } } return b; };
  /** Freifluss: der Stick zeigt auf den nächsten Gegner, Solaris überbrückt die Strecke */
  function ziel(w, r) { let b = null, bs = 1e9; for (const g of H.gegner?.() || []) { if (g.tot || g.unverwundbar || g.z === 'an') continue; const d = weite(g); if (d > r) continue; const a = Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z), u = Math.abs(dreh(0, a - (w ?? H.blick), 1)); if (w != null && u > 1.15) continue; const s = d * (w != null ? .45 : 1) + u * (w != null ? 4.5 : 1.3) - (g.z === 'gebrochen' ? 2.5 : 0) - (g.luft ? 1.5 : 0); if (s < bs) { bs = s; b = g; } } return b || (w != null ? ziel(null, 3.2) : null); }
  function schlage(g, m, weit, wa, st) {
    const { n, ...o } = m; const ax = H.v.x, az = H.v.z; starte(n, o); H.move.mehr0 = o.mehr; const T = Math.max(.05, H.move.T); let a = g ? Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z) : st > .2 ? wa : H.blick; H.blick = a; richtung(a, vor); const d = g ? klemm(weite(g) - 1.05, 0, weit) : .9; H.move.zug = H.move.z0 = T; { const s = H.boden ? 1 / 14 : 0, e = d > 3 ? d : Math.max(0, d - Math.max(0, ax * vor.x + az * vor.z) * s); H.move.ax = ax * (s && 1); H.move.az = az * (s && 1); H.move.zx = vor.x * e / T; H.move.zz = vor.z * e / T; } if (d > 3) { FX.staub(H.pos, 6, .9); H.beiSchatten?.(); H.sicher = Math.max(H.sicher, T * .8); }
    if (g && !H.boden) { const y = g.pos.y + (g.luft ? g.v.y * T - 7 * T * T : .45) - H.pos.y; H.v.y = klemm((y + 12 * T * T) / T, -15, 12); }   // in der Luft: auf Höhe des Gegners kommen
    else if (g?.luft && H.boden) {   // hochgeschleudert: Solaris springt nach, bis die Klinge ihn wirklich erreicht
      const y = g.pos.y + g.v.y * T - 7 * T * T - H.pos.y; if (y + .3 > (KLINGE[H.move.c] || STAHL)[2] - .4) { H.v.y = klemm((y - .5 + 12 * T * T) / T, 4, 15); H.boden = false; H.nachsatz = true; FX.staub(H.pos, 8, 1.1); fl.schlag(); }
    }
  }
  H.starte = (n, o) => starte(n, o); H.klingenspitze = o => schwert.spitze.getWorldPosition(o);
  H.lernbar = id => { const k = knoten(id), t = k || TECHNIK.find(x => x.id === id); return !!t && !H.kann.has(id) && H.punkte >= t.preis && (!k || (H.stufe >= k.stufe && (!k.eltern || k.eltern.length === 2 || H.kann.has(k.eltern)))); };
  H.lerne = id => { if (!H.lernbar(id)) return false; H.punkte -= (knoten(id) || TECHNIK.find(x => x.id === id)).preis; H.kann.add(id); return true; };
  const eile = () => STUFEN[H.ahnen].tempo * (1 + Math.min(12, H.zaehler) * .014);
  function anhaengen(k) { if (H.comboZeit <= 0) { H.kette = ''; H.kettenNr = 0; } H.kette = (H.kette + k).slice(-7); H.comboZeit = 1.35; }
  const lauf = () => H.kette.match(/[LS]*$/)[0].slice(-5), wuchtig = c => /^(wucht|kehr|sense|axt|ramme)/.test(c) || HIEB[c]?.k === 'F';
  function kettenEnde() { H.letzte = H.kette; H.letzteZeit = 1.1; H.kette = ''; H.kettenNr = 0; }
  const finde = (kette, luft) => { let T = null; const ganz = kette.match(/[DPCH]?[LS]*$/)[0]; for (const t of TECHNIK) if (!!t.luft === luft && H.kann.has(t.id) && (luft ? kette.endsWith(t.f) : ganz === t.f) && (!T || t.f.length > T.f.length)) T = t; return T; };
  /** Mehrere Hiebe am Stück. Jeder sucht sein Ziel neu, „nächster“ meidet bereits getroffene Gegner. */
  function folgeHiebe(seq, o = {}, rest = lies(seq), schon = new Set()) {
    const e = rest.shift(), w = o.weit || Math.max(5, e.weit); let g = null, b = 1e9;
    if (e.naechster) for (const x of H.gegner?.() || []) { if (x.tot || x.unverwundbar || x.z === 'an' || x.z === 'opfer') continue; const d = weite(x) + (schon.has(x) ? 30 : 0); if (d < b && weite(x) < w + 3) { b = d; g = x; } } else g = ziel(o.wa ?? null, w + 1); if (g) schon.add(g);
    schlage(g, { n: e.n, schaden: e.s, r: o.r || HIEB[e.n]?.r || (e.n.startsWith('halbmond') ? 4.6 : 3.7), w: e.n === 'wirbel' || e.spalt ? 3.2 : o.w || HIEB[e.n]?.w || (e.n.startsWith('halbmond') ? 2.1 : 1.5), schwer: e.schwer, spalt: e.spalt, heb: e.heb, stoss: rest.length ? 1.2 : 6, bruch: o.bruch || (e.schwer ? 34 : 16), panzer: o.panzer, wucht: o.wucht && (schon.erst ? e.schwer && o.wucht * .9 : o.wucht) || 0, dreht: e.n === 'wirbel', lang: (o.tempo || .86) / Math.sqrt(eile()), rest: rest.length ? () => folgeHiebe('', o, rest, schon) : null }, w, null, 0);
    schon.erst = true; H.sicher = Math.max(H.sicher, .12); if (e.n === 'stille') still(); if (o.tempo === 1) H.sicher = Math.max(H.sicher, H.move.d * .8); if (e.schwer && !H.move.wucht) ton('swingH'); H.comboZeit = 1.5;
  }
  /** Stiller Schnitt: Solaris sammelt sich, erst mit dem Schnitt schießt er hindurch */
  function still() { const m = H.move; m.zp = 14; m.durch = true; m.nochmal = false; H.sicher = Math.max(H.sicher, m.hit * m.d + .2); FX.lupe = Math.max(FX.lupe, .22); ton('riser'); }
  /** Ein Hieb der Kette: 'L' oder 'S'. Techniken gehen vor, sonst läuft die Grundkette weiter. */
  function hieb(k, wa, st) {
    const g = ziel(st > .2 ? wa : null, k === 'L' ? 10.5 : 8), fern = g && weite(g) > 3.4;
    if (g && H.boden && g.z === 'gebrochen') return H.vollstrecke(g);
    if (g && g.art === 'mech' && g.z === 'taumel' && !g.zerlegt && H.boden && weite(g) < 5) return H.zerlege(g);
    const himmel = H.comboZeit > 0 && lauf() === 'LLSL' && offen(H.kann, 'LLSL' + k);   // Himmelsschnitt trägt beide hoch, das Finale folgt noch in der Luft
    if (!H.boden && !himmel && !(H.nachsatz && H.comboZeit > 0)) {
      const tief = g && weite(g) < 7 && g.pos.y < H.pos.y - .3; H.luftKette = (H.luftKette + k).slice(-4); const L = finde(H.luftKette, true);
      if (k === 'S') { const jagt = H.flogT > 0 && H.meister.has('f2'); H.v.y = -6; H.sturz = Math.max(L?.sturz || 1, jagt ? 2.8 : 0); if (jagt) { melde('Sturzflug'); fl.schlag(); } H.luftKette = ''; starte('fallbeil', { special: true, still: true, lang: .9, roh: true }); if (L) { melde(L.name); H.beiTechnik?.(L); } ton('swingH'); return; }
      if (L) { melde(L.name); H.beiTechnik?.(L); H.luftKette = ''; schlage(g && weite(g) < 7 ? g : null, { n: L.n, schaden: L.s, r: L.r, w: L.w, mehr: L.mehr, stoss: 1, dreht: true, lang: 1 }, 5, wa, st); if (!tief) H.v.y = Math.max(H.v.y, 4); return; }
      H.luft ^= 1; schlage(g && weite(g) < 7 ? g : null, { n: H.luft ? 'luft1' : 'luft2', schaden: 24, r: 3.2, w: 1.5, stoss: 1.5, lang: 1 / eile() }, 5, wa, st); if (!tief) H.v.y = Math.max(H.v.y, 2.2); return;
    }
    anhaengen(k); if (!offen(H.kann, lauf())) H.kette = k; const T = finde(H.kette, false), schwer = k === 'S', wucht = schwer ? (lauf().length > 1 ? .46 : .52) / Math.sqrt(eile()) : 0, voll = lauf().length > 4 || lauf() === 'SSSS' || (T?.ende && /[DPCH]/.test(T.f));
    if (T?.seq) { melde(T.name); H.beiTechnik?.(T); folgeHiebe(schwer ? T.seq.replace(/:(\d+)/g, (_, x) => ':' + Math.round(x * 1.2)) : T.seq, { wucht: schwer && .44 / Math.sqrt(eile()), bruch: T.bruch, panzer: T.panzer, wa: st > .2 ? wa : null }); if (voll) kettenEnde(); return; }
    if (T) {
      schlage(g, { n: T.n, wucht, schaden: T.s * (wucht && !T.ende ? 1.3 : 1), r: T.r, w: T.w, heb: T.heb, mit: T.mit, schwer: T.schwer, spalt: T.spalt, stoss: T.heb ? .5 : T.schwer ? 7 : 3, bruch: T.bruch || (k === 'S' ? 30 : 18), panzer: T.panzer, lang: (T.lang || 1) / Math.sqrt(eile()), mehr: T.mehr, dreht: T.n === 'wirbel', weit: T.weit }, T.weit || 5, wa, st);
      if (T.weit) { H.move.durch = T.n === 'durchstoss'; H.sicher = Math.max(H.sicher, .3); } H.beiTechnik?.(T); melde(T.name); if (schwer && !wucht) ton('swingH'); if (voll) kettenEnde(); return;
    }
    const F = lauf(), K = kombo(F), ende = !!K.ende; let n = K.n; if (fern && F.length === 1 && k === 'L') n = 'stich';
    schlage(g, { n, wucht: ende ? 0 : wucht, schaden: K.s * (wucht && !ende ? 1.3 : 1), r: K.r, w: K.w, schwer: ende, heb: K.heb || 0, stoss: ende ? 7 : K.stoss || (k === 'S' ? 3 : 1.4), bruch: K.bruch || (k === 'S' ? 28 : ende ? 30 : 13), lang: 1 / eile() }, Math.max(9, K.weit || 0), wa, st);
    if (n === 'stich' && k === 'S') { H.move.durch = true; H.sicher = Math.max(H.sicher, .3); } if (n === 'stille') still();
    if (k === 'S' || ende) { if (ende) ton('swingH'); H.sicher = Math.max(H.sicher, ende ? .7 : .12); } if (ende) { melde(K.name); H.beiTechnik?.({ id: F, name: K.name }); kettenEnde(); }
  }
  /** Gehaltener schwerer Hieb: Stufe 1 = 120 %, 2 = 200 %, 3 = 250 % */
  function ladehieb(st0, wa, st) {
    const L = LADUNG[st0], g = ziel(st > .2 ? wa : null, 8), vorher = H.comboZeit > 0 ? lauf() : ''; anhaengen('C'); if (g && H.boden && g.z === 'gebrochen') return H.vollstrecke(g);
    const kost = SUPERPREIS[st0], sup = vorher.length > 1 && H.kann.has('X' + st0 + vorher.at(-1)); if (sup && H.en < kost) H.beiLeer?.(kost);
    if (sup && H.en >= kost) { H.en -= kost; const [name, seq] = SUPER[st0][vorher.at(-1)], mal = 1 + vorher.length * .08; H.letzte = H.kette; H.letzteZeit = 1.6; H.sicher = Math.max(H.sicher, .8); FX.lupe = Math.max(FX.lupe, .3); q0.copy(H.pos).y += 1; FX.tusche(q0, UP, .9 + st0 * .4, STUFEN[H.ahnen].farbe); FX.wucht(q0, .3 + st0 * .15); fl.schlag(); melde(name); H.beiTechnik?.({ id: 'X' + st0 + vorher.at(-1), name }); ton('roar'); folgeHiebe(seq.replace(/:(\d+)/g, (_, x) => ':' + Math.round(x * mal)), { bruch: 30 + st0 * 15, panzer: 1 + st0 * .3, wa: st > .2 ? wa : null, tempo: 1, r: 4.4 + st0 * .6, w: 3.2 }); return; }
    schlage(g, { n: L.n, schaden: L.s, r: L.r, w: L.w, stoss: 4 + st0 * 3, bruch: L.bruch, panzer: L.panzer, schwer: L.schwer, spalt: L.spalt, heb: L.heb, weit: L.weit, laden: st0 }, L.weit || 6, wa, st); if (st0 === 1) H.move.durch = true; H.sicher = Math.max(H.sicher, st0 === 1 ? .3 : H.move.hits.at(-1) * H.move.d + .15); if (st0 > 1) { FX.krater(H.pos, .8 + st0 * .5); fl.schlag(); ton('riser'); } if (st0 > 1) { q0.copy(H.pos).y += .5; FX.tusche(q0, UP, .7 + st0 * .5, STUFEN[H.ahnen].farbe); } richtung(H.blick, vor); FX.staub(H.pos, 5 + st0 * 4, .8 + st0 * .2, undefined, .5, 1 + st0 * .3); FX.stoss(.15 * st0); melde(L.name); ton('swingH');
  }
  /** Von unten gegen einen Steg: nicht hindurch. Fliegend gleitet Solaris an der Kante empor, auch wenn der Stick nach vorn zeigt */
  function unterSteg(dt) { for (const [x, zz, a, c, y] of STEGE) { const dx = H.pos.x - x, dz = H.pos.z - zz, ra = a + .7 - Math.abs(dx), rc = c + .7 - Math.abs(dz), l = y - H.pos.y, r = Math.min(ra, rc); if (r <= 0 || l < .85 || l > (a > 40 ? 7 : 19)) continue; if (l < 2.7 && r > .55) H.v.y = Math.min(H.v.y, 0); if (H.fliegt ? r < 1.6 || l < 3.4 : H.v.y > 0 && l < 2.8) { const s = Math.min(dt * 17, r + .02); if (ra < rc) H.pos.x += (Math.sign(dx) || 1) * s; else H.pos.z += (Math.sign(dz) || 1) * s; } } }
  H.update = (dt, I, kamW, spielbar) => {
    const S = STUFEN[H.ahnen]; H.sicher -= dt; H.dashPause -= dt; H.comboZeit -= dt; if (H.comboZeit <= 0) H.kette = ''; H.letzteZeit -= dt; H.starr -= dt; H.zaehlerZeit -= dt; if (H.zaehlerZeit <= 0) H.zaehler = 0;
    H.gegen -= dt; H.eifer -= dt; for (let i = H.nachlauf.length - 1; i >= 0; i--) { const n = H.nachlauf[i]; if ((n[0] -= dt) <= 0) { H.nachlauf.splice(i, 1); n[1](); } }
    for (const k of ['haut', 'spiegel', 'zorn', 'zeit', 'haltPause', 'flug']) if (H[k] > 0) H[k] -= dt; for (const k in H.kunstPause) H.kunstPause[k] -= dt; H.sperre -= dt; H.absprung -= dt; H.landung -= dt; if (H.dash <= 0) H.satz -= dt; if (H.zorn > 0 && Math.random() < dt * 14) { schwert.spitze.getWorldPosition(tip); FX.funken(tip, 2, null, 3); } if (H.spiegel > 0 && Math.random() < dt * 9) { schwert.spitze.getWorldPosition(tip); FX.funken(tip, 2, null, 2); }
    H.tippT -= dt; H.parade -= dt; H.paradePause -= dt; H.paradeMued -= dt; H.dashMued = Math.max(0, H.dashMued - dt); H.konter -= dt; H.krit -= dt; if (H.konter <= 0) H.konterZiel = null; if (H.opfer && !H.move) H.opfer = null;
    H.lookLauf(dt); if (H.rest > 0) { H.rest -= dt; if (H.rest <= 0) { H.folge = ''; H.beiAhnen?.(0, ''); } }
    if (H.ahnen) { H.ahnenZeit -= dt; if (H.ahnen === 3) H.hp = Math.max(1, H.hp - H.hpMax * .032 * dt); if (Math.random() < dt * 26) FX.glut(H.pos, 1, 2, S.farbe); if (H.ahnenZeit <= 0) H.setzeAhnen(0); }
    const frei = spielbar && !H.tot && H.starr <= 0 && !H.opfer && !H.riese && !H.haengt, neu = frei ? I.neu : {}, an = frei ? I.an : {};
    // Hitze des rechten Flügels: Schild und Flug heizen, danach Kühlpause
    if (H.ueberhitzt > 0) { H.ueberhitzt -= dt; H.hitze = Math.max(0, H.ueberhitzt / 3); if (Math.random() < dt * 9) { fl.gelenk.getWorldPosition(z); FX.staub(z, 1, .35, 0x8d8a86, .5); } } else if (H.schild <= 0 && !H.gleitet) H.hitze = Math.max(0, H.hitze - dt * .24);
    const ueber = () => { if (H.hitze >= 1 && H.ueberhitzt <= 0) { H.ueberhitzt = 3; H.schild = 0; H.gleitet = false; ton('break'); H.beiHitze?.(); } };
    if (H.schildZwang > 0) H.schildZwang -= dt; const will = ((an.schild && H.boden && !H.move) || H.schildZwang > 0) && H.ueberhitzt <= 0; H.schild = klemm(H.schild + (will ? dt * 9 : -dt * 7), 0, 1); if (!will && H.schild < .4) H.schild = Math.max(0, H.schild - dt * 6); if (will && !(H.schildZwang > 0)) H.hitze += dt / 3 / (1 + H.wert('fluegel')); ueber();
    // Bewegung
    const lx = frei ? I.x : 0, ly = frei ? I.y : 0, st = Math.hypot(lx, ly), wa = Math.atan2(-lx, ly) + kamW;   // kamW: Blickrichtung der Kamera
    // Parade: kurzes Fenster beim Antippen, gehalten wird daraus der Flügelschild
    if (neu.schild && H.paradePause <= 0 && H.dash <= 0) { H.parade = (H.hat('ruhigehand') ? .46 : .27) * (H.paradeMued > 0 ? .4 : 1); H.paradePause = .5; H.paradeMued = 1.1; if (H.move && !H.move.special) H.move = null; H.lade = 0; const g = angreifer(); if (g) H.blick = Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z); }
    const rolle = neu.dash && H.tippT > 0 && H.boden && H.dashArt === 'schritt'; if (neu.dash && (rolle || H.dashPause <= 0) && (!H.gleitet || H.fliegt)) { if (!H.boden && H.meister.has('f3')) { H.blick = st > .2 ? wa : H.blick; H.fern.feder(5, 1); } H.dashArt = rolle ? 'rolle' : H.boden ? 'schritt' : 'luft'; const [dauer, spitze, pause, schutz] = AUSWEICH[H.dashArt]; H.dash = H.dashD = dauer; H.dashP = spitze; H.dashPause = H.hat('federleicht') ? pause * .68 : pause; H.tippT = rolle ? 0 : .32; if (!rolle) anhaengen('D'); H.move = null; H.lade = 0; const a = st > .2 ? wa : H.blick; H.dashW = a; H.blick = a; H.dashV = klemm(H.v.x * Math.sin(a) + H.v.z * Math.cos(a), 0, 9); H.satz = rolle ? 0 : .14; H.dashSchutz = H.dashMued < 1.1; H.dashMued += H.boden ? .42 : .75; H.sicher = Math.max(H.sicher, H.dashSchutz ? schutz : .06); if (rolle) { ton('step'); FX.staub(H.pos, 8, 1.1); } FX.staub(H.pos, 5, .8); ton('dodge'); if (!H.boden) fl.schlag(); }
    let tempo = (an.schild && H.schild > .3 ? 2 : 6.6) * S.tempo * (H.folge === 'muede' ? .82 : H.folge === 'schwach' ? .7 : 1); if (H.lade > 0) tempo *= .35;
    if (H.move?.zug > 0 && H.move.special) { H.move.zug -= dt; H.v.x = H.move.zx; H.v.z = H.move.zz; if (H.move.zug <= 0) { H.v.x *= .1; H.v.z *= .1; } } else if (H.wurfT > 0 && !H.boden && !H.move && H.dash <= 0 && !H.gleitet) { H.wurfT -= dt; H.v.x = H.wurfX; H.v.z = H.wurfZ; } else if (H.flug > 0 && H.sturz) { H.v.x = H.flugX; H.v.z = H.flugZ; } else if (H.dash > 0) { const s = klemm(1 - (H.dash -= dt) / H.dashD, 0, 1), b = H.dashV + ((st > .2 ? tempo * st : 1.2) - H.dashV) * s, v = b + (H.dashP - b) * (s < .24 ? glatt(s / .24) : 1 - glatt((s - .24) / .76)); richtung(H.dashW, vor); H.v.x = vor.x * v; H.v.z = vor.z * v; }
    else if (H.move?.zug > 0) { const m = H.move, s = m.z0 ? 1 - m.zug / m.z0 : 0, q = !m.z0 ? 1 : m.zp ? (m.zp + 1) * s ** m.zp : m.wucht ? 12 * s * s * (1 - s) : 6 * s * (1 - s), r = m.z0 ? Math.exp(-14 * s * m.z0) : 0; m.zug -= dt; H.v.x = m.zx * q + (m.ax || 0) * r; H.v.z = m.zz * q + (m.az || 0) * r; if (m.zug <= 0) { m.z0 = 0; H.v.x = m.zx * .22; H.v.z = m.zz * .22; } }
    else if (H.move) { const k = Math.exp(-dt * 7); H.v.x *= k; H.v.z *= k; }
    else { const k = 1 - Math.exp(-dt * (H.boden ? 12 : 3.4)); richtung(wa, vor); H.v.x += (vor.x * st * tempo * (H.gleitet ? H.wind ? 1 : 1.75 : 1) - H.v.x) * k; H.v.z += (vor.z * st * tempo * (H.gleitet ? H.wind ? 1 : 1.75 : 1) - H.v.z) * k; if (st > .15 && H.schild < .3) H.blick = dreh(H.blick, wa, 1 - Math.exp(-dt * (H.gleitet ? 4 : 13))); else if (H.schild > .1) H.blick = dreh(H.blick, kamW, 1 - Math.exp(-dt * 12)); }
    // Sprung, Doppelsprung, Flug und Gleitflug. Fliegen: in der Luft noch einmal drücken und halten
    if (neu.sprung) H.flugWill = !H.boden && !(H.spruenge === 0 && H.flugT < .12); else if (!an.sprung || H.boden) H.flugWill = false;
    if (neu.sprung && !H.move?.special) { const max = 1 + H.gabe.has('doppel') + H.gabe.has('aufwind'), ab = H.boden || (H.spruenge === 0 && H.flugT < .12); if (!H.rutscht && (ab || Math.max(1, H.spruenge) < max)) { H.v.y = ab ? 9.4 : 9; H.spruenge = ab ? 1 : Math.max(1, H.spruenge) + 1; H.boden = false; H.move = null; FX.staub(H.pos, 4, .7); ton('swing'); F.spiel('Jump_Start', { einmal: true, fade: .06, tempo: 2.2, neu: true }); H.absprung = .3; if (H.spruenge > 1) { fl.schlag(); if (H.spruenge > 2) { FX.welle(H.pos, 2.6, .35); FX.staub(H.pos, 8, 1.1); } } } }
    const wars = H.gleitet; H.gleitet = H.gabe.has('gleiten') && !H.boden && !!an.sprung && H.v.y < (H.wind || H.fliegt ? 14 : H.spruenge > H.gabe.has('doppel') + H.gabe.has('aufwind') ? 1.5 : -1.5) && H.ueberhitzt <= 0 && !H.move && (H.spruenge > 0 || H.flugT > .12);
    H.fliegt = H.flugWill && H.gabe.has('fliegen') && !H.boden && H.flugK > 0 && !H.move && H.dash <= 0 && !H.sturz && H.ueberhitzt <= 0 && !H.wind && H.v.y < (H.fliegt ? 14 : 7.5); H.flogT = H.fliegt ? .5 : (H.flogT || 0) - dt; H.flugK = H.boden ? Math.min(1, H.flugK + dt * 1.1) : H.wind ? Math.min(1, H.flugK + dt * .5) : H.flugK;
    if (H.fliegt) { H.gleitet = true; H.hitze = Math.max(0, H.hitze - dt * .3); H.flugK = Math.max(0, H.flugK - dt / (3.2 * (H.meister.has('f1') ? 1.5 : 1) * (1 + H.wert('fluegel')))); const ab = fl.fliege(dt), zieht = fl.phase > .55, decke = klemm((DECKE - H.pos.y) * 2, -2, 7.4) * (H.pos.y < DECKE - 1 ? zieht ? 1.42 : .68 : 1); H.v.y += (decke - H.v.y) * (1 - Math.exp(-dt * (zieht ? 13 : 5)));   // jeder Abschlag reißt ihn hoch, beim Ausholen sinkt das Tempo
      if (ab) { const boden = bodenH(H.pos.x, H.pos.z), hoch = H.pos.y - boden; ton('fluegel'); for (const s of [1, -1]) { z.set(H.pos.x + Math.cos(H.blick) * s * 1.5, H.pos.y + .1, H.pos.z - Math.sin(H.blick) * s * 1.5); FX.staub(z, 2, .9, 0xb8aa94, .2); } if (hoch < 8) { const k = 1 - hoch / 8; FX.staub(z.copy(H.pos).setY(boden), 6 + 12 * k | 0, .9 + k, undefined, .28 + .3 * k, 1 + 1.4 * k); } if (hoch < 3) FX.stoss(.22); } if (!H.flugK) { H.flugWill = false; H.beiFlugLeer?.(); } }
    else if (H.gleitet) { if (!wars) ton('fluegel'); const w = H.wind; if (w) { H.hitze = Math.max(0, H.hitze - dt * .3); H.v.y += (klemm((w.oben - H.pos.y) * 1.6, -1.6, 7.5) - H.v.y) * (1 - Math.exp(-dt * 4)); if (st < .15) { H.v.x += (w.x - H.pos.x) * dt * 5; H.v.z += (w.z - H.pos.z) * dt * 5; } } else { H.hitze += dt / 3.2 / (1 + H.wert('fluegel')); H.v.y += (-1.6 - H.v.y) * (1 - Math.exp(-dt * 5)); ueber(); } } else H.v.y -= (H.sturz && H.v.y < 2 ? 70 : H.move && !H.boden && !H.sturz ? 13 : 24) * dt;
    // Leicht und schwer frei verkettbar; schwer gehalten lädt in drei Stufen
    for (const k of [neu.schlag && 'L', neu.charge && 'S']) if (k && H.reihe.length < 3) H.reihe.push(k); if (H.dash > 0 || H.starr > 0) H.reihe.length = Math.min(1, H.reihe.length); if (H.reihe.length && !(H.wunsch > 0) && !(H.schwerWunsch > 0)) { if (H.reihe.shift() === 'L') H.wunsch = .3; else H.schwerWunsch = .45; } if (H.move && (H.move.rest || H.move.mehr > 1 || !H.move.getroffen || (!H.move.special && (H.wunsch > 0 || H.schwerWunsch > 0) && H.move.t < H.move.d * H.move.cut))) H.comboZeit = Math.max(H.comboZeit, .7); else { H.wunsch -= dt; H.schwerWunsch -= dt; }
    const bereit = frei && !H.move && H.dash <= .1 && H.schild < .5;
    if (bereit && H.wunsch > 0) {
      H.wunsch = 0; H.lade = 0;
      if (H.konter > 0 && H.konterZiel && !H.konterZiel.tot && H.konterZiel.z !== 'gebrochen') { const g = H.konterZiel; H.konter = 0; H.konterZiel = null; anhaengen('L'); schlage(g, { n: 'konter', schaden: 62, r: 3.6, w: 1.3, stoss: 6, schwer: true, bruch: 60, lang: 1 / eile() }, 12); FX.lupe = Math.max(FX.lupe, .12); melde('Konter'); }
      else hieb('L', wa, st);
    } else if (bereit && an.charge && H.boden) {
      const v0 = H.lade; H.lade = Math.min(H.kann.has('lade3') ? 1.7 : LADEN[H.kann.has('lade2') ? 1 : 0] + .01, H.lade + dt * (1 + H.wert('laden')) * (lauf().length > 1 ? 1.2 : 1)); H.comboZeit = Math.max(H.comboZeit, .6); LADEN.forEach((s, i) => { if (v0 < s && H.lade >= s) { schwert.spitze.getWorldPosition(tip); FX.funken(tip, 12 + i * 14, null, 4 + i * 1.5); FX.licht(tip, 0xffc080, 4 + i * 4, .16); FX.stoss(.15 + i * .2); FX.welle(H.pos, 2 + i * 1.6, .35); FX.staub(H.pos, 5 + i * 5, .6 + i * .25, undefined, .5, 1.5 + i * .5); q0.copy(H.pos).y += 1; FX.wucht(q0, .12 + i * .16); if (i === 2) { FX.krater(H.pos, 1.5); FX.truemmer(H.pos, 12, .5, 0x8a7a66, 5); } ton(i === 2 ? 'break' : 'warn'); } });
      if (H.lade > .3 && Math.random() < dt * 22) { schwert.spitze.getWorldPosition(tip); tip.y = Math.max(tip.y - .1, bodenH(tip.x, tip.z) + .05); FX.funken(tip, 3, null, 3.5); } if (st > .2) H.blick = dreh(H.blick, wa, 1 - Math.exp(-dt * 8));
    } else if (bereit && (H.lade > 0 || H.schwerWunsch > 0)) { const s = LADEN.filter(x => H.lade >= x).length; H.lade = 0; H.schwerWunsch = 0; s ? ladehieb(s, wa, st) : hieb('S', wa, st); }
    H.ladeStufe = LADEN.filter(x => H.lade >= x).length; FX.aura(H.pos, H.lade > .12 ? Math.max(.35, H.ladeStufe) : 0, dt, S.farbe);
    if (frei && H.gabe.has('kunst')) for (const i of [0, 1]) if (neu['kunst' + (i + 1)] && (!H.move || H.move.getroffen) && !H.kuenste.start(i)) H.beiKunstLeer?.(i);
    if (frei && neu.wechsel) H.fern.wechsel(1); if (frei && neu.wechselz) H.fern.wechsel(-1);
    if (frei && H.waffen.length && H.dash <= 0 && H.schild < .4 && (neu.feuer || (an.feuer && H.fern.waffe().auto)) && (!H.move || (H.move.getroffen && !H.move.special && !H.move.rest))) { if (H.fern.schuss(kamW, I.neigung || 0)) { H.move = null; H.comboZeit = Math.max(H.comboZeit, .9); } }
    if (frei && neu.haken && (!H.move || (H.move.getroffen && !H.move.rest) || H.haken.an)) { const w = st > .2 ? wa : null; if (H.haken.los(w)) H.schild = 0; }
    if (neu.special1) special(H.slots[0], 'ruhm'); if (neu.special2) special(H.slots[1], 'wut');
    if (neu.ahnen && !H.move && H.en >= 100 && H.ahnen < H.ahnenFrei) { H.en = 0; H.setzeAhnen(H.ahnen + 1); }
    if (H.move) { const m = H.move, los = m.lahm && m.t < m.hits[0] * m.d * .6; m.t += dt * gang(m, m.t / m.d); if (los && m.t >= m.hits[0] * m.d * .6) { ton('swingH'); schwert.spitze.getWorldPosition(tip); FX.funken(tip, 10, null, 3); if (H.boden) FX.staub(H.pos, 4, .9); } if (m.tu && m.t >= m.nach) { m.tu(); m.tu = null; } if (!m.special && !m.getroffen && m.t >= m.hit * m.d) { m.getroffen = true; if (m.durch && m.nochmal) { const g = ziel(null, 10); if (g) H.blick = Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z); } m.nochmal = true; schlagTreffer(m); if (m.nr < m.hits.length - 1) { m.hit = m.hits[++m.nr]; m.getroffen = false; } if (m.mehr > 1) { m.mehr--; m.getroffen = false; m.hit += .17; } if (m.durch) { richtung(H.blick, vor); m.zug = .12; m.z0 = 0; m.zx = vor.x * 26; m.zz = vor.z * 26; } } const fertig = m.t >= m.d * (m.rest ? m.cut : 1); if (m.rest && fertig && m.getroffen && !(m.mehr > 1)) m.rest(); else if (m.t >= m.d * ((H.wunsch > 0 || H.schwerWunsch > 0 || an.charge) && m.getroffen && !(m.mehr > 1) ? m.cut : st > .4 && m.getroffen && !m.special && !(m.mehr > 1) ? Math.min(1, m.cut + .1) : 1)) { H.move = null; const d = H.danach; H.danach = null; d?.(); } }
    { const m = H.move, u = m && m.t / m.d; if (m?.vor && u > m.vor[0] && H.boden && !H.opfer) { richtung(H.blick, vor); H.pos.addScaledVector(vor, m.vor[1] * F.root.scale.y * dt * gang(m, u) / (m.d * (1 - m.vor[0]))); } }
    // Ort
    H.haken.update(dt); if (H.riese) riese(dt); else if (H.opfer || H.haengt) H.v.set(0, 0, 0); const x0 = H.pos.x, z0 = H.pos.z; H.pos.addScaledVector(H.v, H.riese ? 0 : dt); if (!H.boden && !H.riese) unterSteg(dt); if (!H.haengt) welt.stoss(H.pos, .45); if (!H.riese && !H.haengt) welt.wand?.(H.pos, x0, z0); if (!H.riese && H.v.y <= 3 && (H.boden || H.pos.y - hoehe(H.pos.x, H.pos.z) < .3) && welt.rutsch?.(H.pos, dt)) H.rutschT = .2; else H.rutschT -= dt; H.rutscht = H.rutschT > 0; const b = welt.boden(H.pos);
    if (H.riese || H.haengt) { H.boden = false; } else if ((H.pos.y <= b && !(H.nachsatz && H.v.y > 0)) || (H.boden && H.pos.y - b < .45 && H.v.y <= 0)) { H.nachsatz = false; if (!H.boden) { const hart = H.v.y < -9; FX.staub(H.pos, hart ? 9 : 4, hart ? 1.2 : .7); if (hart) FX.stoss(.25); if (H.flugT > .25 && !H.move && !H.sturz && Math.hypot(H.v.x, H.v.z) < 1.5) { H.landung = .3; F.spiel('Jump_Land', { einmal: true, fade: .06, tempo: 2.6, neu: true }); } ton('step'); H.luftKette = ''; if (H.sturz) { const kraft = H.sturz; H.sturz = 0; H.flug = 0; H.move = null; const c = STUFEN[H.ahnen].farbe; FX.welle(H.pos, 9, .6, c ?? 0xb09a80, c != null); FX.staub(H.pos, 20, 2.6); FX.truemmer(H.pos, 14, 1.2); FX.stoss(1.2); ton('slam'); H.treffer?.({ pos: H.pos, r: 3.4 + kraft * 1.9, schaden: 42 * kraft * H.schadenMal(), rundum: true, stoss: 11, schwer: true }); starte('ueberkopf', { special: true, lang: .7, roh: true }); H.move.t = .3; FX.krater(H.pos, 2.2 + kraft); q0.copy(H.pos).y += .9; FX.tusche(q0, UP, 1.6 + kraft * .5, c); FX.wucht(H.pos, .6); } } H.pos.y = b; H.v.y = 0; H.boden = true; H.spruenge = 0; } else H.boden = false; if (H.rutscht) H.spruenge = 9; H.flugT = H.boden ? 0 : H.flugT + dt;
    const wirbelt = (H.move?.dreht ? klemm((H.move.t / H.move.d - .16) / .66, 0, 1) * Math.PI * 2 * (H.move.lang > 1.3 ? 3 : 1) : 0);
    if (!H.fliegt) fl.ruhe();
    // Haltung
    const v2 = Math.hypot(H.v.x, H.v.z);
    if (H.dash <= 0 && st > .2) H.satz = 0; if (!H.tot && H.starr <= 0) { if (!H.boden) { if (H.absprung <= 0) F.spiel('Jump_Loop', { fade: .15 }); } else if (H.landung <= 0 || v2 > 1.5 || H.move) F.lauf(v2, dt); }
    F.update(dt); F.root.updateMatrixWorld(true); const A = { root: F.rig, B: F.B };
    // Eigene Animationen aus Blender. Die Schusshaltung bleibt über der Grundbewegung
    H.rollt = H.dash > 0 && H.dashArt === 'rolle' && !H.tot; { const u = 1 - H.dash / AUSWEICH.rolle[0], k = H.rollt ? gl2(klemm(u / .16, 0, 1)) * (1 - gl2(klemm((u - .7) / .3, 0, 1))) : 0; H.rollK = k; H.rollW = H.rollt ? 6.28318 * gl2(klemm(u / .92, 0, 1) * .8 + .1 * klemm(u / .92, 0, 1) * 2) : 0; if (H.rollt && u > .3 && u < .75 && Math.random() < dt * 34) FX.staub(H.pos, 2, .8); }
    let ks = null; if (!H.tot) { if (H.boden && H.dash <= 0) upright(A, 10 + Math.min(1, v2 / 6) * 16, 6 + Math.min(1, v2 / 6) * 6);
      if (H.haengt) ks = ['kzug', .5, 1]; else if (H.move) { const u = H.move.t / H.move.d; ks = [H.move.c, u, 1]; } else if (H.satz > 0) ks = ['satz', (H.dashD - Math.max(0, H.dash) + .14 - H.satz) / (H.dashD + .14), 1]; else if (H.lade > .05) ks = [['halten', 'halten', 'halten2', 'halten3'][H.ladeStufe], H.zeitK * 1.6 % 1, Math.min(1, H.lade * 6)]; else if (H.zeigt > 0 && H.waffen.length && H.takt > -.7) applyMove(A, 'schuss', .5, Math.min(1, H.zeigt * 5), null); else if (H.parade > 0) ks = ['parade', .3, 1]; else if (H.schild > .05) ks = ['schild', H.zeitK % 1, H.schild * .5]; if (H.rollt) ks = null; }
    H.zeitK = (H.zeitK || 0) + dt * .5; const ruhig = !H.tot && H.boden && H.dash <= 0 && H.starr <= 0 && H.kampf && v2 < .5 && !(H.zeigt > 0); H.wache = klemm((H.wache || 0) + (ruhig ? dt * 5 : -dt * 9), 0, 1);
    F.folge(); if (H.wache > 0) F.kampf('stand', H.zeitK * .8 % 1, H.wache); const luft = H.boden || H.riese ? 1 : .75, geht = ks && !H.move && ks[0] !== 'satz' && v2 > .5 ? 0 : 1;
    if (ks) F.kampf(ks[0], ks[1], ks[2], geht * luft); {   // in der Luft: eigene Beinarbeit statt des Stands vom Boden
      const m = H.move, A = m && !H.riese && !H.haengt && ks ? luftart(m.c) : null, an = A && !H.boden && !H.tot; if (an && m.id !== H.luftId) { H.luftId = m.id; H.luftBein = F.vornBein(m.c, m.hits[0] > 1 ? .4 : m.hits[0]); F.kampf(ks[0], ks[1], ks[2]); }
      H.schweb = klemm((H.schweb || 0) + (an ? dt * 11 : -dt * 8), 0, 1); if (an) { const u = m.t / m.d, h = m.hits.reduce((x, y) => Math.abs(y - u) < Math.abs(x - u) ? y : x), t = h > 1 ? .4 : h, P = LUFTART[A], v = u < t ? gl2(klemm(1 - (t - u) / .2, 0, 1)) : 1 + gl2(klemm((u - t - .06) / .26, 0, 1)), i = Math.min(1, v | 0), r = v - i; for (let j = 0; j < 7; j++) lh[j] = P[i][j] + (P[i + 1][j] - P[i][j]) * r; }
      if (H.schweb > 0 && ks && m) F.schwebe(lh, gl2(H.schweb), H.luftBein); }
    // Flug: gestreckt im Abschlag, beim Ausholen ziehen die Beine nach. Im Gleitflug lang nach hinten
    H.schwing = klemm((H.schwing || 0) + (H.gleitet && !ks ? dt * 5 : -dt * 7), 0, 1); if (H.schwing > 0 && !ks) { const k = gl2(H.schwing), a = fl.hub, hub = (fl.bahn(fl.phase - .1) * .5 + .5) * a, t = klemm(v2 / 11, 0, 1); for (let j = 0; j < 7; j++) lh[j] = FLUG[0][j] * (1 - a) + (FLUG[1][j] * hub + FLUG[2][j] * (1 - hub)) * a; lh[0] += 10 * t; F.schwebe(lh, k, 'L'); F.arme((-.1 + (hub - .5) * .75 * a) * k, .3 * t * k); }
    if (H.rollK > 0) { F.schwebe(KUGEL, H.rollK, 'L'); F.arme(-.5 * H.rollK, -.9 * H.rollK); }
    H.flugNeig = (H.flugNeig || 0) + ((H.gleitet && !ks ? klemm((v2 - 1.5) / 8, 0, 1) * (H.fliegt ? .5 : H.wind ? .35 : .86) + (fl.phase > .55 ? -.07 : .07) * fl.hub : 0) - (H.flugNeig || 0)) * (1 - Math.exp(-dt * 7));
    F.stand(b, H.boden && ks && H.move && !H.move.dreht && !H.move.frei && geht && ks[1] > .3 && ks[1] < .85); F.glatt(dt, (H.move ? 'm' + H.move.id : H.rollt ? 'rolle' : ks ? ks[0] : H.boden ? 'b' : 'l') + geht, H.move ? .15 : H.satz > 0 ? .12 : undefined);
    { const g = F.gelenke, m = H.move, mu = m ? m.t / m.d : 0, zw = H.wache > .3 || ks && !m; g.griff.L = H.gleitet ? 1 : m ? (m.dreht || m.frei ? .75 : .12) : zw ? 0 : H.boden ? (H.dash > 0 ? .7 : v2 > 5 ? .22 : .48) : .85; g.maul = H.starr > 0 ? .8 : m && (m.schwer || m.special) ? klemm(1 - Math.abs(mu - (m.hits?.[0] > 1 ? .4 : m.hits?.[0] ?? .4)) * 4, 0, 1) : m ? klemm(.45 - Math.abs(mu - (m.hits?.[0] ?? .4)) * 2, 0, .45) : H.lade > .05 ? .25 : 0; }
    F.schwer(dt, H.blick, H.v.x, H.v.z, { neig: H.tot || H.riese || H.dash > 0 ? 0 : H.move ? .35 : 1, extra: wirbelt, vorn: H.flugNeig, rolle: H.rollW, rund: H.rollK, w: H.move ? 26 : 17 }); F.root.updateMatrixWorld(true); fl.update(dt, H); schwert.spitze.getWorldPosition(tip); if (dt > .004) { bahn.copy(tip).sub(altTip).sub(z.copy(H.pos).sub(altPos)); if (bahn.lengthSq() > 9) bahn.set(0, 0, 0); } altTip.copy(tip); altPos.copy(H.pos); schwert.fuss.getWorldPosition(base); H.fern.update(dt, kamW); const mu = H.move ? H.move.t / H.move.d : 1; spur.schiebe(base, tip, !!H.move && mu > (H.move.lahm ? H.move.hits[0] * .6 : .1) && mu < Math.min(.82, (H.move.hits.at(-1) > 1 ? .66 : H.move.hits.at(-1)) + .16), dt);
    // Nachbilder bei Drehungen, Sprüngen und weiten Sätzen
    if (H.move && dt > .004 && !H.opfer && (H.move.frei || H.move.schwer || H.move.weit) && mu < (H.move.hits.at(-1) > 1 ? 0 : H.move.hits.at(-1) + .04) && (H.geistT = (H.geistT || 0) - dt) <= 0 && (H.geistP ||= V()).distanceTo(H.pos) > .34) { H.geistT = .055; H.geistP.copy(H.pos); FX.geist(F, S.farbe); }   // nur in Bewegung, im Stand lägen sie übereinander
  };
  H.fern = baueFernkampf({ scene, FX, ton, H, welt }); H.haken = baueHaken({ scene, FX, ton, H, starte, anhaengen, ziel, fl, F, welt }); H.kuenste = baueKuenste({ H, FX, ton, starte, folge: folgeHiebe, ziel });
  H.lerneKunst = id => { const k = H.kuenste.name(id); if (!k || H.kunstKann.has(id) || H.punkte < k.preis) return false; H.punkte -= k.preis; H.kunstKann.add(id); return true; };
  return H;
}
