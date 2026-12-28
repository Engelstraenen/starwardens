// Materialien nach Bibel: geschwärzter Stahl, matter Rost, Felsgrau, Eisenbraun, grobe Stoffe
import { alsFigur } from './gemalt.js';
import * as THREE from 'three';
import { chain, noiseTex } from './kit/realism.js';
import { NACHT, PFUETZE } from './wetter.js';

const L = new THREE.TextureLoader(), cache = {};
const HANDY = matchMedia('(pointer:coarse)').matches;
export const manager = THREE.DefaultLoadingManager;
export function tex(name, srgb = false) {
  if (cache[name]) return cache[name];
  const t = L.load(`assets/tex/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = HANDY ? 2 : 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return cache[name] = t;
}

const VARY = 'varying vec3 sP;varying vec3 sN;\n';
const VMAIN = lokal => `#include <project_vertex>
  {vec4 q=vec4(${lokal ? 'position' : 'transformed'},1.);vec3 nn=${lokal ? 'normal' : 'objectNormal'};
  #ifdef USE_INSTANCING
  ${lokal ? '' : 'q=instanceMatrix*q;nn=mat3(instanceMatrix)*nn;'}
  #endif
  ${lokal ? '' : 'q=modelMatrix*q;nn=mat3(modelMatrix)*nn;'}sP=q.xyz;sN=nn;
  #ifdef USE_INSTANCING_COLOR
  sP+=instanceColor*31.;   // jede Instanz bekommt eigene Flecken
  #endif
  }`;
// Reliefkarten tragen die Neigung in RG; von drei Seiten aufgetragen und zurück in den Raum gedreht
const RELIEF = `vec3 rel(vec2 a,vec2 b,vec2 c,vec3 w){return vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;}`;

/** Schattenhöhe der Felswände: unter diesem Wert liegt ein Punkt im Bergschatten. So bleibt die Ferne beschattet, auch wo die Schattenkarte endet */
export const BERG = { value: null };
const FERN = 'uniform sampler2D sBerg;float berg(vec3 p){return smoothstep(-1.6,1.6,p.y-texture2D(sBerg,(p.xz-vec2(-191.5,-501.5))/vec2(384.,564.)).r);}\n';
const fernschatten = t => t.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/, 'directLight.color*=berg(sP);directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap'));

/** Metall, Stein, Holz mit Patina: Rostnester, Kratzer, blanke Kanten, Laufspuren. lokal=true für bewegte Teile
 *  art: 'blech' (Platten mit Fugen und Nieten), 'quader' (Mauerwerk), 'bohle' (Bretter); wirkt auf Bauteile aus dem Baukasten (Attribut pl) */
export function patina({ farbe = 0x3a3836, rost = 0x5a3a26, menge = .5, rau = .62, metall = .75, mass = 1, lokal = false, figur = lokal, art = 'blech', ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: farbe, metalness: metall, roughness: rau, ...o }), r = new THREE.Color(rost), F = v => v.toFixed(4), stein = art === 'quader', holz = art === 'bohle';
  if (figur) alsFigur(m);
  return chain(m, ['pat', rost, menge, mass, lokal, art].join(), sh => {
    if (!lokal) { sh.uniforms.sBerg = BERG; sh.fragmentShader = FERN + fernschatten(sh.fragmentShader); }
    Object.assign(sh.uniforms, { nass: NACHT.an, nt: NACHT.t, sNoise: { value: noiseTex() }, sBC: { value: tex('blech_col') }, sBN: { value: tex(stein ? 'bruch_nr' : 'blech_nr') }, sRC: { value: tex('rostblech_col', true) } });
    sh.vertexShader = 'attribute vec4 pl;varying vec4 vPl;' + VARY + sh.vertexShader.replace('#include <project_vertex>', VMAIN(lokal) + '\nvPl=pl;');
    sh.fragmentShader = `uniform sampler2D sNoise,sBC,sBN,sRC;uniform float nass,nt;varying vec4 vPl;${VARY}${RELIEF}${PFUETZE}
      vec4 tri(sampler2D t,vec3 p,vec3 b){return texture2D(t,p.zy)*b.x+texture2D(t,p.xz)*b.y+texture2D(t,p.xy)*b.z;}
      float z1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85);}\n` +
      sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 q=sP*${mass.toFixed(3)},gn=normalize(sN),w=pow(abs(gn),vec3(6.));w/=w.x+w.y+w.z+1e-5;
       vec3 q1=q*${stein ? '.23' : '.31'},q2=q*${stein ? '.71' : '1.17'};
       vec4 a=tri(sNoise,q*.13,w),k=tri(sBC,q2,w),lf=texture2D(sNoise,vec2((q.x+q.z*.83)*1.3,q.y*.11));
       vec4 nx=texture2D(sBN,q1.zy),ny=texture2D(sBN,q1.xz),nz=texture2D(sBN,q1.xy),mx=texture2D(sBN,q2.zy),my=texture2D(sBN,q2.xz),mz=texture2D(sBN,q2.xy);
       float rn=(nx.b*w.x+ny.b*w.y+nz.b*w.z)*.6+(mx.b*w.x+my.b*w.y+mz.b*w.z)*.4;
       // Platten: Fugen, Nietreihen, Kanten; vPl = Lage auf der Fläche und halbe Ausdehnung in Metern
       vec2 fu=vec2(0.);float kante=0.,tief=0.,ecke=0.,ton=0.;
       if(vPl.z>0.){vec2 H=vPl.zw,P=vPl.xy;
        ${stein ? 'vec2 Z=vec2(1.7,.82);float rh=floor((P.y+H.y)/Z.y);P.x+=mod(rh,2.)*.85;' : holz ? 'vec2 Z=H.x>H.y?vec2(3.1,.3):vec2(.3,3.1);' : 'vec2 Z=2.*H/max(vec2(1.),floor(2.*H/1.55+.35));'}
        vec2 c=(P+H)/Z,id=floor(c),f=(fract(c)-.5)*Z,ad=Z*.5-abs(f);float px=fwidth(P.x)+fwidth(P.y);
        float n0=(a.r-.5)*.05,d=min(ad.x,ad.y),dr=min(H.x-abs(vPl.x),H.y-abs(vPl.y));ton=z1(id+floor(H*7.))-.5;
        float b=${stein ? '.028' : holz ? '.012' : '.009'},sicht=1.-smoothstep(b*1.5,b*7.,px);
        tief=(1.-smoothstep(b*.3,b+px,d+n0*${stein ? '.6' : '.06'}))*mix(.35,1.,sicht);
        float s=smoothstep(b*3.+px,b*.6,d)*sicht;fu=(ad.x<ad.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y)))*s*${stein ? '1.1' : '.8'};
        float kb=min(.05,min(H.x,H.y)*.3);kante=smoothstep(kb*(1.+a.r),.0,dr+n0*kb*20.)+smoothstep(kb,kb*.24,d)*.45*sicht;ecke=smoothstep(.55,.0,dr);
        ${stein || holz ? '' : `if(min(Z.x,Z.y)>.5){vec2 g=ad.x<ad.y?vec2(ad.x-.075,mod(f.y+Z.y*.5,.155)-.0775):vec2(mod(f.x+Z.x*.5,.155)-.0775,ad.y-.075);float R=length(g);if(R<.034){float v=smoothstep(.034,.02,R)*(1.-smoothstep(.01,.04,px));vec2 gg=(ad.x<ad.y?vec2(-sign(f.x)*g.x,g.y):vec2(g.x,-sign(f.y)*g.y))/max(R,.004);fu+=gg*v*smoothstep(.0,.02,R)*.95;kante=max(kante,v*.45);}tief=max(tief,smoothstep(.05,.03,R)*smoothstep(.02,.034,R)*.5*(1.-smoothstep(.01,.04,px)));}`}
       }
       float ro=smoothstep(${F(.92 - menge * .62)},${F(1.12 - menge * .5)},a.r*.42+rn*.5+(lf.r-.5)*.34+ecke*.13+tief*.2);
       diffuseColor.rgb*=(.72+k.r*.42+a.r*.16)*(1.+ton*${stein ? '.42' : holz ? '.55' : '.22'});
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${F(r.r)},${F(r.g)},${F(r.b)})*(.35+k.b*1.1+(rn-.5)*.5)${stein || holz ? '' : '*mix(vec3(1.),tri(sRC,q*.42,w).rgb*vec3(8.,11.,13.),.55)'},ro*.94);
       float bl=clamp(kante*(.35+k.r*.9)+k.g*.55*(1.-ro),0.,1.)*${stein ? '.4' : holz ? '.3' : '(1.-ro*.45)'};
       diffuseColor.rgb=mix(diffuseColor.rgb,${stein || holz ? 'diffuseColor.rgb*1.7+.02' : 'vec3(.42,.39,.355)'},bl*.75);diffuseColor.rgb*=1.-tief*.8;
       ${lokal ? '' : 'float sta=smoothstep(.55,.95,gn.y+(a.r-.5)*.4)*.62;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.205,.142)*(.7+k.b*.5),sta);ro=max(ro,sta);'}
       metalnessFactor=mix(metalnessFactor*(1.-ro*.88),${stein || holz ? '0.' : '.95'},bl*.7);roughnessFactor=clamp(mix(roughnessFactor+(k.b-.5)*.5+(k.r-.5)*.18,.94,ro)-bl*.22,.14,1.);
       vec3 rl=rel(nx.rg*2.-1.,ny.rg*2.-1.,nz.rg*2.-1.,w)*${stein ? '1.3' : '.75'}+rel(mx.rg*2.-1.,my.rg*2.-1.,mz.rg*2.-1.,w)*${stein ? '.9' : '.6'}*(.45+ro);
${lokal ? '' : `
       if(nass>0.){float hoch_=clamp(gn.y,0.,1.),pf=pfuetze(sNoise,sP.xz)*smoothstep(.93,.985,gn.y)*1.,la=texture2D(sNoise,vec2((sP.x+sP.z)*.31,sP.y*.05+nt*.05)).r;vec2 we=(texture2D(sNoise,sP.xz*.35+nt*vec2(.05,.09)).gb+texture2D(sNoise,sP.xz*.8-nt*vec2(.08,.04)).gb-1.004)*.16;
        diffuseColor.rgb*=mix(1.,mix(.66,.30,pf),nass);roughnessFactor=mix(roughnessFactor,mix(mix(.62-.25*la*(1.-hoch_),.40,hoch_),.10,pf),nass);rl=mix(rl,vec3(we.x,0.,we.y),pf*nass);fu*=1.-pf*nass*.8;}`}
       ${lokal ? '{vec3 X=dFdx(sP),Y=dFdy(sP),U=dFdx(-vViewPosition),V=dFdy(-vViewPosition);float xx=dot(X,X),yy=dot(Y,Y),xy=dot(X,Y),D=max(xx*yy-xy*xy,1e-20),p1=dot(rl,X),p2=dot(rl,Y);normal=normalize(normal+(U*(p1*yy-p2*xy)+V*(p2*xx-p1*xy))/D*sqrt(sqrt(D/max(dot(cross(U,V),cross(U,V)),1e-20))));}' : 'normal=normalize(normal+mat3(viewMatrix)*rl);'}
       if(dot(fu,fu)>0.){vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec2 u1=dFdx(vPl.xy),u2=dFdy(vPl.xy);float D=u1.x*u2.y-u2.x*u1.y;vec3 tg=normalize((X*u2.y-Y*u1.y)*sign(D)),bt=normalize((Y*u1.x-X*u2.x)*sign(D));normal=normalize(normal+tg*fu.x+bt*fu.y);}}`);
  });
}

/** Grober Stoff, beidseitig, Falten kommen aus der Geometrie */
export function stoff(farbe, o = {}) {
  const n = tex('rough_linen_nor_gl'), d = tex('rough_linen_diff', true);
  const m = new THREE.MeshStandardMaterial({ color: farbe, map: d, normalMap: n, roughness: .95, side: THREE.DoubleSide, ...o });
  return chain(m, 'tuch', sh => { sh.uniforms.nt = NACHT.t; sh.uniforms.nw = NACHT.wind; sh.vertexShader = 'attribute vec4 pl;uniform float nt,nw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if(pl.z>.1){float a=(1.-pl.x*pl.x*pl.y*pl.y)*(.3+.7*(1.-pl.y*pl.y)),q=nt*(3.1+nw*2.4)+pl.z*5.;transformed+=objectNormal*(sin(q+pl.x*2.6+pl.y*1.7)*.6+sin(q*1.73-pl.x*5.1+pl.y*3.3)*.28+sin(q*.41+pl.y))*a*nw*.075*min(pl.w,4.);}`); });
}

/** Fels und Boden in einem: geschichteter Fels an Wänden, Sand mit Kieseln auf Flächen, Fahrspuren auf dem Weg */
export function khepriBoden({ schlank = false, ...o } = {}) {
  // schlank (Handy): je Punkt nur die Seite, die am meisten zeigt (Übergang gestreut), Risse am Boden flach gerechnet, Feinrelief nur nah
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, metalness: 0, ...o });
  return chain(m, 'khepri' + schlank, sh => {
    sh.fragmentShader = FERN + fernschatten(sh.fragmentShader);
    Object.assign(sh.uniforms, { nass: NACHT.an, nt: NACHT.t, sBerg: BERG, sNoise: { value: noiseTex() }, sD: { value: tex('fels_col', true) }, sNor: { value: tex('fels_nr') }, sBC: { value: tex('bruch_col', true) }, sBN: { value: tex('bruch_nr') }, sTC: { value: tex('schotter_col', true) }, sTN: { value: tex('schotter_nr') }, sSC: { value: tex('sand_col', true) }, sSN: { value: tex('sand_nr') } });
    sh.vertexShader = VARY + sh.vertexShader.replace('#include <project_vertex>', VMAIN(false));
    sh.fragmentShader = `${schlank ? '#define SCHLANK\n' : ''}uniform sampler2D sNoise,sD,sNor,sSC,sSN,sBC,sBN,sTC,sTN;uniform float nass,nt;${VARY}${RELIEF}${PFUETZE}
      // Gebrochener Fels: jeder Block hat seine eigene Fläche, dazwischen klaffen Risse. xyz = Neigung, w = Abstand zum Riss
      vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
      vec4 bloecke(vec3 p,out float ton){vec3 i0=floor(p-.5),k1=vec3(0.),q1=vec3(0.),q2=vec3(0.);float d1=9.,d2=9.;for(int n=0;n<8;n++){vec3 c=i0+vec3(n&1,(n>>1)&1,(n>>2)&1),q=c+.5+(h3(c)-.5)*.72-p;float d=dot(q,q);if(d<d1){d2=d1;q2=q1;d1=d;k1=c;q1=q;}else if(d<d2){d2=d;q2=q;}}vec3 h=h3(k1+7.3);ton=h.z;return vec4(h-.5,dot(.5*(q1+q2),normalize(q2-q1+1e-5)));}
      
      #ifdef SCHLANK
      vec4 platten(vec2 p,out float ton){vec2 i0=floor(p-.5),k1=vec2(0.),q1=vec2(0.),q2=vec2(0.);float d1=9.,d2=9.;for(int n=0;n<4;n++){vec2 c=i0+vec2(n&1,(n>>1)&1),q=c+.5+(h3(vec3(c.x,0.,c.y)).xz-.5)*.72-p;float d=dot(q,q);if(d<d1){d2=d1;q2=q1;d1=d;k1=c;q1=q;}else if(d<d2){d2=d;q2=q;}}vec3 h=h3(vec3(k1.x,0.,k1.y)+7.3);ton=h.z;return vec4(h-.5,dot(.5*(q1+q2),normalize(q2-q1+1e-5)));}
      int seite=1;vec4 G(sampler2D t,vec3 p){vec3 x=dFdx(p),y=dFdy(p);vec2 u=seite==0?p.zy:seite==1?p.xz:p.xy,a=seite==0?x.zy:seite==1?x.xz:x.xy,c=seite==0?y.zy:seite==1?y.xz:y.xy;return textureGrad(t,u,a,c);}
      vec3 T(sampler2D t,vec3 p,vec3 b){return G(t,p).rgb;}
      vec3 ao3;vec3 Tn(sampler2D t,vec3 p,vec3 b){vec3 c=G(t,p).rgb;ao3=vec3(c.b);vec2 q=c.rg*2.-1.;return seite==0?vec3(0.,q.y,q.x):seite==1?vec3(q.x,0.,q.y):vec3(q,0.);}
      #else
      vec4 platten(vec2 p,out float ton){return bloecke(vec3(p.x,.5,p.y),ton);}
      vec3 T(sampler2D t,vec3 p,vec3 b){return texture2D(t,p.zy).rgb*b.x+texture2D(t,p.xz).rgb*b.y+texture2D(t,p.xy).rgb*b.z;}
      vec3 ao3;vec3 Tn(sampler2D t,vec3 p,vec3 b){vec3 x=texture2D(t,p.zy).rgb,y=texture2D(t,p.xz).rgb,z=texture2D(t,p.xy).rgb;ao3=vec3(x.b*b.x+y.b*b.y+z.b*b.z);return rel(x.rg*2.-1.,y.rg*2.-1.,z.rg*2.-1.,b);}
      #endif\n` +
      sh.fragmentShader.replace('#include <normal_fragment_maps>', `
      {vec3 gn=normalize(sN),b=pow(abs(gn),vec3(5.));b/=b.x+b.y+b.z;float fern=length(vViewPosition),nah=1.-smoothstep(${schlank ? '10.,32.' : '25.,90.'},fern);
       ${schlank ? 'float wu=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 bs=pow(b,vec3(3.));bs/=bs.x+bs.y+bs.z;seite=wu<bs.x?0:wu<bs.x+bs.y?1:2;' : ''}
       vec4 N0=texture2D(sNoise,sP.xz*.006),N1=texture2D(sNoise,(sP.xz+sP.y*.7)*.031);float n0=N0.r,n1=N1.r,n2=T(sNoise,sP*.19,b).r;
       float flach=smoothstep(.60,.84,gn.y+(n2-.5)*.26);vec3 rl=vec3(0.),col=vec3(0.);float ru=.95;
       if(flach<.999){ // Fels: Schichtbänke mit harten Kanten, Bruchrelief in drei Größen
        // Fels: fotografierte Schichtwand in zwei Größen, Bruchflächen für die Nähe, Bänke wechseln in Ton und Härte
        float y=sP.y+(n1-.5)*2.2,lage=y*.31,li=floor(lage),lf=fract(lage),uz=mix(fract(sin(li*91.7)*437.5),fract(sin((li+1.)*91.7)*437.5),smoothstep(.75,1.,lf)),s1=texture2D(sNoise,vec2(y*.013,.3)).r;
        vec3 v=vec3(sP.x+(n0-.5)*9.,sP.y+(n1-.5)*1.6,sP.z+(n0-.5)*9.);vec3 D1=T(sD,v*.064,b),D2=${schlank ? 'fern<75.?T(sD,v*.23+.31,b):D1' : 'T(sD,v*.23+.31,b)'},D3=nah>0.?T(sBC,sP*.47,b):vec3(.24,.17,.12);
        vec3 f=mix(D1,D2,.42+(n2-.5)*.5);float hl=dot(f,vec3(.33));f=mix(vec3(hl),f,.62)*vec3(1.12,1.04,1.)*1.18;f*=mix(vec3(1.),D3/vec3(.24,.17,.12),.45*nah);
        f=mix(f,vec3(hl)*vec3(1.45,1.22,1.04)+.03,smoothstep(.45,.95,uz)*.45);f*=.74+s1*.36+uz*.16;
        float streif=texture2D(sNoise,vec2((sP.x+sP.z*.7)*.021+n1*.12+n2*.02,sP.y*.006)).r;f*=mix(1.06,.74,smoothstep(.5,.8,streif));
        f=mix(f,vec3(.40,.285,.20),smoothstep(.25,.75,gn.y)*.5*n2);
        rl=Tn(sNor,v*.064,b)*1.35;float ao=ao3.x;${schlank ? 'if(fern<45.)' : ''}{rl+=Tn(sNor,v*.23+.31,b)*1.15;ao*=mix(1.,ao3.x,.7);}if(nah>0.){rl+=Tn(sBN,sP*.47,b)*1.*nah;}
        f*=.35+ao*.75;
        {vec3 wz=vec3(n1-.5,(n2-.5)*.35,n0-.5);float t1,t2=.5,px=fern*.0011;vec4 B1=bloecke((sP+wz*3.4)*vec3(.26,.17,.26),t1);vec4 B2=vec4(0.,0.,0.,1.);if(nah>0.)B2=bloecke((sP+wz.zxy*1.5)*vec3(.95,.62,.95)+4.,t2);
         float of=smoothstep(.46,.66,n1*.55+n0*.45+(t1-.5)*.22),r1=smoothstep(.030+px*.6,.004,B1.w)*of,r2=smoothstep(.034+px,.006,B2.w)*nah*step(.55,t1)*of;float ka=smoothstep(.16,.02,B1.w),kb=smoothstep(.13,.02,B2.w)*nah;
         rl=rl*.80+B1.xyz*vec3(1.5,1.1,1.5)*(1.+ka*.6)+B2.xyz*vec3(.55,.45,.55)*nah*(1.+kb*.5);f=mix(f,vec3(dot(f,vec3(.33)))*vec3(1.16,1.02,.84),.4);f*=(.86+t1*.27)*(.93+t2*.14);f=mix(f,f*(.62+.95*smoothstep(.2,.9,uz*.6+s1*.5)),smoothstep(60.,170.,fern)*.8);f*=1.+.16*ka*(1.-r1);f*=1.-.55*max(r1,r2*.7);}
        col=f;ru=.86;rl*=1.-flach;}
       if(flach>.001){ // Boden: zwei verdrehte Lagen gegen sichtbare Wiederholung
        vec2 u1=sP.xz*.27,u2=mat2(.8,.6,-.6,.8)*sP.xz*.105+.37;float mi=smoothstep(.42,.6,n1+(n2-.5)*.3);
        vec3 c1=texture2D(sSC,u1).rgb,c2=texture2D(sSC,u2).rgb;vec3 r1=texture2D(sSN,u1).rgb,r2=texture2D(sSN,u2).rgb;
        vec3 s=mix(c1,c2,mi*.6+.12)*mix(vec3(.56,.54,.53),vec3(.88,.89,.88),smoothstep(.2,.8,n0*.5+n1*.5));vec2 q1=r1.rg*2.-1.,q2=r2.rg*2.-1.;q2=mat2(.8,-.6,.6,.8)*q2;
        vec2 qr=q1*(1.1-mi*.5)*mix(.35,1.,nah)+q2*.8;
        // Wellen vom Wind auf offenen Flächen, dunkle Fahrspuren längs des Wegs
        float wi=smoothstep(.52,.72,n0+(n1-.5)*.4),wp=dot(sP.xz,vec2(.82,.57))*7.5+n1*17.+n2*3.,wn=(1.-smoothstep(12.,34.,fern))*wi*.35;qr+=vec2(.82,.57)*cos(wp)*.34*wn;s*=1.+sin(wp)*.07*wn;
        float sc=smoothstep(.50,.66,n1*.6+n2*.4+(.5-n0)*.35);if(sc>.01){vec3 tc=texture2D(sTC,sP.xz*.33).rgb,tn=texture2D(sTN,sP.xz*.33).rgb;float th=clamp(sc*1.7-(1.-tn.b)*1.1,0.,1.);s=mix(s,tc*vec3(1.12,.95,.82)*(.55+tn.b*.6),th);qr=mix(qr,(tn.rg*2.-1.)*1.25*mix(.4,1.,nah),th);}
        float mz=sP.z>-120.?9.*sin(sP.z*.035)*(1.-smoothstep(-40.,0.,sP.z)):sP.z<-164.&&sP.z>-290.?7.*sin((sP.z+164.)*.05):0.,xw=sP.x-mz-(n1-.5)*2.6;
        float weg=(1.-smoothstep(3.,7.5,abs(xw)))*step(-300.,sP.z)*step(-60.,sP.y),sp=max(smoothstep(.42,.12,abs(abs(xw-.6)-1.05)),smoothstep(.36,.1,abs(abs(xw+1.7)-1.0))*.7)*weg;sp*=.45+n2*.7;
        s=mix(s,s*vec3(.80,.77,.74),weg*.5);s*=1.-sp*.42;float pr=step(.35,fract(sP.z*2.6+abs(fract(xw*4.)-.5)*1.4));s*=1.-sp*pr*.16*nah;
        s=mix(s,vec3(.17,.125,.098),smoothstep(.62,.84,n0+(n2-.5)*.25)*.5);
        // Alte Steinplatten unter dem Sand: gerissen, verschoben, mit hellen Bruchkanten
        {float tp;vec4 P=platten(vec2(sP.x+(n1-.5)*4.,sP.z+(n2-.5)*.7)*.34,tp);float pl=smoothstep(.40,.58,n0*.45+n1*.55+(tp-.5)*.30),ri=smoothstep(.020+fern*.0010,.003,P.w+(n2-.5)*.012)*(1.-smoothstep(25.,70.,fern));
         s=mix(s,vec3(dot(s,vec3(.33)))*vec3(1.05,.98,.88)*(.62+tp*.62),pl*.72);s*=1.+pl*.30*smoothstep(.12,.05,P.w)*(1.-ri);s*=1.-ri*.55*pl;qr=mix(qr,qr*.45+P.xz*.55,pl);}
        col=mix(col,s,flach);ru=mix(ru,.97-r1.b*.2,flach);rl+=vec3(qr.x,0.,qr.y)*flach;}
       if(nass>0.){float hoch_=clamp(gn.y,0.,1.),pf=pfuetze(sNoise,sP.xz)*smoothstep(.93,.985,gn.y)*flach,la=texture2D(sNoise,vec2((sP.x+sP.z)*.31,sP.y*.05+nt*.05)).r;vec2 we=(texture2D(sNoise,sP.xz*.35+nt*vec2(.05,.09)).gb+texture2D(sNoise,sP.xz*.8-nt*vec2(.08,.04)).gb-1.004)*.16;
        col*=mix(1.,mix(.66,.30,pf),nass);ru=mix(ru,mix(mix(.62-.25*la*(1.-hoch_),.40,hoch_),.10,pf),nass);rl=mix(rl*mix(1.,.6,nass),vec3(we.x,0.,we.y),pf*nass);}
       diffuseColor.rgb=col;roughnessFactor=ru;normal=normalize((viewMatrix*vec4(normalize(gn+rl),0.)).xyz);}`);
  });
}

/** Basaltsäulen: glatte, dunkle Flächen mit gemalten Rost- und Kalkfahnen. Lage auf dem Stein, damit fliegende Brocken nicht flimmern */
export function basaltStoff() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .78, metalness: 0 });
  return chain(m, 'basalt', sh => { sh.uniforms.sBerg = BERG; sh.uniforms.sNoise = { value: noiseTex() };
    sh.vertexShader = VARY + 'varying vec3 bL;varying float bH;\n' + sh.vertexShader.replace('#include <project_vertex>', VMAIN(false) + '\n#ifdef USE_INSTANCING_COLOR\nsP-=instanceColor*31.;\n#endif\nbH=length(instanceMatrix[1].xyz);bL=vec3(atan(position.z,position.x)*.95,position.y*bH,instanceColor.r*37.);');
    sh.fragmentShader = FERN + 'uniform sampler2D sNoise;varying vec3 bL;varying float bH;\n' + VARY + fernschatten(sh.fragmentShader).replace('#include <color_fragment>', `
      {vec2 q=vec2(bL.x+bL.z,bL.y);float a=texture2D(sNoise,vec2(q.x*.21,q.y*.018)+bL.z).r,b=texture2D(sNoise,vec2(q.x*1.3,q.y*.09)).r,c=texture2D(sNoise,q*vec2(.5,.33)).r,k=fract(bL.z*1.7);
       vec3 s=mix(vec3(.040,.040,.041),vec3(.098,.092,.085),b*.5+k*.5);s=mix(s,vec3(.17,.085,.045),smoothstep(.60,.74,a*.6+c*.4)*.38);s=mix(s,vec3(.26,.235,.20),smoothstep(.70,.80,c*.6+b*.4)*.35);s*=.72+.36*smoothstep(0.,.8,bL.y/bH);diffuseColor.rgb=s;}`);
  });
}
