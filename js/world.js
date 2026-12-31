/* Moonlight Field Guide: sky, land, water, grass, flowers, floating lights, and how each habitat is put together. */
(function () {
  'use strict';
  const MFG = (window.MFG = window.MFG || {});
  const { clamp, lerp, smooth, fbm2, noise2 } = MFG, P = MFG.props, U = MFG.U, Kit = MFG.Kit, G = P.G, PI = Math.PI, TAU = PI * 2;
  const V3 = THREE.Vector3, V4 = THREE.Vector4, Col = THREE.Color;
  U.uMoonVis = { value: new V3(0, 0.3, -1).normalize() };
  U.uClear = { value: new V4(0, 0, 0.01, 0) }; // grass parts around a shy animal: x, z, radius, amount
  U.uWalker = { value: new V4(0, 0, 0, 0) }; // explorer x, z, wading amount, speed
  MFG.GLSL = MFG.GLSL.replace('uMoonCol,uMoonDir;', 'uMoonCol,uMoonDir,uMoonVis;').replace('dot(d,uMoonDir)', 'dot(d,uMoonVis)');

  /* ---------- Look of each place ---------- */
  const moon = (az, el) => new V3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  const TH = (MFG.THEME = {
    woods: { sky: ['#0b0728', '#33207a', '#8a6be0'], fog: '#2c2874', fogP: [0.0118, 0.085, 0, 0.96], moonC: '#d4caff', moonI: 2.3, az: 0.32, el: 0.3, lel: 0.75, moonR: 0.085, hemi: ['#7466dc', '#20204c', 1.2], cookie: [2.2, 0.016, 0.006, 0], vol: [0.026, 0.34, 2, 60], stars: 1, neb: ['#8a3fd0', '#3f58d8'], back: ['tree', 15, 26], exp: 1.15,
      grass: { a: '#1b1d50', b: '#4f8f9c', c: '#9a76e6', h: 0.42, w: 0.03, d: 1 }, flower: ['#c58aff', '#ff9ad8', '#8fb4ff'], ground: ['#2c2a5e', '#3d4a72', '#6a5aa0'], path: '#7a6ab0', amp: 2, rim: 7, part: [['fly', '#ffd98a', '#c9ff9a'], ['mote', '#c9b0ff', '#8fd8ff']] },
    lagoon: { sky: ['#080a2c', '#24307e', '#7f86ea'], fog: '#223a80', fogP: [0.011, 0.095, 0, 0.96], moonC: '#cfdcff', moonI: 2.2, az: -0.25, el: 0.28, lel: 0.8, moonR: 0.095, hemi: ['#6a78e4', '#1a3450', 1.25], cookie: [1.1, 0.014, 0.006, 0], vol: [0.036, 0.5, 1.2, 60], stars: 1, neb: ['#5a4fe0', '#b04fc0'], back: ['tree', 11, 20], exp: 1.15,
      grass: { a: '#132a48', b: '#4fae9c', c: '#8f8be8', h: 0.5, w: 0.032, d: 0.95 }, flower: ['#ff9ed0', '#c9a0ff', '#9fe8ff'], ground: ['#1f3558', '#2f5a6c', '#6a68a8'], path: '#7f7cc0', amp: 1.5, rim: 5, water: 0, part: [['fly', '#b8ffd0', '#ffd0f0'], ['mote', '#bcd0ff', '#ffb0e0']] },
    savanna: { sky: ['#150a36', '#5a2f8c', '#e89a94'], fog: '#6a3c86', fogP: [0.0092, 0.07, 0, 0.95], moonC: '#ffdcba', moonI: 2.4, az: 0.2, el: 0.235, lel: 0.62, moonR: 0.17, hemi: ['#a87ee6', '#54365a', 1.25], cookie: [0, 0.012, 0.004, 0], vol: [0.018, 0.3, 0, 68], stars: 1.2, neb: ['#c0509a', '#6a4fe0'], back: ['mesa', 11, 22], exp: 1.12,
      grass: { a: '#46305e', b: '#e2b676', c: '#d08fae', h: 0.72, w: 0.026, d: 1 }, flower: ['#ffc27a', '#d79bff', '#ff9a8a'], ground: ['#6a4a70', '#a0785e', '#b88a86'], path: '#c89c94', amp: 1.1, rim: 3, part: [['fly', '#ffd08a', '#ffb0c0'], ['mote', '#ffd9b0', '#d9b0ff']] },
    reef: { sky: ['#4f8ff0', '#2f4cc8', '#2b2f98'], fog: '#22338f', fogP: [0.0195, 0.03, 0, 0.98], moonC: '#a8ecff', moonI: 1.7, az: 0.3, el: 1.0, lel: 1.2, moonR: 0, hemi: ['#6690ee', '#34347e', 1.45], cookie: [0.85, 0.07, 0.034, 1], vol: [0.026, 0.1, 1.5, 44], stars: 0, neb: ['#000000', '#000000'], back: ['spire', 14, 26], exp: 1.12, under: 1,
      grass: { a: '#1a3a68', b: '#48c0a8', c: '#a48cf0', h: 0.6, w: 0.036, d: 0.5, sea: 1 }, flower: ['#ff8fc0', '#ffc27a', '#b08cff'], ground: ['#7a78c0', '#9a94d4', '#5a62b4'], path: '#b0a8e4', amp: 1.7, rim: 8, part: [['bubble', '#d8f4ff', '#c8c0ff'], ['mote', '#9ff0ff', '#ffb0e0']] },
    tundra: { sky: ['#0a0c34', '#2f3384', '#a79cf0'], fog: '#605eb0', fogP: [0.0108, 0.08, 0, 0.96], moonC: '#e2e6ff', moonI: 1.6, az: -0.4, el: 0.27, lel: 0.7, moonR: 0.08, hemi: ['#9aa0ff', '#5a5aa8', 1.5], cookie: [0, 0.01, 0.004, 0], vol: [0.02, 0.4, 0, 68], stars: 1.4, neb: ['#4f5ae0', '#7f3fc0'], back: ['peak', 17, 36], exp: 1.08, aurora: 1,
      grass: { a: '#7a7cc0', b: '#c0c8f4', c: '#d8d0ff', h: 0.26, w: 0.02, d: 0.22 }, flower: ['#a8d8ff', '#d0b8ff', '#b8ffe8'], ground: ['#d4d2fa', '#e6e2ff', '#b9b9ee'], path: '#f0ecff', amp: 1.8, rim: 12, snow: 1, part: [['snow', '#ffffff', '#dcd8ff'], ['mote', '#b8ffe0', '#d8c8ff']] },
    peak: { sky: ['#170a34', '#5a2a8c', '#ec9acb'], fog: '#64388c', fogP: [0.012, 0.07, 0, 0.96], moonC: '#ffdff0', moonI: 2.2, az: 0.28, el: 0.31, lel: 0.72, moonR: 0.12, hemi: ['#a880ee', '#3a2c60', 1.25], cookie: [1.2, 0.015, 0.006, 0], vol: [0.036, 0.26, 1.5, 64], stars: 0.9, neb: ['#c04fb0', '#5a4fe0'], back: ['peak', 20, 44], exp: 1.13,
      grass: { a: '#2b2458', b: '#6fae9c', c: '#c78fe0', h: 0.4, w: 0.03, d: 0.9 }, flower: ['#ffa8d0', '#d79bff', '#ffd9a0'], ground: ['#3c3268', '#5a5488', '#84689c'], path: '#a48cc4', amp: 2.6, rim: 14, terrace: 1, part: [['petal', '#ffc4e0', '#ff9ac8'], ['fly', '#ffd9a0', '#ffc0e8']] },
    sanctuary: { sky: ['#0d0830', '#43289a', '#b084f4'], fog: '#5a41ac', fogP: [0.0068, 0.05, -6, 0.95], moonC: '#e0d4ff', moonI: 2.2, az: 0, el: 0.32, lel: 0.7, moonR: 0.15, hemi: ['#8c74f0', '#2f2766', 1.3], cookie: [1.2, 0.016, 0.006, 0], vol: [0.016, 0.35, 1, 58], stars: 1.4, neb: ['#a04fe0', '#4f62e8'], back: ['cloud', 10, 20], exp: 1.14,
      grass: { a: '#241f5e', b: '#6a8fd0', c: '#b488f4', h: 0.36, w: 0.03, d: 0.95 }, flower: ['#c58aff', '#ff9ad8', '#9fc4ff'], ground: ['#35307a', '#54509c', '#7f68bc'], path: '#a894dc', amp: 1.1, rim: 0, island: 1, part: [['fly', '#ffe0a0', '#e0b0ff'], ['mote', '#d8c0ff', '#a0d8ff']] }
  });
  const DAWN = { sky: ['#5a4fb0', '#c48ad8', '#ffd0b8'], fog: '#c090d0', hemi: ['#ffd8f0', '#8a70a8'] };

  /* ---------- Sky ---------- */
  const skyMat = t => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: Object.assign({ uS: { value: new V4(t.stars, t.moonR, t.aurora || 0, t.under || 0) }, uN1: { value: new Col(t.neb[0]) }, uN2: { value: new Col(t.neb[1]) }, uDawn: { value: 0 } }, U),
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec4 uS; uniform vec3 uN1,uN2; uniform float uDawn; ${MFG.GLSL}
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float star(vec3 d,float s,float th){ vec3 p=d*s,i=floor(p),f=fract(p)-.5; vec3 h=h3(i); float r=length(f-(h-.5)*.5); float tw=.65+.35*sin(uTime*(1.+h.y*2.5)+h.z*40.); return step(th,h.x)*smoothstep(.17,.0,r)*tw*(.35+h.z); }
void main(){ vec3 d=normalize(vD); vec3 c=skyGrad(d);
 if(uS.w>.5){ vec2 q=d.xz/(abs(d.y)+.12); float a=texture2D(uNoise,q*.11+uTime*vec2(.012,.007)).a,b=texture2D(uNoise,q*.17-uTime*vec2(.009,.014)).a; float up=smoothstep(.25,.95,d.y); c+=vec3(.55,.85,1.)*min(a,b)*2.2*up+vec3(.35,.6,.9)*up*up*.7; gl_FragColor=vec4(c,1.); return; }
 float up=smoothstep(-.02,.3,d.y); vec2 q=d.xz/(max(d.y,0.)+.42); float n=texture2D(uNoise,q*.16+.13).r,n2=texture2D(uNoise,q*.37+n*.12).r,n3=texture2D(uNoise,q*.9).g; float bd=dot(d,normalize(vec3(.62,-.42,.36))); float band=exp(-bd*bd*9.); float dim=1.-uDawn;
 c+=(uN1*smoothstep(.42,.85,n*.6+n2*.45)*.5+uN2*smoothstep(.45,.9,n2*.7+n3*.32)*.42)*(.3+band)*up*dim; c+=vec3(.75,.68,1.)*band*pow(n2,2.)*.22*up*dim;
 float m=dot(d,uMoonVis); float md=acos(clamp(m,-1.,1.))/max(uS.y,.001);
 float s=star(d,95.,.972)+star(d.zxy,150.,.976)*.8+star(d.yzx,60.,.985)*1.6+band*star(d,230.,.955)*.6; c+=vec3(.92,.88,1.)*s*uS.x*up*dim*step(1.06,md)*1.5;
 if(uS.y>0.&&md<1.6){ vec3 r=normalize(cross(vec3(0.,1.,0.),uMoonVis)),u=cross(uMoonVis,r); vec2 e=vec2(dot(d,r),dot(d,u))/uS.y; float z=sqrt(max(0.,1.-dot(e,e))); vec2 w=e/(.6+.55*z); float k=texture2D(uNoise,w*.15+.31).r,k2=texture2D(uNoise,w*.42+.7).r,k3=texture2D(uNoise,w*.3+.2).a; float kc=texture2D(uNoise,w*.21+.55).r; float sh=1.1-.34*smoothstep(.47,.6,k)-.2*smoothstep(.5,.66,k2)-.12*smoothstep(.52,.6,kc)+.06*k3*0.; float disc=smoothstep(1.02,.985,md); vec3 mc=uMoonCol*vec3(1.05,1.02,1.)*sh*(.6+.42*z)*1.12; c=mix(c,mc,disc*(1.-uDawn*.45)); }
 if(uS.y>0.){ float ho=max(md-1.,0.); c+=uMoonCol*(exp(-ho*5.5)*.3+exp(-ho*1.5)*.14)*step(1.,md)*dim; }
 float cl=texture2D(uNoise,vec2(atan(d.x,-d.z)*.55+uTime*.0012,d.y*2.6)).r*.65+texture2D(uNoise,vec2(atan(d.x,-d.z)*1.4-uTime*.0018,d.y*6.)).r*.35; float cm=smoothstep(.52,.78,cl)*smoothstep(.0,.07,d.y)*smoothstep(.42,.12,d.y); c=mix(c,mix(uSkyHor*1.15,uMoonCol,.18+.35*pow(max(m,0.),12.)),cm*.5);
 if(uS.z>0.&&d.y>.04){ vec3 au=vec3(0.); float w=1.,jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<18;i++){ float f=(float(i)+jt)/18.; float hh=(.75+f*.75)/(d.y+.12); vec2 p=d.xz*hh; float a=texture2D(uNoise,p*.045+vec2(uTime*.0035,-uTime*.002)).r; float b=texture2D(uNoise,p*.085+vec2(a*.5,uTime*.005)).r; float ray=.55+.75*texture2D(uNoise,p*.42+vec2(uTime*.01,0.)).g; float r=pow(max(0.,1.-abs(b-.5)*9.),2.2)*smoothstep(.28,.5,a)*ray; vec3 cc=mix(vec3(.18,1.,.62),mix(vec3(.4,.35,1.),vec3(1.,.3,.85),f),smoothstep(.05,.85,f)); au+=cc*r*w*(1.-f*.75); } c+=au*.62*uS.z*smoothstep(.04,.2,d.y)*dim; }
 gl_FragColor=vec4(c,1.); }`
  });
  const backMat = (kind, h0, h1) => new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false,
    uniforms: Object.assign({ uK: { value: new V4({ tree: 0, mesa: 1, spire: 2, peak: 3, cloud: 4 }[kind], h0, h1, 0) } }, U),
    vertexShader: 'varying vec3 vP; varying vec3 vWP; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP,vWP; uniform vec4 uK; ${MFG.GLSL}
float N(float x,float r){ return texture2D(uNoise,vec2(x,r)).r; }
void main(){ float a=atan(vP.x,-vP.z)/6.2831853; float r=length(vP.xz); float o=r*.0131; float hh;
 float b=N(a*3.,o),f=N(a*11.,o+.3),g=texture2D(uNoise,vec2(a*40.,o+.6)).g,t=texture2D(uNoise,vec2(a*90.,o)).g;
 if(uK.x<.5) hh=b*.7+f*.25+abs(fract(a*70.+g*.7)-.5)*.16+t*.06; else if(uK.x<1.5) hh=smoothstep(.4,.56,b)*.75+f*.2+.12+g*.03; else if(uK.x<2.5) hh=b*.45+pow(abs(fract(a*26.+f)-.5)*2.,2.)*.5+g*.05; else if(uK.x<3.5) hh=(1.-abs(b-.5)*2.)*.35+(1.-abs(f-.5)*2.)*.34+pow(abs(fract(a*9.+b*1.7)-.5)*2.,1.4)*.4+g*.05; else hh=b*.7+f*.35+g*.12;
 float top=mix(uK.y,uK.z,hh); float y=vP.y; float al=smoothstep(top,top-(uK.x>3.5?5.:.35),y); if(al<.01) discard;
 vec3 d=normalize(vWP-cameraPosition); vec3 base=skyGrad(vec3(d.x,abs(d.y)*.5+.02,d.z)); float q=clamp(y/top,0.,1.); vec3 c=mix(uFogNear*.95+base*.12,uSkyMid*.62+uFogNear*.18,q); c=mix(base*.92,c,(uK.x>3.5?.28:.72)*smoothstep(-.1,.7,q)*(r>170.?.62:1.)); float rim=smoothstep(top-(uK.x>2.5?3.2:1.2),top,y); if(uK.x<1.5||uK.x>2.5) c+=uMoonCol*rim*.1*(.4+pow(max(dot(d,uMoonVis),0.),6.)*1.6); if(uK.x>2.5&&uK.x<3.5){ float rk=texture2D(uNoise,vec2(a*13.+y*.012,y*.021+a*3.)).r,rk2=texture2D(uNoise,vec2(a*31.-y*.02,y*.05)).r; float sn=smoothstep(.42,.62,q*.75+(rk-.5)*1.1+(rk2-.5)*.35); c=mix(c*(.82+.3*rk2),mix(c,uMoonCol*.62+uSkyHor*.18,.62),sn); } gl_FragColor=vec4(c,al); }`
  });

  /* ---------- Water and ice ---------- */
  MFG.water = o => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: Object.assign({ uDeep: { value: new Col(o.deep || '#141c5c') }, uShal: { value: new Col(o.shallow || '#3f7fa8') }, uW: { value: new V4(o.wave === undefined ? 1 : o.wave, o.ice ? 1 : 0, o.warm ? 1 : 0, o.y || 0) }, uPool: { value: new V4(o.x || 0, o.z || 0, o.r || 0, o.alpha || 0.92) } }, U),
    vertexShader: 'varying vec3 vWP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vWP; uniform vec3 uDeep,uShal; uniform vec4 uW,uPool,uWalker; uniform sampler2D uGround,uTrail,tRef; uniform mat4 uRefM; uniform vec2 uRef; uniform float uGroundR; ${MFG.GLSL}
void main(){ vec3 V=normalize(cameraPosition-vWP); vec2 p=vWP.xz; float dep; if(uPool.z>0.){ float r=distance(p,uPool.xy)/uPool.z; if(r>1.) discard; dep=(1.-r)*1.4; } else dep=uW.w-texture2D(uGround,p/(2.*uGroundR)+.5).r;
 if(dep<-.12) discard;
 vec3 n1=texture2D(uNoise,p*.055+uTime*vec2(.011,.007)).rga,n2=texture2D(uNoise,p*.14-uTime*vec2(.009,.015)).gra; vec2 w=(vec2(n1.x+n2.x,n1.y+n2.y)-1.)*.42*uW.x;
 vec2 e=p-uWalker.xy; float rd=length(e); float rp=(sin(rd*8.-uTime*8.)*.5+sin(rd*13.-uTime*9.)*.25)*exp(-rd*.75)*uWalker.z; w+=e/max(rd,.05)*rp*.55;
 vec3 N=normalize(vec3(w.x,1.,w.y)),R=reflect(-V,N); R.y=abs(R.y)+.01; float nv=max(dot(N,V),0.),fr=uW.y>.5?.3+.7*pow(1.-nv,3.):.3+.7*pow(1.-nv,2.6);
 vec3 sky=skyGrad(R); { float hz=.1+.07*texture2D(uNoise,vec2(atan(R.x,-R.z)*.9,.3)).r+.05*texture2D(uNoise,vec2(atan(R.x,-R.z)*4.,.7)).r; sky=mix(sky,uFogNear*.42+uSkyMid*.16,smoothstep(hz+.035,hz-.03,R.y)*.8); }
 if(uRef.x>.5&&abs(vWP.y-uRef.y)<.2){ vec4 rp=uRefM*vec4(vWP,1.); vec2 ru=rp.xy/rp.w+w*vec2(.07,.13); sky=texture2D(tRef,clamp(ru,vec2(.003),vec2(.997))).rgb*vec3(.94,.95,1.); }
 float md=max(dot(normalize(R),uMoonVis),0.); sky+=uMoonCol*(pow(md,420.)*5.+pow(md,60.)*.5);
 vec3 c;
 if(uW.y>.5){ float cr=pow(texture2D(uNoise,p*.05).a,3.)*.55+pow(texture2D(uNoise,p*.13+.4).a,4.)*.4; float fr2=texture2D(uNoise,p*.09).r; c=mix(uDeep,uShal,fr2*.6+.2)+vec3(.75,.85,1.)*cr*.5; c=mix(c,sky,fr*.75+.16); c+=vec3(.9,.95,1.)*smoothstep(.72,.95,fr2)*.12; float sp=step(.992,texture2D(uNoise,p*1.9).b); c+=sp*.7*pow(md+.2,3.); }
 else { c=mix(uShal*.5,uDeep*.42,smoothstep(0.,.6,dep)); float ca=min(texture2D(uNoise,p*.12+uTime*.02).a,texture2D(uNoise,p*.15-uTime*.017).a)*1.6; c+=uShal*ca*.5*smoothstep(.9,.05,dep); c=mix(c,sky,fr*.94+.03);
  float st=step(.9965,texture2D(uNoise,(p+R.xz*3.+w*4.)*.21).b); c+=st*.8*(.4+.6*sin(uTime*2.+p.x*9.)); float fo=smoothstep(.13+.05*sin(uTime*1.1+n1.x*14.),.0,dep)*smoothstep(-.12,.0,dep); c+=mix(uMoonCol,uShal,.3)*fo*.5; if(uW.z>.5) c+=vec3(.2,.9,.75)*.28*(1.-smoothstep(0.,1.3,dep)*.4); }
 { vec3 L=uLan.xyz-vWP; float d=length(L),a=max(1.-d/uLan.w,0.); float g=pow(max(dot(normalize(R),L/d),0.),uW.y>.5?26.:44.); c+=uLanCol*(a*a*.16+g*a*1.5); }
 for(int i=0;i<4;i++){ vec3 L=uGlowP[i].xyz-vWP; float d=length(L),a=max(1.-d/(uGlowP[i].w*1.7),0.); float g=pow(max(dot(normalize(R),L/max(d,.01)),0.),34.); c+=uGlowC[i]*(a*a*.14+g*a*1.1); }
 c+=pulseGlow(vWP)*.55; float al=mix(smoothstep(-.12,.12,dep)*uPool.w,1.,fr*.6); if(uPool.z>0.) al*=smoothstep(0.,.12,dep); c=applyFog(c,vWP); gl_FragColor=vec4(c,al); }`
  });

  /* ---------- Grass and blooming flowers: small tiles that follow the explorer ---------- */
  const tileVert = `
uniform sampler2D uGround,uTrail; uniform float uGroundR; uniform vec3 uCen; uniform vec4 uWalker; attribute vec2 aOff; attribute vec4 aRnd;
vec2 wrapP(){ vec2 b=(aOff-.5)*uCen.z; return b+uCen.z*floor((uCen.xy-b)/uCen.z+.5); }
`;
  const lit = `
vec3 litAt(vec3 wp,vec3 col,float t){ vec3 c=col*(uSkyMid*.85+uSkyHor*.3+uFogNear*.25); c+=col*uMoonCol*(uCookie.x>0.?(.2+cookie(wp)*uCookie.x*.42):.55)*(.3+.7*t); vec3 L=uLan.xyz-wp; float d=length(L),a=max(1.-d/uLan.w,0.); c+=col*uLanCol*a*a*2.1*(.45+.55*t); for(int i=0;i<4;i++){ float e=max(1.-distance(uGlowP[i].xyz,wp)/uGlowP[i].w,0.); c+=col*uGlowC[i]*e*e*(.5+.5*t); } c+=pulseGlow(wp)*(.12+.75*t*t); return c; }
`;
  MFG.grassMesh = (g, max, size) => {
    const pos = [], ix = [], rnd = MFG.rng(5); // one tuft: three bent blades
    for (let b = 0; b < 3; b++) { const o = pos.length / 3, a = b * 2.1; for (let j = 0; j < 3; j++) { const t = j / 2.6; pos.push(-(1 - t * 0.55), t, a, 1 - t * 0.55, t, a); } pos.push(0, 1, a); ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4, o + 4, o + 3, o + 5, o + 4, o + 5, o + 6); }
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(ix);
    const off = new Float32Array(max * 2), rn = new Float32Array(max * 4); for (let i = 0; i < max; i++) { off[i * 2] = rnd(); off[i * 2 + 1] = rnd(); for (let j = 0; j < 4; j++) rn[i * 4 + j] = rnd(); }
    q.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); q.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rn, 4)); q.instanceCount = max;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: Object.assign({ uCen: { value: new V3(0, 0, size) }, uGa: { value: new Col(g.a) }, uGb: { value: new Col(g.b) }, uGc: { value: new Col(g.c) }, uGp: { value: new V4(g.h, g.w, g.d, g.sea || 0) } }, U),
      vertexShader: `varying vec3 vC; ${MFG.GLSL} ${tileVert} ${lit} uniform vec3 uGa,uGb,uGc; uniform vec4 uGp,uClear;
void main(){ vec2 p=wrapP(); vec4 g=texture2D(uGround,p/(2.*uGroundR)+.5); float ed=1.-smoothstep(.36,.5,max(abs(p.x-uCen.x),abs(p.y-uCen.y))/uCen.z); float nz=texture2D(uNoise,p*.031).r; float k=step(aRnd.x,g.g*uGp.z)*ed; float h=uGp.x*(.55+.75*aRnd.y)*(.6+.8*nz)*mix(.35,1.,g.g);
 float t=position.y,a=position.z+aRnd.z*6.283; vec2 dr=vec2(cos(a),sin(a)),sd=vec2(-dr.y,dr.x); vec3 w=vec3(p.x,g.r-.04,p.y); w.xz+=dr*.09*(1.+aRnd.w); w.xz+=sd*position.x*uGp.y*(1.+.5*aRnd.w);
 float gust=texture2D(uNoise,p*.012+uTime*vec2(.03,.018)).r; float sp=uGp.w>.5?.9:1.9; vec2 wd=vec2(sin(uTime*sp+p.x*.4+p.y*.3+aRnd.w*2.),cos(uTime*sp*.8+p.y*.45))*(.07+.2*gust)*(uGp.w>.5?2.2:1.); vec2 bend=dr*(.22+.3*aRnd.w)*h+wd*h*1.4;
 vec2 e=p-uWalker.xy; float el=length(e); bend+=e/max(el,.05)*smoothstep(1.05,.1,el)*.55; h*=1.-.55*smoothstep(.8,.1,el); h*=1.-uClear.w*smoothstep(uClear.z,uClear.z*.55,distance(p,uClear.xy)); w.xz+=bend*t*t; w.y+=h*t*k*(1.-.25*dot(bend,bend));
 if(k<.5) w.y-=2.; vec3 col=mix(uGa,mix(uGb,uGc,smoothstep(.4,.66,nz+.22*(aRnd.w-.5))),t*t*.55+t*.45); col*=.78+.5*aRnd.y; float tr=texture2D(uTrail,p/(2.*uGroundR)+.5).r; vC=applyFog(litAt(w,col,t)+uPulseCol*tr*t*t*.07,w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }'
    });
    const mesh = new THREE.Mesh(q, m); mesh.frustumCulled = false; mesh.userData.max = max; return mesh;
  };
  MFG.flowerMesh = (cols, max, size, sea) => {
    const pos = [], ix = [], rnd = MFG.rng(9); // position = (across, along, petal index); index -1 stem, -2 heart
    const strip = (id, n) => { const o = pos.length / 3; for (let j = 0; j <= n; j++) { const t = j / n; pos.push(-1, t, id, 1, t, id); if (j < n) { const a = o + j * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } };
    strip(-1, 2); for (let i = 0; i < 6; i++) strip(i, 3); { const o = pos.length / 3; for (let i = 0; i < 6; i++) pos.push(Math.cos(i / 6 * TAU), Math.sin(i / 6 * TAU), -2); for (let i = 1; i < 5; i++) ix.push(o, o + i, o + i + 1); }
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(ix);
    const off = new Float32Array(max * 2), rn = new Float32Array(max * 4); for (let i = 0; i < max; i++) { off[i * 2] = rnd(); off[i * 2 + 1] = rnd(); for (let j = 0; j < 4; j++) rn[i * 4 + j] = rnd(); }
    q.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); q.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rn, 4)); q.instanceCount = max;
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: Object.assign({ uCen: { value: new V3(0, 0, size) }, uF1: { value: new Col(cols[0]) }, uF2: { value: new Col(cols[1]) }, uF3: { value: new Col(cols[2]) } }, U),
      vertexShader: `varying vec3 vC; ${MFG.GLSL} ${tileVert} ${lit} uniform vec3 uF1,uF2,uF3;
void main(){ vec2 p=wrapP(); vec4 g=texture2D(uGround,p/(2.*uGroundR)+.5); float ed=1.-smoothstep(.38,.5,max(abs(p.x-uCen.x),abs(p.y-uCen.y))/uCen.z); float cl=texture2D(uNoise,p*.027+.37).r; float k=step(.22,g.g)*step(aRnd.x*.75+.18,cl*1.15)*ed;
 float tr=texture2D(uTrail,p/(2.*uGroundR)+.5).r; float ld=distance(uLan.xyz,vec3(p.x,g.r,p.y)); float op=clamp(max(tr*1.25,smoothstep(6.,2.4,ld))-aRnd.y*.16,0.,1.); op=op*op*(3.-2.*op); float s=(.75+.65*aRnd.z)*k; float H=(.24+.26*aRnd.w)*s*(.72+.28*op);
 vec2 sw=vec2(sin(uTime*1.6+p.x*.5+aRnd.y*3.),cos(uTime*1.3+p.y*.5))*.05; vec3 c0=aRnd.z<.45?uF1:aRnd.z<.75?uF2:uF3; vec3 o=vec3(p.x,g.r-.03,p.y),w; vec3 col; float t=position.y,gl=0.;
 if(position.z<-1.5){ w=o+vec3(sw.x,H+.02*s,sw.y)+vec3(position.x,.15,position.y)*.034*s*(.6+.6*op); col=vec3(1.,.86,.52); gl=.25+1.5*op; }
 else if(position.z<-.5){ w=o+vec3(sw.x*t+position.x*.008,H*t,sw.y*t); col=vec3(.12,.24,.3); }
 else { float a=position.z*1.0472+aRnd.y*6.; float tilt=mix(1.42,.32,op)-t*op*.35; float L=.155*s*(.7+.5*op); float wd=.062*s*sin(min(t*1.12+.12,1.)*3.0)*mix(.62,1.,op); vec2 dr=vec2(cos(a),sin(a)); w=o+vec3(sw.x,H,sw.y)+vec3(dr.x*cos(tilt),sin(tilt),dr.y*cos(tilt))*L*t+vec3(-dr.y,0.,dr.x)*position.x*wd; col=mix(c0*.5,c0,t); gl=(.1+.75*op)*(.35+.65*t); }
 if(k<.5) w.y-=3.; vC=applyFog(litAt(w,col,.9)+col*gl*.62,w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }'
    });
    const mesh = new THREE.Mesh(q, m); mesh.frustumCulled = false; mesh.userData.max = max; return mesh;
  };

  /* ---------- Floating specks: fireflies, snow, petals, bubbles, dust ---------- */
  MFG.specks = (kind, c1, c2, max) => {
    const K = { fly: [0, 0, 1], mote: [0.05, 0, 1], snow: [-0.75, 0, 0], petal: [-0.55, 1, 0], bubble: [0.85, 2, 1] }[kind], box = { fly: [44, 5, 44], mote: [40, 11, 40], snow: [40, 16, 40], petal: [44, 15, 44], bubble: [40, 15, 40] }[kind], rnd = MFG.rng(kind.length * 31), pos = new Float32Array(max * 3), rn = new Float32Array(max * 4);
    for (let i = 0; i < max; i++) { for (let j = 0; j < 3; j++) pos[i * 3 + j] = rnd(); for (let j = 0; j < 4; j++) rn[i * 4 + j] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(rn, 4));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: K[2] ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: Object.assign({ uC1: { value: new Col(c1) }, uC2: { value: new Col(c2) }, uB: { value: new V3(...box) }, uK: { value: new V4({ fly: 0, mote: 1, snow: 2, petal: 3, bubble: 4 }[kind], K[0], 1, 0) }, uCen: { value: new V3() }, uH: { value: 800 } }, U),
      vertexShader: `attribute vec4 aRnd; uniform vec3 uB,uC1,uC2,uCen; uniform vec4 uK; uniform float uH; varying vec3 vC; varying float vA,vR; ${MFG.GLSL}
void main(){ vec3 b=position*uB; float t=uTime; b.y+=t*uK.y*(.6+.8*aRnd.x);
 if(uK.x<.5) b+=vec3(sin(t*.5+aRnd.x*40.)*1.6+sin(t*1.3+aRnd.y*30.)*.4,sin(t*.7+aRnd.z*30.)*.7,cos(t*.45+aRnd.w*40.)*1.6); else if(uK.x<1.5) b+=vec3(sin(t*.2+aRnd.x*30.),0.,cos(t*.17+aRnd.y*30.))*1.2; else b+=vec3(sin(t*(.6+aRnd.x)+aRnd.y*30.)*.8+t*(uK.x>3.5?0.:.35),0.,cos(t*(.5+aRnd.z)+aRnd.w*30.)*.8);
 vec3 c=uCen-uB*vec3(.5,.12,.5); vec3 w=c+mod(b-c,uB); vec3 q=abs((w-c)/uB-.5)*2.; float ed=(1.-smoothstep(.75,1.,q.x))*(1.-smoothstep(.75,1.,q.z))*(1.-smoothstep(.85,1.,q.y));
 vC=mix(uC1,uC2,step(.5,aRnd.w)); float s; vR=aRnd.x*6.28+t*(aRnd.y-.5)*3.;
 if(uK.x<.5){ float bl=pow(.5+.5*sin(t*(1.+aRnd.y*1.4)+aRnd.z*50.),3.); vA=bl*.95; s=.13+.07*aRnd.x; vC*=1.7; } else if(uK.x<1.5){ vA=.32*(.5+.5*sin(t*.8+aRnd.z*40.)); s=.05+.05*aRnd.x; } else if(uK.x<2.5){ vA=.85; s=.045+.06*aRnd.x; } else if(uK.x<3.5){ vA=.92; s=.13+.08*aRnd.x; vec3 L=uLan.xyz-w; vC=vC*(uSkyHor*.75+uMoonCol*.35)+vC*uLanCol*pow(max(1.-length(L)/uLan.w,0.),2.)*2.; } else { vA=.6; s=.09+.17*aRnd.x*aRnd.x; }
 vec4 mv=viewMatrix*vec4(w,1.); float d=-mv.z; vA*=ed*smoothstep(.8,2.4,d)*exp(-pow(d*uFogP.x,1.6)); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(s*uH/max(d,.5),1.,90.); }`,
      fragmentShader: `varying vec3 vC; varying float vA,vR; uniform vec4 uK;
void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p),a; if(uK.x>2.5&&uK.x<3.5){ float c=cos(vR),s=sin(vR); p=mat2(c,-s,s,c)*p; p.y*=1.7+.7*sin(vR*2.); p.x+=p.y*p.y*.3; a=smoothstep(.95,.7,length(p)); } else if(uK.x>3.5){ a=smoothstep(1.,.88,r)*(.12+.75*smoothstep(.6,.95,r))+smoothstep(.28,.0,length(p-vec2(-.35,-.38)))*.9; } else a=pow(max(1.-r,0.),2.)+smoothstep(.32,.0,r)*.8; if(a*vA<.004) discard; gl_FragColor=vec4(vC,a*vA); }`
    });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.userData.max = max; return o;
  };
  /* A rising plume: steam, bubbles or sparks, in local space. */
  MFG.plume = o => {
    const n = o.n || 40, pos = new Float32Array(n * 3), rn = new Float32Array(n * 4), rnd = MFG.rng(o.seed || 3); for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * (o.r || 0.3); pos[i * 3] = Math.cos(a) * q; pos[i * 3 + 2] = Math.sin(a) * q; for (let j = 0; j < 4; j++) rn[i * 4 + j] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRnd', new THREE.BufferAttribute(rn, 4)); const bub = o.kind === 'bubble';
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: o.kind === 'steam' ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: Object.assign({ uC1: { value: new Col(o.color || '#ffffff') }, uK: { value: new V4(bub ? 1 : 0, o.h || 4, o.speed || 0.2, o.size || 1) }, uA: { value: o.a === undefined ? 1 : o.a }, uH: { value: 800 } }, U),
      vertexShader: `attribute vec4 aRnd; uniform vec4 uK; uniform float uH; varying float vA,vR; varying vec3 vP; ${MFG.GLSL} void main(){ float f=fract(aRnd.x+uTime*uK.z*(.7+.6*aRnd.y)); vec3 w=(modelMatrix*vec4(position*(1.+f*.9),1.)).xyz; w.y+=f*uK.y; w.x+=sin(f*6.+aRnd.z*30.+uTime*.5)*.25*(.3+f); w.z+=cos(f*5.+aRnd.w*30.)*.25*(.3+f); vP=w; vR=aRnd.z*6.28+uTime*.15; vec4 mv=viewMatrix*vec4(w,1.); float d=-mv.z; vA=smoothstep(0.,.18,f)*smoothstep(1.,.45,f)*exp(-pow(d*uFogP.x,1.6))*smoothstep(.7,2.5,d); float s=uK.x>.5?(.07+.16*aRnd.w*aRnd.w):(.7+1.5*f); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(s*uK.w*uH/max(d,.5),1.,260.); }`,
      fragmentShader: `varying float vA,vR; varying vec3 vP; uniform vec3 uC1; uniform vec4 uK; uniform float uA; ${MFG.GLSL} void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p),a; vec3 c=uC1; if(uK.x>.5) a=smoothstep(1.,.88,r)*(.15+.8*smoothstep(.6,.95,r))+smoothstep(.28,.0,length(p-vec2(-.35,-.38))); else { float n=texture2D(uNoise,gl_PointCoord*.22+vR).r; a=pow(max(1.-r,0.),1.5)*smoothstep(.25,.75,n)*.34; vec3 L=uLan.xyz-vP; c=c*(uSkyHor*.75+uMoonCol*.22)+uLanCol*pow(max(1.-length(L)/uLan.w,0.),2.)*.6; } gl_FragColor=vec4(c,a*vA*uA); }` });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  };
  /* A soft standing beam of light. */
  MFG.beam = (r, h, color, a) => { const g = new THREE.CylinderGeometry(r * 0.55, r, h, 28, 1, true); g.translate(0, h / 2, 0); const m = MFG.glowMat({ color, a, frag: `vec3 V=normalize(cameraPosition-vWP); float e=pow(abs(dot(normalize(vec3(vN.x,0.,vN.z)),normalize(vec3(V.x,0.,V.z)))),2.6); float n=texture2D(uNoise,vec2(vUv.x+uTime*.008,vUv.y*.09-uTime*.004)).r; vec3 c=uC; float a=uA*e*smoothstep(1.,.25,vUv.y)*smoothstep(0.,.03,vUv.y)*(.35+1.1*smoothstep(.3,.75,n));` }); const q = new THREE.Mesh(g, m); q.renderOrder = 6; return q; };
  /* Soft glowing dots placed at fixed points (one draw call for many). */
  MFG.halos = list => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(q => [q[0], q[1], q[2]]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(q => { const c = new Col(q[3]); return [c.r, c.g, c.b]; }), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(list.map(q => q[4]), 1)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: Object.assign({ uH: { value: 800 }, uA: { value: 0.5 } }, U), vertexShader: `attribute float aS; uniform float uH; varying vec3 vC; varying float vA; ${MFG.GLSL} void main(){ vec4 w=modelMatrix*vec4(position,1.); vec4 mv=viewMatrix*w; float d=-mv.z; vC=color; vA=exp(-pow(d*uFogP.x,1.6))*(.85+.15*sin(uTime*1.7+position.x*3.)); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aS*uH/max(d,.5),1.,420.); }`, fragmentShader: 'varying vec3 vC; varying float vA; uniform float uA; void main(){ float r=length(gl_PointCoord*2.-1.); float a=pow(max(1.-r,0.),2.4); gl_FragColor=vec4(vC,a*vA*uA); }' }); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; return p; };

  /* ---------- Star whale ---------- */
  MFG.starWhale = () => {
    const { E, C, M } = MFG.shape, w = '#c9b8ff'; const geo = MFG.sculpt([E(0, 0, 1.2, 1.15, 1.05, 2.6, w), C(0, 0, 0, 0, 0.1, -3.4, 0.95, 0.26, w), M(E(0.95, 0.12, -4.0, 1.05, 0.16, 0.48, w, { rot: [0, 0.5, 0] })), M(E(1.65, -0.5, 1.5, 1.1, 0.19, 0.48, w, { rot: [0, 0.6, -0.4] })), E(0, 0.95, -0.9, 0.16, 0.3, 0.44, w)].flat(3), { res: 74, k: 0.5 });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({ uA: { value: 0 } }, U),
      vertexShader: 'varying vec3 vN,vV,vO; uniform float uTime; void main(){ vec3 p=position; vO=p; float w=sin(uTime*.7+p.z*.45)*.16*(3.-p.z)*.35; p.y+=w; p.y+=abs(p.x)*sin(uTime*.7+.8)*.18*smoothstep(.8,2.4,abs(p.x)); vec4 q=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-q.xyz); gl_Position=projectionMatrix*viewMatrix*q; }',
      fragmentShader: `varying vec3 vN,vV,vO; uniform float uA; ${MFG.GLSL} vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2); vec3 q=vO*7.; vec3 i=floor(q),e=fract(q)-.5,h=h3(i); float s=step(.8,h.x)*smoothstep(.22,.0,length(e-(h-.5)*.5))*(.6+.4*sin(uTime*2.+h.y*40.)); float gr=smoothstep(.35,.5,abs(fract(vO.x*4.)-.5))*smoothstep(0.,-.4,vO.y)*step(.2,vO.z)*.35; vec3 c=mix(vec3(.42,.35,1.),vec3(.95,.6,1.),f)*(f*.9+.07+gr*.4)+vec3(1.,.95,1.)*s*2.2; c+=vec3(1.,.9,.75)*smoothstep(.17,.06,distance(vec3(abs(vO.x),vO.y,vO.z),vec3(.98,-.02,2.45)))*2.; gl_FragColor=vec4(c,uA); }` });
    const g = new THREE.Group(), b = new THREE.Mesh(geo, m); b.frustumCulled = false; g.add(b); g.userData.m = m; g.visible = false; return g;
  };

  /* ---------- World ---------- */
  const _c = new Col(), _c2 = new Col(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
  class World {
    constructor(id, seed) {
      this.id = id; this.t = TH[id]; this.rnd = MFG.rng(seed || (id.length * 977 + id.charCodeAt(0) * 13)); this.scene = new THREE.Scene(); this.col = []; this.plats = []; this.anim = []; this.glows = []; this.halo = []; this.disposables = []; this.R = this.t.island ? 33 : 61; this.dawn = 0; this.lands = {}; this.R0 = 80;
      this.marks = []; this.paths = []; this.pools = []; this.mirrors = [];
    }
    noMirror() { return [this.grass, this.flowers].concat(this.specks, this.pools, MFG.game && MFG.game.prints ? [MFG.game.prints.me] : [], MFG.game && MFG.game.halo ? [MFG.game.halo] : []); }
    /* landmark positions and the winding paths that lead to them */
    layout(list) {
      const rr = [27, 43, 30, 45, 26, 41], r = this.rnd, off = 0.5 + r() * 0.2;
      list.forEach((d, i) => { const a = i / list.length * TAU + off + r.range(-0.16, 0.16), q = rr[i % 6] + r.range(-2, 2); this.marks.push({ def: d, id: d.id, name: d.name, x: Math.sin(a) * q, z: -Math.cos(a) * q, r: { 'frozen-lake': 9.5, waterhole: 7.5, 'little-waterfall': 5.5, 'lantern-steps': 6.5, 'steamy-spring': 5, 'cattail-island': 5.5 }[d.id] || 5, face: 0 }); });
      this.marks.forEach(m => { m.face = Math.atan2(-m.x, -m.z); const n = [], mx = m.x * 0.5 - m.z * 0.16 * (r() < 0.5 ? 1 : -1), mz = m.z * 0.5 + m.x * 0.16 * (r() < 0.5 ? 1 : -1); for (let i = 0; i <= 26; i++) { const t = i / 26 * 0.93, u = 1 - t; n.push([2 * u * t * mx + t * t * m.x, 2 * u * t * mz + t * t * m.z]); } this.paths.push(n); });
    }
    pathDist(x, z) { let d = 1e9; for (const p of this.paths) for (let i = 0; i < p.length; i++) { const a = p[i][0] - x, b = p[i][1] - z, q = a * a + b * b; if (q < d) d = q; } return Math.sqrt(d); }
    rawH(x, z) {
      const t = this.t, r = Math.hypot(x, z), o = this.id.length * 7.3; let h = (fbm2(x * 0.021 + o, z * 0.021 - o, 4) - 0.5) * 2 * t.amp + (noise2(x * 0.11 + o, z * 0.11) - 0.5) * 0.3 * Math.min(1, t.amp);
      if (t.terrace) { const s = h / 0.9, f = Math.floor(s), e = s - f; h = (f + smooth(0.25, 0.75, e)) * 0.9; }
      if (t.water !== undefined) h = h * 0.62 + 0.02 + smooth(48, 66, r) * 0.8;
      h *= smooth(2, 12, r) * 0.8 + 0.2; if (t.water !== undefined) h += (1 - smooth(4, 11, r)) * 0.42;
      if (t.rim) h += smooth(this.R - 3, this.R + 26, r) * t.rim * (0.45 + 0.9 * fbm2(x * 0.035 + 5, z * 0.035, 3));
      if (t.under) h += Math.sin(x * 1.1 + noise2(x * 0.2, z * 0.2) * 6) * 0.035;
      for (const m of this.marks) { const d = Math.hypot(x - m.x, z - m.z), k = 1 - smooth(m.r * 0.72, m.r * 1.75, d); if (k > 0) h = lerp(h, m.h, k); if (m.mound) h += (1 - smooth(0, 8, d)) * 0; if (m.pool) { const e = Math.hypot(x - m.px, z - m.pz); h -= (1 - smooth(m.pool.r * 0.55, m.pool.r * 1.06, e)) * (m.pool.depth || 0); } if (m.dig) { const lx = (x - m.x) * Math.cos(m.face) - (z - m.z) * Math.sin(m.face), lz = (x - m.x) * Math.sin(m.face) + (z - m.z) * Math.cos(m.face); h -= Math.exp(-Math.pow(lx / 3.1, 2) - Math.pow(lz / 7, 2)) * m.dig; } }
      if (this.extraH) h = this.extraH(x, z, h);
      if (t.island) h -= Math.pow(Math.max(0, r - 34 - noise2(x * 0.12, z * 0.12) * 3), 1.55) * 0.75;
      return h;
    }
    build(list, opt) {
      opt = opt || {}; const t = this.t, sc = this.scene, S = this; this.layout(list || []);
      const built = {}; this.marks.forEach(m => { const f = P.land[m.id](this.rnd); built[m.id] = f; m.f = f; m.h = t.water !== undefined ? { 'giant-lotus': -0.42, 'crooked-bridge': 0.32, willow: 0.42, rowboat: 0.24, 'cattail-island': 0.2, 'log-dam': -0.02 }[m.id] || 0.2 : clamp(this.rawHsafe(m), -0.6, 1.8); if (m.id === 'crooked-bridge') m.dig = 0.95; const w = this.local(m, f.pool ? f.pool.x || 0 : 0, f.pool ? f.pool.z || 0 : 0); m.pool = f.pool; m.px = w[0]; m.pz = w[1]; });
      /* height grid and ground texture */
      const n = (this.n = 257), R = this.R0, H = (this.H = new Float32Array(n * n)), tx = new Uint16Array(n * n * 4), hf = THREE.DataUtils.toHalfFloat, PD = (this.PD = new Float32Array(n * n));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * R, z = (j / (n - 1) * 2 - 1) * R; H[i + j * n] = this.rawH(x, z); PD[i + j * n] = this.pathDist(x, z); }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) * 2 - 1) * R, z = (j / (n - 1) * 2 - 1) * R, k = i + j * n, h = H[k]; let d = smooth(0.7, 2, PD[k]) * (0.45 + 0.75 * smooth(0.3, 0.6, fbm2(x * 0.06 + 3, z * 0.06, 3)));
        if (t.water !== undefined) d *= smooth(0.0, 0.2, h); for (const m of this.marks) { const e = Math.hypot(x - m.px, z - m.pz), q = m.pool ? m.pool.r + 0.3 : { 'mushroom-ring': 2.6, igloo: 2.8, 'quiet-pavilion': 3.4, 'moon-gate': 1.5, 'giant-clam': 2.6, 'hollow-oak': 2.4 }[m.id] || 1.2; d *= smooth(q, q + 1.2, e); }
        if (opt.mask) d *= opt.mask(x, z); d *= smooth(0.6, 2.4, Math.hypot(x, z)); if (t.island) d *= 1 - smooth(31, 34, Math.hypot(x, z));
        tx[k * 4] = hf(h); tx[k * 4 + 1] = hf(clamp(d, 0, 1)); tx[k * 4 + 2] = hf(0); tx[k * 4 + 3] = hf(1);
      }
      this.gtex = new THREE.DataTexture(tx, n, n, THREE.RGBAFormat, THREE.HalfFloatType); this.gtex.minFilter = this.gtex.magFilter = THREE.LinearFilter; this.gtex.needsUpdate = true;
      this.trail = new Float32Array(160 * 160); this.trailB = new Uint8Array(160 * 160); this.ttex = new THREE.DataTexture(this.trailB, 160, 160, THREE.RedFormat); this.ttex.minFilter = this.ttex.magFilter = THREE.LinearFilter; this.ttex.unpackAlignment = 1; this.ttex.needsUpdate = true;
      /* terrain */
      const N = MFG.R.mobile ? 150 : 200, X = t.island ? 62 : 150, pos = new Float32Array((N + 1) * (N + 1) * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length), aux = new Float32Array((N + 1) * (N + 1) * 2), ix = [], g0 = new Col(t.ground[0]), g1 = new Col(t.ground[1]), g2 = new Col(t.ground[2]), gp = new Col(t.path);
      const wv = u => { const s = u * 2 - 1; return Math.sign(s) * Math.pow(Math.abs(s), 1.25) * X; };
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const x = wv(i / N), z = wv(j / N), k = i + j * (N + 1), h = this.hAt(x, z), e = 0.6, nx = this.hAt(x - e, z) - this.hAt(x + e, z), nz = this.hAt(x, z - e) - this.hAt(x, z + e), l = 1 / Math.hypot(nx, 2 * e, nz);
        pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; nor[k * 3] = nx * l; nor[k * 3 + 1] = 2 * e * l; nor[k * 3 + 2] = nz * l;
        const a = smooth(0.35, 0.65, fbm2(x * 0.045 + 9, z * 0.045, 3)), b = smooth(0.5, 0.75, noise2(x * 0.13, z * 0.13 + 7)); _c.copy(g0).lerp(g1, a).lerp(g2, b * 0.45); const pd = Math.abs(x) < R && Math.abs(z) < R ? this.grid(PD, x, z) : 99; _c.lerp(gp, (1 - smooth(0.8, 2.1, pd)) * 0.75); const sl = 1 - nor[k * 3 + 1]; _c.lerp(_c2.copy(g2).multiplyScalar(0.75), smooth(0.18, 0.5, sl) * (t.snow ? 0.5 : 0.8)); if (t.water !== undefined) _c.lerp(_c2.set('#b0a4d8'), (1 - smooth(0.02, 0.24, Math.abs(h - 0.05))) * 0.5).multiplyScalar(1 - smooth(0, -0.7, h) * 0.45); if (opt.tint) opt.tint(_c, x, z, h);
        col[k * 3] = _c.r; col[k * 3 + 1] = _c.g; col[k * 3 + 2] = _c.b;
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = i + j * (N + 1), b = a + N + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setAttribute('aux', new THREE.BufferAttribute(aux, 2)); tg.setIndex(ix);
      const ter = new THREE.Mesh(tg, MFG.mat({ ground: t.snow ? 2 : 1, rimI: t.snow ? 0.14 : 0.05, rim: '#8f84e8', wrap: 0.7 })); ter.receiveShadow = true; ter.frustumCulled = false; sc.add(ter);
      /* sky, far hills, lights */
      this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), skyMat(t)); this.sky.frustumCulled = false; this.sky.renderOrder = -10; sc.add(this.sky);
      [[205, 1.35], [158, 1]].forEach((q, i) => { const h = t.back[2] * q[1] + 6, bg = new THREE.CylinderGeometry(q[0], q[0], h, 96, 1, true); bg.translate(0, h / 2 - (t.island ? 14 : 3), 0); const b = new THREE.Mesh(bg, backMat(t.back[0], t.back[1] * q[1], t.back[2] * q[1])); b.renderOrder = -9 + i; b.frustumCulled = false; b.rotation.y = i * 1.7; sc.add(b); });
      const ml = (this.moon = new THREE.DirectionalLight(t.moonC, t.moonI)); ml.castShadow = true; const sh = ml.shadow; sh.mapSize.set(2048, 2048); sh.camera.left = -24; sh.camera.right = 24; sh.camera.top = 24; sh.camera.bottom = -24; sh.camera.near = 1; sh.camera.far = 120; sh.bias = -0.0006; sh.normalBias = 0.06; sh.radius = 3; sc.add(ml, ml.target);
      this.hemi = new THREE.HemisphereLight(t.hemi[0], t.hemi[1], t.hemi[2]); sc.add(this.hemi); this.lamp = new THREE.PointLight('#ffb765', 26, 24, 1.6); this.lamp.shadow.mapSize.set(512, 512); this.lamp.shadow.bias = -0.004; this.lamp.shadow.normalBias = 0.05; this.lamp.shadow.camera.near = 0.25; this.lamp.shadow.camera.far = 22; sc.add(this.lamp);
      /* grass, flowers, specks */
      const mob = MFG.R.mobile; this.grass = MFG.grassMesh(t.grass, mob ? 15000 : 42000, 54); this.flowers = MFG.flowerMesh(t.flower, mob ? 1500 : 3000, 54); sc.add(this.grass, this.flowers); this.specks = t.part.map((p, i) => { const s = MFG.specks(p[0], p[1], p[2], (i ? 300 : p[0] === 'fly' ? 170 : p[0] === 'bubble' ? 170 : 620)); sc.add(s); return s; });
      if (t.water !== undefined) { const w = new THREE.Mesh(new THREE.CircleGeometry(150, 48), MFG.water({ deep: '#141a60', shallow: '#3f7cac', y: t.water, wave: 0.7 })); w.rotation.x = -PI / 2; w.position.y = t.water; w.renderOrder = 2; sc.add(w); this.waterY = t.water; this.pools.push(w); this.mirrors.push({ x: 0, z: 0, y: t.water, r: 0 }); }
      /* landmarks */
      this.marks.forEach(m => this.addLandmark(m, built[m.id]));
      if (opt.dress) opt.dress(this); else this.dress();
      if (this.halo.length) { this.haloP = MFG.halos(this.halo); sc.add(this.haloP); }
      this.whale = MFG.starWhale(); sc.add(this.whale); this.sizers = []; sc.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.uH) this.sizers.push(o.material.uniforms.uH); });
      return this;
    }
    rawHsafe(m) { const k = this.marks; this.marks = []; const h = this.rawH(m.x, m.z); this.marks = k; return h; }
    local(m, x, z) { const c = Math.cos(m.face), s = Math.sin(m.face); return [m.x + x * c + z * s, m.z - x * s + z * c]; }
    grid(A, x, z) { const n = this.n, R = this.R0, u = clamp((x / R * 0.5 + 0.5) * (n - 1), 0, n - 1.001), v = clamp((z / R * 0.5 + 0.5) * (n - 1), 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = i + j * n; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + n] * (1 - a) + A[k + n + 1] * a) * b; }
    hAt(x, z) { return Math.abs(x) < this.R0 && Math.abs(z) < this.R0 ? this.grid(this.H, x, z) : this.rawH(x, z); }
    /* height for feet: land, bridges and steps, or wading depth */
    foot(x, z, y) { let h = this.hAt(x, z); this.wet = 0; if (this.waterY !== undefined) { const w = this.waterY - 0.3; if (h < this.waterY - 0.02) this.wet = clamp((this.waterY - h) * 3, 0, 1); if (h < w) h = w; } for (const p of this.plats) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > 64) continue; const c = Math.cos(p.a), s = Math.sin(p.a), q = p.f(dx * c - dz * s, dx * s + dz * c); if (q !== null && q + p.y > h - 0.02 && (y === undefined || q + p.y < y + 1.1)) { h = q + p.y; this.wet = 0; } } return h; }
    hit(x, z, r) { for (const c of this.col) { const dx = x - c[0], dz = z - c[1], q = c[2] + r; if (dx * dx + dz * dz < q * q) return c; } return null; }
    addLandmark(m, f) {
      const g = new THREE.Group(); g.position.set(m.x, m.h, m.z); g.rotation.y = m.face; this.scene.add(g); m.g = g;
      const mat = MFG.mat({ fade: true, double: !!f.dbl, wind: f.wind, windH: f.windH, windS: f.windS, flutter: f.wind ? 0.02 : 0, kelp: f.kelp, snow: f.snow, rim: f.ice ? '#dfeaff' : '#a893ff', rimI: f.ice ? 1.25 : 0.42, self: f.ice ? 0.16 : 0.04, glow: 1 }), me = new THREE.Mesh(f.geo, mat); me.castShadow = me.receiveShadow = true; g.add(me); this.lands[m.id] = g;
      (f.col || []).forEach(c => { const w = this.local(m, c[0], c[1]); this.col.push([w[0], w[1], c[2]]); }); if (f.plat) this.plats.push({ x: m.x, z: m.z, y: m.h, a: m.face, f: f.plat });
      if (f.glow) { const q = f.glow, w = this.local(m, q[0], q[2]); this.glows.push({ x: w[0], y: m.h + q[1], z: w[1], c: new Col(q[3]), r: q[4], k: 1 }); this.halo.push([w[0], m.h + q[1], w[1], q[3], 3.4]); m.gx = w[0]; m.gz = w[1]; }
      if (f.beam) { const b = MFG.beam(2.6, 34, f.glow ? f.glow[3] : '#cfc4ff', 0.075 * f.beam); b.rotation.set(0.16, 0, 0.1); b.position.y = -0.5; g.add(b); }
      if (f.pool) { const w = new THREE.Mesh(new THREE.CircleGeometry(f.pool.r, 48), MFG.water({ r: f.pool.r, x: m.px, z: m.pz, ice: f.pool.ice, warm: f.pool.warm, wave: f.pool.ice ? 0.08 : 0.8, deep: f.pool.warm ? '#1c4a80' : f.pool.ice ? '#3b48b0' : '#1c2470', shallow: f.pool.warm ? '#4fd0c0' : f.pool.ice ? '#9fb4f4' : '#4f86b8' })); w.rotation.x = -PI / 2; w.position.set(f.pool.x || 0, f.pool.y, f.pool.z || 0); w.renderOrder = 2; g.add(w); this.pools.push(w); this.mirrors.push({ x: m.px, z: m.pz, y: m.h + f.pool.y, r: f.pool.r }); }
      if (f.steam) { const s = MFG.plume({ kind: 'steam', n: 34, r: 2.4, h: 4.2, speed: 0.09, color: '#f2ecff', a: f.steam }); s.position.set(0, 0.2, f.pool ? f.pool.z || 0 : 0); g.add(s); }
      if (f.pool && f.pool.ice) this.ice = { x: m.px, z: m.pz, r: f.pool.r - 0.3 }; if (f.vents) this.vents = f.vents.map(v => { const q = this.local(m, v[0], v[2]); return { x: q[0], z: q[1], y: m.h + v[1] }; });
      if (f.vents) f.vents.forEach((v, i) => { const s = MFG.plume({ kind: 'bubble', n: 26, r: 0.16, h: 9, speed: 0.17, color: '#bff0ff', seed: i + 2 }); s.position.set(v[0], v[1], v[2]); g.add(s); });
      if (f.portal) { const p = new THREE.Mesh(new THREE.CircleGeometry(f.portal[3], 40), MFG.glowMat({ color: '#d9b0ff', a: 0.85, frag: 'vec2 q=vUv*2.-1.; float r=length(q),a=atan(q.y,q.x); float n=texture2D(uNoise,vec2(a*.16+r*.25-uTime*.02,r*.35-uTime*.03)).r,n2=texture2D(uNoise,q*.16+uTime*.01).r; vec3 c=mix(vec3(.35,.2,.95),vec3(1.,.7,1.),n)*(.35+.9*smoothstep(.45,.8,n2)); float a2=uA*smoothstep(1.,.9,r)*(.28+.5*n+.6*pow(r,5.)); a=a2;'.replace('float r=length(q),a=atan', 'float r=length(q),an=atan').replace('a*.16', 'an*.16').replace('a=a2;', 'float a=a2;') })); p.position.set(f.portal[0], f.portal[1], f.portal[2]); g.add(p); }
      if (f.fall) { const q = f.fall, w = new THREE.Mesh(G.param((u, v) => [(u - 0.5) * q[3] * (1 + 0.25 * v), q[1] * (1 - v), q[2] + 0.35 * Math.sin(v * PI * 0.5) + 0.5 * v], 8, 12), MFG.glowMat({ color: '#cfe0ff', a: 0.75, frag: 'float n=texture2D(uNoise,vec2(vUv.x*.5,vUv.y*.16-uTime*.17)).g,n2=texture2D(uNoise,vec2(vUv.x*1.4,vUv.y*.3-uTime*.26)).r; vec3 c=uC*(.4+1.1*n2); float a=uA*smoothstep(0.,.14,vUv.x)*smoothstep(1.,.86,vUv.x)*(.25+.9*smoothstep(.35,.7,n))*smoothstep(0.,.05,1.-vUv.y);' })); g.add(w); }
      m.fx = f.fx; m.long = f.long;
    }
    inst(geo, mat, list, o) {
      o = o || {}; if (!list.length) return []; const groups = o.split === false ? [list] : [0, 1, 2, 3].map(q => list.filter(p => (p.x > 0 ? 1 : 0) + (p.z > 0 ? 2 : 0) === q)).filter(l => l.length), out = [];
      groups.forEach(l => { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((p, i) => { _m.compose(_p.set(p.x, p.y, p.z), _q.setFromEuler(_e.set(p.tx || 0, p.ry || 0, p.tz || 0)), _s.set(p.s, p.s * (p.sy || 1), p.s)); im.setMatrixAt(i, _m); if (o.tints) im.setColorAt(i, _c.set(o.tints[i % o.tints.length])); }); im.castShadow = !!o.shadow; im.receiveShadow = !!o.recv; im.computeBoundingSphere(); im.userData.n = l.length; im.userData.thin = !!o.thin; this.scene.add(im); out.push(im); if (o.thin) (this.thin = this.thin || []).push(im); }); return out;
    }
    /* scatter points that avoid landmarks, paths and each other */
    scatter(n, o) {
      const out = [], r = this.rnd, R0 = o.r0 || 4, R1 = o.r1 || this.R; let guard = n * 30; while (out.length < n && guard-- > 0) {
        const a = r() * TAU, q = Math.sqrt(lerp(R0 * R0, R1 * R1, r())), x = Math.cos(a) * q, z = Math.sin(a) * q; if (Math.abs(x) < 79 && Math.abs(z) < 79 && this.grid(this.PD, x, z) < (o.path || 1.6)) continue;
        if (this.marks.some(m => Math.hypot(x - m.px, z - m.pz) < m.r + (o.land || 1) || (m.long && Math.hypot(x - m.x, z - m.z) < 7))) continue; const h = this.hAt(x, z); if (o.min !== undefined && h < o.min) continue; if (o.max !== undefined && h > o.max) continue; if (o.gap && out.some(p => (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < o.gap * o.gap)) continue; if (o.gap && o.col && this.hit(x, z, o.gap * 0.4)) continue; if (o.near && fbm2(x * 0.05 + o.near, z * 0.05, 2) < 0.5) continue;
        const s = r.range(o.s0 || 0.8, o.s1 || 1.25), p = { x, z, y: (o.y !== undefined ? o.y : h) - (o.sink || 0.05) * s, ry: r() * TAU, s, sy: o.sy ? r.range(o.sy[0], o.sy[1]) : 1, tx: o.tilt ? r.range(-o.tilt, o.tilt) : 0, tz: o.tilt ? r.range(-o.tilt, o.tilt) : 0 }; out.push(p); if (o.col) this.col.push([x, z, o.col * s]);
      } return out;
    }
    dress() { MFG.DRESS[this.id](this, this.rnd); }

    applyTheme() {
      const t = this.t, k = this.dawn, set = (u, a, b) => u.value.set(a).lerp(_c.set(b), k); set(U.uSkyTop, t.sky[0], DAWN.sky[0]); set(U.uSkyMid, t.sky[1], DAWN.sky[1]); set(U.uSkyHor, t.sky[2], DAWN.sky[2]); set(U.uFogNear, t.fog, DAWN.fog);
      U.uFogP.value.set(t.fogP[0], t.fogP[1], t.fogP[2], t.fogP[3]); U.uMoonCol.value.set(t.moonC); U.uMoonDir.value.copy(moon(t.az, t.lel)); U.uMoonVis.value.copy(moon(t.az, Math.max(0.05, t.el - k * 0.18))); U.uCookie.value.fromArray(t.cookie); U.uGround.value = this.gtex; U.uTrail.value = this.ttex; U.uGroundR.value = this.R0;
      this.hemi.color.set(t.hemi[0]).lerp(_c.set(DAWN.hemi[0]), k); this.hemi.groundColor.set(t.hemi[1]).lerp(_c.set(DAWN.hemi[1]), k); this.hemi.intensity = t.hemi[2] * (1 + k * 0.9); this.sky.material.uniforms.uDawn.value = k;
      const p = MFG.R.P; p.vol.uniforms.uVol.value.fromArray(t.vol); p.vol.uniforms.uVol2.value.set(t.island ? 0 : -0.3, t.under ? 0.02 : 0.05, 0.03, 0); p.comp.uniforms.uExp.value = t.exp; p.vol.uniforms.uSteps.value = MFG.R.q.vol;
    }
    applyQuality(q) {
      const g = this.grass, f = this.flowers; g.geometry.instanceCount = Math.round(g.userData.max * q.grass); g.material.uniforms.uCen.value.z = [28, 36, 43, 54][q.detail]; f.geometry.instanceCount = Math.round(f.userData.max * q.flower * 0.95); f.material.uniforms.uCen.value.z = [32, 42, 50, 58][q.detail];
      this.specks.forEach(s => s.geometry.setDrawRange(0, Math.round(s.userData.max * q.part))); (this.thin || []).forEach(m => { m.count = Math.ceil(m.userData.n * q.trees); });
      if (this.moon.castShadow !== q.shadow > 0) this.moon.castShadow = q.shadow > 0; if (q.shadow && this.moon.shadow.mapSize.x !== q.shadow) { this.moon.shadow.mapSize.set(q.shadow, q.shadow); if (this.moon.shadow.map) { this.moon.shadow.map.dispose(); this.moon.shadow.map = null; } } this.lamp.castShadow = q.lanShadow; [this.moon, this.lamp].forEach(l => { if (!l.castShadow && l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } });
    }
    /* everything that moves by itself; focus = explorer position */
    update(dt, fx, fy, fz, fwdx, fwdz) {
      const t = this.t, H = MFG.R.h / (2 * Math.tan(MFG.R.cam.fov * PI / 360)); for (const s of this.sizers) s.value = H;
      this.grass.material.uniforms.uCen.value.x = this.flowers.material.uniforms.uCen.value.x = fx + fwdx * 9; this.grass.material.uniforms.uCen.value.y = this.flowers.material.uniforms.uCen.value.y = fz + fwdz * 9; for (const s of this.specks) s.material.uniforms.uCen.value.set(fx + fwdx * 8, fy, fz + fwdz * 8);
      const d = U.uMoonDir.value, tx = 48 / this.moon.shadow.mapSize.x, sx = Math.round(fx / tx) * tx, sz = Math.round(fz / tx) * tx; this.moon.target.position.set(sx, fy, sz); this.moon.position.set(sx + d.x * 55, fy + d.y * 55, sz + d.z * 55);
      for (const a of this.anim) a(dt, fx, fy, fz);
      this.trailT = (this.trailT || 0) + dt; if (this.trailT > 0.05) { const T = this.trail, B = this.trailB, dec = Math.exp(-this.trailT * 0.16) - this.trailT * 0.02; this.trailT = 0; const cx = (fx / this.R0 * 0.5 + 0.5) * 160, cz = (fz / this.R0 * 0.5 + 0.5) * 160, rad = 3.4; for (let i = 0; i < T.length; i++) { if (T[i] > 0) { T[i] = Math.max(0, T[i] * dec); } } for (let j = Math.floor(cz - 4); j <= cz + 4; j++) for (let i = Math.floor(cx - 4); i <= cx + 4; i++) if (i >= 0 && j >= 0 && i < 160 && j < 160) { const e = Math.hypot(i + 0.5 - cx, j + 0.5 - cz), v = clamp(1.25 - e / rad, 0, 1); if (v > T[i + j * 160]) T[i + j * 160] = v; } if (this.wave) { const w = this.wave; for (let j = 0; j < 160; j++) for (let i = 0; i < 160; i++) { const e = Math.hypot(i + 0.5 - w.x, j + 0.5 - w.z); if (e < w.r && e > w.r - 4) { const v = clamp(1 - e / 24, 0, 1); if (v > T[i + j * 160]) T[i + j * 160] = v; } } } for (let i = 0; i < T.length; i++) B[i] = T[i] * 255; this.ttex.needsUpdate = true; }
      /* nearest glowing things light their surroundings */
      const G4 = this.near4 = this.near4 || []; for (const g of this.glows) g.d = (g.x - fx) * (g.x - fx) + (g.z - fz) * (g.z - fz) - (g.pri || 0); this.glows.sort((a, b) => a.d - b.d); for (let i = 0; i < 4; i++) { const g = this.glows[i], u = U.uGlowP.value[i], c = U.uGlowC.value[i]; if (g) { u.set(g.x, g.y, g.z, g.r); c.copy(g.c).multiplyScalar((g.k === undefined ? 1 : g.k) * 0.8 * (1 - smooth(34, 46, Math.sqrt(Math.max(0, g.d))))); } else { u.set(0, -99, 0, 1); c.setRGB(0, 0, 0); } }
      if (this.whaleT !== undefined) { this.whaleT += dt; const w = this.whale, T0 = this.whaleT, L = 46; if (T0 > L) { w.visible = false; this.whaleT = undefined; } else { w.visible = true; const k = T0 / L, a = lerp(-1.25, 1.25, k) + t.az; w.position.set(fx * 0.5 + Math.sin(a) * 60, 21 + Math.sin(k * PI) * 9 + Math.sin(T0 * 0.35) * 1.5, fz * 0.5 - Math.cos(a) * 60); w.rotation.set(-Math.cos(k * PI) * 0.16, -a + PI / 2, Math.sin(T0 * 0.3) * 0.12, 'YXZ'); w.scale.setScalar(3.1); w.userData.m.uniforms.uA.value = smooth(0, 6, T0) * smooth(L, L - 7, T0) * 0.95 * (1 - this.dawn); } }
    }
    dispose() { this.scene.traverse(o => { if (o.isMesh || o.isPoints || o.isInstancedMesh) { if (o.geometry && !o.userData.keep) o.geometry.dispose(); if (o.material && !o.userData.keep) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.skeleton) o.skeleton.dispose(); } }); this.gtex.dispose(); this.ttex.dispose(); if (this.moon.shadow.map) this.moon.shadow.map.dispose(); if (this.lamp.shadow.map) this.lamp.shadow.map.dispose(); }
  }
  MFG.World = World;

  /* ---------- Dressing each habitat with plants and stones ---------- */
  const leaf = (o) => MFG.mat(Object.assign({ fade: true, double: true, wind: 0.1, windH: 5, flutter: 0.02, rim: '#b8a4ff', rimI: 0.4, self: 0.04 }, o));
  const tough = (o) => MFG.mat(Object.assign({ fade: true, rim: '#a893ff', rimI: 0.35, self: 0.03 }, o));
  const D = (MFG.DRESS = {});
  const rocks = (w, n, c, top, o) => { for (let i = 0; i < 3; i++) w.inst(P.rock(i * 17 + 4, 0.8, 0.55, 0.7, c, Object.assign({ top, res: 14 }, o)), tough(o && o.snow ? { snow: true } : {}), w.scatter(Math.round(n / 3), { s0: 0.45, s1: 1.5, r1: 66, col: 0.62, gap: 2.5, tilt: 0.2, sink: 0.12 }), { shadow: true, recv: true }); };
  D.woods = (w, r) => {
    const m = leaf(), kinds = [['#2a2a70', '#8a68e4'], ['#1d3f66', '#58b8a4'], ['#3a2272', '#c078e0']];
    kinds.forEach((k, i) => { const g = P.oak(r, { h: [7, 6.2, 7.8][i], r: 0.36, leafA: k[0], leafB: k[1], n: 74, branches: 5, leaf: 0.46 }); w.inst(g, m, w.scatter(11, { r0: 12, s0: 0.8, s1: 1.25, col: 0.55, gap: 5, land: 3, path: 2.8 }), { shadow: true }); w.inst(g, m, w.scatter(17, { r0: 60, r1: 92, s0: 1, s1: 1.5, gap: 4 }), { thin: true }); });
    w.inst(P.pine(r, { h: 8, a: '#1a2a60', b: '#4a7aa0', layers: 7 }), leaf({ wind: 0.06, windH: 8 }), w.scatter(24, { r0: 56, r1: 90, s0: 0.9, s1: 1.5, gap: 4 }), { thin: true });
    [['#1f4058', '#6fcfa8'], ['#33286e', '#a88cf0']].forEach(c => w.inst(P.fern(r, { a: c[0], b: c[1] }), leaf({ wind: 0.05, windH: 1.2 }), w.scatter(46, { s0: 0.8, s1: 1.7, near: 2.3, path: 1.3, land: 0.2 }), { thin: true }));
    [['#7a3fd0', '#d3a8ff', '#ffd9a8'], ['#c0459a', '#ffb0d8', '#ffe0b8'], ['#4a62d8', '#a9d4ff', '#c8f0ff']].forEach((c, i) => w.inst(P.mushroom({ h: 0.42, r: 0.26, a: c[0], b: c[1], under: c[2] }), tough({ glow: 1 }), w.scatter(26, { s0: 0.5, s1: 1.5, near: 5.1 + i, path: 1.1, land: 0.3, tilt: 0.14 })));
    rocks(w, 42, '#5b5288', '#5fae8a'); const st = new Kit(); st.append(MFG.sculpt([MFG.shape.C(0, -0.2, 0, 0, 0.5, 0, 0.55, 0.45, '#5b4268'), ...[0, 1, 2, 3, 4].map(i => MFG.shape.C(0, 0.2, 0, Math.cos(i * 1.26) * 1, -0.1, Math.sin(i * 1.26) * 1, 0.2, 0.08, '#5b4268'))], { res: 24, k: 0.2 })).add(G.cyl(0.4, 0.42, 0.06, 14), '#c8a0c8', { at: [0, 0.74, 0] }); w.inst(st.build(), tough(), w.scatter(9, { col: 0.6, gap: 6 }), { shadow: true });
  };
  D.lagoon = (w, r) => {
    w.inst(P.willow(r, { h: 6.4, r: 3.4, leafA: '#25506e', leafB: '#86d8b8', strands: 120 }), leaf({ wind: 0.28, windH: 6.4, flutter: 0.03 }), w.scatter(8, { r0: 16, min: 0.16, gap: 12, col: 0.7, land: 5, path: 3, s0: 0.85, s1: 1.1 }), { shadow: true });
    [['#1f3f70', '#58b0a8'], ['#3a3a80', '#a08cf0']].forEach(k => w.inst(P.oak(r, { h: 6.6, leafA: k[0], leafB: k[1], n: 64, leaf: 0.46 }), leaf(), w.scatter(24, { r0: 57, r1: 90, s0: 0.9, s1: 1.5, gap: 4 }), { thin: true }));
    w.inst(P.cattail(r, { h: 1.7 }), leaf({ wind: 0.12, windH: 1.7 }), w.scatter(120, { min: -0.32, max: 0.14, s0: 0.7, s1: 1.25, path: 1.5, land: -0.5 }));
    w.inst(P.pad(0.62, '#1f6a72', '#5ccf9e'), tough({ double: true }), w.scatter(110, { max: -0.12, y: 0.02, sink: 0, s0: 0.6, s1: 1.7, path: 0.2, land: 0.5 })); const lo = w.scatter(30, { max: -0.16, y: 0.05, sink: 0, s0: 0.7, s1: 1.4, path: 1, land: 1 }); w.inst(P.lotus(0.5, '#b8428f', '#ffc8e6', 0.5), tough({ double: true, glow: 1 }), lo); lo.slice(0, 16).forEach(p => w.halo.push([p.x, 0.35, p.z, '#ff9ed8', 1.2]));
    w.inst(P.fern(r, { a: '#1f4a60', b: '#7fd8b0' }), leaf({ wind: 0.05, windH: 1.2 }), w.scatter(50, { min: 0.12, s0: 0.8, s1: 1.5, path: 1.3 }), { thin: true }); rocks(w, 36, '#565a94', '#58a898');
  };
  D.savanna = (w, r) => {
    const m = leaf({ windH: 6 }); [['#4a4a7e', '#c0ac78'], ['#5a3f80', '#d898a8']].forEach(k => { const g = P.acacia(r, { h: 5.6, arms: 4, n: 76, leafA: k[0], leafB: k[1] }); w.inst(g, m, w.scatter(5, { r0: 22, col: 0.45, gap: 14, land: 9, path: 3 }), { shadow: true }); w.inst(g, m, w.scatter(17, { r0: 60, r1: 118, s0: 0.9, s1: 1.4, gap: 7 }), { thin: true }); });
    const tuft = new Kit(); for (let i = 0; i < 34; i++) { const a = r() * TAU, l = r.range(0.7, 1.35), lean = r.range(0.12, 0.5), x = Math.cos(a), z = Math.sin(a), c = new Col('#5a3f66'), c2 = new Col(r() < 0.5 ? '#f0c888' : '#e0a0b0'); tuft.quad([x * 0.06 - z * 0.022, 0, z * 0.06 + x * 0.022], [x * 0.06 + z * 0.022, 0, z * 0.06 - x * 0.022], [x * (0.06 + lean), l, z * (0.06 + lean)], [x * (0.06 + lean), l, z * (0.06 + lean)], [x * 0.4, 0.85, z * 0.4], c, c2); } w.inst(tuft.build(), leaf({ wind: 0.16, windH: 1.3 }), w.scatter(170, { s0: 0.7, s1: 1.35, path: 1.7, near: 1.4, r1: 72 }), { thin: true });
    const bush = new Kit(); bush.leaves(0, 0.42, 0, 0.62, 60, '#4a3f78', '#c890b8', r, { size: 0.2 }).leaves(0.55, 0.3, 0.2, 0.42, 34, '#4a3f78', '#d8a8a0', r, { size: 0.18 }); w.inst(bush.build(), leaf({ wind: 0.03, windH: 1.2 }), w.scatter(38, { col: 0.6, gap: 4, s0: 0.7, s1: 1.4 }), { shadow: true }); rocks(w, 45, '#97708c', '#d0a098');
    const mo = MFG.sculpt([MFG.shape.C(0, -0.1, 0, 0.05, 1.2, 0, 0.35, 0.1, '#b07a72'), MFG.shape.C(0.2, 0, 0.1, 0.3, 0.7, 0.15, 0.22, 0.07, '#b07a72')], { res: 24, k: 0.15 }); w.inst(mo, tough(), w.scatter(12, { col: 0.4, gap: 8, s0: 0.7, s1: 1.4 }), { shadow: true });
  };
  D.reef = (w, r) => {
    const c = tough({ glow: 0.8, double: true, rim: '#a8d8ff' }); [['#b03a80', '#ffa8d0'], ['#c0562e', '#ffc890'], ['#5a40c0', '#c4a8ff']].forEach((k, i) => { w.inst(P.coralBranch(r, { h: 1.5, a: k[0], b: k[1], d: 4 }), c, w.scatter(24, { s0: 0.6, s1: 1.7, gap: 2, col: 0.35, near: 3 + i }), { shadow: true }); w.inst(P.coralTube(r, { h: 1.05, a: k[0], b: k[1] }), c, w.scatter(18, { s0: 0.6, s1: 1.5, gap: 2, col: 0.4, near: 8 + i })); });
    [['#8a2f9a', '#ff9af0'], ['#2f5ab8', '#8fe8ff']].forEach(k => w.inst(P.coralFan(r, { h: 1.7, a: k[0], b: k[1] }), leaf({ wind: 0.07, windH: 1.7, windS: 0.8, glow: 0.7, rim: '#a8d8ff' }), w.scatter(24, { s0: 0.7, s1: 1.6, gap: 2 })));
    [['#8a4fb8', '#d8a0ff'], ['#3f7ab0', '#a0e8e0']].forEach((k, i) => w.inst(P.brain(i * 7 + 2, 0.8, k[0], k[1]), c, w.scatter(10, { s0: 0.6, s1: 1.5, gap: 4, col: 0.75 }), { shadow: true })); [['#c04a90', '#ffb8dc'], ['#4aa8a0', '#c8fff0']].forEach(k => w.inst(P.anemone(r, { a: k[0], b: k[1], h: 0.55 }), leaf({ wind: 0.12, windH: 1, windS: 1.2, glow: 0.8, fade: false }), w.scatter(22, { s0: 0.7, s1: 1.5, gap: 1.5 })));
    const kg = P.kelp(r, { h: 6, a: '#1f5a66', b: '#7fd8a0', n: 3 }), km = leaf({ wind: 0.6, windH: 6, windS: 0.7, kelp: true }); w.inst(kg, km, w.scatter(22, { r0: 14, s0: 0.6, s1: 1.1, near: 6.6, land: 3, path: 2.4 })); w.inst(kg, km, w.scatter(46, { r0: 55, r1: 84, s0: 0.9, s1: 1.7 }), { thin: true }); rocks(w, 45, '#5a5aa4', '#7fa8d0'); w.inst(P.rock(8, 3, 4.5, 2.8, '#4a4a98', { top: '#6f90d0', res: 26 }), tough(), w.scatter(22, { r0: 62, r1: 84, s0: 0.8, s1: 2, sink: 0.5 }), { thin: true });
    /* small fish in drifting schools */
    const { E, C } = MFG.shape, fg = MFG.sculpt([E(0, 0, 0.03, 0.035, 0.07, 0.13, '#ffd080', { g: 0.3 }), E(0, 0, -0.14, 0.01, 0.07, 0.05, '#ff9ac0', { g: 0.5 }), E(0, 0.07, 0, 0.008, 0.035, 0.06, '#ff9ac0', { g: 0.4 })], { res: 22, k: 0.03 }); [['#ffd9a0', 26, 3.2], ['#a0e8ff', 30, 4.4], ['#ffb0e0', 22, 2.4]].forEach((s, si) => { const n = s[1], im = new THREE.InstancedMesh(fg, tough({ fade: false, color: s[0], glow: 0.9, self: 0.25 }), n), ph = []; im.frustumCulled = false; for (let i = 0; i < n; i++) ph.push([r() * TAU, r.range(-0.7, 0.7), r.range(-0.7, 0.7), r.range(0.7, 1.2), r.range(-0.12, 0.12)]); w.scene.add(im); let t = si * 40; w.anim.push(dt => { t += dt; for (let i = 0; i < n; i++) { const p = ph[i], q = t * 0.11 + p[4] + si * 2.1, R = 20 + si * 9 + Math.sin(t * 0.07 + si) * 6, a = q, x = Math.sin(a) * R + p[1] * 1.6 + Math.sin(t * 1.3 + p[0]) * 0.2, z = Math.cos(a * 1.0) * R + p[2] * 1.6; _m.compose(_p.set(x, s[2] + p[1] * 1.3 + Math.sin(t * 0.9 + p[0]) * 0.25, z), _q.setFromEuler(_e.set(0, a + PI / 2 + Math.sin(t * 5 + p[0]) * 0.12, 0)), _s.setScalar(p[3] * 1.6)); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true; }); });
  };
  D.tundra = (w, r) => {
    const m = leaf({ snow: true, wind: 0.05, windH: 8 }); [[7, '#28407c', '#6a8ac8'], [5.4, '#3a3a86', '#8f8fe0']].forEach(k => { const g = P.pine(r, { h: k[0], a: k[1], b: k[2], layers: 6 }); w.inst(g, m, w.scatter(13, { r0: 13, col: 0.55, gap: 5, land: 3.5, path: 2.6, s0: 0.7, s1: 1.2 }), { shadow: true }); w.inst(g, m, w.scatter(34, { r0: 58, r1: 92, s0: 0.9, s1: 1.6, gap: 3.4 }), { thin: true }); });
    const cr = [['#4a58d8', '#cfe6ff'], ['#7a48d0', '#ecc8ff']]; cr.forEach((k, i) => { const l = w.scatter(17, { s0: 0.5, s1: 1.7, gap: 4, col: 0.4 }); w.inst(P.crystal(r, { n: 6, h: 1.1, a: k[0], b: k[1], g: 0.45 }), tough({ rim: '#e0ecff', rimI: 1.1, self: 0.15 }), l, { shadow: true }); l.forEach(p => w.halo.push([p.x, p.y + 0.6, p.z, k[1], 1.5])); });
    rocks(w, 48, '#7a76b0', '#eeecff', { snow: true, moss: 0.6 }); const sh = new Kit(); for (let i = 0; i < 16; i++) { const a = r() * TAU, l = r.range(0.5, 1); sh.tube([[0, 0, 0, 0.022], [Math.cos(a) * l * 0.35, l * 0.55, Math.sin(a) * l * 0.35, 0.014], [Math.cos(a) * l * 0.7, l, Math.sin(a) * l * 0.7, 0.005]], ['#5a4a78', '#dcd6ff'], { seg: 5, n: 3 }); } for (let i = 0; i < 14; i++) { const a = r() * TAU, q = r.range(0.15, 0.6); sh.add(G.sph(0.045, 7, 6), '#ff6f9a', { at: [Math.cos(a) * q, r.range(0.35, 0.95), Math.sin(a) * q], g: 0.6 }); } w.inst(sh.build(), leaf({ wind: 0.04, windH: 1 }), w.scatter(38, { s0: 0.7, s1: 1.3 }), { thin: true });
  };
  D.peak = (w, r) => {
    const m = leaf(); [['#c04a98', '#ffc4e2'], ['#8a48c8', '#ecbcff']].forEach(k => { const g = P.oak(r, { h: 5.6, r: 0.3, leafA: k[0], leafB: k[1], n: 82, branches: 5, bark: '#4f3658', leaf: 0.32, g: 0.16 }); w.inst(g, m, w.scatter(9, { r0: 13, col: 0.5, gap: 7, land: 3.5, path: 2.8 }), { shadow: true }); w.inst(g, m, w.scatter(15, { r0: 58, r1: 88, s0: 1, s1: 1.6, gap: 4 }), { thin: true }); });
    const bg = P.bamboo(r, { h: 6.5, n: 8 }), bm = leaf({ wind: 0.26, windH: 7 }); w.inst(bg, bm, w.scatter(9, { r0: 15, col: 0.9, gap: 7, land: 4, path: 3 }), { shadow: true }); w.inst(bg, bm, w.scatter(34, { r0: 56, r1: 84, s0: 1, s1: 1.6, gap: 3 }), { thin: true });
    const sl = []; w.paths.forEach((p, i) => { [8, 17].forEach((k, j) => { const a = p[k], b = p[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), s = (i + j) % 2 ? 1 : -1, x = a[0] - dz / l * 1.9 * s, z = a[1] + dx / l * 1.9 * s; if (Math.hypot(x, z) < 5) return; sl.push({ x, z, y: w.hAt(x, z) - 0.05, ry: r() * 6, s: 1.1 }); w.col.push([x, z, 0.35]); }); }); w.inst(P.stoneLantern(), tough({ glow: 1 }), sl, { shadow: true, split: false }); sl.forEach(p => { w.halo.push([p.x, p.y + 1.1, p.z, '#ffc080', 2]); w.glows.push({ x: p.x, y: p.y + 1.1, z: p.z, c: new Col('#ffb870'), r: 5, k: 0.9 }); });
    w.inst(P.fern(r, { a: '#2f4a68', b: '#8fd8b0' }), leaf({ wind: 0.05, windH: 1.2 }), w.scatter(60, { s0: 0.7, s1: 1.4, near: 3.3, path: 1.3 }), { thin: true }); rocks(w, 54, '#665a90', '#7fae98');
    /* paper lanterns drifting up through the mist */
    const lg = new Kit().add(G.lathe([[0.02, 0], [0.24, 0.04], [0.3, 0.3], [0.26, 0.62], [0.02, 0.7]], 12), ['#ffb060', '#ffe0b0'], { g: 1.7 }).build(), n = 26, im = new THREE.InstancedMesh(lg, tough({ fade: false, glow: 1 }), n), ph = []; im.frustumCulled = false; for (let i = 0; i < n; i++) ph.push([r.range(-60, 60), r() * 34, r.range(-62, 50), r() * 6, r.range(0.25, 0.5)]); w.scene.add(im); let t = 0; w.anim.push(dt => { t += dt; for (let i = 0; i < n; i++) { const p = ph[i]; _m.compose(_p.set(p[0] + Math.sin(t * 0.2 + p[3]) * 2, 7 + ((p[1] + t * p[4]) % 34), p[2] + Math.cos(t * 0.17 + p[3]) * 2), _q.setFromEuler(_e.set(Math.sin(t * 0.7 + p[3]) * 0.08, t * 0.1 + p[3], 0)), _s.setScalar(1.35)); im.setMatrixAt(i, _m); } im.instanceMatrix.needsUpdate = true; });
  };
})();
