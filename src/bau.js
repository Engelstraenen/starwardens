// Baukasten: sammelt Teile je Material und verschmilzt sie zu wenigen Netzen
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1);
const box = new THREE.BoxGeometry(1, 1, 1);

/** Kasten mit gebrochenen Kanten, damit das Licht Kanten zeichnet */
export function fase(w, h, d, f = Math.min(w, h, d) * .12) {
  const s = new THREE.Shape(), x = w / 2 - f, y = h / 2 - f;
  s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.lineTo(w / 2, -y); s.lineTo(w / 2, y); s.lineTo(x, h / 2); s.lineTo(-x, h / 2); s.lineTo(-w / 2, y); s.lineTo(-w / 2, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - 2 * f), bevelEnabled: true, bevelThickness: f, bevelSize: f * .5, bevelOffset: -f * .5, bevelSegments: 1 });
  g.translate(0, 0, -(d - 2 * f) / 2); return g;
}
export class Bau {
  constructor() { this.l = new Map(); this.st = [new THREE.Matrix4()]; }
  in(pos, rot, sc = 1, fn) { E.set(...(rot || [0, 0, 0])); const m = this.st.at(-1).clone().multiply(new THREE.Matrix4().compose(P.set(...pos), Q.setFromEuler(E), new THREE.Vector3(sc, sc, sc))); this.st.push(m); fn(this); this.st.pop(); return this; }
  add(mat, geo, pos = [0, 0, 0], rot = null, sc = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    E.set(...(rot || [0, 0, 0])); if (sc) S.set(...sc); else S.set(1, 1, 1);
    g.applyMatrix4(M.compose(P.set(...pos), Q.setFromEuler(E), S).premultiply(this.st.at(-1)));
    if (!this.l.has(mat)) this.l.set(mat, []); this.l.get(mat).push(g); return this;
  }
  kasten(mat, w, h, d, pos, rot) { return Math.min(w, h, d) > .25 ? this.add(mat, fase(w, h, d), pos, rot) : this.add(mat, box, pos, rot, [w, h, d]); }
  rohr(mat, r, len, pos, rot, n = 10, r2 = r) { return this.add(mat, new THREE.CylinderGeometry(r2, r, len, n), pos, rot); }
  /** Stab zwischen zwei Punkten */
  stab(mat, a, b, r = .1, eckig = true) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), g = eckig ? new THREE.BoxGeometry(r * 2, l, r * 2) : new THREE.CylinderGeometry(r, r, l, 7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return this.add(mat, g, A.add(B).multiplyScalar(.5).toArray());
  }
  fertig({ schatten = true, moving = false } = {}) {
    const g = new THREE.Group();
    for (const [mat, l] of this.l) { const m = new THREE.Mesh(mergeGeometries(l), mat); m.castShadow = schatten; m.receiveShadow = true; m.userData.noEnhance = true; m.userData.moving = moving; g.add(m); }
    return g;
  }
}
