/* 06-landmarks-bake.js — Marine Drive promenade, Vizag submarine; merges the static world for performance */
/* ---------- landmarks: Marine Drive promenade, Vizag submarine ---------- */
if (MAP.city === 'mum') {
  const wm = new THREE.MeshStandardMaterial({color: '#b7b1a6', roughness: 0.95}),
    M4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    pts = [];
  for (let x = -600; x <= 600; x += 4) {
    const z = MAP.coastZ(x) - 0.9,
      G = groundY(x, z - 4);
    pts.push([x, z, G.y, -Math.atan(-0.0024 * x)]);
  }
  const wi = new THREE.InstancedMesh(new THREE.BoxGeometry(4.1, 0.8, 0.7), wm, pts.length);
  pts.forEach(([x, z, y, ry], k) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
    M4.compose(new THREE.Vector3(x, y + 0.4, z), q, new THREE.Vector3(1, 1, 1));
    wi.setMatrixAt(k, M4);
  });
  wi.receiveShadow = true;
  sc.add(wi);
  let made = 0;
  for (const [x, z, y, ry] of pts) {
    if (Math.abs(x) > 430 || made > 90 || R() < 0.5) continue;
    const G = groundY(x, z);
    if (G.d < TW / 2 + 3) continue;
    const pp = person(pick(jackC), pick(['#15181d', '#3a2a20', '#7a5a3a']));
    pp.position.set(x + rr(-1, 1), y + 0.25, z + 0.1);
    pp.rotation.y = Math.PI + rr(-0.4, 0.4);
    pp.scale.setScalar(0.95);
    sc.add(pp);
    made++;
    if (R() < 0.3) {
      const w = person(pick(jackC), '#222');
      w.position.set(x + rr(-2, 2), y, z - rr(3, 7));
      w.rotation.y = rr(0, 6);
      sc.add(w);
    }
  }
}
if (MAP.city === 'vzg') {
  const x0 = -150,
    z0 = MAP.coastZ(x0) - 13,
    G = groundY(x0, z0),
    ry = -Math.atan(0.00032 * (x0 - 50)),
    sub = new THREE.Group();
  const blk = new THREE.MeshStandardMaterial({color: '#24282d', roughness: 0.7}),
    red = new THREE.MeshStandardMaterial({color: '#7a2a22', roughness: 0.8}),
    con = new THREE.MeshStandardMaterial({color: '#9a948a', roughness: 0.95});
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(1.7, 22, 8, 18), blk);
  hull.rotation.z = Math.PI / 2;
  hull.position.y = 3.1;
  hull.castShadow = true;
  sub.add(hull);
  const low = new THREE.Mesh(new THREE.CapsuleGeometry(1.72, 21.6, 8, 18), red);
  low.rotation.z = Math.PI / 2;
  low.scale.set(1, 1, 0.98);
  low.position.y = 2.85;
  low.scale.x = 0.8;
  sub.add(low);
  const sail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.6, 1.3), blk);
  sail.position.set(2.5, 5.6, 0);
  sail.castShadow = true;
  sub.add(sail);
  const sc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.3, 16, 1, false, 0, Math.PI), blk);
  sc2.rotation.x = Math.PI / 2;
  sc2.position.set(4.8, 5.6, 0);
  sub.add(sc2);
  for (const [px, h] of [
    [2, 2],
    [3, 1.6],
    [1.4, 1.2]
  ]) {
    const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, h, 6), blk);
    pe.position.set(px, 6.9 + h / 2, 0);
    sub.add(pe);
  }
  for (const sd of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.6), blk);
    fin.position.set(4.2, 5.4, sd * 1.2);
    sub.add(fin);
    const tf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 2), blk);
    tf.position.set(-11.6, 3.1, sd * 1.4);
    sub.add(tf);
  }
  const vt = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.4, 0.14), blk);
  vt.position.set(-11.8, 3.1, 0);
  sub.add(vt);
  for (let k = 0; k < 4; k++) {
    const bl = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.6, 0.4),
      new THREE.MeshStandardMaterial({color: '#a8742f', metalness: 0.6, roughness: 0.4})
    );
    bl.position.set(-13.6, 3.1, 0);
    bl.rotation.x = (k * Math.PI) / 4;
    sub.add(bl);
  }
  const num = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.8),
    new THREE.MeshBasicMaterial({
      map: canvasTex(
        128,
        72,
        (x, w, h) => {
          x.clearRect(0, 0, w, h);
          x.fillStyle = '#f4f4f4';
          x.font = '900 52px Inter, sans-serif';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText('S20', w / 2, h / 2 + 3);
        },
        false
      ),
      transparent: true
    })
  );
  num.position.set(2.6, 5.7, 0.66);
  sub.add(num);
  const num2 = num.clone();
  num2.position.z = -0.66;
  num2.rotation.y = Math.PI;
  sub.add(num2);
  for (const px of [-8, -2, 4, 9]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 2.4), con);
    st.position.set(px, 0.8, 0);
    st.receiveShadow = true;
    sub.add(st);
  }
  const rail = new THREE.MeshStandardMaterial({color: '#d9dee3', metalness: 0.4, roughness: 0.5});
  for (let px = -9; px <= 10; px += 1.5) {
    const pst = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 4), rail);
    pst.position.set(px, 5.1, 0);
    sub.add(pst);
  }
  const hr = new THREE.Mesh(new THREE.BoxGeometry(19, 0.04, 0.04), rail);
  hr.position.set(0.5, 5.4, 0);
  sub.add(hr);
  sub.position.set(x0, G.y, z0);
  sub.rotation.y = ry;
  sc.add(sub);
  const sg = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 2.2),
    new THREE.MeshBasicMaterial({map: board(['SUBMARINE', 'MUSEUM'], '#1a4fa0'), side: THREE.DoubleSide})
  );
  sg.position.set(x0 + 9, G.y + 2.4, z0 - 9);
  sg.rotation.y = Math.PI;
  sc.add(sg);
  for (let k = 0; k < 22; k++) {
    const x = rr(-360, 320);
    if (Math.abs(x - x0) < 20) continue;
    const z = MAP.coastZ(x) - rr(6, 12),
      G2 = groundY(x, z);
    if (G2.d < TW / 2 + 5) continue;
    const u = new THREE.Group(),
      pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 2.4, 5),
        new THREE.MeshStandardMaterial({color: '#ddd'})
      );
    pole.position.y = 1.2;
    u.add(pole);
    const top = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 0.6, 8),
      new THREE.MeshStandardMaterial({
        color: pick(['#e53935', '#ffd21f', '#2f6fe0', '#ff7a1a', '#2eaa4a']),
        roughness: 0.8,
        side: THREE.DoubleSide
      })
    );
    top.position.y = 2.5;
    u.add(top);
    u.position.set(x, G2.y, z);
    u.rotation.z = rr(-0.15, 0.15);
    sc.add(u);
  }
}
/* perf: bake the static world; trees/buildings stop casting shadows (only cars do) */
{
  const skip = new Set();
  FLY.forEach(f => f.cars.forEach(c => skip.add(c.g)));
  crowds.forEach(c => skip.add(c.grp));
  sc.traverse(o => {
    if (o.isInstancedMesh) o.castShadow = false;
  });
  crowds.forEach(c => {
    bake(c.grp, {noShadow: true});
    c.people.forEach(p => {
      p.removeFromParent && p.removeFromParent();
    });
  });
  bake(sc, {skip: o => skip.has(o) || o.isPoints || o.isSprite, noShadow: true});
}
