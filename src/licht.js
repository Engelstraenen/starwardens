// Feste Zahl echter Punktlichter. Ändert sich die Zahl der Lichter, baut die Grafikkarte jeden Shader neu und das Spiel friert ein.
// Darum sind alle Lichter im Spiel nur Lichtquellen auf einer unsichtbaren Ebene, die stärksten in der Nähe leuchten über den festen Vorrat.
import * as THREE from 'three';
const QUELLEN = new Set(), v = new THREE.Vector3();
export function punktlicht(...a) { const l = new THREE.PointLight(...a); l.layers.set(31); QUELLEN.add(l); return l; }
export function lichtvorrat(scene, n) {
  const vorrat = Array.from({ length: n }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.8); scene.add(l); return l; }), liste = [];
  const drin = o => { for (; o; o = o.parent) { if (o === scene) return true; if (!o.visible) return false; } return false; };
  return fokus => {
    liste.length = 0; for (const l of QUELLEN) { if (l.intensity <= 0) continue; if (!drin(l)) continue; l.getWorldPosition(v); const d = v.distanceTo(fokus); l.userData.w = l.intensity / (6 + d * d) * (d > 70 ? 0 : 1); liste.push(l); }
    liste.sort((a, b) => b.userData.w - a.userData.w);
    vorrat.forEach((o, i) => { const l = liste[i]; if (!l || !l.userData.w) { o.intensity = 0; return; } l.getWorldPosition(o.position); o.color.copy(l.color); o.intensity = l.intensity; o.distance = l.distance; o.decay = l.decay; o.userData.hof = l.userData.hof ?? 1; });
  };
}
