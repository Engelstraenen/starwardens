// Übungsplatz: das spielbare Tutorial vor dem ersten Auftrag. Jede Lektion ist geschafft, wenn der Spieler sie wirklich ausgeführt hat.
import { knoten } from './kombo.js';
export function baueLehre({ H, S, I, G, FX, ton, taste, symbolText, zeichen, platz }) {
  const E = document.createElement('div'); E.className = 'lektion'; E.innerHTML = '<div class="kopf"><span></span><button>Training überspringen</button></div><b></b><p></p><div class="kette"></div><div class="fort"><i></i></div>'; document.body.append(E);
  const [kopf, titel, text, folge, balken] = ['span', 'b', 'p', '.kette', '.fort i'].map(q => E.querySelector(q)), L = { an: false }; let nr = 0, z = {}, puppe = null, pause = 0, fertig = null, yaw = 0, kann0 = 0, gelernt = null;
  const kette = f => () => Math.min(1, [...f].reduce((n, _, i) => (H.kette.endsWith(f.slice(0, i + 1)) || (H.letzteZeit > 0 && H.letzte.endsWith(f))) ? H.letzteZeit > 0 && H.letzte.endsWith(f) ? f.length : i + 1 : n, 0) / f.length);
  // [Titel, Text, Fortschritt 0 bis 1, Tasten am Handy, Zusatz]
  const ALLE = [
    ['Laufen', () => taste('Mit WASD laufen', 'Mit dem linken Stick laufen', 'Links auf dem Bildschirm ziehen'), dt => (z.a = (z.a || 0) + Math.hypot(H.v.x, H.v.z) * dt) / 6, []],
    ['Umsehen', () => taste('Mit der Maus umsehen', 'Mit dem rechten Stick umsehen', 'Rechts auf dem Bildschirm ziehen'), () => { const d = Math.abs(S.yaw - yaw); yaw = S.yaw; return (z.a = (z.a || 0) + Math.min(.3, d)) / 1.2; }, []],
    ['Springen', () => taste('Leertaste, zweimal springen', 'A, zweimal springen', '[[sprung]] zweimal antippen'), () => { if (!H.boden && H.spruenge > 0 && !z.l) z.a = (z.a || 0) + 1; z.l = !H.boden; return (z.a || 0) / 2; }, ['sprung']],
    ['Ausweichen', () => taste('Umschalt: kurzer Schritt. Doppelt antippen: Rolle', 'B: kurzer Schritt. Doppelt antippen: Rolle', '[[dash]]: kurzer Schritt. Doppelt antippen: Rolle'), () => { if (H.dash > 0) z.a = 1; if (H.rollt) z.r = 1; return ((z.a || 0) + (z.r || 0)) / 2; }, ['dash']],
    ['Leichte Hiebe', () => taste('Dreimal Linksklick', 'Dreimal X', 'Dreimal [[schlag]]'), kette('LLL'), ['schlag'], { f: 'LLL' }],
    ['Schwere Hiebe', () => taste('Zweimal Rechtsklick', 'Zweimal Y', 'Zweimal [[charge]]'), kette('SS'), ['charge'], { f: 'SS' }],
    ['Mischen', () => 'Zwei leichte, dann ein schwerer. Jede Mischung ist eine eigene Kombo.', kette('LLS'), ['schlag', 'charge'], { f: 'LLS' }],
    ['Laden', () => taste('Rechtsklick halten, bis es blitzt, dann loslassen', 'Y halten, bis es blitzt, dann loslassen', '[[charge]] halten, bis es blitzt, dann loslassen'), () => { if (/C/.test(H.kette) || (H.letzteZeit > 0 && /C/.test(H.letzte))) z.a = 1; return z.a || Math.min(.9, H.lade / .38 * .9); }, ['charge'], { f: 'C' }],
    ['Parade', () => `Blitzt der Gegner golden: ${taste('F', 'LB', '[[schild]]')} kurz antippen, wenn er zuschlägt. Zweimal.`, () => { if (puppe && puppe.z === 'steh') puppe.warte = Math.min(puppe.warte, .5); return (z.p || 0) / 2; }, ['schild'], { greift: true }],
    ['Vollstrecken', () => 'Kniet ein Gegner, geh zu ihm und schlag zu.', () => { if (H.opfer) z.a = 1; if (puppe && !z.a && puppe.z !== 'opfer' && !puppe.tot) { if (puppe.z !== 'gebrochen') { puppe.z = 'gebrochen'; puppe.F.spiel('Crouch_Idle_Loop', { fade: .12 }); } puppe.t = 0; } return z.a || 0; }, ['schlag']],
    ['Ehre', () => `Treffer füllen deine Ehre, den goldenen Kreis. Ist er voll, löst ${taste('Q', 'RB', '[[aurora]]')} dein erstes Special aus.`, () => { if (H.ruhm >= 100) z.voll = 1; if (z.voll && H.ruhm < 100) z.a = 1; else if (!z.a) H.ruhm = Math.max(H.ruhm, 75); return z.a || Math.max(0, (H.ruhm - 75) / 25 * .9); }, ['schlag', 'special1']],
    ['Wut', () => `Jeder Treffer, den du einsteckst, füllt deine Wut, den roten Kreis. Jetzt ist er voll: ${taste('E', 'RT', '[[roar]]')} löst sie aus.`, () => { if (!z.w) { z.w = 1; H.wut = 100; } if (H.move?.special && H.move.tu && H.wut < 100) z.a = 1; return z.a || 0; }, ['special2']],
    ['Skilltree', () => `Du hast einen Lernpunkt. Öffne das Arsenal mit ${taste('T', 'der Ansicht-Taste', '[[pause]]')} und lerne eine Kombo.`, () => { if (H.kann.size > kann0) { gelernt = [...H.kann].at(-1); return 1; } return 0; }, ['pause']],
    ['Deine neue Kombo', () => `${knoten(gelernt)?.name}: Probier sie aus.`, () => kette(knoten(gelernt).f)(), ['schlag', 'charge'], { neu: true }],
  ];
  let LEKTION = ALLE; const DARF = { Ehre: 'ehre', Wut: 'wut' };   // Specials übt nur, wer sie schon hat
  const knoepfe = l => document.querySelectorAll('[data-taste]').forEach(b => b.classList.toggle('zeigt', l.includes(b.dataset.taste)));
  const neuePuppe = () => { const p = platz(); puppe = G.legion(p.x, p.z, { typ: 'normal' }); puppe.hp = puppe.hpMax = 1e6; puppe.warte = 1e9; puppe.lehre = true; };
  function zeige() { const l = LEKTION[nr]; if (l[4]?.neu && !/^[LS]+$/.test(knoten(gelernt)?.f || '')) return weiter(); z = {}; yaw = S.yaw; kann0 = H.kann.size; kopf.textContent = `Training ${nr + 1} von ${LEKTION.length}`; titel.textContent = l[0]; text.innerHTML = symbolText(l[1]()); const f = l[4]?.neu ? knoten(gelernt).f : l[4]?.f; folge.innerHTML = f ? [...f].map(zeichen).join('') : ''; knoepfe(l[3]); E.classList.remove('ok'); balken.style.transform = 'scaleX(0)'; if (nr === LEKTION.length - 2 && H.punkte < 1) H.punkte = 1; if (puppe && !l[4]?.greift) puppe.warte = 1e9; }
  function weiter() { if (++nr >= LEKTION.length) return L.ende(); zeige(); }
  L.ende = () => { if (!L.an) return; L.an = false; document.body.classList.remove('lehrt'); knoepfe([]); const f = fertig; fertig = null; f?.(); };
  E.querySelector('button').onclick = () => L.ende();
  L.parade = () => { z.p = (z.p || 0) + 1; };
  L.start = f => { LEKTION = ALLE.filter(l => !DARF[l[0]] || H.gabe.has(DARF[l[0]])); fertig = f; nr = 0; pause = 0; gelernt = null; L.an = true; document.body.classList.add('lehrt'); neuePuppe(); zeige(); };
  L.update = dt => {
    if (!L.an) return; H.hp = Math.max(H.hp, H.hpMax * .5); if (!puppe || puppe.tot || puppe.weg) neuePuppe();
    if (LEKTION[nr][0] !== 'Vollstrecken') puppe.haltung = 0;   // sonst kniet die Puppe mitten in einer Kombo-Lektion
    if (pause > 0) { if ((pause -= dt) <= 0) weiter(); return; }
    const f = Math.min(1, LEKTION[nr][2](dt) || 0); balken.style.transform = `scaleX(${f})`; if (f >= 1) { pause = 1.1; E.classList.add('ok'); titel.textContent = 'Geschafft'; knoepfe([]); ton('level'); FX.welle(H.pos, 2.6, .5); }
  };
  L.nr = () => nr; L.weiter = weiter; return L;
}

/** Lotse: zeigt im laufenden Spiel genau eine Lektion, und zwar dann, wenn sie gebraucht wird. Das Spiel läuft weiter. Wer sie ausführt, hat sie gelernt */
export function baueLotse({ H, S, G, F, ton, taste, symbolText, zeichen, stoert }) {
  const E = document.createElement('div'); E.className = 'lektion lotse'; E.innerHTML = '<b></b><p></p><div class="kette"></div><div class="fort"><i></i></div>'; document.body.append(E);
  const [titel, text, folge, balken] = ['b', 'p', '.kette', '.fort i'].map(q => E.querySelector(q)), RANG = { markt: 0, marktKampf: 1, eintreiber: 2, bruecke: 3 }, rang = () => RANG[S.phase] ?? 4, nah = (r, f) => G.liste.some(g => !g.tot && !g.weg && (!f || f(g)) && Math.hypot(g.pos.x - H.pos.x, g.pos.z - H.pos.z) < r), ruhig = () => !H.kampf && H.boden && !nah(22), hat = f => H.kette.endsWith(f) || (H.letzteZeit > 0 && H.letzte.endsWith(f));
  let z = {}, l = null, zeit = 0, warte = .8, ok = 0, yaw = 0, phase = ''; const mal = {};
  // [Kennung, Titel, Text, wann, Fortschritt 0 bis 1, Tasten am Handy, Tastenfolge]
  const ALLE = [
    ['laufen', 'Laufen', () => taste('Mit WASD laufen', 'Mit dem linken Stick laufen', 'Links auf dem Bildschirm ziehen'), () => S.phase === 'markt', dt => (z.a = (z.a || 0) + Math.hypot(H.v.x, H.v.z) * dt) / 4, []],
    ['umsehen', 'Umsehen', () => taste('Mit der Maus umsehen', 'Mit dem rechten Stick umsehen', 'Rechts auf dem Bildschirm ziehen'), () => S.phase === 'markt', () => { const d = Math.abs(S.yaw - yaw); yaw = S.yaw; return (z.a = (z.a || 0) + Math.min(.3, d)) / .7; }, []],
    ['vollstrecken', 'Vollstrecken', () => 'Er kniet. Geh hin und schlag zu.', () => nah(12, g => g.z === 'gebrochen'), () => H.opfer ? 1 : 0, ['schlag']],
    ['schlag', 'Zuschlagen', () => taste('Dreimal Linksklick', 'Dreimal X', 'Dreimal [[schlag]]'), () => rang() >= 1 && nah(11), () => hat('LLL') ? 1 : hat('LL') ? .66 : hat('L') ? .33 : 0, ['schlag'], 'LLL'],
    ['schritt', 'Ausweichen', () => taste('Umschalt', 'B', '[[dash]]') + ' antippen, wenn er ausholt', () => rang() >= 1 && nah(7, g => g.z === 'schlag'), () => H.dash > 0 ? 1 : 0, ['dash']],
    ['parade', 'Parade', () => `Goldenes Zeichen: ${taste('F', 'LB', '[[schild]]')} kurz antippen`, () => rang() >= 1 && nah(7, g => g.z === 'schlag' && !g.rot), () => z.p || 0, ['schild']],
    ['schwer', 'Schwerer Hieb', () => `${taste('Rechtsklick', 'Y', '[[charge]]')} bricht seine Haltung schneller`, () => rang() >= 1 && nah(9), () => hat('S') ? 1 : 0, ['charge'], 'S'],
    ['sprung', 'Springen', () => taste('Leertaste', 'A', '[[sprung]]') + ' antippen', () => rang() >= 3 && ruhig(), () => H.boden ? 0 : 1, ['sprung']],
    ['lernpunkt', 'Lernpunkt', () => `Öffne ${taste('mit T', 'mit der Ansicht-Taste', '[[pause]]')} das Arsenal und lerne eine Kombo`, () => rang() >= 3 && ruhig() && H.punkte > 0, () => F.gesehen('kombo') ? 1 : 0, ['pause']],
    ['rolle', 'Rolle', () => `${taste('Umschalt', 'B', '[[dash]]')} doppelt antippen: doppelt so weit`, () => rang() >= (S.runde > 0 ? 0 : 4), () => H.rollt ? 1 : 0, ['dash']],
    ['mischen', 'Mischen', () => 'Leicht, leicht, schwer. Jede Folge ist eine eigene Kombo.', () => rang() >= 4 && nah(9), () => hat('LLS') ? 1 : hat('LL') ? .66 : hat('L') ? .33 : 0, ['schlag', 'charge'], 'LLS'],
    ['fluegel', 'Flügelschild', () => `${taste('F', 'LB', '[[schild]]')} halten: Die Schwingen schließen sich vor dir`, () => rang() >= 4 && nah(16), dt => (z.a = (z.a || 0) + (H.schild > .9 ? dt : 0)) / .5, ['schild']],
    ['laden', 'Laden', () => taste('Rechtsklick halten, bis es blitzt', 'Y halten, bis es blitzt', '[[charge]] halten, bis es blitzt') + ', dann loslassen', () => rang() >= 4 && nah(12), () => hat('C') ? 1 : Math.min(.9, H.lade / .38 * .9), ['charge'], 'C'],
  ];
  const knoepfe = a => document.querySelectorAll('[data-taste]').forEach(b => b.classList.toggle('zeigt', a.includes(b.dataset.taste))), kennt = id => F.gesehen('l-' + id) || (id !== 'rolle' && (S.runde > 0 || F.gesehen('training'))), zu = w => { l = null; ok = 0; warte = w; document.body.classList.remove('lotst'); knoepfe([]); };
  return { get id() { return l?.[0] || null; }, ALLE, parade() { z.p = 1; }, zu,
    update(dt) {
      if (S.phase !== phase) { phase = S.phase; if (l && !ok) zu(.6); warte = Math.min(warte, 1); }   // neuer Abschnitt: die alte Lektion passt nicht mehr
      if (stoert()) { document.body.classList.remove('lotst'); return; }   // immer nur eine Sache im Bild
      if (!l) { if ((warte -= dt) > 0) return; l = ALLE.find(x => !kennt(x[0]) && (mal[x[0]] || 0) < 3 && x[3]()); if (!l) { warte = .15; return; } z = {}; zeit = 0; yaw = S.yaw; titel.textContent = l[1]; text.innerHTML = symbolText(l[2]()); folge.innerHTML = l[6] ? [...l[6]].map(zeichen).join('') : ''; E.classList.remove('ok'); balken.style.transform = 'scaleX(0)'; knoepfe(l[5]); }
      document.body.classList.add('lotst'); if (ok > 0) { if ((ok -= dt) <= 0) zu(H.kampf ? 8 : 1.6); return; }
      const f = Math.min(1, l[4](dt) || 0); balken.style.transform = `scaleX(${f})`; if (f >= 1) { F.merke('l-' + l[0]); ok = .8; E.classList.add('ok'); knoepfe([]); ton('tick'); return; }
      if ((zeit += dt) > 12) { mal[l[0]] = (mal[l[0]] || 0) + 1; zu(7); }   // nicht aufdrängen: später noch einmal, höchstens dreimal
    } };
}
