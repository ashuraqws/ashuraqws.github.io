// Gökyüzü: 3D cisimler önce saydam bir tabloya çizilir, sonra gök, arka bulutlar, cisim ve ön bulutlar tek seferde bindirilir.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const ARA = 7, KZ = 9, KRISTAL = 0x63DFFF, INCI = 0xF0F6FF;
const duzVs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Bulut dokusu bir kez pişirilir (3B, döşenebilir): r = kabarık gövde, g = ince pamuk ayrıntısı
const dokuFs = `precision highp float;varying vec2 v;uniform float z;
vec3 h3(vec3 p,float f){p=mod(p,f);p=fract(p*vec3(.1031,.1030,.0973)+.013*f);p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float hucre(vec3 p,float f){p*=f;vec3 i=floor(p),k=p-i;float m=1.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),r=g+h3(i+g,f)-k;m=min(m,dot(r,r));}return 1.-sqrt(m);}
void main(){vec3 p=vec3(v,z);gl_FragColor=vec4(hucre(p,4.)*.56+hucre(p+.3,8.)*.29+hucre(p+.6,16.)*.15,hucre(p,6.)*.5+hucre(p+.4,12.)*.32+hucre(p+.7,24.)*.18,0.,1.);}`;
// Hacimli bulut: her noktadan ışın yürütülür; z=0'ın önü ve arkası ayrı tablolara yazılır ki cisimler aralarında kalsın
const bulutVs = 'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const bulutFs = `precision highp float;precision highp sampler3D;in vec2 v;layout(location=0) out vec4 on;layout(location=1) out vec4 arka;
uniform sampler3D doku;uniform mat4 km;uniform vec2 tg;uniform vec3 iz[6];uniform vec4 nes,yazi;uniform float t,acil,kapan,gecis,taban0;
const vec3 GUN=vec3(.46,.76,.46);
float ruz,no,yon;
float elips(vec3 p,vec3 c,vec3 r){return 1.-length((p-c)/r);}
float kalip(vec3 p){ // bulutun kaba biçimi
  float n=max(0.,floor(-p.y/7.+.5)),b=p.y+7.*n,y=mod(n,2.)<.5?1.:-1.,ar=min(p.z,0.);
  float tepe=texture(doku,vec3(p.xz*.045+.2,.3)).r-.55;
  float taban=(taban0+.10*ar+tepe*2.6-b)*.9,tavan=p.y>1.?-1.:(b-3.05+.45*ar)*2.6;
  vec3 o=vec3(y*nes.x,n<.5?nes.y:nes.z,0.);float s=nes.w;vec3 q=vec3(p.x,b,p.z);
  float e=elips(q,o+vec3(.15*y,-1.62,.95)*s,vec3(2.1,.70,.85)*s);
  e=max(e,elips(q,o+vec3(1.3*y,-1.22,.75)*s,vec3(.95,.72,.7)*s));
  e=max(e,elips(q,o+vec3(.5*y,-.95,-2.1)*s,vec3(2.7,1.35,1.2)*s));
  e=max(e,elips(q,o+vec3(1.7*y,.1,-2.6)*s,vec3(1.35,1.35,1.)*s));
  return max(min(max(taban,tavan),1.),e*1.5);}
float yog(vec3 p,float m){vec3 q=p+vec3(t*.05,0.,0.);float n=texture(doku,q*.17).r,d=m+(n-.62)*1.55;if(d<=0.)return 0.;
  d-=(1.-texture(doku,q*.62+vec3(t*.012,-t*.008,0.)).g)*.42*(1.-min(d,1.)*.6);return clamp(d*1.6,0.,1.);}
vec4 yuru(vec3 o,vec3 dr,float a,float b,int N,float j,float ek){
  float ds=(b-a)/float(N),T=1.;vec3 c=vec3(0.);
  for(int i=0;i<N;i++){vec3 p=o+dr*(a+(float(i)+j)*ds);float m=kalip(p)+ek-ruz;if(m<-.55)continue;float d=yog(p,m);if(d<=.003)continue;
    vec3 p1=p+GUN*.28,p2=p+GUN*.85;float g=yog(p1,kalip(p1)+ek*.3)*.55+yog(p2,kalip(p2)+ek*.3)*.9;
    float is=exp(-g*2.6)*.74+exp(-g*.6)*.20,y=clamp(texture(doku,p*.17).r*1.5-.35,0.,1.);
    vec3 renk=vec3(1.05,1.02,.97)*is+mix(vec3(.075,.17,.40),vec3(.17,.31,.58),y);
    renk=mix(renk,vec3(.12,.33,.74),1.-exp(min(p.z+2.,0.)*.055));
    float al=1.-exp(-d*ds*5.5);c+=T*al*renk*.8;T*=1.-al;if(T<.02)break;}
  return vec4(c,1.-T);}
void main(){
  vec2 k=v*2.-1.;vec3 o=km[3].xyz,dr=mat3(km)*vec3(k*tg,-1.);dr/=-dr.z;
  ivec2 bp=ivec2(gl_FragCoord.xy)&3,bq=bp&1,br=bp>>1;float j=(float(((bq.x^bq.y)*2+bq.y)*4+(br.x^br.y)*2+br.y)+.5)/16.; // 4x4 sıralı titreşim; aşağıdaki 4x4 yumuşatma tam siler
  vec2 w=(o+dr*o.z).xy;ruz=0.;for(int i=0;i<6;i++){vec2 q=w-iz[i].xy;float a=t-iz[i].z;ruz+=exp(-dot(q,q)/(.16+a*.22))*exp(-a*.8)*smoothstep(0.,.3,a);}ruz=min(ruz,1.)*.95;
  vec2 ym=(v-yazi.xy)/max(yazi.zw,vec2(.001));float bos=exp(-pow(dot(ym,ym),1.5)*.35)*(1.-gecis)*(1.-smoothstep(0.,.3,kapan)); // yazının arkasında bulut incelir
  float ek=-1.15*bos+1.5*acil+.42*gecis+1.6*smoothstep(.02,.8,kapan);
  on=yuru(o,dr,.6,o.z,26,j,ek);
  if(on.a>.98)arka=vec4(0.);else{ruz*=.4;arka=yuru(o,dr,o.z,o.z+17.,34,j,ek>0.?ek*.35:ek);}
}`;
const yumFs = `precision highp float;in vec2 v;layout(location=0) out vec4 a;layout(location=1) out vec4 b;uniform sampler2D on,arka;uniform vec2 pk;
vec4 k(sampler2D s){vec2 u=v+pk*.5;return (texture(s,u+pk)+texture(s,u-pk)+texture(s,u+vec2(pk.x,-pk.y))+texture(s,u+vec2(-pk.x,pk.y)))*.25;}
void main(){a=k(on);b=k(arka);}`;
const gokFs = `precision highp float;varying vec2 v;uniform sampler2D cisim,on,arka;uniform vec2 yari,kam;uniform float t,kapan;uniform vec4 yazi;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  // gök: yukarısı koyu, aşağısı açık; güneş sağ üstte
  float yuk=clamp(v.y*.85+.1+kam.y*.010,0.,1.);
  vec3 r=mix(vec3(.060,.260,.68),vec3(.005,.050,.245),yuk);
  float gd=length((v-vec2(.86,1.06))*vec2(yari.x/yari.y,1.));r+=vec3(.45,.68,1.)*.30*exp(-gd*2.0)+vec3(1.,.97,.9)*.45*exp(-gd*6.);
  vec4 a=texture2D(arka,v);r=r*(1.-a.a)+a.rgb;
  vec2 ym=(v-yazi.xy)/max(yazi.zw,vec2(.001));r*=1.-.42*exp(-dot(ym,ym)*.75)*(1.-kapan); // yazının arkası hafif koyu
  vec4 c=texture2D(cisim,v);r=r*(1.-c.a)+c.rgb/(1.+max(max(c.r,c.g),c.b)*.16);
  vec4 o=texture2D(on,v);r=r*(1.-o.a)+o.rgb;
  r=mix(r,vec3(.62,.78,.97),smoothstep(.72,1.,kapan));
  r=r/(1.+max(max(r.r,r.g),r.b)*.12);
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
  if (!cizici.extensions.has('EXT_color_buffer_float') && !cizici.extensions.has('EXT_color_buffer_half_float')) throw new Error('kayan noktalı tablo desteklenmiyor');
  let hata = false; cizici.debug.onShaderError = (gl, p, vs, fs) => { hata = true; console.warn('gölgelendirici', gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); };
  const sahne = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(35, 1, .1, 60), saat = new THREE.Timer();
  // Kromun yansıttığı oda: üstte mavi gök, ufukta parlak bulut, altta koyu mavi
  const oda = new THREE.Scene(); 
  oda.add(new THREE.Mesh(new THREE.SphereGeometry(30, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y+.05*sin(atan(n.z,n.x)*3.);
      vec3 c=mix(vec3(.86,.93,1.),vec3(.05,.23,.62),smoothstep(.10,.75,y));c=mix(c,vec3(.02,.075,.22),1.-smoothstep(-.10,.06,y));
      c=mix(c,vec3(.30,.50,.82),1.-smoothstep(-.95,-.25,y));gl_FragColor=vec4(c,1.);}` })));
  const isik = (x, y, z, w, h, renk, g) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(renk).multiplyScalar(g) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform vec3 c;void main(){vec2 k=smoothstep(vec2(0.),vec2(.28),v)*smoothstep(vec2(0.),vec2(.28),1.-v);gl_FragColor=vec4(c,k.x*k.y);}' })); m.position.set(x, y, z); m.lookAt(0, 0, 0); oda.add(m); };
  isik(0, 7, 1, 11, 4, INCI, 3.2); isik(-7, 2, 3, 1.6, 8, INCI, 4.5); isik(7, 1, 4, .8, 9, INCI, 5); isik(3, -6, 3, 9, 1.4, KRISTAL, 1.1); isik(-3, 1.5, 8, 5, .7, INCI, 3); isik(2, -2, 9, 7, .35, INCI, 2); isik(0, 0, -8, 12, 2, 0x5f93d0, 1.4); isik(-5, 5, 6, 6, 5, 0x9fb6d6, .9); isik(5, -4, 6, 5, 4, 0x7fb0e6, .8);
  const pm = new THREE.PMREMGenerator(cizici); sahne.environment = pm.fromScene(oda, .006, .1, 100, { size: 1024 }).texture; pm.dispose();
  const krom = new THREE.MeshStandardMaterial({ color: INCI, metalness: 1, roughness: .07, side: 2 }), koyu = new THREE.MeshStandardMaterial({ color: 0x16263c, metalness: 1, roughness: .22, side: 2 });
  const kristal = new THREE.MeshStandardMaterial({ color: KRISTAL, metalness: 1, roughness: .12, side: 2, emissive: KRISTAL, emissiveIntensity: .12 });
  const cam = new THREE.MeshPhysicalMaterial({ color: 0, roughness: .02, metalness: 0, ior: 1.7, iridescence: .5, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const gun = new THREE.DirectionalLight(0xdcebff, 1.1); gun.position.set(-3, 6, 5); sahne.add(gun);
  const ucakKrom = new THREE.MeshStandardMaterial({ color: 0xc4d4ea, metalness: .9, roughness: .24, side: 2, envMapIntensity: .8 });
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
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.min(8, cizici.capabilities.maxSamples) });
  const duzKam = new THREE.Camera(), tam = (fs, uniforms) => { const x = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: duzVs, fragmentShader: fs, depthTest: false, depthWrite: false })); m.frustumCulled = false; x.add(m); return x; };
  const DK = 96, doku = new THREE.WebGL3DRenderTarget(DK, DK, DK, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); doku.texture.wrapS = doku.texture.wrapT = doku.texture.wrapR = THREE.RepeatWrapping;
  const pisir = () => { const z = { value: 0 }, x = tam(dokuFs, { z }); for (let i = 0; i < DK; i++) { z.value = (i + .5) / DK; cizici.setRenderTarget(doku, i); cizici.render(x, duzKam); } cizici.setRenderTarget(null); x.children[0].geometry.dispose(); x.children[0].material.dispose(); }; pisir(); tuval.addEventListener('webglcontextrestored', pisir);
  const V4 = () => ({ value: new THREE.Vector4() }), V2 = () => ({ value: new THREE.Vector2() }), t = { value: 0 }, kapanU = { value: 0 };
  const [bt, yt] = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, depthBuffer: false })), S = { on: { value: bt.textures[0] }, arka: { value: bt.textures[1] }, pk: V2() };
  const B = { doku: { value: doku.texture }, km: { value: new THREE.Matrix4() }, tg: V2(), t, kapan: kapanU, acil: { value: 1 }, gecis: { value: 0 }, taban0: { value: -2.05 }, yazi: { value: new THREE.Vector4(-9, -9, .1, .1) }, nes: V4(), iz: { value: Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, -99)) } };
  const U = { cisim: { value: rt.texture }, on: { value: yt.textures[0] }, arka: { value: yt.textures[1] }, yari: V2(), kam: V2(), t, kapan: kapanU, yazi: B.yazi };
  const bulut = tam(bulutFs, B), yum = tam(yumFs, S), gok = tam(gokFs, U); [bulut, yum].forEach(x => Object.assign(x.children[0].material, { glslVersion: THREE.GLSL3, vertexShader: bulutVs }));

  let G = 1, Y = 1, dikey = false, dpr = 1, kalite = 1, bulutK = 1, gecen = 0, agir = 0, rafNo = 0, hedef = 0, yer = 0, T = 0, kapan = 0, odak = null, calis = false, dNo = 0, sonIz = 0, say = 0; const im = new THREE.Vector2(), imH = new THREE.Vector2();
  const boyut = () => { G = innerWidth; Y = tuval.clientHeight || innerHeight; dikey = G < 760 || G < Y; dpr = (G < 760 ? Math.min(devicePixelRatio, 2.25) : Math.max(1.5, Math.min(devicePixelRatio, 2))) * kalite; cizici.setPixelRatio(dpr); cizici.setSize(G, Y, false); rt.setSize(Math.round(G * dpr), Math.round(Y * dpr)); kamera.aspect = G / Y; kamera.updateProjectionMatrix(); const bo = (G < 760 ? .8 : .7) * bulutK, bw = Math.round(G * bo), bh = Math.round(Y * bo); bt.setSize(bw, bh); yt.setSize(bw, bh); S.pk.value.set(1 / bw, 1 / bh); B.tg.value.set(Math.tan(THREE.MathUtils.degToRad(17.5)) * kamera.aspect, Math.tan(THREE.MathUtils.degToRad(17.5))); U.yari.value.set(Math.tan(THREE.MathUtils.degToRad(17.5)) * KZ * kamera.aspect, Math.tan(THREE.MathUtils.degToRad(17.5)) * KZ);
    const w = U.yari.value.x, h = U.yari.value.y; cisimler.forEach((c, i) => { if (!c) return; const sag = i % 2 === 0 ? 1 : -1, s = dikey ? Math.min(1, w / 1.95, h / 2.9) * (Y < 640 ? .66 : 1) : Math.min(1.12, w / 4.4) * (i ? 1 : 1.22); c.scale.setScalar(s); c.position.set(dikey ? 0 : sag * w * .46, -ARA * i + (dikey ? h * (i ? (Y < 640 ? .60 : .42) : Y < 640 ? .50 : .34) : i ? .12 : 0), 0); });
    const s0 = cisimler[1]?.scale.x || 1; B.taban0.value = dikey ? -2.75 : -2.05; B.nes.value.set(dikey ? 0 : w * .46, dikey ? h * (Y < 640 ? .50 : .34) : 0, dikey ? h * (Y < 640 ? .60 : .42) : .12, s0); };
  const dagit = (x, y) => { B.iz.value[dNo++ % 6].set(kamera.position.x + (x / G * 2 - 1) * U.yari.value.x, kamera.position.y + (1 - y / Y * 2) * U.yari.value.y, T); };
  const isn = new THREE.Raycaster();
  const altinda = (x, y) => { isn.setFromCamera(new THREE.Vector2(x / G * 2 - 1, 1 - y / Y * 2), kamera); const c = cisimler[Math.round(yer)]; return c && Math.abs(yer - Math.round(yer)) < .3 && isn.intersectObject(c, true).length ? Math.round(yer) : -1; };

  function kare() {
    if (!calis) return; rafNo = requestAnimationFrame(kare); ciz(); }
  function ciz() { saat.update(); const ham = saat.getDelta(), dt = Math.min(ham, .05); T += dt * (sakin ? .45 : 1);
    // yavaş cihaz: önce bulutların, sonra her şeyin çözünürlüğü düşer
    if (ham < 2 && ++say > 8) { gecen += ham; if (ham > .024) agir++; if (gecen > .8 && say > 11) { const ort = gecen / (say - 8), surekli = agir > (say - 8) * .6; say = gecen = agir = 0; if (surekli) { if (bulutK > .3) bulutK *= ort > .09 ? .3 : ort > .045 ? .5 : .75; else if (kalite > .6) kalite *= .85; else return ciz2(dt); boyut(); } } }
    ciz2(dt); }
  function ciz2(dt) {
    yer += (hedef - yer) * (1 - Math.exp(-dt * (sakin ? 30 : 5))); im.lerp(imH, 1 - Math.exp(-dt * 5)); kapan += ((odak === null ? 0 : 1) - kapan) * (1 - Math.exp(-dt * (sakin ? 14 : odak === null ? 4 : 3.6)));
    const ky = -ARA * yer + (dikey && yer < 1 ? -U.yari.value.y * .28 * (1 - yer) : 0);
    let kx = im.x * .22, kyy = ky + im.y * .14, kz = KZ; if (odak !== null || kapan > .01) { const c = cisimler[odak ?? kare.son]; if (c) { kare.son = odak ?? kare.son; const e = sakin ? kapan * .15 : kapan * kapan; kx += (c.position.x - kx) * e; kyy += (c.position.y - kyy) * e; kz = KZ - 6.6 * e; } }
    kamera.position.set(kx, kyy, kz); kamera.rotation.set(im.y * -.012, im.x * .02, kapan * (1 - kapan) * (sakin ? 0 : .35)); sahne.environmentRotation.set(im.y * .5, im.x * .9 + T * .04, 0);
    cisimler.forEach((c, i) => { const k = yer - i; c.visible = Math.abs(k) < 1.25; c.userData.vur *= Math.exp(-dt * 1.6); c.rotation.set(-im.y * .16, im.x * .28 + c.userData.vur * .5, 0); }); don.forEach((f, i) => f(T, dt, yer - i));
    B.gecis.value = THREE.MathUtils.smoothstep(yer < cisimler.length - 1 ? Math.abs(yer - Math.round(yer)) : 0, .16, .5);
    B.acil.value *= Math.exp(-dt * (T < .35 ? 0 : sakin ? 3 : 1.5));
    const o = kz / KZ; U.t.value = T; U.kapan.value = Math.min(1, kapan * 1.03); U.kam.value.set(kx, kyy); const yy = U.yari.value; cizici.setRenderTarget(rt); cizici.setClearColor(0, 0); cizici.clear(); cizici.render(sahne, kamera); B.km.value.copy(kamera.matrixWorld); cizici.setRenderTarget(bt); cizici.render(bulut, duzKam); cizici.setRenderTarget(yt); cizici.render(yum, duzKam); cizici.setRenderTarget(null);
    yy.multiplyScalar(o); cizici.render(gok, duzKam); yy.divideScalar(o);
  }
  boyut(); ciz(); if (hata) { cizici.dispose(); throw new Error('gölgelendirici derlenemedi'); }
  addEventListener('resize', boyut);
  return {
    basla() { if (!calis) { calis = true; saat.update(); saat.getDelta(); rafNo = requestAnimationFrame(kare); } }, dur() { calis = false; cancelAnimationFrame(rafNo); },
    git(p) { hedef = p; }, atla(p) { yer = hedef = p; }, get yer() { return yer; },
    imlec(x, y) { imH.set(x / G * 2 - 1, 1 - y / Y * 2); if (T - sonIz > .22) { sonIz = T; dagit(x, y); } },
    dokun: dagit, yaziAlani(r) { U.yazi.value.set((r.left + r.width / 2) / G, 1 - (r.top + r.height / 2) / Y, r.width / 2 / G + .02, r.height / 2 / Y + .03); }, altinda, vur(i) { if (cisimler[i]) cisimler[i].userData.vur = 1; },
    ciz, dal(i) { odak = i; }, cik() { odak = null; }, yildizEkle,
  };
}
