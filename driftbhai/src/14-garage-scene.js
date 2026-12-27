/* 14-garage-scene.js — Garage showroom scene, turntables, car slots, garage camera */
/* ---------- garage room (its own scene) ---------- */
const gsc = new THREE.Scene();
gsc.background = new THREE.Color('#0a1016');
gsc.fog = new THREE.Fog('#0a1016', 16, 42);
{
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({color: '#161e26', roughness: 0.45, metalness: 0.2})
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  gsc.add(floor);
  const grid = new THREE.GridHelper(80, 40, '#26323d', '#1f2a34');
  grid.position.y = 0.005;
  gsc.add(grid);
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 16),
    new THREE.MeshStandardMaterial({color: '#121a22', roughness: 0.9})
  );
  wall.position.set(0, 8, -9);
  gsc.add(wall);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 9),
    new THREE.MeshBasicMaterial({
      map: canvasTex(
        8,
        256,
        (x, w, h) => {
          const g = x.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, 'rgba(60,90,115,0)');
          g.addColorStop(0.55, 'rgba(70,105,130,.75)');
          g.addColorStop(0.8, 'rgba(40,62,80,.35)');
          g.addColorStop(1, 'rgba(20,30,40,0)');
          x.fillStyle = g;
          x.fillRect(0, 0, w, h);
        },
        false
      ),
      transparent: true,
      fog: false
    })
  );
  glow.position.set(0, 3.8, -8.9);
  gsc.add(glow);
  for (const x of [-6, 0, 6]) {
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(5, 0.08, 0.4),
      new THREE.MeshBasicMaterial({color: new THREE.Color(3, 3, 3.2), toneMapped: false})
    );
    s.position.set(x, 7.5, -1);
    gsc.add(s);
  }
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 1.6),
    new THREE.MeshBasicMaterial({
      map: canvasTex(
        1024,
        180,
        (x, w, h) => {
          x.font = 'italic 900 120px Inter, sans-serif';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.shadowColor = '#ffd21f';
          x.shadowBlur = 30;
          x.fillStyle = '#ffe066';
          x.fillText('DRIFT GARAGE', w / 2, h / 2 + 6);
        },
        false
      ),
      transparent: true,
      toneMapped: false
    })
  );
  sign.position.set(0, 7.2, -8.8);
  gsc.add(sign);
  const tm = new THREE.MeshStandardMaterial({color: '#121416', roughness: 0.85});
  for (const [x, z] of [
    [-9, -6],
    [9.5, -6.5],
    [-10, -3]
  ])
    for (let k = 0; k < 3; k++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.26, 10, 20), tm);
      t.rotation.x = Math.PI / 2;
      t.position.set(x, 0.27 + k * 0.5, z);
      t.castShadow = true;
      gsc.add(t);
    }
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.6, 1),
    new THREE.MeshStandardMaterial({color: '#b3261e', roughness: 0.5, metalness: 0.3})
  );
  box.position.set(8.5, 0.8, -3.2);
  box.castShadow = true;
  gsc.add(box);
  gsc.add(new THREE.HemisphereLight('#9fc2d8', '#0c1218', 0.35));
  const s1 = new THREE.SpotLight('#fff4e0', 38, 40, 0.5, 0.6, 1.2);
  s1.position.set(5, 9, 6);
  s1.castShadow = true;
  s1.shadow.mapSize.set(1024, 1024);
  gsc.add(s1, s1.target);
  const s2 = new THREE.SpotLight('#cfe6ff', 16, 40, 0.6, 0.6, 1.2);
  s2.position.set(-6, 8, 3);
  gsc.add(s2, s2.target);
  const rim = new THREE.DirectionalLight('#7fb8ff', 0.7);
  rim.position.set(0, 4, -8);
  gsc.add(rim);
}
const turn = new THREE.Group();
gsc.add(turn);
const slots = [];
function pad(x) {
  const g = new THREE.Group();
  g.position.x = x;
  const t = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.5, 0.16, 48),
    new THREE.MeshStandardMaterial({color: '#25303a', roughness: 0.3, metalness: 0.55})
  );
  t.position.y = 0.08;
  t.receiveShadow = true;
  g.add(t);
  const r = new THREE.Mesh(
    new THREE.TorusGeometry(3.45, 0.035, 8, 72),
    new THREE.MeshBasicMaterial({color: new THREE.Color(1.5, 1.1, 0.15), toneMapped: false})
  );
  r.rotation.x = -Math.PI / 2;
  r.position.y = 0.17;
  g.add(r);
  turn.add(g);
  return g;
}
const blackM = new THREE.MeshBasicMaterial({color: '#020304'});
function gypsy() {
  const g = new THREE.Group(),
    add = (geo, x, y, z) => {
      const m = new THREE.Mesh(geo, blackM);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
  add(new THREE.BoxGeometry(1.9, 0.85, 3.9), 0, 0.95, 0);
  add(new THREE.BoxGeometry(1.9, 1, 2), 0, 1.85, -0.9);
  add(new THREE.BoxGeometry(1.8, 0.75, 0.08), 0, 1.75, 0.55);
  add(new THREE.BoxGeometry(1.7, 0.3, 1), 0, 1.45, 1.35);
  const sp = add(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 18), 0, 1.2, -2.1);
  sp.rotation.x = Math.PI / 2;
  for (const [x, z] of [
    [0.95, 1.35],
    [-0.95, 1.35],
    [0.95, -1.35],
    [-0.95, -1.35]
  ]) {
    const w = add(new THREE.CylinderGeometry(0.47, 0.47, 0.34, 18), x, 0.47, z);
    w.rotation.z = Math.PI / 2;
  }
  add(new THREE.BoxGeometry(2.05, 0.18, 0.2), 0, 0.6, 2.02);
  return g;
}
function amby() {
  const g = new THREE.Group(),
    sh = new THREE.Shape();
  sh.moveTo(-2.35, 0.4);
  sh.lineTo(2.35, 0.4);
  sh.quadraticCurveTo(2.5, 0.6, 2.35, 0.9);
  sh.lineTo(1.25, 0.98);
  sh.quadraticCurveTo(0.9, 1.62, 0.1, 1.64);
  sh.lineTo(-0.7, 1.64);
  sh.quadraticCurveTo(-1.35, 1.6, -1.55, 1.0);
  sh.lineTo(-2.25, 0.95);
  sh.quadraticCurveTo(-2.5, 0.7, -2.35, 0.4);
  const eg = new THREE.ExtrudeGeometry(sh, {
    depth: 1.8,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 4,
    curveSegments: 10
  });
  eg.translate(0, 0, -0.9);
  eg.rotateY(-Math.PI / 2);
  g.add(new THREE.Mesh(eg, blackM));
  for (const [x, z] of [
    [0.86, 1.5],
    [-0.86, 1.5],
    [0.86, -1.45],
    [-0.86, -1.45]
  ]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 18), blackM);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.38, z);
    g.add(w);
  }
  return g;
}
const qTex = canvasTex(
  128,
  128,
  (x, w, h) => {
    x.font = '900 110px Inter, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#ffd21f';
    x.shadowColor = '#000';
    x.shadowBlur = 12;
    x.fillText('?', w / 2, h / 2 + 6);
  },
  false
);
const gChotu = makeByCar(1, PAINTS[SAVE.paint][1]);
gChotu.g.traverse(o => {
  if (o.isMesh) o.castShadow = true;
});
const gOmni = makeByCar(2, PAINTS[SAVE.paint][1]);
gOmni.g.traverse(o => {
  if (o.isMesh) o.castShadow = true;
});
const gKing = makeByCar(3, PAINTS[SAVE.paint][1]);
gKing.g.traverse(o => {
  if (o.isMesh) o.castShadow = true;
});
const CARS = [
  {id: 1, name: 'Chotu', blurb: 'Small car, big drifts', own: 1, obj: gChotu.g, mk: gChotu},
  {
    id: 2,
    name: 'Knapper',
    blurb: "Lifted van · snow doesn't slow it",
    own: SAVE.cars.includes(2) ? 1 : 0,
    price: OMNI_COST,
    obj: gOmni.g,
    mk: gOmni
  },
  {
    id: 3,
    name: 'King',
    blurb: 'Lowered classic · fastest of the lot',
    own: SAVE.cars.includes(3) ? 1 : 0,
    price: KING_COST,
    obj: gKing.g,
    mk: gKing
  }
];
$('dots').innerHTML = CARS.map(() => '<i></i>').join('');
CARS.forEach((c, i) => {
  const p = pad(i * 12);
  c.obj.position.y = 0.16;
  p.add(c.obj);
  c.pad = p;
  if (!c.own && !c.price) {
    const q = new THREE.Sprite(new THREE.SpriteMaterial({map: qTex, transparent: true}));
    q.scale.set(1.6, 1.6, 1);
    q.position.y = 3.3;
    p.add(q);
    c.q = q;
  }
});
let gi = 0,
  gx = 0,
  gfocus = null,
  gspin = 0,
  gDrag = null,
  gVel = 0,
  gIdle = 9;
const gfill = new THREE.PointLight('#fff6ea', 0, 14, 1.4);
gsc.add(gfill);
const gCP = new THREE.Vector3(0, 2.3, 9.2),
  gCL = new THREE.Vector3();
function drawGarage(dt, nr) {
  gx = lerp(gx, gi * 12, 1 - Math.exp(-dt * 7));
  turn.position.x = -gx;
  const now = performance.now() * 0.001;
  const port = innerHeight > innerWidth,
    cs = CARS[gi];
  if (gspin > 0) gspin -= dt;
  CARS.forEach((c, i) => {
    if (i === gi && gfocus) {
      let r = Math.atan2(Math.sin(c.obj.rotation.y), Math.cos(c.obj.rotation.y));
      c.obj.rotation.y = lerp(r, gfocus === 'engine' ? 0.35 : 0, 1 - Math.exp(-dt * 4));
    } else if (i === gi) {
      if (gDrag) gIdle = 0;
      else {
        gIdle += dt;
        c.obj.rotation.y += gVel * dt;
        gVel *= Math.exp(-dt * 3);
        if (gIdle > 2.5) c.obj.rotation.y += dt * 0.35 * Math.min(1, gIdle - 2.5);
      }
    } else c.obj.rotation.y += dt * 0.1;
    if (c.q) c.q.position.y = 3.3 + Math.sin(now * 2 + i) * 0.12;
    if (c.mk && gspin > 0) c.mk.wheels.forEach(w => (w.rotation.x += dt * gspin * 30));
  });
  if (gfocus && cs.mk) {
    cs.obj.updateMatrixWorld();
    let T, P;
    if (gfocus === 'tyres') {
      T = cs.mk.wheels[0].getWorldPosition(new THREE.Vector3());
      const R = cs.mk.wheels[0].children[0].geometry.parameters.radiusTop;
      P = T.clone().add(v3.set(R * (port ? 8.5 : 6.5) + Math.sin(now * 0.5) * 0.25, R * 1.4, R * (port ? 4.5 : 3.4)));
      T.y -= port ? R * 2.4 : R * 0.2;
    } else {
      const b = cs.mk.bon || [1.1, 1.9, 0];
      T = cs.obj.localToWorld(new THREE.Vector3(0, b[0], b[1]));
      P = T.clone().add(v3.set(2.2 + Math.sin(now * 0.4) * 0.3, 1.8, 3.9));
      T.y -= port ? 0.55 : 0;
    }
    gCP.lerp(P, 1 - Math.exp(-dt * 4));
    gCL.lerp(T, 1 - Math.exp(-dt * 4));
    cam.fov = lerp(cam.fov, port ? 52 : 36, 0.1);
  } else {
    const a = Math.sin(now * 0.25) * 0.32,
      R = port ? 9.2 : 8.6;
    gCP.lerp(v3.set(Math.sin(a) * R, port ? 2.3 : 2.4, Math.cos(a) * R), 1 - Math.exp(-dt * 4));
    gCL.lerp(v3.set(0, port ? 0.15 : -0.1, 0), 1 - Math.exp(-dt * 4));
    cam.fov = lerp(cam.fov, port ? 50 : 38, 0.1);
  }
  gfill.position.copy(gCP);
  gfill.position.y += 0.4;
  gfill.intensity = lerp(gfill.intensity, gfocus === 'tyres' ? 14 : gfocus ? 6 : 0, 0.1);
  cam.position.copy(gCP);
  cam.lookAt(gCL);
  cam.updateProjectionMatrix();
  rp.scene = gsc;
  bloom.strength = 0.3;
  if (!nr) renderFrame(gsc);
}
