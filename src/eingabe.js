// Steuerung: Tastatur + Maus, Gamepad, Touch. Alle liefern dieselben Werte.
const TASTEN = { Space: 'sprung', ShiftLeft: 'dash', ShiftRight: 'dash', KeyF: 'schild', KeyQ: 'special1', KeyE: 'special2', KeyR: 'ahnen', Tab: 'ziel', KeyG: 'aktion', KeyK: 'charge', KeyJ: 'schlag', KeyT: 'technik', KeyX: 'kunst1', KeyC: 'kunst2', KeyV: 'feuer', KeyB: 'wechsel', KeyH: 'haken', Escape: 'pause', KeyP: 'pause', Enter: 'ok', F5: 'sichern', F9: 'laden' };
const PAD = { 0: 'sprung', 1: 'dash', 2: 'schlag', 3: 'charge', 4: 'schild', 5: 'special1', 7: 'special2', 11: 'ziel', 6: 'feuer', 14: 'wechselz', 15: 'wechsel', 8: 'technik', 9: 'pause', 12: 'aktion', 13: 'haken' };
export function eingabe(flaeche) {
  const I = { x: 0, y: 0, dx: 0, dy: 0, zoom: 0, an: {}, neu: {}, los: {}, art: 'tasten', aktiv: false };
  const T = new Set(), P = {}, touch = { x: 0, y: 0 }; let stick = null, blick = null;
  const druck = n => { if (!I.an[n]) { I.an[n] = true; I.neu[n] = true; } }, frei = n => { if (I.an[n]) { I.an[n] = false; I.los[n] = true; } };
  addEventListener('keydown', e => { if (e.repeat) { if (I.aktiv && (e.code === 'Space' || e.code === 'Tab')) e.preventDefault(); return; } T.add(e.code); I.art = 'tasten'; const n = TASTEN[e.code]; if (n) { if (I.aktiv && ['Tab', 'Space', 'F5', 'F9'].includes(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault(); druck(n); } });
  addEventListener('keyup', e => { T.delete(e.code); const n = TASTEN[e.code]; if (n) frei(n); });
  const alles = () => { T.clear(); for (const n in I.an) frei(n); touch.x = touch.y = 0; stick = blick = null; document.querySelectorAll('.stick, .stick i').forEach(e => { e.style.transform = ''; }); document.querySelectorAll('.touchfeld .an').forEach(e => e.classList.remove('an')); }; addEventListener('blur', alles);
  I.loslassen = alles;
  // Maus: Klick fängt den Zeiger, links Schlag, rechts Charge
  flaeche.addEventListener('contextmenu', e => e.preventDefault());
  flaeche.addEventListener('mousedown', e => { if (!I.aktiv || I.art === 'touch') return; I.art = 'tasten'; if (e.button > 2) { e.preventDefault(); return druck('haken'); } if (document.pointerLockElement !== flaeche) flaeche.requestPointerLock?.()?.catch?.(() => { }); druck(e.button === 2 ? 'charge' : e.button === 1 ? 'ziel' : 'schlag'); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== flaeche && I.aktiv && document.hasFocus()) druck('pause'), I.an.pause = false; });
  addEventListener('mouseup', e => frei(e.button > 2 ? 'haken' : e.button === 2 ? 'charge' : e.button === 1 ? 'ziel' : 'schlag'));
  addEventListener('mousemove', e => { if (document.pointerLockElement === flaeche) { I.dx += e.movementX; I.dy += e.movementY; } });
  flaeche.addEventListener('wheel', e => { if (I.aktiv) { e.preventDefault(); I.zoom += Math.sign(e.deltaY); } }, { passive: false });
  const alsTouch = () => { I.art = 'touch'; document.body.classList.add('touch'); }; if (matchMedia('(hover: none) and (pointer: coarse)').matches) alsTouch(); addEventListener('touchstart', alsTouch, { passive: true, capture: true });
  // Touch: links Stick, rechts Blick, Knöpfe mit data-taste
  const knopf = document.querySelector('.stick i');
  flaeche.addEventListener('touchstart', e => { I.art = 'touch'; document.body.classList.add('touch'); if (!I.aktiv) return; e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .45 && !stick) { stick = { id: t.identifier, x: t.clientX, y: t.clientY }; const f = knopf.parentElement; f.style.transform = ''; const r = f.getBoundingClientRect(); f.style.transform = `translate(${t.clientX - r.left - r.width / 2}px,${t.clientY - r.top - r.height / 2}px)`; } else if (!blick) blick = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) {
    if (stick?.id === t.identifier) { let x = (t.clientX - stick.x) / 52, y = (t.clientY - stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } touch.x = x; touch.y = -y; if (knopf) knopf.style.transform = `translate(${x * 36}px,${y * 36}px)`; }
    if (blick?.id === t.identifier) { I.dx += (t.clientX - blick.x) * 2.4; I.dy += (t.clientY - blick.y) * 2; blick.x = t.clientX; blick.y = t.clientY; } } }, { passive: true });
  const ende = e => { for (const t of e.changedTouches) { if (stick?.id === t.identifier) { stick = null; touch.x = touch.y = 0; if (knopf) knopf.style.transform = knopf.parentElement.style.transform = ''; } if (blick?.id === t.identifier) blick = null; } };
  addEventListener('touchend', ende); addEventListener('touchcancel', ende);
  document.querySelectorAll('[data-taste]').forEach(b => { const n = b.dataset.taste; b.addEventListener('touchstart', e => { e.preventDefault(); I.art = 'touch'; b.classList.add('an'); druck(n); }, { passive: false }); const f = e => { e.preventDefault(); b.classList.remove('an'); frei(n); }; b.addEventListener('touchend', f); b.addEventListener('touchcancel', f); });
  I.lies = dt => {
    const k = (a, b) => (T.has(a) || T.has(b)) ? 1 : 0;
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + touch.x, y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') + touch.y;
    const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected);
    if (g) { const z = v => Math.abs(v) < .16 ? 0 : v; x += z(g.axes[0]); y -= z(g.axes[1]); const rx = z(g.axes[2] || 0), ry = z(g.axes[3] || 0); if (rx || ry || x || y) if (g.axes.some(v => Math.abs(v) > .3)) I.art = 'pad'; I.dx += rx * Math.abs(rx) * 1500 * dt; I.dy += ry * Math.abs(ry) * 950 * dt;
      // beide Schultertasten zusammen = Ahnenstufe
      const an = g.buttons.map(b => b.pressed); I.menue?.(an, z(g.axes[1]), z(g.axes[0])); const ahnen = an[4] && an[5]; if (ahnen && !P.ahnen) druck('ahnen'); if (!ahnen && P.ahnen) frei('ahnen'); P.ahnen = ahnen;
      an.forEach((v, i) => { const n = an[4] && i === 2 ? 'kunst1' : an[4] && i === 3 ? 'kunst2' : PAD[i]; if (!n || (ahnen && (i === 4 || i === 5))) return; if (v && !P[i]) { I.art = 'pad'; druck(n); } if (!v && P[i]) { frei(n); if (i === 2) frei('kunst1'); if (i === 3) frei('kunst2'); if (i === 2 || i === 3) frei(PAD[i]); } P[i] = v; }); }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.x = x; I.y = y;
  };
  I.fertig = () => { I.neu = {}; I.los = {}; I.dx = I.dy = I.zoom = 0; };
  return I;
}
