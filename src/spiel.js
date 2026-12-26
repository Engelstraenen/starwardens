// Ablauf: Verlag → Menü → Markt → Brücke → Minenhof → Arena (Gallows Jack → Iron Verdict) → Frachtbuch
import * as THREE from 'three';
import { punktlicht, lichtvorrat } from './licht.js';
import { realism } from './kit/stage.js';
import { baueWelt, hoehe, himmel, mitte, ORT, NADEL, KAMMER, SCHACHT, DACH, TRESOR, SONNE } from './welt.js';
import { ladeSkelett, ladeKampf, ladeFigur, stehend } from './figur.js';
import { eingabe } from './eingabe.js';
import { effekte } from './effekte.js';
import { baueHeld, STUFEN, SPECIALS, SPERRE, TECHNIK, LADEN } from './held.js';
import { baueSchwert, baueFluegel } from './solaris_teile.js';
import { baueGegner } from './gegner.js';
import { KUNST, PASSIV, WAFFEN } from './arsenal.js';
import { FREI, ergaenze } from './kombo.js';
import { maleBaum } from './baum.js';
import { baueFuehrung, TOUREN } from './fuehrung.js';
import { baueLehre } from './lehre.js';
import { UNIKATE, EIG, TYPEN } from './feinde.js';
import { ITEMS, PLATZ, RANG, STREU, item, baueBeute } from './beute.js';
import { NOTIZEN, FEUER } from './funde.js';
import { AU, sfx } from './ton.js';
import { symbol, zeichne } from './symbole.js';
const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), body = document.body, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), klemm = (x, a, b) => Math.min(b, Math.max(a, x));
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), powerPreference: 'high-performance' }), handy = matchMedia('(pointer:coarse)').matches; renderer.setPixelRatio(Math.min(devicePixelRatio, handy ? 2 : 1.75)); renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 1500);
scene.fog = new THREE.FogExp2(0x4c5a62, .0056);
{ const e = new THREE.Scene(); e.add(himmel()); const G = new THREE.PMREMGenerator(renderer); scene.environment = G.fromScene(e, .02, .1, 1000).texture; scene.environmentIntensity = 1.15; G.dispose(); }
const sun = new THREE.DirectionalLight(0xffdcb8, 4.6), fokus = V(); sun.castShadow = true; { const c = sun.shadow.camera; c.left = c.bottom = -38; c.right = c.top = 38; c.near = 1; c.far = 220; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .06; } scene.add(sun, sun.target);
const fuell = new THREE.DirectionalLight(0xa8c0e4, .85); scene.add(fuell, fuell.target); const FUELL = new THREE.Vector3(3, 5, 0);   // kühles Gegenlicht von der Kamera her, damit Rückseiten nicht zulaufen
const W = baueWelt(scene), I = eingabe($('#gl')), FX = effekte(scene), ton = n => { if (AU.c) sfx(n); };
const S = { lage: 'laden', phase: '', zeit: 0, ziel: null, yaw: Math.PI, pitch: .12, abst: 4.7, fest: null, szene: null, beute: [], wellen: null, spielzeit: 0, tode: 0, besiegt: 0, punkt: null, marken: 0, funde: new Set(), feuer: new Set(), unikate: new Set(), tor: 0 };
const lage = l => { S.lage = l; body.dataset.lage = l; I.aktiv = l === 'spiel'; if (l !== 'spiel') { I.loslassen(); document.exitPointerLock?.(); } };

// ---------- Laden ----------
const teile = ['skelett', 'solaris', 'legion', 'jack', 'verdict', 'laeufer']; let fertig = 0; const schritt = () => { $('.lader b').style.width = (++fertig / (teile.length + 1) * 100) + '%'; };
const beginn = performance.now();
const [, ...fig] = await Promise.all(teile.map((n, i) => (i ? n === 'solaris' ? ladeKampf(n).then(() => ladeFigur(n)) : ladeFigur(n) : ladeSkelett()).then(r => (schritt(), r))));
const fl = F => (S.fluegel = baueFluegel(F)), schwert = baueSchwert(), H = baueHeld({ scene, FX, ton, welt: W, schwert, fluegel: fl }), G = baueGegner({ scene, FX, ton, welt: W, held: H });
const platz = (z, dx, r, s) => { const x = mitte(z) + dx; return [x, hoehe(x, z), z, r, s]; }, tiere = stehend('laeufer', [platz(-33, 11.5, 1.2, 1), platz(-61, -11, -.6, 1.06), platz(-68, 9, 2.2, .94), platz(-24, -12.5, .4, 1)]); scene.add(tiere);
H.gegner = () => G.liste; H.treffer = o => { bruchwand(o); saeulen(o); return G.treffer(o); }; H.pos.set(mitte(ORT.start[1]) + ORT.start[0], hoehe(0, ORT.start[1]), ORT.start[1]); H.blick = Math.PI;
const fx = realism(renderer, scene, camera, { sun, look: 'dry', enhance: false, reflection: false, haze: .38, glow: .20, sky: 0x93a3aa, bloom: .30, exposure: handy ? 1.36 : 1.12, focus: fokus, adaptive: !Q.has('test') }), lichter = lichtvorrat(scene, handy ? 4 : 9); fx.refresh();
const HELL = [['Normal', 1], ['Hell', 1.3], ['Sehr hell', 1.65]], grundlicht = renderer.toneMappingExposure; let hellNr = 0; try { hellNr = +localStorage.getItem('starwardens-hell') || 0; } catch {} const helligkeit = n => { hellNr = n % HELL.length; renderer.toneMappingExposure = grundlicht * HELL[hellNr][1]; try { localStorage.setItem('starwardens-hell', hellNr); } catch {} }; helligkeit(hellNr);

const BE = baueBeute({ scene, FX, ton, H });
/** Bruchwand im Hof: gibt nur schweren Hieben, Sprengungen und Sturzangriffen nach */
/** Basaltsäulen: schwere Hiebe zerlegen sie sofort, leichte brauchen drei */
function saeulen(o) { if (o.nur) return; W.basalt.schlag(o.pos, o.r, o.rundum ? null : o.richtung ?? H.blick, o.winkel || 1, o.schwer || o.wucht); }
W.basalt.beiBruch = (p, dir) => { FX.staub(p.setY(p.y + .8), 12, 2.4, 0x9a8168, .7); FX.truemmer(p, 16, 1.1, 0x4a4038, 7); FX.splitter(p, dir, 12, 1.2); FX.stoss(.6); ton('break'); };
W.basalt.beiStoss = p => { FX.funken(p, 12, null, 5); FX.staub(p, 3, .9, 0x9a8168); ton('clash'); };
function bruchwand(o) { const B = W.bruch; if (!B.zu || o.nur || S.lage !== 'spiel') return; const d = Math.hypot(o.pos.x - B.p.x, o.pos.z - B.p.z) - 3.4; if (d > o.r || B.t === S.zeit) return; B.t = S.zeit; const q = B.p.clone().setY(B.p.y + 1.6); q.x -= 3; if (!o.schwer) { FX.funken(q, 14, null, 5); FX.staub(q, 4, 1.2); if (!B.hohl) { B.hohl = true; hinweis('Dahinter klingt es hohl. Ein schwerer Hieb könnte reichen.', 4); } return; } B.kraft--; FX.stoss(.8); FX.truemmer(q, 18, 1.6, 0x6a5642, 7); FX.staub(q, 10, 2); ton('slam'); if (B.kraft > 0) return; W.brichAuf(); FX.truemmer(q, 60, 3, 0x6a5642, 10); FX.staub(q, 26, 3.6); ton('break'); S.funde.add('wand'); ort('Krails Versteck', 'Geheimer Ort entdeckt'); sichere(); }

// ---------- Anzeigen ----------
const UI = { boss: $('.boss'), hp: $('.hp i'), hpu: $('.hp u'), en: $('.en i'), held: $('.held'), stufe: $('.stufe'), ahnen: $('.ahnen'), hitze: $('.hitze'), hi: $('.hitze i'), ziel: $('.ziel'), zielT: $('.ziel span'), marke: $('.marke'), hinweis: $('.hinweis'), rede: $('.rede'), ort: $('.ort'), mat: $('.mat b'), za: $('.zaehler'), zab: $('.zaehler b'), aT: $('.auftrag b'), aD: $('.auftrag span'), slots: [...document.querySelectorAll('[data-slot]')] };
const sk = (e, v) => { const t = `scaleX(${klemm(v, 0, 1).toFixed(3)})`; if (e._t !== t) e.style.transform = e._t = t; }, tx = (e, v) => { if (e._v !== v) e.textContent = e._v = v; }, kl = (e, k, an) => { if (e['_' + k] !== an) e.classList.toggle(k, e['_' + k] = an); };
let hz, rz; const hinweis = (t, d = 3.2) => { if (UI.hinweis._v !== t) UI.hinweis.textContent = t; if (UI.hinweis._v !== t && t.includes('[[')) UI.hinweis.innerHTML = UI.hinweis.innerHTML.replace(/\[\[(\w+)\]\]/g, (_, n) => `<i class="zk">${symbol(n)}</i>`); UI.hinweis._v = t; UI.hinweis.classList.add('an'); clearTimeout(hz); hz = setTimeout(() => UI.hinweis.classList.remove('an'), d * 1000); };
const rede = (wer, t, d = 3.4) => { UI.rede.children[0].textContent = wer; UI.rede.children[1].textContent = t; UI.rede.classList.add('an'); clearTimeout(rz); rz = setTimeout(() => UI.rede.classList.remove('an'), d * 1000); };
const ort = (a, b) => { UI.ort.children[0].textContent = a; UI.ort.children[1].textContent = b; UI.ort.classList.add('an'); setTimeout(() => UI.ort.classList.remove('an'), 3600); };
const taste = (t, p, m) => I.art === 'pad' ? p : I.art === 'touch' ? m : t;
const auftrag = (t, p) => { S.auf = [t, p]; S.ziel = p; tx(UI.aT, t); };
const zahlen = Array.from({ length: 16 }, () => { const e = document.createElement('b'); $('.zahlen').append(e); return { e, t: 9, p: V(), x: 0 }; }); let zi = 0;
G.beiZahl = (p, n, k, pan) => { const o = zahlen[zi = (zi + 1) % zahlen.length]; o.e.textContent = n; o.e.className = k ? 'krit' : pan ? 'pan' : ''; o.t = 0; o.p.copy(p); o.x = Math.random() * 50 - 25; };
const bild = V(), schirm = (p, o) => { bild.copy(p).project(camera); o.x = (bild.x * .5 + .5) * innerWidth; o.y = (-bild.y * .5 + .5) * innerHeight; o.v = bild.z < 1; return o; }, sp = {};

// ---------- Beute ----------
const bg = new THREE.TorusGeometry(.13, .055, 6, 9), bm = new THREE.MeshStandardMaterial({ color: 0x8a7a68, metalness: .9, roughness: .35, emissive: 0x6a3a18, emissiveIntensity: .8 }), hg = new THREE.CapsuleGeometry(.07, .2, 4, 10), hm = new THREE.MeshStandardMaterial({ color: 0xbfc6c4, metalness: .6, roughness: .3, emissive: 0x7fa09c, emissiveIntensity: .9 });
function beute(p, n, heil = 0) { for (let i = 0; i < n + heil; i++) { const h = i >= n, m = new THREE.Mesh(h ? hg : bg, h ? hm : bm); m.position.copy(p).y += 1; scene.add(m); S.beute.push({ m, h, t: 0, v: V(Math.random() * 5 - 2.5, 4 + Math.random() * 3, Math.random() * 5 - 2.5) }); } }
function beuteUpdate(dt) { for (let i = S.beute.length - 1; i >= 0; i--) { const b = S.beute[i], p = b.m.position; b.t += dt; b.m.rotation.y += dt * 3; const d = bild.copy(H.pos).setY(H.pos.y + 1).sub(p), l = d.length(); if (b.t > .8 && l < 5) p.addScaledVector(d.normalize(), Math.min(l, dt * 13)); else { b.v.y -= 14 * dt; p.addScaledVector(b.v, dt); const y = hoehe(p.x, p.z) + .25; if (p.y < y) { p.y = y; b.v.set(0, 0, 0); } } if (b.t > .8 && l < .6) { if (b.h) { H.heile(H.hpMax * .22); ton('heal'); } else { H.material++; ton('coin'); } scene.remove(b.m); S.beute.splice(i, 1); } } }
G.beiTod = g => { S.besiegt++; if (g.art === 'legion') { H.gibXp(g.zw ? 160 : g.unik ? 80 : g.schwer ? 45 : 22); H.gibEnergie(8); beute(g.pos, g.zw ? 14 : g.unik ? 7 : g.schwer ? 4 : 2, g.zw ? 3 : g.unik ? 2 : Math.random() < .28 ? 1 : 0);
  if (g.zw) { UI.boss.classList.remove('an'); BE.lege({ eintreiber: 'hammerkopf', kettenwart: 'kettenhemd', waechter: 'waechterklinge' }[g.typ], g.pos); } if (g.unik) { S.unikate.add(g.unik); hinweis(`${g.name} ist gefallen`, 2.6); BE.lege(UNIKATE[g.unik].beute, g.pos); }
  if (!g.zw && !g.unik && Math.random() < (S.phase === 'grube' ? .05 : .07)) { const frei = STREU.filter(i => !H.items.includes(i)); if (frei.length) BE.lege(frei[Math.random() * frei.length | 0], g.pos); } } else if (g.typ === 'verdict') szeneSieg(); else if (g.typ === 'jack') S.jackFiel = true; };
G.beiBruch = g => { hinweis('Panzer gebrochen. Jetzt angreifen!', 3); };
G.beiWarnung = x => { S.warnT = x.warn; };
H.beiStufe = n => hinweis(`Stufe ${n}. Drei Lernpunkte für dein Arsenal (${taste('T', 'Ansicht-Taste', 'Pause')})`, 4);
H.beiHitze = () => hinweis('Rechter Flügel überhitzt', 2); H.beiNichtVoll = (was, v) => hinweis(was === 'wut' ? `Wut ${Math.floor(v)} %. Sie wächst mit jedem Treffer, den du einsteckst` : `Ehre ${Math.floor(v)} %. Sie wächst mit jedem Treffer, den du austeilst`, 1.8);
H.beiVolleLeiste = was => { H.beiMeldung(H.pos.clone().setY(H.pos.y + 2.7), was === 'wut' ? 'Wut entfesselt' : 'Ehre erfüllt'); ton(was === 'wut' ? 'roar' : 'equipW'); };
H.beiPause = s => hinweis(`Noch ${Math.ceil(s)} Sekunden`, 1.2); H.beiKunstLeer = i => { const s = Math.max(H.sperre, H.kunstPause[H.kunst[i]] || 0); if (s > 0 && H.kunst[i] && !H.kuenste.name(H.kunst[i])?.passiv) H.beiPause(s); }; H.beiLeer = n => hinweis(`Dafür braucht Solaris ${n || 50} Energie`, 1.6);
G.beiPhase = g => { if (g.typ === 'waechter') return rede('Erster Wächter', 'Flügelschlag erkannt. Zweite Prüfung.', 3.2); rede('Krail', g.typ === 'eintreiber' ? 'Du bist mir im Weg, Eintreiber. Hol dir Verstärkung.' : 'Halt ihn fest! Die Züge fahren heute Nacht!', 3.6); const l = g.typ === 'eintreiber' ? [[-9, 'spreng'], [9, 'spreng']] : [[-10, 'klinge'], [10, 'trommel']]; for (const [dx, typ] of l) { const z = klemm(g.pos.z - 6, S.phase === 'eintreiber' ? -80 : -250, S.phase === 'eintreiber' ? -36 : -176); G.legion(mitte(z) + dx, z, { typ }); } };
G.beiRasend = g => hinweis(`${g.name} rast vor Wut`, 3);
H.beiAhnen = (s, folge) => { if (s) ort(STUFEN[s].name, ['', 'Kleiner Kraftanteil', 'Halbe Kraft', 'Höchstens 12 Sekunden'][s]); if (folge) hinweis({ muede: 'Die Kraft weicht. Solaris ist erschöpft.', schwer: 'Arme schwer, Hiebe ungenau.', schwach: 'Alles verbraucht. Solaris ist geschwächt.' }[folge]); };
H.beiTod = () => { S.tode++; setTimeout(() => tafel('Solaris fällt', 'Khepri braucht dich. Steh auf.', [['Weiter am letzten Leuchtfeuer', () => zurueck()], ...(lies(SCHNELL) ? [['Schnellstand laden', () => schnellLaden()]] : [])]), 1900); };

// ---------- Kampfanzeige: Warnzeichen, Haltung, Kombofolge, Ladebalken ----------
const feinde = Array.from({ length: 12 }, () => { const e = document.createElement('div'); e.className = 'feind'; e.innerHTML = '<i></i><b><u></u></b><b class="ha"><u></u></b><span></span>'; $('.zahlen').after(e); return e; });
const spurE = $('.folge'), ladeE = $('.ladung'), ladeT = ladeE.querySelectorAll('i'), ladeU = ladeE.querySelector('span');
const zeichen = k => `<i class="hz ${k.toLowerCase()}">${symbol({ L: 'schlag', S: 'charge', C: 'charge', D: 'dash', P: 'schild' }[k])}</i>`;
H.beiMeldung = (p, t) => { for (const x of zahlen) if (x.e.className === 'wort') { x.t = 9; x.e.style.opacity = 0; } const o = zahlen[zi = (zi + 1) % zahlen.length]; o.e.textContent = t; o.e.className = 'wort'; o.t = -.35; o.p.copy(p); o.x = -30; };
H.beiTechnik = T => { spurE.classList.add('treffer'); clearTimeout(S.trefferT); S.trefferT = setTimeout(() => spurE.classList.remove('treffer'), 420); if (T.preis) neben('technik'); };
H.beiVoll = g => { S.nah = g.art === 'mech' ? 0 : 1.15; neben('voll'); };
function kampfAnzeige() {
  let i = 0; for (const g of G.liste) { if (g.tot || g.z === 'an' || g.z === 'puppe' || i >= 12) continue; const mech = g.art === 'mech', nah = g.pos.distanceTo(H.pos) < (mech ? 60 : 17); if (!nah) continue; schirm(bild2.copy(g.pos).setY(g.pos.y + (mech ? Math.min(g.hoehe * .5, H.pos.y - g.pos.y + 7) : (g.hoehe || 2) + .35)), sp); if (!sp.v) continue; const e = feinde[i++], warnt = g.z === 'schlag' && !g.getan, reif = g.z === 'gebrochen' || (mech && g.z === 'taumel' && !g.zerlegt);
    e.style.transform = `translate(${sp.x | 0}px,${sp.y | 0}px)`; tx(e.children[3], g.unik ? `${g.name}${g.eig.length ? ' · ' + g.eig.map(x => EIG[x]).join(', ') : ''}` : ''); const kls = 'feind an' + (mech || g.zw ? ' mech' : '') + (g.unik ? ' unik' : '') + (g.schild > 0 ? ' schild' : '') + (reif ? ' reif' : warnt ? (g.rot ? ' rot' : ' gold') : ''); if (e.className !== kls) e.className = kls; if (!mech && !g.zw) { sk(e.children[1].firstChild, g.hp / g.hpMax); sk(e.children[2].firstChild, (g.haltung || 0) / 100); } }
  for (; i < 12; i++) if (feinde[i].className !== 'feind') feinde[i].className = 'feind';
  const f = H.comboZeit > 0 && H.kette ? H.kette : H.letzteZeit > 0 ? H.letzte : ''; if (S.folge !== f) { S.folge = f; if (f) spurE.innerHTML = [...f].map(zeichen).join(''); } kl(spurE, 'an', !!f);
  kl(ladeE, 'an', H.lade > .1); if (H.lade > 0) { let v = 0; LADEN.forEach((b, n) => { sk(ladeT[n], (H.lade - v) / (b - v)); v = b; }); tx(ladeU, ['Laden', 'Stufe I', 'Stufe II', 'Stufe III'][H.ladeStufe || 0]); kl(ladeE, 'voll', H.ladeStufe === 3); }
}
const bild2 = V();

// ---------- Ziele ----------
const HAUPT = [['markt', 'Den Markt von Khepri befreien'], ['eintreiber', 'Den Eintreiber stellen'], ['hof', 'Das Gefangenenlager im Minenhof öffnen'], ['kettenwart', 'Dem Kettenwärter die Schlüssel nehmen'], ['jack', 'Gallows Jack und Iron Verdict zu Fall bringen'], ['buch', 'Krails Frachtbuch sichern, den Beweis gegen ihn']];
const NEBEN = { parade: ['Fünf Angriffe parieren', 5], geist: ['Dreimal im letzten Moment ausweichen', 3], voll: ['Fünf Gegner vollstrecken', 5], technik: ['Drei erlernte Techniken einsetzen', 3], serie: ['30 Treffer am Stück', 1] };
const GEHEIM = { nadel: 'Irians Felsnadel', wand: 'Krails Versteck', dach: 'Dächer der Wasserhändler', waechter: 'Der erste Wächter', tresor: 'Krails Tresor' };
/** Schwingen, die Bosse freigeben. ort: was damit neu erreichbar ist */
const GABEN = {
  gleiten: { name: 'Gleiten', von: 'Im Hammer des Eintreibers steckte der Splint deines rechten Flügels.', wie: () => taste('Abspringen und Leertaste halten', 'Abspringen und A halten', 'Abspringen und die Sprungtaste halten'), ort: 'Über der Schlucht trägt dich der Wind. Dort steht auch eine Felsnadel.' },
  doppel: { name: 'Doppelsprung', von: 'Der Kettenwärter trug zwei deiner Schwungfedern am Gürtel.', wie: () => taste('In der Luft noch einmal Leertaste', 'In der Luft noch einmal A', 'In der Luft noch einmal die Sprungtaste'), ort: 'Am Markt liegen zwei Vorsprünge mit dem Flügelzeichen. Leuchtfeuer bringen dich hin.' },
  aufwind: { name: 'Aufwind', von: 'Der erste Wächter verneigt sich und gibt dir seine Schwinge.', wie: () => 'Ein dritter Flügelschlag nach dem Doppelsprung', ort: 'Links im Minenhof steht Krails Tresor. Er ist oben offen.' } };
/** Fähigkeit lernen. Die Tafel kommt, sobald keine Szene und kein Kampf läuft */
function lerneGabe(id) { if (H.gabe.has(id)) return; H.gabe.add(id); (S.neueGaben ||= []).push(id); S.gabeT = 4.6; sichere(); }
function zeigeGabe(dt) { if (!S.neueGaben?.length || H.kampf || !H.boden || (S.gabeT -= dt) > 0) return false; const a = GABEN[S.neueGaben.shift()]; ton('lootU'); ton('level'); FX.welle(H.pos, 7, .8); FX.staub(H.pos, 14, 1.8); S.fluegel.schlag(); UI.rede.classList.remove('an'); tafel(a.name, '', [['Weiter', weiter]]); const p = $('.tafel p'), z = (k, t) => { const e = document.createElement(k); e.textContent = t; return e; }; p.replaceChildren(z('small', 'Neue Fähigkeit'), z('span', a.von), z('b', a.wie()), z('span', a.ort)); p.classList.add('gabe'); return true; }
/** Fuß der Vorsprünge: x, z, nötige Gabe, Fundkennung */
const FUSS = [[23, -60, 'doppel', 'dach'], [-35, -72, 'doppel', 'waechter'], [-33, -232, 'aufwind', 'tresor']], sucht = k => ({ nadel: H.gabe.has('gleiten') ? 'In der Schlucht, rechts unter den Schienen' : 'Braucht Gleiten', wand: 'Eine hohle Wand im Minenhof', dach: H.gabe.has('doppel') ? 'Am Markt rechts, über den Häusern' : 'Braucht den Doppelsprung', waechter: H.gabe.has('doppel') ? 'Am Markt links, hinter der Rampe' : 'Braucht den Doppelsprung', tresor: H.gabe.has('aufwind') ? 'Links im Minenhof, oben offen' : 'Braucht Aufwind' })[k];
S.haupt = {}; S.neben = {};
function neben(n) { const [t, soll] = NEBEN[n], v = S.neben[n] || 0; if (v >= soll) return; S.neben[n] = v + 1; if (v + 1 === soll) { H.punkte++; ton('level'); hinweis(`Nebenziel geschafft: ${t}. +1 Lernpunkt`, 3.6); } }

// ---------- Arsenal: Techniken, Kampfkünste, Waffen ----------
let reiter = 'kombo';
const el = (tag, kls, html) => { const e = document.createElement(tag); if (kls) e.className = kls; if (html != null) e.innerHTML = html; return e; };
function technikTafel(zurueckZu = weiter) {
  lage('tafel'); const T = $('.techniken'); T.hidden = false; const baum = T.querySelector('.baum'), liste = T.querySelector('ul'), leg = T.querySelector('.legende');
  const knopf = (t, f, aus) => { const b = el('button', '', t); b.disabled = !!aus; b.onclick = () => { f(); mal(); }; return b; };
  const zeile = (links, name, text, rechts, kls) => { const li = el('li', kls); li.append(el('span', 'kette', links), el('div', '', `<b>${name}</b><small>${text}</small>`)); const x = el('div', 'tun'); x.append(...rechts); li.append(x); return li; };
  const mal = () => {
    T.querySelector('.punkte').textContent = `${H.punkte} ${H.punkte === 1 ? 'Lernpunkt' : 'Lernpunkte'}`; T.querySelector('.ep').innerHTML = `Stufe ${H.stufe}<i><u style="transform:scaleX(${H.xp / H.xpNaechste()})"></u></i><small>${H.xp} / ${H.xpNaechste()} EP</small>`; T.querySelectorAll('[data-reiter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.reiter === reiter)); T.dataset.reiter = reiter;
    if (reiter === 'technik') { leg.innerHTML = `${zeichen('L')} leicht ${zeichen('S')} schwer ${zeichen('C')} geladen ${zeichen('D')} nach Ausweichen ${zeichen('P')} nach Parade`;
      liste.replaceChildren(...TECHNIK.filter(t => t.luft || /[DPC]/.test(t.f)).map(t => { const hat = H.kann.has(t.id); return zeile([...t.f].map(zeichen).join(''), t.name, (t.luft ? 'In der Luft. ' : '') + t.text, [hat ? el('em', '', 'Gelernt') : knopf(`Lernen (${t.preis})`, () => H.lerne(t.id) && ton('equipW'), H.punkte < t.preis)], hat ? 'hat' : H.punkte >= t.preis ? 'geht' : ''); })); }
    baum.hidden = reiter !== 'kombo'; liste.hidden = reiter === 'kombo'; if (reiter === 'kombo') { leg.innerHTML = `${zeichen('L')} leicht ${zeichen('S')} schwer ${zeichen('C')} geladen`; maleBaum(baum, { H, zeichen, ton, neu: mal }); }
    if (reiter === 'kunst') { const n = i => H.kuenste.name(H.kunst[i])?.name || 'leer'; leg.textContent = `${taste('X', 'LB + X', 'Taste 1')}: ${n(0)}. ${taste('C', 'LB + Y', 'Taste 2')}: ${n(1)}. Zwei aktive oder eine aktive und eine passive, nie zwei passive.`;
      const z = k => { const hat = H.kunstKann.has(k.id), wo = H.kunst.indexOf(k.id), an = i => { const o = H.kuenste.name(H.kunst[1 - i]); return k.passiv && o?.passiv && o.id !== k.id; }; return zeile(k.passiv ? 'Passiv' : `${k.pause} s`, k.name, k.text, hat ? [0, 1].map(i => { const b = knopf(i ? taste('C', 'Y', '2') : taste('X', 'X', '1'), () => { if (H.kuenste.lege(i, k.id) === 'ok') { ton('equip'); arsenalZeigen(); } }, an(i)); if (wo === i) b.className = 'liegt'; b.setAttribute('aria-label', `${k.name} auf Taste ${i + 1}`); return b; }) : [knopf(`Lernen (${k.preis})`, () => { if (H.lerneKunst(k.id)) { ton('equipW'); if (!H.kunst[1]) H.kuenste.lege(1, k.id); arsenalZeigen(); } }, H.punkte < k.preis)], hat ? 'hat' : H.punkte >= k.preis ? 'geht' : ''); };
      liste.replaceChildren(...KUNST.map(z), ...PASSIV.map(z)); }
    if (reiter === 'special') { const n = i => SPECIALS[H.slots[i]]?.name || 'leer'; leg.textContent = `Ehre${taste(' (Q)', ' (RB)', '')}: ${n(0)}, lädt beim Austeilen. Wut${taste(' (E)', ' (RT)', '')}: ${n(1)}, lädt beim Einstecken.`;
      liste.replaceChildren(...Object.entries(SPECIALS).sort((a, b) => H.specialKann.has(b[0]) - H.specialKann.has(a[0])).map(([id, k]) => { const hat = H.specialKann.has(id), wo = H.slots.indexOf(id); if (!hat && k.fund) return zeile('', 'Noch nicht gefunden', { comet: 'Liegt auf einer Felsnadel im Wind', feathers: 'Krail schreibt es nicht in die Bücher', oath: 'Der Kettenwärter hat es verschlossen' }[id], [], ''); return zeile(k.fund ? 'Fund' : 'Schule', k.name, k.text, hat ? [0, 1].map(i => { const b = knopf(i ? 'Wut' : 'Ehre', () => { if (wo === 1 - i) H.slots[1 - i] = H.slots[i]; H.slots[i] = id; ton('equip'); slotsZeigen(); }); if (wo === i) b.className = 'liegt'; b.setAttribute('aria-label', `${k.name} auf Platz ${i ? 'Wut' : 'Ehre'}`); return b; }) : [knopf('Lernen (2)', () => { H.punkte -= 2; H.specialKann.add(id); if (!H.slots[1]) { H.slots[1] = id; slotsZeigen(); } ton('equipW'); }, H.punkte < 2)], hat ? 'hat' : H.punkte >= 2 ? 'geht' : ''); })); }
    if (reiter === 'item') { leg.textContent = `${H.items.length} von ${ITEMS.length} gefunden. Je ein Stück für Klinge, Rüstung und Amulett.`;
      liste.replaceChildren(...[...ITEMS].sort((a, b) => H.items.includes(b.id) - H.items.includes(a.id)).map(x => { const hat = H.items.includes(x.id); return hat ? zeile(PLATZ[x.platz], x.name, `${x.text}. <q>${x.spruch}</q>`, [(() => { const b = knopf(H.traegt(x.id) ? 'Ablegen' : 'Anlegen', () => { H.lege(x.id); ton('equip'); }); if (H.traegt(x.id)) b.className = 'liegt'; return b; })()], 'hat rang' + x.rang) : zeile(PLATZ[x.platz], 'Noch nicht gefunden', x.rang === 2 ? 'Legendär. Zwischenbosse und Verstecke' : 'Unikate, Truhen, seltene Beute', [], ''); })); }
    if (reiter === 'waffe') { leg.textContent = `${H.waffen.length} von ${WAFFEN.length} gefunden. ${taste('V schießt, B wechselt', 'LT schießt, Steuerkreuz wechselt', 'Das Waffenzeichen feuert, die Pfeile wechseln')}. Nahkampftreffer füllen die Munition.`;
      liste.replaceChildren(...WAFFEN.map(w => { const i = H.waffen.indexOf(w.id); return i < 0 ? zeile('', 'Noch nicht gefunden', w.id === 'schwarm' ? 'Gallows Jack trägt sie bei sich' : 'Liegt irgendwo in Khepri auf einer Kiste', [], '') : zeile(`${Math.floor(100 / w.kosten)} Schuss`, w.name, w.text, [i === H.waffeNr ? el('em', '', 'In der Hand') : knopf('Nehmen', () => { H.waffeNr = i; ton('equip'); })], 'hat'); })); }
  };
  T.querySelectorAll('[data-reiter]').forEach(b => { b.onclick = () => { reiter = b.dataset.reiter; T.scrollTop = 0; mal(); zeigeTour(reiter); }; }); mal(); requestAnimationFrame(() => zeigeTour(reiter)); T.querySelector('.hilfe').onclick = () => zeigeTour(reiter, true); T.querySelector('.zu').onclick = () => { T.hidden = true; sichere(); zurueckZu(); };
}
const kunstE = [...document.querySelectorAll('[data-kunst]')], waffeE = $('.waffe');
/** Steuerungstafel am Handy: Zeichen statt Tasten */
const TOUCH = [['schlag', 'Leichter Hieb'], ['charge', 'Schwerer Hieb, halten lädt in 3 Stufen'], ['dash', 'Ausweichen'], ['sprung', 'Springen. Mehr Flügelkraft lernst du von Bossen'], ['schild', 'Parade, halten für Flügelschild'], ['aurora', 'Ehre-Special: lädt, wenn du triffst'], ['roar', 'Wut-Special: lädt, wenn du getroffen wirst'], ['klingensturm', 'Kampfkünste, je nach Wahl'], ['ahnen', 'Ahnenstufe bei voller Energie'], ['feuer', 'Schießen, zeigt deine Waffe'], ['wechsel', 'Waffe wechseln'], ['ziel', 'Ziel festhalten'], ['aktion', 'Aktion'], ['pause', 'Pause, Arsenal, Speichern']];
function touchTafel() { const d = $('.steuerung'); if (I.art !== 'touch' || d.classList.contains('mitbild')) return; d.classList.add('mitbild'); d.innerHTML = TOUCH.map(([n, t]) => `<div><dt><i class="zk">${symbol(n)}</i></dt><dd>${t}</dd></div>`).join(''); }
$('.steuerung').addEventListener('click', e => { e.stopPropagation(); e.currentTarget.hidden = true; });
const feuerE = document.querySelector('[data-taste=feuer]'); for (const [n, t] of Object.entries({ schlag: 'Leichter Hieb', charge: 'Schwerer Hieb, halten lädt', dash: 'Ausweichen', sprung: 'Sprung', schild: 'Parade, halten für Flügelschild', ahnen: 'Ahnenkraft', aktion: 'Aktion', feuer: 'Schuss', wechsel: 'Waffe wechseln', ziel: 'Ziel festhalten', pause: 'Pause' })) zeichne(document.querySelector(`[data-taste=${n}]`), n, '', t);
/** Zeichen in der Leiste rechts unten */
function zeichen2(zeile, n) { let e = zeile.querySelector('.bild'); if (!e) { e = document.createElement('i'); e.className = 'bild'; zeile.append(e); } if (e._n !== n) { e._n = n; e.innerHTML = symbol(n); } }
function arsenalZeigen() { H.kunst.forEach((id, i) => { const k = id && H.kuenste.name(id), t = document.querySelector(`[data-taste=kunst${i + 1}]`); tx(kunstE[i].children[1], k ? k.name : 'leer'); zeichen2(kunstE[i], k ? k.passiv ? 'passiv' : k.id : 'leer'); kunstE[i].classList.toggle('passiv', !!k?.passiv); zeichne(t, k ? k.passiv ? 'passiv' : k.id : 'leer', '', k ? k.name : 'Kampfkunst, leer'); t.classList.toggle('passiv', !k || !!k.passiv); }); }
/** Pause als ablaufender Kreis mit Restsekunden, am Handyknopf und in der Leiste */
function pausenKreis(taste, zeile, rest, ges) { const p = rest > 0 ? klemm(rest / ges, 0, 1) : 0, v = `${Math.round(p * 100)}%`, s = p ? Math.ceil(rest) : ''; for (const e of [taste, zeile.querySelector('.bild')]) if (e) { if (e._p !== v) { e._p = v; e.style.setProperty('--p', v); } if (e.dataset.s !== String(s)) e.dataset.s = s; } return p <= 0; }
const wart = (id, P, ges) => { const r = P[id] || 0; return r > H.sperre ? [r, ges] : [H.sperre, SPERRE]; };
function arsenalLauf() { H.kunst.forEach((id, i) => { const k = id && H.kuenste.name(id); kl(kunstE[i], 'da', pausenKreis(document.querySelector(`[data-taste=kunst${i + 1}]`), kunstE[i], ...(k && !k.passiv ? wart(id, H.kunstPause, k.pause) : [0, 1])) && !!k); });
  H.slots.forEach((id, i) => { const t = document.querySelector(`[data-taste=special${i + 1}]`), v = H[i ? 'wut' : 'ruhm'], b = UI.slots[i].querySelector('.bild'), p = Math.round(100 - v) + '%', voll = !!id && v >= 100; for (const e of [t, b]) if (e && e._p !== p) { e._p = p; e.style.setProperty('--p', p); } kl(UI.slots[i], 'da', voll); kl(t, 'arm', !!id && !voll); kl(t, 'voll', voll); if (b) kl(b, 'voll', voll); }); const w = H.fern.waffe(); kl(body, 'bewaffnet', !!w); if (w) { tx(waffeE.children[1], w.kurz); zeichen2(waffeE, w.id); zeichne(feuerE, w.id, '', `Schuss: ${w.name}`); sk(waffeE.querySelector('u'), H.mun / 100); kl(waffeE, 'leer', H.mun < w.kosten); } }
H.beiWaffe = w => { ort(w.name, w.text); hinweis(H.waffen.length === 1 ? `${taste('V', 'LT', '[[feuer]]')} schießt. Nahkampftreffer füllen die Munition.` : `${taste('B', 'Steuerkreuz', '[[wechsel]]')} wechselt die Waffe`, 5); sichere(); };
H.beiLeerMun = () => hinweis('Leer. Nahkampftreffer füllen die Munition.', 1.4); H.beiKunst = k => H.beiMeldung(bild2.copy(H.pos).setY(H.pos.y + 2.5), k.name);
/** Waffenkisten, die noch nicht gefunden sind */
function kisten() { H.fern.raeumen(); for (const w of WAFFEN) if (w.z != null && !H.waffen.includes(w.id)) { const x = w.x ?? mitte(w.z) + w.dx, p = V(x, 0, w.z); W.stoss(p, .8); p.y = hoehe(p.x, p.z); H.fern.lege(w, p); } }
/** Truhen, Aufzeichnungen und Leuchtfeuer nach dem Spielstand aufbauen */
let dinge = [];
function aufbau() { W.basalt.neu();
  BE.raeumen(); for (const d of dinge) scene.remove(d.g); dinge = []; kisten(); if (S.funde.has('wand') && W.bruch.zu) W.brichAuf();
  const nz = V(NADEL[0], 0, NADEL[1]); nz.y = hoehe(nz.x, nz.z); BE.truhe('nadel', nz, -.6, S.funde.has('nadel'), () => fundTruhe('nadel', 'irianstein', 'comet')); const kz = V(KAMMER.x1 + 2, 0, KAMMER.z); kz.y = hoehe(kz.x, kz.z); BE.truhe('kammer', kz, -Math.PI / 2, S.funde.has('kammer'), () => fundTruhe('kammer', 'sternkarte', 'feathers'));
  for (const [id, [x, z], w, it, sagt] of [['dach', DACH, -Math.PI / 2, 'schwingenfibel', 'Von hier oben hat jemand jeden Zug gezählt. Und geschwiegen.'], ['tresor', TRESOR, Math.PI / 2, 'sternpanzer', 'Rüstung der Sternenwacht. Krail wusste genau, was er da einsperrt.']]) { const p = V(x, 0, z); p.y = hoehe(x, z); BE.truhe(id, p, w, S.funde.has(id), () => { fundTruhe(id, it, null, sagt); ort(GEHEIM[id], 'Geheimer Ort entdeckt'); }); }
  const papier = new THREE.MeshStandardMaterial({ color: 0xcdbb98, roughness: .95, side: THREE.DoubleSide, emissive: 0x6a5a3c, emissiveIntensity: .5 }), stahl = new THREE.MeshStandardMaterial({ color: 0x4a443e, roughness: .6, metalness: .7 }), glut = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff8a3a).multiplyScalar(2.4) });
  for (const n of NOTIZEN) if (!S.funde.has(n.id + '-n')) { const p = bei(n.z, n.dx), g = new THREE.Group(), k = new THREE.Mesh(new THREE.BoxGeometry(.7, .8, .5), stahl), b = new THREE.Mesh(new THREE.PlaneGeometry(.34, .46), papier); W.stoss(p, .8); p.y = hoehe(p.x, p.z); k.position.y = .4; b.position.y = .82; b.rotation.set(-Math.PI / 2 + .1, 0, .3); k.castShadow = true; g.add(k, b); g.position.copy(p); scene.add(g); dinge.push({ g, n, p }); }
  for (const f of FEUER) { const p = bei(f.z, f.dx), g = new THREE.Group(), T = (geo, m, y, x = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }; W.stoss(p, 1); p.y = hoehe(p.x, p.z); T(new THREE.CylinderGeometry(.42, .55, .3, 8), stahl, .15); T(new THREE.CylinderGeometry(.06, .09, 2, 8), stahl, 1.2); T(new THREE.CylinderGeometry(.46, .2, .34, 12, 1, true), stahl, 2.3); for (let i = 0; i < 3; i++) { const a = i * 2.09, o = T(new THREE.BoxGeometry(.05, .9, .05), stahl, .55, Math.sin(a) * .3, Math.cos(a) * .3); o.rotation.set(-Math.cos(a) * .5, 0, Math.sin(a) * .5); } const gl = T(new THREE.IcosahedronGeometry(.3, 1), glut, 2.42); gl.visible = S.feuer.has(f.id); g.position.copy(p); scene.add(g); dinge.push({ g, f, p, gl }); if (gl.visible) feuerLicht({ f, p }); }
}
function fundTruhe(id, it, sp, sagt) { S.funde.add(id); H.material += 12; H.punkte += 2; BE.nimm(it); if (!sp) { setTimeout(() => rede('Solaris', sagt, 4), 3800); return sichere(); } H.specialKann.add(sp); setTimeout(() => ort(SPECIALS[sp].name, `Neues Special: ${SPECIALS[sp].text}`), 2600); if (id === 'nadel') setTimeout(() => S.phase !== 'vor' && rede('Solaris', 'Irian. Du wusstest, dass ich eines Tages springe.', 4), 5200); else setTimeout(() => rede('Solaris', 'Ein Tor auf der Karte, und mein Name daneben. Seit zwölf Jahren.', 4), 5200); sichere(); }
const brennt = new Set(), feuerLicht = d => { if (brennt.has(d.f.id)) return; brennt.add(d.f.id); W.lichter.push(d.p.clone().setY(d.p.y + 2.9)); };
/** Rast am Leuchtfeuer: heilt und speichert */
function rast(d) { const neu = !S.feuer.has(d.f.id); S.feuer.add(d.f.id); d.gl.visible = true; feuerLicht(d); FX.funken(d.p.clone().setY(d.p.y + 2.5), 40, null, 4); ton(neu ? 'fire' : 'heal'); H.heile(999); H.mun = 100; H.hitze = 0; lager(H.pos); hinweis(neu ? `Leuchtfeuer entzündet: ${d.f.name}. Gespeichert.` : 'Gerastet und gespeichert', 2.8); if (!neu) reiseTafel(d.f); }
/** Schnellreise zwischen entzündeten Leuchtfeuern, solange nichts kämpft */
function reiseTafel(hier) { const l = FEUER.filter(f => f !== hier && S.feuer.has(f.id)); if (!l.length || !['bruecke', 'schmiede'].includes(S.phase)) return; tafel('Leuchtfeuer', 'Gerastet und gespeichert. Wohin?', [['Hierbleiben', weiter], ...l.map(f => [f.name, () => reise(f)])]); }
function reise(f) { lage('spiel'); S.reist = true; $('.blende').classList.add('zu'); ton('zug'); setTimeout(() => { const p = bei(f.z, f.dx + (f.dx > 0 ? -1.6 : 1.6)); W.stoss(p, .6); p.y = hoehe(p.x, p.z); H.pos.copy(p); H.v.set(0, 0, 0); Object.assign(H, { boden: true, spruenge: 0, move: null, gleitet: false, dash: 0 }); H.reihe.length = 0; S.fest = null; H.blick = S.yaw = f.id === 'schacht' ? -Math.PI / 2 : H.gabe.has('doppel') && f.z > ORT.kante ? 0 : Math.PI; kInit = false; lager(H.pos); ort(f.name, 'Leuchtfeuer'); S.reist = false; $('.blende').classList.remove('zu'); }, 520); }

// ---------- Spielstand ----------
const LAGER = 'starwardens-khepri';
const SCHNELL = LAGER + '-schnell', schreib = (k, d) => { try { localStorage.setItem(k, JSON.stringify(d)); return true; } catch { return false; /* privater Modus */ } }, lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
/** Fortschritt der Figur, unabhängig vom Ort. hpMax ohne den Bonus der Rüstung */
const figur = () => ({ stufe: H.stufe, xp: H.xp, hpMax: H.hpMax - H.wert('hp'), klinge: H.klinge, material: H.material, punkte: H.punkte, baum: 1, kann: [...H.kann], kunstKann: [...H.kunstKann], kunst: H.kunst, waffen: H.waffen, waffeNr: H.waffeNr, slots: H.slots, ruhm: H.ruhm, wut: H.wut, specialKann: [...H.specialKann], items: H.items, trag: H.trag, gaben: [...H.gabe], rekord: S.rekord || 0 });
const lauf = () => ({ haupt: S.haupt, neben: S.neben, runde: S.runde || 0, ahnenFrei: H.ahnenFrei, druck: G.druck || 3, funde: [...S.funde], feuer: [...S.feuer], unikate: [...S.unikate], tor: S.tor, spielzeit: S.spielzeit, tode: S.tode, besiegt: S.besiegt });
/** Die Kampfgrube schreibt nur die Figur, nie den Ort der Geschichte */
function sichere() { if (S.phase === 'training') return true; if (S.phase === 'grube') return schreib(LAGER, { ...stand(), ...figur() }); return schreib(LAGER, { ...figur(), ...lauf(), phase: S.punkt?.phase, ort: S.punkt && [S.punkt.p.x, S.punkt.p.y, S.punkt.p.z] }); }
const stand = () => lies(LAGER);
function ladeStand(d) {
  const g = (v, sonst) => v ?? sonst, liste = (v, sonst) => Array.isArray(v) ? v : sonst;
  { const w = d.runde > 0, h = d.haupt || {}, spaet = ['hof', 'kettenwart', 'tor', 'schmiede', 'arena', 'verdict', 'sieg'].includes(d.phase); H.gabe = new Set(liste(d.gaben, [(w || h.eintreiber || spaet || d.phase === 'bruecke') && 'gleiten', (w || h.kettenwart) && 'doppel'].filter(Boolean))); S.neueGaben = []; }   // ältere Stände: aus dem Fortschritt ableiten H.trag = { klinge: null, ruestung: null, amulett: null };
  Object.assign(H, { stufe: g(d.stufe, 1), xp: g(d.xp, 0), hpMax: g(d.hpMax, 100), klinge: g(d.klinge, 0), material: g(d.material, 0), punkte: g(d.punkte, 1), kann: ergaenze(new Set([...TECHNIK.filter(t => !t.preis).map(t => t.id), ...FREI, ...(d.baum ? [] : ['lade2', 'lade3']), ...liste(d.kann, [])])), kunstKann: new Set(liste(d.kunstKann, ['klingensturm'])), kunst: liste(d.kunst, ['klingensturm', null]).slice(), waffen: [...new Set(liste(d.waffen, []))].filter(w => WAFFEN.some(x => x.id === w)), ruhm: g(d.ruhm, 0), wut: g(d.wut, 0), slots: (x => x[0] && x[1] ? x.slice() : ['aurora', 'roar'])(liste(d.slots, [])), ahnenFrei: g(d.ahnenFrei, 0), items: liste(d.items, []).filter(item) });
  H.waffeNr = Math.min(g(d.waffeNr, 0), Math.max(0, H.waffen.length - 1)); H.specialKann = new Set([...liste(d.specialKann, []), 'roar', 'aurora', ...H.slots.filter(Boolean)]); for (const k in d.trag || {}) if (H.items.includes(d.trag[k]) && item(d.trag[k]).platz === k) H.trag[k] = d.trag[k]; H.hpMax += H.wert('hp'); H.hp = H.hpMax;
  Object.assign(S, { haupt: { ...d.haupt }, neben: { ...d.neben }, runde: g(d.runde, 0), rekord: g(d.rekord, 0), funde: new Set(liste(d.funde, [])), feuer: new Set(liste(d.feuer, [])), unikate: new Set(liste(d.unikate, [])), tor: g(d.tor, 0), spielzeit: g(d.spielzeit, 0), tode: g(d.tode, 0), besiegt: g(d.besiegt, 0) }); G.druck = g(d.druck, 3); slotsZeigen(); arsenalZeigen();
}
/** Schnellspeichern: überall außer im Kampf und in Szenen */
const schnellGeht = () => S.phase !== 'grube' && !S.szene && !S.wellen && !G.lebend() && !H.tot && H.boden && ['markt', 'bruecke', 'schmiede', 'sieg'].includes(S.phase);
function schnellSichern() { if (!schnellGeht()) { hinweis(S.phase === 'grube' ? 'In der Kampfgrube wird von selbst gespeichert' : 'Im Kampf und in der Luft kann Solaris nicht speichern', 2.4); ton('tick'); return false; } const ok = schreib(SCHNELL, { ...figur(), ...lauf(), phase: S.phase, ort: H.pos.toArray(), blick: H.blick, hp: H.hp, en: H.en, mun: H.mun, zeit: Date.now() }); hinweis(ok ? `Schnell gespeichert. ${taste('F9', 'Pause', 'Pause')} lädt.` : 'Dieser Browser erlaubt kein Speichern', 2.4); ton(ok ? 'level' : 'tick'); return ok; }
function schnellLaden() { const d = lies(SCHNELL); if (!d?.ort) { hinweis('Noch kein Schnellstand vorhanden', 2); return false; } if (S.szene) return false; ladeStand(d); G.haerte = 1 + (S.runde || 0) * .35; S.punkt = { phase: d.phase, p: V(...d.ort), blick: d.blick }; S.voll = { hp: d.hp, en: d.en, mun: d.mun }; zurueck(true); return true; }

const pause = () => { requestAnimationFrame(() => zeigeTour('pause')); tafel('Pause', '', [['Weiter', weiter], ['Arsenal', () => technikTafel(pause), H.punkte ? `${H.punkte} ${H.punkte === 1 ? "Lernpunkt" : "Lernpunkte"} frei` : 'Techniken, Specials, Ausrüstung'], ['Ton umschalten', () => { AU.toggle(); weiter(); }], ['Helligkeit', () => { helligkeit(hellNr + 1); pause(); }, HELL[hellNr][0]], ...(S.phase === 'grube' ? [] : [['Schnell speichern', () => { weiter(); schnellSichern(); }, taste('oder F5', 'außerhalb von Kämpfen', 'außerhalb von Kämpfen'), !schnellGeht()], ['Schnellstand laden', () => { weiter(); schnellLaden(); }, lies(SCHNELL) ? new Date(lies(SCHNELL).zeit).toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : 'noch keiner', !lies(SCHNELL)]]), ['Zum letzten Leuchtfeuer', () => zurueck()], ['Hauptmenü', () => { sichere(); location.reload(); }]]); if (S.phase === 'grube') return; const l = document.createElement('ul'); l.className = 'ziele'; l.innerHTML = HAUPT.map(([k, t]) => `<li class="${S.haupt[k] ? 'ok' : ''}">${t}</li>`).join('') + Object.entries(NEBEN).map(([k, [t, n]]) => `<li class="neben ${(S.neben[k] || 0) >= n ? 'ok' : ''}">${t} <span>${Math.min(n, S.neben[k] || 0)}/${n}</span></li>`).join('') + Object.entries(GEHEIM).map(([k, t]) => `<li class="neben ${S.funde.has(k) ? 'ok' : ''}">${S.funde.has(k) ? 'Versteck: ' + t : `Versteck: <span>${sucht(k)}</span>`}</li>`).join('') + `<li class="neben ${NOTIZEN.every(n => S.funde.has(n.id + '-n')) ? 'ok' : ''}">Aufzeichnungen <span>${NOTIZEN.filter(n => S.funde.has(n.id + '-n')).length}/${NOTIZEN.length}</span></li>`; $('.tafel p').replaceChildren(l); };

// ---------- Einführungen und Übungsplatz ----------
const LEHRE = !Q.has('test') || Q.has('lehre'), epE = $('.ep-leiste i'), epT = $('.ep-plus'); let epZ = 0, epS = 0, vorTour = 'spiel';
const symbolText = t => t.replace(/\[\[(\w+)\]\]/g, (_, n) => `<i class="zk">${symbol(n)}</i>`);
const F = baueFuehrung({ ton, symbolText, an: a => { if (a) { vorTour = S.lage; if (vorTour === 'spiel') lage('fuehrung'); } else if (S.lage === 'fuehrung') lage(vorTour); } });
/** Einführung eines Bereichs: beim ersten Öffnen von selbst, über das Fragezeichen jederzeit wieder */
function zeigeTour(id, nochmal) { if (!LEHRE || !TOUREN[id]) return false; return F.zeige(id, TOUREN[id](taste), { nochmal }); }
const L = baueLehre({ H, S, I, G, FX, ton, taste, symbolText, zeichen, platz: () => { const z = ORT.start[1] - 7; return V(mitte(z) + ORT.start[0], 0, z); } });
/** Einführungen mitten im Spiel, sobald der Bereich zum ersten Mal auftaucht */
function touren(dt) { if (epZ > 0 && (epZ -= dt) <= 0) { epT.classList.remove('an'); epS = 0; } if (!LEHRE || L.an || F.offen) return; S.tz = (S.tz || 0) + dt; if (S.tz < 1.2) return; if (S.tour && UI.boss.classList.contains('an')) { const t = S.tour; S.tour = null; if (zeigeTour(t)) return; } if (H.waffen.length && body.classList.contains('bewaffnet') && !F.gesehen('gewehr')) { zeigeTour('gewehr'); return; } if (S.phase !== 'vor' && !F.gesehen('kampf')) zeigeTour('kampf'); }
H.beiXp = n => { epS += n; epZ = 1.6; epT.textContent = `+${epS} EP`; epT.classList.add('an'); };

// ---------- Tafel (Pause, Ausbau, Ende) ----------
function tafel(t, text, wahl) { lage('tafel'); const T = $('.tafel'); T.hidden = false; T.children[1].classList.remove('gabe'); T.children[0].textContent = t; T.children[1].textContent = text; const w = $('.wahl'); w.replaceChildren(...wahl.map(([n, f, klein, aus]) => { const b = document.createElement('button'); b.textContent = n; if (klein) { const s = document.createElement('small'); s.textContent = klein; b.append(s); } b.disabled = !!aus; b.onclick = () => { T.hidden = true; ton('equip'); f(); }; return b; })); w.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
const weiter = () => lage('spiel');
function ausbau() {
  const k = 6 + H.klinge * 5, w = [['Klinge schärfen', () => { H.material -= k; H.klinge++; ton('equipW'); hinweis(`Eidbrecher +${H.klinge}`); weiter(); }, `${k} Schrott, +14 % Schaden`, H.material < k]];
  w.push(['Arsenal', () => technikTafel(weiter), `${H.punkte} Lernpunkte`]); w.push(['Zurück', weiter]); requestAnimationFrame(() => zeigeTour('schmiede')); tafel('Feldschmiede', `Du hast ${H.material} Schrott. Eidbrecher ist auf +${H.klinge} geschärft.`, w);
}
const slotsZeigen = () => H.slots.forEach((n, i) => { const name = SPECIALS[n]?.name || 'leer', b = document.querySelector(`[data-taste=special${i + 1}]`); UI.slots[i].children[1].textContent = name; zeichne(b, n || 'leer', '', n ? name : 'Special, leer'); b.classList.toggle('passiv', !n); zeichen2(UI.slots[i], n || 'leer'); }); slotsZeigen();

// ---------- Kapitel ----------
/** Aufzeichnung lesen */
function lesen(d) { S.funde.add(d.n.id + '-n'); scene.remove(d.g); dinge = dinge.filter(x => x !== d); H.gibXp(30); sichere(); ton('bag'); tafel(d.n.titel, `${d.n.text} (${d.n.von})`, [['Weiter', weiter]]); }
const bei = (z, dx = 0) => { const x = mitte(z) + dx; return V(x, hoehe(x, z), z); };
function welle(liste, danach) { S.wellen = { liste, i: 0, danach }; naechsteWelle(); }
function naechsteWelle() { const w = S.wellen, z = w.liste[w.i++]; for (const [dx, zz, o] of z) G.legion(mitte(zz) + dx, zz, typeof o === 'string' ? { typ: o } : o); AU.setMood?.('combat'); }
/** Kurze Hinweise im ersten Kampf, einer nach dem anderen */
function kampfTipps() { const T = [[.5, 'Leicht und schwer mischen: jede Folge gibt einen anderen Hieb'], [9, `${taste('Rechtsklick', 'Y', '[[charge]]')} halten lädt in drei Stufen`], [18, `Goldenes Zeichen: kurz ${taste('F', 'LB', '[[schild]]')} antippen und zurückschlagen`], [27, `Rotes Zeichen: mit ${taste('Umschalt', 'B', '[[dash]]')} ausweichen`], [38, 'Kniet ein Gegner, beendet der nächste Hieb den Kampf']]; T.forEach(([t, x]) => setTimeout(() => { if (S.phase === 'marktKampf' && S.lage === 'spiel') hinweis(x, 5.5); }, t * 1000)); }
function zwboss(typ, z, danach, x = mitte(z)) { G.leeren(); S.wellen = { liste: [], i: 0, danach }; const g = G.legion(x, z, { typ }); g.pos.y = hoehe(g.pos.x, z) + 7; g.warte = 1.6; bossleiste(g); AU.setMood?.('boss'); return g; }
/** Kurzer Auftritt eines Zwischenbosses. Solaris und der Gegner stehen sich gegenüber */
function zwszene(z, worte, ende) { const g = G.zwboss, p = g.pos, y = hoehe(p.x, z), a = H.pos; H.blick = Math.atan2(p.x - a.x, p.z - a.z); g.warte = 99; g.ruht = true; const n = V(p.x - a.x, 0, p.z - a.z).normalize(), s = V(n.z, 0, -n.x), k = (v, h, r) => V(p.x, y + h, z).addScaledVector(n, v).addScaledVector(s, r); szene([[worte[0][2], k(-6.5, .7, 2.6), k(-5, 1.1, 1.8), k(0, 1.4, 0), k(0, 2.2, 0), () => { rede(worte[0][0], worte[0][1], worte[0][2]); ton('boss'); body.classList.add('bosszeigt'); S.fuell = 0; }], [worte[1][2], V(a.x, a.y + 1.9, a.z).addScaledVector(n, -4.4).addScaledVector(s, -1.6), V(a.x, a.y + 1.8, a.z).addScaledVector(n, -3.9).addScaledVector(s, -1.3), k(0, 1.6, 0), k(0, 1.6, 0), () => rede(worte[1][0], worte[1][1], worte[1][2])]], () => { g.ruht = false; if (!g.tot) g.warte = .8; S.yaw = H.blick; ende(); }); }
const lager = p => { S.punkt = { phase: S.phase, p: p.clone(), blick: H.blick }; H.hp = Math.max(H.hp, H.hpMax * .8); sichere(); };
const KAP = {
  /** Übungsplatz: spielbares Tutorial. danach: was folgt, ohne Angabe der Markt */
  training(danach) { S.phase = 'training'; S.wellen = null; G.leeren(); G.druck = 1; H.pos.set(mitte(ORT.start[1]) + ORT.start[0], hoehe(mitte(ORT.start[1]) + ORT.start[0], ORT.start[1]), ORT.start[1]); H.blick = S.yaw = Math.PI; auftrag('Training', null); L.start(() => { F.merke('training'); G.leeren(); H.hp = H.hpMax; H.reihe.length = 0; G.druck = 3; if (typeof danach === 'function') return danach(); H.gibXp(40); KAP.markt(); }); },
  markt() { S.phase = 'markt'; AU.setMood?.('explore'); auftrag('Zum Markt von Khepri', bei(ORT.markt[1] + 8)); ort('Khepri', 'Minen, Staubzüge, Wasserhandel'); lager(H.pos); },
  marktKampf() { S.phase = 'marktKampf'; rede('Solaris', 'Nulllegion. Mitten zwischen den Zelten.'); auftrag('Markt befreien', null); welle([[[-4, -52], [4, -54], [0, -60]], [[-7, -50, 'klinge'], [6, -58], [0, -64, 'schild'], [9, -66, 'schuetze']], [[-6, -48, 'spreng'], [6, -48, 'spreng'], [-8, -60], [8, -60], [0, -66, 'schwer']], [[0, -62, { unik: 'rostzahn' }], [-5, -58, 'klinge'], [5, -58, 'klinge'], [0, -70, 'schild']]], () => { S.haupt.markt = 1; H.punkte++; KAP.eintreiber(); }); kampfTipps(); },
  /** Zwischenboss 1 */
  eintreiber(kurz) { S.phase = 'eintreiber'; lager(bei(-44)); auftrag('Den Eintreiber stellen', null); const los = () => { G.druck = 4; hinweis('Pariere das Gold, weiche dem Rot aus. Ist seine Haltung gebrochen, vollstrecke ihn.', 5.5); }; zwboss('eintreiber', -66, () => { H.ahnenFrei = Math.max(1, H.ahnenFrei); S.haupt.eintreiber = 1; H.punkte++; KAP.bruecke(); }); if (kurz === true) return los(); zwszene(-66, [['Krail', 'Khepri hat Schulden bei mir. Mein Eintreiber nimmt auch Knochen.', 3.6], ['Solaris', 'Dann fang bei mir an.', 2.2]], los); },
  /** Geheimer Boss im vergessenen Schacht. Danach geht die Geschichte dort weiter, wo sie war */
  waechter() { const frei = S.phase, auf = S.auf || ['', null]; H.v.set(0, 0, 0); S.punkt = { phase: frei, p: V(SCHACHT.tor[0], hoehe(...SCHACHT.tor), SCHACHT.tor[1]), blick: -Math.PI / 2 }; sichere(); S.phase = 'waechter'; auftrag('Den ersten Wächter bezwingen', null);
    zwboss('waechter', SCHACHT.z, () => { S.phase = frei; S.funde.add('waechter'); H.punkte += 3; H.heile(999); AU.setMood?.('explore'); auftrag(...auf); lager(H.pos); lerneGabe('aufwind'); rede('Erster Wächter', 'Prüfung bestanden. Die Wache ist nicht leer. Du bist sie.', 4.5); }, SCHACHT.x - 5);
    zwszene(SCHACHT.z, [['Erster Wächter', 'Zwölf Jahre ohne Ablösung. Weise dich aus, Löwe.', 3.4], ['Solaris', 'Mit dem, was ich noch habe.', 2.2]], () => hinweis('Er fliegt wie du. Schlägt er mit den Schwingen, weich aus.', 5)); },
  bruecke() { lerneGabe('gleiten'); S.phase = 'bruecke'; AU.setMood?.('explore'); rede('Marktfrau', 'Krail hat die Brücke gesprengt. Drüben halten sie unsere Leute fest.', 4.6); auftrag('Schlucht überqueren', bei(ORT.drueben - 9)); lager(H.pos.z < -60 ? H.pos : bei(-78)); },
  hof() { S.phase = 'hof'; ort('Minenhof', 'Krails Beschlagnahmelager'); lager(H.pos); auftrag('Minenhof sichern', null); welle([[[-6, -205, 'schild'], [6, -207, 'schild'], [0, -214, 'trommel'], [-11, -222, 'schuetze']], [[0, -216, 'schwer'], [-8, -212, 'klinge'], [8, -212, 'klinge'], [11, -226, 'schuetze'], [-5, -204, 'spreng'], [5, -204, 'spreng']], [[0, -214, { unik: 'posten' }], [-7, -208, 'schild'], [7, -208], [-11, -226, 'schuetze'], [10, -224, 'trommel']]], () => { S.haupt.hof = 1; H.punkte++; KAP.kettenwart(); }); },
  /** Zwischenboss 2 */
  kettenwart(kurz) { S.phase = 'kettenwart'; lager(bei(-202)); auftrag('Den Kettenwärter besiegen', null); const los = () => hinweis('Seine Kette zieht dich heran. Im richtigen Moment pariert, bricht sie seine Haltung.', 5.5); zwboss('kettenwart', -226, () => { S.haupt.kettenwart = 1; H.punkte++; H.specialKann.add('oath'); setTimeout(() => ort('Oathbreaker', 'Neues Special: ' + SPECIALS.oath.text), 1800); S.phase = 'schmiede'; lerneGabe('doppel'); AU.setMood?.('explore'); H.heile(999); lager(H.pos); rede('Gefangene', 'Zweihundertzwölf waren wir. Die Hälfte ist schon verladen. Nach Auralis.', 5); auftrag('Durch das Tor zur Arena', bei(ORT.tor - 9)); }); if (kurz === true) return los(); zwszene(-226, [['Krail', 'Zweihundertzwölf Glieder hat seine Kette. Eines für jeden da drinnen.', 3.8], ['Solaris', 'Ich zähle nur eines. Das letzte.', 2.4]], los); },
  /** Die Zwillinge vor dem Tor */
  tor() { S.phase = 'tor'; AU.setMood?.('combat'); rede('Solaris', 'Zwei Wachen, ein Takt. Fällt einer, rast der andere.', 3.4); auftrag('Die Torzwillinge besiegen', null); lager(H.pos); welle([[[-4, -272, { unik: 'links' }], [4, -272, { unik: 'rechts' }], [0, -276, 'schuetze']]], () => { S.tor = 1; S.phase = 'schmiede'; H.punkte++; AU.setMood?.('explore'); H.heile(H.hpMax * .5); lager(H.pos); auftrag('Durch das Tor zur Arena', bei(ORT.tor - 9)); }); },
  schmiede() { S.phase = 'schmiede'; lerneGabe('gleiten'); lerneGabe('doppel'); AU.setMood?.('explore'); auftrag('Durch das Tor zur Arena', bei(ORT.tor - 9)); },
  sieg() { S.phase = 'sieg'; const b = V(Am.x, 0, Am.z + 8); b.y = hoehe(b.x, b.z); S.buch = buch(b); auftrag('Krails Frachtbuch sichern', b); },
  verdict() { szeneVerdict(true); },
  arena(kurz) { szeneJack(kurz === true); },
  /** Kampfgrube: endlose Wellen, jede etwas härter. Hier wird geübt und gelernt. */
  grube() { S.phase = 'grube'; S.wn = 0; ort('Kampfgrube', 'Endlose Wellen'); lager(H.pos); auftrag('Welle 1', null); G.druck = 3; const naechste = () => { S.wn++; H.punkte += S.wn > 1 ? 1 : 0; S.rekord = Math.max(S.rekord || 0, S.wn - 1); if (S.wn > 1) { hinweis(`Welle ${S.wn - 1} geschafft. +1 Lernpunkt (${taste('T', 'Ansicht-Taste', 'Pause')})`, 3); H.heile(H.hpMax * .3); H.mun = 100; } sichere(); auftrag(`Welle ${S.wn}`, null); G.druck = Math.min(5, 3 + (S.wn / 4 | 0)); G.haerte = 1 + (S.wn - 1) * .08; const n = Math.min(9, 3 + (S.wn * .7 | 0)), l = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + S.wn; return [Math.sin(a) * 9, -214 + Math.cos(a) * 9, { typ: ['normal', S.wn > 1 ? 'schwer' : 'normal', S.wn > 3 ? ['klinge', 'spreng', 'schild'][(S.wn + i) % 3] : 'normal', S.wn > 2 ? S.wn % 3 ? 'schuetze' : 'trommel' : 'normal'][i % 4], unik: S.wn % 5 === 0 && i === 0 ? ['rostzahn', 'posten', 'rechts'][S.wn / 5 % 3 | 0] : null }]; }); welle([l], naechste); }; naechste(); },
};
/** Zum letzten Speicherpunkt. genau: Werte aus dem Schnellstand statt voller Erholung */
function zurueck(genau) { if (S.kehrt) return; S.kehrt = true; S.szene = null; body.classList.remove('kino', 'bosszeigt'); G.leeren(); if (genau === true) BE.leeren(); else BE.sammle(); H.nachlauf.length = 0; H.fern.leeren(); S.beute.forEach(b => scene.remove(b.m)); S.beute.length = 0; $('.blende').classList.add('zu'); setTimeout(() => { S.kehrt = false; const p = S.punkt; aufbau(); S.fest = null; S.jackFiel = false; S.wt = 0; if (S.buch) { scene.remove(S.buch); S.buch = null; } Object.assign(H, { hp: H.hpMax, tot: false, move: null, hitze: 0, ueberhitzt: 0, rest: 0, folge: '', starr: 0, en: Math.max(H.en, 50), sturz: 0, mun: 100, riese: null, opfer: null, sicher: 1, schild: 0, lade: 0, reihe: [], wunsch: 0, schwerWunsch: 0 }); if (H.ahnen) H.setzeAhnen(0); H.folge = ''; H.rest = 0; H.blick = p.blick ?? Math.PI; H.pos.copy(p.p); H.v.set(0, 0, 0); H.F.spiel('Idle_Loop', { fade: 0 }); S.wellen = null; UI.boss.classList.remove('an'); lage('spiel'); (KAP[{ marktKampf: 'markt', vor: 'markt' }[p.phase] || p.phase] || KAP.markt)(true); if (genau === true && S.voll) { H.hp = klemm(S.voll.hp ?? H.hpMax, 1, H.hpMax); H.en = S.voll.en ?? 0; H.mun = S.voll.mun ?? 100; hinweis('Schnellstand geladen', 1.8); } S.voll = null; S.yaw = H.blick; kInit = false; $('.blende').classList.remove('zu'); }, 650); }

// ---------- Zwischenszenen ----------
const Am = V(mitte(ORT.arena[1]) + ORT.arena[0], 0, ORT.arena[1]); Am.y = hoehe(Am.x, Am.z);
/** Kamerafahrt aus Schnitten: [Dauer, von, bis, Blick von, Blick bis, Aktion] */
function szene(schnitte, ende) { S.szene = { s: schnitte, i: 0, t: 0, ende }; body.classList.add('kino'); I.loslassen(); H.v.set(0, 0, 0); schnitte[0][5]?.(); }
/** Vorgeschichte und Auftrag, vor dem ersten Schritt */
function szeneVorgeschichte(ende) {
  const p = H.pos.clone(), h = (x, z, y) => V(mitte(z) + x, hoehe(mitte(z) + x, z) + y, z), sag = (t, d) => () => rede('', t, d - .3);
  for (const [x, z] of [[-5, -206], [-1.7, -207], [1.7, -207], [5, -206], [-3.4, -210], [0, -210], [3.4, -210]]) { const g = G.legion(mitte(z) + x, z); g.pos.y = hoehe(g.pos.x, z); g.v.set(0, 0, 0); g.z = 'puppe'; g.blick = 0; }
  const j = G.mech('jack', Am.x, Am.z - 6, 1500, 700); j.still = true; G.boss = null; AU.setMood?.('explore'); S.phase = 'vor';
  const nah = (a, r, y, by = 1.35) => [V(p.x + Math.sin(a) * r, p.y + y, p.z + Math.cos(a) * r), by];
  const [n1] = nah(2.2, 3.4, 1.1), [n2] = nah(2.75, 2.5, 1.55), auge = p.clone().setY(p.y + 1.6), [k1] = nah(3.9, 2.2, .7), [k2] = nah(3.5, 1.9, 1), hand = p.clone().setY(p.y + 1);
  szene([
    [6.4, h(-10, -92, 16), h(4, -104, 22), h(0, -170, 6), h(0, -190, 14), sag('Vor zwölf Jahren riss Varkon das Sternennetz an sich. Der Ring über Auralis brach, und er gab anderen die Schuld.', 6.4)],
    [6.2, n1, n2, auge, auge, sag('Solaris war siebzehn. Er sollte ein Tor schließen, hinter dem noch Familien standen. Er hielt es offen.', 6.2)],
    [5.6, k1, k2, hand, hand, sag('Sein Ausbilder Irian half ihm und starb. Geblieben ist dessen Klinge: Eidbrecher.', 5.6)],
    [6, h(-9, -26, 3), h(5, -34, 4.6), h(0, -56, 2), h(0, -62, 3), sag('Zwölf Jahre später, Khepri. Die Stadt lebt vom Wasserhandel. Marshal Krail beschlagnahmt die Staubzüge und nimmt Geiseln.', 6)],
    [5.4, h(-7, -196, 1.3), h(6, -197, 1.9), h(0, -208, 1.5), h(0, -208, 1.5), sag('Seine Nulllegion bewacht das Lager im Minenhof. Automaten ohne Fragen und ohne Zweifel.', 5.4)],
    [5.4, V(Am.x + 9, Am.y + 1.2, Am.z + 20), V(Am.x + 4, Am.y + 2, Am.z + 15), V(Am.x, Am.y + 6, Am.z - 6), V(Am.x, Am.y + 17, Am.z - 6), sag('Dahinter steht Gallows Jack. Vierundzwanzig Meter Stahl und Fangseile.', 5.4)],
    [6.6, V(p.x + 1.6, p.y + 1.2, p.z + 5.4), V(p.x + .9, p.y + 1.9, p.z + 4.6), V(p.x, p.y + 1.7, p.z - 8), V(p.x, p.y + 2, p.z - 8), sag('Befreie den Markt. Öffne das Lager. Und hol Krails Frachtbuch, denn ohne Beweis kauft er sich wieder frei.', 6.6)],
  ], () => { G.leeren(); UI.rede.classList.remove('an'); ende(); });
}
function szeneJack(kurz) {
  S.phase = 'arena'; BE.sammle(); G.leeren(); H.pos.copy(Am).z += 34; H.pos.y = hoehe(H.pos.x, H.pos.z); H.blick = Math.PI; lager(H.pos); auftrag('Gallows Jack aufhalten', null);
  const g = G.mech('jack', Am.x, Am.z - 16, 4200, 1500); g.still = true; bossleiste(g); AU.setMood?.('boss'); const a = Am, los = () => { g.still = false; g.warte = 1; S.yaw = Math.PI; hinweis('Erst den Panzer brechen, dann die Struktur treffen', 4.5); };
  if (kurz) return los();
  szene([
    [3.4, V(a.x + 9, a.y + 1.4, a.z + 2), V(a.x + 6, a.y + 1.8, a.z - 1), V(a.x, a.y + 2, a.z - 16), V(a.x, a.y + 11, a.z - 16), () => { rede('Krail', 'Khepri lebt von meinen Zügen. Ich entscheide, wer trinkt.', 3.3); }],
    [2.6, V(a.x - 5, a.y + 19, a.z + 1), V(a.x - 3, a.y + 21, a.z - 1), V(a.x, a.y + 22, a.z - 16), V(a.x, a.y + 22.4, a.z - 16), () => { ton('boss'); body.classList.add('bosszeigt'); UI.boss.classList.add('an'); S.fuell = 0; }],
    [2.4, V(a.x + 3, a.y + 2, a.z + 39), V(a.x + 2, a.y + 2.2, a.z + 38), V(a.x, a.y + 5, a.z), V(a.x, a.y + 7, a.z), () => rede('Solaris', 'Heute niemand. Heute entscheidest du nichts mehr.', 2.6)],
  ], los);
}
function szeneVerdict(kurz) {
  const alt = G.boss, p = alt?.typ === 'jack' ? alt.pos.clone() : V(Am.x, Am.y, Am.z - 14), blick = alt?.blick || 0; S.phase = 'verdict'; if (alt) { alt.still = true; alt.unverwundbar = true; }
  const tausch = () => { G.leeren(); const g = G.mech('verdict', p.x, p.z, 4900, 1700); g.blick = blick; g.still = true; bossleiste(g); auftrag('Iron Verdict aufhalten', null); ton('boss'); FX.stoss(1.4); for (let i = 0; i < 5; i++) FX.staub(p.clone().setY(p.y + i * 4), 12, 5, 0x6e5f50, .8); FX.welle(p, 30, 1.2); FX.truemmer(p.clone().setY(p.y + 12), 60, 4, 0x3c342c, 14); };
  if (!H.waffen.includes('schwarm') && !H.fern.fundstuecke.some(f => f.w.id === 'schwarm')) { const o = V(Am.x + 6, 0, Am.z + 26); o.y = hoehe(o.x, o.z); H.fern.lege(WAFFEN.find(w => w.id === 'schwarm'), o); }
  const los = () => { G.boss.still = false; G.boss.warte = 1.4; H.ahnenFrei = 2; H.en = Math.max(H.en, 60); H.heile(H.hpMax * .35); lager(H.pos); S.punkt.p.copy(Am).z += 34; S.punkt.p.y = hoehe(S.punkt.p.x, S.punkt.p.z); hinweis('Iron Verdict dreht langsam. Bleib in seinem Rücken und spring über die Bodenwelle.', 5); };
  if (kurz) { tausch(); return los(); }
  const u = V(Math.sin(blick), 0, Math.cos(blick)), s = V(u.z, 0, -u.x), k = (v, h, r) => p.clone().addScaledVector(u, v).addScaledVector(s, r).setY(p.y + h);
  szene([[2.4, k(26, 6, 10), k(23, 8, 8), k(0, 12, 0), k(0, 12, 0), () => { rede('Krail', 'Genug. Verdict. Mantel schließen.', 2.6); ton('gate'); for (let i = 0; i < 4; i++) FX.staub(p.clone().setY(p.y + i * 5), 9, 4, 0x6e5f50, .7); }], [3.2, k(33, 3, -13), k(30, 5, -9), k(0, 10, 0), k(0, 12, 0), () => { body.classList.add('bosszeigt'); tausch(); }]], los);
}
function szeneSieg() {
  S.haupt.jack = 1; H.fern.leeren();
  const p = G.boss.pos.clone(); S.phase = 'sieg'; AU.setMood?.('win'); FX.halt = .25; const u = H.pos.clone().sub(p).setY(0).normalize(); let n = 0; const knall = setInterval(() => { const q = p.clone().add(V(Math.random() * 10 - 5, 3 + Math.random() * 13, Math.random() * 10 - 5)); FX.funken(q, 60, null, 14); FX.licht(q, 0xffa050, 300, .3); FX.staub(q, 5, 3.4, 0x4a4038, .8); FX.stoss(.6); ton('slam'); if (++n > 7) clearInterval(knall); }, 420);
  szene([[4.2, p.clone().addScaledVector(u, 34).setY(p.y + 4), p.clone().addScaledVector(u, 30).setY(p.y + 7), p.clone().setY(p.y + 11), p.clone().setY(p.y + 5)]], () => { UI.boss.classList.remove('an'); rede('Krail', 'Ohne Beweise glaubt dir niemand, Löwe.', 3.6); const b = p.clone().addScaledVector(u, 9); b.y = hoehe(b.x, b.z); S.buch = buch(b); auftrag('Krails Frachtbuch sichern', b); S.punkt = { phase: 'sieg', p: H.pos.clone(), blick: H.blick }; sichere(); });
}
const SCHMIEDE = bei(-236, 7);
{ // Feldschmiede: Esse, Amboss, Werkbank
  const p = bei(-236, 7), g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0x3b3733, roughness: .55, metalness: .6 }), ro = new THREE.MeshStandardMaterial({ color: 0x5a3a28, roughness: .85, metalness: .3 }), ho = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: .9 }), gl = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a28).multiplyScalar(2.4) });
  const o = (geo, m, x, y, z, ry = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry; q.castShadow = q.receiveShadow = true; g.add(q); return q; }, B = (...a) => new THREE.BoxGeometry(...a), Z = (...a) => new THREE.CylinderGeometry(...a);
  o(Z(.75, .9, .8, 10), ro, 0, .4, 0); o(Z(.62, .62, .06, 10), gl, 0, .8, 0); o(Z(.8, .8, .12, 10, 1, true), st, 0, .84, 0); o(Z(.2, .75, .7, 10), st, 0, 2.2, 0); o(Z(.17, .17, 1.9, 10), st, 0, 3.4, 0); for (const [x, z] of [[.65, .3], [-.65, .3], [0, -.7]]) o(Z(.04, .04, 1.2, 6), st, x, 1.4, z);
  o(Z(.32, .38, .62, 10), ho, -1.6, .31, .5); o(B(.26, .16, .3), st, -1.6, .7, .5); o(B(.8, .17, .3), st, -1.6, .86, .5); const h = o(new THREE.ConeGeometry(.13, .42, 10), st, -2.18, .87, .5); h.rotation.z = Math.PI / 2;
  o(B(1.9, .1, .75), ho, 1.7, .92, -.3, -.3); for (const [x, z] of [[1, .2], [2.4, -.7], [.95, -.35], [2.45, -.05]]) o(B(.1, .9, .1), ho, x, .45, z); o(B(.9, .03, .09), st, 1.7, 1, -.25, .4); o(B(.3, .22, .24), ro, 2.2, 1.08, -.4, .5);
  const li = punktlicht(0xff8a3a, 26, 12, 1.8); li.position.set(0, 1.5, .3); g.add(li); g.position.copy(p); g.rotation.y = -.5; scene.add(g);
}
function buch(p) { const g = new THREE.Group(), l = new THREE.MeshStandardMaterial({ color: 0x3a2018, roughness: .8 }), s = new THREE.MeshStandardMaterial({ color: 0xb9a98c, roughness: .95 }), b = (w, h, d, m, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.y = y; o.castShadow = true; g.add(o); }; b(.62, .05, .84, l, .03); b(.56, .12, .78, s, .11); b(.62, .05, .84, l, .19); const li = punktlicht(0xffc88a, 9, 7, 1.8); li.position.y = 1; g.add(li); g.position.copy(p); g.rotation.set(.05, .6, .04); scene.add(g); return g; }
function ende() {
  S.haupt.buch = 1; const m = Math.floor(S.spielzeit / 60), s = String(Math.floor(S.spielzeit % 60)).padStart(2, '0'), geheim = ['nadel', 'kammer', 'dach', 'waechter', 'tresor'].filter(k => S.funde.has(k)).length, zettel = NOTIZEN.filter(n => S.funde.has(n.id + '-n')).length, uni = Object.keys(UNIKATE).filter(k => S.unikate.has(k)).length, neb = Object.entries(NEBEN).filter(([k, [, n]]) => (S.neben[k] || 0) >= n).length;
  const punkte = geheim * 6 + zettel * 4 + uni * 5 + neb * 4 + Math.max(0, 20 - S.tode * 5), rang = punkte >= 82 ? 'Sternenwächter' : punkte >= 60 ? 'Löwe von Khepri' : punkte >= 36 ? 'Klinge der Wache' : 'Wanderer';
  Object.assign(S, { runde: (S.runde || 0) + 1, punkt: null }); H.punkte += 5; const alt = [S.haupt, S.neben]; S.haupt = {}; S.neben = {}; sichere(); try { localStorage.removeItem(SCHNELL); } catch { /* privat */ } [S.haupt, S.neben] = alt;
  szene([[5.2, V(Am.x + 7, Am.y + 2.4, Am.z + 20), V(Am.x + 3, Am.y + 3.4, Am.z + 24), V(H.pos.x, H.pos.y + 1.5, H.pos.z), V(H.pos.x, H.pos.y + 1.6, H.pos.z), () => rede('Solaris', 'Jede Geisel. Jeder Zug. Und auf der letzten Seite ein Empfänger in Auralis.', 5)], [5.4, V(Am.x - 12, Am.y + 9, Am.z + 34), V(Am.x - 16, Am.y + 20, Am.z + 46), V(H.pos.x, H.pos.y + 2, H.pos.z), V(H.pos.x, H.pos.y + 14, H.pos.z - 40), () => rede('Solaris', 'Unterschrieben: Varkon. Er baut das Netz wieder auf. Mit Menschen.', 5.2)]], () => {
    tafel('Khepri atmet auf', '', [['Nächste Runde, mit allem Gelernten', () => location.reload(), 'Gegner werden stärker, +5 Lernpunkte']]); const l = document.createElement('ul'); l.className = 'ziele wertung'; l.innerHTML = [['Rang', rang], ['Zeit', `${m}:${s}`], ['Verstecke', `${geheim}/5`], ['Aufzeichnungen', `${zettel}/${NOTIZEN.length}`], ['Unikate besiegt', `${uni}/${Object.keys(UNIKATE).length}`], ['Nebenziele', `${neb}/${Object.keys(NEBEN).length}`], ['Gegner', S.besiegt], ['Stürze', S.tode]].map(([a, b]) => `<li>${a} <span>${b}</span></li>`).join(''); $('.tafel p').replaceChildren(l); });
}
function bossleiste(g) { S.tour = g.zw ? 'boss' : 'mech'; UI.boss.classList.toggle('klein', !!g.zw); UI.boss.querySelector('h2').textContent = g.name; S.fuell = 1; UI.boss.classList.add('an'); }

// ---------- Kamera ----------
const kZiel = V(), kPos = V(), kBlick = V(), kStart = V(); let kd = 5.2, kInit = false;
function kamera(dt, t) {
  const Z = S.szene; if (Z) { const c = Z.s[Z.i], u = Math.min(1, Z.t / c[0]), e = u * u * (3 - 2 * u); camera.position.lerpVectors(c[1], c[2], e); kBlick.lerpVectors(c[3], c[4], e); camera.position.y = Math.max(camera.position.y, hoehe(camera.position.x, camera.position.z) + .6); wackeln(t); camera.lookAt(kBlick); camera.fov += (46 - camera.fov) * .2; camera.updateProjectionMatrix(); kInit = false; return; }
  if (S.lage === 'menue' || S.lage === 'laden') { titelKamera(t); return; }
  const boss = G.boss && !G.boss.tot, em = I.art === 'touch' ? .0036 : .0024; S.yaw -= I.dx * em; S.pitch = klemm(S.pitch + I.dy * em * .8, boss ? -.42 : -.3, .95);
  if (I.neu.ziel) { S.fest = S.fest ? null : H.naechster(40, 4); } if (S.fest && (S.fest.tot || !G.liste.includes(S.fest) || S.fest.pos.distanceTo(H.pos) > 48)) S.fest = null;
  if (S.fest) { const a = Math.atan2(S.fest.pos.x - H.pos.x, S.fest.pos.z - H.pos.z); let d = (a - S.yaw) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; S.yaw += d * (1 - Math.exp(-dt * 6)); }
  else if (I.x && Math.abs(I.dx) < 1) S.yaw -= I.x * dt * (I.art === 'touch' ? .9 : .5);
  S.abst = klemm(S.abst + I.zoom * .5, 3.4, 9); const hoch = camera.aspect < 1, soll = S.abst * (boss ? 1.55 : 1) * (S.nah > 0 ? .6 : 1) * (H.gleitet ? 1.35 : 1) * (hoch ? 1.18 : 1); kd += (soll - kd) * (1 - Math.exp(-dt * 3.5));
  const cp = Math.cos(S.pitch), f = kStart.set(Math.sin(S.yaw) * cp, -Math.sin(S.pitch), Math.cos(S.yaw) * cp); kPos.copy(H.pos); kPos.y += 1.62; kZiel.x = kInit ? kZiel.x + (kPos.x - kZiel.x) * (1 - Math.exp(-dt * 16)) : kPos.x; kZiel.z = kInit ? kZiel.z + (kPos.z - kZiel.z) * (1 - Math.exp(-dt * 16)) : kPos.z; kZiel.y = kInit ? kZiel.y + (kPos.y - kZiel.y) * (1 - Math.exp(-dt * 9)) : kPos.y; kInit = true;
  const re = hoch ? 0 : .62; kPos.copy(kZiel); kPos.x -= Math.cos(S.yaw) * re; kPos.z += Math.sin(S.yaw) * re; let l = kd; for (let i = 1; i <= 8; i++) { const q = kd * i / 8, x = kPos.x - f.x * q, y = kPos.y - f.y * q, z = kPos.z - f.z * q; if (y < hoehe(x, z) + .35) { l = Math.max(1.3, kd * (i - 1) / 8); break; } }
  camera.position.copy(kPos).addScaledVector(f, -l); camera.position.y = Math.max(camera.position.y, hoehe(camera.position.x, camera.position.z) + .4); W.stoss(camera.position, .3); kBlick.copy(camera.position).add(f); if (boss) kBlick.y += .13; wackeln(t); camera.lookAt(kBlick); const fz = 58 + (H.dash > 0 ? 7 : 0) + (H.gleitet ? 9 : 0) + (hoch ? 8 : 0) - (S.nah > 0 ? 9 : 0) - Math.min(1, H.lade) * 5; S.nah -= dt; S.fov = (S.fov || camera.fov) + (fz - (S.fov || camera.fov)) * (1 - Math.exp(-dt * 7)); camera.fov = S.fov - FX.zug * 6.5; camera.updateProjectionMatrix();
}
// Titelbild: Solaris von hinten, vor ihm ragt Gallows Jack aus dem Staub
let titelMech = null;
function titelBild() { const z = -50, x = mitte(z); titelMech = G.mech('jack', x - 2.5, z, 1, 1); titelMech.still = true; titelMech.auge.distance = 26; G.boss = null; }
function titelKamera(t) { const hoch = camera.aspect < 1, w = Math.sin(t * .13), p = H.pos; camera.position.set(p.x + (hoch ? .5 : -1.9) + w * .35, p.y + .75 + Math.sin(t * .09) * .12, p.z + (hoch ? 5.6 : 4.4)); kBlick.set(p.x + (hoch ? .2 : -3.3) + w * .1, p.y + (hoch ? 5.4 : 4.2), p.z - 14); camera.fov = hoch ? 66 : 50; camera.updateProjectionMatrix(); camera.lookAt(kBlick); if (Math.random() < .3) FX.glut(kStart.set(p.x + Math.random() * 14 - 7, p.y + Math.random() * 2, p.z - 2 - Math.random() * 10), 1, 1, 0xd08a50); }
const wackeln = t => { camera.position.add(FX.kick); const r = FX.ruck * FX.ruck * .12; if (r > .0005) { camera.position.x += Math.sin(t * 71) * r; camera.position.y += Math.sin(t * 83 + 1) * r; camera.position.z += Math.sin(t * 67 + 2) * r; } };

// ---------- Regeln je Kapitel ----------
function regeln(dt) {
  const p = H.pos, z = p.z; H.kampf = G.lebend() > 0; H.wind = z < ORT.kante + 4 && z > ORT.drueben - 4;
  if (S.wellen && !G.lebend()) { S.wt = (S.wt || 0) + dt; if (S.wt > 1.1) { S.wt = 0; if (S.wellen.i < S.wellen.liste.length) naechsteWelle(); else { const d = S.wellen.danach; S.wellen = null; d(); } } }
  if (zeigeGabe(dt)) return;
  if (['bruecke', 'schmiede'].includes(S.phase) && !S.funde.has('waechter') && !S.reist && H.boden && Math.hypot(p.x - SCHACHT.x, z - SCHACHT.z) < SCHACHT.r - 3.5) return KAP.waechter();
  if (!H.kampf && !(S.fussT > S.zeit)) for (const [x, fz, gabe, id] of FUSS) if (!H.gabe.has(gabe) && !S.funde.has(id) && Math.hypot(p.x - x, z - fz) < 5) { S.fussT = S.zeit + 25; hinweis(`Zu hoch. Das Flügelzeichen verlangt ${gabe === 'doppel' ? 'den Doppelsprung' : 'Aufwind'}.`, 4); }
  if (S.phase === 'markt' && z < ORT.markt[1] + 12) KAP.marktKampf();
  if (S.phase === 'bruecke') { if (z < ORT.kante + 9 && !S.flugTipp) { S.flugTipp = 1; ton('zug'); hinweis(taste('Abspringen und Leertaste halten: gleiten', 'Abspringen und A halten: gleiten', 'Abspringen und [[sprung]] halten: gleiten'), 6); } if (z < ORT.drueben - 5 && H.boden && p.y > -6) KAP.hof(); }
  if (p.y < -13 && !H.tot) { H.hp = Math.max(1, H.hp - 15); p.copy(bei(z > (ORT.kante + ORT.drueben) / 2 || S.phase === 'bruecke' ? ORT.kante + 9 : ORT.drueben - 8)); H.v.set(0, 0, 0); H.hitze = 0; H.ueberhitzt = 0; S.yaw = Math.PI; kInit = false; $('.blende').classList.add('zu'); setTimeout(() => $('.blende').classList.remove('zu'), 260); hinweis('Der Wind trägt nur mit gespreizten Flügeln', 3); }
  let aktion = false; if (S.phase === 'schmiede') { if (z < -262 && !S.tor) KAP.tor(); else if (z < ORT.tor - 6) return KAP.arena(); }
  let tun = S.phase === 'schmiede' && SCHMIEDE.distanceTo(p) < 5 ? ['Feldschmiede', ausbau] : null; if (S.buch && S.buch.position.distanceTo(p) < 3) tun = ['Frachtbuch sichern', () => { scene.remove(S.buch); S.buch = null; ton('lootU'); ende(); }];
  if (!tun && !H.kampf && S.phase !== 'grube') { for (const t of BE.truhen) if (!t.offen && t.pos.distanceTo(p) < 2.6) tun = ['Truhe öffnen', () => BE.oeffne(t)]; for (const d of dinge) if (d.p.distanceTo(p) < 2.2) { if (d.n) tun = ['Aufzeichnung lesen', () => lesen(d)]; else if (d.f) { if (!S.feuer.has(d.f.id)) rast(d); else tun = ['Rasten und speichern', () => rast(d)]; } } }
  aktion = !!tun; if (aktion !== S.aktion) { S.aktion = aktion; body.classList.toggle('aktion', aktion); } if (tun) { if (I.neu.aktion) return tun[1](); hinweis(`${taste('G', 'Steuerkreuz oben', '[[aktion]]')}: ${tun[0]}`, .3); }
  if (!S.funde.has('nadel-o') && Math.hypot(p.x - NADEL[0], z - NADEL[1]) < 5 && H.boden && p.y > -8) { S.funde.add('nadel-o'); ort('Irians Felsnadel', 'Geheimer Ort entdeckt'); sichere(); }
  // Grenzen: während der Kämpfe bleibt der Kampfplatz geschlossen
  const zu = S.phase === 'training' ? [ORT.start[1] + 9, ORT.start[1] - 17] : S.phase === 'marktKampf' || S.phase === 'eintreiber' ? [-30, -84] : S.phase === 'hof' || S.phase === 'kettenwart' ? [-168, -256] : S.phase === 'tor' ? [-246, -279] : S.phase === 'bruecke' || S.phase === 'markt' ? [2, -400] : null; if (zu) { p.z = klemm(p.z, zu[1], zu[0]); } if (S.phase === 'grube') p.z = klemm(p.z, -240, -190); if (['hof', 'marktKampf', 'grube', 'eintreiber', 'kettenwart'].includes(S.phase)) p.x = klemm(p.x, mitte(z) - 26, mitte(z) + 26);
  if (S.phase === 'waechter') { const dx = p.x - SCHACHT.x, dz = z - SCHACHT.z, l = Math.hypot(dx, dz), r = SCHACHT.r - .8; if (l > r) { p.x = SCHACHT.x + dx / l * r; p.z = SCHACHT.z + dz / l * r; } }
  if (G.boss || S.phase === 'sieg') { bild.copy(p).sub(Am).setY(0); const l = bild.length(), r = ORT.arenaR - 6; if (l > r) { p.x = Am.x + bild.x / l * r; p.z = Am.z + bild.z / l * r; } }
  const g = G.boss; if (S.jackFiel && !H.riese) { S.jackFiel = false; return szeneVerdict(); } if (g && !g.tot && !g.still && !H.riese) { if (g.typ === 'jack' && g.hp < g.hpMax * .4) return szeneVerdict(); if (g.typ === 'verdict' && g.hp < g.hpMax * .38 && H.ahnenFrei < 3) { H.ahnenFrei = 3; H.en = 100; rede('Solaris', 'Ihr wolltet das Erbe sehen.', 3); }
    if (H.ahnen < H.ahnenFrei && H.en >= 100 && !S.ahnT) { S.ahnT = 1; hinweis(`${taste('R', 'LB + RB', '[[ahnen]]')}: ${STUFEN[H.ahnen + 1].name}`, 4); } if (H.en < 100) S.ahnT = 0; }
}
function anzeigen(dt) {
  sk(UI.hp, H.hp / H.hpMax); sk(UI.hpu, H.hp / H.hpMax); sk(UI.en, H.en / 100); kl(body, 'knapp', H.hp < H.hpMax * .3); AU.setLow?.(H.hp < H.hpMax * .3 && !H.tot && S.lage === 'spiel'); kl(UI.held, 'voll', H.en >= 100); tx(UI.stufe, H.stufe); tx(UI.mat, H.material);
  tx(UI.ahnen, H.ahnen ? `${STUFEN[H.ahnen].name} ${Math.ceil(H.ahnenZeit)} s` : H.folge ? { muede: 'Erschöpft', schwer: 'Schwere Arme', schwach: 'Geschwächt' }[H.folge] : H.en >= 100 && H.ahnenFrei ? `${taste('R', 'LB + RB', 'Löwenkopf')}: ${STUFEN[1].name}` : '');
  kl(UI.hitze, 'an', H.hitze > .02); kl(UI.hitze, 'heiss', H.ueberhitzt > 0); sk(UI.hi, H.hitze); sk(epE, H.xp / H.xpNaechste()); kl(UI.za, 'an', H.zaehler > 2); if (H.zaehler) tx(UI.zab, H.zaehler); if (H.zaehler >= 30) neben('serie'); kampfAnzeige(); arsenalLauf();
  const zw = G.zwboss; if (zw) { S.fuell = Math.min(1, (S.fuell ?? 1) + dt * .5); const [r, l] = UI.boss.querySelectorAll('i'), u = UI.boss.querySelector('u'); sk(r, zw.haltung / 100); sk(l, zw.hp / zw.hpMax * S.fuell); sk(u, zw.hp / zw.hpMax * S.fuell); tx(UI.boss.lastElementChild, zw.z === 'gebrochen' ? 'Haltung gebrochen. Vollstrecken!' : zw.p2 ? 'In Rage' : ''); }
  const g = G.boss; if (g) { S.fuell = Math.min(1, (S.fuell ?? 1) + dt * .5); const [r, l] = UI.boss.querySelectorAll('i'), u = UI.boss.querySelector('u'); sk(r, g.panzer / g.panzerMax * S.fuell); sk(l, g.hp / g.hpMax * S.fuell); sk(u, g.hp / g.hpMax * S.fuell); tx(UI.boss.lastElementChild, g.z === 'taumel' ? 'Taumelt' : g.z === 'schlag' && !g.getan ? 'Greift an' : g.panzer > 0 ? 'Gepanzert' : ''); }
  if (S.ziel) { bild.copy(S.ziel); const d = Math.round(bild.distanceTo(H.pos)); tx(UI.aD, d + ' m'); bild.y += 2.4; schirm(S.ziel.clone().setY(S.ziel.y + 2.4), sp); const x = sp.v ? klemm(sp.x, 40, innerWidth - 40) : sp.x > innerWidth / 2 ? 40 : innerWidth - 40, y = klemm(sp.v ? sp.y : innerHeight * .5, 120, innerHeight - 170); UI.ziel.style.transform = `translate(${x | 0}px,${y | 0}px)`; UI.ziel.style.opacity = d < 5 ? 0 : 1; tx(UI.zielT, d + ' m'); } else { UI.ziel.style.opacity = 0; const n = G.lebend(); tx(UI.aD, G.boss ? '' : n ? `${n} ${n === 1 ? 'Gegner' : 'Gegner übrig'}` : ''); }
  kl(UI.marke, 'an', !!S.fest); if (S.fest) { schirm(S.fest.pos.clone().setY(S.fest.pos.y + (S.fest.hoehe || 2) * .55), sp); UI.marke.style.transform = `translate(${sp.x | 0}px,${sp.y | 0}px)`; }
  for (const o of zahlen) if (o.t < 1) { o.t += dt * 1.25; schirm(o.p, sp); o.e.style.transform = `translate(${(sp.x + o.x) | 0}px,${(sp.y - 30 - o.t * 46) | 0}px)`; o.e.style.opacity = sp.v && o.t < 1 ? Math.min(1, (1 - o.t) * 2.4) : 0; }
}

// ---------- Schleife ----------
let letzte = 0; const NICHTS = { x: 0, y: 0, an: {}, neu: {}, los: {} };
function tick(dt, t) {
  I.lies(dt); if (S.lage === 'spiel' && !S.szene && !H.tot) { if (I.neu.pause) pause(); else if (I.neu.technik) technikTafel(); else if (I.neu.sichern) schnellSichern(); else if (I.neu.laden) schnellLaden(); }
  FX.echt(dt, camera); G.echt(dt, FX.halt > 0); let d = dt; if (FX.halt > 0) { FX.halt -= dt; d = dt * .06; } else if (FX.lupe > 0) { FX.lupe -= dt; d = dt * .34; } const spielt = S.lage === 'spiel'; if (S.lage === 'tafel' || S.lage === 'fuehrung') d = H.tot ? dt : 0; if (S.lage === 'spiel' && !S.szene && !H.tot) { L.update(dt); touren(dt); } S.zeit += d;
  if (S.szene) { const Z = S.szene; Z.t += dt; if ((I.neu.sprung || I.neu.ok || I.neu.schlag) && Z.t > .5) Z.t = 99; if (Z.t >= Z.s[Z.i][0]) { Z.t = 0; if (++Z.i >= Z.s.length) { S.szene = null; body.classList.remove('kino', 'bosszeigt'); Z.ende?.(); } else Z.s[Z.i][5]?.(); } }
  const spielbar = spielt && !S.szene; if (spielbar) S.spielzeit += dt;
  if (d > 0) { H.update(FX.lupe > 0 && FX.halt <= 0 ? Math.min(dt, d * (H.zeit > 0 ? 2.8 : 1.9)) : d, spielbar ? I : NICHTS, S.yaw, spielbar); G.update(d, H.pos); if (spielbar) { regeln(dt); } beuteUpdate(d); FX.update(d); W.basalt.update(d); }
  H.fern.finde(t, spielbar); BE.update(d, t, spielbar && !H.tot); tiere.userData.zeit.value = t; I.neigung = S.pitch; schwert.update(t); kamera(dt, t); if (spielt) anzeigen(dt); I.fertig();
  fokus.copy(H.pos).lerp(camera.position, -.12); if (G.boss) fokus.lerp(G.boss.pos, .45); if (S.szene) fokus.copy(S.szene.s[S.szene.i][4]).setY(H.pos.y); const w = G.boss ? 46 : 30, c = sun.shadow.camera; if (c.right !== w) { c.left = c.bottom = -w; c.right = c.top = w; c.updateProjectionMatrix(); } sun.target.position.copy(fokus); sun.position.copy(fokus).add(SONNE); W.update(dt, t, fokus); lichter(fokus); fuell.position.copy(camera.position).add(FUELL); fuell.target.position.copy(H.pos);
}
if (Q.has('cam')) { const a = Q.get('cam').split(',').map(Number); lage('foto'); const alt = kamera; window.__cam = a; }
// Bildabstand geglättet: kleine Schwankungen des Browsers würden sonst als Zittern sichtbar
let dtg = 1 / 60;
const frame = t => { const roh = Math.min(.05, Math.max(.001, t - letzte)); dtg += (roh - dtg) * (Math.abs(roh - dtg) > .012 ? 1 : .2); const dt = Q.has('test') ? roh : dtg; letzte = t; groesse(); tick(dt, t); if (window.__cam) { const a = window.__cam; camera.position.set(a[0], a[1] + (Q.has('abs') ? 0 : hoehe(a[0], a[2])), a[2]); camera.lookAt(a[3], a[4], a[5]); if (a[6]) { camera.fov = a[6]; camera.updateProjectionMatrix(); } } fx.render(t); };
// Größe in jedem Bild vergleichen: iPhones melden beim Drehen oft noch die alten Maße
let gb = 0, gh = 0; function groesse() { const b = innerWidth, h = innerHeight; if (b === gb && h === gh) return; gb = b; gh = h; camera.aspect = b / h; camera.updateProjectionMatrix(); fx.setSize(b, h); body.classList.toggle('quer', b > h); scrollTo(0, 0); }
const vollbild = async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* iPhone: nur Drehen von Hand */ } };
$('.skip').addEventListener('click', () => { const Z = S.szene; if (!Z) return; for (let i = Z.i + 1; i < Z.s.length; i++) if (S.phase !== 'vor') Z.s[i][5]?.(); S.szene = null; body.classList.remove('kino', 'bosszeigt'); Z.ende?.(); });
$('#gl').addEventListener('touchstart', () => { if (S.szene && S.szene.t > .5) S.szene.t = 99; }, { passive: true });
document.querySelector('.menue').addEventListener('click', e => { const b = e.target.closest('[data-menue]'); if (!b) return; AU.init(); const m = b.dataset.menue; if (m === 'ton') { AU.toggle(); b.textContent = 'Ton: ' + (AU.on ? 'an' : 'aus'); } if (m === 'steuerung') touchTafel(), $('.steuerung').toggleAttribute('hidden'); if (['start', 'weiter', 'grube', 'schnell', 'training'].includes(m)) beginne(m); });
function beginne(m) {
  if (S.beginnt) return; S.beginnt = true; const d = stand(); if (d) { if (m === 'start') { if (d.runde > 0 || !d.phase) ladeStand({ ...d, haupt: {}, neben: {}, funde: [], feuer: [], unikate: [], tor: 0, ahnenFrei: 0, druck: 3, spielzeit: 0, tode: 0, besiegt: 0 }); else S.rekord = d.rekord || 0; } else ladeStand(d); }
  $('.blende').classList.add('zu'); if (I.art === 'touch') vollbild();
  setTimeout(() => { G.leeren(); titelMech = null; G.haerte = 1 + (S.runde || 0) * .35; aufbau(); arsenalZeigen(); lage('spiel'); S.yaw = Math.PI; kInit = false;
    if (m === 'training') KAP.training(() => location.reload()); else if (m === 'grube') { H.pos.copy(bei(-212)); KAP.grube(); } else if (m === 'schnell') { schnellLaden(); return; } else if (m === 'weiter' && d?.phase && d.ort) { S.punkt = { phase: d.phase, p: V(...d.ort), blick: Math.PI }; zurueck(); return; }
    else szeneVorgeschichte(() => { $('.blende').classList.add('zu'); setTimeout(() => { S.yaw = Math.PI; kInit = false; LEHRE && !F.gesehen('training') ? KAP.training() : KAP.markt(); $('.blende').classList.remove('zu'); }, 450); });
    $('.blende').classList.remove('zu'); }, 620);
}
{ const q = lies(SCHNELL); $('[data-menue=schnell]').hidden = !q?.ort; const d = stand(); $('[data-menue=weiter]').hidden = !(d?.phase && d.ort); if (d?.rekord) $('[data-menue=grube]').textContent = `Kampfgrube, Rekord Welle ${d.rekord}`; if (d?.runde) $('[data-menue=start]').textContent = `Runde ${d.runde + 1} starten`; }
/** Im Ladebildschirm alles einmal zeichnen, was später auftaucht: sonst baut die Grafikkarte Shader mitten im Kampf und das Bild friert ein */
function aufwaermen() {
  const p = H.pos.clone(); p.z -= 6; for (const typ of Object.keys(TYPEN)) G.legion(p.x, p.z, { typ }); for (const a of ['jack', 'verdict']) G.mech(a, p.x, p.z - 9, 1, 1);
  const q = p.clone().setY(p.y + 1), r = V(1, .2, 0); FX.schnitt(q, r, 1); FX.welle(q, 3, .3); FX.welle(q, 3, .3, 0xffc080, true); FX.warnung(q, 3, .3); FX.funken(q, 5, null, 3); FX.asche(q, 5); FX.staub(q, 3, 1); FX.truemmer(q, 3); FX.licht(q); FX.stern(q, 1, r); FX.splitter(q, r, 4); FX.tusche(q, r, 1); FX.krater(q, 1); FX.aura(q, 1, .05); FX.geist(H.F);
  const alt = [], an = []; scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) { if (o.frustumCulled) { o.frustumCulled = false; alt.push(o); } } if ((o.isMesh || o.isPoints || o.isLine || o.isGroup) && !o.visible) { o.visible = true; an.push(o); } });
  camera.position.copy(H.pos).add(V(0, 2, 4)); camera.lookAt(p); sun.target.position.copy(p); sun.position.copy(p).add(SONNE); fuell.position.copy(camera.position).add(V(3, 5, 0)); fuell.target.position.copy(p); lichter(p); fx.render(0);
  for (const x of renderer.info.programs) x.usedTimes++;   // Shader behalten, auch wenn der letzte Effekt damit verschwindet
  alt.forEach(o => { o.frustumCulled = true; }); an.forEach(o => { o.visible = false; }); G.leeren(); G.boss = G.zwboss = null; for (let i = 0; i < 40; i++) { FX.update(.05); FX.echt(.05, camera); } FX.aura(q, 0, 9); FX.ruck = FX.halt = FX.lupe = 0;
}
aufwaermen(); if (!Q.has('cam')) titelBild(); arsenalZeigen();
let fz2; BE.beiFund = (it, neu) => { const e = $('.fund'); e.className = `fund an rang${it.rang}`; e.innerHTML = `<i>${RANG[it.rang]}, ${PLATZ[it.platz]}</i><b>${it.name}</b><span>${it.text}</span><em>${neu ? 'Angelegt' : `Im Arsenal anlegen (${taste('T', 'Ansicht-Taste', 'Pause')})`}</em>`; clearTimeout(fz2); fz2 = setTimeout(() => e.classList.remove('an'), 5200); sichere(); };
H.beiGeist = () => neben('geist'); H.beiParade = () => { neben('parade'); L.parade(); }; H.beiLeerPlatz = () => hinweis(`Dieser Platz ist frei. Specials lernst du im Arsenal (${taste('T', 'Ansicht-Taste', 'Pause')})`, 2.6);
// Controller in Menüs: Stick und Steuerkreuz wählen, A bestätigt, B geht zurück, LB und RB wechseln die Reiter
const padAlt = {}; I.menue = (an, y, x) => {
  const sichtbar = b => !b.disabled && b.offsetParent !== null, T = $('.techniken'), feld = F.offen ? $('.fuehrung') : S.lage === 'menue' ? $('.menue nav') : S.lage !== 'tafel' ? null : T.hidden ? $('.wahl') : T; if (!feld) { for (const k in padAlt) padAlt[k] = true; return; }
  const jetzt = { ab: an[13] || y > .55, auf: an[12] || y < -.55, re: an[15] || x > .55, li: an[14] || x < -.55, ok: an[0], zu: an[1], lb: an[4], rb: an[5] }, neu = k => jetzt[k] && !padAlt[k], l = [...feld.querySelectorAll('button')].filter(b => sichtbar(b) && !b.closest('.reiter')), i = l.indexOf(document.activeElement);
  if (!F.offen && !T.hidden && (neu('lb') || neu('rb'))) { const r = [...T.querySelectorAll('[data-reiter]')], n = r.findIndex(b => b.dataset.reiter === reiter); r[(n + (neu('rb') ? 1 : -1) + r.length) % r.length].click(); T.querySelector('ul button:not(:disabled), .zu')?.focus(); }
  else if (l.length && (neu('ab') || neu('auf') || neu('re') || neu('li'))) { I.art = 'pad'; const b = l[i < 0 ? 0 : (i + (neu('ab') || neu('re') ? 1 : -1) + l.length) % l.length]; b.focus(); b.scrollIntoView({ block: 'nearest' }); }
  else if (neu('ok') && i >= 0) { const b = l[i]; b.click(); if (!b.isConnected && !T.hidden) { const m = [...T.querySelectorAll('button')].filter(q => sichtbar(q) && !q.closest('.reiter')); m[Math.min(i, m.length - 1)]?.focus(); } }
  else if (neu('zu') && F.offen) F.zu(); else if (neu('zu') && !T.hidden) T.querySelector('.zu').click();
  for (const k in jetzt) padAlt[k] = !!jetzt[k];
};
window.__fx = { fx, F, L, zeigeTour, BE, aufbau, schnellSichern, schnellLaden, zurueck, ladeStand, get dinge() { return dinge; }, kisten, sichere, stand, beginne, arsenalZeigen, szeneVorgeschichte, technikTafel, pause, ready: true, renderer, frame, W, S, H, G, I, FX, KAP, lage, szeneJack, szeneVerdict, camera }; schritt();
renderer.setAnimationLoop(ms => frame(ms / 1000));
if (!Q.has('cam')) setTimeout(() => { if (S.lage === 'laden') lage('menue'); }, Q.has('test') ? 0 : Math.max(0, 2000 - (performance.now() - beginn)));
