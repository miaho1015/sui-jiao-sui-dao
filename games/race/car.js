// 隊色、旗子、賽車：大螢幕和手機共用同一套畫法，賓客才認得出自己的車。
const INK = '#14181f';
const COLORS = [
  ['#e5352b', '#fff'], ['#1f5fd6', '#fff'], ['#ffc21a', INK], ['#0f9d58', '#fff'], ['#f47b20', INK], ['#7b3fc4', '#fff'],
  ['#f26aa5', INK], ['#3db8ea', INK], ['#93c71f', INK], ['#8f5631', '#fff'], ['#f6efe1', INK], ['#0b8f8f', '#fff'],
];
// 霓虹光的顏色：有些車色本身太暗，發光時要換亮一點
const GLOW = ['#ff3a2c', '#3f7bff', '#ffc02e', '#1fe07e', '#ff8a2a', '#a65cff', '#ff6fb4', '#3fd0ff', '#b4f02a', '#ff9d66', '#ffeec8', '#19e0dc'];
/** 第 13 隊起重複顏色，但車身和旗子多一條白帶（白車配黑帶），還是分得出來 */
function livery(no) {
  const [main, on] = COLORS[(no - 1) % 12];
  return { main, on, glow: GLOW[(no - 1) % 12], band: no > 12 ? ((no - 1) % 12 === 10 ? INK : '#fff') : null, bandOn: (no - 1) % 12 === 10 ? '#fff' : INK };
}

/** 飄動的旗子：切成直條，每條依正弦波上下移。power 0 到 1 是飄多猛 */
function drawFlag(c, x, y, w, h, no, t, power, slices = 28) {
  const L = livery(no), sw = w / slices, amp = h * (.05 + .15 * power), k = 1.1 + power * .5;
  for (let i = 0; i < slices; i++) {
    const u = i / slices, ph = u * Math.PI * 2 * k - t * (3 + power * 15), dy = Math.sin(ph) * amp * u, X = x + i * sw;
    c.fillStyle = L.main; c.fillRect(X, y + dy, sw + .7, h);
    if (L.band) { c.fillStyle = L.band; c.fillRect(X, y + dy + h * .36, sw + .7, h * .28); }
    const light = Math.cos(ph) * (.1 + .16 * power) * Math.min(1, u * 3);
    c.fillStyle = light > 0 ? `rgba(255,255,255,${light})` : `rgba(10,14,22,${-light})`;
    c.fillRect(X, y + dy, sw + .7, h);
  }
}

/** 復古方程式賽車，車頭朝右。x 是車頭位置、y 是地面，s 是車長 */
function drawCar(c, x, y, s, no, t, { power = 0, roll = 0, flag = true } = {}) {
  const L = livery(no), u = s / 100;
  c.save();
  c.translate(x - s, y);
  c.scale(u, u);
  const bob = Math.sin(t * 31 + no) * .5 * Math.min(1, power * 2);
  // 影子
  c.fillStyle = 'rgba(8,10,14,.35)'; c.beginPath(); c.ellipse(50, -1, 52, 3.4, 0, 0, 7); c.fill();
  c.save(); c.translate(0, bob);
  if (flag) {
    c.strokeStyle = '#e9e4d8'; c.lineWidth = 1.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(22, -20); c.lineTo(22, -66); c.stroke();
    // 旗子往車尾飄
    c.save(); c.translate(21, -65); c.scale(-1, 1); drawFlag(c, 0, 0, 34, 22, no, t + no, power, 34); c.restore();
  }
  // 排氣管
  c.strokeStyle = '#c9ced6'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(46, -11); c.lineTo(1, -13); c.stroke();
  // 車身
  const hull = () => { c.beginPath(); c.moveTo(3, -17); c.quadraticCurveTo(12, -29, 34, -28); c.lineTo(58, -26); c.quadraticCurveTo(88, -24, 99, -13); c.quadraticCurveTo(97, -7, 88, -7); c.lineTo(12, -7); c.quadraticCurveTo(3, -9, 3, -17); c.closePath(); };
  hull(); c.fillStyle = L.main; c.fill();
  c.save(); hull(); c.clip();
  if (L.band) { c.fillStyle = L.band; c.fillRect(0, -20, 100, 6); }
  c.fillStyle = 'rgba(8,10,14,.2)'; c.fillRect(0, -10.5, 100, 5);
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(60, -25, 30, 2.4, .09, 0, 7); c.fill();
  c.restore();
  // 車手與擋風
  c.fillStyle = INK; c.beginPath(); c.ellipse(44, -27.5, 11, 3, 0, 0, 7); c.fill();
  c.fillStyle = '#f7f2e6'; c.beginPath(); c.arc(42, -33, 6.6, 0, 7); c.fill();
  c.fillStyle = L.main; c.fillRect(35.6, -36, 12.6, 2.6);
  c.fillStyle = INK; c.beginPath(); c.moveTo(43.5, -34.5); c.lineTo(48.6, -34); c.lineTo(48, -30.4); c.lineTo(43.5, -30.8); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(220,238,248,.9)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(53, -26); c.lineTo(57, -32); c.stroke();
  // 號碼
  c.fillStyle = '#fff'; c.beginPath(); c.arc(64, -16.6, 7.4, 0, 7); c.fill();
  c.fillStyle = INK; c.font = '900 10px Race, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(no, 64, -16.1);
  c.restore();
  // 輪子
  for (const [wx, r] of [[19, 11.5], [82, 10]]) {
    c.fillStyle = INK; c.beginPath(); c.arc(wx, -r, r, 0, 7); c.fill();
    c.strokeStyle = '#d9d4c7'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(wx, -r, r * .62, 0, 7); c.stroke();
    c.beginPath(); for (let i = 0; i < 4; i++) { const a = roll + i * Math.PI / 4; c.moveTo(wx + Math.cos(a) * r * .6, -r + Math.sin(a) * r * .6); c.lineTo(wx - Math.cos(a) * r * .6, -r - Math.sin(a) * r * .6); } c.stroke();
  }
  c.restore();
}

/** 讓 canvas 跟著版面大小和螢幕密度，回傳 [ctx, 寬, 高] */
function fit(cv, maxDpr = 2) {
  const d = Math.min(maxDpr, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return [c, w, h];
}
const LIGHTS = 5;
/** 起跑燈：倒數剩幾毫秒 -> 亮幾顆。五顆全亮後熄滅就是起跑 */
const lit = (ms) => (ms <= 0 ? 0 : Math.max(0, Math.min(LIGHTS, LIGHTS - Math.floor((ms - 400) / 1000))));
