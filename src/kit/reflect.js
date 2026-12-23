// Planare Echtzeit-Spiegelung (Boden y=0): eine gespiegelte Kamera rendert die Szene in niedriger Auflösung,
// Pfützen und Bäche lesen dieses Bild projektiv aus. Objekte auf Ebene 1 (Pfützen/Wasser selbst) werden nicht gespiegelt.
import * as THREE from 'three';

export const REFL_LAYER = 1;
// gemeinsame Uniforms: Materialien können sie schon vor dem Anlegen der Spiegelung benutzen
export const RU = { rTex: { value: null }, rMat: { value: new THREE.Matrix4() }, rOn: { value: 0 }, rT: { value: 0 } };

export function makeReflection(renderer, scene, camera, { scale = .5, planeY = 0 } = {}) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 });
  const rc = new THREE.PerspectiveCamera(); rc.layers.set(0);
  const mat = RU.rMat, tex = RU.rTex, on = RU.rOn; tex.value = rt.texture; on.value = 1;
  const N = new THREE.Vector3(0, 1, 0), P = new THREE.Plane(N, -planeY), v = new THREE.Vector3(), t = new THREE.Vector3(), q = new THREE.Vector4(), clip = new THREE.Vector4();
  const sz = new THREE.Vector2();
  let enabled = true, frame = 0;
  function resize() { renderer.getDrawingBufferSize(sz); rt.setSize(Math.max(64, sz.x * scale | 0), Math.max(64, sz.y * scale | 0)); }
  resize(); addEventListener('resize', resize);
  return {
    uniforms: RU,
    get enabled() { return enabled; }, set enabled(b) { enabled = b; on.value = b ? 1 : 0; },
    setScale(s) { scale = s; resize(); },
    update() {
      if (!enabled) return;
      frame++;
      camera.updateMatrixWorld();
      // gespiegelte Kamera
      rc.position.copy(camera.position); rc.position.y = 2 * planeY - camera.position.y;
      camera.getWorldDirection(v); t.copy(camera.position).add(v); t.y = 2 * planeY - t.y;
      rc.up.set(0, 1, 0).applyQuaternion(camera.quaternion); rc.up.y = -rc.up.y;
      rc.lookAt(t); rc.far = Math.min(camera.far, 90); rc.near = camera.near; rc.fov = camera.fov; rc.aspect = camera.aspect;
      rc.updateProjectionMatrix(); rc.updateMatrixWorld(); rc.matrixWorldInverse.copy(rc.matrixWorld).invert();
      // Texturmatrix
      mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
      // schräge Near-Plane: alles unter dem Boden wird weggeschnitten (kein Shader-Neubau nötig)
      const pl = P.clone().applyMatrix4(rc.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      const pm = rc.projectionMatrix.elements;
      q.x = (Math.sign(clip.x) + pm[8]) / pm[0]; q.y = (Math.sign(clip.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
      clip.multiplyScalar(2 / clip.dot(q));
      pm[2] = clip.x; pm[6] = clip.y; pm[10] = clip.z + 1; pm[14] = clip.w;
      // rendern (ohne Schatten-Neuberechnung)
      const old = renderer.getRenderTarget(), su = renderer.shadowMap.autoUpdate, xr = renderer.xr.enabled;
      renderer.shadowMap.autoUpdate = false; renderer.xr.enabled = false;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, rc);
      renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = su; renderer.xr.enabled = xr;
    }
  };
}

// GLSL-Bausteine für Materialien, die die Spiegelung lesen
export const REFL_VS = 'uniform mat4 rMat;varying vec4 vRefl;varying vec3 vWP;';
export const REFL_VS_MAIN = 'vec4 wp=modelMatrix*vec4(position,1.);vWP=wp.xyz;vRefl=rMat*wp;';
export const REFL_FS = 'uniform sampler2D rTex;uniform float rOn;varying vec4 vRefl;varying vec3 vWP;' +
  'vec3 reflAt(vec2 off){vec4 c=vRefl;c.xy+=off*c.w;return texture2DProj(rTex,c).rgb*rOn;}';
