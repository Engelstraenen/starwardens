// Materialien nach Bibel: geschwärzter Stahl, matter Rost, Felsgrau, Eisenbraun, grobe Stoffe
import * as THREE from 'three';
import { chain, noiseTex } from './kit/realism.js';

const L = new THREE.TextureLoader(), cache = {};
export const manager = THREE.DefaultLoadingManager;
export function tex(name, srgb = false) {
  if (cache[name]) return cache[name];
  const t = L.load(`assets/tex/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return cache[name] = t;
}

const VARY = 'varying vec3 sP;varying vec3 sN;\n';
const VMAIN = lokal => `#include <project_vertex>
  {vec4 q=vec4(${lokal ? 'position' : 'transformed'},1.);vec3 nn=${lokal ? 'normal' : 'objectNormal'};
  #ifdef USE_INSTANCING
  ${lokal ? '' : 'q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;'}
  #endif
  ${lokal ? '' : 'q=modelMatrix*q;nn=mat3(modelMatrix)*nn;'}sP=q.xyz;sN=nn;}`;
const BUMP = `vec3 sBump(vec3 P,vec3 n,float h){vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g+1e-9);}`;

/** Metall mit Patina: Grundfarbe, Rostnester, blanke Kanten, Laufspuren. lokal=true für bewegte Teile */
export function patina({ farbe = 0x3a3836, rost = 0x5a3a26, menge = .5, rau = .62, metall = .75, mass = 1, lokal = false, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: farbe, metalness: metall, roughness: rau, ...o }), r = new THREE.Color(rost);
  return chain(m, ['pat', rost, menge, mass, lokal].join(), sh => {
    sh.uniforms.sNoise = { value: noiseTex() };
    sh.vertexShader = VARY + sh.vertexShader.replace('#include <project_vertex>', VMAIN(lokal));
    sh.fragmentShader = `uniform sampler2D sNoise;${VARY}${BUMP}
      vec4 tri(vec3 p,vec3 n){vec3 b=pow(abs(n),vec3(4.));b/=b.x+b.y+b.z+1e-5;return texture2D(sNoise,p.zy)*b.x+texture2D(sNoise,p.xz)*b.y+texture2D(sNoise,p.xy)*b.z;}\n` +
      sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 q=sP*${mass.toFixed(3)},gn=normalize(sN);vec4 a=tri(q*.13,gn),b=tri(q*.71,gn),c=tri(vec3(q.x*1.9,q.y*.17,q.z*1.9),gn);
       float ro=smoothstep(${(.86 - menge * .55).toFixed(3)},${(1.05 - menge * .42).toFixed(3)},a.r*.55+b.r*.45+(c.r-.5)*.35);
       diffuseColor.rgb*=.7+b.r*.6;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${r.r.toFixed(4)},${r.g.toFixed(4)},${r.b.toFixed(4)})*(.45+b.r*1.1),ro*.92);
       metalnessFactor*=1.-ro*.85;roughnessFactor=clamp(mix(roughnessFactor+(b.r-.5)*.35,.95,ro),.12,1.);
       normal=sBump(-vViewPosition,normal,(b.r*.02+b.a*.0015)*${(1 / mass).toFixed(3)}+ro*.012);}`);
  });
}

/** Grober Stoff, beidseitig, Falten kommen aus der Geometrie */
export function stoff(farbe, o = {}) {
  const n = tex('rough_linen_nor_gl'), d = tex('rough_linen_diff', true);
  return new THREE.MeshStandardMaterial({ color: farbe, map: d, normalMap: n, roughness: .95, side: THREE.DoubleSide, ...o });
}

/** Fels und Boden in einem: Schichten nach Höhe, Sand auf Flächen, Fels triplanar */
export function khepriBoden(o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, ...o });
  return chain(m, 'khepri', sh => {
    Object.assign(sh.uniforms, { sNoise: { value: noiseTex() }, sD: { value: tex('mossy_rock_diff') }, sNor: { value: tex('mossy_rock_nor_gl') } });
    sh.vertexShader = VARY + sh.vertexShader.replace('#include <project_vertex>', VMAIN(false));
    sh.fragmentShader = `uniform sampler2D sNoise,sD,sNor;${VARY}${BUMP}
      vec3 T(sampler2D t,vec3 p,vec3 b){return texture2D(t,p.zy).rgb*b.x+texture2D(t,p.xz).rgb*b.y+texture2D(t,p.xy).rgb*b.z;}\n` +
      sh.fragmentShader.replace('#include <normal_fragment_maps>', `
      {vec3 gn=normalize(sN),b=pow(abs(gn),vec3(5.));b/=b.x+b.y+b.z;
       float n0=texture2D(sNoise,sP.xz*.006).r,n1=texture2D(sNoise,(sP.xz+sP.y*.7)*.031).r,n2=T(sNoise,sP*.19,b).r,n3=T(sNoise,sP*.9,b).r;
       float g1=dot(T(sD,sP*.085,b),vec3(.33)),g2=dot(T(sD,sP*.42,b),vec3(.33));
       float flach=smoothstep(.62,.86,gn.y+(n2-.5)*.22);
       float y=sP.y+(n1-.5)*7.+(n2-.5)*1.6,s1=texture2D(sNoise,vec2(y*.021,.3)).r,s2=texture2D(sNoise,vec2(y*.11,.7)).r;
       vec3 fels=mix(vec3(.092,.062,.049),vec3(.255,.172,.130),s1);fels=mix(fels,vec3(.205,.192,.182),smoothstep(.55,.85,s2)*.65);fels*=.35+g1*1.5+g2*.75;
       vec2 qx=vec2(sP.x+sP.z*.6,sP.z-sP.x*.35);float streif=texture2D(sNoise,qx*.017+vec2(sP.y*.0009,n1*.05)).r*.6+texture2D(sNoise,qx*.061+sP.y*.0031).r*.4;fels*=mix(1.12,.6,smoothstep(.4,.72,streif)*(1.-flach));
       float ri=abs(n2-.5)*2.;fels*=mix(.55,1.,smoothstep(.02,.16,ri));
       vec3 sand=mix(vec3(.165,.112,.083),vec3(.275,.208,.162),n0*.6+n1*.4)*(.72+n3*.35+g2*.35);
       sand=mix(sand,vec3(.10,.07,.052),smoothstep(.58,.8,n1)*.55);
       diffuseColor.rgb=mix(fels,sand,flach);roughnessFactor=mix(.86,.97,flach);
       vec3 t=T(sNor,sP*.21,b)*2.-1.,t2=T(sNor,sP*.063,b)*2.-1.;vec3 w=normalize(gn+(vec3(t.x,0.,t.y)*b.y+vec3(0.,t.y,t.x)*b.x+vec3(t.x,t.y,0.)*b.z)*mix(1.5,.45,flach)+(vec3(t2.x,0.,t2.y)*b.y+vec3(0.,t2.y,t2.x)*b.x+vec3(t2.x,t2.y,0.)*b.z)*mix(1.6,.3,flach));
       normal=normalize((viewMatrix*vec4(w,0.)).xyz);
       float nah=1.-smoothstep(10.,45.,length(vViewPosition));if(nah>0.)normal=sBump(-vViewPosition,normal,(n3*.05+g2*.05)*nah);}`);
  });
}
