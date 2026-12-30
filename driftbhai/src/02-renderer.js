/* 02-renderer.js — WebGL renderer, scene, camera, bloom, sky dome, lights, bake() mesh merger */
/* ---------- renderer ---------- */
const cv = $('c');
const ren = new THREE.WebGLRenderer({canvas: cv, antialias: !touch, powerPreference: 'high-performance'});
let PR = Math.min(devicePixelRatio, touch ? 1 : 2);
ren.setPixelRatio(PR);
ren.toneMapping = THREE.ACESFilmicToneMapping;
ren.toneMappingExposure = MAP.exp;
ren.shadowMap.enabled = true;
ren.shadowMap.type = touch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
const sc = new THREE.Scene();
sc.fog = new THREE.FogExp2(new THREE.Color(MAP.fog), MAP.fd);
const cam = new THREE.PerspectiveCamera(62, 1, 0.1, 2400);
const comp = new EffectComposer(ren);
const rp = new RenderPass(sc, cam);
comp.addPass(rp);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), MAP.stars || MAP.night ? 0.75 : 0.35, 0.5, 0.85);
if (touch) bloom.enabled = false; // phones draw straight to screen (no extra full-screen passes)
comp.addPass(bloom);
comp.addPass(new OutputPass());
let FX = null; // laptop-only graphics, filled in by 18b-laptop-fx.js
function resize() {
  const w = innerWidth,
    h = innerHeight;
  ren.setSize(w, h, false);
  comp.setSize(w, h);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  bloom.resolution.set(w / (touch ? 4 : 2), h / (touch ? 4 : 2));
}
addEventListener('resize', resize);
/* perf: merge many small static meshes into one draw per material */
function bake(root, opt = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(),
    groups = new Map(),
    M4 = new THREE.Matrix4();
  const skipped = o => {
    for (let p = o; p && p !== root; p = p.parent) if (opt.skip && opt.skip(p)) return true;
    return false;
  };
  root.traverse(o => {
    if (
      !o.isMesh ||
      o.isInstancedMesh ||
      o === root ||
      Array.isArray(o.material) ||
      !o.visible ||
      o.userData.keep ||
      skipped(o)
    )
      return;
    for (let p = o.parent; p && p !== root; p = p.parent) if (!p.visible) return;
    const g = o.geometry,
      key =
        o.material.uuid +
        '|' +
        Object.keys(g.attributes).sort().join(',') +
        '|' +
        (g.index ? 1 : 0) +
        '|' +
        (o.renderOrder || 0);
    let e = groups.get(key);
    if (!e) groups.set(key, (e = {m: o.material, objs: [], cast: false, recv: false}));
    e.objs.push(o);
    e.cast = e.cast || o.castShadow;
    e.recv = e.recv || o.receiveShadow;
  });
  let made = 0;
  for (const e of groups.values()) {
    if (e.objs.length < 2) continue;
    const geos = e.objs.map(o => {
      const gg = o.geometry.clone();
      for (const k of Object.keys(gg.morphAttributes)) delete gg.morphAttributes[k];
      gg.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld));
      return gg;
    });
    let mg = null;
    try {
      mg = mergeGeometries(geos, false);
    } catch {}
    if (!mg) continue;
    const m = new THREE.Mesh(mg, e.m);
    m.castShadow = opt.noShadow ? false : e.cast;
    m.receiveShadow = e.recv;
    root.add(m);
    e.objs.forEach(o => o.parent && o.parent.remove(o));
    made++;
  }
  return made;
}
{
  const g = new THREE.SphereGeometry(1800, 32, 16),
    c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const x = c.getContext('2d'),
    gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, MAP.sky[0]);
  gr.addColorStop(0.42, MAP.sky[1]);
  gr.addColorStop(0.5, MAP.sky[2]);
  gr.addColorStop(0.56, MAP.sky[3]);
  gr.addColorStop(1, MAP.sky[3]);
  x.fillStyle = gr;
  x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: t, side: THREE.BackSide, fog: false, depthWrite: false})));
  if (MAP.stars) {
    const sp = [];
    for (let i = 0; i < 900; i++) {
      const th = R() * Math.PI * 2,
        ph = rr(0.08, 1.3);
      sp.push(Math.cos(th) * Math.cos(ph) * 1700, Math.sin(ph) * 1700, Math.sin(th) * Math.cos(ph) * 1700);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sc.add(
      new THREE.Points(
        sg,
        new THREE.PointsMaterial({
          color: '#cfe8ff',
          size: 1.6,
          sizeAttenuation: false,
          fog: false,
          transparent: true,
          opacity: 0.8
        })
      )
    );
  }
}
sc.add(new THREE.HemisphereLight(MAP.hemi[0], MAP.hemi[1], MAP.hemi[2]));
const moon = new THREE.DirectionalLight(MAP.sun[0], MAP.sun[1]);
moon.castShadow = !touch; // phones use cheap blob shadows under cars instead
moon.shadow.mapSize.set(touch ? 512 : 2048, touch ? 512 : 2048);
Object.assign(moon.shadow.camera, {left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200});
moon.shadow.bias = -0.0006;
moon.shadow.normalBias = 0.02;
sc.add(moon, moon.target);
