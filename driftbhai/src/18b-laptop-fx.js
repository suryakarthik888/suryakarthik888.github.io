/* 18b-laptop-fx.js — Laptop-only graphics: image based light, normal maps, wet road + mirror, GPU rain/snow, light beams, speed blur, colour grading */
/* Phones never run this file's setup. Add ?fx=0 to the link to compare with the plain look. */
if (!touch && !SAVE.lowfx && !/[?&]fx=0/.test(location.search)) {
  const wet = MAP.city === 'blr',
    dark = !!(MAP.night || MAP.stars),
    tU = {value: 0};

  /* ---------- sharper frame: anti-aliasing inside the effects chain ---------- */
  PR = Math.min(PR, 1.5);
  ren.setPixelRatio(PR);
  comp.setPixelRatio(PR);
  comp.renderTarget1.samples = comp.renderTarget2.samples = 4;

  /* ---------- image based lighting: a tiny painted room / sky that cars reflect ---------- */
  const pm = new THREE.PMREMGenerator(ren);
  const envFrom = build => {
    const s = new THREE.Scene();
    const panel = (c, k, w, h, x, y, z) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    const dome = cols => {
      const g = new THREE.SphereGeometry(50, 32, 24),
        p = g.attributes.position,
        c = new Float32Array(p.count * 3),
        cc = cols.map(q => new THREE.Color(q[1]).multiplyScalar(q[2] || 1)),
        o = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / 50;
        let k = 0;
        while (k < cols.length - 2 && y < cols[k + 1][0]) k++;
        o.copy(cc[k + 1]).lerp(cc[k], clamp((y - cols[k + 1][0]) / (cols[k][0] - cols[k + 1][0]), 0, 1));
        o.toArray(c, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
    };
    build(panel, dome);
    const t = pm.fromScene(s, 0.015).texture;
    s.traverse(o => o.geometry && (o.geometry.dispose(), o.material.dispose()));
    return t;
  };
  sc.environment = envFrom((panel, dome) => {
    dome([
      [1, MAP.sky[0], dark ? 1.6 : 1],
      [0.35, MAP.sky[1], dark ? 1.6 : 1],
      [0.04, MAP.sky[2], dark ? 1.8 : 1.1],
      [-0.06, MAP.ground || '#9fb6c4', 0.35],
      [-1, '#0b0d12']
    ]);
    const d = MAP.sun[2],
      l = Math.hypot(...d);
    panel(MAP.sun[0], dark ? 5 : 14, 9, 9, (d[0] / l) * 42, (d[1] / l) * 42, (d[2] / l) * 42);
    if (MAP.lamps)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.3;
        panel('#ffb866', dark ? 16 : 5, 2.2, 1.4, Math.cos(a) * 26, 15, Math.sin(a) * 26);
      }
    if (MAP.city && dark)
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * 6.283;
        panel(
          ['#ffd27a', '#ff6fae', '#7fc8ff', '#ffe7b0'][i % 4],
          1.6,
          3.5,
          4 + (i % 5) * 3,
          Math.cos(a) * 40,
          5 + (i % 5),
          Math.sin(a) * 40
        );
      }
  });
  gsc.environment = envFrom((panel, dome) => {
    dome([
      [1, '#141b22'],
      [0.1, '#1b2733'],
      [-1, '#07090c']
    ]);
    for (const x of [-10, 10]) panel('#f4f8ff', 6, 1.6, 20, x, 17, 0);
    panel('#9fd0ff', 5, 2, 12, -26, 7, 6);
    panel('#ffd9a0', 5, 2, 12, 26, 7, 6);
    panel('#ffd21f', 2.2, 18, 1.2, 0, 7, -26);
  });
  pm.dispose();
  const mine = new Set();
  [car, ...riv.map(r => r.c)].forEach(c => c && c.g.traverse(o => o.material && mine.add(o.material)));
  sc.traverse(o => {
    const m = o.material;
    if (m && m.isMeshStandardMaterial && !mine.has(m)) m.envMapIntensity = 0.3;
  });
  gsc.traverse(o => {
    const m = o.material;
    if (m && m.isMeshStandardMaterial) m.envMapIntensity = 0.7;
    if (o.isSpotLight) o.intensity *= 0.72;
  });

  /* ---------- normal maps: tiny bumps on the road and the snow ---------- */
  const bumps = (n, soft, k) => {
    const h = new Float32Array(n * n),
      at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
    for (let i = 0; i < h.length; i++) h[i] = Math.random();
    for (let s = 0; s < soft; s++) {
      const c = h.slice(),
        a2 = (x, y) => c[((y + n) % n) * n + ((x + n) % n)];
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
          h[y * n + x] = (a2(x, y) * 2 + a2(x - 1, y) + a2(x + 1, y) + a2(x, y - 1) + a2(x, y + 1)) / 6;
    }
    const d = new Uint8Array(n * n * 4),
      v = new THREE.Vector3();
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        v.set((at(x - 1, y) - at(x + 1, y)) * k, (at(x, y - 1) - at(x, y + 1)) * k, 1).normalize();
        d.set([v.x * 127 + 128, v.y * 127 + 128, v.z * 127 + 128, 255], (y * n + x) * 4);
      }
    const t = new THREE.DataTexture(d, n, n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  let road = null;
  sc.traverse(o => {
    if (o.material && o.material.map === roadTex) road = o;
  });
  const roadM = road.material;
  roadM.normalMap = bumps(256, 1, 1.6);
  roadM.normalMap.repeat.set(5, 12);
  roadM.normalScale.set(0.4, 0.4);
  if (MAP.city === 'vzg') roadM.color.set('#ffffff').multiplyScalar(1.5);
  if (!MAP.city) {
    snowMat.normalMap = bumps(256, 5, 7);
    snowMat.normalMap.repeat.set(2, 6);
  }

  /* ---------- planar mirror: draws the scene again, flipped, into a small picture ---------- */
  const mirror = {
    on: true,
    cam: new THREE.PerspectiveCamera(),
    rt: new THREE.WebGLRenderTarget(16, 16, {type: THREE.HalfFloatType}),
    m: {value: new THREE.Matrix4()},
    y: {value: 0},
    k: {value: 1}
  };
  mirror.tex = {value: mirror.rt.texture};
  const pl = new THREE.Plane(),
    cp4 = new THREE.Vector4(),
    q4 = new THREE.Vector4(),
    mA = new THREE.Vector3(),
    mB = new THREE.Vector3();
  function drawMirror(scene, y, hide) {
    const c = mirror.cam,
      w = Math.round(innerWidth * PR * 0.5),
      h = Math.round(innerHeight * PR * 0.5);
    if (mirror.rt.width !== w || mirror.rt.height !== h) mirror.rt.setSize(w, h);
    cam.updateMatrixWorld();
    mA.setFromMatrixPosition(cam.matrixWorld);
    if (mA.y <= y + 0.05) return;
    mB.set(0, 0, -1).transformDirection(cam.matrixWorld).add(mA);
    c.position.set(mA.x, 2 * y - mA.y, mA.z);
    c.up.set(0, 1, 0).transformDirection(cam.matrixWorld);
    c.up.y *= -1;
    c.lookAt(mB.x, 2 * y - mB.y, mB.z);
    c.far = cam.far;
    c.updateMatrixWorld();
    c.projectionMatrix.copy(cam.projectionMatrix);
    mirror.y.value = y;
    mirror.m.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(c.projectionMatrix)
      .multiply(c.matrixWorldInverse);
    /* cut away everything below the road surface */
    pl.setComponents(0, 1, 0, -(y + 0.03)).applyMatrix4(c.matrixWorldInverse);
    cp4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    const e = c.projectionMatrix.elements;
    q4.set((Math.sign(cp4.x) + e[8]) / e[0], (Math.sign(cp4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cp4.multiplyScalar(2 / cp4.dot(q4));
    e[2] = cp4.x;
    e[6] = cp4.y;
    e[10] = cp4.z + 1;
    e[14] = cp4.w;
    const was = hide.map(o => o.visible),
      sh = ren.shadowMap.autoUpdate;
    hide.forEach(o => (o.visible = false));
    ren.shadowMap.autoUpdate = false;
    ren.setRenderTarget(mirror.rt);
    ren.clear();
    ren.render(scene, c);
    ren.setRenderTarget(null);
    ren.shadowMap.autoUpdate = sh;
    hide.forEach((o, i) => (o.visible = was[i]));
  }
  /* teaches a normal material to show the mirror picture. rain = puddles + ripples, else a polished floor */
  const shiny = (mat, rain) => {
    mat.customProgramCacheKey = () => 'shiny' + rain;
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, {mTex: mirror.tex, mMat: mirror.m, mY: mirror.y, mK: mirror.k, mT: tU});
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vWP;uniform sampler2D mTex;uniform mat4 mMat;uniform float mY,mK,mT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
vec2 drop(vec2 p){vec2 id=floor(p),f=fract(p)-.5,o=vec2(0.);float r=h21(id),t=fract(mT*1.3+r*7.);
 vec2 c=f-(vec2(h21(id+3.1),h21(id+7.7))-.5)*.5;float d=length(c),w=sin((d-t*.45)*48.)*(1.-smoothstep(.0,.09,abs(d-t*.45)))*(1.-t);
 return d>.001?c/d*w:o;}`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          rain
            ? `#include <roughnessmap_fragment>
float pn=vn(vWP.xz*.16)*.65+vn(vWP.xz*.47)*.35;float pud=smoothstep(.5,.62,pn);
roughnessFactor=mix(.55,.24,pud);`
            : '#include <roughnessmap_fragment>\nfloat pud=1.;'
        )
        .replace(
          '#include <opaque_fragment>',
          `{
 vec3 V=normalize(cameraPosition-vWP);float far=length(cameraPosition-vWP);
 float fr=pow(1.-clamp(V.y,0.,1.),${rain ? '2.2' : '2.0'});
 vec4 pr=mMat*vec4(vWP.x,mY,vWP.z,1.);vec2 uv=pr.xy/pr.w;
 ${
   rain
     ? `vec2 rp=(drop(vWP.xz*1.6)+drop(vWP.xz*2.7+9.))*pud*(1.-smoothstep(6.,38.,far));
 vec2 jit=(vec2(vn(vWP.xz*9.),vn(vWP.xz*9.+31.))-.5)*(1.-pud)*.03;
 uv+=rp*.014+jit;float sp=mix(.05,.004,pud);`
     : `float sp=.012;`
 }
 vec3 rc=vec3(0.);float ws=0.;
 for(int i=0;i<7;i++){float a=float(i)/6.*2.-1.;float w=1.-a*a*.7;vec2 o=vec2(a*sp*.18,a*sp);rc+=min(texture2D(mTex,clamp(uv+o,.002,.998)).rgb,vec3(6.))*w;ws+=w;}
 rc/=ws;
 float near=1.-smoothstep(.6,2.4,abs(vWP.y-mY));
 float k=mK*near*${rain ? 'mix(.34,.92,pud)*mix(.3,1.,fr)' : 'mix(.16,.5,fr)'};
 outgoingLight=outgoingLight*${rain ? 'mix(.82,.5,pud)' : '1.'}+rc*k;
 ${rain ? 'outgoingLight+=vec3(.5,.6,.8)*max(0.,rp.x+rp.y)*.1;' : ''}
}
#include <opaque_fragment>`
        );
    };
    mat.needsUpdate = true;
  };
  if (wet) {
    roadM.color.set('#aeb9c6');
    shiny(roadM, true);
    kerbShine();
  }
  function kerbShine() {
    sc.traverse(o => {
      const m = o.material;
      if (
        m &&
        m.isMeshStandardMaterial &&
        m.roughness >= 0.8 &&
        m.map &&
        !m.emissiveMap &&
        m !== roadM &&
        !mine.has(m)
      ) {
        m.roughness = 0.45;
        m.envMapIntensity = 0.5;
      }
    });
  }
  const gFloor = gsc.children.find(o => o.isMesh && o.receiveShadow && o.geometry.type === 'PlaneGeometry');
  shiny(gFloor.material, false);

  /* ---------- GPU particles: every rain drop / snowflake is moved by the graphics chip ---------- */
  const NP = wet ? 9000 : MAP.snow ? Math.round(5200 * Math.min(1.4, MAP.snow)) : 0;
  let fall = null;
  const vel = {value: new THREE.Vector3()},
    ctr = {value: new THREE.Vector3()};
  if (NP) {
    const g = new THREE.InstancedBufferGeometry(),
      off = new Float32Array(NP * 4);
    for (let i = 0; i < off.length; i++) off[i] = Math.random();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4));
    g.instanceCount = NP;
    fall = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: {t: tU, vel, ctr},
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: wet ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `attribute vec4 off;uniform float t;uniform vec3 vel,ctr;varying vec2 q;varying float a;
const vec3 B=vec3(46.,${wet ? '26.' : '30.'},46.);
void main(){
 vec3 fallV=${wet ? 'vec3(-2.5,-24.-off.w*8.,1.5)' : 'vec3(sin(off.w*40.)*.5,-1.8-off.w*1.8,cos(off.w*31.)*.5)'};
 vec3 p=off.xyz*B+fallV*t;
 ${wet ? '' : 'p.x+=sin(t*1.3+off.w*60.)*.5;p.z+=cos(t*1.1+off.w*47.)*.5;'}
 vec3 lo=ctr-B*.5+vec3(0.,B.y*.3,0.);
 p=lo+mod(p-lo,B);
 vec3 rel=fallV-vel;vec3 tr=rel*${wet ? '.024' : '.012'};
 vec3 dir=normalize(rel);vec3 V=normalize(cameraPosition-p);
 vec3 side=normalize(cross(dir,V)+1e-4);float d=length(cameraPosition-p);
 float r=${wet ? '.0065+d*.00075' : '(.02+off.w*.03)'};
 vec3 up=${wet ? 'tr' : 'dir*(r*2.)+tr*.6'};
 vec3 w=p+side*position.x*r-up*position.y;
 q=position.xy;a=smoothstep(${wet ? '1.2,4.' : '1.,3.'},d)*(1.-smoothstep(14.,23.,d));
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: `varying vec2 q;varying float a;void main(){float x=1.-abs(q.x);float y=q.y;
 ${
   wet
     ? 'float k=x*sin(y*3.1416)*a*.3;gl_FragColor=vec4(vec3(.62,.72,.95)*k,1.);'
     : 'float k=(1.-smoothstep(.35,1.,length(vec2(q.x,y*2.-1.))))*a*.9;gl_FragColor=vec4(vec3(.92,.96,1.),k);'
 }}`
      })
    );
    fall.frustumCulled = false;
    fall.renderOrder = 5;
    sc.add(fall);
    snow.visible = false;
  }

  /* ---------- volumetric light: soft beams under street lamps and from the headlights ---------- */
  const beams = [];
  const beamMat = (col, k) =>
    new THREE.ShaderMaterial({
      uniforms: {c: {value: new THREE.Color(col)}, k: {value: k}, t: tU, fd: {value: MAP.fd}},
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 n,w;varying float y;void main(){vec4 p=vec4(position,1.);vec3 nn=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;nn=mat3(instanceMatrix)*nn;
#endif
p=modelMatrix*p;w=p.xyz;n=normalize(mat3(modelMatrix)*nn);y=uv.y;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `uniform vec3 c;uniform float k,t,fd;varying vec3 n,w;varying float y;
void main(){vec3 V=cameraPosition-w;float d=max(length(V),1e-3);V/=d;float e=pow(clamp(abs(dot(normalize(n),V)),0.,1.),2.2);
 float f=pow(clamp(y,0.,1.),1.7);float m=.8+.2*sin(w.y*1.7+w.x*.8+t*1.2)*sin(w.z*.9-t*.7);
 gl_FragColor=vec4(c*k*e*f*m*exp(-d*fd*1.6)*smoothstep(1.5,7.,d),1.);}`
    });
  if (MAP.lamps && dark) {
    const n = Math.ceil(N / 42),
      g = new THREE.CylinderGeometry(0.18, 3.1, 6.2, 28, 1, true),
      im = new THREE.InstancedMesh(g, beamMat('#ffb56a', wet ? 1.5 : 1.0), n),
      M = new THREE.Matrix4();
    let c = 0;
    for (let i = 0; i < N; i += 42) {
      const s = T[i],
        side = (i / 42) % 2 ? 1 : -1,
        o = TW / 2 + 1.6 - 1.7;
      M.makeTranslation(s.p.x + s.r.x * side * o, s.p.y + 3.12, s.p.z + s.r.z * side * o);
      im.setMatrixAt(c++, M);
    }
    im.count = c;
    im.frustumCulled = false;
    im.renderOrder = 4;
    sc.add(im);
    beams.push(im);
  }
  const heads = new THREE.Group();
  if (MAP.lamps && dark) {
    const g = new THREE.CylinderGeometry(0.1, 1.5, 11, 24, 1, true);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 5.5);
    const m = beamMat('#ffe9c4', wet ? 0.5 : 0.4);
    for (const x of [-0.62, 0.62]) {
      const b = new THREE.Mesh(g, m);
      b.position.set(x, 0.62, 2.2);
      b.rotation.x = 0.035;
      heads.add(b);
    }
    heads.renderOrder = 4;
    sc.add(heads);
    beams.push(heads);
  }

  /* ---------- final camera look: speed blur, colour grade per city, soft vignette ---------- */
  const G =
    {
      blr: [[0.0, 0.006, 0.022], [1.05, 1.0, 1.06], 1.12, 1.07],
      mum: [[0.0, 0.008, 0.024], [1.07, 1.02, 0.98], 1.1, 1.07],
      vzg: [[0.012, 0.002, 0.014], [1.06, 1.0, 0.94], 1.1, 1.05]
    }[MAP.city] ||
    (dark
      ? [[0, 0.008, 0.018], [1.03, 1.01, 1.04], 1.08, 1.06]
      : [[0.004, 0.004, 0.012], [1.03, 1.0, 0.99], 1.08, 1.05]);
  const grade = new ShaderPass({
    uniforms: {
      tDiffuse: {value: null},
      lift: {value: new THREE.Vector3(...G[0])},
      gain: {value: new THREE.Vector3(...G[1])},
      sat: {value: G[2]},
      con: {value: G[3]},
      blur: {value: 0},
      asp: {value: 1}
    },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 lift,gain;uniform float sat,con,blur,asp;varying vec2 u;
void main(){vec2 d=u-vec2(.5,.52);float r=length(d*vec2(asp,1.));vec3 c=texture2D(tDiffuse,u).rgb;
 float b=blur*smoothstep(.32,.95,r);
 if(b>.001){float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);vec3 s=c;for(int i=1;i<10;i++)s+=texture2D(tDiffuse,u-d*b*(float(i)-j)/9.).rgb;c=s/10.;}
 c=c*gain+lift*(1.-c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
 c=mix(c,c*c*(3.-2.*c),(con-1.)*4.);
 c*=1.-.26*smoothstep(.55,1.15,r);
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}`
  });
  comp.addPass(grade);

  /* ---------- safety net: some graphics chips turn a tiny maths slip into a broken pixel, and bloom
     would spread it into a big black box. This cleans the picture before bloom sees it ---------- */
  const guard = new ShaderPass({
    uniforms: {tDiffuse: {value: null}},
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;varying vec2 u;
bool bad(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u;}
void main(){vec3 c=texture2D(tDiffuse,u).rgb;
 if(bad(c)){vec2 px=2./vec2(textureSize(tDiffuse,0));vec3 s=vec3(0.);float n=0.;
  for(int i=0;i<8;i++){float a=float(i)*.7854;vec3 q=texture2D(tDiffuse,u+vec2(cos(a),sin(a))*px*(i%2==0?1.:2.5)).rgb;if(!bad(q)){s+=q;n+=1.;}}
  c=n>0.?s/n:vec3(0.);}
 gl_FragColor=vec4(clamp(c,0.,60.),1.);}`
  });
  comp.insertPass(guard, 1);

  /* ---------- per frame ---------- */
  const prev = new THREE.Vector3(),
    raw = new THREE.Vector3();
  let lt = performance.now();
  FX = {
    lvl: 0,
    time: tU,
    noMirror: [],
    mirror,
    grade,
    fall,
    pre(scene) {
      const now = performance.now(),
        dt = clamp((now - lt) / 1000, 0.001, 0.05);
      lt = now;
      tU.value = (tU.value + dt) % 600;
      grade.uniforms.asp.value = innerWidth / innerHeight;
      if (scene === gsc) {
        grade.uniforms.blur.value = 0;
        if (mirror.on) drawMirror(gsc, 0, [gFloor]);
        return;
      }
      const inRace = mode === 'race' && S,
        spd = inRace ? Math.hypot(S.vx, S.vz) : 0;
      grade.uniforms.blur.value = FX.lvl > 1 || photo ? 0 : 0.12 * sstep(14, 55, spd);
      raw.set(inRace ? S.vx : 0, 0, inRace ? S.vz : 0);
      vel.value.lerp(raw, 0.2);
      ctr.value.copy(cam.position);
      if (heads.children.length) {
        heads.position.copy(car.g.position);
        heads.quaternion.copy(car.g.quaternion);
        heads.visible = car.g.visible;
      }
      if (wet && mirror.on)
        drawMirror(sc, car.g.position.y + 0.02, [
          road,
          ...beams,
          ...(fall ? [fall] : []),
          ...FX.noMirror,
          ...trails.map(t => t.m)
        ]);
    },
    /* slow laptop? drop the heaviest effect first. returns false when nothing is left to drop */
    down() {
      if (FX.lvl >= 3) return false;
      FX.lvl++;
      if (FX.lvl === 1) {
        mirror.on = false;
        mirror.k.value = 0;
      } else if (FX.lvl === 2) {
        if (fall) fall.geometry.instanceCount = NP >> 1;
        beams.forEach(b => sc.remove(b));
      } else {
        PR = Math.min(PR, 1);
        ren.setPixelRatio(PR);
        comp.setPixelRatio(PR);
        resize();
      }
      return true;
    }
  };
}
