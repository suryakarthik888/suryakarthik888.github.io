/* 15-camera-hud.js — Race camera (chase, occlusion, finish photo), HUD, minimap, steering arrows */
/* ---------- race camera + hud ---------- */
const eio = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function draw(dt, nr) {
  if (mode === 'garage') {
    drawGarage(dt, nr);
    moveLabels(dt);
    return;
  }
  rp.scene = sc;
  bloom.strength = MAP.stars || MAP.night ? 0.75 : 0.35;
  const cp = car.g.position,
    spd = Math.hypot(S.vx, S.vz),
    fx = Math.sin(S.h),
    fz = Math.cos(S.h);
  let dx = fx,
    dz = fz;
  if (spd > 4) {
    const vx = S.vx / spd,
      vz = S.vz / spd;
    dx = lerp(fx, vx, 0.55);
    dz = lerp(fz, vz, 0.55);
    const l = Math.hypot(dx, dz);
    dx /= l;
    dz /= l;
  }
  let oc = 0;
  for (const r of riv) {
    let ro = 0;
    if (mode === 'race') {
      const rp2 = r.c.g.position,
        rx = rp2.x - cp.x,
        rz = rp2.z - cp.z,
        al = -(rx * dx + rz * dz),
        lt = Math.abs(rx * dz - rz * dx),
        dist = Math.hypot(rx, rz);
      if (al > -1 && al < 10 && lt < 3.4) {
        ro = 1 - Math.max(0, al - 5) / 5;
        oc = Math.max(oc, ro);
      } else if (dist < 7) oc = Math.max(oc, 0.4);
    }
    ghost(r, ro);
  }
  camOc = lerp(camOc, oc, 1 - Math.exp(-dt * (oc > camOc ? 6 : 2.5)));
  const back = lerp(5.4, 6.2, clamp(spd / 60, 0, 1)) + camOc * 2.2;
  camPos.lerp(v3.set(cp.x - dx * back, cp.y + 2.35 + camOc * 4.2, cp.z - dz * back), 1 - Math.exp(-dt * 12));
  camLook.set(cp.x + dx * 4, cp.y + 1.0, cp.z + dz * 4);
  if (S.count > 0) {
    const k = eio(clamp(1 - (S.count - 0.2) / 3, 0, 1));
    const hx = cp.x + fx * 7 + fz * 3.6,
      hz = cp.z + fz * 7 - fx * 3.6;
    cam.position.set(lerp(hx, camPos.x, k), lerp(cp.y + 1.5, camPos.y, k), lerp(hz, camPos.z, k));
    cam.lookAt(lerp(cp.x, camLook.x, k), lerp(cp.y + 0.7, camLook.y, k), lerp(cp.z, camLook.z, k));
  } else if (photo) {
    photo.t += dt;
    const k = Math.min(1, photo.t / 1.2),
      hx = cp.x + fx * lerp(7.2, 5.6, k) + fz * 2.7,
      hz = cp.z + fz * lerp(7.2, 5.6, k) - fx * 2.7;
    cam.position.set(hx, cp.y + 0.55, hz);
    cam.lookAt(cp.x + fx * 0.4, cp.y + 0.75, cp.z + fz * 0.4);
    if (photo.t > 0.62 && !photo.shot) {
      photo.shot = 1;
      photo.cap = 1;
      snap();
    }
  } else {
    cam.position.copy(camPos);
    if (shake > 0) {
      cam.position.x += rr(-shake, shake) * 0.4;
      cam.position.y += rr(-shake, shake) * 0.3;
      shake -= dt;
    }
    cam.lookAt(camLook);
  }
  const fov = lerp(58, 66, clamp(spd / 70, 0, 1));
  cam.fov = lerp(cam.fov, small() && innerHeight > innerWidth ? fov + 10 : fov, 0.08);
  cam.updateProjectionMatrix();
  moon.position.set(cp.x + MAP.sun[2][0], cp.y + MAP.sun[2][1], cp.z + MAP.sun[2][2]);
  moon.target.position.copy(cp);
  for (let i = 0; i < SNOWN; i++) {
    snowP[i * 3 + 1] -= dt * (2.2 + (i % 5) * 0.4);
    snowP[i * 3] += Math.sin(i + performance.now() * 0.0005) * dt * 0.6;
    if (snowP[i * 3 + 1] < -2) snowP[i * 3 + 1] += 40;
  }
  snow.position.set(cp.x, cp.y - 4, cp.z);
  snowG.attributes.position.needsUpdate = true;
  for (let i = 0; i < SPN; i++)
    if (spL[i] > 0) {
      spL[i] -= dt;
      spV[i * 3 + 1] -= 9 * dt;
      spP[i * 3] += spV[i * 3] * dt;
      spP[i * 3 + 1] += spV[i * 3 + 1] * dt;
      spP[i * 3 + 2] += spV[i * 3 + 2] * dt;
      if (spL[i] <= 0) spP[i * 3 + 1] = -999;
    }
  spG.attributes.position.needsUpdate = true;
  if (mode !== 'race') stepCrowds(dt);
  if (!nr) {
    renderFrame(sc);
    if (photo && photo.cap) {
      photo.cap = 0;
      try {
        $('ephimg').src = cv.toDataURL('image/jpeg', 0.85);
        photo.img = 1;
      } catch {}
    }
  }
  moveLabels(dt);
  if (mode !== 'race' || nr) return;
  setText('spdn', Math.round(spd * 3.6));
  setText('gear', S.gear || 1);
  setText('lapn', `Lap ${Math.min(S.lap, LAPS)}/${LAPS}`);
  setText('lapt', fmt(S.lapT));
  setText('tot', `${Math.round(S.dm).toLocaleString('en-IN')} m drifted`);
  setHTML(
    'pos',
    `${S.done ? S.finalPlace : S.place}<small>/${LIVE.on ? 1 + riv.filter(r => r.live).length : 4}</small>`
  );
  const on = Math.round((S.rpm || 0) * 12);
  if (on !== HUD.rev) {
    HUD.rev = on;
    revEls.forEach((e, i) => {
      e.className = i < on ? (i >= 10 ? 'hot' : 'on') : '';
    });
  }
  const pe = $('pts');
  if (S.drift && S.dScore > 8) {
    pe.style.opacity = 1;
    setText('ptsn', Math.round(S.dScore));
    setText('mult', 'x' + S.mult);
    $('mult').style.display = S.mult > 1 ? '' : 'none';
  } else pe.style.opacity = 0;
  if (S.msgT > 0) {
    S.msgT -= dt;
    if (S.msgT <= 0) $('msg').classList.remove('on');
  }
  if ((HUD.f = (HUD.f + 1) % 3) === 0) drawMap();
}
const revEls = [];
for (let i = 0; i < 12; i++) {
  const e = document.createElement('i');
  $('rev').append(e);
  revEls.push(e);
}
const mx = $('map').getContext('2d');
const MB = (() => {
  const k = 200 / Math.max(BX.b - BX.a, BX.d - BX.c);
  return {k, ox: (240 - (BX.b - BX.a) * k) / 2, oz: (240 - (BX.d - BX.c) * k) / 2};
})();
const mp = (x, z) => [MB.ox + (x - BX.a) * MB.k, 240 - (MB.oz + (z - BX.c) * MB.k)];
/* the track outline is drawn once; each frame only the dots move */
const mapBg = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 240;
  const x = c.getContext('2d');
  x.lineJoin = 'round';
  x.beginPath();
  T.forEach((s, i) => {
    const [px, py] = mp(s.p.x, s.p.z);
    i ? x.lineTo(px, py) : x.moveTo(px, py);
  });
  x.closePath();
  x.strokeStyle = '#0008';
  x.lineWidth = 18;
  x.stroke();
  x.strokeStyle = '#fff';
  x.lineWidth = 8;
  x.stroke();
  return c;
})();
function drawMap() {
  mx.clearRect(0, 0, 240, 240);
  mx.drawImage(mapBg, 0, 0);
  for (const r of riv) {
    const [x, y] = mp(r.c.g.position.x, r.c.g.position.z);
    mx.fillStyle = r.tc;
    mx.beginPath();
    mx.arc(x, y, 9, 0, 7);
    mx.fill();
  }
  const [x, y] = mp(S.x, S.z);
  mx.fillStyle = '#ffd21f';
  mx.beginPath();
  mx.arc(x, y, 12, 0, 7);
  mx.fill();
  mx.strokeStyle = '#0b1220';
  mx.lineWidth = 4;
  mx.stroke();
}

/* arrows */
for (const [id, k] of [
  ['al', 'al'],
  ['ar', 'ar'],
  ['pbr', 'brk'],
  ['pgas', 'gas']
]) {
  const b = $(id);
  const on = e => {
      e.preventDefault();
      tch[k] = 1;
      audio();
      if (AC && AC.state === 'suspended') AC.resume();
    },
    off = () => (tch[k] = 0);
  b.addEventListener('pointerdown', on);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, off));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
addEventListener('pointerdown', () => {
  if (mode === 'race') {
    if (SAVE.tilt && !TILT.listening) requestTilt();
    audio();
    if (AC && AC.state === 'suspended') AC.resume();
  }
});
