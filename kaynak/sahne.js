// Okyanus: 3D cisimler önce saydam bir tabloya çizilir, sonra su (dalga çizgisi, kırılma, ışık) tek seferde üstüne bindirilir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const ARA = 7, KZ = 9, DERIN = 0x050B18, KRISTAL = 0x63DFFF, INCI = 0xF0F6FF;
const suVs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const suFs = `precision highp float;varying vec2 v;uniform sampler2D cisim;uniform vec2 yari,kam;uniform float t,kapan,dip;uniform vec3 dal[6];uniform vec2 imlec;
const vec3 DR=vec3(.00152,.00335,.00913),KR=vec3(.1248,.7379,1.),IN=vec3(.8714,.9216,1.);
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gr(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(vec2(i,1.7)),h1(vec2(i+1.,1.7)),f);}
float yuz(float x){float s=.055*sin(x*1.15+t*.9)+.032*sin(x*2.3-t*1.25+1.)+.014*sin(x*5.1+t*1.9);
  for(int i=0;i<6;i++){float a=t-dal[i].y,r=abs(x-dal[i].x);if(a<5.)s+=dal[i].z*exp(-a*1.1)*exp(-pow(r-a*1.5,2.)*3.)*sin(r*7.-a*10.5);}return s;}
float ag(vec2 p){float c=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<3;i++){p=m*p*1.25+t*.11;vec2 q=abs(fract(p+.18*sin(p.yx*3.+t*.6))-.5);c+=pow(1.-min(1.,abs(q.x-q.y)*3.2+min(q.x,q.y)*.6),5.);}return c*.4;}
float kabar(vec2 p,float b,float hiz){p.y-=t*hiz;vec2 i=floor(p*b),f=fract(p*b)-.5;float r=h1(i);f+=(vec2(h1(i+3.1),h1(i+7.7))-.5)*.4;f.x+=.04*sin(t*3.+r*9.);float d=length(f),R=.02+.13*r*r;return step(.8,r)*(smoothstep(.05,.0,abs(d-R))*.6+smoothstep(.05,.0,length(f-R*vec2(-.35,.4)))*.9);}
void main(){
  vec2 w=kam+(v*2.-1.)*yari;float y=yuz(w.x),d=y-w.y,px=2.*yari.y/900.;
  float alt=smoothstep(-px,px,d);
  // hava
  float u=max(-d,0.);vec3 gok=DR+vec3(.42,.60,1.)*.10*exp(-u*1.5)+KR*.02*exp(-u*.7);
  vec2 yi=floor(w*2.2),yf=fract(w*2.2)-.5;float yr=h1(yi);yf+=(vec2(h1(yi+2.),h1(yi+5.))-.5)*.7;
  gok+=IN*step(.8,yr)*max(0.,.012/(abs(yf.x*yf.y)*900.+length(yf)*3.)-.01)*(.6+.4*sin(t*1.3+yr*40.))*smoothstep(.2,1.4,u);
  // su
  float dd=max(d,0.);vec3 ust=DR*7.5+KR*.018,su=mix(DR*.8,ust,exp(-dd*.105));
  float s=w.x*.8+w.y*.33+imlec.x*.25;float isin=gr(s*1.4+t*.13)*gr(s*3.1-t*.09+7.);
  su+=vec3(.22,.50,1.)*isin*isin*exp(-dd*.13)*.17;
  su+=vec3(.35,.66,1.)*ag(w*vec2(.9,2.6))*exp(-dd*1.5)*.16;
  float il=length((w-kam)-imlec*yari);su+=vec3(.10,.42,1.)*.012*exp(-il*il*.8);
  // cisimler: su altında hafif kırılır
  vec2 k=vec2(sin(w.y*5.+t*1.4),cos(w.x*4.+t*1.1))*.0009*alt;
  k.x+=alt*.012*exp(-dd*5.)*sin(w.x*9.+t*2.);
  float kk=kapan*(1.-kapan)*4.;k+=vec2(sin(v.y*13.+t*5.),cos(v.x*11.+t*4.))*.018*kk;
  vec4 c=texture2D(cisim,v+k);
  vec3 cc=c.rgb*mix(vec3(1.),vec3(.62,.86,1.)*(1.+.9*ag(w*1.3)*exp(-dd*.05)),alt);
  cc=cc/(1.+max(max(cc.r,cc.g),cc.b)*.18);
  vec3 r=mix(gok,su,alt);r=r*(1.-c.a)+cc;
  // su çizgisi
  float ck=smoothstep(.030,.0,abs(d-.012));r+=IN*ck*(.35+.3*gr(w.x*2.+t))*(1.-c.a*.55);r*=1.-.45*smoothstep(.07,.0,abs(d-.075))*(1.-ck);
  // dalış
  float kab=kabar(v*vec2(yari.x/yari.y,1.)*1.,7.,.9)+kabar(v*vec2(yari.x/yari.y,1.)+3.,13.,.6);
  r+=vec3(.5,.75,1.)*kab*kk*.3;
  float per=smoothstep(0.,.25,kapan*1.35-(1.-v.y)*.3-.05*sin(v.x*9.+t*4.)-.02);r=mix(r,DR+KR*.006,per*smoothstep(.25,1.,kapan));
  r*=1.-.32*dot(v-.5,v-.5)*1.6;
  r=mix(r*12.92,1.055*pow(max(r,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,r));
  gl_FragColor=vec4(r+(h1(gl_FragCoord.xy+fract(t))-.5)/200.,1.);}`;

function yildizGeo(uzun = 1.5, kal = .3) {
  const A = 224, T = 30, v = [], ix = [];
  for (const y of [1, -1]) { const b = v.length / 3; v.push(0, 0, y * kal);
    for (let i = 1; i <= T; i++) for (let j = 0; j < A; j++) { const a = j / A * Math.PI * 2, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), r = 1 / (c ** .46 + s ** .46) ** (1 / .46), k = i / T;
      v.push(Math.cos(a) * r * k, Math.sin(a) * r * k * uzun, y * kal * (1 - k) ** 1.25); }
    for (let i = 0; i < T; i++) for (let j = 0; j < A; j++) { const n = (j + 1) % A, p = i ? b + 1 + (i - 1) * A + j : b, q = i ? b + 1 + (i - 1) * A + n : b, r = b + 1 + i * A + j, s = b + 1 + i * A + n;
      y > 0 ? ix.push(p, r, s) : ix.push(p, s, r); if (i) y > 0 ? ix.push(p, s, q) : ix.push(p, q, s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function halka() { // sıvı krom halka, kalınlığı akar
  const A = 260, B = 44, g = new THREE.BufferGeometry(), p = new Float32Array(A * B * 3), n = new Float32Array(A * B * 3), ix = [];
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * B + j, b = (i + 1) % A * B + j, c = (i + 1) % A * B + (j + 1) % B, d = i * B + (j + 1) % B; ix.push(a, b, c, a, c, d); }
  g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.6);
  const ak = t => { for (let i = 0, k = 0; i < A; i++) { const a = i / A * Math.PI * 2, r = .235 + .06 * Math.cos(2 * a + .7) + .028 * Math.sin(3 * a - t * 1.1) + .014 * Math.sin(5 * a + t * 1.7), dr = -.12 * Math.sin(2 * a + .7) + .084 * Math.cos(3 * a - t * 1.1) + .07 * Math.cos(5 * a + t * 1.7), ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j < B; j++, k += 3) { const b = j / B * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b), R = 1 + r * cb; p[k] = R * ca; p[k + 1] = R * sa; p[k + 2] = r * sb; let nx = cb * ca + dr * sa / R, ny = cb * sa - dr * ca / R, nz = sb; const l = Math.hypot(nx, ny, nz); n[k] = nx / l; n[k + 1] = ny / l; n[k + 2] = nz / l; } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  ak(0); return { g, ak };
}

export function sahneKur(tuval, { duraklar, sakin }) {
  const cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance' });
  const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(35, 1, .1, 60), saat = new THREE.Timer();
  // Kromun yansıttığı oda: gece mavisi, inci renkli ışık şeritleri, az kristal
  const oda = new THREE.Scene(); 
  oda.add(new THREE.Mesh(new THREE.SphereGeometry(30, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y+.05*sin(atan(n.z,n.x)*3.);
      vec3 g=vec3(.006,.014,.038),p=vec3(.62,.72,.88),k=vec3(.07,.36,.62);
      vec3 c=mix(g*1.6,p*.95,smoothstep(.04,.85,y));c=mix(c,g*.8,smoothstep(.20,.03,abs(y-.02)));
      c=mix(c,mix(vec3(.05,.12,.26),k,smoothstep(-.35,-1.,y)),smoothstep(-.06,-.42,y));gl_FragColor=vec4(c,1.);}` })));
  const isik = (x, y, z, w, h, renk, g) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(renk).multiplyScalar(g) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform vec3 c;void main(){vec2 k=smoothstep(vec2(0.),vec2(.28),v)*smoothstep(vec2(0.),vec2(.28),1.-v);gl_FragColor=vec4(c,k.x*k.y);}' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); oda.add(m); };
  isik(0, 7, 1, 11, 4, INCI, 3.2); isik(-7, 2, 3, 1.6, 8, INCI, 4.5); isik(7, 1, 4, .8, 9, INCI, 5); isik(3, -6, 3, 9, 1.4, KRISTAL, 1.1); isik(-3, 1.5, 8, 5, .7, INCI, 3); isik(2, -2, 9, 7, .35, INCI, 2); isik(0, 0, -8, 12, 2, 0x2b4a68, 1.4); isik(-5, 5, 6, 6, 5, 0x9fb6d6, .9); isik(5, -4, 6, 5, 4, 0x3f6a94, .8);
  const pm = new THREE.PMREMGenerator(cizici); sahne.environment = pm.fromScene(oda, .006, .1, 100, { size: 1024 }).texture; pm.dispose();
  const krom = new THREE.MeshStandardMaterial({ color: INCI, metalness: 1, roughness: .07, side: 2 }), koyu = new THREE.MeshStandardMaterial({ color: 0x16263c, metalness: 1, roughness: .22, side: 2 });
  const kristal = new THREE.MeshStandardMaterial({ color: KRISTAL, metalness: 1, roughness: .12, side: 2, emissive: KRISTAL, emissiveIntensity: .12 });
  const cam = new THREE.MeshPhysicalMaterial({ color: 0, roughness: .02, metalness: 0, ior: 1.7, iridescence: .5, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const gun = new THREE.DirectionalLight(0xdcebff, 1.1); gun.position.set(-3, 6, 5); sahne.add(gun);
  const ucakKrom = new THREE.MeshStandardMaterial({ color: 0x8ea6c6, metalness: .94, roughness: .27, side: 2, envMapIntensity: .8 });
  const yG = yildizGeo(), don = [], cisimler = [];
  const ekle = (g, i, tur) => { const dis = new THREE.Group(); dis.add(g); dis.userData = { i, ic: g, vur: 0 }; sahne.add(dis); cisimler[i] = dis; };

  { const g = new THREE.Group(), h = halka(), y = new THREE.Mesh(yG, krom), m = new THREE.Mesh(new THREE.SphereGeometry(.86, 96, 64).scale(1, 1, .34), cam); // Q = halka + dört uçlu yıldız kuyruk
    y.position.set(.78, -.80, .34); y.scale.setScalar(.92); g.add(new THREE.Mesh(h.g, krom), y, m); ekle(g, 0);
    don.push((t, dt, k) => { if (Math.abs(k) < 1) { h.ak(t); y.rotation.y = Math.sin(t * .6) * .5; g.position.y = .08 + Math.sin(t * .9) * .06; g.rotation.z = Math.sin(t * .7) * .05; } }); }

  const yap = {
    ucak(i) { const g = new THREE.Group(); ekle(g, i); let mil;
      new GLTFLoader().load('varlik/ucak.glb', d => { const m = d.scene, k = new THREE.Box3().setFromObject(m), b = k.getSize(new THREE.Vector3()), o = k.getCenter(new THREE.Vector3()), kap = new THREE.Group();
        m.traverse(x => { if (x.isMesh) x.material = /SariKenar|Servo$/.test(x.material.name) ? kristal : /Lastik|Karbon|Siyah|Pervane|Kontrplak|Sargi/.test(x.material.name) ? koyu : ucakKrom; });
        m.position.copy(o).negate(); kap.add(m); kap.scale.setScalar(3.8 / Math.max(b.x, b.y, b.z)); g.add(kap); mil = m.getObjectByName('PervaneMil'); }, undefined, () => { const y = new THREE.Mesh(yG, krom); g.add(y); });
      don.push((t, dt, k) => { if (Math.abs(k) > 1.2) return; g.rotation.set(.78 + Math.sin(t * .7) * .14, .55 + k * 1.1 + Math.sin(t * .4) * .16, .14 + Math.sin(t * .55) * .12 + k * .4); g.position.y = Math.sin(t * .8) * .1; if (mil) mil.rotation.x += dt * 9; }); },
    ekran(i) { const g = new THREE.Group(), kasa = new THREE.Mesh(new RoundedBoxGeometry(3.3, 1.98, .16, 6, .08), krom), yk = new THREE.TextureLoader(), re = [1, 2].map(n => { const x = yk.load(`varlik/yayin-${n}.webp`); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 16; return x; });
      const mt = new THREE.ShaderMaterial({ uniforms: { a: { value: re[0] }, b: { value: re[1] }, k: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 v;uniform sampler2D a,b;uniform float k;void main(){float e=smoothstep(0.,.08,k*1.3-v.x-.12*sin(v.y*7.)*(k*(1.-k)*4.));vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,e);gl_FragColor=vec4(c*.82,1.);}' });
      const yuz = new THREE.Mesh(new THREE.PlaneGeometry(3.08, 1.74), mt), on = new THREE.Mesh(new THREE.PlaneGeometry(3.08, 1.74), cam); yuz.position.z = .083; on.position.z = .09;
      const ys = [[-1.72, 1.02, .5], [1.86, -.86, .34]].map(([x, y, s]) => { const m = new THREE.Mesh(yG, krom); m.position.set(x, y, .3); m.scale.setScalar(s); return m; });
      g.add(kasa, yuz, on, ...ys); ekle(g, i);
      don.push((t, dt, k) => { if (Math.abs(k) > 1.2) return; const c = t % 12; mt.uniforms.k.value = c < 5 ? 0 : c < 6 ? c - 5 : c < 11 ? 1 : 12 - c; g.rotation.set(.06 + Math.sin(t * .6) * .04, .34 + k * .9 + Math.sin(t * .45) * .08, Math.sin(t * .5) * .035); g.position.y = Math.sin(t * .75) * .07; ys.forEach((m, n) => m.rotation.y = t * (.5 + n * .3)); }); },
    cark(i) { const g = new THREE.Group(), cr = new THREE.Group(), S = 118, d = new THREE.InstancedMesh(new RoundedBoxGeometry(.30, .034, .13, 2, .015), krom, S), m = new THREE.Object3D(), r = new THREE.Color();
      for (let n = 0; n < S; n++) { const a = n / S * Math.PI * 2; m.position.set(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0); m.rotation.z = a; m.scale.x = 1 + .28 * Math.sin(a * 6); m.updateMatrix(); d.setMatrixAt(n, m.matrix); d.setColorAt(n, r.set(n % 13 ? 0xffffff : KRISTAL)); }
      const tor = (R, k) => new THREE.Mesh(new THREE.TorusGeometry(R, k, 24, 220), krom); cr.add(d, tor(1.09, .035), tor(1.58, .05)); const go = new THREE.Mesh(yG, krom); go.scale.setScalar(.78); g.add(cr, go);
      const yor = [0, 1].map(n => { const o = new THREE.Group(), e = new THREE.Mesh(new THREE.SphereGeometry(.085, 24, 16), n ? krom : kristal); e.position.x = .86; o.add(tor(.86, .009), e); o.rotation.set(1.1, n ? .8 : -.8, 0); g.add(o); return o; });
      ekle(g, i); don.push((t, dt, k) => { if (Math.abs(k) > 1.2) return; cr.rotation.z -= dt * (.18 + cisimler[i].userData.vur * 5); go.rotation.y = t * .6; yor.forEach((o, n) => o.rotateZ(dt * (n ? 1.1 : -1.4))); g.rotation.set(-.22 + Math.sin(t * .5) * .06, -.42 + k * .9 + Math.sin(t * .4) * .1, 0); }); },
  };
  duraklar.forEach((d, i) => yap[d.cisim]?.(i));
  // GitHub'dan sonradan gelen projeler: her biri kendi durağında bir krom yıldız
  const yildizEkle = i => { const g = new THREE.Group(), b = new THREE.Mesh(yG, krom), k = new THREE.Mesh(yG, kristal); b.rotation.z = .16; k.scale.setScalar(.34); k.position.set(1.05, .95, .3); g.add(b, k); ekle(g, i); don.push((t, dt, u) => { if (Math.abs(u) < 1.2) { b.rotation.y = Math.sin(t * .4 + i) * .8 + u; k.rotation.y = t * .5; g.position.y = Math.sin(t * .8) * .08; } }); boyut(); };
  // Suda asılı tanecikler
  const PN = 220, pp = new Float32Array(PN * 3), pb = new Float32Array(PN); for (let i = 0; i < PN; i++) { pp.set([(Math.random() - .5) * 16, Math.random() * 10, -5 + Math.random() * 10], i * 3); pb[i] = Math.random(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('b', new THREE.BufferAttribute(pb, 1));
  const tane = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { t: { value: 0 }, y: { value: 0 }, o: { value: 1 } },
    vertexShader: 'attribute float b;uniform float t,y,o;varying float a;void main(){vec3 p=position;p.x+=sin(t*.3+b*20.)*.25;p.y=y-5.+mod(p.y+t*(.06+b*.12)-y,10.);a=smoothstep(.1,-.5,p.y)*(.12+b*.4);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=(1.+b*2.6)*o*9./-m.z;}',
    fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.75,.9,1.)*a*smoothstep(.5,.1,d),1.);}' })); tane.frustumCulled = false; sahne.add(tane);

  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.min(8, cizici.capabilities.maxSamples) });
  const U = { cisim: { value: rt.texture }, yari: { value: new THREE.Vector2() }, kam: { value: new THREE.Vector2() }, t: { value: 0 }, kapan: { value: 0 }, dip: { value: 0 }, imlec: { value: new THREE.Vector2() }, dal: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, -99, 0)) } };
  const su = new THREE.Scene(); su.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: suVs, fragmentShader: suFs, depthTest: false, depthWrite: false }))); su.children[0].frustumCulled = false; const duzKam = new THREE.Camera();

  let G = 1, Y = 1, dikey = false, dpr = 1, kalite = 1, hedef = 0, yer = 0, T = 0, kapan = 0, odak = null, calis = false, dNo = 0, sonDal = 0, yavas = 0, say = 0; const im = new THREE.Vector2(), imH = new THREE.Vector2();
  const boyut = () => { G = innerWidth; Y = tuval.clientHeight || innerHeight; dikey = G < 760 || G < Y; dpr = (G < 760 ? Math.min(devicePixelRatio, 2.25) : Math.max(1.5, Math.min(devicePixelRatio, 2))) * kalite; cizici.setPixelRatio(dpr); cizici.setSize(G, Y, false); rt.setSize(Math.round(G * dpr), Math.round(Y * dpr)); kamera.aspect = G / Y; kamera.updateProjectionMatrix(); U.yari.value.set(Math.tan(THREE.MathUtils.degToRad(17.5)) * KZ * kamera.aspect, Math.tan(THREE.MathUtils.degToRad(17.5)) * KZ); tane.material.uniforms.o.value = dpr;
    const w = U.yari.value.x, h = U.yari.value.y; cisimler.forEach((c, i) => { if (!c) return; const sag = i % 2 === 0 ? 1 : -1, s = dikey ? Math.min(1, w / 1.95, h / 2.9) * (Y < 640 ? .66 : 1) : Math.min(1.12, w / 4.4) * (i ? 1 : 1.22); c.scale.setScalar(s); c.position.set(dikey ? 0 : sag * w * .46, -ARA * i + (dikey ? h * (i ? (Y < 640 ? .60 : .42) : .34) : i ? .12 : 0), 0); }); };
  addEventListener('resize', boyut);
  const dalga = (x, g) => { U.dal.value[dNo++ % 6].set(x, T, g); };
  const isn = new THREE.Raycaster();
  const altinda = (x, y) => { isn.setFromCamera(new THREE.Vector2(x / G * 2 - 1, 1 - y / Y * 2), kamera); const c = cisimler[Math.round(yer)]; return c && Math.abs(yer - Math.round(yer)) < .3 && isn.intersectObject(c, true).length ? Math.round(yer) : -1; };

  function kare() {
    if (!calis) return; requestAnimationFrame(kare); saat.update(); const ham = saat.getDelta(), dt = Math.min(ham, .05); T += dt * (sakin ? .45 : 1);
    if (ham < .25 && ++say > 60) { yavas = yavas ? yavas * .97 + ham * .03 : ham; if (yavas > .030 && kalite > .6 && say > 150) { kalite *= .85; say = 0; yavas = 0; boyut(); } }
    yer += (hedef - yer) * (1 - Math.exp(-dt * (sakin ? 30 : 5))); im.lerp(imH, 1 - Math.exp(-dt * 5)); kapan += ((odak === null ? 0 : 1) - kapan) * (1 - Math.exp(-dt * (sakin ? 14 : odak === null ? 4 : 3.6)));
    const ky = -ARA * yer + (dikey && yer < 1 ? -U.yari.value.y * .28 * (1 - yer) : 0);
    let kx = im.x * .22, kyy = ky + im.y * .14, kz = KZ; if (odak !== null || kapan > .01) { const c = cisimler[odak ?? kare.son]; if (c) { kare.son = odak ?? kare.son; const e = sakin ? kapan * .15 : kapan * kapan; kx += (c.position.x - kx) * e; kyy += (c.position.y - kyy) * e; kz = KZ - 6.6 * e; } }
    kamera.position.set(kx, kyy, kz); kamera.rotation.set(im.y * -.012, im.x * .02, kapan * (1 - kapan) * (sakin ? 0 : .35)); sahne.environmentRotation.set(im.y * .5, im.x * .9 + T * .04, 0);
    cisimler.forEach((c, i) => { const k = yer - i; c.visible = Math.abs(k) < 1.25; c.userData.vur *= Math.exp(-dt * 1.6); c.rotation.set(-im.y * .16, im.x * .28 + c.userData.vur * .5, 0); }); don.forEach((f, i) => f(T, dt, yer - i));
    tane.material.uniforms.t.value = T; tane.material.uniforms.y.value = kyy;
    const o = kz / KZ; U.t.value = T; U.kapan.value = Math.min(1, kapan * 1.03); U.kam.value.set(kx, kyy); U.imlec.value.copy(im); const yy = U.yari.value; cizici.setRenderTarget(rt); cizici.setClearColor(0, 0); cizici.clear(); cizici.render(sahne, kamera); cizici.setRenderTarget(null);
    yy.multiplyScalar(o); cizici.render(su, duzKam); yy.divideScalar(o);
  }
  boyut();
  return {
    basla() { if (!calis) { calis = true; saat.update(); saat.getDelta(); requestAnimationFrame(kare); } }, dur() { calis = false; },
    git(p) { hedef = p; }, atla(p) { yer = hedef = p; }, get yer() { return yer; },
    imlec(x, y) { imH.set(x / G * 2 - 1, 1 - y / Y * 2); if (yer < .6 && T - sonDal > .28) { sonDal = T; dalga(kamera.position.x + imH.x * U.yari.value.x, .05); } },
    dokun(x) { dalga(kamera.position.x + (x / G * 2 - 1) * U.yari.value.x, .2); }, altinda, vur(i) { if (cisimler[i]) cisimler[i].userData.vur = 1; },
    dal(i) { odak = i; }, cik() { odak = null; }, yildizEkle,
  };
}
