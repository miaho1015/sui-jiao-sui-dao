// 把「搖」變成次數：手機感應和手指左右滑共用同一個上限，沒開感應的人不會吃虧也不會占便宜。
const SHAKE = {
  G: 7,          // 揮動加速度要超過多少（公尺/秒平方）才算
  GAP: 100,      // 兩下至少隔幾毫秒，等於每秒最多 10 下
  SWIPE: 44,     // 手指滑多少像素換方向算一下
};
class Shaker {
  constructor(onhit) { this.onhit = onhit; this.last = 0; this.dir = null; this.g = null; this.sensor = false; this.hits = []; }
  hit(at) {
    if (at - this.last < SHAKE.GAP) return;
    this.last = at; this.hits.push(at); this.onhit();
  }
  /** 最近一秒半平均每秒幾下 */
  hz(at = performance.now()) { this.hits = this.hits.filter((x) => at - x < 1500); return this.hits.length / 1.5; }
  /** 一筆感應資料。扣掉慢慢變化的重力，每次「反方向又夠用力」算揮一下 */
  feed(ax, ay, az, at) {
    if (!this.g) { this.g = [ax, ay, az]; return; }
    const v = [ax, ay, az].map((x, i) => { this.g[i] += (x - this.g[i]) * .06; return x - this.g[i]; });
    const m = Math.hypot(...v);
    if (m < SHAKE.G) return;
    if (this.dir && v[0] * this.dir[0] + v[1] * this.dir[1] + v[2] * this.dir[2] > -.2 * m) return;
    this.dir = v.map((x) => x / m); this.hit(at);
  }
  /** 要在使用者點擊當下呼叫，iPhone 才會跳出授權 */
  async enable() {
    const D = window.DeviceMotionEvent;
    if (!D || !isSecureContext) return false;
    if (typeof D.requestPermission === 'function') { try { if (await D.requestPermission() !== 'granted') return false; } catch { return false; } }
    addEventListener('devicemotion', (e) => {
      const a = e.accelerationIncludingGravity?.x != null ? e.accelerationIncludingGravity : e.acceleration;
      if (a?.x == null) return;
      this.sensor = true; this.feed(a.x, a.y, a.z, performance.now());
    });
    for (let i = 0; i < 8 && !this.sensor; i++) await new Promise((r) => setTimeout(r, 100));
    return this.sensor;   // 有些裝置有這個功能但沒有感應器，要真的收到資料才算
  }
  swipe(el) {
    let edge = 0, dir = 0, on = null;
    el.addEventListener('pointerdown', (e) => { if (on === null) { on = e.pointerId; edge = e.clientX; dir = 0; } });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== on) return;
      const d = e.clientX - edge;
      if (dir && Math.sign(d) === dir) { edge = e.clientX; return; }     // 同方向繼續滑，轉折點跟著走
      if (Math.abs(d) > SHAKE.SWIPE) { dir = Math.sign(d); edge = e.clientX; this.hit(performance.now()); }
    });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => { if (e.pointerId === on) on = null; });
  }
}
if (typeof module !== 'undefined') module.exports = { Shaker, SHAKE };
