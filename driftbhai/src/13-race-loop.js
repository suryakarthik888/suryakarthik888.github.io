/* 13-race-loop.js — Per-frame race step: player physics, drifting, laps, rivals, crowds, engine audio */
function step(dt) {
  const go = S.count <= 0;
  if (S.count > 0) {
    tiltRecentre();
    S.count -= dt;
    const n = Math.ceil(S.count);
    if (n !== S.shown) {
      S.shown = n;
      say(
        n > 0 ? String(n) : 'GO!',
        n > 0 ? 1 : 0.8,
        n === 3
          ? !touch
            ? SAVE.pro
              ? '↑ gas · ↓ brake · ← → steer · hold a turn to drift'
              : '← → steer · ↓ brake · hold a turn to drift'
            : tiltActive()
              ? 'Tilt to steer · tilt more to drift'
              : (SAVE.tips || 0) < 3
                ? 'Hold an arrow to turn · hold longer to drift'
                : ''
          : ''
      );
      if (n <= 0)
        setTimeout(() => {
          ['hl', 'hr'].forEach(i => ($(i).hidden = true));
          ['al', 'ar'].forEach(i => $(i).classList.remove('pulse'));
        }, 1800);
    }
  }
  if (go && !S.done) {
    S.t += dt;
    S.lapT += dt;
  }
  let st = 0;
  if (keys.ArrowLeft || keys.KeyA || tch.l || tch.al) st += 1;
  if (keys.ArrowRight || keys.KeyD || tch.r || tch.ar) st -= 1;
  const assist = !SAVE.pro;
  /* gentle arrows: a tap nudges, holding ramps up to full lock */
  if (assist && st) {
    S.inT = Math.sign(st) === Math.sign(S.inD || 0) ? (S.inT || 0) + dt : 0;
    S.inD = st;
    st *= lerp(0.35, 1, sstep(0, 0.4, S.inT));
  } else if (!st) S.inT = 0;
  st = clamp(st + tiltSteer(), -1, 1);
  const stIn = st;
  /* steering assist: aim at a point ahead on the road, keep your lane */
  if (assist && go && !S.done) {
    const sp0 = Math.hypot(S.vx, S.vz),
      ahead = Math.round(clamp(6 + sp0 * 0.32, 6, 20)),
      ta = T[(S.idx + ahead) % N],
      tn = T[S.idx],
      myLat = clamp((S.x - tn.p.x) * tn.r.x + (S.z - tn.p.z) * tn.r.z, -TW / 2 + 2, TW / 2 - 2),
      tx = ta.p.x + ta.r.x * myLat * 0.7,
      tz = ta.p.z + ta.r.z * myLat * 0.7;
    let err = Math.atan2(tx - S.x, tz - S.z) - S.h;
    err = Math.atan2(Math.sin(err), Math.cos(err));
    const auto = clamp(err * 2.4, -0.9, 0.9);
    st = st ? clamp(st + auto * 0.4, -1, 1) : auto;
  }
  const ta = tiltActive();
  if (ta !== S.tiltShown) {
    S.tiltShown = ta;
    ['al', 'ar'].forEach(i => ($(i).style.display = ta ? 'none' : ''));
    ['hl', 'hr'].forEach(i => ta && ($(i).hidden = true));
  }
  $('al').classList.toggle('on', !!(tch.al || tch.l || keys.ArrowLeft));
  $('ar').classList.toggle('on', !!(tch.ar || tch.r || keys.ArrowRight));
  const hand = S.hand / 4;
  S.steer = lerp(S.steer, st, 1 - Math.exp(-dt * (st ? lerp(5, 8, hand) : 9)));
  const brake = keys.ArrowDown || keys.KeyS || tch.brk,
    gas = !SAVE.pro || keys.ArrowUp || keys.KeyW || tch.gas;
  $('pbr').classList.toggle('on', !!brake);
  $('pgas').classList.toggle('on', !!(SAVE.pro && gas));
  const fx = Math.sin(S.h),
    fz = Math.cos(S.h),
    rx = fz,
    rz = -fx;
  let vF = S.vx * fx + S.vz * fz,
    vL = S.vx * rx + S.vz * rz;
  const spd = Math.hypot(S.vx, S.vz);
  const t0 = T[S.idx];
  const lat = (S.x - t0.p.x) * t0.r.x + (S.z - t0.p.z) * t0.r.z,
    inSnow = Math.abs(lat) > TW / 2;
  if (go && !S.done) {
    if (brake) vF = Math.max(-7, vF - (vF > 0 ? 34 : 12) * dt);
    else if (!gas) vF *= Math.exp(-0.45 * dt);
    else vF += (S.acc + (S.boost > 0 ? 26 : 0)) * (1 - clamp(vF / (S.vmax + (S.boost > 0 ? 18 : 0)), 0, 1)) * dt;
  } else vF *= Math.exp(-2 * dt);
  /* hands-off assist lifts in corners: safe but slower than steering yourself */
  if (assist && !stIn && go && !S.done && !(S.boost > 0)) {
    let kmax = 0;
    for (let j = 2; j < 26; j += 3) kmax = Math.max(kmax, Math.abs(T[(S.idx + j) % N].k));
    const cap = lerp(S.vmax * 0.76, 20, clamp(kmax / 0.7, 0, 1));
    if (vF > cap) vF -= (vF - cap) * Math.min(1, dt * 1.6);
  }
  const slip = Math.atan2(vL, Math.max(Math.abs(vF), 1));
  vF -= vF * (inSnow ? (S.offroad ? 0.12 : lerp(0.9, 0.55, S.tyre / 4)) : 0.05) * dt;
  if (S.drift) vF -= vF * lerp(0.1, 0.02, S.tyre / 4) * dt;
  /* NFS-style: planted by default, drift only when you hold a turn at speed */
  const want = (assist ? Math.abs(stIn) > 0.55 : Math.abs(S.steer) > 0.55) && spd > 15;
  S.hold = want ? S.hold + dt : 0;
  const engaged = S.hold > lerp(0.28, 0.18, hand) || (S.drift && Math.abs(assist ? stIn : S.steer) > 0.2);
  const counter = Math.sign(S.steer) !== 0 && Math.sign(S.steer) === -Math.sign(slip);
  let grip = engaged ? lerp(1.7, 2.6, hand) : lerp(9, 12, hand);
  if (counter) grip += 3;
  if (!stIn) grip = Math.max(grip, lerp(6, 9, hand));
  if (brake && spd > 18) grip *= 0.7;
  if (inSnow) grip = 5;
  vL *= Math.exp(-grip * dt);
  const maxSlip = lerp(0.62, 0.46, hand);
  const cap = Math.tan(maxSlip) * Math.abs(vF);
  if (Math.abs(vL) > cap) vL = Math.sign(vL) * lerp(Math.abs(vL), cap, 0.25);
  const turn = lerp(1.9, 2.4, hand) * lerp(1, 0.55, sstep(10, 55, spd));
  const yawT =
    S.steer * turn * (0.4 + 0.6 * sstep(0, 8, spd)) * (vF < 0 ? -1 : 1) +
    (engaged ? slip * 0.55 : 0) -
    (stIn ? 0 : slip * lerp(1.2, 2.2, hand));
  S.w = lerp(S.w, yawT, 1 - Math.exp(-dt * lerp(6, 9, hand)));
  S.h += S.w * dt;
  S.vx = fx * vF + rx * vL;
  S.vz = fz * vF + rz * vL;
  S.x += S.vx * dt;
  S.z += S.vz * dt;
  const ni = nearest(S.x, S.z, S.idx);
  let d = ni - S.idx;
  if (d > N / 2) d -= N;
  if (d < -N / 2) d += N;
  S.prog += d;
  S.idx = ni;
  const t = T[ni];
  const la = (S.x - t.p.x) * t.r.x + (S.z - t.p.z) * t.r.z,
    lim = TW / 2 + (assist ? 0.6 : 3.2);
  /* soft bumper: ease back onto the road instead of a hard hit */
  const soft = TW / 2 - 1.2;
  if (assist && Math.abs(la) > soft) {
    const sg = Math.sign(la),
      ex = Math.abs(la) - soft,
      k = Math.min(1, dt * 5);
    S.x -= t.r.x * ex * sg * k;
    S.z -= t.r.z * ex * sg * k;
    const vn = S.vx * t.r.x + S.vz * t.r.z;
    if (vn * sg > 0) {
      S.vx -= t.r.x * vn * Math.min(1, dt * 8);
      S.vz -= t.r.z * vn * Math.min(1, dt * 8);
    }
  }
  if (Math.abs(la) > lim) {
    const sg = Math.sign(la);
    S.x -= t.r.x * (Math.abs(la) - lim) * sg;
    S.z -= t.r.z * (Math.abs(la) - lim) * sg;
    const vn = S.vx * t.r.x + S.vz * t.r.z;
    if (vn * sg > 0) {
      S.vx -= t.r.x * vn * 1.5;
      S.vz -= t.r.z * vn * 1.5;
      S.vx *= 0.75;
      S.vz *= 0.75;
      S.w *= -0.3;
      if (S.drift) {
        S.dScore = 0;
        S.drift = 0;
        say(LOST[S.slides++ % LOST.length]);
        shake = 0.5;
      } else if (spd > 16 && S.off <= 0) {
        say('Off track');
        shake = 0.35;
      }
      S.off = 1.2;
      puff(car.g.position, {x: S.vx, z: S.vz}, 14);
    }
  }
  S.off -= dt;
  if (go && !S.done && spd < 6) {
    S.stuck += dt;
    if (S.stuck > 1.6) {
      S.stuck = 0;
      const c = T[S.idx];
      S.x = c.p.x;
      S.z = c.p.z;
      S.h = Math.atan2(c.t.x, c.t.z);
      S.vx = c.t.x * 10;
      S.vz = c.t.z * 10;
      S.w = 0;
      S.drift = 0;
      S.dScore = 0;
      say('Back on the road');
      trails.forEach(t => (t.last = null));
    }
  } else S.stuck = 0;
  if (S.prog >= N * (S.lap - 1) + N && !S.done) {
    S.laps.push(S.lapT);
    if (!S.best || S.lapT < S.best) S.best = S.lapT;
    if (S.lap >= LAPS) {
      S.done = 1;
      SAVE.tips = (SAVE.tips || 0) + 1;
      S.finalPlace = S.place;
      bank();
      photo = null;
      $('ephoto').hidden = true;
      if (S.place === 1)
        setTimeout(() => {
          if (mode === 'race') {
            photo = {t: 0};
            $('hud').style.opacity = 0;
          }
        }, 350);
      setTimeout(finish, S.place === 1 ? 2300 : 1800);
      say('FINISH!', 2, ord(S.place) + ' place');
    } else say(`Lap ${S.lap + 1}/${LAPS}`, 1.2);
    S.lap++;
    S.lapT = 0;
  }
  const ds = Math.abs(slip) > 0.18 && spd > 13 && !inSnow && go && !S.done;
  if (ds) {
    if (!S.drift) {
      S.drift = 1;
      S.dT = 0;
      S.dScore = 0;
    }
    S.dT += dt;
    S.dCalm = 0;
    S.mult = Math.min(5, 1 + Math.floor(S.dT / 1.4));
    S.dScore += spd * Math.abs(slip) * dt * 16;
    S.dm += spd * dt;
  } else if (S.drift) {
    S.dCalm += dt;
    if (S.dCalm > 0.45) bank();
  }
  const y = lerp(roadY(ni), roadY(ni + 1), 0.5) + (inSnow ? 0.15 : 0);
  car.g.position.set(S.x, y, S.z);
  car.g.rotation.y = S.h;
  car.body.rotation.z = lerp(car.body.rotation.z, -S.w * 0.06 - vL * 0.004, 0.2);
  car.body.rotation.x = lerp(car.body.rotation.x, brake ? 0.03 : -0.012, 0.1);
  car.wheels.forEach((w, i) => {
    w.children.forEach(c => (c.rotation.x += (vF * dt) / 0.37));
    if (i < 2) w.rotation.y = S.steer * 0.45;
  });
  const vd = v3.set(S.vx, 0, S.vz).normalize();
  for (let k = 0; k < 2; k++) {
    const wp = car.wheels[2 + k].getWorldPosition(_wp);
    wp.y = y + 0.04;
    addTrail(trails[k], wp, vd, S.drift && spd > 8);
  }
  if (S.drift && spd > 10)
    puff(car.wheels[2 + (Math.random() < 0.5 ? 0 : 1)].getWorldPosition(_wp), {x: -S.vx, z: -S.vz}, 2);
  car.g.updateMatrixWorld();
  tails.forEach((tr, k) => {
    const p = new THREE.Vector3((k ? -1 : 1) * (car.tx || 0.62), car.ty || 0.72, car.tz || -2.3).applyMatrix4(
      car.g.matrixWorld
    );
    if (tr.hist.length && tr.hist[0].distanceTo(p) > 4) tr.hist.length = 0;
    tr.hist.unshift(p);
    if (tr.hist.length > 4) tr.hist.pop();
    const h = tr.hist,
      n = h.length;
    for (let i = 0; i < 4; i++) {
      const a = h[Math.min(i, n - 1)];
      const wd = 0.06 * (1 - i / 4);
      tr.pos.set([a.x, a.y + wd, a.z, a.x, a.y - wd, a.z], i * 6);
    }
    tr.g.attributes.position.needsUpdate = true;
  });
  stepRivals(dt, go);
  stepBikes(dt);
  stepCrowds(dt);
  stepTraffic(dt);
  stepChev();
  stepPower(dt);
  if (!S.done) S.place = 1 + riv.filter(r => r.prog > S.prog).length;
  const g = Math.min(5, 1 + Math.floor(spd / 14));
  S.gear = g;
  S.rpm = clamp(0.25 + (spd / 14 - (g - 1)) * 0.75, 0, 1);
  if (AC) {
    const f = 60 + S.rpm * 150 + g * 6;
    eng.frequency.setTargetAtTime(f, AC.currentTime, 0.04);
    eng2.frequency.setTargetAtTime(f * 0.5, AC.currentTime, 0.04);
    lp.frequency.setTargetAtTime(500 + S.rpm * 1800, AC.currentTime, 0.05);
    engG.gain.setTargetAtTime(0.07 + S.rpm * 0.05, AC.currentTime, 0.1);
    const sl = S.drift ? Math.abs(slip) : 0,
      now = AC.currentTime,
      f0 = 760 + clamp(spd / 60, 0, 1) * 170 + sl * 110 + Math.sin(S.t * 2.7) * 18;
    scrG.gain.setTargetAtTime(S.drift ? clamp(sl * 0.12, 0, 0.05) : 0, now, 0.06);
    sqO.frequency.setTargetAtTime(f0, now, 0.12);
    sqO2.frequency.setTargetAtTime(f0 * 2.01, now, 0.12);
    AC.sqBP.frequency.setTargetAtTime(f0 * 1.05, now, 0.12);
    sqG.gain.setTargetAtTime(S.drift && spd > 10 ? clamp(0.05 + sl * 0.35, 0, 0.2) : 0, now, S.drift ? 0.05 : 0.12);
    {
      let dm = 1e9;
      for (const c of crowds) {
        let d = Math.abs(S.idx - c.i);
        d = Math.min(d, N - d);
        dm = Math.min(dm, d * SEG);
      }
      AC.crowdG && AC.crowdG.gain.setTargetAtTime(mode === 'race' ? 0.2 * sstep(150, 12, dm) : 0, now, 0.25);
    }
    const scr = S.drift && spd > 6 ? clamp(0.08 + sl * 0.5, 0, 0.3) : 0;
    scG.gain.setTargetAtTime(scr * (0.85 + Math.random() * 0.3), now, S.drift ? 0.03 : 0.09);
    scL1.frequency.setTargetAtTime(11 + spd * 0.35 + Math.random() * 4, now, 0.05);
    scL2.frequency.setTargetAtTime(21 + spd * 0.5, now, 0.08);
  }
}
function stepRivals(dt, go) {
  for (const r of riv) {
    if (r.off) continue;
    if (r.live) {
      liveRival(r, dt);
      continue;
    }
    const i = Math.floor(r.s) % N,
      k = T[i].k,
      ak = Math.abs(k);
    let target = lerp(39 * r.skill + SAVE.up.engine * 1.5, 19, clamp(ak / 0.8, 0, 1));
    const gap = r.prog - S.prog;
    if (SAVE.pro) {
      if (gap > 35) target *= lerp(0.92, 0.78, clamp((gap - 35) / 120, 0, 1));
      else if (gap < -60) target *= 1.12;
    } else {
      /* assist: rivals wait if you fall behind, push if you lead, so it stays a race */
      if (gap > 14) target *= lerp(0.9, 0.66, clamp((gap - 14) / 90, 0, 1));
      else if (gap < -6) target *= lerp(1.08, 1.32, clamp((-gap - 6) / 60, 0, 1));
    }
    if (r.done) target = 14;
    if (r.spin > 0) {
      r.spin -= dt;
      target = 5;
    }
    if (go) r.v = lerp(r.v, target, 1 - Math.exp(-dt * (r.v < target ? 0.9 : 1.8)));
    else r.v = 0;
    const ds = (r.v * dt) / SEG;
    r.s += ds;
    r.prog += ds;
    if (r.prog >= LAPS * N && !r.done) r.done = S.t || 1;
    const sideP = (S.x - T[i].p.x) * T[i].r.x + (S.z - T[i].p.z) * T[i].r.z;
    let pd = S.prog - r.prog;
    if (Math.abs(pd) < 10 && Math.abs(sideP - r.lane) < 3.2)
      r.laneT = clamp(sideP > r.lane ? r.lane - 2.5 : r.lane + 2.5, -5, 5);
    else if (Math.random() < dt * 0.3) r.laneT = clamp(rr(-4.5, 4.5), -5, 5);
    r.lane = lerp(r.lane, r.laneT, 1 - Math.exp(-dt * 1.2));
    const ii = Math.floor(r.s) % N,
      f = r.s % 1,
      a = T[ii],
      b = T[(ii + 1) % N];
    const x = lerp(a.p.x, b.p.x, f) + a.r.x * r.lane,
      z = lerp(a.p.z, b.p.z, f) + a.r.z * r.lane;
    const drifting = ak > 0.32 && r.v > 18;
    r.ang = lerp(r.ang, drifting ? clamp(k * 0.75, -0.55, 0.55) : 0, 1 - Math.exp(-dt * 3));
    const c = r.c;
    c.g.position.set(x, lerp(a.p.y, b.p.y, f), z);
    c.g.rotation.y = Math.atan2(a.t.x, a.t.z) + r.ang + (r.spin > 0 ? r.spin * 11 : 0);
    c.body.rotation.z = lerp(c.body.rotation.z, -r.ang * 0.08, 0.2);
    c.wheels.forEach((w, j) => {
      w.children.forEach(o => (o.rotation.x += (r.v * dt) / 0.37));
      if (j < 2) w.rotation.y = -r.ang * 0.8;
    });
    const dir = v3.set(a.t.x, 0, a.t.z);
    c.g.updateMatrixWorld();
    for (let j = 0; j < 2; j++) {
      const wp = c.wheels[2 + j].getWorldPosition(_wp);
      wp.y = c.g.position.y + 0.04;
      addTrail(r.tr[j], wp, dir, drifting);
    }
    if (drifting && Math.random() < 0.5) puff(c.wheels[2].getWorldPosition(_wp), {x: -dir.x * r.v, z: -dir.z * r.v}, 1);
    /* bump with player */
    const dx = S.x - x,
      dz = S.z - z,
      dd = Math.hypot(dx, dz);
    if (dd < 2.4 && dd > 0.01) {
      const nx = dx / dd,
        nz = dz / dd,
        push = 2.4 - dd;
      S.x += nx * push;
      S.z += nz * push;
      const vn = S.vx * nx + S.vz * nz;
      if (vn < 0) {
        S.vx -= nx * vn * 1.2;
        S.vz -= nz * vn * 1.2;
      }
      S.vx *= 0.97;
      S.vz *= 0.97;
      r.v *= 0.96;
      r.laneT = clamp(r.lane - nx * 2, -5, 5);
      if (!r.bumped) {
        r.bumped = 1.5;
        shake = 0.25;
        bubble(c.g, pick(['OYE!', 'DEKH KE CHALA!', 'MERI GAADI!']), 1.4);
      }
    }
    if (r.bumped > 0) r.bumped -= dt;
    if (go && !S.done && (r.talk -= dt) <= 0) {
      r.talk = rr(9, 16);
      if (dd < 45) bubble(c.g, pick(r.lines), 2);
    }
  }
}
function stepBikes(dt) {
  for (const b of bikes) {
    b.s = (b.s + (19 * dt) / SEG) % N;
    const i = Math.floor(b.s),
      f = b.s % 1,
      a = T[i],
      c = T[(i + 1) % N];
    const wob = Math.sin(performance.now() * 0.002 + b.k) * 0.4;
    const x = lerp(a.p.x, c.p.x, f) + a.r.x * (b.lane + wob),
      z = lerp(a.p.z, c.p.z, f) + a.r.z * (b.lane + wob);
    b.g.position.set(x, lerp(a.p.y, c.p.y, f), z);
    b.g.rotation.y = Math.atan2(a.t.x, a.t.z);
    b.g.rotation.z = -a.k * 0.35;
    const dx = S.x - x,
      dz = S.z - z,
      dd = Math.hypot(dx, dz);
    if (dd < 1.9) {
      const nx = dx / dd,
        nz = dz / dd;
      S.x += nx * (1.9 - dd);
      S.z += nz * (1.9 - dd);
      S.vx *= 0.9;
      S.vz *= 0.9;
      if (!b.hit) {
        b.hit = 2;
        bubble(b.g, 'SORRY BHAIYA!', 1.4);
        shake = 0.2;
      }
    }
    if (b.hit > 0) b.hit -= dt;
    if (b.k === 0 && dd < 16 && (b.told -= dt) <= 0 && mode === 'race') {
      b.told = 7;
      bubble(b.g, pick(MAP.bike || BIKE_LINES), 1.8, 2.4);
    }
  }
}
function stepCrowds(dt) {
  const now = performance.now() * 0.001;
  for (const c of crowds) {
    let d = S.idx - c.i;
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    const near = Math.abs(d) < 60;
    if (c.grp) c.grp.position.y = near ? Math.abs(Math.sin(now * 8 + c.i)) * 0.12 : 0;
    if (mode === 'race' && d > -34 && d < -10 && !c.told) {
      c.told = 1;
      cheer();
      const L =
        MAP.cheers ||
        (S.drift
          ? ['WAAH! KYA DRIFT!', 'ONE MORE TIME!', 'DRIFT KING!', 'GO GO GO!']
          : ['CHALO CHALO!', 'GO GO GO!', 'JALDI KARO!']);
      bubble(c.people[3], pick(L), 1.6, 2.4);
      setTimeout(() => {
        if (mode === 'race') bubble(c.people[c.people.length - 2], pick(L.concat(['GO GO GO!'])), 1.4, 2.2);
      }, 380);
    }
    if (d > 200) c.told = 0;
  }
}
function bank() {
  if (!S.drift && !S.dScore) return;
  const pts = Math.round(S.dScore * S.mult);
  S.drift = 0;
  if (pts > 20) {
    S.total += pts;
    S.bestDrift = Math.max(S.bestDrift, pts);
    say(`${pick(NICE)} +${pts}`, 1.1);
  }
  S.dScore = 0;
  S.mult = 1;
}
crowds.forEach(c => c.people.forEach(p => (p.userData.by = p.position.y)));
