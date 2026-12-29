/* 18-garage-ui.js — Garage UI: car switching, sheets (paint/maps/settings), launch, loader */
/* ---------- garage ui ---------- */
function toast(t) {
  const e = $('toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove('on'), 1700);
}
function spend(c) {
  if (SAVE.coins < c) {
    toast(`Need ${(c - SAVE.coins).toLocaleString('en-IN')} more bhai. Go drift!`);
    return false;
  }
  SAVE.coins -= c;
  coinSnd();
  persist();
  coinsUI();
  return true;
}
const coinsUI = () => {
  $('gcoins').innerHTML = `<span class="coin"></span>${SAVE.coins.toLocaleString('en-IN')}`;
};
function carUI() {
  const c = CARS[gi];
  if (c.own && SAVE.car !== c.id) {
    SAVE.car = c.id;
    persist();
    buildPlayer();
  }
  $('gname').textContent = c.name;
  $('gsub').textContent = c.own
    ? `${c.blurb} · ${MAP.name}`
    : c.price
      ? c.blurb
      : 'Coming soon · keep drifting to unlock';
  [...$('dots').children].forEach((d, i) => d.classList.toggle('on', i === gi));
  const b = $('start');
  b.disabled = !c.own && !c.price;
  b.innerHTML = c.own
    ? 'Start drifting'
    : c.price
      ? `Unlock · <span class="coin"></span>${c.price.toLocaleString('en-IN')}`
      : 'Locked';
  b.dataset.buy = !c.own && c.price ? gi : '';
  $('gl').style.visibility = gi > 0 ? '' : 'hidden';
  $('gr').style.visibility = gi < CARS.length - 1 ? '' : 'hidden';
}
$('gl').onclick = () => {
  if (gi > 0) {
    gi--;
    carUI();
  }
};
$('gr').onclick = () => {
  if (gi < CARS.length - 1) {
    gi++;
    carUI();
  }
};
{
  let sx = null;
  $('garage').addEventListener(
    'touchstart',
    e => {
      sx = e.touches[0].clientX;
    },
    {passive: true}
  );
  $('garage').addEventListener(
    'touchend',
    e => {
      if (sx == null) return;
      const d = e.changedTouches[0].clientX - sx;
      if (Math.abs(d) > 50) {
        if (d < 0 && gi < CARS.length - 1) gi++;
        else if (d > 0 && gi > 0) gi--;
        carUI();
      }
      sx = null;
    },
    {passive: true}
  );
}
function closeSheet() {
  $('sheet').hidden = true;
  $('scrim').hidden = true;
}
$('sx').onclick = closeSheet;
$('scrim').onclick = closeSheet;
let resetArm = 0;
function sheet(kind) {
  const B = $('sbody');
  B.innerHTML = '';
  $('sheet').hidden = false;
  $('scrim').hidden = false;
  if (kind === 'up') {
    $('stitle').textContent = 'Upgrade';
    UPS.forEach(([k, n, d]) => {
      const lv = SAVE.up[k],
        row = document.createElement('div');
      row.className = 'up';
      row.innerHTML = `<div class="t"><b>${n}</b><p>${d}</p><div class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>`;
      const b = document.createElement('button');
      if (lv >= 5) {
        b.className = 'buy max';
        b.textContent = 'MAX';
      } else {
        b.className = 'buy' + (SAVE.coins < COST[lv] ? ' no' : '');
        b.innerHTML = `<span class="coin"></span>${COST[lv].toLocaleString('en-IN')}`;
        b.onclick = () => {
          if (spend(COST[lv])) {
            SAVE.up[k]++;
            persist();
            toast(`${n} upgraded to level ${SAVE.up[k]}`);
            sheet('up');
          }
        };
      }
      row.append(b);
      B.append(row);
    });
  }
  if (kind === 'paint') {
    $('stitle').textContent = 'Paint';
    const g = document.createElement('div');
    g.className = 'sw';
    PAINTS.forEach(([n, c, price], i) => {
      const own = SAVE.owned.includes(i),
        b = document.createElement('button');
      b.className = SAVE.paint === i ? 'on' : '';
      b.innerHTML = `<i style="background:${c}"></i>${n}<small>${own ? (SAVE.paint === i ? 'Equipped' : 'Owned') : `<span class="coin"></span>${price}`}</small>`;
      b.onclick = () => {
        if (!own) {
          if (!spend(price)) return;
          SAVE.owned.push(i);
        }
        SAVE.paint = i;
        persist();
        car.pm.color.set(c);
        gChotu.pm.color.set(c);
        gOmni.pm.color.set(c);
        gKing.pm.color.set(c);
        gKing.sync();
        car.sync && car.sync();
        lcar && lcar.pm.color.set(c);
        lcar && lcar.sync && lcar.sync();
        carUI();
        sheet('paint');
      };
      g.append(b);
    });
    B.append(g);
  }
  if (kind === 'maps') {
    $('stitle').textContent = 'Maps';
    const g = document.createElement('div');
    g.className = 'cards';
    Object.entries(MAPS).forEach(([id, m]) => {
      const b = document.createElement('button');
      b.className = SAVE.map === id ? 'on' : '';
      b.innerHTML = `<div class="sky" style="background:linear-gradient(180deg,${m.sky[0]},${m.sky[2]})"></div>${m.name}<small>${SAVE.best[id] ? 'Best ' + fmt(SAVE.best[id]) : m.desc}</small>`;
      b.onclick = () => {
        if (SAVE.map === id) {
          closeSheet();
          return;
        }
        SAVE.map = id;
        persist();
        try {
          sessionStorage.setItem('md-auto', 'garage');
        } catch {}
        $('lname').textContent = 'Loading ' + m.name;
        $('loader').hidden = false;
        closeSheet();
        setTimeout(() => location.reload(), 80);
      };
      g.append(b);
    });
    B.append(g);
  }
  if (kind === 'set') {
    $('stitle').textContent = 'Settings';
    const row = (label, on, fn) => {
      const r = document.createElement('div');
      r.className = 'set';
      r.textContent = label;
      const t = document.createElement('button');
      t.className = 'tog' + (on ? ' on' : '');
      t.setAttribute('aria-label', label);
      t.onclick = () => {
        fn();
        sheet('set');
      };
      r.append(t);
      B.append(r);
    };
    row('Sound', !SAVE.mute, () => {
      SAVE.mute = !SAVE.mute;
      persist();
      if (AC) AC.master.gain.value = SAVE.mute ? 0 : 0.8;
    });
    row('Music', !SAVE.nomusic, () => {
      SAVE.nomusic = !SAVE.nomusic;
      persist();
      if (musG) musG.gain.value = SAVE.nomusic ? 0 : 0.3;
    });
    if (touch)
      row('Tilt to steer', !!SAVE.tilt, () => {
        if (SAVE.tilt) {
          SAVE.tilt = 0;
          persist();
          return;
        }
        requestTilt().then(ok => {
          SAVE.tilt = ok ? 1 : 0;
          persist();
          toast(ok ? 'Tilt on! Hold the phone straight at the start' : 'Motion access not allowed');
          sheet('set');
        });
      });
    const h = document.createElement('div');
    h.className = 'how';
    h.textContent =
      'Hold the arrow buttons to steer. Hold a turn a little longer at speed to drift, let go to straighten up. Longer drifts climb the multiplier. Finish 1st to unlock the next race. Bhai buy paint, upgrades and cars.';
    B.append(h);
    const cr = document.createElement('div');
    cr.className = 'how';
    cr.style.cssText = 'opacity:.5;font-size:11px;padding-top:16px';
    cr.textContent =
      '© 2026 Surya Karthik. Drift Bhai, its cars, maps and music are original work. All rights reserved. Built with three.js (MIT), Kanit, Unbounded and Inter fonts (OFL).';
    B.append(cr);
    const r = document.createElement('button');
    r.className = 'ghost';
    r.style.cssText = 'width:100%;margin-top:16px;font-size:15px;padding:13px 0';
    r.textContent = resetArm ? 'Tap again to erase all progress' : 'Reset progress';
    r.onclick = () => {
      if (!resetArm) {
        resetArm = 1;
        sheet('set');
        setTimeout(() => (resetArm = 0), 3000);
        return;
      }
      localStorage.removeItem('md-save');
      location.reload();
    };
    B.append(r);
  }
}
$('bup').onclick = () => openUpg('engine');
$('bpaint').onclick = () => sheet('paint');
$('bmaps').onclick = () => sheet('maps');
$('bset').onclick = () => sheet('set');

function openGarage() {
  {
    const k = CARS.findIndex(c => c.id === SAVE.car && c.own);
    if (k >= 0) gi = k;
  }
  mode = 'garage';
  reset();
  $('end').hidden = true;
  $('hud').hidden = true;
  $('garage').hidden = false;
  riv.forEach(r => (r.tag.style.opacity = 0));
  coinsUI();
  carUI();
  if (AC) engG.gain.setTargetAtTime(0.02, AC.currentTime, 0.3);
}
function startRace() {
  reset();
  mode = 'race';
  $('garage').hidden = true;
  $('end').hidden = true;
  $('hud').hidden = false;
  closeSheet();
  camPos.copy(car.g.position).add(new THREE.Vector3(-Math.sin(S.h) * 9, 3.4, -Math.cos(S.h) * 9));
  const tilt = tiltActive();
  ['hl', 'hr'].forEach(i => ($(i).hidden = tilt));
  ['al', 'ar'].forEach(i => {
    $(i).style.display = tilt ? 'none' : '';
    $(i).classList.add('pulse');
  });
}
const TIPS = [
  'Tip: tap and hold the arrows to steer',
  'Tip: hold a turn longer to drift',
  'Tip: let go to straighten up',
  'Tip: longer drifts climb the multiplier',
  'Tip: grab the ? bubbles for power-ups',
  'Tip: Nimbu-Mirchi blocks rockets'
];
let loading = 0;
function showLoader(name) {
  $('lname').textContent = 'Loading ' + name;
  $('ltip').textContent = pick(TIPS);
  const bar = $('lbari');
  bar.style.transition = 'none';
  bar.style.width = '0';
  $('loader').hidden = false;
  $('garage').hidden = true;
  $('end').hidden = true;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      bar.style.transition = 'width 3s linear';
      bar.style.width = '100%';
    })
  );
}
function launch(btn) {
  if (loading || btn.disabled || !$('lobby').hidden) return;
  closeUpg();
  loading = 1;
  if (SAVE.tilt && !TILT.listening) requestTilt();
  audio();
  if (AC && AC.state === 'suspended') AC.resume();
  btn.classList.add('down');
  vroom();
  const next = btn.dataset && btn.dataset.next;
  setTimeout(() => {
    btn.classList.remove('down');
    if (next && next !== SAVE.map) {
      SAVE.map = next;
      persist();
      showLoader(MAPS[next].name);
      try {
        sessionStorage.setItem('md-auto', 'race');
      } catch {}
      setTimeout(() => location.reload(), 700);
      return;
    }
    showLoader(MAP.name);
    setTimeout(() => {
      $('loader').hidden = true;
      loading = 0;
      startRace();
    }, 3000);
  }, 240);
}
$('start').onclick = e => {
  const b = e.currentTarget;
  if (b.dataset.buy) {
    const c = CARS[+b.dataset.buy];
    if (spend(c.price)) {
      c.own = 1;
      SAVE.cars.push(c.id);
      persist();
      toast(`${c.name} is yours! Let's drift`);
      carUI();
    }
    return;
  }
  launch(b);
};
$('again').onclick = e => launch(e.currentTarget);
$('togarage').onclick = () => {
  openGarage();
  openUpg('engine');
};
addEventListener('keydown', e => {
  if (e.code !== 'Enter' || mode === 'race' || !$('lobby').hidden || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (LIVE.on) return void (mode === 'end' && $('again').click());
  launch(mode === 'end' ? $('again') : $('start'));
});
addEventListener('keydown', e => {
  if (mode === 'race' && e.code === 'Space') firePower();
});
$('pwb').addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  firePower();
});
if (SAVE.mute) muted = true;

/* Pro steering switch: off = assist (default), on = full manual control */
const proBtn = $('pro'),
  ptip = $('ptip');
let ptipT = 0;
function setPro(v) {
  SAVE.pro = v ? 1 : 0;
  persist();
  for (const b of [proBtn, $('mpro')]) b.setAttribute('aria-checked', SAVE.pro ? 'true' : 'false');
  document.body.classList.toggle('pro', !!SAVE.pro);
}
setPro(SAVE.pro);
$('mpro').onclick = e => {
  e.stopPropagation();
  setPro(!SAVE.pro);
  say(SAVE.pro ? 'Pro on' : 'Assist on', 0.9, SAVE.pro ? 'Gas, brake and steering are all yours' : 'Auto gas, the car helps you turn');
};
proBtn.onclick = () => {
  setPro(!SAVE.pro);
  ptip.innerHTML = SAVE.pro
    ? '<b>Pro on</b>Gas, brake and steering are all yours.'
    : '<b>Assist on</b>Auto gas. The car helps you turn.';
  ptip.classList.add('on');
  clearTimeout(ptipT);
  ptipT = setTimeout(() => ptip.classList.remove('on'), 2600);
};
