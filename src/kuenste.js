// Kampfkünste: die beiden zusätzlichen Tasten. Normalform bleibt Stahl, Staub und Funken; Farbe nur in den Ahnenstufen.
import * as THREE from 'three';
import { ALLE } from './arsenal.js';
export function baueKuenste({ H, FX, ton, starte, folge, ziel }) {
  const v = new THREE.Vector3(), q = new THREE.Vector3(), vor = () => v.set(Math.sin(H.blick), 0, Math.cos(H.blick)), mal = () => H.schadenMal(), kreis = (r, s, o) => H.treffer?.({ pos: H.pos, r, schaden: s * mal(), rundum: true, ...o });
  const pose = (n, lang, nach, tu) => { starte(n, { special: true, lang }); H.move.nach = nach; H.move.tu = tu; };
  const W = {
    klingensturm: () => folge('slash1:20 slash2:20 rueckhand:20 kreuz1:22 kreuz2:22 schraube:56!>', { r: 3.8, tempo: .56, w: 1.8 }),
    loewenhatz: () => { H.sicher = 1.6; folge('durchstoss:36>~ durchstoss:36>~ durchstoss:36>~ durchstoss:40>~ fallbeil:70!>~*', { r: 3.6, tempo: .62, weit: 15 }); },
    federfaecher: () => pose('wurf', .8, .16, () => { ton('throw'); H.fern.feder(9, 1.1); }),
    knaufstoss: () => folge('knauf:40>', { bruch: 160, panzer: 3, tempo: .9 }),
    erdriss: () => pose('ueberkopf', .95, .36, () => { vor(); ton('slam'); FX.stoss(.9); const p = H.pos.clone(), r = v.clone(); H.fern.riss(p, r, 16, 100 * mal()); }),
    mahlstrom: () => pose('halten', .5, .3, () => { ton('zap'); FX.welle(H.pos, 9, .5); FX.staub(H.pos, 14, 2); kreis(10, 14, { zieh: 12, taumel: 1.2 }); H.danach = () => { starte('wirbel', { schaden: 34, r: 4.6, w: 3.2, mehr: 4, lang: 2, dreht: true, bruch: 14, stoss: 3 }); }; }),
    himmelssturz: () => { const g = ziel(null, 26); ton('riser'); if (g) { const d = Math.hypot(g.pos.x - H.pos.x, g.pos.z - H.pos.z); H.blick = Math.atan2(g.pos.x - H.pos.x, g.pos.z - H.pos.z); vor(); H.flugX = v.x * Math.max(0, d - g.r - .8) / .62; H.flugZ = v.z * Math.max(0, d - g.r - .8) / .62; } else H.flugX = H.flugZ = 0; H.v.y = 14; H.boden = false; H.spruenge = 2; H.sturz = 2.7; H.flug = .62; H.sicher = 1; starte('halten', { special: true, lang: 1 }); },
    stahlregen: () => pose('halten', .7, .3, () => { ton('riser'); H.fern.regen(46 * mal()); }),
    eisenhaut: () => pose('schild', .4, .15, () => { H.haut = 6; ton('clash'); FX.welle(H.pos, 4, .4); q.copy(H.pos).y += 1.2; FX.funken(q, 50, null, 6); }),
    spiegelklinge: () => pose('parade', .8, .1, () => { H.spiegel = 4; ton('parry'); q.copy(H.pos).y += 1.4; FX.funken(q, 36, null, 5); }),
    zeitbruch: () => pose('halten', .3, .12, () => { H.zeit = FX.lupe = 3.2; ton('drum'); FX.welle(H.pos, 14, .9); }),
    irianszorn: () => pose('aufwaerts', .7, .3, () => { H.zorn = 8; ton('roar'); FX.staub(H.pos, 16, 2); FX.stoss(.6); kreis(5, 20, { stoss: 9, taumel: 1 }); }),
  };
  const name = id => ALLE.find(k => k.id === id);
  return {
    name,
    /** Belegung ändern. Zwei passive Künste gleichzeitig sind nicht erlaubt. */
    lege(i, id) { const k = name(id), a = 1 - i; if (!k || !H.kunstKann.has(id)) return 'nein'; if (H.kunst[a] === id) H.kunst[a] = H.kunst[i]; const o = name(H.kunst[a]); if (k.passiv && o?.passiv) return 'passiv'; H.kunst[i] = id; return 'ok'; },
    start(i) { const k = name(H.kunst[i]); if (!k || k.passiv || (H.kunstPause[k.id] || 0) > 0 || H.sperre > 0 || !H.boden || H.move?.special || H.starr > 0) return false; H.kunstPause[k.id] = k.pause; H.sperre = 4; H.move = null; H.lade = 0; H.kette = ''; W[k.id](); H.beiKunst?.(k); return true; },
  };
}
