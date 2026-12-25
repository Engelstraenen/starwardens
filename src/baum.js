// Skilltree der Kombos: vier Zweige aus leichten und schweren Hieben, ein Zweig für Laden und Superschläge
import { KNOTEN, LINIEN, knoten } from './kombo.js';
let linie = 'LL', wahl = 'aufwaerts';
export const waehle = l => { linie = l; wahl = null; };
export function maleBaum(E, { H, zeichen, ton, neu }) {
  const el = (t, k, h) => { const e = document.createElement(t); if (k) e.className = k; if (h != null) e.innerHTML = h; return e; }, L = KNOTEN.filter(k => k.linie === linie), hat = k => H.kann.has(k.id) || (k.linie !== 'C' && k.f.length < 3);
  const geht = k => H.lernbar(k.id); if (!L.some(k => k.id === wahl)) wahl = (L.find(k => !hat(k) && geht(k)) || L.find(k => !hat(k)) || L[0]).id;
  const kopf = el('div', 'linien'); for (const [l, name] of LINIEN) { const alle = KNOTEN.filter(k => k.linie === l), b = el('button', '', `<span class="kette">${[...l].map(zeichen).join('')}</span>${name}<small>${alle.filter(hat).length}/${alle.length}</small>`); b.setAttribute('aria-pressed', l === linie); b.onclick = () => { linie = l; wahl = null; neu(); }; kopf.append(b); }
  const X = k => k.x * 100 + 24, Y = k => (k.y + .5) * 100, feld = el('div', 'feld'), pfad = L.filter(k => k.eltern && L.some(e => e.id === k.eltern)).map(k => { const e = knoten(k.eltern), a = X(e), b = X(k), m = (a + b) / 2; return `<path class="${hat(k) ? 'hat' : geht(k) ? 'geht' : ''}" d="${a === b ? `M${a} ${Y(e)}V${Y(k)}` : `M${a} ${Y(e)}C${m} ${Y(e)} ${m} ${Y(k)} ${b} ${Y(k)}`}"/>`; }).join('');
  feld.innerHTML = `<svg viewBox="0 0 400 800" preserveAspectRatio="none" aria-hidden="true">${pfad}</svg>`;
  for (const k of L) { const b = el('button', `knoten ${hat(k) ? 'hat' : geht(k) ? 'geht' : 'dicht'}${k.ende || k.id[0] === 'X' ? ' finale' : ''}${k.id === wahl ? ' wahl' : ''}`, `<span>${zeichen(k.linie === 'C' ? (k.id[0] === 'X' ? k.f[0] : 'C') : k.f.at(-1))}</span><em>${k.name}</em>`); b.style.left = X(k) / 4 + '%'; b.style.top = Y(k) / 8 + '%'; b.setAttribute('aria-label', `${k.name}, ${hat(k) ? 'gelernt' : geht(k) ? 'lernbar' : 'gesperrt'}`); b.onclick = () => { wahl = k.id; ton('tick'); neu(); }; feld.append(b); }
  const k = knoten(wahl), d = el('div', 'detail'), v = k.eltern && knoten(k.eltern), fehlt = hat(k) ? '' : v && !hat(v) ? `Zuerst: ${v.name}` : H.stufe < k.stufe ? `Ab Stufe ${k.stufe}` : H.punkte < k.preis ? `Dir ${k.preis - H.punkte === 1 ? 'fehlt ein Lernpunkt' : `fehlen ${k.preis - H.punkte} Lernpunkte`}` : '';
  d.append(el('div', 'kette', [...k.f].map(zeichen).join('')), el('h3', '', k.name), el('p', '', k.text + '.')); if (fehlt) d.append(el('p', 'fehlt', fehlt));
  if (hat(k)) d.append(el('em', '', 'Gelernt')); else { const b = el('button', 'lernen', `Lernen (${k.preis})`); b.disabled = !!fehlt; b.onclick = () => { if (H.lerne(k.id)) { ton('level'); neu(); E.querySelector('.knoten.wahl')?.classList.add('frisch'); } }; d.append(b); }
  const huelle = el('div', 'gitter'); huelle.append(feld, d); E.replaceChildren(kopf, huelle);
}
