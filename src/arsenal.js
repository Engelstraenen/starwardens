// Alles, was Solaris lernen, ausrüsten und finden kann. Reine Daten, die Wirkung steckt in held.js, kuenste.js und fernkampf.js.
// Folge: L leicht, S schwer, C geladener Hieb, D aus dem Ausweichen, P nach einer Parade. luft: nur im Sprung.
// seq: mehrere Hiebe hintereinander, "bewegung:schaden" mit Zusätzen  ! wuchtig  ^ hebt an  > Vorstoß  * Bodenriss  ~ nächster Gegner
const T = (id, f, name, preis, text, o) => ({ id, f, name, preis, text, ...(typeof o === 'string' ? { seq: o } : o) });
export const TECHNIK = [
  // von Anfang an
  T('durchstoss', 'LS', 'Durchstoß', 0, 'Gleitet durch den Gegner hindurch', { n: 'durchstoss', s: 46, r: 3.4, w: .8, weit: 7 }),
  T('aufwaerts', 'LLS', 'Aufwärtshieb', 0, 'Wirft Gegner in die Luft', { n: 'aufwaerts', s: 52, r: 3.6, w: 1.3, heb: 10.5 }),
  T('doppel', 'SS', 'Doppelkreisel', 0, 'Zwei schwere Drehungen, trifft ringsum', { n: 'wucht2', s: 76, r: 3.9, w: 3.2 }),
  // Klingenschule
  T('kralle', 'LSL', 'Löwenkralle', 1, 'Zwei schnelle Rückhände', { n: 'rueckhand', s: 26, r: 3.5, w: 1.8, mehr: 2, lang: 1.2 }),
  T('sense', 'SLS', 'Sensenhieb', 1, 'Weiter Bogen gegen Gruppen', { n: 'halbmond', s: 56, r: 5, w: 2.4, lang: 1.15 }),
  T('zwilling', 'SLL', 'Zwillingsklinge', 1, 'Hin und zurück in einem Zug', 'slash1:26 slash2:30'),
  T('fuenf', 'LLLLL', 'Fünfklang', 1, 'Drei Hiebe, der letzte wirft um', { seq: 'slash1:20 rueckhand:22 schraube:48!>', ende: true }),
  T('erdspalter', 'LLLS', 'Erdspalter', 1, 'Bodenschlag, reißt alle ringsum um', { n: 'ueberkopf', s: 84, r: 5.6, w: 3.2, schwer: true, spalt: true, ende: true }),
  T('himmel', 'LLSL', 'Himmelsschnitt', 1, 'Solaris steigt mit dem Gegner auf', { n: 'aufwaerts', s: 78, r: 4.4, w: 3.2, heb: 11.5, mit: true }),
  T('kreuz', 'LSS', 'Kreuzhieb', 2, 'Zwei gekreuzte Schnitte', 'kreuz1:34 kreuz2:44!'),
  T('rad', 'SSL', 'Stahlwirbel', 2, 'Drei Drehungen, trifft ringsum', { n: 'wirbel', s: 24, r: 4.2, w: 3.2, mehr: 3, lang: 1.7 }),
  T('brecher', 'SSSS', 'Panzerbrecher', 2, 'Himmelsfall, der Haltung und Rüstung bricht', { n: 'wucht4', s: 185, r: 5.6, w: 3.2, schwer: true, bruch: 95, panzer: 2.4, ende: true }),
  T('mond', 'LLSS', 'Doppelmond', 2, 'Zwei Halbmonde, breit und tief', 'halbmond:34 halbmond2:46'),
  T('rudel', 'LSLL', 'Rudelschlag', 2, 'Springt zu drei Gegnern', 'durchstoss:26>~ rueckhand:26>~ slash1:32>~'),
  T('berg', 'SLLS', 'Bergsturz', 2, 'Anheben, dann in den Boden', 'aufwaerts:30^ fallbeil:62!'),
  T('gegenlauf', 'LSSL', 'Gegenlauf', 2, 'Drehung gegen die eigene Bewegung', 'rueckhand:24 wirbel:30 slash2:34'),
  T('sturm', 'LSLS', 'Löwensturm', 2, 'Drei Durchstöße hintereinander', { n: 'durchstoss', s: 34, r: 4, w: 1.4, weit: 9, mehr: 3, lang: 1.5 }),
  // Meisterklingen
  T('tanz', 'SSLL', 'Klingentanz', 3, 'Fünf fließende Hiebe', 'slash1:20 rueckhand:20 wirbel:26 slash2:26 schraube:42>'),
  T('tor', 'SSLS', 'Torbrecher', 3, 'Knaufstoß, dann Stich durch die Platte', { seq: 'knauf:28 durchstoss:70!>', bruch: 55, panzer: 2 }),
  T('dreifach', 'LSSS', 'Dreifachspalter', 3, 'Drei Überkopfhiebe', { seq: 'slash3:34 fallbeil:38 ueberkopf:60!*', ende: true }),
  T('hammer', 'SLSS', 'Schmiedehammer', 3, 'Knauf, Knauf, Klinge', { seq: 'knauf:26 knauf:30 fallbeil:64!', bruch: 50 }),
  T('lauf', 'LLLLS', 'Sturmlauf', 3, 'Rennt durch die ganze Gruppe', { seq: 'durchstoss:34>~ durchstoss:34>~ durchstoss:38>~ ueberkopf:74!*~', ende: true }),
  T('eidbruch', 'SLSL', 'Eidbruch', 3, 'Irians letzter Schlag, vier Treffer', { n: 'wirbel', s: 44, r: 4.8, w: 3.2, mehr: 4, lang: 1.9, panzer: 1.6, ende: true }),
  T('faecher', 'LLSSL', 'Klingenfächer', 4, 'Sechs Schnitte vor dem Gegner', 'kreuz1:34 kreuz2:34 slash1:36 slash2:36 halbmond:44 schraube:86!>'),
  T('sonne', 'SLLSL', 'Sonnenlauf', 4, 'Hoch, runter, ringsum', { seq: 'aufwaerts:50^ halbmond:54 wirbel:58 ueberkopf:110!*', ende: true }),
  T('koenig', 'LSLLS', 'Königsfolge', 4, 'Die längste Folge der alten Wache', { seq: 'durchstoss:28> kreuz1:26 kreuz2:28 wirbel:32 fallbeil:120!', panzer: 1.8, ende: true }),
  // aus dem Ausweichen
  T('schatten', 'DL', 'Schattenschnitt', 1, 'Hieb direkt aus dem Ausweichen', { n: 'rueckhand', s: 58, r: 3.4, w: 1.4, weit: 6 }),
  T('nachsetzen', 'DLL', 'Nachsetzen', 1, 'Der zweite Hieb folgt im Lauf', 'slash1:36> slash2:46>'),
  T('sprung', 'DS', 'Löwensprung', 2, 'Sprunghieb aus dem Ausweichen', { n: 'ueberkopf', s: 86, r: 4.4, w: 3.2, weit: 8, schwer: true }),
  T('fallwind', 'DLS', 'Fallwind', 2, 'Reißt den Gegner von den Füßen', 'halbmond2:44 aufwaerts:62^'),
  T('klauensprung', 'DSL', 'Klauensprung', 2, 'Setzt über den Gegner hinweg', 'schraube:36> rueckhand:36'),
  T('lawine', 'DSS', 'Lawine', 3, 'Zwei Sprunghiebe mit Bodenriss', { seq: 'ueberkopf:44!> fallbeil:70!*', ende: true }),
  // nach der Parade
  T('rache', 'PS', 'Racheschnitt', 2, 'Schwerer Hieb nach der Parade', { n: 'fallbeil', s: 96, r: 3.8, w: 1.3, schwer: true, bruch: 70 }),
  T('antwort', 'PLL', 'Doppelte Antwort', 2, 'Zweiter Konter gegen den Nächsten', 'konter:52>~'),
  T('urteil', 'PLS', 'Urteil der Wache', 3, 'Konter, Anheben, Niederschlag', { seq: 'aufwaerts:40^ fallbeil:80!*', ende: true }),
  // nach dem Ladehieb
  T('nachbeben', 'CL', 'Nachbeben', 2, 'Der Boden reißt ein zweites Mal', { seq: 'wirbel:40 ueberkopf:72!*' }),
  T('loewenurteil', 'CS', 'Löwenurteil', 3, 'Drei Wuchthiebe nach dem Laden', { seq: 'slash3:40! fallbeil:52! ueberkopf:80!*', ende: true }),
  // in der Luft
  T('luftwirbel', 'LLL', 'Luftwirbel', 1, 'Hält Gegner in der Luft', { luft: true, n: 'wirbel', s: 38, r: 3.6, w: 3.2, mehr: 2, lang: 1 }),
  T('fallbeil', 'LS', 'Fallbeil', 2, 'Nagelt den Gegner an den Boden', { luft: true, sturz: 1.5 }),
  T('meteor', 'LLS', 'Meteorhieb', 3, 'Sturz mit großer Druckwelle', { luft: true, sturz: 2.3 }),
];
const K = (id, name, kurz, preis, text, pause) => ({ id, name, kurz, preis, text, pause });
export const KUNST = [
  K('klingensturm', 'Klingensturm', 'Sturm', 0, 'Sechs Hiebe in einer Sekunde', 9),
  K('loewenhatz', 'Löwenhatz', 'Hatz', 2, 'Springt nacheinander zu fünf Gegnern', 13),
  K('federfaecher', 'Federfächer', 'Fächer', 2, 'Neun Stahlfedern nach vorn', 10),
  K('knaufstoss', 'Knaufstoß', 'Knauf', 2, 'Bricht die Haltung sofort', 14),
  K('erdriss', 'Erdriss', 'Riss', 2, 'Spalte im Boden, 16 Meter weit', 11),
  K('mahlstrom', 'Mahlstrom', 'Strom', 3, 'Zieht Gegner an und dreht durch', 15),
  K('himmelssturz', 'Himmelssturz', 'Sturz', 3, 'Sprung auf das Ziel, wo es auch steht', 13),
  K('stahlregen', 'Stahlregen', 'Regen', 3, 'Federn fallen auf jeden Gegner', 18),
  K('eisenhaut', 'Eisenhaut', 'Eisen', 3, 'Sechs Sekunden kein Taumeln, halber Schaden', 20),
  K('spiegelklinge', 'Spiegelklinge', 'Spiegel', 3, 'Vier Sekunden pariert Solaris von selbst', 20),
  K('zeitbruch', 'Ruhepuls', 'Puls', 4, 'Alles ringsum wird für Sekunden langsam', 24),
  K('irianszorn', 'Irians Zorn', 'Zorn', 4, 'Acht Sekunden 40 Prozent mehr Schaden', 26),
];
const P = (id, name, preis, text) => ({ id, name, preis, text, passiv: true });
export const PASSIV = [
  P('ruhigehand', 'Ruhige Hand', 1, 'Das Zeitfenster für Paraden ist deutlich länger'),
  P('federleicht', 'Federleicht', 1, 'Ausweichen ohne Pause'),
  P('jaeger', 'Jägerblick', 2, '50 Prozent mehr Schaden in den Rücken und in der Luft'),
  P('eisern', 'Eiserner Druck', 2, 'Haltung bricht um 40 Prozent schneller'),
  P('sammler', 'Sammler', 2, 'Treffer füllen die Munition doppelt'),
  P('nachhall', 'Nachhall', 2, 'Jeder fünfte Treffer löst eine Druckwelle aus'),
  P('splitter', 'Splitterflug', 3, 'Schwere Treffer schleudern Splitter auf den Nächsten'),
  P('rausch', 'Im Fluss', 3, 'Je länger die Serie, desto mehr Schaden'),
  P('trotz', 'Trotz', 3, 'Unter einem Drittel Leben: 60 Prozent mehr Schaden'),
  P('halt', 'Letzter Halt', 4, 'Überlebt einmal je Minute einen tödlichen Treffer'),
];
export const ALLE = [...KUNST, ...PASSIV];
// Fernkampfwaffen: gefunden, nicht gekauft. kosten = Munition je Schuss (100 = voll), takt = Sekunden zwischen Schüssen
export const WAFFEN = [
  { id: 'nieten', name: 'Nietenwerfer', kurz: 'Nieten', text: 'Schnellfeuer aus der Werft', kosten: 4, takt: .13, auto: true, s: 13, v: 46, streu: .025, leicht: true, bruch: 4, z: -31, dx: 5 },
  { id: 'klingen', name: 'Wurfklingen', kurz: 'Klingen', text: 'Fünf Klingen im Fächer', kosten: 15, takt: .5, zahl: 5, faecher: .42, s: 24, v: 34, bruch: 10, z: -68, dx: -8 },
  { id: 'harpune', name: 'Fangharpune', kurz: 'Harpune', text: 'Zieht den Gegner heran', kosten: 18, takt: .8, s: 36, v: 52, zieh: 15, bruch: 26, z: -99, dx: 5 },
  { id: 'schrot', name: 'Staubbüchse', kurz: 'Büchse', text: 'Kurze Reichweite, wirft um', kosten: 20, takt: .75, zahl: 9, faecher: .5, s: 15, v: 40, weite: 9, stoss: 9, bruch: 9, z: -171, dx: -5 },
  { id: 'ladung', name: 'Minenladung', kurz: 'Ladung', text: 'Fliegt im Bogen und sprengt', kosten: 30, takt: .9, s: 95, v: 17, bogen: true, spreng: 5.2, bruch: 45, z: -198, dx: 9 },
  { id: 'rad', name: 'Sägerad', kurz: 'Rad', text: 'Kommt zurück und trifft doppelt', kosten: 22, takt: .9, s: 30, v: 26, rueck: true, bruch: 14, z: -243, dx: -6 },
  { id: 'speer', name: 'Schienenspeer', kurz: 'Speer', text: 'Durchschlägt alles, stark gegen Panzer', kosten: 40, takt: 1.2, s: 150, v: 95, durch: true, panzer: 2.6, bruch: 60, z: -268, dx: 4 },
  { id: 'schwarm', name: 'Federschwarm', kurz: 'Schwarm', text: 'Acht Federn suchen ihr Ziel', kosten: 36, takt: 1, zahl: 8, faecher: 1.5, s: 26, v: 20, sucht: true, bruch: 9, z: null },
];
