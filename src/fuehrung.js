// Einführungen: Beim ersten Öffnen erklärt sich jeder Bereich selbst. Ein Lichtrahmen zeigt auf die Stelle, eine Karte sagt, was sie tut.
const MERK = 'starwardens-gesehen', $ = q => document.querySelector(q);
const lies = () => { try { return new Set(JSON.parse(localStorage.getItem(MERK) || '[]')); } catch { return new Set(); } };
export function baueFuehrung({ an, ton, symbolText }) {
  const gesehen = lies(), E = document.createElement('div'); E.className = 'fuehrung'; E.hidden = true;
  E.innerHTML = '<i class="licht"></i><div class="karte" role="dialog" aria-live="polite"><b></b><p></p><footer><span></span><button class="aus">Überspringen</button><button class="vor">Weiter</button></footer></div>'; document.body.append(E);
  const licht = E.querySelector('.licht'), karte = E.querySelector('.karte'), F = { offen: false, gesehen: id => gesehen.has(id), merke: id => { gesehen.add(id); try { localStorage.setItem(MERK, JSON.stringify([...gesehen])); } catch { /* ohne Speicher */ } }, vergiss: () => { gesehen.clear(); try { localStorage.removeItem(MERK); } catch { /* ohne Speicher */ } } };
  let L = [], i = 0, danach = null, uhr = 0;
  const sichtbar = e => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const lege = () => {
    if (!F.offen) return; const e = L[i][0] && $(L[i][0]), b = innerWidth, h = innerHeight, k = karte.getBoundingClientRect(), w = karte.offsetWidth, m = karte.offsetHeight;
    if (!sichtbar(e)) { licht.style.cssText = `left:${b / 2}px;top:${h / 2}px;width:0;height:0;border-color:transparent`; karte.style.left = (b - w) / 2 + 'px'; karte.style.top = (h - m) / 2 + 'px'; return; }
    const r = e.getBoundingClientRect(), x0 = Math.max(6, r.left - 8), y0 = Math.max(6, r.top - 8), x1 = Math.min(b - 6, r.right + 8), y1 = Math.min(h - 6, r.bottom + 8); licht.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
    let x = Math.min(b - w - 12, Math.max(12, (x0 + x1 - w) / 2)), y = y1 + 12; if (y + m > h - 8) y = y0 - m - 12;
    if (y < 8) { y = Math.min(h - m - 10, Math.max(10, (y0 + y1 - m) / 2)); x = x0 - w - 12 > 8 ? x0 - w - 12 : x1 + w + 12 < b - 8 ? x1 + 12 : (b - w) / 2; if (x === (b - w) / 2) y = h - m - 10; }
    karte.style.left = x + 'px'; karte.style.top = y + 'px';
  };
  const male = () => { const [q, t, x] = L[i]; E.querySelector('b').textContent = t; E.querySelector('p').innerHTML = symbolText(x); E.querySelector('span').textContent = `${i + 1} von ${L.length}`; E.querySelector('.vor').textContent = i === L.length - 1 ? 'Alles klar' : 'Weiter'; E.querySelector('.aus').hidden = i === L.length - 1; if (q) $(q)?.scrollIntoView({ block: 'nearest' }); karte.classList.remove('neu'); void karte.offsetWidth; karte.classList.add('neu'); lege(); E.querySelector('.vor').focus({ preventScroll: true }); };
  const zu = () => { if (!F.offen) return; F.offen = false; E.hidden = true; clearInterval(uhr); an(false); const d = danach; danach = null; d?.(); };
  F.weiter = () => { ton('tick'); if (++i >= L.length) zu(); else male(); }; F.zu = zu;
  E.querySelector('.vor').onclick = F.weiter; E.querySelector('.aus').onclick = zu;
  addEventListener('keydown', e => { if (!F.offen) return; if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); zu(); } }, true);
  /** Zeigt eine Einführung. Ohne nochmal nur beim ersten Mal. true, wenn sie aufgeht */
  F.zeige = (id, schritte, { nochmal = false, ende = null } = {}) => { if (F.offen || (!nochmal && gesehen.has(id))) return false; L = schritte.filter(s => !s[0] || sichtbar($(s[0]))); if (!L.length) return false; F.merke(id); i = 0; danach = ende; F.offen = true; E.hidden = false; an(true); male(); clearInterval(uhr); uhr = setInterval(lege, 250); return true; };
  return F;
}
/** Texte je Bereich. t(Tastatur, Controller, Touch) */
/** Beim ersten Öffnen reicht eine einzige Karte. Alles Weitere steht hinter dem Fragezeichen */
export const KURZ = { kombo: 3, technik: 1, kunst: 1, special: 0, haken: 1, stern: 1, waffe: 1, item: 1, schmiede: 0 };
export const TOUREN = {
  kampf: t => [['.held', 'Leben und Energie', 'Oben dein Leben, darunter die Energie für Superschläge und Ahnenkraft. Treffer füllen sie auf.'], ['.held .stufe', 'Stufe und Erfahrung', 'Jeder Sieg bringt Erfahrung. Ist die Leiste voll, steigst du auf und bekommst einen Lernpunkt.'], ['.auftrag', 'Dein Auftrag', 'Hier steht, was als Nächstes zu tun ist. Das Zeichen im Bild zeigt den Weg.'], ['.slots', 'Kampfkünste und Specials', 'Was hell leuchtet, ist bereit.'], ['[data-taste=schlag]', 'Leicht und schwer', 'Beide Tasten mischen: Jede Folge ist eine eigene Kombo.'], ['[data-taste=special1]', 'Specials', 'Austeilen füllt den goldenen Kreis, Einstecken den roten. Voll heißt bereit.'], ['[data-taste=pause]', 'Pause und Arsenal', 'Hier lernst du neue Kombos, speicherst und liest deine Ziele.']],
  kombo: () => [['.punkte', 'Lernpunkte', 'Einer je Stufe, dazu welche für Ziele, Bosse und Verstecke. Such dir einen Zweig aus und bau ihn aus.'], ['.linien', 'Fünf Zweige', 'Vier beginnen mit einer anderen Mischung aus zwei Hieben. Der fünfte gehört den Superschlägen.'], ['.feld', 'Der Skilltree', 'Von links nach rechts wird die Kombo länger. Ganz rechts wartet das Finale. Helle Zeichen kannst du sofort lernen.'], ['.detail', 'Lernen', 'Tippe ein Zeichen an: Hier siehst du die Tastenfolge, die Wirkung und den Preis.']],
  technik: () => [['.legende', 'Was die Zeichen heißen', 'Diese Techniken starten aus dem Ausweichen, nach einer Parade, nach dem Laden oder in der Luft.'], ['.techniken li', 'Lernen und einsetzen', 'Einmal gelernt, löst die Tastenfolge die Technik im Kampf von selbst aus.']],
  kunst: () => [['.legende', 'Zwei Plätze', 'Hier steht, welche Kampfkunst auf welcher Taste liegt.'], ['.techniken li', 'Aktiv und passiv', 'Aktive Künste laden nach ein paar Sekunden neu. Passive wirken immer. Mit 1 und 2 legst du sie auf eine Taste.']],
  special: () => [['.legende', 'Deine Specials', 'Platz Ehre lädt sich, wenn du triffst. Platz Wut lädt sich, wenn du getroffen wirst. Direkt nach drei Kombohieben trifft es 40 Prozent härter.'], ['.techniken li', 'Freischalten', 'Einige lernst du mit Punkten, andere musst du in Khepri finden.']],
  haken: t => [['.legende', 'Dein Kettenhaken', `${t('Taste H', 'Steuerkreuz unten', 'Der Haken-Knopf')}: Er schlägt schon jetzt zu, auch mitten in einer Kombo.`], ['.techniken li', 'Ausbauen', 'Mit Lernpunkten und Schrott wird er stärker: Gegner heranziehen, dich zu den schweren hinziehen.']],
  stern: () => [['.legende', 'Sternstahl', 'Neu in New Game Plus. Er liegt auf der oberen Ebene jedes Abschnitts, auch Bosse und Unikate lassen ihn fallen.'], ['.techniken li', 'Meisterungen', 'Klinge, Schwingen, Schild, Haken und jede Schusswaffe bekommen damit eine neue Fähigkeit. Sie wirkt sofort und dauerhaft.']],
  waffe: () => [['.legende', 'Schusswaffen', 'Sie liegen in Khepri auf Kisten. Munition kommt durch Nahkampftreffer zurück.'], ['.techniken li', 'Wechseln', 'Gefundene Waffen nimmst du hier in die Hand.']],
  item: () => [['.legende', 'Ausrüstung', 'Je ein Stück für Klinge, Rüstung und Amulett. Bosse und Verstecke geben die besten.'], ['.techniken li', 'Anlegen', 'Unter dem Namen steht, was das Stück bringt.']],
  pause: () => [['.wahl', 'Pause', 'Arsenal, Schnellspeichern und der Weg zurück zum letzten Leuchtfeuer.'], ['.ziele', 'Ziele', 'Haupt- und Nebenziele. Jedes Nebenziel bringt einen Lernpunkt.']],
  schmiede: () => [['.wahl', 'Feldschmiede', 'Schrott aus besiegten Automaten schärft deine Klinge. Jede Schärfung bringt 14 Prozent Schaden.']],
  boss: () => [['.boss .ruest', 'Haltung', 'Schwere Hiebe und Paraden füllen sie. Ist sie voll, kniet der Gegner und du kannst vollstrecken.'], ['.boss .leben', 'Leben', 'Bei der Hälfte wird er wütend und greift schneller an.']],
  mech: () => [['.boss .ruest', 'Panzer', 'Zuerst muss der Panzer brechen. Schwere und geladene Hiebe helfen am meisten.'], ['.boss .leben', 'Struktur', 'Danach trifft jeder Hieb die Struktur. Taumelt der Mech, geh nah heran und schlag zu.']],
  gewehr: t => [['.slots .waffe', 'Deine erste Schusswaffe', 'Der Balken zeigt die Munition. Nahkampftreffer füllen ihn.'], ['[data-taste=feuer]', 'Schießen', 'Halten für Dauerfeuer.'], ['[data-taste=wechsel]', 'Waffe wechseln', 'Hast du mehrere, wechselst du hier.']],
};
