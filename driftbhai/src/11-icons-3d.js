/* 11-icons-3d.js — Tiny 3D models rendered once into icon images */
/* ---------- 3D icons: every icon is a tiny 3D model rendered once ---------- */
const ICR = {};
let icRen = null;
const IM = (c, r = 0.5, m = 0, e) =>
  new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, emissive: e || '#000', side: THREE.DoubleSide});
const ICONM = {
  gear: () => {
    const sh = new THREE.Shape(),
      n = 9;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283,
        t1 = (Math.PI / n) * 0.42,
        t2 = (Math.PI / n) * 0.75;
      [
        [0.78, a - t2],
        [1, a - t1],
        [1, a + t1],
        [0.78, a + t2]
      ].forEach(([r, q], j) => {
        const x = Math.cos(q) * r,
          y = Math.sin(q) * r;
        k || j ? sh.lineTo(x, y) : sh.moveTo(x, y);
      });
    }
    sh.closePath();
    const h = new THREE.Path();
    h.absarc(0, 0, 0.32, 0, 6.283, true);
    sh.holes.push(h);
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(sh, {
          depth: 0.32,
          bevelEnabled: true,
          bevelThickness: 0.06,
          bevelSize: 0.05,
          bevelSegments: 3,
          curveSegments: 24
        }),
        IM('#d6dde4', 0.32, 0.55)
      )
    );
    g.userData.rot = [-0.5, 0.3, 0];
    return g;
  },
  wrench: () => {
    const sh = new THREE.Shape();
    sh.moveTo(13.8, 1.88);
    sh.lineTo(13.8, 8.2);
    sh.lineTo(18.2, 8.2);
    sh.lineTo(18.2, 1.88);
    sh.absarc(16, 8, 6.5, Math.atan2(-6.12, 2.2), Math.atan2(6, 2.5), false);
    sh.lineTo(18.5, 27.5);
    sh.absarc(16, 27.5, 2.5, 0, Math.PI, false);
    sh.lineTo(13.5, 14);
    sh.absarc(16, 8, 6.5, Math.atan2(6, -2.5), Math.atan2(-6.12, -2.2) + 6.283, false);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 2.6,
      bevelEnabled: true,
      bevelThickness: 0.7,
      bevelSize: 0.6,
      bevelSegments: 3,
      curveSegments: 20
    });
    geo.scale(0.1, -0.1, 0.1);
    const g = new THREE.Group(),
      m = new THREE.Mesh(geo, IM('#ffc61a', 0.38, 0.15));
    m.rotation.z = -0.78;
    g.add(m);
    g.userData.rot = [-0.35, 0.4, 0];
    return g;
  },
  spray: () => {
    const g = new THREE.Group(),
      pk = IM('#ff4fa3', 0.4, 0.1);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 28), pk);
    g.add(b);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 12, 0, 6.283, 0, Math.PI / 2), pk);
    sh.position.y = 0.75;
    sh.scale.y = 0.55;
    g.add(sh);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.45, 28), IM('#ffffff', 0.6));
    lab.position.y = -0.1;
    g.add(lab);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.3, 20), IM('#f4f4f4', 0.4));
    cap.position.y = 1.18;
    g.add(cap);
    const nz = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.18), IM('#222', 0.5));
    nz.position.set(0, 1.3, 0.12);
    g.add(nz);
    for (let k = 0; k < 5; k++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.07 + k * 0.012, 10, 8), IM('#ff7ab8', 0.5));
      d.position.set(0.15 + k * 0.06, 1.35 + Math.sin(k) * 0.15, 0.35 + k * 0.18);
      g.add(d);
    }
    g.userData.rot = [0.15, -0.5, 0];
    return g;
  },
  map: () => {
    const g = new THREE.Group(),
      cols = ['#3f9be0', '#6cc96f', '#3f9be0'];
    for (let k = 0; k < 3; k++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 1.6), IM(cols[k], 0.6));
      p.position.set((k - 1) * 0.6, 0, 0);
      p.rotation.z = (k % 2 ? -1 : 1) * 0.22;
      g.add(p);
    }
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 16), IM('#ef3340', 0.35));
    pin.position.set(0.05, 0.95, 0);
    g.add(pin);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 20), IM('#ef3340', 0.35));
    cone.rotation.x = Math.PI;
    cone.position.set(0.05, 0.52, 0);
    g.add(cone);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), IM('#ffffff', 0.4));
    dot.position.set(0.05, 0.98, 0.27);
    g.add(dot);
    g.userData.rot = [0.45, -0.35, 0];
    return g;
  },
  engine: () => {
    const g = new THREE.Group(),
      o = IM('#ff7a1a', 0.45, 0.1),
      gr = IM('#9aa1a9', 0.35, 0.6);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.9), o);
    g.add(b);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.35, 16), gr);
      c.position.set(-0.42 + k * 0.42, 0.55, 0);
      g.add(c);
    }
    const ip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 0.3), gr);
    ip.position.set(0, 0.78, 0);
    g.add(ip);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20), gr);
    pl.rotation.x = Math.PI / 2;
    pl.position.set(-0.45, 0, 0.5);
    g.add(pl);
    const bolt = new THREE.Shape();
    [
      [0.08, 0.5],
      [-0.2, 0],
      [0, 0],
      [-0.1, -0.45],
      [0.25, 0.08],
      [0.04, 0.08],
      [0.15, 0.5]
    ].forEach(([x, y], i) => (i ? bolt.lineTo(x, y) : bolt.moveTo(x, y)));
    const bm = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bolt, {depth: 0.06, bevelEnabled: false}),
      IM('#ffe14d', 0.4, 0, '#664400')
    );
    bm.position.set(0.3, -0.05, 0.46);
    g.add(bm);
    g.userData.rot = [0.35, -0.55, 0];
    return g;
  },
  tyre: () => {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.3, 18, 36), IM('#1c1f24', 0.85));
    g.add(t);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 28), IM('#ffd21f', 0.35, 0.4));
    r.rotation.x = Math.PI / 2;
    g.add(r);
    for (let k = 0; k < 5; k++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.08), IM('#b48f00', 0.4, 0.3));
      const a = (k / 5) * 6.283;
      s.position.set(Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.18);
      s.rotation.z = -a;
      g.add(s);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 16), IM('#f4f4f4', 0.3, 0.5));
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
    for (let k = 0; k < 20; k++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.5), IM('#2a2e34', 0.9));
      const a = (k / 20) * 6.283;
      l.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0);
      l.rotation.z = a;
      g.add(l);
    }
    g.userData.rot = [-0.15, -0.5, 0];
    return g;
  },
  nitro: () => {
    const g = new THREE.Group(),
      pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(new THREE.Vector2(0.38 + 0.2 * Math.sin(t * Math.PI * 0.9) + t * 0.12, t * 1.1));
    }
    pts.push(new THREE.Vector2(0.62, 1.12), new THREE.Vector2(0.56, 1.12));
    const k = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), IM('#c0643a', 0.75));
    g.add(k);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.57, 32), IM('#d9a066', 0.5));
    tea.rotation.x = -Math.PI / 2;
    tea.position.y = 1.05;
    g.add(tea);
    for (let s = 0; s < 2; s++) {
      const c = new THREE.CatmullRomCurve3(
        [0, 0.3, 0.6, 0.9].map(
          (y, i) => new THREE.Vector3((s ? 0.18 : -0.12) + Math.sin(i * 1.8 + s) * 0.12, 1.2 + y, 0)
        )
      );
      const st = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.045, 8), IM('#ffffff', 0.6, 0, '#666'));
      g.add(st);
    }
    g.userData.rot = [0.3, -0.4, 0];
    return g;
  },
  rocket: () => {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.3, 24), IM('#e8263f', 0.4));
    g.add(b);
    const n = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 24), IM('#ffd21f', 0.35));
    n.position.y = 0.92;
    g.add(n);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.14, 24), IM('#ffffff', 0.5));
    band.position.y = 0.3;
    g.add(band);
    for (let k = 0; k < 4; k++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.38), IM('#ffd21f', 0.4));
      const a = (k * Math.PI) / 2;
      f.position.set(Math.sin(a) * 0.32, -0.5, Math.cos(a) * 0.32);
      f.rotation.y = a;
      g.add(f);
    }
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 18), IM('#ff8a00', 0.6, 0, '#ff5a00'));
    fl.rotation.x = Math.PI;
    fl.position.y = -0.95;
    g.add(fl);
    g.userData.rot = [0.2, 0, -0.75];
    return g;
  },
  kachra: () => {
    const g = new THREE.Group(),
      m = IM('#2f6b2a', 0.35);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 20), m);
    b.scale.set(1, 0.92, 0.95);
    g.add(b);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.3, 16), m);
    neck.position.y = 0.75;
    g.add(neck);
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 10, 20), m);
      e.position.set(s * 0.16, 0.98, 0);
      e.rotation.z = s * 0.5;
      g.add(e);
    }
    const peel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 10, 20, Math.PI), IM('#ffd21f', 0.5));
    peel.position.set(0.55, -0.5, 0.4);
    peel.rotation.set(0.5, 0.4, 0.3);
    g.add(peel);
    g.userData.rot = [0.25, -0.4, 0];
    return g;
  },
  nimbu: () => {
    const g = new THREE.Group();
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), IM('#222', 0.6));
    th.position.y = -0.1;
    g.add(th);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 20), IM('#ffe14d', 0.45));
    l.scale.set(1, 1.25, 1);
    l.position.y = 0.55;
    g.add(l);
    for (const sx of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 10), IM('#ffe14d', 0.45));
      t.position.set(0, 0.55 + sx * 0.58, 0);
      if (sx < 0) t.rotation.x = Math.PI;
      g.add(t);
    }
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.75, 12), IM('#22a347', 0.4));
      c.rotation.x = Math.PI;
      c.position.set((k - 1) * 0.18, -0.5 - (k % 2) * 0.1, (k % 2) * 0.08);
      c.rotation.z = (k - 1) * 0.12;
      g.add(c);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6), IM('#1a6b2f', 0.5));
      st.position.set((k - 1) * 0.18, -0.08 - (k % 2) * 0.1, (k % 2) * 0.08);
      g.add(st);
    }
    g.userData.rot = [0.15, -0.4, 0];
    return g;
  }
};
function ICON(k) {
  if (!ICR[k]) {
    try {
      if (!icRen) {
        icRen = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
        icRen.setSize(192, 192, false);
        icRen.setPixelRatio(1);
        icRen.toneMapping = THREE.ACESFilmicToneMapping;
        icRen.toneMappingExposure = 1.05;
        icRen.setClearColor(0, 0);
      }
      const sc2 = new THREE.Scene();
      sc2.add(new THREE.HemisphereLight('#ffffff', '#3a4552', 1.5));
      const d = new THREE.DirectionalLight('#fff6ea', 2.6);
      d.position.set(2, 4, 4);
      sc2.add(d);
      const rim = new THREE.DirectionalLight('#8fd0ff', 1.6);
      rim.position.set(-4, 2, -3);
      sc2.add(rim);
      const g = ICONM[k](),
        w = new THREE.Group();
      w.add(g);
      const r = g.userData.rot || [0, 0, 0];
      g.rotation.set(r[0], r[1], r[2]);
      g.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(g),
        c = bb.getCenter(new THREE.Vector3()),
        sz = bb.getSize(new THREE.Vector3());
      g.position.sub(c);
      w.scale.setScalar(2.1 / Math.max(sz.x, sz.y, sz.z * 0.8));
      sc2.add(w);
      const cm = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      cm.position.set(0, 0, 6);
      cm.lookAt(0, 0, 0);
      icRen.render(sc2, cm);
      ICR[k] = icRen.domElement.toDataURL('image/png');
    } catch (e) {
      ICR[k] = '';
    }
  }
  return `<img src="${ICR[k]}" alt="" draggable="false">`;
}
