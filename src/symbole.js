// Zeichen für Knöpfe und Leisten: eigene Vektorzeichnungen (48 x 48), geschnitten wie Gravuren. Klinge, Schwinge, Löwe.
const g = (t, i, o = '') => `<g transform="${t}"${o}>${i}</g>`, m = ' opacity=".5"', L = (d, w = 3, o = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o}/>`, P = (d, o = '') => `<path d="${d}"${o}/>`;
const klinge = P('M24 1l4 6-.8 22h-6.4L20 7z') + P('M14 29.5l10 2 10-2v3.6l-7.4 1.7v7L24 46l-2.6-4.2v-7L14 33.1z');           // steht aufrecht
const breit = P('M24 0l6.6 8L29 31H19L17.400 8zM24 7v20', ' fill-rule="evenodd"') + P('M11 31h26l-3 5h-7v7l-3 4-3-4v-7h-7z');
const feder = P('M24 2c9 9 9 22 2 32l-.6 12h-2.800L22 34C15 24 15 11 24 2zm0 9l-.8 18h1.6z', ' fill-rule="evenodd"');
const schild = 'M24 4l16 5v13c0 11-7 18-16 23C15 40 8 33 8 22V9z';
const loewe = P('M24 3l5 5 7-2 1 7 6 4-3 6 3 7-6 3-2 7-6-1-5 6-5-6-6 1-2-7-6-3 3-7-3-6 6-4 1-7 7 2zm0 10l-8 4-1 8 4 3 1 7 4 3 4-3 1-7 4-3-1-8zm-5.500 8l4 2-3.500 1.600zm11 0l-.5 3.600-3.500-1.600zM22 30h4l-2 3z', ' fill-rule="evenodd"');
const Z = {
  schlag: g('rotate(45 24 24) translate(3.500 3.500) scale(.86)', klinge) + L('M5 27C7 13 17 5 31 4', 3.4) + L('M12 30c1-9 7-15 15-17', 2, m),
  charge: g('rotate(180 24 24) translate(4 9) scale(.84)', breit) + L('M4 40l8-4M44 40l-8-4M9 46l7-5M39 46l-7-5', 3.2),
  dash: P('M44 24L27 9l3 10H17l6 5-6 5h13l-3 10z') + L('M4 17h9M2 24h13M4 31h9', 3, m),
  sprung: P('M24 3l11 13h-6.500v11h-9V16H13z') + P('M24 45c-3-7-9-11-20-12 6-3 13-2 20 4 7-6 14-7 20-4-11 1-17 5-20 12z') + L('M9 25c5 0 8 1 11 3M39 25c-5 0-8 1-11 3', 2.4, m),
  schild: P(schild + 'M24 10v28c6-4 10-9 10-16v-8.900z', ' fill-rule="evenodd"') + L('M2 5l8 6M46 5l-8 6', 3, m),
  ahnen: loewe, aktion: P('M14 45c-4-6-8-12-9-17 3-2 6 0 8 4V11c0-4 5-4 5 0v11h1.500V6c0-4 5-4 5 0v16H26V8c0-4 5-4 5 0v15h1.500V13c0-4 5-4 5 0v19c0 6-2 9-4 13z'),
  feuer: L('M24 3v9M24 36v9M3 24h9M36 24h9', 3.6) + '<circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" stroke-width="3"/>' + P('M24 17l5 7-5 7-5-7z'),
  wechsel: L('M8 17C12 8 26 5 35 13M40 31C36 40 22 43 13 35', 3.6) + P('M39 5v13H26zM9 43V30h13z') + g('rotate(45 24 24) translate(12 12) scale(.5)', klinge),
  ziel: P('M3 24C10 12 38 12 45 24 38 36 10 36 3 24zm21-8.500a8.500 8.500 0 100 17 8.500 8.500 0 000-17z', ' fill-rule="evenodd"') + P('M24 17.500l2.600 6.500-2.600 6.500-2.600-6.500z') + L('M24 3v5M24 40v5', 3),
  pause: P('M13 8h8v32h-8zM27 8h8v32h-8z'), leer: L('M24 10l14 14-14 14-14-14z', 2, m), passiv: loewe,
  haken: L('M31 3a5 5 0 11-4 8M27 11l-4 6M23 17a4.500 4.500 0 11-3 7M20 24l-3 5', 3.200) + P('M12 27l9 6-4 5c4 5 10 3 11-3l-4 1 6-9 6 9-4 0c-1 12-17 15-23 4l-5 2 2-12z'),
  // Specials
  roar: g('translate(-3 9) scale(.64)', loewe) + L('M31 15c5 5 5 13 0 18M36 9c9 8 9 22 0 30M41 3', 3.4),
  aurora: P('M6 6c24-2 40 14 36 38C38 26 26 13 6 6z') + P('M5 18c14 2 23 11 25 25-6-11-14-19-25-25z', m),
  bastion: P('M23 6C12 7 5 15 5 28l5-3-1 9 6-4 1 9 7 5zM25 6c11 1 18 9 18 22l-5-3 1 9-6-4-1 9-7 5z'),
  gravity: L('M24 24c2-4 8-2 7 4-1 7-12 9-17 2C8 21 15 9 26 9c12 0 19 10 17 21', 3.6) + '<circle cx="24" cy="25" r="3.600"/>' + P('M4 8l9 3-6 6zM5 42l3-9 6 6zM44 45l-9-3 6-6z', m),
  orbital: P('M24 46l-8-16h5V14h6v16h5z') + L('M10 4l4 14M38 4l-4 14M24 2v6', 3, m) + L('M4 40c4 5 9 6 12 6M44 40c-4 5-9 6-12 6', 3),
  sternfall: g('rotate(180 24 24) translate(9 -2) scale(.62)', klinge) + L('M8 4v15M40 4v15M4 12v8M44 12v8', 3, m) + L('M7 44c9-7 25-7 34 0', 3.2),
  comet: g('rotate(45 24 24)', P('M24 0l7 15-4 5v5h-6v-5l-4-5z') + L('M24 29v17M17 25v13M31 25v13', 3, m)),
  feathers: g('rotate(-32 24 46) translate(5 5) scale(.8)', feder) + g('rotate(32 24 46) translate(5 5) scale(.8)', feder) + g('translate(4.500 0) scale(.82)', feder),
  oath: P('M24 1l5 6-1 11-5 4 4 4-1 4h-6L18 7z') + P('M12 31h24v4h-9v5h-6v-5h-9z') + L('M24 41l-3 5M12 41l-6 5M36 41l6 5', 3, m) + L('M33 12l6-4M34 20l8 1', 2.6),
  // Kampfkünste
  klingensturm: [0, 60, 120, 180, 240, 300].map(a => g(`rotate(${a} 24 24) translate(12 0) scale(.5)`, klinge)).join(''),
  loewenhatz: P('M7 45C5 30 8 16 16 4c0 14-1 27-9 41zM20 45C17 29 20 14 28 2c1 15 0 29-8 43zM33 45c-3-14 0-28 8-39 1 14-1 27-8 39z'),
  federfaecher: [-56, -28, 0, 28, 56].map(a => g(`rotate(${a} 24 46) translate(7 8) scale(.7)`, feder)).join(''),
  knaufstoss: P('M4 19h17v10H4z') + P('M21 14l9-2 5 6v12l-5 6-9-2z') + L('M39 24h7M37 13l6-6M37 35l6 6', 3.400),
  erdriss: P('M20 2l9 1-5 12 8 3-8 12 6 3-9 14 2-12-7-3 6-10-7-4z') + L('M4 20l7 4-6 6M44 20l-7 6 6 6', 3, m),
  mahlstrom: L('M24 24c0-5 8-5 8 1 0 8-15 9-17-1C13 12 28 6 37 14c8 8 5 22-5 27', 3.600) + L('M11 33C5 25 6 13 14 7', 3, m) + P('M25 45l9-8 2 9z'),
  himmelssturz: g('rotate(180 24 24) translate(7 -1) scale(.7)', klinge) + P('M20 11C15 6 9 4 2 5c2 7 8 12 17 13zM28 11c5-5 11-7 18-6-2 7-8 12-17 13z') + L('M8 42c4 3 8 4 11 4M40 42c-4 3-8 4-11 4', 3),
  stahlregen: g('rotate(200 24 24) translate(-6 4) scale(.62)', feder) + g('rotate(200 24 24) translate(9 -1) scale(.62)', feder) + g('rotate(200 24 24) translate(24 6) scale(.62)', feder),
  eisenhaut: P('M24 3l6 4h10l3 13-6 3-1 20-12 3-12-3-1-20-6-3L8 7h10zm-8 14v6l7 2v-8zm16 0h-7v8l7-2zM17 29v8l6 2v-9zm14 0l-6 1v9l6-2z', ' fill-rule="evenodd"'),
  spiegelklinge: g('rotate(35 24 24) translate(-4 3) scale(.86)', klinge) + g('rotate(35 24 24) translate(12 3) scale(.86)', klinge, m),
  zeitbruch: P('M10 3h28v5l-10 14v4l10 14v5H10v-5l10-14v-4L10 8zm6 6l8 11 8-11zm8 20l-7 10h14z', ' fill-rule="evenodd"') + L('M3 17v14M45 17v14', 3, m),
  irianszorn: P('M25 1c2 9 14 14 14 28 0 10-7 17-15 17S9 39 9 30c0-7 4-10 6-16 4 3 5 6 5 9 4-6 6-13 5-22zm-1 26c-4 4-6 6-6 10 0 3 3 5 6 5s6-2 6-5c0-4-2-6-6-10z', ' fill-rule="evenodd"'),
  // Waffen
  nieten: P('M3 15h27v4h12v6H30v4h-9l-3 13H8l3-13H3z') + L('M45 14l-3 2M46 22h-1M45 30l-3-2', 2.600, m), klingen: [-40, 0, 40].map(a => g(`rotate(${a} 24 46) translate(9 6) scale(.62)`, klinge)).join(''),
  harpune: g('rotate(45 24 24)', P('M24 0l9 14-7-3v24h-4V11l-7 3z') + L('M24 36c-6 2-6 8 0 9s7-5 3-8', 2.600)), schrot: P('M3 17l24-3v8l-9 2-3 11H4z') + L('M33 18l11-9M34 21l12-1M33 25l11 9', 3),
  ladung: '<circle cx="21" cy="28" r="15"/>' + L('M31 17l5-5c4-3 6 0 9-4', 3) + L('M38 3l1 3M46 14l-4-1', 2.400, m), rad: P('M24 2l5 7 8-3 1 9 8 3-5 7 4 8-9 2-2 8-8-3-7 5-3-8-9-1 2-9-6-6 7-5-1-9 9 1zm0 15a7 7 0 100 14 7 7 0 000-14z', ' fill-rule="evenodd"'),
  speer: g('rotate(45 24 24)', P('M24 0l6 14-4 3v29h-4V17l-4-3z') + L('M15 24h18M16 31h16', 2.600, m)), schwarm: g('rotate(60 24 24) translate(-6 2) scale(.6)', feder) + g('rotate(45 24 24) translate(12 -4) scale(.62)', feder) + g('rotate(30 24 24) translate(26 6) scale(.6)', feder),
};
export const symbol = n => `<svg class="sym" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${Z[n] || Z.passiv}</svg>`;
export const NAMEN = Object.keys(Z);
/** Knopf mit Zeichen und kleiner Beschriftung darunter, nur neu zeichnen, wenn sich etwas ändert */
export function zeichne(e, n, text, name = text) { const k = n + '|' + text; if (e._z === k) return; e._z = k; e.innerHTML = symbol(n) + (text ? `<span>${text}</span>` : ''); e.setAttribute('aria-label', name || n); }
