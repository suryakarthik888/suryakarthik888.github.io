/* 16-results.js — Results screen, coin flight, finish */
/* ---------- results ---------- */
const fmtI = n => Math.round(n).toLocaleString('en-IN');
function tween(ms, f, done) {
  const t0 = performance.now();
  const k = () => {
    const u = Math.min(1, (performance.now() - t0) / ms);
    f(1 - Math.pow(1 - u, 3));
    u < 1 ? requestAnimationFrame(k) : done && done();
  };
  requestAnimationFrame(k);
}
function blip(i) {
  if (!AC || muted) return;
  const t = AC.currentTime,
    o = AC.createOscillator(),
    g = AC.createGain();
  o.type = 'square';
  o.frequency.value = 1250 + i * 45;
  g.gain.setValueAtTime(0.045, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  o.connect(g);
  g.connect(AC.master);
  o.start(t);
  o.stop(t + 0.09);
}
let fxRun = 0;
function coinFX(old, dc, bonus) {
  const run = ++fxRun,
    tot = dc + bonus;
  let shown = old;
  const cn = $('ecn');
  cn.textContent = fmtI(old);
  $('ed').textContent = '+0';
  $('eb').textContent = '+0';
  $('ec').textContent = '+0';
  const live = () => run === fxRun && mode === 'end';
  setTimeout(() => {
    if (!live()) return;
    tween(
      700,
      u => {
        $('ed').textContent = '+' + fmtI(dc * u);
        $('ec').textContent = '+' + fmtI(dc * u);
      },
      () => {
        if (!live()) return;
        const fly = () => {
          if (!live()) return;
          const src = $('esrc').getBoundingClientRect(),
            dst = $('ecoin').getBoundingClientRect(),
            n = clamp(Math.round(tot / 35), 8, 18),
            sx = src.left + src.width / 2,
            sy = src.top + src.height / 2,
            tx = dst.left + dst.width / 2,
            ty = dst.top + dst.height / 2;
          for (let i = 0; i < n; i++) {
            const c = document.createElement('span');
            c.className = 'coin fly';
            document.body.append(c);
            const ang = rr(0, 6.283),
              r = rr(30, 80),
              mx = sx + Math.cos(ang) * r,
              my = sy + Math.sin(ang) * r - 30,
              cx = lerp(mx, tx, 0.3) + rr(-60, 60),
              cy = Math.min(my, ty) - rr(20, 90),
              kf = [];
            for (let j = 0; j <= 16; j++) {
              const u = j / 16;
              let x, y, sc;
              if (u < 0.3) {
                const v = u / 0.3,
                  e = 1 - Math.pow(1 - v, 3);
                x = lerp(sx, mx, e);
                y = lerp(sy, my, e);
                sc = lerp(0.4, 1.15, e);
              } else {
                const v = (u - 0.3) / 0.7,
                  e = v * v,
                  q = 1 - e;
                x = q * q * mx + 2 * q * e * cx + e * e * tx;
                y = q * q * my + 2 * q * e * cy + e * e * ty;
                sc = lerp(1.15, 0.75, e);
              }
              kf.push({transform: `translate(${x - 13}px,${y - 13}px) scale(${sc}) rotate(${u * 540}deg)`});
            }
            const an = c.animate(kf, {duration: 900, delay: i * 60, easing: 'linear', fill: 'both'});
            an.onfinish = () => {
              c.remove();
              if (run !== fxRun) return;
              shown = Math.min(old + tot, shown + tot / n);
              cn.textContent = fmtI(i === n - 1 ? old + tot : shown);
              const p = $('ecoins');
              p.classList.remove('pop');
              p.offsetWidth;
              p.classList.add('pop');
              const co = $('ecoin');
              co.classList.remove('flash');
              co.offsetWidth;
              co.classList.add('flash');
              const rg = document.createElement('i');
              rg.className = 'ring';
              rg.style.left = tx + 'px';
              rg.style.top = ty + 'px';
              document.body.append(rg);
              setTimeout(() => rg.remove(), 420);
              blip(i);
            };
          }
        };
        if (bonus)
          setTimeout(() => {
            if (!live()) return;
            tween(
              450,
              u => {
                $('eb').textContent = '+' + fmtI(bonus * u);
                $('ec').textContent = '+' + fmtI(dc + bonus * u);
              },
              () => setTimeout(fly, 250)
            );
          }, 150);
        else setTimeout(fly, 250);
      }
    );
  }, 650);
}
const ORDER = ['manali', 'solang', 'rohtang', 'bangalore', 'vizag', 'marine'],
  nextMap = () => ORDER[(ORDER.indexOf(SAVE.map) + 1) % ORDER.length];
function finish() {
  mode = 'end';
  $('hud').hidden = true;
  $('hud').style.opacity = '';
  const hp = !!(photo && photo.img);
  photo = null;
  $('ephoto').hidden = !hp;
  document.querySelector('.res').classList.toggle('hasph', hp);
  $('end').hidden = false;
  bubs.forEach(b => b.el.remove());
  bubs.length = 0;
  const pl = S.finalPlace || S.place,
    bonus = [0, 300, 180, 100, 50][pl],
    dc = Math.round(S.total / 12),
    earn = dc + bonus;
  SAVE.coins += earn;
  const pb = SAVE.best[SAVE.map],
    nb = !pb || S.t < pb;
  if (nb) SAVE.best[SAVE.map] = +S.t.toFixed(2);
  persist();
  const m = $('emedal');
  m.className = 'medal m' + pl;
  $('eplace').textContent = pl;
  $('esup').textContent = ord(pl).replace(/\d+/, '');
  m.style.animation = 'none';
  m.offsetWidth;
  m.style.animation = '';
  $('emap').textContent = MAP.name;
  $('eh').textContent =
    pl === 1
      ? MAP.win || (S.dm > 900 ? 'Drift king of Manali' : 'Pahad jeet liya!')
      : pl === 2
        ? 'So close, Maggi on you'
        : pl === 3
          ? 'Podium, at least'
          : 'Chains lagao next time';
  $('et').textContent = fmt(S.t);
  const tb = $('etb');
  tb.className = nb ? 'nb' : '';
  tb.textContent = nb ? 'New best!' : `Best ${fmt(pb)}`;
  $('em').textContent = `${Math.round(S.dm).toLocaleString('en-IN')} m`;
  $('emb').textContent = `Biggest drift ${S.bestDrift.toLocaleString('en-IN')} pts`;
  $('erb').style.display = bonus ? '' : 'none';
  $('ebl').textContent = `${ord(pl)} place bonus`;
  [...document.querySelectorAll('.res>*')].forEach(e => {
    e.style.animation = 'none';
    e.offsetWidth;
    e.style.animation = '';
  });
  coinFX(SAVE.coins - earn, dc, bonus);
  const nx = $('again');
  nx.dataset.next = pl === 1 ? nextMap() : '';
  nx.textContent = pl === 1 ? 'Next race' : 'Retry';
  liveResults(pl);
  if (AC) engG.gain.setTargetAtTime(0.03, AC.currentTime, 0.3);
}
