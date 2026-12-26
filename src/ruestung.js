// Oberfläche der geschmiedeten Rüstungen (blender/figuren.py): Stahl, Bronze, Leder, Tuch, Fell, Lack aus Punktfarben,
// dazu gebürstetes Metall, blank gescheuerte Kanten, Schmutz in den Fugen und Nähte aus der Lage auf der Platte (Attribut pl)
import * as THREE from 'three';
import { tex } from './stoff.js';
import { noiseTex } from './kit/realism.js';

export const BLITZ = `if(!(dot(outgoingLight,outgoingLight)<900.))outgoingLight=vec3(.12);outgoingLight=max(outgoingLight,vec3(0.));
if(uBlitz>.004&&uBlitz<1.5){float lk=dot(normal,normalize(vec3(-.45,.5,.62)));float hl=smoothstep(.6,.68,lk+(dot(diffuseColor.rgb,vec3(.33))-.12)*1.1);outgoingLight=mix(outgoingLight,mix(vec3(.004),vec3(1.25,1.2,1.12),hl),uBlitz);}
#include <opaque_fragment>
gl_FragColor.a=uBlitz>1.5?.25:.5;`;
/** gross: Riesen sind im Menschenmaß gebaut und hochgerechnet; Muster und Körnung werden dafür feiner */
export function ruestStoff(name, blitz, ton, wehen, silber, gross = 1, feder = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 1.6, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uBlitz: blitz, uTon: ton, uWehen: wehen, uSilber: silber, sNoise: { value: noiseTex() }, sBN: { value: tex('blech_nr') }, sLN: { value: tex('leder_nr') }, sTN: { value: tex('rough_linen_nor_gl') } });
    sh.vertexShader = 'uniform vec4 uWehen;attribute vec3 farbe;attribute vec4 mt;attribute vec4 pl;varying vec3 vFa,vRu,vRn;varying vec4 vMt,vPl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFa=farbe*farbe;vMt=mt;vPl=pl;vRu=position/GROSS;vRn=normal;\n{float art=floor(mt.z*8.+.5),k=0.;if(art>1.5&&art<2.5)k=pow(clamp((GROSS>1.?1.2-vRu.y:(1.10-vRu.y))/(GROSS>1.?.9:.6),0.,1.),1.6);else if(art>2.5&&art<3.5)k=pl.w*pl.w*.42;if(k>0.){float ph=uWehen.w*2.6+vRu.x*7.+vRu.y*4.;transformed+=GROSS*k*(uWehen.xyz*(.85+.25*sin(ph*1.7))+vec3(sin(ph),0.,cos(ph*.83))*(.010+length(uWehen.xyz)*.13));}}');
    sh.fragmentShader = `uniform float uBlitz;uniform vec3 uTon;uniform float uSilber;uniform sampler2D sNoise,sBN,sLN,sTN;varying vec3 vFa,vRu,vRn;varying vec4 vMt,vPl;float rRau=.5,rMet=0.,rAo=1.,rGlut=0.,rArt=0.,rHaar=0.;
      #ifdef PANEEL
      float paneel(vec2 p,vec2 H,float z){vec2 a=abs(p),q=H-a;float m=min(q.x,q.y),r=0.,b=.0021;r-=1.-smoothstep(b*.5,b*1.3,abs(m-.0145));float y=H.y*(z-.5)*.9+(p.x>H.x*(z*.6-.3)?.012:0.);r-=(1.-smoothstep(b*.5,b*1.3,abs(p.y-y)))*step(.0145,m);r-=(1.-smoothstep(b*.4,b*1.2,abs(p.x-H.x*(z*.6-.3))))*step(abs(p.y-y-.0),.0125)*step(.0145,m);vec2 s=q-.0225;float l=length(s);if(H.x>.03&&H.y>.03){r+=smoothstep(.0042,.0034,l)*.8;r-=smoothstep(.0009,.0004,abs(s.x+s.y*(z-.5)))*step(l,.0032)*1.4;}vec2 v=p-vec2(H.x*(.35-z*.7),y-.021);if(z>.42&&H.y>.05&&abs(v.x)<.015&&abs(v.y)<.0105&&m>.018)r-=step(.45,fract(v.y*240.+.2));return r;}
      #endif
      vec3 rAuge=vec3(0.);vec2 rNei=vec2(0.),rUv;
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {float art=floor(vMt.z*8.+.5);rArt=art;rAo=vMt.w;rRau=vMt.y;rMet=vMt.x;vec3 c=clamp(vFa,0.,4.);   // am Rand hauchdünner Dreiecke laufen die Werte über
       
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
         #ifdef PANEEL   // Lackierte Kampfplatten: Fugen, Schrauben, Lüfter, abgeplatzter Lack bis aufs Blech
         if(vMt.x<.5&&pla&&min(vPl.z,vPl.w)>.012){vec2 P=vPl.xy,H=vPl.zw;float z=fract(sin(dot(floor(H*900.),vec2(12.98,78.23)))*43758.5),px=length(fwidth(P)),si=1.-smoothstep(.0008,.0040,px);
          vec2 e=vec2(.0008,0.);float h0=paneel(P,H,z);rNei-=vec2(paneel(P+e.xy,H,z)-h0,paneel(P+e.yx,H,z)-h0)/e.x*.0011*si;
          float ti=clamp(-h0,0.,1.);c*=1.-ti*.72*si;c*=mix(1.,.86+.2*step(.5,fract(z*7.)),step(H.y*(z-.5)*.9,P.y));
          vec2 wr=(vec2(texture2D(sNoise,rUv*27.).r,texture2D(sNoise,rUv*27.+.41).r)-.5)*.010;float ab1=texture2D(sNoise,rUv*2.3+wr*2.+z).r*.42+texture2D(sNoise,rUv*7.1+wr*6.).r*.30+texture2D(sNoise,rUv*31.).r*.22+texture2D(sNoise,rUv*83.).r*.12+(1.-smoothstep(0.,.016,d))*.17+ti*.04-.045,l1=smoothstep(.735,.75,ab1),l2=smoothstep(.765,.78,ab1),kt=smoothstep(.715,.735,ab1)*(1.-l1);
          c=mix(c,vec3(.23,.19,.16)*(.7+f*.6),l1);c=mix(c,vec3(.17,.17,.175),l2);rRau=mix(rRau,.75,l1);rRau=mix(rRau,.34,l2);rMet=max(rMet,l2*.9);c*=1.+kt*.35;
          float la=texture2D(sNoise,vec2(P.x*13.+z*5.,P.y*.8+z)).r;c=mix(c,vec3(.10,.070,.046),smoothstep(.50,.78,la)*.42*smoothstep(-.2,1.,P.y/H.y*-.5+.6));}
         #endif
       }else if(art<1.5){   // Leder mit Naht
         rNei=(texture2D(sLN,rUv*7.+.3).rg-.5)*1.1;c*=.62+g*.75;float ab=1.-smoothstep(0.,.006,d);c=mix(c,c*2.1+.02,ab*.6*f);
         float na=pla?smoothstep(.0014,.0006,abs(d-.0065))*step(.35,fract((vPl.z-abs(vPl.x)<vPl.w-abs(vPl.y)?vPl.y:vPl.x)*110.)):0.;c=mix(c,vec3(.42,.32,.2),na*.8);rRau+=(f-.5)*.25;c*=.45+.55*rAo;
       }else if(art<2.5){   // Tuch
         rNei=(texture2D(sTN,rUv*9.).rg-.5)*1.2;float sa=smoothstep(.5,.95,1.-(vRu.y-.5)/.62)*.7+smoothstep(.45,.8,g)*.35;c*=.72+f*.5;c=mix(c,vec3(.20,.145,.10),clamp(sa*.55,0.,.75));c*=.4+.6*rAo;
       }else if(art<3.5&&vPl.z>.0095){   // Haarkarten: quer in Strähnen aufgefasert, Spitzen laufen einzeln aus
         float q=(vPl.z-.01)/.9*2.-1.,u=vPl.w,h1=texture2D(sNoise,vec2(rUv.x*24.,rUv.y*.35)).r,h2=texture2D(sNoise,vec2(rUv.x*62.+.3,rUv.y*.5)).r,h3=texture2D(sNoise,vec2(rUv.x*150.+.7,rUv.y*.9)).r,h=h1*.30+h2*.42+h3*.28,px=length(fwidth(rUv.x))*30.;
         float rand=max(max(smoothstep(.30,1.,abs(q))*.66,smoothstep(.40,1.,u)*1.04),smoothstep(.12,.75,u)*.40*smoothstep(1.6,.5,px));if(mix(.5,smoothstep(.36,.64,h),smoothstep(1.7,.5,px))<rand*mix(.72,1.,smoothstep(1.7,.5,px)))discard;
         c*=.42+smoothstep(.36,.64,h)*.86;c=mix(c,vec3(.80,.86,.95)*(dot(c,vec3(.3,.59,.11))*1.5+.02),uSilber);rNei=vec2((h-.5)*1.2,0.)*smoothstep(1.4,.3,px);rHaar=.6+h*.8;c*=.30+.70*rAo;
       }else if(art<3.5){   // Fell
         float h=texture2D(sNoise,vec2(rUv.x*(pla?13.:9.)+g*.2,rUv.y*.9)).r;c*=(.38+h*1.15)*1.75;if(vRu.y>1.7){float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(.80,.86,.95)*(l*3.4+.02),uSilber);}rNei=vec2((h-.5)*1.6,0.);c*=.4+.6*rAo;
       }else if(art<4.5){   // Anzug, Kettengeflecht
         vec2 q=rUv*vec2(170.,190.);q.x+=mod(floor(q.y),2.)*.5;vec2 r=fract(q)-.5;float px=length(fwidth(q));rNei=r*1.5*smoothstep(.9,.25,px);c*=mix(.8,1.25-dot(r,r)*3.,smoothstep(.9,.25,px));c*=.35+.65*rAo;
       }else if(art<5.5){rGlut=1.;}
       else if(art>7.5){   // Auge: Iris mit Strahlen, Schlitz, dunkler Rand
         float l=length(vPl.xy),w=atan(vPl.y,vPl.x);float st=texture2D(sNoise,vec2(w*.9,l*.35)).r;c=mix(vec3(.36,.16,.02),vec3(.70,.42,.09),smoothstep(.55,.25,l)*.8+st*.35)*(.55+st*.9);
         c*=smoothstep(.70,.56,l);c=mix(c,vec3(.10,.07,.05),smoothstep(.66,.74,l)*.8);c*=smoothstep(.20,.255,length(vPl.xy*vec2(1.25,1.)));if(vPl.z<.5)c=vec3(.03);rAuge=c*smoothstep(.72,.55,l);rRau=.07;rMet=0.;
       }else if(art>6.5){   // kurzes Fell in Wuchsrichtung
         bool gs=dot(vPl.xy,vPl.xy)>1e-6;vec2 fu=gs?vPl.xy:vec2(vRu.x*1.6+vRu.z,vRu.y*2.);   // Wuchsrichtung: strahlt von der Nase nach hinten
         float h=texture2D(sNoise,fu*vec2(9.,1.1)).r,h2=texture2D(sNoise,fu*vec2(31.,3.3)).r,fh=h*.35+h2*.65;c*=.80+smoothstep(.2,.8,fh)*.40;
         if(vPl.w>.01){vec2 z=fu*vec2(330.,130.);z.x+=(texture2D(sNoise,fu*vec2(5.,7.)).r-.5)*5.;z.y+=mod(floor(z.x),2.)*.5;vec2 i=floor(z),r=fract(z)-.5;float ha=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453),px=max(fwidth(z.x),fwidth(z.y)),fein=smoothstep(1.5,.6,px),H=.45+.55*ha;r-=(vec2(ha,fract(ha*17.3))-.5)*.4;
           if(mix(vPl.w>.5?1.:0.,step(H,vPl.w)+step(.50*(1.-vPl.w/H*.75),length(r*vec2(1.,.8))),fein)>.5)discard;c*=.86+.30*fract(ha*7.7);rNei=r*vec2(1.1,.3)*fein;}c*=.86+g*.28;c=mix(c,vec3(.80,.86,.95)*(dot(c,vec3(.3,.59,.11))*1.2+.02),uSilber*.55);c*=.34+.66*rAo;
       }
       else {c*=.8+g*.4;rRau+=smoothstep(.55,.8,f)*.10+smoothstep(.6,.85,s)*.12;}
       // Staub der Wüste auf Schienbeinen und allem, was nach oben zeigt
       #ifdef FEDER
       float st=0.;
       #else
       float st=(1.-smoothstep(.0,.55,vRu.y))*(GROSS>1.?.16:DUST)*smoothstep(.3,.7,g*.6+f*.4)+max(vRn.y,0.)*.10*g;
       #endif
       st=clamp(st,0.,.8);if(art<4.5||art>5.5){c=mix(c,vec3(.36,.255,.165),st);rRau=mix(rRau,.95,st);rMet*=1.-st*.8;}
       #ifdef FEDER   // Klingenfeder: schräge Rippen zu beiden Seiten des Kiels
         {float w=(abs(vPl.x)*4.5+vPl.y)*30.,fw=1.-smoothstep(.25,.6,fwidth(w));float ri=abs(fract(w)-.5)*2.;c*=mix(1.,.90+.13*smoothstep(.0,.35,ri),fw);rNei.y+=(fract(w)-.5)*.22*fw;c*=.62+.38*smoothstep(-.5,-.15,vPl.y);}
         #endif
         diffuseColor.rgb*=c*(art>2.5&&art<3.5||art>6.5?vec3(1.):uTon);rRau=clamp(rRau,.06,1.);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rRau;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=rMet;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(!(dot(normal,normal)>.25))normal=normalize(vViewPosition);
      {vec3 dp1=dFdx(-vViewPosition),dp2=dFdy(-vViewPosition);vec2 du1=dFdx(rUv),du2=dFdy(rUv);vec3 q1=cross(dp2,normal),q0=cross(normal,dp1);vec3 T=q1*du1.x+q0*du2.x,B=q1*du1.y+q0*du2.y;float dt=max(dot(T,T),dot(B,B));if(dt>0.)normal=normalize(normal+(T*rNei.x+B*rNei.y)*inversesqrt(dt));}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vFa*uTon*rGlut*3.2+rAuge*(.22+uSilber*3.5);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=rAo;reflectedLight.indirectSpecular*=mix(rAo*rAo,rAo,.4);reflectedLight.directSpecular*=smoothstep(.0,.55,rAo);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.25));
      #ifdef FEDER
      reflectedLight.directSpecular*=.5;
      #endif
      {float kl=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.5);reflectedLight.indirectDiffuse+=vec3(.46,.53,.64)*kl*(.07+diffuseColor.rgb*.8)*(rArt>1.5&&rArt<3.5?2.2:1.);
      #if NUM_DIR_LIGHTS>0
      if(rHaar>0.){vec3 hH=normalize(directionalLights[0].direction+normalize(vViewPosition));float sn=saturate(dot(normal,hH)+(rHaar-1.)*.16),li=saturate(dot(normal,directionalLights[0].direction)*.6+.4);   // Glanzband quer über die Strähnen, Gegenlicht scheint durch
        reflectedLight.directSpecular+=directionalLights[0].color*li*rHaar*(pow(sn,46.)*vec3(.06,.054,.044)+pow(sn,12.)*diffuseColor.rgb*.09)*smoothstep(.1,.7,rAo);reflectedLight.directDiffuse=min(reflectedLight.directDiffuse,vec3(.62));reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*pow(saturate(dot(-normalize(vViewPosition),directionalLights[0].direction)),4.)*.22*rAo;}
      #endif
      }`)
      .replace('#include <opaque_fragment>', BLITZ);
  };
  m.defines = { ...m.defines, NAH: '', DUST: name === 'legion' ? '.20' : '.34', GROSS: gross.toFixed(3), FEIN: gross > 1 ? '2.6' : '1.', ...(gross > 1 && { RIESE: 1 }), ...(feder && { FEDER: 1 }), ...(name === 'legion' && { PANEEL: 1 }) }; m.customProgramCacheKey = () => 'ruest' + (gross > 1) + feder + (name === 'legion'); return m;
}
