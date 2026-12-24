// Oberfläche der geschmiedeten Rüstungen (blender/figuren.py): Stahl, Bronze, Leder, Tuch, Fell, Lack aus Punktfarben,
// dazu gebürstetes Metall, blank gescheuerte Kanten, Schmutz in den Fugen und Nähte aus der Lage auf der Platte (Attribut pl)
import * as THREE from 'three';
import { tex } from './stoff.js';
import { noiseTex } from './kit/realism.js';

export const BLITZ = `if(uBlitz>.004&&uBlitz<1.5){float lk=dot(normal,normalize(vec3(-.45,.5,.62)));float hl=smoothstep(.6,.68,lk+(dot(diffuseColor.rgb,vec3(.33))-.12)*1.1);outgoingLight=mix(outgoingLight,mix(vec3(.004),vec3(1.25,1.2,1.12),hl),uBlitz);}
#include <opaque_fragment>
gl_FragColor.a=uBlitz>1.5?.25:.5;`;
/** gross: Riesen sind im Menschenmaß gebaut und hochgerechnet; Muster und Körnung werden dafür feiner */
export function ruestStoff(name, blitz, ton, wehen, silber, gross = 1) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1.6, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uBlitz: blitz, uTon: ton, uWehen: wehen, uSilber: silber, sNoise: { value: noiseTex() }, sBN: { value: tex('blech_nr') }, sLN: { value: tex('leder_nr') }, sTN: { value: tex('rough_linen_nor_gl') } });
    sh.vertexShader = 'uniform vec4 uWehen;attribute vec3 farbe;attribute vec4 mt;attribute vec4 pl;varying vec3 vFa,vRu,vRn;varying vec4 vMt,vPl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFa=farbe*farbe;vMt=mt;vPl=pl;vRu=position/GROSS;vRn=normal;\n{float art=floor(mt.z*8.+.5),k=0.;if(art>1.5&&art<2.5)k=pow(clamp((GROSS>1.?1.2-vRu.y:(1.10-vRu.y))/(GROSS>1.?.9:.6),0.,1.),1.6);else if(art>2.5&&art<3.5)k=pl.w*pl.w*.42;if(k>0.){float ph=uWehen.w*2.6+vRu.x*7.+vRu.y*4.;transformed+=GROSS*k*(uWehen.xyz*(.85+.25*sin(ph*1.7))+vec3(sin(ph),0.,cos(ph*.83))*(.010+length(uWehen.xyz)*.13));}}');
    sh.fragmentShader = `uniform float uBlitz;uniform vec3 uTon;uniform float uSilber;uniform sampler2D sNoise,sBN,sLN,sTN;varying vec3 vFa,vRu,vRn;varying vec4 vMt,vPl;float rRau=.5,rMet=0.,rAo=1.,rGlut=0.,rArt=0.;vec2 rNei=vec2(0.),rUv;
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {float art=floor(vMt.z*8.+.5);rArt=art;rAo=vMt.w;rRau=vMt.y;rMet=vMt.x;vec3 c=vFa;
       vec3 an=abs(vRn);bool pla=vPl.z>.0005;rUv=pla?vPl.xy:(an.x>an.z?vec2(vRu.z,vRu.y):vec2(vRu.x,vRu.y));
       vec2 vr=rUv+vec2(vRu.y*.7,vRu.x+vRu.z*.6);rUv*=FEIN;float g=texture2D(sNoise,vr*.9).r,f=texture2D(sNoise,vr*4.3).r,s=texture2D(sNoise,vec2(rUv.x*7.,rUv.y*.6)+g*.02).r;
       float d=pla?min(vPl.z-abs(vPl.x),vPl.w-abs(vPl.y)):.05,fuge=1.-smoothstep(.25,.85,rAo);
       if(art<.5){   // Metall
         float ab=(1.-smoothstep(.0,.0045+g*.007,d))*smoothstep(.28,.62,f*.5+g*.5)*smoothstep(.35,.75,rAo);
         rNei=(texture2D(sBN,rUv*2.6+vRu.yx*.13).rg-.5)*.55+(texture2D(sBN,rUv*9.).rg-.5)*.28;
         c*=.74+g*.42;c=mix(c,vec3(.62,.60,.57)*.95+c*.3,ab*.72);rRau+=(g-.5)*.24+(s-.5)*.16-ab*.12;
         if(vMt.x<.5){float kr=smoothstep(.66,.74,texture2D(sNoise,rUv*vec2(3.1,11.)+g*.3).r)*smoothstep(.5,.75,g);c*=.80+f*.28;c=mix(c,vec3(.13,.115,.10),max(kr*.35,ab*.75)+smoothstep(.55,.95,f*.5+g*.55)*.22);}
         float sm=clamp(fuge*1.15+smoothstep(.62,.8,g)*.16,0.,1.);c=mix(c,vec3(.050,.036,.026),sm*.8);rRau=mix(rRau,.9,sm*.8);rMet*=1.-sm*.75;
         #ifdef RIESE   // Riesen: Rostflecken, Laufspuren von oben nach unten, Ölschmiere
         float rl=texture2D(sNoise,vec2((vRu.x+vRu.z)*9.,vRu.y*.7)).r,fr=texture2D(sNoise,rUv*2.3+.6).r,ro=smoothstep(.60,.80,texture2D(sNoise,vr*.35+.2).r*.42+fr*.36+f*.16+fuge*.30);c=mix(c,mix(vec3(.17,.062,.028),vec3(.30,.13,.055),f)*(.5+.8*s),ro*.62);rRau=mix(rRau,.88,ro*.8);rMet*=1.-ro*.75;c*=1.-smoothstep(.55,.8,rl)*.26*smoothstep(.4,.6,g);rNei+=(vec2(texture2D(sNoise,rUv*3.1).r,texture2D(sNoise,rUv*3.1+.37).r)-.5)*.5*(.3+ro);
         #endif
       }else if(art<1.5){   // Leder mit Naht
         rNei=(texture2D(sLN,rUv*7.+.3).rg-.5)*1.1;c*=.62+g*.75;float ab=1.-smoothstep(0.,.006,d);c=mix(c,c*2.1+.02,ab*.6*f);
         float na=pla?smoothstep(.0014,.0006,abs(d-.0065))*step(.35,fract((vPl.z-abs(vPl.x)<vPl.w-abs(vPl.y)?vPl.y:vPl.x)*110.)):0.;c=mix(c,vec3(.42,.32,.2),na*.8);rRau+=(f-.5)*.25;c*=.45+.55*rAo;
       }else if(art<2.5){   // Tuch
         rNei=(texture2D(sTN,rUv*9.).rg-.5)*1.2;float sa=smoothstep(.5,.95,1.-(vRu.y-.5)/.62)*.7+smoothstep(.45,.8,g)*.35;c*=.72+f*.5;c=mix(c,vec3(.20,.145,.10),clamp(sa*.55,0.,.75));c*=.4+.6*rAo;
       }else if(art<3.5){   // Fell
         float h=texture2D(sNoise,vec2(rUv.x*(pla?13.:9.)+g*.2,rUv.y*.9)).r;c*=(.38+h*1.15)*1.75;if(vRu.y>1.7){float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(.80,.86,.95)*(l*3.4+.02),uSilber);}rNei=vec2((h-.5)*1.6,0.);c*=.4+.6*rAo;
       }else if(art<4.5){   // Anzug, Kettengeflecht
         vec2 q=rUv*vec2(95.,110.);q.x+=mod(floor(q.y),2.)*.5;vec2 r=fract(q)-.5;float px=length(fwidth(q));rNei=r*1.5*smoothstep(.9,.25,px);c*=mix(.8,1.25-dot(r,r)*3.,smoothstep(.9,.25,px));c*=.35+.65*rAo;
       }else if(art<5.5){rGlut=1.;}
       else {c*=.8+g*.4;rRau+=smoothstep(.55,.8,f)*.10+smoothstep(.6,.85,s)*.12;}
       // Staub der Wüste auf Schienbeinen und allem, was nach oben zeigt
       float st=(1.-smoothstep(.0,.55,vRu.y))*(GROSS>1.?.16:.34)*smoothstep(.3,.7,g*.6+f*.4)+max(vRn.y,0.)*.10*g;if(art<4.5||art>5.5){c=mix(c,vec3(.36,.255,.165),st);rRau=mix(rRau,.95,st);rMet*=1.-st*.8;}
       diffuseColor.rgb*=c*uTon;rRau=clamp(rRau,.06,1.);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rRau;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=rMet;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);vec2 du1=dFdx(rUv),du2=dFdy(rUv);vec3 q1=cross(dp2,normal),q0=cross(normal,dp1);vec3 T=q1*du1.x+q0*du2.x,B=q1*du1.y+q0*du2.y;float dt=max(dot(T,T),dot(B,B));if(dt>0.)normal=normalize(normal+(T*rNei.x+B*rNei.y)*inversesqrt(dt));}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vFa*uTon*rGlut*3.2;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=rAo;reflectedLight.indirectSpecular*=mix(rAo*rAo,rAo,.4);reflectedLight.directSpecular*=smoothstep(.0,.55,rAo);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.25));{float kl=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.5);reflectedLight.indirectDiffuse+=vec3(.46,.53,.64)*kl*(.07+diffuseColor.rgb*.8)*(rArt>1.5&&rArt<3.5?2.2:1.);}`)
      .replace('#include <opaque_fragment>', BLITZ);
  };
  m.defines = { ...m.defines, NAH: '', GROSS: gross.toFixed(3), FEIN: gross > 1 ? '2.6' : '1.', ...(gross > 1 && { RIESE: 1 }) }; m.customProgramCacheKey = () => 'ruest' + (gross > 1); return m;
}
