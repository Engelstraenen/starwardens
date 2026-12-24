// Gemalter Anime, komplett gerechnet: Licht in harten Stufen, Tuschelinien aus der Tiefe, Pinselstriche entlang der Formen,
// petrolfarbene Welt hinter warmen Figuren und das weiß-blaue Röntgenbild bei schweren Treffern.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { noiseTex, WUCHT } from './kit/realism.js';

// ---------- 1. Licht in Stufen (gilt für jeden Stoff, muss vor dem ersten Shaderbau geladen sein) ----------
{ const C = THREE.ShaderChunk, alt = C.lights_physical_pars_fragment; let t = alt;
  t = t.replace('vec3 irradiance = dotNL * directLight.color;', 'float stufe = smoothstep( .10, .17, dotNL ) * .56 + smoothstep( .46, .54, dotNL ) * .32 + smoothstep( .84, .90, dotNL ) * .12;\n\tvec3 irradiance = stufe * directLight.color;');
  t = t.replace('vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', 'vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );\n\t{ float gl = dot( specularBRDF, vec3( .333 ) ); specularBRDF *= smoothstep( .10, .20, gl ) * min( 1., .55 / max( gl, .001 ) ); }');
  if (!t.includes('stufe *') || !t.includes('float gl =')) console.error('Stufenlicht passt nicht zu dieser three.js-Fassung'); C.lights_physical_pars_fragment = t;
  // Was zu einer Figur gehört (Flügel, Waffen, Schweif), trägt ihre Marke im Alphakanal
  C.dithering_fragment += '\n#ifdef FIGUR\ngl_FragColor.a = .5;\n#endif'; }
export const alsFigur = m => { (m.defines ||= {}).FIGUR = ''; m.needsUpdate = true; return m; };

/** Röntgenbild: x, y = Einschlag im Bild, z = Stärke 0..1, w = Zeit seit Beginn */
export const ROENTGEN = { value: new THREE.Vector4(.5, .5, 0, 0) };
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';

// ---------- 2. Entwicklung und Malerei. Im Alphakanal steht, was Figur ist: 1 Welt, .75 Tuscheeffekt (ohne Umrisslinien), .5 Figur, .25 getroffene Figur ----------
export class Malpass extends Pass {
  constructor(atmos, { low = false, vignette = .35 } = {}) {
    super(); this.atmos = atmos; this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.rl = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.f = { tDiffuse: { value: null }, tD: atmos.u.tD, nf: atmos.cu.nf, e: { value: 1 } };
    this.entwickeln = new THREE.ShaderMaterial({ uniforms: this.f, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `uniform sampler2D tDiffuse,tD;uniform vec2 nf;uniform float e;varying vec2 u;
      vec3 k(vec3 c){c*=e;mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
      void main(){vec4 q=texture2D(tDiffuse,u);vec3 c=k(max(q.rgb,0.));float A_=q.a;float eff=smoothstep(.60,.68,A_)*(1.-smoothstep(.82,.90,A_));float fig=max(eff,1.-smoothstep(.55,.95,q.a)),z=texture2D(tD,u).r,d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x));
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(.41666))-.055,step(.0031308,c));
        float l=dot(c,vec3(.30,.59,.11)),hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),s=(hi-lo)/max(hi,1e-3),glut=smoothstep(.62,.92,hi*s)*smoothstep(.55,.8,hi),rot=smoothstep(.25,.6,(c.r-max(c.g,c.b*1.05))/max(c.r,1e-3));
        // Welt: Schatten petrol, Licht fahles Sandgrau, Tiefe verliert Farbe und Kontrast
        float lw=pow(l,.86)*(1.-.18*smoothstep(.35,.9,l));vec3 w=mix(vec3(.050,.092,.096),mix(vec3(.225,.330,.322),mix(vec3(.560,.510,.425),vec3(.92,.83,.68),smoothstep(.55,.95,lw)),smoothstep(.26,.60,lw)),smoothstep(.02,.36,lw));w=mix(w,c*vec3(.86,.93,.92),.26);
        float fern=smoothstep(26.,150.,d);w=mix(w,mix(vec3(.105,.185,.185),vec3(.300,.430,.410),smoothstep(.14,.66,l)),fern*.74);w=mix(w,c,max(glut,rot*.55*(1.-fern)));
        // Figur: satte Farbe, tiefe kühle Schatten, cremige Lichter
        c=pow(c,vec3(.80))*1.04;c*=1.-.16*smoothstep(.6,1.,l);l=dot(c,vec3(.30,.59,.11));vec3 f=mix(vec3(l),c,1.18);f=mix(f*vec3(.80,.97,1.05),f*vec3(1.05,1.,.91),smoothstep(.12,.5,l));f=mix(f,f*f*(3.-2.*f),.35);f=mix(f,vec3(.20,.31,.31),smoothstep(30.,140.,d)*.5*(1.-eff));
        gl_FragColor=vec4(clamp(mix(w,f,fig),0.,1.),q.a);}` });
    // Umrisse und Knicke aus der Tiefe, ein eigenes Bild: beim Malen weich abgetastet, damit die Tusche nicht treppt
    this.l = { tC: { value: this.rt.texture }, tD: atmos.u.tD, tN: { value: noiseTex() }, nf: atmos.cu.nf, px: { value: new THREE.Vector2() }, s: { value: 1 } };
    this.linien = new THREE.ShaderMaterial({ uniforms: this.l, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `uniform sampler2D tC,tD,tN;uniform vec2 px,nf;uniform float s;varying vec2 u;
      float Z(vec2 o){return texture2D(tD,u+o*px).r;}
      vec2 kante(float w,float z){float a=Z(vec2(w,0.))-z,b=Z(vec2(-w,0.))-z,c=Z(vec2(0.,w))-z,d=Z(vec2(0.,-w))-z,k=1./max(1.-z,1e-6);return vec2(max(abs(a+b),abs(c+d)),max(min(a,b),min(c,d)))*k;}
      void main(){float z=Z(vec2(0.)),d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x)),A_=texture2D(tC,u).a,fig=1.-smoothstep(.55,.95,A_),dr=texture2D(tN,u/px/s*.006).r;float eff=smoothstep(.60,.68,A_)*(1.-smoothstep(.82,.90,A_));
        vec2 k=kante(s*mix(.70,1.05,fig)*(.55+dr),z);float duenn=smoothstep(.02,.05,k.y)*(1.-fig),um=smoothstep(.030,.070,k.x)*(1.-duenn*.85),kn=smoothstep(.0035,.011,k.x/(1.+d*.05))*mix(.16,.66,fig);
        gl_FragColor=vec4(max(um*mix(.55,1.,fig),kn*(1.-duenn))*mix(1.,.10,smoothstep(mix(16.,45.,fig),mix(80.,140.,fig),d))*step(z,.99999)*(1.-eff),0.,0.,1.);}` });
    const n = low ? 5 : 7, st = [[.35, .35], [1, .3], [.3, 1], [.75, .75], [1.45, .55], [.55, 1.45], [1.5, 1.2]].slice(0, n).map(a => `vec2(${a.map(x => x.toFixed(2)).join()})`).join();
    this.m = { tL: { value: this.rl.texture }, tC: { value: this.rt.texture }, tD: atmos.u.tD, tN: { value: noiseTex() }, iP: atmos.u.iP, cW: atmos.u.cW, nf: atmos.cu.nf, px: { value: new THREE.Vector2() }, s: { value: 1 }, t: { value: 0 }, v: { value: vignette }, wu: WUCHT, ro: ROENTGEN };
    this.malen = new THREE.ShaderMaterial({ uniforms: this.m, vertexShader: VS, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `uniform sampler2D tC,tD,tN,tL;uniform mat4 iP,cW;uniform vec2 px,nf;uniform float s,t,v;uniform vec3 wu;uniform vec4 ro;varying vec2 u;
      const vec2 ST[${n}]=vec2[${n}](${st});
      float L(vec3 c){return dot(c,vec3(.30,.59,.11));} vec4 T(vec2 o){return texture2D(tC,u+o*px);} float Z(vec2 o){return texture2D(tD,u+o*px).r;}
      // Riss: gezackte Linie vom Einschlag aus, mit Ästen
      float riss(vec2 p,float w0,float len,float sd){p=mat2(cos(w0),-sin(w0),sin(w0),cos(w0))*p;float x=clamp(p.x/len,0.,1.),y=p.y+(texture2D(tN,vec2(p.x*1.1+sd,sd)).r-.5)*.16*smoothstep(0.,.12,p.x)+(texture2D(tN,vec2(p.x*4.+sd,sd*3.)).r-.5)*.05;return step(0.,p.x)*step(p.x,len)*(.0027*(1.-x*.7))/(abs(y)+.0010);}
      void main(){
        vec4 m0=T(vec2(0.));float z=Z(vec2(0.)),d=nf.x*nf.y/(nf.y-z*(nf.y-nf.x)),A_=m0.a,fig=1.-smoothstep(.55,.95,A_);float eff=smoothstep(.60,.68,A_)*(1.-smoothstep(.82,.90,A_));fig=max(fig,eff);vec4 P=iP*vec4(vec3(u,z)*2.-1.,1.);vec3 wp=(cW*vec4(P.xyz/P.w,1.)).xyz;
        // Strichrichtung: entlang der Kanten im Bild
        float e=1.4*s,a=L(T(vec2(-e,-e)).rgb),b=L(T(vec2(0.,-e)).rgb),c=L(T(vec2(e,-e)).rgb),f=L(T(vec2(-e,0.)).rgb),g=L(T(vec2(e,0.)).rgb),h=L(T(vec2(-e,e)).rgb),i=L(T(vec2(0.,e)).rgb),j=L(T(vec2(e,e)).rgb);
        vec2 gr=vec2(c+2.*g+j-a-2.*f-h,h+2.*i+j-a-2.*b-c);float gl=length(gr);vec2 q=wp.xz*.09+wp.y*vec2(.13,.07);float nr=texture2D(tN,q).r*6.28;vec2 tg=normalize(mix(vec2(cos(nr),sin(nr)*.6),vec2(-gr.y,gr.x)/max(gl,1e-4),smoothstep(.02,.10,gl))+1e-4),nm=vec2(-tg.y,tg.x);
        float R=s*mix(2.1+1.3*smoothstep(12.,60.,d),1.35,fig);tg*=R*1.55;nm*=R*.8;
        vec3 su=vec3(0.),al=vec3(0.);float w=0.;
        for(int k=0;k<4;k++){vec2 vz=vec2(k<2?1.:-1.,(k==0||k==3)?1.:-1.);vec3 mi=m0.rgb,qu=m0.rgb*m0.rgb;for(int o=0;o<${n};o++){vec2 r=ST[o]*vz;vec3 x=T(tg*r.x+nm*r.y).rgb;mi+=x;qu+=x*x;}mi/=${n + 1}.;qu=qu/${n + 1}.-mi*mi;float g2=1./(1.+pow(max(0.,dot(qu,vec3(1.)))*900.,3.));g2+=1e-4;su+=mi*g2;w+=g2;al+=mi*.25;}
        vec3 o=su/w;
        // Tusche: feine dunkle Zeichnung aus der Farbe, Umrisse und Knicke aus der Tiefe
        float zeich=clamp((L(al)-L(m0.rgb))*mix(3.2,5.5,fig)-.05,0.,1.);o*=1.-zeich*mix(.55,.85,fig)*(1.-smoothstep(20.,70.,d));
        float li=smoothstep(.06,.80,(texture2D(tL,u+px*vec2(.5,.5)).r+texture2D(tL,u+px*vec2(-.5,.5)).r+texture2D(tL,u+px*vec2(.5,-.5)).r+texture2D(tL,u+px*vec2(-.5,-.5)).r)*.25*1.35);
        o=mix(o,vec3(.030,.036,.040),clamp(li,0.,1.)*mix(.80,.94,fig));
        // Pinselspur und Papier, an der Welt verankert, damit nichts schwimmt
        vec2 wa=vec2(wp.x+wp.z*.7,wp.y+(wp.z-wp.x)*.35*exp(-max(wp.y-1.,0.)));float fl=texture2D(tN,wa*.045).r-.5,bo=texture2D(tN,wa*vec2(.10,.62)+fl*.5).r-.5,bn=1.-smoothstep(10.,45.,d);o*=1.+(smoothstep(-.22,.22,fl)-.5)*mix(.12,.04,fig)*(1.-smoothstep(25.,80.,d))+(smoothstep(-.14,.14,bo)-.5)*mix(.14,.05,fig)*bn*(1.-eff);o+=(texture2D(tN,u/px/s*.0045).r-.5)*.022;
        // Wucht: gerissene Pinselstriche, die auf den Einschlag zulaufen
        if(wu.z>.45){vec2 r=(u-wu.xy)*vec2(px.y/px.x,1.);float l=length(r),wi=atan(r.y,r.x),st=texture2D(tN,vec2(wi*2.6+floor(t*24.)*.37,l*.22)).r,s2=texture2D(tN,vec2(wi*9.+floor(t*24.)*.21,l*.5)).r;float bs=smoothstep(.60,.72,st*.65+s2*.35)*smoothstep(.34,.85,l)*smoothstep(.45,.85,wu.z);o=mix(o,s2>.5?vec3(.86,.80,.68):vec3(.035,.05,.055),bs*.7);}
        // Röntgenbild
        if(ro.z>.01){vec2 r=(u-ro.xy)*vec2(px.y/px.x,1.);float l=length(r),ziel=1.-smoothstep(.27,.35,m0.a),blau=ziel*smoothstep(.50,.24,l+(texture2D(tN,r*.9+.3).r-.5)*.14);vec3 x=mix(vec3(1.),vec3(.76,.91,.98),smoothstep(.25,1.05,l+(1.-ro.y)*.1));x=mix(x,vec3(.52,.77,.93),clamp(li*1.2+zeich*fig*.55,0.,1.)*.75);
          vec3 kb=mix(vec3(.02,.20,.55),vec3(.05,.45,.93),smoothstep(.04,.36,l)+zeich*.4);x=mix(x,kb,blau);
          float n1=0.,len=.42*smoothstep(0.,.05,ro.w);for(int k=0;k<6;k++){float fk=float(k);n1+=riss(r,fk*1.05+sin(fk*7.3+ro.x*9.)*.5,len*(.55+.45*fract(fk*.618)),fk*.17+ro.x);}n1=smoothstep(.26,.85,n1);x=mix(x,vec3(.93,.99,1.),n1*max(blau,ziel*.6));x+=vec3(.12,.35,.6)*clamp(n1*.35,0.,1.)*blau;o=mix(o,x,ro.z);}
        vec2 y=u-.5;o*=1.-v*smoothstep(.10,.55,dot(y,y)*1.6)*(1.-ro.z);o+=(fract(sin(dot(gl_FragCoord.xy+t*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.024;gl_FragColor=vec4(o,1.);}` });
    this.q1 = new FullScreenQuad(this.entwickeln); this.q3 = new FullScreenQuad(this.linien); this.q2 = new FullScreenQuad(this.malen);
  }
  setSize(w, h) { this.rt.setSize(w, h); this.rl.setSize(w, h); for (const m of [this.m, this.l]) { m.px.value.set(1 / w, 1 / h); m.s.value = Math.max(.75, Math.min(w, h) / 760); } }
  render(r, write, read) { this.f.tDiffuse.value = read.texture; r.setRenderTarget(this.rt); this.q1.render(r); r.setRenderTarget(this.rl); this.q3.render(r); r.setRenderTarget(this.renderToScreen ? null : write); this.q2.render(r); }
}
