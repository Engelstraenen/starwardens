// EIN AUFRUF für alle 11 Techniken:  const fx = realism(renderer, scene, camera, { sun });  … fx.render(sekunden) statt renderer.render(…)
// Wertet eine vorhandene Szene auf (Materialien, Schatten, AO, Dunstlicht, Spiegelung, Bloom) und regelt die Qualität nach Bildrate.
import { Malpass } from '../gemalt.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { installSoftShadows, AtmospherePass, WIND, enhance, cloneMat } from './realism.js';
import { makeReflection, RU, REFL_LAYER } from './reflect.js';

const SKIP = /skin|haut|face|gesicht|eye|auge|teeth|glass|glas|ui|noenhance/i;
export const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer:coarse)').matches;

/** Materialien einer Szene/eines Modells veredeln. look: 'wet' | 'dry' | 'clean' */
export function enhanceTree(root, { look = 'wet', moss = 0, puddles = look === 'wet', groundMin = 8 } = {}) {
  const wet = look === 'wet' ? .7 : 0, dirt = look === 'clean' ? 0 : .4, done = new Map(), box = new THREE.Box3(), s = new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || o.userData.noEnhance) return; let ground = false;
    if (!o.isSkinnedMesh && !o.isInstancedMesh) { box.setFromObject(o).getSize(s); ground = o.userData.ground ?? (Math.min(s.x, s.z) > groundMin && s.y < Math.min(s.x, s.z) * .12 && Math.abs(box.max.y) < .35); }
    const up = m => { if (!m || !m.isMeshStandardMaterial || m.transparent || m.alphaTest > 0 || SKIP.test(m.name + ' ' + o.name)) return m;
      const local = !!o.isSkinnedMesh || !!o.userData.moving, k = m.uuid + ground + local; if (done.has(k)) return done.get(k); const c = cloneMat(m); done.set(k, c);
      const metal = m.metalness > .5; enhance(c, { local, moss: local || metal ? 0 : moss, wet, vary: dirt, grime: local ? dirt : 0, wear: metal ? dirt : 0, weave: local && !metal && look !== 'clean' && !m.map ? 80 : 0, ...(ground && puddles ? { refl: RU, puddle: .6 } : {}), ...(o.userData.enhance || {}) }); return c; };
    o.material = Array.isArray(o.material) ? o.material.map(up) : up(o.material);
    if (ground) o.layers.set(REFL_LAYER);          // Flächen, die spiegeln, dürfen nicht selbst im Spiegelbild stehen
    if (!o.material.transparent) { o.receiveShadow = true; if (!ground) o.castShadow = o.userData.noShadow ? false : true; }
  });
}

export function realism(renderer, scene, camera, { sun, look = 'wet', moss = 0, enhance: doEnhance = true, reflection = true, haze = .4, glow = .15, sky = 0x9ab4c0, ao = .85, bloom = .5, bloomRadius = .5, threshold = .85, vignette = .35, exposure, softness = 4, quality, adaptive = true, focus } = {}) {
  if (!sun) scene.traverse(o => { if (!sun && o.isDirectionalLight) sun = o; });
  if (!sun) { sun = new THREE.DirectionalLight(0xbfd4ff, 2); sun.position.set(-12, 20, 9); scene.add(sun, sun.target); }
  const low = (quality || (isTouch() ? 'low' : 'high')) === 'low';
  renderer.shadowMap.enabled = true; installSoftShadows(renderer, low ? { blockers: 4, samples: 6 } : { blockers: 8, samples: 14 });
  if (!sun.castShadow) { sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -20; c.right = c.top = 20; c.near = .5; c.far = 90; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; }
  sun.shadow.radius = softness; renderer.toneMapping = THREE.ACESFilmicToneMapping; if (exposure) renderer.toneMappingExposure = exposure;
  // ohne Umgebungsbild wäre Metall schwarz: einfacher Himmel mit warmem und kühlem Lichtfeld
  if (!scene.environment) { const e = new THREE.Scene(), G = new THREE.PMREMGenerator(renderer), B = (c, k, x, y, z, w) => { const m = new THREE.Mesh(new THREE.SphereGeometry(w, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); e.add(m); }; B(sky, .35, 0, 0, 0, 30); B(0xdfeaff, 5, -8, 11, 6, 3.5); B(0xffb27a, 4, 11, 3, -5, 2.5); B(0x15120e, 1, 0, -24, 0, 20); scene.environment = G.fromScene(e, .03).texture; G.dispose(); if (scene.environmentIntensity === 1) scene.environmentIntensity = .7; }
  camera.layers.enable(REFL_LAYER); for (const l of [sun]) l.layers.enable(REFL_LAYER);
  if (doEnhance) enhanceTree(scene, { look, moss });
  const size = renderer.getSize(new THREE.Vector2()), refl = reflection ? makeReflection(renderer, scene, camera, { scale: low ? .35 : .5 }) : null;
  // Nur das Szenenbild wird mehrfach abgetastet (Kantenglättung), die Nachbearbeitung läuft auf einfachen Bildern
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType })); composer.renderTarget2.samples = 4; composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(size.x, size.y); const bild1 = composer.renderTarget1, bild2 = composer.renderTarget2;
  composer.addPass(new RenderPass(scene, camera));
  const atmos = new AtmospherePass(composer, camera, sun, low ? { steps: 7, slices: 1, maxLights: 5, spiegel: 9 } : { steps: 12, slices: 2, maxLights: 8 }); atmos.u.haze.value = haze; atmos.u.glow.value = glow; atmos.u.sCol.value.set(sky); atmos.cu.ao.value = ao; composer.addPass(atmos);
  const bl = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), bloom, bloomRadius, threshold); composer.addPass(bl);
  // Der Glanz darf den Alphakanal nicht anfassen: dort steht, was Figur ist
  Object.assign(bl.blendMaterial, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  // Dasselbe gilt für Funken, Staub und Leuchten: nur Farbe auftragen, die Marke darunter stehen lassen
  { const g = renderer.getContext(), alt = g.blendFuncSeparate.bind(g); g.blendFuncSeparate = (a, b, c, d) => a === g.SRC_ALPHA && c === g.ONE && (b === g.ONE && d === g.ONE || b === g.ONE_MINUS_SRC_ALPHA && d === g.ONE_MINUS_SRC_ALPHA) ? alt(a, b, g.ZERO, g.ONE) : alt(a, b, c, d); }
  const mal = new Malpass(atmos, { vignette }); composer.addPass(mal);
  // nächste Lichter für die Lichthöfe im Dunst; neue Lichter: fx.refresh()
  let lamps = [], level = 0, last = 0, acc = 0, n = 0; const p = new THREE.Vector3(), f = new THREE.Vector3(), proxy = [];
  const refresh = () => { lamps = []; scene.traverse(o => { if ((o.isPointLight || o.isSpotLight) && o.layers.test(camera.layers)) lamps.push(o); }); proxy.length = 0; lamps.forEach(l => proxy.push({ l, position: new THREE.Vector3(), d: 0, get color() { return l.color; }, get intensity() { return l.visible ? l.intensity * (l.userData.hof ?? 1) : 0; }, get distance() { return l.distance || 12; } })); }; refresh();
  const grund = renderer.getPixelRatio(), stufen = low ? [grund, 1.5, 1.3, 1.15, 1] : [grund, 1.4, 1.2, 1.05, .9], dichte = v => composer.setPixelRatio(v);   // die Leinwand bleibt scharf, nur die Szene wird kleiner gerechnet
  // Schatten nie ganz abschalten: das würde alle Shader neu bauen und das Spiel anhalten. Stattdessen seltener zeichnen
  let takt = 1, bildNr = 0; // Dunst und Verschattung bleiben immer an, sonst kippt das Bild ins Dunkle; das Bild wird nie gröber als ein Bildpunkt je CSS-Punkt
  const setLevel = v => { level = v; takt = v > 2 ? 3 : v > 1 ? 2 : 1; bl.enabled = v < 4; if (refl) { refl.setScale(v ? .25 : low ? .35 : .5); refl.enabled = v < 3; } dichte(Math.min(stufen[v], grund)); };
  const zeiten = [], pech = [0, 0, 0, 0, 0], grenze = low ? 30 : 22; let ruhe = 0;
  if (low) setLevel(1);   // Handys fangen eine Stufe tiefer an und steigen, wenn Luft ist
  return {
    composer, atmos, bloom: bl, reflection: refl, sun, refresh, setLevel, get level() { return level; },
    setSize(w, h) { renderer.setSize(w, h); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    /** t = Zeit in Sekunden. Für Videos: feste Zeit pro Bild übergeben (t = bild / fps) und adaptive:false → jedes Bild ist reproduzierbar. */
    render(t = performance.now() / 1000) {
      WIND.time.value = t; f.copy(focus ? (focus.isVector3 ? focus : focus.position) : camera.position);
      for (const q of proxy) { q.l.getWorldPosition(q.position); q.d = q.position.distanceToSquared(f); } proxy.sort((a, b) => a.d - b.d); atmos.setLights(proxy);
      if (refl) refl.update(); if (takt > 1) { sun.shadow.autoUpdate = false; if (bildNr++ % takt === 0) sun.shadow.needsUpdate = true; } composer.readBuffer = bild2; composer.writeBuffer = bild1; mal.f.e.value = renderer.toneMappingExposure / .6; mal.m.t.value = t % 60; composer.render();
      if (adaptive) { const now = performance.now(); // Median statt Mittel: einzelne Hänger beim Laden zählen nicht. Wird es dauerhaft leicht, geht die Schärfe wieder hoch
        if (last && now - last < 400) { zeiten.push(now - last); acc += now - last; if (zeiten.length >= 40 && acc > 1800) { const m = zeiten.sort((a, b) => a - b)[zeiten.length >> 1]; zeiten.length = acc = 0; if (++ruhe > 2) { if (m > grenze && level < 4) { pech[level]++; setLevel(level + (m > grenze * 2 && level < 3 ? 2 : 1)); ruhe = 0; } else if (m < grenze * .62 && level > 0 && pech[level - 1] < 2 && ruhe > 5) { setLevel(level - 1); ruhe = 0; } } } } last = now; }
    }
  };
}
export { RU, REFL_LAYER };
export * from './realism.js';
