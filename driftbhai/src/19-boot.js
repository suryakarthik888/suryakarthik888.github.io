/* 19-boot.js — Boot, auto quality, main loop, test hooks */
/* ---------- boot ---------- */
resize();
let auto = null;
try {
  auto = sessionStorage.getItem('md-auto');
  sessionStorage.removeItem('md-auto');
} catch {}
reset();
audio(); // build every sound during loading; it stays silent until the first tap resumes it
mode = 'garage';
riv.forEach(ghostInit);
{
  const tr = launch2(new THREE.Vector3(0, -500, 0), riv[0], 'w');
  dropPile(T[0].p.x, T[0].p.z, 'w');
  try {
    ren.compile(sc, cam);
    ren.compile(gsc, cam);
    const seen = new Set();
    [sc, gsc].forEach(S0 =>
      S0.traverse(o => {
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        ms.forEach(m =>
          ['map', 'emissiveMap'].forEach(k => {
            const t = m[k];
            if (t && !seen.has(t)) {
              seen.add(t);
              ren.initTexture(t);
            }
          })
        );
      })
    );
  } catch {}
  pwS.rockets.forEach(r => sc.remove(r.g));
  pwS.rockets.length = 0;
  pwS.piles.forEach(p => sc.remove(p.g));
  pwS.piles.length = 0;
}
if (auto === 'race') {
  $('lname').textContent = 'Loading ' + MAP.name;
  const bar = $('lbari');
  bar.style.width = '0';
  requestAnimationFrame(() => {
    bar.style.transition = 'width 2.4s linear';
    bar.style.width = '100%';
  });
  setTimeout(() => {
    $('loader').hidden = true;
    startRace();
  }, 2400);
} else {
  openGarage();
  setTimeout(() => ($('loader').hidden = true), auto ? 500 : 700);
  liveBoot();
}
let last = performance.now();
const QA = {t: 0, n: 0, lvl: touch ? 1 : 0};
function autoQuality(rdt) {
  if (mode !== 'race' || !$('loader').hidden) {
    QA.t = 0;
    QA.n = 0;
    return;
  }
  QA.t += rdt;
  QA.n++;
  if (QA.t < 2.5) return;
  const fps = QA.n / QA.t;
  QA.t = 0;
  QA.n = 0;
  if (FX) {
    /* laptops: ignore the first seconds (shaders are still loading) and never switch off the final look */
    QA.slow = S.t > 5 && fps < 40 ? (QA.slow || 0) + 1 : 0;
    if (QA.slow > 1) {
      QA.slow = 0;
      FX.down();
    }
    return;
  }
  if (fps < 48 && QA.lvl < 3) {
    QA.lvl++;
    if (QA.lvl === 1) {
      bloom.enabled = false;
      PR = Math.min(PR, 1);
    } else if (QA.lvl === 2) {
      PR = Math.min(PR, 0.8);
      moon.castShadow = false;
    } else {
      PR = Math.min(PR, 0.65);
    }
    ren.setPixelRatio(PR);
    resize();
  }
}
function loop(now) {
  const rdt = (now - last) / 1000,
    dt = Math.min(rdt, 1 / 20);
  last = now;
  if (rdt > 0 && rdt < 0.5) autoQuality(rdt);
  if (!$('loader').hidden) drawLoader(dt);
  if (!window.__hold) {
    if (mode === 'race') step(dt);
    else if (mode === 'garage') stepBikes(dt);
    draw(dt);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
window.GG = {
  get FX() {
    return FX;
  },
  TILT,
  ren,
  QA,
  pwS,
  firePower,
  CHEV,
  crowds,
  TRAF,
  FLY,
  T,
  N,
  cam,
  gsc,
  rp,
  comp,
  CARS,
  turn,
  get S() {
    return S;
  },
  step,
  draw,
  startRace,
  openGarage,
  get mode() {
    return mode;
  },
  keys,
  tch,
  riv,
  SAVE,
  finish,
  LIVE
};
