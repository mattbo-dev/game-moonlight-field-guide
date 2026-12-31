/* Moonlight Field Guide: renderer, shared light and mist, glow, graphics levels. */
(function () {
  'use strict';
  const MFG = (window.MFG = window.MFG || {});
  const { clamp } = MFG;
  const V3 = THREE.Vector3, V4 = THREE.Vector4;

  /* ---------- Uniforms shared by every material ---------- */
  const U = (MFG.U = {
    uTime: { value: 0 },
    uSkyTop: { value: new THREE.Color('#0c0826') }, uSkyMid: { value: new THREE.Color('#2a1a5e') }, uSkyHor: { value: new THREE.Color('#6a4fb0') }, uFogNear: { value: new THREE.Color('#3b2a78') },
    uMoonCol: { value: new THREE.Color('#cfc4ff') }, uMoonDir: { value: new V3(0.3, 0.6, -0.7).normalize() },
    uFogP: { value: new V4(0.016, 0.08, 0, 0.97) },
    uLan: { value: new V4(0, -99, 0, 13) }, uLanCol: { value: new THREE.Color('#ffb765') },
    uPulse: { value: new V4(0, 0, 0, 0) }, uPulseCol: { value: new THREE.Color('#b98cff') },
    uGlowP: { value: [new V4(0, -99, 0, 1), new V4(0, -99, 0, 1), new V4(0, -99, 0, 1), new V4(0, -99, 0, 1)] },
    uGlowC: { value: [new THREE.Color(0), new THREE.Color(0), new THREE.Color(0), new THREE.Color(0)] },
    uCookie: { value: new V4(0, 0.02, 0.01, 0) },
    uNoise: { value: null },
    uPV: { value: new V3(0, 0, -8) }, uSeeThru: { value: 1 }, uSeeR: { value: 1.7 },
    tRef: { value: null }, uRefM: { value: new THREE.Matrix4() }, uRef: { value: new THREE.Vector2(0, -99) },
    uGround: { value: null }, uGroundR: { value: 80 }, uTrail: { value: null }
  });

  /* Tileable noise texture: soft noise, fine noise, white noise, and a net of bright lines (for light under water). */
  (function () {
    const n = 256, d = new Uint8Array(n * n * 4), rnd = MFG.rng(77);
    const lat = (sz, seed) => { const r = MFG.rng(seed), a = new Float32Array(sz * sz); for (let i = 0; i < a.length; i++) a[i] = r(); return (x, y) => { x *= sz; y *= sz; const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (i, j) => a[((i % sz) + sz) % sz + sz * (((j % sz) + sz) % sz)]; return (g(xi, yi) * (1 - u) + g(xi + 1, yi) * u) * (1 - v) + (g(xi, yi + 1) * (1 - u) + g(xi + 1, yi + 1) * u) * v; }; };
    const A = [lat(5, 1), lat(10, 2), lat(20, 3), lat(40, 4)], B = [lat(16, 5), lat(32, 6), lat(64, 7)];
    const cells = 7, pts = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + rnd()) / cells, (j + rnd()) / cells]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i / n, y = j / n, o = (i + j * n) * 4;
      d[o] = 255 * clamp((A[0](x, y) * 0.5 + A[1](x, y) * 0.27 + A[2](x, y) * 0.15 + A[3](x, y) * 0.08 - 0.5) * 1.5 + 0.5, 0, 1);
      d[o + 1] = 255 * (B[0](x, y) * 0.5 + B[1](x, y) * 0.3 + B[2](x, y) * 0.2);
      d[o + 2] = 255 * rnd();
      let f1 = 9, f2 = 9; const cx = Math.floor(x * cells), cy = Math.floor(y * cells);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = pts[((cx + a + cells) % cells) + cells * ((cy + b + cells) % cells)]; let dx = Math.abs(q[0] - x), dy = Math.abs(q[1] - y); if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy; const e = Math.sqrt(dx * dx + dy * dy) * cells; if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
      d[o + 3] = 255 * Math.pow(clamp(1 - (f2 - f1) * 1.7, 0, 1), 2);
    }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    U.uNoise.value = t;
  })();

  /* ---------- Shared shader code ---------- */
  MFG.GLSL = `
uniform float uTime; uniform vec3 uSkyTop,uSkyMid,uSkyHor,uFogNear,uMoonCol,uMoonDir; uniform vec4 uFogP,uLan; uniform vec3 uLanCol;
uniform vec4 uPulse; uniform vec3 uPulseCol; uniform vec4 uGlowP[4]; uniform vec3 uGlowC[4]; uniform vec4 uCookie; uniform sampler2D uNoise;
vec3 skyGrad(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uSkyHor,uSkyMid,smoothstep(0.,.3,h)); c=mix(c,uSkyTop,smoothstep(.18,.85,h)); float m=max(dot(d,uMoonDir),0.); return c+uMoonCol*(pow(m,5.)*.07+pow(m,30.)*.13); }
vec3 applyFog(vec3 c,vec3 wp){ vec3 v=wp-cameraPosition; float d=length(v); vec3 r=v/d; float h=exp(-max(0.,wp.y-uFogP.z)*uFogP.y); float f=min(1.-exp(-pow(d*uFogP.x,1.6)*(.3+.7*h)),uFogP.w); return mix(c,mix(uFogNear,skyGrad(vec3(r.x,abs(r.y)*.6+.015,r.z)),smoothstep(.12,.85,f)),f); }
float cookie(vec3 p){ vec2 q=(p.xz-uMoonDir.xz*(p.y/max(uMoonDir.y,.25)))*uCookie.y; float s=uTime*uCookie.z; float r=0.;
 if(uCookie.w>.5){ float a=texture2D(uNoise,q+s*vec2(.8,.3)).a,b=texture2D(uNoise,q*1.31-s*vec2(.3,.7)+.37).a; r=min(a,b)*2.4; }
 else { float n=texture2D(uNoise,q+s*vec2(.5,.2)).r*.72+texture2D(uNoise,q*2.7-s*vec2(.2,.5)).r*.28; r=smoothstep(.5,.68,n); }
 return r; }
vec3 glowLights(vec3 wp,vec3 n){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec3 L=uGlowP[i].xyz-wp; float d=length(L); float a=max(1.-d/uGlowP[i].w,0.); s+=uGlowC[i]*a*a*(dot(n,L/max(d,.01))*.4+.6); } return s; }
vec3 pulseGlow(vec3 wp){ float d=distance(wp.xz,uPulse.xy)-uPulse.z; float ring=exp(-d*d*.5)+.35*exp(-d*d*.03)*step(d,0.); return uPulseCol*ring*uPulse.w; }
`;
  const PAT = `
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
vec2 vor(vec3 p){ vec3 b=floor(p),f=fract(p); float a=9.,c=9.; for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec3 g=vec3(float(i),float(j),float(k)); vec3 r=g+h33(b+g)*.85-f; float d=dot(r,r); if(d<a){c=a;a=d;}else if(d<c)c=d; } return sqrt(vec2(a,c)); }
float n31(vec3 p){ return texture2D(uNoise,p.xy*.13+p.z*vec2(.071,.113)).g; }
`;

  /* mat(): soft shading plus moonlight patches, rim light, lantern fill, glow, wind and mist. */
  MFG.mat = function (o) {
    o = o || {};
    const m = new THREE.MeshLambertMaterial({ vertexColors: o.vc !== false, color: o.color || '#ffffff', side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity });
    if (o.flat) m.flatShading = true;
    const own = (m.userData.u = {
      uRimC: { value: new THREE.Color(o.rim || '#9b86ff') }, uRimI: { value: o.rimI === undefined ? 0.35 : o.rimI },
      uGlowA: { value: o.glow === undefined ? 1 : o.glow }, uTintC: { value: new THREE.Color(o.tint || '#ffffff') }, uTintA: { value: o.tintA || 0 },
      uWindP: { value: new V4(o.wind || 0, o.windH || 4, o.windS || 1.1, o.flutter || 0) },
      uPat: { value: new V4(o.pat || 0, o.patS || 6, o.patA === undefined ? 1 : o.patA, 0) }, uPatC: { value: new THREE.Color(o.patC || '#ffffff') },
      uSelf: { value: o.self || 0 }, uWrap: { value: o.wrap === undefined ? 0.25 : o.wrap }
    });
    const def = {}; if (o.wind) def.M_WIND = 1; if (o.pat) def.M_PAT = Math.round(o.pat); if (o.fade) def.M_FADE = 1; if (o.snow) def.M_SNOW = 1; if (o.ground) def.M_GROUND = o.ground; if (o.kelp) def.M_KELP = 1;
    m.defines = Object.assign(m.defines || {}, def);
    m.customProgramCacheKey = () => 'mfg' + JSON.stringify(def);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, own);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
uniform float uTime; uniform vec4 uWindP; attribute vec2 aux; varying vec2 vAux; varying vec3 vWP; varying vec3 vOP;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vAux=aux; vOP=position;
#ifdef M_WIND
{
#ifdef USE_INSTANCING
 vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
#else
 vec3 ip=modelMatrix[3].xyz;
#endif
 float wy=clamp(transformed.y/uWindP.y,0.,1.6); wy*=wy;
#ifdef M_KELP
 float ph=uTime*uWindP.z+ip.x*.4+ip.z*.3-transformed.y*.75;
#else
 float ph=uTime*uWindP.z+ip.x*.35+ip.z*.27;
#endif
 transformed.xz+=vec2(sin(ph)+.45*sin(ph*2.3+1.),cos(ph*.83)+.4*sin(ph*1.7))*wy*uWindP.x;
 transformed+=vec3(sin(uTime*2.7+position.x*3.+position.y*4.),cos(uTime*2.3+position.z*4.),sin(uTime*3.1+position.y*3.))*uWindP.w*min(wy,1.);
}
#endif`)
        .replace('#include <fog_vertex>', `#include <fog_vertex>
{ vec4 mw=vec4(transformed,1.);
#ifdef USE_INSTANCING
 mw=instanceMatrix*mw;
#endif
 vWP=(modelMatrix*mw).xyz; }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vAux; varying vec3 vWP; varying vec3 vOP; uniform vec3 uRimC,uTintC,uPatC,uPV; uniform float uRimI,uGlowA,uTintA,uSelf,uWrap,uSeeThru,uSeeR; uniform vec4 uPat;
uniform sampler2D uTrail; uniform float uGroundR;
${MFG.GLSL}
${o.pat ? PAT : ''}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
#ifdef M_FADE
{ vec3 fp=-vViewPosition; float t=clamp(dot(fp,uPV)/max(dot(uPV,uPV),.01),0.,1.); float dd=length(fp-uPV*t); float a=mix(smoothstep(uSeeR*.2,uSeeR,dd),1.,smoothstep(.8,.93,t)); a=min(a,smoothstep(.6,2.2,length(fp)));
 a=mix(1.,a,uSeeThru); vec2 q=mod(gl_FragCoord.xy,4.); float b=fract(dot(floor(q),vec2(.7548777,.5698403))+.5); if(a<b*.98+.01) discard; }
#endif`)
        .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef M_GROUND
{ float n1=texture2D(uNoise,vWP.xz*.021).r,n2=texture2D(uNoise,vWP.xz*.13).g,n3=texture2D(uNoise,vWP.xz*.6).g,n4=texture2D(uNoise,vWP.xz*1.9+n3*.05).g; float bl=smoothstep(.44,.6,n2*.55+n3*.45);
#if M_GROUND==2
 diffuseColor.rgb*=.86+.2*n1+.12*(n2-.5)+.1*(n4-.5);
#else
 diffuseColor.rgb*=.5+.5*n1+.3*(n2-.5)+.42*(n4-.5); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.8,.76,.98),diffuseColor.rgb*vec3(1.12,1.22,1.12),bl);
#endif
}
#endif
#ifdef M_PAT
{ float mk=vAux.y*uPat.z; vec3 pp=vOP*uPat.y;
#if M_PAT==1
 vec2 v=vor(pp); diffuseColor.rgb=mix(diffuseColor.rgb,uPatC,smoothstep(.36,.27,v.x)*mk);
#elif M_PAT==2
 vec2 v=vor(pp); diffuseColor.rgb=mix(diffuseColor.rgb,uPatC,smoothstep(.07,.15,v.y-v.x)*mk);
#elif M_PAT==3
 vec2 v=vor(pp); float rg=smoothstep(.17,.05,abs(v.x-.3+.12*(n31(pp*3.)-.5)))*smoothstep(.25,.5,n31(pp*2.+3.)+.12); diffuseColor.rgb=mix(diffuseColor.rgb,uPatC,rg*mk);
#elif M_PAT==4
 vec2 v=vor(pp); float e=v.y-v.x; diffuseColor.rgb=mix(diffuseColor.rgb,mix(uPatC,diffuseColor.rgb*(1.25-.5*v.x),smoothstep(.03,.16,e)),mk);
#elif M_PAT==5
 { vec2 g=vec2(atan(vOP.x,vOP.z)*2.6,vOP.y*7.)*uPat.y*.2; vec2 c=floor(g),f=fract(g)-.5; vec3 h=h33(vec3(c,3.)); f-=(h.xy-.5)*.5; float s=smoothstep(.13,.02,length(f))+smoothstep(.3,.0,abs(f.x))*smoothstep(.035,.0,abs(f.y))+smoothstep(.3,.0,abs(f.y))*smoothstep(.035,.0,abs(f.x)); diffuseColor.rgb+=uPatC*s*step(.55,h.z)*mk*(.6+.4*sin(uTime*1.7+h.x*30.)); }
#elif M_PAT==6
 diffuseColor.rgb*=1.+(.5-n31(vOP*vec3(uPat.y,uPat.y*.35,uPat.y)))*.5*mk;
#endif
}
#endif`)
        .replace('#include <opaque_fragment>', `
{ vec3 wn=inverseTransformDirection(normal,viewMatrix); vec3 V=normalize(cameraPosition-vWP); vec3 dc=diffuseColor.rgb;
#ifdef M_SNOW
 float sn=smoothstep(.12,.42,wn.y+.5*(texture2D(uNoise,vWP.xz*.4+vWP.y*.3).g-.5)); dc=mix(dc,vec3(.72,.72,.95),sn); outgoingLight=mix(outgoingLight,(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.04))*vec3(.7,.7,.92)*.85+.015,sn);
#endif
 float ck=uCookie.x>0.?cookie(vWP):0.;
 outgoingLight+=dc*uMoonCol*ck*uCookie.x*(max(dot(wn,uMoonDir),0.)*.8+.2);
 outgoingLight+=dc*glowLights(vWP,wn);
 { vec3 L=uLan.xyz-vWP; float d=length(L); float a=max(1.-d/uLan.w,0.); outgoingLight+=dc*uLanCol*a*a*uWrap*(.6+.4*dot(wn,L/max(d,.01))); }
 float fr=pow(1.-clamp(dot(wn,V),0.,1.),3.);
 outgoingLight+=uRimC*fr*uRimI*(.45+.55*clamp(dot(wn,uMoonDir)+.35,0.,1.));
 outgoingLight+=vColor.rgb*vAux.x*uGlowA+dc*uSelf;
 outgoingLight=mix(outgoingLight,uTintC*(.35+fr),uTintA);
#ifdef M_GROUND
 float tr=texture2D(uTrail,vWP.xz/(2.*uGroundR)+.5).r;
#if M_GROUND==2
 float gl=texture2D(uNoise,vWP.xz*2.7).b; vec3 hv=normalize(V+uMoonDir); outgoingLight+=vec3(.8,.75,1.)*step(.985,gl)*pow(max(dot(wn,hv),0.),6.)*1.6; outgoingLight=mix(outgoingLight,outgoingLight*vec3(.72,.7,.9),tr*.7);
#else
 outgoingLight+=uPulseCol*tr*.05;
#endif
#endif
 outgoingLight+=pulseGlow(vWP)*(.18+.6*fr+.5*dc.g);
 outgoingLight=applyFog(outgoingLight,vWP); }
#include <opaque_fragment>`);
    };
    return m;
  };

  /* Plain glowing material (unlit) with mist. */
  MFG.glowMat = function (o) {
    o = o || {};
    const m = new THREE.ShaderMaterial({
      transparent: o.transparent !== false, depthWrite: !!o.depthWrite, blending: o.add === false ? THREE.NormalBlending : THREE.AdditiveBlending, side: o.double === false ? THREE.FrontSide : THREE.DoubleSide,
      uniforms: Object.assign({ uC: { value: new THREE.Color(o.color || '#ffffff') }, uA: { value: o.a === undefined ? 1 : o.a } }, U),
      vertexShader: `varying vec3 vWP,vN; varying vec2 vUv; void main(){ vUv=uv; vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
#else
vN=normalize(mat3(modelMatrix)*normal);
#endif
vec4 w=modelMatrix*p; vWP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vWP,vN; varying vec2 vUv; uniform vec3 uC; uniform float uA; ${MFG.GLSL} void main(){ ${o.frag || 'vec3 c=uC; float a=uA;'} float fd=exp(-pow(distance(vWP,cameraPosition)*uFogP.x,1.6)); gl_FragColor=vec4(c,a*fd); }`
    });
    return m;
  };

  /* ---------- Renderer and image pipeline ---------- */
  const R = (MFG.R = { w: 1, h: 1, tier: 2, auto: true, fps: 60, ready: false });
  const TIERS = [
    { name: 'Low', px: 0.62, cap: 1.15, msaa: 0, grass: 0.1, flower: 0.3, part: 0.3, trees: 0.6, shadow: 0, lanShadow: false, vol: 0, volDiv: 4, bloom: 3, detail: 0, mirror: 0 },
    { name: 'Med', px: 0.85, cap: 1.5, msaa: 0, grass: 0.32, flower: 0.6, part: 0.55, trees: 0.8, shadow: 1024, lanShadow: false, vol: 9, volDiv: 4, bloom: 4, detail: 1, mirror: 0 },
    { name: 'High', px: 1, cap: 2, msaa: 4, grass: 0.62, flower: 0.85, part: 0.8, trees: 1, shadow: 2048, lanShadow: false, vol: 16, volDiv: 3, bloom: 5, detail: 2, mirror: 0.5 },
    { name: 'Ultra', px: 1.25, cap: 2.5, msaa: 4, grass: 1, flower: 1, part: 1, trees: 1, shadow: 2048, lanShadow: true, vol: 28, volDiv: 2, bloom: 6, detail: 3, mirror: 0.7 }
  ];
  MFG.TIERS = TIERS;
  R.q = TIERS[2];

  R.init = function (canvas) {
    const r = (R.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = true; r.info.autoReset = false;
    r.setPixelRatio(1);
    const ext = r.extensions; R.hdr = ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    R.mobile = MFG.touch;
    R.cam = new THREE.PerspectiveCamera(52, 1, 0.12, 420);
    R.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    R.fsQuad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)));
    R.fsQuad.frustumCulled = false; R.fsScene = new THREE.Scene(); R.fsScene.add(R.fsQuad);
    buildPost(); const timer = () => { Object.assign(G, { q: null, open: false, ms: [] }); G.ext = r.getContext().getExtension('EXT_disjoint_timer_query_webgl2'); }; timer(); canvas.addEventListener('webglcontextrestored', timer);
    R.ready = true;
    addEventListener('resize', () => { R.dirty = true; });
    if (window.visualViewport) visualViewport.addEventListener('resize', () => { R.dirty = true; });
    R.dirty = true;
  };

  const FS = (frag, un, o) => new THREE.ShaderMaterial(Object.assign({ uniforms: un, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv;\n' + frag }, o));
  let P = null;
  function buildPost() {
    P = R.P = {};
    P.pre = FS(`uniform sampler2D t; uniform vec2 px; uniform float th;
vec3 s(vec2 o){ return min(texture2D(t,vUv+o*px).rgb,vec3(14.)); }
void main(){ vec3 a=s(vec2(-1.,-1.)),b=s(vec2(1.,-1.)),c=s(vec2(-1.,1.)),d=s(vec2(1.,1.)); float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b)));
vec3 k=(a*wa+b*wb+c*wc+d*wd)/(wa+wb+wc+wd); float m=max(k.r,max(k.g,k.b)); float q=clamp(m-th*.5,0.,th); q=q*q/(2.*th+1e-4); gl_FragColor=vec4(k*max(q,m-th)/max(m,1e-4),1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.95 } });
    P.down = FS(`uniform sampler2D t; uniform vec2 px; vec3 s(vec2 o){ return texture2D(t,vUv+o*px).rgb; }
void main(){ vec3 c=s(vec2(0.))*.125+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    P.up = FS(`uniform sampler2D t; uniform vec2 px; uniform float k; vec3 s(vec2 o){ return texture2D(t,vUv+o*px).rgb; }
void main(){ vec3 c=s(vec2(0.))*4.+(s(vec2(-1.,0.))+s(vec2(1.,0.))+s(vec2(0.,-1.))+s(vec2(0.,1.)))*2.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)); gl_FragColor=vec4(c/16.*k,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
    P.vol = FS(`uniform sampler2D tD; uniform mat4 uInv; uniform vec4 uVol; uniform vec4 uVol2; uniform float uSteps,uFrame; ${MFG.GLSL}
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ float z=texture2D(tD,vUv).r; vec4 h=uInv*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 wp=h.xyz/h.w,ro=cameraPosition,rd=wp-ro; float L=length(rd); rd/=L; L=min(L,uVol.w);
 float j=ign(gl_FragCoord.xy+uFrame*5.588),T=1.,pt=0.; vec3 S=vec3(0.); float md=max(dot(rd,uMoonDir),0.); float ph=.35+.65*md*md*md; vec3 amb=mix(uFogNear,uSkyHor,.5);
 for(int i=0;i<32;i++){ if(float(i)>=uSteps) break; float u=(float(i)+j)/uSteps; float t=L*u*sqrt(u),dt=t-pt+.02; pt=t; vec3 q=ro+rd*t; float y=max(q.y-uVol2.x,0.);
  float n=texture2D(uNoise,q.xz*.013+q.y*vec2(.021,.013)+uTime*vec2(.0045,.0022)).r*.65+texture2D(uNoise,q.xz*.041-q.y*vec2(.03,.05)-uTime*vec2(.006,.009)).r*.35;
  float den=uVol.x*exp(-y*uVol.y)*smoothstep(.32,.78,n)*1.7;
  vec3 li=amb*.8; vec3 ld=uLan.xyz-q; float a=1./(1.+dot(ld,ld)*.16); li+=uLanCol*a*.68;
  for(int g=0;g<4;g++){ vec3 e=uGlowP[g].xyz-q; li+=uGlowC[g]*.42/(1.+dot(e,e)*.5); }
  { float d=distance(q.xz,uPulse.xy)-uPulse.z; li+=uPulseCol*exp(-d*d*.35)*uPulse.w*2.5*exp(-y*.35); }
  float e=exp(-den*dt); S+=T*li*(1.-e); T*=e;
  if(uVol.z>0.) S+=T*uMoonCol*cookie(q)*uVol.z*ph*dt*exp(-y*uVol2.y)*.02;
  S+=T*uLanCol*a*a*dt*uVol2.z; }
 gl_FragColor=vec4(S,T); }`, Object.assign({ tD: { value: null }, uInv: { value: new THREE.Matrix4() }, uVol: { value: new V4(0.05, 0.3, 1, 60) }, uVol2: { value: new V4(0, 0.06, 0.02, 0) }, uSteps: { value: 12 }, uFrame: { value: 0 } }, U));
    P.comp = FS(`uniform sampler2D tS,tB,tV; uniform vec2 vpx; uniform float uBloom,uVolOn,uFade,uFlash,uVig,uSat,uExp; uniform vec3 uFadeC,uLift,uFlashC; uniform float uTime2;
vec3 tm(vec3 c){ float m=max(max(c.r,c.g),max(c.b,1e-4)); vec3 a=c/m*(1.-exp(-m*1.12)),b=1.-exp(-c*1.12); return mix(a,b,.6); }
float h12(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec3 c=texture2D(tS,vUv).rgb;
 if(uVolOn>.5){ vec4 v=(texture2D(tV,vUv+vpx*vec2(-1.,-1.))+texture2D(tV,vUv+vpx*vec2(1.,-1.))+texture2D(tV,vUv+vpx*vec2(1.,1.))+texture2D(tV,vUv+vpx*vec2(-1.,1.)))*.25; c=c*v.a+v.rgb; }
 c+=texture2D(tB,vUv).rgb*uBloom; c*=uExp; vec2 q=vUv-.5; float vg=1.-dot(q,q)*uVig; c*=mix(vec3(.55,.42,.85),vec3(1.),clamp(vg,0.,1.))*clamp(vg*.35+.65,0.,1.);
 c=tm(c); float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,uSat); c=c+uLift*(1.-c)*(1.-l); c=mix(c,c*c*(3.-2.*c),.5);
 c=mix(c,uFlashC,uFlash); c=mix(c,uFadeC,uFade);
 c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c)); c+=(h12(gl_FragCoord.xy+uTime2*7.)-.5)/200.; gl_FragColor=vec4(c,1.); }`,
    { tS: { value: null }, tB: { value: null }, tV: { value: null }, vpx: { value: new THREE.Vector2() }, uBloom: { value: 0.4 }, uVolOn: { value: 1 }, uFade: { value: 1 }, uFlash: { value: 0 }, uVig: { value: 1.1 }, uSat: { value: 1.17 }, uExp: { value: 1.15 }, uFadeC: { value: new THREE.Color('#0d0720') }, uLift: { value: new THREE.Color('#070414') }, uFlashC: { value: new THREE.Color('#e8d6ff') }, uTime2: { value: 0 } });
    P.port = FS(`uniform sampler2D tS; void main(){ vec4 s=texture2D(tS,vUv); vec3 c=s.a>.003?s.rgb/s.a:vec3(0.); float m=max(max(c.r,c.g),max(c.b,1e-4)); c=mix(c/m*(1.-exp(-m*1.2)),1.-exp(-c*1.2),.6); c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c)); gl_FragColor=vec4(c,s.a); }`, { tS: { value: null } });
  }

  const drop = t => { if (t) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } };
  R.scale = 1;
  R.resize = function () {
    const cw = Math.max(2, innerWidth), ch = Math.max(2, innerHeight), q = R.q, dpr = Math.min(devicePixelRatio || 1, q.cap);
    let s = dpr * q.px * R.scale; const maxPix = R.mobile ? 2.6e6 : 6.5e6, area = cw * ch * s * s; if (area > maxPix) s *= Math.sqrt(maxPix / area);
    const w = Math.max(2, Math.round(cw * s)), h = Math.max(2, Math.round(ch * s));
    R.cw = cw; R.ch = ch; R.dirty = false; if (MFG.ui && MFG.ui.sized) MFG.ui.sized();
    R.cam.aspect = cw / ch; R.cam.updateProjectionMatrix();
    const key = [w, h, q.msaa, q.volDiv, q.bloom, q.vol > 0, q.mirror].join(); if (key === R.key) return; R.key = key; R.w = w; R.h = h;
    R.gl.setSize(w, h, false);
    drop(R.main); drop(R.volT); drop(R.refT); (R.mips || []).forEach(drop);
    const o = { type: R.hdr, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false };
    const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType; dt.format = THREE.DepthFormat; dt.minFilter = dt.magFilter = THREE.NearestFilter;
    R.main = new THREE.WebGLRenderTarget(w, h, Object.assign({ samples: q.msaa, depthTexture: dt, depthBuffer: true }, o));
    const oo = Object.assign({ depthBuffer: false }, o);
    R.volT = q.vol > 0 ? new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / q.volDiv)), Math.max(2, Math.round(h / q.volDiv)), oo) : null;
    R.refT = q.mirror ? new THREE.WebGLRenderTarget(Math.round(w * q.mirror), Math.round(h * q.mirror), Object.assign({ depthBuffer: true }, o)) : null; U.tRef.value = R.refT ? R.refT.texture : null;
    R.mips = []; let mw = w, mh = h; for (let i = 0; i < q.bloom; i++) { mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1); R.mips.push(new THREE.WebGLRenderTarget(mw, mh, oo)); }
  };
  const pass = (mat, target) => { R.fsQuad.material = mat; R.gl.setRenderTarget(target || null); R.gl.render(R.fsScene, R.fsCam); };

  /* Still water and ice: draw the world upside down first, then let the water show it. */
  const vc = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp = new V4(), qq = new V4(), nn = new V3(), pp0 = new V3(), dd = new V3(); vc.matrixAutoUpdate = true;
  R.mirror = function (world) {
    U.uRef.value.x = 0; if (!R.refT || !world.mirrors || !world.mirrors.length) return; const c = R.cam, e = c.position; let best = null, bd = 30; for (const m of world.mirrors) { const d = m.r ? Math.max(0, Math.hypot(e.x - m.x, e.z - m.z) - m.r) : 0; if (d < bd) { bd = d; best = m; } } if (!best || e.y < best.y + 0.06) return;
    const y = best.y; c.updateMatrixWorld(); c.getWorldDirection(dd); vc.position.set(e.x, 2 * y - e.y, e.z); nn.set(0, 1, 0).applyQuaternion(c.quaternion); vc.up.set(nn.x, -nn.y, nn.z); vc.lookAt(e.x + dd.x, 2 * y - (e.y + dd.y), e.z + dd.z); vc.near = c.near; vc.far = c.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(c.projectionMatrix);
    U.uRefM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(nn.set(0, 1, 0), pp0.set(0, y - 0.03, 0)); pl.applyMatrix4(vc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const m = vc.projectionMatrix.elements; qq.set((Math.sign(cp.x) + m[8]) / m[0], (Math.sign(cp.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); cp.multiplyScalar(2 / cp.dot(qq)); m[2] = cp.x; m[6] = cp.y; m[10] = cp.z + 1; m[14] = cp.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    const hid = []; for (const o of world.noMirror()) if (o && o.visible) { o.visible = false; hid.push(o); } const st = U.uSeeThru.value; U.uSeeThru.value = 0; R.gl.setRenderTarget(R.refT); R.gl.render(world.scene, vc); U.uSeeThru.value = st; hid.forEach(o => { o.visible = true; }); U.uRef.value.set(1, y);
  };

  /* Where the browser offers a graphics timer, one picture in ten is timed, so Auto can tell a busy card from one that is only held back. */
  const G = { ext: null, q: null, open: false, stale: false, skip: 0, ms: [] };
  R.cardMs = () => (G.ms.length > 2 ? G.ms.reduce((x, y) => x + y, 0) / G.ms.length : 0);
  R.cardReset = () => { G.ms = []; G.stale = !!G.q; };
  const timeOff = x => { if (G.open) { G.open = false; x.endQuery(G.ext.TIME_ELAPSED_EXT); } };
  const timeOn = x => {
    timeOff(x); if (!G.ext || !(R.auto || R.timing)) return;
    if (G.q) { if (!x.getQueryParameter(G.q, x.QUERY_RESULT_AVAILABLE)) return; if (!G.stale && !x.getParameter(G.ext.GPU_DISJOINT_EXT)) { G.ms.push(x.getQueryParameter(G.q, x.QUERY_RESULT) / 1e6); if (G.ms.length > 6) G.ms.shift(); } x.deleteQuery(G.q); G.q = null; G.stale = false; G.skip = 9; }
    if (G.skip-- > 0) return; G.q = x.createQuery(); x.beginQuery(G.ext.TIME_ELAPSED_EXT, G.q); G.open = true;
  };

  let frame = 0;
  R.render = function (scene, world) {
    if (R.dirty || R.cw !== Math.max(2, innerWidth) || R.ch !== Math.max(2, innerHeight)) R.resize(); /* a page that was opened out of sight may never be told its size */ timeOn(R.gl.getContext());
    const g = R.gl, q = R.q, c = R.cam; g.info.reset(); frame++;
    g.shadowMap.autoUpdate = false; g.shadowMap.needsUpdate = true; if (world) R.mirror(world);
    g.setRenderTarget(R.main); g.render(scene, c);
    R.calls = g.info.render.calls; R.tris = g.info.render.triangles;
    if (R.volT) { P.vol.uniforms.tD.value = R.main.depthTexture; P.vol.uniforms.uInv.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); P.vol.uniforms.uSteps.value = q.vol; P.vol.uniforms.uFrame.value = frame % 8; volCam(c); pass(P.vol, R.volT); }
    P.pre.uniforms.t.value = R.main.texture; P.pre.uniforms.px.value.set(1 / R.w, 1 / R.h); pass(P.pre, R.mips[0]);
    for (let i = 1; i < R.mips.length; i++) { const s = R.mips[i - 1]; P.down.uniforms.t.value = s.texture; P.down.uniforms.px.value.set(1 / s.width, 1 / s.height); pass(P.down, R.mips[i]); }
    g.autoClear = false;
    for (let i = R.mips.length - 1; i > 0; i--) { const s = R.mips[i]; P.up.uniforms.t.value = s.texture; P.up.uniforms.px.value.set(1 / s.width, 1 / s.height); P.up.uniforms.k.value = 0.82; pass(P.up, R.mips[i - 1]); }
    g.autoClear = true;
    const u = P.comp.uniforms; u.tS.value = R.main.texture; u.tB.value = R.mips[0].texture; u.uVolOn.value = R.volT ? 1 : 0; u.tV.value = R.volT ? R.volT.texture : null; if (R.volT) { u.vpx.value.set(1 / R.volT.width, 1 / R.volT.height); } u.uTime2.value = frame % 64;
    pass(P.comp, null); timeOff(g.getContext());
  };
  /* Full-screen passes are drawn with a flat camera, so the mist shader is given the real eye position here. */
  function volCam(c) { R.fsCam.position.copy(c.position); R.fsCam.matrixWorld.setPosition(c.position); R.fsCam.matrixAutoUpdate = false; R.fsCam.updateMatrix(); }

  /* ---------- Small portraits for the cards ---------- */
  R.portrait = function (obj, box, size, raw) {
    const g = R.gl, s = size || 320;
    if (!R.pA) { R.pA = new THREE.WebGLRenderTarget(s, s, { type: R.hdr, samples: 4 }); R.pB = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false }); R.pScene = new THREE.Scene(); const k = new THREE.DirectionalLight('#fff0dc', 3.1); k.position.set(2.5, 3.5, 4); R.pScene.add(k, new THREE.HemisphereLight('#cbbcff', '#5a4488', 2.3)); const b = new THREE.DirectionalLight('#b78cff', 2.2); b.position.set(-3, 2.5, -3); R.pScene.add(b); R.pCam = new THREE.PerspectiveCamera(26, 1, 0.05, 60); }
    const keep = [U.uCookie.value.x, U.uFogP.value.x, U.uPulse.value.w, U.uLan.value.y, U.uGlowP.value.map(v => v.w), U.uSeeThru.value];
    U.uCookie.value.x = 0; U.uFogP.value.x = 0; U.uPulse.value.w = 0; U.uLan.value.y = -999; U.uGlowP.value.forEach(v => { v.w = 0.001; }); U.uSeeThru.value = 0;
    const par = obj.parent, pp = obj.position.clone(), pr = obj.rotation.clone(), ps = obj.scale.clone(), vis = obj.visible; R.pScene.add(obj); obj.position.set(0, 0, 0); obj.rotation.set(0, box.yaw === undefined ? 0.6 : box.yaw, 0); obj.scale.setScalar(1); obj.visible = true; obj.updateMatrixWorld(true);
    const d = box.r / Math.sin(13 * Math.PI / 180) * 1.02; R.pCam.position.set(0, box.y + d * (box.up === undefined ? 0.12 : box.up), d); R.pCam.lookAt(0, box.y, 0);
    const cc = new THREE.Color(), ca = g.getClearAlpha(), sh = g.shadowMap.enabled; g.getClearColor(cc); g.setClearColor(0, 0); g.setRenderTarget(R.pA); g.clear(); g.render(R.pScene, R.pCam);
    P.port.uniforms.tS.value = R.pA.texture; pass(P.port, R.pB); g.shadowMap.enabled = sh;
    const px = new Uint8Array(s * s * 4); g.readRenderTargetPixels(R.pB, 0, 0, s, s, px); g.setRenderTarget(null); g.setClearColor(cc, ca);
    R.pScene.remove(obj); if (par) par.add(obj); obj.position.copy(pp); obj.rotation.copy(pr); obj.scale.copy(ps); obj.visible = vis;
    U.uCookie.value.x = keep[0]; U.uFogP.value.x = keep[1]; U.uPulse.value.w = keep[2]; U.uLan.value.y = keep[3]; U.uGlowP.value.forEach((v, i) => { v.w = keep[4][i]; }); U.uSeeThru.value = keep[5];
    const cv = document.createElement('canvas'); cv.width = cv.height = s; const x = cv.getContext('2d'), im = x.createImageData(s, s);
    for (let j = 0; j < s; j++) im.data.set(px.subarray((s - 1 - j) * s * 4, (s - j) * s * 4), j * s * 4);
    x.putImageData(im, 0, 0); return raw ? cv : cv.toDataURL('image/png');
  };

  /* ---------- Graphics levels ---------- */
  const listeners = []; R.onQuality = f => listeners.push(f);
  R.setTier = function (t, scale) { t = clamp(t, 0, 3); const ch = t !== R.tier || !R.applied; R.tier = t; R.q = TIERS[t]; R.scale = scale || 1; R.dirty = true; R.applied = true; if (R.guard) R.guard(); if (ch) listeners.forEach(f => f(R.q)); };
  /* Auto climbs and drops along this ladder. It judges by averages over about five seconds, never by single frames, because on a
     fast screen frames wobble between 8, 17 and 25 ms even when all is well. Medium (steps 2 and 3) is kept from about 47 frames a
     second. A phone tries High once Medium averages about 60 and keeps it from about 48 (High was fine on a real 120 Hz phone with
     Medium at 62 to 80). Phones and tablets stop at High: most of their screens never show more than 60, so nobody could tell how hard
     Ultra makes them work, and they would only get hot. Whoever wants Ultra there can still choose it. */
  const LADDER = [[0, 0.8], [0, 1], [1, 0.85], [1, 1], [2, 0.85], [2, 1], [3, 0.8], [3, 1]], MED = 3, HIGH = 5;
  const A = (R.A = { hz: 60, log: [] }), top = () => Math.min(R.mobile ? HIGH : LADDER.length - 1, R.limit ? R.limit() : 9);
  const begin = r => Object.assign(A, { rung: r, now: 0, t: 0, n: 0, fast: 0, faster: 0, third: 0, fifth: 0, avg: [], first: 0, good: 0, hold: 2.5, fail: {}, miss: {}, best: 0, came: 0, tried: false, cap: 0, capAt: 0, capFrom: 0, even: 0, test: false, testAt: 0, tests: 0, from: 0, prev: 0, flat: 0, med: 0, look: 0, looks: 0, back: 0, floor: 0 });
  begin(4);
  R.setMode = function (mode) {
    R.mode = mode; R.auto = mode === 'auto';
    if (R.auto) { begin(Math.min(R.mobile ? MED : HIGH, top())); R.setTier(LADDER[A.rung][0], LADDER[A.rung][1]); }
    else R.setTier({ low: 0, med: 1, high: 2, ultra: 3 }[mode], 1);
  };
  const go = n => {
    const r = A.rung, stay = A.now - A.came;
    if (n < r) { A.fail[r] = A.now; if (A.tried && stay < 15) { A.miss[r] = (A.miss[r] || 0) + 1; A.best = Math.min(A.best, n); } else if (stay > 45) A.miss[r] = 0; } // failed at once, or fine for a while first
    A.tried = n > r; A.came = A.now; A.rung = n; A.avg = []; A.first = A.floor = 0; A.good = 0; A.even = 0; A.hold = 1.6; A.log.push([Math.round(A.now), n, Math.round(R.fps)]); if (A.log.length > 40) A.log.shift(); R.cardReset(); R.setTier(LADDER[n][0], LADDER[n][1]);
  };
  /* A level that failed at once is left alone longer each time. One that had been fine for a while is tried again soon. */
  const patience = n => { const k = A.miss[n] || 0; return !k ? (n > MED && R.mobile ? 90 : 45) : n > MED ? Math.min(900, 180 * Math.pow(2, k - 1)) : Math.min(300, 90 * Math.pow(2, k - 1)); };
  const restart = () => { A.t = A.n = A.fast = A.faster = A.third = A.fifth = 0; };
  R.pauseAuto = s => { A.hold = Math.max(A.hold, s); A.avg = []; restart(); };
  /* Battery saver: every level gives the same even 30. Believing it, or testing it again, is never ruled out for good, only put off: 20 seconds, then 40, up to a quarter of an hour. */
  const held = n => { A.cap = 30; A.capAt = n; A.capFrom = A.now; A.fail = {}; A.miss = {}; go(n); A.tried = false; };
  const putOff = () => { A.testAt = A.now + Math.min(900, 20 * Math.pow(2, A.tests++)); };
  R.measure = function (dt) {
    A.now += Math.min(dt, 0.5);
    if (dt > 0.4) { restart(); A.hold = Math.max(A.hold, 1); return; }
    if (A.hold > 0) { A.hold -= dt; restart(); return; }
    A.t += dt; A.n++; if (dt < 0.0125) A.fast++; if (dt < 0.0097) A.faster++; if (dt > 0.03 && dt < 0.037) A.third++; if (dt > 0.0192 && dt < 0.0218) A.fifth++; if (A.t < 1.2) return;
    const fps = (R.fps = A.n / A.t), even30 = Math.abs(fps - 30) < 1.2 && A.third > A.n * 0.9, slowScreen = A.hz < 90 && A.fifth > A.n * 0.9;
    if (A.faster > 5) A.hz = 120; else if (A.hz < 90 && (A.fast > 5 || fps > 63)) A.hz = 90; restart(); if (!R.auto) return;
    const r = A.rung, up = r + 1, phone = R.mobile, a = A.avg; a.push(fps); if (a.length > 4) a.shift(); const full = a.length === 4, two = a.length > 1, mean = a.reduce((x, y) => x + y, 0) / a.length;
    const busy = R.cardMs() > 500 / fps; A.even = even30 ? A.even + 1 : 0; if (full && !A.first) A.first = mean;

    /* An even 30 is only taken for battery saver after the lowest level gave an even 30 too, and never when the graphics timer says
       the card is busy for more than half of each picture. Then it goes back to where it was. */
    if (A.test) {
      if (two && mean > 38) { A.test = false; A.testAt = A.now + 60; go(Math.max(1, A.from - 1)); A.tried = false; return; } // less detail does help
      if (!full) return; A.test = false; if (A.even > 3 && !busy) { held(A.from); return; } if (phone || busy) { putOff(); return; } // just slow: it stays low for now
      A.cap = mean; A.capAt = A.from; A.fail = {}; A.miss = {}; go(A.from); A.tried = false; return;
    }
    if (A.cap && fps > A.cap * 1.2) { A.cap = 0; A.tests = 0; A.testAt = 0; A.fail = {}; A.miss = {}; A.avg = []; return; } // not held any more

    /* a computer on Low that has become clearly faster since it got there, or whose card is idle, takes a fresh look at Medium (without a graphics timer only twice): if Low is not a quarter faster, Medium is the better place */
    if (A.look) { if (!full && !(two && mean < A.look / 1.5)) return; const low = A.look; A.look = 0; if (low < mean * 1.25) { A.cap = mean; A.capAt = MED; A.prev = A.flat = 0; A.fail = {}; } else { putOff(); go(A.back); } return; }
    if (full) A.floor = A.floor ? Math.min(A.floor, mean) : mean;
    if (!phone && r < 2 && full && !A.cap && !busy && mean < 48 && (mean > A.floor * 1.12 || ((R.cardMs() || A.looks < 2) && A.now - A.came > 20)) && A.now > A.testAt) { A.looks++; A.look = mean; A.back = r; A.med = 0; go(MED); A.tried = false; return; }

    /* step down: at once when it is really slow, soon when a climb is clearly not working, otherwise only on the long average */
    const need = !phone ? (A.cap ? A.cap * (r > A.capAt ? 0.94 : 0.77) : 48) : A.cap ? 27 : r <= A.best ? 45 : r > MED ? 48 : 47;
    if (mean < need && (phone || !slowScreen) && (full || (two && ((fps < 28 && a[a.length - 2] < 28) || (A.tried && A.now - A.came < 8 && mean < need - 3) || (A.prev && mean < A.prev * 1.07))))) {
      if (A.cap && r <= A.capAt) { if (A.cap === 30) { if (A.now - A.capFrom > 45) A.tests = 0; putOff(); } A.cap = 0; } // a slow patch on top of battery saver
      if (!r) { if (A.even > 3 && !busy && A.now > A.testAt) held(phone ? Math.min(MED, Math.max(1, A.best || MED)) : Math.max(MED, A.best)); return; } // even the lowest level is held at 30
      if (even30 && !busy && A.now > A.testAt) { A.from = r; A.prev = A.flat = 0; A.test = true; go(0); return; }
      if (A.prev && mean < A.prev * 1.07) A.flat++; else { A.flat = 0; A.from = r; } A.prev = mean;
      if (!phone && A.flat > 1 && !busy) { A.cap = mean; A.capAt = A.from; A.prev = A.flat = 0; A.fail = {}; go(A.from); A.tried = false; return; } // a computer's processor or screen sets the pace, so detail is not the reason
      if (r === MED || r === 2) A.med = mean; go(r - 1); return;
    }
    if (!phone && r < 2 && A.med && two) { const med = A.med; A.med = 0; if (mean < med * 1.25 && !busy) { A.cap = med; A.capAt = MED; A.prev = A.flat = 0; A.fail = {}; go(MED); A.tried = false; return; } } // on a computer Low must be clearly faster to be worth it
    if (full) { A.prev = A.flat = 0; A.best = Math.max(A.best, r); } if (up > top() || (phone && A.cap)) return;

    /* room to spare: back up to Medium needs little (a screen that only shows 48 or 50 must get there too), High on a phone a bit more,
       more than that a lot; the quiet main menu never counts */
    const treat = up > MED, room = !treat && !A.cap ? (up <= A.best ? (phone ? 47 : 49) : 57) : !phone ? (A.cap || 60) * 0.95 : A.hz > 60 ? 60 : 58.5;
    A.good = ((treat && phone ? mean : fps) >= room || (slowScreen && !(treat && phone))) && !(treat && phone && (MFG.game.mode === 'menu' || MFG.game.mode === 'splash')) ? A.good + 1 : 0; if (A.good < (treat && phone ? 6 : 4)) return;
    if (A.fail[up] === undefined || A.now - A.fail[up] > (A.first && mean > A.first * 1.4 ? 15 : patience(up))) go(up); // much faster than just after the step down: the slow patch is over
  };  R.label = () => (R.auto ? 'Auto (' + R.q.name + ')' : R.q.name);

  /* A level can be too heavy for a device. Then the browser closes the page without a word and opens it again, and the next try would
     end the same way. So a note is left before anything above Medium is built, and taken away once it has run for 12 seconds or the game
     is put away. A note that is still there at the start means that the page died with that level: Auto then stays a whole level below
     it, for a day, or for a month if it happens again. */
  const NOTE = 'moonlight-field-guide-heavy', DAY = 864e5, rung = () => R.tier * 2 + (R.scale < 1 ? 0 : 1); let N = {}, clock = 0;
  const put = () => { try { localStorage.setItem(NOTE, JSON.stringify(N)); } catch (e) { /* no storage: no note */ } }, lift = () => { clearTimeout(clock); if (N.on) { N.on = 0; put(); } };
  const lower = (r, days) => { N.top = r > HIGH ? HIGH : MED; N.till = Date.now() + days * DAY; };
  try { N = JSON.parse(localStorage.getItem(NOTE) || '{}') || {}; } catch (e) { /* unreadable: start anew */ }
  if (N.on > MED) { R.died = N.on; N.times = N.till > Date.now() - 30 * DAY ? (N.times || 0) + 1 : 1; lower(N.on, N.times > 1 ? 30 : 1); N.on = 0; put(); } else if (N.on) N.on = 0;
  R.limit = () => (N.till > Date.now() ? N.top : 9);
  R.guard = () => { if (rung() <= MED) { lift(); return; } clearTimeout(clock); if (document.hidden) return; N.on = rung(); put(); clock = setTimeout(lift, 12000); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) lift(); else R.guard(); }); addEventListener('pagehide', lift);
  /* The graphics were taken away while she was playing: that level was too much as well, and it is not built again. */
  R.heavy = () => { if (rung() > MED) { lower(rung(), 1); lift(); put(); } };
  R.settle = () => { if (rung() <= R.limit()) return false; R.setMode('auto'); return true; };
})();
