// Beute: Unikate mit Wirkung, Truhen, Fundstücke am Boden. Werte rechnet H.wert(name) zusammen.
import * as THREE from 'three';
import { bodenBei } from './welt.js';
import { patina } from './stoff.js';
const I = (id, platz, rang, name, text, wert = {}, spruch = '') => ({ id, platz, rang, name, text, wert, spruch });
export const PLATZ = { klinge: 'Klinge', ruestung: 'Rüstung', amulett: 'Amulett' };
export const RANG = ['', 'Selten', 'Legendär'];
export const ITEMS = [
  I('grubenschliff', 'klinge', 1, 'Grubenschliff', '12 Prozent mehr Schaden', { schaden: .12 }, 'Von Hand gezogen, unter Tage.'),
  I('rostzahn', 'klinge', 1, 'Rostzahn', 'Haltung bricht 35 Prozent schneller', { bruch: .35 }, 'Er zählte die Krüge und nahm die Hälfte.'),
  I('windschneide', 'klinge', 1, 'Windschneide', '40 Prozent mehr Schaden aus der Luft', { luft: .4 }, 'Der rechte Zwilling schlief nie.'),
  I('hammerkopf', 'klinge', 2, 'Hammer des Eintreibers', 'Lädt 40 Prozent schneller, Ladehiebe lösen eine Druckwelle aus', { laden: .4 }, 'Jede Schuld hat ein Gewicht.'),
  I('irianstein', 'klinge', 2, 'Irians Wetzstein', 'Jeder vierte Hieb schlägt neun Meter weit', { schaden: .05 }, 'Er hat ihn hiergelassen, damit du suchst.'),
  I('waechterklinge', 'klinge', 2, 'Klinge des ersten Wächters', '20 Prozent mehr Schaden, 10 Prozent mehr kritische Treffer', { schaden: .2, krit: .1 }, 'Sie hat auf einen Löwen gewartet.'),
  I('schienennagel', 'klinge', 2, 'Schienennagel', 'Haltung bricht 50 Prozent schneller, 10 Prozent mehr Schaden', { bruch: .5, schaden: .1 }, 'Aus dem Gleis gezogen, auf dem sie verladen wurden.'),
  I('staubmantel', 'ruestung', 1, 'Staubmantel', '30 mehr Leben', { hp: 30 }, 'Riecht nach Wasser und Eisen.'),
  I('fluegelnieten', 'ruestung', 1, 'Flügelnieten', 'Der rechte Flügel hält doppelt so lang', { fluegel: 1 }, 'Khepris Schmiede haben sie für dich aufgehoben.'),
  I('waechterplatte', 'ruestung', 1, 'Platte des Postens', '20 Prozent weniger Schaden', { schutz: .2 }, 'Sie hat zwölf Jahre lang nichts gesagt.'),
  I('kettenhemd', 'ruestung', 2, 'Hemd des Kettenwärters', 'Wer dich trifft, wird zurückgeschleudert', { schutz: .1 }, 'Zweihundertzwölf Glieder. Eines für jeden Gefangenen.'),
  I('sternpanzer', 'ruestung', 2, 'Panzer der Sternenwacht', '60 mehr Leben, 15 Prozent weniger Schaden', { hp: 60, schutz: .15 }, 'Krail hat ihn weggeschlossen, statt ihn zu verkaufen.'),
  I('loewenzahn', 'amulett', 1, 'Löwenzahn', '10 Prozent mehr kritische Treffer', { krit: .1 }, 'Kein echter. Trotzdem mutig.'),
  I('wassermuenze', 'amulett', 1, 'Wassermünze', 'Heilung wirkt um 75 Prozent stärker', { heil: .75 }, 'Gut für einen Krug, solange Krail nicht zählt.'),
  I('trommelfell', 'amulett', 1, 'Zwillingssiegel', 'Nach einer Vollstreckung sechs Sekunden 30 Prozent mehr Schaden', {}, 'Links hielt, rechts schnitt.'),
  I('taktgeber', 'amulett', 1, 'Herz des Taktgebers', 'Paraden füllen Munition und verkürzen Kampfkünste um zwei Sekunden', {}, 'Es schlägt noch.'),
  I('schwingenfibel', 'amulett', 2, 'Schwingenfibel', '50 Prozent mehr Schaden aus der Luft, der rechte Flügel hält doppelt so lang', { luft: .5, fluegel: 1 }, 'Die Wasserhändler zahlen damit für ihr Schweigen.'),
  I('sturmfeder', 'amulett', 2, 'Sturmfeder', 'Der rechte Flügel hält dreimal so lang, 25 Prozent mehr Schaden aus der Luft', { fluegel: 2, luft: .25 }, 'Schwarz, leicht und immer kalt. Sie zeigt nach oben.'),
  I('kranhaken', 'amulett', 2, 'Kralle des Kranmeisters', 'Der Kettenhaken schlägt 80 Prozent härter und reicht weiter', { haken: .8 }, 'Damit hob er Loren. Und Leute, die zu langsam waren.'),
  I('sternkarte', 'amulett', 2, 'Karte des Sternennetzes', 'Ehre und Wut füllen sich 40 Prozent schneller', {}, 'Ein Tor ist mit Tinte umkreist. Daneben steht dein Name.'),
];
export const item = id => ITEMS.find(i => i.id === id);
/** Was gewöhnliche Gegner fallen lassen können */
export const STREU = ['grubenschliff', 'staubmantel', 'loewenzahn', 'wassermuenze', 'fluegelnieten', 'taktgeber'];

export function baueBeute({ scene, FX, ton, H }) {
  const eisen = patina({ farbe: 0x5a534c, rost: 0x4a2c1c, menge: .4, rau: .45, metall: .85, mass: 5, lokal: true }), holz = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: .85 }), messing = patina({ farbe: 0xa07c4c, rost: 0x3a2a1c, menge: .2, rau: .3, metall: .95, mass: 8, lokal: true });
  const licht = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float t;void main(){float a=pow(1.-u.y,2.2)*(.75+.25*sin(t*2.+u.x*25.));gl_FragColor=vec4(c,a*.32);}' });
  const saeule = rang => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.16, .26, 3.4, 18, 1, true), licht(rang === 2 ? 0xffb45a : 0xd8d2c8)); m.position.y = 1.7; m.renderOrder = 5; return m; };
  const form = { klinge: () => new THREE.OctahedronGeometry(.2).scale(.28, 1.7, .5), ruestung: () => new THREE.CylinderGeometry(.24, .16, .36, 6, 1), amulett: () => new THREE.TorusGeometry(.15, .045, 8, 22) };
  const B = { liste: [], truhen: [] };
  /** Gegenstand auf den Boden legen */
  B.lege = (id, pos) => { const it = item(id); if (!it || H.items.includes(id) || B.liste.some(l => l.it === it)) return; const g = new THREE.Group(), m = new THREE.Mesh(form[it.platz](), it.rang === 2 ? messing : eisen); m.castShadow = true; m.position.y = .9; const s = saeule(it.rang); g.add(m, s); g.position.copy(pos); g.position.y = bodenBei(pos.x, pos.z, pos.y + .5); scene.add(g); B.liste.push({ it, g, m, s, t: 0 }); ton('drop'); };
  /** Schatztruhe. inhalt() läuft einmal beim Öffnen */
  B.truhe = (id, pos, dreh, offen, inhalt) => {
    const g = new THREE.Group(), d = new THREE.Group(), T = (e, geo, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = o.receiveShadow = true; e.add(o); return o; }, K = (...a) => new THREE.BoxGeometry(...a);
    T(g, K(1.5, .62, .86), holz, 0, .33, 0); for (const x of [-.7, 0, .7]) T(g, K(.12, .68, .92), eisen, x, .34, 0); T(g, K(1.56, .1, .92), eisen, 0, .07, 0);
    const deckel = new THREE.CylinderGeometry(.44, .44, 1.48, 20, 1, false, 0, Math.PI); T(d, deckel, holz, 0, 0, .43, Math.PI / 2); for (const x of [-.7, 0, .7]) T(d, new THREE.CylinderGeometry(.47, .47, .12, 20, 1, false, 0, Math.PI), eisen, x, 0, .43, Math.PI / 2); T(d, K(.2, .24, .07), messing, 0, -.04, .9); d.position.set(0, .64, -.43); g.add(d);
    const s = saeule(2); s.scale.setScalar(1.3); g.add(s); g.position.copy(pos); g.rotation.y = dreh; scene.add(g); const t = { id, g, d, s, pos: g.position, offen, u: offen ? 1 : 0, inhalt }; s.visible = !offen; B.truhen.push(t); return t; };
  B.oeffne = t => { if (t.offen) return; t.offen = true; ton('chest'); ton('lootU'); FX.staub(t.pos, 8, 1.1); FX.funken(t.pos.clone().setY(t.pos.y + 1), 40, null, 5); t.inhalt(); };
  B.update = (dt, t, frei) => {
    for (const x of B.truhen) { x.u += ((x.offen ? 1 : 0) - x.u) * (1 - Math.exp(-dt * 4)); x.d.rotation.x = -x.u * 1.9; x.s.visible = !x.offen; x.s.material.uniforms.t.value = t; }
    for (let i = B.liste.length - 1; i >= 0; i--) { const l = B.liste[i]; l.t += dt; l.m.rotation.y = t * 1.4; l.m.position.y = .9 + Math.sin(t * 2 + i) * .07; l.s.material.uniforms.t.value = t; if (frei && l.t > .5 && l.g.position.distanceTo(H.pos) < 1.8) { scene.remove(l.g); B.liste.splice(i, 1); B.nimm(l.it.id); } }
  };
  B.nimm = id => { if (H.items.includes(id)) return false; const it = item(id); H.items.push(id); const neu = !H.trag[it.platz]; if (neu) H.lege(id); ton(it.rang === 2 ? 'lootU' : 'loot'); B.beiFund?.(it, neu); return true; };
  /** Sichere Beute geht nicht verloren, auch wenn niemand sie aufhebt */
  B.sammle = () => { for (const l of B.liste.splice(0)) { scene.remove(l.g); B.nimm(l.it.id); } };
  B.leeren = () => { for (const l of B.liste) scene.remove(l.g); B.liste.length = 0; };
  B.raeumen = () => { B.leeren(); for (const t of B.truhen) scene.remove(t.g); B.truhen.length = 0; };
  return B;
}
