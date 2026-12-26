// Das Kombogeflecht: jede Mischung aus leichten (L) und schweren (S) Hieben ist eine eigene Folge mit eigenem Finale.
// Jeder Hieb weiß, auf welcher Seite die Klinge liegt (r rechts, l links, o Luft). So passt immer der nächste Schwung an den vorigen.
import { TECHNIK } from './arsenal.js';
const B = (k, von, nach, s, r, w, o) => ({ k, von, nach, s, r, w, ...o });
export const HIEB = {
  hieb1: B('L', 'r', 'l', 24, 3.1, 1.2), hieb2: B('L', 'l', 'r', 27, 3.2, 1.2), hieb3: B('L', 'r', 'r', 34, 3.5, 1.9), hieb4: B('L', 'ro', 'l', 40, 3.6, 2),
  muehle: B('L', 'rl', 'r', 40, 3.3, 1.3), stiche: B('L', 'r', 'l', 46, 3.7, .9), ferse: B('L', 'rlo', 'r', 38, 3.2, 1.7, { stoss: 4.5, bruch: 24 }), rueckwirbel: B('L', 'l', 'r', 34, 3.5, 1.9),
  wucht1: B('S', 'r', 'l', 54, 3.5, 1.2), wucht2: B('S', 'rl', 'l', 76, 3.9, 3.2), wucht3: B('S', 'l', 'o', 62, 3.7, 1.4, { heb: 9 }), kehr: B('S', 'l', 'r', 58, 3.8, 1.9),
  sense: B('S', 'r', 'l', 62, 4.1, 3.2, { heb: 5 }), axt: B('S', 'lo', 'l', 78, 4, 2.2, { bruch: 40 }), ramme: B('S', 'l', 'r', 64, 3.6, 1.3, { bruch: 48, weit: 6 }),
  // Finale
  hieb5: B('F', '', '', 66, 3.9, 3.2), wucht4: B('F', '', '', 150, 5.2, 3.2, { bruch: 60 }), kreuzstern: B('F', '', '', 104, 4.2, 1.3, { bruch: 45, weit: 6, wort: 'stern' }), orkan: B('F', '', '', 128, 4.7, 3.2, { bruch: 45, wort: 'orkan' }),
  stille: B('F', '', '', 132, 4.4, 1.7, { bruch: 60, weit: 9, wort: 'schnitt' }), doppelsalto: B('F', '', '', 138, 4.8, 3.2, { bruch: 55, weit: 6, wort: 'salto' }), mondfall: B('F', '', '', 150, 5.2, 3.2, { bruch: 65, heb: 9.5, wort: 'sturz' }),
};
const FEST = { LS: 'stich', LLS: 'wucht3', SS: 'wucht2' }, ENDE = { L: ['hieb5', 'kreuzstern', 'orkan', 'mondfall'], S: ['', 'mondfall', 'doppelsalto', 'stille', 'wucht4'] };
const ART = { LL: 'Roter', LS: 'Stiller', SL: 'Eiserner', SS: 'Schwerer' }, KERN = { LL: 'Löwen', LS: 'Klingen', SL: 'Stahl', SS: 'Donner' }, merk = {};
/** Welcher Hieb kommt an dieser Stelle? folge: nur L und S, 1 bis 5 lang */
export function kombo(folge) {
  if (merk[folge]) return merk[folge]; const n = folge.length, k = folge[n - 1], mach = (c, o) => merk[folge] = { n: c, ...HIEB[c], ...o };
  if (folge === 'SSSS') return mach('wucht4', { ende: true, name: 'Himmelsfall' });
  if (n === 5) { const s = [...folge].filter(x => x === 'S').length, c = ENDE[k][s]; return mach(c, { ende: true, name: s ? `${ART[folge.slice(0, 2)]} ${KERN[folge.slice(2, 4)]}${HIEB[c].wort || 'schlag'}` : 'Löwensalto' }); }
  if (/^L+$/.test(folge)) return mach('hieb' + n); if (/^S+$/.test(folge)) return mach('wucht' + n);
  const weg = []; for (let i = 1; i < n; i++) weg.push(kombo(folge.slice(0, i)).n); if (FEST[folge]) return mach(FEST[folge], FEST[folge] === 'stich' ? { k: 'S', nach: 'l', s: 46, r: 3.4, w: .8, weit: 7 } : null);
  const seite = merk[folge.slice(0, -1)].nach, passt = Object.keys(HIEB).filter(x => HIEB[x].k === k && HIEB[x].von.includes(seite)), frisch = passt.filter(x => !weg.includes(x)), wahl = frisch.length ? frisch : passt;
  return mach(wahl[(parseInt([...folge].map(x => +(x === 'S')).join(''), 2) + n) % wahl.length]);
}
/** Alle vollständigen Kombos für die Liste im Arsenal */
export const ALLE = (() => { const a = []; const geh = f => { if (f && kombo(f).ende) { a.push([f, kombo(f).name]); return; } geh(f + 'L'); geh(f + 'S'); }; geh(''); return a; })();
/** Superschlag: geladener Hieb am Ende einer Kombo ab zwei Schlägen. [Name, Hiebe hintereinander] je Ladestufe und letzter Taste */
export const SUPER = [null,
  { L: ['Superschlag Kreuzstern', 'kreuzstern:120'], S: ['Superschlag Stiller Schnitt', 'stille:140'] },
  { L: ['Superschlag Klingenorkan', 'orkan:120 lade2:140!^'], S: ['Superschlag Doppelsalto', 'ramme:70 doppelsalto:190!'] },
  { L: ['Superschlag Sternenorkan', 'orkan:130 lade3:330!*'], S: ['Superschlag Mondfall', 'mondfall:170^ lade3:310!*'] }];
/** Energie je Superschlag, nach Ladestufe */
export const SUPERPREIS = [0, 20, 30, 40];

// ---------- Skilltree: jede Folge ab drei Hieben und jeder Superschlag wird mit Lernpunkten freigeschaltet ----------
const EIGEN = { LLL: 'Dreierschlag', SSS: 'Eisenfolge', LLLL: 'Vierklang', SLLL: 'Klingenregen', SSSL: 'Löwenpranke' };
const WIRKT = { hieb5: 'Überschlag mit Wucht nach vorn', wucht4: 'Sprung und Einschlag, reißt alle ringsum um', kreuzstern: 'Zwei gekreuzte Schnitte, dann ein Stoß durch die Mitte', orkan: 'Vier Umdrehungen, trifft ringsum', stille: 'Ein Atemzug Ruhe, dann ein Schnitt mitten hindurch', doppelsalto: 'Zwei Überschläge, beide treffen', mondfall: 'Reißt den Gegner hoch und fällt mit der Klinge auf ihn' };
export const LINIEN = [['LL', 'Sturm'], ['LS', 'Finte'], ['SL', 'Eisen'], ['SS', 'Donner'], ['C', 'Superschläge']];
/** x Spalte 0 bis 3, y Zeile 0 bis 7 */
export const KNOTEN = (() => {
  const a = [], bau = (f, vor, y0, y1) => {
    const t = TECHNIK.find(t => !t.luft && t.f === f), K = kombo(f), n = f.length, id = n < 3 ? f : t?.id || f, frei = n < 3 || f === 'LLL' || f === 'LLS', schwer = [...f].filter(x => x === 'S').length;
    a.push({ id, f, linie: f.slice(0, 2), x: n - 2, y: (y0 + y1) / 2 - .5, eltern: vor, frei, name: t?.name || (n < 3 ? { LL: 'Doppelhieb', SL: 'Wendehieb' }[f] : K.ende ? K.name : EIGEN[f]) || f, text: t?.text || (K.ende ? WIRKT[K.n] : `Öffnet zwei neue ${n === 4 ? 'Finale' : 'Folgen'}`), ende: !!K.ende, preis: frei ? 0 : K.ende ? 2 : 1, stufe: frei ? 1 : n === 3 ? 1 : n === 4 && f !== 'SSSS' ? 2 : schwer > 2 ? 4 : 3 });
    if (!K.ende) { const m = (y0 + y1) / 2; bau(f + 'L', id, y0, m); bau(f + 'S', id, m, y1); }
  };
  for (const [l] of LINIEN) if (l !== 'C') bau(l, null, 0, 8);
  const c = (id, f, x, y, eltern, name, text, preis, stufe) => a.push({ id, f, linie: 'C', x, y, eltern, frei: !preis, name, text, preis, stufe });
  c('lade1', 'C', 0, 3.5, null, 'Laden, Stufe I', 'Schwere Taste halten und loslassen', 0, 1); c('lade2', 'C', 1, 3.5, 'lade1', 'Laden, Stufe II', 'Länger halten für den doppelten Schaden', 1, 2); c('lade3', 'C', 2, 3.5, 'lade2', 'Laden, Stufe III', 'Volle Ladung: Solaris springt und spaltet den Boden', 2, 4);
  SUPER.forEach((x, i) => { if (x) for (const k of ['L', 'S']) c('X' + i + k, k + 'C', i, k === 'L' ? i - .5 : 7.5 - i, 'lade' + i, x[k][0], `Zwei Hiebe oder mehr, der letzte ${k === 'L' ? 'leicht' : 'schwer'}, dann laden bis Stufe ${'I'.repeat(i)}. Kostet ${SUPERPREIS[i]} Energie`, i, [0, 2, 3, 5][i]); });
  return a;
})();
const NACH_F = Object.fromEntries(KNOTEN.filter(k => k.linie !== 'C').map(k => [k.f, k.id]));
export const knoten = id => KNOTEN.find(k => k.id === id);
export const FREI = KNOTEN.filter(k => k.frei).map(k => k.id);
export const offen = (kann, f) => f.length < 3 || kann.has(NACH_F[f]);
/** Fehlende Vorstufen ergänzen, für Spielstände aus der Zeit vor dem Skilltree */
export function ergaenze(kann) { for (const id of [...kann]) for (let k = knoten(id); k?.eltern; k = knoten(k.eltern)) kann.add(k.eltern); return kann; }
