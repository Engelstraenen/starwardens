// Ablauf: Verlag → Menü → Markt → Brücke → Minenhof → Arena (Gallows Jack → Iron Verdict) → Frachtbuch
import * as THREE from 'three';
import { realism } from './kit/stage.js';
import { baueWelt, hoehe, himmel, mitte, ORT } from './welt.js';
import { ladeSkelett, ladeFigur, stehend } from './figur.js';
import { eingabe } from './eingabe.js';
import { effekte } from './effekte.js';
import { baueHeld, STUFEN, SPECIALS, TECHNIK, LADEN } from './held.js';
import { baueSchwert, baueFluegel } from './solaris_teile.js';
import { baueGegner } from './gegner.js';
import { KUNST, PASSIV, WAFFEN } from './arsenal.js';
import { AU, sfx } from './ton.js';
const Q = new URLSearchParams(location.search), $ = s => document.querySelector(s), body = document.body, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), klemm = (x, a, b) => Math.min(b, Math.max(a, x));
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), powerPreference: 'high-performance' }), handy = matchMedia('(pointer:coarse)').matches; renderer.setPixelRatio(Math.min(devicePixelRatio, handy ? 1.25 : 1.5)); renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 1500);
scene.fog = new THREE.FogExp2(0x6e665f, .0032);
{ const e = new THREE.Scene(); e.add(himmel()); const G = new THREE.PMREMGenerator(renderer); scene.environment = G.fromScene(e, .02, .1, 1000).texture; scene.environmentIntensity = .8; G.dispose(); }
const sun = new THREE.DirectionalLight(0xffe4c8, 3), fokus = V(), SONNE = V(-52, 62, -58); sun.castShadow = true; { const c = sun.shadow.camera; c.left = c.bottom = -38; c.right = c.top = 38; c.near = 1; c.far = 220; sun.shadow.mapSize.setScalar(handy ? 1024 : 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .06; } scene.add(sun, sun.target);
const W = baueWelt(scene), I = eingabe($('#gl')), FX = effekte(scene), ton = n => { if (AU.c) sfx(n); };
const S = { lage: 'laden', phase: '', zeit: 0, ziel: null, yaw: Math.PI, pitch: .12, abst: 5.2, fest: null, szene: null, beute: [], wellen: null, spielzeit: 0, tode: 0, besiegt: 0, punkt: null, marken: 0 };
const lage = l => { S.lage = l; body.dataset.lage = l; I.aktiv = l === 'spiel'; if (l !== 'spiel') { I.loslassen(); document.exitPointerLock?.(); } };

// ---------- Laden ----------
const teile = ['skelett', 'solaris', 'legion', 'jack', 'verdict', 'laeufer']; let fertig = 0; const schritt = () => { $('.lader b').style.width = (++fertig / (teile.length + 1) * 100) + '%'; };
const beginn = performance.now();
const [, ...fig] = await Promise.all(teile.map((n, i) => (i ? ladeFigur(n) : ladeSkelett()).then(r => (schritt(), r))));
const fl = F => (S.fluegel = baueFluegel(F)), schwert = baueSchwert(), H = baueHeld({ scene, FX, ton, welt: W, schwert, fluegel: fl }), G = baueGegner({ scene, FX, ton, welt: W, held: H });
const platz = (z, dx, r, s) => { const x = mitte(z) + dx; return [x, hoehe(x, z), z, r, s]; }, tiere = stehend('laeufer', [platz(-33, 11.5, 1.2, 1), platz(-61, -11, -.6, 1.06), platz(-68, 9, 2.2, .94), platz(-24, -12.5, .4, 1)]); scene.add(tiere);
H.gegner = () => G.liste; H.treffer = o => G.treffer(o); H.pos.set(mitte(ORT.start[1]) + ORT.start[0], hoehe(0, ORT.start[1]), ORT.start[1]); H.blick = Math.PI;
const fx = realism(renderer, scene, camera, { sun, look: 'dry', enhance: false, reflection: false, haze: .34, glow: .12, sky: 0xb5aa9e, bloom: .3, exposure: .92, focus: fokus, adaptive: !Q.has('test') });

// ---------- Anzeigen ----------
const UI = { boss: $('.boss'), hp: $('.hp i'), hpu: $('.hp u'), en: $('.en i'), held: $('.held'), stufe: $('.stufe'), ahnen: $('.ahnen'), hitze: $('.hitze'), hi: $('.hitze i'), ziel: $('.ziel'), zielT: $('.ziel span'), marke: $('.marke'), hinweis: $('.hinweis'), rede: $('.rede'), ort: $('.ort'), mat: $('.mat b'), za: $('.zaehler'), zab: $('.zaehler b'), aT: $('.auftrag b'), aD: $('.auftrag span'), slots: [...document.querySelectorAll('[data-slot]')] };
const sk = (e, v) => { const t = `scaleX(${klemm(v, 0, 1).toFixed(3)})`; if (e._t !== t) e.style.transform = e._t = t; }, tx = (e, v) => { if (e._v !== v) e.textContent = e._v = v; }, kl = (e, k, an) => { if (e['_' + k] !== an) e.classList.toggle(k, e['_' + k] = an); };
let hz, rz; const hinweis = (t, d = 3.2) => { UI.hinweis.textContent = t; UI.hinweis.classList.add('an'); clearTimeout(hz); hz = setTimeout(() => UI.hinweis.classList.remove('an'), d * 1000); };
const rede = (wer, t, d = 3.4) => { UI.rede.children[0].textContent = wer; UI.rede.children[1].textContent = t; UI.rede.classList.add('an'); clearTimeout(rz); rz = setTimeout(() => UI.rede.classList.remove('an'), d * 1000); };
const ort = (a, b) => { UI.ort.children[0].textContent = a; UI.ort.children[1].textContent = b; UI.ort.classList.add('an'); setTimeout(() => UI.ort.classList.remove('an'), 3600); };
const taste = (t, p, m) => I.art === 'pad' ? p : I.art === 'touch' ? m : t;
const auftrag = (t, p) => { S.ziel = p; tx(UI.aT, t); };
const zahlen = Array.from({ length: 16 }, () => { const e = document.createElement('b'); $('.zahlen').append(e); return { e, t: 9, p: V(), x: 0 }; }); let zi = 0;
G.beiZahl = (p, n, k, pan) => { const o = zahlen[zi = (zi + 1) % zahlen.length]; o.e.textContent = n; o.e.className = k ? 'krit' : pan ? 'pan' : ''; o.t = 0; o.p.copy(p); o.x = Math.random() * 50 - 25; };
const bild = V(), schirm = (p, o) => { bild.copy(p).project(camera); o.x = (bild.x * .5 + .5) * innerWidth; o.y = (-bild.y * .5 + .5) * innerHeight; o.v = bild.z < 1; return o; }, sp = {};

// ---------- Beute ----------
const bg = new THREE.TorusGeometry(.13, .055, 6, 9), bm = new THREE.MeshStandardMaterial({ color: 0x8a7a68, metalness: .9, roughness: .35, emissive: 0x6a3a18, emissiveIntensity: .8 }), hg = new THREE.CapsuleGeometry(.07, .2, 4, 10), hm = new THREE.MeshStandardMaterial({ color: 0xbfc6c4, metalness: .6, roughness: .3, emissive: 0x7fa09c, emissiveIntensity: .9 });
function beute(p, n, heil = 0) { for (let i = 0; i < n + heil; i++) { const h = i >= n, m = new THREE.Mesh(h ? hg : bg, h ? hm : bm); m.position.copy(p).y += 1; scene.add(m); S.beute.push({ m, h, t: 0, v: V(Math.random() * 5 - 2.5, 4 + Math.random() * 3, Math.random() * 5 - 2.5) }); } }
function beuteUpdate(dt) { for (let i = S.beute.length - 1; i >= 0; i--) { const b = S.beute[i], p = b.m.position; b.t += dt; b.m.rotation.y += dt * 3; const d = bild.copy(H.pos).setY(H.pos.y + 1).sub(p), l = d.length(); if (b.t > .8 && l < 5) p.addScaledVector(d.normalize(), Math.min(l, dt * 13)); else { b.v.y -= 14 * dt; p.addScaledVector(b.v, dt); const y = hoehe(p.x, p.z) + .25; if (p.y < y) { p.y = y; b.v.set(0, 0, 0); } } if (b.t > .8 && l < .6) { if (b.h) { H.heile(H.hpMax * .22); ton('heal'); } else { H.material++; ton('coin'); } scene.remove(b.m); S.beute.splice(i, 1); } } }
G.beiTod = g => { S.besiegt++; if (g.art === 'legion') { H.gibXp(g.schwer ? 45 : 22); H.gibEnergie(8); beute(g.pos, g.schwer ? 4 : 2, Math.random() < .28 ? 1 : 0); } else if (g.typ === 'verdict') szeneSieg(); };
G.beiBruch = g => { hinweis('Panzer gebrochen. Jetzt angreifen!', 3); };
G.beiWarnung = x => { S.warnT = x.warn; };
H.beiStufe = n => hinweis(`Stufe ${n}. Drei Lernpunkte für dein Arsenal (${taste('T', 'Ansicht-Taste', 'Pause')})`, 4);
H.beiHitze = () => hinweis('Rechter Flügel überhitzt', 2); H.beiLeer = () => hinweis('Dafür braucht Solaris 50 Energie', 1.6);
H.beiAhnen = (s, folge) => { if (s) ort(STUFEN[s].name, ['', 'Kleiner Kraftanteil', 'Halbe Kraft', 'Höchstens 12 Sekunden'][s]); if (folge) hinweis({ muede: 'Die Kraft weicht. Solaris ist erschöpft.', schwer: 'Arme schwer, Hiebe ungenau.', schwach: 'Alles verbraucht. Solaris ist geschwächt.' }[folge]); };
H.beiTod = () => { S.tode++; setTimeout(() => tafel('Solaris fällt', 'Khepri braucht dich. Steh auf.', [['Weiter am letzten Lager', () => zurueck()]]), 1900); };

// ---------- Kampfanzeige: Warnzeichen, Haltung, Kombofolge, Ladebalken ----------
const feinde = Array.from({ length: 8 }, () => { const e = document.createElement('div'); e.className = 'feind'; e.innerHTML = '<i></i><b><u></u></b><b class="ha"><u></u></b>'; $('.zahlen').after(e); return e; });
const spurE = $('.folge'), ladeE = $('.ladung'), ladeT = ladeE.querySelectorAll('i'), ladeU = ladeE.querySelector('span');
const zeichen = k => 'DPC'.includes(k) ? `<i class="${k.toLowerCase()}"></i>` : `<i class="${k === 'L' ? 'l' : 's'}"></i>`;
H.beiMeldung = (p, t) => { for (const x of zahlen) if (x.e.className === 'wort') { x.t = 9; x.e.style.opacity = 0; } const o = zahlen[zi = (zi + 1) % zahlen.length]; o.e.textContent = t; o.e.className = 'wort'; o.t = -.35; o.p.copy(p); o.x = -30; };
H.beiTechnik = T => { spurE.classList.add('treffer'); clearTimeout(S.trefferT); S.trefferT = setTimeout(() => spurE.classList.remove('treffer'), 420); if (T.preis) neben('technik'); };
H.beiVoll = g => { S.nah = g.art === 'mech' ? 0 : 1.15; neben('voll'); };
function kampfAnzeige() {
  let i = 0; for (const g of G.liste) { if (g.tot || g.z === 'an' || g.z === 'puppe' || i >= 8) continue; const mech = g.art === 'mech', nah = g.pos.distanceTo(H.pos) < (mech ? 60 : 17); if (!nah) continue; schirm(bild2.copy(g.pos).setY(g.pos.y + (mech ? Math.min(g.hoehe * .5, H.pos.y - g.pos.y + 7) : (g.hoehe || 2) + .35)), sp); if (!sp.v) continue; const e = feinde[i++], warnt = g.z === 'schlag' && !g.getan, reif = g.z === 'gebrochen' || (mech && g.z === 'taumel' && !g.zerlegt);
    e.style.transform = `translate(${sp.x | 0}px,${sp.y | 0}px)`; const kls = 'feind an' + (mech ? ' mech' : '') + (reif ? ' reif' : warnt ? (g.rot ? ' rot' : ' gold') : ''); if (e.className !== kls) e.className = kls; if (!mech) { sk(e.children[1].firstChild, g.hp / g.hpMax); sk(e.children[2].firstChild, (g.haltung || 0) / 100); } }
  for (; i < 8; i++) if (feinde[i].className !== 'feind') feinde[i].className = 'feind';
  const f = H.comboZeit > 0 ? H.kette : ''; if (S.folge !== f) { S.folge = f; if (f) spurE.innerHTML = [...f].map(zeichen).join(''); } kl(spurE, 'an', !!f);
  kl(ladeE, 'an', H.lade > .1); if (H.lade > 0) { let v = 0; LADEN.forEach((b, n) => { sk(ladeT[n], (H.lade - v) / (b - v)); v = b; }); tx(ladeU, ['Laden', 'Stufe I', 'Stufe II', 'Stufe III'][H.ladeStufe || 0]); kl(ladeE, 'voll', H.ladeStufe === 3); }
}
const bild2 = V();

// ---------- Ziele ----------
const HAUPT = [['markt', 'Den Markt von Khepri befreien'], ['hof', 'Das Gefangenenlager im Minenhof öffnen'], ['jack', 'Gallows Jack und Iron Verdict zu Fall bringen'], ['buch', 'Krails Frachtbuch sichern, den Beweis gegen ihn']];
const NEBEN = { parade: ['Fünf Angriffe parieren', 5], geist: ['Dreimal im letzten Moment ausweichen', 3], voll: ['Fünf Gegner vollstrecken', 5], technik: ['Drei erlernte Techniken einsetzen', 3], serie: ['30 Treffer am Stück', 1] };
S.haupt = {}; S.neben = {};
function neben(n) { const [t, soll] = NEBEN[n], v = S.neben[n] || 0; if (v >= soll) return; S.neben[n] = v + 1; if (v + 1 === soll) { H.punkte++; ton('level'); hinweis(`Nebenziel geschafft: ${t}. +1 Lernpunkt`, 3.6); } }

// ---------- Arsenal: Techniken, Kampfkünste, Waffen ----------
let reiter = 'technik';
const el = (tag, kls, html) => { const e = document.createElement(tag); if (kls) e.className = kls; if (html != null) e.innerHTML = html; return e; };
function technikTafel(zurueckZu = weiter) {
  lage('tafel'); const T = $('.techniken'); T.hidden = false; const liste = T.querySelector('ul'), leg = T.querySelector('.legende');
  const knopf = (t, f, aus) => { const b = el('button', '', t); b.disabled = !!aus; b.onclick = () => { f(); mal(); }; return b; };
  const zeile = (links, name, text, rechts, kls) => { const li = el('li', kls); li.append(el('span', 'kette', links), el('div', '', `<b>${name}</b><small>${text}</small>`)); const x = el('div', 'tun'); x.append(...rechts); li.append(x); return li; };
  const mal = () => {
    T.querySelector('.punkte').textContent = `${H.punkte} ${H.punkte === 1 ? 'Lernpunkt' : 'Lernpunkte'}`; T.querySelectorAll('[data-reiter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.reiter === reiter)); T.dataset.reiter = reiter;
    if (reiter === 'technik') { leg.innerHTML = '<i class="l"></i> leicht <i class="s"></i> schwer <i class="c"></i> geladen <i class="d"></i> nach Ausweichen <i class="p"></i> nach Parade';
      liste.replaceChildren(...TECHNIK.map(t => { const hat = H.kann.has(t.id); return zeile([...t.f].map(zeichen).join(''), t.name, (t.luft ? 'In der Luft. ' : '') + t.text, [hat ? el('em', '', 'Gelernt') : knopf(`Lernen (${t.preis})`, () => H.lerne(t.id) && ton('equipW'), H.punkte < t.preis)], hat ? 'hat' : H.punkte >= t.preis ? 'geht' : ''); })); }
    if (reiter === 'kunst') { const n = i => H.kuenste.name(H.kunst[i])?.name || 'leer'; leg.textContent = `${taste('X', 'LB + X', 'Taste 1')}: ${n(0)}. ${taste('C', 'LB + Y', 'Taste 2')}: ${n(1)}. Zwei aktive oder eine aktive und eine passive, nie zwei passive.`;
      const z = k => { const hat = H.kunstKann.has(k.id), wo = H.kunst.indexOf(k.id), an = i => { const o = H.kuenste.name(H.kunst[1 - i]); return k.passiv && o?.passiv && o.id !== k.id; }; return zeile(k.passiv ? 'Passiv' : `${k.pause} s`, k.name, k.text, hat ? [0, 1].map(i => { const b = knopf(i ? taste('C', 'Y', '2') : taste('X', 'X', '1'), () => { if (H.kuenste.lege(i, k.id) === 'ok') { ton('equip'); arsenalZeigen(); } }, an(i)); if (wo === i) b.className = 'liegt'; b.setAttribute('aria-label', `${k.name} auf Taste ${i + 1}`); return b; }) : [knopf(`Lernen (${k.preis})`, () => { if (H.lerneKunst(k.id)) { ton('equipW'); if (!H.kunst[1]) H.kuenste.lege(1, k.id); arsenalZeigen(); } }, H.punkte < k.preis)], hat ? 'hat' : H.punkte >= k.preis ? 'geht' : ''); };
      liste.replaceChildren(...KUNST.map(z), ...PASSIV.map(z)); }
    if (reiter === 'waffe') { leg.textContent = `${H.waffen.length} von ${WAFFEN.length} gefunden. ${taste('V schießt, B wechselt', 'LT schießt, Steuerkreuz wechselt', '„Schuss“ feuert, „Waffe“ wechselt')}. Nahkampftreffer füllen die Munition.`;
      liste.replaceChildren(...WAFFEN.map(w => { const i = H.waffen.indexOf(w.id); return i < 0 ? zeile('', 'Noch nicht gefunden', w.id === 'schwarm' ? 'Gallows Jack trägt sie bei sich' : 'Liegt irgendwo in Khepri auf einer Kiste', [], '') : zeile(`${Math.floor(100 / w.kosten)} Schuss`, w.name, w.text, [i === H.waffeNr ? el('em', '', 'In der Hand') : knopf('Nehmen', () => { H.waffeNr = i; ton('equip'); })], 'hat'); })); }
  };
  T.querySelectorAll('[data-reiter]').forEach(b => { b.onclick = () => { reiter = b.dataset.reiter; T.scrollTop = 0; mal(); }; }); mal(); T.querySelector('.zu').onclick = () => { T.hidden = true; sichere(); zurueckZu(); };
}
const kunstE = [...document.querySelectorAll('[data-kunst]')], waffeE = $('.waffe');
function arsenalZeigen() { H.kunst.forEach((id, i) => { const k = id && H.kuenste.name(id), t = document.querySelector(`[data-taste=kunst${i + 1}]`); tx(kunstE[i].children[1], k ? k.name : 'leer'); kunstE[i].classList.toggle('passiv', !!k?.passiv); t.textContent = k ? k.kurz || 'Passiv' : '–'; t.classList.toggle('passiv', !k || !!k.passiv); }); }
function arsenalLauf() { H.kunst.forEach((id, i) => { const k = id && H.kuenste.name(id), p = k && !k.passiv ? klemm((H.kunstPause[id] || 0) / k.pause, 0, 1) : 0, t = document.querySelector(`[data-taste=kunst${i + 1}]`); kl(kunstE[i], 'da', !!k && p <= 0); const v = `${Math.round(p * 100)}%`; if (t._p !== v) { t._p = v; t.style.setProperty('--p', v); kunstE[i].style.setProperty('--p', v); } }); const w = H.fern.waffe(); kl(body, 'bewaffnet', !!w); if (w) { tx(waffeE.children[1], w.kurz); sk(waffeE.querySelector('u'), H.mun / 100); kl(waffeE, 'leer', H.mun < w.kosten); } }
H.beiWaffe = w => { ort(w.name, w.text); hinweis(H.waffen.length === 1 ? `${taste('V', 'LT', 'Schuss')} schießt. Nahkampftreffer füllen die Munition.` : `${taste('B', 'Steuerkreuz', '„Waffe“')} wechselt die Waffe`, 5); sichere(); };
H.beiLeerMun = () => hinweis('Leer. Nahkampftreffer füllen die Munition.', 1.4); H.beiKunst = k => H.beiMeldung(bild2.copy(H.pos).setY(H.pos.y + 2.5), k.name);
/** Waffenkisten, die noch nicht gefunden sind */
function kisten() { H.fern.raeumen(); for (const w of WAFFEN) if (w.z != null && !H.waffen.includes(w.id)) { const x = mitte(w.z) + w.dx, p = V(x, 0, w.z); W.stoss(p, .8); p.y = hoehe(p.x, p.z); H.fern.lege(w, p); } }

// ---------- Spielstand ----------
const LAGER = 'starwardens-khepri';
function sichere() { try { localStorage.setItem(LAGER, JSON.stringify({ stufe: H.stufe, xp: H.xp, hpMax: H.hpMax, klinge: H.klinge, material: H.material, punkte: H.punkte, kann: [...H.kann], kunstKann: [...H.kunstKann], kunst: H.kunst, waffen: H.waffen, slots: H.slots, haupt: S.haupt, neben: S.neben, runde: S.runde || 0, ahnenFrei: H.ahnenFrei, druck: G.druck || 3, rekord: S.rekord || 0, phase: S.punkt?.phase, ort: S.punkt && [S.punkt.p.x, S.punkt.p.y, S.punkt.p.z] })); } catch { /* privater Modus */ } }
const stand = () => { try { return JSON.parse(localStorage.getItem(LAGER)); } catch { return null; } };
function ladeStand(d) { Object.assign(H, { stufe: d.stufe, xp: d.xp, hpMax: d.hpMax, hp: d.hpMax, klinge: d.klinge, material: d.material, punkte: d.punkte, kann: new Set(d.kann), kunstKann: new Set(d.kunstKann), kunst: d.kunst, waffen: d.waffen, slots: d.slots, ahnenFrei: d.ahnenFrei }); Object.assign(S, { haupt: d.haupt, neben: d.neben, runde: d.runde, rekord: d.rekord }); G.druck = d.druck; slotsZeigen(); arsenalZeigen(); }

const pause = () => { tafel('Pause', '', [['Weiter', weiter], ['Arsenal', () => technikTafel(pause), H.punkte ? `${H.punkte} Lernpunkte frei` : 'Techniken, Künste, Waffen'], ['Ton umschalten', () => { AU.toggle(); weiter(); }], ['Zum letzten Lager', () => zurueck()], ['Hauptmenü', () => { sichere(); location.reload(); }]]); if (S.phase === 'grube') return; const l = document.createElement('ul'); l.className = 'ziele'; l.innerHTML = HAUPT.map(([k, t]) => `<li class="${S.haupt[k] ? 'ok' : ''}">${t}</li>`).join('') + Object.entries(NEBEN).map(([k, [t, n]]) => `<li class="neben ${(S.neben[k] || 0) >= n ? 'ok' : ''}">${t} <span>${Math.min(n, S.neben[k] || 0)}/${n}</span></li>`).join(''); $('.tafel p').replaceChildren(l); };

// ---------- Tafel (Pause, Ausbau, Ende) ----------
function tafel(t, text, wahl) { lage('tafel'); const T = $('.tafel'); T.hidden = false; T.children[0].textContent = t; T.children[1].textContent = text; const w = $('.wahl'); w.replaceChildren(...wahl.map(([n, f, klein, aus]) => { const b = document.createElement('button'); b.textContent = n; if (klein) { const s = document.createElement('small'); s.textContent = klein; b.append(s); } b.disabled = !!aus; b.onclick = () => { T.hidden = true; ton('equip'); f(); }; return b; })); w.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
const weiter = () => lage('spiel');
function ausbau() {
  const k = 6 + H.klinge * 5, w = [['Klinge schärfen', () => { H.material -= k; H.klinge++; ton('equipW'); hinweis(`Eidbrecher +${H.klinge}`); weiter(); }, `${k} Schrott, +14 % Schaden`, H.material < k]];
  const frei = Object.keys(SPECIALS).filter(n => !H.slots.includes(n)); for (const n of frei.slice(0, 3)) w.push([SPECIALS[n].name, () => { H.slots[1] = H.slots[0]; H.slots[0] = n; slotsZeigen(); weiter(); }, SPECIALS[n].text]);
  w.push(['Techniken lernen', () => technikTafel(weiter), `${H.punkte} Lernpunkte`]); w.push(['Zurück', weiter]); tafel('Feldschmiede', `Du hast ${H.material} Schrott. Ein neues Special ersetzt das ältere der beiden.`, w);
}
const slotsZeigen = () => H.slots.forEach((n, i) => { UI.slots[i].children[1].textContent = SPECIALS[n].name; const b = document.querySelector(`[data-taste=special${i + 1}]`); b.textContent = SPECIALS[n].name.split(' ').at({ roar: -1, aurora: 0, bastion: 0, gravity: 0, orbital: 0 }[n] ?? 0); }); slotsZeigen();

// ---------- Kapitel ----------
const bei = (z, dx = 0) => { const x = mitte(z) + dx; return V(x, hoehe(x, z), z); };
function welle(liste, danach) { S.wellen = { liste, i: 0, danach }; naechsteWelle(); }
function naechsteWelle() { const w = S.wellen, z = w.liste[w.i++]; for (const [dx, zz, o] of z) G.legion(mitte(zz) + dx, zz, o); AU.setMood?.('combat'); }
/** Kurze Hinweise im ersten Kampf, einer nach dem anderen */
function kampfTipps() { const T = [[.5, 'Leicht und schwer mischen: jede Folge gibt einen anderen Hieb'], [9, `${taste('Rechtsklick', 'Y', 'Schwer')} halten lädt in drei Stufen`], [18, `Goldenes Zeichen: kurz ${taste('F', 'LB', 'Parade')} antippen und zurückschlagen`], [27, `Rotes Zeichen: mit ${taste('Umschalt', 'B', 'Dash')} ausweichen`], [38, 'Kniet ein Gegner, beendet der nächste Hieb den Kampf']]; T.forEach(([t, x]) => setTimeout(() => { if (S.phase === 'marktKampf' && S.lage === 'spiel') hinweis(x, 5.5); }, t * 1000)); }
const lager = p => { S.punkt = { phase: S.phase, p: p.clone(), blick: H.blick }; H.hp = Math.max(H.hp, H.hpMax * .8); if (S.phase !== 'grube') sichere(); };
const KAP = {
  markt() { S.phase = 'markt'; AU.setMood?.('explore'); auftrag('Zum Markt von Khepri', bei(ORT.markt[1] + 8)); ort('Khepri', 'Minen, Staubzüge, Wasserhandel'); lager(H.pos); },
  marktKampf() { S.phase = 'marktKampf'; rede('Solaris', 'Nulllegion. Mitten zwischen den Zelten.'); auftrag('Markt befreien', null); welle([[[-4, -52], [4, -54], [0, -60]], [[-7, -50], [6, -58], [0, -64], [9, -66, { schuetze: true }]], [[-5, -50], [5, -50], [-8, -60], [8, -60], [0, -66, { schwer: true }]]], () => { H.ahnenFrei = 1; S.haupt.markt = 1; H.punkte++; G.druck = 4; KAP.bruecke(); }); kampfTipps(); },
  bruecke() { S.phase = 'bruecke'; AU.setMood?.('explore'); rede('Marktfrau', 'Krail hat die Brücke gesprengt. Drüben halten sie unsere Leute fest.', 4.6); auftrag('Schlucht überqueren', bei(ORT.drueben - 3)); lager(bei(-78)); },
  hof() { S.phase = 'hof'; ort('Minenhof', 'Krails Beschlagnahmelager'); lager(H.pos); auftrag('Minenhof sichern', null); welle([[[-6, -205], [6, -207], [0, -214], [-11, -222, { schuetze: true }]], [[0, -216, { schwer: true }], [-8, -212], [8, -212], [11, -226, { schuetze: true }], [-11, -226, { schuetze: true }]]], () => { AU.setMood?.('explore'); S.haupt.hof = 1; H.punkte++; S.phase = 'schmiede'; S.schmiede = bei(-236, 7); H.heile(999); lager(bei(-232)); rede('Solaris', 'Das Tor führt zu Krail.'); auftrag('Durch das Tor zur Arena', bei(ORT.tor)); }); },
  arena() { szeneJack(); },
  /** Kampfgrube: endlose Wellen, jede etwas härter. Hier wird geübt und gelernt. */
  grube() { S.phase = 'grube'; S.wn = 0; ort('Kampfgrube', 'Endlose Wellen'); lager(H.pos); auftrag('Welle 1', null); G.druck = 3; const naechste = () => { S.wn++; H.punkte += S.wn > 1 ? 1 : 0; S.rekord = Math.max(S.rekord || 0, S.wn - 1); if (S.wn > 1) { hinweis(`Welle ${S.wn - 1} geschafft. +1 Lernpunkt (${taste('T', 'Ansicht-Taste', 'Pause')})`, 3); H.heile(H.hpMax * .3); H.mun = 100; } sichereGrube(); auftrag(`Welle ${S.wn}`, null); G.druck = Math.min(5, 3 + (S.wn / 4 | 0)); G.haerte = 1 + (S.wn - 1) * .08; const n = Math.min(9, 3 + (S.wn * .7 | 0)), l = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + S.wn; return [Math.sin(a) * 9, -214 + Math.cos(a) * 9, { schwer: S.wn > 1 && i % 4 === 1, schuetze: S.wn > 2 && i % 4 === 3 }]; }); welle([l], naechste); }; naechste(); },
};
const sichereGrube = () => { const d = stand(); if (d) { try { localStorage.setItem(LAGER, JSON.stringify({ ...d, stufe: H.stufe, xp: H.xp, hpMax: H.hpMax, material: H.material, punkte: H.punkte, kann: [...H.kann], kunstKann: [...H.kunstKann], kunst: H.kunst, waffen: H.waffen, rekord: S.rekord })); } catch { /* privat */ } } };
function zurueck() { G.leeren(); H.fern.leeren(); S.beute.forEach(b => scene.remove(b.m)); S.beute.length = 0; $('.blende').classList.add('zu'); setTimeout(() => { const p = S.punkt; Object.assign(H, { hp: H.hpMax, tot: false, move: null, hitze: 0, ueberhitzt: 0, rest: 0, folge: '', starr: 0, en: Math.max(H.en, 50), sturz: 0, mun: 100, riese: null, opfer: null }); H.pos.copy(p.p); H.v.set(0, 0, 0); H.F.spiel('Idle_Loop', { fade: 0 }); S.wellen = null; UI.boss.classList.remove('an'); lage('spiel'); if (p.phase === 'arena') szeneJack(true); else if (p.phase === 'verdict') szeneVerdict(true); else if (p.phase === 'schmiede') { S.phase = 'schmiede'; auftrag('Durch das Tor zur Arena', bei(ORT.tor)); } else KAP[p.phase === 'marktKampf' ? 'markt' : p.phase](); $('.blende').classList.remove('zu'); }, 650); }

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
  S.phase = 'arena'; G.leeren(); H.pos.copy(Am).z += 34; H.pos.y = hoehe(H.pos.x, H.pos.z); H.blick = Math.PI; lager(H.pos); auftrag('Gallows Jack aufhalten', null);
  const g = G.mech('jack', Am.x, Am.z - 16, 2200, 950); g.still = true; bossleiste(g); AU.setMood?.('boss'); const a = Am, los = () => { g.still = false; g.warte = 1; S.yaw = Math.PI; hinweis('Erst den Panzer brechen, dann die Struktur treffen', 4.5); };
  if (kurz) return los();
  szene([
    [3.4, V(a.x + 9, a.y + 1.4, a.z + 2), V(a.x + 6, a.y + 1.8, a.z - 1), V(a.x, a.y + 2, a.z - 16), V(a.x, a.y + 11, a.z - 16), () => { rede('Krail', 'Khepri lebt von meinen Zügen. Ich entscheide, wer trinkt.', 3.3); }],
    [2.6, V(a.x - 5, a.y + 19, a.z + 1), V(a.x - 3, a.y + 21, a.z - 1), V(a.x, a.y + 22, a.z - 16), V(a.x, a.y + 22.4, a.z - 16), () => { ton('boss'); body.classList.add('bosszeigt'); UI.boss.classList.add('an'); S.fuell = 0; }],
    [2.4, V(a.x + 3, a.y + 2, a.z + 39), V(a.x + 2, a.y + 2.2, a.z + 38), V(a.x, a.y + 5, a.z), V(a.x, a.y + 7, a.z), () => rede('Solaris', 'Heute niemand. Heute entscheidest du nichts mehr.', 2.6)],
  ], los);
}
function szeneVerdict(kurz) {
  const alt = G.boss, p = alt?.typ === 'jack' ? alt.pos.clone() : V(Am.x, Am.y, Am.z - 14), blick = alt?.blick || 0; S.phase = 'verdict'; if (alt) { alt.still = true; alt.unverwundbar = true; }
  const tausch = () => { G.leeren(); const g = G.mech('verdict', p.x, p.z, 3300, 1350); g.blick = blick; g.still = true; bossleiste(g); auftrag('Iron Verdict aufhalten', null); ton('boss'); FX.stoss(1.4); for (let i = 0; i < 5; i++) FX.staub(p.clone().setY(p.y + i * 4), 12, 5, 0x6e5f50, .8); FX.welle(p, 30, 1.2); FX.truemmer(p.clone().setY(p.y + 12), 60, 4, 0x3c342c, 14); };
  if (!H.waffen.includes('schwarm')) { const o = V(Am.x + 6, 0, Am.z + 26); o.y = hoehe(o.x, o.z); H.fern.lege(WAFFEN.find(w => w.id === 'schwarm'), o); }
  const los = () => { G.boss.still = false; G.boss.warte = 1.4; H.ahnenFrei = 2; H.en = Math.max(H.en, 60); H.heile(H.hpMax * .35); lager(H.pos); S.punkt.p.copy(Am).z += 34; S.punkt.p.y = hoehe(S.punkt.p.x, S.punkt.p.z); hinweis('Iron Verdict dreht langsam. Bleib in seinem Rücken und spring über die Bodenwelle.', 5); };
  if (kurz) { tausch(); return los(); }
  const u = V(Math.sin(blick), 0, Math.cos(blick)), s = V(u.z, 0, -u.x), k = (v, h, r) => p.clone().addScaledVector(u, v).addScaledVector(s, r).setY(p.y + h);
  szene([[2.4, k(26, 6, 10), k(23, 8, 8), k(0, 12, 0), k(0, 12, 0), () => { rede('Krail', 'Genug. Verdict. Mantel schließen.', 2.6); ton('gate'); for (let i = 0; i < 4; i++) FX.staub(p.clone().setY(p.y + i * 5), 9, 4, 0x6e5f50, .7); }], [3.2, k(33, 3, -13), k(30, 5, -9), k(0, 10, 0), k(0, 12, 0), () => { body.classList.add('bosszeigt'); tausch(); }]], los);
}
function szeneSieg() {
  S.haupt.jack = 1;
  const p = G.boss.pos.clone(); S.phase = 'sieg'; AU.setMood?.('win'); FX.halt = .25; const u = H.pos.clone().sub(p).setY(0).normalize(); let n = 0; const knall = setInterval(() => { const q = p.clone().add(V(Math.random() * 10 - 5, 3 + Math.random() * 13, Math.random() * 10 - 5)); FX.funken(q, 60, null, 14); FX.licht(q, 0xffa050, 300, .3); FX.staub(q, 5, 3.4, 0x4a4038, .8); FX.stoss(.6); ton('slam'); if (++n > 7) clearInterval(knall); }, 420);
  szene([[4.2, p.clone().addScaledVector(u, 34).setY(p.y + 4), p.clone().addScaledVector(u, 30).setY(p.y + 7), p.clone().setY(p.y + 11), p.clone().setY(p.y + 5)]], () => { UI.boss.classList.remove('an'); rede('Krail', 'Ohne Beweise glaubt dir niemand, Löwe.', 3.6); const b = p.clone().addScaledVector(u, 9); b.y = hoehe(b.x, b.z); S.buch = buch(b); auftrag('Krails Frachtbuch sichern', b); });
}
{ // Feldschmiede: Esse, Amboss, Werkbank
  const p = bei(-236, 7), g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0x3b3733, roughness: .55, metalness: .6 }), ro = new THREE.MeshStandardMaterial({ color: 0x5a3a28, roughness: .85, metalness: .3 }), ho = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: .9 }), gl = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a28).multiplyScalar(2.4) });
  const o = (geo, m, x, y, z, ry = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.y = ry; q.castShadow = q.receiveShadow = true; g.add(q); return q; }, B = (...a) => new THREE.BoxGeometry(...a), Z = (...a) => new THREE.CylinderGeometry(...a);
  o(Z(.75, .9, .8, 10), ro, 0, .4, 0); o(Z(.62, .62, .06, 10), gl, 0, .8, 0); o(Z(.8, .8, .12, 10, 1, true), st, 0, .84, 0); o(Z(.2, .75, .7, 10), st, 0, 2.2, 0); o(Z(.17, .17, 1.9, 10), st, 0, 3.4, 0); for (const [x, z] of [[.65, .3], [-.65, .3], [0, -.7]]) o(Z(.04, .04, 1.2, 6), st, x, 1.4, z);
  o(Z(.32, .38, .62, 10), ho, -1.6, .31, .5); o(B(.26, .16, .3), st, -1.6, .7, .5); o(B(.8, .17, .3), st, -1.6, .86, .5); const h = o(new THREE.ConeGeometry(.13, .42, 10), st, -2.18, .87, .5); h.rotation.z = Math.PI / 2;
  o(B(1.9, .1, .75), ho, 1.7, .92, -.3, -.3); for (const [x, z] of [[1, .2], [2.4, -.7], [.95, -.35], [2.45, -.05]]) o(B(.1, .9, .1), ho, x, .45, z); o(B(.9, .03, .09), st, 1.7, 1, -.25, .4); o(B(.3, .22, .24), ro, 2.2, 1.08, -.4, .5);
  const li = new THREE.PointLight(0xff8a3a, 26, 12, 1.8); li.position.set(0, 1.5, .3); g.add(li); g.position.copy(p); g.rotation.y = -.5; scene.add(g);
}
function buch(p) { const g = new THREE.Group(), l = new THREE.MeshStandardMaterial({ color: 0x3a2018, roughness: .8 }), s = new THREE.MeshStandardMaterial({ color: 0xb9a98c, roughness: .95 }), b = (w, h, d, m, y) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.y = y; o.castShadow = true; g.add(o); }; b(.62, .05, .84, l, .03); b(.56, .12, .78, s, .11); b(.62, .05, .84, l, .19); const li = new THREE.PointLight(0xffc88a, 9, 7, 1.8); li.position.y = 1; g.add(li); g.position.copy(p); g.rotation.set(.05, .6, .04); scene.add(g); return g; }
function ende() { S.haupt.buch = 1; S.runde = (S.runde || 0) + 1; H.punkte += 5; S.punkt = null; S.haupt = {}; sichere(); const m = Math.floor(S.spielzeit / 60), s = String(Math.floor(S.spielzeit % 60)).padStart(2, '0'); tafel('Khepri atmet auf', `Das Frachtbuch belegt jede Geisel und jeden gestohlenen Staubzug. Zeit ${m}:${s}, ${S.besiegt} Gegner, Stufe ${H.stufe}, ${S.tode === 1 ? 'ein Sturz' : S.tode + ' Stürze'}.`, [['Weiter, mit allem Gelernten', () => location.reload(), 'Gegner werden stärker, +5 Lernpunkte']]); }
function bossleiste(g) { UI.boss.querySelector('h2').textContent = g.name; S.fuell = 1; UI.boss.classList.add('an'); }

// ---------- Kamera ----------
const kZiel = V(), kPos = V(), kBlick = V(), kStart = V(); let kd = 5.2, kInit = false;
function kamera(dt, t) {
  const Z = S.szene; if (Z) { const c = Z.s[Z.i], u = Math.min(1, Z.t / c[0]), e = u * u * (3 - 2 * u); camera.position.lerpVectors(c[1], c[2], e); kBlick.lerpVectors(c[3], c[4], e); camera.position.y = Math.max(camera.position.y, hoehe(camera.position.x, camera.position.z) + .6); wackeln(t); camera.lookAt(kBlick); camera.fov += (46 - camera.fov) * .2; camera.updateProjectionMatrix(); kInit = false; return; }
  if (S.lage === 'menue' || S.lage === 'laden') { titelKamera(t); return; }
  const boss = G.boss && !G.boss.tot, em = I.art === 'touch' ? .0036 : .0024; S.yaw -= I.dx * em; S.pitch = klemm(S.pitch + I.dy * em * .8, boss ? -.42 : -.3, .95);
  if (I.neu.ziel) { S.fest = S.fest ? null : H.naechster(40, 4); } if (S.fest && (S.fest.tot || S.fest.pos.distanceTo(H.pos) > 48)) S.fest = null;
  if (S.fest) { const a = Math.atan2(S.fest.pos.x - H.pos.x, S.fest.pos.z - H.pos.z); let d = (a - S.yaw) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; S.yaw += d * (1 - Math.exp(-dt * 6)); }
  else if (I.x && Math.abs(I.dx) < 1) S.yaw -= I.x * dt * (I.art === 'touch' ? .9 : .5);
  S.abst = klemm(S.abst + I.zoom * .5, 3.4, 9); const hoch = camera.aspect < 1, soll = S.abst * (boss ? 1.55 : 1) * (S.nah > 0 ? .6 : 1) * (H.gleitet ? 1.35 : 1) * (hoch ? 1.18 : 1); kd += (soll - kd) * (1 - Math.exp(-dt * 3.5));
  const cp = Math.cos(S.pitch), f = kStart.set(Math.sin(S.yaw) * cp, -Math.sin(S.pitch), Math.cos(S.yaw) * cp); kPos.copy(H.pos); kPos.y += 1.62; kZiel.x = kInit ? kZiel.x + (kPos.x - kZiel.x) * (1 - Math.exp(-dt * 16)) : kPos.x; kZiel.z = kInit ? kZiel.z + (kPos.z - kZiel.z) * (1 - Math.exp(-dt * 16)) : kPos.z; kZiel.y = kInit ? kZiel.y + (kPos.y - kZiel.y) * (1 - Math.exp(-dt * 9)) : kPos.y; kInit = true;
  const re = hoch ? 0 : .62; kPos.copy(kZiel); kPos.x -= Math.cos(S.yaw) * re; kPos.z += Math.sin(S.yaw) * re; let l = kd; for (let i = 1; i <= 8; i++) { const q = kd * i / 8, x = kPos.x - f.x * q, y = kPos.y - f.y * q, z = kPos.z - f.z * q; if (y < hoehe(x, z) + .35) { l = Math.max(1.3, kd * (i - 1) / 8); break; } }
  camera.position.copy(kPos).addScaledVector(f, -l); camera.position.y = Math.max(camera.position.y, hoehe(camera.position.x, camera.position.z) + .4); W.stoss(camera.position, .3); kBlick.copy(camera.position).add(f); if (boss) kBlick.y += .13; wackeln(t); camera.lookAt(kBlick); const fz = 58 + (H.dash > 0 ? 7 : 0) + (H.gleitet ? 9 : 0) + (hoch ? 8 : 0) - (S.nah > 0 ? 9 : 0) - Math.min(1, H.lade) * 5; S.nah -= dt; camera.fov += (fz - camera.fov) * (1 - Math.exp(-dt * 7)); camera.updateProjectionMatrix();
}
// Titelbild: Solaris von hinten, vor ihm ragt Gallows Jack aus dem Staub
let titelMech = null;
function titelBild() { const z = -50, x = mitte(z); titelMech = G.mech('jack', x - 2.5, z, 1, 1); titelMech.still = true; titelMech.auge.distance = 26; G.boss = null; }
function titelKamera(t) { const hoch = camera.aspect < 1, w = Math.sin(t * .13), p = H.pos; camera.position.set(p.x + (hoch ? .5 : -1.9) + w * .35, p.y + .75 + Math.sin(t * .09) * .12, p.z + (hoch ? 5.6 : 4.4)); kBlick.set(p.x + (hoch ? .2 : -3.3) + w * .1, p.y + (hoch ? 5.4 : 4.2), p.z - 14); camera.fov = hoch ? 66 : 50; camera.updateProjectionMatrix(); camera.lookAt(kBlick); if (Math.random() < .3) FX.glut(kStart.set(p.x + Math.random() * 14 - 7, p.y + Math.random() * 2, p.z - 2 - Math.random() * 10), 1, 1, 0xd08a50); }
const wackeln = t => { const r = FX.ruck * FX.ruck * .22; if (r > .0005) { camera.position.x += Math.sin(t * 71) * r; camera.position.y += Math.sin(t * 83 + 1) * r; camera.position.z += Math.sin(t * 67 + 2) * r; } };

// ---------- Regeln je Kapitel ----------
function regeln(dt) {
  const p = H.pos, z = p.z; H.kampf = G.lebend() > 0; H.wind = z < ORT.kante + 4 && z > ORT.drueben - 4;
  if (S.wellen && !G.lebend()) { S.wt = (S.wt || 0) + dt; if (S.wt > 1.1) { S.wt = 0; if (S.wellen.i < S.wellen.liste.length) naechsteWelle(); else { const d = S.wellen.danach; S.wellen = null; d(); } } }
  if (S.phase === 'markt' && z < ORT.markt[1] + 12) KAP.marktKampf();
  if (S.phase === 'bruecke') { if (z < ORT.kante + 9 && !S.flugTipp) { S.flugTipp = 1; ton('zug'); hinweis(taste('Abspringen und Leertaste halten: gleiten', 'Abspringen und A halten: gleiten', 'Abspringen und Sprung halten: gleiten'), 6); } if (z < ORT.drueben - 5 && H.boden && p.y > -6) KAP.hof(); }
  if (p.y < -13 && !H.tot) { H.hp = Math.max(1, H.hp - 15); p.copy(bei(z > (ORT.kante + ORT.drueben) / 2 || S.phase === 'bruecke' ? ORT.kante + 9 : ORT.drueben - 8)); H.v.set(0, 0, 0); H.hitze = 0; H.ueberhitzt = 0; S.yaw = Math.PI; kInit = false; $('.blende').classList.add('zu'); setTimeout(() => $('.blende').classList.remove('zu'), 260); hinweis('Der Wind trägt nur mit gespreizten Flügeln', 3); }
  let aktion = false; if (S.phase === 'schmiede') { if (S.schmiede.distanceTo(p) < 5) { aktion = true; if (I.neu.aktion) return ausbau(); } if (z < ORT.tor - 6) KAP.arena(); }
  if (S.buch) { if (S.buch.position.distanceTo(p) < 3) { aktion = true; if (I.neu.aktion) { scene.remove(S.buch); S.buch = null; ton('lootU'); return ende(); } } }
  if (aktion !== S.aktion) { S.aktion = aktion; body.classList.toggle('aktion', aktion); } if (aktion) hinweis(`${taste('G', 'Steuerkreuz oben', 'Aktion')}: ${S.buch ? 'Frachtbuch sichern' : 'Feldschmiede'}`, .3);
  // Grenzen: während der Kämpfe bleibt der Kampfplatz geschlossen
  const zu = S.phase === 'marktKampf' ? [-30, -84] : S.phase === 'hof' ? [-168, -256] : S.phase === 'bruecke' || S.phase === 'markt' ? [2, -400] : null; if (zu) { p.z = klemm(p.z, zu[1], zu[0]); } if (S.phase === 'grube') p.z = klemm(p.z, -240, -190); if (S.phase === 'hof' || S.phase === 'marktKampf' || S.phase === 'grube') p.x = klemm(p.x, mitte(z) - 26, mitte(z) + 26);
  if (G.boss || S.phase === 'sieg') { bild.copy(p).sub(Am).setY(0); const l = bild.length(), r = ORT.arenaR - 6; if (l > r) { p.x = Am.x + bild.x / l * r; p.z = Am.z + bild.z / l * r; } }
  const g = G.boss; if (g && !g.tot && !g.still && !H.riese) { if (g.typ === 'jack' && g.hp < g.hpMax * .4) return szeneVerdict(); if (g.typ === 'verdict' && g.hp < g.hpMax * .38 && H.ahnenFrei < 3) { H.ahnenFrei = 3; H.en = 100; rede('Solaris', 'Ihr wolltet das Erbe sehen.', 3); }
    if (H.ahnen < H.ahnenFrei && H.en >= 100 && !S.ahnT) { S.ahnT = 1; hinweis(`${taste('R', 'LB + RB', 'Ahnen')}: ${STUFEN[H.ahnen + 1].name}`, 4); } if (H.en < 100) S.ahnT = 0; }
}
function anzeigen(dt) {
  sk(UI.hp, H.hp / H.hpMax); sk(UI.hpu, H.hp / H.hpMax); sk(UI.en, H.en / 100); kl(body, 'knapp', H.hp < H.hpMax * .3); AU.setLow?.(H.hp < H.hpMax * .3 && !H.tot && S.lage === 'spiel'); kl(UI.held, 'voll', H.en >= 100); tx(UI.stufe, H.stufe); tx(UI.mat, H.material);
  tx(UI.ahnen, H.ahnen ? `${STUFEN[H.ahnen].name} ${Math.ceil(H.ahnenZeit)} s` : H.folge ? { muede: 'Erschöpft', schwer: 'Schwere Arme', schwach: 'Geschwächt' }[H.folge] : H.en >= 100 && H.ahnenFrei ? `${taste('R', 'LB + RB', 'Ahnen')}: ${STUFEN[1].name}` : '');
  kl(UI.hitze, 'an', H.hitze > .02); kl(UI.hitze, 'heiss', H.ueberhitzt > 0); sk(UI.hi, H.hitze); UI.slots.forEach(e => kl(e, 'da', H.en >= 50)); kl(UI.za, 'an', H.zaehler > 2); if (H.zaehler) tx(UI.zab, H.zaehler); if (H.zaehler >= 30) neben('serie'); kampfAnzeige(); arsenalLauf();
  const g = G.boss; if (g) { S.fuell = Math.min(1, (S.fuell ?? 1) + dt * .5); const [r, l] = UI.boss.querySelectorAll('i'), u = UI.boss.querySelector('u'); sk(r, g.panzer / g.panzerMax * S.fuell); sk(l, g.hp / g.hpMax * S.fuell); sk(u, g.hp / g.hpMax * S.fuell); tx(UI.boss.lastElementChild, g.z === 'taumel' ? 'Taumelt' : g.z === 'schlag' && !g.getan ? 'Greift an' : g.panzer > 0 ? 'Gepanzert' : ''); }
  if (S.ziel) { bild.copy(S.ziel); const d = Math.round(bild.distanceTo(H.pos)); tx(UI.aD, d + ' m'); bild.y += 2.4; schirm(S.ziel.clone().setY(S.ziel.y + 2.4), sp); const x = sp.v ? klemm(sp.x, 40, innerWidth - 40) : sp.x > innerWidth / 2 ? 40 : innerWidth - 40, y = klemm(sp.v ? sp.y : innerHeight * .5, 120, innerHeight - 170); UI.ziel.style.transform = `translate(${x | 0}px,${y | 0}px)`; UI.ziel.style.opacity = d < 5 ? 0 : 1; tx(UI.zielT, d + ' m'); } else { UI.ziel.style.opacity = 0; const n = G.lebend(); tx(UI.aD, G.boss ? '' : n ? `${n} ${n === 1 ? 'Gegner' : 'Gegner übrig'}` : ''); }
  kl(UI.marke, 'an', !!S.fest); if (S.fest) { schirm(S.fest.pos.clone().setY(S.fest.pos.y + (S.fest.hoehe || 2) * .55), sp); UI.marke.style.transform = `translate(${sp.x | 0}px,${sp.y | 0}px)`; }
  for (const o of zahlen) if (o.t < 1) { o.t += dt * 1.25; schirm(o.p, sp); o.e.style.transform = `translate(${(sp.x + o.x) | 0}px,${(sp.y - 30 - o.t * 46) | 0}px)`; o.e.style.opacity = sp.v && o.t < 1 ? Math.min(1, (1 - o.t) * 2.4) : 0; }
}

// ---------- Schleife ----------
let letzte = 0; const NICHTS = { x: 0, y: 0, an: {}, neu: {}, los: {} };
function tick(dt, t) {
  I.lies(dt); if (S.lage === 'spiel' && !S.szene && !H.tot) { if (I.neu.pause) pause(); else if (I.neu.technik) technikTafel(); }
  let d = dt; if (FX.halt > 0) { FX.halt -= dt; d = dt * .06; } else if (FX.lupe > 0) { FX.lupe -= dt; d = dt * .34; } const spielt = S.lage === 'spiel'; if (S.lage === 'tafel') d = H.tot ? dt : 0; S.zeit += d;
  if (S.szene) { const Z = S.szene; Z.t += dt; if ((I.neu.sprung || I.neu.ok || I.neu.schlag) && Z.t > .5) Z.t = 99; if (Z.t >= Z.s[Z.i][0]) { Z.t = 0; if (++Z.i >= Z.s.length) { S.szene = null; body.classList.remove('kino', 'bosszeigt'); Z.ende?.(); } else Z.s[Z.i][5]?.(); } }
  const spielbar = spielt && !S.szene; if (spielbar) S.spielzeit += dt;
  if (d > 0) { H.update(FX.lupe > 0 && FX.halt <= 0 ? Math.min(dt, d * (H.zeit > 0 ? 2.8 : 1.9)) : d, spielbar ? I : NICHTS, S.yaw, spielbar); G.update(d, H.pos); if (spielbar) { regeln(dt); } beuteUpdate(d); FX.update(d); }
  H.fern.finde(t, spielbar); tiere.userData.zeit.value = t; I.neigung = S.pitch; schwert.update(t); kamera(dt, t); if (spielt) anzeigen(dt); I.fertig();
  fokus.copy(H.pos).lerp(camera.position, -.12); if (G.boss) fokus.lerp(G.boss.pos, .45); if (S.szene) fokus.copy(S.szene.s[S.szene.i][4]).setY(H.pos.y); const w = G.boss ? 46 : 30, c = sun.shadow.camera; if (c.right !== w) { c.left = c.bottom = -w; c.right = c.top = w; c.updateProjectionMatrix(); } sun.target.position.copy(fokus); sun.position.copy(fokus).add(SONNE); W.update(dt, t, fokus);
}
if (Q.has('cam')) { const a = Q.get('cam').split(',').map(Number); lage('foto'); const alt = kamera; window.__cam = a; }
const frame = t => { const dt = Math.min(.05, Math.max(.001, t - letzte)); letzte = t; groesse(); tick(dt, t); if (window.__cam) { const a = window.__cam; camera.position.set(a[0], a[1] + (Q.has('abs') ? 0 : hoehe(a[0], a[2])), a[2]); camera.lookAt(a[3], a[4], a[5]); if (a[6]) { camera.fov = a[6]; camera.updateProjectionMatrix(); } } fx.render(t); };
// Größe in jedem Bild vergleichen: iPhones melden beim Drehen oft noch die alten Maße
let gb = 0, gh = 0; function groesse() { const b = innerWidth, h = innerHeight; if (b === gb && h === gh) return; gb = b; gh = h; camera.aspect = b / h; camera.updateProjectionMatrix(); fx.setSize(b, h); body.classList.toggle('quer', b > h); scrollTo(0, 0); }
const vollbild = async () => { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* iPhone: nur Drehen von Hand */ } };
$('.skip').addEventListener('click', () => { const Z = S.szene; if (!Z) return; for (let i = Z.i + 1; i < Z.s.length; i++) if (S.phase !== 'vor') Z.s[i][5]?.(); S.szene = null; body.classList.remove('kino', 'bosszeigt'); Z.ende?.(); });
$('#gl').addEventListener('touchstart', () => { if (S.szene && S.szene.t > .5) S.szene.t = 99; }, { passive: true });
document.querySelector('.menue').addEventListener('click', e => { const b = e.target.closest('[data-menue]'); if (!b) return; AU.init(); const m = b.dataset.menue; if (m === 'ton') { AU.toggle(); b.textContent = 'Ton: ' + (AU.on ? 'an' : 'aus'); } if (m === 'steuerung') $('.steuerung').toggleAttribute('hidden'); if (['start', 'weiter', 'grube'].includes(m)) beginne(m); });
function beginne(m) {
  if (S.beginnt) return; S.beginnt = true; const d = stand(); if (d) { if (m === 'start') { const { kann, kunstKann, waffen, punkte, stufe, runde } = d; if (runde > 0) ladeStand({ ...d, phase: null }); } else ladeStand(d); }
  $('.blende').classList.add('zu'); if (I.art === 'touch') vollbild();
  setTimeout(() => { G.leeren(); titelMech = null; G.haerte = 1 + (S.runde || 0) * .35; kisten(); arsenalZeigen(); lage('spiel'); S.yaw = Math.PI; kInit = false;
    if (m === 'grube') { H.pos.copy(bei(-212)); KAP.grube(); } else if (m === 'weiter' && d?.phase && d.ort) { S.punkt = { phase: d.phase, p: V(...d.ort), blick: Math.PI }; zurueck(); return; }
    else szeneVorgeschichte(() => { $('.blende').classList.add('zu'); setTimeout(() => { S.yaw = Math.PI; kInit = false; KAP.markt(); $('.blende').classList.remove('zu'); }, 450); });
    $('.blende').classList.remove('zu'); }, 620);
}
{ const d = stand(); $('[data-menue=weiter]').hidden = !(d?.phase && d.ort); if (d?.rekord) $('[data-menue=grube]').textContent = `Kampfgrube, Rekord Welle ${d.rekord}`; if (d?.runde) $('[data-menue=start]').textContent = `Runde ${d.runde + 1} starten`; }
if (!Q.has('cam')) titelBild(); arsenalZeigen();
H.beiGeist = () => neben('geist'); H.beiParade = () => neben('parade');
window.__fx = { kisten, sichere, stand, beginne, arsenalZeigen, szeneVorgeschichte, technikTafel, pause, ready: true, renderer, frame, W, S, H, G, I, FX, KAP, lage, szeneJack, szeneVerdict, camera }; schritt();
renderer.setAnimationLoop(ms => frame(ms / 1000));
if (!Q.has('cam')) setTimeout(() => { if (S.lage === 'laden') lage('menue'); }, Q.has('test') ? 0 : Math.max(0, 2000 - (performance.now() - beginn)));
