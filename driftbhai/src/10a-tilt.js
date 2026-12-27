/* 10a-tilt.js — Tilt steering: phone tilt (device orientation) as an analog steering input, like Temple Run */
const TILT = {raw: 0, base: 0, has: false, listening: false};

/* left/right tilt in degrees for the current screen orientation (right side down = positive) */
function tiltAngle(e) {
  const a = (screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0,
    b = e.beta || 0,
    g = e.gamma || 0;
  if (a === 90) return b;
  if (a === -90 || a === 270) return -b;
  if (a === 180) return -g;
  return g;
}
function onTilt(e) {
  if (e.beta == null && e.gamma == null) return;
  TILT.has = true;
  TILT.raw = tiltAngle(e);
}
function tiltListen() {
  if (TILT.listening) return;
  addEventListener('deviceorientation', onTilt);
  TILT.listening = true;
}
const tiltNeedsPermission = () =>
  typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';

/* iPhone asks once ("Allow motion access?"); must be called from a tap */
async function requestTilt() {
  try {
    if (tiltNeedsPermission() && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return false;
    tiltListen();
    return true;
  } catch {
    return false;
  }
}

/* whatever angle you hold during the countdown counts as "straight" */
function tiltRecentre() {
  TILT.base = TILT.raw;
}
const tiltActive = () => !!(SAVE.tilt && TILT.listening && TILT.has);

/* steering value like the arrows (left = +1, right = -1): 3° dead zone, full lock at 22° */
function tiltSteer() {
  if (!tiltActive()) return 0;
  let d = TILT.raw - TILT.base;
  if (d > 90) d -= 180;
  if (d < -90) d += 180;
  const s = (Math.sign(d) * Math.max(0, Math.abs(d) - 3)) / 19;
  return -clamp(s, -1, 1);
}

if (SAVE.tilt) {
  if (!tiltNeedsPermission()) tiltListen();
  // some browsers grant silently if allowed before; iPhone needs a tap (done on Start / first touch)
  else
    DeviceOrientationEvent.requestPermission()
      .then(r => r === 'granted' && tiltListen())
      .catch(() => {});
}
