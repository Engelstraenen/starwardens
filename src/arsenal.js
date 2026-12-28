// Alles, was Solaris lernen, ausrüsten und finden kann. Reine Daten, die Wirkung steckt in held.js, kuenste.js und fernkampf.js.
// Die Mischungen aus L und S stehen in kombo.js; eine gelernte Technik ersetzt dort genau ihre Folge.
// Folge: L leicht, S schwer, C geladener Hieb, D aus dem Ausweichen, P nach einer Parade. luft: nur im Sprung.
// seq: mehrere Hiebe hintereinander, "bewegung:schaden" mit Zusätzen  ! wuchtig  ^ hebt an  > Vorstoß  * Bodenriss  ~ nächster Gegner
const T = (id, f, name, preis, text, o) => ({ id, f, name, preis, text, ...(typeof o === 'string' ? { seq: o } : o) });
export const TECHNIK = [
  // von Anfang an
  T('durchstoss', 'LS', 'Durchstoß', 0, 'Gleitet durch den Gegner hindurch', { n: 'durchstoss', s: 46, r: 3.4, w: .8, weit: 7 }),
  T('aufwaerts', 'LLS', 'Aufwärtshieb', 0, 'Wirft Gegner in die Luft', { n: 'aufwaerts', s: 52, r: 3.6, w: 1.3, heb: 10.5 }),
  T('doppel', 'SS', 'Doppelkreisel', 0, 'Zwei schwere Drehungen, trifft ringsum', { n: 'wucht2', s: 76, r: 3.9, w: 3.2 }),
  // Klingenschule
  T('kralle', 'LSL', 'Löwenkralle', 1, 'Drei Stiche aus tiefem Stand', { n: 'stiche', s: 58, r: 3.7, w: 1 }),
  T('sense', 'SLS', 'Sensenhieb', 1, 'Weiter Bogen gegen Gruppen', { n: 'sense', s: 72, r: 5, w: 3.2, lang: 1.05 }),
  T('zwilling', 'SLL', 'Zwillingsklinge', 1, 'Hin und zurück in einem Zug', 'slash1:26 slash2:30'),
  T('fuenf', 'LLLLL', 'Fünfklang', 1, 'Drei Hiebe, der letzte wirft um', { seq: 'slash1:20 rueckhand:22 schraube:48!>', ende: true }),
  T('erdspalter', 'LLLS', 'Erdspalter', 1, 'Bodenschlag, reißt alle ringsum um', { n: 'ueberkopf', s: 84, r: 5.6, w: 3.2, schwer: true, spalt: true, ende: true }),
  T('himmel', 'LLSL', 'Himmelsschnitt', 1, 'Solaris steigt mit dem Gegner auf', { n: 'aufwaerts', s: 78, r: 4.4, w: 3.2, heb: 11.5, mit: true }),
  T('kreuz', 'LSS', 'Kreuzhieb', 2, 'Zwei gekreuzte Schnitte', 'kreuz1:34 kehr:44!'),
  T('rad', 'SSL', 'Stahlwirbel', 2, 'Drei Drehungen, trifft ringsum', { n: 'orkan', s: 84, r: 4.4, w: 3.2 }),
  T('brecher', 'SSSS', 'Panzerbrecher', 2, 'Himmelsfall, der Haltung und Rüstung bricht', { n: 'wucht4', s: 185, r: 5.6, w: 3.2, schwer: true, bruch: 95, panzer: 2.4, ende: true }),
  T('mond', 'LLSS', 'Doppelmond', 2, 'Zwei Halbmonde, breit und tief', 'halbmond:34 rueckwirbel:46'),
  T('rudel', 'LSLL', 'Rudelschlag', 2, 'Springt zu drei Gegnern', 'durchstoss:26>~ ferse:28>~ slash1:32>~'),
  T('berg', 'SLLS', 'Bergsturz', 2, 'Anheben, dann in den Boden', 'aufwaerts:30^ axt:62!'),
  T('gegenlauf', 'LSSL', 'Gegenlauf', 2, 'Drehung gegen die eigene Bewegung', 'rueckwirbel:26 sense:30 ferse:36'),
  T('sturm', 'LSLS', 'Löwensturm', 2, 'Drei Durchstöße hintereinander', { n: 'durchstoss', s: 34, r: 4, w: 1.4, weit: 9, mehr: 3, lang: 1.5 }),
  // Meisterklingen
  T('tanz', 'SSLL', 'Klingentanz', 3, 'Fünf fließende Hiebe', 'slash1:20 rueckhand:20 sense:26 slash2:26 schraube:42>'),
  T('tor', 'SSLS', 'Torbrecher', 3, 'Knaufstoß, dann Stich durch die Platte', { seq: 'ramme:28 durchstoss:70!>', bruch: 55, panzer: 2 }),
  T('dreifach', 'LSSS', 'Dreifachspalter', 3, 'Drei Überkopfhiebe', { seq: 'slash3:34 axt:38 ueberkopf:60!*', ende: true }),
  T('hammer', 'SLSS', 'Schmiedehammer', 3, 'Knauf, Knauf, Klinge', { seq: 'ramme:26 ramme:30 axt:64!', bruch: 50 }),
  T('lauf', 'LLLLS', 'Sturmlauf', 3, 'Rennt durch die ganze Gruppe', { seq: 'durchstoss:34>~ durchstoss:34>~ durchstoss:38>~ ueberkopf:74!*~', ende: true }),
  T('eidbruch', 'SLSL', 'Eidbruch', 3, 'Irians letzter Schlag, vier Treffer', { n: 'orkan', s: 180, r: 4.9, w: 3.2, panzer: 1.6, ende: true }),
  T('faecher', 'LLSSL', 'Klingenfächer', 4, 'Sechs Schnitte vor dem Gegner', 'kreuz1:34 kehr:34 slash1:36 slash2:36 halbmond:44 schraube:86!>'),
  T('sonne', 'SLLSL', 'Sonnenlauf', 4, 'Hoch, runter, ringsum', { seq: 'aufwaerts:50^ halbmond:54 sense:58 ueberkopf:110!*', ende: true }),
  T('koenig', 'LSLLS', 'Königsfolge', 4, 'Die längste Folge der alten Wache', { seq: 'durchstoss:28> kreuz1:26 kehr:28 sense:32 axt:120!', panzer: 1.8, ende: true }),
  // aus dem Ausweichen
  T('schatten', 'DL', 'Schattenschnitt', 1, 'Hieb direkt aus dem Ausweichen', { n: 'rueckhand', s: 58, r: 3.4, w: 1.4, weit: 6 }),
  T('nachsetzen', 'DLL', 'Nachsetzen', 1, 'Der zweite Hieb folgt im Lauf', 'slash1:36> ferse:46>'),
  T('sprung', 'DS', 'Löwensprung', 2, 'Sprunghieb aus dem Ausweichen', { n: 'ueberkopf', s: 86, r: 4.4, w: 3.2, weit: 8, schwer: true }),
  T('fallwind', 'DLS', 'Fallwind', 2, 'Reißt den Gegner von den Füßen', 'rueckwirbel:44 aufwaerts:62^'),
  T('klauensprung', 'DSL', 'Klauensprung', 2, 'Setzt über den Gegner hinweg', 'schraube:36> rueckhand:36'),
  T('lawine', 'DSS', 'Lawine', 3, 'Zwei Sprunghiebe mit Bodenriss', { seq: 'ueberkopf:44!> axt:70!*', ende: true }),
  // nach der Parade
  T('rache', 'PS', 'Racheschnitt', 2, 'Schwerer Hieb nach der Parade', { n: 'fallbeil', s: 96, r: 3.8, w: 1.3, schwer: true, bruch: 70 }),
  // nach dem Kettenhaken
  T('hakenhieb', 'HL', 'Anreißen', 1, 'Haken, dann hoch damit', { n: 'aufwaerts', s: 48, r: 3.7, w: 1.4, heb: 9.5, bruch: 24 }),
  T('hakenfall', 'HS', 'Ankerschlag', 2, 'Haken, dann mit vollem Gewicht hinein', { seq: 'ramme:40> axt:78!*', bruch: 55 }),
  T('hakentanz', 'HLS', 'Galgenfrist', 3, 'Anreißen, nachspringen, zu Boden schlagen', { seq: 'aufwaerts:30^ ueberkopf:96!*', ende: true }),
  T('antwort', 'PLL', 'Doppelte Antwort', 2, 'Zweiter Konter gegen den Nächsten', 'konter:52>~'),
  T('urteil', 'PLS', 'Urteil der Wache', 3, 'Konter, Anheben, Niederschlag', { seq: 'aufwaerts:40^ axt:80!*', ende: true }),
  // nach dem Ladehieb
  T('nachbeben', 'CL', 'Nachbeben', 2, 'Der Boden reißt ein zweites Mal', { seq: 'sense:40 ueberkopf:72!*' }),
  T('loewenurteil', 'CS', 'Löwenurteil', 3, 'Drei Wuchthiebe nach dem Laden', { seq: 'slash3:40! axt:52! ueberkopf:80!*', ende: true }),
  // in der Luft
  T('luftwirbel', 'LLL', 'Luftwirbel', 1, 'Hält Gegner in der Luft', { luft: true, n: 'wirbel', s: 38, r: 3.6, w: 3.2, mehr: 2, lang: 1 }),
  T('fallbeil', 'LS', 'Fallbeil', 2, 'Nagelt den Gegner an den Boden', { luft: true, sturz: 1.5 }),
  T('meteor', 'LLS', 'Meteorhieb', 3, 'Sturz mit großer Druckwelle', { luft: true, sturz: 2.3 }),
];
/** Ausbau des Kettenhakens: Lernpunkte und Schrott, vor = nötige Vorstufe */
export const HAKEN = [
  { id: 'heran', name: 'Heranziehen', preis: 1, schrott: 6, text: 'Holt leichte Gegner vor deine Klinge. Sprengläufer gehen dort hoch, wo sie stehen' },
  { id: 'hin', name: 'Hinziehen', preis: 1, schrott: 10, vor: 'heran', text: 'Zu schwer zum Ziehen? Dann zieht die Kette dich hin. Auch an Bosse und Mechs' },
  { id: 'reiss', name: 'Schildreißer', preis: 1, schrott: 12, vor: 'heran', text: 'Reißt Schildträgern den Schild aus der Hand' },
  { id: 'luft', name: 'Luftfang', preis: 2, schrott: 16, vor: 'heran', text: 'In der Luft: Fängt hochgeschleuderte Gegner und reißt sie zu Boden' },
  { id: 'wirbel', name: 'Kettenwirbel', preis: 2, schrott: 20, vor: 'reiss', text: 'Hakentaste gleich noch einmal: Die Kette kreist und fegt alles ringsum weg' },
];
/** Meisterung im New Game Plus: jedes Stück bekommt mit Sternstahl eine neue Fähigkeit. wer: Gruppe, vor: nötige Vorstufe, waffe: nur mit dieser Waffe */
export const MEISTER = [
  { id: 'k1', wer: 'Eidbrecher', name: 'Klingenbogen', preis: 2, text: 'Jeder schwere Treffer schickt eine Schneide aus Luft nach vorn, durch alle Gegner' },
  { id: 'k2', wer: 'Eidbrecher', name: 'Zweiter Schlag', preis: 3, vor: 'k1', text: 'Schwere Hiebe schlagen einen Wimpernschlag später noch einmal zu' },
  { id: 'k3', wer: 'Eidbrecher', name: 'Sternfall', preis: 4, vor: 'k2', text: 'Neues Special: aufsteigen, Klingenregen auf alle, dann selbst einschlagen' },
  { id: 'f1', wer: 'Schwingen', name: 'Langer Atem', preis: 2, text: 'Die Flugkraft reicht um die Hälfte länger' },
  { id: 'f2', wer: 'Schwingen', name: 'Sturzflug', preis: 2, text: 'Schwerer Hieb aus dem Flug: Einschlag mit großer Druckwelle' },
  { id: 'f3', wer: 'Schwingen', name: 'Federschweif', preis: 3, vor: 'f2', text: 'Ausweichen in der Luft wirft fünf Stahlfedern' },
  { id: 's1', wer: 'Flügelschild', name: 'Spiegelfedern', preis: 2, text: 'Jede perfekte Parade antwortet mit sieben Federn' },
  { id: 'h1', wer: 'Kettenhaken', name: 'Dreifachkette', preis: 2, text: 'Heranziehen holt bis zu drei Gegner auf einmal' },
  { id: 'h2', wer: 'Kettenhaken', name: 'Ankerfall', preis: 2, text: 'Hinziehen endet mit einem Einschlag, der alles ringsum wegstößt' },
  { id: 'w-nieten', waffe: 'nieten', name: 'Querschläger', preis: 2, text: 'Jeder Treffer springt auf den nächsten Gegner über' },
  { id: 'w-klingen', waffe: 'klingen', name: 'Wiederkehr', preis: 2, text: 'Die Klingen fliegen zurück und schneiden ein zweites Mal' },
  { id: 'w-harpune', waffe: 'harpune', name: 'Reißanker', preis: 2, text: 'Beim Treffer reißt sie alle Umstehenden zusammen' },
  { id: 'w-schrot', waffe: 'schrot', name: 'Zweiter Lauf', preis: 2, text: 'Feuert sofort eine zweite Salve hinterher' },
  { id: 'w-ladung', waffe: 'ladung', name: 'Streuladung', preis: 2, text: 'Zerplatzt in vier kleine Ladungen' },
  { id: 'w-rad', waffe: 'rad', name: 'Zwillingsrad', preis: 2, text: 'Zwei Räder auf gekreuzten Bahnen' },
  { id: 'w-speer', waffe: 'speer', name: 'Erdspalter', preis: 2, text: 'Unter der Flugbahn reißt der Boden auf' },
  { id: 'w-schwarm', waffe: 'schwarm', name: 'Hetzschwarm', preis: 2, text: 'Jede Feder sucht nach dem Treffer ein zweites Ziel' },
];
const K = (id, name, kurz, preis, text, pause) => ({ id, name, kurz, preis, text, pause });
export const KUNST = [
  K('klingensturm', 'Klingensturm', 'Sturm', 0, 'Sechs Hiebe in einer Sekunde', 14),
  K('loewenhatz', 'Löwenhatz', 'Hatz', 2, 'Springt nacheinander zu fünf Gegnern', 20),
  K('federfaecher', 'Federfächer', 'Fächer', 2, 'Neun Stahlfedern nach vorn', 16),
  K('knaufstoss', 'Knaufstoß', 'Knauf', 2, 'Bricht die Haltung sofort', 22),
  K('erdriss', 'Erdriss', 'Riss', 2, 'Spalte im Boden, 16 Meter weit', 18),
  K('mahlstrom', 'Mahlstrom', 'Strom', 3, 'Zieht Gegner an und dreht durch', 24),
  K('himmelssturz', 'Himmelssturz', 'Sturz', 3, 'Sprung auf das Ziel, wo es auch steht', 20),
  K('stahlregen', 'Stahlregen', 'Regen', 3, 'Federn fallen auf jeden Gegner', 28),
  K('eisenhaut', 'Eisenhaut', 'Eisen', 3, 'Sechs Sekunden kein Taumeln, halber Schaden', 32),
  K('spiegelklinge', 'Spiegelklinge', 'Spiegel', 3, 'Vier Sekunden pariert Solaris von selbst', 32),
  K('zeitbruch', 'Ruhepuls', 'Puls', 4, 'Alles ringsum wird für Sekunden langsam', 38),
  K('irianszorn', 'Irians Zorn', 'Zorn', 4, 'Acht Sekunden 40 Prozent mehr Schaden', 42),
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
  { id: 'nieten', name: 'Nietenwerfer', kurz: 'Nieten', text: 'Schnellfeuer aus der Werft', kosten: 4, takt: .13, auto: true, s: 13, v: 46, streu: .025, leicht: true, bruch: 4, z: -68, dx: -8 },
  { id: 'klingen', name: 'Wurfklingen', kurz: 'Klingen', text: 'Fünf Klingen im Fächer', kosten: 15, takt: .5, zahl: 5, faecher: .42, s: 24, v: 34, bruch: 10, z: -67.5, x: 37 },
  { id: 'harpune', name: 'Fangharpune', kurz: 'Harpune', text: 'Zieht den Gegner heran', kosten: 18, takt: .8, s: 36, v: 52, zieh: 15, bruch: 26, z: -99, dx: 5 },
  { id: 'schrot', name: 'Staubbüchse', kurz: 'Büchse', text: 'Kurze Reichweite, wirft um', kosten: 20, takt: .75, zahl: 9, faecher: .5, s: 15, v: 40, weite: 9, stoss: 9, bruch: 9, z: -171, dx: -5 },
  { id: 'ladung', name: 'Minenladung', kurz: 'Ladung', text: 'Fliegt im Bogen und sprengt', kosten: 30, takt: .9, s: 95, v: 17, bogen: true, spreng: 5.2, bruch: 45, z: -198, dx: 9 },
  { id: 'rad', name: 'Sägerad', kurz: 'Rad', text: 'Kommt zurück und trifft doppelt', kosten: 22, takt: .9, s: 30, v: 26, rueck: true, bruch: 14, z: -78, x: -66 },
  { id: 'speer', name: 'Schienenspeer', kurz: 'Speer', text: 'Durchschlägt alles, stark gegen Panzer', kosten: 40, takt: 1.2, s: 150, v: 95, durch: true, panzer: 2.6, bruch: 60, z: -229, x: -40 },
  { id: 'schwarm', name: 'Federschwarm', kurz: 'Schwarm', text: 'Acht Federn suchen ihr Ziel', kosten: 36, takt: 1, zahl: 8, faecher: 1.5, s: 26, v: 20, sucht: true, bruch: 9, z: null },
];
