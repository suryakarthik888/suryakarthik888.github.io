/* 17-garage-panels.js — Garage icons, upgrade panel, drag-to-spin */
/* ---------- 2.5D icons ---------- */
(() => {
  const gear = (() => {
    let d = '';
    const n = 8,
      ro = 13,
      ri = 10.2;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283,
        t1 = (Math.PI / n) * 0.42,
        t2 = (Math.PI / n) * 0.72;
      [
        [ri, a - t2],
        [ro, a - t1],
        [ro, a + t1],
        [ri, a + t2]
      ].forEach(
        ([r, q], j) =>
          (d += (k || j ? 'L' : 'M') + (16 + Math.cos(q) * r).toFixed(2) + ' ' + (16 + Math.sin(q) * r).toFixed(2))
      );
    }
    return d + 'ZM16 11.4a4.6 4.6 0 1 0 .01 0Z';
  })();
  const wrench =
    'M13.8 1.88L13.8 8.2L18.2 8.2L18.2 1.88A6.5 6.5 0 0 1 18.5 14L18.5 27.5A2.5 2.5 0 0 1 13.5 27.5L13.5 14A6.5 6.5 0 0 1 13.8 1.88Z';
  const pin = 'M16 24C14 21 9.5 15 9.5 10A6.5 6.5 0 0 1 22.5 10C22.5 15 18 21 16 24Z',
    mapP = 'M3 17L11 14.5L21 17L29 14.5L29 27.5L21 30L11 27.5L3 30Z';
  const L = (id, d, a, b, side, tf = '', extra = '') =>
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><g transform="${tf}"><path d="${d}" fill="${side}" fill-rule="evenodd" transform="translate(0 2.2)"/><path d="${d}" fill="url(#${id})" fill-rule="evenodd"/></g>${extra}`;
  const sv = x => `<svg viewBox="-1 -1 34 36" aria-hidden="true">${x}</svg>`;
  const ico = {
    bset: sv(
      L('ig1', gear, '#ffffff', '#b9c4cf', '#5c6874', '', '<circle cx="12" cy="9" r="2.2" fill="#fff" opacity=".7"/>')
    ),
    bup: sv(
      L(
        'ig2',
        wrench,
        '#fff08a',
        '#ffc61a',
        '#a87400',
        'rotate(45 16 16)',
        '<ellipse cx="21" cy="6.5" rx="2.3" ry="1.3" fill="#fff" opacity=".75" transform="rotate(45 21 6.5)"/>'
      )
    ),
    bpaint: sv(
      L(
        'ig3',
        'M13 4.5h4v3h1.2a1.5 1.5 0 0 1 1.5 1.5v3H10.3V9a1.5 1.5 0 0 1 1.5-1.5H13ZM10 12h10a2.5 2.5 0 0 1 2.5 2.5v12A2.5 2.5 0 0 1 20 29H10a2.5 2.5 0 0 1-2.5-2.5v-12A2.5 2.5 0 0 1 10 12Z',
        '#ff9fd0',
        '#e83e8c',
        '#8e1e55',
        '',
        '<rect x="7.5" y="17" width="15" height="5" fill="#fff" opacity=".9"/><rect x="9.6" y="13.5" width="1.6" height="13" rx=".8" fill="#fff" opacity=".45"/><circle cx="25" cy="5" r="1.6" fill="#ff7ab8"/><circle cx="28.5" cy="8" r="1.3" fill="#ff7ab8"/><circle cx="25.5" cy="9.8" r="1.1" fill="#ff7ab8"/><circle cx="29" cy="3.5" r="1" fill="#ff7ab8"/>'
      )
    ),
    bmaps: sv(
      L(
        'ig4',
        mapP,
        '#9fe3ff',
        '#2f8fe0',
        '#17507f',
        '',
        '<path d="M11 14.5V27.5M21 17V30" stroke="#17507f" stroke-width="1.4" opacity=".6"/>'
      ) + L('ig5', pin, '#ff8a8a', '#e0303a', '#8a1520', '', '<circle cx="16" cy="10" r="2.6" fill="#fff"/>')
    )
  };
  for (const [k, v] of [
    ['bset', 'gear'],
    ['bup', 'wrench'],
    ['bpaint', 'spray'],
    ['bmaps', 'map']
  ]) {
    const b = $(k);
    if (b) b.innerHTML = ICON(v);
  }
})();
['nitro', 'rocket', 'kachra', 'nimbu', 'engine', 'tyre'].forEach(k => ICON(k));
/* decode every icon image now so showing one mid-race costs nothing */
for (const k in ICR) {
  const im = new Image();
  im.src = ICR[k];
  im.decode && im.decode().catch(() => {});
}
if (icRen) {
  icRen.dispose();
  icRen.forceContextLoss();
  icRen = null;
}
/* ---------- upgrade panel ---------- */
{
  const sv = x => `<svg viewBox="-1 -1 34 36" aria-hidden="true">${x}</svg>`;
  $('uie').innerHTML = sv(
    `<defs><linearGradient id="ue1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="#ff6a1a"/></linearGradient></defs><g transform="translate(0 2.2)" fill="#8a3200"><path d="M7 11h4V8h10v3h3l3 3v9l-3 3H9l-2-2v-3H4v-6h3Z"/></g><path d="M7 11h4V8h10v3h3l3 3v9l-3 3H9l-2-2v-3H4v-6h3Z" fill="url(#ue1)"/><rect x="11" y="5" width="10" height="3" rx="1" fill="#ffd9b3"/><path d="M12 15h10M12 19h10" stroke="#8a3200" stroke-width="2" stroke-linecap="round" opacity=".6"/><path d="M17 12l-3 5h3l-2 5 5-7h-3l2-3z" fill="#fff"/>`
  );
  $('uit').innerHTML = sv(
    `<circle cx="16" cy="18.2" r="13" fill="#05070a"/><circle cx="16" cy="16" r="13" fill="#23272d"/><circle cx="16" cy="16" r="13" fill="none" stroke="#3a4048" stroke-width="2" stroke-dasharray="3 2.2"/><circle cx="16" cy="16" r="8" fill="#ffd21f"/><circle cx="16" cy="16" r="8" fill="none" stroke="#b48f00" stroke-width="1.2"/>${[0, 1, 2, 3, 4].map(k => `<path d="M16 16L${(16 + Math.sin(k * 1.2566) * 7).toFixed(1)} ${(16 - Math.cos(k * 1.2566) * 7).toFixed(1)}" stroke="#7a5a00" stroke-width="2.4" stroke-linecap="round"/>`).join('')}<circle cx="16" cy="16" r="2.6" fill="#fff"/><path d="M10 8.5a9 9 0 0 1 6-2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5" fill="none"/>`
  );
}
$('uie').innerHTML = ICON('engine');
$('uit').innerHTML = ICON('tyre');
let uk = 'engine';
function upgUI() {
  const c = CARS[gi];
  $('ucar').textContent = c.name;
  for (const k of ['engine', 'tyres']) {
    const lv = SAVE.up[k];
    $('ul-' + k).textContent = lv >= 5 ? 'Maxed' : `Level ${lv}/5`;
    $('up-' + k).innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
  }
  document.querySelectorAll('.utab').forEach(b => b.classList.toggle('on', b.dataset.k === uk));
  const lv = SAVE.up[uk],
    b = $('ubuy');
  if (uk === 'engine') {
    $('udesc').textContent = 'Top speed and pickup';
    $('unx').textContent = lv >= 5 ? 'Full power' : `+${Math.round(3.2 * 3.6)} km/h top speed`;
  } else {
    $('udesc').textContent = `Grip · ${(c.mk && c.mk.rimName) || 'Stock rims'}`;
    $('unx').textContent = lv >= 5 ? 'Best set fitted' : `Next: ${RIMS[CAR_RIMS[c.id][lv]].n}`;
  }
  b.disabled = lv >= 5;
  b.innerHTML = lv >= 5 ? 'Maxed out' : `Upgrade · <span class="coin"></span>${COST[lv].toLocaleString('en-IN')}`;
}
function openUpg(k) {
  if (mode !== 'garage') return;
  uk = k || uk;
  gfocus = uk;
  $('upg').hidden = false;
  $('garage').classList.add('upmode');
  upgUI();
}
function closeUpg() {
  $('upg').hidden = true;
  $('garage').classList.remove('upmode');
  gfocus = null;
}
document.querySelectorAll('.utab').forEach(
  b =>
    (b.onclick = () => {
      uk = gfocus = b.dataset.k;
      upgUI();
    })
);
$('ux').onclick = closeUpg;
$('ubuy').onclick = () => {
  const lv = SAVE.up[uk];
  if (lv >= 5 || !spend(COST[lv])) return;
  SAVE.up[uk]++;
  persist();
  CARS.forEach(c => c.mk && dressCar(c.mk, c.id));
  buildPlayer();
  if (uk === 'tyres') gspin = 1.2;
  const bb = $('ubuy');
  bb.classList.add('down');
  setTimeout(() => bb.classList.remove('down'), 120);
  toast(uk === 'tyres' ? `${CARS[gi].mk.rimName} fitted!` : `Engine level ${SAVE.up.engine}. Vroom!`);
  if (uk === 'engine' && AC) vroom && vroom();
  upgUI();
};
/* drag the showroom car to spin it 360 */
{
  const cvs = $('c');
  cvs.addEventListener('pointerdown', e => {
    if (mode !== 'garage' || gfocus) return;
    gDrag = {x: e.clientX, t: performance.now()};
    gVel = 0;
    try {
      cvs.setPointerCapture(e.pointerId);
    } catch {}
  });
  cvs.addEventListener('pointermove', e => {
    if (!gDrag) return;
    const dx = e.clientX - gDrag.x,
      now = performance.now(),
      dt = Math.max(1, now - gDrag.t) / 1000,
      da = dx * 0.012;
    CARS[gi].obj.rotation.y += da;
    gVel = lerp(gVel, da / dt, 0.5);
    gDrag.x = e.clientX;
    gDrag.t = now;
  });
  const up = () => {
    if (gDrag) {
      gDrag = null;
      gIdle = 0;
    }
  };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => cvs.addEventListener(ev, up));
  cvs.style.touchAction = 'none';
}
