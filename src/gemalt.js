// Kinobild: echtes Licht mit Lichtkante an den Figuren, Filmentwicklung (warme Lichter, kühle Schatten), Schärfe, feine Kontur um Figuren
// und das weiß-blaue Röntgenbild bei schweren Treffern.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { noiseTex, WUCHT } from './kit/realism.js';

// ---------- 1. Lichtkante: Streiflicht der Sonne von hinten und kühler Himmel von oben (gilt für Figuren, muss vor dem ersten Shaderbau geladen sein) ----------
{ const C = THREE.ShaderChunk;
  C.lights_fragment_end += `
#if defined(FIGUR) && NUM_DIR_LIGHTS > 0
  { float rf = 1. - clamp( dot( normal, geometryViewDir ), 0., 1. ), rk = smoothstep( .45, .95, rf ); vec3 rs = directionalLights[ 0 ].direction;
    float rg = clamp( dot( normal, rs ) * .6 + .45, 0., 1. ) * ( .45 + .55 * clamp( - dot( rs, geometryViewDir ) * .8 + .5, 0., 1. ) ), ro_ = clamp( normal.y * .5 + .5, 0., 1. );
    reflectedLight.directSpecular += directionalLights[ 0 ].color * rk * rg * .16 * ( .35 + diffuseColor.rgb ) + vec3( .16, .24, .30 ) * rk * ro_ * ( .3 + diffuseColor.rgb ); }
#endif`;
  // Was zu einer Figur gehört (Flügel, Waffen, Schweif), trägt ihre Marke im Alphakanal
  C.dithering_fragment += '\n#ifdef FIGUR\ngl_FragColor.a = .5;\n#endif'; }
export const alsFigur = m => { (m.defines ||= {}).FIGUR = ''; m.needsUpdate = true; return m; };

/** Röntgenbild: x, y = Einschlag im Bild, z = Stärke 0..1, w = Zeit seit Beginn */
export const ROENTGEN = { value: new THREE.Vector4(.5, .5, 0, 0) };
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';

// ---------- 2. Entwicklung und Ausgabe. Im Alphakanal steht, was Figur ist: 1 Welt, .75 Tuscheeffekt (ohne Umrisslinien), .5 Figur, .25 getroffene Figur ----------
export class Malpass extends Pass {
  constructor(atmos, { vignette = .35 } = {}) {
    super(); this.atmos = atmos; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.rl = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.f = { tDiffuse: { value: null }, tD: atmos.u.tD, nf: atmos.cu.nf, e: { value: 1 } };
    this.entwickeln = new THREE.ShaderMaterial({ uniforms: this.f, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `uniform sampler2D tDiffuse,tD;uniform vec2 nf;uniform float e;varying vec2 u;
      vec3 k(vec3 c){c*=e;mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
      void main(){vec4 q=texture2D(tDiffuse,u);vec3 c=k(max(q.rgb,0.));float A_=q.a;float eff=smoothstep(.60,.68,A_)*(1.-smoothstep(.82,.90,A_));float fig=max(eff,1.-smoothstep(.55,.95,q.a)),z=texture2D(tD,u).r,d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(.41666))-.055,step(.0031308,c));
        float l=dot(c,vec3(.30,.59,.11)),hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),s=(hi-lo)/max(hi,1e-3),glut=smoothstep(.62,.92,hi*s)*smoothstep(.55,.8,hi),rot=smoothstep(.25,.6,(c.r-max(c.g,c.b*1.05))/max(c.r,1e-3));
        // Film: Kontrast um das Mittelgrau, kühle Schatten, warme Lichter, satte Farben; Ferne bleibt luftig
        float fern=smoothstep(30.,170.,d)*(1.-fig);
        c=mix(c,c*c*(3.-2.*c),mix(.42,.15,fern));l=dot(c,vec3(.30,.59,.11));c=mix(vec3(l),c,mix(1.16,.86,fern));
        c*=mix(vec3(.86,.98,1.10),vec3(1.07,1.,.90),smoothstep(.06,.62,l));c+=vec3(.004,.010,.014)*(1.-smoothstep(0.,.25,l));c=mix(c,c*1.10+.008,fig*(1.-eff));
        gl_FragColor=vec4(clamp(c,0.,1.),q.a);}` });
    // Umrisse der Figuren aus der Tiefe, ein eigenes Bild: beim Zeichnen weich abgetastet, damit sie nicht treppen
    this.l = { tC: { value: this.rt.texture }, tD: atmos.u.tD, tN: { value: noiseTex() }, nf: atmos.cu.nf, px: { value: new THREE.Vector2() }, s: { value: 1 } };
    this.linien = new THREE.ShaderMaterial({ uniforms: this.l, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `uniform sampler2D tC,tD,tN;uniform vec2 px,nf;uniform float s;varying vec2 u;
      float Z(vec2 o){return texture2D(tD,u+o*px).r;}
      vec2 kante(float w,float z){float a=Z(vec2(w,0.))-z,b=Z(vec2(-w,0.))-z,c=Z(vec2(0.,w))-z,d=Z(vec2(0.,-w))-z,k=1./max(1.-z,1e-6);return vec2(max(abs(a+b),abs(c+d)),max(min(a,b),min(c,d)))*k;}
      void main(){float z=Z(vec2(0.)),d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x)),A_=texture2D(tC,u).a,fig=1.-smoothstep(.55,.95,A_),dr=texture2D(tN,u/px/s*.006).r;float eff=smoothstep(.60,.68,A_)*(1.-smoothstep(.82,.90,A_));
        vec2 k=kante(s*mix(.70,1.05,fig)*(.55+dr),z);float duenn=smoothstep(.02,.05,k.y)*(1.-fig),um=smoothstep(.030,.070,k.x)*(1.-duenn*.85),kn=smoothstep(.0035,.011,k.x/(1.+d*.05))*mix(.16,.66,fig);
        gl_FragColor=vec4(max(um,kn*.5)*fig*(1.-smoothstep(14.,40.,d))*step(z,.99999)*(1.-eff),0.,0.,1.);}` });
    this.m = { tL: { value: this.rl.texture }, tC: { value: this.rt.texture }, tD: atmos.u.tD, tN: { value: noiseTex() }, nf: atmos.cu.nf, px: { value: new THREE.Vector2() }, s: { value: 1 }, t: { value: 0 }, v: { value: vignette }, wu: WUCHT, ro: ROENTGEN };
    this.malen = new THREE.ShaderMaterial({ uniforms: this.m, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `uniform sampler2D tC,tD,tN,tL;uniform vec2 px,nf;uniform float s,t,v;uniform vec3 wu;uniform vec4 ro;varying vec2 u;
      float L(vec3 c){return dot(c,vec3(.30,.59,.11));} vec4 T(vec2 o){return texture2D(tC,u+o*px);}
      // Kanten glätten entlang ihrer Richtung; zugleich weiches Hochrechnen, wenn die Szene kleiner gerechnet ist als der Bildschirm
      vec3 glatt(vec3 m){float a=L(T(vec2(-1.,-1.)).rgb),b=L(T(vec2(1.,-1.)).rgb),c=L(T(vec2(-1.,1.)).rgb),d=L(T(vec2(1.,1.)).rgb),l=L(m),mn=min(l,min(min(a,b),min(c,d))),mx=max(l,max(max(a,b),max(c,d)));if(mx-mn<.04)return m;
        vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=max((a+b+c+d)*.03,.0078);r=clamp(r/(min(abs(r.x),abs(r.y))+k),-6.,6.);
        vec3 A=.5*(T(r*(1./3.-.5)).rgb+T(r*(2./3.-.5)).rgb),B=A*.5+.25*(T(r*-.5).rgb+T(r*.5).rgb);float q=L(B);return q<mn||q>mx?A:B;} float Z(vec2 o){return texture2D(tD,u+o*px).r;}
      // Riss: gezackte Linie vom Einschlag aus, mit Ästen
      float riss(vec2 p,float w0,float len,float sd){p=mat2(cos(w0),-sin(w0),sin(w0),cos(w0))*p;float x=clamp(p.x/len,0.,1.),y=p.y+(texture2D(tN,vec2(p.x*1.1+sd,sd)).r-.5)*.16*smoothstep(0.,.12,p.x)+(texture2D(tN,vec2(p.x*4.+sd,sd*3.)).r-.5)*.05;return step(0.,p.x)*step(p.x,len)*(.0027*(1.-x*.7))/(abs(y)+.0010);}
      void main(){
        vec4 m0=T(vec2(0.));m0.rgb=glatt(m0.rgb);float z=Z(vec2(0.)),d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x)),A_=m0.a,fig=1.-smoothstep(.55,.95,A_);float eff=smoothstep(.60,.68,A_)*(1.-smoothstep(.82,.90,A_));fig=max(fig,eff);
        // Schärfe: hebt feine Zeichnung, wo Platz nach oben und unten ist, ohne Säume
        vec3 a=T(vec2(0.,-1.)).rgb,b=T(vec2(-1.,0.)).rgb,c=T(vec2(1.,0.)).rgb,e=T(vec2(0.,1.)).rgb,mn=min(m0.rgb,min(min(a,b),min(c,e))),mx=max(m0.rgb,max(max(a,b),max(c,e)));
        vec3 ka=sqrt(clamp(min(mn,1.-mx)/max(mx,1e-3),0.,1.))*-.17*(1.-smoothstep(50.,140.,d)),o=clamp(((a+b+c+e)*ka+m0.rgb)/(1.+4.*ka),0.,1.);float zeich=clamp((L(a+b+c+e)*.25-L(m0.rgb))*5.,0.,1.);
        float li=smoothstep(.06,.80,(texture2D(tL,u+px*vec2(.5,.5)).r+texture2D(tL,u+px*vec2(-.5,.5)).r+texture2D(tL,u+px*vec2(.5,-.5)).r+texture2D(tL,u+px*vec2(-.5,-.5)).r)*.25*1.35);
        o*=1.-clamp(li,0.,1.)*.55*(1.-smoothstep(.30,.75,L(m0.rgb))*.45);
        // Wucht: gerissene Pinselstriche, die auf den Einschlag zulaufen
        if(wu.z>.45){vec2 r=(u-wu.xy)*vec2(px.y/px.x,1.);float l=length(r),wi=atan(r.y,r.x),st=texture2D(tN,vec2(wi*2.6+floor(t*24.)*.37,l*.22)).r,s2=texture2D(tN,vec2(wi*9.+floor(t*24.)*.21,l*.5)).r;float bs=smoothstep(.60,.72,st*.65+s2*.35)*smoothstep(.34,.85,l)*smoothstep(.45,.85,wu.z);o=mix(o,s2>.5?vec3(.86,.80,.68):vec3(.035,.05,.055),bs*.7);}
        // Röntgenbild
        if(ro.z>.01){vec2 r=(u-ro.xy)*vec2(px.y/px.x,1.);float l=length(r),ziel=1.-smoothstep(.27,.35,m0.a),blau=ziel*smoothstep(.50,.24,l+(texture2D(tN,r*.9+.3).r-.5)*.14);vec3 x=mix(vec3(1.),vec3(.76,.91,.98),smoothstep(.25,1.05,l+(1.-ro.y)*.1));x=mix(x,vec3(.52,.77,.93),clamp(li*1.2+zeich*fig*.55,0.,1.)*.75);
          vec3 kb=mix(vec3(.02,.20,.55),vec3(.05,.45,.93),smoothstep(.04,.36,l)+zeich*.4);x=mix(x,kb,blau);
          float n1=0.,len=.42*smoothstep(0.,.05,ro.w);for(int k=0;k<6;k++){float fk=float(k);n1+=riss(r,fk*1.05+sin(fk*7.3+ro.x*9.)*.5,len*(.55+.45*fract(fk*.618)),fk*.17+ro.x);}n1=smoothstep(.26,.85,n1);x=mix(x,vec3(.93,.99,1.),n1*max(blau,ziel*.6));x+=vec3(.12,.35,.6)*clamp(n1*.35,0.,1.)*blau;o=mix(o,x,ro.z);}
        vec2 y=u-.5;o*=1.-v*smoothstep(.10,.55,dot(y,y)*1.6)*(1.-ro.z);o+=(fract(sin(dot(gl_FragCoord.xy+t*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.016;gl_FragColor=vec4(o,1.);}` });
    this.q1 = new FullScreenQuad(this.entwickeln); this.q3 = new FullScreenQuad(this.linien); this.q2 = new FullScreenQuad(this.malen);
  }
  setSize(w, h) { this.rt.setSize(w, h); this.rl.setSize(w, h); for (const m of [this.m, this.l]) { m.px.value.set(1 / w, 1 / h); m.s.value = Math.max(.75, Math.min(w, h) / 760); } }
  render(r, write, read) { this.f.tDiffuse.value = read.texture; r.setRenderTarget(this.rt); this.q1.render(r); r.setRenderTarget(this.rl); this.q3.render(r); r.setRenderTarget(this.renderToScreen ? null : write); this.q2.render(r); }
}
