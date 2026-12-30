/* 08-car-dressing.js — Rim sets + calipers, bonnet scoop, player car, loader scene, rivals */
/* ---------- visual upgrades: rims (tyres) + bonnet scoop (engine) ---------- */
const RIMS = {
  sy: {n: 'Silver Y-spoke', col: '#b9c0c8', k: 7, y: 1, cal: '#ffb300'},
  ry: {n: 'Red Y-spoke', col: '#c8202c', k: 7, y: 1, cal: '#9aa1a9'},
  mesh: {n: 'Black mesh', col: '#1a1c20', k: 14, sw: 0.022, split: 0.07, cal: '#e0b11e', stripe: '#ffd21f'},
  hex: {n: 'Big five', col: '#d9dee3', k: 5, fat: 1, cal: '#ff8a1a'},
  redline: {n: 'Black redline', col: '#141518', k: 10, sw: 0.026, line: '#e3202e', cal: '#e3202e'},
  star: {n: 'Gold star', col: '#d4a43c', k: 5, split: 0.2, cal: '#d9262e'},
  bronze: {n: 'Bronze ten', col: '#b57a3c', k: 10, sw: 0.03, cal: '#ffc61a'},
  twist: {n: 'Bronze beadlock', col: '#a8742f', k: 7, y: 1, beads: 1, cal: '#3a3f46'},
  blue: {n: 'Blue line', col: '#16181c', k: 18, sw: 0.018, line: '#2f6fe0', cal: '#2f6fe0'}
};
const CAR_RIMS = {
  1: ['sy', 'ry', 'mesh', 'hex', 'redline'],
  2: ['bronze', 'twist', 'hex', 'blue', 'star'],
  3: ['star', 'bronze', 'mesh', 'sy', 'redline']
};
const rimMat = {};
const RM = (c, mr = 0.75, rg = 0.3, em) => {
  const key = c + mr + rg + (em || '');
  return (
    rimMat[key] ||
    (rimMat[key] = em
      ? new THREE.MeshBasicMaterial({color: new THREE.Color(em), toneMapped: false})
      : new THREE.MeshStandardMaterial({color: c, metalness: mr, roughness: rg}))
  );
};
function applyRims(cr, carId, lv) {
  if (!cr || !cr.wheels) return;
  (cr.cal || []).forEach(o => o.parent && o.parent.remove(o));
  cr.cal = [];
  const st = lv > 0 ? RIMS[CAR_RIMS[carId][Math.min(lv, 5) - 1]] : null;
  cr.wheels.forEach((w, wi) => {
    if (!w.userData.orig) w.userData.orig = w.children.slice(1);
    if (w.userData.rim) {
      w.remove(w.userData.rim);
      w.userData.rim = null;
    }
    w.userData.orig.forEach(o => (o.visible = !st));
    w.children[0].visible = !st;
    if (!st) return;
    const P = w.children[0].geometry.parameters,
      R = P.radiusTop,
      W = P.height,
      o = Math.sign(w.position.x) || 1,
      rr = R * 0.7,
      fx = o * (W / 2 - 0.015),
      g = new THREE.Group();
    const dark = RM('#15171a', 0.2, 0.9),
      col = RM(st.col, 0.85, 0.28),
      chrome = RM('#e6ebf0', 1, 0.12);
    /* open tyre so the brake shows through the spokes */
    if (!RM.rub) {
      RM.rub = new THREE.MeshStandardMaterial({color: '#17191c', roughness: 0.92, side: THREE.DoubleSide});
    }
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(R, R, W, 30, 1, true), RM.rub);
    tr.rotation.z = Math.PI / 2;
    tr.castShadow = true;
    g.add(tr);
    for (const sd of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.RingGeometry(rr * 0.98, R, 36), RM.rub);
      sw.rotation.y = (sd * Math.PI) / 2;
      sw.position.x = (sd * W) / 2;
      g.add(sw);
    }
    /* snow tyre tread lugs */
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * 6.283,
        l = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.045, 0.07), dark);
      l.position.set(0, Math.cos(a) * (R + 0.005), Math.sin(a) * (R + 0.005));
      l.rotation.x = a;
      g.add(l);
    }
    /* sidewall stripe */
    if (st.stripe) {
      const s = new THREE.Mesh(new THREE.TorusGeometry(R * 0.88, 0.012, 6, 40), RM(st.stripe, 0, 0.5));
      s.rotation.y = Math.PI / 2;
      s.position.x = o * (W / 2 + 0.002);
      g.add(s);
    }
    /* inner barrel + drilled disc behind the spokes */
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, W * 0.9, 26, 1, true), RM('#2a2d32', 0.6, 0.5));
    bar.material.side = THREE.DoubleSide;
    bar.rotation.z = Math.PI / 2;
    g.add(bar);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.86, rr * 0.86, 0.03, 26), RM('#8a9097', 0.8, 0.45));
    disc.rotation.z = Math.PI / 2;
    disc.position.x = o * (W / 2 - 0.1);
    g.add(disc);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.42, rr * 0.42, 0.035, 18), RM('#3b3f45', 0.6, 0.5));
    hat.rotation.z = Math.PI / 2;
    hat.position.x = o * (W / 2 - 0.095);
    g.add(hat);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * 6.283,
        h = new THREE.Mesh(new THREE.CircleGeometry(0.012, 6), dark);
      h.position.set(o * (W / 2 - 0.084), Math.cos(a) * rr * 0.66, Math.sin(a) * rr * 0.66);
      h.rotation.y = (o * Math.PI) / 2;
      g.add(h);
    }
    /* spokes */
    const sp = (a, r0, r1, wd, m, x = fx, t = 0.03) => {
      const b = new THREE.BoxGeometry(t, r1 - r0, wd);
      b.translate(0, (r0 + r1) / 2, 0);
      const s = new THREE.Mesh(b, m);
      s.position.x = x;
      s.rotation.x = a;
      g.add(s);
      return s;
    };
    for (let k = 0; k < st.k; k++) {
      const a = (k / st.k) * 6.283;
      if (st.fat) {
        sp(a, rr * 0.18, rr, rr * 0.42, col);
        sp(a, rr * 0.3, rr * 0.9, rr * 0.24, dark, fx + o * 0.004, 0.03);
      } else if (st.y) {
        sp(a, rr * 0.18, rr * 0.6, 0.05, col);
        sp(a + 0.13, rr * 0.52, rr, 0.035, col);
        sp(a - 0.13, rr * 0.52, rr, 0.035, col);
      } else if (st.split) {
        sp(a + st.split / 2, rr * 0.2, rr, st.sw || 0.04, col);
        sp(a - st.split / 2, rr * 0.2, rr, st.sw || 0.04, col);
      } else sp(a, rr * 0.2, rr, st.sw || 0.04, col);
    }
    /* lip, pinstripe, beadlock bolts, centre cap + lug nuts */
    const lip = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.024, 8, 32), st.beads ? RM('#6e4a1f', 0.9, 0.3) : col);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = fx;
    g.add(lip);
    if (st.line) {
      const ln = new THREE.Mesh(new THREE.TorusGeometry(rr * 0.93, 0.008, 6, 36), RM(st.line, 0, 0.4));
      ln.rotation.y = Math.PI / 2;
      ln.position.x = fx + o * 0.016;
      g.add(ln);
    }
    if (st.beads)
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * 6.283,
          b = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 4), chrome);
        b.position.set(fx + o * 0.02, Math.cos(a) * rr, Math.sin(a) * rr);
        g.add(b);
      }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.2, rr * 0.2, 0.04, 16), st.fat ? dark : col);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = fx + o * 0.01;
    g.add(cap);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(rr * 0.1, 14), chrome);
    logo.position.x = fx + o * 0.032;
    logo.rotation.y = (o * Math.PI) / 2;
    g.add(logo);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.283,
        n = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6), chrome);
      n.rotation.z = Math.PI / 2;
      n.position.set(fx + o * 0.02, Math.cos(a) * rr * 0.3, Math.sin(a) * rr * 0.3);
      g.add(n);
    }
    bake(g);
    w.add(g);
    w.userData.rim = g;
    /* caliper: stays still on the body, peeks through the spokes */
    const cal = new THREE.Group(),
      cm = RM(st.cal, 0.3, 0.35);
    const cb = new THREE.Mesh(new THREE.BoxGeometry(0.07, rr * 0.5, rr * 0.32), cm);
    cal.add(cb);
    const ct = new THREE.Mesh(new THREE.BoxGeometry(0.072, rr * 0.16, rr * 0.12), RM('#ffffff', 0, 0.5));
    ct.position.set(o * 0.002, rr * 0.06, 0);
    ct.scale.set(1, 0.5, 1.6);
    cal.add(ct);
    cal.position.set(
      w.position.x + o * (W / 2 - 0.075),
      w.position.y + rr * 0.48,
      w.position.z + (wi < 2 ? -1 : 1) * rr * 0.3
    );
    cal.rotation.x = (wi < 2 ? -1 : 1) * 0.5;
    cr.g.add(cal);
    cr.cal.push(cal);
  });
  cr.rimName = st ? st.n : 'Stock rims';
}
function applyEngine(cr, lv) {
  if (!cr || !cr.bon) return;
  if (cr.scoop) {
    cr.body.remove(cr.scoop);
    cr.scoop = null;
  }
  if (lv < 1) return;
  const s = new THREE.Group(),
    k = 0.7 + lv * 0.12,
    m = RM('#121417', 0.3, 0.5);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.38 * k, 0.07 * k, 0.5 * k), m);
  s.add(b);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.3 * k, 0.045 * k, 0.02), RM('#000', 0, 1));
  mouth.position.set(0, 0, 0.25 * k);
  s.add(mouth);
  if (lv >= 4) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.04 * k, 0.03, 0.46 * k), RM('#ffd21f', 0.2, 0.4));
    r.position.y = 0.04 * k;
    s.add(r);
  }
  s.position.set(0, cr.bon[0] + 0.035 * k, cr.bon[1]);
  s.rotation.x = cr.bon[2];
  cr.body.add(s);
  cr.scoop = s;
}
function matte(g) {
  g.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!m || m.userData.matte) return;
    m.userData.matte = 1;
    if (m.isMeshPhysicalMaterial) {
      m.clearcoat = Math.min(m.clearcoat, 0.2);
      m.clearcoatRoughness = 0.4;
      m.roughness = Math.max(m.roughness, 0.45);
      m.metalness = Math.min(m.metalness, 0.12);
    } else if (m.isMeshStandardMaterial && m.metalness > 0.6) {
      m.roughness = Math.max(m.roughness, 0.34);
      m.metalness = Math.min(m.metalness, 0.75);
    }
  });
}
function dressCar(cr, id) {
  applyRims(cr, id, SAVE.up.tyres);
  applyEngine(cr, SAVE.up.engine);
}
const makeByCar = (id, paint) => {
  const c = id === 3 ? makeKing(paint) : id === 2 ? makeOmni(paint) : makeChotu(paint);
  bake(c.body);
  dressCar(c, id);
  matte(c.g);
  return c;
};
var lcar;
let car;
/* soft blob shadow under a car (phones skip real-time shadows) */
const blobTex = canvasTex(
  64,
  64,
  (x, w, h) => {
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  },
  false
);
const blobMat = new THREE.MeshBasicMaterial({map: blobTex, transparent: true, depthWrite: false, opacity: 0.75});
function addBlob(g, k = 1) {
  const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6 * k, 5 * k), blobMat);
  b.rotation.x = -Math.PI / 2;
  b.position.y = 0.04;
  b.renderOrder = -1;
  g.add(b);
}
function buildPlayer() {
  if (car) sc.remove(car.g);
  if (lcar) rebuildLoaderCar();
  car = makeByCar(SAVE.car, PAINTS[SAVE.paint][1]);
  if (touch) addBlob(car.g, 1.25);
  sc.add(car.g);
  const hl = new THREE.SpotLight('#fff3dc', MAP.lamps ? (touch ? 40 : 70) : 0, 60, 0.42, 0.5, 1.6);
  hl.position.set(0, 0.8, 2.1);
  hl.target.position.set(0, 0, 14);
  car.g.add(hl, hl.target);
}
buildPlayer();
/* loader scene: Chotu drifting, flat pastel look */
const lren = new THREE.WebGLRenderer({canvas: $('lcv'), antialias: true, alpha: true});
lren.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.25 : 2));
lren.setClearColor(0, 0);
lren.toneMapping = THREE.ACESFilmicToneMapping;
lren.toneMappingExposure = 1.0;
lren.shadowMap.enabled = true;
lren.shadowMap.type = THREE.PCFSoftShadowMap;
const lsc = new THREE.Scene();
const lcam = new THREE.PerspectiveCamera(30, 1, 0.1, 300);
let lw = 0,
  lh = 0;
lsc.add(new THREE.HemisphereLight('#cfe6ff', '#1a2530', 1.1));
{
  const d = new THREE.DirectionalLight('#fff1e0', 2.2);
  d.position.set(3, 8, 4);
  d.castShadow = true;
  d.shadow.mapSize.set(1024, 1024);
  Object.assign(d.shadow.camera, {left: -6, right: 6, top: 6, bottom: -6});
  lsc.add(d);
  const rim = new THREE.DirectionalLight('#7fb8ff', 1.2);
  rim.position.set(-5, 3, -6);
  lsc.add(rim);
}
{
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({opacity: 0.45}));
  gr.rotation.x = -Math.PI / 2;
  gr.receiveShadow = true;
  lsc.add(gr);
}
const ldash = [];
for (let i = 0; i < 16; i++) {
  const d = new THREE.Mesh(
    new THREE.PlaneGeometry(rr(1.5, 3.5), 0.06),
    new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: rr(0.05, 0.14), depthWrite: false})
  );
  d.rotation.x = -Math.PI / 2;
  d.position.set(rr(-24, 24), 0.01, rr(-5, 4));
  lsc.add(d);
  ldash.push(d);
}
lcar = makeByCar(SAVE.car, PAINTS[SAVE.paint][1]);
lcar.g.traverse(o => {
  if (o.isMesh) o.castShadow = true;
});
lsc.add(lcar.g);
const lpuffs = [];
const puffM = new THREE.SpriteMaterial({map: flakeTex, color: '#ffffff', transparent: true, depthWrite: false});
for (let i = 0; i < 46; i++) {
  const sp = new THREE.Sprite(puffM.clone());
  sp.visible = false;
  lsc.add(sp);
  lpuffs.push({sp, t: 9});
}
let lpk = 0,
  lt = 0;
function drawLoader(dt) {
  lt += dt;
  if (lw !== innerWidth || lh !== innerHeight) {
    lw = innerWidth;
    lh = innerHeight;
    lren.setSize(lw, lh, false);
    lcam.aspect = lw / lh;
    const port = lh > lw;
    lcam.fov = port ? 40 : 28;
    lcam.position.set(port ? 3.4 : 2.2, port ? 2.0 : 1.3, port ? 14 : 8.6);
    lcam.lookAt(port ? 0.7 : -0.2, port ? -0.1 : 0.35, 0);
    lcam.updateProjectionMatrix();
  }
  const yaw = Math.sin(lt * 1.7) * 0.1;
  lcar.g.rotation.y = 1.0 + yaw;
  lcar.g.position.set(Math.sin(lt * 1.1) * 0.25, 0, Math.sin(lt * 0.8) * 0.15);
  lcar.body.rotation.z = 0.05 + Math.sin(lt * 1.7) * 0.02;
  lcar.wheels.forEach((w, i) => {
    w.children.forEach(o => (o.rotation.x += dt * 22));
    if (i < 2) w.rotation.y = 0.42;
  });
  ldash.forEach(d => {
    d.position.x -= dt * 26;
    if (d.position.x < -28) d.position.x += 56;
  });
  for (let k = 0; k < 2; k++) {
    const p = lpuffs[lpk++ % lpuffs.length];
    const w = lcar.wheels[2 + (k % 2)].getWorldPosition(new THREE.Vector3());
    p.sp.position.set(w.x + rr(-0.2, 0.2), 0.25, w.z + rr(-0.2, 0.2));
    p.t = 0;
    p.vx = -rr(5, 8);
    p.vz = rr(-0.6, 0.9);
    p.sp.visible = true;
  }
  for (const p of lpuffs) {
    if (p.t > 1.4) {
      p.sp.visible = false;
      continue;
    }
    p.t += dt;
    p.sp.position.x += p.vx * dt;
    p.sp.position.z += p.vz * dt;
    p.sp.position.y += dt * 0.5;
    const sc0 = 0.6 + p.t * 2.4;
    p.sp.scale.set(sc0, sc0 * 0.8, 1);
    p.sp.material.opacity = Math.max(0, 0.5 - p.t * 0.36);
  }
  lren.render(lsc, lcam);
}
function rebuildLoaderCar() {
  lsc.remove(lcar.g);
  lcar = makeByCar(SAVE.car, PAINTS[SAVE.paint][1]);
  lcar.g.traverse(o => {
    if (o.isMesh) o.castShadow = true;
  });
  lsc.add(lcar.g);
}

/* trails */
function trail(n, width, color) {
  const pos = new Float32Array(n * 12),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  g.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(1.1),
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  sc.add(m);
  return {pos, g, n, m, k: 0, width, last: null};
}
function addTrail(tr, p, dir, on) {
  if (!on) {
    tr.last = null;
    return;
  }
  const r = new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(tr.width / 2);
  const a = p.clone().add(r),
    b = p.clone().sub(r);
  if (tr.last && tr.last.p.distanceTo(p) > 0.35) {
    const i = tr.k % tr.n,
      o = i * 12,
      L = tr.last;
    [L.a, L.b, a, b].forEach((v, j) => {
      tr.pos[o + j * 3] = v.x;
      tr.pos[o + j * 3 + 1] = v.y;
      tr.pos[o + j * 3 + 2] = v.z;
    });
    tr.k++;
    const at = tr.g.attributes.position;
    at.addUpdateRange(o, 12);
    at.needsUpdate = true;
    tr.g.setDrawRange(0, Math.min(tr.k, tr.n) * 6);
    tr.last = {p: p.clone(), a, b};
  } else if (!tr.last) tr.last = {p: p.clone(), a, b};
}
function clearTrail(t) {
  t.g.attributes.position.clearUpdateRanges();
  t.pos.fill(0);
  t.k = 0;
  t.last = null;
  t.g.setDrawRange(0, 0);
  t.g.attributes.position.needsUpdate = true;
}
const TRAIL_N = touch ? 1600 : 5000;
const trails = [trail(TRAIL_N, 1.5, '#ffd21f'), trail(TRAIL_N, 1.5, '#ffd21f')];
const redMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color(2.2, 0.1, 0.15),
  toneMapped: false,
  transparent: true,
  opacity: 0.45,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const tails = [0, 1].map(() => {
  const n = 4,
    pos = new Float32Array(n * 2 * 3),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setIndex(idx);
  const m = new THREE.Mesh(g, redMat);
  m.frustumCulled = false;
  sc.add(m);
  return {pos, g, hist: []};
});
/* spray */
const SPN = 600,
  spG = new THREE.BufferGeometry(),
  spP = new Float32Array(SPN * 3),
  spV = new Float32Array(SPN * 3),
  spL = new Float32Array(SPN);
let spK = 0;
spG.setAttribute('position', new THREE.BufferAttribute(spP, 3));
const spray = new THREE.Points(
  spG,
  new THREE.PointsMaterial({
    color: '#f3fbff',
    size: 0.4,
    map: flakeTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  })
);
spray.frustumCulled = false;
sc.add(spray);
function puff(p, v, n) {
  for (let k = 0; k < n; k++) {
    const i = spK++ % SPN;
    spP[i * 3] = p.x + rr(-0.3, 0.3);
    spP[i * 3 + 1] = p.y + 0.15;
    spP[i * 3 + 2] = p.z + rr(-0.3, 0.3);
    spV[i * 3] = v.x * 0.3 + rr(-2, 2);
    spV[i * 3 + 1] = rr(1.5, 4);
    spV[i * 3 + 2] = v.z * 0.3 + rr(-2, 2);
    spL[i] = rr(0.4, 0.9);
  }
}

/* rivals */
const RIV = [
  ['Pinky Didi', '#e83e8c', '#ff5fb0', 1.0, ['MAGGI MERI HAI!', 'HATO, DIDI AA RAHI!', 'DRIFT SIKH LO PEHLE!']],
  [
    'Bolero Uncle',
    '#2f6fe0',
    '#4fb4ff',
    0.97,
    ['BETA, HORN TOH MAARO!', 'YEH MERI SADAK HAI!', 'PAHAD MERA GHAR HAI!']
  ],
  [
    'Delhi Bhaiya',
    '#1f9d55',
    '#3ddc84',
    1.03,
    ['JAANTA HAI MERA BAAP KAUN HAI?', 'DELHI SE AAYA HU, RAASTA DO!', 'BHAI, SIDE DE!']
  ]
];
const riv = RIV.map(([name, paint, tc, skill, lines0], k) => {
  const lines = (MAP.riv && MAP.riv[k]) || lines0;
  const c = k === 1 ? makeOmni(paint) : makeChotu(paint);
  bake(c.body);
  if (touch) addBlob(c.g, k === 1 ? 1.2 : 1.05);
  c.wheels.forEach(w => bake(w));
  c.g.traverse(o => {
    if (o.isMesh) o.castShadow = true;
  });
  sc.add(c.g);
  const tag = document.createElement('div');
  tag.className = 'tag';
  tag.textContent = name;
  tag.style.color = tc;
  $('labels').append(tag);
  return {name, c, tc, skill, lines, tr: [trail(TRAIL_N / 2, 1.3, tc), trail(TRAIL_N / 2, 1.3, tc)], tag};
});
/* biker gang */
function makeBike(jacket) {
  const g = new THREE.Group();
  const blk = new THREE.MeshStandardMaterial({color: '#15171a', roughness: 0.6}),
    chrome = new THREE.MeshStandardMaterial({color: '#d0d4da', metalness: 0.9, roughness: 0.25});
  const wg = new THREE.TorusGeometry(0.34, 0.09, 8, 16);
  for (const z of [0.72, -0.72]) {
    const w = new THREE.Mesh(wg, blk);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, 0.36, z);
    g.add(w);
  }
  const tank = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.17, 0.45, 3, 8),
    new THREE.MeshStandardMaterial({color: '#7a1212', metalness: 0.5, roughness: 0.3})
  );
  tank.rotation.x = Math.PI / 2;
  tank.position.set(0, 0.82, 0.2);
  g.add(tank);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 1.2), blk);
  frame.position.set(0, 0.6, 0);
  g.add(frame);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), chrome);
  pipe.rotation.x = Math.PI / 2;
  pipe.position.set(0.2, 0.42, -0.3);
  g.add(pipe);
  const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), chrome);
  hb.rotation.z = Math.PI / 2;
  hb.position.set(0, 1.1, 0.55);
  g.add(hb);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 6),
    new THREE.MeshBasicMaterial({color: new THREE.Color(4, 3.6, 2.6), toneMapped: false})
  );
  lamp.position.set(0, 0.95, 0.78);
  g.add(lamp);
  const rider = new THREE.Group();
  const jm = new THREE.MeshStandardMaterial({color: jacket, roughness: 0.7});
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.45, 3, 8), jm);
  torso.position.set(0, 1.32, -0.05);
  torso.rotation.x = 0.35;
  rider.add(torso);
  const helm = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshStandardMaterial({color: '#111', metalness: 0.3, roughness: 0.3})
  );
  helm.position.set(0, 1.82, 0.12);
  rider.add(helm);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.45, 2, 6), jm);
    arm.position.set(0.22 * s, 1.38, 0.32);
    arm.rotation.x = 1.1;
    rider.add(arm);
    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.09, 0.5, 2, 6),
      new THREE.MeshStandardMaterial({color: '#1e2a44'})
    );
    leg.position.set(0.2 * s, 0.85, 0.05);
    leg.rotation.x = 1.3;
    rider.add(leg);
  }
  g.add(rider);
  g.traverse(o => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}
const BIKE_LINES = [
  'OYE DRIFT KING!',
  'BULLET KI AWAAZ SUNO!',
  'LADAKH JA RAHE HAI BHAI!',
  'CHAINS LAGAO, CHAINS!',
  'DHAK DHAK DHAK!',
  'BHAI, PICHE DEKH!'
];
const bikes = [];
