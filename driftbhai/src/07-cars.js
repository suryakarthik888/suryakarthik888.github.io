/* 07-cars.js — Car models: rival coupe, Chotu, Knapper, King; helpers */
/* ---------- cars ---------- */
function makeCar(paint = '#e9edf1', stripe = '#111') {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);
  const sh = new THREE.Shape();
  [
    [-2.15, 0.36],
    [2.12, 0.36],
    [2.2, 0.55],
    [2.08, 0.74],
    [0.95, 0.86],
    [0.28, 1.22],
    [-0.9, 1.22],
    [-1.8, 0.92],
    [-2.2, 0.84],
    [-2.24, 0.5]
  ].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  sh.closePath();
  const eg = new THREE.ExtrudeGeometry(sh, {
    depth: 1.78,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 4
  });
  eg.translate(0, 0, -0.89);
  eg.rotateY(-Math.PI / 2);
  const pm = new THREE.MeshPhysicalMaterial({
    color: paint,
    metalness: 0.55,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.08
  });
  const bm = new THREE.Mesh(eg, pm);
  bm.castShadow = true;
  body.add(bm);
  const glass = new THREE.MeshPhysicalMaterial({color: '#0b1622', metalness: 0.2, roughness: 0.05, clearcoat: 1});
  const ws = new THREE.Shape();
  [
    [0.84, 0.9],
    [0.3, 1.16],
    [-0.84, 1.16],
    [-1.66, 0.93]
  ].forEach(([x, y], i) => (i ? ws.lineTo(x, y) : ws.moveTo(x, y)));
  ws.closePath();
  const wg = new THREE.ExtrudeGeometry(ws, {depth: 1.84, bevelEnabled: false});
  wg.translate(0, 0, -0.92);
  wg.rotateY(-Math.PI / 2);
  body.add(new THREE.Mesh(wg, glass));
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.72), glass);
  wind.position.set(0, 1.04, 0.6);
  wind.rotation.x = -1.0;
  body.add(wind);
  const rear = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.95), glass);
  rear.position.set(0, 1.08, -1.36);
  rear.rotation.x = -2.25;
  body.add(rear);
  const st = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 4.2),
    new THREE.MeshStandardMaterial({color: stripe, roughness: 0.4})
  );
  st.position.set(0.28, 1.0, 0);
  body.add(st);
  const blk = new THREE.MeshStandardMaterial({color: '#111418', roughness: 0.6});
  const bump = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 0.12), blk);
  bump.position.set(0, 0.42, 2.24);
  body.add(bump);
  const bump2 = bump.clone();
  bump2.position.z = -2.28;
  body.add(bump2);
  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.09, 0.04),
    new THREE.MeshBasicMaterial({color: new THREE.Color(2.6, 0.15, 0.18), toneMapped: false})
  );
  tail.position.set(0, 0.72, -2.27);
  body.add(tail);
  const head = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 4, 3.6), toneMapped: false});
  for (const s of [-0.62, 0.62]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.04), head);
    h.position.set(s, 0.66, 2.24);
    body.add(h);
  }
  const spo = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.32), blk);
  spo.position.set(0, 1.0, -2.02);
  body.add(spo);
  const wheels = [];
  const tg = new THREE.CylinderGeometry(0.37, 0.37, 0.3, 18);
  tg.rotateZ(Math.PI / 2);
  const rg = new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10);
  rg.rotateZ(Math.PI / 2);
  const tm = new THREE.MeshStandardMaterial({color: '#15171a', roughness: 0.85}),
    rm = new THREE.MeshStandardMaterial({color: '#c9ced6', metalness: 0.8, roughness: 0.3});
  for (const [x, z] of [
    [0.84, 1.36],
    [-0.84, 1.36],
    [0.84, -1.34],
    [-0.84, -1.34]
  ]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tg, tm), new THREE.Mesh(rg, rm));
    w.children[0].castShadow = true;
    w.position.set(x, 0.37, z);
    g.add(w);
    wheels.push(w);
  }
  return {g, body, wheels, pm};
}
function makeChotu(paint = '#2f6fe0') {
  /* traced from the 800 blueprint: 3.46 m long, 1.475 m wide, ~1.38 m tall (lowered), 2.40 m wheelbase */
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  const FW = 1.26,
    RW = -1.14,
    WR = 0.36,
    BW = 1.36;
  const sh = new THREE.Shape();
  sh.moveTo(1.72, 0.22);
  const arch = (cx, dir) => {
    const a0 = Math.asin(-0.07 / WR);
    sh.lineTo(cx + WR * Math.cos(a0), 0.22);
    sh.absarc(cx, 0.29, WR, a0, Math.PI - a0, false);
  };
  arch(FW);
  sh.lineTo(RW + WR * Math.cos(Math.asin(-0.07 / WR)), 0.22);
  arch(RW);
  [
    [-1.74, 0.22],
    [-1.77, 0.3],
    [-1.77, 0.58],
    [-1.7, 0.8],
    [-1.4, 1.25],
    [-1.0, 1.36],
    [0.38, 1.38],
    [0.95, 0.95],
    [1.66, 0.75],
    [1.75, 0.66],
    [1.77, 0.3]
  ].forEach(([x, y]) => sh.lineTo(x, y));
  sh.closePath();
  const eg = new THREE.ExtrudeGeometry(sh, {
    depth: BW,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 14
  });
  eg.translate(0, 0, -BW / 2);
  eg.rotateY(-Math.PI / 2);
  const pm = new THREE.MeshPhysicalMaterial({
    color: paint,
    metalness: 0.5,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.06
  });
  const bm = new THREE.Mesh(eg, pm);
  bm.castShadow = true;
  body.add(bm);
  const glass = new THREE.MeshPhysicalMaterial({color: '#0c1520', metalness: 0.3, roughness: 0.04, clearcoat: 1});
  const win = pts => {
    const w = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? w.lineTo(x, y) : w.moveTo(x, y)));
    w.closePath();
    const gg = new THREE.ExtrudeGeometry(w, {depth: BW + 0.1, bevelEnabled: false});
    gg.translate(0, 0, -(BW + 0.1) / 2);
    gg.rotateY(-Math.PI / 2);
    body.add(new THREE.Mesh(gg, glass));
  };
  win([
    [0.86, 0.84],
    [0.42, 1.3],
    [-0.2, 1.3],
    [-0.2, 0.84]
  ]);
  win([
    [-0.29, 0.84],
    [-0.29, 1.3],
    [-0.95, 1.3],
    [-0.95, 0.84]
  ]);
  win([
    [-1.03, 0.86],
    [-1.03, 1.29],
    [-1.3, 1.25],
    [-1.58, 0.88]
  ]);
  const dg = new THREE.MeshStandardMaterial({color: '#08101a', roughness: 0.12, metalness: 0.1});
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.66), dg);
  ws.position.set(0, 1.21, 0.715);
  ws.rotation.x = -0.92;
  body.add(ws);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.5), dg);
  rg.rotation.order = 'YXZ';
  rg.rotation.y = Math.PI;
  rg.rotation.x = -0.58;
  rg.position.set(0, 1.03, -1.64);
  body.add(rg);
  const blk = new THREE.MeshStandardMaterial({color: '#121418', roughness: 0.55, metalness: 0.2}),
    wh = new THREE.MeshStandardMaterial({color: '#f3f5f7', roughness: 0.35}),
    chrome = new THREE.MeshStandardMaterial({color: '#dfe3e8', metalness: 0.95, roughness: 0.15});
  const B = (w, h, d, x, y, z, m = blk, rx = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.rotation.x = rx;
    body.add(o);
    return o;
  };
  /* front: black bumper, splitter with stripes, grille, square lamps with halo */
  B(1.5, 0.3, 0.18, 0, 0.36, 1.73);
  B(1.56, 0.035, 0.3, 0, 0.215, 1.8);
  for (const x of [0.12, 0.26]) B(0.06, 0.004, 0.2, x, 0.235, 1.86, wh);
  B(0.72, 0.16, 0.03, 0, 0.6, 1.815);
  for (let k = 0; k < 4; k++) B(0.68, 0.012, 0.032, 0, 0.55 + k * 0.035, 1.83, chrome);
  const halo = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 4.3, 4.8), toneMapped: false}),
    lens = new THREE.MeshStandardMaterial({color: '#dfe8f0', metalness: 0.6, roughness: 0.1, emissive: '#556677'});
  for (const s of [-1, 1]) {
    const x = s * 0.5;
    B(0.26, 0.17, 0.03, x, 0.6, 1.815, lens);
    B(0.3, 0.016, 0.02, x, 0.695, 1.83, halo);
    B(0.3, 0.016, 0.02, x, 0.505, 1.83, halo);
    B(0.016, 0.2, 0.02, x - 0.15, 0.6, 1.83, halo);
    B(0.016, 0.2, 0.02, x + 0.15, 0.6, 1.83, halo);
    B(
      0.12,
      0.06,
      0.02,
      s * 0.5,
      0.36,
      1.83,
      new THREE.MeshBasicMaterial({color: new THREE.Color(3, 3, 2.6), toneMapped: false})
    );
  }
  /* rear: tall lamps, bumper, diffuser, roof wing */
  const tl = new THREE.MeshBasicMaterial({color: new THREE.Color(2.6, 0.15, 0.18), toneMapped: false});
  for (const s of [-1, 1]) B(0.17, 0.3, 0.03, s * 0.6, 0.7, -1.8, tl);
  B(1.5, 0.28, 0.17, 0, 0.36, -1.76);
  for (const x of [-0.3, -0.1, 0.1, 0.3]) B(0.03, 0.1, 0.22, x, 0.22, -1.82);
  B(1.34, 0.035, 0.34, 0, 1.43, -1.12);
  for (const x of [-0.5, 0.5]) B(0.04, 0.07, 0.12, x, 1.39, -1.12);
  B(0.04, 0.14, 0.3, -0.68, 1.43, -1.12);
  B(0.04, 0.14, 0.3, 0.68, 1.43, -1.12);
  /* stripes: twin white over bonnet + roof, side stripe */
  for (const x of [-0.15, 0.15]) {
    B(0.13, 0.012, 0.76, x, 0.9, 1.31, wh, 0.274);
    B(0.13, 0.012, 1.36, x, 1.427, -0.31, wh);
  }
  for (const s of [-1, 1]) {
    B(0.008, 0.05, 2.2, s * (BW / 2 + 0.044), 0.42, 0, wh);
    /* door shut lines, handles, mirror */
    for (const [z, y0, y1] of [
      [0.88, 0.42, 0.84],
      [-0.245, 0.24, 0.84],
      [-1.0, 0.44, 0.84]
    ])
      B(0.006, y1 - y0, 0.012, s * (BW / 2 + 0.045), (y0 + y1) / 2, z, blk);
    B(0.012, 0.035, 0.13, s * (BW / 2 + 0.05), 0.76, 0.05, blk);
    B(0.012, 0.035, 0.13, s * (BW / 2 + 0.05), 0.76, -0.72, blk);
    const mr = B(0.09, 0.15, 0.22, s * (BW / 2 + 0.15), 0.97, 0.76, blk);
    B(0.2, 0.035, 0.05, s * (BW / 2 + 0.06), 0.93, 0.8, blk);
    /* side skirt */
    B(0.06, 0.08, 1.5, s * (BW / 2 + 0.07), 0.24, 0.06, blk);
  }
  /* wide fender flares */
  for (const z of [FW, RW])
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.TorusGeometry(WR + 0.03, 0.055, 6, 18, Math.PI * 1.12), blk);
      f.rotation.y = Math.PI / 2;
      f.rotation.x = 0;
      f.position.set(s * (BW / 2 + 0.06), 0.29, z);
      f.rotation.z = -0.06 * Math.PI;
      body.add(f);
    }
  /* plates */
  const ptex = canvasTex(
    256,
    64,
    (x, w, h) => {
      x.fillStyle = '#111';
      x.fillRect(0, 0, w, h);
      x.strokeStyle = '#ddd';
      x.lineWidth = 5;
      x.strokeRect(3, 3, w - 6, h - 6);
      x.fillStyle = '#fff';
      x.font = '900 40px Inter, sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('CHOTU', w / 2, h / 2 + 2);
    },
    false
  );
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.13), new THREE.MeshBasicMaterial({map: ptex}));
  pl.position.set(0, 0.4, 1.825);
  body.add(pl);
  const pr = pl.clone();
  pr.position.set(0, 0.4, -1.85);
  pr.rotation.y = Math.PI;
  body.add(pr);
  /* 15in deep-dish five-spoke alloys */
  const wheels = [],
    tg = new THREE.CylinderGeometry(0.29, 0.29, 0.21, 22);
  tg.rotateZ(Math.PI / 2);
  const rimG = new THREE.CylinderGeometry(0.2, 0.2, 0.225, 18);
  rimG.rotateZ(Math.PI / 2);
  const tm = new THREE.MeshStandardMaterial({color: '#141619', roughness: 0.88}),
    rm = new THREE.MeshStandardMaterial({color: '#9aa1a9', metalness: 0.85, roughness: 0.28}),
    lip = new THREE.MeshStandardMaterial({color: '#e3e6ea', metalness: 0.95, roughness: 0.12});
  for (const [x, z] of [
    [0.7, FW],
    [-0.7, FW],
    [0.7, RW],
    [-0.7, RW]
  ]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tg, tm));
    w.add(new THREE.Mesh(rimG, rm));
    const l = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 24), lip);
    l.rotation.y = Math.PI / 2;
    l.position.x = Math.sign(x) * 0.112;
    w.add(l);
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.19, 0.055), lip);
      sp.geometry.translate(0, 0.095, 0);
      sp.position.x = Math.sign(x) * 0.1;
      sp.rotation.x = (k / 5) * Math.PI * 2;
      w.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), lip);
    hub.rotation.z = Math.PI / 2;
    w.add(hub);
    w.children[0].castShadow = true;
    w.position.set(x, 0.29, z);
    g.add(w);
    wheels.push(w);
  }
  return {g, body, wheels, pm, bon: [0.9, 1.22, 0.274], tz: -1.8, tx: 0.6, ty: 0.72};
}
function makeOmni(paint = '#9fd3e6') {
  /* traced from the touring-van side elevation: ~4.03 m long, 1.75 m tall with lift, cab-over front */
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  const FW = 1.23,
    RW = -1.2,
    WR = 0.46,
    BW = 1.62,
    BOT = 0.6;
  const sh = new THREE.Shape();
  sh.moveTo(2.0, BOT);
  const arch = cx => {
    const a0 = Math.asin((BOT - 0.42) / WR);
    sh.lineTo(cx + WR * Math.cos(a0), BOT);
    sh.absarc(cx, 0.42, WR, a0, Math.PI - a0, false);
  };
  arch(FW);
  sh.lineTo(RW + WR * Math.cos(Math.asin((BOT - 0.42) / WR)), BOT);
  arch(RW);
  [
    [-1.95, BOT],
    [-1.97, 0.72],
    [-1.95, 1.68],
    [-1.86, 1.76],
    [1.62, 1.76],
    [1.72, 1.7],
    [1.93, 1.14],
    [1.98, 1.1],
    [2.02, 0.72]
  ].forEach(([x, y]) => sh.lineTo(x, y));
  sh.closePath();
  const eg = new THREE.ExtrudeGeometry(sh, {
    depth: BW,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 14
  });
  eg.translate(0, 0, -BW / 2);
  eg.rotateY(-Math.PI / 2);
  const pm = new THREE.MeshPhysicalMaterial({
    color: paint,
    metalness: 0.3,
    roughness: 0.36,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12
  });
  const bm = new THREE.Mesh(eg, pm);
  bm.castShadow = true;
  body.add(bm);
  const glass = new THREE.MeshPhysicalMaterial({color: '#0c1520', metalness: 0.3, roughness: 0.04, clearcoat: 1}),
    dg = new THREE.MeshStandardMaterial({color: '#08101a', roughness: 0.12, metalness: 0.1});
  const win = pts => {
    const w = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? w.lineTo(x, y) : w.moveTo(x, y)));
    w.closePath();
    const gg = new THREE.ExtrudeGeometry(w, {depth: BW + 0.11, bevelEnabled: false});
    gg.translate(0, 0, -(BW + 0.11) / 2);
    gg.rotateY(-Math.PI / 2);
    body.add(new THREE.Mesh(gg, glass));
  };
  win([
    [-1.78, 1.17],
    [-1.78, 1.62],
    [-0.42, 1.62],
    [-0.42, 1.17]
  ]);
  win([
    [-0.33, 1.17],
    [-0.33, 1.62],
    [0.74, 1.62],
    [0.74, 1.17]
  ]);
  win([
    [0.86, 1.17],
    [0.86, 1.62],
    [1.6, 1.62],
    [1.78, 1.17]
  ]);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), dg);
  ws.position.set(0, 1.42, 1.86);
  ws.rotation.x = -0.36;
  body.add(ws);
  const rw = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.42), dg);
  rw.position.set(0, 1.42, -2.01);
  rw.rotation.y = Math.PI;
  body.add(rw);
  const blk = new THREE.MeshStandardMaterial({color: '#15171a', roughness: 0.6, metalness: 0.3}),
    red = new THREE.MeshStandardMaterial({color: '#d32f2f', roughness: 0.45}),
    silver = new THREE.MeshStandardMaterial({color: '#aeb4bb', metalness: 0.85, roughness: 0.3});
  const B = (w, h, d, x, y, z, m = blk, par = body) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    par.add(o);
    return o;
  };
  /* chassis + coil springs showing under the lift */
  B(1.3, 0.2, 3.3, 0, 0.5, 0);
  for (const z of [FW, RW])
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), red);
      c.position.set(s * 0.55, 0.56, z);
      body.add(c);
    }
  /* front: grille, square lamps, amber, bull bar, shackles, skid plate */
  B(1.0, 0.2, 0.03, 0, 0.95, 2.06);
  const hm = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 4, 3.6), toneMapped: false}),
    am = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 1.8, 0.2), toneMapped: false}),
    tl = new THREE.MeshBasicMaterial({color: new THREE.Color(2.6, 0.15, 0.18), toneMapped: false});
  for (const s of [-1, 1]) {
    B(0.28, 0.2, 0.03, s * 0.6, 0.95, 2.06, hm);
    B(0.12, 0.2, 0.03, s * 0.82, 0.95, 2.06, am);
    B(0.14, 0.1, 0.03, s * 0.3, 0.66, 2.25, am);
    B(0.22, 0.5, 0.04, s * 0.8, 1.0, -2.04, tl);
  }
  B(1.9, 0.24, 0.22, 0, 0.66, 2.13);
  for (const x of [-0.72, 0.72]) B(0.08, 0.62, 0.08, x, 0.98, 2.22);
  B(1.5, 0.08, 0.08, 0, 1.27, 2.22);
  B(1.0, 0.04, 0.6, 0, 0.44, 1.82, silver);
  B(1.9, 0.24, 0.2, 0, 0.66, -2.1);
  for (const x of [-0.45, 0.45]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 6, 10), red);
    t.position.set(x, 0.58, 2.26);
    body.add(t);
  }
  /* flares, step bar, mirrors */
  for (const z of [FW, RW])
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.TorusGeometry(WR + 0.04, 0.08, 6, 18, Math.PI), blk);
      f.rotation.y = Math.PI / 2;
      f.position.set(s * (BW / 2 + 0.07), 0.42, z);
      body.add(f);
    }
  for (const s of [-1, 1]) {
    B(0.14, 0.06, 1.4, s * (BW / 2 + 0.09), 0.5, 0);
    B(0.06, 0.26, 0.16, s * (BW / 2 + 0.14), 1.48, 1.7);
    B(0.16, 0.04, 0.04, s * (BW / 2 + 0.06), 1.4, 1.72);
  }
  /* side ladder */
  for (const z of [-0.36, -0.08]) B(0.05, 1.25, 0.05, -(BW / 2 + 0.08), 1.15, z);
  for (let y = 0.62; y < 1.75; y += 0.2) B(0.05, 0.04, 0.3, -(BW / 2 + 0.08), y, -0.22);
  /* roof rack: tubes with red straps, spare, beacons */
  const rack = new THREE.Group();
  rack.position.y = 1.82;
  body.add(rack);
  B(1.66, 0.05, 0.05, 0, 0.12, 1.55, blk, rack);
  B(1.66, 0.05, 0.05, 0, 0.12, -1.85, blk, rack);
  for (const x of [-0.8, 0.8]) {
    B(0.05, 0.05, 3.45, x, 0.12, -0.15, blk, rack);
    for (const z of [1.45, 0.3, -0.9, -1.8]) B(0.05, 0.16, 0.05, x, 0.04, z, blk, rack);
  }
  for (let z = 1.3; z > -1.8; z -= 0.45) B(1.56, 0.03, 0.04, 0, 0.1, z, blk, rack);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.6, 12), blk);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0.35, 0.3, 0.15);
  rack.add(tube);
  for (let z = -0.9; z <= 1.2; z += 0.52) {
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 6, 14), red);
    st.position.set(0.35, 0.3, z);
    rack.add(st);
  }
  const tube2 = tube.clone();
  tube2.position.x = -0.25;
  rack.add(tube2);
  for (let z = -0.9; z <= 1.2; z += 0.52) {
    const st = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 6, 14), red);
    st.position.set(-0.25, 0.3, z);
    rack.add(st);
  }
  const spare = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.16, 8, 18), blk);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 0.3, -1.4);
  rack.add(spare);
  const bm2 = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 1.6, 0.15), toneMapped: false});
  for (const [x, z] of [
    [-0.8, 1.55],
    [0.8, 1.55],
    [-0.8, -1.85],
    [0.8, -1.85]
  ]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), bm2);
    b.position.set(x, 0.24, z);
    rack.add(b);
  }
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.18),
    new THREE.MeshBasicMaterial({
      map: canvasTex(
        256,
        72,
        (x, w, h) => {
          x.fillStyle = '#ffd21f';
          x.fillRect(0, 0, w, h);
          x.strokeStyle = '#111';
          x.lineWidth = 6;
          x.strokeRect(3, 3, w - 6, h - 6);
          x.fillStyle = '#111';
          x.font = '900 34px Inter, sans-serif';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText('OMNI KING', w / 2, h / 2 + 2);
        },
        false
      )
    })
  );
  plate.position.set(0, 0.66, 2.245);
  body.add(plate);
  const p2 = plate.clone();
  p2.position.set(0, 0.66, -2.205);
  p2.rotation.y = Math.PI;
  body.add(p2);
  /* chunky all-terrain wheels */
  const wheels = [],
    tg = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 22);
  tg.rotateZ(Math.PI / 2);
  const rg = new THREE.CylinderGeometry(0.25, 0.25, 0.38, 14);
  rg.rotateZ(Math.PI / 2);
  const tm = new THREE.MeshStandardMaterial({color: '#17191c', roughness: 0.9}),
    rm = new THREE.MeshStandardMaterial({color: '#6e5a3c', metalness: 0.7, roughness: 0.35});
  for (const [x, z] of [
    [0.86, FW],
    [-0.86, FW],
    [0.86, RW],
    [-0.86, RW]
  ]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tg, tm));
    w.add(new THREE.Mesh(rg, rm));
    for (let k = 0; k < 14; k++) {
      const lug = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.09), tm);
      lug.position.set(0, Math.cos((k / 14) * 6.283) * 0.415, Math.sin((k / 14) * 6.283) * 0.415);
      lug.rotation.x = (k / 14) * 6.283;
      w.add(lug);
    }
    w.children[0].castShadow = true;
    w.position.set(x, 0.42, z);
    g.add(w);
    wheels.push(w);
  }
  return {g, body, wheels, pm, tz: -2.05, tx: 0.8, ty: 1.0, offroad: 1};
}
function makeKing(paint = '#e9edf1') {
  /* lowered classic sedan, traced from the reference sheet: 4.59 m long, 1.77 m wide kit, 2.67 m wheelbase */
  const g = new THREE.Group(),
    body = new THREE.Group();
  g.add(body);
  const FW = 1.34,
    RW = -1.33,
    WR = 0.37,
    BW = 1.62,
    BOT = 0.34,
    CW = 1.3;
  const pm = new THREE.MeshPhysicalMaterial({
    color: paint,
    metalness: 0.25,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.08
  });
  const pc = new THREE.Color(paint),
    dark = pc.r * 0.3 + pc.g * 0.59 + pc.b * 0.11 < 0.32;
  const stM = new THREE.MeshStandardMaterial({color: dark ? '#f2f2f2' : '#121417', roughness: 0.85});
  const chrome = new THREE.MeshStandardMaterial({color: '#e8edf2', metalness: 1, roughness: 0.12}),
    blk = new THREE.MeshStandardMaterial({color: '#111316', roughness: 0.55, metalness: 0.3});
  const dg = new THREE.MeshStandardMaterial({color: '#08101a', roughness: 0.1, metalness: 0.2}),
    glass = new THREE.MeshPhysicalMaterial({color: '#0c1520', metalness: 0.3, roughness: 0.04, clearcoat: 1});
  const ext = (sh, w, bev) => {
    const e = new THREE.ExtrudeGeometry(sh, {
      depth: w,
      bevelEnabled: true,
      bevelThickness: bev,
      bevelSize: bev,
      bevelSegments: 4,
      curveSegments: 16
    });
    e.translate(0, 0, -w / 2);
    e.rotateY(-Math.PI / 2);
    return e;
  };
  const B = (w, h, d, x, y, z, m = blk, par = body) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    par.add(o);
    return o;
  };
  /* lower body: rounded humped bonnet, long boot */
  const sh = new THREE.Shape();
  sh.moveTo(2.2, BOT);
  const arch = cx => {
    const a0 = Math.asin((BOT - WR) / (WR + 0.05));
    sh.lineTo(cx + (WR + 0.05) * Math.cos(a0), BOT);
    sh.absarc(cx, WR, WR + 0.05, a0, Math.PI - a0, false);
  };
  arch(FW);
  arch(RW);
  sh.lineTo(-2.18, BOT);
  sh.quadraticCurveTo(-2.3, BOT, -2.29, 0.55);
  sh.lineTo(-2.27, 0.82);
  sh.quadraticCurveTo(-2.24, 0.95, -2.0, 0.97);
  sh.lineTo(-1.26, 0.99);
  sh.lineTo(1.12, 0.99);
  sh.quadraticCurveTo(1.75, 0.99, 2.08, 0.9);
  sh.quadraticCurveTo(2.27, 0.84, 2.27, 0.68);
  sh.lineTo(2.26, 0.46);
  sh.quadraticCurveTo(2.25, BOT, 2.2, BOT);
  const bm = new THREE.Mesh(ext(sh, BW, 0.07), pm);
  bm.castShadow = true;
  body.add(bm);
  /* cabin: narrower greenhouse with the round hump roof */
  const cs = new THREE.Shape();
  cs.moveTo(1.12, 0.98);
  cs.quadraticCurveTo(0.86, 1.3, 0.62, 1.4);
  cs.quadraticCurveTo(-0.05, 1.5, -0.72, 1.4);
  cs.quadraticCurveTo(-1.02, 1.3, -1.24, 0.98);
  cs.closePath();
  const cm = new THREE.Mesh(ext(cs, CW, 0.1), pm);
  cm.castShadow = true;
  body.add(cm);
  /* side glass: front door, rear door, quarter */
  const win = pts => {
    const w = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? w.lineTo(x, y) : w.moveTo(x, y)));
    w.closePath();
    const gg = new THREE.ExtrudeGeometry(w, {depth: CW + 0.22, bevelEnabled: false});
    gg.translate(0, 0, -(CW + 0.22) / 2);
    gg.rotateY(-Math.PI / 2);
    body.add(new THREE.Mesh(gg, glass));
  };
  win([
    [0.06, 1.03],
    [0.06, 1.4],
    [0.56, 1.38],
    [0.9, 1.18],
    [1.0, 1.03]
  ]);
  win([
    [-0.06, 1.03],
    [-0.06, 1.4],
    [-0.62, 1.39],
    [-0.78, 1.03]
  ]);
  win([
    [-0.86, 1.03],
    [-0.7, 1.37],
    [-0.9, 1.27],
    [-1.08, 1.03]
  ]);
  /* windscreen + rear glass laid on the slopes */
  const wsd = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.5), dg);
  wsd.position.set(0, 1.3, 0.99);
  wsd.rotation.x = -0.9;
  body.add(wsd);
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.46), dg);
  rg.rotation.order = 'YXZ';
  rg.rotation.y = Math.PI;
  rg.rotation.x = -0.85;
  rg.position.set(0, 1.3, -1.1);
  body.add(rg);
  /* twin racing stripes: bonnet, roof, boot */
  for (const s of [-1, 1]) {
    const x = s * 0.14;
    const b1 = B(0.13, 0.016, 0.9, x, 1.07, 1.58, stM);
    b1.rotation.x = 0.1;
    B(0.13, 0.016, 0.95, x, 1.553, -0.05, stM);
    const b3 = B(0.13, 0.016, 0.42, x, 1.51, 0.6, stM);
    b3.rotation.x = 0.33;
    const b4 = B(0.13, 0.016, 0.42, x, 1.51, -0.7, stM);
    b4.rotation.x = -0.33;
    B(0.13, 0.016, 0.72, x, 1.07, -1.64, stM);
  }
  /* front: round halo headlights in the fender pods, wide chrome grille, amber, bumper with overriders, splitter */
  const hm = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 4, 3.7), toneMapped: false}),
    am = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 1.7, 0.15), toneMapped: false}),
    tl = new THREE.MeshBasicMaterial({color: new THREE.Color(2.8, 0.12, 0.15), toneMapped: false});
  for (const s of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.16, 24), pm);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(s * 0.6, 0.8, 2.27);
    body.add(pod);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.025, 8, 28), chrome);
    rim.position.set(s * 0.6, 0.8, 2.35);
    body.add(rim);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 28),
      new THREE.MeshStandardMaterial({color: '#1a1e24', metalness: 0.6, roughness: 0.2})
    );
    lens.position.set(s * 0.6, 0.8, 2.352);
    body.add(lens);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 6, 28), hm);
    halo.position.set(s * 0.6, 0.8, 2.36);
    body.add(halo);
    const core = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), hm);
    core.position.set(s * 0.6, 0.8, 2.361);
    body.add(core);
    const ind = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), am);
    ind.scale.z = 0.5;
    ind.position.set(s * 0.62, 0.58, 2.33);
    body.add(ind);
    B(0.1, 0.07, 0.03, s * 0.6, 0.4, 2.33, hm);
    for (const z of [FW, RW]) {
      const f = new THREE.Mesh(new THREE.TorusGeometry(WR + 0.08, 0.07, 6, 20, Math.PI), blk);
      f.rotation.y = Math.PI / 2;
      f.position.set(s * (BW / 2 + 0.06), WR, z);
      body.add(f);
    }
    B(0.08, 0.1, 2.0, s * (BW / 2 + 0.06), 0.38, 0);
    B(0.025, 0.03, 3.9, s * (BW / 2 + 0.075), 0.98, 0, chrome);
    B(0.02, 0.5, 0.012, s * (BW / 2 + 0.072), 0.68, 0);
    B(0.02, 0.5, 0.012, s * (BW / 2 + 0.072), 0.68, -1.0);
    for (const z of [0.0, -0.95]) B(0.04, 0.04, 0.16, s * (BW / 2 + 0.09), 0.88, z + 0.18, chrome);
    const mir = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), chrome);
    mir.scale.set(0.8, 0.75, 1.4);
    mir.position.set(s * (CW / 2 + 0.28), 1.1, 0.86);
    body.add(mir);
    B(0.18, 0.03, 0.04, s * (CW / 2 + 0.16), 1.06, 0.86, chrome);
    B(0.16, 0.24, 0.04, s * 0.7, 0.74, -2.33, tl);
    B(0.16, 0.06, 0.042, s * 0.7, 0.6, -2.33, am);
  }
  const gr = new THREE.Group();
  gr.position.set(0, 0.7, 2.32);
  body.add(gr);
  B(0.84, 0.3, 0.03, 0, 0, 0, blk, gr);
  for (let i = 0; i < 7; i++) B(0.84, 0.022, 0.04, 0, -0.13 + i * 0.043, 0.012, chrome, gr);
  B(0.86, 0.02, 0.05, 0, 0.155, 0.01, chrome, gr);
  B(0.86, 0.02, 0.05, 0, -0.155, 0.01, chrome, gr);
  B(1.84, 0.1, 0.13, 0, 0.5, 2.36, chrome);
  for (const s of [-1, 1]) {
    B(0.07, 0.24, 0.1, s * 0.32, 0.55, 2.43, blk);
    B(0.05, 0.2, 0.04, s * 0.32, 0.56, 2.48, chrome);
  }
  B(1.76, 0.05, 0.34, 0, 0.3, 2.28);
  B(1.6, 0.03, 0.1, 0, 0.29, 2.46);
  for (const x of [-0.5, -0.4, 0.4, 0.5]) B(0.04, 0.08, 0.06, x, 0.36, 2.43, chrome);
  const kp = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.15),
    new THREE.MeshBasicMaterial({
      map: canvasTex(
        256,
        72,
        (x, w, h) => {
          x.fillStyle = '#111';
          x.fillRect(0, 0, w, h);
          x.strokeStyle = '#ddd';
          x.lineWidth = 4;
          x.strokeRect(4, 4, w - 8, h - 8);
          x.fillStyle = '#f2f2f2';
          x.font = '900 40px Inter, sans-serif';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText('KING', w / 2, h / 2 + 2);
        },
        false
      )
    })
  );
  kp.position.set(0, 0.41, 2.41);
  body.add(kp);
  const kp2 = kp.clone();
  kp2.position.set(0, 0.64, -2.37);
  kp2.rotation.y = Math.PI;
  body.add(kp2);
  /* rear: chrome bumper, diffuser, boot spoiler on stands */
  B(1.84, 0.1, 0.12, 0, 0.48, -2.34, chrome);
  B(1.6, 0.06, 0.3, 0, 0.32, -2.24);
  for (const x of [-0.45, -0.15, 0.15, 0.45]) B(0.03, 0.12, 0.26, x, 0.3, -2.3);
  for (const x of [-0.55, 0.55]) B(0.05, 0.14, 0.06, x, 1.1, -1.98);
  const wing = B(1.5, 0.04, 0.26, 0, 1.18, -2.02);
  wing.rotation.x = -0.08;
  for (const s of [-1, 1]) B(0.03, 0.12, 0.3, s * 0.76, 1.18, -2.02);
  const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12), chrome);
  ex.rotation.x = Math.PI / 2;
  ex.position.set(0.5, 0.28, -2.36);
  body.add(ex);
  /* hood ornament nub */
  const orn = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 8), chrome);
  orn.rotation.x = Math.PI / 2.4;
  orn.position.set(0, 1.0, 2.12);
  body.add(orn);
  /* deep-dish 5-spoke alloys, polished lip */
  const wheels = [],
    tg = new THREE.CylinderGeometry(WR, WR, 0.28, 24);
  tg.rotateZ(Math.PI / 2);
  const rgeo = new THREE.CylinderGeometry(0.25, 0.25, 0.3, 20);
  rgeo.rotateZ(Math.PI / 2);
  const tm = new THREE.MeshStandardMaterial({color: '#15171a', roughness: 0.9}),
    rm = new THREE.MeshStandardMaterial({color: '#3a3f46', metalness: 0.8, roughness: 0.3});
  for (const [x, z] of [
    [0.82, FW],
    [-0.82, FW],
    [0.82, RW],
    [-0.82, RW]
  ]) {
    const w = new THREE.Group(),
      o = Math.sign(x);
    w.add(new THREE.Mesh(tg, tm));
    w.add(new THREE.Mesh(rgeo, rm));
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.025, 6, 24), chrome);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = o * 0.13;
    w.add(lip);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.283,
        sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.07), rm);
      sp.position.set(o * 0.1, Math.cos(a) * 0.12, Math.sin(a) * 0.12);
      sp.rotation.x = a;
      w.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), chrome);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = o * 0.12;
    w.add(hub);
    w.children[0].castShadow = true;
    w.position.set(x, WR, z);
    g.add(w);
    wheels.push(w);
  }
  const sync = () => {
    const c = pm.color;
    stM.color.set(c.r * 0.3 + c.g * 0.59 + c.b * 0.11 < 0.1 ? '#f2f2f2' : '#121417');
  };
  sync();
  return {g, body, wheels, pm, sync, bon: [1.065, 1.5, 0.1], tz: -2.35, tx: 0.62, ty: 0.74};
}
