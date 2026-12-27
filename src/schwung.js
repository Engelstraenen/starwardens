// Prozedurale Kampfbewegungen (aus dem eigenen Projekt KUNG FU PUNK), erweitert für Eidbrecher und die Mechs
// Jede Bewegung = Schlüsselbilder: Handziel (Azimut/Elevation/Reichweite um die Brust), Klingenrichtung,
// Oberkörperdrehung und Neigung. Arm per Zwei-Knochen-IK, die Hand richtet die Klinge aus.
// Azimut a: 0 = nach vorn, + = zur linken Seite des Helden, − = zur rechten (Schwerthand). Elevation e: + = hoch.
import * as THREE from 'three';

const D = Math.PI / 180;
const BN = { hips: 'DEF-hips', thL: 'DEF-thighL', shL: 'DEF-shinL', ftL: 'DEF-footL', thR: 'DEF-thighR', shR: 'DEF-shinR', ftR: 'DEF-footR', sp1: 'DEF-spine001', sp2: 'DEF-spine002', chest: 'DEF-spine003', head: 'DEF-head',
  uarmR: 'DEF-upper_armR', farmR: 'DEF-forearmR', handR: 'DEF-handR', uarmL: 'DEF-upper_armL', farmL: 'DEF-forearmL', handL: 'DEF-handL' };
const SAVE = Object.keys(BN);

// ---------- Bewegungen ----------
// k: [t, {h:[a,e,r], b:[a,e], tw, ln}]   hit: Treffer-Zeitpunkt (normiert), dur: Dauer in s
const G = { h: [-25, -12, .45], b: [15, 40], tw: 0, ln: 4 };             // Schutzhaltung
export const MOVES = {
  // 1: waagerechter Schnitt von rechts nach links
  slash1: { dur: .5, hit: .42, k: [[0, G], [.26, { h: [-100, 12, .8], b: [-160, 8], tw: -38, ln: 0 }], [.42, { h: [-5, 4, 1], b: [-5, -2], tw: 5, ln: 10 }], [.6, { h: [95, 0, .85], b: [140, -8], tw: 48, ln: 12 }], [1, G]] },
  // 2: aufsteigender Rückhand-Schnitt von links unten nach rechts oben
  slash2: { dur: .5, hit: .42, k: [[0, { h: [95, 0, .85], b: [140, -8], tw: 40, ln: 10 }], [.22, { h: [80, -35, .7], b: [120, -45], tw: 42, ln: 14 }], [.42, { h: [0, 5, 1], b: [-10, 20], tw: 0, ln: 6 }], [.6, { h: [-95, 55, .85], b: [-120, 70], tw: -40, ln: -4 }], [1, G]] },
  // 3: schwerer Überkopf-Hieb, beidhändig
  slash3: { dur: .72, hit: .5, two: true, k: [[0, G], [.3, { h: [-8, 80, .7], b: [180, 35], tw: -12, ln: -14 }], [.5, { h: [0, -15, 1], b: [0, -30], tw: 0, ln: 26 }], [.68, { h: [5, -35, .9], b: [0, -65], tw: 4, ln: 30 }], [1, G]] },
  // Drehschnitt (die Wurzel dreht sich im Spiel), Klinge weit ausgestreckt
  spin: { dur: .72, hit: .5, k: [[0, G], [.2, { h: [-70, 5, 1], b: [-75, -4], tw: -25, ln: 8 }], [.8, { h: [-70, 0, 1], b: [-75, -6], tw: -25, ln: 10 }], [1, G]] },
  // Stich nach vorn (Konter nach Parade)
  thrust: { dur: .42, hit: .4, k: [[0, G], [.25, { h: [-35, 0, .3], b: [0, 0], tw: -30, ln: -4 }], [.42, { h: [0, 2, 1], b: [0, 0], tw: 12, ln: 18 }], [.65, { h: [0, 2, 1], b: [0, 0], tw: 12, ln: 18 }], [1, G]] },
  // Hinrichtung: hoch ausholen, beidhändig senkrecht nach unten stoßen
  // Combo A der Game-Masterfile: Vorstoß → tiefer Sweep → Überkopf
  vorstoss: { dur: .46, hit: .4, two: true, k: [[0, G], [.24, { h: [-42, -4, .25], b: [0, 0], tw: -34, ln: -2 }], [.4, { h: [0, 0, 1.05], b: [0, 0], tw: 16, ln: 20 }], [.62, { h: [2, 0, 1.05], b: [2, -2], tw: 16, ln: 20 }], [1, G]] },
  sweep: { dur: .54, hit: .44, two: true, k: [[0, G], [.26, { h: [-95, -22, .8], b: [-150, -10], tw: -44, ln: 14 }], [.44, { h: [-5, -34, 1], b: [-5, -8], tw: 4, ln: 28 }], [.62, { h: [92, -26, .85], b: [135, -4], tw: 50, ln: 22 }], [1, G]] },
  ueberkopf: { dur: .74, hit: .5, two: true, k: [[0, G], [.32, { h: [-6, 84, .7], b: [180, 30], tw: -10, ln: -16 }], [.5, { h: [0, -15, 1], b: [0, -28], tw: 0, ln: 28 }], [.7, { h: [4, -35, .9], b: [0, -60], tw: 4, ln: 32 }], [1, G]] },
  // Charge B: weite, aufwärts geführte Drehbewegung
  halten: { dur: 1, hit: 9, two: true, k: [[0, G], [.5, { h: [-80, -30, .7], b: [-150, -26], tw: -42, ln: 18 }], [1, { h: [-80, -30, .7], b: [-150, -26], tw: -42, ln: 18 }]] },
  aufwaerts: { dur: .82, hit: .42, two: true, k: [[0, { h: [-80, -30, .7], b: [-150, -26], tw: -42, ln: 18 }], [.24, { h: [-60, -30, .95], b: [-80, -14], tw: -30, ln: 20 }], [.44, { h: [0, 10, 1.05], b: [10, 30], tw: 8, ln: 0 }], [.64, { h: [40, 78, .95], b: [60, 82], tw: 34, ln: -16 }], [1, G]] },
  // Freifluss: Rückhand, Wirbel, Durchstoß, Luftkette, Parade, Konter, Vollstreckungen
  rueckhand: { dur: .44, hit: .4, two: true, k: [[0, { h: [92, -10, .85], b: [135, 0], tw: 44, ln: 14 }], [.2, { h: [84, -20, .75], b: [140, -20], tw: 48, ln: 12 }], [.4, { h: [0, 6, 1.02], b: [0, 6], tw: 0, ln: 8 }], [.6, { h: [-98, 34, .88], b: [-135, 40], tw: -46, ln: 0 }], [1, G]] },
  wirbel: { dur: .62, hit: .42, two: true, k: [[0, G], [.16, { h: [-60, -6, 1], b: [-80, -6], tw: -30, ln: 12 }], [.8, { h: [-60, -4, 1.02], b: [-80, -8], tw: -30, ln: 12 }], [1, G]] },
  durchstoss: { dur: .6, hit: .42, two: true, k: [[0, G], [.2, { h: [-50, 6, .22], b: [0, 0], tw: -40, ln: 6 }], [.34, { h: [0, 2, 1.06], b: [0, 0], tw: 20, ln: 34 }], [.76, { h: [2, 2, 1.06], b: [2, 0], tw: 20, ln: 32 }], [1, G]] },
  luft1: { dur: .36, hit: .4, two: true, k: [[0, G], [.2, { h: [-90, 30, .8], b: [-140, 40], tw: -36, ln: 0 }], [.4, { h: [0, 0, 1], b: [0, -6], tw: 6, ln: 14 }], [.7, { h: [90, -30, .85], b: [130, -30], tw: 44, ln: 18 }], [1, G]] },
  luft2: { dur: .36, hit: .4, two: true, k: [[0, { h: [90, -30, .85], b: [130, -30], tw: 44, ln: 18 }], [.4, { h: [0, 8, 1], b: [0, 12], tw: 0, ln: 4 }], [.7, { h: [-90, 50, .85], b: [-130, 60], tw: -40, ln: -8 }], [1, G]] },
  parade: { dur: .42, hit: 9, two: true, k: [[0, G], [.14, { h: [18, 16, .62], b: [96, 28], tw: 10, ln: -4 }], [.6, { h: [22, 18, .66], b: [104, 34], tw: 14, ln: -6 }], [1, G]] },
  konter: { dur: .5, hit: .3, two: true, k: [[0, { h: [22, 18, .5], b: [104, 34], tw: 30, ln: -4 }], [.14, { h: [80, 14, .7], b: [150, 10], tw: 50, ln: 4 }], [.32, { h: [-10, 0, 1.05], b: [-20, 0], tw: -8, ln: 18 }], [.6, { h: [-105, 10, .9], b: [-150, 16], tw: -52, ln: 10 }], [1, G]] },
  voll1: { dur: 1.25, hit: .5, two: true, k: [[0, G], [.2, { h: [-60, 0, .2], b: [0, 0], tw: -44, ln: 4 }], [.32, { h: [0, 0, 1.05], b: [0, 0], tw: 18, ln: 26 }], [.44, { h: [0, 0, .98], b: [0, 4], tw: 14, ln: 22 }], [.54, { h: [30, 74, .95], b: [40, 80], tw: 34, ln: -16 }], [.8, { h: [36, 78, .95], b: [60, 84], tw: 36, ln: -16 }], [1, G]] },
  voll2: { dur: 1.2, hit: .56, two: true, k: [[0, G], [.18, { h: [-95, -10, .8], b: [-150, -6], tw: -48, ln: 12 }], [.28, { h: [60, -20, .9], b: [90, -8], tw: 40, ln: 22 }], [.44, { h: [-6, 86, .72], b: [180, 34], tw: -8, ln: -16 }], [.57, { h: [0, -18, 1.02], b: [0, -34], tw: 0, ln: 34 }], [.84, { h: [2, -24, .98], b: [0, -44], tw: 2, ln: 36 }], [1, G]] },
  voll3: { dur: 1.15, hit: .52, two: true, k: [[0, { h: [80, 14, .7], b: [150, 10], tw: 50, ln: 4 }], [.18, { h: [-100, 6, .9], b: [-145, 8], tw: -50, ln: 8 }], [.36, { h: [96, 4, .8], b: [150, 4], tw: 54, ln: 8 }], [.53, { h: [-20, 4, 1.05], b: [-30, 2], tw: -10, ln: 20 }], [.82, { h: [-104, 8, .92], b: [-150, 10], tw: -54, ln: 14 }], [1, G]] },
  // Arsenal
  kreuz1: { dur: .42, hit: .42, two: true, k: [[0, G], [.24, { h: [-70, 66, .8], b: [-130, 60], tw: -34, ln: -6 }], [.42, { h: [0, 6, 1.02], b: [10, -10], tw: 4, ln: 14 }], [.62, { h: [66, -42, .88], b: [100, -56], tw: 38, ln: 24 }], [1, G]] },
  kreuz2: { dur: .42, hit: .42, two: true, k: [[0, { h: [66, -42, .88], b: [100, -56], tw: 38, ln: 24 }], [.24, { h: [72, 62, .8], b: [130, 58], tw: 36, ln: -6 }], [.42, { h: [0, 6, 1.02], b: [-10, -10], tw: 0, ln: 14 }], [.62, { h: [-70, -42, .9], b: [-104, -54], tw: -40, ln: 24 }], [1, G]] },
  halbmond: { dur: .66, hit: .46, two: true, k: [[0, G], [.28, { h: [-112, 20, .86], b: [-170, 14], tw: -56, ln: 10 }], [.46, { h: [-6, -6, 1.06], b: [-6, -4], tw: 0, ln: 24 }], [.68, { h: [112, -16, .95], b: [158, -8], tw: 60, ln: 20 }], [1, G]] },
  halbmond2: { dur: .66, hit: .46, two: true, k: [[0, { h: [112, -16, .95], b: [158, -8], tw: 60, ln: 20 }], [.26, { h: [106, -34, .8], b: [165, -24], tw: 58, ln: 28 }], [.46, { h: [4, -38, 1.05], b: [4, -12], tw: 0, ln: 34 }], [.68, { h: [-110, 12, .95], b: [-155, 16], tw: -56, ln: 8 }], [1, G]] },
  schraube: { dur: .56, hit: .46, two: true, k: [[0, G], [.22, { h: [30, 30, .4], b: [-20, 10], tw: 50, ln: -4 }], [.46, { h: [-4, -4, 1.08], b: [0, -4], tw: -14, ln: 36 }], [.72, { h: [-6, -6, 1.08], b: [-2, -4], tw: -16, ln: 34 }], [1, G]] },
  fallbeil: { dur: .7, hit: .5, two: true, k: [[0, G], [.26, { h: [40, 82, .82], b: [150, 60], tw: 30, ln: -20 }], [.36, { h: [30, 86, .84], b: [140, 66], tw: 26, ln: -22 }], [.5, { h: [-14, -24, 1.05], b: [-10, -40], tw: -14, ln: 38 }], [.76, { h: [-16, -36, .96], b: [-10, -58], tw: -14, ln: 40 }], [1, G]] },
  knauf: { dur: .42, hit: .42, two: true, k: [[0, G], [.22, { h: [-60, 16, .3], b: [160, 20], tw: -40, ln: -6 }], [.42, { h: [2, 14, 1], b: [172, 24], tw: 26, ln: 22 }], [.64, { h: [4, 14, .98], b: [172, 24], tw: 26, ln: 20 }], [1, G]] },
  // Kettenhaken: aufrecht, linker Arm holt über die Schulter aus, schnellt vor und reißt dann zurück
  kwurf: { dur: .62, hit: .2, k: [[0, { h: [-62, -30, .55], b: [-120, -30], tw: 0, ln: 0, l: [95, 10, .6] }], [.12, { h: [-60, -28, .6], b: [-118, -28], tw: 34, ln: -6, l: [128, 46, .75] }], [.26, { h: [-88, -24, .75], b: [-136, -20], tw: -30, ln: 3, l: [4, 8, 1.06] }], [.52, { h: [-88, -24, .75], b: [-136, -20], tw: -26, ln: 1, l: [6, 6, 1.02] }], [.78, { h: [-60, -18, .6], b: [-110, -10], tw: 30, ln: -7, l: [84, 4, .5] }], [1, { h: [-40, -20, .5], b: [-60, 10], tw: 0, ln: 0, l: [75, -18, .6] }]] },
  // hängt am Seilzug: linker Arm nach oben vorn gestreckt, Schwert nach hinten
  kzug: { dur: 1, hit: 9, k: [[0, { h: [-120, -34, .85], b: [-160, -34], tw: -26, ln: -4, l: [6, 52, 1.1] }], [1, { h: [-120, -34, .85], b: [-160, -34], tw: -26, ln: -4, l: [6, 52, 1.1] }]] },
  wurf: { dur: .6, hit: .3, k: [[0, G], [.2, { h: [100, 20, .6], b: [150, 10], tw: 54, ln: 0 }], [.36, { h: [-40, 10, 1], b: [-60, 4], tw: -24, ln: 14 }], [.7, { h: [-90, 14, .9], b: [-120, 10], tw: -46, ln: 10 }], [1, G]] },
  schuss: { dur: 1, hit: 9, l: [2, 2, .98], k: [[0, { h: [-70, -40, .55], b: [-40, -30], tw: -16, ln: 4 }], [1, { h: [-70, -40, .55], b: [-40, -30], tw: -16, ln: 4 }]] },
  schild: { dur: 1, hit: 9, k: [[0, G], [.3, { h: [-50, -20, .4], b: [-20, 60], tw: 24, ln: 12 }], [1, { h: [-50, -20, .4], b: [-20, 60], tw: 24, ln: 12 }]] },
  // Mech: Anker schwingen, Anker hämmern, Greifer schleudern
  mfeger: { dur: 2.6, hit: .56, k: [[0, G], [.38, { h: [-105, 8, .95], b: [-120, -25], tw: -46, ln: 4 }], [.5, { h: [-70, -20, 1], b: [-70, -40], tw: -20, ln: 16 }], [.6, { h: [10, -28, 1.05], b: [10, -42], tw: 14, ln: 22 }], [.74, { h: [95, -10, .9], b: [110, -20], tw: 50, ln: 14 }], [1, G]] },
  mhammer: { dur: 2.5, hit: .57, k: [[0, G], [.42, { h: [-20, 85, .95], b: [-20, 80], tw: -22, ln: -16 }], [.57, { h: [0, -30, 1.05], b: [0, -55], tw: 6, ln: 34 }], [.76, { h: [0, -32, 1.05], b: [0, -58], tw: 6, ln: 34 }], [1, G]] },
  mwurf: { dur: 2.2, hit: .5, k: [[0, G], [.36, { h: [-70, 40, .5], b: [-160, 30], tw: -40, ln: -8 }], [.5, { h: [0, 4, 1.05], b: [0, -4], tw: 24, ln: 16 }], [.8, { h: [0, 4, 1.05], b: [0, -4], tw: 24, ln: 16 }], [1, G]] },
  exec: { dur: 1.1, hit: .55, two: true, k: [[0, G], [.35, { h: [0, 70, .75], b: [0, -88], tw: 0, ln: -10 }], [.55, { h: [0, -25, .9], b: [0, -88], tw: 0, ln: 38 }], [.8, { h: [0, -28, .9], b: [0, -88], tw: 0, ln: 40 }], [1, G]] },
};

// ---------- Schrittarbeit (Beine per IK, Füße bleiben am Boden verankert) ----------
// L/R: Fuß-Versatz [seitlich(+links), vorwärts, Anhebung] ab Angriffsbeginn · hd: Hüfte senken · hf: Hüfte vor · hy: Hüftdrehung (Grad)
// rel: 0 = Fuß steht fest in der Welt, 1 = Fuß folgt wieder dem Körper (Rückkehr in die Grundstellung)
const FW = {
  slash1: [[0, {}], [.22, { L: [.04, .12, .14], hd: .05, hy: -22 }], [.42, { L: [.12, .5, 0], R: [0, -.06, 0], hd: .16, hf: .14, hy: 26 }], [.68, { L: [.12, .5, 0], R: [-.02, .12, .06], hd: .11, hf: .1, hy: 32, rel: .35 }], [1, { L: [.12, .5, 0], R: [0, .3, 0], rel: 1 }]],
  slash2: [[0, { L: [.12, .5, 0], R: [0, .3, 0], rel: 1 }], [.2, { R: [-.04, .16, .16], hd: .08, hy: 24 }], [.42, { R: [-.12, .58, 0], L: [0, -.06, 0], hd: .12, hf: .14, hy: -28 }], [.66, { R: [-.12, .58, 0], L: [.02, .1, .05], hd: .04, hy: -36, rel: .3 }], [1, { R: [-.12, .58, 0], L: [0, .3, 0], rel: 1 }]],
  slash3: [[0, {}], [.16, { hd: .16, hy: -10 }], [.33, { L: [.05, .3, .34], R: [-.02, .22, .3], hd: -.2, hf: .12 }], [.5, { L: [.1, .66, 0], R: [-.02, .14, 0], hd: .28, hf: .3 }], [.76, { L: [.1, .66, 0], R: [-.02, .2, 0], hd: .22, hf: .26, rel: .3 }], [1, { L: [.1, .66, 0], R: [0, .4, 0], rel: 1 }]],
  thrust: [[0, {}], [.25, { hd: .07, hy: -26, R: [0, -.08, 0] }], [.42, { L: [.08, .85, 0], R: [0, -.12, 0], hd: .22, hf: .38, hy: 12 }], [.66, { L: [.08, .85, 0], R: [0, -.04, 0], hd: .2, hf: .34, hy: 12, rel: .25 }], [1, { L: [.08, .85, 0], R: [0, .5, 0], rel: 1 }]],
  spin: [[0, { rel: 1 }], [.2, { hd: .12, rel: 1 }], [.5, { hd: .18, L: [.08, .1, .1], rel: 1 }], [.8, { hd: .14, rel: 1 }], [1, { rel: 1 }]],
  exec: [[0, {}], [.35, { hd: -.06, L: [.04, .1, .12] }], [.55, { L: [.12, .45, 0], R: [0, -.18, 0], hd: .34, hf: .16 }], [.8, { L: [.12, .45, 0], R: [0, -.18, 0], hd: .34, hf: .16, rel: .2 }], [1, { L: [.12, .45, 0], rel: 1 }]],
};
FW.kwurf = [[0, {}], [.12, { hy: 16, hd: .02 }], [.26, { L: [.06, .34, 0], hd: .07, hf: .1, hy: -14 }], [.55, { L: [.06, .34, 0], hd: .07, hf: .08, hy: -12, rel: .2 }], [.78, { L: [.06, .34, 0], hd: .06, hy: 12, rel: .5 }], [1, { L: [.06, .34, 0], rel: 1 }]];
FW.kreuz1 = FW.halbmond = FW.knauf = FW.slash1; FW.kreuz2 = FW.halbmond2 = FW.slash2; FW.schraube = FW.thrust; FW.fallbeil = FW.slash3; FW.vorstoss = FW.durchstoss = FW.thrust; FW.rueckhand = FW.konter = FW.slash2; FW.wirbel = FW.spin; FW.voll1 = FW.voll3 = FW.exec; FW.voll2 = FW.slash3; FW.sweep = FW.slash1; FW.ueberkopf = FW.slash3; FW.aufwaerts = FW.slash2;
function sampleFW(k, t) {
  let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const [t0, A] = k[i], [t1, B] = k[i + 1]; const s = ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  const L = (x, y) => x + (y - x) * s, v3 = (a = [0, 0, 0], b = [0, 0, 0]) => [L(a[0], b[0]), L(a[1], b[1]), L(a[2], b[2])];
  const K = 1.3, st = v => [v[0], v[1] * K, v[2] * 1.2];
  return { L: st(v3(A.L, B.L)), R: st(v3(A.R, B.R)), hd: L(A.hd || 0, B.hd || 0) * K, hf: L(A.hf || 0, B.hf || 0) * K, hy: L(A.hy || 0, B.hy || 0) * 1.4, rel: L(A.rel || 0, B.rel || 0) };
}

// ---------- Hilfen ----------
const V = () => new THREE.Vector3();
const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), pq = new THREE.Quaternion(), rq = new THREE.Quaternion();
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), up = new THREE.Vector3(0, 1, 0);
const ease = t => t * t * (3 - 2 * t);
const sph = (a, e, out) => out.set(Math.sin(a * D) * Math.cos(e * D), Math.sin(e * D), Math.cos(a * D) * Math.cos(e * D));

function bones(A) {
  if (A._mv) return A._mv;
  const o = {}; for (const k in BN) o[k] = A.root.getObjectByName(BN[k]);
  o.base = {}; for (const k of SAVE) o.base[k] = new THREE.Quaternion();
  return A._mv = o;
}
// Welt-Rotation q vor die jetzige Welt-Rotation von b setzen
function rotWorld(b, q) {
  b.getWorldQuaternion(tmpQ); tmpQ.premultiply(q);
  b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert().multiply(tmpQ));
  b.updateMatrixWorld(true);
}
// Knochen b so drehen, dass die Richtung b→child auf target zeigt
function aim(b, child, target) {
  b.getWorldPosition(a1); child.getWorldPosition(a2);
  a2.sub(a1).normalize(); a3.copy(target).sub(a1).normalize();
  tmpQ2.setFromUnitVectors(a2, a3); rotWorld(b, tmpQ2);
}
function ik(u, f, h, target, pole) {
  const S = u.getWorldPosition(V()), E0 = f.getWorldPosition(V()), H0 = h.getWorldPosition(V());
  const L1 = S.distanceTo(E0), L2 = E0.distanceTo(H0);
  const n = target.clone().sub(S); let d = n.length(); n.normalize();
  d = Math.min(Math.max(d, Math.abs(L1 - L2) + .01), (L1 + L2) * .995);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const p = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize();
  const E = S.clone().addScaledVector(n, a).addScaledVector(p, hh), T = S.clone().addScaledVector(n, d);
  aim(u, f, E); aim(f, h, T);
}
function sample(m, t) {
  const K = m.k; let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [t0, A] = K[i], [t1, B] = K[i + 1]; const s = ease(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  const L = (x, y) => x + (y - x) * s;
  return { h: [L(A.h[0], B.h[0]), L(A.h[1], B.h[1]), L(A.h[2], B.h[2])], b: [L(A.b[0], B.b[0]), L(A.b[1], B.b[1])], tw: L(A.tw ?? 0, B.tw ?? 0), ln: L(A.ln ?? 0, B.ln ?? 0), l: A.l && B.l ? A.l.map((x, i) => L(x, B.l[i])) : m.l };
}

// ---------- Anwenden (nach mixer.update aufrufen) ----------
// t: Fortschritt 0..1, w: Gewicht 0..1 (weiche Übergänge zur Basis-Animation)
export function applyMove(A, name, t, w = 1, ctx = null) {
  const m = MOVES[name]; if (!m || w <= 0) return;
  const B = bones(A); A.root.updateMatrixWorld(true);
  for (const k of SAVE) B.base[k].copy(B[k].quaternion);
  if (!B.basePos) B.basePos = new THREE.Vector3(); B.basePos.copy(B.hips.position);
  const P = sample(m, Math.min(1, Math.max(0, t)));
  A.root.getWorldQuaternion(rq); const sc = A.root.scale.y;
  const F = ctx && FW[name] ? sampleFW(FW[name], Math.min(1, Math.max(0, t))) : null;
  let feet = null;
  if (F) {
    // Fußpositionen der Grundstellung (vor der Hüftbewegung) merken
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rq), left = new THREE.Vector3(1, 0, 0).applyQuaternion(rq);
    const fl = B.ftL.getWorldPosition(V()), fr = B.ftR.getWorldPosition(V());
    if (ctx.id !== B.fwId) { B.fwId = ctx.id; B.ancL = fl.clone(); B.ancR = fr.clone(); B.ancF = fwd.clone(); B.ancS = left.clone(); }
    feet = { fl, fr, qL: B.ftL.getWorldQuaternion(new THREE.Quaternion()), qR: B.ftR.getWorldQuaternion(new THREE.Quaternion()) };
    // Hüfte: senken, nach vorn schieben, eindrehen
    const hw = B.hips.getWorldPosition(V()).addScaledVector(fwd, F.hf * sc * w); hw.y -= F.hd * sc * w;
    B.hips.position.copy(B.hips.parent.worldToLocal(hw));
    rotWorld(B.hips, new THREE.Quaternion().setFromAxisAngle(up, F.hy * D * w));
  }
  // Oberkörper drehen und neigen (verteilt auf die Wirbel)
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(rq);
  for (const [k, f] of [['sp1', .3], ['sp2', .35], ['chest', .35]]) {
    tmpQ.setFromAxisAngle(right, P.ln * .6 * D * f); const q = new THREE.Quaternion().setFromAxisAngle(up, P.tw * 1.35 * D * f).multiply(tmpQ); rotWorld(B[k], q);
  }
  rotWorld(B.head, new THREE.Quaternion().setFromAxisAngle(up, -P.tw * D * .6));   // Blick bleibt beim Gegner
  // Handziel um die Brust
  const chest = B.chest.getWorldPosition(V()); chest.y += .05 * sc;
  const dir = sph(P.h[0], P.h[1], V()).applyQuaternion(rq);
  const target = chest.addScaledVector(dir, (.22 + P.h[2] * .48) * sc);
  ik(B.uarmR, B.farmR, B.handR, target, new THREE.Vector3(-.7, -.6, -.4).applyQuaternion(rq));
  // Klinge ausrichten (lokale +X der Hand = Klingenrichtung)
  const bd = sph(P.b[0], P.b[1], V()).applyQuaternion(rq);
  B.handR.getWorldQuaternion(tmpQ); a4.set(1, 0, 0).applyQuaternion(tmpQ);
  rotWorld(B.handR, new THREE.Quaternion().setFromUnitVectors(a4, bd));
  // zweite Hand am Griff
  if (!m.two && B.uarmL) { const la = P.l ? P.l[0] : Math.max(25, Math.min(135, 70 - P.h[0] * .55)), le = P.l ? P.l[1] : -18 + Math.max(0, P.h[1]) * .3 - P.ln * .4;
    const lt = B.chest.getWorldPosition(V()); lt.y += .05 * sc; lt.addScaledVector(sph(la, le, V()).applyQuaternion(rq), (P.l ? .22 + P.l[2] * .48 : .55) * sc);
    ik(B.uarmL, B.farmL, B.handL, lt, new THREE.Vector3(.6, -.6, -.5).applyQuaternion(rq)); }
  if (m.two) { const hp = B.handR.getWorldPosition(V()).addScaledVector(bd, -.1 * sc); ik(B.uarmL, B.farmL, B.handL, hp, new THREE.Vector3(.7, -.6, -.3).applyQuaternion(rq)); }
  // Beine: Füße auf ihre Ziele setzen (verankert in der Welt, bis 'rel' sie zurück zum Körper holt)
  if (F) {
    for (const [side, th, shn, ft, d, anc, cur] of [['L', B.thL, B.shL, B.ftL, F.L, B.ancL, feet.fl], ['R', B.thR, B.shR, B.ftR, F.R, B.ancR, feet.fr]]) {
      const world = anc.clone().addScaledVector(B.ancS, d[0] * sc).addScaledVector(B.ancF, d[1] * sc); world.y = anc.y + d[2] * sc;
      const tg = world.lerp(cur, F.rel).lerp(cur, 1 - w);
      const fwd = B.ancF.clone(); const pole = fwd.clone().multiplyScalar(1).add(new THREE.Vector3(0, .2, 0));
      ik(th, shn, ft, tg, pole);
      // Fuß flach halten
      ft.parent.getWorldQuaternion(pq); ft.quaternion.copy(pq.invert().multiply(side === 'L' ? feet.qL : feet.qR)); ft.updateMatrixWorld(true);
    }
  }
  // zur Basis zurückblenden
  if (w < 1) for (const k of SAVE) { tmpQ.copy(B[k].quaternion); B[k].quaternion.copy(B.base[k]).slerp(tmpQ, w); }
  if (F && w < 1) B.hips.position.lerpVectors(B.basePos, B.hips.position, w);
  A.root.updateMatrixWorld(true);
}
// Aufrechte Haltung: die Basis-Animation krümmt den Rücken stark – Wirbelsäule strecken, Brust raus, Kopf hoch
export function upright(A, deg = 22, head = 16) {
  const B = bones(A); A.root.getWorldQuaternion(rq);
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(rq);
  for (const [k, f] of [['sp1', .2], ['sp2', .35], ['chest', .45]]) rotWorld(B[k], new THREE.Quaternion().setFromAxisAngle(right, -deg * D * f));
  rotWorld(B.head, new THREE.Quaternion().setFromAxisAngle(right, -head * D));
}
export function moveWeight(t) { const a = Math.min(1, t / .06), b = Math.min(1, (1 - t) / .14); return ease(Math.max(0, Math.min(a, b))); }
export function applyDelta() {}
